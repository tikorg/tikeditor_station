import { c, fonts, shadow, useLayout } from "../../theme";
import { Lugar, Pedaco, type TelaBase } from "../base";

export type CartaoSimplesProps = TelaBase & {
  /** o que o cartão diz: uma frase curta (uma quebra de linha no texto vira uma linha nova) */
  texto: string;
};

/** O cartão simples do editor: uma frase num cartão escuro com um ponto na cor da marca. É o que a pessoa
    põe com o botão direito na trilha "Por cima"; ela arrasta, muda o tamanho e escreve por cima. */
export const CartaoSimples: React.FC<CartaoSimplesProps> = ({ em, ate, lado = "embaixo", texto }) => {
  const layout = useLayout();
  // a letra do palco do editor: 17 px num quadro de 712 px de largura
  const letra = (layout.width * 17) / 712;
  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div style={{ display: "flex", alignItems: "center", gap: "0.6em", padding: "0.7em 1em", fontSize: letra, maxWidth: layout.width * 0.62, boxSizing: "border-box", background: c.card, border: `1px solid ${c.cardLine}`, borderRadius: "0.82em", boxShadow: shadow }}>
        <Pedaco id="@ponto" como="span" style={{ display: "flex", flex: "none" }}>
          <span style={{ flex: "none", width: "0.55em", height: "0.55em", borderRadius: 999, background: c.accent }} />
        </Pedaco>
        <Pedaco id="texto" como="span" style={{ display: "flex" }}>
          <span style={{ color: c.cardText, fontFamily: fonts.display, fontWeight: 700, lineHeight: 1.2, whiteSpace: "pre-line" }}>{typeof texto === "string" ? texto : ""}</span>
        </Pedaco>
      </div>
    </Lugar>
  );
};
