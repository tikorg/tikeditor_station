import { AbsoluteFill } from "remotion";
import { TELAS, type TelaId } from ".";

export type PreviaProps = { tela: TelaId; exemplo: Record<string, unknown> };

/** A prévia de uma tela (node telas.mjs): o exemplo do tela.json dela sobre um fundo neutro de parede, no YouTube. */
export const Previa: React.FC<PreviaProps> = ({ tela, exemplo }) => {
  const Tela = TELAS[tela]?.Tela as React.FC<Record<string, unknown>> | undefined;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 62% 40%, #e9e9ec 0%, #c9c9ce 55%, #8d8d94 100%)" }}>
      <div style={{ position: "absolute", left: "58%", top: "22%", width: 360, height: 360, borderRadius: 999, background: "rgba(40,40,48,.18)" }} />
      <div style={{ position: "absolute", left: "50%", top: "52%", width: 620, height: 600, borderRadius: "300px 300px 0 0", background: "rgba(40,40,48,.22)" }} />
      {Tela && <Tela {...exemplo} />}
    </AbsoluteFill>
  );
};
