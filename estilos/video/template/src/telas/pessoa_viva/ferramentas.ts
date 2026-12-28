import { clamp01 } from "../../take/math";
import { passa } from "../letreiro";
import type { Cena, Tela2D } from "./quadros";

/* O que os efeitos da pessoa viva usam para pintar (efeitos.ts, na_sala.ts): cor, letra, caixa, desfoque e o tempo. */

export type Tema = {
  marca: string; noite: string; papel: string; tinta: string;
  titulo: string; texto: string; mono: string; mao: string; serifa: string;
};
/** `itens`: só os textos ditos, na ordem. `fichas`: a lista inteira, com a imagem já carregada, o valor e o desenho de cada uma. */
export type Ficha = { texto: string; imagem: HTMLImageElement | null; valor: number | null; desenho: string };
export type Campos = { texto: string; apoio: string; itens: string[]; fichas: Ficha[]; numero: number | null };
export type Pinta = (c: Cena, k: Campos, m: Tema) => void;
export type Ctx = CanvasRenderingContext2D;

/* ---- ferramentas ---- */
export const TAU = Math.PI * 2;
export const acaso = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
export const mola = (s: number, v = 15, m = 8) => (s <= 0 ? 0 : 1 - Math.exp(-m * s) * Math.cos(v * s));
/** entra em `dura` s, fica, sai nos últimos `volta` s */
export const presenca = (c: Cena, entra: number, volta: number, atraso = 0) => passa(c.u, atraso, entra, "saida") * (1 - passa(c.u, c.d - volta, volta, "entrada"));
export const poe = (c: Cena, t: Tela2D, x = 0, y = 0, k = 1, cx = 0, cy = 0) => c.ctx.drawImage(t, cx + (x - 0) - cx * k, cy + y - cy * k, c.W * k, c.H * k);
export const rgb = (h: string): [number, number, number] => { const n = Number.parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const cor = (h: string, a: number) => `rgba(${rgb(h).join(",")},${a.toFixed(3)})`;
export const claro = (h: string) => { const [r, g, b] = rgb(h); return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
export const caixa = (g: Ctx, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
export const letra = (g: Ctx, corpo: number, familia: string, peso = 700, alinha: CanvasTextAlign = "center", base: CanvasTextBaseline = "middle") => { g.font = `${peso} ${corpo.toFixed(1)}px ${familia}`; g.textAlign = alinha; g.textBaseline = base; };
/** o corpo em que `texto` cabe em `larg`, no máximo `max` */
export const cabe = (g: Ctx, texto: string, familia: string, peso: number, larg: number, max: number) => { g.font = `${peso} 100px ${familia}`; return Math.min(max, (larg / Math.max(1, g.measureText(texto).width)) * 100); };
/** quebra em até `n` linhas de largura parecida */
export const quebra = (texto: string, n: number) => {
  const ps = texto.trim().split(/\s+/), alvo = texto.length / n, ls: string[] = [""];
  for (const p of ps) { if (ls.at(-1) && ls.length < n && ls.at(-1)!.length + p.length / 2 > alvo) ls.push(""); ls[ls.length - 1] = `${ls.at(-1)} ${p}`.trim(); }
  return ls;
};
/** (o Safari não tem filtro no canvas) */
export const temFiltro = (g: Ctx): boolean => "filter" in g;
/** fora de foco por `r` px: o filtro quando existe; no Safari, encolher e crescer */
export const borrado = (c: Cena, g: Ctx, t: Tela2D, r: number, n: number) => {
  if (r < 0.5) return void g.drawImage(t, 0, 0, c.W, c.H);
  if (temFiltro(g)) { g.save(); g.filter = `blur(${((r * g.getTransform().a)).toFixed(1)}px)`; g.drawImage(t, 0, 0, c.W, c.H); g.restore(); return; }
  const f = c.folha(n), k = 1 / (1 + r / 3);
  f.ctx.drawImage(t, 0, 0, c.W * k, c.H * k);
  g.drawImage(f.tela, 0, 0, f.tela.width * k, f.tela.height * k, 0, 0, c.W, c.H);
};
export const S = (c: Cena) => Math.min(c.W, c.H) / 1080;
export const lum = (d: Uint8ClampedArray, i: number) => (d[i]! * 0.299 + d[i + 1]! * 0.587 + d[i + 2]! * 0.114) / 255;
export const comum = (c: Cena) => c.ctx.drawImage(c.fundo, 0, 0, c.W, c.H);
export const elaPorCima = (c: Cena) => c.ctx.drawImage(c.pessoa, 0, 0, c.W, c.H);
