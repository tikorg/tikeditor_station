import { AbsoluteFill } from "remotion";
import { LinhaCtx } from "../peca/contexto";
import type { Linha } from "../peca/linha";
import { NaPancada } from "../peca/NaPancada";
import { golpes } from "../peca/pancada";
import { layoutOf } from "../theme";
import { TELAS, type TelaId } from ".";

export type PreviaProps = { tela: TelaId; exemplo: Record<string, unknown> };

/** Um palco com alguém treinando: a `pancada` não desenha uma coisa, ela mexe no quadro, e sobre a parede vazia não se via nada. */
const Palco: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(60% 75% at 50% 38%, #c2410c 0%, #5b1a0b 46%, #140a0c 100%)" }}>
    {[-1, 1].map(l => <div key={l} style={{ position: "absolute", top: -200, left: l < 0 ? 180 : 1260, width: 480, height: 1500, background: "linear-gradient(180deg, rgba(255,214,170,.5), rgba(255,170,110,0) 78%)", clipPath: "polygon(40% 0, 60% 0, 100% 100%, 0 100%)", transform: `rotate(${l * 16}deg)` }} />)}
    <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
      <g fill="#120c12">
        <rect x={0} y={960} width={1920} height={120} />
        <circle cx={960} cy={420} r={92} />
        <path d="M790 560 Q960 480 1130 560 L1090 800 L1080 1000 L990 1000 L960 830 L930 1000 L840 1000 L830 800 Z" />
        <path d="M800 575 L690 400 L735 240 M1120 575 L1230 400 L1185 240" fill="none" stroke="#120c12" strokeWidth={66} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={430} y={218} width={1060} height={24} rx={12} />
        {[430, 1430].map(x => <g key={x}><rect x={x - 26} y={70} width={52} height={320} rx={16} /><rect x={x + (x < 960 ? 42 : -78)} y={120} width={36} height={220} rx={12} /></g>)}
      </g>
    </svg>
  </AbsoluteFill>
);

/** A prévia de uma tela (node telas.mjs): o exemplo do tela.json dela sobre um fundo neutro de parede, no YouTube. */
export const Previa: React.FC<PreviaProps> = ({ tela, exemplo }) => {
  const Tela = TELAS[tela]?.Tela as React.FC<Record<string, unknown>> | undefined;
  if (tela === "pancada" && Tela)
    return (
      <LinhaCtx.Provider value={{ golpes: golpes(exemplo.batidas), layout: layoutOf("youtube", "deitado") } as unknown as Linha}>
        <NaPancada><Palco /><Tela {...exemplo} /></NaPancada>
      </LinhaCtx.Provider>
    );
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 62% 40%, #e9e9ec 0%, #c9c9ce 55%, #8d8d94 100%)" }}>
      <div style={{ position: "absolute", left: "58%", top: "22%", width: 360, height: 360, borderRadius: 999, background: "rgba(40,40,48,.18)" }} />
      <div style={{ position: "absolute", left: "50%", top: "52%", width: 620, height: 600, borderRadius: "300px 300px 0 0", background: "rgba(40,40,48,.22)" }} />
      {Tela && <Tela {...exemplo} />}
    </AbsoluteFill>
  );
};
