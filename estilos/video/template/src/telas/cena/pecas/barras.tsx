import { ease, F, fadeIn, ramp } from "../../../take";
import { fonts, mix, P } from "../paleta";
import { faces } from "../luz";
import { ou, Solto, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A bar chart of solid columns (lit from the top-left: a lighter top, a darker right side), each one
   growing on its own word while its value counts up above it. The `destaque` bars are in the brand's
   colour, the rest neutral. Values on screen: "valores ilustrativos" unless `doCliente`. */

export type Barras = Base & {
  tipo: "barras";
  barras: { rotulo: string; valor: number; em: number; destaque?: boolean }[];
  titulo?: string;
  /** After each value: "%", " mil" (default ""). */
  unidade?: string;
  /** The value of a full-height bar (default the largest value). */
  max?: number;
  /** Width and height of the chart, units (default 760 × 560). */
  largura?: number;
  altura?: number;
};

const GROW = 18;

export const barras = peca<Barras>({
  tamanho: p => ({ w: p.largura ?? 760, h: (p.titulo ? 70 : 0) + (p.altura ?? 560) + 64 }),
  camada: "base",
  entrada: "sobe",
  tempos: p => p.barras.map(b => b.em),
  sons: p => p.barras.map(b => ({ t: b.em, kind: "chip" as const, on: b.rotulo })),
  numero: () => true,
  Desenho: ({ p, f, escuro }) => {
    const w = p.largura ?? 760;
    const h = p.altura ?? 560;
    const top = p.titulo ? 70 : 0;
    const n = p.barras.length;
    const max = p.max ?? Math.max(...p.barras.map(b => b.valor), 1);
    const slot = w / n;
    const bw = Math.min(150, slot * 0.56);
    const depth = bw * 0.28;
    const base = top + h;
    const neutral = t(escuro ? "#5a5048" : "#cdbfac");
    return (
      <>
        {p.titulo && <Solto style={{ position: "absolute", left: 0, right: 0, top: 0, textAlign: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 44, color: escuro ? P.txt : P.ink, letterSpacing: -0.8 }}>{p.titulo}</Solto>}
        <div style={{ position: "absolute", left: 0, right: 0, top: base, height: 2, background: escuro ? "rgba(255,255,255,.18)" : "rgba(60,40,20,.18)" }} />
        {p.barras.map((b, i) => {
          const g = ramp(f, F(b.em), F(b.em) + GROW, ease.out);
          if (f < F(b.em) - 1) return null;
          const bh = Math.max(4, (b.valor / max) * (h - 80) * g);
          const c = faces(b.destaque ? P.a : neutral);
          const x = i * slot + (slot - bw - depth) / 2;
          const value = b.valor * g;
          const decimals = Number.isInteger(b.valor) ? 0 : 1;
          return (
            <div key={i}>
              <svg width={bw + depth + 2} height={bh + depth + 2} style={{ position: "absolute", left: x, top: base - bh - depth, overflow: "visible" }}>
                <polygon points={`0,${depth} ${depth},0 ${bw + depth},0 ${bw},${depth}`} fill={c.top} />
                <polygon points={`${bw},${depth} ${bw + depth},0 ${bw + depth},${bh} ${bw},${bh + depth}`} fill={c.side} />
                <rect x={0} y={depth} width={bw} height={bh} fill={c.front} />
                <rect x={0} y={depth} width={bw * 0.18} height={bh} fill={ou(mix(c.front, "#ffffff", 0.12), c.front)} />
              </svg>
              <Solto marca={b.destaque} style={{ position: "absolute", left: x - 20, width: bw + 40, top: base - bh - depth - ou(62, 70), textAlign: "center", fontFamily: fonts.mono, fontWeight: 700, fontSize: 38, color: b.destaque ? (escuro ? P.aHi : P.a) : escuro ? P.txt : P.ink, opacity: fadeIn(g) }}>
                {value.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
                {p.unidade ?? ""}
              </Solto>
              <Solto style={{ position: "absolute", left: x - 30, width: bw + depth + 60, top: base + 14, textAlign: "center", fontFamily: fonts.mono, fontSize: 22, color: escuro ? P.txt2 : P.ink2, whiteSpace: "nowrap" }}>{b.rotulo}</Solto>
            </div>
          );
        })}
      </>
    );
  },
});
