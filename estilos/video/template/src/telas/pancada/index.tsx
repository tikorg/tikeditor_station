import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { useLadoDaPessoa } from "../../peca/atravessa";
import { faiscas, golpes, pancadaEm, type Golpe } from "../../peca/pancada";
import { alpha, c, FPS, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";

/* PANCADA (2026-12-27): o cartão que diz em que batidas o quadro inteiro reage. Quem mexe no quadro é `peca/NaPancada.tsx`; aqui
   ficam a luz que acende por cima e as faíscas que saem de cada golpe, desenhadas por cima da pessoa também. */

export type PancadaProps = TelaBase & {
  batidas?: Golpe[];
  /** a cor das faíscas e da luz; sem ela, a da conta */
  cor?: string;
  /** false: sem faíscas */
  faiscas?: boolean;
};

export const Pancada: React.FC<PancadaProps> = ({ em, ate, batidas, cor, faiscas: com }) => {
  const { width: W, height: H } = useLayout();
  const t = useCurrentFrame() / FPS, bloco = useBloco(), lado = useLadoDaPessoa(), linha = useLinha();
  const chave = JSON.stringify(batidas ?? []);
  const { lista, voam } = useMemo(() => { const l = golpes(JSON.parse(chave)); return { lista: l, voam: faiscas(l) }; }, [chave]);
  if (t < em || t >= ate) return null;
  // a tela é desenhada atrás e na frente da pessoa recortada: tudo daqui vai na frente
  if (lado === "atras") return <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ pointerEvents: "none" }} />;
  const marca = typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : c.accent;
  const miolo = mix(marca, "#ffffff", 0.72), k = Math.min(W, H), luz = Math.min(1, pancadaEm(linha?.golpes ?? lista, t, W, H)?.luz ?? 0);
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ pointerEvents: "none" }}>
      {luz > 0.02 && <AbsoluteFill style={{ mixBlendMode: "screen", background: `radial-gradient(75% 60% at 50% 46%, ${alpha(mix(marca, "#ffffff", 0.86), 0.5 * luz)}, ${alpha(marca, 0.16 * luz)} 62%, transparent)` }} />}
      {com !== false && (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "screen" }}>
          {voam.map((f, i) => {
            const u = t - f.em;
            if (u < 0 || u >= f.vida) return null;
            const onde = (s: number) => { const d = (1 - Math.exp(-f.freia * s)) / f.freia; return [W / 2 + (f.x + f.vx * d) * W, H * 0.48 + (f.y + f.vy * d + 0.05 * s * s) * H] as const; };
            const [x, y] = onde(u), [x0, y0] = onde(Math.max(0, u - 0.035)), l = (f.tam * k) / 1080;
            const o = Math.min(1, u * 9 + 0.3) * (1 - u / f.vida) ** 1.4 * (0.68 + 0.32 * Math.sin(u * 27 + f.fase));
            const p = { x1: x0.toFixed(1), y1: y0.toFixed(1), x2: (x + 0.1).toFixed(1), y2: y.toFixed(1), strokeLinecap: "round" as const };
            return <g key={i} opacity={o.toFixed(3)}><line {...p} stroke={marca} strokeWidth={(l * 4.2).toFixed(1)} opacity={0.28} /><line {...p} stroke={miolo} strokeWidth={l.toFixed(1)} /></g>;
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};
