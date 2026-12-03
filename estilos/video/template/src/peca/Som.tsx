import { Audio, getRemotionEnvironment, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "../sfx";
import { FPS } from "../theme";
import { enderecoDe, useEnderecoFixo, useLinha } from "./contexto";
import { ARQUIVO_DO_BIPE, musicaEm, suave, VOLUME_DO_BIPE } from "./linha";
import type { Midia, Musica } from "./tipos";

/* O som que não é o da gravação: as músicas, cada uma no trecho dela (entra em 1 s, sai em 1,5 s, no
   volume dela; o arquivo recomeça quando acaba), e os efeitos, cada um no segundo dele.

   A MESMA música em blocos seguidos (um acaba onde o outro começa, a mesma mídia) é uma música só que muda
   de volume: não há silêncio na emenda, o volume desliza de um para o outro em `DESLIZE` s, e o arquivo
   continua de onde estava (quando o bloco seguinte não diz o `inicio` dele). É como a música sobe na virada
   de um documentário e no fechamento (o antigo `doc/Filme.tsx` fazia ×1,25 e ×1,35 numa curva). */

const F = (s: number) => Math.round(s * FPS);
/** Quanto o volume leva para ir de um bloco ao seguinte da mesma música (s). */
export const DESLIZE = 0.8;
/** Dois blocos são seguidos quando um acaba a menos disto de onde o outro começa (s). */
const COLADO = 0.05;

type MusicaNaLinha = Musica & { volume: number; inicio: number };

/** O bloco da mesma música que acaba onde `m` começa, e o que começa onde `m` acaba. */
export const vizinhasDe = (m: MusicaNaLinha, todas: readonly MusicaNaLinha[]) => ({
  antes: todas.find(o => o.id !== m.id && o.midia === m.midia && Math.abs(o.ate - m.em) <= COLADO),
  depois: todas.find(o => o.id !== m.id && o.midia === m.midia && Math.abs(o.em - m.ate) <= COLADO),
});

/** O volume de um bloco de música em `t`, de 0 a 1 do arquivo: a rampa de entrada e de saída só nas pontas
    que não emendam com outro bloco da mesma música; na emenda, o volume desliza do bloco anterior para este. */
export const volumeDaMusicaEm = (m: MusicaNaLinha, todas: readonly MusicaNaLinha[], t: number) => {
  const { antes, depois } = vizinhasDe(m, todas);
  // (na emenda só um dos dois toca: o quadro do `ate` é do bloco seguinte)
  if (t < m.em || (depois ? t >= depois.em : t > m.ate)) return 0;
  if (!antes && !depois) return (musicaEm(m, t) * m.volume) / 100;
  const entra = antes ? 1 : suave((t - m.em) / 1);
  const sai = depois ? 1 : suave((m.ate - t) / 1.5);
  const nivel = antes ? antes.volume + (m.volume - antes.volume) * suave((t - m.em) / DESLIZE) : m.volume;
  return (Math.min(entra, sai) * nivel) / 100;
};

/** De que segundo do arquivo um bloco toca no `em` dele: o `inicio` dele; sem dizer, num bloco que emenda
    com o anterior da mesma música, de onde o anterior parou. */
export const inicioDaMusica = (m: MusicaNaLinha, todas: readonly MusicaNaLinha[], fundo = 0): number => {
  if (m.inicio > 0 || fundo > 50) return m.inicio;
  const { antes } = vizinhasDe(m, todas);
  return antes ? inicioDaMusica(antes, todas, fundo + 1) + (m.em - antes.em) : m.inicio;
};

export const Musicas: React.FC = () => {
  const linha = useLinha()!;
  const t = useCurrentFrame() / FPS;
  return (
    <>
      {linha.musicas.map(m => {
        const midia = linha.midias[m.midia];
        if (!enderecoDe(midia)) return null;
        // o arquivo anda desde antes do `em` (mudo), para no `em` estar no segundo `inicio` dele
        return (
          <Sequence key={m.id} from={F(m.em) - F(inicioDaMusica(m, linha.musicas))} layout="none" name={`música · ${m.midia}`}>
            <AudioDaMusica midia={midia} volume={volumeDaMusicaEm(m, linha.musicas, t)} />
          </Sequence>
        );
      })}
    </>
  );
};

/** (2026-11-19) O áudio de uma música no endereço com que ele montou (`useEnderecoFixo`). */
const AudioDaMusica: React.FC<{ midia: Midia; volume: number }> = ({ midia, volume }) => {
  const src = useEnderecoFixo(midia);
  return src ? <Audio src={src} loop volume={volume} /> : null;
};

/** O mesmo `master` do kit: um efeito-arquivo soa no nível dos outros. */
const MASTER_DOS_EFEITOS = 0.9;

/** (2026-11-20) O áudio de um efeito-arquivo no endereço com que ele montou, como o da música. */
const AudioDoEfeito: React.FC<{ midia: Midia; volume: number }> = ({ midia, volume }) => {
  const src = useEnderecoFixo(midia);
  return src ? <Audio src={src} volume={volume} /> : null;
};

/* Os efeitos: os do kit pelo `Sfx`; um som de banco (`midia`, 2026-11-18) inteiro, no ganho que o leva ao nível do
   kit (`somDoArquivo`), começando `lead` antes do segundo dele, como um som do kit. Sem o link do arquivo, o som do
   kit toca no lugar. */
export const Efeitos: React.FC = () => {
  const linha = useLinha()!;
  const { fps } = useVideoConfig();
  const arquivos = linha.efeitos.map(e => (e.midia && enderecoDe(linha.midias[e.midia]) ? linha.midias[e.midia] : undefined));
  const doKit = linha.efeitos.filter((_, i) => !arquivos[i]);
  return (
    <>
      <Sfx events={doKit} master={MASTER_DOS_EFEITOS} />
      {linha.efeitos.map((e, i) => {
        const midia = arquivos[i];
        if (!midia) return null;
        return (
          <Sequence key={`arquivo-${i}`} from={Math.max(0, Math.round((e.t - (e.lead ?? 0)) * fps))} layout="none" name={`efeito · ${e.midia} · ${e.on ?? ""}`}>
            <AudioDoEfeito midia={midia} volume={(e.gain ?? 1) * MASTER_DOS_EFEITOS} />
          </Sequence>
        );
      })}
    </>
  );
};

/* (2026-11-29, CONTRATO_PEDIDOS 134) O tom de cada bipe de TV, do primeiro quadro calado ao último (`BipeNaLinha`):
   1 kHz no pico do `BIPE`, de borda seca, o arquivo em laço (um bipe mais longo que ele continua). A fala some nos
   mesmos quadros (Gravacao.tsx, `volumeDe`). Montado com o som da gravação (`Gravacao`): é o que toca no lugar dela.
   No player cada um é montado 1 s antes, como os sons dos trechos (`Sons`): montado no quadro em que entra, o arquivo
   ainda carregava e o player parava a imagem. */
export const Bipes: React.FC = () => {
  const linha = useLinha()!;
  const noVideo = getRemotionEnvironment().isPlayer;
  if (!linha.bipes.length) return null;
  const src = staticFile(ARQUIVO_DO_BIPE);
  return (
    <>
      {linha.bipes.map(b => {
        const montar = noVideo ? { premountFor: FPS, style: { pointerEvents: "none" as const } } : { layout: "none" as const };
        return (
          <Sequence key={b.id} from={b.f0} durationInFrames={b.f1 - b.f0} {...montar} name={`bipe · ${b.id}`}>
            <Audio src={src} loop volume={VOLUME_DO_BIPE} pauseWhenBuffering />
          </Sequence>
        );
      })}
    </>
  );
};
