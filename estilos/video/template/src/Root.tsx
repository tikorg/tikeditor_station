import { Composition } from "remotion";
import { metadados, Peca } from "./peca/Peca";
import type { PecaProps } from "./peca/tipos";
import { Previa, type PreviaProps } from "./telas/Previa";
import { FORMATOS, FPS } from "./theme";
import "./styles.css";

/* Este projeto desenha UM documento que chega de fora: `{ peca, midias, pecas }`, o projeto editável do
   pedido (o contrato do editor). O agente escreve esse documento com a ferramenta `projeto`; o player do
   cliente e o "Baixar" mandam o mesmo para cá. Nada é lido de um arquivo do projeto: não há roteiro.

   - `Peca`: o documento nas props (o tamanho e a duração saem dele: `metadados`). Quem pede diz se é
     estrito: o render e os quadros de conferência dizem que sim (um documento que não dá para desenhar
     inteiro é um erro com o motivo); o player não (desenha o que dá e avisa).
   - `Previa`: só para node telas.mjs (a prévia de cada tela da biblioteca). */

// sem documento nenhum: o quadro que diz que falta o projeto (nunca um vídeo vazio)
const semDocumento: PecaProps = { estrito: false };
const previa: PreviaProps = { tela: "lista", exemplo: {} };
const C = Composition as unknown as React.FC<Record<string, unknown>>;

export const RemotionRoot: React.FC = () => (
  <>
    <C id="Peca" component={Peca} defaultProps={semDocumento} calculateMetadata={metadados} durationInFrames={1} fps={FPS} width={FORMATOS.youtube.width} height={FORMATOS.youtube.height} />
    <Composition id="Previa" component={Previa} defaultProps={previa} durationInFrames={FPS * 12} fps={FPS} width={1920} height={1080} />
  </>
);
