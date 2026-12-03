import { Component, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { TELAS } from "../telas";
import { comListas } from "../telas/listas";
import { FPS, useLayout } from "../theme";
import { batida, type EnfaseTipo } from "./enfase";
import { BlocoCtx, useLinha, type Bloco } from "./contexto";
import { Levados } from "./Levados";
import { camposNoTempo, pontoDaImagem, transformDaJanela } from "./linha";
import type { Cartao } from "./tipos";
import { PalcoCtx, type Palco } from "../telas/palco_contexto";
import { IdentidadeCtx, type Identidade } from "../telas/identidade";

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
  const daTela = (TELAS as unknown as Record<string, { Tela: React.FC<Record<string, unknown>>; listas?: string[] }>)[c.tela];
  const Tela = daTela?.Tela;
  // (K8) uma lista declarada pela tela que não chegou como lista vira lista vazia: o quadro não quebra com
  // "itens.map is not a function" (quem recusa o campo errado é a ferramenta)
  const campos = useMemo(() => comListas(camposNoTempo(c.campos, c.em), daTela?.listas ?? []), [c.campos, c.em, daTela]);
  const { x, y, tamanho, janela } = useLugar(c);
  // (peças, 2026-11-15) o que a pessoa mudou nas peças do cartão: cada <Pedaco> da tela lê a sua (telas/base.tsx)
  const bloco = useMemo<Bloco>(
    () => ({ id: c.id, x, y, tamanho, entra: c.entra, sai: c.sai, entraDur: c.entraDur, saiDur: c.saiDur, entraForca: c.entraForca, em: c.em, ...(c.pedacos ? { pedacos: c.pedacos } : {}), ...(c.finalQuadros ? { finalQuadros: c.finalQuadros } : {}) }),
    [c.id, x, y, tamanho, c.entra, c.sai, c.entraDur, c.saiDur, c.entraForca, c.em, c.pedacos, c.finalQuadros],
  );
  if (!Tela) return null;
  // (o campo `identidade` do cartão: o pedido do cliente por cima do estilo do produto da conta)
  const naTela = (
    <IdentidadeCtx.Provider value={(c.campos as { identidade?: Identidade } | undefined)?.identidade}>
      <Tela {...campos} em={c.em} ate={c.ate} />
    </IdentidadeCtx.Provider>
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
  const tela = c.enfase ? (
    <ComEnfase id={c.id} tipo={c.enfase.tipo} em={c.em + c.enfase.em} x={x} y={y}>
      {desenho}
    </ComEnfase>
  ) : (
    desenho
  );
  return (
    <BlocoCtx.Provider value={bloco}>
      {estrito ? tela : (
        // os campos mudaram: a tela tenta de novo
        <Limite key={JSON.stringify([c.campos, c.pedacos ?? null])} id={c.id} tela={c.tela} aoErrar={aoErrar}>
          {tela}
        </Limite>
      )}
    </BlocoCtx.Provider>
  );
};

export const Cartoes: React.FC<{ estrito: boolean; aoErrar?: (texto: string) => void; sobreAsCheias?: React.ReactNode }> = ({ estrito, aoErrar, sobreAsCheias }) => {
  const linha = useLinha()!;
  const cheias = new Set(linha.cheias.map(c => c.id));
  const um = (c: Cartao) => <UmCartao key={c.id} c={c} estrito={estrito} aoErrar={aoErrar} />;
  return (
    <>
      {/* as telas cheias por baixo: a legenda e o selo ficam por cima de toda cena (linha.ts, pilhaDe) */}
      {linha.pilha.filter(c => cheias.has(c.id)).map(um)}
      {/* o selo solto da marca (PorCima, `soltas`): acima de toda tela cheia, abaixo dos cartões soltos */}
      {sobreAsCheias}
      {/* o que uma tela cheia leva para a outra numa viagem: por cima das duas, por baixo dos cartões soltos */}
      {linha.levas.length > 0 && <Levados />}
      {linha.pilha.filter(c => !cheias.has(c.id)).map(um)}
    </>
  );
};
