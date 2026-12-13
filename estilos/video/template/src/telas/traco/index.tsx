import { useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { F } from "../../take";
import { FPS, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { useImagem } from "../cursor/imagem";
import { CheckAMao, CirculoAMao, EscritaAMao, larguraDaMao, letrasDe, quadrosDaEscrita, semente, SetaAMao, SublinhadoAMao, type FormaDaSeta, type Grossura } from "../mao";
import { useTomDoChao } from "../pecas_do_cartao";

/* (2026-12-07, dynamic edit E1/E2/E5) Uma palavra, uma seta e/ou uma marca escritas à mão POR CIMA de qualquer coisa: a
   palavra aparece letra a letra, a seta se desenha da palavra para o que ela aponta, o ✓ (ou o ✗, o círculo, o
   sublinhado) se faz depois. Fica preso a um ponto (x e y do cartão, em % do quadro; `segue: "imagem"` acompanha
   a câmera) e outro cartão por baixo é o uso. Nada aqui faz som (medido: a escrita é calada). */

export type DirecaoDaSeta = "nenhuma" | "baixo" | "cima" | "esquerda" | "direita" | "baixo-direita" | "baixo-esquerda" | "cima-direita" | "cima-esquerda";

export type TracoProps = TelaBase & {
  /** a palavra (ou frase curta) escrita à mão (opcional: só a seta ou só a marca) */
  texto?: string;
  /** para onde a seta aponta, saindo da palavra (sem palavra, do ponto do cartão); padrão "nenhuma" */
  seta?: DirecaoDaSeta;
  /** o desenho da seta: "curva" (o gancho, padrão), "onda" (a linha ondulada) ou "reta" */
  forma?: FormaDaSeta;
  /** o comprimento da seta, em % do lado menor do quadro (padrão 11) */
  comprimento?: number;
  /** a marca à mão: "check" (✓), "x" (✗), "circulo" (em volta da palavra, ou de uma caixa de `largura` × `altura`),
      "sublinhado" (embaixo da palavra) ou "nenhuma" (padrão) */
  marca?: "nenhuma" | "check" | "x" | "circulo" | "sublinhado";
  /** o círculo sem palavra: a caixa em volta da qual ele passa, em % da largura e da altura do quadro (ou da imagem) */
  largura?: number;
  altura?: number;
  /** a tinta: "#rrggbb"; sem dizer, segue o chão (branca sobre vídeo e fundo escuro, escura sobre o claro). Só #rrggbb: o
      campo é uma cor no editor (`tipo: "cor"`), que não sabe dizer "marca" */
  cor?: string;
  /** a letra: em % do lado menor do quadro (padrão 7) */
  corpo?: number;
  /** "marcador" (padrão, o traço grosso) ou "caneta" (fino) */
  grossura?: Grossura;
  /** quanto a palavra leva para ser escrita (s); sem isso ~1 letra por quadro */
  escrever?: number;
  /** quando a seta começa (segundos do vídeo); sem isso, logo depois da palavra */
  setaEm?: number;
  /** quando a marca se faz; sem isso, logo depois da seta (ou da palavra) */
  marcaEm?: number;
};

const hex = (cor: unknown): cor is string => typeof cor === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cor);

/** A direção de cada seta (o vetor) e de onde ela sai da palavra (em % da caixa da palavra). */
const DIRECOES: Record<Exclude<DirecaoDaSeta, "nenhuma">, { v: [number, number]; sai: [number, number] }> = {
  baixo: { v: [0, 1], sai: [50, 100] },
  cima: { v: [0, -1], sai: [50, 0] },
  direita: { v: [1, 0], sai: [100, 55] },
  esquerda: { v: [-1, 0], sai: [0, 55] },
  "baixo-direita": { v: [0.72, 0.7], sai: [100, 50] },
  "baixo-esquerda": { v: [-0.72, 0.7], sai: [0, 50] },
  "cima-direita": { v: [0.72, -0.7], sai: [100, 40] },
  "cima-esquerda": { v: [-0.72, -0.7], sai: [0, 40] },
};

/** Os quadros de cada traço, do jeito que a tela os faz: a prévia, a conferência e os sons contam igual. */
export const tempoDoTraco = (p: Pick<TracoProps, "em" | "texto" | "seta" | "escrever" | "setaEm" | "marcaEm">) => {
  const at = F(p.em);
  const texto = typeof p.texto === "string" ? p.texto.trim() : "";
  const escrita = texto ? quadrosDaEscrita(letrasDe(texto), p.escrever) : 0;
  const temSeta = !!p.seta && p.seta !== "nenhuma";
  const seta = p.setaEm !== undefined ? F(p.setaEm) : texto ? at + escrita + 2 : at;
  const marca = p.marcaEm !== undefined ? F(p.marcaEm) : temSeta ? seta + 11 : texto ? at + escrita + 2 : at;
  return { at, escrita, seta, marca };
};

export const Traco: React.FC<TracoProps> = ({ em, ate, texto: cru, seta = "nenhuma", forma = "curva", comprimento = 11, marca = "nenhuma", largura = 20, altura = 10, cor, corpo = 7, grossura = "marcador", escrever, setaEm, marcaEm }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const imagem = useImagem();
  const layout = useLayout();
  const tom = useTomDoChao(em);
  const t = frame / FPS;
  if (t < em || t > ate + 0.15) return null;
  const texto = typeof cru === "string" ? cru.trim() : "";
  const tinta = hex(cor) ? cor : tom === "claro" ? "#16161a" : "#ffffff";
  const menor = Math.min(layout.width, layout.height);
  const letra = (Math.max(1, corpo) / 100) * menor;
  const espessura = Math.max(2, letra * (grossura === "caneta" ? 0.05 : 0.075));
  const { at, seta: setaAt, marca: marcaAt } = tempoDoTraco({ em, texto, seta, escrever, setaEm, marcaEm });
  // sai num fade curto no `ate` (a escrita é a entrada: nada desliza)
  const some = t > ate ? Math.max(0, 1 - (t - ate) / 0.15) : 1;
  const tamanho = (bloco?.tamanho ?? 100) / 100;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 50;
  const s = semente(`${texto}|${seta}|${marca}`);
  const dir = seta !== "nenhuma" ? DIRECOES[seta] : null;
  const L = (Math.max(2, comprimento) / 100) * menor;
  const fim = dir ? { x: dir.v[0] * L, y: dir.v[1] * L } : null;
  const larg = texto ? larguraDaMao(texto, letra) : 0;
  const alt = letra * 1.05;
  const folga = letra * 0.18;
  // onde a seta sai: do lado da palavra para onde ela vai (um pouco fora da letra); sem palavra, do ponto
  const saiDe = (sai: [number, number]) => ({ left: (sai[0] / 100) * larg + (sai[0] === 100 ? folga : sai[0] === 0 ? -folga : 0), top: (sai[1] / 100) * alt + (sai[1] === 100 ? folga : sai[1] === 0 ? -folga : 0) });
  const caixaW = texto ? larg : 0;
  const caixaH = texto ? alt : 0;
  const marcaDesenho = (() => {
    if (marca === "check" || marca === "x") {
      const lado = letra * 0.9;
      // com palavra, o ✓ vem depois dela, na linha; sem, no ponto
      const pos = texto ? { left: larg + folga * 1.6, top: (alt - lado) / 2 } : { left: -lado / 2, top: -lado / 2 };
      return (
        <div style={{ position: "absolute", ...pos, width: lado, height: lado }}>
          <CheckAMao tamanho={lado} at={marcaAt} tinta={tinta} espessura={espessura * 1.1} forma={marca} s={s} />
        </div>
      );
    }
    if (marca === "circulo") {
      const w = texto ? larg + letra * 0.9 : (Math.max(1, largura) / 100) * imagem.largura;
      const h = texto ? alt + letra * 0.7 : (Math.max(1, altura) / 100) * imagem.altura;
      return (
        <div style={{ position: "absolute", left: caixaW / 2, top: caixaH / 2 }}>
          <CirculoAMao largura={w} altura={h} at={marcaAt} tinta={tinta} espessura={espessura} s={s} />
        </div>
      );
    }
    if (marca === "sublinhado" && texto)
      return (
        <div style={{ position: "absolute", left: -letra * 0.05, top: alt + espessura * 0.6 }}>
          <SublinhadoAMao largura={larg + letra * 0.1} at={marcaAt} tinta={tinta} espessura={espessura} s={s} />
        </div>
      );
    return null;
  })();
  return (
    <div {...marcaDaCaixa(bloco?.id, tamanho, { x, y })} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: caixaW, height: caixaH, transform: `translate(-50%, -50%) scale(${tamanho})`, opacity: some, pointerEvents: "none" }}>
      {texto && <EscritaAMao texto={texto} at={at} dura={escrever} corpo={letra} tinta={tinta} grossura={grossura} style={{ position: "absolute", left: 0, top: 0 }} />}
      {dir && fim && (
        <div style={{ position: "absolute", ...(texto ? saiDe(dir.sai) : { left: 0, top: 0 }) }}>
          <SetaAMao fim={fim} at={setaAt} forma={forma} espessura={espessura * 0.8} tinta={tinta} s={s} />
        </div>
      )}
      {marcaDesenho}
    </div>
  );
};
