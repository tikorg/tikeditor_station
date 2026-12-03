import { FPS } from "../theme";
import { erroDoEscuro } from "./escuro";
import { cobre, PASSAGEM, SAIDA_DO_CARTAO, type Linha, type SobreNaLinha } from "./linha";

/* O caminho rápido do render (`container/render/remotion.mjs`, "FAST PATH"; a prova WP9, defeito 14: um
   corte de 60 s de uma gravação levava 15 s no motor antigo, de ffmpeg, e 2 min aqui, com o navegador
   decodificando a gravação quadro a quadro). Uma peça que é só a gravação cortada e enquadrada, com cartões
   por cima, é desenhada em DUAS camadas: a gravação, pelo ffmpeg, direto do arquivo (o recorte de cada
   instante sai daqui, da mesma câmera que o player desenha); os cartões, pelo navegador, só nos quadros em
   que mudam (com eles vai o `escuro` do trecho, um degradê parado: Gravacao.tsx, `EscuroDoTrecho`). Este arquivo diz, só com a linha do tempo, se a peça serve e qual é o recorte de cada quadro. */

/** O pedaço do ARQUIVO que enche o quadro num instante: a mídia, o segundo dela, o retângulo em px do
    arquivo, e o volume do trecho. */
export type Recorte = {
  midia: string; segundo: number; x: number; y: number; l: number; a: number; volume: number;
  /** (2026-11-27) quantos quadros do arquivo andam a cada quadro do vídeo: a `velocidade` do trecho, só quando não é 1 */
  velocidade?: number;
  /** quando o trecho NÃO enche o quadro (`encaixe: "inteiro"`: a imagem inteira sobre o próprio desfoque): a
      caixa dele no quadro, em px; o resto do quadro é o desfoque do mesmo arquivo (Gravacao.tsx). `some`: a beira
      da faixa de uma tela dividida que some no desfoque (`someDaFaixa`) */
  caixa?: { x: number; y: number; l: number; a: number; some?: Parada[] };
};

/** O desfoque atrás de um trecho que não enche o quadro, como o Gravacao.tsx o desenha: o render lê daqui. */
export const DESFOQUE = { raio: 40, brilho: 0.7, escala: 1.15 };

/** (2026-11-27) Os quadros que só o navegador desenha, em faixas [de, até) de quadros da peça: o render desenha esses
    quadros INTEIROS pela página, a mesma do caminho de sempre, e os emenda entre os pedaços do ffmpeg (remotion.mjs,
    "THE PAGE'S FRAMES"). São os poucos quadros de uma coisa que a camada dos cartões não carrega: o filme
    queimando e a luz vazando (misturam-se ao quadro de baixo, num corte da gravação ou na entrada de um cartão) e o
    borrão de um soco forte. Lidos das mesmas funções que os desenham (`veuEm`, `camera`). */
export const quadrosDoNavegador = (linha: Linha): [number, number][] => {
  const faixas: [number, number][] = [];
  for (let q = 0; q < linha.total; q++) {
    const v = linha.veuEm(q / FPS);
    if (!v.queimado && !v.luz && !linha.camera(q / FPS).borrao) continue;
    const ultima = faixas[faixas.length - 1];
    if (ultima && ultima[1] === q) ultima[1] = q + 1;
    else faixas.push([q, q + 1]);
  }
  return faixas;
};

/** Uma parada de um degradê de alfa de cima para baixo: [px do alto da caixa, alfa 0..1]. */
export type Parada = [number, number];

/** O degradê de alfa das paradas, como `mask-image` (preto: só o alfa conta). */
export const mascaraDasParadas = (paradas: Parada[]) =>
  `linear-gradient(to bottom, ${paradas.map(([px, alfa]) => `${alfa >= 1 ? "#000" : alfa <= 0 ? "transparent" : `rgba(0,0,0,${alfa})`} ${px}px`).join(", ")})`;

/** Quanto da altura do quadro a beira da faixa leva para sumir no fundo desfocado (a mesma medida da imagem que sangra). */
export const SOME_NA_EMENDA = 0.07;

/** (2026-11-21, o dono: "ele usa o antigo em algumas e o novo em outras") A faixa da tela dividida (um trecho com
    `quadro` sobre o próprio desfoque, da largura do quadro e mais baixa que ele): a beira dela que encontra a parte
    livre some num degradê, sem linha reta. As paradas do degradê (px do alto da caixa do trecho), ou null quando a
    beira é seca. Gravacao.tsx desenha com elas; o caminho rápido do render as lê no recorte (`caixa.some`). */
export const someDaFaixa = (t: { quadro?: unknown; fundoDesfocado: boolean; caixa: { left: number; top: number; width: number; height: number } }, L: { width: number; height: number }): Parada[] | null => {
  const b = t.caixa;
  const some = SOME_NA_EMENDA * L.height;
  const faixa = !!t.quadro && t.fundoDesfocado && b.height < L.height - 2 && b.width >= L.width - 2;
  const emCima = faixa && b.top > 2;
  const emBaixo = faixa && b.top + b.height < L.height - 2;
  if (!emCima && !emBaixo) return null;
  const px = (n: number) => Math.round(n);
  return [
    ...(emCima ? ([[0, 0], [px(some * 0.35), 0.35], [px(some), 1]] as Parada[]) : ([[0, 1]] as Parada[])),
    ...(emBaixo ? ([[px(b.height - some), 1], [px(b.height - some * 0.35), 0.35], [px(b.height), 0]] as Parada[]) : ([[b.height, 1]] as Parada[])),
  ];
};

/** Por que a peça NÃO pode ir pelo caminho rápido, ou null. Conservador: na dúvida, o caminho de sempre. */
export const foraDoCaminhoRapido = (linha: Linha): string | null => {
  if (linha.fatal) return linha.fatal;
  if (!linha.trechos.length) return "a peça não tem trechos";
  const L = linha.layout;
  for (const t of linha.trechos) {
    if (t.tipo !== "video" || !t.figura) return `o trecho ${t.id} não é um vídeo`;
    // (2026-11-27) a velocidade: o ffmpeg mostra o mesmo quadro do arquivo que o navegador (remotion.mjs, `noRelogio`), e
    // o som é o da peça inteira, mixado pelo próprio Remotion (`trilhaDaPeca`)
    if (t.filtro) return `o trecho ${t.id} tem filtro`;
    if (!(t.figura.largura && t.figura.altura)) return `a mídia do trecho ${t.id} não tem tamanho`;
    const b = t.caixa;
    // um trecho que não enche o quadro só serve sobre o próprio desfoque (sem ele, aparece o fundo da peça)
    const cheio = Math.abs(b.left) <= 0.5 && Math.abs(b.top) <= 0.5 && Math.abs(b.width - L.width) <= 0.5 && Math.abs(b.height - L.height) <= 0.5;
    if (!cheio && !t.fundoDesfocado) return `o trecho ${t.id} não enche o quadro`;
  }
  // (2026-11-27) um zoom que se move e o soco de um corte da gravação são a câmera: o recorte de cada quadro já a traz
  // (`linha.camera`), e o render desenha cada quadro com a janela dele (remotion.mjs, `janelaExata`). As passagens de um
  // corte da gravação (o som delas é um efeito do documento desde 2026-11-25): o preto, o apagão, o clarão e a forma são
  // véus por cima de tudo, na camada dos cartões (`Veus`, `Clarao`); o filme queimando, a luz vazando e o borrão de um
  // soco forte, a página desenha nos quadros deles (`quadrosDoNavegador`)
  const porCima = foraPorCima(linha);
  if (porCima) return porCima;
  // (2026-11-27) música e efeitos sonoros são só som: o render faz o som da peça inteira pelo próprio Remotion, sem
  // imagem (`trilhaDaPeca`), e a imagem segue o caminho rápido
  if (linha.fundo.midia) return "o fundo é uma mídia";
  if (linha.cartoes.some(c => c.escurece === true)) return "um cartão escurece a gravação";
  // (2026-11-17) o filme queimando e a luz vazando de um cartão clareiam o quadro de BAIXO (mistura): desde 2026-11-27, os
  // quadros deles são da página (`quadrosDoNavegador`)
  if (linha.levas.length) return "uma tela leva um item para outra";
  return null;
};

/* (2026-11-27, o TRAVERSE do Cliente A: 19 vídeos do banco por cima da tela dividida, 85 min no servidor) O que vai
   por cima da gravação. Um VÍDEO por cima muda a cada quadro: o ffmpeg o desenha, entre a gravação e os cartões, com
   o que a página diz dele em cada quadro (PorCima.tsx, `sobresDoQuadro` e `fixosDasSobres`: o pedaço do arquivo, a
   caixa, o filtro, o alfa da beira, o que fica por baixo). Uma FOTO ou um slide por cima não muda: vai na camada dos
   cartões, desenhado pelo navegador como sempre, e só é fotografado onde muda. */

/** Uma sobreposta que o caminho rápido desenha pelo ffmpeg (um vídeo); as outras vão na camada dos cartões. */
export const sobreDoFfmpeg = (s: SobreNaLinha) => s.arquivo?.tipo === "video";

/** Uma `solta` que não enche o quadro (o logo da marca, um selo) fica ACIMA das telas cheias e das imagens que enchem
    o quadro (H2: posto "do início ao fim", o selo sumia atrás de toda foto e da tela de sistema); as outras, sobre a
    gravação, por baixo dos cartões. PorCima.tsx desenha cada grupo na sua camada (Peca.tsx desenha as duas). */
export const eSeloSolto = (s: SobreNaLinha) => s.solta === true && !s.cobre;

/** Quantos quadros a sobreposta fica na página, desde F(em) (a <Sequence> dela em PorCima.tsx; sem as levas). */
export const quadrosDaSobre = (s: SobreNaLinha) => Math.max(1, Math.round((s.ate + (s.levada ? PASSAGEM.viagem : 0) + (s.fica ?? 0)) * FPS) - Math.round(s.em * FPS));

/** As passagens de um vídeo por cima que o ffmpeg desenha igual: o corte, e o clarão (desenhado por cima de tudo, na
    camada dos cartões). As outras mexem no bloco a cada quadro. */
const CORTES_DO_VIDEO = ["corte", "clarao"];
/** As que nenhuma sobreposta leva pelo caminho rápido: deslizar (a que enche o quadro empurra a gravação; e o
    documento sozinho não diz qual enche), o véu que clareia o quadro de baixo (uma mistura) e os outros véus (na
    camada dos cartões ainda não saem iguais aos de sempre: 2026-11-27, um cartão que sai no `preto` também não). */
const PASSAGENS_FORA = ["empurrar", "viagem", "descida", "queimado", "luz", "preto", "apagao", "forma"];

const foraPorCimaJa = new WeakMap<Linha, string | null>();
/** Por que o que vai por cima não pode ir pelo caminho rápido, ou null (a peça inteira; `Camada` pergunta a cada quadro). */
const foraPorCima = (linha: Linha): string | null => {
  if (!foraPorCimaJa.has(linha)) foraPorCimaJa.set(linha, motivoPorCima(linha));
  return foraPorCimaJa.get(linha)!;
};
const motivoPorCima = (linha: Linha): string | null => {
  const F = (s: number) => Math.round(s * FPS);
  for (const s of linha.sobre) {
    if ([s.entra, s.sai].some(p => PASSAGENS_FORA.includes(p))) return `o bloco por cima ${s.id} entra ou sai deslizando ou num véu`;
    if (!sobreDoFfmpeg(s)) continue;
    if ([s.entra, s.sai].some(p => !CORTES_DO_VIDEO.includes(p))) return `o vídeo por cima ${s.id} entra ou sai mexendo (só no corte ou no clarão)`;
    if (s.forma === "circulo") return `o vídeo por cima ${s.id} é um círculo`;
    if (s.borda === "rasgada") return `o vídeo por cima ${s.id} tem a beira rasgada`;
    if (s.escuro !== undefined) return `o vídeo por cima ${s.id} escurece de uma beira`;
    if (s.vai) return `o vídeo por cima ${s.id} vai para outro lugar`;
    if (s.aproxima > 0) return `o vídeo por cima ${s.id} se aproxima`;
    if (s.levada) return `o vídeo por cima ${s.id} é levado por uma viagem`;
    if (s.caixa.width === null || !(s.arquivo!.largura && s.arquivo!.altura)) return `o vídeo por cima ${s.id} não tem o tamanho do arquivo`;
  }
  // o que fica entre os dois desenhos: o ffmpeg põe o vídeo por baixo de toda a camada dos cartões
  const ordem = [...linha.sobre.filter(s => !eSeloSolto(s)), ...linha.sobre.filter(eSeloSolto)];
  const quadros = (s: SobreNaLinha): [number, number] => [F(s.em), F(s.em) + quadrosDaSobre(s)];
  const cruza = ([a, b]: [number, number], [c, d]: [number, number]) => a < d && c < b;
  for (const v of ordem.filter(sobreDoFfmpeg)) {
    const dele = quadros(v);
    // a beira escura de um trecho (EscuroDoTrecho, Gravacao.tsx) é desenhada com os cartões: ficaria por cima do vídeo
    if (linha.trechos.some(t => t.escuro && !erroDoEscuro(t.escuro) && cruza(dele, [t.f0, t.f0 + t.n]))) return `um trecho escurece de uma beira por baixo do vídeo por cima ${v.id}`;
    // um selo solto fica por cima das telas cheias, que estão na camada dos cartões
    if (eSeloSolto(v) && linha.cheias.some(c => cruza(dele, [F(c.em), F(c.ate + SAIDA_DO_CARTAO)]))) return `o vídeo por cima ${v.id} fica sobre uma tela cheia`;
    // uma foto ou um slide por cima que fica POR BAIXO dele (é desenhada com os cartões)
    const embaixo = ordem.slice(0, ordem.indexOf(v)).find(p => !sobreDoFfmpeg(p) && cruza(dele, quadros(p)));
    if (embaixo) return `a imagem por cima ${embaixo.id} fica por baixo do vídeo por cima ${v.id}`;
  }
  return null;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** O recorte do quadro `frame` (a peça já passou por `foraDoCaminhoRapido`). */
export const recorteDoQuadro = (linha: Linha, frame: number): Recorte | null => {
  const t = (frame + 0.5) / FPS;
  const trecho = linha.trechoEm(t);
  const m = trecho?.figura;
  if (!trecho || !m || !m.largura || !m.altura || !trecho.midia) return null;
  const b = trecho.caixa;
  const cam = linha.camera(frame / FPS);
  const c = cobre(b, m.largura, m.altura, trecho.quadro?.foco);
  // um ponto do arquivo (sx, sy) aparece em cam.x + cam.escala * (c.dx + sx * c.k): o que cabe na caixa é
  return {
    midia: trecho.midia,
    // (o trecho começa no QUADRO do arquivo mais perto do `de`, como o player e o render de sempre:
    // `trimBefore` em Gravacao.tsx; um `de` de fala:"…" quase nunca cai num quadro) e anda `velocidade` quadros
    // do arquivo a cada quadro da peça (2026-11-27: o `playbackRate`; o Remotion pede ao arquivo o instante
    // (trimBefore + quadro × velocidade) / FPS, `getMediaTime`; em 9 casas: o render acha o quadro do arquivo por ele)
    segundo: Math.round(((Math.round(trecho.de * FPS) + Math.min(frame - trecho.f0, trecho.n - 1) * trecho.velocidade) / FPS) * 1e9) / 1e9,
    ...(trecho.velocidade !== 1 ? { velocidade: trecho.velocidade } : {}),
    x: r2((-cam.x / cam.escala - c.dx) / c.k),
    y: r2((-cam.y / cam.escala - c.dy) / c.k),
    l: r2(b.width / cam.escala / c.k),
    a: r2(b.height / cam.escala / c.k),
    volume: trecho.volume,
    ...(trecho.fundoDesfocado ? { caixa: { x: r2(b.left), y: r2(b.top), l: r2(b.width), a: r2(b.height), ...someDoRecorte(trecho, linha) } } : {}),
  };
};
const someDoRecorte = (trecho: Parameters<typeof someDaFaixa>[0], linha: Linha) => {
  const some = someDaFaixa(trecho, linha.layout);
  return some ? { some } : {};
};

/** A impressão digital do que está desenhado (o HTML dos cartões), com os números em 3 casas: dois quadros
    com a mesma impressão têm os mesmos cartões (uma mola a menos de um milésimo do fim já assentou). */
export const digitalDe = (html: string) => {
  const texto = html.replace(/-?\d+\.\d{3,}/g, n => Number(n).toFixed(3));
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 + c, 0x85ebca6b) ^ (h2 >>> 13);
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}${texto.length.toString(36)}`;
};

/** A margem em volta de um elemento que a sombra, o traço ou o contorno dele pintam (px). */
const margemDe = (cs: CSSStyleDeclaration) => {
  let m = 2;
  for (const sombra of [cs.textShadow, cs.boxShadow]) {
    if (!sombra || sombra === "none") continue;
    // cada sombra: cor + deslocamento x, y + desfoque (+ espalhamento); as vírgulas de dentro de rgba() não separam
    for (const uma of sombra.split(/,(?![^(]*\))/)) {
      const n = (uma.replace(/rgba?\([^)]*\)/g, "").match(/-?[\d.]+px/g) ?? []).map(parseFloat);
      m = Math.max(m, Math.max(Math.abs(n[0] ?? 0), Math.abs(n[1] ?? 0)) + (n[2] ?? 0) + Math.abs(n[3] ?? 0) + 2);
    }
  }
  const traco = parseFloat(cs.getPropertyValue("-webkit-text-stroke-width")) || 0;
  const contorno = cs.outlineStyle !== "none" ? (parseFloat(cs.outlineWidth) || 0) + (parseFloat(cs.outlineOffset) || 0) : 0;
  return m + traco + contorno;
};

const FOLGA_DE_FILTRO = 160;

/** A caixa do que está PINTADO dentro de `palco` (px do quadro: [x0, y0, x1, y1]), ou null quando nada é
    pintado. Conservadora: conta todo elemento visível com texto, imagem, fundo, borda ou sombra, com a
    margem da sombra dele; um filtro (dele ou de quem o contém) abre uma folga larga. O render confere um
    quadro inteiro contra ela antes de confiar (remotion.mjs: nada pintado fora da faixa). */
export const caixaPintada = (palco: Element): [number, number, number, number] | null => {
  const base = palco.getBoundingClientRect();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const filtrado = new Map<Element, boolean>();
  const comFiltro = (el: Element | null): boolean => {
    if (!el || el === palco) return false;
    const sabido = filtrado.get(el);
    if (sabido !== undefined) return sabido;
    const cs = getComputedStyle(el);
    const tem = (cs.filter && cs.filter !== "none") || (cs.backdropFilter && cs.backdropFilter !== "none") || comFiltro(el.parentElement);
    filtrado.set(el, !!tem);
    return !!tem;
  };
  for (const el of palco.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) continue;
    if (!(el as HTMLElement).checkVisibility?.({ visibilityProperty: true })) continue;
    const cs = getComputedStyle(el);
    const nome = el.tagName.toLowerCase();
    const texto = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent?.trim());
    const pseudo = ["::before", "::after"].some(p => { const c = getComputedStyle(el, p).content; return !!c && c !== "none" && c !== "normal"; });
    const pintado =
      texto || pseudo || el instanceof SVGElement || ["img", "canvas", "video", "input", "textarea", "hr"].includes(nome) ||
      cs.backgroundImage !== "none" || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) ||
      (cs.borderStyle !== "none" && parseFloat(cs.borderTopWidth + "") + parseFloat(cs.borderBottomWidth + "") + parseFloat(cs.borderLeftWidth + "") + parseFloat(cs.borderRightWidth + "") > 0) ||
      cs.boxShadow !== "none" || cs.outlineStyle !== "none" || (cs.maskImage && cs.maskImage !== "none");
    if (!pintado) continue;
    const m = margemDe(cs) + (pseudo ? 40 : 0) + (comFiltro(el) ? FOLGA_DE_FILTRO : 0);
    x0 = Math.min(x0, r.left - base.left - m);
    y0 = Math.min(y0, r.top - base.top - m);
    x1 = Math.max(x1, r.right - base.left + m);
    y1 = Math.max(y1, r.bottom - base.top + m);
  }
  if (!(x1 > x0 && y1 > y0)) return null;
  return [Math.floor(Math.max(0, x0)), Math.floor(Math.max(0, y0)), Math.ceil(Math.min(base.width, x1)), Math.ceil(Math.min(base.height, y1))];
};
