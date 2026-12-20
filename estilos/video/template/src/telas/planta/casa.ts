import { sorte, type Solido } from "../espaco";

/* A casa de exemplo da `planta`: em metros, com o meio em 0,0 (9 × 8). Duas suítes, dois banheiros, cozinha aberta
   para a sala e varanda. É um desenho da casa (da biblioteca), nunca o imóvel do cliente. */

/** [x1, z1, x2, z2, altura?] */
export const PAREDES: readonly (readonly [number, number, number, number, number?])[] = [
  [-4.5, -4, 4.5, -4], [4.5, -4, 4.5, 4], [4.5, 4, 0.9, 4], [-4.5, -4, -4.5, 2], [-4.5, 2, -4.5, 4, 0.32], [-4.5, 4, 0.9, 4, 0.32],
  [0.9, -4, 0.9, -2.6], [0.9, -1.6, 0.9, 0.5], [0.9, 1.5, 0.9, 4], [0.9, -0.95, 2.3, -0.95], [3.2, -0.95, 4.5, -0.95], [0.9, 0.95, 1.5, 0.95], [2.4, 0.95, 4.5, 0.95], [2.75, -0.95, 2.75, 0.95],
  [-4.5, 2, -3.4, 2], [0, 2, 0.9, 2],
];

/** Onde a etiqueta de cada cômodo fica. */
export const COMODOS = { cozinha: [-2.35, -2.95], sala: [-2.3, 0.35], varanda: [-1.8, 3.02], quarto1: [2.75, 2.55], quarto2: [2.75, -2.5], banheiro1: [1.85, 0.05], banheiro2: [3.65, 0.05] } as const;
export type Comodo = keyof typeof COMODOS;

export type Movel = Solido & { forma?: "cilindro" | "bola"; brilho?: boolean };

const caixa = (x: number, z: number, w: number, d: number, h: number, cor: string, y = 0, gira?: number): Movel => ({ x, z, w, d, h, cor, y, gira });
const redondo = (x: number, z: number, w: number, h: number, cor: string, y = 0): Movel => ({ x, z, w, d: w, h, cor, y, forma: "cilindro" });
const cadeira = (x: number, z: number, g: number, cor: string): Movel[] => [caixa(x, z, 0.42, 0.42, 0.42, cor, 0, g), caixa(x - Math.sin(g) * 0.19, z - Math.cos(g) * 0.19, 0.42, 0.08, 0.42, cor, 0.42, g)];
const vaso = (x: number, z: number, t: number, i: number): Movel[] => [
  redondo(x, z, 0.36 * t, 0.36 * t, "#d8cfc2"),
  ...[[0, 0, 0.56], [0.17, 0.08, 0.4], [-0.15, 0.1, 0.42], [0.04, -0.17, 0.4]].map(([a, b, r], n): Movel => ({ x: x + a! * t, z: z + b! * t, w: r! * t, d: r! * t, h: r! * t, y: 0.36 * t + 0.01 + sorte(i + n) * 0.14, cor: ["#4c7f4b", "#3b6b3f", "#5c9157", "#477a48"][n]!, forma: "bola" })),
];
/** Uma cama com a cabeceira para trás (deitada = virada para a direita). */
const cama = (x: number, z: number, deitada: boolean, colcha: string): Movel[] => {
  const m = (a: number, b: number, w: number, d: number, h: number, y: number, cor: string) => (deitada ? caixa(x - b, z + a, d, w, h, cor, y) : caixa(x + a, z + b, w, d, h, cor, y));
  return [m(0, 0, 1.75, 2.05, 0.26, 0, "#7a5233"), m(0, 0, 1.68, 1.96, 0.2, 0.26, "#e9e3d8"), m(0, 0.32, 1.76, 1.36, 0.08, 0.46, colcha), m(0, -0.48, 1.76, 0.22, 0.07, 0.46, "#f3eee5"), m(-0.42, -0.78, 0.68, 0.36, 0.14, 0.46, "#fbf9f5"), m(0.42, -0.78, 0.68, 0.36, 0.14, 0.46, "#fbf9f5"), m(0, -1.1, 1.95, 0.12, 0.95, 0, "#8f5f38")];
};
const abajur = (x: number, z: number): Movel[] => [caixa(x, z, 0.46, 0.44, 0.46, "#8f5f38"), { ...redondo(x, z, 0.24, 0.28, "#ffe3b0", 0.46), brilho: true }];

/** Os móveis, em grupos que caem no lugar um depois do outro. */
export const MOVEIS: readonly Movel[][] = [
  [caixa(-2.3, -3.65, 3.5, 0.6, 0.86, "#d8d2c7"), caixa(-2.3, -3.64, 3.54, 0.64, 0.07, "#3b3836", 0.86), caixa(-3.1, -3.62, 0.62, 0.44, 0.02, "#0e1014", 0.93), caixa(-1.5, -3.62, 0.6, 0.4, 0.02, "#b8bdc4", 0.93), caixa(-0.1, -3.58, 0.78, 0.74, 1.3, "#8f949b")],
  [caixa(-2.7, -2.25, 2.3, 0.66, 0.84, "#9a6a3e"), caixa(-2.7, -2.25, 2.4, 0.74, 0.07, "#e6e0d6", 0.84), ...[-3.5, -2.95, -2.4, -1.85].map(x => redondo(x, -1.6, 0.34, 0.6, "#a5672f"))],
  [redondo(-0.35, -1.55, 1.2, 0.72, "#a8713f"), redondo(-0.35, -1.55, 0.3, 0.16, "#e9e3d8", 0.72), ...[0, 1, 2, 3].flatMap(i => cadeira(-0.35 + Math.sin(i * 1.571 + 0.78) * 0.96, -1.55 + Math.cos(i * 1.571 + 0.78) * 0.96, i * 1.571 + 0.78 + Math.PI, "#cdbfa9"))],
  [caixa(-2.4, 0.4, 2, 2.1, 0.03, "#cfc6b6"), caixa(-3.85, 0.4, 0.95, 2.1, 0.34, "#b9ae9d"), caixa(-4.22, 0.4, 0.2, 2.1, 0.4, "#a99d8b", 0.34), caixa(-3.85, -0.75, 0.95, 0.2, 0.54, "#a99d8b"), caixa(-3.85, 1.55, 0.95, 0.2, 0.54, "#a99d8b"), caixa(-3.7, -0.08, 0.74, 0.9, 0.14, "#cbc1b1", 0.34), caixa(-3.7, 0.88, 0.74, 0.9, 0.14, "#cbc1b1", 0.34), caixa(-3.86, 0, 0.2, 0.5, 0.3, "#c2703a", 0.48), redondo(-2.4, 0.4, 0.86, 0.3, "#efeae1", 0.03), redondo(-2.4, 0.4, 0.2, 0.14, "#3b3836", 0.33), caixa(-0.95, 0.1, 0.78, 0.74, 0.34, "#ae5a2b", 0, -0.9), caixa(-0.72, -0.08, 0.74, 0.18, 0.74, "#9a4d22", 0, -0.9), caixa(0.6, 0.1, 0.34, 1.0, 0.4, "#7a5233")],
  [...cama(2.75, -2.7, false, "#b7935f"), ...abajur(4.08, -3.6)],
  [caixa(1.45, -0.6, 0.9, 0.46, 0.72, "#cfc8bc"), redondo(1.45, -0.6, 0.38, 0.07, "#ffffff", 0.72), redondo(2.4, -0.55, 0.4, 0.4, "#f2efea"), caixa(3.45, -0.6, 0.9, 0.46, 0.72, "#cfc8bc"), redondo(3.45, -0.6, 0.38, 0.07, "#ffffff", 0.72), caixa(4.05, 0.45, 0.7, 0.8, 0.05, "#7f9db3")],
  [...cama(3.2, 2.6, true, "#2f4767"), ...abajur(4.15, 1.3), caixa(1.28, 3.1, 0.5, 1.5, 1.1, "#8a5a34")],
  [caixa(-1.9, 3.02, 1.7, 0.8, 0.72, "#b98349"), ...[-2.4, -1.4].flatMap(x => [...cadeira(x, 2.36, 0, "#d8cbb5"), ...cadeira(x, 3.66, Math.PI, "#d8cbb5")]), caixa(0.4, 3.05, 0.62, 1.4, 0.86, "#56524e"), caixa(0.4, 3.05, 0.4, 0.6, 0.03, "#1a1817", 0.86), ...vaso(-4.05, 2.5, 1.1, 1), ...vaso(-4.05, 3.45, 1.2, 5), ...vaso(-3.3, 3.62, 0.9, 9)],
];
