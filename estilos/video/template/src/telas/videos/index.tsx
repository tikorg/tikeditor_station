import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { alpha, c, FPS, fonts, useLayout } from "../../theme";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import type { TelaBase } from "../base";
import { Adesivo, ADESIVOS_NOMES, flutua, salto } from "./adesivos";
import { cabe, destaqueEm, trechosDo, type ItemDosVideos } from "./comum";
import { chaoEscuro, FiltroDoRascunho, MidiaDoCartao, RASCUNHO } from "./midia";
import { Palco } from "./palco";
import { Roda } from "./roda";

/* VIDEOS (dynamic edit, 2026-12-07): uma cena escura de cartões em pé (9:16) com os vídeos do cliente tocando, sem som, e
   UMA palavra em cada. Medido num vídeo de referência:
   - forma `fila`: os cartões lado a lado entram do desfoque; no `em` de um item a câmera CORTA seco
     para ele (mais perto, contorno e brilho na cor da marca, os outros escurecem 60%) e o adesivo dele nasce em
     cima do cartão com o salto medido; no `em` do próximo o destaque pula (corte seco, a fila não desliza).
     `clipes`: os vídeos de um cartão trocam num corte, um cartão por vez, em rodízio (um a cada 0,3 s).
   - `tom: "claro"`: o rascunho. Os mesmos cartões em traço preto no papel branco (o filtro de linha sobre a
     mídia): um segundo cartão desta tela, com os mesmos itens, que entra em corte na palavra.
   A câmera nunca para: chega devagar e deriva. */

export type { ItemDosVideos } from "./comum";

export type VideosProps = TelaBase & {
  /** "fila" (padrão): os cartões lado a lado; "palco": um cartão grande que troca de vídeo e de cor a cada item;
      "roda": um carrossel 3D de cartões que gira */
  forma?: "fila" | "palco" | "roda";
  itens: ItemDosVideos[];
  /** "escuro" (padrão): a cena escura, os vídeos com cor; "claro": o rascunho, traço preto no papel */
  tom?: "escuro" | "claro";
  /** segundos entre uma troca de clipe e a próxima (um cartão por vez): padrão 0,3 (um cartão só: 0,5) */
  troca?: number;
  /** roda: o segundo em que a roda escurece pela metade (o que entra por cima vira o assunto) */
  escureceEm?: number;
};

export const Videos: React.FC<VideosProps> = props => {
  if (props.forma === "palco") return <Palco {...props} />;
  if (props.forma === "roda") return <Roda {...props} />;
  return <Fila {...props} />;
};

/** A forma `fila` (e o rascunho dela). */
const Fila: React.FC<VideosProps> = ({ em, ate, itens: itensDitos, tom = "escuro", troca }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  if (frame < Math.round(em * FPS) || frame >= Math.round(ate * FPS)) return null;
  const W = layout.width;
  const H = layout.height;
  const itens = (Array.isArray(itensDitos) ? itensDitos : []).filter(it => it && typeof it === "object").slice(0, 6);
  const n = Math.max(1, itens.length);
  const papel = tom === "claro";
  const t = frame / FPS;
  const vida = t - em;

  // o cartão: em pé, 55% da largura no celular, 62% da altura no resto (SPEC, "Tamanhos por formato")
  const emPe = H > W * 1.2;
  const ch = emPe ? (W * 0.55 * 16) / 9 : H * 0.62;
  const cw = (ch * 9) / 16;
  const u = cw / 400;
  const vao = cw * 0.12;
  const xDe = (k: number) => (k - (n - 1) / 2) * (cw + vao);
  const largura = n * cw + (n - 1) * vao;

  // o destaque: o item cujo `em` passou por último (antes do primeiro, nenhum)
  const { ativo, desde } = destaqueEm(itens, t, em);

  // a câmera: de longe a fila inteira cabe; no destaque, CORTE para ele, mais perto; e nunca para
  const longe = Math.min(1, (W * 0.94) / largura);
  const perto = layout.id === "youtube" ? longe * 1.15 : Math.max(longe * 1.15, 1);
  const escala = (ativo < 0 ? longe : perto) * (1 + Math.min(0.05, 0.012 * vida));
  const camX = ativo < 0 ? 0 : xDe(ativo);
  const dx = Math.sin(vida * 0.5) * W * 0.004;
  const dy = Math.sin(vida * 0.4 + 1) * H * 0.004;
  const foco = ativo < 0 ? (n - 1) / 2 : ativo;
  const passo = typeof troca === "number" && troca > 0.05 ? troca : n === 1 ? 0.5 : 0.3;

  const chao = papel
    ? `radial-gradient(ellipse 120% 90% at 50% 45%, #f7f5f0 0%, #e6e2d9 100%)`
    : chaoEscuro(vida);

  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id, 1, { x: 50, y: 50 })} data-videos={papel ? "rascunho" : "fila"} style={{ background: chao, overflow: "hidden" }}>
      {papel && <FiltroDoRascunho />}
      <div style={{ position: "absolute", left: W / 2 + dx, top: H / 2 + dy, width: 0, height: 0, transform: `scale(${escala.toFixed(4)}) translateX(${(-camX).toFixed(1)}px)`, transformOrigin: "0 0" }}>
        {itens.map((it, k) => {
          const x = xDe(k);
          // fora do quadro, nada é desenhado
          const esquerda = W / 2 + dx + (x - camX - cw / 2) * escala;
          if (esquerda > W || esquerda + cw * escala < 0) return null;
          const inteiro = esquerda >= -1 && esquerda + cw * escala <= W + 1;
          const e = ramp(frame, F(em) + k * 2, F(em) + k * 2 + 7, ease.out);
          const destaque = k === ativo && !papel;
          const apagado = ativo >= 0 && k !== ativo && !papel;
          const parado = n > 4 && Math.abs(k - foco) > 1;
          const palavra = typeof it.palavra === "string" ? it.palavra.trim() : "";
          return (
            <div
              key={k}
              data-cartao={k}
              style={{
                position: "absolute",
                left: x - cw / 2,
                top: -ch / 2,
                width: cw,
                height: ch,
                borderRadius: cw * 0.06,
                overflow: "hidden",
                background: papel ? "#ffffff" : "#16120f",
                opacity: e,
                filter: e < 1 ? `blur(${((1 - e) * 14 * u).toFixed(2)}px)` : undefined,
                transform: `scale(${(0.96 + 0.04 * e).toFixed(4)})`,
                boxShadow: papel
                  ? `0 0 0 ${3 * u}px #141210`
                  : destaque
                    ? `0 0 0 ${3 * u}px ${c.accent}, 0 0 ${44 * u}px ${alpha(c.accent, 0.55)}, 0 ${30 * u}px ${60 * u}px rgba(0,0,0,.6)`
                    : `0 0 0 ${3 * u}px #2b2521, 0 ${24 * u}px ${50 * u}px rgba(0,0,0,.55)`,
              }}
            >
              {trechosDo(it, k, n, em, ate, passo).map((tr, j, todos) => (
                <MidiaDoCartao key={j} midia={tr.midia} de={tr.de} ate={tr.ate} cauda={j === todos.length - 1} parado={parado} n={k} filtro={papel ? `url(#${RASCUNHO})` : undefined} />
              ))}
              {/* a sombra de baixo, onde a palavra fica */}
              {!papel && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "55%", background: `linear-gradient(180deg, transparent, ${alpha("#000000", 0.45)})` }} />}
              {apagado && <div style={{ position: "absolute", inset: 0, background: alpha("#000000", 0.6) }} />}
              {/* a palavra por cima de tudo do cartão (nada a cobre); num cartão que a borda do quadro corta, nenhuma */}
              {palavra && inteiro && (
                <div style={{ position: "absolute", left: "5%", right: "5%", top: ch * 0.62, textAlign: "center", whiteSpace: "nowrap", fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(palavra, cw * 0.09, cw * 0.88), lineHeight: 1.1, color: papel ? "#141210" : "#ffffff", opacity: apagado ? 0.4 : 1, textShadow: papel ? undefined : `0 ${2 * u}px ${8 * u}px rgba(0,0,0,.7)` }}>
                  {palavra}
                </div>
              )}
            </div>
          );
        })}
        {/* o adesivo do destaque: nasce no corte, passa 7% e assenta; depois flutua */}
        {ativo >= 0 && !papel && (() => {
          const nome = itens[ativo]?.adesivo;
          if (!nome || !(ADESIVOS_NOMES as readonly string[]).includes(nome)) return null;
          const lado = cw * 0.36;
          const s = salto(frame - F(desde));
          const f = flutua(t - desde, ativo);
          return (
            <div style={{ position: "absolute", left: xDe(ativo) - lado / 2, top: -ch / 2 - lado * 0.62 + f.y * lado, width: lado, height: lado, transform: `scale(${s.toFixed(4)}) rotate(${f.giro.toFixed(2)}deg)`, transformOrigin: "50% 80%" }}>
              <Adesivo nome={nome} tamanho={lado} />
            </div>
          );
        })()}
      </div>
      {/* as bordas escurecem: o olho fica no meio */}
      {!papel && <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, ${alpha("#000000", 0.5)} 100%)`, pointerEvents: "none" }} />}
    </AbsoluteFill>
  );
};
