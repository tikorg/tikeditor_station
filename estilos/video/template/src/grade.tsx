/*
 * (2026-12-20, CONTRATO_PEDIDOS 192; o dono: "tem que deixar o usuário decidir isso mostrando exemplos de como vai ficar
 * no editor") A GRADE de exemplos: cada opção do visual dos cartões (e da legenda) é um pedacinho do vídeo da PESSOA, se
 * mexendo: o cartão dela, na marca dela, por cima de um quadro da gravação dela. Uma página só para a grade inteira: o
 * painel põe este <iframe> por baixo dos botões dele e diz onde cada um está (`celulas`, em px da página).
 *
 * Cada célula é a peça de verdade (`Peca`, o mesmo código do player e do arquivo final) num quadro parado por vez
 * (`Thumbnail`), e um relógio só anda todas: 30 quadros por segundo, só as que estão à vista. Nenhum vídeo toca aqui: a
 * gravação entra como UMA foto, tirada do arquivo que a página já tem (ou do link dele).
 */
import { Thumbnail } from "@remotion/player";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { enderecoDe } from "./peca/contexto";
import { linhaDe } from "./peca/linha";
import { Peca } from "./peca/Peca";
import type { Documento, Midia, PecaVideo } from "./peca/tipos";
import { TELAS } from "./telas";
import { FPS } from "./theme";

export type CelulaDaGrade = {
  id: string;
  /** onde ela fica na página, em px */
  x: number;
  y: number;
  l: number;
  a: number;
  /** o canto arredondado dela, em px (o botão do painel fica por cima, no mesmo lugar) */
  raio?: number;
  /** o que muda da peça de base: os cartões dela e o visual */
  cartoes: PecaVideo["cartoes"];
  aparencia?: PecaVideo["aparencia"];
  /** a altura do quadro que fica no meio da célula, em % (um recorte da largura toda) */
  foco?: number;
  /** os segundos que ela repete, o quadro parado (movimento reduzido) e quanto espera para começar */
  ciclo: [number, number];
  parado: number;
  atraso?: number;
};
export type PedidoDaGrade = Documento & {
  /** o quadro da gravação que fica por baixo: a imagem dele (quem a tira do vídeo é o painel) e o trecho da peça que
      a mostra (a célula a põe no mesmo lugar: a coluna do vídeo deitado, a tela dividida, a janela) */
  quadro?: { midia: string; trecho?: string } | null;
  celulas: CelulaDaGrade[];
  /** false = parada (movimento reduzido) */
  anda?: boolean;
};

const QUADRO = "~quadro";

/** Onde e como a peça mostra a gravação, sem os tempos nem as passagens do trecho. */
const comoNaPeca = (peca: PecaVideo, trecho: string | undefined): Partial<PecaVideo["trechos"][number]> => {
  const dela = peca.trechos.find(t => t.id === trecho);
  if (!dela) return { encaixe: "cobrir" };
  const { encaixe, quadro, filtro, escuro, janela } = dela;
  return { encaixe, quadro, filtro, escuro, janela };
};

const Celula = memo<{ c: CelulaDaGrade; base: Documento; quadro: Midia | null; trecho?: string; frame: number; aoVer: (id: string, ve: boolean) => void }>(({ c, base, quadro, trecho, frame, aoVer }) => {
  const caixa = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const no = caixa.current;
    if (!no) return;
    const vigia = new IntersectionObserver(([e]) => aoVer(c.id, !!e?.isIntersecting));
    vigia.observe(no);
    return () => vigia.disconnect();
  }, [c.id, aoVer]);

  const ate = Math.max(c.ciclo[1], ...c.cartoes.map(o => o.ate)) + 1;
  // (o texto da célula e não o objeto: o painel manda a grade de novo a cada medida, e o desenho só muda quando ela muda)
  const chave = JSON.stringify([c.cartoes, c.aparencia]);
  const doc = useMemo<Documento>(
    () => ({
      ...base,
      midias: quadro ? { ...base.midias, [QUADRO]: quadro } : base.midias,
      peca: {
        ...base.peca,
        ...(quadro ? {} : { fundo: "vivo:escuro" }),
        trechos: [{ ...comoNaPeca(base.peca, trecho), id: "g", ...(quadro ? { midia: QUADRO } : {}), de: 0, ate, velocidade: 1, volume: 0 }],
        zooms: [],
        sobre: [],
        musicas: [],
        efeitos: [],
        bipes: undefined,
        pessoas: undefined,
        cartoes: c.cartoes,
        aparencia: c.aparencia,
      } as PecaVideo,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chave, base, quadro, trecho, ate],
  );
  const linha = useMemo(() => linhaDe(doc, TELAS), [doc]);
  const { width, height } = linha.layout;
  // (2 px a mais: o quadro é desenhado em pixels inteiros, e sem eles sobra um fio na beira da célula)
  const largo = c.l + 2;
  const alto = height * (largo / width);
  const topo = Math.max(Math.min(0, c.a - alto), Math.min(0, c.a / 2 - (alto * (c.foco ?? 50)) / 100));
  return (
    <div ref={caixa} data-celula={c.id} style={{ position: "absolute", left: c.x, top: c.y, width: c.l, height: c.a, overflow: "hidden", borderRadius: c.raio, background: "#120b1c" }}>
      <div style={{ position: "absolute", left: -1, top: alto < c.a ? (c.a - alto) / 2 : topo, width: largo, height: alto }}>
        <Thumbnail
          component={Peca as React.FC<Record<string, unknown>>}
          inputProps={doc as unknown as Record<string, unknown>}
          frameToDisplay={Math.min(linha.total - 1, Math.max(0, frame))}
          durationInFrames={linha.total}
          fps={FPS}
          compositionWidth={width}
          compositionHeight={height}
          style={{ width: largo, height: alto }}
          errorFallback={() => null}
        />
      </div>
    </div>
  );
});

export const Grade: React.FC<{ pedido: PedidoDaGrade; aoPronta: () => void }> = ({ pedido, aoPronta }) => {
  const { celulas, quadro: de, anda = true, peca, midias, pecas, marca, faces } = pedido;
  // (o painel manda o pedido inteiro a cada medida: a peça de base só muda quando o que ela diz muda)
  const chave = JSON.stringify([peca, marca, faces, Object.keys(midias ?? {})]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const base = useMemo<Documento>(() => ({ peca, midias, pecas, marca, faces }), [chave]);

  const imagem = de ? midias?.[de.midia] : undefined;
  const quadro = useMemo<Midia | null>(
    () => (imagem?.tipo === "imagem" && enderecoDe(imagem) ? { ...imagem, id: QUADRO } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [imagem?.id, imagem && enderecoDe(imagem)],
  );

  // um relógio só, a 30 quadros por segundo; parado com a página escondida (o navegador já não chama)
  const [agora, setAgora] = useState(0);
  const aVista = useRef(new Set<string>());
  const aoVer = useRef((id: string, ve: boolean) => void (ve ? aVista.current.add(id) : aVista.current.delete(id))).current;
  useEffect(() => {
    aoPronta();
    if (!anda) return;
    let id = 0;
    let t0 = 0;
    let antes = -1;
    const passo = (t: number) => {
      t0 ||= t;
      const n = Math.floor(((t - t0) / 1000) * FPS);
      if (n !== antes && aVista.current.size) setAgora((antes = n));
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [anda, aoPronta]);

  const ultimo = useRef(new Map<string, number>()).current;
  return (
    <>
      {celulas.map(c => {
        const [a, b] = c.ciclo;
        let frame = Math.round(c.parado * FPS);
        if (anda) {
          const volta = Math.max(1, Math.round((b - a) * FPS));
          frame = Math.round(a * FPS) + ((agora + Math.round((c.atraso ?? 0) * FPS)) % volta);
          // fora da vista, ela fica no quadro em que estava
          if (!aVista.current.has(c.id) && ultimo.has(c.id)) frame = ultimo.get(c.id)!;
        }
        ultimo.set(c.id, frame);
        return <Celula key={c.id} c={c} base={base} quadro={quadro} trecho={de?.trecho} frame={frame} aoVer={aoVer} />;
      })}
    </>
  );
};
