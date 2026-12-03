import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../../take";
import { fonts, P } from "../paleta";
import { faces, rnd, sombraChao, voo } from "../luz";
import { ou, t as tinta } from "../jeito";
import { peca, type Base } from "../peca";
import { Moeda } from "./moedas";

/* A funnel of 2 to 4 tiers in the brand's colour (lit from the left: the left of each cone is
   brighter, the right darker), a label on each tier: what goes in at the top, what comes out at the
   bottom (a selection, a sorting, a process that narrows). Coins only when asked, for a speech about
   money going in or out: `entram` (falling in at the top all the time), `vazam` (leaking between the
   tiers onto the floor, where they stay). With coins it stands still on the floor; without, it floats
   like the other pieces. 700 × 900 units. */

export type Funil = Base & {
  tipo: "funil";
  /** The tiers' labels, top to bottom: ["FRUTOS", "MADUROS", "GRÃOS"], ["LIXO", "RECICLÁVEL", "PET"]. */
  niveis: string[];
  /** Coins falling in at the top (default false). */
  entram?: boolean;
  /** Coins leaking between the tiers (default false). */
  vazam?: boolean;
  /** What is struck on each coin: "R$", "$" (none = a plain coin). */
  simbolo?: string;
};

const moedas = (p: Funil) => p.entram === true || p.vazam === true;

const W = 700;
const H = 900;

const tiers = (n: number) => {
  const tierH = n >= 4 ? 140 : 170;
  const gap = 36;
  const top = 120;
  return Array.from({ length: n }, (_, i) => {
    const tw = 320 - i * (230 / Math.max(1, n - 1)) * 0.85;
    const bw = tw - 66;
    return { y: top + i * (tierH + gap), h: tierH, tw, bw };
  });
};

export const funil = peca<Funil>({
  tamanho: () => ({ w: W, h: H }),
  camada: "base",
  entrada: "propria",
  // the coins on the floor are part of the drawing: with them the funnel never floats
  semVida: moedas,
  sons: p => [
    ...(p.entram === true ? [{ t: p.em + 0.3, kind: "tick" as const, on: "moedas entram" }] : []),
    ...(p.vazam === true ? [{ t: p.em + 0.75, kind: "tick" as const, on: "moedas vazam" }] : []),
  ],
  Desenho: ({ p, f, escuro }) => {
    const at = F(p.em);
    const e = spr(f, at, SPRINGS.glide);
    const T = tiers(p.niveis.length);
    // (K4) a funnel with no tier (an old project's piece without `niveis`): nothing to draw, never a crash
    if (!T.length) return null;
    const cx = W / 2;
    const last = T.at(-1)!;
    const spoutTop = last.y + last.h;
    const floor = H - 40;
    const g = faces(P.a);
    // the tiers settle in from the top one down (a short stagger)
    const tierIn = (i: number) => ramp(f, at + i * 3, at + i * 3 + 10, ease.out);
    const coinsIn =
      p.entram !== true
        ? null
        : Array.from({ length: 60 }, (_, i) => {
            const v = voo(f, at - 6 + i * 3, cx + (rnd(i, 9) - 0.5) * 380, -40, 0, 140, 2200);
            if (!v || v.y > T[0]!.y + 20) return null;
            return <Moeda key={`in${i}`} x={v.x} y={v.y} tamanho={44} giro={v.t * 9 + i} simbolo={p.simbolo} />;
          });
    const leaking =
      p.vazam !== true
        ? null
        : Array.from({ length: 44 }, (_, i) => {
            const gap = T.length > 1 ? i % (T.length - 1 || 1) : 0;
            const side = i % 2 ? 1 : -1;
            const t = T[Math.min(gap, T.length - 1)]!;
            const v = voo(f, at + 10 + i * 4, cx + side * (t.bw + 8), t.y + t.h + 12, side * (130 + rnd(i, 4) * 240), -(160 + rnd(i, 5) * 240), 2400, floor - rnd(i, 6) * 22);
            if (!v) return null;
            return <Moeda key={`out${i}`} x={v.x} y={v.y} tamanho={42} giro={v.pousou ? 0 : v.t * 10 + i} deitada={v.pousou} simbolo={p.simbolo} />;
          });
    return (
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn(e), transform: `translateY(${(1 - e) * 60}px)` }}>
        <div style={{ position: "absolute", left: 90, top: floor - 40, width: W - 180, height: 80, borderRadius: "50%", background: sombraChao(escuro) }} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <linearGradient id="funil-face" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={ou(g.top, g.front)} />
              <stop offset="0.42" stopColor={g.front} />
              <stop offset="1" stopColor={ou(g.side, g.front)} />
            </linearGradient>
          </defs>
          <path d={`M${cx - 32} ${spoutTop - 4} L${cx + 32} ${spoutTop - 4} L${cx + 28} ${spoutTop + 96} L${cx - 28} ${spoutTop + 96} Z`} fill="url(#funil-face)" opacity={tierIn(T.length)} />
          <ellipse cx={cx} cy={spoutTop + 96} rx={28} ry={8} fill={g.side} opacity={tierIn(T.length)} />
          {T.map((t, i) => (
            <g key={i} opacity={tierIn(i)} transform={`translate(0 ${(1 - tierIn(i)) * -40})`}>
              <path d={`M${cx - t.tw} ${t.y} L${cx + t.tw} ${t.y} L${cx + t.bw} ${t.y + t.h} A${t.bw} 24 0 0 1 ${cx - t.bw} ${t.y + t.h} Z`} fill="url(#funil-face)" />
              <ellipse cx={cx} cy={t.y} rx={t.tw} ry={32} fill={tinta("#2a1a10")} stroke={g.top} strokeWidth={5} />
              <ellipse cx={cx} cy={t.y + 6} rx={t.tw - 24} ry={20} fill={tinta("#160d07")} />
            </g>
          ))}
        </svg>
        {T.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: 0, width: W, top: t.y + t.h / 2 - 2, textAlign: "center", fontFamily: fonts.mono, fontWeight: 700, fontSize: 28, letterSpacing: 5, color: P.sobreA, opacity: 0.9 * tierIn(i) }}>
            {p.niveis[i]}
          </div>
        ))}
        {coinsIn}
        {leaking}
      </div>
    );
  },
});
