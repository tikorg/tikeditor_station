/*
 * Os personagens do jeito FOFINHO (tikeditor, 2026-12-20): gente de massinha, com a cabeça modelada (bochecha, nariz,
 * orelha), olho redondo de verdade com pálpebra, sobrancelha, boca que abre, cabelo em mechas, mão de dedos, roupa com
 * gola, punho e barra. O esqueleto e a vida (o passo, o braço que vai para o gesto, a respiração, o olhar) são os mesmos
 * do corpo de sempre (corpo.js): este arquivo deixa ele fazer a pose e veste os ossos com formas novas. Os campos do
 * `elenco.quadro` valem todos; a mais: `expressao: D.anima.passa(t, em, 'smile', 'shock')` (o rosto vai de uma para a
 * outra) e `olharY` (-1 para baixo, 1 para cima).
 */
import * as THREE from 'three';
import { Corpo, eTroca, trocaPorLado } from './corpo.js';
import { palpebra } from './elenco.js';
import { bracoLivre, vidaDoCorpo, pesoDaFala } from './vida.js';
import { SKIN, EXPRESSOES, mix, shade } from './boneco.js';
import { fofo, aquecer, PELE } from './fofinho.js';
import { massa, junta, tira, cruza, ovo, bastao, poligono, naFrente } from './massa.js';

const { PI, sin, cos, abs, max, min, hypot, atan2 } = Math;
const rad = d => (d * PI) / 180, clamp = (x, a, b) => max(a, min(b, x)), suave = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const L3 = (a, b, k) => a + (b - a) * k;
const hh = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const formas = new Map();
export const forma = (k, f) => { let g = formas.get(k); if (!g) { g = f(); formas.set(k, g); } return g; };

/* ---------------- as medidas ---------------- */
const BUILDS = {
  adult: { cabeca: 1, tronco: [1, 1, 1], pernas: 1, bracos: 1 },
  stout: { cabeca: 1.02, tronco: [1.16, 1.02, 1.28], pernas: 0.93, bracos: 1 },
  kid: { cabeca: 0.94, tronco: [0.76, 0.68, 0.8], pernas: 0.56, bracos: 0.66 },
};
export function medidasFofas(o) {
  const B = BUILDS[o.build] || BUILDS.adult, pe = 0.055, coxa = 0.33 * B.pernas, canela = 0.33 * B.pernas;
  const quadril = pe + (coxa + canela) * 0.985, topo = quadril + 0.455 * B.tronco[1], cab = [0.2 * B.cabeca, 0.22 * B.cabeca, 0.2 * B.cabeca];
  const cabecaY = topo + 0.225 * B.cabeca;
  return { B, cab, tr: [0.17 * B.tronco[0], 0.25 * B.tronco[1], 0.13 * B.tronco[2]], coxa, canela, canelaEmPe: canela, pe, quadril, troncoY: quadril + 0.2, topo, cabecaY, pescoco: topo - 0.005,
    ombro: [0.132 * B.tronco[0], quadril + 0.375 * B.tronco[1]], quadrilX: 0.074 * B.tronco[0], braco: 0.225 * B.bracos, antebraco: 0.215 * B.bracos, altura: cabecaY + cab[1] };
}

/* ---------------- a cabeça (metros, a partir do centro; +z é a frente) ---------------- */
const OLHO = { x: 0.079, y: 0.002, r: 0.0565, alto: 1.14, fundo: 0.6 };
function cabecaSdf(x, y, z) {
  const ax = abs(x);
  let d = ovo(x, y, z, 0, 0.035, -0.012, 0.193, 0.19, 0.192);
  d = junta(d, ovo(x, y, z, 0, -0.075, 0.028, 0.158, 0.118, 0.145), 0.07);
  d = junta(d, ovo(ax, y, z, 0.084, -0.073, 0.098, 0.07, 0.062, 0.066), 0.045);   // as bochechas
  d = junta(d, ovo(x, y, z, 0, -0.158, 0.1, 0.05, 0.034, 0.042), 0.045);           // o queixo
  d = tira(d, ovo(ax, y, z, OLHO.x + 0.002, OLHO.y, 0.222, 0.05, 0.052, 0.04), 0.035); // a órbita
  d = junta(d, ovo(x, y, z, 0, -0.046, 0.192, 0.0225, 0.0185, 0.0235), 0.02);       // o nariz
  let e = ovo(ax, y, z, 0.2, -0.012, -0.012, 0.02, 0.044, 0.031);                   // a orelha, com o côncavo dela
  e = tira(e, ovo(ax, y, z, 0.222, -0.008, 0.006, 0.014, 0.026, 0.017), 0.012);
  return junta(d, e, 0.016);
}
/* A pele em volta do olho, para a pálpebra continuar nela: a normal e a fundura de cada ponto (os dois lados são iguais). */
let peleDoOlho = null;
function peleEmVolta() {
  if (peleDoOlho) return peleDoOlho;
  const n = 64, a = new Uint16Array(n * n * 4), h = THREE.DataUtils.toHalfFloat, z = (x, y) => naFrente(cabecaSdf, x, y), e = 0.0015;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = PELE.x + (PELE.lado * (i + 0.5)) / n, y = PELE.y + (PELE.lado * (j + 0.5)) / n, dx = (z(x + e, y) - z(x - e, y)) / (2 * e), dy = (z(x, y + e) - z(x, y - e)) / (2 * e), L = hypot(dx, dy, 1);
    a.set([h(-dx / L), h(-dy / L), h(1 / L), h(z(x, y))], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(a, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (peleDoOlho = t);
}
const cranioSdf = (x, y, z) => ovo(x, y, z, 0, 0.035, -0.012, 0.193, 0.19, 0.192);
const geoCabeca = () => forma('cabeca', () => massa(cabecaSdf, [-0.24, -0.215, -0.22], [0.24, 0.24, 0.235], 0.0062));

/* ---------------- o cabelo ---------------- */
/** Mechas: cada uma é uma linha de pontos com a grossura em cada ponto. */
const mechas = (x, y, z, lista, k = 0.012) => { let d = 1e3; for (const m of lista) for (let i = 0; i < m.length - 1; i++) { const a = m[i], b = m[i + 1]; d = junta(d, bastao(x, y, z, a, b, a[3], b[3]), k); } return d; };
/** Um arco de mecha pela cabeça: de (azimute, altura) a (azimute, altura) em graus, levantado `sobe` metros no meio. */
function arco(a0, e0, a1, e1, r0, r1, rm, sobe = 0, n = 6) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = rad(L3(a0, a1, u)), e = rad(L3(e0, e1, u)), r = L3(r0, r1, u) + (rm - (r0 + r1) / 2) * sin(PI * u) , s = 1 + (0.006 + sobe * sin(PI * u)) / 0.19;
    pts.push([sin(a) * cos(e) * 0.193 * s, 0.035 + sin(e) * 0.19 * s, -0.012 + cos(a) * cos(e) * 0.192 * s, r]);
  }
  return pts;
}
export const PENTEADOS = {
  /* curto, para o lado: a massa do topo em mechas largas que nascem do repartido, o topete, a lateral rente */
  curto() {
    const m = [];
    for (let i = 0; i < 7; i++) { const u = i / 6; m.push(arco(L3(18, 165, u), 62 + 10 * sin(PI * u), L3(-58, -128, u), L3(40, 30, u), 0.034, 0.018, 0.04, 0.012)); }
    m.push(arco(40, 58, -22, 46, 0.026, 0.012, 0.036, 0.03), arco(48, 50, 6, 40, 0.022, 0.009, 0.026, 0.016), arco(62, 62, 88, 26, 0.03, 0.016, 0.03, 0.004), arco(90, 62, 112, 24, 0.032, 0.018, 0.032, 0.004), arco(130, 62, 142, 18, 0.034, 0.02, 0.036, 0.004), arco(170, 60, 176, 8, 0.034, 0.02, 0.036, 0.004), arco(-150, 40, -155, 6, 0.03, 0.02, 0.034, 0.004));
    const linha = (x, z) => { const a = abs(atan2(x, z)) * 180 / PI; return L3(0.15, 0.02, suave((a - 42) / 34)) + L3(0, -0.12, suave((a - 88) / 70)); };
    return (x, y, z) => {
      const rente = cruza(cranioSdf(x, y, z) - 0.011, linha(x, z) - y, 0.012);
      // o alto da cabeça cheio, com o redemoinho
      const alto = ovo(x, y, z, 0.012, 0.196, -0.03, 0.115, 0.05, 0.115) - 0.0022 * sin(atan2(x - 0.02, z + 0.05) * 9 + hypot(x - 0.02, z + 0.05) * 40);
      return junta(junta(rente, alto, 0.03), mechas(x, y, z, m, 0.0045), 0.012);
    };
  },
  /* preso: puxado para trás em mechas lisas, o repartido de lado, a franja que desce pelos dois lados, o coque no alto */
  coque() {
    const m = [];
    for (let i = 0; i < 9; i++) { const a = -80 + i * 20; m.push(arco(a, 47 - 14 * abs(a) / 80, a * 1.9, 72, 0.02, 0.022, 0.027, 0.004)); }
    m.push(arco(16, 56, -74, 14, 0.03, 0.014, 0.034, 0.012, 8), arco(20, 56, 72, 16, 0.024, 0.012, 0.028, 0.01, 8), arco(-72, 18, -84, -10, 0.013, 0.005, 0.011, 0.003), arco(72, 18, 85, -8, 0.012, 0.005, 0.01, 0.003));
    const linha = (x, z) => { const a = abs(atan2(x, z)) * 180 / PI; return L3(0.135, 0.035, suave((a - 35) / 45)) + L3(0, -0.13, suave((a - 90) / 70)); };
    const giro = (x, y, z) => { const X = x, Y = y - 0.262, Z = z + 0.055, a = atan2(Z, X), r = hypot(X, Z); return ovo(X, Y, Z, 0, 0, 0, 0.078, 0.066, 0.078) - 0.0055 * sin(a * 3 + r * 62 + Y * 34); };
    return (x, y, z) => {
      const n = 0.0035 * sin(atan2(x, z + 0.01) * 22), base = cruza(cranioSdf(x, y, z) - 0.016 - n, linha(x, z) - y, 0.014);
      return junta(junta(base, mechas(x, y, z, m, 0.008), 0.012), giro(x, y, z), 0.012);
    };
  },
  /* solto até o queixo */
  chanel() {
    const m = [];
    for (let i = 0; i < 12; i++) { const a = 62 + i * 21.5; m.push([...arco(a, 66, a, 8, 0.03, 0.034, 0.036, 0.01), [sin(rad(a)) * 0.212, -0.09, -0.012 + cos(rad(a)) * 0.208, 0.034], [sin(rad(a)) * 0.2, -0.158, -0.012 + cos(rad(a)) * 0.198, 0.02]]); }
    m.push(arco(18, 60, -62, 18, 0.032, 0.02, 0.036, 0.014, 8), arco(24, 60, 64, 18, 0.028, 0.02, 0.032, 0.012, 8));
    const linha = (x, z) => { const a = abs(atan2(x, z)) * 180 / PI; return L3(0.14, -0.12, suave((a - 45) / 40)); };
    return (x, y, z) => junta(cruza(cranioSdf(x, y, z) - 0.02, linha(x, z) - y, 0.014), mechas(x, y, z, m, 0.008), 0.014);
  },
  /* embaixo do boné: só a nuca e a costeleta */
  nuca() {
    const linha = (x, z) => { const a = abs(atan2(x, z)) * 180 / PI; return L3(0.1, 0.01, suave((a - 55) / 25)) + L3(0, -0.12, suave((a - 88) / 70)); };
    return (x, y, z) => cruza(cranioSdf(x, y, z) - 0.011 - 0.003 * sin(atan2(x, z) * 20), linha(x, z) - y, 0.012);
  },
};
export const CABELOS = Object.keys(PENTEADOS).filter(k => k !== 'nuca');
const geoCabelo = p => forma('cabelo ' + p, () => massa(PENTEADOS[p](), [-0.262, -0.2, -0.27], [0.262, 0.35, 0.262], 0.0066));
const geoBone = () => forma('bone', () => massa((x, y, z) => {
  const copa = cruza(ovo(x, y, z, 0, 0.05, -0.014, 0.214, 0.2, 0.214) - 0.003 * cos(atan2(x, z) * 3) ** 8, 0.072 - y + 0.12 * (0.1 - z) * 0.5, 0.016);
  const aba = cruza(ovo(x, y - 0.05 * (1 - (x / 0.16) ** 2) * 0.4, z, 0, 0.083, 0.175, 0.155, 0.2, 0.15), abs(y - 0.085 - 0.022 * (1 - (x / 0.16) ** 2) + (z - 0.18) * 0.16) - 0.007, 0.008);
  return junta(junta(copa, cruza(aba, 0.1 - z, 0.01), 0.008), ovo(x, y, z, 0, 0.252, -0.014, 0.018, 0.01, 0.018), 0.005);
}, [-0.24, 0, -0.25], [0.24, 0.28, 0.35], 0.0066));

/* ---------------- o rosto: cada expressão é um punhado de números (a troca passa de um para o outro) ----------------
 * sup, inf: a pálpebra de cima e a de baixo (graus: 60 aberta, 0 no meio); caida: o canto de fora cai (graus);
 * iris, pup: os tamanhos; sob: a sobrancelha [sobe (m), gira (graus; + = preocupada)]; boca: [x, y, meia largura, curva];
 * abre: [para cima, para baixo, dentes, língua]; mais: [onda, rubor, dentes cerrados, o lado]. */
const BASE = { sup: 43, inf: -56, caida: 0, iris: 0.66, pup: 0.52, sob: [0, 0], boca: [0, -0.108, 0.036, 0.007], abre: [0, 0, 0, 0], mais: [0, 0.2, 0, 0] };
const BOCAS = {
  dash: {}, smile: { boca: [0, -0.107, 0.042, 0.013] }, smileWide: { boca: [0, -0.104, 0.05, 0.018], abre: [0, 0.016, 0.01, 0.3] },
  grin: { boca: [0, -0.103, 0.047, 0.017], abre: [0.002, 0.026, 0.012, 0.6] }, laugh: { boca: [0, -0.098, 0.052, 0.018], abre: [0.004, 0.046, 0.014, 0.8] },
  o: { boca: [0, -0.11, 0.02, 0], abre: [0.009, 0.013, 0, 0.2] }, O: { boca: [0, -0.112, 0.026, 0], abre: [0.02, 0.036, 0, 0.5] },
  frown: { boca: [0, -0.112, 0.034, -0.01] }, smirk: { boca: [0.006, -0.107, 0.037, 0.008], mais: [0, 0.2, 0, 0.006] },
  wave: { boca: [0, -0.112, 0.034, -0.003], mais: [0.0042, 0.2, 0, 0] }, teeth: { boca: [0, -0.108, 0.042, 0.002], abre: [0.011, 0.013, 0, 0], mais: [0, 0.2, 1, 0] },
  lick: { boca: [0, -0.105, 0.044, 0.016], abre: [0, 0.018, 0, 1] },
};
const R = (b, x) => ({ ...BASE, ...BOCAS[b], ...x, mais: [(x.mais || BOCAS[b].mais || BASE.mais)[0], x.rubor != null ? x.rubor : 0.2, (BOCAS[b].mais || BASE.mais)[2], (BOCAS[b].mais || BASE.mais)[3]] });
const ROSTOS = {
  neutral: R('dash', {}), stern: R('frown', { sup: 34, inf: -44, caida: -8, sob: [-0.01, -13] }),
  grin: R('grin', { sup: 42, inf: -34, sob: [0.012, 3], rubor: 0.34 }), laugh: R('laugh', { sup: 21, inf: 19, sob: [0.016, 4], rubor: 0.42 }),
  whistle: R('o', { sup: 40, inf: -48, sob: [0.008, 4] }), nervous: R('wave', { sup: 52, inf: -50, iris: 0.5, caida: 6, sob: [0.014, 21], rubor: 0.3 }),
  shock: R('O', { sup: 74, inf: -80, iris: 0.42, pup: 0.46, sob: [0.024, 9], rubor: 0.14 }),
  relief: R('smileWide', { sup: 18, inf: 16, caida: 4, sob: [0.01, 11], rubor: 0.36 }), relief_open: R('grin', { sup: 18, inf: 16, caida: 4, sob: [0.01, 11], rubor: 0.36 }),
  dazed: R('wave', { sup: 34, inf: -42, iris: 0.5, caida: 8, sob: [0.01, 14] }), pained: R('teeth', { sup: 4, inf: -3, caida: 8, sob: [-0.004, 19], rubor: 0.36 }),
  smile: R('smirk', { sup: 44, inf: -44, sob: [0.006, 3], rubor: 0.3 }), smile_closed: R('smile', { sup: 21, inf: 19, sob: [0.01, 4], rubor: 0.36 }),
  lick: R('lick', { sup: 44, inf: -44, sob: [0.008, 3], rubor: 0.3 }), angry: R('frown', { sup: 32, inf: -38, caida: -16, sob: [-0.016, -24], rubor: 0.34 }),
};
const misturar = (a, b, k) => { const o = {}; for (const c of Object.keys(BASE)) o[c] = Array.isArray(a[c]) ? a[c].map((v, i) => L3(v, b[c][i], k)) : L3(a[c], b[c], k); return o; };
const ABERTAS = ['o', 'grin', 'smileWide', 'grin'];
/** A boca de quem fala, sem degrau: a sílaba de agora indo para a próxima (~7 por segundo). */
function falaFofa(t, falando, i, rosto) {
  const p = pesoDaFala(t, falando, 0.12); if (p <= 0) return rosto;
  const k = t * 6.4 + i * 0.37, s = Math.floor(k), b = n => { const h = hh(n, i + 3); return BOCAS[h < 0.3 ? 'smile' : ABERTAS[Math.floor(hh(n, i + 7) * ABERTAS.length)]]; };
  const c = n => ({ ...rosto, boca: b(n).boca.map((v, j) => L3(rosto.boca[j], v, 0.7)), abre: (b(n).abre || BASE.abre).map(v => v * 0.85) });
  return misturar(rosto, misturar(c(s), c(s + 1), suave(k - s)), p);
}

/* ---------------- a roupa (metros, a partir do quadril) ---------------- */
function troncoSdf(fem) {
  return fem ? (x, y, z) => {
    let d = ovo(x, y, z, 0, 0.32, 0.004, 0.142, 0.135, 0.108);
    d = junta(d, ovo(x, y, z, 0, 0.18, 0, 0.122, 0.12, 0.098), 0.06); d = junta(d, ovo(x, y, z, 0, 0.03, -0.004, 0.158, 0.11, 0.122), 0.07);
    return junta(d, bastao(x, y, z, [-0.088, 0.383, -0.004], [0.088, 0.383, -0.004], 0.055), 0.04);
  } : (x, y, z) => {
    let d = ovo(x, y, z, 0, 0.32, 0, 0.164, 0.14, 0.114);
    d = junta(d, ovo(x, y, z, 0, 0.11, 0.01, 0.163, 0.2, 0.134), 0.08);
    return junta(d, bastao(x, y, z, [-0.1, 0.385, -0.004], [0.1, 0.385, -0.004], 0.06), 0.04);
  };
}
/** Uma camada por cima do corpo com o recorte de um desenho de frente (`forma2` < 0 por dentro). */
const camada = (corpo, forma2, alto, k = 0.006) => (x, y, z) => (z < 0.02 ? 0.05 + abs(z - 0.02) : cruza(cruza(corpo(x, y, z) - alto, forma2(x, y), k), -(corpo(x, y, z) - alto + 0.022), 0.003));
const espelho = f => (x, y) => min(f(x, y), f(-x, y));
const caixa2 = (x, y, cx, cy, w, h, r) => { const a = abs(x - cx) - w + r, b = abs(y - cy) - h + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
const LO = [-0.25, -0.27, -0.2], HI = [0.25, 0.5, 0.2], PASSO = 0.0072;

/** As peças da roupa de um corpo: [{ geo, cor, tipo, … }], com o que cada roupa pede. */
function vestir(o, fem) {
  const corpo = troncoSdf(fem), id = fem ? 'f' : 'm', pecas = [];
  if (o.jaleco) {
    const casaco = saia => (x, y, z) => {
      let d = corpo(x, y, z) - 0.014 - (z > 0 ? 0.0045 * suave((x + 0.004) / 0.008) * suave(z / 0.07) : 0);
      // a barra abre para baixo; a frente aberta deixa ver a roupa de dentro
      if (saia) { const w = (fem ? 0.171 : 0.176) + 0.022 * suave(-y / 0.24) - 0.55 * max(0, y - 0.01), q = hypot(x / w, (z + 0.004) / (w * 0.8)); d = junta(d, max((q - 1) * w * 0.8, abs(y + 0.09) - 0.19), 0.018); }
      d = cruza(d, (saia ? -0.215 : -0.045) - y, 0.012);
      const abre = y > 0.17 ? (y - 0.17) * 0.27 : (-0.06 - y) * 0.3;
      if (z > 0 && (y > 0.15 || y < -0.03)) d = tira(d, abs(x) - abre, 0.008);
      return tira(d, ovo(x, y, z, 0, 0.5, 0.004, 0.074, 0.11, 0.07), 0.01);
    };
    for (const saia of [true, false]) pecas.push({ quando: saia ? 'empe' : 'sentado', cor: o.jacket, tipo: 'pano', geo: forma('jaleco ' + id + saia, () => massa(casaco(saia), LO, HI, PASSO)) });
    pecas.push({ nome: 'blusa', cor: o.camisa || '#5fa3c9', tipo: 'pano', geo: forma('blusa ' + id, () => massa((x, y, z) => tira(cruza(cruza(corpo(x, y, z) - 0.002, 0.1 - y, 0.01), 0.018 - z, 0.01), ovo(x, y, z, 0, 0.5, 0.03, 0.05, 0.085, 0.06), 0.012), LO, HI, PASSO)) });
    const lapela = espelho((x, y) => poligono(x, y, [[0.004, 0.158], [0.072, 0.43], [0.1, 0.405], [0.088, 0.345], [0.112, 0.33], [0.096, 0.28]]) - 0.004);
    pecas.push({ nome: 'lapela', cor: shade(o.jacket, 0.985), tipo: 'pano', geo: forma('lapela ' + id, () => massa((x, y, z) => junta(camada(corpo, lapela, 0.025)(x, y, z), tira(cruza(hypot(hypot(x / 1.12, z + 0.012) - 0.07, (y - 0.425 - z * 0.14) * 0.62) - 0.016, 0.395 - y, 0.01), ovo(x, y, z, 0, 0.36, 0.09, 0.062, 0.12, 0.07), 0.01), 0.008), LO, HI, 0.0056)) });
    pecas.push({ nome: 'bolsos', cor: shade(o.jacket, 0.97), tipo: 'pano', geo: forma('bolsos ' + id, () => massa((x, y, z) => camada(corpo, (a, b) => caixa2(a, b, fem ? 0.078 : 0.088, 0.262, 0.034, 0.036, 0.01), 0.0225)(x, y, z), LO, HI, 0.005)) });
    pecas.push({ nome: 'miudo', cor: '#e8ded0', tipo: 'brinquedo', geo: forma('botoes ' + id, () => { const gs = [0.135, 0.06, -0.015].map(y => { const z = naFrente(corpo, 0.014, y, 0.014); return new THREE.SphereGeometry(1, 16, 10).scale(0.0095, 0.0095, 0.005).translate(0.016, y, z + 0.002); }); return juntar(gs); }) });
    const zc = naFrente(corpo, fem ? 0.088 : 0.098, 0.3, 0.02);
    pecas.push({ nome: 'miudo', cor: '#3f6fd0', tipo: 'brinquedo', geo: forma('caneta ' + id, () => new THREE.CapsuleGeometry(0.0055, 0.05, 6, 12).rotateZ(-0.1).translate(fem ? 0.088 : 0.098, 0.3, zc)) });
  } else {
    const bar = -0.052;
    const malha = (x, y, z) => {
      const c = corpo(x, y, z), solto = 0.006 + 0.008 * suave((0.1 - y) / 0.12);
      let d = cruza(c - solto, bar - y, 0.014);
      return tira(d, ovo(x, y, z, 0, 0.5, 0.006, 0.066, 0.075, 0.062), 0.01);
    };
    pecas.push({ cor: o.jacket, tipo: 'malha', malha: [62, 66], geo: forma('malha ' + id, () => massa(malha, LO, HI, PASSO)) });
    // a gola e a barra: um rolinho da mesma malha, um tom abaixo
    pecas.push({ nome: 'gola', cor: shade(o.jacket, 0.93), tipo: 'malha', malha: [70, 10], geo: forma('gola ' + id, () => massa((x, y, z) => junta(hypot(hypot(x / 1.06, z - 0.004) - 0.0625, (y - 0.447 + (z - 0.004) * 0.2) * 0.72) - 0.0145,
      cruza(corpo(x, y, z) - 0.017, abs(y - bar - 0.014) - 0.016, 0.012), 0.001), LO, HI, 0.006)) });
  }
  if (o.estetoscopio) {
    const z = (x, y) => naFrente(corpo, x, y, 0.034), P = (x, y) => new THREE.Vector3(x, y, z(x, y));
    // do peito para o ombro e a nuca, sempre por cima do jaleco
    const noAlto = (x, zz) => { let y = 0.56; while (y > 0.2 && corpo(x, y, zz) > 0.031) y -= 0.001; return y; }, O = (x, zz) => new THREE.Vector3(x, noAlto(abs(x), zz), zz);
    const lado = s => [O(0, -0.088), O(s * 0.048, -0.078), O(s * 0.084, -0.038), O(s * 0.092, 0.01), P(s * 0.084, 0.385), P(s * 0.069, 0.35), P(s * 0.05, 0.28)];
    const alca = new THREE.CatmullRomCurve3([...lado(-1), P(-0.02, 0.225), P(0.004, 0.2), P(0.03, 0.225), ...lado(1).reverse()]), cabo = new THREE.CatmullRomCurve3([P(0.004, 0.2), P(0.006, 0.16), P(-0.016, 0.125), P(-0.044, 0.118)]);
    pecas.push({ nome: 'esteto', cor: '#3d4a63', tipo: 'brinquedo', geo: forma('esteto ' + id, () => juntar([new THREE.TubeGeometry(alca, 90, 0.0068, 10), new THREE.TubeGeometry(cabo, 30, 0.0068, 10)])),
      linhas: [[alca, 70], [cabo, 24]].map(([c, n]) => ({ p: c.getPoints(n).map(v => v.toArray()), larg: 0.0125, cor: 2 })) });
    pecas.push({ cor: '#e3d9cc', tipo: 'metal', geo: forma('campanula ' + id, () => new THREE.CylinderGeometry(0.02, 0.023, 0.012, 28).rotateX(PI / 2).translate(-0.056, 0.114, z(-0.056, 0.114))) });
  }
  // o quadril (a calça) ou a saia
  if (o.dress) {
    const saia = (h, abre) => (x, y, z) => { const w = L3(abre, 0.15, suave((y + h) / (h + 0.02))), a = atan2(x, z), q = hypot(x, z * 1.12) - w - 0.005 * sin(a * 9) * clamp(-y / h, 0, 1); return cruza(cruza(q, y - 0.03, 0.02), -h - y, 0.014); };
    pecas.push({ quando: 'empe', cor: o.dress, tipo: 'pano', geo: forma('saia', () => massa(saia(0.34, 0.235), [-0.27, -0.37, -0.26], [0.27, 0.06, 0.26], 0.0075)) });
  }
  pecas.push({ nome: 'quadril', cor: o.pants, tipo: 'pano', geo: forma('quadril ' + id, () => massa((x, y, z) => ovo(x, y, z, 0, 0.0, -0.002, fem ? 0.152 : 0.154, 0.088, fem ? 0.116 : 0.124), LO, HI, 0.009)) });
  return pecas;
}
function juntar(gs) {
  const pos = [], nor = [], idx = []; let base = 0;
  for (const g of gs) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base); base += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

/* ---------------- a mão: três dedos e o polegar (a direita; a esquerda é ela no espelho) ----------------
 * A palma no zero, os dedos para +y, a palma olha para +z, o polegar para +x. `dobra`: [a primeira junta, a segunda] de
 * cada dedo em graus, para a palma. */
const MAOS = {
  solta: { dobra: [[14, 30], [20, 36], [26, 42]], abre: 0.5, pol: [[0.027, -0.014, 0.006], [0.044, 0.012, 0.017], [0.045, 0.036, 0.024]] },
  aberta: { dobra: [[2, 6], [0, 4], [2, 8]], abre: 1.5, pol: [[0.027, -0.014, 0.004], [0.054, 0.006, 0.008], [0.073, 0.026, 0.008]] },
  segura: { dobra: [[2, 6], [2, 8], [3, 10]], abre: 0.8, pol: [[0.026, -0.02, 0.014], [0.046, -0.008, 0.046], [0.03, 0.019, 0.063]] },
  envolve: { dobra: [[26, 74], [30, 78], [34, 80]], abre: 0.45, pol: [[0.026, -0.014, 0.01], [0.046, 0.008, 0.034], [0.032, 0.034, 0.05]] },
  aponta: { dobra: [[2, 4], [86, 96], [88, 96]], abre: 0.3, pol: [[0.026, -0.012, 0.01], [0.034, 0.01, 0.034], [0.012, 0.02, 0.044]] },
  punho: { dobra: [[84, 96], [86, 96], [88, 96]], abre: 0.2, pol: [[0.026, -0.012, 0.012], [0.032, 0.012, 0.036], [0.008, 0.02, 0.048]] },
};
const geoMao = nome => forma('mao ' + nome, () => {
  const M = MAOS[nome], dedos = [];
  for (let i = 0; i < 3; i++) {
    const x = 0.0245 - i * 0.0245, gira = (0.16 - i * 0.16) * M.abre, l1 = i === 1 ? 0.031 : 0.028, l2 = i === 1 ? 0.027 : 0.024, [a1, a2] = M.dobra[i].map(rad);
    const b = [x, 0.028, 0], d1 = [sin(gira) * cos(a1), cos(gira) * cos(a1), sin(a1)], m = b.map((v, j) => v + d1[j] * l1), a = a1 + a2, d2 = [sin(gira) * cos(a), cos(gira) * cos(a), sin(a)];
    dedos.push([b, m, m.map((v, j) => v + d2[j] * l2)]);
  }
  const f = (x, y, z) => {
    let d = junta(ovo(x, y, z, 0, 0.002, 0, 0.038, 0.037, 0.0195), bastao(x, y, z, [0, -0.018, 0], [0, -0.046, 0], 0.0215, 0.0205), 0.02);
    let q = 1e3;
    for (const [a, b, c] of dedos) q = junta(q, min(bastao(x, y, z, a, b, 0.0142, 0.0136), bastao(x, y, z, b, c, 0.0136, 0.0122)), 0.0035);
    d = junta(d, q, 0.014);
    const [p0, p1, p2] = M.pol;
    return junta(d, junta(bastao(x, y, z, p0, p1, 0.0165, 0.0146), bastao(x, y, z, p1, p2, 0.0146, 0.0128), 0.003), 0.012);
  };
  return massa(f, [-0.06, -0.08, -0.035], [0.095, 0.115, 0.092], 0.0032);
});

/* O sapato: a sola grossa e o cabedal redondo (o tornozelo no zero, a ponta para +z). */
const geoSola = () => forma('sola', () => massa((x, y, z) => cruza(hypot(max(abs(x) - 0.012, 0), max(abs(z - 0.036) - 0.056, 0)) - (0.044 + 0.004 * suave(z / 0.1)), abs(y + 0.041) - 0.0135, 0.01), [-0.08, -0.07, -0.09], [0.08, 0.0, 0.17], 0.005));
const geoCabedal = () => forma('cabedal', () => massa((x, y, z) => cruza(junta(junta(ovo(x, y, z, 0, -0.022, 0.07, 0.05, 0.04, 0.066), ovo(x, y, z, 0, -0.02, 0.0, 0.045, 0.045, 0.055), 0.05), bastao(x, y, z, [0, -0.012, -0.004], [0, 0.02, -0.006], 0.04, 0.034), 0.03), -0.034 - y, 0.006), [-0.08, -0.06, -0.09], [0.08, 0.09, 0.17], 0.005));

/* ---------------- a manga e a perna: um tubo macio que dobra no cotovelo, refeito a cada quadro ---------------- */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Vector3(), _ant = new THREE.Vector3();
class Tubo {
  constructor(aneis = 36, lados = 36) {
    this.n = aneis; this.l = lados; const g = (this.geo = new THREE.BufferGeometry()), q = (aneis + 1) * (lados + 1), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q * 2), 2));
    for (let i = 0; i < aneis; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(idx);
  }
  /** de `A` a `C` passando por `B` (a dobra arredondada), `raio(u)` ao longo, `frente` fixa onde o desenho da malha começa */
  por(A, B, C, raio, frente, mole = 0.42) {
    const { n, l } = this, P = this.geo.attributes.position, N = this.geo.attributes.normal, T = this.geo.attributes.uv;
    _a.lerpVectors(B, A, mole); _b.lerpVectors(B, C, mole);
    const l0 = A.distanceTo(_a), l1 = _a.distanceTo(B) + B.distanceTo(_b), l2 = _b.distanceTo(C), tot = l0 + l1 * 0.9 + l2, ponto = (s, out) => {
      const d = s * tot; if (d < l0) return out.lerpVectors(A, _a, d / l0); if (d > l0 + l1 * 0.9) return out.lerpVectors(_b, C, min(1, (d - l0 - l1 * 0.9) / l2));
      const u = (d - l0) / (l1 * 0.9); return out.set(0, 0, 0).addScaledVector(_a, (1 - u) * (1 - u)).addScaledVector(B, 2 * u * (1 - u)).addScaledVector(_b, u * u);
    };
    const K = this.geo.userData.cano || (this.geo.userData.cano = new Float32Array((n + 1) * 4)); // o miolo e o raio de cada anel
    for (let i = 0; i <= n; i++) {
      const s = i / n; ponto(s, _p); ponto(min(1, s + 0.01), _t); ponto(max(0, s - 0.01), _ant); _t.sub(_ant).normalize();
      _u.copy(frente).addScaledVector(_t, -frente.dot(_t)).normalize(); _w.crossVectors(_t, _u);
      const r = raio(s), dr = (raio(min(1, s + 0.01)) - raio(max(0, s - 0.01))) / (min(1, s + 0.01) - max(0, s - 0.01)) / tot, nn = 1 / hypot(1, dr); K[i * 4] = _p.x; K[i * 4 + 1] = _p.y; K[i * 4 + 2] = _p.z; K[i * 4 + 3] = r;
      for (let j = 0; j <= l; j++) {
        const a = (j / l) * 2 * PI, c = cos(a), e = sin(a), q = i * (l + 1) + j, nx = _u.x * c + _w.x * e, ny = _u.y * c + _w.y * e, nz = _u.z * c + _w.z * e;
        P.setXYZ(q, _p.x + nx * r, _p.y + ny * r, _p.z + nz * r); N.setXYZ(q, (nx - _t.x * dr) * nn, (ny - _t.y * dr) * nn, (nz - _t.z * dr) * nn); T.setXY(q, j / l, s * tot);
      }
    }
    P.needsUpdate = N.needsUpdate = T.needsUpdate = true; this.geo.boundingSphere = null; this.geo.computeBoundingSphere();
  }
}

/* ---------------- para onde a mão vira, em cada gesto ----------------
 * No corpo: [para fora, para cima, para a frente]. `dedos`: para onde apontam (sem = como o antebraço); `pol`: para onde
 * vai o polegar; `mao`: a pose dela. */
const VIRA = {
  acena: { dedos: [0.15, 1, 0.1], pol: [-1, 0, 0], mao: 'aberta' }, alto: { dedos: [0, 1, 0], pol: [-1, 0, 0], mao: 'aberta' }, comemora: { mao: 'punho', pol: [-1, 0, 0.3] },
  aponta: { pol: [-0.8, 0.6, 0], mao: 'aponta' }, mostra: { dedos: [0.45, 0.12, 1], pol: [1, 0.35, 0], mao: 'aberta' }, frente: { dedos: [0.1, 0.3, 1], pol: [1, 0.3, 0], mao: 'aberta' },
  empurra: { dedos: [0, 1, 0.1], pol: [-1, 0, 0], mao: 'aberta' }, segura: { dedos: [-0.32, 1, -0.1], pol: [-1, -0.3, 0], mao: 'segura' },
  peito: { dedos: [-1, 0.25, 0.1], pol: [0, 1, 0.1], mao: 'solta' }, queixo: { dedos: [-0.5, 1, -0.2], pol: [-0.3, 0.3, -1], mao: 'punho' }, boca: { dedos: [-0.7, 1, -0.1], pol: [0.2, 0.3, -1], mao: 'solta' },
  cabeca: { dedos: [-0.8, 0.6, 0], pol: [0, 0, 1], mao: 'solta' }, cintura: { dedos: [-0.7, -0.5, 0.5], pol: [-0.2, 0.4, -1], mao: 'solta' }, cruzado: { dedos: [-1, 0.25, 0.2], pol: [0, 1, 0.2], mao: 'solta' },
};

/** O que a mão envolve (o resto, um papel ou um celular, ela segura por trás, com o polegar na frente). */
const DE_ENVOLVER = new Set(['frasco', 'copo', 'garrafa', 'xicara', 'microfone', 'caneta', 'seringa', 'lupa', 'guardachuva', 'flor', 'termometro', 'escova', 'maca', 'sacola', 'maleta', 'chave']);
const CILIO = '#2c1a1c';
const ESF = new THREE.SphereGeometry(1, 48, 32), CUIA = new THREE.SphereGeometry(1.05, 44, 18, 0, 2 * PI, 0, PI / 2);
const FIO = new THREE.TorusGeometry(1.052, 0.042, 10, 44, PI * 0.82).rotateZ(PI * 0.09).rotateX(PI / 2);
const geoSobrancelha = () => forma('sobrancelha', () => massa((x, y, z) => mechas(x, y, z, [Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [u * 0.036, 0.0075 - 0.013 * u * u, 0.003 - 0.011 * u * u, 0.0078 - 0.0034 * suave((u + 0.1) / 1.1) - 0.0012 * suave(-u)]; })], 0.003), [-0.056, -0.026, -0.03], [0.056, 0.026, 0.02], 0.0026));
const geoPescoco = () => forma('pescoco', () => massa((x, y, z) => bastao(x, y, z, [0, 0.4, -0.004], [0, 0.56, 0.0], 0.05, 0.052), [-0.08, 0.32, -0.08], [0.08, 0.64, 0.08], 0.008));
const OLHOS = ['#5a3418', '#3f6f52', '#3c6f9c', '#6b4a20', '#4a3020'];

export class CorpoFofinho extends Corpo {
  constructor(pai, o, semente, i) {
    super(pai, o, semente, i);
    const m = (this.m = medidasFofas(o)); this.raios = m.cab.slice();
    // os ossos de sempre continuam fazendo a conta, fora do desenho (a camada 31 nenhuma câmera vê)
    this.raiz.traverse(x => { if (x.isMesh && !this.doChapeu(x)) x.layers.set(31); });
    const fem = o.corpo ? o.corpo === 'f' : !!(o.coque || o.dress), B = m.B, pele = mix(o.skin || SKIN, '#ffb9a0', 0.16);
    const M = (geo, mat, pai2, sombra = true) => { const x = new THREE.Mesh(geo, mat); x.castShadow = sombra; x.receiveShadow = true; x.userData.sombra = sombra; pai2.add(x); return x; };
    // a roupa
    this.vest = new THREE.Group(); this.vest.scale.set(...B.tronco); this.tronco.add(this.vest); this.trocas = [];
    for (const p of vestir(o, fem)) { const x = M(p.geo, fofo({ cor: aquecer(p.cor), tipo: p.tipo, malha: p.malha, lados: false }), this.vest); Object.assign(x.userData, { peca: p.nome, linhas: p.linhas }); if (p.quando) this.trocas.push([x, p.quando]); }
    M(geoPescoco(), fofo({ cor: pele, tipo: 'pele' }), this.vest);
    // a cabeça
    const K = B.cabeca, cab = (this.rostoF = new THREE.Group()); cab.scale.setScalar(K); this.cabeca.add(cab);
    this.un = { uBoca: { value: new THREE.Vector4() }, uAbre: { value: new THREE.Vector4() }, uMais: { value: new THREE.Vector4() }, uOlhosEm: { value: new THREE.Vector3(OLHO.x, OLHO.y, OLHO.r * 1.16) },
      uIris: { value: new THREE.Color(o.olhos || OLHOS[(semente + i) % OLHOS.length]) }, uOlhar: { value: new THREE.Vector4(0, 0, 0.66, 0.5) } };
    const F = this.formas();
    this.cabecaM = M(F.cabeca(), fofo({ cor: pele, tipo: 'rosto', proprios: this.un }), cab);
    const matOlho = fofo({ cor: '#ffffff', tipo: 'olho', proprios: this.un }), matPalp = fofo({ cor: pele, tipo: 'palpebra', proprios: { ...this.un, uCab: { value: cab.matrixWorld }, uPele: { value: peleEmVolta() } } }), matCilio = fofo({ cor: CILIO, tipo: 'brinquedo' });
    this.olhos = [1, -1].map(s => {
      const g = new THREE.Group(), z = naFrente(cabecaSdf, OLHO.x, OLHO.y);
      g.position.set(s * OLHO.x, OLHO.y, z - 0.0165); g.rotation.set(-0.06, s * 0.3, 0, 'YXZ'); g.scale.set(OLHO.r, OLHO.r * OLHO.alto, OLHO.r * OLHO.fundo); cab.add(g);
      M(ESF, matOlho, g, false);
      const gira = new THREE.Group(); g.add(gira); const sup = new THREE.Group(), inf = new THREE.Group(); gira.add(sup, inf);
      M(CUIA, matPalp, sup, false); M(FIO, matCilio, sup, false); const b = M(CUIA, matPalp, inf, false); b.rotation.x = PI;
      return { s, g, gira, sup, inf };
    });
    const corCabelo = mix(aquecer(o.hat === 'cap' ? o.hair || '#4a3226' : o.hair || '#3a2a20'), '#8a5a3c', 0.16);
    this.sobr = [1, -1].map(s => { const x = M(geoSobrancelha(), fofo({ cor: mix(corCabelo, '#2a1a16', 0.15), tipo: 'cabelo' }), cab, false); x.scale.set(s, fem ? 0.8 : 1.05, 1); return { s, x }; });
    // o cabelo ou o boné
    if (o.hat === 'cap') { M(F.bone(), fofo({ cor: aquecer(o.cap), tipo: 'pano' }), cab); M(F.cabelo('nuca'), fofo({ cor: corCabelo, tipo: 'cabelo' }), cab); }
    else if (o.hat === 'hair') {
      const p = o.penteado || (o.coque ? 'coque' : fem ? 'chanel' : 'curto');
      if (!PENTEADOS[p]) throw new Error('O penteado "' + p + '" não existe. Os que valem: ' + CABELOS.join(', ') + '.');
      M(F.cabelo(p), fofo({ cor: corCabelo, tipo: 'cabelo' }), cab);
    }
    // as mangas, as mãos, as pernas, os sapatos
    const tipoManga = o.jaleco ? 'pano' : 'malha', manga = aquecer(o.jacket), punho = aquecer(shade(o.jacket, o.jaleco ? 0.97 : 0.93)), esc = (B.tronco[0] + B.bracos) / 2;
    this.esc = esc; this.pecasF = {};
    for (const k of ['esq', 'dir']) {
      const tubo = new Tubo(), pun = new Tubo(10, 36), pulso = new Tubo(14, 24), mao = new THREE.Group(); this.raiz.add(mao);
      M(tubo.geo, fofo({ cor: manga, tipo: tipoManga, malha: [22, 66], tubo: true }), this.raiz); M(pun.geo, fofo({ cor: punho, tipo: tipoManga, malha: [26, 8], tubo: true, lados: true }), this.raiz).userData.peca = 'gola';
      const pulsoM = M(pulso.geo, fofo({ cor: pele, tipo: 'pele' }), this.raiz);
      const poses = {}; for (const n of Object.keys(MAOS)) { const x = M(geoMao(n), fofo({ cor: pele, tipo: 'pele' }), mao); x.visible = false; x.userData.lod = true; poses[n] = x; }
      mao.scale.setScalar(1.08 * (B.bracos < 0.8 ? 0.82 : 1)); if (k === 'esq') mao.scale.x *= -1;
      this.pecasF[k] = { tubo, pun, pulso, pulsoM, mao, poses, k: abs(mao.scale.x) };
    }
    const calca = fofo({ cor: aquecer(o.pants), tipo: 'pano', tubo: true }), sapato = aquecer(o.boots || '#4a3a3a');
    for (const k of ['pEsq', 'pDir']) {
      const tubo = new Tubo(); M(tubo.geo, calca, this.raiz);
      const pe = new THREE.Group(); this.raiz.add(pe); pe.scale.setScalar(B.pernas < 0.7 ? 0.84 : 1);
      M(geoSola(), fofo({ cor: mix(sapato, '#fff4e2', 0.75), tipo: 'brinquedo' }), pe); M(geoCabedal(), fofo({ cor: sapato, tipo: 'brinquedo' }), pe);
      this.pecasF[k] = { tubo, pe };
    }
    this._f = Array.from({ length: 10 }, () => new THREE.Vector3()); this._m4 = new THREE.Matrix4();
  }
  /** As formas da cabeça (o quadro branco põe as dele: quadro_corpo.js). */
  formas() { return { cabeca: geoCabeca, cabelo: geoCabelo, bone: geoBone }; }
  doChapeu(x) { for (let p = x; p; p = p.parent) if (p === this.chapeu) return true; return false; }

  pose(cam, t, it, pinturas) {
    const m = this.m, B = m.B, f = this._f, modo = it.modo || 'parado', sentado = modo === 'sentado';
    const ex = it.expressao || 'neutral', troca = eTroca(ex) ? ex : { de: ex, para: ex, k: 0 };
    for (const e of [troca.de, troca.para]) if (!EXPRESSOES.includes(e)) throw new Error('A expressão "' + e + '" não existe. Os que valem: ' + EXPRESSOES.filter(x => !x.includes('+')).join(', ') + '.');
    // sentado: a coxa deitada no assento e a canela do tamanho da cadeira (o pé sempre chega no chão)
    const assento = (it.assento != null ? it.assento : 0.46) + 0.06;
    m.canela = sentado ? max(m.canelaEmPe, assento + 0.04 - m.pe - 0.015) : m.canelaEmPe;
    super.pose(cam, t, { ...it, expressao: undefined, assento: sentado ? assento : it.assento }, NADA);
    this.mancha.visible = false;
    for (const [x, quando] of this.trocas) x.visible = (quando === 'sentado') === sentado;
    // o rosto
    let r = misturar(ROSTOS[troca.de], ROSTOS[troca.para], troca.k);
    if (it.boca && BOCAS[it.boca]) r = { ...r, boca: BOCAS[it.boca].boca || r.boca, abre: BOCAS[it.boca].abre || BASE.abre };
    r = falaFofa(t, it.falando, this.i, r);
    this.agora = { r, pisca: 0, ox: 0, oy: 0 };
    const u = this.un; u.uBoca.value.set(...r.boca); u.uAbre.value.set(...r.abre); u.uMais.value.set(...r.mais);
    const vv = vidaDoCorpo(t, it, { i: this.i, semente: this.semente, modo, d: 3 }), ox = clamp(vv.olhar != null ? olharMacio(t, this.i, this.semente) : it.olhar || 0, -1, 1), oy = clamp(it.olharY || 0, -1, 1);
    u.uOlhar.value.set(ox * 0.5, oy * 0.42, r.iris, r.pup);
    const pisca = it.piscar === false ? 0 : palpebra(t, this.i * 7 + this.semente, it.trocas), fecha = (r.sup + r.inf) / 2 - 8;
    Object.assign(this.agora, { pisca, ox, oy });
    for (const o of this.olhos) {
      const seg = oy * 14, sup = L3(r.sup + seg * (r.sup > 30 ? 1 : 0), fecha, pisca), inf = L3(r.inf + min(0, seg) * 0.4, fecha - 1, pisca);
      o.gira.rotation.z = -o.s * rad(r.caida) * (1 - pisca * 0.5); o.sup.rotation.x = -rad(sup); o.inf.rotation.x = -rad(inf);
      // fechado, o globo recolhe: a pálpebra fica rente ao rosto, em vez de um disco saltado
      o.g.scale.z = OLHO.r * OLHO.fundo * L3(0.66, 1, suave((sup - inf) / 34));
    }
    for (const { s, x } of this.sobr) {
      const bx = 0.081, by = 0.092 + r.sob[0] - pisca * 0.004 + oy * 0.005; x.position.set(s * bx, by, naFrente(cabecaSdf, bx, by) + 0.002);
      x.rotation.set(-0.35, s * 0.42, s * -rad(r.sob[1]), 'YXZ');
    }
    // os braços: a manga do ombro ao pulso, a mão virada para o que o gesto pede
    const frente = f[9].set(0, 0, 1).applyQuaternion(this.tronco.quaternion), bracos = trocaPorLado(it.bracos) || {}, seguraLado = it.seguraCom || 'dir', e = this.esc;
    for (const [k, s] of [['esq', 1], ['dir', -1]]) {
      const a = this.membros[k], F = this.pecasF[k], g = bracos[k], cheia = (it.segura && k === seguraLado) || (it.seguraEsq && k === 'esq');
      const cot = a.cot.position, mao = a.mao.position;
      const ante = f[1].subVectors(mao, cot).normalize(), dedos = f[2], pol = f[3], soma = f[4].set(0, 0, 0), somaP = f[5].set(0, 0, 0);
      // o antebraço no corpo: [fora, cima, frente]; sem um gesto com a mão marcada, ela segue o antebraço e o polegar vem dele
      const q = this._q || (this._q = new THREE.Quaternion()); q.copy(this.tronco.quaternion).invert();
      const loc = f[6].copy(ante).applyQuaternion(q), fora = loc.x * s;
      const livre = { d: [fora, loc.y, loc.z], p: [max(0, loc.z) - 1.6 * max(0, loc.y - 0.45), abs(fora) + 0.05, max(0, -loc.y)] };
      const pesos = !g && !cheia && vv.vivo && !/andando|correndo/.test(modo) ? bracoLivre(t, k, { i: this.i, semente: this.semente, sentado, fala: vv.falaBraco })
        : eTroca(g) ? [[g.de || (cheia ? 'segura' : 'solto'), 1 - g.k], [g.para || (cheia ? 'segura' : 'solto'), g.k]] : [[Array.isArray(g) ? (cheia ? 'segura' : 'ponto') : g || (cheia ? 'segura' : 'solto'), 1]];
      let pose = 'solta', maior = 0;
      for (const [n, w] of pesos) {
        const V = VIRA[cheia ? 'segura' : n] || {}, d = V.dedos || livre.d, p = V.pol || livre.p;
        soma.x += d[0] * w; soma.y += d[1] * w; soma.z += d[2] * w; somaP.x += p[0] * w; somaP.y += p[1] * w; somaP.z += p[2] * w;
        if (w > maior) { maior = w; pose = V.mao || 'solta'; }
      }
      if (cheia && DE_ENVOLVER.has(k === seguraLado && it.segura ? it.segura : it.seguraEsq)) pose = 'envolve';
      if (it.maos && it.maos[k]) pose = it.maos[k];
      dedos.set(soma.x * s, soma.y, soma.z).applyQuaternion(this.tronco.quaternion).normalize(); if (!cheia) dedos.addScaledVector(ante, 0.35).normalize();
      // o pulso não dobra mais que uns 75 graus (quem segura um objeto fica como está: os dedos tombados furavam o cartão)
      if (!cheia) { const c = dedos.dot(ante); if (c < 0.26) { dedos.addScaledVector(ante, -c); if (dedos.lengthSq() > 1e-5) dedos.normalize().multiplyScalar(0.9656).addScaledVector(ante, 0.26); else dedos.copy(ante); } }
      pol.set(somaP.x * s, somaP.y, somaP.z).applyQuaternion(this.tronco.quaternion); pol.addScaledVector(dedos, -pol.dot(dedos));
      if (pol.lengthSq() < 1e-5) pol.set(0, 0, 1).addScaledVector(dedos, -dedos.z); pol.normalize();
      // a esquerda é a direita no espelho: o x dela já vem trocado na escala, então a base usa o polegar para o outro lado
      const X = f[7].copy(pol); if (k === 'esq') X.negate(); const Z = f[8].crossVectors(X, dedos);
      F.mao.quaternion.setFromRotationMatrix(this._m4.makeBasis(X, dedos, Z)); F.mao.position.copy(mao); if (pose === 'segura') F.mao.position.addScaledVector(Z, -0.02);
      for (const [n, x] of Object.entries(F.poses)) x.visible = n === pose;
      const pulso = f[4].copy(F.mao.position).addScaledVector(dedos, -0.05), raizBraco = f[5].set(s * (m.ombro[0] - 0.03), m.ombro[1] - m.quadril - 0.004, 0).applyMatrix4(this.tronco.matrix);
      const cheio = this.o.jaleco ? 1.04 : 1, raio = v => e * cheio * (v < 0.1 ? 0.058 * Math.sqrt(1 - (1 - v / 0.1) ** 2 * 0.75) : L3(0.058, 0.0415, suave((v - 0.1) / 0.75)));
      F.tubo.por(raizBraco, cot, pulso, raio, frente);
      const c0 = f[6].lerpVectors(cot, pulso, 0.82), c1 = f[7].lerpVectors(cot, pulso, 0.93), c2 = f[8].lerpVectors(cot, pulso, 1.04);
      F.pun.por(c0, c1, c2, v => e * (0.0385 + 0.0062 * Math.sqrt(max(0, 1 - (2 * v - 1) ** 4)) - 0.015 * suave((v - 0.84) / 0.16)), frente);
      F.pulso.por(f[6].lerpVectors(cot, pulso, 0.6), f[8].lerpVectors(cot, pulso, 1.06), f[7].copy(F.mao.position).addScaledVector(dedos, -0.016), v => (0.0225 - 0.0055 * suave((v - 0.45) / 0.5)) * F.k, frente, 0.5);
    }
    // as pernas
    for (const [k, s] of [['pEsq', 1], ['pDir', -1]]) {
      const l = this.membros[k], F = this.pecasF[k], torn = f[1].copy(l.pe.position); torn.y += 0.015; torn.z -= 0.035;
      const qd = f[0].set(s * m.quadrilX, 0.004, 0).applyMatrix4(this.tronco.matrix), g = B.tronco[0] * (B.pernas < 0.7 ? 0.9 : 1), barra = f[2].copy(torn); barra.y -= 0.004;
      F.tubo.por(qd, l.joelho.position, barra, v => g * (v < 0.08 ? 0.074 * Math.sqrt(1 - (1 - v / 0.08) ** 2 * 0.6) : L3(0.075, 0.054, suave((v - 0.08) / 0.6)) + 0.004 * suave((v - 0.88) / 0.06) - 0.02 * suave((v - 0.97) / 0.03)), f[3].set(1, 0, 0), 0.3);
      F.pe.position.copy(torn); F.pe.position.y += 0.001; F.pe.rotation.y = s * 0.12;
    }
    const projeta = it.projeta !== false; this.raiz.traverse(x => { if (x.isMesh && x.userData.sombra != null) x.castShadow = projeta && x.userData.sombra; });
  }
  medida() {
    const x = super.medida(), s = this.raiz.scale.y; x.topo[1] = x.rosto[1] + (this.raios[1] + 0.05) * s; return x;
  }
}
const NADA = { pegar: () => null };
/** Os olhos de quem está livre: os mesmos lugares de vida.js, com o olho andando de um para o outro em 0,1 s. */
const OLHARES = [0, -0.25, 0.25, 0, 0.375, -0.375];
function olharMacio(t, i, semente) {
  const dur = 2 + hh(i, 21), x = (t + hh(i, 22) * dur) / dur, n = Math.floor(x), de = k => OLHARES[Math.floor(hh(k * 3.7 + semente, 23) * OLHARES.length)];
  return L3(de(n - 1), de(n), suave(((x - n) * dur) / 0.1));
}
