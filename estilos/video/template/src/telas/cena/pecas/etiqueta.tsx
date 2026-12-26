import { F, fadeIn, SPRINGS, spr } from "../../../take";
import { fonts, nomeDaCor, P } from "../paleta";
import { swing } from "../luz";
import { degrade, jeito, sombra, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A tag hanging from a string: it drops from above on its word, swings, settles and keeps a slow
   pendulum. The eyelet sits in its own plain strip above the coloured header, never over a letter.
   150 units wide; (x, y) is the centre of string + tag. */

export type Etiqueta = Base & {
  tipo: "etiqueta";
  /** The big text: "01", "14". */
  texto: string;
  /** The header: "ETAPA", "LOTE", "ERRO". */
  topo?: string;
  /** The header's colour: "vermelho" (default), "marca", "verde". */
  cor?: "vermelho" | "marca" | "verde";
  /** Length of the string, units (default 60). */
  corda?: number;
};

const W = 150;
const TAG = 196;

export const etiqueta = peca<Etiqueta>({
  tamanho: p => ({ w: W, h: (p.corda ?? 60) + TAG }),
  camada: "cima",
  entrada: "propria",
  semVida: true,
  sons: p => [{ t: p.em + 0.18, kind: "chip", on: p.texto }],
  Desenho: ({ p, f }) => {
    const corda = p.corda ?? 60;
    const at = F(p.em);
    const e = spr(f, at, SPRINGS.drop);
    // the drop, the damped swing after it, then a slow pendulum that never quite stops
    const settle = swing(f, at + 5, 10, 1.6, 2.2);
    const pendulum = f > at ? 2.2 * Math.sin(((f - at) / 30) * ((2 * Math.PI) / 3.4)) * Math.min(1, (f - at) / 40) : 0;
    const head = { vermelho: P.red, marca: P.a, verde: P.green }[nomeDaCor(p.cor, ["vermelho", "verde", "marca"], "vermelho")];
    return (
      <div style={{ position: "absolute", left: 0, top: -(1 - e) * 760, width: W, height: corda + TAG, opacity: fadeIn(e), transformOrigin: `${W / 2}px 0px`, transform: `rotate(${settle + pendulum}deg)` }}>
        <div style={{ position: "absolute", left: W / 2 - 1, top: 0, width: 2, height: corda + 18, background: jeito().id === "estudio" ? "rgba(255,240,220,.6)" : P.ink2 }} />
        <div style={{ position: "absolute", left: 0, top: corda, width: W, height: TAG, background: degrade(160, jeito().id === "estudio" ? "#fbf6ec" : P.card, "#efe6d6"), borderRadius: "16px 16px 13px 13px", boxShadow: sombra("8px 18px 30px rgba(0,0,0,.45)"), overflow: "hidden" }}>
          {/* the plain strip with the eyelet, above everything written */}
          <div style={{ position: "absolute", left: W / 2 - 8, top: 10, width: 16, height: 16, borderRadius: "50%", background: t("#5a4a3c"), boxShadow: jeito().id === "estudio" ? "inset 1px 2px 3px rgba(0,0,0,.6), 0 0 0 3px #d9cdb8" : `0 0 0 3px ${t("#d9cdb8")}` }} />
          {p.topo && <div style={{ position: "absolute", left: 0, top: 36, width: W, height: 44, background: head, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.mono, fontWeight: 700, fontSize: 21, letterSpacing: 4, color: "#fff", paddingLeft: 4 }}>{p.topo}</div>}
          <div style={{ position: "absolute", left: 0, top: p.topo ? 80 : 36, width: W, height: p.topo ? 116 : 160, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: p.texto.length > 2 ? 54 : 76, color: P.ink, letterSpacing: -2 }}>{p.texto}</div>
        </div>
      </div>
    );
  },
});
