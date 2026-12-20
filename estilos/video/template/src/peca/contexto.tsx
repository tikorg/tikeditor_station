import { createContext, useContext, useRef } from "react";
import { getRemotionEnvironment, Internals, staticFile, useCurrentFrame } from "remotion";
import { FPS } from "../theme";
import { arquivoDe } from "./arquivos";
import type { Linha } from "./linha";
import type { SlideFace } from "./slide_desenho";
import type { Midia, Passagem, PedacoDoCartao } from "./tipos";

/* O que os componentes leem do documento que está sendo desenhado. Fora de um documento (a prévia de
   uma tela, node telas.mjs) tudo isto é null e cada tela se desenha como sempre. */

export const LinhaCtx = createContext<Linha | null>(null);
/** A marca da conta que veio no documento (nome, cores, logo, fonte), ou null: um slide por cima lê daqui. */
export const MarcaCtx = createContext<{ nome?: string; cores?: string[]; logo?: string | null; fonte?: string | null } | null>(null);
/** As faces das famílias do catálogo que vieram no documento (o player do editor), ou null: um slide por
    cima declara as `@font-face` delas (slide_desenho.ts). */
export const FacesCtx = createContext<readonly SlideFace[] | null>(null);
/** A linha do tempo do documento, ou null fora de um. */
export const useLinha = () => useContext(LinhaCtx);

/** O cartão em que uma tela está sendo desenhada: o id (a caixa dele vai para o editor) e, quando o
    documento diz, onde fica, de que tamanho, como entra e como sai. */
export type Bloco = { id: string; x?: number; y?: number; tamanho?: number; entra?: Passagem; sai?: Passagem; entraDur?: number; saiDur?: number; entraForca?: number; em?: number; pedacos?: Record<string, PedacoDoCartao>; finalQuadros?: { pasta: string; quadros: number };
  /** (CONTRATO_PEDIDOS 192) quem faz a chegada é a camada em volta do cartão (peca/Chega.tsx): a entrada da própria tela fica de fora */
  chega?: true };
export const BlocoCtx = createContext<Bloco | null>(null);
export const useBloco = () => useContext(BlocoCtx);

const absoluta = (url: string) => /^([a-z][a-z0-9+.-]*:|\/)/i.test(url);

/** O endereço de uma mídia na rede: no player a cópia leve (`previa`) quando existe, no render o arquivo.
    Um endereço sem "http…" é um arquivo de public/ do projeto. */
const enderecoDaRede = (midia: Pick<Midia, "url" | "previa"> | undefined) => {
  if (!midia) return undefined;
  const url = getRemotionEnvironment().isPlayer ? (midia.previa ?? midia.url) : (midia.url ?? midia.previa);
  return typeof url === "string" && url ? (absoluta(url) ? url : staticFile(url)) : undefined;
};

/** O endereço de uma mídia: no player, o arquivo que a página do editor já baixou inteiro (arquivos.ts)
    quando ela já entregou; senão o da rede (`enderecoDaRede`). */
export const enderecoDe = (midia: Pick<Midia, "url" | "previa"> & { id?: string } | undefined) => {
  if (!midia) return undefined;
  return (getRemotionEnvironment().isPlayer ? arquivoDe(midia.id) : undefined) ?? enderecoDaRede(midia);
};

/** (2026-11-19) O endereço com que um elemento de vídeo ou de áudio MONTA, mantido enquanto ele fica montado:
    o arquivo que a página entrega enquanto ele toca só vale para o próximo elemento dessa mídia, nunca para
    este (um `src` novo carrega o elemento de novo: um pulo na imagem e no som). Um link novo da rede (a
    página releu o projeto depois de uma falha) vale na hora, e aí o arquivo entregue, se houver. */
export const useEnderecoFixo = (midia: (Pick<Midia, "url" | "previa"> & { id?: string }) | undefined) => {
  const agora = enderecoDe(midia);
  const chave = `${midia?.id ?? ""}\n${enderecoDaRede(midia) ?? ""}`;
  const fixo = useRef<{ chave: string; src: string | undefined } | null>(null);
  if (fixo.current === null || fixo.current.chave !== chave) fixo.current = { chave, src: agora };
  return fixo.current.src;
};

/** Um arquivo citado num campo de uma tela (a imagem de um QR): o id de uma mídia do documento, ou um
    caminho em public/ do projeto. */
export const useArquivo = () => {
  const linha = useLinha();
  return (ref: string) => enderecoDe(linha?.midias[ref]) ?? (absoluta(ref) ? ref : staticFile(ref));
};

/** Este pedaço está montado antes da hora (o player prepara um vídeo 1 s antes): ainda não está na tela. */
export const usePremontando = () => !!useContext(Internals.SequenceContext)?.premounting;

/** Os atributos da caixa de um cartão ou de uma sobreposta: quem mede (peca/Peca.tsx) lê o tamanho
    parado dela, sem a animação de entrada. `centro` quando o documento diz onde ela fica. */
// (ponto 3, 2026-11-25) o `TelaCheia` do kit do cartão da marca põe esta caixa: o que ela escreve é promessa do kit
// (os cartões da marca guardados dependem dela no editor): só acrescentar.
export const marcaDaCaixa = (id: string | undefined, escala = 1, centro?: { x: number; y: number }) =>
  id ? { "data-bloco": id, "data-escala": String(escala), ...(centro ? { "data-centro": `${centro.x},${centro.y}` } : {}) } : {};

/* Um item levado de uma tela cheia para outra numa viagem (linha.ts, `Leva`): o que cada tela faz.
   A tela de ORIGEM põe `{...leva.item("mensagens.7")?.marca}` no elemento do item e, enquanto ele está
   `fora` (do começo da viagem até a tela de destino sair), deixa-o no lugar sem aparecer (`style` de `fora`).
   A tela de DESTINO põe `{...leva.alvo("horarios.1")?.marca}` no elemento em que o item pousa: desenhado
   desde o começo da viagem, escondido enquanto `voando` (quem aparece é a caixa de peca/Levados.tsx), e de
   `pousa` (o quadro do pouso) em diante ele mesmo. Fora de um documento, ou sem `leva`, tudo é null.
   (K7) A origem pode ser uma IMAGEM por cima que enche o quadro (a foto que voa para a moldura): quem a
   marca é peca/PorCima.tsx, com `daSobre(id)`. `fora` como o de um item; `ate` é o quadro em que o voo
   acaba (a imagem fica na página, medível, até lá, mesmo depois do tempo dela). */
export const ESCONDIDO: React.CSSProperties = { visibility: "hidden", transform: "none" };
export const useLeva = () => {
  const linha = useLinha();
  const bloco = useBloco();
  const frame = useCurrentFrame();
  const F = (s: number) => Math.round(s * FPS);
  const levas = linha?.levas ?? [];
  return {
    // (`quadro`: o da PEÇA; uma imagem por cima é desenhada dentro de uma `Sequence`, com o relógio dela)
    daSobre: (id: string, quadro: number) => {
      const l = levas.find(x => x.deSobre && x.cartao === id);
      return l ? { marca: { "data-item": `${l.cartao}:${l.item}` }, fora: quadro >= F(l.em) && quadro < Math.max(F(l.volta), F(l.em) + F(l.dura)), ate: F(l.em) + F(l.dura) } : null;
    },
    item: (caminho: string) => {
      const l = bloco ? levas.find(x => x.cartao === bloco.id && x.item === caminho) : undefined;
      return l ? { marca: { "data-item": `${l.cartao}:${l.item}` }, fora: frame >= F(l.em) && frame < F(l.volta) } : null;
    },
    // (K8) as vezes em que ESTA tela foi deixada por outra tela cheia que levou um item dela e voltou:
    // { de: o quadro em que a viagem de ida acaba, ate: o quadro em que a outra sai }
    ausencias: () =>
      bloco ? levas.filter(x => !x.deSobre && x.cartao === bloco.id && x.volta > x.em).map(x => ({ de: F(x.em) + F(x.dura), ate: F(x.volta) })) : [],
    alvo: (caminho: string) => {
      const l = bloco ? levas.find(x => x.id === bloco.id && x.alvo === caminho) : undefined;
      // (o mesmo quadro em que a viagem da tela acaba: telas/lamina/cheia.tsx)
      return l ? { marca: { "data-item": `${l.id}:${l.alvo}` }, voando: frame < F(l.em) + F(l.dura), pousa: F(l.em) + F(l.dura) } : null;
    },
  };
};
