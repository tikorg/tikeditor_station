import { F, fadeIn, SPRINGS, spr, squash } from "../../../take";
import { alpha, fonts, nomeDaCor, P } from "../paleta";
import { degrade, jeito, sombra, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A rubber stamp pressed over something on its word: it comes down from twice its size, hits with a
   squash and stays, tilted. It is drawn over another piece on purpose (camada "cima"). */

export type Carimbo = Base & {
  tipo: "carimbo";
  /** "PAGO", "EM VIGOR", "ESGOTADO", "APROVADO". */
  texto: string;
  /** "vermelho" (default), "verde", "marca". */
  cor?: "vermelho" | "verde" | "marca";
  /** Tilt in degrees (default −8). */
  angulo?: number;
};

const largura = (p: Carimbo) => (p.texto ?? "").length * 40 + 110;

export const carimbo = peca<Carimbo>({
  tamanho: p => ({ w: largura(p), h: 150 }),
  camada: "cima",
  entrada: "propria",
  semVida: true,
  sons: p => [{ t: p.em + 0.1, kind: "stamp", on: p.texto }],
  Desenho: ({ p, f, escuro }) => {
    const at = F(p.em);
    const e = spr(f, at, SPRINGS.snap);
    const sq = squash(f, at + 3, 0.12, 14);
    const cor = { vermelho: P.red, verde: P.green, marca: P.a }[nomeDaCor(p.cor, ["vermelho", "verde", "marca"], "vermelho")];
    const k = 1.9 - 0.9 * e;
    return (
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: fadeIn(e), transform: `rotate(${p.angulo ?? -8}deg) scale(${k * sq.sx}, ${k * sq.sy})` }}>
        <div style={{ padding: "10px 34px", border: `7px solid ${cor}`, borderRadius: 18, color: cor, fontFamily: fonts.mono, fontWeight: 700, fontSize: 64, letterSpacing: 4, whiteSpace: "nowrap", background: jeito().id !== "estudio" ? P.card : escuro ? "rgba(23,19,15,.88)" : "rgba(255,253,248,.9)", boxShadow: jeito().id !== "estudio" ? "none" : `0 0 40px ${alpha(cor, 0.3)}` }}>{p.texto}</div>
      </div>
    );
  },
});
