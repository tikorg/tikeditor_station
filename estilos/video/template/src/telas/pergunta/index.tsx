import { fonts } from "../../theme";
import { Cartao, Lugar, Pedaco, Selo, useEscala, type TelaBase } from "../base";

export type PerguntaProps = TelaBase & {
  /** a pergunta que a pessoa faz e vai responder */
  pergunta: string;
};

/** A pergunta que abre um trecho ("Qual a vantagem?"), com o selo de interrogação. */
export const Pergunta: React.FC<PerguntaProps> = ({ em, ate, lado, pergunta }) => {
  const s = useEscala();
  return (
    <Lugar em={em} ate={ate} lado={lado} largura={540}>
      <Cartao>
        <Pedaco id="@selo" style={{ display: "flex", alignSelf: "flex-start" }}>
          <Selo icone="pergunta" tamanho={s(48)} />
        </Pedaco>
        <Pedaco id="pergunta">
          <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: s(34), lineHeight: 1.15 }}>{pergunta}</div>
        </Pedaco>
      </Cartao>
    </Lugar>
  );
};
