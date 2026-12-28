import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { continueRender, delayRender, Freeze, getRemotionEnvironment, Sequence, useCurrentFrame } from "remotion";
import { TELAS } from "..";
import { F, SPRINGS, spr } from "../../take";
import { medeLetra } from "../../take/letra";
import { fonteDaMarca, PLAYFAIR_ITALICA, type FonteDaMarca } from "../../fonts";
import { c, fonts, FPS, luminance, mix, useLayout } from "../../theme";
import { alturaDoRecorte } from "../faixa/recorte";
import { BlocoCtx, marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { camposNoTempo, cheiaDe, longaDe, SAIDA_DO_CARTAO } from "../../peca/linha";
import type { Cartao } from "../../peca/tipos";
import { useEscala, type TelaBase } from "../base";
import { useLetrasProntas } from "../computador";
import { faixaDaLegenda } from "../estacao";
import { agrupar, agruparComFortes, desviar, emUmaLinha, jaEscrita, palavrasDaLegenda, presenca, type Faixa, type Palavra } from "./regras";

export { agrupar, palavrasDaLegenda };
export type { Palavra };

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[*.,:;?!"“”()…¿¡]/g, "")
    .trim();

export type LegendaProps = TelaBase & {
  /** as palavras do assunto que saem na cor de destaque, como são ditas ("suplemento") */
  destaques?: string[];
  /** (2026-11-21) as frases fortes, como são ditas, até 3 palavras cada ("não resolvem", "lipedema"): na hora em
      que a fala diz uma, ela toma a legenda sozinha, GRANDE (a palavra gigante de um reel de autoridade) */
  fortes?: string[];
  /** a cor da frase forte; padrão a cor do texto */
  corForte?: string;
  /** (2026-11-21) as frases fortes de IMPACTO (a dor, o problema, o alerta: "inflamada"): grandes como as fortes, na
      cor de alerta. Poucas: 1 a 3 no vídeo */
  impacto?: string[];
  /** a cor da frase de impacto; padrão o vermelho do reel medido */
  corImpacto?: string;
  /** a cor do texto (o pixel da legenda da referência); padrão branco */
  cor?: string;
  /** a cor das palavras em destaque (o pixel da referência); padrão a cor da marca */
  corDestaque?: string;
  /** quantas palavras ficam juntas na tela (padrão 3) */
  porVez?: number;
  /** a palavra que está sendo dita também na cor de destaque (padrão não) */
  acende?: boolean;
  /** tudo em caixa alta (padrão não) */
  caixaAlta?: boolean;
  /** o tamanho da letra no YouTube, em px de desenho (padrão 54) */
  tamanho?: number;
  /** um texto no lugar da fala, espalhado entre em e ate (a prévia, ou um trecho sem fala) */
  texto?: string;
  /** as palavras da fala neste trecho, cada uma com o segundo em que começa e termina (`projeto cartao
      legenda` põe as da gravação; no documento elas contam do `em` da legenda, como todo tempo de um cartão) */
  palavras?: Palavra[];
  /** onde fica o meio da legenda, na altura do quadro: 0 = no alto, 1 = embaixo (padrão: embaixo no
      YouTube, 0,62 no celular); para tirar a legenda de cima da boca ou do logo da camisa */
  altura?: number;
  /** (2026-12-09) true: a legenda fica onde o documento diz, mesmo com um cartão na faixa dela (sem dizer, sai de
      baixo dele). O editor liga ao arrastar a legenda, empurrar com as setas ou "Alinhar" (o dono, ped_2830f14f:
      "fica dando flickering e não vai exatamente pra onde eu quero"); "Posição fixa" no painel desliga */
  fixa?: boolean;
  /** como a fala vira grupos: "pontuacao" (fecha na vírgula ou no ponto com 2+ palavras, e em 24 letras) ou
      "pausa" (fecha numa pausa de 0,5 s ou no fim da frase); sem ele, numa pausa ou numa pontuação qualquer */
  quebra?: "pontuacao" | "pausa";
  /** "escuro": letras escuras sem contorno, sobre um fundo claro; "claro": letras claras. Sem ele, a legenda
      lê o chão da tela cheia que está por baixo (o papel claro de uma `cena`, o `fechamento`: letra escura) e,
      sobre a gravação, sai clara */
  tom?: "claro" | "escuro";
  /** a grossura do traço preto em volta de cada letra, em px de desenho do YouTube (padrão 1,25: um fio);
      5,4 = o traço grosso da legenda dos cortes, que se lê em qualquer fundo */
  contorno?: number;
  /** como o grupo de palavras aparece: "inteiro" = o grupo todo de uma vez, parado no lugar, só a cor muda
      (com `acende`, a palavra dita acende); "fixo" = cada palavra aparece quando é dita, já no lugar final
      (a linha não anda); sem ele, o grupo cresce palavra a palavra e se recentra */
  grupo?: "inteiro" | "fixo";
  /** "acompanha": a letra de texto, o que já foi dito em cinza, a palavra de agora forte.
      (2026-12-20, CONTRATO_PEDIDOS 192, as legendas que a pessoa escolhe vendo o exemplo) "frase": a frase inteira na
      tela, cada palavra acendendo quando é dita (com `porVez` 8 a 10 e `quebra` "pausa"); "degrau": duas palavras por
      vez, a segunda um degrau abaixo, a mais forte das duas grande numa serifada itálica (com `porVez` 2) */
  /** (2026-12-22) "marcada": pesada e inclinada, o anel na cor da marca e o destaque amarelo; sobre uma tela de chão
      claro, escura sem anel e o destaque na cor da marca */
  /** (2026-12-24) "tarja": o grupo inteiro apagado, cada palavra acende quando é dita, e uma tarja da cor da marca varre
      as de `destaques` da esquerda para a direita (a legenda no alto de um palco escuro) */
  estilo?: "acompanha" | "frase" | "degrau" | "marcada" | "tarja";
  /** (2026-11-20) a legenda de vozes escolhidas (`projeto cartao legenda --vozes`): cada letra da transcrição
      (`f` de cada palavra) com quem ela é e a cor dela; a palavra sai na cor da voz que a diz */
  vozes?: Record<string, { quem: string; cor: string }>;
  /** "maior": a palavra mais comprida de cada grupo sai na cor de destaque */
  pintar?: "maior";
  /** a família da letra, uma da biblioteca; padrão a dos títulos */
  fonte?: FonteDaMarca;
  /** true: uma sombra escura e macia em volta de cada letra clara (2026-11-17: era uma faixa de lado a lado); sem dizer, sobre uma foto ou um vídeo de apoio */
  sombra?: boolean;
};

/** Um cartão solto desenhado escondido, parado no fim dele (inteiro, sem entrada nem saída), só para a
    legenda medir a caixa dele: ela decide por PÁGINA para onde vai, e um cartão que entra no meio da
    página ainda não está no quadro quando a página começa. A caixa dele leva um id próprio (`~…`): é por ele
    que a legenda a acha, e quem mede o quadro para o editor (peca/Peca.tsx) pula os ids que começam com `~`. */
export const FANTASMA = "~legenda:";
/** (2026-11-21) Onde fica o meio da legenda da emenda num trecho em tela cheia da tela dividida, em % da altura: o
    peito, abaixo do queixo de uma selfie (no reel de autoridade medido, a legenda da tela cheia fica em ~82% e o
    rosto vai até 63%). */
export const NO_PEITO = 80;
/** (2026-12-22) A faixa cortada à mão na emenda: a legenda "marcada" se põe em cima dela sozinha, sem o desvio. */
const noRecorte = (o: { tela: string; campos?: unknown }) => o.tela === "faixa" && (o.campos as { forma?: unknown } | undefined)?.forma === "recorte";
/** Onde a "marcada" fica sobre uma tela cheia, em % da altura: abaixo da área dos cartões da mesa (`PE_DA_AREA`). */
const NA_MESA = 79;
/** Quantas vezes a letra da legenda a frase forte tem (no reel medido, "NÃO RESOLVEM." tem ~1,8× a legenda). */
export const FORTE_VEZES = 1.75;
/** O vermelho da palavra de impacto do reel medido (o pixel de "INFLAMADA,"). */
export const COR_IMPACTO = "#EC1018";
/** (2026-12-22) O que está dentro, parado no quadro `quadro`. No render o relógio anda com uma <Sequence>: o <Freeze>
    prende o quadro ao tamanho da composição, que no caminho rápido (peca/Peca.tsx, `quadros`) é só a lista das fotos, e
    o cartão medido fora do tempo dele não desenhava nada (no arquivo a legenda ficava em cima do cartão de que ela
    saía no editor). No player, o <Freeze> de sempre: uma <Sequence> que anda mexe na linha do tempo dele a cada quadro. */
const Parado: React.FC<{ quadro: number; children: React.ReactNode }> = ({ quadro, children }) => {
  const agora = useCurrentFrame();
  if (!getRemotionEnvironment().isRendering) return <Freeze frame={quadro}>{children}</Freeze>;
  return <Sequence from={agora - quadro} layout="none">{children}</Sequence>;
};

const Fantasma: React.FC<{ c: Cartao; aoMontar: (id: string, no: HTMLDivElement | null) => void }> = ({ c: cartao, aoMontar }) => {
  const Tela = (TELAS as unknown as Record<string, { Tela: React.FC<Record<string, unknown>> } | undefined>)[cartao.tela]?.Tela;
  const campos = useMemo(() => camposNoTempo(cartao.campos, cartao.em), [cartao.campos, cartao.em]);
  const bloco = useMemo(() => ({ id: FANTASMA + cartao.id, x: cartao.x, y: cartao.y, tamanho: cartao.tamanho, entra: "corte" as const, sai: "corte" as const }), [cartao.id, cartao.x, cartao.y, cartao.tamanho]);
  if (!Tela) return null;
  return (
    <div ref={no => aoMontar(cartao.id, no)} style={{ position: "absolute", inset: 0 }}>
      <Parado quadro={Math.max(F(cartao.em), F(cartao.ate) - 1)}>
        <BlocoCtx.Provider value={bloco}>
          <Tela {...campos} em={cartao.em} ate={cartao.ate} />
        </BlocoCtx.Provider>
      </Parado>
    </div>
  );
};

const meia = (p: number) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;
/** (2026-12-24) Uma palavra da legenda "tarja". O grupo chega junto, apagado, de um desfoque curto; a palavra acende quando
    é dita; a do assunto ganha a tarja, que a cobre em 0,13 s e troca a cor da letra só onde já passou. */
const NaTarja: React.FC<{ t: number; p: Palavra; de: number; pinta: boolean; cor: string; marca: string; familia: string; corpo: number; vao: number; caixaAlta: boolean }> = ({ t, p, de, pinta, cor, marca, familia, corpo, vao, caixaAlta }) => {
  const chega = meia((t - de + 0.05) / 0.16);
  const dita = meia((t - p.s + 0.03) / 0.1);
  const varre = pinta ? meia((t - p.s) / 0.13) : 0;
  const palavra = p.w.replace(/[.,;:]+$/, "");
  const recuo = corpo * 0.11;
  return (
    <span style={{ position: "relative", display: "inline-block", margin: `0 ${pinta ? vao + recuo * 0.6 : vao * 0.8}px`, fontFamily: familia, fontWeight: 800, fontSize: corpo, lineHeight: 1.16, letterSpacing: "-0.045em", color: cor, textTransform: caixaAlta ? "uppercase" : "none", transform: `translateY(${((1 - chega) * corpo * 0.16).toFixed(2)}px)`, filter: chega < 0.98 ? `blur(${((1 - chega) * corpo * 0.1).toFixed(2)}px)` : undefined, opacity: chega }}>
      <span style={{ opacity: 0.36 + 0.64 * dita }}>{palavra}</span>
      {varre > 0 && (
        <span aria-hidden style={{ position: "absolute", inset: `${-recuo * 0.1}px ${-recuo}px`, padding: `${recuo * 0.1}px ${recuo}px`, borderRadius: corpo * 0.13, background: marca, color: luminance(marca) > 0.2 ? "#121016" : "#ffffff", transform: "rotate(-1.2deg)", clipPath: `inset(-4% ${((1 - varre) * 100).toFixed(2)}% -4% -2%)` }}>{palavra}</span>
      )}
    </span>
  );
};

/** Os segundos em que a CENA muda por baixo da legenda: uma tela cheia entra, uma imagem ou vídeo por cima
    passa a encher o quadro, ou começa um trecho de OUTRA mídia (um corte dentro da mesma gravação não é cena nova). */
const cortesDeCena = (linha: NonNullable<ReturnType<typeof useLinha>>): number[] => [
  ...linha.cheias.map(o => o.em),
  ...linha.sobre.filter(o => o.cobre).map(o => o.em),
  ...linha.trechos.flatMap((o, i) => (i > 0 && (o.midia !== linha.trechos[i - 1]!.midia || o.imagem !== linha.trechos[i - 1]!.imagem) ? [o.f0 / FPS] : [])),
];

/** A legenda palavra por palavra, só quando o pedido pede legenda: no estilo da referência, quando há uma. */
export const Legenda: React.FC<LegendaProps> = ({ em, ate, destaques = [], fortes = [], corForte, impacto = [], corImpacto = COR_IMPACTO, cor = "#ffffff", corDestaque: corDestaqueDita, porVez = 3, acende = false, caixaAlta = false, tamanho = 54, texto, palavras, altura, fixa, quebra, tom, contorno: contornoDito, grupo: modo, estilo, pintar, fonte, sombra: sombraDita, vozes }) => {
  const frame = useCurrentFrame();
  const s = useEscala();
  const layout = useLayout();
  const linha = useLinha();
  const bloco = useBloco();
  const familia = (fonte && fonteDaMarca(fonte)) || (estilo === "acompanha" ? fonts.text : fonts.display);
  // (a palavra larga demais é medida na letra dela: `caber`, abaixo)
  useLetrasProntas(familia, 800);
  // (2026-11-20, o dono: "acelerou o vídeo aqui, aumentou a música e continuou colocando a legenda") a palavra de
  // um trecho MUDO (uma gravação ou um áudio com volume 0: a música cheia por cima) não é ouvida, então não é
  // escrita (um trecho sem mídia, só o fundo, não tem som para calar)
  const grupos = useMemo(() => {
    const ditas = palavrasDaLegenda(em, ate, texto, palavras);
    const trechos = linha?.trechos ?? [];
    const mudo = (s: number) => {
      const f = F(s);
      const tr = trechos.find(x => f >= x.f0 && f < x.f0 + x.n);
      return !!tr && tr.volume === 0 && (tr.tipo === "video" || tr.tipo === "audio");
    };
    const todos = agruparComFortes(texto ? ditas : ditas.filter(p => !mudo(p.s)), Math.max(1, porVez), quebra, fortes, impacto);
    return estilo === "marcada" ? emUmaLinha(todos) : estilo === "tarja" ? emUmaLinha(todos, layout.id === "youtube" ? 24 : 19) : todos;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [em, ate, texto, palavras, porVez, quebra, linha, estilo, layout.id, fortes.join("|"), impacto.join("|")]);
  const chaves = useMemo(() => new Set(destaques.flatMap(d => [d, ...d.split(/\s+/)]).map(plain)), [destaques]);
  const t = frame / FPS;
  const visivel = t >= em && t < ate + 0.2;
  // (H2) a página não atravessa um corte de cena: depois da última palavra dela (os 0,6 s em que fica à espera
  // da seguinte), uma tela cheia que entra, uma imagem que passa a encher o quadro ou outro trecho que começa
  // tiram a legenda da frase anterior (ficava "o prejuízo" sobre o clarão da virada e sobre o fechamento)
  const cortes = useMemo(() => (linha ? cortesDeCena(linha) : []), [linha]);
  const grupo = visivel
    ? grupos.find(g => {
        if (!(t >= g.de - 0.05 && t < g.ate)) return false;
        const dita = g.palavras[g.palavras.length - 1]!.e;
        return !cortes.some(c => c > dita - 0.02 && c <= t + 1e-6 && c < g.ate);
      })
    : undefined;

  /* Um cartão na faixa da legenda: ela sai INTEIRA de baixo dele (desce, ou sobe quando embaixo não cabe na
     margem do formato) e é desenhada por cima de todo cartão. A decisão é da PÁGINA (o grupo de palavras):
     vale todo cartão solto que divide algum instante com ela, medido parado (`Fantasma`), então a legenda
     nunca pula no meio de uma página (o `y()` do Documentário antigo, agora com a caixa de verdade). Uma
     tela cheia é chão e uma tela `longa` (o trilho dos capítulos) fica o vídeo todo: nenhuma das duas empurra.
     (2026-12-09) A legenda fixa (`fixa`: a mão a pôs ali) não sai de baixo de nada: cada página fica onde ela
     soltou (ped_2830f14f: solta em 61%, uma página ia para 24%, no rosto, e a seguinte para 64,7%). */
  const telas = TELAS as unknown as Record<string, { cheia?: boolean; cheiaSe?: unknown; sobreAImagem?: boolean; longa?: boolean; visualPadrao?: unknown } | undefined>;
  const de = grupo?.de, fim = grupo?.ate;
  const vizinhos = useMemo(
    () =>
      de === undefined || fim === undefined || !linha || fixa === true
        ? []
        : linha.cartoes.filter(o => o.id !== bloco?.id && o.tela !== "legenda" && !(estilo === "marcada" && noRecorte(o)) && o.segue !== "imagem" && !cheiaDe(o, telas) && !longaDe(o, telas) && o.em < Math.min(fim, de + 30) && o.ate + SAIDA_DO_CARTAO > de),
    // (`telas` é o registro: não muda)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [linha, bloco?.id, de, fim, fixa],
  );
  const palco = useRef<HTMLDivElement | null>(null);
  const caixa = useRef<HTMLDivElement | null>(null);
  const fantasmas = useRef(new Map<string, HTMLDivElement>());
  // `alvo`: para onde a página iria com todos os cartões dela na tela (medido); `desvio`: o de AGORA, que só
  // vale enquanto um deles está lá (`presenca`: desliza em 0,3 s, nunca pula; sem cartão, o lugar dela)
  const [alvo, setDesvio] = useState(0);
  const desvio = Math.round(alvo * presenca(t, vizinhos, 0.15));
  useLayoutEffect(() => {
    /** true = mediu (ou não há o que medir); false = o quadro ainda não tem tamanho */
    const medir = () => {
      const quadro = palco.current?.getBoundingClientRect();
      const minha = caixa.current?.getBoundingClientRect();
      if (!vizinhos.length || !caixa.current) {
        setDesvio(d => (d === 0 ? d : 0));
        return true;
      }
      if (!quadro || !minha || !quadro.height) return false;
      // tudo em px do desenho (o player do editor mostra o quadro em outra escala)
      const k = quadro.height / layout.height;
      const faixa = (r: DOMRect): Faixa => ({ top: (r.top - quadro.top) / k, bottom: (r.bottom - quadro.top) / k });
      const eu = faixa(minha);
      const cartoes: Faixa[] = [];
      for (const o of vizinhos) {
        const no = fantasmas.current.get(o.id);
        // a caixa marcada do cartão (a de verdade: base.tsx ancora um cartão alto pelo pé); sem marca, o que a tela desenhou
        const r = (no?.querySelector(`[data-bloco="${FANTASMA}${o.id}"]`) ?? no?.firstElementChild)?.getBoundingClientRect();
        // sem caixa (a tela não desenhou nada), sem largura em comum com a legenda, ou o quadro quase todo (é chão)
        if (!r || !r.height || r.right <= minha.left || r.left >= minha.right || r.height >= quadro.height * 0.85) continue;
        cartoes.push(faixa(r));
      }
      // (o lugar dela sem o desvio de agora: a conta não depende de onde ela já está. `data-desvio` é o que foi
      // DESENHADO: 0 onde a cena manda no lugar dela. Com o `desvio` calculado ali, cada medida desfazia a de antes e a
      // legenda se media sem fim: React #185, o arquivo não saía; ped_ac46a8cb, 2026-12-28)
      const atual = Number(caixa.current.dataset.desvio) || 0;
      const novo = Math.round(desviar({ top: eu.top - atual, bottom: eu.bottom - atual }, cartoes, layout.margem.top, layout.height - layout.margem.bottom, s(14)));
      setDesvio(d => (Math.abs(novo - d) >= 1 ? novo : d));
      return true;
    };
    if (!vizinhos.length) {
      medir();
      return;
    }
    // O Remotion monta a composição sem tamanho e só depois a põe no quadro, e a altura de um cartão depende
    // da fonte: mede agora (o caso de sempre, um quadro depois do outro) e de novo com o quadro no lugar e as
    // fontes chegadas; o render espera por essa medida.
    const mediu = medir();
    const espera = delayRender("a legenda mede os cartões");
    let vivo = true;
    let id = 0;
    let tentativas = 0;
    const solta = () => {
      if (vivo) continueRender(espera);
      vivo = false;
    };
    // (`flushSync`: a legenda já está no lugar quando quem mede o quadro, no mesmo quadro do navegador, olha)
    const olhar = () => {
      if (!vivo) return;
      let ok = false;
      flushSync(() => {
        ok = medir();
      });
      if (!ok && tentativas++ < 120) {
        id = requestAnimationFrame(olhar);
        return;
      }
      const fontes = typeof document === "undefined" ? undefined : document.fonts;
      if (!fontes || fontes.status === "loaded") return solta();
      // as fontes ainda chegando: mais uma medida com elas
      void fontes.ready
        .catch(() => undefined)
        .then(() => {
          if (!vivo) return;
          flushSync(() => void medir());
          solta();
        });
    };
    if (mediu && (typeof document === "undefined" || !document.fonts || document.fonts.status === "loaded")) solta();
    else id = requestAnimationFrame(olhar);
    return () => {
      cancelAnimationFrame(id);
      solta();
    };
  });
  // (2026-11-21, CONTRATO_PEDIDOS 96; o reel de um editor humano: a palavra gigante TOMA o lugar da legenda) com uma
  // `titulo` grande no quadro, a legenda sai daqueles segundos
  const gigante = !!linha?.cartoes.some(o => o.tela === "titulo" && !(o.campos as { forma?: unknown } | undefined)?.forma && !o.off && t >= o.em && t < o.ate);
  // (2026-12-22, CONTRATO_PEDIDOS 208) o cartão "Comenta a palavra" já escreve o que a fala diz ("Comenta GALERIA que a
  // equipe te ensina"): a página que está inteira nele não se escreve de novo ao lado (saía do cartão para a boca)
  const noCartao = !fixa && !!grupo && vizinhos.some(o => o.tela === "comentar" && jaEscrita(grupo.palavras.map(p => p.w), [o.campos?.rotulo, o.campos?.palavra, o.campos?.nota].filter(x => typeof x === "string").join(" ")));
  if (!visivel || !grupo || gigante || noCartao) return null;

  const youtube = layout.id === "youtube";
  // (CONTRATO_PEDIDOS 96, a tela dividida) a gravação numa caixa do quadro: a legenda que não diz a altura fica na
  // EMENDA (a beira da caixa do lado da parte livre), como nos reels de autoridade; na tela cheia, onde sempre ficou
  const q = !youtube ? linha?.trechoEm(t)?.quadro : undefined;
  const emenda = q
    ? (() => {
        const topo = ((q.y - q.a / 2) / 100) * layout.height;
        const pe = ((q.y + q.a / 2) / 100) * layout.height;
        return topo >= layout.height - pe ? topo : pe;
      })()
    : null;
  // no YouTube embaixo, acima dos controles do player (e acima dos botões quando eles estão lá); no
  // celular, no meio de baixo, ou acima da faixa das telas quando um cartão está aberto
  const posto = bloco && bloco.x !== undefined && bloco.y !== undefined;
  const k = (bloco?.tamanho ?? 100) / 100;
  // No YouTube com a gravação em pé (a pessoa numa coluna, o painel dos cartões ao lado: `layout.painel`), a
  // legenda que ficaria no meio do quadro cairia na borda entre os dois: ela fica no meio da PESSOA, que é
  // quem fala (e por cima da gravação a letra é clara, seja qual for o chão do painel).
  // (2026-12-09) a legenda fixa (a mão a pôs ali) fica onde o x e o y dela dizem: nem a pessoa, nem a emenda, nem o
  // peito, nem a faixa da conversa a tiram dali (o editor mostra a alça onde o documento diz)
  // (2026-12-22) a "marcada" segue a cena: com uma tela cheia ou o quadro dividido, o meio dela é o do quadro
  const cenaInteira = estilo === "marcada" && (!!linha?.trechoEm(t)?.quadro || !!linha?.cheias.some(o => t >= o.em && t < o.ate));
  const naPessoa = !fixa && !!layout.painel && !cenaInteira && (!posto || Math.abs(bloco.x! - 50) < 1);
  const meioDaPessoa = ((layout.pessoa.left + layout.pessoa.width / 2) / layout.width) * 100;
  // (2026-11-21, o reel de autoridade) numa peça de tela dividida, a legenda posta na emenda (o `y` dela na beira de
  // uma caixa de trecho, em %) desce para o peito nos trechos em tela cheia, como o editor humano medido fez: na
  // emenda ela cairia na boca. Posta em qualquer outro lugar, fica onde está.
  const emendaDe = (b: { y: number; a: number }) => (b.y - b.a / 2 >= 100 - (b.y + b.a / 2) ? b.y - b.a / 2 : b.y + b.a / 2);
  const naAlgumaEmenda = !fixa && posto && !youtube && !!linha?.trechos.some(o => o.quadro && Math.abs(emendaDe(o.quadro) - bloco.y!) <= 2);
  const peito = naAlgumaEmenda && !q;
  // (2026-11-27, o reel do Cliente A: a faixa da gravação subiu para a cabeça caber e a legenda ficou na emenda
  // velha, por cima da testa) a legenda posta numa emenda acompanha a emenda do trecho que toca: cada trecho
  // dividido pode ter a sua
  const naEmenda = naAlgumaEmenda && !!q && emenda !== null;
  // (2026-11-24) sobre a `conversa` em tela cheia (a de cima nesse segundo) a legenda fica na faixa que o fio
  // guarda para ela no pé da área livre, esteja onde estiver no resto do vídeo: em qualquer outra altura ela
  // cobre as mensagens, que são o que se lê ali
  const cheiaDeCima = youtube ? undefined : linha?.cheias.filter(o => t >= o.em && t < o.ate).sort((a, b) => b.em - a.em)[0];
  const telaDeCima = cheiaDeCima && linha?.cartoes.find(o => o.id === cheiaDeCima.id)?.tela;
  const naConversa = !fixa && telaDeCima === "conversa";
  // (2026-12-20) sobre um cartão da família em tela cheia (os que nascem nela, `visualPadrao`) a legenda fica na faixa
  // que eles guardam no pé (os 130 px de `useFamilia`): na altura de sempre, com duas linhas, ela cobria o pé do
  // desenho. Numa linha só enquanto a letra fica com 54 px ou mais; abaixo disso, duas linhas de 54, que cabem na faixa
  const u = Math.min(layout.width, layout.height) / 1080;
  const naFamilia = !fixa && !!telaDeCima && telas[telaDeCima]?.visualPadrao === "tela";
  const letras = grupo.palavras.reduce((n, p) => n + p.w.length + 1, 0);
  const aperto = naFamilia ? Math.min(1, Math.max(54 * u, Math.min(70 * u, (layout.width - 2 * s(46)) / (0.56 * letras))) / s(tamanho * 1.1)) : 1;
  const noPe = layout.height - layout.margem.bottom - 65 * u;
  // (2026-12-22, o reel de notícia medido) a "marcada" segue a cena: na tela dividida, em cima da faixa do título (ou na
  // emenda, sem faixa), nunca no rosto de quem fala; numa tela cheia, abaixo dos cartões; no resto, onde a puseram
  const recorte = estilo === "marcada" && emenda !== null ? linha?.cartoes.find(o => !o.off && noRecorte(o) && t >= o.em && t < o.ate) : undefined;
  const naCena = fixa || youtube || estilo !== "marcada" || naFamilia || naConversa ? null : emenda !== null ? (recorte?.y !== undefined ? recorte.y - (alturaDoRecorte(String((recorte.campos as { texto?: unknown }).texto ?? "")) / 2 + 52) * u * (100 / layout.height) : (emenda / layout.height) * 100) : cheiaDeCima ? NA_MESA : null;
  const pos: React.CSSProperties = naCena !== null
    ? { top: `${naCena}%`, transform: "translateY(-50%)" }
    : naFamilia
    ? { top: noPe, transform: "translateY(-50%)" }
    : naConversa
    ? { top: layout.height - layout.margem.bottom - faixaDaLegenda(layout.height) / 2 + desvio, transform: "translateY(-50%)" }
    : posto
    ? // num cartão com x e y no documento (o editor), o meio da legenda fica ali
      { left: `${naPessoa ? meioDaPessoa : bloco.x}%`, right: "auto", top: `calc(${peito ? NO_PEITO : naEmenda ? (emenda! / layout.height) * 100 : bloco.y}% + ${desvio}px)`, width: "max-content", translate: "-50% -50%", scale: String(k) }
    : altura !== undefined
      ? { top: Math.round(layout.height * Math.min(1, Math.max(0, altura))) + desvio, transform: "translateY(-50%)" }
      : youtube
        ? { bottom: layout.margem.bottom + (linha?.embaixoEm(t) ? s(110) : 0) - desvio }
        : emenda !== null
          ? { top: Math.round(emenda) + desvio, transform: "translateY(-50%)" }
          : { top: (linha?.cartaoEm(t) ? layout.coluna.top - s(150) : Math.round(layout.height * 0.62)) + desvio };

  // a tinta: a que o cartão diz; sem dizer, a do que está por baixo em `t` (`linha.tomEm`: a tela cheia de
  // cima pelo `tomDoChao` dela, a gravação = escuro, senão a cor do fundo da peça): chão claro = letra escura
  // (2026-11-23, o reels do Cliente A: com `contorno` 3 a legenda ficou de letra ESCURA dentro do anel PRETO
  // sobre a `conversa` clara, "nem dá pra ler") uma letra com anel já lê em qualquer chão: ela fica com a cor
  // dela; só a letra sem anel escurece sozinha no chão claro. Pedida escura com anel, o anel fica claro.
  const comAnel = contornoDito !== undefined && Number.isFinite(contornoDito) && contornoDito >= 1;
  const escuro = (tom ?? (!comAnel && !naPessoa && linha?.tomEm(t) === "claro" ? "escuro" : "claro")) === "escuro";
  // (2026-12-22) "marcada": o anel grosso é da cor da marca (escurecida quando ela é clara: a letra branca tem que ler)
  const marcada = estilo === "marcada";
  const contorno = contornoDito ?? (marcada && !escuro ? 5 : undefined);
  const corDestaque = corDestaqueDita ?? (marcada && !escuro ? "#ffd21f" : c.accent);
  const corDoAnel = escuro ? "#ffffff" : marcada ? (luminance(c.accent) > 0.25 ? mix(c.accent, "#0b0d18", 0.6) : c.accent) : "#000000";
  const acompanha = estilo === "acompanha";
  const naFrase = estilo === "frase";
  const degrau = estilo === "degrau";
  const tarja = estilo === "tarja";
  // (K8) a sombra escura da letra: a que o cartão diz (`sombra: true` ou `false`); sem dizer, ela existe
  // sobre uma FOTO ou um vídeo de apoio (ninguém sabe se a imagem é clara: o filme antigo de só voz escurecia a
  // metade de baixo de toda imagem, e sem isso a letra branca some num plano claro). Sobre a gravação de quem
  // fala e com o traço grosso dos cortes (que se lê sobre qualquer fundo) não há faixa
  const sombra = sombraDita ?? (!(contorno !== undefined && contorno >= 2) && !acompanha && !!linha?.apoioEm(t));
  // ("inteiro": o grupo numa linha só enquanto couber na largura do quadro, com 60 px de cada lado no celular)
  const inteiro = modo === "inteiro";
  // a palavra que ainda não foi dita guarda o lugar dela (a linha não anda)
  const guarda = acompanha || inteiro || naFrase || degrau || tarja || modo === "fixo";
  // a palavra mais comprida do grupo (a primeira delas, num empate)
  const maior = pintar === "maior" || (degrau && !grupo.palavras.some(p => chaves.has(plain(p.w)))) ? grupo.palavras.reduce((m, p, i) => (plain(p.w).length > plain(grupo.palavras[m]!.w).length ? i : m), 0) : -1;
  // "pontuacao": a vírgula e os dois-pontos do meio da frase ficam; só o ponto final não é escrito
  const escrita = (p: Palavra) => (quebra === "pontuacao" ? p.w.replace(/\.$/, "") : p.w.replace(/[.,;:]+$/, ""));
  // (2026-12-28, ped_b74631cd: "WHATSAPP" e "AUTONOMIA" cortadas na beira) uma palavra não quebra: a que não cabe na
  // largura do quadro diminui, e o grupo com ela, até caber inteira. A que cabe fica como sempre
  const caber = (corpo: number, peso: number) => {
    const largura = (naPessoa ? layout.pessoa.width - 2 * s(16) : layout.width - 2 * s(46)) / Math.max(1, k) - 2 * s(8);
    const maisLarga = Math.max(...grupo.palavras.flatMap(p => escrita(p).split(/\s+/)).map(w => medeLetra(caixaAlta ? w.toUpperCase() : w, familia, peso).direita));
    return Math.min(corpo, Math.floor((largura * 100) / Math.max(1, maisLarga)));
  };
  const agora = grupo.palavras.reduce((n, p, i) => (t >= p.s - 0.03 ? i : n), -1);
  // o traço: `contorno` é o anel que se vê em volta da letra; o traço do navegador é centrado na borda dela
  // (metade fica atrás do preenchimento), por isso o dobro
  const traco = contorno !== undefined && Number.isFinite(contorno) && contorno >= 0 ? { largura: s(contorno * 2), cor: corDoAnel } : { largura: s(2.5), cor: "rgba(8,10,20,.85)" };
  // Um anel GROSSO (`contorno` de 2 px ou mais) é feito de cópias da letra em volta dela, num círculo: a
  // quina sai redonda, como a do contorno do ASS dos cortes antigos. O traço do navegador faz a junção em
  // ponta e, grosso, solta farpas em cada quina de letra (M, N, V, A).
  const raio = contorno !== undefined && Number.isFinite(contorno) && contorno >= 2 ? s(contorno) : 0;
  const voltas = Math.min(48, Math.max(16, Math.ceil((2 * Math.PI * raio) / 1.5)));
  const anel = raio ? Array.from({ length: voltas }, (_, i) => `${(raio * Math.cos((2 * Math.PI * i) / voltas)).toFixed(2)}px ${(raio * Math.sin((2 * Math.PI * i) / voltas)).toFixed(2)}px 0 ${corDoAnel}`).join(", ") : "";
  return (
    <>
      {/* as cópias paradas só se medem: a opacidade zero vale para tudo dentro (um filho com `visibility: visible`
          não sai dela), e o `visibility` tira do quadro e do toque */}
      <div ref={palco} aria-hidden style={{ position: "absolute", inset: 0, visibility: "hidden", opacity: 0, pointerEvents: "none" }}>
        {vizinhos.map(o => (
          <Fantasma
            key={o.id}
            c={o}
            aoMontar={(id, no) => {
              if (no) fantasmas.current.set(id, no);
              else fantasmas.current.delete(id);
            }}
          />
        ))}
      </div>
      <div style={{ position: "absolute", ...(naPessoa ? { left: layout.pessoa.left, right: layout.width - layout.pessoa.left - layout.pessoa.width } : { left: 0, right: 0 }), ...pos, zIndex: 2, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        {/* (2026-11-17, o dono: "a legenda ficou com uma sombra bem estranha") a sombra é da LETRA clara
            (`emVolta`, abaixo), nunca mais uma faixa escura de lado a lado do quadro */}
        <div ref={caixa} data-desvio={naCena !== null || naFamilia ? 0 : desvio} {...(posto && naCena !== null ? marcaDaCaixa(bloco.id, 1, { x: 50, y: Math.round(naCena * 10) / 10 }) : posto && naFamilia ? marcaDaCaixa(bloco.id, 1, { x: 50, y: Math.round((noPe / layout.height) * 1000) / 10 }) : posto ? marcaDaCaixa(bloco.id, k, { x: bloco.x!, y: Math.round((bloco.y! + (desvio / layout.height) * 100) * 10) / 10 }) : marcaDaCaixa(bloco?.id))} style={{ display: "block", textAlign: "center", ...(tarja || (estilo === "marcada" && !grupo.forte) ? { whiteSpace: "nowrap" as const } : { textWrap: "balance" as const, /* a palavra mais larga que a caixa fica no meio, não escorre para a direita */ minWidth: "min-content" }), margin: `0 ${-s(8)}px`, maxWidth: naPessoa ? layout.pessoa.width - 2 * s(16) : layout.width - 2 * s(inteiro || grupo.forte || degrau || naFamilia || tarja || estilo === "marcada" ? 46 : naFrase ? 90 : 140) }}>
          {grupo.palavras.map((p, i) => {
            if (t < p.s - 0.03 && !guarda) return null;
            // "inteiro": o grupo já está lá, parado, do primeiro ao último quadro dele (a legenda dos cortes: nada
            // se mexe entre um grupo e o outro, só a cor)
            const forte = !!grupo.forte;
            if (tarja) return <NaTarja key={`${p.s}-${i}`} t={t} p={p} de={grupo.de} pinta={chaves.has(plain(p.w))} cor={escuro ? c.ink : cor} marca={corDestaque} familia={familia} corpo={s(tamanho)} vao={s(8)} caixaAlta={caixaAlta} />;
            const e = inteiro ? 1 : spr(frame, F(p.s - 0.03), degrau ? SPRINGS.glide : SPRINGS.pop);
            const dita = acende && t >= p.s && t < p.e;
            // (uma troca de duas palavras, "7 dias", é uma palavra só da legenda: pinta inteira)
            const partes = p.w.split(/\s+/).map(plain).filter(Boolean);
            const destaque = dita || chaves.has(plain(p.w)) || (partes.length > 1 && partes.every(x => chaves.has(x))) || (i === maior && (!degrau || plain(p.w).length >= 5));
            const daVoz = p.f ? vozes?.[p.f]?.cor : undefined;
            const corBase = daVoz ?? (escuro ? c.ink : cor);
            const corDela = grupo.impacto ? corImpacto : forte ? (corForte ?? corBase) : destaque ? corDestaque : acompanha && i !== agora ? (escuro ? "#9a9184" : "rgba(255,255,255,.62)") : corBase;
            const palavra = escrita(p);
            const escondida = !inteiro && !naFrase && t < p.s - 0.03;
            // "degrau": a palavra forte da dupla, grande, na serifada itálica (a letra do cartão em "tela cheia")
            const serifada = degrau && destaque && !forte;
            // a sombra pedida (ou a de sobre uma imagem): escura e macia em volta de cada letra clara, colada nela
            const emVolta = sombra && !escuro ? `, 0 ${s(2)}px ${s(3)}px rgba(8,10,20,.9), 0 0 ${s(22)}px rgba(8,10,20,.65)` : "";
            const corpo = s((youtube ? tamanho : tamanho * 1.1) * (forte ? FORTE_VEZES : serifada ? 1.5 : 1) * aperto);
            return (
              <span
                key={`${p.s}-${i}`}
                style={{
                  position: "relative",
                  fontFamily: serifada ? `${PLAYFAIR_ITALICA}, serif` : familia,
                  fontWeight: serifada ? 500 : naFrase ? 700 : acompanha && !destaque && i !== agora ? 600 : 800,
                  fontStyle: serifada || marcada ? "italic" : undefined,
                  fontSize: serifada ? corpo : caber(corpo, 800),
                  lineHeight: forte ? 1.02 : serifada ? 0.85 : degrau ? 1 : 1.18,
                  letterSpacing: serifada ? "-0.035em" : degrau ? "-0.05em" : undefined,
                  // (a letra de "degrau" já diz qual é a forte: a cor fica a do texto, e a da marca só quando o cartão diz)
                  color: serifada && corDestaque === c.accent ? corBase : corDela,
                  textTransform: caixaAlta ? "uppercase" : "none",
                  ...(escuro && contorno === undefined ? {} : acompanha && contorno === undefined ? { textShadow: `0 ${s(2)}px ${s(10)}px rgba(0,0,0,.6)${emVolta}` } : anel ? { textShadow: `${anel}, 0 ${s(4)}px ${s(16)}px rgba(0,0,0,.55)${emVolta}` } : { WebkitTextStroke: `${traco.largura}px ${traco.cor}`, paintOrder: "stroke fill", textShadow: `0 ${s(4)}px ${s(16)}px rgba(0,0,0,.55)${emVolta}` }),
                  opacity: escondida ? 0 : naFrase ? 0.42 + 0.58 * Math.min(1, Math.max(0, (t - p.s + 0.03) / 0.12)) : Math.min(1, e * 1.8),
                  // a frase forte chega de perto e borrada e assenta (como a do reel medido)
                  transform: naFrase ? undefined : degrau ? `translateY(${(1 - e) * s(34) + i * s(12)}px)` : acompanha ? `translateY(${(1 - e) * s(12)}px)` : forte ? `scale(${1.28 - 0.28 * e})` : `scale(${0.86 + 0.14 * e})`,
                  ...(forte && e < 0.98 ? { filter: `blur(${((1 - e) * s(7)).toFixed(2)}px)` } : null),
                  display: "inline-block",
                  // (H2) o vão entre as palavras é da palavra: a caixa é um parágrafo centrado com as linhas
                  // PARELHAS (`text-wrap: balance`; em flex a 2ª linha ficava com uma palavra órfã)
                  margin: `0 ${s(8)}px`,
                }}
              >
                {palavra}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
};
