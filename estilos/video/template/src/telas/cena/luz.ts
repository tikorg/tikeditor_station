import { jeito } from "./jeito";
import { mix } from "./paleta";

/* The drawing's few rules as functions: one light from the top-left, deterministic noise, the swing
   of something that landed, a throw under gravity. Every value is a function of the frame. */

/** One light, from above and a little to the left: the top of a solid is lit, its right side in shadow. */
export const faces = (base: string) => jeito().faces(base);

/** The light's gradient across a flat face: lit at the top-left, darker at the bottom-right. */
export const brilho = (base: string) => jeito().id !== "estudio" ? jeito().degrade(155, base, base) : `linear-gradient(155deg, ${mix(base, "#ffffff", 0.16)} 0%, ${base} 45%, ${mix(base, "#000000", 0.14)} 100%)`;

/** The contact shadow under a thing standing on the floor: falls to the bottom-right (light top-left). */
export const sombraChao = (escuro: boolean) => jeito().id !== "estudio" ? jeito().sombraChao(escuro) : (escuro ? "radial-gradient(ellipse at 56% 50%, rgba(0,0,0,.72), rgba(0,0,0,0) 70%)" : "radial-gradient(ellipse at 56% 50%, rgba(80,55,30,.28), rgba(80,55,30,0) 70%)");

/** The drop shadow of a raised card: offset down and to the right (light top-left). */
export const sombraCartao = (escuro: boolean) => jeito().id !== "estudio" ? jeito().sombra("", escuro) : (escuro ? "14px 30px 60px rgba(0,0,0,.55), 3px 8px 16px rgba(0,0,0,.35)" : "14px 34px 70px rgba(90,60,30,.18), 3px 8px 18px rgba(90,60,30,.08)");

/** Deterministic noise in [0, 1). */
export const rnd = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7 + 0.5) * 43758.5453;
  return x - Math.floor(x);
};

/** Damped swing (degrees) of something that landed at frame `at`. */
export const swing = (f: number, at: number, amp = 9, freq = 2.2, decay = 2.6) => {
  if (f < at) return 0;
  const t = (f - at) / 30;
  return amp * Math.exp(-decay * t) * Math.sin(t * Math.PI * 2 * freq);
};

/**
 * A thing thrown at frame `at` from (x0, y0) with velocity (vx, vy) units/s under gravity `g`
 * (units/s²); it stops on the floor `chao`. null before it starts.
 */
export const voo = (f: number, at: number, x0: number, y0: number, vx: number, vy: number, g = 2600, chao = Infinity) => {
  if (f < at) return null;
  const t = (f - at) / 30;
  const y = y0 + vy * t + 0.5 * g * t * t;
  return { x: x0 + vx * t, y: Math.min(y, chao), t, pousou: y >= chao };
};

/** "12:40" → minutes since midnight. */
export const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** A money value or a unit never breaks from its number at a line end: "R$ 350" stays together. */
export const junto = (texto: string) => texto.replace(/R\$ /g, "R$\u00a0").replace(/(\d) (%|×|mil\b)/g, "$1\u00a0$2");
