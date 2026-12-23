/* A CONTA DO VERSUS: um relógio só para os dois lados, e quantas vezes cada um já fez a coisa dele. Só depende do segundo
   pedido. O que cresce na tela (o número e a pilha) sai sempre da mesma conta. */

/** `de` e `ate`: o que ele marca; `em` e `fim`: os segundos em que começa e acaba. */
export type Relogio = { de?: number; ate: number; em: number; fim: number };
export type Lado = {
  nome: string;
  /** a conta no fim do relógio */
  total: number;
  /** quanto entra de cada vez (padrão 1) */
  passo?: number;
  rotulo?: string;
  prefixo?: string;
  sufixo?: string;
  pose?: string;
  coisa?: string;
  imagem?: string;
  destaque?: boolean;
};

/** O relógio começa devagar, para os primeiros dias serem lidos, e acelera. */
const CURVA = 1.3;
/** Mais que isso na pilha vira mancha: cada coisa passa a valer mais de uma vez. */
export const MAX_NA_PILHA = 60;

const fatia = (t: number, { em, fim }: Relogio) => Math.min(1, Math.max(0, (t - em) / Math.max(0.01, fim - em)));
/** Quanto do relógio já correu (0 a 1). */
export const correu = (t: number, r: Relogio): number => fatia(t, r) ** CURVA;
/** O segundo em que essa parte do relógio (0 a 1) chega. */
export const segundoDe = (parte: number, r: Relogio): number => r.em + (r.fim - r.em) * parte ** (1 / CURVA);
/** O que o relógio marca: um número inteiro. */
export const marcaDe = (t: number, r: Relogio): number => {
  const de = r.de ?? 0;
  return Math.floor(de + (r.ate - de) * correu(t, r) + 1e-6);
};

/** Quantas vezes o lado soma até o fim. */
export const vezesDoLado = ({ total, passo }: Lado): number => Math.max(0, Math.ceil(total / (passo && passo > 0 ? passo : 1) - 1e-9));
/** Quantas já somou: a última é a do fim do relógio. */
export const somouEm = (t: number, lado: Lado, r: Relogio): number => Math.floor(vezesDoLado(lado) * correu(t, r) + 1e-6);
/** O número na tela. */
export const contaEm = (t: number, lado: Lado, r: Relogio): number => Math.min(lado.total, somouEm(t, lado, r) * (lado.passo && lado.passo > 0 ? lado.passo : 1));
/** O segundo da soma `i` (de 1 em diante). */
export const segundoDaSoma = (i: number, lado: Lado, r: Relogio): number => segundoDe(i / vezesDoLado(lado), r);

/** Quanto vale uma coisa da pilha: o MESMO valor nos dois lados, ou a pilha mentiria. */
export const valeNaPilha = (lados: Lado[]): number => {
  const passo = Math.max(...lados.map(l => (l.passo && l.passo > 0 ? l.passo : 1)));
  const maior = Math.max(...lados.map(l => l.total));
  return Math.max(passo, maior / MAX_NA_PILHA);
};
export const naPilha = (total: number, vale: number): number => (total > 0 ? Math.max(1, Math.round(total / vale)) : 0);

/** O maior tamanho em que `n` coisas cabem empilhadas na área, até `teto`. */
export const tamanhoDaPilha = (n: number, larg: number, alto: number, teto: number): number => {
  for (let tam = teto; tam > 12; tam -= 2) {
    const cols = Math.floor(larg / tam);
    if (cols > 0 && Math.ceil(n / cols) * tam * 0.86 <= alto) return tam;
  }
  return 12;
};
/** Onde fica a coisa `i` da pilha: fileiras de baixo para cima (x da esquerda, y para cima a partir do chão), no meio dela. */
export const lugarNaPilha = (i: number, tam: number, larg: number): { x: number; y: number } => {
  const cols = Math.max(1, Math.floor(larg / tam));
  const fila = Math.floor(i / cols);
  return { x: ((i % cols) + 0.5) * tam, y: fila * tam * 0.86 + tam / 2 };
};
