import { useContext } from "react";
import { useCurrentFrame } from "remotion";
import { MARCA } from "../../marca";
import { marcaDaCaixa, MarcaCtx, useBloco, useLinha } from "../../peca/contexto";
import { SlideHtml } from "../../peca/Slide";
import { slideTamanhoDaPeca } from "../../peca/slide_desenho";
import type { PecaSlides, Slide } from "../../peca/tipos";
import { c, FPS, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import type { Cores, MundoProps, Tempo, Textos } from "./comum";
import { Elevador, fundoDoElevador } from "./elevador";
import { fundoDoProjetor, Projetor } from "./projetor";
import { fundoDaRevelacao, Revelacao } from "./revelacao";

/* RECURSO da skill Carrossel animado (não é da biblioteca): os slides de uma peça de slides do pedido
   passam um por um DENTRO de um mundo (o elevador, o projetor, a revelação), na tela inteira, num trecho de
   qualquer vídeo ou no vídeo todo. A ordem é sempre: o gancho, a virada, os slides, a marca. Os slides são
   os de verdade (o mesmo desenho do carrossel: o cliente muda o carrossel, o vídeo muda junto). Chega a um
   pedido por `projeto tela nova mundo --de estilos/carrossel_animado/recursos/telas/mundo`.

   Um mundo novo: um arquivo como `elevador.tsx` (um componente de `MundoProps`, tudo função de `t`), e
   uma linha em MUNDOS. */

const MUNDOS = {
  elevador: { Mundo: Elevador, fundo: fundoDoElevador },
  projetor: { Mundo: Projetor, fundo: fundoDoProjetor },
  revelacao: { Mundo: Revelacao, fundo: fundoDaRevelacao },
} as const satisfies Record<string, { Mundo: React.FC<MundoProps>; fundo: (P: Cores) => string }>;

export type MundoTelaProps = TelaBase & {
  /** "elevador" | "projetor" | "revelacao" */
  mundo?: keyof typeof MUNDOS;
  /** o id da peça de slides (o carrossel) deste pedido */
  peca?: string;
  /** a pergunta que abre; o trecho entre *asteriscos* sai na cor da marca */
  gancho: string;
  /** a frase curta que vira a pergunta em promessa */
  virada?: string;
  /** quando a virada começa (segundo do vídeo); sem ele, 2,3 s depois do cartão */
  viradaEm?: number;
  /** os slides que passam, em ordem: o id de cada um na peça e quando entra (segundo do vídeo) */
  slides?: { slide?: string; em: number }[];
  /** quando a marca entra (segundo do vídeo); sem ele, o mundo acaba no último slide */
  marcaEm?: number;
  /** o que vai embaixo do nome no cartão da marca (o @, o site) */
  assinatura?: string;
  /** "escuro" (padrão) ou "claro": o chão do mundo */
  tom?: "escuro" | "claro";
  /** as cores do mundo quando o carrossel não usa as da marca (#rrggbb): a de destaque e a de fundo forte */
  cor?: string;
  cor2?: string;
};

const hex = (x: unknown): x is string => typeof x === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x);
const numero = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export const Mundo: React.FC<MundoTelaProps> = ({ em, ate, mundo = "elevador", peca: pecaId, gancho, virada, viradaEm, slides, marcaEm, assinatura, tom = "escuro", cor, cor2 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  const marca = useContext(MarcaCtx);
  const agora = frame / FPS;
  if (agora < em || agora >= ate) return null;

  const T = Math.max(1, ate - em);
  const lista = (Array.isArray(slides) ? slides : []).filter(s => s && numero(s.em)).sort((a, b) => a.em - b.em);
  const n = lista.length;
  const entradas = lista.map(s => s.em - em);
  const m = numero(marcaEm) ? marcaEm - em : 1e9;
  const g = numero(viradaEm) ? viradaEm - em : Math.min(2.3, T * 0.2);
  const L: Tempo = {
    T,
    g,
    v: n ? entradas[0]! : Math.min(m, T),
    n,
    m,
    s: i => entradas[i] ?? T,
    f: i => (i < n - 1 ? entradas[i + 1]! : Math.min(m, T)),
    i: t => {
      let i = 0;
      for (let k = 0; k < n; k++) if (t >= entradas[k]!) i = k;
      return i;
    },
  };

  const claro = tom === "claro";
  const b1 = hex(cor) ? cor : c.accent;
  const b2 = hex(cor2) ? cor2 : hex(cor) ? mix(cor, "#17131f", 0.55) : c.second;
  const P: Cores = { b1, b2, claro, chao: claro ? mix(b1, "#ffffff", 0.93) : mix(b2, "#0b0a12", 0.72), tinta: claro ? c.ink : "#ffffff" };
  const X: Textos = { gancho: gancho ?? "", virada: virada ?? "", nome: marca?.nome ?? MARCA.nome, assinatura: assinatura ?? "" };

  const pecaDosSlides = linha?.pecas.find(p => p.id === pecaId) as PecaSlides | undefined;
  const tamanho = (pecaDosSlides && slideTamanhoDaPeca(pecaDosSlides)) || { largura: 1080, altura: 1350 };
  // o slide `i`, cabendo inteiro no lugar que o mundo dá; sem a peça (a prévia da tela), uma folha em branco
  const slide: MundoProps["slide"] = (i, largura, altura, estilo) => {
    const id = lista[i]?.slide;
    const s = pecaDosSlides?.slides.find(x => x && x.id === id) as Slide | undefined;
    const e = Math.min(largura / tamanho.largura, altura / tamanho.altura);
    const w = tamanho.largura * e;
    const h = tamanho.altura * e;
    return (
      <div style={{ position: "absolute", left: (largura - w) / 2, top: (altura - h) / 2, width: w, height: h, overflow: "hidden", background: "#ffffff", ...estilo }}>
        <div style={{ width: tamanho.largura, height: tamanho.altura, transform: `scale(${e})`, transformOrigin: "0 0" }}>{pecaDosSlides && s && linha ? <SlideHtml peca={pecaDosSlides} slide={s} midias={linha.midias} /> : null}</div>
      </div>
    );
  };

  const { Mundo: Desenho, fundo } = MUNDOS[mundo] ?? MUNDOS.elevador;
  // o palco é de 1080×1920; em outro formato ele cabe inteiro, centrado, sobre o chão do mundo
  const k = Math.min(width / 1080, height / 1920);
  return (
    <div {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", background: fundo(P) }}>
      <div style={{ position: "absolute", left: (width - 1080 * k) / 2, top: (height - 1920 * k) / 2, width: 1080, height: 1920, transform: `scale(${k})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <Desenho t={agora - em} L={L} P={P} X={X} slide={slide} />
      </div>
    </div>
  );
};
