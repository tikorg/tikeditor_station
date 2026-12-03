import { F } from "../../../take";
import { fonts, mix, P } from "../paleta";
import { rnd, voo } from "../luz";
import { aro, ou } from "../jeito";
import { peca, useCena, usePeca, type Base } from "../peca";

/* Coins thrown with gravity from a point (x, y): money leaving, money coming in, a rain of it.
   Each coin spins as it flies (lit from the top-left: the bright side of the rim faces up-left) and
   fades as it passes its floor. (x, y) is where they come from; they fly past their box on purpose
   (the stage's band fades anything that reaches the caption or the pill). */

export type Moedas = Base & {
  tipo: "moedas";
  /** How many (default 16). */
  n?: number;
  /** "cima" (up and out to both sides, default), "esquerda", "direita", "chuva" (falling from above across 600 units). */
  direcao?: "cima" | "esquerda" | "direita" | "chuva";
  /** Throw strength (default 1). */
  forca?: number;
  /** Frames between two coins (default 4). */
  cadencia?: number;
  /** Stage y where they vanish (default 980). */
  chao?: number;
  /** What is struck on each coin: "R$", "$", "€" (none = a plain coin). */
  simbolo?: string;
};

/** One coin, centred on (x, y), its face turned by `giro` (radians). */
export const Moeda: React.FC<{ x: number; y: number; tamanho?: number; giro?: number; opacidade?: number; deitada?: boolean; simbolo?: string; /** flying loose on the stage: the look's outline goes on the coin itself */ solta?: boolean }> = ({ x, y, tamanho = 50, giro = 0, opacidade = 1, deitada = false, simbolo = "", solta = false }) => {
  const i = usePeca();
  const { tom } = useCena();
  const sx = Math.max(0.18, Math.abs(Math.cos(giro)));
  return (
    <div style={{ position: "absolute", left: x - tamanho / 2, top: y - tamanho / 2, width: tamanho, height: tamanho, borderRadius: "50%", opacity: opacidade, transform: deitada ? "scaleY(.42)" : `scaleX(${sx})`, background: ou("radial-gradient(circle at 36% 30%, #fff4c2 0%, #f7cd55 34%, #e2a628 66%, #b97c12 100%)", P.gold), boxShadow: ou("inset 0 0 0 3px #c58a17, inset 0 0 0 7px #f3c64c, 4px 7px 14px rgba(0,0,0,.35)", `inset 0 0 0 5px ${mix(P.gold, "#000000", 0.22)}${solta ? `, ${aro("none", i, tom === "escuro")}` : ""}`), display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.mono, fontWeight: 700, fontSize: tamanho * 0.3, color: ou("#a86c0c", mix(P.gold, "#000000", 0.5)) }}>
      {sx > 0.55 && !deitada ? simbolo : ""}
    </div>
  );
};

const LADO = 140;

export const moedas = peca<Moedas>({
  tamanho: () => ({ w: LADO, h: LADO }),
  camada: "cima",
  entrada: "propria",
  semVida: true,
  solta: true,
  sons: p => [
    { t: p.em + 0.1, kind: "tick", on: "moedas" },
    { t: p.em + 0.38, kind: "tick", on: "moedas" },
  ],
  Desenho: ({ p, f }) => {
    const n = p.n ?? 16;
    const k = p.forca ?? 1;
    const step = p.cadencia ?? 4;
    const floor = (p.chao ?? 980) - p.y + LADO / 2;
    const o = LADO / 2;
    const coins = Array.from({ length: n }, (_, i) => {
      const at = F(p.em) + i * step;
      const dir = p.direcao ?? "cima";
      let v;
      if (dir === "chuva") {
        v = voo(f, at, o + (rnd(i) - 0.5) * 600, o - 640, (rnd(i, 1) - 0.5) * 60, 80 + rnd(i, 2) * 120, 2200);
      } else {
        const side = dir === "esquerda" ? -1 : dir === "direita" ? 1 : i % 2 ? 1 : -1;
        v = voo(f, at, o + (rnd(i) - 0.5) * 60, o, side * (140 + rnd(i, 1) * 300) * k, -(560 + rnd(i, 2) * 380) * k, 2500);
      }
      if (!v || v.y > floor + 260) return null;
      const fade = Math.min(1, Math.max(0, (v.y - floor) / 260));
      return <Moeda key={i} x={v.x} y={v.y} tamanho={48} giro={v.t * (7 + rnd(i, 3) * 5)} opacidade={1 - fade} simbolo={p.simbolo} solta />;
    });
    return <>{coins}</>;
  },
});
