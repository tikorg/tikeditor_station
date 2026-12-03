import { bump, F, ramp } from "../../../take";
import { alpha, fonts, P } from "../paleta";
import { faces, sombraChao } from "../luz";
import { degrade, jeito, sombra, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A business's front (a shop, a barbershop, a bakery, an office), a small solid building lit from
   the top-left (the roof's top lit, the right wall in shadow), a neon sign on the roof that lights up
   on its word and then hums, windows lighting one after the other, a door in the brand's colour.
   640 × 760 units. */

export type Fachada = Base & {
  tipo: "fachada";
  /** The sign: "BARBEARIA", "PADARIA", "ADVOCACIA" (short: up to ~12 letters). */
  placa: string;
  /** The word the neon lights (default em + 0.3). */
  acendeEm?: number;
  /** A word the sign flashes again (it is named). */
  piscaEm?: number;
};

const W = 640;
const H = 760;

export const fachada = peca<Fachada>({
  tamanho: () => ({ w: W, h: H }),
  camada: "base",
  entrada: "sobe",
  tempos: p => [...(p.acendeEm !== undefined ? [p.acendeEm] : []), ...(p.piscaEm !== undefined ? [p.piscaEm] : [])],
  sons: p => [{ t: p.acendeEm ?? p.em + 0.3, kind: "switch", on: "neon" }],
  Desenho: ({ p, f, escuro }) => {
    const on = F(p.acendeEm ?? p.em + 0.3);
    // the neon: a stutter when it lights, then a slow hum
    const neon = f < on ? 0 : f < on + 3 ? 0.4 : f < on + 5 ? 0.1 : 1;
    const hum = 1 + 0.12 * Math.sin(f / 7) + (p.piscaEm !== undefined ? 0.6 * bump(f, F(p.piscaEm), 14) : 0);
    const roof = faces(t("#cfc6b8"));
    const wall = faces(t("#e8e1d4"));
    const ox = 50;
    const oy = 110;
    const win = (i: number) => ramp(f, F(p.em) + 5 + i * 4, F(p.em) + 11 + i * 4);
    const Janela = ({ x, y, i }: { x: number; y: number; i: number }) => (
      <div style={{ position: "absolute", left: x, top: y, width: 114, height: 96, borderRadius: 8, background: t("#d6cdbf"), padding: 7 }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 4, overflow: "hidden", background: t("#2a241f") }}>
          <div style={{ position: "absolute", inset: 0, opacity: win(i), background: jeito().id === "neon" ? P.aHi : degrade(180, "#ffe7bd", "#ffc173"), boxShadow: jeito().id === "neon" ? `0 0 24px ${P.aNoite}` : "none" }} />
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 5, background: t("#d6cdbf"), transform: "translateX(-50%)" }} />
          <div style={{ position: "absolute", left: -20, top: -10, width: 40, height: 140, background: jeito().id === "estudio" ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.0)", transform: "rotate(28deg)" }} />
        </div>
      </div>
    );
    return (
      <>
        <div style={{ position: "absolute", left: 20, top: H - 70, width: W - 20, height: 90, borderRadius: "50%", background: sombraChao(escuro) }} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id="fachada-luz" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity={0.25} />
              <stop offset="1" stopColor="#000" stopOpacity={0.16} />
            </linearGradient>
          </defs>
          {/* roof: the top lit, the right end in shadow */}
          <polygon points={`${ox - 10},${oy} ${ox + 530},${oy} ${ox + 590},${oy - 32} ${ox + 50},${oy - 32}`} fill={roof.top} />
          <polygon points={`${ox + 530},${oy} ${ox + 590},${oy - 32} ${ox + 590},${oy + 4} ${ox + 530},${oy + 36}`} fill={roof.side} />
          <rect x={ox - 10} y={oy} width={540} height={36} fill={roof.front} />
          {/* the walls */}
          <polygon points={`${ox + 520},${oy + 36} ${ox + 580},${oy + 8} ${ox + 580},${oy + 508} ${ox + 520},${oy + 536}`} fill={wall.side} />
          <rect x={ox} y={oy + 36} width={520} height={500} fill={wall.front} />
          {jeito().id === "estudio" && <rect x={ox} y={oy + 36} width={520} height={500} fill="url(#fachada-luz)" />}
          <rect x={ox + 120} y={oy - 26} width={10} height={20} fill={t("#3b332c")} />
          <rect x={ox + 390} y={oy - 26} width={10} height={20} fill={t("#3b332c")} />
        </svg>
        {/* the sign */}
        <div style={{ position: "absolute", left: ox + 50, top: oy - 104, width: 420, height: 76, borderRadius: 14, background: t("#1d1915"), border: `2px solid ${t("#3b332c")}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: neon ? `0 0 ${50 * hum}px ${alpha(P.aNoite, 0.38 * neon)}` : sombra("6px 10px 20px rgba(0,0,0,.4)") }}>
          <span style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: (p.placa ?? "").length > 11 ? 30 : 36, letterSpacing: 6, color: neon ? P.aHi : t("#4a4038"), textShadow: neon ? `0 0 ${18 * hum}px ${alpha(P.aNoite, 0.9 * neon)}` : "none", whiteSpace: "nowrap" }}>{p.placa}</span>
        </div>
        <Janela x={ox + 38} y={oy + 90} i={0} />
        <Janela x={ox + 203} y={oy + 90} i={1} />
        <Janela x={ox + 368} y={oy + 90} i={2} />
        <Janela x={ox + 38} y={oy + 260} i={3} />
        <Janela x={ox + 368} y={oy + 260} i={4} />
        {/* the door in the brand's colour */}
        <div style={{ position: "absolute", left: ox + 190, top: oy + 290, width: 140, height: 246, borderRadius: "14px 14px 0 0", background: jeito().id === "estudio" ? `linear-gradient(155deg, ${faces(P.a).top}, ${P.a} 50%, ${faces(P.a).side})` : P.a, padding: "9px 9px 0" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: "8px 8px 0 0", background: degrade(160, t("#3a312a"), t("#1b1612")), position: "relative" }}>
            <div style={{ position: "absolute", left: 92, top: 120, width: 10, height: 34, borderRadius: 5, background: t("#c9bfb1") }} />
          </div>
        </div>
      </>
    );
  },
});
