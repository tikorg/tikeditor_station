import { useEffect, useState } from "react";
import { continueRender, delayRender, Img } from "remotion";
import { marcaDaCaixa, useArquivo, useBloco, useLinha } from "../../peca/contexto";
import { SlideHtml } from "../../peca/Slide";
import { slideTamanhoDaPeca } from "../../peca/slide_desenho";
import type { Elemento, PecaSlides, Slide } from "../../peca/tipos";
import { FPS, logoDaMarca, useLayout } from "../../theme";
import { useEntrada, type TelaBase } from "../base";

/* A logo que se mexe (estilos/logo/template/animado/src/LogoAnimado.tsx, 2026-10-29, como tela da
   biblioteca). Todo valor é função do tempo dentro da volta: o primeiro e o último quadro são a logo
   inteira em repouso, então o cartão inteiro (`em` → `ate`) é UMA volta que repete sem emenda.

   A marca nunca é redesenhada. Vem de um destes, nesta ordem:
   - `peca`: uma peça de logo do projeto (`projeto logo montar`): o slide dela desenhado pelo mesmo código
     de sempre, em duas camadas, o símbolo (tudo que não é texto) e o nome (os textos). O símbolo pode
     amassar e esticar (no máximo 8%, o volume guardado, a partir do pé); o nome só se move, some e é
     revelado, nunca é esticado num eixo só.
   - `imagem`: uma imagem da logo (uma mídia do projeto); ou, sem nada, a logo da conta. Uma imagem só: ela
     se move e muda de tamanho por igual (o nome está dentro dela), com um segundo pulinho no lugar do
     amassado.
   O brilho é uma cópia branca do mesmo desenho sob uma faixa que passa: só acende o que está desenhado.

     pulo:    repouso → agacha → pula → pousa → assenta → o brilho passa → repouso
     entrada: a logo inteira → some num ponto (nunca some de todo: nenhum quadro vazio) → o símbolo volta
              passando do tamanho → o nome aparece do lado do símbolo → repouso

   `modo: "assinatura"` (o fim de um vídeo): toca UMA vez, do começo da entrada (o ponto, na `entrada`; o
   repouso, no `pulo`), numa volta de `volta` segundos, e segura a logo inteira parada até o `ate`. */

export type LogoAnimadoProps = TelaBase & {
  movimento?: "pulo" | "entrada";
  /** uma peça de logo do projeto (papel "logo") */
  peca?: string;
  /** qual versão de cor dessa peça: o id ou o nome do slide (padrão: o primeiro) */
  slide?: string;
  /** uma imagem da logo (uma mídia do projeto), no lugar da peça */
  imagem?: string;
  /** o brilho que passa no fim (padrão: só no pulo) */
  brilho?: boolean;
  /** "assinatura": toca uma vez e segura a logo inteira (o fim de um vídeo); padrão: um laço */
  modo?: "laco" | "assinatura";
  /** só na assinatura: quantos segundos a entrada leva (padrão: 2,4 no pulo, 2,8 na entrada) */
  volta?: number;
};

export const LADO = 512;
/** A caixa do desenho no palco: o lado maior até isto, o pulo incluído. */
const CAIXA = { largura: 430, altura: 400 };
/** A altura do pulo: em alturas do símbolo; uma imagem só pula inteira, mais baixo. */
const PULO = { simbolo: 0.28, inteiro: 0.14 };
const VOLTA = { pulo: 2.4, entrada: 2.8 };
/** Onde a assinatura começa, em fração da volta: o ponto da `entrada`. */
const DE = { pulo: 0, entrada: 0.24 };
const BRILHO_OPACIDADE = 0.6;

/* ---------- o tempo (os números do motor antigo) ---------- */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);
const easeIn = (u: number) => Math.pow(clamp01(u), 3);
const easeInOut = (u: number) => {
  const x = clamp01(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const prog = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

type Key = [at: number, value: number, ease?: (u: number) => number];

/** Um valor por chaves (t de 0 a 1; a curva é a do trecho que TERMINA naquela chave). */
function keys(t: number, list: Key[]) {
  if (t <= list[0]![0]) return list[0]![1];
  for (let i = 1; i < list.length; i++) {
    const [at, value, ease = easeInOut] = list[i]!;
    const [from, start] = list[i - 1]!;
    if (t <= at) return lerp(start, value, ease(prog(t, from, at)));
  }
  return list[list.length - 1]![1];
}

/** O amassado nunca passa de 8%, digam o que disserem as chaves. */
const AMASSA = 0.08;
const amassa = (v: number) => Math.min(1 + AMASSA, Math.max(1 - AMASSA, v));

type Pose = { y: number; sx: number; sy: number; k: number };
const REPOUSO: Pose = { y: 0, sx: 1, sy: 1, k: 1 };

/** O símbolo (ou a imagem inteira) no "pulo": y em alturas de pulo (−1 = o alto), sx/sy o amassado. */
export function pulo(t: number, umaCamada: boolean): Pose {
  const y = keys(t, [
    [0.26, 0],
    [0.31, -0.3, easeIn],
    [0.44, -1, easeOut],
    [0.56, 0, easeIn],
    // uma camada só não amassa: um segundo pulinho conta o pouso
    ...(umaCamada
      ? ([
          [0.62, -0.14, easeOut],
          [0.68, 0, easeIn],
        ] as Key[])
      : []),
  ]);
  if (umaCamada) return { ...REPOUSO, y };
  const sy = keys(t, [[0.16, 1], [0.26, 0.92, easeOut], [0.31, 1.05, easeOut], [0.44, 1], [0.56, 1.04, easeIn], [0.61, 0.92, easeOut], [0.67, 1.02], [0.72, 1]]);
  const sx = keys(t, [[0.16, 1], [0.26, 1.08, easeOut], [0.31, 0.96, easeOut], [0.44, 1], [0.56, 0.97, easeIn], [0.61, 1.08, easeOut], [0.67, 0.99], [0.72, 1]]);
  return { ...REPOUSO, y, sx: amassa(sx), sy: amassa(sy) };
}

/** O símbolo (ou a imagem inteira) na "entrada": k é a escala por igual. Encolhe até um ponto e volta passando do tamanho. */
export function entradaSimbolo(t: number, umaCamada: boolean): Pose {
  const low = umaCamada ? 0.2 : 0.12;
  const k = keys(t, [[0.14, 1], [0.24, low, easeIn], [0.28, low], [0.38, umaCamada ? 1.05 : 1.1, easeOut], [0.43, 0.97], [0.48, 1]]);
  return { ...REPOUSO, k };
}

/** O nome na "entrada": quanto dele está revelado (0–1), o deslize (0–1 do caminho), a opacidade. */
export function entradaNome(t: number) {
  return {
    revela: t < 0.2 ? 1 : t < 0.38 ? 0 : easeInOut(prog(t, 0.38, 0.56)),
    desliza: keys(t, [[0.14, 0], [0.2, 1, easeIn], [0.38, 1], [0.56, 0, easeOut]]),
    opacity: keys(t, [[0.14, 1], [0.2, 0, easeIn], [0.38, 0], [0.44, 1, easeOut]]),
  };
}

/** Onde o brilho está: 0 → 1 atravessando o desenho dentro da janela dele, null fora. */
export function brilhoEm(t: number, movimento: "pulo" | "entrada") {
  const [a, b] = movimento === "pulo" ? [0.68, 0.96] : [0.64, 0.92];
  if (t <= a || t >= b) return null;
  return (1 - Math.cos(Math.PI * prog(t, a, b))) / 2;
}

/* ---------- o desenho ---------- */

type Caixa = { x0: number; y0: number; x1: number; y1: number };
const junta = (a: Caixa | null, b: Caixa): Caixa => (a ? { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } : b);

/** A caixa de um elemento do slide, em px do slide (a altura de um texto é a do corpo dele: a medida fina é do desenho). */
const caixaDe = (e: Elemento, W: number, H: number): Caixa => {
  const x0 = (e.x / 100) * W;
  const y0 = (e.y / 100) * H;
  const w = (e.largura / 100) * W;
  const h = e.tipo === "texto" ? ((e.tamanho ?? 48) * W) / 1080 * (e.entrelinha ?? 1.2) : e.caixa ? (w * e.caixa.altura) / Math.max(1, e.caixa.largura) : e.altura !== undefined ? (e.altura / 100) * H : w;
  return { x0, y0, x1: x0 + w, y1: y0 + h };
};

/** A faixa do brilho como máscara CSS: de antes da borda esquerda a depois da direita do desenho. */
const faixa = (u: number) => {
  const p = lerp(-25, 125, u);
  return `linear-gradient(110deg, transparent ${p - 18}%, #000 ${p}%, transparent ${p + 18}%)`;
};

/** Onde o desenho cabe no palco: a área (com a folga do pulo em cima) dentro da CAIXA, no meio. */
const encaixe = (area: Caixa) => {
  const w = area.x1 - area.x0;
  const h = area.y1 - area.y0;
  const s = Math.min(CAIXA.largura / Math.max(1, w), CAIXA.altura / Math.max(1, h));
  return { s, tx: (LADO - w * s) / 2 - area.x0 * s, ty: (LADO - h * s) / 2 - area.y0 * s };
};

/** Uma peça de logo em duas camadas: o símbolo e o nome, cada uma o slide inteiro só com os elementos dela. */
const DaPeca: React.FC<{ peca: PecaSlides; slide: Slide; t: number; movimento: "pulo" | "entrada"; brilho: boolean }> = ({ peca, slide, t, movimento, brilho }) => {
  const linha = useLinha();
  const { largura: W, altura: H } = slideTamanhoDaPeca(peca) ?? { largura: 1080, altura: 1080 };
  const elementos = (slide.elementos ?? []) as Elemento[];
  const doSimbolo = elementos.filter(e => e.tipo !== "texto");
  const doNome = elementos.filter(e => e.tipo === "texto");
  // sem símbolo separado (uma logo só de letras) o desenho inteiro é uma camada
  const umaCamada = !doSimbolo.length || !doNome.length;
  const sc = (umaCamada ? elementos : doSimbolo).reduce<Caixa | null>((a, e) => junta(a, caixaDe(e, W, H)), null) ?? { x0: 0, y0: 0, x1: W, y1: H };
  const tc = umaCamada ? null : doNome.reduce<Caixa | null>((a, e) => junta(a, caixaDe(e, W, H)), null);
  const tinta = tc ? junta(sc, tc) : sc;
  const salto = movimento === "pulo" ? (umaCamada ? PULO.inteiro : PULO.simbolo) * (sc.y1 - sc.y0) : 0;
  const { s, tx, ty } = encaixe({ ...tinta, y0: tinta.y0 - salto });
  const pose = movimento === "pulo" ? pulo(t, umaCamada) : entradaSimbolo(t, umaCamada);
  // pulo: a partir do pé do símbolo; entrada: do meio dele
  const px = (sc.x0 + sc.x1) / 2;
  const py = movimento === "pulo" ? sc.y1 : (sc.y0 + sc.y1) / 2;
  // o nome aparece do lado do símbolo: à direita dele (horizontal) ou embaixo (vertical)
  const lado = tc && tc.x0 >= sc.x1 - 1 ? "direita" : "baixo";
  const nome = movimento === "entrada" && tc ? entradaNome(t) : { revela: 1, desliza: 0, opacity: 1 };
  const folga = tc ? (lado === "direita" ? (tc.x1 - tc.x0) * 0.08 : (tc.y1 - tc.y0) * 0.25) : 0;
  // a parte do nome já revelada: do lado do símbolo para fora (o resto do slide fica cortado)
  const corte = !tc || nome.revela >= 1 ? undefined : lado === "direita" ? `inset(0 ${W - (tc.x0 - 4 + (tc.x1 - tc.x0 + 8) * nome.revela)}px 0 0)` : `inset(0 0 ${H - (tc.y0 - 4 + (tc.y1 - tc.y0 + 8) * nome.revela)}px 0)`;
  const u = brilho ? brilhoEm(t, movimento) : null;
  const camada = (els: Elemento[]): Slide => ({ ...slide, fundo: "transparente", elementos: els });
  const midias = linha?.midias ?? {};
  const desenho = (els: Elemento[]) => (
    <>
      <div style={{ position: "absolute", inset: 0 }}>
        <SlideHtml peca={peca} slide={camada(els)} midias={midias} />
      </div>
      {u !== null && (
        <div style={{ position: "absolute", inset: 0, filter: "brightness(0) invert(1)", opacity: BRILHO_OPACIDADE, maskImage: faixa(u), WebkitMaskImage: faixa(u) }}>
          <SlideHtml peca={peca} slide={camada(els)} midias={midias} />
        </div>
      )}
    </>
  );
  return (
    <div style={{ position: "absolute", left: tx, top: ty, width: W, height: H, transformOrigin: "0 0", transform: `scale(${s})` }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${px}px ${py}px`, transform: `translateY(${pose.y * salto}px) scale(${pose.sx * pose.k}, ${pose.sy * pose.k})`, willChange: "transform" }}>{desenho(umaCamada ? elementos : doSimbolo)}</div>
      {tc && nome.opacity > 0 && (
        <div style={{ position: "absolute", inset: 0, clipPath: corte }}>
          <div style={{ position: "absolute", inset: 0, opacity: nome.opacity, transform: lado === "direita" ? `translateX(${-nome.desliza * folga}px)` : `translateY(${-nome.desliza * folga}px)`, willChange: "transform" }}>{desenho(doNome)}</div>
        </div>
      )}
    </div>
  );
};

/** Uma imagem só (a logo da conta, uma mídia): move-se e muda de tamanho por igual. */
const DaImagem: React.FC<{ src: string; t: number; movimento: "pulo" | "entrada"; brilho: boolean }> = ({ src, t, movimento, brilho }) => {
  const [tamanho, setTamanho] = useState<{ w: number; h: number } | null>(null);
  const [espera] = useState(() => delayRender("a imagem da logo"));
  useEffect(() => {
    if (tamanho) continueRender(espera);
    return () => continueRender(espera);
  }, [tamanho, espera]);
  const w = tamanho?.w ?? 1;
  const h = tamanho?.h ?? 1;
  const salto = movimento === "pulo" ? PULO.inteiro * h : 0;
  const { s, tx, ty } = encaixe({ x0: 0, y0: -salto, x1: w, y1: h });
  const pose = movimento === "pulo" ? pulo(t, true) : entradaSimbolo(t, true);
  const u = brilho ? brilhoEm(t, movimento) : null;
  const cheia: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" };
  return (
    <div style={{ position: "absolute", left: tx, top: ty, width: w * s, height: h * s, transform: `translateY(${pose.y * salto * s}px) scale(${pose.k})`, transformOrigin: movimento === "pulo" ? "50% 100%" : "50% 50%", willChange: "transform", visibility: tamanho ? "visible" : "hidden" }}>
      <Img src={src} onLoad={e => setTamanho({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} style={cheia} />
      {u !== null && <Img src={src} style={{ ...cheia, filter: "brightness(0) invert(1)", opacity: BRILHO_OPACIDADE, maskImage: faixa(u), WebkitMaskImage: faixa(u) }} />}
    </div>
  );
};

/** A logo que pula ou que se monta: um laço que fecha, ou a assinatura no fim de um vídeo. */
export const LogoAnimado: React.FC<LogoAnimadoProps> = ({ em, ate, movimento = "pulo", peca, slide, imagem, brilho, modo = "laco", volta }) => {
  const layout = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  const arquivo = useArquivo();
  const { frame, visivel, opacidade } = useEntrada(em, ate);
  if (!visivel) return null;
  const mov = movimento === "entrada" ? "entrada" : "pulo";
  const g = Math.max(0, frame - Math.round(em * FPS));
  const n = Math.max(1, Math.round((ate - em) * FPS));
  // um laço: a volta é o cartão; a assinatura: do começo da entrada até o repouso, e fica
  const t = modo === "assinatura" ? Math.min(1, DE[mov] + g / Math.max(1, (volta ?? VOLTA[mov]) * FPS)) : (g % n) / n;
  const comBrilho = brilho ?? mov === "pulo";
  const daPeca = peca ? linha?.pecas.find(p => p.id === peca) : undefined;
  // a peça pedida não veio no documento: nunca troca calado pela logo da conta
  if (peca && !daPeca) throw new Error(`logo_animado: a peça de logo "${peca}" não está no documento (pecas)`);
  const oSlide = daPeca ? (daPeca.slides.find(s => s.id === slide || s.nome === slide) ?? daPeca.slides[0]) : undefined;
  const src = imagem ? arquivo(imagem) : logoDaMarca();
  const menor = Math.min(layout.width, layout.height);
  const k = (bloco?.tamanho ?? 100) / 100;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 50;
  return (
    <div {...marcaDaCaixa(bloco?.id, k, bloco?.x !== undefined && bloco?.y !== undefined ? { x, y } : undefined)} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: menor, height: menor, transform: `translate(-50%, -50%) scale(${k})` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: LADO, height: LADO, transformOrigin: "0 0", transform: `scale(${menor / LADO})`, opacity: opacidade }}>
        {daPeca && oSlide ? <DaPeca peca={daPeca} slide={oSlide} t={t} movimento={mov} brilho={comBrilho} /> : src ? <DaImagem src={src} t={t} movimento={mov} brilho={comBrilho} /> : null}
      </div>
    </div>
  );
};
