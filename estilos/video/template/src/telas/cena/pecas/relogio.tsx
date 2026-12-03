import { ease, F, ramp } from "../../../take";
import { fonts, P } from "../paleta";
import { minutos } from "../luz";
import { largura as medir, LETRA_MIN } from "../medida";
import { degrade, jeito, sombra, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A wall clock lit from the top-left (a bright rim at the top-left, a shadow down-right). It shows
   `hora` when it enters; on its way to `para` the hands spin until the word `giraEm` (time passing,
   "a massa descansa a noite inteira"); the second hand ticks once a second the whole time. 280 units wide. */

export type Relogio = Base & {
  tipo: "relogio";
  /** "09:00" (default). */
  hora?: string;
  /** Where the hands go: "18:00". */
  para?: string;
  /** The word they get there (default em + 1.2). */
  giraEm?: number;
  /** A line under it: "a noite inteira". */
  rotulo?: string;
};

const D = 280;
/** The line under it: Space Mono 700 at the smallest readable size. */
const ROTULO = LETRA_MIN;
const largura = (p: Relogio) => Math.max(D, medir(p.rotulo ?? "", "mono", ROTULO) + 20);

export const relogio = peca<Relogio>({
  tamanho: p => ({ w: largura(p), h: D + (p.rotulo ? 60 : 0) }),
  camada: "base",
  entrada: "pop",
  tempos: p => (p.para && p.giraEm !== undefined ? [p.giraEm] : []),
  letra: p => (p.rotulo ? ROTULO : 99),
  sons: p => [{ t: p.em + 0.05, kind: "tick", on: "relógio" }, ...(p.para ? [{ t: p.giraEm ?? p.em + 1.2, kind: "done" as const, on: p.para }] : [])],
  Desenho: ({ p, f, escuro }) => {
    const at = F(p.em);
    const from = minutos(p.hora ?? "09:00");
    let to = p.para ? minutos(p.para) : from;
    if (to < from) to += 24 * 60;
    const end = F(p.giraEm ?? p.em + 1.2);
    const now = from + (to - from) * ramp(f, at + 6, end, ease.inOut);
    const hour = ((now / 60) % 12) * 30;
    const minute = (now % 60) * 6;
    const second = Math.floor((f - at) / 30) * 6;
    const r = D / 2;
    const left = (largura(p) - D) / 2;
    return (
      <div style={{ position: "absolute", inset: 0 }}>
        <div style={{ position: "absolute", left, top: 0, width: D, height: D }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: D, height: D, borderRadius: "50%", background: jeito().id === "estudio" ? "radial-gradient(circle at 34% 28%, #ffffff, #efe8dc 60%, #d6cbb8)" : P.card, boxShadow: jeito().id === "estudio" ? `inset 0 0 0 12px ${escuro ? "#3a332c" : "#4a4038"}, inset 5px 6px 0 12px rgba(255,255,255,.18), 14px 22px 40px rgba(0,0,0,${escuro ? 0.5 : 0.2})` : `inset 0 0 0 14px ${jeito().id === "neon" ? P.panelHi : P.a}` }} />
        <svg width={D} height={D} style={{ position: "absolute", left: 0, top: 0 }}>
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={r} y1={30} x2={r} y2={i % 3 ? 44 : 54} stroke={P.ink} strokeWidth={i % 3 ? 4 : 7} strokeLinecap="round" transform={`rotate(${i * 30} ${r} ${r})`} />
          ))}
          <line x1={r} y1={r + 14} x2={r} y2={r - 66} stroke={P.ink} strokeWidth={11} strokeLinecap="round" transform={`rotate(${hour} ${r} ${r})`} />
          <line x1={r} y1={r + 18} x2={r} y2={r - 98} stroke={P.ink} strokeWidth={7} strokeLinecap="round" transform={`rotate(${minute} ${r} ${r})`} />
          <line x1={r} y1={r + 24} x2={r} y2={r - 104} stroke={P.a} strokeWidth={3} strokeLinecap="round" transform={`rotate(${second} ${r} ${r})`} />
          <circle cx={r} cy={r} r={9} fill={P.a} />
        </svg>
        </div>
        {p.rotulo && (jeito().id === "estudio" ? <div style={{ position: "absolute", left: 0, right: 0, top: D + 14, textAlign: "center", fontFamily: fonts.mono, fontWeight: 700, fontSize: ROTULO, color: escuro ? P.txt2 : P.ink2, whiteSpace: "nowrap" }}>{p.rotulo}</div> : (
          <div style={{ position: "absolute", left: 0, right: 0, top: D + 10, display: "flex", justifyContent: "center" }}>
            <div style={{ padding: "4px 16px", borderRadius: 10, background: P.card, fontFamily: fonts.mono, fontWeight: 700, fontSize: ROTULO, color: P.ink, whiteSpace: "nowrap" }}>{p.rotulo}</div>
          </div>
        ))}
      </div>
    );
  },
});
