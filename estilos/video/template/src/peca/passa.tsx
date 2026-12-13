import { useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, Freeze, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { FPS, useLayout } from "../theme";
import { useLinha } from "./contexto";
import { caixaDaSobreEm, duracaoDaPeca, sementeDe, type Linha, type Nasce, type SobreNaLinha } from "./linha";
import type { Cartao } from "./tipos";

/* (2026-12-07, CONTRATO_PEDIDOS 152, um vídeo de referência, medido quadro a quadro) As
   passagens que NASCEM DA PEÇA, desenhadas por uma camada em volta do bloco (a tela vê um corte: telas/base.tsx,
   `seco`, e telas/cascas.tsx, `useMovimento`):
   - `quadradinhos`: o bloco se monta (1,2 s, cada vez mais depressa) ou se desfaz (0,4 s, o alto antes) em quadradinhos
     da caixa dele, numa ordem que é sempre a mesma (a semente do id: nunca `Math.random`);
   - `amassar`: o bloco enruga, gira ~30°, sobe 1/8 da altura e encolhe até uma bolinha de ~15% (o tranco no meio),
     segura e some (1 s);
   - `vira`: o bloco nasce da caixa da origem (`entraDe`: uma peça de um cartão, uma imagem por cima, um ponto) e
     cresce até a dele, depressa no começo, de desfocado a nítido (0,5 s).
   A saída acontece DEPOIS do `ate` (`linha.saidasDaPeca`), com o bloco parado no último quadro dele (`Freeze`, sempre
   montado: o mesmo DOM antes e depois). Nenhum som toca no trecho parado: as telas não têm áudio, e o vídeo de uma imagem
   por cima é mudo (peca/PorCima.tsx). Sem nenhuma dessas passagens a camada não existe (Cartoes.tsx, PorCima.tsx). */

const F = (s: number) => Math.round(s * FPS);
const lim = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const suave = (p: number) => {
  const x = lim(p);
  return x * x * (3 - 2 * x);
};
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Um número de 0 a 1 de um inteiro e da semente: o mesmo em V8 e em JSC (o `ruido` de Veu.tsx). */
const ruido = (n: number, semente: number) => {
  let h = Math.imul((n | 0) ^ Math.imul(semente | 0, 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

/** Uma caixa do quadro, em px dele: o canto de cima à esquerda, a largura e a altura. */
export type Retangulo = { x: number; y: number; w: number; h: number };

/** A caixa PARADA de um bloco marcado (`data-bloco`), em px do quadro: a mesma regra do editor (Peca.tsx, `medir`), pelos
    `offset` (sem a animação de ninguém em volta, nem a desta camada). */
export const caixaParada = (el: HTMLElement, palco: HTMLElement, W: number, H: number): Retangulo => {
  const k = Number(el.dataset.escala) || 1;
  const w = el.offsetWidth * k;
  const h = el.offsetHeight * k;
  const centro = el.dataset.centro?.split(",").map(Number);
  let cx: number, cy: number;
  if (centro && centro.length === 2 && centro.every(Number.isFinite)) [cx, cy] = [(centro[0]! / 100) * W, (centro[1]! / 100) * H];
  else {
    let left = 0, top = 0;
    for (let at: HTMLElement | null = el; at && at !== palco; at = at.offsetParent as HTMLElement | null) (left += at.offsetLeft), (top += at.offsetTop);
    [cx, cy] = [left + el.offsetWidth / 2, top + el.offsetHeight / 2];
  }
  return { x: cx - w / 2, y: cy - h / 2, w, h };
};

/** O elemento de um bloco (ou de uma peça dele) na página: o primeiro que está desenhado (dentro do borrão de uma
    viagem a tela está na página várias vezes). */
const achar = (palco: HTMLElement, attr: "data-bloco" | "data-pedaco", valor: string) =>
  [...palco.querySelectorAll<HTMLElement>(`[${attr}]`)].find(e => e.getAttribute(attr) === valor && e.getClientRects().length > 0) ?? null;

/** A caixa desenhada de um elemento neste quadro, em px do quadro (o player encolhe a composição para caber). */
const caixaDesenhada = (el: HTMLElement, palco: HTMLElement, W: number): Retangulo | null => {
  const p = palco.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (!(p.width > 0) || !(r.width > 0)) return null;
  const s = p.width / W;
  return { x: (r.left - p.left) / s, y: (r.top - p.top) / s, w: r.width / s, h: r.height / s };
};

/** O canto redondo de um elemento (o dele ou o do primeiro filho, em px do quadro). */
const cantoDe = (el: HTMLElement, escala: number) => {
  const de = (e: Element | null) => (e ? parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0 : 0);
  return Math.max(de(el), de(el.firstElementChild)) * escala;
};

/** A origem PARADA de um `vira` (ou de uma íris) neste quadro, em px do quadro: a peça (ou o cartão inteiro) da cópia
    escondida "~<id>" que Cartoes.tsx (`Origens`) mantém na página, congelada no quadro antes do corte; uma imagem por cima,
    pela conta (`caixaDaSobreEm`, no mesmo quadro); um ponto, um quadradinho em volta dele. */
export const caixaDaOrigem = (n: Nasce, palco: HTMLElement | null, linha: Pick<Linha, "sobre" | "layout">): { caixa: Retangulo; canto: number; el?: HTMLElement } | null => {
  const { width: W, height: H } = linha.layout;
  const o = n.origem;
  if (!("bloco" in o)) {
    const lado = 0.04 * Math.min(W, H);
    return { caixa: { x: (o.x / 100) * W - lado / 2, y: (o.y / 100) * H - lado / 2, w: lado, h: lado }, canto: lado / 2 };
  }
  if (!o.cartao) {
    const s = linha.sobre.find(x => x.id === o.bloco);
    if (!s) return null;
    const { caixa } = caixaDaSobreEm(s, (F(n.t) - 1) / FPS, linha.layout);
    const w = caixa.width ?? caixa.height;
    return { caixa: { x: caixa.width === null ? caixa.left - w / 2 : caixa.left, y: caixa.top, w, h: caixa.height }, canto: s.forma === "circulo" ? Math.min(w, caixa.height) / 2 : 0 };
  }
  if (!palco) return null;
  const el = o.peca !== undefined ? achar(palco, "data-pedaco", `~${o.bloco}:${o.peca}`) : achar(palco, "data-bloco", `~${o.bloco}`);
  if (!el) return null;
  const caixa = caixaDesenhada(el, palco, W);
  if (!caixa) return null;
  const escala = W / palco.getBoundingClientRect().width;
  return { caixa, canto: cantoDe(el, escala), el };
};

/** Uma medida da página, refeita em CADA quadro (o render desenha os quadros fora de ordem, em várias abas: um quadro
    nunca usa a medida de outro), como Levados.tsx: o render só espera enquanto a composição ainda não tem tamanho. */
export const useMedida = <T,>(ativo: boolean, medir: (palco: HTMLElement) => T | null, rotulo: string) => {
  const frame = useCurrentFrame();
  const marco = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<{ quadro: number; valor: T | null } | null>(null);
  const medirRef = useRef(medir);
  medirRef.current = medir;
  useLayoutEffect(() => {
    if (!ativo) return;
    let vivo = true;
    let id = 0;
    let tentativas = 0;
    let espera: number | null = null;
    const solta = () => {
      if (espera !== null) continueRender(espera);
      espera = null;
    };
    const olhar = () => {
      if (!vivo) return;
      const palco = marco.current?.closest<HTMLElement>("[data-formato]") ?? null;
      const medivel = !!palco && palco.offsetWidth > 0;
      if (!medivel && tentativas++ < 120) {
        if (espera === null && getRemotionEnvironment().isRendering) espera = delayRender(rotulo);
        id = requestAnimationFrame(olhar);
        return;
      }
      // medível e sem o que medir (a tela não marca a caixa): fica sem, e quem desenha cai no jeito sem medida
      setM({ quadro: frame, valor: medivel ? medirRef.current(palco!) : null });
      solta();
    };
    olhar();
    return () => {
      vivo = false;
      cancelAnimationFrame(id);
      solta();
    };
  }, [frame, ativo, rotulo]);
  return { marco, medida: m && m.quadro === frame ? m.valor : null, medido: !!m && m.quadro === frame };
};

/* ---------- o desenho de cada passagem, em números (um quadro) ---------- */

/** Os quadradinhos de uma caixa: `colunas` na largura; `ate(i, linhaDeCima)` diz até/desde quando cada um aparece. O
    `clip-path` com os que estão à vista, em px do quadro (a camada enche o quadro). */
const quadradinhos = (caixa: Retangulo, colunas: number, semente: number, ve: (sorteio: number, alto: number) => boolean) => {
  const lado = caixa.w / colunas;
  const linhas = Math.max(1, Math.ceil(caixa.h / lado - 1e-6));
  const partes: string[] = [];
  // (um pouco mais que o lado: dois vizinhos à vista não deixam uma risca entre eles)
  const l = r1(lado + 0.8);
  for (let j = 0; j < linhas; j++)
    for (let i = 0; i < colunas; i++) {
      const n = j * colunas + i;
      if (ve(ruido(n, semente), linhas > 1 ? j / (linhas - 1) : 0)) partes.push(`M${r1(caixa.x + i * lado - 0.4)} ${r1(caixa.y + j * lado - 0.4)}h${l}v${l}h${-l}z`);
    }
  return partes.length ? `path("${partes.join("")}")` : "inset(50% 50% 50% 50%)";
};

/** Os quadradinhos medidos no vídeo de referência: montam com ~8 colunas no cartão (5:55,5), desfazem com ~25 (1:34). */
export const COLUNAS_DOS_QUADRADINHOS = { entra: 8, sai: 25 } as const;

/** Os quadradinhos que já entraram em `u` (0 a 1) da entrada, como `clip-path` da caixa (px do elemento que ela recorta):
    poucos no começo e cada vez mais, o sorteado em `r` aparece em √r (todos em 92% do tempo). O bloco que entra em
    quadradinhos e o cartão da tela `caminho` usam este mesmo desenho. */
export const quadradinhosQueEntraram = (caixa: Retangulo, u: number, semente: number) =>
  quadradinhos(caixa, COLUNAS_DOS_QUADRADINHOS.entra, semente, sorteio => u >= 0.92 * Math.sqrt(sorteio));

/** Quanto do papel resta, de 1 (parado) a ~0,15 (a bolinha), por `u` de 0 a 1 do amassar (raiz da área; medido quadro a
    quadro no vídeo de referência, 5:41,5: enruga 6 q (0,91), o tranco em 7 q (→ 0,32), assenta em 11 q (→ 0,16), segura 6 q). */
export const tamanhoDoAmassar = (u: number) => {
  if (u < 0.2) return lerp(1, 0.91, 1 - (1 - u / 0.2) ** 2);
  if (u < 0.433) return lerp(0.91, 0.32, suave((u - 0.2) / 0.233));
  const x = Math.min(1, (u - 0.433) / 0.367);
  return 0.15 + 0.17 * Math.exp(-4 * x);
};

type Desenho = { fora: React.CSSProperties; dentro: React.CSSProperties; filtro?: React.ReactNode; some?: boolean };

/** O amassar num quadro: o papel (a caixa `c`) enruga (o ruído do filtro desloca e sombreia), arredonda, gira, sobe e
    encolhe pela medida. */
const amassar = (u: number, c: Retangulo, semente: number, id: string): Desenho => {
  const k = suave((u - 0.05) / 0.55);
  const m = Math.min(c.w, c.h);
  const w = lerp(c.w, m, k);
  const h = lerp(c.h, m, k);
  const raio = (k * m) / 2;
  const area = Math.max(1, w * h - (4 - Math.PI) * raio * raio);
  const escala = (tamanhoDoAmassar(u) * Math.sqrt(c.w * c.h)) / Math.sqrt(area);
  const lado = ruido(7, semente) < 0.5 ? -1 : 1;
  const gira = lado * 30 * suave((u - 0.15) / 0.65);
  const sobe = -0.125 * c.h * suave((u - 0.2) / 0.5);
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  const nome = `amassar-${id.replace(/[^\w-]/g, "")}`;
  const filtro = (
    <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
      <defs>
        <filter id={nome} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={c.x - c.w} y={c.y - c.h} width={c.w * 3} height={c.h * 3} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={(2.5 + 6 * k) / m} numOctaves={2} seed={semente % 997} result="ruido" />
          <feDisplacementMap in="SourceGraphic" in2="ruido" scale={0.16 * m * k} xChannelSelector="R" yChannelSelector="G" result="torto" />
          {/* as dobras: o ruído vira sombra, só onde há papel */}
          <feColorMatrix in="ruido" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${(1.6 * k).toFixed(3)} 0 0 0 ${(-0.75 * k).toFixed(3)}`} result="dobras" />
          <feComposite in="dobras" in2="torto" operator="in" result="sombra" />
          <feMerge>
            <feMergeNode in="torto" />
            <feMergeNode in="sombra" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
  return {
    fora: { transformOrigin: `${r1(cx)}px ${r1(cy)}px`, transform: `translateY(${r1(sobe)}px) rotate(${gira.toFixed(2)}deg) scale(${escala.toFixed(4)})`, filter: k > 0.001 ? `url(#${nome})` : undefined, willChange: "transform" },
    dentro: { clipPath: `inset(${r1(c.y + (c.h - h) / 2)}px calc(100% - ${r1(c.x + (c.w + w) / 2)}px) calc(100% - ${r1(c.y + (c.h + h) / 2)}px) ${r1(c.x + (c.w - w) / 2)}px round ${r1(raio)}px)` },
    filtro,
  };
};

/** O vira num quadro: o bloco (a caixa `c`, parada) cobre a caixa que vai da origem `o` até a dele, cortado na forma
    dela (o canto da origem vira o dele), de desfocado a nítido. `tt`: segundos desde o `em`; `dura`: a duração. */
const vira = (tt: number, dura: number, c: Retangulo, o: { caixa: Retangulo; canto: number }, escalaDoFormato: number): Desenho => {
  // (depressa no começo, como a miniatura de 1:42,5: ×1,8 no 1º quadro) a forma chega em 80% da duração
  const g = 1 - (1 - lim(tt / (0.8 * dura))) ** 3;
  const R = { x: lerp(o.caixa.x, c.x, g), y: lerp(o.caixa.y, c.y, g), w: lerp(o.caixa.w, c.w, g), h: lerp(o.caixa.h, c.h, g) };
  if (g >= 1 && tt >= dura) return { fora: {}, dentro: {} };
  const s = Math.max(R.w / Math.max(1, c.w), R.h / Math.max(1, c.h), 1e-3);
  const tx = R.x + R.w / 2 - s * (c.x + c.w / 2);
  const ty = R.y + R.h / 2 - s * (c.y + c.h / 2);
  // a caixa R desfeita da escala: o recorte, em px do quadro antes do `transform`
  const C = { x: (R.x - tx) / s, y: (R.y - ty) / s, w: R.w / s, h: R.h / s };
  const canto = lerp(o.canto, 0.04 * Math.min(c.w, c.h), g) / s;
  // o borrão parece o mesmo em qualquer escala (é desenhado antes do `transform`)
  const borrao = Math.min(60, (14 * escalaDoFormato * (1 - suave(tt / dura))) / s);
  return {
    fora: { transformOrigin: "0 0", transform: `translate(${r1(tx)}px, ${r1(ty)}px) scale(${s.toFixed(4)})`, filter: borrao >= 0.3 ? `blur(${borrao.toFixed(1)}px)` : undefined, willChange: "transform" },
    dentro: g >= 1 ? {} : { clipPath: `inset(${r1(C.y)}px calc(100% - ${r1(C.x + C.w)}px) calc(100% - ${r1(C.y + C.h)}px) ${r1(C.x)}px round ${r1(canto)}px)` },
  };
};

/** O desenho de um bloco num quadro, pela passagem em curso. `caixa`: a caixa parada dele (null: sem medida, o quadro
    inteiro); `origem`: a do `vira`. */
/** Em que ponto de uma passagem que nasce da peça o bloco está neste quadro: `u` de 0 a 1, `tt` em segundos. */
type Fase = { tipo: "quadradinhos" | "amassar" | "vira"; ponta: "entra" | "sai"; u: number; tt: number; dura: number };

const desenhoDe = (
  fase: Fase | null,
  caixa: Retangulo | null,
  quadro: Retangulo,
  semente: number,
  id: string,
  origem: { caixa: Retangulo; canto: number } | null,
  escala: number,
): Desenho => {
  if (!fase) return { fora: {}, dentro: {} };
  const c = caixa ?? quadro;
  if (fase.tipo === "quadradinhos") {
    if (fase.ponta === "entra") {
      if (fase.u >= 1) return { fora: {}, dentro: {} };
      return { fora: {}, dentro: { clipPath: quadradinhosQueEntraram(c, fase.u, semente) } };
    }
    // somem em ordem sorteada, os de cima um pouco antes (todos em 85% do tempo)
    return { fora: {}, dentro: { clipPath: quadradinhos(c, COLUNAS_DOS_QUADRADINHOS.sai, semente, (sorteio, alto) => fase.u < 0.85 * (0.7 * sorteio + 0.3 * alto)) } };
  }
  if (fase.tipo === "amassar") return amassar(fase.u, c, semente, id);
  // vira: sem a caixa medida (a tela não marca a dela) o bloco aparece no corte, como antes
  if (!caixa || !origem) return { fora: {}, dentro: {} };
  return vira(fase.tt, fase.dura, caixa, origem, escala);
};

/** A fase de uma passagem que nasce da peça num quadro (absoluto) da peça, ou null fora de todas. */
const faseDe = (frame: number, b: { em: number; entra?: string; entraDur?: number }, saida: { de: number; ate: number; tipo: "quadradinhos" | "amassar" } | null): Fase | null => {
  if (saida && frame >= F(saida.de) && frame < F(saida.ate)) {
    const n = Math.max(1, F(saida.ate) - F(saida.de));
    return { tipo: saida.tipo, ponta: "sai", u: (frame - F(saida.de)) / n, tt: (frame - F(saida.de)) / FPS, dura: n / FPS };
  }
  const entra = b.entra === "quadradinhos" ? "quadradinhos" : b.entra === "vira" ? "vira" : null;
  if (entra) {
    const dura = duracaoDaPeca(entra, "entra", b.entraDur);
    const at = F(b.em);
    if (frame >= at && frame < at + Math.max(1, F(dura))) return { tipo: entra, ponta: "entra", u: (frame - at) / Math.max(1, F(dura)), tt: (frame - at) / FPS, dura };
  }
  return null;
};

/** Um cartão com uma passagem que nasce da peça (Cartoes.tsx, `UmCartao`, por FORA do `ComEnfase`). */
export const Passa: React.FC<{ c: Cartao; children: React.ReactNode }> = ({ c, children }) => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  const layout = useLayout();
  const janela = linha.saidasDaPeca[`cartao:${c.id}`];
  const saida = janela && (c.sai === "quadradinhos" || c.sai === "amassar") ? { ...janela, tipo: c.sai } : null;
  const fase = faseDe(frame, c, saida);
  const nasce = c.entra === "vira" ? linha.nascem.find(n => n.id === c.id) : undefined;
  const { marco, medida } = useMedida(
    !!fase,
    palco => {
      const el = achar(palco, "data-bloco", c.id);
      return { caixa: el ? caixaParada(el, palco, layout.width, layout.height) : null, origem: fase?.tipo === "vira" && nasce ? caixaDaOrigem(nasce, palco, linha) : null };
    },
    "a passagem do cartão",
  );
  const congela = saida ? Math.max(0, F(saida.de) - 1) : 0;
  const fim = saida ? F(saida.ate) : Infinity;
  const quadro = { x: 0, y: 0, w: layout.width, h: layout.height };
  // (sem a medida deste quadro, no player antes da 1ª medida: uma entrada ainda não mostra nada, e uma saída fica como a
  // tela desenha; no render a medida chega antes da foto do quadro)
  const semMedida = !!fase && !medida;
  const d = fase && semMedida && fase.ponta === "entra" ? { fora: { opacity: 0 }, dentro: {} } : desenhoDe(fase, medida?.caixa ?? null, quadro, sementeDe(c.id), c.id, medida?.origem ?? null, layout.escala);
  return (
    <div data-passa={c.id} style={{ position: "absolute", inset: 0, ...d.fora, ...(frame >= fim ? { display: "none" } : {}) }}>
      <div ref={marco} style={{ display: "none" }} />
      {d.filtro}
      <div style={{ position: "absolute", inset: 0, ...d.dentro }}>
        <Freeze frame={congela} active={f => !!saida && f >= F(saida.de)}>
          {frame >= fim ? null : children}
        </Freeze>
      </div>
    </div>
  );
};

/** Uma imagem por cima com uma passagem que nasce da peça (PorCima.tsx, dentro da `Sequence` dela: o quadro aqui conta
    do `em`). A caixa é a da conta (`caixaDaSobreEm`), sem medir. */
export const PassaSobre: React.FC<{ s: SobreNaLinha; children: React.ReactNode }> = ({ s, children }) => {
  const relativo = useCurrentFrame();
  const linha = useLinha()!;
  const layout = useLayout();
  const frame = F(s.em) + relativo;
  const janela = linha.saidasDaPeca[`sobre:${s.id}`];
  const saida = janela && (s.sai === "quadradinhos" || s.sai === "amassar") ? { ...janela, tipo: s.sai } : null;
  const fase = faseDe(frame, s, saida);
  const nasce = s.entra === "vira" ? linha.nascem.find(n => n.id === s.id) : undefined;
  const { marco, medida } = useMedida(!!fase && fase.tipo === "vira" && !!nasce, palco => caixaDaOrigem(nasce!, palco, linha), "a origem da imagem por cima");
  const t = (fase?.ponta === "sai" && saida ? F(saida.de) - 1 : frame) / FPS;
  const { caixa } = caixaDaSobreEm(s, t, layout);
  const w = caixa.width ?? caixa.height;
  const c = { x: caixa.width === null ? caixa.left - w / 2 : caixa.left, y: caixa.top, w, h: caixa.height };
  const congela = saida ? Math.max(0, F(saida.de) - 1 - F(s.em)) : 0;
  const fim = saida ? F(saida.ate) : Infinity;
  const quadro = { x: 0, y: 0, w: layout.width, h: layout.height };
  const d = fase?.tipo === "vira" && !medida ? { fora: {}, dentro: {} } : desenhoDe(fase, c, quadro, sementeDe(s.id), s.id, medida ?? null, layout.escala);
  return (
    <div data-passa={s.id} style={{ position: "absolute", inset: 0, ...d.fora, ...(frame >= fim ? { display: "none" } : {}) }}>
      <div ref={marco} style={{ display: "none" }} />
      {d.filtro}
      <div style={{ position: "absolute", inset: 0, ...d.dentro }}>
        <Freeze frame={congela} active={f => !!saida && f + F(s.em) >= F(saida.de)}>
          {frame >= fim ? null : children}
        </Freeze>
      </div>
    </div>
  );
};

/** Um bloco tem uma passagem que nasce da peça (a camada só existe para ele: sem ela, o DOM de sempre). */
export const temPassagemDaPeca = (b: { entra?: string; sai?: string }) =>
  b.entra === "vira" || b.entra === "quadradinhos" || b.sai === "quadradinhos" || b.sai === "amassar";
