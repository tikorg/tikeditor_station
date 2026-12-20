import { useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { alpha, c, desfoqueDoVidro, fonts, luminance, mix, sombraComBrilho, sombraDaLetraNua, tintaDoCartao, useLayout, visualDaPeca } from "../../theme";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { Lugar, useEntrada, type Lado } from "../base";
import { useAparencia, useAumento } from "../aparencia";
import { cantoDa } from "../identidade";
import { Fita } from "../papel";

/* A folha branca das telas de dados (numero, barras, conta, manchete, citacao e a conversa solta): o
   cartão sólido e claro que vai SOBRE a imagem, no meio, um de cada vez. As medidas de dentro são as do
   desenho de origem (uma coluna de 900 px num quadro de 1080 de largura) vezes `u`: 1 no Reels, 0,86 no
   Feed e no quadrado, 0,8 no YouTube, para o mesmo cartão caber nos quatro formatos. */

/** A largura da coluna do desenho de origem. */
export const COLUNA = 900;

/** A unidade das telas de dados no formato que renderiza, e `p(n)`: n px do desenho de origem. */
export const useFolha = () => {
  const layout = useLayout();
  const u = layout.id === "youtube" ? 0.8 : layout.id === "reels" ? 1 : 0.86;
  // (CONTRATO_PEDIDOS 192) sem caixa em volta a letra cresce um pouco (a coluna continua a mesma: `u`)
  const vezes = useAumento("folha");
  return { u, p: (n: number) => Math.round(n * u * vezes * 100) / 100, layout };
};

export const sombraDaFolha = "0 30px 80px rgba(0,0,0,.45), 0 6px 18px rgba(0,0,0,.25)";

/** As cores claras em volta da marca: o fundo de um trilho, o marca-texto, a etiqueta. */
export const tons = () => {
  // (192) na aparência que a pessoa escolheu, os mesmos tons feitos da tinta do cartão: valem no claro e no escuro
  if (tintaDoCartao()) return { inset: alpha(c.ink, 0.12), accentTint: alpha(luminance(c.accent) > 0.9 ? c.ink : c.accent, 0.15), secondTint: alpha(c.ink, 0.08), bolhaEu: alpha(c.accent, 0.22) };
  return tonsDaFolha();
};
const tonsDaFolha = () =>
  // (CONTRATO_PEDIDOS 164) no visual com brilho, os mesmos tons puxados para o escuro da folha
  visualDaPeca() === "brilho"
    ? { inset: mix(c.light, "#ffffff", 0.06), accentTint: mix(c.accent, c.light, 0.72), secondTint: mix(c.second, c.light, 0.75), bolhaEu: mix(c.accent, c.light, 0.6) }
    : {
        inset: "#f1f1f5",
        accentTint: mix(c.accent, "#ffffff", 0.88),
        secondTint: mix(c.second, "#ffffff", 0.9),
        /** a bolha de quem é o dono do celular, numa conversa neutra */
        bolhaEu: mix(c.accent, "#ffffff", 0.84),
      };

/** A coluna das telas de dados no lugar do cartão (x, y e tamanho do documento), com a entrada e a saída
    de toda tela. `largura`: em px do desenho de origem (padrão a coluna inteira).
    (2026-12-08) `abraca`: a coluna tem a largura do que está dentro, até `largura` (uma pílula de uma linha):
    a caixa que o editor mede e mostra é a do desenho, e o x do documento é o meio dele. Sem ela, como sempre. */
export const Coluna: React.FC<{ em: number; ate: number; lado?: Lado; largura?: number; abraca?: boolean; children: React.ReactNode }> = ({ em, ate, lado = "centro", largura = COLUNA, abraca = false, children }) => {
  const { u } = useFolha();
  return (
    // 0,8 × 900 = 576 × 1,25 (a escala do YouTube): fora de um documento a coluna tem a mesma largura
    <Lugar em={em} ate={ate} lado={lado} largura={(largura * 0.8) / 1.25} abraca>
      <div style={abraca ? { width: "max-content", maxWidth: Math.round(largura * u), margin: "0 auto" } : { width: Math.round(largura * u), maxWidth: "100%", margin: "0 auto" }}>{children}</div>
    </Lugar>
  );
};

/** A folha: branca, sólida, com a sombra que a solta da imagem. */
export const Folha: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => {
  const { p } = useFolha();
  // (CONTRATO_PEDIDOS 192) a aparência que a pessoa escolheu: a folha é a caixa dela
  const ficha = useAparencia()?.pele?.ficha;
  if (ficha?.cartao) {
    const k = ficha.cartao;
    return <div style={{ position: "relative", background: k.fundo, borderRadius: p(cantoDa(ficha, 32)), boxShadow: k.sombra, border: k.nu ? undefined : `${p(2)}px solid ${k.linha}`, color: k.texto, fontFamily: fonts.text, ...style, ...desfoqueDoVidro(ficha), ...sombraDaLetraNua(ficha, p(1)), ...(k.nu ? { paddingLeft: 0, paddingRight: 0 } : {}) }}><Fita u={p(1)} folga />{children}</div>;
  }
  // (CONTRATO_PEDIDOS 164) no visual com brilho, o fio e o halo da cor do brilho
  return <div style={{ background: c.light, borderRadius: p(32), boxShadow: visualDaPeca() === "brilho" ? sombraComBrilho(p(1)) : sombraDaFolha, color: c.ink, fontFamily: fonts.text, ...style }}>{children}</div>;
};

/** O marca-texto: passa pela frase de `em` em diante (14 quadros), na cor da marca. */
export const MarcaTexto: React.FC<{ em?: number; children: React.ReactNode }> = ({ em, children }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const q = em === undefined ? 0 : ramp(frame, F(em), F(em) + 14, ease.out);
  const t = tons();
  return (
    <span style={{ backgroundImage: `linear-gradient(${t.accentTint}, ${t.accentTint})`, backgroundRepeat: "no-repeat", backgroundSize: `${q * 100}% 100%`, boxShadow: `inset 0 -${Math.round(p(10) * q)}px 0 ${c.accent}`, color: q > 0.3 ? c.accent : undefined, padding: `0 ${p(4)}px`, borderRadius: p(6), boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{children}</span>
  );
};

/** Uma coisa que ocupa a largura do quadro na altura do cartão (uma faixa), com a entrada e a saída de
    toda tela e a caixa medida. `yPadrao`: o meio dela fora de um documento, em % da altura. */
export const Atravessa: React.FC<{ em: number; ate: number; yPadrao: number; capa?: boolean; children: React.ReactNode }> = ({ em, ate, yPadrao, capa, children }) => {
  const bloco = useBloco();
  const layout = useLayout();
  const { visivel, opacidade, soco, borrao } = useEntrada(em, ate, capa);
  if (!visivel) return null;
  const y = bloco?.y ?? yPadrao;
  const k = (bloco?.tamanho ?? 100) / 100;
  return (
    <div {...marcaDaCaixa(bloco?.id, k, { x: 50, y })} style={{ position: "absolute", left: 0, right: 0, top: `${y}%`, transform: `translateY(-50%) scale(${k})` }}>
      <div style={{ opacity: opacidade, transform: `scale(${1 + soco})`, filter: borrao > 0 ? `blur(${(borrao * layout.width).toFixed(1)}px)` : undefined }}>{children}</div>
    </div>
  );
};
