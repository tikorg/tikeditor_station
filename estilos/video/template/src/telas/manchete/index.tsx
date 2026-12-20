import { fonteDaMarca } from "../../fonts";
import { c, fonts } from "../../theme";
import { useAparencia } from "../aparencia";
import { Pedaco, type TelaBase } from "../base";
import { Coluna, Folha, MarcaTexto, useFolha } from "../numero/folha";

/** A letra de jornal das telas `manchete` e `citacao`: a serifada da biblioteca (public/fonts). */
export const SERIFADA = `${fonteDaMarca("Playfair Display") ?? "Georgia"}, Georgia, serif`;

export type MancheteProps = TelaBase & {
  /** o veículo, como está impresso */
  veiculo: string;
  /** a data da publicação, como está impressa (opcional) */
  data?: string;
  /** a linha pequena em cima do título ("Economia") (opcional) */
  chapeu?: string;
  /** o título em três partes: antes do trecho marcado, o trecho, depois */
  antes?: string;
  marcado: string;
  depois?: string;
  /** quando o marca-texto passa pelo trecho (a palavra em que a pessoa o cita) */
  marcadoEm?: number;
};

/** Uma manchete de jornal com um trecho que o marca-texto pinta quando a pessoa o cita. */
export const Manchete: React.FC<MancheteProps> = ({ em, ate, lado, veiculo, data, chapeu, antes, marcado, depois, marcadoEm }) => {
  const { p } = useFolha();
  // (192) num visual escolhido, a letra, o fio e o chapéu são os dele
  const escolhido = !!useAparencia()?.visual;
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <Folha style={{ borderRadius: p(26), padding: `${p(40)}px ${p(46)}px ${p(46)}px`, color: escolhido ? c.ink : "#16161a" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: p(24), borderBottom: `${Math.max(1, p(2))}px solid ${escolhido ? c.cardLine : "#e6e6ea"}`, paddingBottom: p(18) }}>
          <Pedaco id="veiculo" como="span" style={{ display: "flex" }}>
            <span style={{ fontFamily: SERIFADA, fontWeight: 700, fontSize: p(46), lineHeight: 1.15 }}>{veiculo}</span>
          </Pedaco>
          {data && (
            <Pedaco id="data" como="span" style={{ display: "flex", flex: "none" }}>
              <span style={{ fontFamily: fonts.text, fontSize: p(28), color: c.muted, fontWeight: 500, whiteSpace: "nowrap", flex: "none" }}>{data}</span>
            </Pedaco>
          )}
        </div>
        {chapeu && (
          <Pedaco id="chapeu">
            <div style={{ marginTop: p(22), fontSize: p(28), fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: escolhido ? c.accent : c.bad }}>{chapeu}</div>
          </Pedaco>
        )}
        <Pedaco id="@titulo">
          <div style={{ marginTop: p(chapeu ? 12 : 22), fontFamily: SERIFADA, fontWeight: 700, fontSize: p(60), lineHeight: 1.16 }}>
            {antes ? `${antes} ` : ""}
            <MarcaTexto em={marcadoEm ?? em}>{marcado}</MarcaTexto>
            {depois ? (/^[,.;:]/.test(depois) ? depois : ` ${depois}`) : ""}
          </div>
        </Pedaco>
      </Folha>
    </Coluna>
  );
};
