import type { NomeDoAdesivo } from "./adesivos";

/* O que as três formas da `videos` dividem: o item, a palavra que cabe, os trechos de um cartão com clipes e o
   destaque da hora. */

export type ItemDosVideos = {
  /** o vídeo (ou a imagem) do cliente neste cartão */
  midia?: string;
  /** a palavra no cartão (uma, curta) */
  palavra?: string;
  /** o segundo em que este cartão vira o destaque (corte seco até ele) */
  em?: number;
  /** mais vídeos que trocam neste cartão, num corte, depois do primeiro */
  clipes?: string[];
  /** o adesivo que pousa em cima do cartão quando ele vira o destaque */
  adesivo?: NomeDoAdesivo;
};

/** O tamanho de letra que cabe numa linha de `largura` px, nunca acima de `max`. */
export const cabe = (texto: string, max: number, largura: number) => Math.min(max, largura / (0.6 * Math.max(1, texto.length)));

export type Trecho = { midia?: string; de: number; ate: number };

/** Os trechos de um cartão: a mídia dele o tempo todo, ou a lista (a mídia e os clipes) trocando em rodízio. */
export const trechosDo = (it: ItemDosVideos, k: number, n: number, em: number, ate: number, passo: number): Trecho[] => {
  const lista = [it.midia, ...(Array.isArray(it.clipes) ? it.clipes : [])].filter((m): m is string => typeof m === "string" && m !== "");
  if (lista.length <= 1) return [{ midia: lista[0], de: em, ate }];
  // um cartão por vez, da direita para a esquerda; cada cartão troca a cada `n × passo`
  const ordem = n - 1 - k;
  const trechos: Trecho[] = [];
  let de = em;
  for (let j = 0; de < ate && j < 400; j++) {
    const troca = Math.min(ate, em + 0.6 + passo * (ordem + n * j));
    if (troca > de) trechos.push({ midia: lista[j % lista.length], de, ate: troca });
    de = troca;
  }
  return trechos;
};

/** O destaque em `t`: o item cujo `em` passou por último (antes do primeiro, -1) e desde quando. */
export const destaqueEm = (itens: ItemDosVideos[], t: number, em: number) => {
  let ativo = -1;
  let desde = em;
  itens
    .map((it, k) => ({ k, em: typeof it.em === "number" && Number.isFinite(it.em) ? it.em : null }))
    .filter((m): m is { k: number; em: number } => m.em !== null)
    .sort((a, b) => a.em - b.em)
    .forEach(m => {
      if (t >= m.em) {
        ativo = m.k;
        desde = m.em;
      }
    });
  return { ativo, desde };
};
