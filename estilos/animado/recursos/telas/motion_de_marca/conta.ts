/* As contas do MOTION DE MARCA, sem nada de React: que cenas existem e quando, e onde cada peça fica, em pé e deitado.
   Medidas em px de um quadro cujo lado menor tem 1080. */

export type CenaId = "abertura" | "marca" | "perfil" | "fotos" | "palavra" | "rede" | "fim";
export type Cena = { id: CenaId; de: number; ate: number };
type ComTempo = { em: number };
export type Tempos = {
  marcaEm?: number | null;
  perfilEm?: number | null;
  fotosEm?: number | null;
  fotos?: ComTempo[] | null;
  palavraEm?: number | null;
  redeEm?: number | null;
  rede?: ComTempo[] | null;
  assinaEm?: number | null;
};

/** Quando o ponto cai na última palavra: um segundo antes de ele virar o cartão. */
export const PONTO_ANTES = 1;
/** Quanto a palavra e a rede começam antes do primeiro segundo delas (a forma já vem vindo). */
export const ANTES = { fotos: 0.4, palavra: 0.35, rede: 0.55 } as const;

const primeiro = (l?: ComTempo[] | null) => (l?.length ? Math.min(...l.map(x => x.em)) : null);
const antes = (em: number | null | undefined, quanto: number) => (typeof em === "number" ? em - quanto : null);
/** As cenas que o pedido tem, na ordem do relógio: cada uma vai até a próxima, a última até o fim. Sem o segundo dela, a cena
    não existe e as outras se emendam: nunca sobra um buraco. */
export const cenas = (em: number, ate: number, p: Tempos): Cena[] => {
  const todas: [CenaId, number | null | undefined][] = [
    ["marca", p.marcaEm],
    ["perfil", p.perfilEm],
    ["fotos", p.fotos?.length ? (p.fotosEm ?? antes(primeiro(p.fotos), ANTES.fotos)) : null],
    ["palavra", antes(p.palavraEm, ANTES.palavra)],
    ["rede", p.rede?.length ? (p.redeEm ?? antes(primeiro(p.rede), ANTES.rede)) : null],
    ["fim", p.assinaEm],
  ];
  const tem = todas.filter((x): x is [CenaId, number] => typeof x[1] === "number" && Number.isFinite(x[1]) && x[1] > em && x[1] < ate).sort((a, b) => a[1] - b[1]);
  return [["abertura", em] as [CenaId, number], ...tem].map(([id, de], i, l) => ({ id, de, ate: l[i + 1]?.[1] ?? ate }));
};

/** A parede de peças: casas de `CASA` px com `VAO` entre elas; a marca ocupa as quatro do meio. */
export const CASA = 330;
export const VAO = 20;
export const PASSO = CASA + VAO;
/** O lado do cartão da marca (as quatro casas do meio). */
export const MARCA_LADO = CASA * 2 + VAO;
export type Vaga = { x: number; y: number; longe: number; c: number; r: number };
/** As `n` casas mais perto do meio, em volta da marca, na forma do quadro: a parede cresce para onde há quadro. */
export const vagas = (n: number, W: number, H: number): Vaga[] => {
  const r = Math.ceil(Math.sqrt(n)) + 3;
  const l: Vaga[] = [];
  for (let c = -r; c <= r + 1; c++)
    for (let k = -r; k <= r + 1; k++) {
      if ((c === 0 || c === 1) && (k === 0 || k === 1)) continue;
      const [x, y] = [(c - 0.5) * PASSO, (k - 0.5) * PASSO];
      l.push({ x, y, longe: Math.hypot(x / W, y / H), c, r: k });
    }
  return l.sort((a, b) => a.longe - b.longe || a.y - b.y || a.x - b.x).slice(0, n);
};
/** Quantas casas enchem o quadro com a parede deitada, vista a `escala`. */
export const quantasCasas = (W: number, H: number, escala: number) => Math.ceil((W / (PASSO * escala) + 3) * (H / (PASSO * escala) + 4)) - 4;

/** O que enche a parede depois das `dadas` (na ordem das casas): nunca o mesmo tipo da vizinha de lado, de cima ou de baixo. */
export const enche = (casas: Vaga[], dadas: (string | undefined)[], tipos: readonly string[]): string[] => {
  const de = new Map<string, string>();
  return casas.map(({ c, r }, i) => {
    const vizinhas = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => de.get(`${c + a!},${r + b!}`));
    const n = tipos.length;
    const comeco = (((c + r * 3) % n) + n) % n;
    const tipo = dadas[i] ?? Array.from({ length: n }, (_, q) => tipos[(comeco + q) % n]!).find(x => !vizinhas.includes(x)) ?? tipos[comeco]!;
    de.set(`${c},${r}`, tipo);
    return tipo;
  });
};

/** O celular: a caixa dele e o lado de cada publicação (três por linha). */
export const celular = (W: number, H: number) => {
  const deitado = W > H;
  const a = deitado ? 940 : 1240;
  const l = deitado ? 470 : 620;
  return { x: W / 2, y: deitado ? H / 2 : H * 0.535, l, a, post: (l - 40 - 8) / 3 };
};
export const lugarDoPost = (i: number, post: number) => ({ x: (i % 3) * (post + 4) + post / 2, y: Math.floor(i / 3) * (post + 4) + post / 2 });

/** O meio de cada cartão escuro em volta do celular (até quatro) e o giro dele. */
export const aoRedor = (i: number, W: number, H: number) => {
  const fone = celular(W, H);
  const deitado = W > H;
  const lado = i % 2 ? 1 : -1;
  const fora = deitado ? fone.l / 2 + 250 : Math.min(fone.l / 2 + 75, W / 2 - 205);
  const y = [-0.27, -0.12, 0.2, 0.33][i % 4]! * fone.a;
  return { x: fone.x + lado * fora, y: fone.y + y, giro: lado * (deitado ? 3 : 5) * (i > 1 ? -1 : 1), lado };
};

/** Os serviços em volta da marca: uma volta inteira, o primeiro em cima, na forma do quadro. */
export const nos = (n: number, W: number, H: number) => {
  const deitado = W > H;
  const [rx, ry] = deitado ? [W * 0.34, H * 0.31] : [W * 0.315, H * 0.245];
  return Array.from({ length: n }, (_, i) => {
    // com quatro ou menos deitado, os lados primeiro: em cima e embaixo há pouco quadro
    const a = -Math.PI / 2 + ((i + (deitado && n % 2 === 0 ? 0.5 : 0)) / Math.max(1, n)) * Math.PI * 2;
    return { x: Math.cos(a) * rx, y: Math.sin(a) * ry };
  });
};

/** Um número sorteado que é sempre o mesmo para a mesma peça. */
export const acaso = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
