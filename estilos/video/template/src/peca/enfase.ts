/* A ênfase de um cartão (motion, 2026-11-14; dono: "ênfases + tremer, girar, piscar, etc."): uma batida de
   atenção com o cartão inteiro na tela, UMA vez. No documento o `em` dela conta do `em` do cartão, como os
   tempos dos campos (`linha.ts`, `camposNoTempo`): o cartão arrastado leva a ênfase junto.

   Toda ênfase sai do repouso e volta EXATAMENTE a ele (1, 0, 0, 0, opaca), e o que treme ou pisca anda nos
   passos de 1/15 s do GIF: uma senoide rápida amostrada a 15 quadros por segundo caía nos zeros e não se
   via (o `tremer` do corpo do personagem, 2026-11-14). Função pura do tempo: qualquer quadro sozinho. */

export const ENFASES = ["pulsar", "bater", "balancar", "tremer", "girar", "piscar", "quicar", "brilho"] as const;
export type EnfaseTipo = (typeof ENFASES)[number];

/** Quanto cada uma dura (s): o que o editor mostra como o losango e a sua cauda. */
export const DURACAO_DA_ENFASE: Record<EnfaseTipo, number> = {
  pulsar: 0.6,
  bater: 0.6,
  balancar: 0.8,
  tremer: 0.6,
  girar: 0.8,
  piscar: 0.6,
  quicar: 0.8,
  brilho: 0.8,
};

/** O cartão neste instante: escala, giro (graus), desvio (fração do lado menor do quadro), opacidade e o
    brilho (−1: nenhum; 0 → 1: onde a faixa de luz está, da esquerda para a direita). */
export type Batida = { s: number; rot: number; x: number; y: number; opacidade: number; brilho: number };

export const PARADO: Batida = { s: 1, rot: 0, x: 0, y: 0, opacidade: 1, brilho: -1 };

/** Os passos do GIF (15 por segundo). */
const PASSOS = 15;

const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/** A ênfase `tipo` a `dt` segundos do começo dela. */
export function batida(tipo: EnfaseTipo, dt: number): Batida {
  const d = DURACAO_DA_ENFASE[tipo];
  if (!d || !(dt > 0) || dt >= d) return PARADO;
  const u = dt / d;
  const passo = Math.floor(dt * PASSOS + 1e-9);
  switch (tipo) {
    // cresce 10% e volta, uma vez
    case "pulsar":
      return { ...PARADO, s: 1 + 0.1 * Math.sin(Math.PI * u) };
    // cresce, passa do tamanho e assenta (uma batida e meia, cada vez menor)
    case "bater":
      return { ...PARADO, s: 1 + 0.2 * Math.sin(3 * Math.PI * u) * Math.pow(1 - u, 1.5) };
    // pende para um lado e para o outro, duas vezes, cada vez menos
    case "balancar":
      return { ...PARADO, rot: 7 * (1 - u) * Math.sin(4 * Math.PI * u) };
    // um lado e o outro a cada passo do GIF, mais forte no meio
    case "tremer": {
      const w = Math.sin(Math.PI * u);
      return { ...PARADO, x: 0.012 * w * (passo % 2 === 0 ? 1 : -1), rot: 1.5 * w * (Math.floor(passo / 2) % 2 === 0 ? 1 : -1) };
    }
    // uma volta inteira em volta do próprio centro
    case "girar":
      return { ...PARADO, rot: 360 * easeInOut(u) };
    // apaga duas vezes, dois passos do GIF cada (some de verdade em 15 e em 12,5 quadros por segundo)
    case "piscar":
      return { ...PARADO, opacidade: passo === 2 || passo === 3 || passo === 6 || passo === 7 ? 0.15 : 1 };
    // dois pulinhos, o segundo menor
    case "quicar":
      return { ...PARADO, y: -0.05 * (1 - 0.5 * u) * Math.abs(Math.sin(2 * Math.PI * u)) };
    // uma faixa de luz atravessa o cartão parado
    case "brilho":
      return { ...PARADO, brilho: u };
  }
}
