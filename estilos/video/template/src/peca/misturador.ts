import { getRemotionEnvironment } from "remotion";

/*
 * (2026-12-28, dono, no iPhone: "o volume das músicas e efeitos é sempre no 100% e nunca ajusta") No iOS o `volume` de
 * um <audio> ou <video> é só leitura: a página escreve 0,2 e ele volta a 1. A prévia tocava a música, os efeitos e a voz
 * todos no máximo, e o volume do bloco não mudava nada (o arquivo do Baixar sempre saiu certo). Ali o som passa pelo
 * misturador da página (Web Audio, o `useWebAudioApi` do Remotion), onde o ganho vale. Só ali: quem aceita o `volume`
 * segue como sempre, e o render (Chrome) nunca passa por aqui.
 *
 * O misturador só lê um arquivo pedido com CORS (sem ele, sai silêncio): o balde e a rota do pacote respondem `*`.
 */

/* O iOS aceita a escrita na hora e a desfaz logo depois (medido no Safari 26.5: 0,5 no mesmo instante, 1 na tarefa
   seguinte): quem pergunta em seguida da escrita ouve que o volume vale. O elemento é escrito quando a página abre e
   lido quando o projeto chega. */
const sonda = typeof document === "undefined" ? null : document.createElement("audio");
if (sonda) sonda.volume = 0.5;

let sessaoDita = false;

/** Este navegador ignora o `volume` de um elemento de som (o iPhone e o iPad). */
export const volumeFixo = (): boolean => {
  if (!sonda || sonda.volume === 0.5 || !getRemotionEnvironment().isPlayer) return false;
  // o misturador obedece à chave de silencioso do iPhone, o <audio> não: a página se diz um player (iOS 17+)
  const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!sessaoDita && sessao) {
    sessaoDita = true;
    try {
      sessao.type = "playback";
    } catch {
      // um navegador que não deixa: o som segue a chave, como em qualquer página
    }
  }
  return true;
};

const PELO_MISTURADOR = { useWebAudioApi: true, crossOrigin: "anonymous" } as const;
const COMO_SEMPRE = {} as const;

/** O que um <Audio> ou <OffthreadVideo> com som leva a mais para o volume dele valer neste navegador. Um trecho com a
    velocidade mudada fica de fora: o Safari erra o som de um elemento acelerado que passa pelo misturador. */
export const noMisturador = (velocidade = 1): { useWebAudioApi?: true; crossOrigin?: "anonymous" } =>
  velocidade === 1 && volumeFixo() ? PELO_MISTURADOR : COMO_SEMPRE;
