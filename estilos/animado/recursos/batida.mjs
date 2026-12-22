#!/usr/bin/env node
/* A BATIDA DE UMA MÚSICA: em que segundo ela bate, para cada frase, corte ou pancada cair junto.

   node estilos/animado/recursos/batida.mjs <musica> [--de <s>] [--ate <s>]

   Só ffmpeg e contas: a energia que NASCE a cada 1/100 s (o grave vale mais, é o bumbo), a distância entre batidas que
   melhor a explica (72 a 176 por minuto) e onde a primeira cai. Escreve as batidas do trecho, os tempos fortes (um a cada
   quatro) e onde a música cresce. Com a batida pouco clara ela diz, em vez de inventar. */

import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

// (um número de amostras inteiro por passo: com 11025 cada passo saía 0,2% mais curto, e a batida toda com ele)
const RITMO = 12000;
const POR_S = 100;
const PULO = RITMO / POR_S;

/** O som em mono, de `de` a `ate`. */
const ler = (arquivo, de, ate) => {
  const r = spawnSync("ffmpeg", ["-v", "error", "-ss", String(de), "-t", String(ate - de), "-i", arquivo, "-ac", "1", "-ar", String(RITMO), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`não li ${arquivo}: ${String(r.stderr).trim().slice(0, 200)}`);
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.byteLength / 4));
};

/** Quanta energia nasce a cada passo: no grave (até ~150 Hz) e no som inteiro. */
export const nascimentos = som => {
  const n = Math.floor(som.length / PULO);
  const grave = new Float32Array(n);
  const tudo = new Float32Array(n);
  const a = 1 - Math.exp((-2 * Math.PI * 150) / RITMO);
  let [b1, b2] = [0, 0];
  for (let i = 0; i < n; i++) {
    let [g, t] = [0, 0];
    for (let j = i * PULO; j < (i + 1) * PULO; j++) {
      b1 += a * (som[j] - b1);
      b2 += a * (b1 - b2);
      g += b2 * b2;
      t += (som[j] - b1) ** 2;
    }
    grave[i] = Math.log1p(4000 * (g / PULO));
    tudo[i] = Math.log1p(4000 * (t / PULO));
  }
  const nasce = x => x.map((v, i) => Math.max(0, v - (x[i - 2] ?? v)));
  const [ng, nt] = [nasce(grave), nasce(tudo)];
  const media = x => x.reduce((s, v) => s + v, 0) / Math.max(1, x.length) || 1;
  const [mg, mt] = [media(ng), media(nt)];
  const forca = ng.map((v, i) => (1.6 * v) / mg + (0.7 * nt[i]) / mt);
  return { forca, volume: tudo.map((v, i) => v + grave[i]), grave: ng };
};

const pega = (x, i) => {
  const k = Math.floor(i);
  return k < 0 || k + 1 >= x.length ? 0 : x[k] + (x[k + 1] - x[k]) * (i - k);
};
/** Quanto a força cai em cima de uma grade de passo `p` que começa em `f` (em passos de 1/100 s). */
const naGrade = (x, p, f) => {
  let [s, n] = [0, 0];
  for (let i = f; i < x.length; i += p) {
    s += Math.max(pega(x, i - 1), pega(x, i), pega(x, i + 1));
    n++;
  }
  return s / Math.max(1, n);
};

/** { bpm, primeira (s), certeza, fortes (qual das quatro é o tempo forte) }. */
export const acharBatida = ({ forca, grave }) => {
  const media = forca.reduce((s, v) => s + v, 0) / Math.max(1, forca.length);
  const x = forca.map(v => v - media);
  const auto = atraso => {
    let s = 0;
    const k = Math.floor(atraso);
    const r = atraso - k;
    for (let i = 0; i + k + 1 < x.length; i++) s += x[i] * (x[i + k] * (1 - r) + x[i + k + 1] * r);
    return s / Math.max(1, x.length - k);
  };
  const zero = auto(0) || 1;
  let melhor = { nota: -1, bpm: 120, bate: 0 };
  for (let bpm = 72; bpm <= 176; bpm += 0.5) {
    const p = (60 * POR_S) / bpm;
    const bate = (auto(p) + 0.5 * auto(2 * p) + 0.5 * auto(4 * p)) / 2 / zero;
    // o ouvido marca perto de 118 por minuto: entre um andamento e o dobro dele, o mais perto
    const nota = bate * Math.exp(-0.5 * (Math.log2(bpm / 118) / 0.55) ** 2);
    if (nota > melhor.nota) melhor = { nota, bpm, bate };
  }
  // afina: a grade inteira, com o começo dela, no som todo
  let fino = { nota: -1, p: (60 * POR_S) / melhor.bpm, f: 0 };
  for (let bpm = melhor.bpm - 1; bpm <= melhor.bpm + 1; bpm += 0.02) {
    const p = (60 * POR_S) / bpm;
    for (let f = 0; f < p; f += 1) {
      const nota = naGrade(forca, p, f);
      if (nota > fino.nota) fino = { nota, p, f };
    }
  }
  // a grade acima erra uns décimos de batida por minuto, e em 40 s isso já se ouve: uma reta pelos picos de verdade
  for (const raio of [6, 4, 3]) {
    let [n, sk, si, skk, ski] = [0, 0, 0, 0, 0];
    for (let k = 0; fino.f + k * fino.p < forca.length; k++) {
      const alvo = Math.round(fino.f + k * fino.p);
      let pico = -1;
      for (let i = Math.max(0, alvo - raio); i <= Math.min(forca.length - 1, alvo + raio); i++) if (pico < 0 || forca[i] > forca[pico]) pico = i;
      const peso = pico < 0 ? 0 : forca[pico];
      n += peso;
      sk += peso * k;
      si += peso * pico;
      skk += peso * k * k;
      ski += peso * k * pico;
    }
    const d = n * skk - sk * sk;
    if (n <= 0 || d <= 0) break;
    const p = (n * ski - sk * si) / d;
    fino = { ...fino, p, f: (si - p * sk) / n };
  }
  while (fino.f >= fino.p) fino.f -= fino.p;
  if (fino.f < 0) fino.f += fino.p;
  const fortes = [0, 1, 2, 3].map(k => naGrade(grave, fino.p * 4, fino.f + k * fino.p) + 0.35 * naGrade(forca, fino.p * 4, fino.f + k * fino.p));
  return { bpm: (60 * POR_S) / fino.p, primeira: fino.f / POR_S, certeza: melhor.bate, forte: fortes.indexOf(Math.max(...fortes)) };
};

/** Os segundos em que a música cresce: a força média dos 2 s seguintes bem acima dos 2 s de antes. */
const ondeCresce = (volume, batidas) => {
  const media = (a, b) => {
    const t = volume.slice(Math.max(0, Math.round(a * POR_S)), Math.round(b * POR_S));
    return t.reduce((s, v) => s + v, 0) / Math.max(1, t.length);
  };
  return batidas.map(b => ({ b, sobe: media(b, b + 2) - media(b - 2, b) })).filter(x => x.b > 2 && x.sobe > 0.8).sort((p, q) => q.sobe - p.sobe)
    .reduce((l, x) => (l.some(y => Math.abs(y.b - x.b) < 3) ? l : [...l, x]), []).slice(0, 3).map(x => x.b).sort((p, q) => p - q);
};

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { de: { type: "string" }, ate: { type: "string" } } });
  const de = Number(values.de ?? 0);
  const ate = Number(values.ate ?? de + 60);
  if (!positionals[0] || !(ate > de)) {
    console.error("uso: node batida.mjs <musica> [--de <s>] [--ate <s>]");
    process.exit(2);
  }
  try {
    const n = nascimentos(ler(positionals[0], de, ate));
    if (n.forca.length < 4 * POR_S) throw new Error("o trecho tem menos de 4 s");
    const b = acharBatida(n);
    const passo = 60 / b.bpm;
    const todas = [];
    for (let t = b.primeira; t < n.forca.length / POR_S; t += passo) todas.push(t);
    const s = l => l.map(t => (t + de).toFixed(2)).join(" ");
    console.log(`${b.bpm.toFixed(1)} batidas por minuto: uma a cada ${passo.toFixed(3)} s${b.certeza < 0.12 ? ". ATENÇÃO: a batida desta música é pouco clara; escolha outra para um filme que bate com ela" : ""}`);
    console.log(`tempos fortes (s da música): ${s(todas.filter((_, i) => i % 4 === b.forte))}`);
    console.log(`todas: ${s(todas)}`);
    const cresce = ondeCresce(n.volume, todas);
    if (cresce.length) console.log(`cresce em: ${s(cresce)}`);
    console.log("O segundo no VÍDEO = o segundo da música − o ponto em que ela entra + o segundo em que o bloco começa.");
  } catch (erro) {
    console.error(erro instanceof Error ? erro.message : String(erro));
    process.exit(1);
  }
}
