import { F, fadeIn, SPRINGS, spr, squash } from "../../../take";
import { alpha, fonts, P, mix } from "../paleta";
import { ou, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A medal: two ribbon tails and a round metal disc with a text ("1º", "TOP"), popping in with a
   turn and a squash on its word. A shine crosses the disc every few seconds (metal catches the light
   from the top-left). 170 × 210 units. */

export type Medalha = Base & {
  tipo: "medalha";
  /** "1º" */
  texto: string;
  /** "marca" (default) or "ouro". */
  cor?: "marca" | "ouro";
};

const W = 170;
const H = 210;
const D = 150;

export const medalha = peca<Medalha>({
  tamanho: () => ({ w: W, h: H }),
  camada: "cima",
  entrada: "propria",
  sons: p => [{ t: p.em + 0.08, kind: "success", on: p.texto }],
  Desenho: ({ p, f }) => {
    const at = F(p.em);
    const e = spr(f, at, SPRINGS.pop);
    const sq = squash(f, at + 4, 0.12, 16);
    const gold = p.cor === "ouro";
    const hi = gold ? t("#fff1b8") : P.aHi;
    const mid = gold ? ou("#f2c14e", P.gold) : P.a;
    const lo = gold ? ou("#b98a1c", mix(P.gold, "#000000", 0.3)) : P.aLo;
    // a shine every 2.6 s: a light band crossing the disc from the top-left
    const cycle = ((f - at) / 30) % 2.6;
    const shine = f > at + 15 && cycle < 0.7 ? cycle / 0.7 : -1;
    return (
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn(e), transform: `scale(${(0.3 + 0.7 * e) * sq.sx}, ${(0.3 + 0.7 * e) * sq.sy}) rotate(${(1 - e) * -30}deg)` }}>
        {[-1, 1].map(s => (
          <div key={s} style={{ position: "absolute", left: W / 2 - 26 + s * 22, top: 0, width: 52, height: 90, background: s < 0 ? lo : mid, clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)", transform: `rotate(${s * 12}deg)`, transformOrigin: "50% 0" }} />
        ))}
        <div style={{ position: "absolute", left: (W - D) / 2, top: H - D, width: D, height: D, borderRadius: "50%", overflow: "hidden", background: ou(`radial-gradient(circle at 34% 28%, ${hi}, ${mid} 55%, ${lo})`, mid), boxShadow: ou(`inset 0 0 0 7px ${alpha("#ffffff", 0.35)}, 10px 16px 32px ${alpha(gold ? "#7a5a10" : P.aLo, 0.45)}`, `inset 0 0 0 7px ${alpha("#ffffff", 0.35)}`), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 62, color: "#fff", letterSpacing: -2, textShadow: `2px 3px 0 ${alpha(lo, 0.6)}` }}>{p.texto}</span>
          {shine >= 0 && ou(true, false) && <div style={{ position: "absolute", left: -D + shine * D * 2.4, top: -20, width: 46, height: D + 40, background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0))", transform: "rotate(24deg)" }} />}
        </div>
      </div>
    );
  },
});
