import { useContext, useLayoutEffect, useRef } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import ICONES from "../telas/icones.json";
import { enderecoDe, FacesCtx, MarcaCtx } from "./contexto";
import { desenharSlide, SLIDE_FONTES, slideCss, slideFundo, slideTamanhoDaPeca, slideUnidade, type SlideContexto, type SlideIcones } from "./slide_desenho";
import type { Midia, PecaSlides, Slide } from "./tipos";

/* Um slide de uma peça de slides por cima do vídeo. O desenho é o de `slide_desenho.ts` (uma cópia byte a
   byte de container/render/slide_desenho.ts, que é a do contrato da API): o MESMO código que o editor de
   slides e o Baixar de uma peça de imagem rodam, com os mesmos arquivos de fonte. Aqui só entra o que é
   do vídeo: o tamanho real do slide (quem usa põe na escala que quiser), a folha de estilo na página, e a
   espera pelas fontes e pelas imagens antes de o quadro ser tirado. Nada de texto é desenhado por fora. */

/** O arquivo de cada fonte do desenho em public/fonts (os mesmos bytes de container/fonts). */
const urlDaFonte = (arquivo: string) => staticFile(`fonts/${SLIDE_FONTES.find(f => f.arquivo === arquivo)!.origem.split("/").pop()}`);

/** A folha do desenho (as fontes `TE …` e as classes), uma vez por página. */
const porFolha = (documento: Document) => {
  if (documento.querySelector("style[data-te-slide]")) return;
  const folha = documento.createElement("style");
  folha.dataset.teSlide = "1";
  folha.textContent = slideCss(urlDaFonte);
  documento.head.appendChild(folha);
};

/** Tudo que o slide mostra já carregou: a fonte de cada texto e cada imagem (a do fundo também). O que
    não carrega não segura o quadro para sempre: o slide sai sem aquilo, como no Baixar da imagem. */
const carregar = (no: HTMLElement, fundo: string | undefined) => {
  const documento = no.ownerDocument;
  const fontes = [...no.querySelectorAll<HTMLElement>(".te-slide-texto")].map(caixa => {
    const estilo = documento.defaultView!.getComputedStyle(caixa);
    return documento.fonts.load(`${estilo.fontWeight} 16px ${estilo.fontFamily}`, caixa.textContent || "a").catch(() => undefined);
  });
  const imagens = [...no.querySelectorAll("img")].filter(imagem => imagem.src);
  // (as fontes que não são da casa, um arquivo do projeto ou do catálogo: a folha delas está no slide)
  const deFora = documento.fonts.ready.catch(() => undefined);
  if (fundo) {
    const imagem = new Image();
    imagem.src = fundo;
    imagens.push(imagem);
  }
  return Promise.all([deFora, ...fontes, ...imagens.map(imagem => imagem.decode().catch(() => undefined))]);
};

/** O que o slide não diz: os ícones da biblioteca, a marca da conta, a paleta e os pontos da peça, o lugar dele nela. */
const useContextoDoSlide = (peca: PecaSlides, slide: Slide): SlideContexto => {
  const marca = useContext(MarcaCtx);
  const faces = useContext(FacesCtx);
  const logo = marca?.logo ? (/^([a-z][a-z0-9+.-]*:|\/)/i.test(marca.logo) ? marca.logo : staticFile(marca.logo)) : null;
  return {
    icones: ICONES as unknown as SlideIcones,
    marca: marca ? { nome: marca.nome ?? null, cores: marca.cores ?? null, logo } : null,
    cores: peca.cores ?? null,
    pontos: peca.pontos ?? null,
    indice: Math.max(0, peca.slides.findIndex(s => s && s.id === slide.id)),
    total: peca.slides.length,
    // (as famílias do catálogo: o player recebe o endereço de cada arquivo com o projeto)
    ...(faces?.length ? { faces } : {}),
  };
};

const fundoDe = (slide: Slide) => (typeof slide.fundo === "string" && slide.fundo ? slide.fundo : "#ffffff");

/** (2026-11-27, o dono: "as imagens e vídeos a junção no meio fica diferente… tinha que ter ficado igual o dos vídeos")
    O chão de um slide pintado numa caixa MAIOR que ele: a imagem de cima da tela dividida passa da emenda e some no
    degradê por cima da gravação (PorCima.tsx, `sangra`); o vídeo cobre a caixa toda, o slide só ia até a emenda e
    deixava uma linha reta. O chão é pintado UMA vez na caixa inteira (dois degradês de alturas diferentes fariam um
    degrau onde o slide acaba) e o slide vem por cima sem o dele (`SlideHtml semFundo`). Uma imagem de fundo segura o
    quadro até carregar, como no slide. */
export const ChaoDoSlide: React.FC<{ peca: PecaSlides; slide: Slide; midias: Record<string, Midia> }> = ({ peca, slide, midias }) => {
  const contexto = useContextoDoSlide(peca, slide);
  const fundo = fundoDe(slide);
  const url = enderecoDe(midias[fundo.startsWith("midia:") ? fundo.slice(6) : fundo]);
  const estilo = slideFundo(fundo, midias, enderecoDe, contexto, slide) as React.CSSProperties;
  useLayoutEffect(() => {
    if (!url) return;
    let espera: number | null = delayRender(`o chão do slide ${slide.id}`);
    const solta = () => {
      if (espera !== null) continueRender(espera);
      espera = null;
    };
    const imagem = new Image();
    imagem.src = url;
    void imagem.decode().catch(() => undefined).then(solta);
    return solta;
  }, [url, slide.id]);
  return <div data-chao-do-slide style={{ position: "absolute", inset: 0, ...estilo }} />;
};

export const SlideHtml: React.FC<{ peca: PecaSlides; slide: Slide; midias: Record<string, Midia>; semFundo?: boolean }> = ({ peca, slide, midias, semFundo }) => {
  const { largura, altura } = slideTamanhoDaPeca(peca) ?? { largura: 1080, altura: 1080 };
  const no = useRef<HTMLDivElement>(null);
  const contexto = useContextoDoSlide(peca, slide);
  const faces = contexto.faces;
  // um documento quebrado desenha o que dá (o player avisa por outro caminho)
  const elementos = Array.isArray(slide.elementos) ? slide.elementos.filter(e => e && typeof e === "object" && typeof e.id === "string") : [];
  // `semFundo`: quem chama pinta o chão por fora (ChaoDoSlide)
  const fundo = semFundo ? "transparente" : fundoDe(slide);
  const fundoUrl = semFundo ? undefined : enderecoDe(midias[fundo.startsWith("midia:") ? fundo.slice(6) : fundo]);
  // o editor manda o documento inteiro a cada mudança (um arrasto na linha do tempo, por exemplo): o
  // slide só é desenhado de novo quando ELE muda, ou o endereço de uma mídia que ele mostra
  const chave = JSON.stringify([slide.id, fundo, fundoUrl, slide.fundoFoco, slide.cores, elementos, elementos.map(e => (e.tipo === "imagem" ? enderecoDe(midias[e.midia ?? ""]) : e.tipo === "texto" && e.fonte?.startsWith("midia:") ? enderecoDe(midias[e.fonte.slice(6)]) : null)), contexto.marca, contexto.cores, contexto.pontos, contexto.indice, contexto.total, largura, altura, faces ?? null]);
  const agora = useRef({ slide, elementos, fundo, fundoUrl, midias, contexto });
  agora.current = { slide, elementos, fundo, fundoUrl, midias, contexto };
  useLayoutEffect(() => {
    const el = no.current;
    if (!el) return;
    const a = agora.current;
    let espera: number | null = delayRender(`o slide ${a.slide.id}`);
    const solta = () => {
      if (espera !== null) continueRender(espera);
      espera = null;
    };
    porFolha(el.ownerDocument);
    desenharSlide(el, { id: a.slide.id, fundo: a.fundo, fundoFoco: a.slide.fundoFoco, cores: a.slide.cores, elementos: a.elementos }, a.midias, enderecoDe, a.contexto);
    void carregar(el, a.fundoUrl).then(solta);
    return solta;
  }, [chave]);
  return <div ref={no} style={{ position: "relative", overflow: "hidden", width: largura, height: altura, ...slideUnidade(largura) }} />;
};
