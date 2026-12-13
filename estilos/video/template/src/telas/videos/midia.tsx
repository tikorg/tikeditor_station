import { Freeze, Img, Loop, Sequence, useCurrentFrame } from "remotion";
import { F } from "../../take";
import { alpha, c, mix } from "../../theme";
import { useEnderecoFixo, useLinha } from "../../peca/contexto";
import { VideoDaMidia } from "../../peca/cor";

/* A MÍDIA DE UM CARTÃO (dynamic edit, 2026-12-07): o que vai dentro de um cartão das telas de vitrine (`videos`, `canal`,
   `comparar`, `celular`, e a frente de uma `cartas`). Um vídeo do cliente toca sem som, desde `inicio` (segundos do arquivo), e volta ao começo
   quando acaba antes do cartão (o fim nunca congela); uma imagem chega devagar (1 → 1,06); sem mídia, o degradê da
   marca. `parado`: o vídeo fica num quadro só (os cartões do fundo de um carrossel: o player do editor toca no
   máximo 4 de uma vez). No render o vídeo é um <img> por quadro (OffthreadVideo): o caminho rápido do Baixar segue. */

export type MidiaProps = {
  /** o id da mídia (vídeo ou imagem) no documento */
  midia?: string;
  /** de quando a quando ela está no cartão (segundos do vídeo) */
  de: number;
  ate: number;
  /** o segundo do arquivo em que começa (padrão 0) */
  inicio?: number;
  parado?: boolean;
  /** qual degradê da marca, quando não há mídia */
  n?: number;
  /** um filtro por cima (o rascunho de linha) */
  filtro?: string;
  /** este trecho vai até o fim do cartão (padrão): o vídeo segue tocando durante a passagem de saída, que acontece
   *  DEPOIS do `ate` (até 0,8 s), em vez de o cartão sair vazio. Só o último trecho de uma fila de clipes. */
  cauda?: boolean;
};

/** a maior passagem de saída (lugares.json "passagem": forma e luz, 0,8 s) e uma folga */
const CAUDA_S = 1;

const COBRE: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", maxWidth: "none" };

export const DegradeDaMarca: React.FC<{ n?: number; filtro?: string }> = ({ n = 0, filtro }) => {
  const a = n % 2 ? mix(c.accent, c.second, 0.6) : c.accent;
  const claro = mix(a, "#ffffff", 0.28 + 0.1 * (n % 3));
  const fundo = mix(a, "#101018", 0.5 + 0.08 * (n % 3));
  return <div style={{ ...COBRE, filter: filtro, background: `radial-gradient(90% 60% at ${20 + 25 * (n % 3)}% 12%, ${alpha("#ffffff", 0.4)}, transparent 60%), radial-gradient(80% 70% at ${85 - 20 * (n % 3)}% 100%, ${alpha("#000000", 0.35)}, transparent 62%), linear-gradient(160deg, ${claro}, ${a} 46%, ${fundo})` }} />;
};

export const MidiaDoCartao: React.FC<MidiaProps> = ({ midia, de, ate, inicio = 0, parado, n = 0, filtro, cauda = true }) => {
  const frame = useCurrentFrame();
  const linha = useLinha();
  const m = midia ? linha?.midias[midia] : undefined;
  const src = useEnderecoFixo(m);
  const de0 = F(de);
  const dura = Math.max(1, F(ate) - de0) + (cauda ? F(CAUDA_S) : 0);
  if (!m || !src || (m.tipo !== "video" && m.tipo !== "imagem")) return <DegradeDaMarca n={n} filtro={filtro} />;
  if (m.tipo === "imagem") {
    // a imagem nunca fica parada: chega devagar enquanto está no cartão
    const p = Math.max(0, Math.min(1, (frame - de0) / dura));
    return <Img src={src} style={{ ...COBRE, filter: filtro, transform: `scale(${(1 + 0.06 * p).toFixed(4)})` }} />;
  }
  const ini = Math.max(0, inicio);
  const video = <VideoDaMidia midia={m} src={src} muted trimBefore={F(ini)} pauseWhenBuffering style={{ ...COBRE, filter: filtro }} />;
  // quanto o arquivo tem depois do `inicio`: menos que o tempo do cartão, ele volta ao começo
  const resta = typeof m.duracao === "number" && m.duracao > ini ? F(m.duracao - ini) : null;
  const corpo = parado ? <Freeze frame={0}>{video}</Freeze> : resta !== null && resta > 1 && resta < dura ? <Loop durationInFrames={resta} layout="none">{video}</Loop> : video;
  return (
    <Sequence from={de0} durationInFrames={dura} premountFor={12}>
      {corpo}
    </Sequence>
  );
};

/** O filtro do rascunho: a mídia vira traço preto em papel branco. Bordas pelo laplaciano da imagem
    em cinza, invertidas e com contraste: o plano fica branco, a borda fica preta. Um <svg> por tela que usa. */
export const RASCUNHO = "tik-rascunho-de-linha";
export const FiltroDoRascunho: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
    <defs>
      <filter id={RASCUNHO} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="saturate" values="0" result="cinza" />
        <feConvolveMatrix in="cinza" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="borda" />
        <feComponentTransfer in="borda">
          <feFuncR type="linear" slope="-7" intercept="1" />
          <feFuncG type="linear" slope="-7" intercept="1" />
          <feFuncB type="linear" slope="-7" intercept="1" />
        </feComponentTransfer>
      </filter>
    </defs>
  </svg>
);

/** O chão escuro das cenas da vitrine é o da casa (`telas/escuro.tsx`, o mesmo das telas de foto e da `tomada`): a cor
    da marca quase preta e uma luz larga e fraca do alto que respira (`vida` em segundos desde a entrada). Um só, para
    que duas cenas escuras lado a lado sejam o mesmo chão. */
export { chaoEscuro } from "../escuro";
