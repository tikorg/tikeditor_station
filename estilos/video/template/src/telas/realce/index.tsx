import { useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { alpha, c, FPS } from "../../theme";
import type { TelaBase } from "../base";
import { aparece, useImagem } from "../cursor/imagem";

export type RealceProps = TelaBase & {
  /** "anel": um contorno em volta de uma coisa da tela · "caixa": uma caixa lisa que cobre um pedaço dela · "aperto": o botão afunda, como num clique */
  forma?: "anel" | "caixa" | "aperto";
  /** o tamanho, em % da largura e da altura da imagem (com `segue: "imagem"`) ou do quadro */
  largura: number;
  altura: number;
  /** a cor: "#rrggbb" (padrão: a da marca no anel, branco na caixa, escuro no aperto) */
  cor?: string;
  /** o canto, em % da altura do realce (padrão 18) */
  canto?: number;
};

const hex = (cor: unknown): cor is string => typeof cor === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cor);

/** Uma marca sobre a gravação de uma tela: um anel em volta do que a fala aponta, uma caixa que cobre um pedaço, ou o botão que afunda no clique. */
export const Realce: React.FC<RealceProps> = ({ em, ate, forma = "anel", largura, altura, cor, canto = 18 }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const imagem = useImagem();
  const t = frame / FPS;
  // o aperto é um instante: afunda em 70 ms e volta em 120 ms, seja qual for o `ate`
  const k = forma === "aperto" ? (t < em ? 0 : t - em < 0.07 ? (t - em) / 0.07 : Math.max(0, 1 - (t - em - 0.07) / 0.12)) : aparece(t, em, ate);
  if (t < em || t > ate + 0.15) return null;
  const tamanho = (bloco?.tamanho ?? 100) / 100;
  const w = (Math.max(0.5, largura) / 100) * imagem.largura;
  const h = (Math.max(0.5, altura) / 100) * imagem.altura;
  const raio = (Math.max(0, Math.min(50, canto)) / 100) * h;
  const tinta = hex(cor) ? cor : forma === "anel" ? c.accent : forma === "caixa" ? "#ffffff" : "#0b1020";
  const traco = Math.max(3, Math.round(imagem.largura * 0.0028));
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 50;
  return (
    <div {...marcaDaCaixa(bloco?.id, tamanho, { x, y })} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: w, height: h, transform: `translate(-50%, -50%) scale(${tamanho})`, pointerEvents: "none" }}>
      {forma === "anel" ? (
        <div style={{ position: "absolute", inset: -traco * 2, borderRadius: raio + traco * 2, border: `${traco}px solid ${tinta}`, boxShadow: `0 0 0 ${traco * 2}px ${alpha(hex(tinta) ? tinta : c.accent, 0.22)}`, opacity: k, transform: `scale(${0.96 + 0.04 * k})` }} />
      ) : forma === "caixa" ? (
        <div style={{ position: "absolute", inset: 0, borderRadius: raio, background: tinta, opacity: k }} />
      ) : (
        <div style={{ position: "absolute", inset: 0, borderRadius: raio, background: alpha(tinta, 0.22 * k), transform: `scale(${1 - 0.04 * k})` }} />
      )}
    </div>
  );
};
