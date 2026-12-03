import { ease, F, ramp } from "../../../take";
import { fonts, P } from "../paleta";
import { faces } from "../luz";
import { caber, largura, LETRA_MIN, quebrar, umaLinha } from "../medida";
import { degrade, jeito, sombra, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A desk calendar, tilted a little: its top in the brand's colour with two rings, a page with a big
   word ("OUT", "SEX", "14") and a small line ("até sexta"). On the word of each next page the page flips over
   its top edge and the next one shows. 220 × 250 units. Every text fits its page: the word shrinks to fit (never under
   40), the line wraps in two; what still does not fit is cut with "…" and the lister warns. */

export type Calendario = Base & {
  tipo: "calendario";
  /** The pages in order: "OUT", "NOV", "DEZ"; "SEG", "QUA", "SEX"; "DIA 1", "DIA 20". The first is showing when it enters; each of the others has the word (`em`) the page before flips over to show it. */
  paginas: { texto: string; em?: number }[];
  /** The small line under the big word: "até sexta", "a lei vale". */
  rotulo?: string;
  /** Tilt in degrees (default 4). */
  angulo?: number;
};

const W = 220;
const H = 250;
const FLIP = 7;
/** The page's width for its text (the page is 200 wide). */
const TEXTO = 184;
/** The big word: Sora 800 at 70, down to 40 to fit (OUT, SEX, 14 at 70; MAIO 63, DIA 20 54, PRAZO 50.5, SÁBADO 41.5). */
const PALAVRA = 70;
const PALAVRA_MIN = 40;
/** The line under it: Space Mono 700, the smallest readable size, two lines at most (10 letters a line). */
const ROTULO = LETRA_MIN;

const palavra = (m: string) => caber(m, "titulo", PALAVRA, TEXTO, PALAVRA_MIN, -1);
/** The words the pages flip on, in order (a page after the first with no `em` never shows). */
const viradas = (p: Calendario) => p.paginas.slice(1).flatMap(x => (typeof x.em === "number" ? [x.em] : []));
const rotulo = (p: Calendario) => quebrar(p.rotulo ?? "", "mono", ROTULO, TEXTO);

export const calendario = peca<Calendario>({
  tamanho: () => ({ w: W, h: H }),
  camada: "base",
  entrada: "pop",
  tempos: viradas,
  sons: p => viradas(p).map(t => ({ t, kind: "switch" as const, on: "página vira" })),
  avisos: p => [
    ...p.paginas.map(x => x.texto).filter(m => !palavra(m).cabe).map(m => `a página "${m}" não cabe na folha nem com a letra menor e sai cortada (cada página até 6 letras: OUT, SEG, 14, MAIO, PRAZO)`),
    ...(p.rotulo && (rotulo(p).length > 2 || rotulo(p).some(l => largura(l, "mono", ROTULO) > TEXTO)) ? [`o rótulo "${p.rotulo}" não cabe em duas linhas na folha e sai cortado (até ~20 letras, 10 por linha)`] : []),
  ],
  letra: p => (p.rotulo ? ROTULO : Math.min(...p.paginas.map(x => palavra(x.texto).tamanho))),
  Desenho: ({ p, f }) => {
    const flips = viradas(p).map(t => F(t));
    const done = flips.filter(a => f >= a + FLIP).length;
    const flipping = flips.findIndex(a => f >= a && f < a + FLIP);
    const page = (i: number) => p.paginas[Math.min(i, p.paginas.length - 1)]?.texto ?? "";
    const top = faces(P.a);
    const Page: React.FC<{ m: string; style?: React.CSSProperties }> = ({ m, style }) => (
      <div style={{ position: "absolute", left: 10, top: 56, width: W - 20, height: H - 76, background: degrade(160, P.card, t("#f1ebdf")), borderRadius: "0 0 16px 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backfaceVisibility: "hidden", ...style }}>
        <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: palavra(m).tamanho, lineHeight: 1.2, color: P.ink, letterSpacing: -1, maxWidth: TEXTO, ...umaLinha }}>{m}</div>
        {p.rotulo && (
          <div style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: ROTULO, lineHeight: 1.1, color: P.ink2, textAlign: "center", maxWidth: TEXTO }}>
            {rotulo(p).slice(0, 2).map((l, i) => (
              <div key={i} style={umaLinha}>{i === 1 && rotulo(p).length > 2 ? `${l}…` : l}</div>
            ))}
          </div>
        )}
      </div>
    );
    return (
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${p.angulo ?? 4}deg)`, perspective: 600 }}>
        {/* the pages under it and the block's shadow (light top-left: shadow down-right) */}
        <div style={{ position: "absolute", left: 10, top: 56, width: W - 20, height: H - 76, background: t("#e2d9c9"), borderRadius: "0 0 16px 16px", boxShadow: sombra("12px 22px 36px rgba(0,0,0,.45)"), transform: "translate(5px, 6px)" }} />
        <Page m={page(done + (flipping >= 0 ? 1 : 0))} />
        {flipping >= 0 && <Page m={page(flipping)} style={{ transformOrigin: "50% 0%", transform: `rotateX(${-110 * ramp(f, flips[flipping]!, flips[flipping]! + FLIP, ease.in)}deg)` }} />}
        <div style={{ position: "absolute", left: 10, top: 12, width: W - 20, height: 48, background: degrade(180, top.top, top.front), borderRadius: "16px 16px 0 0" }} />
        {[60, 140].map(x => (
          <div key={x} style={{ position: "absolute", left: x, top: 0, width: 13, height: 34, borderRadius: 7, background: degrade(90, t("#7a6e64"), t("#4a4038")) }} />
        ))}
      </div>
    );
  },
});
