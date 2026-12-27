import React from "react";
import { clamp01 } from "../take";
import { alpha, FPS, mix } from "../theme";
import { sorte } from "./espaco";
import { segue, type Curva } from "./transforma";

/* A DIREÇÃO (2026-12-24): o que faz um movimento desenhado em código parecer filmado, em peças que qualquer tela, cartão
   ou desenho usa. Tudo é função do segundo pedido, então o player e o render dão o mesmo quadro.

   - `pulo`: antes de agir, o corpo RECUA; depois estica, passa do ponto e assenta. Nada sai do lugar de repente.
   - `atrasa`: a ponta de uma coisa (um fio, uma fita, a sombra) chega DEPOIS do corpo e balança quando ele para.
   - `Foco`: um ponto claro só no quadro. O resto escurece, e o olho vai para onde a luz está.
   - `Onda`: o anel que sai do ponto no instante da batida. `Poeira`: o ar em volta do que está aceso.
   - `Mira`: os quatro cantos que dizem onde a cena acontece. */

const passa = (t: number, em: number, dura: number, curva: Curva) => segue(t, 0, [[em, dura, 1, curva]]);

export { atrasa, PARADO, pulo, pulos, RECUO, type Gesto } from "./direcao_conta";

/** O chão escuro com uma luz só, de cima, e o clarão em volta do que está aceso (`x`, `y`, em px do quadro; `aceso` 0 a 1).
    Os degraus da luz são quebrados por um grão parado, para o escuro não sair em faixas no celular. */
export const Foco: React.FC<{ W: number; H: number; cor: string; marca: string; x: number; y: number; raio: number; aceso: number; facho?: number }> = ({ W, H, cor, marca, x, y, raio, aceso, facho = 1 }) => {
  const id = React.useId().replace(/:/g, "");
  const larg = Math.min(W, H);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id={`${id}c`} gradientUnits="userSpaceOnUse" cx={W / 2} cy={H * 0.3} r={Math.hypot(W, H) * 0.62}>
          <stop offset="0" stopColor={mix(cor, "#ffffff", 0.085)} />
          <stop offset="0.5" stopColor={cor} />
          <stop offset="1" stopColor={mix(cor, "#000000", 0.55)} />
        </radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.12 * facho} />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}l`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={raio}>
          <stop offset="0" stopColor={marca} stopOpacity={0.34 * aceso} />
          <stop offset="0.45" stopColor={marca} stopOpacity={0.12 * aceso} />
          <stop offset="1" stopColor={marca} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}b`} x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation={larg * 0.012} /></filter>
        <filter id={`${id}g`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 -0.17" /></filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}c)`} />
      <path d={`M${W / 2 - larg * 0.14} ${-larg * 0.06}H${W / 2 + larg * 0.14}L${W / 2 + larg * 0.36} ${H * 0.66}H${W / 2 - larg * 0.36}Z`} fill={`url(#${id}f)`} filter={`url(#${id}b)`} />
      <rect width={W} height={H} fill={`url(#${id}l)`} />
      <rect width={W} height={H} filter={`url(#${id}g)`} opacity={0.05} />
    </svg>
  );
};

/** O anel que se abre na batida: sai rápido, vai afinando e some em 0,8 s. Um segundo, mais fraco, vem logo atrás. */
export const Onda: React.FC<{ t: number; em: number; x: number; y: number; de: number; ate: number; cor: string; grosso?: number }> = ({ t, em, x, y, de, ate, cor, grosso = 7 }) => (
  <>
    {[0, 0.09].map((atraso, i) => {
      const u = t - em - atraso;
      if (u <= 0 || u >= 0.85) return null;
      const p = passa(u, 0, 0.85, "saida");
      const r = de + (ate - de) * p;
      return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", boxSizing: "border-box", border: `${(grosso * (1 - p) * (i ? 0.5 : 1) + 1).toFixed(2)}px solid ${mix(cor, "#ffffff", 0.25)}`, opacity: (1 - p) ** 1.2 * (i ? 0.45 : 0.95) }} />;
    })}
  </>
);

/** O ar em volta do que está aceso: pontinhos que sobem devagar e piscam, cada um no seu ritmo. */
export const Poeira: React.FC<{ t: number; x: number; y: number; raio: number; aceso: number; quantos?: number; cor?: string }> = ({ t, x, y, raio, aceso, quantos = 34, cor = "#ffffff" }) => (
  <>
    {Array.from({ length: quantos }, (_, i) => {
      const [a, b, c, d] = [sorte(i * 7.3 + 1), sorte(i * 3.7 + 2), sorte(i * 5.1 + 3), sorte(i * 9.7 + 4)];
      const vida = (t * (0.07 + 0.08 * c) + d) % 1;
      const dist = raio * (0.35 + 0.65 * Math.sqrt(b));
      const px = x + Math.cos(a * 6.283) * dist + Math.sin(t * (0.5 + c) + i) * 9;
      const py = y + Math.sin(a * 6.283) * dist * 0.9 - (vida - 0.5) * raio * 0.5;
      const tam = 2 + 3.4 * d * d;
      return <div key={i} style={{ position: "absolute", left: px, top: py, width: tam, height: tam, borderRadius: "50%", background: cor, opacity: aceso * Math.sin(Math.PI * vida) * (0.25 + 0.6 * c) }} />;
    })}
  </>
);

/** Os quatro cantos de onde a cena acontece (`x`, `y` = o meio). */
export const Mira: React.FC<{ x: number; y: number; l: number; a: number; cor?: string; braco?: number }> = ({ x, y, l, a, cor = alpha("#ffffff", 0.26), braco = 34 }) => (
  <>
    {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([h, v]) => (
      <div key={`${h}${v}`} style={{ position: "absolute", left: x + (h! * l) / 2 - (h! > 0 ? braco : 0), top: y + (v! * a) / 2 - (v! > 0 ? braco : 0), width: braco, height: braco, boxSizing: "border-box", [h! > 0 ? "borderRight" : "borderLeft"]: `2px solid ${cor}`, [v! > 0 ? "borderBottom" : "borderTop"]: `2px solid ${cor}` }} />
    ))}
  </>
);

/** Um quadro em segundos: a diferença entre dois quadros, para medir o quanto algo corre. */
export const UM_QUADRO = 1 / FPS;
/** 0 a 1 entre dois segundos, na curva pedida. */
export const entre = (t: number, de: number, ate: number, curva: Curva = "meio") => clamp01(passa(t, de, Math.max(0.01, ate - de), curva));
