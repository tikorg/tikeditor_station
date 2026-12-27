import type { AjusteDaPessoa, Midia, Pessoa, Seg } from "./tipos";

/* A PESSOA RECORTADA (2026-12-08, dynamic edit, CONTRATO_PEDIDOS 151): as contas da camada (Pessoa.tsx desenha).

   Um bloco `pessoas` trata a pessoa da gravação e o que fica atrás dela de jeitos diferentes: o fundo escurece com ela
   acesa, ela fica na frente de uma tela, o fundo desfoca com ela nítida. A pessoa vem de um arquivo feito UMA vez por
   pedaço da gravação (`recortar <gravação> --pessoa`, guardado em `Midia.pessoaRecortada`): um H.264 comum, duas
   metades ao longo do lado curto do quadro (`metades`), a pessoa já multiplicada pela máscara sobre preto (a cor da
   parede tirada da borda) e a máscara em cinza. Nada de vídeo com alfa: o WebM com alfa não toca no iPhone.

   A página tira a camada desse arquivo numa tela (WebGL; sem ele, 2D), no mesmo quadro do mesmo vídeo: a pessoa e a
   máscara nunca descolam entre si. Dois jeitos (`porCima`):
   - só a luz (o fundo escurece com ela acesa): um VÉU preto com o furo dela sobre a gravação intacta; a pele dela
     continua sendo a da gravação, então nenhuma cor tem que bater;
   - o resto (desfoque, cor, a pessoa mudada, na frente): o fundo tratado por um filtro da página e a pessoa POR CIMA,
     com o alfa da máscara.
   Este arquivo não importa nada da página (só tipos): o node lê ele nos testes. */

export const PESSOA = {
  /** segundos para chegar e para voltar, ausentes (na frente: 0, a tela que entra faz o movimento) */
  entra: 0.9,
  sai: 0.8,
  /** quanto a ferramenta recorta além do bloco, de cada lado (o editor segura o bloco nisso; o render faz o resto) */
  folga: 2,
  desfoqueMax: 40,
  corMax: 200,
  /** o que o vídeo pode errar no começo de um recorte (meio quadro a 25 fps) */
  margem: 0.02,
  /** a máscara chega com ±2 níveis de erro (a extração do render, a faixa): esticada, o preto é 0 e o branco é 1 */
  mascara: { de: 0.03, ate: 0.97 },
} as const;

export type Ajuste = { luz: number; desfoque: number; cor: number };
export type Recorte = NonNullable<Midia["pessoaRecortada"]>[number];

/** Um pedaço de um bloco: a parte dele sobre UM trecho de vídeo, com a parte da gravação que toca ali e o recorte
    que a cobre (null: falta; no render, o motor faz antes). `f0`/`f1`: quadros da peça. `de`/`ate`: segundos da
    gravação, no relógio com que o trecho a toca (o `trimBefore` arredondado ao quadro da peça). */
export type PedacoDaPessoa = { trecho: string; midia: string; f0: number; f1: number; de: Seg; ate: Seg; velocidade: number; recorte: Recorte | null };

export type PessoaNaLinha = Omit<Pessoa, "fundo" | "pessoa"> & { entra: Seg; sai: Seg; fundo: Ajuste; pessoa: Ajuste; pedacos: PedacoDaPessoa[] };

/** O que a linha passa: os ajudantes dela (os mesmos erros de todo bloco) e os trechos já no relógio. */
export type LerPessoas = {
  fps: number;
  erros: string[];
  avisos: string[];
  blocos: <T extends { id: string }>(nome: string, valor: unknown) => T[];
  noTempo: (nome: string, b: { id: string; em?: unknown; ate?: unknown }) => boolean;
  trechos: { id: string; midia?: string; f0: number; n: number; de: Seg; velocidade: number; tipo: string; figura?: Midia }[];
};

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const seg = (n: number) => `${n.toFixed(2)}s`;
/** a curva macia (devagar no começo e no fim, como a da câmera) */
const macia = (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};

const FAIXAS: Record<keyof Ajuste, { de: number; ate: number; igual: number; diz: string }> = {
  luz: { de: 0, ate: 100, igual: 100, diz: "de 0 a 100 (% da luz de antes; 100 = igual)" },
  desfoque: { de: 0, ate: PESSOA.desfoqueMax, igual: 0, diz: `de 0 a ${PESSOA.desfoqueMax} (px)` },
  cor: { de: 0, ate: PESSOA.corMax, igual: 100, diz: `de 0 a ${PESSOA.corMax} (% da cor; 0 = preto e branco, 100 = igual)` },
};

/** Um `fundo` ou `pessoa` do documento conferido: null quando tem erro (o erro já foi escrito). */
const ajusteDe = (id: string, nome: "fundo" | "pessoa", valor: unknown, erros: string[]): Ajuste | null => {
  if (valor === undefined) return { luz: 100, desfoque: 0, cor: 100 };
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return erros.push(`pessoa ${id}: "${nome}" é { luz, desfoque, cor }`), null;
  const v = valor as AjusteDaPessoa & Record<string, unknown>;
  const fora = Object.keys(v).filter(k => !(k in FAIXAS));
  if (fora.length) return erros.push(`pessoa ${id}: ${nome}.${fora[0]} não existe (há luz, desfoque e cor)`), null;
  const ajuste = { luz: 100, desfoque: 0, cor: 100 };
  for (const k of Object.keys(FAIXAS) as (keyof Ajuste)[]) {
    if (v[k] === undefined) continue;
    const f = FAIXAS[k];
    if (!num(v[k]) || v[k]! < f.de || v[k]! > f.ate) return erros.push(`pessoa ${id}: ${nome}.${k} ${String(v[k])}; ${f.diz}`), null;
    ajuste[k] = v[k]!;
  }
  return ajuste;
};

const recorteValido = (r: unknown): r is Recorte => !!r && typeof r === "object" && num((r as Recorte).de) && num((r as Recorte).ate) && (r as Recorte).ate > (r as Recorte).de && typeof (r as Recorte).url === "string" && (r as Recorte).url !== "";

/** Os pedaços de gravação embaixo de um intervalo da peça (um bloco `pessoas`, ou um cartão que redesenha a pessoa:
    telas/pessoa_viva), cada um com o recorte que o cobre, ou null. */
export const pedacosDosTrechos = (b: { em: Seg; ate: Seg }, trechos: LerPessoas["trechos"], fps: number): PedacoDaPessoa[] => {
  const F = (s: number) => Math.round(s * fps);
  return trechos.flatMap((t): PedacoDaPessoa[] => {
    if (t.tipo !== "video" || !t.figura || t.figura.tipo !== "video" || !t.midia) return [];
    const f0 = F(Math.max(b.em, t.f0 / fps)), f1 = F(Math.min(b.ate, (t.f0 + t.n) / fps));
    if (f1 <= f0) return [];
    // o relógio da gravação como o trecho a toca (Gravacao.tsx: `trimBefore` = o `de` no quadro da peça)
    const base = Math.round(t.de * fps);
    const de = (base + (f0 - t.f0) * t.velocidade) / fps, ate = (base + (f1 - t.f0) * t.velocidade) / fps;
    const recorte = (Array.isArray(t.figura.pessoaRecortada) ? t.figura.pessoaRecortada : []).filter(recorteValido).find(r => r.de <= de + PESSOA.margem && r.ate >= ate - PESSOA.margem) ?? null;
    return [{ trecho: t.id, midia: t.midia, f0, f1, de, ate, velocidade: t.velocidade, recorte }];
  });
};

/** Os blocos `pessoas` da peça, conferidos, com os pedaços de cada um. Um bloco desligado (`off`) não entra. */
export const pessoasDaPeca = (valor: unknown, l: LerPessoas): PessoaNaLinha[] => {
  return l
    .blocos<Pessoa>("pessoa", valor)
    .filter(b => l.noTempo("pessoa", b))
    .flatMap((b): PessoaNaLinha[] => {
      const fundo = ajusteDe(b.id, "fundo", b.fundo, l.erros);
      const pessoa = ajusteDe(b.id, "pessoa", b.pessoa, l.erros);
      if (!fundo || !pessoa) return [];
      if (b.nivel !== undefined && b.nivel !== "frente") return l.erros.push(`pessoa ${b.id}: nivel "${String(b.nivel)}"; só "frente" (ausente: no lugar da gravação)`), [];
      for (const k of ["entra", "sai"] as const) if (b[k] !== undefined && (!num(b[k]) || b[k]! < 0)) return l.erros.push(`pessoa ${b.id}: ${k} ${String(b[k])}; segundos, de 0 para cima`), [];
      if (b.off === true) return [];
      const frente = b.nivel === "frente";
      if (!frente && fundo.luz === 100 && fundo.desfoque === 0 && fundo.cor === 100 && pessoa.luz === 100 && pessoa.desfoque === 0 && pessoa.cor === 100)
        l.avisos.push(`pessoa ${b.id}: não muda nada (diga o fundo, a pessoa ou "frente")`);
      const pedacos = pedacosDosTrechos(b, l.trechos, l.fps);
      for (const p of pedacos)
        if (!p.recorte) l.avisos.push(`pessoa ${b.id}: falta o recorte de ${seg(p.de)} a ${seg(p.ate)} da gravação "${p.midia}" (o render faz; no editor o bloco não aparece até lá)`);
      if (!pedacos.length) l.avisos.push(`pessoa ${b.id}: ${seg(b.em)} a ${seg(b.ate)} não tem gravação embaixo (só um trecho de vídeo tem pessoa para recortar)`);
      return [{ ...b, fundo, pessoa, entra: b.entra ?? (frente ? 0 : PESSOA.entra), sai: b.sai ?? (frente ? 0 : PESSOA.sai), pedacos }];
    })
    .sort((a, b) => a.em - b.em);
};

/** A força do bloco em `t`, de 0 a 1: chega em `entra` segundos, fica, volta em `sai`, tudo dentro do bloco (um
    bloco curto divide o tempo dele entre as duas na mesma proporção). Fora dele, 0. */
export const forcaDaPessoa = (b: Pick<PessoaNaLinha, "em" | "ate" | "entra" | "sai">, t: number) => {
  if (t < b.em || t >= b.ate) return 0;
  const dura = b.ate - b.em;
  const k = b.entra + b.sai > dura ? dura / (b.entra + b.sai) : 1;
  const entra = b.entra * k, sai = b.sai * k;
  if (entra > 0 && t < b.em + entra) return macia((t - b.em) / entra);
  if (sai > 0 && t > b.ate - sai) return macia((b.ate - t) / sai);
  return 1;
};

/* (2026-12-11) A PESSOA NA FRENTE DOS CARTÕES, no visual com brilho (`peca.visual: "brilho"`). Medido num vídeo de
   referência: o chão quase preto, os cartões claros e acesos atrás dela, uma sombra escura e macia em volta do
   contorno (ela só se vê sobre um cartão claro: separa o cabelo e os ombros do que está atrás) e a parte de baixo do
   quadro mais escura (o corpo some devagar para o chão, e a borda de baixo do recorte não chama o olho). O escuro de
   baixo é COR por cima do quadro, nunca transparência: um cartão nunca aparece através da roupa. Só com uma tela
   cheia atrás dela (`forcaDaSombra`). */
export const NA_FRENTE = {
  /** as sombras em volta do contorno, da mais justa à mais larga: [raio em fração da largura do quadro, opacidade] */
  sombras: [
    [0.0094, 0.95],
    [0.031, 0.9],
    [0.078, 0.75],
  ] as const,
  /** o escuro de baixo: começa nesta fração da altura do quadro e chega a `escuroNoPe` de preto na borda de baixo */
  escuroDe: 0.58,
  escuroNoPe: 0.5,
  /** os cartões sobem esta fração da altura livre (a cabeça e os ombros ficam no meio, os cartões acima deles) */
  sobe: 0.14,
  /** a câmera perto: abaixo desta escala, as mãos e a borda de baixo do recorte aparecem sobre os cartões */
  perto: 1.4,
};

/** O filtro da caixa da pessoa na frente: as sombras de `NA_FRENTE`, no tamanho do quadro (`largura` em px). */
export const sombraNaFrente = (largura: number, forca = 1) =>
  NA_FRENTE.sombras.map(([r, o]) => `drop-shadow(0 0 ${Math.max(1, r * largura).toFixed(1)}px rgba(0,0,0,${(o * forca).toFixed(3)}))`).join(" ");

/** O escuro de baixo do quadro, por cima da pessoa na frente (um fundo CSS). */
export const escuroNaFrente = (forca = 1) =>
  `linear-gradient(to bottom, rgba(0,0,0,0) ${Math.round(NA_FRENTE.escuroDe * 100)}%, rgba(0,0,0,${(NA_FRENTE.escuroNoPe * forca).toFixed(3)}) 100%)`;

/** A força da sombra e do escuro de baixo em `t`: só com uma tela cheia atrás dela (as cartas, uma folha). Na frente da
    PRÓPRIA gravação (a chuva que cai em volta dela no consultório), a sombra vira uma mancha escura em volta dela na
    parede clara: nenhuma. */
export const forcaDaSombra = (b: Pick<PessoaNaLinha, "em" | "ate" | "entra" | "sai">, cheias: { em: number; ate: number }[], t: number) =>
  cheias.some(f => t >= f.em && t < f.ate) ? forcaDaPessoa(b, t) : 0;

/** A pessoa está na frente dos cartões em `t` (segundos da peça)? A força (0 a 1) do bloco `nivel: "frente"` que tem
    um pedaço recortado desenhando nesse segundo; nenhum, 0. As telas cheias mudam de arranjo com ela (cartas: sobem,
    nenhuma escurece, um pouco de desfoque). */
export const frenteEm = (pessoas: PessoaNaLinha[], t: number, fps: number) => {
  const q = t * fps;
  let f = 0;
  for (const b of pessoas) {
    if (b.nivel !== "frente") continue;
    if (!b.pedacos.some(p => p.recorte && q >= p.f0 && q < p.f1)) continue;
    f = Math.max(f, forcaDaPessoa(b, t));
  }
  return f;
};

/** A pessoa vai POR CIMA de um fundo tratado (o desfoque, a cor, a pessoa mudada, na frente dos cartões)? Senão (só a
    luz), o véu preto com o furo dela basta. */
export const porCima = (b: Pick<PessoaNaLinha, "nivel" | "fundo" | "pessoa">) =>
  b.nivel === "frente" || b.fundo.desfoque > 0 || b.fundo.cor !== 100 || b.pessoa.desfoque > 0 || b.pessoa.cor !== 100;

/** O que a tela desenha num quadro: o jeito, a luz do fundo e a dela (0 a 1, já na força do instante) e a força. */
export type Desenho = { porCima: boolean; luzFundo: number; luzPessoa: number; forca: number };
export const desenhoEm = (b: PessoaNaLinha, forca: number): Desenho => ({
  porCima: porCima(b),
  luzFundo: 1 - (1 - b.fundo.luz / 100) * forca,
  luzPessoa: 1 - (1 - b.pessoa.luz / 100) * forca,
  forca,
});

/** O filtro do fundo (a página trata o que está atrás da pessoa: a gravação; na frente, também os cartões), no
    instante. Só no jeito "por cima". */
export const filtroDoFundo = (b: PessoaNaLinha, forca: number) => {
  const partes = [
    b.fundo.desfoque > 0 ? `blur(${(b.fundo.desfoque * forca).toFixed(2)}px)` : "",
    b.fundo.cor !== 100 ? `saturate(${(1 + (b.fundo.cor / 100 - 1) * forca).toFixed(4)})` : "",
    b.fundo.luz !== 100 ? `brightness(${(1 - (1 - b.fundo.luz / 100) * forca).toFixed(4)})` : "",
  ].filter(Boolean);
  return partes.length ? partes.join(" ") : undefined;
};

/** O filtro da própria pessoa (só no jeito "por cima": no véu ela é a gravação). A luz dela vai na conta da tela. */
export const filtroDaPessoa = (b: PessoaNaLinha, forca: number) => {
  const partes = [
    b.pessoa.desfoque > 0 ? `blur(${(b.pessoa.desfoque * forca).toFixed(2)}px)` : "",
    b.pessoa.cor !== 100 ? `saturate(${(1 + (b.pessoa.cor / 100 - 1) * forca).toFixed(4)})` : "",
  ].filter(Boolean);
  return partes.length ? partes.join(" ") : undefined;
};

/** Onde está cada metade no arquivo do recorte: lado a lado (a gravação em pé: o arquivo é mais largo que alto) ou
    uma sobre a outra. Em fração do arquivo: a pessoa de 0 até `pessoa`, a máscara a partir de `mascara`, cada uma meio
    texel para dentro (o filtro linear nunca pega a metade vizinha). */
export const metades = (largura: number, altura: number) => {
  const ladoALado = largura > altura;
  return ladoALado
    ? { ladoALado, escala: [0.5, 1] as const, desloca: [0.5, 0] as const, limitePessoa: [0.5 - 0.5 / largura, 1] as const, inicioMascara: [0.5 + 0.5 / largura, 0] as const }
    : { ladoALado, escala: [1, 0.5] as const, desloca: [0, 0.5] as const, limitePessoa: [1, 0.5 - 0.5 / altura] as const, inicioMascara: [0, 0.5 + 0.5 / altura] as const };
};

/** A máscara lida (0 a 1) esticada: ±2 níveis de erro no caminho não deixam o fundo vazar pela pessoa. */
export const mascaraEsticada = (m: number) => Math.min(1, Math.max(0, (m - PESSOA.mascara.de) / (PESSOA.mascara.ate - PESSOA.mascara.de)));

/** Um pixel da tela, a mesma conta do WebGL e do 2D: `m` a máscara lida, `p` a pessoa lida (0 a 1, já multiplicada
    pela máscara). Sai em RGBA pré-multiplicado, 0 a 1. */
export const pixelDaPessoa = (m: number, p: [number, number, number], d: Desenho): [number, number, number, number] => {
  const a = mascaraEsticada(m);
  if (!d.porCima) return [0, 0, 0, 1 - (d.luzFundo + (d.luzPessoa - d.luzFundo) * a)];
  const k = d.luzPessoa * d.forca;
  return [Math.min(p[0] * k, a * d.forca), Math.min(p[1] * k, a * d.forca), Math.min(p[2] * k, a * d.forca), a * d.forca];
};

/** O mesmo pixel no WebGL (Pessoa.tsx). */
export const SOMBREADOR = `precision mediump float;
uniform sampler2D tex;
uniform vec2 escala, desloca, limitePessoa, inicioMascara;
uniform float porCima, luzFundo, luzPessoa, forca;
varying vec2 uv;
void main() {
  vec2 up = min(uv * escala, limitePessoa);
  vec2 um = max(uv * escala + desloca, inicioMascara);
  float a = clamp((texture2D(tex, um).g - ${PESSOA.mascara.de.toFixed(2)}) / ${(PESSOA.mascara.ate - PESSOA.mascara.de).toFixed(2)}, 0.0, 1.0);
  if (porCima < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - (luzFundo + (luzPessoa - luzFundo) * a)); return; }
  float k = a * forca;
  gl_FragColor = vec4(min(texture2D(tex, up).rgb * luzPessoa * forca, vec3(k)), k);
}`;

export const VERTICES = `attribute vec2 p;
varying vec2 uv;
void main() { uv = vec2((p.x + 1.0) / 2.0, 1.0 - (p.y + 1.0) / 2.0); gl_Position = vec4(p, 0.0, 1.0); }`;

/** Onde o vídeo do recorte começa, em quadros da peça (o `trimBefore`, fracionário: o recorte começa num quadro da
    GRAVAÇÃO, que não cai sempre num quadro da peça), para um pedaço montado numa <Sequence> no `f0` dele. */
export const inicioDoRecorte = (p: PedacoDaPessoa, fps: number) => Math.max(0, (p.de - p.recorte!.de) * fps);
