import { Component, useMemo } from "react";
import { Freeze, useCurrentFrame } from "remotion";
import { TELAS } from "../telas";
import { comListas } from "../telas/listas";
import { FPS, TintaDoCartaoCtx, useLayout } from "../theme";
import { batida, type EnfaseTipo } from "./enfase";
import { BlocoCtx, useLinha, type Bloco } from "./contexto";
import { LuzDoBloco } from "./luz_do_bloco";
import { Levados } from "./Levados";
import { NoLado } from "./NoLado";
import { Passa, temPassagemDaPeca } from "./passa";
import { camposNoTempo, origensNoQuadro, pontoDaImagem, transformDaJanela } from "./linha";
import type { Cartao } from "./tipos";
import { PalcoCtx, type Palco } from "../telas/palco_contexto";
import { IdentidadeCtx, type Identidade } from "../telas/identidade";
import { AparenciaCtx, peleDoVisual } from "../telas/aparencia";
import { Chega } from "./Chega";
import { LadoDaPessoaCtx } from "./atravessa";
import { frenteEm } from "./recorte";

const PALCO_ATIVO: Palco = { ativo: true };

/* Os cartões do documento: cada um é uma tela da biblioteca (src/telas) com os campos dela, desenhando
   só no seu tempo, por cima da gravação e das sobrepostas. Com x, y e tamanho no documento, a tela fica
   ali (telas/base.tsx, Lugar); sem eles, no lugar de sempre. */

/** Uma tela que quebra com os campos que recebeu não derruba o vídeo no player: ela some e o erro vai
    para quem pediu (o editor mostra). No render (estrito) o erro para tudo. */
class Limite extends Component<{ id: string; tela: string; aoErrar?: (texto: string) => void; children: React.ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() {
    return { erro: true };
  }
  componentDidCatch(error: Error) {
    this.props.aoErrar?.(`cartão ${this.props.id} (${this.props.tela}): ${error.message}`);
  }
  render() {
    return this.state.erro ? null : this.props.children;
  }
}

/** (2026-12-22) Um cartão sobre uma tela dividida (a gravação de lado a lado em cima ou embaixo): o véu de "só palavras"
    vira uma faixa em volta da letra, e nunca apaga uma das metades. */
const naDividida = (q: { l: number; a: number } | undefined) => !!q && q.l >= 99.5 && q.a <= 95;

/** Onde o cartão fica neste quadro. `segue: "imagem"`: x, y e tamanho são da imagem do trecho que toca, e
    acompanham a câmera (o cartão fica sobre o mesmo ponto da tela gravada durante um zoom). */
const useLugar = (c: Cartao): Pick<Bloco, "x" | "y" | "tamanho"> & { janela?: React.CSSProperties } => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  if (c.segue !== "imagem" || c.x === undefined || c.y === undefined) return { x: c.x, y: c.y, tamanho: c.tamanho };
  const t = frame / FPS;
  const trecho = linha.trechoEm(t);
  const m = trecho?.figura;
  // (2026-11-22) a imagem numa JANELA: o cartão é desenhado DENTRO da caixa dela, com o mesmo `transform` (a câmera
  // e a inclinação): x e y viram % da janela e o tamanho é o do documento (quem cresce é a caixa). Fica colado nela
  // de perto e de longe, inclinada ou de frente.
  if (trecho?.janela) {
    const b = trecho.caixa;
    return { x: c.x, y: c.y, tamanho: c.tamanho, janela: { position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, transformOrigin: "0 0", transform: transformDaJanela(b, linha.camera(t), trecho.janela, t), pointerEvents: "none" } };
  }
  const dims = m && m.largura && m.altura ? { W: m.largura, H: m.altura } : linha.dims;
  const p = pontoDaImagem(linha.layout, trecho?.caixa ?? linha.layout.pessoa, dims, linha.camera(t), c.x, c.y, trecho?.quadro?.foco);
  return { x: p.x, y: p.y, tamanho: (c.tamanho ?? 100) * p.escala };
};

/** (motion, 2026-11-14) The card's emphasis (`enfase.ts`): scale, turn and shift around its own center, its
    opacity, and the band of light that crosses only what the card draws (an SVG filter: the band is cut by
    the card's own alpha). The layer exists on EVERY frame of the card, never only inside the beat: a frame
    exactly at rest drawn by another path was a different thread, and a loop jumped on it (personagem). */
const ComEnfase: React.FC<{ id: string; tipo: EnfaseTipo; em: number; x?: number; y?: number; children: React.ReactNode }> = ({ id, tipo, em, x, y, children }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const b = batida(tipo, frame / FPS - em);
  const menor = Math.min(layout.width, layout.height);
  const ox = x ?? 50;
  const oy = y ?? 50;
  const filtro = `brilho-${id.replace(/[^\w-]/g, "")}`;
  const largura = layout.width * 0.09;
  const faixaX = (ox / 100) * layout.width + (b.brilho - 0.5) * layout.width * 0.7 - largura / 2;
  return (
    <div
      data-enfase={tipo}
      style={{
        position: "absolute",
        inset: 0,
        transformOrigin: `${ox}% ${oy}%`,
        willChange: "transform",
        transform: `translate(${(b.x * menor).toFixed(2)}px, ${(b.y * menor).toFixed(2)}px) rotate(${b.rot.toFixed(3)}deg) scale(${b.s.toFixed(4)})`,
        opacity: b.opacidade,
        filter: b.brilho >= 0 ? `url(#${filtro})` : undefined,
      }}
    >
      {b.brilho >= 0 && (
        <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
          <defs>
            <filter id={filtro} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={0} y={0} width={layout.width} height={layout.height} colorInterpolationFilters="sRGB">
              <feFlood floodColor="#ffffff" floodOpacity={0.45} x={faixaX} y={0} width={largura} height={layout.height} result="faixa" />
              <feGaussianBlur in="faixa" stdDeviation={largura * 0.3} result="macia" />
              {/* só o que o cartão desenha sólido: a sombra dele (alfa baixo) fica de fora */}
              <feComponentTransfer in="SourceAlpha" result="solido">
                <feFuncA type="linear" slope={8} intercept={-7} />
              </feComponentTransfer>
              <feComposite in="macia" in2="solido" operator="in" result="luz" />
              <feComposite in="luz" in2="SourceGraphic" operator="arithmetic" k1={0} k2={1} k3={1} k4={0} />
            </filter>
          </defs>
        </svg>
      )}
      {children}
    </div>
  );
};

const UmCartao: React.FC<{ c: Cartao; estrito: boolean; aoErrar?: (texto: string) => void }> = ({ c, estrito, aoErrar }) => {
  const frame = useCurrentFrame();
  const linhaDaPeca = useLinha();
  const daTela = (TELAS as unknown as Record<string, { Tela: React.FC<Record<string, unknown>>; listas?: string[] }>)[c.tela];
  const Tela = daTela?.Tela;
  // (K8) uma lista declarada pela tela que não chegou como lista vira lista vazia: o quadro não quebra com
  // "itens.map is not a function" (quem recusa o campo errado é a ferramenta)
  const campos = useMemo(() => comListas(camposNoTempo(c.campos, c.em), daTela?.listas ?? []), [c.campos, c.em, daTela]);
  const lugar = useLugar(c);
  const { janela } = lugar;
  // (2026-12-20, CONTRATO_PEDIDOS 192) um cartão solto em "Tela cheia" fica no meio da área segura do quadro, como toda tela cheia
  const { width, height, margem } = useLayout();
  const solto = c.vale?.visual === "tela" && !c.vale.jaCheia;
  // (o tamanho do cartão é o da caixa dele: a 170% a tela cheia saía do quadro; ele volta com outro visual)
  const tamanho = solto ? 100 : lugar.tamanho;
  const x = solto ? (100 * (margem.left + width - margem.right)) / 2 / width : lugar.x;
  const y = solto ? (100 * (margem.top + height - margem.bottom)) / 2 / height : lugar.y;
  // (peças, 2026-11-15) o que a pessoa mudou nas peças do cartão: cada <Pedaco> da tela lê a sua (telas/base.tsx)
  const bloco = useMemo<Bloco>(
    () => ({ id: c.id, x, y, tamanho, entra: c.entra, sai: c.sai, entraDur: c.entraDur, saiDur: c.saiDur, entraForca: c.entraForca, em: c.em, ...(c.pedacos ? { pedacos: c.pedacos } : {}), ...(c.finalQuadros ? { finalQuadros: c.finalQuadros } : {}), ...(c.vale?.entra ? { chega: true as const } : {}) }),
    [c.id, x, y, tamanho, c.entra, c.sai, c.entraDur, c.saiDur, c.entraForca, c.em, c.pedacos, c.finalQuadros, c.vale?.entra],
  );
  // (2026-12-20, CONTRATO_PEDIDOS 192) a aparência que a pessoa escolheu (a linha resolveu: `vale`): a pele pela ficha e
  // pela tinta, e a chegada pela camada em volta. Sem escolha, nada disto existe no cartão
  // (sem `useMemo`: a pele sai da marca que vale neste quadro, que não é dependência de nada aqui)
  const pele = c.vale?.visual ? peleDoVisual(c.vale.visual, c.vale.naCor) : undefined;
  if (!Tela) return null;
  // (o campo `identidade` do cartão: o pedido do cliente por cima do estilo do produto da conta)
  const semPele = (
    <IdentidadeCtx.Provider value={(c.campos as { identidade?: Identidade } | undefined)?.identidade}>
      <Tela {...campos} em={c.em} ate={c.ate} />
    </IdentidadeCtx.Provider>
  );
  const naTela = c.vale ? (
    <AparenciaCtx.Provider value={{ ...c.vale, pele }}>
      <TintaDoCartaoCtx.Provider key={c.vale.visual ?? "casa"} value={pele?.tinta ?? null}>{semPele}</TintaDoCartaoCtx.Provider>
    </AparenciaCtx.Provider>
  ) : (
    semPele
  );
  // dentro da janela: a caixa dela é o chão do cartão, e o palco é quem tem a perspectiva
  const desenho = janela ? (
    <div data-na-janela style={janela}>
      <PalcoCtx.Provider value={PALCO_ATIVO}>{naTela}</PalcoCtx.Provider>
    </div>
  ) : (
    naTela
  );
  // (motion) a card with an emphasis is drawn inside it on every frame; one without stays exactly as before
  const chegando = c.vale ? (
    <TintaDoCartaoCtx.Provider value={pele?.tinta ?? null}>
      <Chega tipo={c.vale.entra} visual={c.vale.visual} jaCheia={c.vale.jaCheia} semMoldura={c.vale.semMoldura} chao={c.vale.naCor ? pele?.ficha.chao?.degrade : undefined} tinta={c.vale.naCor ? pele?.tinta.paleta.ink : undefined} ordem={c.vale.ordem} sai={c.sai} naEmenda={naDividida(linhaDaPeca?.trechoEm(c.em + 0.05)?.quadro)} emenda={c.vale.emenda} em={c.em} ate={c.ate} x={x ?? 50} y={y ?? 50}>
        {desenho}
      </Chega>
    </TintaDoCartaoCtx.Provider>
  ) : (
    desenho
  );
  const tela = c.enfase ? (
    <ComEnfase id={c.id} tipo={c.enfase.tipo} em={c.em + c.enfase.em} x={x} y={y}>
      {chegando}
    </ComEnfase>
  ) : (
    chegando
  );
  // (2026-12-07, CONTRATO_PEDIDOS 152) a passagem que nasce da peça, por fora da ênfase; sem ela, o de sempre
  const passada = temPassagemDaPeca(c) ? <Passa c={c}>{tela}</Passa> : tela;
  return (
    <BlocoCtx.Provider value={bloco}>
      {/* (CONTRATO_PEDIDOS 153) o cartão que troca para o lado (sem `aoLado`, nada muda) */}
      <NoLado aoLado={c.aoLado} em={c.em} x={x ?? 50} y={y ?? 50} t={frame / FPS}>
      {/* (CONTRATO_PEDIDOS 150) o bloco que se desfaz em pontinhos e a luz que apaga: luz_do_bloco.tsx */}
      <LuzDoBloco b={c} x={x} y={y}>
      {estrito ? passada : (
        // os campos mudaram: a tela tenta de novo
        <Limite key={JSON.stringify([c.campos, c.pedacos ?? null])} id={c.id} tela={c.tela} aoErrar={aoErrar}>
          {passada}
        </Limite>
      )}
      </LuzDoBloco>
      </NoLado>
    </BlocoCtx.Provider>
  );
};

/** (2026-12-07, CONTRATO_PEDIDOS 152) As origens de quem nasce de uma peça (`linha.nascem`, um `vira` ou uma íris):
    enquanto a passagem dura, uma CÓPIA escondida do cartão de origem fica na página, congelada no quadro antes do corte
    (`Freeze` por fora: ela monta já parada), com o id "~<id>" (o editor não mede quem começa com "~", Peca.tsx), para a
    passagem medir onde a peça estava (peca/passa.tsx, Veu.tsx). Ela é muda: nenhuma tela tem áudio, e ela não aparece. */
const Origens: React.FC<{ estrito: boolean }> = ({ estrito }) => {
  const linha = useLinha()!;
  const frame = useCurrentFrame();
  return (
    <div data-origens style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} aria-hidden>
      {origensNoQuadro(linha, frame).map(o => (
        <Freeze key={o.nasce} frame={o.congelaEm}>
          <UmCartao c={o.copia} estrito={estrito} />
        </Freeze>
      ))}
    </div>
  );
};

/** Uma tela que atravessa a pessoa (`atravessa` no tela.json: a chuva; peca/atravessa.ts). */
const atravessa = (tela: string) => (TELAS as unknown as Record<string, { atravessa?: boolean }>)[tela]?.atravessa === true;

/** (2026-12-10) A metade de PERTO de cada tela que atravessa a pessoa, por cima da pessoa recortada (Peca.tsx, logo
    depois de `PessoasNaFrente`); a de longe ficou entre os cartões. A cópia leva "~" no id: nunca é medida duas
    vezes (Peca.tsx, `medir`), e a tela sorteia pelo id sem o "~" (as duas metades são da mesma chuva). Sem a pessoa
    recortada, as duas metades ficam juntas sobre a gravação: no caminho rápido também (esta camada não depende dele). */
export const NaFrenteDaPessoa: React.FC<{ estrito: boolean }> = ({ estrito }) => {
  const linha = useLinha()!;
  const frame = useCurrentFrame();
  const atravessam = linha.pilha.filter(c => atravessa(c.tela));
  const legendas = legendaPorCima(linha, frame) ? linha.pilha.filter(c => c.tela === LEGENDA && !linha.cheias.some(x => x.id === c.id)) : [];
  if (!atravessam.length && !legendas.length) return null;
  return (
    <>
      {atravessam.length > 0 && <LadoDaPessoaCtx.Provider value="frente">{atravessam.map(c => <UmCartao key={`~${c.id}`} c={{ ...c, id: `~${c.id}` }} estrito={estrito} />)}</LadoDaPessoaCtx.Provider>}
      {legendas.map(c => <UmCartao key={c.id} c={c} estrito={estrito} />)}
    </>
  );
};

const LEGENDA = "legenda";

/** (2026-12-11) A legenda é lida: com a pessoa recortada na frente dos cartões (o título que passa para trás dela, as
    cartas), ela sai de entre os cartões e é desenhada por cima da pessoa (`NaFrenteDaPessoa`), nunca atrás do peito
    dela. Só nos quadros em que um pedaço recortado desenha (`frenteEm`); fora deles, entre os cartões, como sempre. */
const legendaPorCima = (linha: NonNullable<ReturnType<typeof useLinha>>, frame: number) => frenteEm(linha.pessoas, frame / FPS, FPS) > 0;

export const Cartoes: React.FC<{ estrito: boolean; aoErrar?: (texto: string) => void; sobreAsCheias?: React.ReactNode }> = ({ estrito, aoErrar, sobreAsCheias }) => {
  const linha = useLinha()!;
  const frame = useCurrentFrame();
  const cheias = new Set(linha.cheias.map(c => c.id));
  // a legenda por cima da pessoa na frente vai em `NaFrenteDaPessoa`, não aqui
  const porCima = legendaPorCima(linha, frame);
  const um = (c: Cartao) =>
    atravessa(c.tela) ? (
      <LadoDaPessoaCtx.Provider key={c.id} value="atras">
        <UmCartao c={c} estrito={estrito} aoErrar={aoErrar} />
      </LadoDaPessoaCtx.Provider>
    ) : (
      <UmCartao key={c.id} c={c} estrito={estrito} aoErrar={aoErrar} />
    );
  return (
    <>
      {/* as telas cheias por baixo: a legenda e o selo ficam por cima de toda cena (linha.ts, pilhaDe) */}
      {linha.pilha.filter(c => cheias.has(c.id)).map(um)}
      {/* o selo solto da marca (PorCima, `soltas`): acima de toda tela cheia, abaixo dos cartões soltos */}
      {sobreAsCheias}
      {/* o que uma tela cheia leva para a outra numa viagem: por cima das duas, por baixo dos cartões soltos */}
      {linha.levas.length > 0 && <Levados />}
      {/* (152) as origens de quem nasce de uma peça, escondidas e paradas */}
      {linha.nascem.length > 0 && <Origens estrito={estrito} />}
      {linha.pilha.filter(c => !cheias.has(c.id) && !(porCima && c.tela === LEGENDA)).map(um)}
    </>
  );
};
