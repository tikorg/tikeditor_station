import { FPS, type FormatId } from "../theme";
import type { AoLado } from "./tipos";

/* (CONTRATO_PEDIDOS 153) O bloco que troca centro ↔ lado (B3 do estudo do vídeo de referência, 4:24–4:38,
   medido a 30 fps no vídeo de referência). No centro ele fica no lugar dele, reto, e o vídeo
   por baixo desfoca (se ele `escurece`); no lado ele fica menor e inclinado, e a pessoa nítida. Cada troca cai no
   começo de uma frase. A ida leva 0,33 s (arranca e freia) e o desfoque some nos primeiros 5 quadros dela; a volta
   leva 0,2 s e o desfoque só volta nos últimos 3, quando o bloco chega. A luz leva o dobro do desfoque. */

export const AO_LADO = {
  /** quanto a ida para o lado leva (s) */
  vai: 10 / FPS,
  /** quanto a volta para o centro leva (s) */
  volta: 6 / FPS,
  /** em quanto o desfoque some no começo da ida (s) */
  some: 5 / FPS,
  /** em quanto o desfoque volta no fim da volta (s) */
  chega: 3 / FPS,
  /** a inclinação no lado (graus): para fora, o alto do bloco mais alto do lado de fora */
  inclina: 3,
};

/** O lado de cada formato: o meio (% do quadro) e o tamanho (fração do do bloco). No YouTube, o medido. No Feed, no
    quadrado e no Reels (o vídeo medido é só 16:9), no meio e menor, e nunca mais alto que `abaixoDe` (% do quadro): o
    rosto fica em cima, e um bloco que já está embaixo fica na altura dele. No meio porque o bloco não é sempre centrado
    no lugar dele (o destaque do Feed vai de 1% a 74% com o lugar a 50%: a 27% ele saía do quadro pela esquerda), e
    nunca subindo porque o destaque do Feed fica a 83% e, levado a 56%, cobria o queixo. */
export const LADO_DO_FORMATO: Record<FormatId, { x: number; abaixoDe?: number; tamanho: number }> = {
  youtube: { x: 25, tamanho: 82 },
  quadrado: { x: 50, abaixoDe: 74, tamanho: 72 },
  feed: { x: 50, abaixoDe: 74, tamanho: 72 },
  reels: { x: 50, abaixoDe: 74, tamanho: 60 },
};

/** O lugar do lado de um bloco: o meio, o tamanho (% do do bloco) e a inclinação. `y` ausente = o do bloco (no YouTube),
    ou o do bloco, mas não mais alto que `abaixoDe` (nos outros). */
export const lugarDoLado = (a: AoLado, formato: FormatId, base: { x: number; y: number }) => {
  const p = LADO_DO_FORMATO[formato] ?? LADO_DO_FORMATO.youtube;
  const x = num(a.x) ? a.x : p.x;
  return {
    x,
    y: num(a.y) ? a.y : p.abaixoDe !== undefined ? Math.max(base.y, p.abaixoDe) : base.y,
    tamanho: num(a.tamanho) && a.tamanho > 0 ? a.tamanho : p.tamanho,
    // para fora: à esquerda o alto vai para a esquerda (anti-horário), à direita o contrário
    inclina: num(a.inclina) ? a.inclina : x <= 50 ? -AO_LADO.inclina : AO_LADO.inclina,
  };
};

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const prende = (v: number) => Math.min(1, Math.max(0, v));
/** arranca rápido e freia (o deslize medido) */
const freia = (p: number) => 1 - Math.pow(1 - prende(p), 3);

/** As trocas no relógio do vídeo, em ordem; as tortas ficam de fora. */
export const trocasDe = (a: AoLado | undefined, em: number): number[] =>
  !a || !Array.isArray(a.trocas) ? [] : a.trocas.map(x => (x && num(x.em) && x.em >= 0 ? em + x.em : NaN)).filter(Number.isFinite).sort((x, y) => x - y);

/** Onde o bloco está em `t`: `p` 0 = no centro, 1 = no lado; `desfoque` e `luz`: quanto do "por baixo" vale (1 no
    centro, 0 no lado). Antes da 1ª troca: no centro. */
export const noLadoEm = (trocas: number[], t: number): { p: number; desfoque: number; luz: number } => {
  let p = 0;
  let k = -1;
  for (let i = 0; i < trocas.length && trocas[i]! <= t; i++) {
    // a troca seguinte pode chegar antes deste movimento acabar: ele parte de onde o anterior estava
    const de = p;
    const alvo = i % 2 === 0 ? 1 : 0;
    const ate = i + 1 < trocas.length && trocas[i + 1]! <= t ? trocas[i + 1]! : t;
    p = de + (alvo - de) * freia((ate - trocas[i]!) / (alvo ? AO_LADO.vai : AO_LADO.volta));
    k = i;
  }
  if (k < 0) return { p: 0, desfoque: 1, luz: 1 };
  const desde = t - trocas[k]!;
  if (k % 2 === 0) return { p, desfoque: 1 - prende(desde / AO_LADO.some), luz: 1 - prende(desde / (2 * AO_LADO.some)) };
  // a volta: o desfoque nos últimos quadros antes de chegar; a luz começa junto e leva o dobro (passa da chegada)
  const chegou = desde - AO_LADO.volta;
  return { p, desfoque: prende(1 + chegou / AO_LADO.chega), luz: prende((chegou + AO_LADO.chega) / (2 * AO_LADO.chega)) };
};

/** O `transform` do bloco em `t` (em volta do meio dele, `ox`/`oy` em % do quadro): do lugar dele até o lado,
    menor e inclinado, na fração `p` do caminho. Antes da 1ª troca (ou sem trocas): nenhum. */
export const transformDoLado = (a: AoLado, formato: FormatId, quadro: { width: number; height: number }, em: number, ox: number, oy: number, t: number) => {
  const trocas = trocasDe(a, em);
  if (!trocas.length || t < trocas[0]!) return null;
  const { p } = noLadoEm(trocas, t);
  const l = lugarDoLado(a, formato, { x: ox, y: oy });
  const dx = (((l.x - ox) / 100) * quadro.width * p).toFixed(2);
  const dy = (((l.y - oy) / 100) * quadro.height * p).toFixed(2);
  const k = (1 + (l.tamanho / 100 - 1) * p).toFixed(4);
  return { transformOrigin: `${ox}% ${oy}%`, transform: `translate(${dx}px, ${dy}px) rotate(${(l.inclina * p).toFixed(3)}deg) scale(${k})` };
};
