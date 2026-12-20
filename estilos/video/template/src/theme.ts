import { createContext, useContext } from "react";
import { staticFile, useVideoConfig } from "remotion";
import type { BrandColors } from "./config";
import { fonteDaMarca, INTER, MANROPE, SORA } from "./fonts";
import { MARCA, type Marca } from "./marca";

/* O projeto em branco: a gravação do cliente e só o que o projeto do pedido põe por cima. Nada fica
   fixo na tela. As cores vêm da marca da conta (marca.json); mude a marca lá, não aqui. */

export const FPS = 30;

export type FormatId = "reels" | "feed" | "youtube" | "quadrado";
export type Orientacao = "em_pe" | "deitado";

/** A orientação da gravação do documento que está sendo desenhado (peca/Peca.tsx põe, pelo tamanho da
    mídia do primeiro trecho). Fora de um documento (a prévia de uma tela), deitada. */
export const OrientacaoCtx = createContext<Orientacao>("deitado");

export type Caixa = { left: number; top: number; width: number; height: number };

export type Layout = {
  id: FormatId;
  width: number;
  height: number;
  /** Onde a gravação é desenhada (object-fit: cover). */
  pessoa: Caixa;
  /** Uma gravação que não enche o formato (em pé no YouTube): o fundo é ela mesma, desfocada. */
  fundoDesfocado: boolean;
  /** A margem que nada atravessa (os cantos que a plataforma cobre ficam fora). */
  margem: { left: number; right: number; top: number; bottom: number };
  /** Tamanho das telas (os px das telas são multiplicados por ele). */
  escala: number;
  /** Onde fica a coluna das telas de cada lado: no YouTube, os terços; no celular, a faixa de baixo. */
  coluna: { width: number; top: number };
  /** YouTube com gravação EM PÉ: a pessoa numa coluna à esquerda e este painel ao lado, onde todo cartão
      fica (no meio dele), sobre o chão claro da marca. Null nos outros. É do formato: vale para qualquer
      skill (o vídeo de vendas, o selfie com clone). */
  painel: Caixa | null;
};

const SIZES: Record<FormatId, { width: number; height: number }> = {
  youtube: { width: 1920, height: 1080 },
  reels: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
  // 2026-11-11: o quadro de um GIF, de uma figurinha, de um logo animado
  quadrado: { width: 1080, height: 1080 },
};

export const layoutOf = (id: FormatId, orientacao: Orientacao): Layout => {
  const { width, height } = SIZES[id];
  if (id === "youtube") {
    const deitado = orientacao === "deitado";
    const col = Math.round((1080 * 9) / 16);
    return {
      id, width, height,
      // em pé: a pessoa à esquerda (as medidas do vídeo de vendas de onde o leiaute vem) e o painel ao lado
      pessoa: deitado ? { left: 0, top: 0, width, height } : { left: 120, top: 0, width: col, height },
      fundoDesfocado: false,
      painel: deitado ? null : { left: 120 + col + 90, top: 150, width: width - (120 + col + 90) - 100, height: 780 },
      // os controles do player do YouTube cobrem os 10% de baixo (108 px) quando o mouse passa
      margem: { left: 80, right: 80, top: 70, bottom: 150 },
      // 11-08: os juízes acharam os cartões pequenos em 1920 ao lado do Claude Code (30% da largura, texto miúdo)
      // (em pé os cartões moram no painel de 1002 px, ao lado da pessoa: lá eles são 12% maiores, a letra da
      // frase-chave com os 65 px do vídeo de vendas de onde o leiaute vem; a 1,25 ficavam com 59% do painel)
      // (H2, 2ª prova: a 1,4 a frase-chave ocupava 44% da largura do quadro contra 52% do vídeo de vendas, e a
      // pílula, o selo e o botão saíam 20 a 25% menores: o cartão toma o painel inteiro, 1000 dos 1002 px)
      escala: deitado ? 1.25 : 1.68,
      coluna: { width: deitado ? 700 : 1000, top: 150 },
    };
  }
  if (id === "reels") {
    return {
      id, width, height,
      pessoa: { left: 0, top: 0, width, height },
      fundoDesfocado: false,
      painel: null,
      // a interface do Reels cobre o topo, a lateral direita e o rodapé
      margem: { left: 60, right: 120, top: 250, bottom: 360 },
      escala: 1.3,
      coluna: { width: 900, top: 1020 },
    };
  }
  if (id === "quadrado") {
    return {
      id, width, height,
      pessoa: { left: 0, top: 0, width, height },
      fundoDesfocado: false,
      painel: null,
      margem: { left: 60, right: 60, top: 60, bottom: 60 },
      escala: 1.1,
      coluna: { width: 900, top: 600 },
    };
  }
  return {
    id, width, height,
    pessoa: { left: 0, top: 0, width, height },
    fundoDesfocado: false,
    painel: null,
    margem: { left: 60, right: 60, top: 60, bottom: 60 },
    escala: 1.15,
    coluna: { width: 900, top: 760 },
  };
};

/** Os formatos de vídeo, na ordem em que a casa os lista. */
export const FORMATOS_DE_VIDEO: FormatId[] = ["youtube", "reels", "feed", "quadrado"];

/** Os tamanhos de cada formato (Root.tsx). */
export const FORMATOS = SIZES;

/** O tamanho do QUADRO da peça quando a composição desenha só um pedaço dele (a faixa dos cartões do
    caminho rápido do render, `peca/Peca.tsx`): o formato continua o da peça, não o do pedaço. */
export const TamanhoCtx = createContext<{ width: number; height: number } | null>(null);

/** O layout do formato que está renderizando, pelo tamanho da composição. */
export const useLayout = (): Layout => {
  const composicao = useVideoConfig();
  const { width, height } = useContext(TamanhoCtx) ?? composicao;
  const id = (Object.keys(SIZES) as FormatId[]).find(k => SIZES[k].width === width && SIZES[k].height === height) ?? "youtube";
  return layoutOf(id, useContext(OrientacaoCtx));
};

/* As fontes das telas: as da casa (Sora nos títulos, Inter no texto, Manrope na marca), ou a fonte da
   conta em tudo quando a marca do documento tem uma (`usarMarca`). Como `c`, `fonts` devolve sempre a
   que está valendo. */
const DA_CASA = { display: SORA, text: INTER, brand: MANROPE };
type Fontes = typeof DA_CASA;
let fontesAtuais: Fontes = DA_CASA;
export const fonts: Fontes = new Proxy({} as Fontes, { get: (_, chave) => (tintaDoCartao()?.fontes?.[chave as keyof Fontes] ?? fontesAtuais[chave as keyof Fontes]) });

/* (2026-12-20, CONTRATO_PEDIDOS 192) A APARÊNCIA QUE A PESSOA ESCOLHEU vale por CARTÃO ("Todos" ou "Só este"), e as telas
   leem a cor e a letra de `c` e `fonts`, que são do módulo. Por isso os dois olham primeiro o contexto do cartão em que
   o componente está (`TintaDoCartaoCtx`, posto pelo `UmCartao`), e só depois a marca do documento. `useContext` fora de
   um desenho lança: ali vale a da marca, como sempre. Num documento em que ninguém escolheu (`haTinta` falso) o
   contexto nem é lido: o caminho de sempre, igual. */
export type TintaDoCartao = { paleta: Paleta; fontes?: Partial<Fontes> };
export const TintaDoCartaoCtx = createContext<TintaDoCartao | null>(null);
let haTinta = false;
/** A tinta da aparência escolhida no cartão em que o componente está, ou null (só durante um desenho). */
export const tintaDoCartao = (): TintaDoCartao | null => {
  if (!haTinta) return null;
  try {
    return useContext(TintaDoCartaoCtx);
  } catch {
    return null;
  }
};


/* ---- as cores: as da marca, e os neutros em volta delas ---- */

/** (192) Uma cor que não é só #hex (o vidro e o degradê de uma aparência escolhida): conta a primeira cor escrita nela;
    sem nenhuma ("transparent"), o preto: por baixo está o vídeo, e a letra é a clara. Só num documento com escolha:
    nos outros a conta é a de sempre, até onde ela erra. */
const hex = (value: string): number[] => {
  if (haTinta && !/^#?[0-9a-f]{3,8}$/i.test(value)) {
    const m = value.match(/#[0-9a-f]{3,6}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/i)?.[0];
    if (!m) return [0, 0, 0];
    if (m[0] !== "#") return m.match(/\d+/g)!.slice(0, 3).map(Number);
    value = m;
  }
  const v = value.replace("#", "");
  const full = v.length === 3 ? v.split("").map(ch => ch + ch).join("") : v;
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
};
const toHex = (rgb: number[]) => "#" + rgb.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0")).join("");
/** `a` misturada com `b` por `p` (0 = a, 1 = b). */
export const mix = (a: string, b: string, p: number) => toHex(hex(a).map((n, i) => n + (hex(b)[i]! - n) * p));
/** Uma cor com transparência, para sombras e anéis. */
export const alpha = (color: string, a: number) => `rgba(${hex(color).join(",")},${a})`;
/** A luminância de uma cor #rgb / #rrggbb, de 0 (preto) a 1 (branco). */
export const luminance = (color: string) => {
  const [r, g, b] = hex(color).map(n => {
    const s = n / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

const paleta = (marca: Pick<Marca, "cores">) => {
  const ACCENT = marca.cores[0] ?? "#2563eb";
  const SECOND = marca.cores[1] ?? mix(ACCENT, "#17131f", 0.45);
  return {
    accent: ACCENT,
    /** o texto em cima da cor da marca */
    onAccent: luminance(ACCENT) > 0.55 ? "#17151f" : "#ffffff",
    second: SECOND,
    /** o cartão escuro, puxado para a cor da marca */
    card: mix(ACCENT, "#0b1020", 0.86),
    cardLine: alpha("#ffffff", 0.08),
    cardText: "#ffffff",
    /** um item do cartão que ainda não foi dito */
    cardMuted: alpha("#ffffff", 0.38),
    /** o texto pequeno que tem que ser lido (o rótulo de um destaque, o rodapé do QR); cardMuted é o item apagado */
    cardSoft: alpha("#ffffff", 0.7),
    light: "#ffffff",
    ink: "#17151f",
    muted: "#6a6878",
    good: "#22c55e",
    bad: "#ef4444",
    /** (2026-12-11, CONTRATO_PEDIDOS 164) a cor do brilho do visual escuro: a da marca clareada, mais numa marca escura
        (um azul-marinho ou um preto brilhando com a própria cor não se vê sobre o chão escuro) */
    glow: mix(ACCENT, "#ffffff", luminance(ACCENT) < 0.08 ? 0.5 : luminance(ACCENT) < 0.2 ? 0.3 : 0.12),
  };
};
export type Paleta = ReturnType<typeof paleta>;
/** A paleta da marca do documento, sem o visual da peça nem a aparência do cartão (é dela que cada aparência sai). */
export const paletaDaMarca = () => semVisual;

/* (2026-12-11, CONTRATO_PEDIDOS 164) O VISUAL ESCURO COM BRILHO da peça (`peca.visual: "brilho"`; o dono, do vídeo
   do Cliente A: "visual escuro com brilho … tudo isso é importante"). Uma chave da PEÇA, nunca de um cartão: o vídeo
   inteiro num tom só. Sem ela, a paleta de sempre, byte a byte.
   - a paleta: o claro das telas (a folha, o cartão claro, a pílula) vira um quase preto puxado para a marca, e a letra
     escura vira clara. Toda tela que pinta com `c.light` e `c.ink` vira junto;
   - o chão das telas cheias (`chaoComBrilho`): quase preto, um brilho largo da marca no meio e a grade de pontos;
   - a caixa (`sombraComBrilho`): a folha e o cartão da casa ganham um fio fino na cor do brilho e um halo dela em volta.
   A ficha da conta (`marca.estilo`) vale por cima, como sempre: o cartão dela é o dela. */
export type VisualDaPeca = "brilho";
let visualAtual: VisualDaPeca | null = null;
/** O visual da peça que está valendo, ou null (o de sempre). */
export const visualDaPeca = () => visualAtual;
const comBrilho = (p: Paleta): Paleta => ({
  ...p,
  light: mix(p.accent, "#0c0b12", 0.9),
  ink: "#f5f4fa",
  muted: "#a9a7b7",
  card: mix(p.accent, "#07060c", 0.9),
  cardLine: alpha(p.glow, 0.45),
});
/** O fio e o halo de uma caixa no visual com brilho (a folha das telas de dados, o cartão da casa); `u` = a escala. */
export const sombraComBrilho = (u = 1) =>
  `0 0 0 ${Math.max(1, 2 * u).toFixed(2)}px ${alpha(atual.glow, 0.75)}, 0 0 ${Math.round(56 * u)}px ${alpha(atual.glow, 0.42)}, 0 ${Math.round(30 * u)}px ${Math.round(80 * u)}px rgba(0,0,0,.55)`;
/** O chão escuro com brilho (um fundo CSS do quadro inteiro): o brilho largo e fraco da marca no meio, a grade de
    pontos e o quase preto da marca. É o chão de TODA tela cheia no visual com brilho (as folhas, as cenas escuras de
    `telas/escuro.tsx`, a vitrine): um tom só no vídeo inteiro. (2026-12-11, o dono: "chão preto"; o da referência
    mede ~6 de 255 nos cantos: o brilho saiu de 0,2 para 0,1 e o fundo ficou mais perto do preto.) `vida` = segundos
    desde a entrada da tela (o brilho respira devagar). */
export const chaoComBrilho = (vida = 0) => {
  const respira = 0.88 + 0.12 * Math.sin(vida * 0.9);
  return `radial-gradient(rgba(255,255,255,.06) 1.6px, transparent 1.6px) 0 0 / 44px 44px, radial-gradient(62% 52% at 50% 40%, ${alpha(atual.glow, 0.1 * respira)} 0%, ${alpha(atual.glow, 0)} 100%), ${mix(atual.accent, "#040307", 0.96)}`;
};

/* A marca é dado: a do documento (peca/Peca.tsx chama usarMarca antes de desenhar as telas), ou a
   deste projeto (marca.json). As telas continuam lendo `c.accent`, `c.card`…: `c` devolve sempre a cor
   da marca que está valendo. Uma página desenha um documento só, então uma marca só. */
let atual: Paleta = paleta(MARCA);
let semVisual: Paleta = atual;
const cor = (valor: unknown): valor is string => typeof valor === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(valor);

/** A marca que vale a partir de agora: a do documento (as cores que não forem #rgb / #rrggbb saem), ou a do projeto. */
export const usarMarca = (marca?: { cores?: unknown; fonte?: unknown; logo?: unknown; nome?: unknown; estilo?: unknown } | null, visual?: unknown, escolhida = false) => {
  haTinta = escolhida;
  estiloAtual = lerEstilo(marca ? marca.estilo : MARCA.estilo);
  const cores = Array.isArray(marca?.cores) ? marca.cores.filter(cor) : [];
  const base = paleta(cores.length ? { cores } : MARCA);
  // (CONTRATO_PEDIDOS 164) o visual da peça: só "brilho" muda alguma coisa
  visualAtual = visual === "brilho" ? "brilho" : null;
  semVisual = base;
  atual = visualAtual ? comBrilho(base) : base;
  const familia = fonteDaMarca(marca ? marca.fonte : MARCA.fonte);
  fontesAtuais = familia ? { display: familia, text: familia, brand: familia } : DA_CASA;
  const logo = marca ? marca.logo : MARCA.logo;
  logoAtual = typeof logo === "string" && logo ? logo : null;
};

/* O ESTILO DO PRODUTO da conta (2026-11-24, o dono: "forçar o agente sempre a usar os cartões/identidade visual
   da empresa nas edições"; um filme de outro produto não pode sair com o cartão da casa). É a ficha que a estação
   mede no site do cliente (`pesquisa site`) e a conta guarda em `marca.estilo`: o chão, o cartão (cor, letra,
   linha, sombra, canto), o botão, o peso do título e a moldura (celular ou computador). Com ela, TODO cartão
   (os da casa e os de casca) sai nessa pele, sem o agente escolher; sem ela, nada muda.

   Tudo o que vem dela é conferido aqui antes de virar CSS: uma cor é #hex ou rgb()/rgba(); um degradê e uma
   sombra só têm letras, números e pontuação de medida (nunca `url(`). O que não passa é como se não viesse. */
export type EstiloDaConta = {
  /** (192) esta ficha não é a da conta: é a aparência que a pessoa escolheu (telas/aparencia.ts) */
  escolhida?: true;
  moldura?: "celular" | "computador";
  /** (2026-12-06, CONTRATO_PEDIDOS 145) `desenho`: o que se desenha por cima do chão da marca, em todo chão dela
      (as telas cheias, o fundo vivo claro, o fechamento, os cartões da marca): "grade" = a grade de pontos que anda
      devagar (`GradeDaFicha`). Sem ele, o chão de sempre. */
  chao?: { cor?: string; degrade?: string; desenho?: "grade" };
  cartao?: { fundo?: string; texto?: string; suave?: string; linha?: string; sombra?: string; canto?: number | "pilula";
    /** (192) só de uma aparência escolhida (telas/aparencia.ts), nunca da ficha lida da conta: a caixa de vidro (desfoca
        o vídeo atrás dela), e a caixa que não existe (a letra direto no vídeo ou no chão da tela cheia) */
    vidro?: true; nu?: "imagem" | "chao" };
  botao?: { fundo?: string; texto?: string; canto?: number | "pilula" };
  titulo?: { peso?: number };
  texto?: { peso?: number };
};
const corLivre = (v: unknown): string | undefined => (typeof v === "string" && (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) || /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/i.test(v)) ? v : undefined);
/** (uma cor que entra em `mix` e `luminance`: só #rgb / #rrggbb) */
const corCheia = (v: unknown): string | undefined => (cor(v) ? v : undefined);
const cssDeMedida = (v: unknown): string | undefined => (typeof v === "string" && v.length <= 240 && /^[a-z0-9#%.,()\s-]+$/i.test(v) && !/url|var|expression|image/i.test(v) ? v : undefined);
const cantoDe = (v: unknown): number | "pilula" | undefined => (v === "pilula" || v === "pílula" ? "pilula" : typeof v === "number" && v >= 0 && v <= 80 ? v : undefined);
const pesoDe = (v: unknown): number | undefined => (typeof v === "number" && v >= 100 && v <= 900 ? Math.round(v) : undefined);
const limpo = <T extends object>(o: T): T | undefined => {
  const e = Object.entries(o).filter(([, v]) => v !== undefined);
  return e.length ? (Object.fromEntries(e) as T) : undefined;
};
/** A ficha conferida, ou null quando não há nada que valha. */
export const lerEstilo = (v: unknown): EstiloDaConta | null => {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, Record<string, unknown> | undefined> & { moldura?: unknown };
  const e = limpo<EstiloDaConta>({
    moldura: o.moldura === "celular" || o.moldura === "computador" ? o.moldura : undefined,
    chao: limpo({ cor: corCheia(o.chao?.cor), degrade: /gradient\(/.test(String(o.chao?.degrade ?? "")) ? cssDeMedida(o.chao?.degrade) : undefined, desenho: o.chao?.desenho === "grade" ? ("grade" as const) : undefined }),
    cartao: limpo({ fundo: corCheia(o.cartao?.fundo), texto: corCheia(o.cartao?.texto), suave: corCheia(o.cartao?.suave), linha: corLivre(o.cartao?.linha), sombra: cssDeMedida(o.cartao?.sombra), canto: cantoDe(o.cartao?.canto) }),
    botao: limpo({ fundo: corCheia(o.botao?.fundo), texto: corCheia(o.botao?.texto), canto: cantoDe(o.botao?.canto) }),
    titulo: limpo({ peso: pesoDe(o.titulo?.peso) }),
    texto: limpo({ peso: pesoDe(o.texto?.peso) }),
  });
  return e ?? null;
};
let estiloAtual: EstiloDaConta | null = lerEstilo(MARCA.estilo);
/** O estilo do produto que está valendo (o da marca do documento, ou o do projeto), ou null. */
export const estiloDaConta = () => estiloAtual;

/* O logo da conta: um link (o player do editor recebe o arquivo assinado) ou um arquivo de public/ do
   projeto ("marca/logo.png", como o render e os quadros recebem). Sem logo, null: a tela não desenha
   nada no lugar dele. */
let logoAtual: string | null = MARCA.logo;
/** O endereço do logo da marca que está valendo, ou null. */
export const logoDaMarca = () => (logoAtual ? (/^([a-z][a-z0-9+.-]*:|\/)/i.test(logoAtual) ? logoAtual : staticFile(logoAtual)) : null);

const valendo = (): Paleta => tintaDoCartao()?.paleta ?? atual;
export const c: Paleta = new Proxy({} as Paleta, { get: (_, chave) => valendo()[chave as keyof Paleta], ownKeys: () => Reflect.ownKeys(valendo()), getOwnPropertyDescriptor: (_, chave) => ({ enumerable: true, configurable: true, value: valendo()[chave as keyof Paleta] }) });
/** (2026-12-11, CONTRATO_PEDIDOS 164) A paleta da marca SEM o visual da peça: a de uma coisa do mundo desenhada (o
    relógio, o frasco, a balança), que tem a cor dela em qualquer chão (no escuro com brilho, a tinta dos ponteiros
    viraria a cor clara da letra e sumiria no mostrador branco). */
export const cDaCoisa: Paleta = new Proxy({} as Paleta, { get: (_, chave) => semVisual[chave as keyof Paleta], ownKeys: () => Reflect.ownKeys(semVisual), getOwnPropertyDescriptor: (_, chave) => ({ enumerable: true, configurable: true, value: semVisual[chave as keyof Paleta] }) });

/** A mesma paleta no formato que os componentes antigos esperam. */
export const brand: BrandColors = {
  get primary() { return c.accent; },
  get primaryLight() { return mix(c.accent, "#ffffff", 0.9); },
  background: "#fbfbfd",
  surface: "#ffffff",
  get textPrimary() { return c.ink; },
  get textSecondary() { return c.muted; },
  get success() { return c.good; },
  get danger() { return c.bad; },
  get accent() { return c.second; },
};

/** (192) O desfoque atrás de uma caixa de vidro escolhida pela pessoa, ou nada. */
export const desfoqueDoVidro = (ficha: EstiloDaConta | null | undefined): React.CSSProperties => (ficha?.cartao?.vidro ? { backdropFilter: VIDRO, WebkitBackdropFilter: VIDRO } : {});
const VIDRO = "blur(34px) saturate(1.5)";
/** (192) A sombra das letras quando não há caixa atrás delas, ou nada. */
export const sombraDaLetraNua = (ficha: EstiloDaConta | null | undefined, u = 1): React.CSSProperties => (ficha?.cartao?.nu === "imagem" ? { textShadow: `0 ${6 * u}px ${40 * u}px rgba(0,0,0,.55), 0 ${2 * u}px ${8 * u}px rgba(0,0,0,.35)` } : {});

export const shadow = "0 24px 60px rgba(8,10,20,.35), 0 4px 14px rgba(8,10,20,.18)";
