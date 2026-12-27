/* As contas da direção (direcao.tsx), sem React: o recuo antes de agir e a ponta que chega depois. */

/** O que o corpo faz num instante: `y` (para cima é negativo, em partes do tamanho dele) e o quanto ele estica. */
export type Gesto = { y: number; sx: number; sy: number };
export const PARADO: Gesto = { y: 0, sx: 1, sy: 1 };
/** Quanto o recuo leva antes da batida (s): comece a palavra em `em`, o recuo começa sozinho antes dela. */
export const RECUO = 0.3;
/** Um pulo com peso, cuja batida é em `em`: recua em 0,3 s, dispara, passa do ponto e assenta em ~0,9 s. `forca` 1 = um
    salto de um quinto do tamanho; 0,3 = um aceno. */
export const pulo = (t: number, em: number, forca = 1): Gesto => {
  const u = t - em;
  if (u <= -RECUO || u > 1.5) return PARADO;
  if (u < 0) {
    // encolhe devagar e segura um instante no fundo
    const p = 1 - (1 - (u + RECUO) / RECUO) ** 2.4;
    return { y: 0.05 * p * forca, sx: 1 + 0.09 * p * forca, sy: 1 - 0.13 * p * forca };
  }
  // do fundo do recuo até o alto, e de volta ao lugar, sem quina na emenda
  const some = Math.exp(-3.4 * u);
  const giro = u * 6.4;
  const y = (0.05 * Math.cos(giro) - 0.32 * Math.sin(giro)) * some;
  const estica = (-0.13 * Math.cos(giro * 1.55) + 0.2 * Math.sin(giro * 1.55)) * some;
  return { y: y * forca, sx: 1 - 0.7 * estica * forca, sy: 1 + estica * forca };
};
/** Vários pulos no mesmo corpo (cada um `[em, forca]`). */
export const pulos = (t: number, lista: [em: number, forca: number][]): Gesto =>
  lista.map(([em, forca]) => pulo(t, em, forca)).reduce((a, b) => ({ y: a.y + b.y, sx: a.sx * b.sx, sy: a.sy * b.sy }), PARADO);

const AMOSTRAS = 18;
/** Onde está a ponta de uma coisa presa em algo que se move como `onde(t)`. `solta` 0 = colada no corpo, 1 = a ponta de um
    fio comprido: ela chega depois, passa do lugar e balança até parar. */
export const atrasa = (onde: (t: number) => number, t: number, solta = 1): number => {
  if (solta <= 0) return onde(t);
  const alcance = 0.75 * solta;
  let soma = 0;
  let peso = 0;
  for (let i = 0; i < AMOSTRAS; i++) {
    const s = ((i + 0.5) / AMOSTRAS) * alcance;
    // a resposta de um pêndulo amortecido: nada na hora, um atraso, e um pouco de volta
    const p = Math.sin((s / alcance) * Math.PI * 1.55) * Math.exp((-2.2 * s) / alcance);
    soma += onde(t - s) * p;
    peso += p;
  }
  return soma / peso;
};
