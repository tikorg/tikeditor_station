import React from "react";
import { getRemotionEnvironment, Internals, useCurrentFrame } from "remotion";
import { clamp01, F, Shutter } from "../take";
import { alpha, c, FPS, fonts, mix } from "../theme";
import { useIdentidade } from "./identidade";

/* A linguagem de movimento das TOMADAS (2026-11-23, o filme de lançamento; as 10 referências do dono são motion
   design: a interface redesenhada, uma câmera, tudo coreografado junto). Uma tomada é uma cena inteira escrita
   de uma vez: um MUNDO de tamanho fixo (px de desenho) com as peças nos lugares delas, e uma CÂMERA que anda por
   ele entre pontos com nome. Tudo é função do quadro: o mesmo quadro sai sempre igual, no player e no render.

   - `camera(chaves, t)`: onde a câmera está no segundo `t` (o ponto do mundo no meio do quadro, a escala, a
     inclinação), indo de uma chave à outra na curva de cada uma.
   - `<Mundo>`: desenha os filhos no mundo visto por essa câmera, com perspectiva, e borra o movimento quando a
     câmera anda depressa (só no render).
   - `entra(t, em, dur)`, `cascata(i)`: os tempos de quem aparece, um depois do outro, enquanto a câmera anda.
   - `deriva(t)`: o mundo nunca fica parado: balança devagar em volta de onde a câmera o deixou. */

/** Uma posição da câmera: o ponto do mundo (px) no meio do quadro, quantas vezes maior, e a inclinação (graus). */
export type Vista = { x: number; y: number; escala: number; rx?: number; ry?: number };
/** Uma chave: em que segundo a câmera CHEGA a essa vista, quanto leva para chegar e em que curva. */
export type Chave = Vista & { em: number; dur?: number; curva?: Curva };
export type Curva = "suave" | "saida" | "expo";

const CURVAS: Record<Curva, (p: number) => number> = {
  suave: p => p * p * (3 - 2 * p),
  saida: p => 1 - (1 - p) ** 3,
  // devagar no começo, depressa no meio, assenta devagar: a câmera de um filme de produto
  expo: p => (p < 0.5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2),
};

const entre = (a: number, b: number, p: number) => a + (b - a) * p;

/** A vista no segundo `t`: a escala anda em proporção (de 1 a 2 leva o mesmo que de 2 a 4). */
export const camera = (chaves: Chave[], t: number): Vista => {
  let v: Vista = chaves[0] ?? { x: 0, y: 0, escala: 1 };
  for (const k of chaves) {
    const de = k.em - (k.dur ?? 0);
    if (t <= de) break;
    const p = CURVAS[k.curva ?? "expo"](k.dur ? clamp01((t - de) / k.dur) : 1);
    v = {
      x: entre(v.x, k.x, p),
      y: entre(v.y, k.y, p),
      escala: Math.exp(entre(Math.log(v.escala), Math.log(k.escala), p)),
      rx: entre(v.rx ?? 0, k.rx ?? 0, p),
      ry: entre(v.ry ?? 0, k.ry ?? 0, p),
    };
  }
  return v;
};

/** O balanço de quem está em repouso: três ondas de períodos diferentes (nenhum laço à vista). */
export const deriva = (t: number, forca = 1) => ({
  rx: Math.sin(t * 0.53 + 0.7) * 0.9 * forca,
  ry: Math.sin(t * 0.41) * 1.8 * forca,
  y: Math.sin(t * 0.67 + 1.9) * 5 * forca,
});

/** De 0 a 1 a partir do segundo `em`, em `dur` segundos, na curva de quem pousa. */
export const entra = (t: number, em: number, dur = 0.5) => CURVAS.saida(clamp01((t - em) / dur));
/** O atraso do i-ésimo de uma fila que entra em cascata (segundos). */
export const cascata = (i: number, passo = 0.06) => i * passo;

/** O TÍTULO de uma tomada: fica de frente, FORA do `<Mundo>`, no alto do quadro, dentro de um cartão branco com
    sombra. Assim ele se lê sobre o chão escuro e sobre a janela clara que passa por trás (um título solto em
    cima da interface some nela). As palavras descem do desfoque uma depois da outra; as do `realce` saem na cor
    da marca. `t` = o segundo da tomada, `em` = quando entra, `sai` = quando some (sem ele, fica até o fim).
    `estilo` (2026-11-24): o cartão com a cara do PRODUTO do filme, quando ela foi medida (`pesquisa site`): a cor
    do cartão e da letra, o peso e a família da fonte, o canto (em `em`), a linha e a sombra. Sem ele, o da casa. */
export type EstiloDoTitulo = { fundo?: string; tinta?: string; realce?: string; peso?: number; fonte?: string; canto?: string; linha?: string; sombra?: string };
export const TituloDaTomada: React.FC<{ texto: string; realce?: string; t: number; em: number; sai?: number; quadro: { w: number; h: number }; estilo?: EstiloDoTitulo }> = ({ texto, realce, t, em, sai = 1e9, quadro, estilo: dito = {} }) => {
  // o estilo do produto da conta (identidade.tsx) é o padrão; o que a tela disser vale por cima
  const ficha = useIdentidade();
  const k = ficha?.cartao;
  const daConta: EstiloDoTitulo = k ? { fundo: k.fundo, tinta: k.texto, peso: ficha?.titulo?.peso, canto: k.canto === undefined ? undefined : k.canto === "pilula" ? "999px" : `${(k.canto / 40).toFixed(2)}em`, linha: k.linha ? `1px solid ${k.linha}` : undefined, sombra: k.sombra ?? (k.linha ? "none" : undefined) } : {};
  const estilo = { ...Object.fromEntries(Object.entries(daConta).filter(([, v]) => v !== undefined)), ...dito } as EstiloDoTitulo;
  const chega = entra(t, em, 0.4);
  const vai = entra(t, sai, 0.35);
  const p = chega * (1 - vai);
  if (p <= 0) return null;
  const tinta = estilo.tinta ?? "#17131f";
  const vivas = (realce ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: quadro.h * 0.04, textAlign: "center", fontFamily: estilo.fonte ?? fonts.display, fontWeight: estilo.peso ?? 800, fontSize: quadro.w * 0.042, letterSpacing: "-0.03em", color: tinta }}>
      {/* (cor cheia e sombra simples: a filmagem tira este cartão sozinho, sem nada atrás dele) */}
      <div style={{ display: "inline-block", maxWidth: "88%", padding: "0.22em 0.5em 0.26em 0.76em", borderRadius: estilo.canto ?? "0.6em", background: estilo.fundo ?? "#ffffff", border: estilo.linha, boxShadow: estilo.sombra ?? `0 18px 50px ${alpha(mix(c.second, "#17131f", 0.5), 0.3)}, 0 0 0 1.5px ${alpha(c.accent, 0.18)}`, opacity: p, transform: `translateY(${((1 - chega) * -30 - vai * 60).toFixed(2)}px) scale(${(0.92 + 0.08 * chega).toFixed(4)})` }}>
        {texto.split(/\s+/).map((palavra, i) => {
          const q = entra(t, em + 0.1 + cascata(i, 0.09), 0.5);
          const viva = vivas.includes(palavra.toLowerCase().replace(/[.,!?*]/g, ""));
          return (
            <span key={i} style={{ display: "inline-block", marginRight: "0.26em", color: viva ? (estilo.realce ?? c.accent) : tinta, opacity: q, filter: `blur(${((1 - q) * 14).toFixed(2)}px)`, transform: `translateY(${((1 - q) * -0.5).toFixed(3)}em)` }}>
              {palavra}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* A FILMAGEM (2026-11-23, o dono aprovou a junção: o agente desenha, a estação FILMA). No Baixar de um filme de
   lançamento a estação tira de cada tomada três camadas, sem o agente saber: o CHÃO (tudo o que é pintado por
   baixo do <Mundo>: o fundo da peça, o da tela, o que a tela desenha antes dele), o MUNDO de frente e sem câmera
   (a placa, com fundo transparente) e a FRENTE (o que é pintado por cima: o título, a legenda). E anota a `vista`
   de cada quadro. Um programa de composição põe a placa num espaço 3D de verdade e refaz a câmera do agente com
   profundidade e borrão (container/render/filmar.mjs). Aqui só se escolhe o que é desenhado em cada passada
   (`TIK_PLACA` = "vista" | "chao" | "mundo" | "frente"); fora dessas passadas nada muda. */
type Passada = "vista" | "chao" | "mundo" | "frente";
/** (lida a cada desenho, nunca no carregar do módulo: o pacote compilado é guardado entre os renders) */
const passada = (): Passada | undefined => (typeof process !== "undefined" ? (process.env.TIK_PLACA as Passada | undefined) || undefined : undefined);
/** Quanto do quadro a placa ocupa (o resto é folga para sombras e brilhos que passam da beira do mundo). */
const FOLGA = 0.9;
const ACIMA = ":has([data-mundo])";
const SOME = "{visibility:hidden !important}";
const SEM_FUNDO = `*${ACIMA}{background:transparent !important;box-shadow:none !important} html,body{background:transparent !important}`;
/** O que some em cada passada. As três juntas dão o quadro inteiro: o que vem ANTES do mundo (ou de um ancestral
    dele) é chão, o que vem DEPOIS é frente; o fundo de cada ancestral é chão. */
const CSS_DA_PLACA: Record<Exclude<Passada, "vista">, string> = {
  mundo: `*${ACIMA} > :not(${ACIMA}):not([data-mundo])${SOME} ${SEM_FUNDO}`,
  chao: `[data-mundo],[data-mundo] ~ *,*${ACIMA} ~ *${SOME}`,
  // (um `:has()` dentro de outro não vale em CSS: some tudo o que não é ancestral, e VOLTA o que vem depois)
  frente: `[data-mundo],*${ACIMA} > :not(${ACIMA}):not([data-mundo])${SOME} :is(*${ACIMA},[data-mundo]) ~ *:not([data-a]):not([data-b]):not([data-c]):not([data-d]){visibility:visible !important} ${SEM_FUNDO}`,
};

/** O mundo (largura × altura em px de desenho) visto pela câmera, dentro de um quadro de `quadro.w` × `quadro.h`.
    `k` = quantos px do quadro vale 1 px do mundo com a câmera em escala 1. */
export const Mundo: React.FC<{ largura: number; altura: number; quadro: { w: number; h: number }; k: number; vista: Vista; andando?: boolean; children: React.ReactNode }> = ({ largura, altura, quadro, k, vista, andando, children }) => {
  // (o quadro da PEÇA, não o de dentro do cartão: é com ele que a estação troca o trecho filmado)
  const q = Internals.useTimelinePosition();
  const id = React.useId();
  const modo = passada();
  const s = vista.escala * k;
  // de frente e sem câmera: o mundo inteiro cabe no quadro, com folga
  const sp = Math.min(quadro.w / largura, quadro.h / altura) * FOLGA;
  // a filmagem: a vista deste quadro, dita à estação (o mesmo canal da sonda)
  const dita = JSON.stringify({ q, id, x: vista.x, y: vista.y, escala: vista.escala, rx: vista.rx ?? 0, ry: vista.ry ?? 0, k, sp, largura, altura, w: quadro.w, h: quadro.h });
  React.useEffect(() => {
    if (modo === "vista") console.log(`TIK_VISTA ${dita}`);
  }, [dita, modo]);
  if (modo && modo !== "vista") {
    return (
      <div data-mundo="" style={{ position: "absolute", left: 0, top: 0, width: quadro.w, height: quadro.h }}>
        <style>{CSS_DA_PLACA[modo]}</style>
        {modo === "mundo" && (
          <div style={{ position: "absolute", left: 0, top: 0, width: largura, height: altura, transformOrigin: "0 0", transform: `translate(${quadro.w / 2}px, ${quadro.h / 2}px) scale(${sp.toFixed(6)}) translate(${(-largura / 2).toFixed(2)}px, ${(-altura / 2).toFixed(2)}px)` }}>
            {children}
          </div>
        )}
      </div>
    );
  }
  const mundo = (
    <div data-mundo="" style={{ position: "absolute", left: 0, top: 0, width: quadro.w, height: quadro.h, perspective: quadro.w * PERSPECTIVA, perspectiveOrigin: "50% 50%" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: largura,
          height: altura,
          transformOrigin: "0 0",
          transformStyle: "preserve-3d",
          transform: `translate(${quadro.w / 2}px, ${quadro.h / 2}px) rotateX(${(vista.rx ?? 0).toFixed(3)}deg) rotateY(${(vista.ry ?? 0).toFixed(3)}deg) scale(${s.toFixed(5)}) translate(${(-vista.x).toFixed(2)}px, ${(-vista.y).toFixed(2)}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
  // o borrão de movimento só existe no render (várias amostras por quadro); o player anda limpo. Na passada que
  // só lê a vista, e no quadro de conferência da filmagem (`TIK_SEM_BORRAO`), o mundo é desenhado uma vez só
  const limpo = modo === "vista" || (typeof process !== "undefined" && process.env.TIK_SEM_BORRAO === "1");
  return andando && !limpo && !getRemotionEnvironment().isPlayer ? <Shutter>{mundo}</Shutter> : mundo;
};

/** A distância de quem olha, em larguras do quadro (a perspectiva do mundo; a filmagem usa a mesma). */
export const PERSPECTIVA = 1.6;

/** A câmera anda depressa neste quadro? (mais de 0,4% da largura do quadro, ou 1,5% de escala, por quadro) */
export const useAndando = (chaves: Chave[], em: number, largura: number, k: number) => {
  const frame = useCurrentFrame();
  const a = camera(chaves, frame / FPS - em);
  const b = camera(chaves, (frame + 1) / FPS - em);
  return Math.hypot((b.x - a.x) * a.escala * k, (b.y - a.y) * a.escala * k) > largura * 0.004 || Math.abs(b.escala / a.escala - 1) > 0.015;
};

export { F };
