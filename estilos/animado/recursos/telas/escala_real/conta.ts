/* A CONTA DA ESCALA: onde a câmera está em cada segundo e quantas vezes uma coisa cabe na outra. Tudo sai das alturas:
   o "4×" nunca é escrito à mão. Só depende do segundo pedido. */

export type Coisa = {
  nome: string;
  /** a altura, na unidade da `medida` (metros, se nada for dito) */
  valor: number;
  /** o segundo em que a câmera recua para ela (o da primeira é o começo) */
  em: number;
  desenho?: string;
  imagem?: string;
  /** largura ÷ altura da `imagem` */
  proporcao?: number;
  /** a frase depois do "4×": "mais alta que a pirâmide" */
  compara?: string;
  som?: string;
};
/** `texto`: até onde vai, para a direita, a coluna do número grande; `baixo`: o y em que ela acaba. */
export type Palco = { W: number; H: number; chao: number; topo: number; texto: number; baixo: number };
/** A câmera parada numa coisa: px por unidade, e onde ela e a anterior ficam no quadro. */
export type Etapa = { s: number; nova: number; velha: number };

/** O espaço da régua à direita, e a folga entre uma coisa e outra. */
const REGUA = 150;
const FOLGA = 30;
/** O nome e a altura, em cima de cada coisa. */
const ROTULO = 130;

/** Cada coisa cabe inteira ao lado da anterior, sem tocar no número grande: ou fica à direita dele, ou embaixo.
    `larguras` na mesma unidade das alturas. */
export const etapasDe = (coisas: Coisa[], larguras: number[], { W, H, chao, topo, texto, baixo }: Palco): Etapa[] => {
  const alto = chao - topo;
  const centro = W * (W > H ? 0.67 : 0.72);
  return coisas.map(({ valor }, i) => {
    if (!i) return { s: Math.min((alto * 0.5) / valor, (W * 0.6) / larguras[0]!), nova: W / 2, velha: W / 2 };
    const antes = coisas[i - 1]!.valor;
    const [la, lb] = [larguras[i - 1]!, larguras[i]!];
    const maior = Math.max(valor, antes);
    const aoLado = Math.min((alto * 0.93) / maior, (2 * (centro - texto)) / lb, (W - REGUA - texto) / lb);
    const embaixo = (chao - baixo - ROTULO) / maior;
    // quase do mesmo tamanho: a anterior também não pode entrar no número
    const perto = Math.max(valor / antes, antes / valor) < 2.2;
    const s = Math.min(perto ? embaixo : Math.max(aoLado, embaixo), (W - REGUA - 3 * FOLGA) / (la + lb));
    const nova = Math.min(W - REGUA - (lb * s) / 2, Math.max(centro, la * s + (lb * s) / 2 + 2 * FOLGA));
    const velha = Math.max((la * s) / 2 + FOLGA, Math.min(W * (W > H ? 0.38 : 0.27), nova - ((la + lb) / 2) * s - FOLGA));
    return { s, nova, velha };
  });
};

/** Onde cada coisa está no chão, em unidades. */
export const lugaresDe = (etapas: Etapa[]): number[] => {
  const x = [0];
  for (let i = 1; i < etapas.length; i++) x.push(x[i - 1]! + (etapas[i]!.nova - etapas[i]!.velha) / etapas[i]!.s);
  return x;
};

/** A câmera entre a etapa `i - 1` e a `i` (`p` de 0 a 1): o recuo é por igual em proporção, e a coisa que já estava
    desliza em linha reta até o lugar dela. Devolve px por unidade e o x (em unidades) do meio do quadro. */
export const cameraEm = (etapas: Etapa[], lugares: number[], i: number, p: number, W: number): { s: number; x: number } => {
  const b = etapas[i]!;
  if (!i) return { s: b.s, x: lugares[0]! };
  const a = etapas[i - 1]!;
  const s = a.s * (b.s / a.s) ** p;
  const naTela = a.nova + (b.velha - a.nova) * p;
  return { s, x: lugares[i - 1]! - (naTela - W / 2) / s };
};

/** Quantas vezes `valor` é `base`, como se lê: "~4×", "2,5×", "22×". O "~" só quando foi arredondado. */
export const vezesDe = (valor: number, base: number, lingua = "pt-BR"): string => {
  const r = valor / base;
  const n = Math.round(r);
  const inteiro = r >= 10 || Math.abs(r - n) / r < 0.04;
  const v = inteiro ? n : Math.round(r * 10) / 10;
  return `${Math.abs(v - r) / r > 0.005 ? "~" : ""}${v.toLocaleString(lingua)}×`;
};

/** As marcas da régua, em vezes da coisa anterior: até cinco, e a última é o topo da nova. */
export const marcasDe = (valor: number, base: number): number[] => {
  const r = valor / base;
  if (r <= 1) return [1];
  const dez = 10 ** Math.floor(Math.log10(r));
  const passo = [dez / 10, dez / 5, dez / 2, dez, dez * 2, dez * 5].find(p => p >= 1 && r / p <= 5.5) ?? 1;
  const marcas = Array.from({ length: Math.floor(r / passo) }, (_, k) => (k + 1) * passo).filter(m => m < r * 0.94);
  if (passo > 1 && r / passo < 40 && !marcas.includes(1) && 1 / r > 0.08) marcas.unshift(1);
  return [...marcas, r];
};
