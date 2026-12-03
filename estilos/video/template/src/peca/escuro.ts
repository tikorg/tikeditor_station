/* (2026-11-21, o dono: "parece até que o vídeo vai escurecendo de baixo pra cima") A imagem escurece aos poucos a
   partir de uma beira (a de baixo, a de cima, ou as duas), para o que fica ali por cima se ler: uma legenda, um
   cartão, sobre uma parede clara. É só alfa por cima da imagem (nenhuma mistura, nenhum filtro), parado em relação
   ao QUADRO: o zoom anda por baixo dele.

   A curva não é uma reta: uma reta deixa uma risca onde o degradê acaba. O alfa segue um cosseno (macio nas duas
   pontas) em 9 paradas; o navegador interpola o resto. */

/** (2026-11-21, "o vídeo vai escurecendo de baixo pra cima") A imagem escurece aos poucos a partir de uma beira,
    para o que fica ali por cima se ler (uma legenda, um cartão, sobre uma parede clara). Parado em relação à caixa
    da imagem: o zoom anda por baixo dele. */
export type Escuro = {
  lado: "baixo" | "cima" | "ambos";
  /** o alfa na beira, 0..100 (ausente: 85) */
  forca?: number;
  /** até onde vai, em % da altura da imagem, 5..100 (ausente: 30) */
  altura?: number;
  /** a cor: CSS, `marca`, `marca2` (ausente: preto) */
  cor?: string;
};

export const ESCURO = { altura: 30, forca: 85, cor: "#000000", paradas: 8 };
export const LADOS_DO_ESCURO = ["baixo", "cima", "ambos"] as const;

/** O que há de errado num `escuro` do documento, ou null. */
export const erroDoEscuro = (e: unknown): string | null => {
  const num = (v: unknown, min: number, max: number) => v === undefined || (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max);
  if (!e || typeof e !== "object" || Array.isArray(e)) return `escuro ${JSON.stringify(e)}; {"lado": "baixo"} ("baixo", "cima" ou "ambos"; forca 0 a 100, altura 5 a 100)`;
  const x = e as Record<string, unknown>;
  if (!LADOS_DO_ESCURO.includes(x.lado as "baixo")) return `escuro: lado "${String(x.lado)}"; "baixo", "cima" ou "ambos"`;
  if (!num(x.forca, 0, 100)) return `escuro: forca ${String(x.forca)}; de 0 a 100`;
  if (!num(x.altura, 5, 100)) return `escuro: altura ${String(x.altura)}; de 5 a 100 (% da altura da imagem)`;
  if (x.cor !== undefined && typeof x.cor !== "string") return `escuro: cor ${String(x.cor)}; uma cor CSS, "marca" ou "marca2"`;
  return null;
};

const n2 = (n: number) => (Math.round(n * 100) / 100).toString();

/** Um lado: da beira (0%) até `altura`%, do alfa `forca` a zero. */
const umLado = (para: "top" | "bottom", altura: number, forca: number, cor: string) => {
  const paradas: string[] = [];
  for (let i = 0; i <= ESCURO.paradas; i++) {
    const p = i / ESCURO.paradas;
    const alfa = forca * (0.5 + 0.5 * Math.cos(Math.PI * p));
    paradas.push(`color-mix(in srgb, ${cor} ${n2(alfa)}%, transparent) ${n2(p * altura)}%`);
  }
  return `linear-gradient(to ${para}, ${paradas.join(", ")})`;
};

/** O `background-image` do escuro (um degradê por lado). `corLida`: a cor já como CSS (a da marca resolvida). */
export const escuroCss = (e: Escuro, corLida?: string | null): string => {
  const altura = Math.min(100, Math.max(5, e.altura ?? ESCURO.altura));
  const forca = Math.min(100, Math.max(0, e.forca ?? ESCURO.forca));
  const cor = corLida ?? ESCURO.cor;
  const lados: string[] = [];
  if (e.lado !== "cima") lados.push(umLado("top", altura, forca, cor));
  if (e.lado !== "baixo") lados.push(umLado("bottom", altura, forca, cor));
  return lados.join(", ");
};

