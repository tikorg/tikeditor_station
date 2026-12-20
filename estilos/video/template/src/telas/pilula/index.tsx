import { useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { F, SPRINGS, spr } from "../../take";
import { c, desfoqueDoVidro, fonts, luminance, mix, useLayout } from "../../theme";
import { Pedaco, useEntrada, type TelaBase } from "../base";
import { useAparencia } from "../aparencia";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";

/* (2026-11-19, CONTRATO_PEDIDOS 84) Uma pílula de cor com um título curto em caixa alta: "NÃO COMPRO",
   "COMPRO", "MITO", "VERDADE". Cada uma é um cartão: a pessoa muda a cor, a fonte e o tamanho de cada
   uma (o texto é uma peça com cor, fundo e fonte), e cada uma tem a hora dela de entrar. Nasceu dos leites
   (dono: "separar tudo sempre"): as duas pílulas do `colunas` eram itens de uma lista, sem nada próprio.

   O x e o y do cartão são o MEIO da pílula; o `tamanho` do cartão a escala em volta dele. */

export type TomDaPilula = "laranja" | "verde" | "vermelho" | "azul" | "marca" | "cinza";

export type PilulaProps = TelaBase & {
  /** o título, curto ("NÃO COMPRO"): sai em caixa alta, numa linha */
  texto: string;
  /** a cor da pílula (padrão laranja); a cor de fundo da peça, quando a pessoa muda, vale por cima */
  cor?: TomDaPilula;
};

const COR: Record<TomDaPilula, () => string> = {
  laranja: () => "#f97316",
  verde: () => "#16a34a",
  vermelho: () => c.bad,
  azul: () => "#2563eb",
  marca: () => c.accent,
  cinza: () => "#52525b",
};

/** A pílula num quadro de 1080 de largura: 84 px de altura (a do `colunas`). */
const ALTURA = 84;

export const Pilula: React.FC<PilulaProps> = ({ em, ate, texto, cor = "laranja" }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  // (ponto 3) o peso da ficha da marca
  const ficha = useIdentidade();
  // (CONTRATO_PEDIDOS 192) na aparência que a pessoa escolheu a pílula é a caixa dela e a cor (que DIZ algo: o verde do
  // "compro", o vermelho do "não compro") passa para a letra, clareada no escuro; em "Na sua cor" ela continua cheia
  const aparencia = useAparencia();
  const caixa = aparencia?.pele && aparencia.visual !== "cor" ? aparencia.pele.ficha.cartao : undefined;
  const { visivel, opacidade } = useEntrada(em, ate);
  if (!visivel) return null;
  const u = Math.min(layout.width, layout.height) / 1080;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 13;
  const k = (bloco?.tamanho ?? 100) / 100;
  const fundo = aparencia?.pele && (cor === "laranja" || cor === "marca") ? aparencia.pele.ficha.botao!.fundo! : (COR[cor] ?? COR.laranja)();
  const noEscuro = luminance(caixa?.texto ?? "#000000") > 0.5;
  const daCaixa: React.CSSProperties = caixa ? { background: caixa.fundo, color: noEscuro ? mix(fundo, "#ffffff", 0.42) : luminance(fundo) > 0.3 ? mix(fundo, "#000000", 0.28) : fundo, border: `${Math.max(1, Math.round(2 * u))}px solid ${caixa.linha}`, boxShadow: caixa.sombra, ...(aparencia?.visual === "papel" ? { borderRadius: 8 * u } : {}), ...desfoqueDoVidro(aparencia?.pele?.ficha) } : aparencia?.pele && (cor === "laranja" || cor === "marca") ? { color: aparencia.pele.ficha.botao!.texto } : {};
  const altura = ALTURA * u;
  const pop = Math.min(1, spr(frame, F(em), SPRINGS.pop));
  return (
    <div {...marcaDaCaixa(bloco?.id, k, { x, y })} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) scale(${k})`, opacity: opacidade }}>
      <Pedaco id="texto" como="span" style={{ display: "inline-flex" }}>
        <span
          data-fundo-da-peca=""
          style={{ height: altura, padding: `0 ${Math.round(altura * 0.42)}px`, borderRadius: 999, background: fundo, color: "#ffffff", display: "inline-flex", alignItems: "center", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: Math.round(altura * 0.46), letterSpacing: "0.02em", textTransform: "uppercase", whiteSpace: "nowrap", boxShadow: `0 ${Math.round(10 * u)}px ${Math.round(28 * u)}px ${mix(fundo, "#000000", 0.55)}66`, transform: `scale(${(0.7 + 0.3 * pop).toFixed(4)})`, ...daCaixa }}
        >
          {texto}
        </span>
      </Pedaco>
    </div>
  );
};
