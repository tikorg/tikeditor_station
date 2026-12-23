import React from "react";
import { mix } from "../../theme";
import type { Cara } from "./conta";

/* A bolinha 3D com cara, desenhada em código: uma esfera brilhante na cor do grupo. Não gasta imagem e sai igual em todo quadro. */

const Olho: React.FC<{ x: number; cara: Cara; tinta: string }> = ({ x, cara, tinta }) => {
  if (cara === "feliz") return <path d={`M${x - 11} -4 q11 -17 22 0`} fill="none" stroke={tinta} strokeWidth={7} strokeLinecap="round" />;
  if (cara === "sono") return <path d={`M${x - 12} -8 q12 11 24 0`} fill="none" stroke={tinta} strokeWidth={6.5} strokeLinecap="round" />;
  return (
    <g>
      <ellipse cx={x} cy={-8} rx={cara === "susto" ? 13 : 11} ry={cara === "susto" ? 16 : 12} fill="#ffffff" />
      <circle cx={x + (x < 0 ? 2 : -2)} cy={-6} r={cara === "susto" ? 6 : 7} fill={tinta} />
      {cara === "brava" && <path d={x < 0 ? `M${x - 15} -28 L${x + 12} -15` : `M${x + 15} -28 L${x - 12} -15`} stroke={tinta} strokeWidth={7} strokeLinecap="round" />}
    </g>
  );
};
const BOCA: Record<Cara, string> = { nenhuma: "", feliz: "M-19 12 q19 25 38 0 z", sono: "M-9 19 q9 -9 18 0 q-9 9 -18 0 z", brava: "M-15 24 q15 -13 30 0", susto: "M-9 22 q9 -14 18 0 q-9 15 -18 0 z" };

/** `id` diferente em cada bolinha da página: os brilhos são gradientes com nome. Raio 60 no desenho, `r` na tela. */
export const Bolinha: React.FC<{ id: string; r: number; cor: string; cara?: Cara; giro?: number }> = ({ id, r, cor, cara = "nenhuma", giro = 0 }) => {
  const tinta = mix(cor, "#140a1e", 0.86);
  return (
    <g transform={`scale(${(r / 60).toFixed(4)})`}>
      <defs>
        <radialGradient id={`${id}c`} cx="36%" cy="28%" r="80%"><stop offset="0" stopColor={mix(cor, "#ffffff", 0.62)} /><stop offset="0.35" stopColor={mix(cor, "#ffffff", 0.12)} /><stop offset="0.78" stopColor={mix(cor, "#1c0b2c", 0.26)} /><stop offset="1" stopColor={mix(cor, "#1c0b2c", 0.5)} /></radialGradient>
        <radialGradient id={`${id}h`}><stop offset="0.45" stopColor={cor} stopOpacity={0.42} /><stop offset="1" stopColor={cor} stopOpacity={0} /></radialGradient>
      </defs>
      <circle r={96} fill={`url(#${id}h)`} />
      <circle r={60} fill={`url(#${id}c)`} />
      <path d="M-47 20 A51 51 0 0 0 38 34 A60 60 0 0 1 -47 20 z" fill={mix(cor, "#ffffff", 0.7)} opacity={0.35} />
      <ellipse cx={-20} cy={-34} rx={17} ry={9} transform="rotate(-32 -20 -34)" fill="#ffffff" opacity={0.78} />
      {cara !== "nenhuma" && (
        <g transform={`rotate(${giro.toFixed(2)}) translate(0 5)`}>
          <Olho x={-19} cara={cara} tinta={tinta} />
          <Olho x={19} cara={cara} tinta={tinta} />
          <path d={BOCA[cara]} fill={cara === "brava" ? "none" : tinta} stroke={tinta} strokeWidth={cara === "brava" ? 7 : 2} strokeLinecap="round" strokeLinejoin="round" />
          {cara === "feliz" && <><circle cx={-36} cy={10} r={7} fill="#ff6f7d" opacity={0.5} /><circle cx={36} cy={10} r={7} fill="#ff6f7d" opacity={0.5} /></>}
        </g>
      )}
    </g>
  );
};
