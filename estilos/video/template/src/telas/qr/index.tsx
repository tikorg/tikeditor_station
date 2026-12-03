import { Img } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { c, fonts } from "../../theme";
import { Cartao, Lugar, Pedaco, useEscala, type TelaBase } from "../base";

export type QrProps = TelaBase & {
  /** o que o QR faz ("Agende sua consulta") */
  titulo: string;
  /** a imagem do QR: um arquivo em public/ ("anexos/qr-consulta.png") ou o id de uma mídia do documento;
      a do cliente, nunca um QR inventado */
  imagem: string;
  /** a linha pequena embaixo ("Aponte a câmera do celular") (opcional) */
  rodape?: string;
};

/** Um QR code do cliente num cartão com título: segure tempo bastante para apontar a câmera (8 s ou mais). */
export const Qr: React.FC<QrProps> = ({ em, ate, lado, titulo, imagem, rodape }) => {
  const s = useEscala();
  const arquivo = useArquivo();
  return (
    <Lugar em={em} ate={ate} lado={lado} largura={330}>
      <Cartao style={{ padding: s(18), gap: s(14), alignItems: "stretch" }}>
        <Pedaco id="titulo">
          <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: s(24), lineHeight: 1.15, textAlign: "center" }}>{titulo}</div>
        </Pedaco>
        <Pedaco id="imagem" imagem={src => <div style={{ background: "#ffffff", borderRadius: s(14), padding: s(14), display: "grid", placeItems: "center" }}><Img src={src} style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "contain", display: "block" }} /></div>}>
          <div style={{ background: "#ffffff", borderRadius: s(14), padding: s(14), display: "grid", placeItems: "center" }}>
            <Img src={arquivo(imagem)} style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "contain", display: "block" }} />
          </div>
        </Pedaco>
        {rodape && (
          <Pedaco id="rodape">
            <div style={{ fontWeight: 600, fontSize: s(20), lineHeight: 1.2, textAlign: "center", color: c.cardSoft }}>{rodape}</div>
          </Pedaco>
        )}
      </Cartao>
    </Lugar>
  );
};
