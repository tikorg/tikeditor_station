import type { Solido } from "../espaco";

/* Os andares da biblioteca (`andares`), em metros, com o meio em 0,0 (9 × 7). Um desenho nosso, nunca o imóvel do
   cliente. Cada um: o piso, o que se pinta no chão, as paredes [x1, z1, x2, z2, altura?] e o que fica em cima. */

export type Piso = { chao: string; manchas?: [number, number, number, number, string][]; paredes: [number, number, number, number, number?][]; coisas: Solido[]; frente?: { fundo: number; cor: string; coisas: Solido[] } };

const c = (x: number, z: number, w: number, d: number, h: number, cor: string, y = 0): Solido => ({ x, z, w, d, h, cor, y });
const VOLTA: Piso["paredes"] = [[-4.5, -3.5, 4.5, -3.5], [-4.5, -3.5, -4.5, 3.5], [4.5, -3.5, 4.5, 3.5], [-4.5, 3.5, 4.5, 3.5]];
const MADEIRA = "#c99a63", PANO = "#efe6d4", VERDE = "#4f7a57", BRANCO = "#f4f1ea", CINZA = "#aeb4bd";
const cama = (x: number, z: number): Solido[] => [c(x, z - 1.25, 2, 0.16, 0.95, MADEIRA), c(x, z, 1.9, 2.3, 0.4, PANO), c(x - 0.46, z - 0.8, 0.72, 0.42, 0.14, BRANCO, 0.4), c(x + 0.46, z - 0.8, 0.72, 0.42, 0.14, BRANCO, 0.4)];
const carro = (x: number, z: number, cor: string): Solido[] => [c(x, z, 1.7, 3.5, 0.5, cor, 0.16), c(x, z + 0.1, 1.45, 1.8, 0.42, "#2b313c", 0.66)];

export const PISOS = {
  sala: {
    chao: "#dfe5d3",
    manchas: [[-1.9, -0.9, 1.7, 1.7, "#b7c3a4"]],
    paredes: [[-4.5, -3.5, 4.5, -3.5], [-4.5, -3.5, -4.5, 3.5], [4.5, -3.5, 4.5, 3.5], [-4.5, 3.5, 4.5, 3.5, 0.3], [-4.5, 0.6, -2.7, 0.6]],
    coisas: [c(-3.4, -3.05, 1.9, 0.6, 0.85, MADEIRA), c(-3.9, -1.7, 0.8, 1.6, 0.85, MADEIRA), c(1.7, -3, 4.2, 0.75, 0.5, MADEIRA), c(3.9, -1.7, 0.75, 1.9, 0.5, MADEIRA), c(-0.1, 0.4, 1.5, 0.9, 0.36, MADEIRA), c(-0.1, 2.2, 1.9, 0.8, 0.5, BRANCO), c(3.9, 2.6, 0.55, 0.55, 1.1, VERDE)],
    frente: { fundo: 2.3, cor: "#f0dfb4", coisas: [c(-2.2, 4.7, 0.8, 0.8, 0.4, MADEIRA), c(0, 4.7, 2, 0.9, 0.45, MADEIRA), c(2.2, 4.7, 0.8, 0.8, 0.4, MADEIRA)] },
  },
  quartos: {
    chao: "#e9e2d2",
    manchas: [[1.6, -3.5, 4.5, 0.2, "#d3dbdc"]],
    paredes: [...VOLTA, [-1.4, -3.5, -1.4, 1.2], [1.6, -3.5, 1.6, 2.2], [1.6, 0.2, 4.5, 0.2]],
    coisas: [...cama(-3, -1.9), ...cama(0.1, -1.9), c(-3.5, 2.7, 1.3, 0.7, 0.6, MADEIRA), c(-1.4, 2.5, 0.7, 0.7, 0.8, VERDE), c(3.9, -1.5, 0.8, 1.9, 0.5, BRANCO), c(2.3, -3, 0.8, 0.6, 0.7, BRANCO), c(3.6, 2.6, 1.4, 1, 0.65, MADEIRA)],
  },
  consultorios: {
    chao: "#e3e9ec",
    manchas: [[-4.5, 0.9, 4.5, 3.5, "#d2dde2"]],
    paredes: [...VOLTA, [-1.5, -3.5, -1.5, 0.9], [1.5, -3.5, 1.5, 0.9], [-4.5, 0.9, -2.6, 0.9], [-1.5, 0.9, 0.4, 0.9], [1.5, 0.9, 3.4, 0.9]],
    coisas: [...[-3, 0, 3].flatMap(x => [c(x, -2.9, 2.1, 0.8, 0.62, BRANCO), c(x - 0.2, -1.2, 1.5, 0.65, 0.72, MADEIRA), c(x - 0.2, -0.35, 0.5, 0.5, 0.5, CINZA)]), c(-2.9, 2.8, 2.2, 0.7, 0.5, CINZA), c(3, 2.3, 1.9, 0.75, 1, MADEIRA), c(-0.6, 2.9, 0.6, 0.6, 1, VERDE)],
  },
  escritorio: {
    chao: "#ddd9e2",
    manchas: [[-4.5, -3.5, -1.3, 3.5, "#cfd6e2"]],
    paredes: [...VOLTA, [-1.3, -3.5, -1.3, 1.6]],
    coisas: [c(-3, -0.9, 1.4, 2.8, 0.72, MADEIRA), ...[-1.8, -0.9, 0].flatMap(z => [c(-4, z, 0.45, 0.45, 0.5, CINZA), c(-2, z, 0.45, 0.45, 0.5, CINZA)]), ...[-2.3, 0, 2.3].flatMap(z => [0.7, 3.2].flatMap(x => [c(x, z, 1.7, 0.75, 0.72, MADEIRA), c(x, z - 0.15, 0.6, 0.1, 0.4, "#3a4150", 0.72), c(x, z + 0.75, 0.45, 0.45, 0.5, CINZA)])), c(-3.6, 2.8, 0.6, 0.6, 1, VERDE)],
  },
  garagem: {
    chao: "#8f949d",
    manchas: [-2.9, -0.95, 1, 2.95].map(x => [x + 0.94, -3.1, x + 1.0, 1, "#e9ecf0"]) as [number, number, number, number, string][],
    paredes: [[-4.5, -3.5, 4.5, -3.5], [-4.5, -3.5, -4.5, 3.5], [4.5, -3.5, 4.5, 3.5]],
    coisas: [...carro(-2.95, -1.2, "#c9ced6"), ...carro(-1, -1.2, "#5b7fae"), ...carro(2.95, -1.2, "#b8625a"), c(-4.1, 2.9, 0.4, 0.4, 1, CINZA), c(4.1, 2.9, 0.4, 0.4, 1, CINZA)],
  },
} satisfies Record<string, Piso>;
export type TipoDePiso = keyof typeof PISOS;
