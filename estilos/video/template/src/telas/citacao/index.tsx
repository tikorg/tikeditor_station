import { c } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { SERIFADA } from "../manchete";
import { Coluna, Folha, MarcaTexto, useFolha } from "../numero/folha";

export type CitacaoProps = TelaBase & {
  /** o que a pessoa disse, com as palavras dela (até o trecho marcado, quando há um) */
  texto: string;
  /** um trecho que o marca-texto pinta, e o que vem depois dele (opcionais) */
  marcado?: string;
  depois?: string;
  /** quando o marca-texto passa (a palavra em que o trecho é citado) */
  marcadoEm?: number;
  /** quem disse */
  nome: string;
  /** o que a pessoa é ("Presidente da associação") e onde ou quando disse ("em entrevista, 2025") */
  cargo?: string;
  fonte?: string;
};

/** O que alguém disse, entre aspas, com quem, o que é e onde disse: as palavras dela, nunca a foto. */
export const Citacao: React.FC<CitacaoProps> = ({ em, ate, lado, texto, marcado, depois, marcadoEm, nome, cargo, fonte }) => {
  const { p } = useFolha();
  const quem = [cargo, fonte].filter(Boolean).join(" · ");
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <Folha style={{ padding: `${p(34)}px ${p(46)}px ${p(40)}px`, color: "#16161a" }}>
        <Pedaco id="@aspas">
          <div style={{ fontFamily: SERIFADA, fontWeight: 700, fontSize: p(150), lineHeight: 0.8, height: p(76), color: c.accent }}>“</div>
        </Pedaco>
        <Pedaco id="@citacao">
        <div style={{ fontFamily: SERIFADA, fontWeight: 600, fontSize: p(54), lineHeight: 1.22 }}>
          {texto}
          {marcado && (
            <>
              {" "}
              <MarcaTexto em={marcadoEm}>{marcado}</MarcaTexto>
              {depois ? (/^[,.;:]/.test(depois) ? depois : ` ${depois}`) : ""}
            </>
          )}
        </div>
        </Pedaco>
        <div style={{ marginTop: p(28), display: "flex", flexDirection: "column", gap: p(4) }}>
          <Pedaco id="nome" como="span" style={{ display: "flex" }}>
            <span style={{ fontSize: p(40), fontWeight: 700, lineHeight: 1.2 }}>{nome}</span>
          </Pedaco>
          {quem && (
            <Pedaco id="@quem" como="span" style={{ display: "flex" }}>
              <span style={{ fontSize: p(30), fontWeight: 500, lineHeight: 1.25, color: c.muted }}>{quem}</span>
            </Pedaco>
          )}
        </div>
      </Folha>
    </Coluna>
  );
};
