import { useId } from "react";
import { c, mix } from "../../theme";
import { chega, pousa } from "../escuro";

/* O CARTÃOZINHO (2026-12-20, `cartao` do `adesivo`): um cartão escuro pequeno e inclinado que flutua ao lado da pessoa,
   com um desenho que se faz sozinho. Sem texto: é o assunto passando, dois deles ladeiam um título. */

export const CARTOES = ["barras", "linha", "lista", "mapa", "predio", "pulso"] as const;
export type CartaoDoAdesivo = (typeof CARTOES)[number];

/** Cada desenho numa caixa de 100 × 100; `t` em segundos desde que o cartão entrou. */
const DESENHOS: Record<CartaoDoAdesivo, (t: number, viva: string, leve: string) => React.ReactNode> = {
  barras: (t, viva, leve) => (
    <>
      {[34, 50, 66, 88].map((h, i) => {
        const a = h * pousa(t, 0.2 + i * 0.1, 0.5);
        return <rect key={i} x={6 + i * 24} y={96 - a} width={16} height={a} rx={4} fill={i === 3 ? viva : leve} />;
      })}
      <path d="M6 44L34 30L56 34L88 6M72 5H89V22" fill="none" stroke={viva} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chega(t, 0.5, 0.6)} />
    </>
  ),
  linha: (t, viva, leve) => (
    <>
      {[24, 50, 76].map(y => (
        <path key={y} d={`M4 ${y}H96M${y} 4V96`} stroke={leve} strokeWidth={1.6} opacity={0.4} />
      ))}
      <path d="M6 84L24 66L40 72L58 44L74 48L94 14" fill="none" stroke={viva} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chega(t, 0.25, 0.9)} />
      <circle cx={94} cy={14} r={7 * pousa(t, 1.05, 0.4)} fill={viva} />
    </>
  ),
  lista: (t, viva, leve) =>
    [14, 50, 86].map((y, i) => {
      const k = pousa(t, 0.25 + i * 0.22, 0.4);
      return (
        <g key={y}>
          <circle cx={15} cy={y} r={12} fill={leve} opacity={0.4} />
          <circle cx={15} cy={y} r={12 * k} fill={viva} />
          <path d={`M9.5 ${y}L13.5 ${y + 4}L21 ${y - 4.5}`} fill="none" stroke="#ffffff" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" opacity={k} />
          <rect x={38} y={y - 4.5} width={[56, 44, 52][i]! * chega(t, 0.2 + i * 0.22, 0.4)} height={9} rx={4.5} fill={leve} />
        </g>
      );
    }),
  mapa: (t, viva, leve) => (
    <>
      <path d="M0 30L100 12M0 74L100 58M26 0L38 100M72 0L80 100" stroke={leve} strokeWidth={6} opacity={0.42} strokeLinecap="round" />
      <path d="M12 88L33 69L31 45" fill="none" stroke={viva} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chega(t, 0.5, 0.6)} />
      <g transform={`translate(56 ${52 - 40 * (1 - pousa(t, 0.2, 0.5))})`} opacity={chega(t, 0.2, 0.2)}>
        <path d="M0 10C0 10 21 -12 21 -27A21 21 0 1 0 -21 -27C-21 -12 0 10 0 10Z" fill={viva} />
        <circle cx={0} cy={-27} r={8.5} fill="#ffffff" />
      </g>
    </>
  ),
  predio: (t, viva, leve) => {
    const k = chega(t, 0.2, 0.8);
    return (
      <>
        <path d="M2 97H98" stroke={leve} strokeWidth={4} strokeLinecap="round" />
        <rect x={8} y={97 - 46 * k} width={26} height={46 * k} fill={leve} opacity={0.55} />
        <rect x={38} y={97 - 92 * k} width={42} height={92 * k} rx={3} fill={leve} />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={45 + (i % 2) * 17} y={14 + Math.floor(i / 2) * 13.4} width={11} height={7.4} rx={1.5} fill={viva} opacity={chega(t, 0.75 + ((i * 5) % 12) * 0.05, 0.2)} />
        ))}
      </>
    );
  },
  pulso: (t, viva, leve) => (
    <>
      <path d="M50 92C20 70 4 52 4 32C4 16 16 6 29 6C39 6 46 12 50 20C54 12 61 6 71 6C84 6 96 16 96 32C96 52 80 70 50 92Z" fill={leve} opacity={0.28} transform={`translate(50 50) scale(${1 + 0.05 * Math.max(0, Math.sin(t * 7))}) translate(-50 -50)`} />
      <path d="M2 52H28L38 30L50 74L61 42L67 52H98" fill="none" stroke={viva} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chega(t, 0.25, 0.9)} />
    </>
  ),
};

export const Cartaozinho: React.FC<{ nome: CartaoDoAdesivo; largura: number; t: number; esquerda: boolean }> = ({ nome, largura, t, esquerda }) => {
  const id = `cz${useId().replace(/[^\w-]/g, "")}`;
  const viva = mix(c.accent, "#ffffff", 0.14);
  const leve = mix(c.accent, "#e9e6ee", 0.86);
  return (
    <div style={{ width: largura, height: largura * 1.28, borderRadius: largura * 0.14, background: `linear-gradient(160deg, ${mix(c.accent, "#24222b", 0.84)}, ${mix(c.accent, "#0d0c12", 0.93)})`, boxShadow: `inset 0 0 0 ${largura * 0.009}px rgba(255,255,255,.16), 0 ${largura * 0.13}px ${largura * 0.32}px rgba(0,0,0,.5)`, transform: `perspective(${largura * 5}px) rotateY(${esquerda ? 16 : -16}deg) rotate(${esquerda ? -6 : 6}deg)`, padding: largura * 0.13, boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "grid", gap: largura * 0.04 }}>
        <div style={{ width: largura * 0.32, height: largura * 0.034, borderRadius: 99, background: viva }} />
        <div style={{ width: largura * 0.2, height: largura * 0.034, borderRadius: 99, background: "rgba(255,255,255,.35)" }} />
      </div>
      <svg viewBox="0 0 100 100" style={{ width: "100%", display: "block", overflow: "visible" }} id={id}>
        {DESENHOS[nome](t, viva, leve)}
      </svg>
    </div>
  );
};
