import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp01, ease, F, ramp } from "../../take";
import { useId } from "react";
import { alpha, FPS, noQuadro, P, PALCO, useQuadro } from "./paleta";
import { jeito } from "./jeito";
import { rnd } from "./luz";
import { CenaContext, type Tom } from "./peca";
import { camera, FUNDE, MERGULHO, type Passagem } from "./regras";

/* The stage and the scene. The stage is full-bleed and per format: the night (a cone of warm light
   from the top, its pool on the floor, dust in the beam) or the paper (a light grid, a soft glow).
   It is never still: the cone sways, the dust drifts, the grid creeps. A scene puts its pieces on
   the 1000 × 1000 square (paleta.ts), pushes the camera in slowly at a constant speed when the scene asks for it (a `foco`, a dive), and comes and
   goes: a cross-fade between two scenes of the same tone, a hard cut between dark and light (a
   light stage half-faded over a dark one shows the dark pieces through it: the "ghost"), or a dive
   into a point of the stage (`mergulho`). */

const DUST = Array.from({ length: 46 }, (_, i) => ({ u: rnd(i) - 0.5, v: rnd(i, 1), r: 1.4 + rnd(i, 2) * 3.2, sp: 0.35 + rnd(i, 3) * 0.8, ph: rnd(i, 4) * 6.28 }));
const BOKEH = Array.from({ length: 7 }, (_, i) => ({ u: rnd(i, 5) - 0.5, v: 0.15 + rnd(i, 6) * 0.7, r: 10 + rnd(i, 7) * 16, sp: 0.18 + rnd(i, 8) * 0.25, ph: rnd(i, 9) * 6.28 }));

export const Palco: React.FC<{ tom: Tom; chao: number }> = ({ tom, chao }) => {
  const f = useCurrentFrame();
  const l = useQuadro();
  const cone = useId();
  const t = f / FPS;
  const Fundo = jeito().Palco;
  if (Fundo) return <Fundo tom={tom} chao={chao} largura={l.width} altura={l.height} escala={l.palco.escala} left={l.palco.left} top={l.palco.top} />;
  if (tom === "claro") {
    const gx = 50 + 12 * Math.sin((2 * Math.PI * t) / 6.5);
    const gy = 46 + 7 * Math.sin((2 * Math.PI * t) / 8.3 + 1);
    return (
      <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
        <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(60,45,30,.06) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(60,45,30,.06) 1.5px, transparent 1.5px)", backgroundSize: "60px 60px", backgroundPosition: `${30 + f * 0.35}px ${f * 0.2}px` }} />
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at ${gx}% ${gy}%, rgba(255,255,255,.8), rgba(255,255,255,0) 70%)` }} />
        {/* the light from the top-left */}
        <AbsoluteFill style={{ background: "linear-gradient(150deg, rgba(255,250,240,.55) 0%, rgba(255,250,240,0) 40%, rgba(120,95,60,.08) 100%)" }} />
        <AbsoluteFill style={{ boxShadow: "inset 0 0 220px rgba(120,95,60,.2)" }} />
      </AbsoluteFill>
    );
  }
  // the cone: from above the frame's top down to the floor, swaying slowly from its top
  const cx = l.palco.left + (PALCO / 2) * l.palco.escala;
  const floor = noQuadro(l, 0, chao).y;
  const top = 130 * l.palco.escala;
  const bottom = 470 * l.palco.escala;
  const sway = 3 * Math.sin((2 * Math.PI * t) / 7.2);
  const breathe = 1 + 0.16 * Math.sin((2 * Math.PI * t) / 3.1);
  const halfAt = (y: number) => top + (bottom - top) * clamp01((y + 40) / (floor + 100));
  return (
    <AbsoluteFill style={{ background: P.night, overflow: "hidden" }}>
      <svg width={l.width} height={l.height} style={{ position: "absolute", inset: 0, filter: `blur(${26 * l.palco.escala}px)` }}>
        <defs>
          <linearGradient id={cone} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd9ad" stopOpacity={0.22 * breathe} />
            <stop offset="0.55" stopColor="#ffcf99" stopOpacity={0.08 * breathe} />
            <stop offset="1" stopColor="#ffcf99" stopOpacity={0} />
          </linearGradient>
        </defs>
        <g transform={`rotate(${sway} ${cx} -40)`}>
          <polygon points={`${cx - top},-40 ${cx + top},-40 ${cx + bottom},${floor + 60} ${cx - bottom},${floor + 60}`} fill={`url(#${cone})`} />
        </g>
      </svg>
      {/* the pool of light on the floor, following the cone */}
      <div style={{ position: "absolute", left: cx - bottom + Math.tan((sway * Math.PI) / 180) * floor, width: bottom * 2, top: floor - 110 * l.palco.escala, height: 240 * l.palco.escala, borderRadius: "50%", background: `radial-gradient(ellipse at 50% 50%, ${alpha("#ffcf99", 0.17 * breathe)}, rgba(0,0,0,0) 70%)` }} />
      {DUST.map((d, i) => {
        const y = ((d.v * floor - f * d.sp * 0.7) % floor + floor) % floor;
        const x = cx + d.u * 2 * halfAt(y) + Math.sin(f / 50 + d.ph) * 14 + Math.tan((sway * Math.PI) / 180) * y;
        const r = d.r * l.palco.escala;
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: "#ffe2bd", opacity: 0.2 + 0.36 * (0.5 + 0.5 * Math.sin(f / 18 + d.ph)) }} />;
      })}
      {BOKEH.map((d, i) => {
        const y = ((d.v * floor - f * d.sp) % floor + floor) % floor;
        const x = cx + d.u * 2 * halfAt(y) + Math.sin(f / 70 + d.ph) * 30;
        const r = d.r * l.palco.escala;
        return <div key={`b${i}`} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,226,189,.22), rgba(255,226,189,0) 70%)" }} />;
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 65% at 50% 42%, rgba(0,0,0,0) 55%, rgba(0,0,0,.62) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ---- the scene ---- */

export type { Passagem };

export const CenaView: React.FC<{
  i: number;
  de: number;
  ate: number;
  tom: Tom;
  chao: number;
  entra: Passagem;
  sai: Passagem;
  mergulho?: { x: number; y: number };
  foco?: { x: number; y: number };
  children: React.ReactNode;
  /** pieces that cover the whole frame (the torch's dark): over the pieces, outside the band's fade */
  cobre?: React.ReactNode;
  /** the card's own fade (a scene with no scene beside it, in a card that enters or leaves with "esmaecer"), 0…1 */
  some?: (f: number) => number;
  /** frames the card's own fade-out takes after `ate` (0 = none): the scene stays that long, its pieces with it */
  resto?: number;
  /** the attributes of the card's box (the whole frame) */
  caixa?: Record<string, string>;
}> = ({ i, de, ate, tom, chao, entra, sai, mergulho, foco, children, cobre, some, resto = 0, caixa }) => {
  const f = useCurrentFrame();
  const l = useQuadro();
  const a = F(de);
  const b = F(ate);
  const first = entra === "funde" ? a - FUNDE + 2 : entra === "mergulho" ? a - 1 : a;
  const last = sai === "mergulho" ? b + 5 : sai === "funde" ? b + 2 : b - 1;
  if (f < first || f > last + resto) return null;
  const o = some ? some(f) : 1;

  // in: a cross-fade, or opening from the dive (fading in, settling from a little closer)
  const inn = entra === "funde" ? ramp(f, a - FUNDE + 2, a + 2, ease.out) : entra === "mergulho" ? ramp(f, a - 1, a + 5, ease.out) : 1;
  const arrive = entra === "mergulho" ? 0.07 * (1 - ramp(f, a - 1, a + 10, ease.out)) : 0;
  // out: the dive flies into its point, then fades under the next scene
  const dive = sai === "mergulho" ? ramp(f, b - MERGULHO, b + 3, ease.in) : 0;
  const gone = sai === "mergulho" ? ramp(f, b - 1, b + 4) : 0;
  const len = Math.max(1, b - a);
  const p = (f - a) / len;
  // the camera: a slow push-in and a small drift, each at a constant speed over the scene, only when
  // the scene asks for it (a `foco`, or a dive at its end); a scene with no focus is still
  const cam = camera(ate - de, !!foco || !!mergulho);
  const alvo = foco ?? { x: PALCO / 2, y: PALCO / 2 };
  const push = 1 + cam.push * p + arrive;
  const drift = (i % 2 ? 1 : -1) * cam.drift * p;
  const origin = noQuadro(l, alvo.x, alvo.y);
  // the dive's point where the camera shows it now (after the push-in and the drift)
  const at = mergulho ? noQuadro(l, mergulho.x, mergulho.y) : origin;
  const into = { x: origin.x + (at.x - origin.x) * push + drift * l.palco.escala, y: origin.y + (at.y - origin.y) * push };
  const band = l.faixa;
  // the pieces' layer fades out above and below the band: nothing reaches the caption or the pill
  const mask = `linear-gradient(to bottom, transparent ${band.top - 22}px, #000 ${band.top}px, #000 ${band.bottom}px, transparent ${band.bottom + 22}px)`;

  // the dive also brings its point to the band's centre: the camera flies INTO it
  const centre = { x: l.width / 2, y: (band.top + band.bottom) / 2 };
  const fly = `translate(${(centre.x - into.x) * Math.min(1, dive * 1.6)}px, ${(centre.y - into.y) * Math.min(1, dive * 1.6)}px) scale(${1 + 3.2 * dive})`;
  return (
    <CenaContext.Provider value={{ tom, de, ate, sai, ficam: resto > 0 }}>
      <AbsoluteFill {...caixa} style={{ opacity: inn * (1 - gone) * o }}>
        <AbsoluteFill style={{ transformOrigin: `${into.x}px ${into.y}px`, transform: fly }}>
          <Palco tom={tom} chao={chao} />
        </AbsoluteFill>
        {/* the band's fade stays on the frame, outside every camera move (the dive included) */}
        <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
          <AbsoluteFill style={{ transformOrigin: `${into.x}px ${into.y}px`, transform: fly }}>
            <AbsoluteFill style={{ transformOrigin: `${origin.x}px ${origin.y}px`, transform: `translateX(${drift * l.palco.escala}px) scale(${push})` }}>
              <div style={{ position: "absolute", left: l.palco.left, top: l.palco.top, width: PALCO, height: PALCO, transformOrigin: "0 0", transform: `scale(${l.palco.escala})` }}>{children}</div>
            </AbsoluteFill>
          </AbsoluteFill>
        </AbsoluteFill>
        {cobre && (
          <AbsoluteFill style={{ transformOrigin: `${into.x}px ${into.y}px`, transform: fly }}>
            <AbsoluteFill style={{ transformOrigin: `${origin.x}px ${origin.y}px`, transform: `translateX(${drift * l.palco.escala}px) scale(${push})` }}>
              <div style={{ position: "absolute", left: l.palco.left, top: l.palco.top, width: PALCO, height: PALCO, transformOrigin: "0 0", transform: `scale(${l.palco.escala})` }}>{cobre}</div>
            </AbsoluteFill>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    </CenaContext.Provider>
  );
};
