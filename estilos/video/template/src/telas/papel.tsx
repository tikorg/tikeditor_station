import { alpha, c } from "../theme";
import { useAparencia } from "./aparencia";

/* (2026-12-20, CONTRATO_PEDIDOS 192) O que só o visual "Papel" tem: a fita colada no alto da folha e o risco à mão embaixo
   da palavra forte. */

/** A fita que prende a folha, no alto dela; nada em qualquer outro visual. `u`: 1 px do desenho; `folga`: desce o
    conteúdo (numa coluna com `gap`, o vão já basta). */
export const Fita: React.FC<{ u: number; folga?: boolean }> = ({ u, folga = false }) => {
  const a = useAparencia();
  if (a?.visual !== "papel" || a.jaCheia) return null;
  return (
    <>
    {folga ? <span aria-hidden style={{ display: "block", height: 26 * u }} /> : null}
    <span aria-hidden style={{ position: "absolute", left: "50%", top: -34 * u, width: 210 * u, height: 66 * u, marginLeft: -105 * u, background: alpha(c.accent, 0.5), transform: "rotate(-2deg)", pointerEvents: "none" }} />
    </>
  );
};

/** O risco à mão, que se desenha da esquerda para a direita (`p`, 0 a 1). Vai dentro de um elemento com `position`. */
export const Risco: React.FC<{ p: number; cor: string }> = ({ p, cor }) => (
  <svg viewBox="0 0 300 30" preserveAspectRatio="none" fill="none" style={{ position: "absolute", left: "-1%", bottom: "-0.06em", width: "102%", height: "0.3em", overflow: "visible" }}>
    <path d="M4 20C60 6 130 26 190 14S280 12 296 18" pathLength={1} stroke={cor} strokeWidth={7} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
  </svg>
);
