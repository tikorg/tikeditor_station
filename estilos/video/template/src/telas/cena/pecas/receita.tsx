import { KIT } from "../../../sfx/kit";
import { ease, F, ramp } from "../../../take";
import { fonts, P, mix } from "../paleta";
import { useContext } from "react";
import { initials } from "../../../marca";
import { MarcaCtx } from "../../../peca/contexto";
import { junto } from "../luz";
import { caber, LETRA_MIN, umaLinha } from "../medida";
import { ou, sombra } from "../jeito";
import { peca, type Base } from "../peca";

/* A sheet of paper: a quote, an order, a plan, a prescription. The account's name on top (with its
   monogram), a title, lines written in one by one on their words, a signature drawn on its word. The
   top-right corner is folded (light from the top-left: the fold's underside in shadow). 560 × 720
   units, up to 7 lines. The title is one line: it shrinks to fit (never under 34) and is cut with "…"
   past that (the lister warns), so it never wraps over the first written line; each line likewise. */

export type Receita = Base & {
  tipo: "receita";
  /** "Orçamento", "Pedido", "Plano de treino" (none = a sheet with no title). */
  titulo?: string;
  /** The header (default the name of the account's brand, when the document brings one; else no header). */
  cabecalho?: string;
  /** Each line written on its word. */
  linhas: { texto: string; em: number }[];
  /** The word it gets signed. */
  assinaEm?: number;
};

const W = 560;
const H = 720;
const FOLD = 70;
/** The text's width on the sheet (44 of margin each side). */
const TEXTO = W - 88;
/** The title, Sora 800: 44, down to 34 to fit ("Pedido de uniformes" 44, "Revisão do atendimento" 39; ~26 letters at 34). */
const titulo = (p: Receita) => caber(p.titulo ?? "", "titulo", 44, TEXTO, 34, -1);
/** A written line, Inter 400: 34, down to the smallest readable size to fit (~26 letters at 34, ~32 at 28). */
const linha = (texto: string) => caber(texto, "texto", 34, TEXTO, LETRA_MIN);

export const receita = peca<Receita>({
  tamanho: () => ({ w: W, h: H }),
  camada: "base",
  entrada: "sobe",
  tempos: p => [...p.linhas.map(l => l.em), ...(p.assinaEm !== undefined ? [p.assinaEm] : [])],
  sons: p => [...p.linhas.map(l => ({ t: l.em, kind: "key" as const, gain: KIT.key.gain * 1.14, on: l.texto })), ...(p.assinaEm !== undefined ? [{ t: p.assinaEm, kind: "swish-out" as const, gain: 0.22, on: "assinatura" }] : [])],
  numero: p => p.linhas.some(l => /(R\$|US\$|\$|€|£)\s?\d|\d\s?%/.test(l.texto)),
  avisos: p => [
    ...(titulo(p).cabe ? [] : [`o título "${p.titulo}" não cabe numa linha da folha nem com a letra menor e sai cortado (até ~26 letras)`]),
    ...p.linhas.slice(0, 7).filter(l => !linha(l.texto).cabe).map(l => `a linha "${l.texto}" não cabe na folha e sai cortada (até ~32 letras por linha)`),
    ...(p.linhas.length > 7 ? [`${p.linhas.length} linhas: a folha mostra 7`] : []),
  ],
  letra: p => Math.min(...p.linhas.slice(0, 7).map(l => linha(l.texto).tamanho), titulo(p).tamanho),
  // the header and the title: a stamp never covers them
  protege: () => [{ x0: 0, y0: 0, x1: W, y1: 200 }],
  Desenho: ({ p, f, escuro }) => {
    const marca = useContext(MarcaCtx);
    const sign = p.assinaEm !== undefined ? ramp(f, F(p.assinaEm), F(p.assinaEm) + 18, ease.inOut) : 0;
    const name = p.cabecalho ?? marca?.nome ?? "";
    return (
      <>
        <div style={{ position: "absolute", inset: 0, filter: ou<string | undefined>(`drop-shadow(10px 22px 26px rgba(0,0,0,${escuro ? 0.5 : 0.18}))`, undefined), pointerEvents: "none" }}>
          <div style={{ position: "absolute", inset: 0, background: ou("linear-gradient(160deg,#fffefb,#f3eee4)", P.card), clipPath: `polygon(0 0, ${W - FOLD}px 0, ${W}px ${FOLD}px, ${W}px ${H}px, 0 ${H}px)` }} />
        </div>
        {/* the paper (its shadow falls down-right), then the fold: its underside, darker */}
        <div style={{ position: "absolute", left: W - FOLD, top: 0, width: FOLD, height: FOLD, background: ou("linear-gradient(225deg, rgba(0,0,0,0) 50%, #d9cfbf 50%, #e9e1d3)", `linear-gradient(225deg, rgba(0,0,0,0) 50%, ${mix(P.card, P.ink, 0.16)} 50%)`), boxShadow: sombra("-3px 3px 6px rgba(0,0,0,.12)") }} />
        <div style={{ position: "absolute", left: 44, top: 40, display: name ? "flex" : "none", alignItems: "center", gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 26, background: P.a, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: 21, color: P.sobreA }}>{initials(name)}</div>
          <span style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 26, color: P.ink }}>{name}</span>
        </div>
        <div style={{ position: "absolute", left: 44, right: 44, top: 116, height: 3, background: P.a, opacity: 0.6 }} />
        <div style={{ position: "absolute", left: 44, top: 140, width: TEXTO, height: 58, display: "flex", alignItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: titulo(p).tamanho, color: P.ink, letterSpacing: -1 }}>
          <span style={{ maxWidth: TEXTO, ...umaLinha }}>{p.titulo ?? ""}</span>
        </div>
        {p.linhas.slice(0, 7).map((l, i) => {
          const at = F(l.em);
          // written in: the characters appear over ~0.5 s
          const n = Math.floor(l.texto.length * ramp(f, at, at + 15, ease.out));
          return (
            <div key={i} style={{ position: "absolute", left: 44, right: 44, top: 222 + i * 56, height: 56, borderBottom: "1.5px solid rgba(60,40,20,.12)", display: "flex", alignItems: "center", fontFamily: fonts.text, fontSize: linha(l.texto).tamanho, color: P.ink }}>
              {/* the whole line, for the draft's probe (take/sonda.ts): did it stay whole on screen? */}
              <span data-inteiro={junto(l.texto)} style={{ maxWidth: TEXTO, ...umaLinha }}>{junto(l.texto.slice(0, Math.max(0, n)))}</span>
            </div>
          );
        })}
        <svg width={260} height={90} style={{ position: "absolute", right: 50, bottom: 60 }}>
          <path d="M8 60 C 30 10, 50 80, 72 40 S 110 20, 120 52 S 160 70, 178 30 S 220 50, 250 36" stroke={P.ink} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeDasharray={420} strokeDashoffset={420 * (1 - sign)} />
          <line x1={0} y1={78} x2={260} y2={78} stroke="rgba(60,40,20,.35)" strokeWidth={2} />
        </svg>
      </>
    );
  },
});
