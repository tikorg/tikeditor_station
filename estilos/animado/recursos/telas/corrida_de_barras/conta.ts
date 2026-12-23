/* A CONTA DA CORRIDA: o valor e o lugar de cada barra num segundo qualquer. Só depende do segundo pedido: o mesmo
   quadro sai igual no editor e no render, em qualquer ordem. */

export type Marco = {
  em: number;
  /** o que o relógio grande mostra: "2015", "Jan 2024", "Semana 3" */
  rotulo: string;
  /** o acontecimento deste ponto, curto; aparece perto do relógio */
  aviso?: string;
  /** o nome da barra de quem o aviso fala: ela acende junto */
  avisoDe?: string;
  /** o som deste ponto, no lugar do da tela ("nenhum" cala) */
  som?: string;
};
export type Corredor = { nome: string; valores: (number | null)[]; cor?: string; imagem?: string; selo?: string; destaque?: boolean };

/** Um ponto da linha de uma barra: o segundo, o valor e a inclinação que a curva tem ali. */
type No = { t: number; v: number; m: number };

/** Os pontos com dado de uma barra. Sem dado no começo: ela ainda não existia e parte do zero no ponto anterior. Um
    buraco no meio é atravessado de um dado ao outro; depois do último ela fica onde está. A curva nunca passa do dado. */
export const linhaDe = (valores: (number | null)[], marcos: Marco[]): No[] => {
  const nos: No[] = [];
  marcos.forEach((marco, i) => {
    const v = valores[i];
    if (typeof v !== "number" || !Number.isFinite(v)) return;
    if (!nos.length && i > 0) nos.push({ t: marcos[i - 1]!.em, v: 0, m: 0 });
    nos.push({ t: marco.em, v: Math.max(0, v), m: 0 });
  });
  for (let i = 1; i < nos.length - 1; i++) {
    const [a, b, c] = [nos[i - 1]!, nos[i]!, nos[i + 1]!];
    const [h0, h1] = [b.t - a.t, c.t - b.t];
    if (h0 <= 0 || h1 <= 0) continue;
    const [d0, d1] = [(b.v - a.v) / h0, (c.v - b.v) / h1];
    // subiu e desceu: o dado é um pico, e a curva para nele
    if (d0 * d1 <= 0) continue;
    const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
    b.m = (w0 + w1) / (w0 / d0 + w1 / d1);
  }
  return nos;
};

export const valorEm = (nos: No[], t: number): number => {
  if (!nos.length || t < nos[0]!.t) return nos[0]?.v ?? 0;
  const i = nos.findIndex(n => n.t > t);
  if (i < 0) return nos.at(-1)!.v;
  const [a, b] = [nos[i - 1]!, nos[i]!];
  const h = b.t - a.t;
  const p = (t - a.t) / h;
  return (2 * p ** 3 - 3 * p ** 2 + 1) * a.v + (p ** 3 - 2 * p ** 2 + p) * h * a.m + (3 * p ** 2 - 2 * p ** 3) * b.v + (p ** 3 - p ** 2) * h * b.m;
};

/** A colocação inteira de cada barra (0 = a maior); empate fica na ordem da lista. */
const colocacao = (linhas: No[][], t: number): number[] => {
  const v = linhas.map(l => valorEm(l, t));
  const lugar: number[] = [];
  v.map((_, i) => i).sort((a, b) => v[b]! - v[a]! || a - b).forEach((i, k) => { lugar[i] = k; });
  return lugar;
};

/** Meia janela da troca de lugar (quadros) e os pesos dela: a barra desliza em volta do instante em que passa a outra. */
const MEIA = 10;
const PESOS = Array.from({ length: 2 * MEIA + 1 }, (_, k) => 1 + Math.cos((Math.PI * (k - MEIA)) / (MEIA + 1)));
const TOTAL = PESOS.reduce((s, p) => s + p, 0);
/** Quanto de uma fileira uma ultrapassagem anda, no máximo, de um quadro para o outro. */
export const PASSO_MAXIMO = PESOS[MEIA]! / TOTAL;

/** O lugar de cada barra em `t`, com casas: a média das colocações em volta. Trocar de lugar é deslizar, nunca pular. */
export const lugaresEm = (linhas: No[][], t: number, fps: number): number[] => {
  const soma = linhas.map(() => 0);
  PESOS.forEach((peso, k) => colocacao(linhas, t + (k - MEIA) / fps).forEach((l, i) => { soma[i]! += (l * peso) / TOTAL; }));
  return soma;
};

const inteiro = (s: string) => (/^\d{1,4}$/.test(s.trim()) ? Number(s) : null);
/** O relógio: entre dois anos ele conta ("2015", "2016"…); qualquer outro rótulo troca no segundo dele. */
export const rotuloEm = (marcos: Marco[], t: number): string => {
  const i = Math.max(0, marcos.filter(m => m.em <= t + 1e-6).length - 1);
  const [a, b] = [marcos[i], marcos[i + 1]];
  if (!a) return "";
  const [x, y] = [inteiro(a.rotulo), b ? inteiro(b.rotulo) : null];
  if (x === null || y === null || !b || t < a.em) return a.rotulo;
  return String(Math.trunc(x + (y - x) * ((t - a.em) / (b.em - a.em)) + 1e-6));
};

/** Algum valor na tela não veio da fonte: o relógio passa por anos sem dado, ou uma barra tem um buraco no meio. */
export const temEstimado = (marcos: Marco[], itens: Corredor[]): boolean =>
  marcos.some((m, i) => {
    const [x, y] = [inteiro(m.rotulo), inteiro(marcos[i + 1]?.rotulo ?? "")];
    return x !== null && y !== null && Math.abs(y - x) > 1;
  }) ||
  itens.some(({ valores }) => {
    const tem = marcos.map((_, i) => typeof valores[i] === "number");
    return tem.slice(tem.indexOf(true)).includes(false);
  });

/** As marcas da régua para uma escala que vai até `maior`: cada passo (1, 2, 5, 10…) some antes de ficar apertado.
    `cabem`: quantos números cabem lado a lado na largura das barras. */
export const reguaDe = (maior: number, cabem = 5): { v: number; o: number }[] => {
  if (!(maior > 0)) return [];
  const base = 10 ** Math.floor(Math.log10(maior));
  const marcas = new Map<number, number>();
  const ate = Math.max(2, Math.min(5, cabem));
  for (const passo of [base / 5, base / 2, base, base * 2, base * 5]) {
    const n = maior / passo;
    const o = Math.max(0, Math.min(1, (n - 0.39 * ate) / 0.05)) * Math.max(0, Math.min(1, (ate - n) / 0.12));
    if (o > 0) for (let k = 1; k * passo <= maior; k++) {
      const v = Number((k * passo).toPrecision(6));
      marcas.set(v, Math.max(marcas.get(v) ?? 0, o));
    }
  }
  return [...marcas].map(([v, o]) => ({ v, o })).sort((a, b) => a.v - b.v);
};

/** Até quando "X passa Y" é verdade: o instante em que X perde o lugar que tinha em `de` (nunca depois de `ate`). */
export function valeAte(linhas: No[][], quem: number, de: number, ate: number, fps: number): number {
  if (quem < 0) return ate;
  const lugar = colocacao(linhas, de)[quem]!;
  for (let t = de; t < ate; t += 1 / fps) if (colocacao(linhas, t)[quem]! > lugar) return t;
  return ate;
}

/** A tabela de `selos.json` (gerada por `scripts/selos.mjs`): os desenhos e os nomes que levam a eles. */
export type Selos = { bandeiras: Record<string, string>; paises: Record<string, string>; marcas: Record<string, [cor: string, traco: string]>; nomes: Record<string, string>; emojis: Record<string, string> };
export type Selo = { tipo: "foto"; src: string } | { tipo: "bandeira" | "emoji"; corpo: string } | { tipo: "marca"; cor: string; traco: string } | { tipo: "letras"; texto: string };

const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const tem = (o: object, chave: string) => Object.hasOwn(o, chave);
const bandeira = (nome: string, { bandeiras, paises }: Selos): Selo | null => {
  const codigo = tem(bandeiras, nome.trim().toLowerCase()) ? nome.trim().toLowerCase() : tem(paises, plano(nome)) ? paises[plano(nome)]! : null;
  return codigo ? { tipo: "bandeira", corpo: bandeiras[codigo]! } : null;
};
const marcaDe = (nome: string, { marcas, nomes }: Selos): Selo | null => {
  const slug = tem(marcas, plano(nome)) ? plano(nome) : tem(nomes, plano(nome)) ? nomes[plano(nome)]! : null;
  return slug ? { tipo: "marca", cor: marcas[slug]![0], traco: marcas[slug]![1] } : null;
};
const letras = (nome: string): Selo => {
  const p = nome.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
  return { tipo: "letras", texto: ((p[0]?.[0] ?? "") + (p.length > 1 ? p.at(-1)![0] : "")).toUpperCase() };
};

/** O selo de cada barra: a `imagem`, o `selo` pedido ou, quando a maioria dos nomes é de países (ou de marcas), o que o
    nome diz. Ou todas têm ou nenhuma tem: a que não achou desenho leva as iniciais, nunca um erro no render. */
export const selosDe = (itens: Corredor[], tabela: Selos): (Selo | null)[] => {
  const maioria = (acha: typeof bandeira) => {
    const achou = itens.map(i => acha(i.nome, tabela));
    return achou.filter(Boolean).length >= itens.length * 0.6 ? achou : null;
  };
  const peloNome = maioria((nome, t) => (tem(t.paises, plano(nome)) ? bandeira(nome, t) : null)) ?? maioria(marcaDe);
  const achados = itens.map(({ imagem, selo }, i): Selo | null => {
    if (imagem) return { tipo: "foto", src: imagem };
    const emoji = selo?.trim().replace(/\ufe0f/g, "") ?? "";
    if (emoji && tem(tabela.emojis, emoji)) return { tipo: "emoji", corpo: tabela.emojis[emoji]! };
    return (selo && (bandeira(selo, tabela) ?? marcaDe(selo, tabela))) || (peloNome?.[i] ?? null);
  });
  return achados.some(Boolean) ? achados.map((s, i) => s ?? letras(itens[i]!.nome)) : achados;
};
