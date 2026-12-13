import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, Img, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useArquivo, useBloco, useLinha } from "../peca/contexto";
import { clamp01, Shutter } from "../take";
import { alpha, c, chaoComBrilho, FPS, fonts, mix, useLayout, visualDaPeca, type Layout } from "../theme";
import { cheiaNoQuadro } from "./lamina/cheia";

/* O PALCO ESCURO das telas de foto e câmera (dynamic edit, 2026-12-07).
   ATENÇÃO na junção: este arquivo NÃO é o `peca/escuro.ts` do motor (o escurecer da gravação). É o chão das telas cheias
   desta família (enquadre, miniaturas, visor, filme, cartas, prancha, camera, cores) e as peças que elas dividem.

   - `chaoEscuro`: o chão escuro da casa (a cor da marca quase preta, como o da `tomada`, e uma luz larga e fraca do alto
     que respira). É o mesmo chão das cenas escuras da vitrine (`videos`, `canal`): uma tela ao lado da outra, um escuro só.
   - `PalcoEscuro`: a tela cheia sobre esse chão, com as bordas mais escuras e as passagens de toda tela cheia
     (`cheiaNoQuadro`: corte, esmaecer, viagem). A CÂMERA NUNCA PARA (F38): um push-in lento e constante, medido no
     vídeo de referência em 0,3 a 0,9% por segundo (aqui 0,6%), sem translação que se veja. Quem está dentro recebe o
     tempo da tela e o tamanho do quadro.
   - `Foto`: uma imagem do pedido (`midia`) num quadro de canto redondo, cortada como capa, com zoom num ponto de foco. Sem
     imagem, um degradê da marca (a tela nunca fica com um buraco).
   - `Cantos`: os quatro cantos em L de um visor ou de um foco, que entram de fora para dentro.
   - `Chip`: a pílula escura com um ponto na cor da marca e um texto (o contador "900 quadros").
   - `contar`: o número que rola até o valor e freia no fim. */

/** O push-in do palco, por segundo (F38: 0,3 a 0,9%/s medidos). */
export const DERIVA = 0.006;

/** O chão escuro (um fundo CSS do quadro inteiro): a cor da marca quase preta e uma luz larga e fraca do alto, que
    respira devagar (nada no chão fica parado). `vida` = segundos desde a entrada da tela. No visual com brilho, o chão
    dele (`chaoComBrilho`): um tom só no vídeo inteiro. */
export const chaoEscuro = (vida: number) => {
  if (visualDaPeca() === "brilho") return chaoComBrilho(vida);
  const luz = mix(c.accent, "#ffffff", 0.25);
  const respira = 0.85 + 0.15 * Math.sin(vida * 0.9);
  return `radial-gradient(75% 60% at 50% -8%, ${alpha(luz, 0.16 * respira)} 0%, ${alpha(luz, 0)} 100%), ${mix(c.accent, "#07050c", 0.9)}`;
};

/** O que uma tela do palco recebe para desenhar: o segundo dela, o quadro e a área livre (dentro da margem do formato). */
export type Palco = {
  /** segundos desde o `em` da tela */
  t: number;
  w: number;
  h: number;
  /** o quadro é deitado (YouTube): as peças vão lado a lado; em pé e no Feed, uma em cima da outra */
  deitado: boolean;
  /** a área livre: o que a plataforma não cobre */
  area: { x: number; y: number; w: number; h: number };
  layout: Layout;
};

const Corpo: React.FC<{ em: number; ate: number; children: (p: Palco) => React.ReactNode }> = ({ em, ate, children }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const linha = useLinha();
  const layout = useLayout();
  const q = cheiaNoQuadro(frame, { id: bloco?.id, em, ate, entra: bloco?.entra, sai: bloco?.sai }, linha?.cheias ?? [], linha?.chegamViajando);
  if (!q.visivel) return null;
  const t = frame / FPS - em;
  const { width: w, height: h, margem } = layout;
  const area = { x: margem.left, y: margem.top, w: w - margem.left - margem.right, h: h - margem.top - margem.bottom };
  const k = 1 + DERIVA * Math.max(0, t);
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} data-palco="escuro" style={{ background: chaoEscuro(t), opacity: q.opacidade, transform: q.x ? `translate${linha?.eixoEm(frame / FPS) === "y" ? "Y" : "X"}(${(q.x * 100).toFixed(3)}%)` : undefined, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 80% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.5) 100%)` }} />
      <AbsoluteFill style={{ transform: `scale(${k.toFixed(5)})`, transformOrigin: "50% 50%" }}>{children({ t, w, h, deitado: w > h, area, layout })}</AbsoluteFill>
    </AbsoluteFill>
  );
};

export const PalcoEscuro: React.FC<{ em: number; ate: number; children: (p: Palco) => React.ReactNode }> = ({ em, ate, children }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const linha = useLinha();
  const q = cheiaNoQuadro(frame, { id: bloco?.id, em, ate, entra: bloco?.entra, sai: bloco?.sai }, linha?.cheias ?? [], linha?.chegamViajando);
  if (!q.visivel) return null;
  const corpo = (
    <Corpo em={em} ate={ate}>
      {children}
    </Corpo>
  );
  // o borrão de movimento só no render; o player desliza limpo
  return q.viaja && !getRemotionEnvironment().isPlayer ? <Shutter>{corpo}</Shutter> : corpo;
};

/** De 0 a 1 a partir do segundo `em` (da tela), em `dur` segundos, freando no fim (saída cúbica). */
export const chega = (t: number, em: number, dur: number) => {
  const p = clamp01((t - em) / Math.max(0.001, dur));
  return 1 - (1 - p) ** 3;
};
/** De 0 a 1 em `dur` segundos, devagar no começo e no fim (a virada de uma carta, a varredura). */
export const meio = (t: number, em: number, dur: number) => {
  const p = clamp01((t - em) / Math.max(0.001, dur));
  return p * p * (3 - 2 * p);
};
/** A mola de quem pousa: passa um pouco do lugar e assenta (0 → ~1,06 → 1 em ~`dur` s). Nada nasce seco. */
export const pousa = (t: number, em: number, dur = 0.45) => {
  if (t < em) return 0;
  const p = (t - em) / dur;
  if (p >= 1.6) return 1;
  return 1 - Math.exp(-5.2 * p) * Math.cos(p * 5.6);
};

/** O número que rola de `de` até `ate` entre `em` e `em + dur` (segundos da tela), freando no fim. */
export const contar = (t: number, de: number, ate: number, em: number, dur: number) => Math.round(de + (ate - de) * chega(t, em, dur));

/** "1.234" (o separador de milhar do português). */
export const milhar = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Um texto com `{n}` trocado pelo número (o rótulo de um contador: "{n} quadros"). Sem `{n}`, o número na frente. */
export const comNumero = (rotulo: string | undefined, n: string) => (!rotulo ? n : rotulo.includes("{n}") ? rotulo.replace("{n}", n) : `${n} ${rotulo}`);

/** A proporção de um quadro ("16:9", "9:16", "4:5", "1:1") como largura ÷ altura. */
export const PROPORCOES = { "16:9": 16 / 9, "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1 } as const;
export type Proporcao = keyof typeof PROPORCOES;
export const proporcao = (p: string | undefined, padrao: Proporcao = "16:9") => PROPORCOES[(p && p in PROPORCOES ? p : padrao) as Proporcao];

/** Um ponto de foco em % da imagem (x, y de 0 a 100); fora disso, o meio. */
export const focoDe = (f: { x?: number; y?: number } | undefined) => ({ x: Math.max(0, Math.min(100, Number(f?.x ?? 50) || 50)), y: Math.max(0, Math.min(100, Number(f?.y ?? 50) || 50)) });

/** O lugar de uma imagem que não veio: um degradê da marca, com um brilho, nunca um buraco. */
const SemImagem: React.FC<{ semente?: number }> = ({ semente = 0 }) => {
  const a = mix(c.accent, "#ffffff", 0.35 + 0.1 * Math.sin(semente));
  const b = mix(c.second, "#101018", 0.35);
  return <div style={{ position: "absolute", inset: 0, background: `radial-gradient(60% 70% at ${30 + ((semente * 37) % 40)}% 30%, ${alpha(a, 0.95)} 0%, ${alpha(a, 0)} 70%), linear-gradient(160deg, ${mix(c.accent, "#ffffff", 0.15)} 0%, ${b} 100%)` }} />;
};

/** Uma imagem do pedido (o id de uma mídia do projeto, ou um caminho do template), cortada como capa no quadro dela,
    com `zoom` vezes em volta do `foco`. `filtro`: o que o CSS faz com ela (apagar, tirar a cor). */
export const Foto: React.FC<{ midia?: string; foco?: { x: number; y: number }; zoom?: number; raio?: number; filtro?: string; semente?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ midia, foco = { x: 50, y: 50 }, zoom = 1, raio = 14, filtro, semente, style, children }) => {
  const arquivo = useArquivo();
  const src = typeof midia === "string" && midia ? arquivo(midia) : null;
  return (
    <div style={{ position: "relative", overflow: "hidden", borderRadius: raio, background: mix(c.accent, "#000000", 0.7), ...style }}>
      <div style={{ position: "absolute", inset: 0, transform: zoom !== 1 ? `scale(${zoom.toFixed(5)})` : undefined, transformOrigin: `${foco.x}% ${foco.y}%`, filter: filtro }}>
        {src ? <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${foco.x}% ${foco.y}%`, display: "block" }} /> : <SemImagem semente={semente} />}
      </div>
      {children}
    </div>
  );
};

/** Os quatro cantos em L de um visor (ou de um foco) em volta de uma caixa: entram de fora para dentro e assentam. */
export const Cantos: React.FC<{ p: number; cor?: string; braco?: number; traco?: number; folga?: number; style?: React.CSSProperties }> = ({ p, cor = c.accent, braco = 34, traco = 4, folga = 0, style }) => {
  if (p <= 0) return null;
  // de fora (12% maior) para o lugar, na mola de quem pousa (passa um pouco para dentro e assenta)
  const fora = (1 - p) * 0.12;
  const canto = (i: number): React.CSSProperties => {
    const top = i < 2;
    const left = i % 2 === 0;
    return {
      position: "absolute",
      width: braco,
      height: braco,
      [top ? "top" : "bottom"]: -folga,
      [left ? "left" : "right"]: -folga,
      [top ? "borderTop" : "borderBottom"]: `${traco}px solid ${cor}`,
      [left ? "borderLeft" : "borderRight"]: `${traco}px solid ${cor}`,
      [`border${top ? "Top" : "Bottom"}${left ? "Left" : "Right"}Radius`]: traco * 1.6,
    };
  };
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: Math.min(1, p * 1.6), transform: `scale(${(1 + fora).toFixed(4)})`, filter: `drop-shadow(0 0 ${(traco * 2).toFixed(1)}px ${alpha(cor, 0.55)})`, ...style }}>
      {[0, 1, 2, 3].map(i => (
        <div key={i} style={canto(i)} />
      ))}
    </div>
  );
};

/** A pílula escura com um ponto na cor da marca e um texto. `p` = quanto ela já entrou (0 a 1). */
export const Chip: React.FC<{ p: number; texto: React.ReactNode; ponto?: string; tamanho?: number; style?: React.CSSProperties }> = ({ p, texto, ponto = c.accent, tamanho = 26, style }) => {
  if (p <= 0) return null;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: tamanho * 0.45, padding: `${tamanho * 0.38}px ${tamanho * 0.7}px`, borderRadius: 999, background: alpha("#0b0a10", 0.78), border: `1.5px solid ${alpha("#ffffff", 0.12)}`, color: "#ffffff", fontFamily: fonts.text, fontWeight: 600, fontSize: tamanho, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", opacity: Math.min(1, p * 1.5), transform: `translateY(${((1 - Math.min(1, p)) * 14).toFixed(2)}px) scale(${(0.9 + 0.1 * p).toFixed(4)})`, boxShadow: `0 10px 30px rgba(0,0,0,.35)`, ...style }}>
      <div style={{ width: tamanho * 0.42, height: tamanho * 0.42, borderRadius: 99, background: ponto, boxShadow: `0 0 ${tamanho * 0.5}px ${alpha(ponto, 0.8)}` }} />
      {texto}
    </div>
  );
};

/** As imagens de uma lista do pedido: cada item é `{ midia }` (o painel) ou o próprio id; o que não é imagem sai. */
export const midiasDe = (lista: unknown): string[] =>
  Array.isArray(lista) ? lista.map(i => (typeof i === "string" ? i : i && typeof i === "object" && typeof (i as { midia?: unknown }).midia === "string" ? (i as { midia: string }).midia : "")).filter(Boolean) : [];

/** A imagem `i` de uma lista que se repete até encher (sem nenhuma, nada: a casa desenha a cor da marca). */
export const imagemDa = (midias: string[], i: number) => (midias.length ? midias[i % midias.length] : undefined);

/** A lupa: o aro na cor da marca e o cabo, com o que está embaixo aumentado dentro. `d` = o diâmetro do vidro. */
export const Lupa: React.FC<{ d: number; cor?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ d, cor = c.accent, children, style }) => (
  <div style={{ position: "absolute", width: d, height: d, ...style }}>
    <div style={{ position: "absolute", left: d * 0.78, top: d * 0.78, width: d * 0.42, height: d * 0.11, borderRadius: d, background: cor, transform: "rotate(45deg)", transformOrigin: "0 50%", boxShadow: `0 ${d * 0.04}px ${d * 0.1}px rgba(0,0,0,.45)` }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden", border: `${Math.max(3, d * 0.06)}px solid ${cor}`, boxShadow: `0 ${d * 0.06}px ${d * 0.2}px rgba(0,0,0,.5), 0 0 ${d * 0.15}px ${alpha(cor, 0.5)}`, background: "#000" }}>
      {children}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 32% 28%, ${alpha("#ffffff", 0.28)} 0%, ${alpha("#ffffff", 0)} 45%)` }} />
    </div>
  </div>
);

/** A proporção (largura ÷ altura) de uma imagem do pedido, lida do arquivo; o quadro espera por ela. `null` sem imagem,
    enquanto carrega ou quando o arquivo não abre (quem usa cai num padrão). Para pôr algo em cima de um ponto da imagem
    (em % dela) sem que o corte da caixa desalinhe. */
export const useProporcaoDaImagem = (midia?: string): number | null => {
  const arquivo = useArquivo();
  const src = midia ? arquivo(midia) : null;
  const [proporcao, setProporcao] = useState<number | null>(null);
  const [espera] = useState(() => (src ? delayRender("a proporção da imagem") : null));
  useEffect(() => {
    if (!src || espera === null) return;
    let vivo = true;
    const im = new Image();
    im.onload = () => {
      if (vivo && im.naturalWidth > 0 && im.naturalHeight > 0) setProporcao(im.naturalWidth / im.naturalHeight);
      continueRender(espera);
    };
    im.onerror = () => continueRender(espera);
    im.src = src;
    return () => {
      vivo = false;
      continueRender(espera);
    };
  }, [src, espera]);
  return proporcao;
};
