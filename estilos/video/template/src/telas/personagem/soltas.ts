/* Os pontos do desenho que dobram na versão final (EffectCraft): QUANTO cada ponto solto anda em cada quadro.
   Ninguém anima os pontos: o desvio sai só dos `movimentos` do cartão.

   Cada gesto diz PARA ONDE as pontas vão enquanto ele dura (no giro a saia e o rabo abrem e sobem e ficam
   lá; na subida ficam para trás, para baixo; no pouso batem para baixo). Uma mola leva as pontas até lá: é
   ela que dá a chegada suave, o passar do ponto e o voltar. Entre dois gestos nada treme, e a ponta só se
   mexe quando um gesto muda. Tudo em fração da altura do desenho, no espaço do desenho (o corpo inclinar
   ou amassar não entra na conta), e a cabeça quase não anda (`peso` pequeno).

   Medido contra a gata animada à mão (2026-11-23): a regra de antes ("a ponta atrasa atrás do corpo",
   quadro a quadro) andava mais que a mão, tremia (trocava de lado a cada 0,1 s) e levava todos os pontos
   juntos até o teto. Função pura do quadro: o laço fecha, e trocar um gesto muda o desvio junto. */

import { breath, easeIn, wrap, type Trecho } from "./movimentos";

/** Um ponto do desenho, em px da imagem da pose. `presa`: segura o desenho ali (pé, quadril). */
export type Ponto = { x: number; y: number; presa?: boolean; peso?: number; atraso?: number };

export type OndeAPose = { left: number; top: number; w: number; h: number };

/** Para onde as pontas vão: `abre` para fora do corpo, `dy` para baixo (negativo sobe), `dx` para a direita. */
type Alvo = { abre: number; dy: number; dx: number };

function alvoDe(m: Trecho, u: number): Partial<Alvo> {
  const k = m.forca ?? 1;
  const vezes = m.vezes ?? 1;
  switch (m.tipo) {
    case "respirar": {
      const b = breath(u * vezes, 1);
      return { abre: 0.012 * k * b, dy: -0.012 * k * b };
    }
    case "balancar":
      return { dx: -0.004 * (m.graus ?? 1.5) * Math.sin(Math.PI * 2 * vezes * u) };
    case "inclinar":
      return { dx: -0.004 * (m.graus ?? 4) * Math.sin(Math.PI * u) };
    case "agachar": {
      const e = easeIn(u);
      return { abre: 0.02 * k * e, dy: 0.022 * k * e };
    }
    // abre e sobe, fica aberto o giro inteiro e solta um pouco antes do fim (a mola fecha passando do ponto)
    case "girar":
      return u < 0.9 ? { abre: 0.036, dy: -0.026 } : {};
    case "subir":
      return { dy: 0.04 * k, abre: -0.008 * k };
    case "no_ar":
      return { dy: -0.02 * k - 0.025 * k * u, abre: 0.012 * k };
    case "descer":
      return { dy: -0.045 * k, abre: 0.015 * k };
    case "pousar":
      return u < 0.5 ? { dy: 0.05 * k, abre: 0.02 * k } : {};
    case "quicar": {
      const t = (u * vezes) % 1;
      if (t <= 0.2 || t >= 0.85) return { dy: 0.025 * k, abre: 0.012 * k };
      return { dy: (t < 0.52 ? 0.025 : -0.03) * k };
    }
    default:
      return {};
  }
}

function alvo(movimentos: Trecho[], f: number): Alvo {
  const out = { abre: 0, dy: 0, dx: 0 };
  for (const m of movimentos) {
    if (f < m.de || f >= m.ate) continue;
    const a = alvoDe(m, (f - m.de) / Math.max(1e-6, m.ate - m.de));
    out.abre += a.abre ?? 0;
    out.dy += a.dy ?? 0;
    out.dx += a.dx ?? 0;
  }
  return out;
}

/** Quadros por segundo do laço (= FPS do template). */
const QPS = 30;
/** A mola: quantas idas e voltas por segundo e quanto ela freia (1 = chega sem passar do ponto). */
const MOLA_HZ = 3.2;
const MOLA_FREIO = 0.42;
const PASSOS = 8;

const curvas = new WeakMap<Trecho[], Map<string, Alvo[]>>();

/** As pontas em cada quadro do laço: a mola atrás do alvo, rodada duas voltas (a segunda já fecha o laço).
    `atraso` (quadros) deixa a mola do ponto mais mole: um rabo comprido chega depois. */
function curva(movimentos: Trecho[], n: number, atraso: number): Alvo[] {
  let porLaco = curvas.get(movimentos);
  if (!porLaco) curvas.set(movimentos, (porLaco = new Map()));
  const chave = `${n}:${atraso}`;
  const pronta = porLaco.get(chave);
  if (pronta) return pronta;
  const w = Math.PI * 2 * MOLA_HZ * (3 / Math.max(1, atraso));
  const dt = 1 / QPS / PASSOS;
  const pos = { abre: 0, dy: 0, dx: 0 }, vel = { abre: 0, dy: 0, dx: 0 };
  const out: Alvo[] = [];
  const total = Math.round(n);
  for (let f = 0; f < total * 3; f++) {
    if (f >= total * 2) out.push({ ...pos });
    for (let p = 0; p < PASSOS; p++) {
      const a = alvo(movimentos, wrap(f + p / PASSOS, total));
      for (const c of ["abre", "dy", "dx"] as const) {
        vel[c] += (w * w * (a[c] - pos[c]) - 2 * MOLA_FREIO * w * vel[c]) * dt;
        pos[c] += vel[c] * dt;
      }
    }
  }
  porLaco.set(chave, out);
  return out;
}

/** O desvio de cada ponto no quadro f do laço de n quadros, em px da IMAGEM da pose (um preso é sempre 0). */
export function desvios(
  pontos: Ponto[],
  lugar: OndeAPose,
  larguraDaImagem: number,
  _palco: { centro: number; pe: number; altura: number; pulo: number },
  movimentos: Trecho[],
  f: number,
  n: number,
): { dx: number; dy: number }[] {
  const altura = (lugar.h / lugar.w) * larguraDaImagem;
  const presos = pontos.filter(p => p.presa);
  const meio = presos.length ? presos.reduce((s, p) => s + p.x, 0) / presos.length : larguraDaImagem / 2;
  const total = Math.round(n);
  return pontos.map(p => {
    if (p.presa) return { dx: 0, dy: 0 };
    const peso = p.peso ?? 1;
    const c = curva(movimentos, total, p.atraso ?? 3)[wrap(Math.round(f), total)];
    // quem está em cima do eixo do corpo (a cabeça) não abre para lado nenhum
    const lado = Math.max(-1, Math.min(1, (p.x - meio) / (larguraDaImagem * 0.12)));
    let dx = (c.abre * lado + c.dx) * altura * peso;
    let dy = c.dy * altura * peso;
    // o teto de cada ponto, pelo peso dele: uma ponta nunca anda mais que isto (um braço não cresce)
    const teto = altura * 0.07 * peso, tam = Math.hypot(dx, dy);
    if (tam > teto) { dx *= teto / tam; dy *= teto / tam; }
    return { dx, dy };
  });
}
