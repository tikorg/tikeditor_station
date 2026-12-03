import { Easing, interpolate } from "remotion";

/* O desenho congelado de um cartão da marca (2026-11-24). O dono: um deploy nunca pode mudar um cartão guardado
   ("isso não pode acontecer"); "essas peças comuns da estação a gente não deveria salvar?".

   Este arquivo é o que um cartão usa para DESENHAR e que não liga o cartão ao vídeo: as curvas, as rampas, as
   molas como números, as contas de cor. Quando um cartão da marca é registrado (`projeto tela nova`), a estação
   copia este arquivo para a pasta dele como `desenho.ts`, e ele vai junto para o banco: daí em diante aquela
   cópia é do cartão e nenhum deploy mexe nela. O que liga o cartão ao vídeo (o lugar no quadro, o tempo do
   vídeo, a marca da conta, o editor) fica vivo, no `kit_do_cartao.ts`.

   Só importa de "remotion". Nada aqui lê o relógio do vídeo (FPS): `F` e `spr` são do kit. */

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export type SpringConfig = { mass: number; damping: number; stiffness: number };

/** As molas, como números: entram em `spr(frame, em, SPRINGS.pop)` do kit. */
export const SPRINGS = {
  soft: { mass: 0.8, damping: 14, stiffness: 120 },
  pop: { mass: 0.6, damping: 10, stiffness: 180 },
  snap: { mass: 0.5, damping: 16, stiffness: 240 },
  glide: { mass: 1, damping: 200, stiffness: 170 },
  drop: { mass: 0.5, damping: 9, stiffness: 190 },
} satisfies Record<string, SpringConfig>;

export const ease = {
  whip: Easing.bezier(0.8, 0, 0.15, 1),
  out: Easing.out(Easing.cubic),
  in: Easing.in(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  sine: Easing.inOut(Easing.sin),
};

/** 0 → 1 entre os quadros a e b, preso nas pontas; uma janela sem largura é um degrau. */
export const ramp = (frame: number, a: number, b: number, easing?: (n: number) => number) =>
  !(b > a) ? (frame >= b ? 1 : 0) : interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

/** Um número contando de `from` a `to` entre os quadros a e b. */
export const count = (frame: number, a: number, b: number, from: number, to: number, easing = ease.out) =>
  lerp(from, to, ramp(frame, a, b, easing));

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number; r?: number };

/** Um pulo de a para b: a reta mais um arco de `height` px no meio. */
export const hop = (a: Point, b: Point, p: number, height = 120): Point => ({
  x: lerp(a.x, b.x, p),
  y: lerp(a.y, b.y, p) - Math.sin(Math.PI * clamp01(p)) * height,
});

/** Uma caixa virando outra: lugar, tamanho e canto juntos. */
export const morphRect = (a: Rect, b: Rect, p: number, arc = 0): Rect => ({
  x: lerp(a.x, b.x, p),
  y: lerp(a.y, b.y, p) - Math.sin(Math.PI * clamp01(p)) * arc,
  w: lerp(a.w, b.w, p),
  h: lerp(a.h, b.h, p),
  r: lerp(a.r ?? 0, b.r ?? 0, p),
});

/** Um impacto que amassa e volta: sx/sy para multiplicar no transform. */
export const squash = (frame: number, at: number, amount = 0.16, length = 16) => {
  if (frame < at || frame > at + length) return { sx: 1, sy: 1 };
  const t = (frame - at) / length;
  const k = Math.exp(-4.5 * t) * Math.cos(t * Math.PI * 3.2) * amount;
  return { sx: 1 + k, sy: 1 - k };
};

/** 0 → 1 → 0 a partir de `at`: o pulso de "isto acabou de mudar". */
export const bump = (frame: number, at: number, length = 10) =>
  frame < at || frame > at + length ? 0 : Math.sin(Math.PI * ((frame - at) / length));

/** A opacidade de quem entra numa mola `e`: inteiro depois de 40 % dela. */
export const fadeIn = (e: number) => Math.min(1, e * 2.5);

const hex = (value: string) => {
  const v = value.replace("#", "");
  const full = v.length === 3 ? v.split("").map(ch => ch + ch).join("") : v;
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
};
const toHex = (rgb: number[]) => "#" + rgb.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0")).join("");
/** `a` misturada com `b` por `p` (0 = a, 1 = b). */
export const mix = (a: string, b: string, p: number) => toHex(hex(a).map((n, i) => n + (hex(b)[i]! - n) * p));
/** Uma cor com transparência. */
export const alpha = (color: string, a: number) => `rgba(${hex(color).join(",")},${a})`;
/** A luminância de uma cor, de 0 (preto) a 1 (branco). */
export const luminance = (color: string) => {
  const [r, g, b] = hex(color).map(n => {
    const s = n / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
