import { Easing, interpolate, spring } from "remotion";
import { FPS } from "../theme";

/* Motion as plain functions of the frame. Every value on screen is
   f(frame): nothing here keeps state, so sub-frame sampling (motion blur)
   and re-renders always agree. Frames may be fractional. */

/** Seconds → frame. */
export const F = (seconds: number) => Math.round(seconds * FPS);

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export type SpringConfig = { mass: number; damping: number; stiffness: number };

export const SPRINGS = {
  /** card entrances: a little overshoot */
  soft: { mass: 0.8, damping: 14, stiffness: 120 },
  /** chips, badges, icons: bouncy */
  pop: { mass: 0.6, damping: 10, stiffness: 180 },
  /** fast, almost no overshoot */
  snap: { mass: 0.5, damping: 16, stiffness: 240 },
  /** no overshoot at all: growing panels, layout */
  glide: { mass: 1, damping: 200, stiffness: 170 },
  /** a letter falling into a word */
  drop: { mass: 0.5, damping: 9, stiffness: 190 },
} satisfies Record<string, SpringConfig>;

export const ease = {
  /** camera whip: slow out of the hold, fast through the middle, hard brake */
  whip: Easing.bezier(0.8, 0, 0.15, 1),
  out: Easing.out(Easing.cubic),
  in: Easing.in(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  sine: Easing.inOut(Easing.sin),
};

/** 0 before `at`, then a spring towards 1. */
export const spr = (frame: number, at: number, config: SpringConfig = SPRINGS.soft) =>
  // (K8) um momento que não é número (um documento antigo ou escrito à mão com um tempo em texto) não derruba
  // o quadro com "Frame NaN is not finite": a coisa já está lá. Quem recusa o tempo errado é a ferramenta
  Number.isNaN(at) ? 1 : frame < at ? 0 : spring({ frame: frame - at, fps: FPS, config });

/** 0 → 1 between frames a and b, clamped. */
export const ramp = (frame: number, a: number, b: number, easing?: (n: number) => number) =>
  // a window with no length (a datum said at the very moment its card enters, `pousa` before `entra + 4`) is a
  // step, never "inputRange must be strictly monotonically increasing": that sentence fails the whole render
  !(b > a) ? (frame >= b ? 1 : 0) : interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

/** A number counting from → to between frames a and b. */
export const count = (frame: number, a: number, b: number, from: number, to: number, easing = ease.out) =>
  lerp(from, to, ramp(frame, a, b, easing));

/** How many characters of a text are typed at `frame` (cps = characters per second). */
export const typed = (length: number, frame: number, at: number, cps: number) =>
  Math.max(0, Math.min(length, Math.floor(((frame - at) / FPS) * cps)));

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number; r?: number };

/** A hop from a to b: straight lerp plus a sine arc lifting it `height` px at mid-flight. */
export const hop = (a: Point, b: Point, p: number, height = 120): Point => ({
  x: lerp(a.x, b.x, p),
  y: lerp(a.y, b.y, p) - Math.sin(Math.PI * clamp01(p)) * height,
});

/** One box becoming another: position, size and corner radius eased together. */
export const morphRect = (a: Rect, b: Rect, p: number, arc = 0): Rect => ({
  x: lerp(a.x, b.x, p),
  y: lerp(a.y, b.y, p) - Math.sin(Math.PI * clamp01(p)) * arc,
  w: lerp(a.w, b.w, p),
  h: lerp(a.h, b.h, p),
  r: lerp(a.r ?? 0, b.r ?? 0, p),
});

/** Impact: a squash that rings out. Returns scaleX/scaleY to multiply into a transform. */
export const squash = (frame: number, at: number, amount = 0.16, length = 16) => {
  if (frame < at || frame > at + length) return { sx: 1, sy: 1 };
  const t = (frame - at) / length;
  const k = Math.exp(-4.5 * t) * Math.cos(t * Math.PI * 3.2) * amount;
  return { sx: 1 + k, sy: 1 - k };
};

/** A single bump 0 → 1 → 0 that starts at `at`: for "this just changed" pulses. */
export const bump = (frame: number, at: number, length = 10) =>
  frame < at || frame > at + length ? 0 : Math.sin(Math.PI * ((frame - at) / length));

/** Opacity for an element that enters on a spring `e`: fully visible after 40 % of it. */
export const fadeIn = (e: number) => Math.min(1, e * 2.5);
