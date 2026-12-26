import { F, squash } from "../../../take";
import { corLivre, fonts, P } from "../paleta";
import { faces, sombraChao } from "../luz";
import { ou } from "../jeito";
import { peca, type Base } from "../peca";
import { Simbolo, type Icone } from "./icones";

/* A solid box lit from the top-left: the top face lightest, the front in its colour, the right side
   darkest (faces()), its shadow on the floor down-right. It drops in on its word and lands with a
   squash. A label or an icon on the front: a package, a product, a block of a plan. */

export type Caixa = Base & {
  tipo: "caixa";
  /** Front width and height, units (default 300 × 220). */
  largura?: number;
  altura?: number;
  /** Depth (default 80). */
  fundo?: number;
  /** Colour (default the brand's). */
  cor?: string;
  /** A word on the front. */
  rotulo?: string;
  icone?: Icone;
};

const medida = (p: Caixa) => {
  const w = p.largura ?? 300;
  const h = p.altura ?? 220;
  const d = p.fundo ?? 80;
  return { w, h, d, dx: d * 0.7, dy: d * 0.45 };
};

export const caixa = peca<Caixa>({
  tamanho: p => {
    const m = medida(p);
    return { w: m.w + m.dx, h: m.h + m.dy + 30 };
  },
  camada: "base",
  entrada: "cai",
  sons: p => [{ t: p.em + 0.28, kind: "knock", on: p.rotulo ?? "caixa" }],
  Desenho: ({ p, f, escuro }) => {
    const m = medida(p);
    const c = faces(corLivre(p.cor, P.a));
    const sq = squash(f, F(p.em) + 8, 0.1, 16);
    const W = m.w + m.dx;
    const H = m.h + m.dy;
    return (
      <>
        <div style={{ position: "absolute", left: 10, top: H - 30, width: W, height: 60, borderRadius: "50%", background: sombraChao(escuro) }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "50% 100%", transform: `scale(${sq.sx}, ${sq.sy})` }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <polygon points={`0,${m.dy} ${m.dx},0 ${W},0 ${m.w},${m.dy}`} fill={c.top} />
            <polygon points={`${m.w},${m.dy} ${W},0 ${W},${m.h} ${m.w},${H}`} fill={c.side} />
            <rect x={0} y={m.dy} width={m.w} height={m.h} fill={c.front} />
            {ou(true, false) && <rect x={0} y={m.dy} width={m.w} height={m.h} fill="url(#caixa-luz)" />}
            <defs>
              <linearGradient id="caixa-luz" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity={0.18} />
                <stop offset="1" stopColor="#000" stopOpacity={0.12} />
              </linearGradient>
            </defs>
          </svg>
          <div style={{ position: "absolute", left: 0, top: m.dy, width: m.w, height: m.h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: P.sobreA }}>
            {p.icone && <Simbolo tipo={p.icone} tamanho={Math.min(m.w, m.h) * 0.36} cor={P.sobreA} />}
            {p.rotulo && <span style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: Math.min(36, (m.w / Math.max(4, p.rotulo.length)) * 1.4), letterSpacing: 3, whiteSpace: "nowrap" }}>{p.rotulo}</span>}
          </div>
        </div>
      </>
    );
  },
});
