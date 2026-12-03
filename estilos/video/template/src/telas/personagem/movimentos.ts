/* O corpo do personagem num quadro: a soma de todo trecho de `movimentos` que o cobre. As escalas se
   multiplicam, a subida (y) e o giro se somam. Cada movimento repousa (1, 1, 0, 0) onde o gesto diz que
   repousa: um laço que termina num que repousa fecha no primeiro quadro. O pivô é sempre os pés.

   O vocabulário é o do motor `animacao` (estilos/gif/template/src/movimentos.ts, 2026-10-29), número por
   número; aqui os tempos chegam em quadros do laço (a tela converte os segundos dos campos). Tudo é
   função pura do quadro: qualquer quadro se desenha sozinho. */

export const TAU = Math.PI * 2;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 → 0 num período (um cosseno: sem emenda). */
export const breath = (t: number, period: number, phase = 0) => (1 - Math.cos(TAU * (t / period + phase))) / 2;
export const easeOut = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);
export const easeIn = (u: number) => Math.pow(clamp01(u), 3);
export const easeInOut = (u: number) => {
  const x = clamp01(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** O progresso do quadro f dentro de [a, b). */
export const prog = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
/** Um balanço amortecido que é EXATAMENTE 0 em u = 0 e u = 1 (um laço pode fechar nele). */
export const wobble = (u: number, cycles = 1.5, decay = 3.5) => (u <= 0 || u >= 1 ? 0 : Math.sin(TAU * cycles * u) * Math.exp(-decay * u) * (1 - u));
/** Um acaso pequeno e determinado em [0, 1). */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** f dentro de um laço de n quadros (quadro negativo dá a volta). */
export const wrap = (f: number, n: number) => ((f % n) + n) % n;

export const MOVIMENTOS = ["respirar", "balancar", "inclinar", "agachar", "subir", "no_ar", "descer", "pousar", "assentar", "quicar", "tremer", "girar"] as const;
export type MovimentoTipo = (typeof MOVIMENTOS)[number];

/** Um trecho de movimento, já em quadros do laço: de `de` (dentro) a `ate` (fora). */
export type Trecho = { tipo: MovimentoTipo; de: number; ate: number; forca?: number; vezes?: number; graus?: number };

/** `x` e `y` em unidades do palco (y negativo = para cima), `rot` em graus. `vira`: o giro em volta de si (1 de
    frente, 0 de lado, −1 de costas), à parte do `sx`: a sombra segue o corpo amassado, não o giro. */
export type Corpo = { sx: number; sy: number; x: number; y: number; rot: number; vira: number };

const REPOUSO: Corpo = { sx: 1, sy: 1, x: 0, y: 0, rot: 0, vira: 1 };

/** Quadros por segundo do laço (= FPS do template, theme.ts). */
const QPS = 30;
/** O GIF sai a 15 quadros por segundo (um em dois) e a figurinha a 12,5: um tremor troca de lado a cada 1/15 s. */
const PASSOS_DO_TREMOR = 15;

/** Um trecho no progresso u (0–1) dele. `pulo` = a altura de um pulo, em unidades do palco; `quadros` = o tamanho do trecho. */
function um(m: Trecho, u: number, pulo: number, quadros: number): Partial<Corpo> {
  const k = m.forca ?? 1;
  const vezes = m.vezes ?? 1;
  switch (m.tipo) {
    // respirar: um pouco mais alto e mais fino, e volta (uma respiração por trecho, ou `vezes`)
    case "respirar": {
      const b = breath(u * vezes, 1);
      return { sx: 1 - 0.012 * k * b, sy: 1 + 0.025 * k * b };
    }
    // um balanço lento de um lado ao outro, reto de novo no fim
    case "balancar":
      return { rot: (m.graus ?? 1.5) * Math.sin(TAU * vezes * u) };
    // inclina para um lado e volta (negativo = para a esquerda da imagem)
    case "inclinar":
      return { rot: (m.graus ?? 4) * Math.sin(Math.PI * easeInOut(u)) };
    // a antecipação: amassa antes de um pulo (termina amassado: um pulo ou um corte vem depois)
    case "agachar": {
      const e = easeIn(u);
      return { sx: 1 + 0.06 * k * e, sy: 1 - 0.08 * k * e };
    }
    // a saída: sobe rápido, esticado, de volta à forma no alto
    case "subir": {
      const e = easeOut(u);
      return { y: -pulo * e, sx: 1 - 0.12 * k * (1 - e), sy: 1 + 0.15 * k * (1 - e) };
    }
    // o alto do pulo: flutua, um giro pequeno e volta
    case "no_ar":
      return { y: -pulo - 5 * k * Math.sin(Math.PI * u), rot: 3.5 * k * Math.sin(TAU * u) };
    // a queda: acelera para baixo, um pouco esticado
    case "descer": {
      const e = easeIn(u);
      return { y: -pulo * (1 - e), sx: 1 - 0.05 * k * e, sy: 1 + 0.07 * k * e };
    }
    // o pouso: amassa de uma vez, depois um balanço amortecido que termina exatamente em repouso
    case "pousar": {
      const land = 1 - easeOut(Math.min(1, u * 3));
      const w = wobble(u, 1.5, 3.5);
      return { sx: 1 + 0.12 * k * land + 0.04 * k * w, sy: 1 - 0.14 * k * land - 0.05 * k * w };
    }
    // só o balanço (depois de uma troca de pose), termina em repouso
    case "assentar": {
      const w = wobble(u, 1.5, 3.5);
      return { sx: 1 + 0.03 * k * w, sy: 1 - 0.04 * k * w };
    }
    // pulinhos no lugar (`vezes`), amassa em cada saída e em cada pouso, em repouso nas duas pontas
    case "quicar": {
      const t = (u * vezes) % 1;
      const air = t > 0.2 && t < 0.85 ? (t - 0.2) / 0.65 : -1;
      if (air < 0) {
        const s = Math.sin(Math.PI * (t <= 0.2 ? t / 0.2 : (t - 0.85) / 0.15));
        return { sx: 1 + 0.08 * k * s, sy: 1 - 0.1 * k * s };
      }
      const h = 4 * air * (1 - air);
      const stretch = 1 - h;
      return { y: -pulo * 0.6 * h, sx: 1 - 0.06 * k * stretch, sy: 1 + 0.08 * k * stretch };
    }
    // (2026-11-14) treme no lugar: de um lado ao outro, rápido, mais forte no meio e parado nas duas pontas
    // (um freeze que vibra, um susto, um "brrr" de frio)
    case "tremer": {
      // um lado e o outro a cada passo de 1/15 s (uma senoide rápida amostrada a 15 por segundo caía nos zeros e
      // não tremia): o tamanho de cada passo varia um pouco, o envelope zera nas duas pontas
      const passo = Math.floor((u * quadros * PASSOS_DO_TREMOR) / QPS);
      const w = Math.sin(Math.PI * u);
      const lado = passo % 2 === 0 ? 1 : -1;
      const giro = Math.floor(passo / 2) % 2 === 0 ? 1 : -1;
      return { x: 5 * k * w * lado * (0.65 + 0.35 * rnd(passo + 1)), rot: 1.4 * k * w * giro };
    }
    // (2026-11-14) gira em volta de si, de pé: o desenho estreita, vira do avesso e volta (`vezes` voltas
    // inteiras). Pelo eixo de pé, nunca de cabeça para baixo: com o pivô nos pés um giro no plano jogaria o
    // personagem para fora do palco. Termina de frente, exatamente como começou.
    case "girar": {
      const giro = Math.cos(TAU * Math.max(1, Math.round(vezes)) * easeInOut(u));
      return { vira: Math.abs(giro) < 0.04 ? 0.04 * Math.sign(giro || 1) : giro };
    }
  }
}

export function corpo(movimentos: Trecho[], f: number, pulo: number): Corpo {
  const out = { ...REPOUSO };
  for (const m of movimentos) {
    if (!(MOVIMENTOS as readonly string[]).includes(m.tipo) || f < m.de || f >= m.ate) continue;
    const part = um(m, (f - m.de) / Math.max(1e-6, m.ate - m.de), pulo, m.ate - m.de);
    out.sx *= part.sx ?? 1;
    out.sy *= part.sy ?? 1;
    out.vira *= part.vira ?? 1;
    out.x += part.x ?? 0;
    out.y += part.y ?? 0;
    out.rot += part.rot ?? 0;
  }
  return out;
}
