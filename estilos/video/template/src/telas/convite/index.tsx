import { Img } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { Dica, mola, Palco, Ponteiro, seg, some, TORTO, useLetras, useTintas, useVolta, vai, type ArrastoProps } from "../arrasto";
import { Pedaco } from "../base";

export type ConviteProps = ArrastoProps & {
  /** a palavra que se pede ("AGENDA"), ou a informação que fica (o horário, o endereço curto) */
  palavra: string;
  /** a etiqueta ao lado: o que a pessoa recebe */
  dica?: string;
  /** uma figura recortada (sem fundo) no canto de baixo: o mascote, o produto, a pessoa */
  figura?: string;
};

const ALTO = 620;
const Y0 = 680;
const ALCAS = [
  { left: -13, top: -13 },
  { right: -13, top: -13 },
  { left: -13, bottom: -13 },
  { right: -13, bottom: -13 },
] as const;

/** A palavra dentro de uma seleção tracejada, que o cursor abre arrastando. */
export const Convite: React.FC<ConviteProps> = props => {
  const { em, dura, letra, cores, palavra, dica, figura, chao } = props;
  const t = useVolta(em, dura, 4);
  const k = useTintas(cores);
  const f = useLetras(letra);
  const arquivo = useArquivo();
  const abre = some(t, 0.6, 1.5);
  // o cursor volta ao começo da seleção enquanto ela some, e vem com ela quando ela abre: nunca pula
  const mao = t < 0.6 ? 1 - vai(seg(t, 0.05, 0.55)) : abre;
  const chega = some(t, 1.6, 2, mola);
  const pulo = Math.abs(Math.sin(seg(t, 2.2, 3.1) * Math.PI * 2));
  const texto = String(palavra ?? "");
  const corpo = Math.min(112, Math.floor(860 / Math.max(1, texto.length * 0.58)));
  // sem o chão, a palavra clara ganha uma placa: sobre um vídeo claro ela sumia
  const risca = (eixo: "90deg" | "180deg") => `repeating-linear-gradient(${eixo}, ${k.claro} 0 22px, transparent 22px 38px)`;
  return (
    <Palco {...props} alto={ALTO} padrao={73.3} tintas={k}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 704 - Y0, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", rotate: `${TORTO}deg`, padding: "34px 56px 46px", clipPath: abre >= 1 ? undefined : `inset(-20px ${((1 - abre) * 100).toFixed(2)}% -20px -20px)`, opacity: abre > 0.02 ? 1 : 0, background: `${risca("90deg")} 0 0 / 100% 4px no-repeat, ${risca("90deg")} 0 100% / 100% 4px no-repeat, ${risca("180deg")} 0 0 / 4px 100% no-repeat, ${risca("180deg")} 100% 0 / 4px 100% no-repeat${chao === "nenhum" ? `, ${k.fundo}` : ""}` }}>
          {ALCAS.map((lugar, i) => (
            <b key={i} style={{ position: "absolute", boxSizing: "border-box", width: 26, height: 26, border: `5px solid ${k.marca}`, background: k.fundo, ...lugar }} />
          ))}
          <Pedaco id="palavra">
            <div style={{ fontFamily: f.titulo, fontWeight: 800, fontSize: corpo, letterSpacing: "-.02em", lineHeight: 1, whiteSpace: "nowrap", color: k.claro }}>{texto}</div>
          </Pedaco>
        </div>
      </div>
      {figura && <Img src={arquivo(figura)} style={{ position: "absolute", left: 46, bottom: 50, width: 350, height: 380, objectFit: "contain", objectPosition: "0 100%", translate: `0 ${(-46 * pulo).toFixed(2)}px`, filter: `drop-shadow(6px 0 0 ${k.claro}) drop-shadow(-6px 0 0 ${k.claro}) drop-shadow(0 6px 0 ${k.claro}) drop-shadow(0 -6px 0 ${k.claro})` }} />}
      <Ponteiro x={640 - (1 - mao) * 430} y={920 - Y0 - (1 - mao) * 60} tamanho={64} tintas={k} />
      {dica && (
        <Dica tintas={k} familia={f.texto} redonda style={{ left: 690, top: 990 - Y0, opacity: chega, scale: `${0.7 + 0.3 * chega}` }}>
          {dica}
        </Dica>
      )}
    </Palco>
  );
};
