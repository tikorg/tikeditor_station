/*
 * As pessoas do jeito QUADRO BRANCO (tikeditor, 2026-12-20): o corpo do fofinho (a mesma pose, a manga, a mão de dedos, o
 * jaleco) com a cabeça e o cabelo lisos, para o contorno sair em poucas linhas, e o rosto em traço de caneta: olho de
 * bolinha (ou de rodinha, no susto), sobrancelha, um risco de nariz e a boca. As linhas do rosto são dadas em metros da
 * cabeça (`tracosDoRosto`); quem desenha é quadro.js.
 */
import * as THREE from 'three';
import { CorpoFofinho, forma } from './fofinho_corpo.js';
import { massa, junta, tira, cruza, ovo, bastao, naFrente } from './massa.js';

const { PI, sin, cos, abs, max, min, atan2 } = Math;
const suave = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); }, L3 = (a, b, k) => a + (b - a) * k;

const cabecaSdf = (x, y, z) => {
  const ax = abs(x);
  let d = junta(ovo(x, y, z, 0, 0.03, -0.01, 0.196, 0.19, 0.193), ovo(x, y, z, 0, -0.075, 0.018, 0.166, 0.132, 0.162), 0.09);
  let e = ovo(ax, y, z, 0.2, -0.012, -0.012, 0.022, 0.042, 0.032);
  e = tira(e, ovo(ax, y, z, 0.226, -0.01, 0.008, 0.014, 0.024, 0.018), 0.01);
  d = junta(d, ovo(x, y, z, 0, -0.04, 0.19, 0.017, 0.015, 0.024), 0.012);
  return junta(d, e, 0.01);
};
const CABELO = {
  curto: (x, y, z) => {
    const a = (abs(atan2(x, z)) * 180) / PI, linha = L3(0.142, 0.02, suave((a - 42) / 34)) + L3(0, -0.12, suave((a - 88) / 70));
    const base = cruza(ovo(x, y, z, 0, 0.045, -0.014, 0.21, 0.2, 0.208), linha - y, 0.012);
    const topete = junta(bastao(x, y, z, [0.09, 0.175, 0.115], [-0.02, 0.195, 0.135], 0.034, 0.045), bastao(x, y, z, [-0.02, 0.195, 0.135], [-0.13, 0.16, 0.11], 0.045, 0.022), 0.03);
    return junta(base, topete, 0.035);
  },
  coque: (x, y, z) => {
    const a = (abs(atan2(x, z)) * 180) / PI, franja = 0.03 * suave(1 - abs(x - 0.045) / 0.07), linha = L3(0.118, 0.02, suave((a - 30) / 45)) + L3(0, -0.12, suave((a - 90) / 70)) + (z > 0 ? franja : 0);
    return junta(cruza(ovo(x, y, z, 0, 0.04, -0.014, 0.212, 0.2, 0.21), linha - y, 0.012), ovo(x, y, z, 0, 0.27, -0.05, 0.074, 0.066, 0.074), 0.004);
  },
  chanel: (x, y, z) => {
    const a = (abs(atan2(x, z)) * 180) / PI, linha = L3(0.125, -0.15, suave((a - 48) / 34));
    return cruza(junta(ovo(x, y, z, 0, 0.04, -0.014, 0.224, 0.204, 0.218), ovo(x, y, z, 0, -0.08, -0.03, 0.236, 0.13, 0.2), 0.05), linha - y, 0.014);
  },
  nuca: (x, y, z) => { const a = (abs(atan2(x, z)) * 180) / PI, linha = L3(0.1, 0.01, suave((a - 55) / 25)) + L3(0, -0.12, suave((a - 88) / 70)); return cruza(ovo(x, y, z, 0, 0.035, -0.012, 0.206, 0.2, 0.204), linha - y, 0.012); },
};
const bone = () => forma('q bone', () => massa((x, y, z) => junta(cruza(ovo(x, y, z, 0, 0.05, -0.014, 0.216, 0.2, 0.216), 0.072 - y, 0.016),
  cruza(cruza(ovo(x, y, z, 0, 0.083, 0.175, 0.15, 0.2, 0.15), abs(y - 0.085 + (z - 0.18) * 0.16) - 0.007, 0.008), 0.1 - z, 0.01), 0.006), [-0.24, 0, -0.25], [0.24, 0.28, 0.35], 0.009));

const frente = new Map();
/** O ponto da cabeça visto de frente em (x, y), um pouco para fora. */
const naCabeca = (x, y, fora = 0.004) => { const k = Math.round(x * 2000) + '|' + Math.round(y * 2000) + '|' + fora; let z = frente.get(k); if (z == null) { z = naFrente(cabecaLisa, x, y, fora); frente.set(k, z); } return [x, y, z]; };
const cabecaLisa = (x, y, z) => junta(ovo(x, y, z, 0, 0.03, -0.01, 0.196, 0.19, 0.193), ovo(x, y, z, 0, -0.075, 0.018, 0.166, 0.132, 0.162), 0.09);

export class CorpoQuadro extends CorpoFofinho {
  constructor(pai, o, semente, i) {
    super(pai, o, semente, i);
    // o rosto é de traço: o olho, a pálpebra e a sobrancelha de massinha saem (ficam só fazendo a conta)
    for (const x of this.olhos) x.g.visible = false;
    for (const x of this.sobr) x.x.visible = false;
    this.raiz.userData.corpoQuadro = this;
    const lado = o.jaleco ? 1 : i % 2; // a cor da caneta de cada um (o azul fica com quem usa jaleco)
    for (const k of ['esq', 'dir']) for (const x of Object.values(this.pecasF[k].poses)) x.userData.pulso = this.pecasF[k].pulsoM;
    this.raiz.traverse(x => {
      if (!x.isMesh || !x.material.userData.fofo) return;
      const tipo = x.material.userData.fofo, peca = x.userData.peca;
      // cabelo escuro, risco cheio; claro, só uns fios
      if (tipo === 'cabelo') { const c = new THREE.Color(o.hair || '#3a2a20'); x.userData.forca = c.r + c.g + c.b < 0.12 ? 0.86 : 0.24; }
      x.userData.gente = true; x.userData.pele = tipo === 'pele' || tipo === 'rosto'; x.userData.base = tipo === 'cabelo' ? null : this.tronco; x.userData.lado = lado; x.userData.porBaixo = peca === 'quadril' || (peca === 'blusa' && !!o.jaleco); x.userData.fino = peca === 'lapela' || peca === 'bolsos';
      x.userData.quadro = peca === 'miudo' ? 'nada' : peca === 'gola' ? 'branco' : tipo === 'cabelo' ? 'cabelo' : tipo === 'malha' || peca === 'blusa' ? 'acento' : 'branco';
    });
  }
  formas() { return { cabeca: () => forma('q cabeca', () => massa(cabecaSdf, [-0.25, -0.23, -0.22], [0.25, 0.24, 0.235], 0.009)), cabelo: p => forma('q cabelo ' + p, () => massa(CABELO[p] || CABELO.curto, [-0.26, -0.24, -0.27], [0.26, 0.36, 0.26], 0.0095)), bone }; }

  pose(cam, t, it, pinturas) { super.pose(cam, t, it, pinturas); this.noChao = it.modo !== 'sentado' && it.modo !== 'deitado' && !(it.y > 0.02); }

  /** As linhas do rosto neste quadro: [{ p: [[x, y, z]…] (metros da cabeça), larg (metros), cor: 'tinta' | 'acento' | 'papel',
   *  cheio: true (uma forma pintada, não uma linha) }]. */
  tracosDoRosto() {
    const { r, pisca, ox, oy } = this.agora, out = [], L = (pts, larg, cor = 'tinta', mais = {}) => out.push({ p: pts.map(([x, y]) => naCabeca(x, y, cor === 'papel' ? 0.0065 : 0.0045)), larg, cor, ...mais });
    const abre = max(0, (r.sup - r.inf) / 100) * (1 - pisca), feliz = r.sup < 30 && (r.sup + r.inf) / 2 > 10 && r.sup - r.inf < 10;
    for (const s of [1, -1]) {
      const cx = s * 0.074, cy = 0.004, roda = suave((0.6 - r.iris) / 0.08);
      if (feliz && pisca < 0.5) L(arcoDe(cx, cy - 0.012, 0.031, 0.026), 0.0125); // ^ ^
      else if (abre < 0.14) L(Array.from({ length: 13 }, (_, k) => { const u = k / 6 - 1; return [cx + u * 0.027, cy - 0.013 + 0.007 * u * u]; }), 0.0105);
      else if (roda > 0.5) {
        const R = 0.036 + 0.014 * max(0, min(1, (r.sup - 50) / 25)), pts = []; for (let k = 0; k <= 54; k++) { const a = -0.4 + (k / 54) * 2 * PI * 1.02; pts.push([cx + cos(a) * R * 0.93, cy + sin(a) * R * min(1, abre + 0.1)]); }
        L(pts, 0.0082, 'tinta', { max: 13 }); const px = cx + ox * R * 0.5, py = cy + oy * R * 0.45; L([[px, py - 0.002], [px, py + 0.002]], 0.021, 'tinta', { max: 60 });
      } else {
        const px = cx + ox * 0.016, py = cy + oy * 0.013, h = 0.017 * min(1, abre * 1.05); L([[px, py - h * 0.55], [px, py], [px, py + h * 0.55]], 0.0285, 'tinta', { max: 90 });
        if (h > 0.008) L([[px - 0.005, py + h * 0.72], [px - 0.004, py + h * 0.72 + 0.002]], 0.0085, 'papel', { max: 40 });
      }
      // a sobrancelha
      const by = 0.072 + r.sob[0] * 1.15 + (roda > 0.5 ? 0.006 : 0), g = (r.sob[1] * PI) / 180, b = []; for (let k = 0; k <= 8; k++) { const u = k / 4 - 1; const x = u * 0.034, y = 0.009 * (1 - u * u); b.push([cx + s * (x * cos(g) + y * sin(g)), by - x * sin(g) + y * cos(g)]); }
      L(b, 0.0105);
      // o rubor: três risquinhos da caneta de cor
      if (r.mais[1] > 0.1) for (let k = -1; k <= 1; k++) L([[s * 0.116 + k * 0.012 - 0.005, -0.062 - 0.008], [s * 0.116 + k * 0.012 + 0.005, -0.062 + 0.008]], 0.006, 'cor1');
    }
    { const nariz = []; for (let k = 0; k <= 8; k++) { const a = -2.75 + (k / 8) * 2.5; nariz.push([cos(a) * 0.015, -0.046 + sin(a) * 0.011]); } L(nariz, 0.0085, 'tinta', { max: 12 }); }
    // a boca
    const [bx, by, bw, bc] = r.boca, [au, ad, dentes, lingua] = r.abre, lado = r.mais[3], onda = r.mais[0], N = 40, cima = [], baixo = [];
    for (let k = 0; k <= N; k++) { const x = (k / N) * 2 - 1, q = Math.sqrt(max(0, 1 - x * x)), c = by + bc * 1.25 * x * x + lado * x + onda * 1.5 * sin(x * 7.5) * q; cima.push([bx + x * bw * 1.12, c + au * q]); baixo.push([bx + x * bw * 1.12, c - ad * 1.05 * max(0, 1 - x * x) ** 0.46]); }
    if (au + ad < 0.006) L(cima, 0.0105);
    else {
      const volta = [...cima, ...baixo.slice().reverse()], cerrado = r.mais[2] > 0.5;
      L(volta, 0, cerrado ? 'papel' : 'tinta', { cheio: true });
      if (cerrado) L(cima.map(([x, y], k) => [x, (y + baixo[k][1]) / 2]), 0.005);
      else if (lingua > 0.3 && ad > 0.02) { const t = baixo.slice(9, -9); L(t.map(([x, y], k) => [x, y + 0.004 + (ad * 0.35) * sin((k / (t.length - 1)) * PI)]).concat(t.slice().reverse().map(([x, y]) => [x, y + 0.004])), 0, 'cor1', { cheio: true }); }
      if (!cerrado && dentes > 0.004) { const t = cima.slice(4, -4); L(t.concat(t.slice().reverse().map(([x, y]) => [x, y - dentes * 0.9])), 0, 'papel', { cheio: true }); }
      L([...volta, volta[0], volta[1]], 0.0082, 'tinta', { max: 12 });
    }
    return out;
  }
}
function arcoDe(cx, cy, w, h) { const p = []; for (let k = 0; k <= 24; k++) { const u = k / 12 - 1; p.push([cx + u * w, cy + h * Math.sqrt(max(0, 1 - u * u * 0.96))]); } return p; }
