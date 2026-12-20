// (2026-11-29) antes de tudo: a identidade sem "Safari" (sem_safari.ts), lida pelo Remotion só ao tocar
import "./sem_safari";
import { Player, type PlayerRef } from "@remotion/player";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Grade, type PedidoDaGrade } from "./grade";
import { guardarArquivo } from "./peca/arquivos";
import { enderecoDe } from "./peca/contexto";
import { EVENTO_DA_FALHA } from "./peca/falhas";
import { linhaDe } from "./peca/linha";
import { Peca, type Props } from "./peca/Peca";
import type { Caixa, CaixaDePedaco, Documento } from "./peca/tipos";
import { TELAS } from "./telas";
import { FPS } from "./theme";

/* O player do editor: esta página (player.html, montada por scripts/player_build.mjs da estação) fica
   num <iframe allow="autoplay"> do editor e toca a MESMA composição que o render desenha, com o mesmo
   documento. Fala com o editor só por postMessage, sempre com { canal: "tikeditor" }:

     editor → player   { t: "projeto", peca, midias, pecas }   a cada mudança (aceita também `marca` e `faces`:
                       o arquivo de cada família do catálogo que um slide por cima usa, pelo endereço inteiro)
                       { t: "tempo", s }   { t: "tocar" }   { t: "pausar" }   { t: "volume", v }  (v: 0 a 100)
                       { t: "pedacos", cartao }   (peças: o cartão escolhido no editor, ou null)
                       { t: "arquivo", midia, arquivo }   (2026-11-19: o arquivo de uma mídia, baixado inteiro pela página)
     player → editor   { t: "pronto", pedacos: 1, cores: 1, arquivos: 1, espera: 1, sombra: 1, forma: 1, fica: 1, descida: 1, aparencia: 1, grade: 1 }   { t: "tempo", s } (tocando, a cada quadro)   { t: "fim" }
                       { t: "geometria", itens: [{ id, x, y, l, a }] }   { t: "erro", texto }
                       { t: "midia_falhou", src }   (2026-11-18: um arquivo do documento falhou ao carregar, um link
                       vencido talvez; o editor relê o projeto e manda links novos. Um editor de antes ignora)
                       { t: "espera", ativa }   (2026-11-19: o player parou esperando um arquivo chegar, `waiting` do
                       Remotion, ou voltou, `resume`; tocando ou parado. O editor mostra o carregando no palco)

   `geometria`: a caixa PARADA (sem a animação de entrada) de cada cartão e sobreposta que está na tela,
   em % do quadro: x, y = o centro, l = a largura, a = a altura. Sai quando muda (o documento, o tempo).
   (peças, 2026-11-15) `pronto` diz `pedacos: 1`: este player mede as peças de um cartão (um pacote de antes não
   diz, e o editor mostra o cartão como sempre). Com o player PARADO e um `cartao` pedido, o mesmo `geometria` leva
   também cada peça dele montada no quadro: { id: "<cartão>:<caminho>", x, y, l, a, k, apagado? } (peca/Peca.tsx,
   `medirPedacos`): a caixa como está desenhada agora, em % do quadro; `k` = px do quadro por px do PAI da peça
   (o editor faz dx = Δ px do quadro / k); `apagado: 1` = a peça tirada (um ponto). Tocando, nada de peça.
   (cores, 2026-11-18) `cores: 1`: este player desenha a cor, o fundo e a fonte de uma peça (`Pedaco.cor`, `fundo`,
   `fonte`); um pacote de antes não diz, e o editor não oferece "Cor" nem "Fonte" num vídeo que toca nele.
   (sombra, 2026-11-20) `sombra: 1`: este player desenha a sombra de um texto (`Pedaco.sombra`, "nenhuma" tira a da
   tela); um pacote de antes não diz, e o editor não oferece "Sombra" num vídeo que toca nele.
   (forma, 2026-12-02) `forma: 1`: este player corta em círculo a imagem de uma peça (`Pedaco.forma`); um pacote de
   antes não diz, e o editor não oferece "Forma" numa peça de um vídeo que toca nele.
   (legenda, 2026-12-09) `fica: 1`: neste player a legenda com `fixa: true` fica onde o documento diz, mesmo com um
   cartão na faixa dela; um pacote de antes não diz, e o editor arrasta a legenda dele como sempre (sem escrever a marca).
   (descida, 2026-12-11, CONTRATO_PEDIDOS 165) `descida: 1`: este player faz a música entrar em `entraDur` e sair em
   `saiDur` de cada bloco (0 = corte seco; `peca/descida_da_musica.ts`); um pacote de antes não diz, toca sempre 1 s e
   1,5 s, e o editor não oferece "Entrada"/"Saída" nem as alças de uma música de um vídeo que toca nele.
   (aparência, 2026-12-20, CONTRATO_PEDIDOS 192) `aparencia: 1`: este player desenha o visual que a pessoa escolheu para os
   cartões (`PecaVideo.aparencia`, `Cartao.aparencia`; telas/aparencia.ts); um pacote de antes não diz, e o editor mostra
   a escolha desligada, com o motivo, num vídeo que toca nele.
   (grade, 2026-12-20, CONTRATO_PEDIDOS 192) `grade: 1`: esta página também desenha a grade de exemplos do visual
   (grade.tsx): { t: "grade", peca, midias, pecas, marca, faces, quadro: { midia, trecho }, celulas: [...], anda }, e responde
   { t: "grade_pronta" } quando a 1ª foto está desenhada. Uma página assim não toca o vídeo: o painel abre outra só para ela.
   (carregando, 2026-11-19, dono: "sempre que o projeto abrir, tem que já carregar tudo daquele projeto") `arquivos: 1`:
   este player toca um vídeo ou áudio do arquivo que a página baixou inteiro (peca/arquivos.ts; um elemento que já está
   montado continua no link com que montou); `espera: 1`: este player diz quando para esperando um arquivo. As imagens
   do documento ele mesmo pede assim que o projeto chega (`aquecer`), para um cartão nunca entrar sem a foto. */

const CANAL = "tikeditor";

type Saida = { t: "pronto"; pedacos: 1; cores: 1; arquivos: 1; espera: 1; sombra: 1; forma: 1; fica: 1; descida: 1; aparencia: 1; grade: 1 } | { t: "grade_pronta" } | { t: "espera"; ativa: boolean } | { t: "tempo"; s: number } | { t: "fim" } | { t: "geometria"; itens: (Caixa | CaixaDePedaco)[] } | { t: "erro"; texto: string } | { t: "midia_falhou"; src: string };

/** Para o editor (a página de fora). Aberta sozinha (um teste, alguém olhando), as mensagens ficam em
    window.__tikeditor, sem voltar para ela mesma. */
const enviar = (m: Saida) => {
  const msg = { canal: CANAL, ...m };
  if (window.parent !== window) window.parent.postMessage(msg, "*");
  else ((window as unknown as { __tikeditor: unknown[] }).__tikeditor ??= []).push(msg);
};

/** (2026-11-19) As imagens do documento pedidas assim que ele chega: a página guarda cada uma, e a <Img> de um cartão
    que entra depois a acha pronta (nunca uma foto que aparece no meio da entrada). Um link novo é outra imagem. */
const aquecidas = new Map<string, HTMLImageElement>();
const MAX_AQUECIDAS = 400;
function aquecer(midias: Documento["midias"] | undefined) {
  for (const midia of Object.values(midias ?? {})) {
    if (midia?.tipo !== "imagem") continue;
    const src = enderecoDe(midia);
    if (!src || aquecidas.has(src)) continue;
    if (aquecidas.size >= MAX_AQUECIDAS) aquecidas.delete(aquecidas.keys().next().value!);
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    aquecidas.set(src, img);
  }
}

const App: React.FC = () => {
  const [doc, setDoc] = useState<Documento | null>(null);
  const [grade, setGrade] = useState<PedidoDaGrade | null>(null);
  const ref = useRef<PlayerRef>(null);
  /** o segundo pedido antes de o player existir, ou que ainda não coube na duração */
  const pedido = useRef<number | null>(null);
  const volume = useRef(1);
  // (peças) o cartão cujas peças o editor pede, e se o player está tocando (tocando, nenhuma peça é medida)
  const [pedacosDe, setPedacosDe] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const linha = useMemo(() => (doc ? linhaDe(doc, TELAS) : null), [doc]);
  const total = linha?.total ?? 1;
  const totalAgora = useRef(total);
  totalAgora.current = total;

  const pular = useCallback(() => {
    const p = ref.current;
    if (!p || pedido.current === null) return;
    p.seekTo(Math.min(totalAgora.current - 1, Math.max(0, Math.round(pedido.current * FPS))));
    pedido.current = null;
  }, []);

  // (2026-11-18) a file that failed (falhas.ts): the editor reads the project again for new links
  useEffect(() => {
    const falhou = (e: Event) => {
      const src = (e as CustomEvent<unknown>).detail;
      if (typeof src === "string") enviar({ t: "midia_falhou", src });
    };
    window.addEventListener(EVENTO_DA_FALHA, falhou);
    return () => window.removeEventListener(EVENTO_DA_FALHA, falhou);
  }, []);

  useEffect(() => {
    const ouvir = (ev: MessageEvent) => {
      const m = ev.data;
      if (!m || typeof m !== "object" || m.canal !== CANAL) return;
      const p = ref.current;
      if (m.t === "projeto") {
        aquecer(m.midias);
        setDoc({ peca: m.peca, midias: m.midias, pecas: m.pecas, marca: m.marca, faces: m.faces });
      } else if (m.t === "grade") {
        setGrade({ peca: m.peca, midias: m.midias, pecas: m.pecas, marca: m.marca, faces: m.faces, quadro: m.quadro, celulas: Array.isArray(m.celulas) ? m.celulas : [], anda: m.anda !== false });
      } else if (m.t === "arquivo") {
        if (typeof m.midia === "string" && m.midia && m.arquivo instanceof Blob) guardarArquivo(m.midia, m.arquivo);
      }
      else if (m.t === "pedacos") setPedacosDe(typeof m.cartao === "string" && m.cartao ? m.cartao : null);
      else if (m.t === "tempo" && Number.isFinite(m.s)) {
        pedido.current = m.s;
        pular();
      } else if (m.t === "tocar") p?.play();
      else if (m.t === "pausar") p?.pause();
      else if (m.t === "volume" && Number.isFinite(m.v)) {
        volume.current = Math.min(1, Math.max(0, m.v / 100));
        p?.setVolume(volume.current);
      }
    };
    window.addEventListener("message", ouvir);
    enviar({ t: "pronto", pedacos: 1, cores: 1, arquivos: 1, espera: 1, sombra: 1, forma: 1, fica: 1, descida: 1, aparencia: 1, grade: 1 });
    return () => window.removeEventListener("message", ouvir);
  }, [pular]);

  // o player só existe com um documento: os eventos dele, o volume e o segundo que já tinham pedido
  const montado = doc !== null;
  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const quadro = (e: { detail: { frame: number } }) => {
      if (p.isPlaying()) enviar({ t: "tempo", s: e.detail.frame / FPS });
    };
    const fim = () => {
      setTocando(false);
      enviar({ t: "fim" });
    };
    const erro = (e: { detail: { error: Error } }) => enviar({ t: "erro", texto: String(e.detail.error?.message ?? e.detail.error) });
    const toca = () => setTocando(true);
    const para = () => setTocando(false);
    // (2026-11-19) um arquivo que não chegou a tempo: o Remotion para o relógio (`pauseWhenBuffering`) e avisa
    const espera = () => enviar({ t: "espera", ativa: true });
    const volta = () => enviar({ t: "espera", ativa: false });
    p.addEventListener("frameupdate", quadro);
    p.addEventListener("ended", fim);
    p.addEventListener("error", erro);
    p.addEventListener("play", toca);
    p.addEventListener("pause", para);
    p.addEventListener("waiting", espera);
    p.addEventListener("resume", volta);
    p.setVolume(volume.current);
    pular();
    return () => {
      p.removeEventListener("frameupdate", quadro);
      p.removeEventListener("ended", fim);
      p.removeEventListener("error", erro);
      p.removeEventListener("play", toca);
      p.removeEventListener("pause", para);
      p.removeEventListener("waiting", espera);
      p.removeEventListener("resume", volta);
      // o player sai (outro documento, a página fechando): nada mais espera nele
      enviar({ t: "espera", ativa: false });
    };
  }, [montado, pular]);

  // o documento mudou: o que há de errado nele vai para o editor (o player desenha o que dá)
  useEffect(() => {
    if (linha?.erros.length) enviar({ t: "erro", texto: linha.erros.join("\n") });
    pular();
  }, [linha, pular]);

  const aoMedir = useCallback((itens: (Caixa | CaixaDePedaco)[]) => enviar({ t: "geometria", itens }), []);
  const aoErrar = useCallback((texto: string) => enviar({ t: "erro", texto }), []);
  // (peças) só parado: tocando, `pedacosDe` é null e nenhuma peça é medida
  const medirPedacosDe = tocando ? null : pedacosDe;
  const props = useMemo<Props>(() => ({ ...doc, aoMedir, aoErrar, pedacosDe: medirPedacosDe }), [doc, aoMedir, aoErrar, medirPedacosDe]);

  const gradePronta = useCallback(() => enviar({ t: "grade_pronta" }), []);
  if (grade) return <Grade pedido={grade} aoPronta={gradePronta} />;
  if (!doc || !linha) return null;
  return (
    <Player
      ref={ref}
      component={Peca as React.FC<Record<string, unknown>>}
      inputProps={props as Record<string, unknown>}
      durationInFrames={total}
      fps={FPS}
      compositionWidth={linha.layout.width}
      compositionHeight={linha.layout.height}
      style={{ width: "100%", height: "100%" }}
      controls={false}
      clickToPlay={false}
      doubleClickToFullscreen={false}
      spaceKeyToPlayOrPause={false}
      moveToBeginningWhenEnded={false}
      numberOfSharedAudioTags={0}
      /* (2026-11-22, vlog Maceió do Cliente A: o palco borrado e o relógio parado para sempre) Sem isto o Remotion
         desliga o AudioContext a cada espera (`suspend`) e religa no play (`resume`). Um `suspend` que chega depois de
         o áudio começar e antes de a página ver o `resume` resolvido (a página ocupada: um projeto grande, um
         computador mais fraco) deixa o contexto "running" com o relógio parado, no Chrome e no Edge; o Remotion espera
         esse relógio andar antes de andar um quadro (`waitUntilActuallyResumed`, sem prazo fora do autoplay), e o
         vídeo nunca mais anda. Com o contexto sempre vivo, a espera e a pausa só zeram o volume dele: nenhum
         `suspend` no meio de um `resume`. */
      _experimentalKeepAudioContextAlive
      errorFallback={({ error }) => {
        queueMicrotask(() => enviar({ t: "erro", texto: error.message }));
        return <div style={{ color: "#f4f2f7", font: "16px system-ui", padding: 24, textAlign: "center" }}>Não deu para montar o vídeo: {error.message}</div>;
      }}
      acknowledgeRemotionLicense
    />
  );
};

createRoot(document.getElementById("root")!).render(<App />);
