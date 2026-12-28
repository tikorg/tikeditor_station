/* As contas do MURAL NA BATIDA, sem React e sem memória: o que cada cena pede, o que não cabe no tempo dela e onde cada
   cartão mora em cada formato. */

export const JEITOS = ["estoura", "numero", "suga", "entra", "assina"] as const;
export type Jeito = (typeof JEITOS)[number];
export type Item = { midia?: string; texto?: string };
export type Cena = { em: number; jeito: Jeito; itens?: Item[]; texto?: string; linha?: string; passo?: number; midia?: string };
export type CenaNoTempo = Cena & { i: number; ate: number; passo: number; itens: Item[] };

export const MAX_ITENS = 15;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const caminho = (texto = "") => [...texto.trim()].length;

/** As cenas em ordem, cada uma até a seguinte. `passo`: o tempo de UMA batida da música (0,5 s sem ele). */
export const cenas = (lista: Cena[] | undefined, ate: number): CenaNoTempo[] => {
  const l = [...(lista ?? [])].filter(x => x && num(x.em)).sort((a, b) => a.em - b.em);
  return l.map((x, i) => ({ ...x, i, ate: l[i + 1]?.em ?? ate, passo: num(x.passo) && x.passo > 0.2 ? x.passo : 0.5, itens: (x.itens ?? []).filter(Boolean).slice(0, MAX_ITENS) }));
};

/** Os cartões do `estoura` chegam em levas: 4 na primeira batida e 3 em cada uma das seguintes. */
export const levaDe = (k: number) => (k < 4 ? 0 : 1 + Math.floor((k - 4) / 3));
/** Quanto depois do começo da leva o cartão `k` sai (s): um atrás do outro, bem junto. */
export const chegaEm = (c: Pick<CenaNoTempo, "em" | "passo">, k: number) => c.em + levaDe(k) * c.passo + (k < 4 ? k : (k - 4) % 3) * 0.034;
/** Quando o algarismo `k` do `numero` pousa: um a cada meia batida. */
export const pousaEm = (c: Pick<CenaNoTempo, "em" | "passo">, k: number) => c.em + (k * c.passo) / 2;

/** O tempo mínimo de cada cena (s). */
export const minimo = (c: CenaNoTempo): number => {
  if (c.jeito === "estoura") return Math.max(1, levaDe(Math.max(0, c.itens.length - 1)) * c.passo + 0.5);
  if (c.jeito === "numero") return (caminho(c.texto) * c.passo) / 2 + (c.itens.length ? c.passo : 0) + 1.2;
  return { suga: 0.9, entra: 1.6, assina: 1.4 }[c.jeito] ?? 1;
};

/** O que está errado, por cena, com o que mudar. Vazio = pode desenhar. */
export const erros = (lista: Cena[] | undefined, em: number, ate: number): string[] => {
  const e: string[] = [], cs = cenas(lista, ate);
  if (!cs.length) return ["`cenas` está vazia: escreva de 1 a 8, { em, jeito, … }"];
  if (cs.length > 8) e.push(`são ${cs.length} cenas: até 8`);
  cs.forEach((c, i) => {
    const n = `cena ${i + 1} (${String(c.jeito)})`;
    if (!JEITOS.includes(c.jeito)) return void e.push(`${n}: esse jeito não existe. Há: ${JEITOS.join(", ")}`);
    if (c.em < em - 0.01 || c.em >= ate) e.push(`${n}: o "em" cai fora do cartão`);
    if (c.ate - c.em < minimo(c) - 0.02) e.push(`${n}: tem ${(c.ate - c.em).toFixed(2)} s e precisa de ${minimo(c).toFixed(2)}: adie a próxima ou tire itens`);
    if (c.jeito === "estoura" && c.itens.length < 3) e.push(`${n}: \`itens\` vai de 3 a ${MAX_ITENS} ({ midia } ou { texto })`);
    if (c.jeito === "numero" && (!caminho(c.texto) || caminho(c.texto) > 6)) e.push(`${n}: \`texto\` é o número, de 1 a 6 sinais ("2026", "+300")`);
    if (c.jeito === "entra" && cs[i - 1]?.jeito !== "suga") e.push(`${n}: a câmera entra na tela que a \`suga\` trouxe: ponha uma \`suga\` logo antes`);
    if (c.jeito === "suga" && !cs.slice(0, i).some(x => x.jeito === "estoura" || x.jeito === "numero")) e.push(`${n}: não há nada para puxar: um \`estoura\` ou um \`numero\` vem antes`);
    if ((c.linha ?? "").length > 24) e.push(`${n}: \`linha\` com ${c.linha!.length} letras: até 24`);
  });
  return e;
};

/** Um lugar do mural, em partes do quadro: o meio (x, y), a largura em partes do lado menor, a distância (0 na parede, 1 na
    frente da câmera, onde o cartão fica grande e fora de foco) e o giro (graus). */
export type Casa = { x: number; y: number; l: number; z: number; giro: number };
// as posições do vídeo aprovado: a parede em cima, o meio livre para o número e a pessoa, e os da frente embaixo
const EM_PE: [number, number, number, number][] = [
  [0.11, 0.073, 0.172, 0], [0.7, 0.064, 0.165, 0], [0.505, 0.078, 0.181, 0], [0.065, 0.7, 0.3, 1], [0.307, 0.062, 0.163, 0],
  [0.894, 0.078, 0.174, 0], [0.407, 0.237, 0.16, 0], [0.209, 0.23, 0.165, 0], [0.935, 0.79, 0.33, 1], [0.606, 0.229, 0.167, 0],
  [0.81, 0.235, 0.17, 0], [0.31, 0.925, 0.28, 1], [0.06, 0.333, 0.139, 0], [0.713, 0.95, 0.29, 1], [1.01, 0.13, 0.25, 1],
];
const DEITADO: [number, number, number, number][] = [
  [0.09, 0.2, 0.2, 0], [0.7, 0.13, 0.19, 0], [0.42, 0.12, 0.19, 0], [0.03, 0.8, 0.34, 1], [0.25, 0.14, 0.2, 0],
  [0.9, 0.22, 0.2, 0], [0.56, 0.11, 0.18, 0], [0.08, 0.5, 0.18, 0], [0.96, 0.82, 0.36, 1], [0.92, 0.55, 0.18, 0],
  [0.8, 0.17, 0.18, 0], [0.24, 0.97, 0.28, 1], [0.165, 0.46, 0.15, 0], [0.76, 0.98, 0.29, 1], [1.0, 0.04, 0.28, 1],
];
export const casa = (k: number, W: number, H: number): Casa => {
  const [x, y, l, z] = (W > H * 1.2 ? DEITADO : EM_PE)[k % MAX_ITENS]!;
  // no feed e no quadrado sobra menos parede: as mesmas duas filas em cima, com cartões menores
  return { x, y, l: H > W * 1.4 || W > H * 1.2 ? l : l * 0.8 * Math.max(0.8, H / W / 1.25), z, giro: ((k * 37) % 7) - 3 };
};

/** A altura de um cartão do mural, em larguras (em pé, como um post). */
export const ALTO = 1.34;
/** Onde o número cabe: a largura e a altura máximas (px) e o meio dele, sem encostar nos cartões da parede. */
export const lugarDoNumero = (W: number, H: number) => (W > H * 1.2 ? { l: W * 0.56, corpo: H * 0.42, meio: H * 0.57 } : { l: W * 0.86, corpo: H * 0.24, meio: H * (H > W * 1.4 ? 0.475 : 0.51) });

export type Caixa = { x: number; y: number; l: number; a: number };
/** O monitor (a caixa dele, no lugar) e a prévia dentro dele: a prévia tem a proporção do quadro, porque a câmera entra nela. */
export const monitor = (W: number, H: number): { fora: Caixa; previa: Caixa } => {
  const l = W > H ? Math.min(W * 0.7, H * 1.18) : W * 0.9, a = Math.min(l * 0.66, H * 0.7), fora = { x: (W - l) / 2, y: H * 0.46 - a / 2, l, a };
  const pa = Math.min(a * 0.62, (l * 0.5 * H) / W), pl = (pa * W) / H;
  return { fora, previa: { x: W / 2 - pl / 2, y: fora.y + a * 0.09, l: pl, a: pa } };
};
/** A câmera a caminho da prévia, de 0 a 1: em 1 a prévia é o quadro inteiro. Anda por igual aos olhos (a escala multiplica). */
export const camera = (p: Caixa, W: number, H: number, q: number) => {
  const s = (W / p.l) ** q, u = p.l < W ? (s - 1) / (W / p.l - 1) : q;
  // o ponto que não anda: com ele fixo, a prévia vai reto para o quadro
  return { s, x: -p.x * s * u + (1 - u) * (W / 2) * (1 - s), y: -p.y * s * u + (1 - u) * (H / 2) * (1 - s) };
};
