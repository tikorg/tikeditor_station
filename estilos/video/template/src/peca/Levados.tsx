import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { Shutter } from "../take";
import { FPS } from "../theme";
import { useLinha } from "./contexto";
import { caixaLevada, suave, trocaDoLevado, type CaixaLevada, type Leva } from "./linha";

/* O item LEVADO de uma tela cheia para outra numa viagem (linha.ts, `Leva`; o "Agendado!" que sai da conversa
   e pousa na agenda). As duas telas deslizam por baixo; a caixa vai, por cima delas, da caixa PARADA do item
   na tela de origem à caixa parada do alvo na tela de destino, na curva da própria viagem, com um arco para
   cima no meio. No caminho o desenho do item dá lugar ao do alvo (de 45% a 80%). O que cada tela faz está em
   `useLeva` (contexto.tsx): a origem deixa o item no lugar sem aparecer, o destino desenha o alvo escondido,
   e as duas caixas são medidas AQUI, em cada quadro (um quadro nunca usa a medida de outro: o render desenha
   os quadros fora de ordem, em várias abas). Depois do pouso quem aparece é o alvo, na tela dele.

   (K7) A FOTO que voa de uma imagem em tela cheia para a moldura da tela que chega (`deSobre`): a origem é
   a imagem por cima (peca/PorCima.tsx a marca), a caixa vai do quadro inteiro à moldura e a foto COBRE a
   caixa no caminho (nunca estica). O desenho da origem fica inteiro por baixo do do alvo, que aparece por
   cima: é a mesma foto nas duas pontas, e esmaecer uma contra a outra deixaria ver o chão através dela. O
   render só fotografa o quadro depois de as imagens da caixa que voa estarem decodificadas. */

const F = (s: number) => Math.round(s * FPS);
/** O arco do voo, em px de um quadro de 1080 de lado menor (o do filme de onde vem). */
const ARCO = 90;

type Ponta = CaixaLevada & { k: number; html: string };
const LOG = "TIK_LEVADO ";
type Medida = { quadro: number; a: Ponta; b: Ponta };

/** A caixa parada de um item marcado (`data-item`), em px do quadro, e o desenho dele para levar. */
const ponta = (palco: HTMLElement, chave: string, largura: number): Ponta | null => {
  // (dentro do borrão de uma viagem cada tela está na página várias vezes: a caixa parada é a mesma em todas)
  const el = [...palco.querySelectorAll<HTMLElement>("[data-item]")].find(e => e.dataset.item === chave && e.getClientRects().length > 0);
  // (K7: a foto de uma imagem por cima cresce DENTRO do que desliza; quem enche o quadro é `data-tela-do-item`)
  const tela = el?.closest<HTMLElement>("[data-tela-do-item]") ?? el?.closest<HTMLElement>("[data-bloco]");
  if (!el || !tela) return null;
  const r = el.getBoundingClientRect();
  // a tela enche o quadro e desliza inteira: a caixa do item menos o canto dela é a caixa com a tela parada
  const t = tela.getBoundingClientRect();
  if (!r.width || !t.width) return null;
  const s = t.width / largura;
  // a escala em que o item é desenhado (o `zoom` e os `scale` de quem está em volta): uma régua de 100 px dentro dele
  const regua = document.createElement("div");
  regua.style.cssText = "position:absolute;left:0;top:0;width:100px;height:0;visibility:hidden;pointer-events:none";
  el.appendChild(regua);
  const k = regua.getBoundingClientRect().width / 100 / s || 1;
  el.removeChild(regua);
  const cs = getComputedStyle(el);
  const copia = el.cloneNode(true) as HTMLElement;
  copia.removeAttribute("data-item");
  // a cópia enche a caixa que voa (o canto e a sombra são da caixa), com a letra e a tinta de onde estava
  Object.assign(copia.style, { visibility: "visible", transform: "none", opacity: "1", position: "absolute", left: "0", top: "0", width: "100%", height: "100%", maxWidth: "none", margin: "0", boxSizing: "border-box", borderRadius: "0", boxShadow: "none", whiteSpace: "nowrap", fontFamily: cs.fontFamily, color: cs.color });
  const canto = parseFloat(el.style.borderTopLeftRadius || el.style.borderRadius) || 0;
  return { x: (r.left - t.left) / s, y: (r.top - t.top) / s, w: r.width / s, h: r.height / s, r: canto * k, k, html: copia.outerHTML };
};

const Levado: React.FC<{ l: Leva }> = ({ l }) => {
  const frame = useCurrentFrame();
  const { width, height } = useLinha()!.layout;
  const arco = (ARCO * Math.min(width, height)) / 1080;
  const marco = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Medida | null>(null);
  const de = F(l.em);
  const ativo = frame >= de && frame < de + F(l.dura);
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
      const palco = marco.current?.closest<HTMLElement>("[data-formato]");
      const medivel = !!palco && palco.offsetWidth > 0;
      const a = medivel ? ponta(palco, `${l.cartao}:${l.item}`, width) : null;
      const b = medivel ? ponta(palco, `${l.id}:${l.alvo}`, width) : null;
      if (a && b) {
        setM({ quadro: frame, a, b });
        // quem confere a geometria (um quadro pedido com TIK_GEOMETRIA=1) lê as duas pontas e a caixa daqui
        if (getRemotionEnvironment().isRendering && typeof process !== "undefined" && process.env.TIK_GEOMETRIA === "1") {
          const p = suave((frame / FPS - l.em) / l.dura);
          const r1 = (n: number) => Math.round(n * 10) / 10;
          const caixa = (c: CaixaLevada) => [c.x, c.y, c.w, c.h].map(r1);
          console.log(LOG + JSON.stringify({ quadro: frame, id: l.id, p: Math.round(p * 1e4) / 1e4, de: caixa(a), para: caixa(b), caixa: caixa(caixaLevada(a, b, p, arco)) }));
        }
        return solta();
      }
      // o Remotion monta a composição sem tamanho e só depois a põe no quadro: o render espera por isso;
      // com tamanho e sem as duas pontas (a tela não marca o item), nada é levado
      if (!medivel && tentativas++ < 120) {
        if (espera === null && getRemotionEnvironment().isRendering) espera = delayRender("o item levado");
        id = requestAnimationFrame(olhar);
        return;
      }
      solta();
    };
    olhar();
    return () => {
      vivo = false;
      cancelAnimationFrame(id);
      solta();
    };
  }, [frame, ativo, l, width, arco]);
  // a caixa que voa é HTML copiado: uma <img> dela não segura o quadro sozinha (a do Remotion segura)
  const caixa = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const imagens = [...(caixa.current?.querySelectorAll("img") ?? [])];
    if (!imagens.length || !getRemotionEnvironment().isRendering) return;
    const espera = delayRender("a foto que voa");
    let solto = false;
    const solta = () => {
      if (!solto) continueRender(espera);
      solto = true;
    };
    Promise.all(imagens.map(i => i.decode().catch(() => undefined))).then(solta);
    return solta;
  }, [m]);
  if (!ativo) return null;
  const p = suave((frame / FPS - l.em) / l.dura);
  const c = m && m.quadro === frame ? caixaLevada(m.a, m.b, p, arco) : null;
  const troca = trocaDoLevado(p);
  const lado = (ponta: Ponta, opacidade: number) =>
    c && <div style={{ position: "absolute", left: 0, top: 0, width: c.w / ponta.k, height: c.h / ponta.k, transform: `scale(${ponta.k.toFixed(5)})`, transformOrigin: "0 0", opacity: opacidade }} dangerouslySetInnerHTML={{ __html: ponta.html }} />;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div ref={marco} style={{ display: "none" }} />
      {c && m && (
        // (`data-levado`, nunca `data-bloco`: a caixa que voa não é um bloco do documento)
        <div ref={caixa} data-levado={l.id} style={{ position: "absolute", left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: c.r, overflow: "hidden", boxShadow: "0 18px 50px rgba(23,19,31,.22), 0 4px 14px rgba(23,19,31,.10)" }}>
          {lado(m.a, l.deSobre ? 1 : 1 - troca)}
          {lado(m.b, troca)}
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Os itens levados da peça, por cima das telas cheias. No render o voo sai com o borrão da viagem. */
export const Levados: React.FC = () => {
  const linha = useLinha()!;
  const frame = useCurrentFrame();
  if (!linha.levas.some(l => frame >= F(l.em) - 1 && frame < F(l.em) + F(l.dura) + 1)) return null;
  const todos = (
    <>
      {linha.levas.map(l => (
        <Levado key={l.id} l={l} />
      ))}
    </>
  );
  return getRemotionEnvironment().isPlayer ? todos : <Shutter>{todos}</Shutter>;
};
