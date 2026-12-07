import { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, Freeze, getRemotionEnvironment, Img, Loop, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Shutter } from "../take";
import { ChaoDaMarca } from "../telas/lamina/cheia";
import { GradeDaFicha } from "../telas/vida_do_cartao";
import { c, FPS, mix, useLayout } from "../theme";
import { DESFOQUE, mascaraDasParadas, someDaFaixa } from "./camadas";
import { Escurecido } from "./Escurecer";
import { erroDoEscuro } from "./escuro";
import { CorDaGravacao, VideoDaMidia } from "./cor";
import { enderecoDe, useEnderecoFixo, useLinha } from "./contexto";
import { Bipes } from "./Som";
import { useFalhaDaMidia } from "./falhas";
import { cobre, FILTRO, RAMPA_DO_SOM, transformDaJanela, type Camera, type Linha, type TrechoNaLinha } from "./linha";
import type { Midia } from "./tipos";

/* A linha de trechos do documento, um depois do outro, cada um cortado e na velocidade dele aqui mesmo
   (nenhum arquivo é montado antes), com o som dele no volume dele. Um trecho é a imagem e o som de um
   vídeo; ou só o som (uma narração: o fundo da peça aparece, ou a `imagem` dela); ou uma imagem parada; ou nada (uma pausa: só
   o fundo). Por cima da imagem, a câmera (os zooms). Em pé no YouTube, ou num trecho `inteiro`: a imagem
   inteira, com ela mesma desfocada atrás. Uma sobreposta que enche o quadro e entra ou sai deslizando leva
   tudo isto junto; numa `viagem`, com borrão de movimento (só no render: o player desliza sem borrão).

   O SOM fica fora do que desliza (`Sons`): o borrão desenha a imagem várias vezes por quadro, e um som lá
   dentro some do render (medido em 2026-11-11: −91 dB durante a viagem). No render, o som de todo trecho
   sai daqui e a imagem vai muda; no player, o <video> de um trecho toca o próprio som (um elemento só por
   trecho, em sincronia) e daqui sai só a narração.

   O fundo da peça fica atrás de tudo: uma cor, uma mídia que cobre o quadro, ou nada (`transparente`: o
   quadro sai com alfa, para um GIF ou uma figurinha). */

/** O som de um trecho: no volume dele, com uma rampa de 2 quadros em cada borda (um corte seco estala). `f` é o
    quadro do trecho. (2026-11-29, CONTRATO_PEDIDOS 134) Num bipe de TV (`caladoNoQuadro`, no quadro da peça) ele é 0,
    de borda seca: o tom entra no mesmo quadro (Som.tsx, `Bipes`). O mesmo callback serve o render (`Sons`) e o
    <video> de cada trecho no player do editor (`Imagem`). */
const volumeDe = (t: TrechoNaLinha, volume: number, calado: Linha["caladoNoQuadro"]) => (f: number) =>
  calado(t.f0 + f) ? 0 : volume * Math.min(1, (f + 1) / (RAMPA_DO_SOM + 1), (t.n - f) / (RAMPA_DO_SOM + 1));

/** A imagem de um trecho desenhada no tamanho em que cobre a caixa dele, e a câmera movendo e crescendo
    sobre ela (presa às bordas dela: linha.ts). */
const Imagem: React.FC<{ t: TrechoNaLinha; midia: Midia; src: string; cam: Camera; dims: { W: number; H: number } | null; volume: number; seg?: number }> = ({ t, midia, src, cam, dims, volume, seg = 0 }) => {
  const calado = useLinha()!.caladoNoQuadro;
  const b = t.caixa;
  const W = midia.largura && midia.altura ? midia.largura : dims?.W;
  const H = midia.largura && midia.altura ? midia.altura : dims?.H;
  const c = W && H ? cobre(b, W, H, t.quadro?.foco) : null;
  const corte = { trimBefore: Math.round(t.de * FPS), playbackRate: t.velocidade, pauseWhenBuffering: true };
  const filtro = t.filtro ? FILTRO[t.filtro] : undefined;
  // maxWidth: o preflight do Tailwind limita toda imagem à largura da caixa (a gravação saía espremida)
  const lugar: React.CSSProperties = c
    ? { position: "absolute", left: c.dx, top: c.dy, width: c.dw, height: c.dh, maxWidth: "none", maxHeight: "none", objectFit: "fill" }
    : { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover" };
  const cheio: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };
  // uma imagem parada: o trecho de imagem, e a imagem sob uma narração
  const parada = midia.tipo === "imagem";
  // (2026-11-27, o TRAVERSE do Cliente A) o fundo desfocado pronto, feito uma vez pelo motor do render
  // (`container/render/desfoque.mjs`): o desfoque de 40 px desenhado aqui a cada quadro era metade do tempo de um
  // quadro de tela dividida (0,75 s contra 0,36 s sem o fundo). Só no render: o player desfoca como sempre.
  const desfocado = !parada && midia.desfocado && getRemotionEnvironment().isRendering ? staticFile(midia.desfocado) : undefined;
  // (2026-11-21, o dono: "ele usa o antigo em algumas e o novo em outras") a faixa da tela dividida sem imagem por
  // cima: a beira dela que encontra a parte livre (o fundo desfocado) some num degradê, sem linha reta. Com uma
  // imagem por cima nada muda (ela cobre a emenda e some sobre a gravação).
  const layout = useLayout();
  const some = someDaFaixa(t, layout);
  const mascara = some ? mascaraDasParadas(some) : undefined;
  // (2026-11-22) a janela: a imagem cobre a caixa, e a câmera move a CAIXA no quadro (o ponto mirado vai para o
  // meio, a janela fica de frente de perto e inclinada de longe); em volta, o fundo da peça. O canto e a sombra são
  // dela: crescem com ela. A inclinação gira em volta do meio da janela, com a perspectiva de quem olha de frente.
  if (t.janela) {
    const canto = Math.round(b.width * 0.016);
    const sombra = `0 ${Math.round(b.width * 0.035)}px ${Math.round(b.width * 0.08)}px rgba(20, 8, 40, .30), 0 0 0 1px rgba(20, 8, 40, .08)`;
    return (
      <div data-trecho={t.id} data-janela style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, transformOrigin: "0 0", transform: transformDaJanela(b, cam, t.janela, seg), borderRadius: canto, boxShadow: sombra, overflow: "hidden", filter: filtro, background: "#fff" }}>
        {parada ? <Img src={src} style={lugar} /> : <VideoDaMidia midia={midia} src={src} muted={volume <= 0} volume={volumeDe(t, volume, calado)} {...corte} style={lugar} />}
        {t.escuro && !erroDoEscuro(t.escuro) && <Escurecido escuro={t.escuro} />}
      </div>
    );
  }
  return (
    <>
      {t.fundoDesfocado &&
        (desfocado ? (
          // (2026-11-27) no render o fundo vem pronto do motor: só esticar (o filtro do trecho por cima, como antes)
          <AbsoluteFill style={filtro ? { filter: filtro } : undefined}>
            <VideoDaMidia midia={midia} src={desfocado} muted {...corte} style={{ width: "100%", height: "100%", objectFit: "fill" }} />
          </AbsoluteFill>
        ) : (
          <AbsoluteFill style={{ filter: `blur(${DESFOQUE.raio}px) brightness(${DESFOQUE.brilho})${filtro ? ` ${filtro}` : ""}`, transform: `scale(${DESFOQUE.escala})` }}>
            {parada ? <Img src={src} style={cheio} /> : <VideoDaMidia midia={midia} src={src} muted {...corte} style={cheio} />}
          </AbsoluteFill>
        ))}
      <div data-trecho={t.id} style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, overflow: "hidden", filter: filtro, ...(mascara ? { WebkitMaskImage: mascara, maskImage: mascara } : null) }}>
        {/* (2026-11-25) o borrão de um soco forte fica dentro da caixa: o zoom do soco é maior que ele, a beira nunca aparece */}
        <div style={{ position: "absolute", left: 0, top: 0, width: b.width, height: b.height, transform: `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.escala.toFixed(5)})`, transformOrigin: "0 0", ...(cam.borrao ? { filter: `blur(${(cam.borrao / cam.escala).toFixed(1)}px)` } : null) }}>
          {parada ? <Img src={src} style={lugar} /> : <VideoDaMidia midia={midia} src={src} muted={volume <= 0} volume={volumeDe(t, volume, calado)} {...corte} style={lugar} />}
        </div>
        {/* (2026-11-21) o escuro fica FORA da câmera: preso à caixa do trecho, o zoom anda por baixo dele */}
        {t.escuro && !erroDoEscuro(t.escuro) && <Escurecido escuro={t.escuro} />}
      </div>
    </>
  );
};

/** Um trecho dentro da <Sequence> dele. Depois do último quadro (o vídeo que continua além do fim da
    gravação) o último quadro fica, mudo. */
const UmTrecho: React.FC<{ t: TrechoNaLinha; volume: number }> = ({ t, volume }) => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  // uma pausa e uma narração sem `imagem` não têm o que desenhar (o fundo da peça aparece). O som da narração
  // é de `Sons`, com ou sem imagem: a imagem sob ela é só o que se vê
  const midia = t.figura;
  // (2026-11-19) o endereço com que o trecho montou: o arquivo que a página entregar enquanto ele toca fica para a próxima vez
  const src = useEnderecoFixo(midia);
  if (!midia) return null;
  if (!src) return null;
  // a câmera é a do instante (o trecho lê o próprio quadro: dentro de um borrão de movimento cada amostra tem a sua)
  const cam = linha.camera((t.f0 + frame) / FPS);
  const imagem = (vol: number) => <Imagem t={t} midia={midia} src={src} cam={cam} dims={linha.dims} volume={vol} seg={(t.f0 + frame) / FPS} />;
  return frame <= t.n - 1 ? imagem(volume) : <Freeze frame={t.n - 1}>{imagem(0)}</Freeze>;
};

/** (2026-11-22, o filme de lançamento) O fundo vivo: o chão claro ou escuro, duas luzes nas cores da marca andando
    devagar (cada uma no seu período: nenhum laço à vista) e um halo atrás de onde a janela está, que a destaca do
    fundo. Só degradês (nenhum `blur`: barato de desenhar a cada quadro). */
const FundoVivo: React.FC<{ linha: Linha; tom: "claro" | "escuro" }> = ({ linha, tom }) => {
  const frame = useCurrentFrame();
  const s = frame / FPS;
  const L = linha.layout;
  const escuro = tom === "escuro";
  const chao = escuro ? mix(c.accent, "#07050c", 0.9) : "#fbfbfd";
  const luz = (cor: string, forca: number) => (escuro ? mix(cor, "#000000", 0.25) : mix(cor, "#ffffff", forca));
  const x1 = 24 + Math.sin(s * 0.21) * 14, y1 = 20 + Math.cos(s * 0.17) * 10;
  const x2 = 78 + Math.cos(s * 0.19 + 1) * 13, y2 = 82 + Math.sin(s * 0.23 + 2) * 9;
  const R = Math.max(L.width, L.height);
  // o halo: atrás do meio da janela do trecho de agora, com a câmera de agora
  const t = linha.trechoEm(s);
  const cam = linha.camera(s);
  const halo = t?.janela ? { x: t.caixa.left + cam.x + (cam.escala * t.caixa.width) / 2, y: t.caixa.top + cam.y + (cam.escala * t.caixa.height) / 2, r: t.caixa.width * 0.75 * Math.sqrt(cam.escala) } : null;
  const a = (cor: string, alfa: number) => {
    const m = /^#([0-9a-f]{6})$/i.exec(cor);
    if (!m) return cor;
    const n = parseInt(m[1]!, 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
  };
  return (
    <AbsoluteFill data-fundo="vivo" style={{ background: chao }}>
      <AbsoluteFill style={{ background: `radial-gradient(${R * 0.62}px ${R * 0.5}px at ${x1.toFixed(2)}% ${y1.toFixed(2)}%, ${a(luz(c.accent, 0.62), escuro ? 0.55 : 1)} 0%, ${a(luz(c.accent, 0.62), 0)} 70%), radial-gradient(${R * 0.55}px ${R * 0.55}px at ${x2.toFixed(2)}% ${y2.toFixed(2)}%, ${a(luz(c.second, 0.7), escuro ? 0.5 : 1)} 0%, ${a(luz(c.second, 0.7), 0)} 70%)` }} />
      {/* (145) a grade da ficha da conta, quando ela pede */}
      <GradeDaFicha tom={tom} />
      {halo && <AbsoluteFill style={{ background: `radial-gradient(${halo.r.toFixed(0)}px ${(halo.r * 0.7).toFixed(0)}px at ${halo.x.toFixed(1)}px ${halo.y.toFixed(1)}px, ${escuro ? a(mix(c.accent, "#ffffff", 0.35), 0.42) : "rgba(255,255,255,.9)"} 0%, ${escuro ? a(c.accent, 0) : "rgba(255,255,255,0)"} 72%)` }} />}
    </AbsoluteFill>
  );
};

/** O fundo da peça: a cor, ou a mídia cobrindo o quadro (um vídeo recomeça quando acaba, mudo). */
const Fundo: React.FC<{ linha: Linha }> = ({ linha }) => {
  const { cor, midia } = linha.fundo;
  const src = useEnderecoFixo(midia ?? undefined);
  const cheio: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", maxWidth: "none" };
  const video = src ? <VideoDaMidia midia={midia ?? undefined} src={src} muted pauseWhenBuffering style={cheio} /> : null;
  // com a duração do arquivo, ele recomeça quando acaba; sem ela, o último quadro fica
  const volta = midia?.duracao && midia.duracao > 0 ? Math.max(1, Math.floor(midia.duracao * FPS)) : 0;
  // em pé no YouTube (a pessoa numa coluna, o painel ao lado), sem fundo dito: o chão claro da marca
  if (linha.fundo.vivo) return <FundoVivo linha={linha} tom={linha.fundo.vivo} />;
  if (linha.layout.painel && linha.fundoPadrao)
    return (
      <AbsoluteFill data-fundo="marca">
        <ChaoDaMarca />
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill data-fundo={midia ? "midia" : (cor ?? "transparente")} style={{ background: cor ?? undefined }}>
      {midia && src ? midia.tipo === "imagem" ? <Img src={src} style={cheio} /> : volta ? <Loop durationInFrames={volta}>{video}</Loop> : video : null}
    </AbsoluteFill>
  );
};

/** Os trechos, deslizando juntos quando um bloco que enche o quadro entra ou sai deslizando. Lê o próprio
    quadro: dentro do borrão de uma `viagem` cada amostra está num ponto do deslize. */
const Trechos: React.FC<{ som: boolean }> = ({ som }) => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  const x = linha.empurrada(frame / FPS);
  // o player monta o próximo trecho 1 s antes (o arquivo já está no ponto quando ele entra)
  const noVideo = getRemotionEnvironment().isPlayer;
  const premontar = noVideo ? FPS : 0;
  return (
    <AbsoluteFill style={x ? { transform: `translate${linha.eixoEm(frame / FPS) === "y" ? "Y" : "X"}(${(x * 100).toFixed(3)}%)` } : undefined}>
      {linha.trechos.map((t, i) => {
        const ultimo = i === linha.trechos.length - 1;
        // (2026-11-21) antes de um trecho sem imagem (uma narração ou uma pausa: o fundo da peça aparece), a imagem
        // deste fica um quadro a mais, parada. Os trechos contam em quadros arredondados e os blocos em segundos: o
        // rosto de 0 a 5,48 s acaba no quadro 163, um cartão em 5,48 s só aparece no 165, e o quadro 164 era o fundo
        // da peça entre os dois (o pedido da insulina na Clínica Exemplo, edt_000000000000000000000002)
        const proximo = linha.trechos[i + 1];
        const segura = proximo && !proximo.figura ? 1 : 0;
        return (
          <Sequence key={t.id} from={t.f0} durationInFrames={ultimo ? Math.max(t.n, linha.total - t.f0) : t.n + segura} premountFor={premontar} name={`trecho · ${t.id}`}>
            <UmTrecho t={t} volume={som && noVideo ? t.volume / 100 : 0} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** O som dos trechos, fora de tudo que desliza ou borra: a narração sempre; no render, também o som de
    cada trecho de vídeo (a imagem dele vai muda). Cada um só no tempo do trecho dele.
    (2026-11-18) No player, cada áudio é montado 1 s antes, como o trecho de vídeo (`Trechos`): montado no
    quadro em que entra, o arquivo ainda carregava e o player parava a imagem 0,4 s em cada corte entre dois
    áudios (`pauseWhenBuffering`; medido no pedido da Cliente D, 416 a 446 ms com 300 ms de rede; dono:
    "os cortes da gravação dela ficam estranhos… não acontece no último trecho", que é vídeo). Montar antes
    pede o quadro da sequência (o Remotion recusa `premountFor` com `layout="none"`): ele não pega o ponteiro. */
const Sons: React.FC = () => {
  const linha = useLinha()!;
  const noVideo = getRemotionEnvironment().isPlayer;
  return (
    <>
      {linha.trechos.map(t => {
        if (t.volume <= 0 || !(t.tipo === "audio" || (t.tipo === "video" && !noVideo))) return null;
        const midia = linha.midias[t.midia!];
        if (!enderecoDe(midia)) return null;
        const montar = noVideo ? { premountFor: FPS, style: { pointerEvents: "none" as const } } : { layout: "none" as const };
        return (
          <Sequence key={t.id} from={t.f0} durationInFrames={t.n} {...montar} name={`som · ${t.id}`}>
            <SomDoTrecho t={t} midia={midia} />
          </Sequence>
        );
      })}
    </>
  );
};

/** O áudio de um trecho. (2026-11-18) No player, um arquivo que falhou sai por um tempo (falhas.ts): com
    `pauseWhenBuffering` o Remotion pediria o arquivo de novo sem parar. O `<Audio>` do player (uma tag
    compartilhada) nunca entrega o "error" do elemento ao `onError`: o erro é lido no próprio elemento, e só
    conta com o elemento ainda neste arquivo e com um erro de verdade (uma tag devolvida ao conjunto fica sem
    `src`, e isso também dispara "error"). (2026-11-19) O endereço é o com que ele montou (`useEnderecoFixo`). */
const SomDoTrecho: React.FC<{ t: TrechoNaLinha; midia: Midia }> = ({ t, midia }) => {
  const calado = useLinha()!.caladoNoQuadro;
  const src = useEnderecoFixo(midia) ?? "";
  const { fora, aoFalhar } = useFalhaDaMidia(src);
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !aoFalhar) return;
    const arquivo = new URL(src, window.location.href).href.split("#")[0];
    const ouvir = () => {
      if (el.error && (el.currentSrc || el.src).split("#")[0] === arquivo) aoFalhar();
    };
    el.addEventListener("error", ouvir);
    return () => el.removeEventListener("error", ouvir);
  }, [aoFalhar, src, fora]);
  if (fora || !src) return null;
  return <Audio ref={ref} src={src} trimBefore={Math.round(t.de * FPS)} playbackRate={t.velocidade} volume={volumeDe(t, t.volume / 100, calado)} pauseWhenBuffering />;
};

/** (2026-11-22) O caminho rápido do render: a gravação vem do ffmpeg, por baixo, e o `escuro` do trecho do instante
    vai aqui, na camada dos cartões (por baixo deles), na caixa do trecho. É o mesmo degradê do caminho de sempre
    (`Imagem`, acima): alfa sobre alfa dá o mesmo quadro. O trecho do instante é o do recorte (camadas.ts). */
const EscuroDoTrecho: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useLinha()!.trechoEm((frame + 0.5) / FPS);
  if (!t?.escuro || erroDoEscuro(t.escuro)) return null;
  const b = t.caixa;
  return (
    <div data-escuro-do-trecho={t.id} style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, overflow: "hidden", pointerEvents: "none" }}>
      <Escurecido escuro={t.escuro} />
    </div>
  );
};

/** `semImagem` (o caminho rápido do render: peca/tipos.ts, `soCartoes`): só o som e o escuro do trecho; nem o fundo nem a imagem. */
export const Gravacao: React.FC<{ som: boolean; semImagem?: boolean }> = ({ som, semImagem = false }) => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  // o borrão de movimento só existe no render (são várias amostras por quadro); o player desliza limpo, e a
  // árvore dele não muda no meio do vídeo (um <video> remontado travaria)
  const borrao = !getRemotionEnvironment().isPlayer && (linha.viajando(frame / FPS) || linha.janelaAndando(frame / FPS));
  // (CONTRATO_PEDIDOS 134) o tom do bipe vai com o som da gravação: é o que toca no lugar da fala
  if (semImagem) return <>{som && <><Sons /><Bipes /></>}<EscuroDoTrecho /></>;
  return (
    <>
      <CorDaGravacao midias={linha.midias} />
      <Fundo linha={linha} />
      {borrao ? (
        <Shutter>
          <Trechos som={som} />
        </Shutter>
      ) : (
        <Trechos som={som} />
      )}
      {som && (
        <>
          <Sons />
          <Bipes />
        </>
      )}
    </>
  );
};
