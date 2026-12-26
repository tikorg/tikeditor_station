import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../../take";
import { alpha, corLivre, fonts, mix, P } from "../paleta";
import { faces, sombraCartao, sombraChao } from "../luz";
import { ou, Solto, sombra, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A person, never a real one: "cartao" = a card with a round avatar (the initial), a name and a line
   ("Marta · confeiteira", "Seu Antônio · produtor"); "figura" = a simple bust (a head and shoulders, lit from the
   top-left) with the name under it. A badge ("?", "!", "3") can pop at its top-right on its word;
   on `apagaEm` it greys out. */

export type Pessoa = Base & {
  tipo: "pessoa";
  nome: string;
  /** A grey line under the name. */
  texto?: string;
  /** "cartao" (default, 480 × 150) or "figura" (240 × 330). */
  forma?: "cartao" | "figura";
  /** The clothes / avatar colour (default the brand's). */
  cor?: string;
  /** A badge that pops at the top-right on its word, and leaves on `saiEm` (optional). */
  selo?: { texto: string; em: number; saiEm?: number };
  /** The word it greys out. */
  apagaEm?: number;
};

const size = (p: Pessoa) => (p.forma === "figura" ? { w: 240, h: 330 } : { w: 520, h: 186 });

export const pessoa = peca<Pessoa>({
  tamanho: size,
  camada: "base",
  entrada: "sobe",
  tempos: p => [...(p.selo ? [p.selo.em, ...(p.selo.saiEm !== undefined ? [p.selo.saiEm] : [])] : []), ...(p.apagaEm !== undefined ? [p.apagaEm] : [])],
  sons: p => [{ t: p.em + 0.05, kind: "pop" }, ...(p.selo ? [{ t: p.selo.em, kind: "pop" as const, on: p.selo.texto }] : [])],
  Desenho: ({ p, f, escuro }) => {
    const cor = corLivre(p.cor, P.a);
    const badge = p.selo ? spr(f, F(p.selo.em), SPRINGS.pop) * (p.selo.saiEm !== undefined ? 1 - ramp(f, F(p.selo.saiEm), F(p.selo.saiEm) + 6, ease.in) : 1) : 0;
    const gone = p.apagaEm !== undefined ? ramp(f, F(p.apagaEm), F(p.apagaEm) + 10, ease.out) : 0;
    // (K3) a person with no name still draws ("?"): the tool refuses it, an old project may have it
    const initial = (p.nome ?? "").trim()[0]?.toUpperCase() ?? "?";
    const ink = escuro ? P.txt : P.ink;
    const Badge = ({ x, y }: { x: number; y: number }) =>
      p.selo && f >= F(p.selo.em) - 1 ? (
        <div style={{ position: "absolute", left: x, top: y, width: 64, height: 64, borderRadius: 32, background: P.a, color: P.sobreA, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: 38, opacity: fadeIn(badge), transform: `scale(${badge})`, boxShadow: sombra(`4px 8px 20px ${alpha(P.a, 0.4)}`) }}>{p.selo.texto}</div>
      ) : null;
    if (p.forma === "figura") {
      const body = faces(cor);
      return (
        <div style={{ position: "absolute", inset: 0, filter: gone ? `grayscale(${gone})` : undefined, opacity: 1 - 0.45 * gone }}>
          <div style={{ position: "absolute", left: 30, top: 238, width: 180, height: 40, borderRadius: "50%", background: sombraChao(escuro) }} />
          {/* the shoulders: lit at the top-left, the right side in shadow */}
          <div style={{ position: "absolute", left: 28, top: 140, width: 184, height: 120, borderRadius: "92px 92px 24px 24px", background: ou(`linear-gradient(110deg, ${body.top} 0%, ${body.front} 45%, ${body.side} 100%)`, body.front) }} />
          <div style={{ position: "absolute", left: 70, top: 20, width: 100, height: 112, borderRadius: "50%", background: ou("radial-gradient(circle at 36% 30%, #f6dcc4, #e2b896 60%, #c49270)", t("#e9c3a2")), boxShadow: sombra("6px 10px 18px rgba(0,0,0,.25)") }} />
          <div style={{ position: "absolute", left: 66, top: 12, width: 108, height: 54, borderRadius: "54px 54px 20px 20px", background: ou("linear-gradient(160deg,#5a463a,#3a2c24)", t("#4a382e")) }} />
          <Solto style={{ position: "absolute", left: 0, right: 0, top: 284, textAlign: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 32, color: ink, whiteSpace: "nowrap" }}>{p.nome}</Solto>
          <Badge x={172} y={4} />
        </div>
      );
    }
    return (
      <div style={{ position: "absolute", inset: 0, filter: gone ? `grayscale(${gone})` : undefined, opacity: 1 - 0.45 * gone }}>
        <div style={{ position: "absolute", left: 0, top: 36, width: 480, height: 150, borderRadius: 32, background: escuro ? ou(`linear-gradient(160deg, ${P.panelHi}, ${P.panel} 60%)`, P.panel) : P.card, border: `1.5px solid ${escuro ? P.line : "rgba(60,40,20,.08)"}`, boxShadow: sombraCartao(escuro) }} />
        <div style={{ position: "absolute", left: 30, top: 66, width: 90, height: 90, borderRadius: 45, background: ou(`radial-gradient(circle at 36% 30%, ${mix(cor, "#ffffff", 0.82)}, ${mix(cor, "#ffffff", 0.62)})`, mix(cor, "#ffffff", 0.72)), display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 40, color: mix(cor, "#000000", 0.35) }}>{initial}</div>
        <div style={{ position: "absolute", left: 144, top: 72, fontFamily: fonts.text, fontWeight: 800, fontSize: 40, color: ink, whiteSpace: "nowrap" }}>{p.nome}</div>
        {p.texto && <div style={{ position: "absolute", left: 144, top: 126, fontFamily: fonts.mono, fontSize: 21, color: escuro ? P.txt2 : P.ink2, whiteSpace: "nowrap" }}>{p.texto}</div>}
        <Badge x={440} y={6} />
      </div>
    );
  },
});
