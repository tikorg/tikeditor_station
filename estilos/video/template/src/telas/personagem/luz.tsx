import { Img } from "remotion";
import { alpha, mix } from "../../theme";

/* A LUZ do personagem (dynamic edit F35, 2026-12-07; `luz: "sol"`): o personagem vira uma cena de luz, medida no vídeo de
   referência: o fundo claro APAGA para cinza em ~0,5 s (`apagaEm`); depois clareia um pouco e a SOMBRA NASCE, deitada no
   chão a partir dos pés, de nada até cheia (`sombraEm`); o SOL entra no alto e atravessa num arco (`solEm` → `solFimEm`, ~2 s) e a sombra
   GIRA para o lado oposto ao sol em tempo real, com o halo acompanhando o sol. Calado. Sem `luz`, nada daqui existe e o
   personagem é o de sempre. Tudo em segundos do vídeo, como os outros campos do personagem. */

export type Luz = {
  luz?: "sol";
  /** o fundo claro apaga para cinza (0,5 s) */
  apagaEm?: number;
  /** o fundo clareia um pouco e a sombra nasce (0,6 s) */
  sombraEm?: number;
  /** o sol entra no alto e começa a atravessar */
  solEm?: number;
  /** o sol chega do outro lado (padrão: 2 s depois de entrar) */
  solFimEm?: number;
};

const suave = (t: number, de: number, dur: number) => {
  const p = Math.max(0, Math.min(1, (t - de) / Math.max(0.001, dur)));
  return p * p * (3 - 2 * p);
};

/** O estado da luz no segundo `t` do vídeo: quanto o fundo apagou, quanto a sombra nasceu e onde está o sol (0 = à
    esquerda, 1 = à direita; null = ainda não entrou). */
export const luzNo = (t: number, l: Luz, em: number) => {
  const apaga = l.apagaEm !== undefined ? suave(t, l.apagaEm, 0.5) : 0;
  const s0 = l.sombraEm ?? (l.apagaEm !== undefined ? l.apagaEm + 0.7 : em + 0.6);
  const sombra = suave(t, s0, 0.6);
  const sol0 = l.solEm;
  const sol1 = l.solFimEm ?? (sol0 !== undefined ? sol0 + 2 : undefined);
  const entra = sol0 !== undefined ? suave(t, sol0, 0.4) : 0;
  // o sol anda num ritmo só, do começo ao fim (a sombra gira sem frear no meio)
  const sol = sol0 !== undefined && sol1 !== undefined && t >= sol0 ? Math.max(0, Math.min(1, (t - sol0) / Math.max(0.2, sol1 - sol0))) : null;
  return { apaga, sombra, sol, entra };
};

/** O fundo do quadro inteiro: claro → cinza → um pouco mais claro, e o sol com o halo atravessando no alto. */
export const FundoDaLuz: React.FC<{ estado: ReturnType<typeof luzNo>; w: number; h: number; opacidade: number }> = ({ estado, w, h, opacidade }) => {
  const claro = "#efe9df";
  const cinza = "#8d8b90";
  const volta = "#c9c3b9";
  const fundo = mix(mix(claro, cinza, estado.apaga), volta, estado.sombra * estado.apaga);
  const sol = estado.sol ?? 0;
  const sx = w * (0.12 + 0.76 * sol);
  const sy = h * (0.3 - 0.2 * Math.sin(Math.PI * sol));
  const r = Math.min(w, h) * 0.05;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, background: fundo, opacity: opacidade, overflow: "hidden" }}>
      {estado.sol !== null && (
        <>
          <div style={{ position: "absolute", left: sx - r * 9, top: sy - r * 9, width: r * 18, height: r * 18, borderRadius: "50%", background: `radial-gradient(closest-side, ${alpha("#fff2c9", 0.55 * estado.entra)}, ${alpha("#fff2c9", 0)})` }} />
          <div style={{ position: "absolute", left: sx - r, top: sy - r - (1 - estado.entra) * r * 3, width: r * 2, height: r * 2, borderRadius: "50%", background: "#ffd667", opacity: estado.entra, boxShadow: `0 0 ${r}px ${r * 0.6}px ${alpha("#ffd667", 0.6)}` }} />
        </>
      )}
    </div>
  );
};

/** A sombra do personagem no chão do palco (unidades do palco de 512): a pose de agora em preto, desfocada, achatada e
    inclinada para o lado oposto ao sol, com o pivô nos pés. */
export const SombraDaLuz: React.FC<{ estado: ReturnType<typeof luzNo>; src: string | undefined; lugar: { left: number; top: number; w: number; h: number } | undefined; centro: number; pe: number }> = ({ estado, src, lugar, centro, pe }) => {
  if (!src || !lugar || estado.sombra <= 0) return null;
  // a sombra DEITA no chão (achatada), do pé para o lado oposto ao sol: num skewX o alto anda para a direita com ângulo
  // negativo. Sem sol, a luz vem do alto à esquerda (a sombra à direita); com sol, gira de −65° a +65° enquanto ele atravessa
  const angulo = estado.sol === null ? -55 : -65 + 130 * estado.sol;
  return (
    <div style={{ position: "absolute", left: lugar.left, top: lugar.top, width: lugar.w, height: lugar.h, transformOrigin: `${centro - lugar.left}px ${pe - lugar.top}px`, transform: `skewX(${angulo.toFixed(2)}deg) scaleY(0.26)`, opacity: 0.5 * estado.sombra, filter: "brightness(0) blur(3px)" }}>
      <Img src={src} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
};
