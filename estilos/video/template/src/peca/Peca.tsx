import { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { FacesCtx, MarcaCtx } from "./contexto";
import { SOB } from "./linha";
import { filtroDoSob } from "./sob";
import { clipped, covered, sized, typing } from "../take/sonda";
import { fonteDaMarca } from "../fonts";
import { TELAS } from "../telas";
import { FPS, fonts, OrientacaoCtx, TamanhoCtx, usarMarca } from "../theme";
import { caixaPintada, DESFOQUE, digitalDe, foraDoCaminhoRapido, quadrosDoNavegador, recorteDoQuadro } from "./camadas";
import { Cartoes, NaFrenteDaPessoa } from "./Cartoes";
import { LinhaCtx, useLinha } from "./contexto";
import { slideMarca } from "./slide_desenho";
import { Gravacao } from "./Gravacao";
import { PessoasNaFrente } from "./Pessoa";
import { linhaDe } from "./linha";
import { fixosDasSobres, PorCima, sobresDoQuadro } from "./PorCima";
import { Veus } from "./Veu";
import { ComDesfoque } from "./brilho";
import { NaPancada } from "./NaPancada";
import { Efeitos, Musicas } from "./Som";
import type { Caixa, CaixaDePedaco, PecaProps } from "./tipos";

/* O vídeo de uma peça: a gravação (os trechos, a câmera), o que vai por cima dela, os cartões por cima
   de tudo, e o som. Tudo vem do documento que chega nas props (`{ peca, midias, pecas }`): o mesmo no
   player do editor e no render. Um documento quebrado desenha um quadro com o motivo; nunca cai. */

export type Props = PecaProps & {
  /** só no player: as caixas paradas dos cartões e das sobrepostas na tela, quando mudam (e as peças de `pedacosDe`) */
  aoMedir?: (itens: (Caixa | CaixaDePedaco)[]) => void;
  /** (peças) só no player PARADO: o cartão cujas peças o editor pede (as caixas delas vão junto com as dos cartões) */
  pedacosDe?: string | null;
  /** só no player: uma tela que quebrou com os campos que recebeu */
  aoErrar?: (texto: string) => void;
};

const LOG = "TIK_GEOMETRIA ";
/* A sonda (take/sonda.ts: o que cobre ou corta um texto, e o tamanho de cada texto) num rascunho ou num
   quadro: a mesma linha e as mesmas cadências de `useSonda`, mas medida AQUI, depois de o quadro ter
   tamanho, as fontes terem chegado e o desenho ter assentado. `useSonda` mede no primeiro desenho, quando
   o Remotion ainda não pôs a composição no quadro: num quadro só (renderStill) respondia "medido" sem
   texto nenhum. `palco: true` na linha = o quadro tinha tamanho quando foi medido; sem tamanho, nenhuma
   linha sai, e quem lê diz "não medido". */
const LOG_SONDA = "TIK_SOBREPOSTO ";
const SONDA_A_CADA = 5;
const SONDA_DIGITANDO = 2;
const useLinhaAqui = () => useLinha()!;

/** As caixas paradas (sem a animação de entrada) do que está na tela, em % do quadro. */
const medir = (palco: HTMLElement, width: number, height: number): Caixa[] => {
  const r1 = (n: number) => Math.round(n * 10) / 10;
  // (um id que começa com "~" é de um clone escondido que a legenda mede: nunca é um bloco do documento)
  return [...palco.querySelectorAll<HTMLElement>("[data-bloco]")].filter(el => !el.dataset.bloco!.startsWith("~")).map(el => {
    const k = Number(el.dataset.escala) || 1;
    const w = el.offsetWidth * k, h = el.offsetHeight * k;
    const centro = el.dataset.centro?.split(",").map(Number);
    let x: number, y: number;
    if (centro && centro.every(Number.isFinite)) [x, y] = centro as [number, number];
    else {
      let left = 0, top = 0;
      for (let at: HTMLElement | null = el; at && at !== palco; at = at.offsetParent as HTMLElement | null) (left += at.offsetLeft), (top += at.offsetTop);
      x = ((left + el.offsetWidth / 2) / width) * 100;
      y = ((top + el.offsetHeight / 2) / height) * 100;
    }
    return { id: el.dataset.bloco!, x: r1(x), y: r1(y), l: r1((w / width) * 100), a: r1((h / height) * 100) };
  });
};

/** (peças, 2026-11-15) As peças de UM cartão (`data-pedaco="<cartão>:<caminho>"`, telas/base.tsx), como estão desenhadas
    neste quadro, em % do quadro; `k` pela régua de 100 px posta no PAI de cada uma (fora do `tamanho` da própria peça).
    Só no player parado, só do cartão que o editor pede: nada disso roda tocando. */
const medirPedacos = (palco: HTMLElement, cartao: string, width: number): CaixaDePedaco[] => {
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const p = palco.getBoundingClientRect();
  if (!(p.width > 0) || !(p.height > 0)) return [];
  // px da tela do navegador → px do quadro (o player encolhe a composição para caber no iframe)
  const doQuadro = width / p.width;
  const prefixo = `${cartao}:`;
  return [...palco.querySelectorAll<HTMLElement>("[data-pedaco]")]
    .filter(el => el.dataset.pedaco!.startsWith(prefixo))
    .map(el => {
      const r = el.getBoundingClientRect();
      const pai = el.parentElement ?? palco;
      const regua = document.createElement("div");
      regua.style.cssText = "position:absolute;left:0;top:0;width:100px;height:0;visibility:hidden;pointer-events:none";
      pai.appendChild(regua);
      const k = (regua.getBoundingClientRect().width * doQuadro) / 100;
      regua.remove();
      return {
        id: el.dataset.pedaco!,
        x: r1(((r.left + r.width / 2 - p.left) / p.width) * 100),
        y: r1(((r.top + r.height / 2 - p.top) / p.height) * 100),
        l: r1((r.width / p.width) * 100),
        a: r1((r.height / p.height) * 100),
        k: Number.isFinite(k) && k > 0 ? Math.round(k * 10000) / 10000 : 1,
        ...(el.dataset.apagado ? { apagado: 1 as const } : {}),
      };
    });
};

/** (sombra, 2026-11-20) Cada peça com sombra própria (`data-pc-sombra`, telas/base.tsx) e a sombra das letras dela
    como o navegador a computou. */
const sombrasDasPecas = (palco: HTMLElement) =>
  [...palco.querySelectorAll<HTMLElement>("[data-pedaco][data-pc-sombra]")].map(el => ({ id: el.dataset.pedaco!, sombra: getComputedStyle(el).textShadow }));

/** `marco`: um elemento sem tamanho dentro do quadro; o quadro é o pai dele. */
const Medidor: React.FC<{ marco: React.RefObject<HTMLDivElement | null>; width: number; height: number; aoMedir?: (itens: (Caixa | CaixaDePedaco)[]) => void; pedacosDe?: string | null }> = ({ marco, width, height, aoMedir, pedacosDe }) => {
  const frame = useCurrentFrame();
  const ultimo = useRef("");
  const { width: largura, height: altura } = useVideoConfig();
  useLayoutEffect(() => {
    const render = getRemotionEnvironment().isRendering && typeof process !== "undefined";
    const log = !aoMedir && render && process.env.TIK_GEOMETRIA === "1";
    const sonda = render && process.env.TIK_SONDA === "1" && (frame % SONDA_A_CADA === 0 || frame % SONDA_DIGITANDO === 0);
    if (!aoMedir && !log && !sonda) return;
    // mede depois de o quadro estar no lugar (no primeiro desenho o palco ainda não tem tamanho); quem
    // pediu a medida num render (node projeto.mjs --medir) espera por ela
    let espera: number | null = log || sonda ? delayRender("a medida do quadro") : null;
    let vivo = true;
    const solta = () => {
      if (espera !== null) continueRender(espera);
      espera = null;
    };
    const sondar = () => {
      try {
        const cheio = frame % SONDA_A_CADA === 0;
        const itens = cheio ? covered(largura, altura) : undefined;
        const cortados = cheio ? clipped(largura, altura) : undefined;
        const digitando = frame % SONDA_DIGITANDO === 0 ? typing(largura, altura) : undefined;
        const textos = cheio ? sized(largura, altura) : undefined;
        // todo quadro amostrado escreve, achando ou não: quem lê conta as amostras ("medido")
        if (itens || digitando?.length) console.log(LOG_SONDA + JSON.stringify({ quadro: frame, palco: true, itens, cortados, digitando, textos }));
      } catch {
        // a sonda nunca derruba um render
      }
    };
    // o Remotion monta a composição fora da tela (sem tamanho) e só depois a põe no quadro: espera por isso
    let tentativas = 0;
    let id = 0;
    const olhar = () => {
      const palco = marco.current?.parentElement;
      if (palco && !palco.offsetWidth && tentativas++ < 120) {
        id = requestAnimationFrame(olhar);
        return;
      }
      if (palco && (aoMedir || log)) {
        const itens: (Caixa | CaixaDePedaco)[] = medir(palco, width, height);
        // (peças) as do cartão que o editor pede, só com o player parado (quem decide é o player: `pedacosDe`)
        if (aoMedir && pedacosDe) itens.push(...medirPedacos(palco, pedacosDe, width));
        const chave = JSON.stringify(itens);
        // (sombra, 2026-11-20) a quadro pedido (`frame`) também diz a sombra que cada peça com sombra própria TEM no
        // desenho (o `text-shadow` computado: "none" quando a pessoa tirou a da tela); só quando há uma
        const sombras = log ? sombrasDasPecas(palco) : [];
        if (log) console.log(LOG + JSON.stringify({ quadro: frame, itens, ...(sombras.length ? { sombras } : {}) }));
        if (chave !== ultimo.current) {
          ultimo.current = chave;
          aoMedir?.(itens);
        }
      }
      // um quadro que nunca teve tamanho não é medido (nenhuma linha: "não medido")
      if (!sonda || !palco?.offsetWidth) return solta();
      // as fontes e dois quadros do navegador: o texto medido é o texto desenhado
      void (document.fonts?.ready ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => {
          if (!vivo) return;
          // (2026-12-21) a letra (ou a foto) chegou, mas quem mede com ela (`data-medindo`: telas/letreiro.tsx) ainda se refaz:
          // medido antes disso, "DO SEU" saía coberto e cortado num quadro em que estava inteiro
          let voltas = 0;
          const assentar = () => {
            if (palco.querySelector("[data-medindo]") && voltas++ < 120) {
              id = requestAnimationFrame(assentar);
              return;
            }
            id = requestAnimationFrame(() => {
              sondar();
              solta();
            });
          };
          id = requestAnimationFrame(assentar);
        });
    };
    id = requestAnimationFrame(olhar);
    // (2026-12-30) parado num cartão escolhido, a letra dele pode chegar depois da medida e as molduras das peças
    // ficavam do tamanho da letra provisória: mede de novo por uns segundos (só avisa se algo mudou)
    let vezes = 0;
    const relogio = aoMedir && pedacosDe ? setInterval(() => (vezes++ < 40 ? olhar() : clearInterval(relogio)), 400) : undefined;
    return () => {
      vivo = false;
      clearInterval(relogio);
      cancelAnimationFrame(id);
      solta();
    };
  });
  return null;
};

/** O caminho rápido do render (peca/camadas.ts): na passada que não tira foto (`TIK_CAMADA=1`), cada quadro
    diz a impressão digital dos cartões e o recorte da gravação; quem lê é o `remotion.mjs`. Nunca muda um
    quadro. A linha sai num microtask: depois de os cartões assentarem (a legenda mede e se move no mesmo
    desenho), sem esperar um quadro do navegador (seriam 30 ms por quadro). */
const LOG_CAMADA = "TIK_CAMADA ";
const caixas = new Map<string, [number, number, number, number] | null>();
const Camada: React.FC<{ marco: React.RefObject<HTMLDivElement | null> }> = ({ marco }) => {
  const frame = useCurrentFrame();
  const linha = useLinhaAqui();
  useLayoutEffect(() => {
    if (!(getRemotionEnvironment().isRendering && typeof process !== "undefined" && process.env.TIK_CAMADA === "1")) return;
    const espera = delayRender("a camada dos cartões");
    void Promise.resolve().then(() => {
      try {
        const palco = marco.current?.parentElement;
        const fora = foraDoCaminhoRapido(linha);
        // um vídeo ou um desenho que se mexe sozinho dentro de um cartão: o HTML não diz quando ele muda
        const vivo = palco?.querySelector("video, canvas, animate, animateTransform") ? "um cartão tem vídeo ou animação própria" : null;
        // `b`: a caixa do que está PINTADO neste quadro (a faixa que o render desenha e sobrepõe); `rs`, só no
        // primeiro quadro: o recorte de TODOS os quadros (é só conta da linha do tempo), para o render começar
        // o som e saber os planos sem esperar a passada acabar
        // (`ss`, `sd`: os vídeos por cima de cada quadro e o que não muda neles: o ffmpeg os desenha, PorCima.tsx)
        // (2026-11-27) `nav`: os quadros que só a página desenha, inteiros (camadas.ts, `quadrosDoNavegador`)
        const nav = frame === 0 ? quadrosDoNavegador(linha) : [];
        const rs = frame === 0 ? { rs: Array.from({ length: linha.total }, (_, q) => recorteDoQuadro(linha, q)), desfoque: DESFOQUE, ss: Array.from({ length: linha.total }, (_, q) => sobresDoQuadro(linha, q)), sd: fixosDasSobres(linha), ...(nav.length ? { nav } : {}) } : {};
        // (a caixa é medida uma vez por desenho: dois quadros com a mesma impressão têm a mesma caixa)
        const d = fora || vivo ? "" : digitalDe(palco?.innerHTML ?? "");
        if (!fora && !vivo && palco && !caixas.has(d)) caixas.set(d, caixaPintada(palco));
        console.log(LOG_CAMADA + JSON.stringify({ q: frame, ...(fora || vivo ? { fora: fora ?? vivo } : { d, b: caixas.get(d) ?? null, ...rs }) }));
      } catch (error) {
        console.log(LOG_CAMADA + JSON.stringify({ q: frame, fora: `não medi: ${(error as Error).message}` }));
      }
      continueRender(espera);
    });
  }, [frame, linha, marco]);
  return null;
};

/** A gravação e o que vai por cima dela, escurecidos e desfocados enquanto um cartão com `escurece` está
    aberto (o cartão fica nítido por cima). A caixa existe sempre: a árvore não muda no meio do vídeo.
    (CONTRATO_PEDIDOS 153) Um bloco com `sob` ou `aoLado`, ou um Por cima que escurece, dá o filtro dele
    (sob.ts); sem nenhum, o de sempre, escrito igual. */
const SobOCartao: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const linha = useLinhaAqui();
  const t = useCurrentFrame() / FPS;
  const filtro = filtroDoSob(linha.sobEm(t), linha.sobAgora(t), SOB);
  return <AbsoluteFill style={filtro ? { filter: filtro } : undefined}>{children}</AbsoluteFill>;
};

/** O clarão branco de uma passagem `clarao`, por cima de tudo. */
const Clarao: React.FC = () => {
  const linha = useLinhaAqui();
  const o = linha.claraoEm(useCurrentFrame() / FPS);
  return o > 0 ? <AbsoluteFill data-clarao="1" style={{ background: "#fff", opacity: o, pointerEvents: "none" }} /> : null;
};

/** O quadro de um documento que não dá para desenhar: o motivo, legível, no lugar do vídeo. */
const Quebrado: React.FC<{ texto: string }> = ({ texto }) => (
  <AbsoluteFill data-quebrado="1" style={{ background: "#16131c", color: "#f4f2f7", fontFamily: fonts.text, alignItems: "center", justifyContent: "center", padding: "8%", textAlign: "center" }}>
    <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 54, marginBottom: 24 }}>Não deu para montar o vídeo</div>
    <div style={{ fontSize: 32, lineHeight: 1.35, opacity: 0.8, whiteSpace: "pre-wrap" }}>{texto}</div>
  </AbsoluteFill>
);

/** `quadros` (o caminho rápido do render): o quadro i da composição é o quadro `quadros[i]` da peça. Uma
    <Sequence> que começa ANTES do zero adianta o relógio de tudo que está dentro (um <Freeze> não serve: o
    Remotion prende o quadro ao tamanho da composição, que aqui é só a lista). */
export const Peca: React.FC<Props> = props => {
  const i = useCurrentFrame();
  const { quadros } = props;
  if (!quadros) return <PecaInteira {...props} />;
  const alvo = quadros[Math.min(i, quadros.length - 1)] ?? 0;
  return (
    <Sequence from={i - alvo} layout="none" name={`quadro ${alvo}`}>
      <PecaInteira {...props} />
    </Sequence>
  );
};

const PecaInteira: React.FC<Props> = props => {
  const { audio = "full", estrito = false, soCartoes = false, faixa, aoMedir, aoErrar, pedacosDe, peca, midias, pecas, marca, faces } = props;
  const linha = useMemo(() => linhaDe({ peca, midias, pecas }, TELAS), [peca, midias, pecas]);
  const marco = useRef<HTMLDivElement>(null);
  // a marca do documento vale para todas as telas daqui para baixo (theme.ts)
  // (2026-12-11, CONTRATO_PEDIDOS 164) e o visual da peça (o escuro com brilho), na mesma paleta
  usarMarca(marca, peca?.visual, linha.cartoes.some(x => x.vale?.visual !== undefined));
  // (cores, 2026-11-18) a fonte que a peça de um cartão pede começa a carregar antes do primeiro quadro (o render espera
  // por ela, como pela da marca); uma que não é das FONTES fica de fora (o <Pedaco> a descarta)
  for (const cartao of peca?.cartoes ?? []) for (const p of Object.values(cartao?.pedacos ?? {})) if (p && typeof p === "object" && p.fonte !== "marca") fonteDaMarca(p.fonte);
  // um rascunho mede o que cobre ou corta um texto (take/sonda.ts) no Medidor, lá embaixo; nunca muda um quadro
  if (linha.fatal) return <Quebrado texto={linha.fatal} />;
  // a faixa (o caminho rápido): a composição é um pedaço do quadro; o quadro inteiro é posto atrás dela, no
  // lugar, e o formato continua o da peça
  if (faixa && soCartoes)
    return (
      <TamanhoCtx.Provider value={{ width: linha.layout.width, height: linha.layout.height }}>
        <div style={{ position: "absolute", left: -faixa.x, top: -faixa.y, width: linha.layout.width, height: linha.layout.height }}>
          <PecaInteira {...props} faixa={undefined} />
        </div>
      </TamanhoCtx.Provider>
    );
  return (
    <LinhaCtx.Provider value={linha}>
      <OrientacaoCtx.Provider value={linha.orientacao}>
        {/* um texto "da marca" de um slide por cima é escrito com a fonte da conta (slide_desenho.ts) */}
        {/* o fundo é o da peça (Gravacao.tsx): aqui nada pinta o quadro, para um fundo "transparente" sair com alfa */}
        <MarcaCtx.Provider value={marca ?? null}>
          <FacesCtx.Provider value={faces ?? null}>
          <AbsoluteFill data-formato={linha.formato} style={slideMarca(marca?.fonte) as React.CSSProperties}>
            <div ref={marco} style={{ display: "none" }} />
            {/* (CONTRATO_PEDIDOS 150) o que um véu de luz desfoca: tudo o que fica embaixo dele */}
            <NaPancada>
            <ComDesfoque>
            <SobOCartao>
              <Gravacao som={audio === "full" || audio === "voice"} semImagem={soCartoes} />
              {/* (o caminho rápido: os vídeos por cima são do ffmpeg; as fotos e os slides por cima vão com os cartões) */}
              <PorCima semVideos={soCartoes} />
            </SobOCartao>
            {/* (CONTRATO_PEDIDOS 153) o Por cima que escurece o vídeo embaixo fica nítido, fora do desfoque */}
            <PorCima escurecem semVideos={soCartoes} />
            <Cartoes estrito={estrito} aoErrar={aoErrar} sobreAsCheias={<><SobOCartao><PorCima soltas semVideos={soCartoes} /></SobOCartao><PorCima soltas escurecem semVideos={soCartoes} /></>} />
            {/* (2026-12-08, CONTRATO_PEDIDOS 151) a pessoa recortada na frente dos cartões; o clarão e os véus por cima dela */}
            {!soCartoes && <PessoasNaFrente />}
            {/* (2026-12-10) a metade de perto de uma tela que atravessa a pessoa (a chuva): por cima dela */}
            <NaFrenteDaPessoa estrito={estrito} />
            </ComDesfoque>
            </NaPancada>
            <Clarao />
            <Veus />
            {soCartoes && <Camada marco={marco} />}
            {(audio === "full" || audio === "musica") && <Musicas />}
            {(audio === "full" || audio === "sfx") && <Efeitos />}
          </AbsoluteFill>
          </FacesCtx.Provider>
        </MarcaCtx.Provider>
        <Medidor marco={marco} width={linha.layout.width} height={linha.layout.height} aoMedir={aoMedir} pedacosDe={pedacosDe} />
      </OrientacaoCtx.Provider>
    </LinhaCtx.Provider>
  );
};

/** O tamanho e a duração da composição, do documento (Root.tsx e o player usam a mesma conta). No
    render (`estrito`), um documento com erro não renderiza: o erro diz o quê. */
export const metadados = ({ props }: { props: PecaProps }) => {
  const linha = linhaDe(props, TELAS);
  // (uma linha só: quem renderiza mostra a primeira linha de um erro)
  if (props.estrito && linha.erros.length) throw new Error(`o projeto tem ${linha.erros.length} erro(s): ${linha.erros.join(" · ")}`);
  const faixa = props.soCartoes ? props.faixa : undefined;
  return { durationInFrames: props.quadros?.length || linha.total, fps: FPS, width: faixa?.l ?? linha.layout.width, height: faixa?.a ?? linha.layout.height };
};
