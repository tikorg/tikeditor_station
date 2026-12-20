/* O rosto de frente da `regioes_rosto`, em linha: a metade direita (x > 0), que o desenho espelha. O meio do rosto é
   0,0 (entre os olhos); a testa acaba em -300 e o queixo em 272. É uma ilustração: nenhuma medida clínica. */

export const LADO = {
  cabeca: "M0 -300 C 92 -300, 168 -246, 184 -146 C 192 -96, 190 -44, 184 4",
  mandibula: "M184 4 C 180 78, 170 130, 142 178 C 112 226, 58 268, 0 272",
  orelha: "M186 -18 C 206 -44, 232 -30, 228 6 C 224 44, 208 78, 186 82 M196 -2 C 208 -14, 218 -4, 214 16 C 210 36, 202 50, 194 56",
  palpebra: "M42 -6 C 58 -34, 108 -38, 136 -2",
  baixo: "M42 -6 C 66 16, 108 18, 136 -2",
  dobra: "M44 -24 C 64 -48, 108 -50, 138 -20",
  nariz: "M20 -20 C 16 24, 18 54, 30 78 C 46 86, 44 108, 26 108 C 18 106, 8 112, 0 112",
  narina: "M14 102 C 20 94, 30 94, 34 102",
  labio: "M0 166 C 10 160, 18 156, 26 158 C 44 164, 62 172, 74 180",
  meio: "M0 180 C 24 184, 48 182, 74 180",
  inferior: "M74 180 C 54 204, 24 212, 0 212",
  pescoco: "M124 204 C 122 260, 128 300, 150 340",
} as const;

export const CONTORNO = `${LADO.cabeca} C 180 78, 170 130, 142 178 C 112 226, 58 268, 0 272 C -58 268, -112 226, -142 178 C -170 130, -180 78, -184 4 C -190 -44, -192 -96, -184 -146 C -168 -246, -92 -300, 0 -300 Z`;
export const OLHO = `${LADO.palpebra} C 108 18, 66 16, 42 -6 Z`;
export const SOBRANCELHA = "M28 -52 C 60 -76, 116 -80, 156 -50 C 120 -66, 70 -62, 30 -38 Z";
export const CILIOS = "M58 -24L50 -36M74 -31L69 -45M92 -32L92 -47M109 -27L114 -41M124 -17L133 -29";
export const BOCA = "M-74 180 C -62 172, -44 164, -26 158 C -18 156, -10 160, 0 166 C 10 160, 18 156, 26 158 C 44 164, 62 172, 74 180 C 54 204, 24 212, 0 212 C -24 212, -54 204, -74 180 Z";

const FRONTAL = "M14 -66 C 10 -130, 22 -200, 58 -232 C 100 -246, 140 -204, 152 -150 C 158 -116, 158 -90, 152 -70 C 112 -88, 60 -86, 14 -66 Z";
const CORRUGADOR = "M10 -44 C 18 -58, 34 -66, 56 -70 C 80 -76, 104 -82, 126 -80 C 106 -66, 78 -56, 52 -48 C 34 -42, 20 -36, 12 -34 Z";
const mistura = (a: number, b: number, u: number) => a + (b - a) * u;
const fibras = (n: number, curva: (u: number) => string) => Array.from({ length: n }, (_, i) => curva(i / (n - 1)));
const anel = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

/** O músculo debaixo de cada região: a mancha (`forma`, ou `faixa` com a largura dela) e as fibras. `meio` = não se espelha. */
export type Musculo = { forma?: string; faixa?: [string, number][]; fibras?: string[]; meio?: boolean };
const FRONTAL_M: Musculo = { forma: FRONTAL, fibras: fibras(17, u => `M${mistura(18, 150, u)} ${mistura(-68, -74, u) - Math.sin(u * 3.1) * 12} C ${mistura(16, 154, u)} -130, ${mistura(30, 138, u)} -190, ${mistura(56, 108, u)} -234`) };
const CORRUGADOR_M: Musculo = { forma: CORRUGADOR, fibras: fibras(6, u => `M12 ${mistura(-43, -35, u)} C 46 ${mistura(-66, -48, u)}, 84 ${mistura(-76, -60, u)}, 122 ${mistura(-81, -78, u)}`) };
const ORBICULAR: Musculo = { faixa: [[anel(90, -8, 64, 46), 22]], fibras: [56, 61, 67, 72].map((r, i) => anel(90, -8, r, 38 + i * 5)) };
const ZIGOMATICO: Musculo = { faixa: [["M150 48 C 124 92, 96 134, 78 172", 17], ["M118 44 C 100 86, 80 124, 62 160", 13]], fibras: ["M152 44 C 126 90, 98 132, 80 172", "M146 48 C 120 92, 92 134, 74 170", "M120 42 C 102 84, 82 122, 64 158", "M115 44 C 96 86, 76 124, 58 160"] };
const BOCA_M: Musculo = { meio: true, faixa: [["M-84 182 C -50 140, 50 140, 84 182 C 54 228, -54 228, -84 182 Z", 19]], fibras: [0, 5, 10].map(r => `M${-92 + r} 182 C -50 ${134 + r}, 50 ${134 + r}, ${92 - r} 182 C 54 ${236 - r}, -54 ${236 - r}, ${-92 + r} 182 Z`) };
const MASSETER: Musculo = { forma: "M168 62 C 152 100, 138 140, 128 188 C 144 182, 158 152, 166 118 C 172 96, 174 76, 172 60 Z", fibras: fibras(6, u => `M${mistura(150, 172, u)} ${mistura(84, 62, u)} C ${mistura(144, 168, u)} 112, ${mistura(134, 160, u)} 148, ${mistura(129, 148, u)} ${mistura(186, 168, u)}`) };
const MENTUAL: Musculo = { forma: "M6 222 C 24 222, 38 234, 36 252 C 26 262, 12 266, 4 264 Z", fibras: fibras(4, u => `M${mistura(8, 30, u)} 226 C ${mistura(10, 34, u)} 238, ${mistura(8, 30, u)} 250, ${mistura(6, 24, u)} 260`) };
const NASAL: Musculo = { forma: "M6 2 C 22 6, 32 26, 36 60 C 26 56, 14 54, 4 56 Z", fibras: fibras(5, u => `M${mistura(5, 8, u)} ${mistura(8, 50, u)} C 18 ${mistura(12, 52, u)}, 28 ${mistura(30, 56, u)}, 35 ${mistura(48, 60, u)}`) };

export type Regiao = "testa" | "glabela" | "olhos" | "olheiras" | "macas" | "nariz" | "bigode" | "labios" | "mandibula" | "queixo" | "papada";
export type Area = { cx: number; cy: number; rx: number; ry: number; /** nos dois lados do rosto */ par?: boolean; zoom: number; musculo?: Musculo };

/** Onde fica cada região: a mira, o quanto a câmera chega perto e o músculo debaixo dela. */
export const REGIOES: Record<Regiao, Area> = {
  testa: { cx: 0, cy: -160, rx: 172, ry: 90, zoom: 1.28, musculo: FRONTAL_M },
  glabela: { cx: 0, cy: -50, rx: 46, ry: 42, zoom: 1.9, musculo: CORRUGADOR_M },
  olhos: { cx: 154, cy: -6, rx: 30, ry: 36, par: true, zoom: 1.5, musculo: ORBICULAR },
  olheiras: { cx: 88, cy: 26, rx: 56, ry: 19, par: true, zoom: 1.6, musculo: ORBICULAR },
  macas: { cx: 122, cy: 66, rx: 46, ry: 38, par: true, zoom: 1.4, musculo: ZIGOMATICO },
  nariz: { cx: 0, cy: 48, rx: 50, ry: 74, zoom: 1.6, musculo: NASAL },
  bigode: { cx: 70, cy: 138, rx: 26, ry: 48, par: true, zoom: 1.55, musculo: ZIGOMATICO },
  labios: { cx: 0, cy: 185, rx: 92, ry: 42, zoom: 1.65, musculo: BOCA_M },
  mandibula: { cx: 146, cy: 150, rx: 36, ry: 62, par: true, zoom: 1.35, musculo: MASSETER },
  queixo: { cx: 0, cy: 244, rx: 52, ry: 32, zoom: 1.6, musculo: MENTUAL },
  papada: { cx: 0, cy: 292, rx: 92, ry: 26, zoom: 1.4 },
};
