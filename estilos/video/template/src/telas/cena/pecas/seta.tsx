import { ease, F, ramp } from "../../../take";
import { nomeDaCor, P } from "../paleta";
import { ou } from "../jeito";
import { peca, type Base } from "../peca";

/* An arrow (or a line) that draws itself from (x, y) to `para` on its word, straight or bent, its head
   appearing as it arrives. Drawn over other pieces on purpose (camada "cima"). */

export type Seta = Base & {
  tipo: "seta";
  /** Where it ends (stage units); (x, y) is where it starts. */
  para: { x: number; y: number };
  /** Bend, units: 0 = straight (default); positive bends to the left of the way it goes. */
  curva?: number;
  /** Seconds it takes to draw (default 0.5). */
  duracao?: number;
  /** The arrowhead (default true). */
  ponta?: boolean;
  /** "marca" (default), "tinta", "vermelho", "verde". */
  cor?: "marca" | "tinta" | "vermelho" | "verde";
  tracejada?: boolean;
  /** Stroke width, units (default 10). */
  espessura?: number;
};

const PAD = 40;

const geo = (p: Seta) => {
  const dx = p.para.x - p.x;
  const dy = p.para.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const c = p.curva ?? 0;
  // the control point: the middle, pushed sideways by the bend
  const cx = (p.x + p.para.x) / 2 + (-dy / len) * c;
  const cy = (p.y + p.para.y) / 2 + (dx / len) * c;
  const xs = [p.x, p.para.x, (p.x + 2 * cx + p.para.x) / 4];
  const ys = [p.y, p.para.y, (p.y + 2 * cy + p.para.y) / 4];
  const box = { x0: Math.min(...xs) - PAD, y0: Math.min(...ys) - PAD, x1: Math.max(...xs) + PAD, y1: Math.max(...ys) + PAD };
  return { cx, cy, box };
};

export const seta = peca<Seta>({
  tamanho: p => {
    const { box } = geo(p);
    return { w: box.x1 - box.x0, h: box.y1 - box.y0 };
  },
  centro: p => {
    const { box } = geo(p);
    return { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 };
  },
  camada: "cima",
  entrada: "propria",
  semVida: true,
  sons: p => [{ t: p.em + 0.05, kind: "air-short", on: "seta" }],
  Desenho: ({ p, f, escuro }) => {
    const { cx, cy, box } = geo(p);
    const o = { x: box.x0, y: box.y0 };
    const a = { x: p.x - o.x, y: p.y - o.y };
    const b = { x: p.para.x - o.x, y: p.para.y - o.y };
    const c = { x: cx - o.x, y: cy - o.y };
    // the curve's length, sampled (the dash that draws it must be exactly that long)
    let length = 0;
    let prev = a;
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      const q = { x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t ** 2 * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t ** 2 * b.y };
      length += Math.hypot(q.x - prev.x, q.y - prev.y);
      prev = q;
    }
    const at = F(p.em);
    const d = ramp(f, at, at + F(p.duracao ?? 0.5), ease.inOut);
    const color = { marca: escuro ? P.aHi : P.a, tinta: escuro ? P.txt : P.ink, vermelho: P.red, verde: P.green }[nomeDaCor(p.cor, ["marca", "tinta", "vermelho", "verde"], "marca")];
    const sw = p.espessura ?? 10;
    const angle = (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI;
    const head = ramp(f, at + F(p.duracao ?? 0.5) - 4, at + F(p.duracao ?? 0.5) + 2, ease.out);
    const w = box.x1 - box.x0;
    const h = box.y1 - box.y0;
    return (
      <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible", filter: ou<string | undefined>(`drop-shadow(4px 6px 6px rgba(0,0,0,${escuro ? 0.45 : 0.15}))`, undefined) }}>
        {p.tracejada ? (
          <>
            <defs>
              <mask id={`seta-${p.x}-${p.y}`}>
                <path d={`M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`} stroke="#fff" strokeWidth={sw + 6} fill="none" strokeDasharray={length} strokeDashoffset={length * (1 - d)} strokeLinecap="round" />
              </mask>
            </defs>
            <path d={`M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`} stroke={color} strokeWidth={sw} fill="none" strokeDasharray={`${sw * 2} ${sw * 1.6}`} strokeLinecap="round" mask={`url(#seta-${p.x}-${p.y})`} />
          </>
        ) : (
          <path d={`M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`} stroke={color} strokeWidth={sw} fill="none" strokeDasharray={length} strokeDashoffset={length * (1 - d)} strokeLinecap="round" />
        )}
        {(p.ponta ?? true) && head > 0 && <polygon points={`0,${-sw * 2.2} ${sw * 3.2},0 0,${sw * 2.2}`} fill={color} transform={`translate(${b.x} ${b.y}) rotate(${angle}) translate(${-sw * 1.2} 0) scale(${head})`} />}
      </svg>
    );
  },
});
