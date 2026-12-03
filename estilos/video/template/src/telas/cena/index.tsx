import { useMemo } from "react";
import { F, ramp } from "../../take";
import { marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import type { TelaBase } from "../base";
import { usarJeito, type JeitoId } from "./jeito";
import { CenaView, type Passagem } from "./palco";
import { PecaView, type Tom } from "./peca";
import { defDe, type Peca } from "./pecas";
import { CHAO, completas, daCapa, jeitoDoVideo, passagens, semCobrirTitulo, type Ponto } from "./regras";

/* A cena desenhada: um palco de tela cheia (a noite, com um cone de luz e poeira, ou o papel, com uma
   grade clara) e, nele, peças desenhadas em código, cada uma entrando na palavra que a diz. É o filme do
   Ilustrado como DADO: um vídeo é uma fila de cartões `cena`, um por ideia; uma estação desenhada no meio
   de outro vídeo é um cartão só.

   Um cartão `cena` enche o quadro (x, y e tamanho do cartão não mudam nada). A passagem entre duas cenas
   coladas (uma acaba onde a outra começa) sai das duas: o mesmo tom funde em 6 quadros, com as peças
   levadas embora enquanto a seguinte aparece; tom diferente é corte seco (um palco claro meio fundido
   sobre um escuro mostra as peças escuras através dele); `mergulho` voa para dentro de um ponto e a cena
   seguinte abre dali. Sem cena colada, vale a passagem do cartão: "esmaecer" some em 0,4 s, o resto é
   corte. As regras (a caixa de cada peça, os sons, o que conferir) estão em regras.ts, sem desenho. */

export type CenaProps = TelaBase & {
  /** "escuro" (a noite: um cone de luz quente, poeira) ou "claro" (o papel, com uma grade clara) */
  tom?: Tom;
  /** onde fica o chão no palco escuro (a poça de luz), em unidades do palco; padrão 860 */
  chao?: number;
  /** para onde a câmera aproxima, devagar, durante a cena; padrão o meio do palco */
  foco?: Ponto;
  /** no fim a câmera mergulha neste ponto (uma etiqueta, um número) e a cena seguinte abre dele */
  mergulho?: Ponto;
  /** true: a primeira peça já está pousada no primeiro quadro da cena (a capa do vídeo) */
  capa?: boolean;
  pecas?: Peca[];
  /** o jeito de desenhar do VÍDEO: "estudio" (o de sempre; padrão), "recorte", "traco", "neon", "chapado". Um por vídeo:
      vale o da primeira cena, em todas (regras.ts `jeitoDoVideo`) */
  jeito?: JeitoId;
};

/** Quanto a passagem "esmaecer" do cartão leva (s). */
const ESMAECE = 0.4;

export const Cena: React.FC<CenaProps> = ({ em, ate, tom = "escuro", chao = CHAO, foco, mergulho, capa = false, pecas = [], jeito }) => {
  const linha = useLinha();
  // um vídeo tem um jeito só: o que a primeira cena dele diz vale para todas (uma cena solta, sem linha, o dela)
  usarJeito(linha ? jeitoDoVideo(linha.cartoes) : jeito);
  const bloco = useBloco();
  // o que o filme sabia e um cartão não: as cenas coladas a esta (a passagem) e que cena ela é (o lado
  // para onde a câmera deriva, a fase da flutuação de cada peça)
  const { i, entra, sai } = useMemo(() => {
    const cenas = (linha?.cartoes ?? []).filter(c => c.tela === "cena").map(c => ({ id: c.id, em: c.em, ate: c.ate, tom: (c.campos.tom as Tom | undefined) ?? "escuro", mergulho: !!c.campos.mergulho }));
    const k = cenas.findIndex(c => c.id === bloco?.id);
    return k < 0 ? { i: 0, entra: null, sai: null } : { i: k, ...passagens(cenas, k) };
  }, [linha, bloco?.id]);
  // (K4) uma peça de um projeto antigo sem um campo de que o desenho precisa não quebra o quadro: `completas`
  const postas = useMemo(() => semCobrirTitulo(completas(pecas, em)).pecas, [pecas, em]);
  const naCapa = useMemo(() => (capa ? daCapa(postas) : new Set<Peca>()), [capa, postas]);
  const a = F(em);
  const b = F(ate);
  // sem cena colada desse lado, a passagem é a do cartão: "esmaecer" some; qualquer outra é corte
  const aparece = entra === null && bloco?.entra === "esmaecer";
  const some = sai === null && bloco?.sai === "esmaecer";
  const opaca = (f: number) => (aparece ? ramp(f, a, a + F(ESMAECE)) : 1) * (some ? 1 - ramp(f, b, b + F(ESMAECE)) : 1);
  const corte: Passagem = "corte";
  const marca = (k: number) => `${bloco?.id ?? "cena"}:${k + 1}`;
  return (
    <CenaView
      i={i}
      de={em}
      ate={ate}
      tom={tom}
      chao={chao}
      entra={entra ?? corte}
      sai={sai ?? corte}
      mergulho={mergulho}
      foco={foco}
      some={aparece || some ? opaca : undefined}
      resto={some ? F(ESMAECE) : 0}
      caixa={marcaDaCaixa(bloco?.id, 1, { x: 50, y: 50 })}
      cobre={postas.map((p, k) => (defDe(p)?.inteira ? <PecaView key={k} p={p} def={defDe(p)} i={i * 7 + k} marca={marca(k)} /> : null))}
    >
      {postas.map((p, k) => (defDe(p) && !defDe(p).inteira ? <PecaView key={k} p={p} def={defDe(p)} i={i * 7 + k} capa={naCapa.has(p)} marca={marca(k)} /> : null))}
    </CenaView>
  );
};
