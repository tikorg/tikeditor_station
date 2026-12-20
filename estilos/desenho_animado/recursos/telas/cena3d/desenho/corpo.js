/*
 * O corpo 3D do Desenho animado (tikeditor, 2026-12-09). Cada personagem é um boneco de verdade no mundo:
 * - a cabeça é uma esfera com o rosto do desenho (boneco.js) pintado na frente, que gira junto com ela;
 * - o cabelo (ou o boné) é uma capa por cima da cabeça;
 * - o corpo é um feijão;
 * - braços e pernas são palitos com cotovelo e joelho, e as mãos e os pés são bolinhas.
 * A câmera pode estar em qualquer lugar: de frente, de lado, de costas, de cima. O personagem fica para onde o `rumo`
 * manda, nunca virado para a lente sozinho. Os efeitos desenhados (estouro, estrelas, nota…) continuam os do elenco
 * de cartões (elenco.js).
 *
 * Tudo é função do segundo: o mesmo `t` dá o mesmo quadro, em qualquer ordem.
 */
import * as THREE from 'three';
import { Pen, comBoca, rostoSo, corDaManga, INK, SKIN, mix, shade, EXPRESSOES } from './boneco.js';
import { tinta } from './mundo.js';
import { SEM_TINTA } from './acabamento.js';
import { criarElenco, ROUPAS, palpebra, boca } from './elenco.js';
import { vidaDoCorpo, bracoLivre, maoViva } from './vida.js';

const FPS = 30;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rad = d => (d * Math.PI) / 180;
const hh = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- as medidas (metros, adulto de 1,68 m; o personagem olha para +z, a esquerda dele é +x) ----------------
const BASE = {
  cabeca: [0.255, 0.24, 0.235],      // os raios da cabeça
  tronco: [0.2, 0.33, 0.17],         // os raios do corpo de feijão
  coxa: 0.35, canela: 0.35, pe: 0.05, // as pernas: do quadril ao tornozelo, e a altura do tornozelo
  braco: 0.245, antebraco: 0.235,
  quadrilX: 0.078, ombroX: 0.85,     // ombro: a fração da largura do corpo
  rBraco: 0.018, rPerna: 0.02, rMao: 0.034,
};
const BUILDS = {
  adult: { cabeca: 1, tronco: [1, 1, 1], pernas: 1, bracos: 1 },
  stout: { cabeca: 1, tronco: [1.2, 1.03, 1.2], pernas: 0.94, bracos: 1 },
  kid: { cabeca: 0.92, tronco: [0.8, 0.72, 0.8], pernas: 0.68, bracos: 0.74 },
};
/** As medidas de uma roupa (o `build` dela). */
function medidas(o) {
  const B = BUILDS[o.build] || BUILDS.adult;
  const cab = BASE.cabeca.map(v => v * B.cabeca), tr = BASE.tronco.map((v, i) => v * B.tronco[i]);
  const coxa = BASE.coxa * B.pernas, canela = BASE.canela * B.pernas, pe = BASE.pe;
  const quadril = pe + (coxa + canela) * 0.985;                 // o joelho quase reto em pé
  const troncoY = quadril - 0.05 + tr[1];                        // o centro do feijão
  const topo = troncoY + tr[1];
  const cabecaY = topo - 0.13 * B.cabeca + cab[1];
  return { B, cab, tr, coxa, canela, pe, quadril, troncoY, topo, cabecaY, pescoco: topo - 0.1,
    ombro: [tr[0] * BASE.ombroX, topo - 0.18 * B.tronco[1]], quadrilX: BASE.quadrilX * B.tronco[0],
    braco: BASE.braco * B.bracos, antebraco: BASE.antebraco * B.bracos, altura: cabecaY + cab[1] };
}

// ---------------- as peças (geometrias de unidade, divididas por todos) ----------------
const ESFERA = new THREE.SphereGeometry(1, 40, 28);
const OSSO = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
const JUNTA = new THREE.SphereGeometry(1, 12, 10);
const CIMA = new THREE.Vector3(0, 1, 0);
/** O feijão: a esfera mais larga embaixo (`ovo`). */
const feijoes = new Map();
function feijao(ovo) {
  let g = feijoes.get(ovo);
  if (g) return g;
  g = ESFERA.clone(); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + ovo * -y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); feijoes.set(ovo, g); return g;
}
/** Uma calota da frente de uma esfera de raio 1 com a pintura projetada de frente (u = x, v = y): o rosto e a roupa
 *  aparecem como no desenho de frente e deslizam junto quando a cabeça ou o corpo giram. */
const calotas = new Map();
function calota(abre, ovo = 0) {
  const k = abre + '|' + ovo;
  let g = calotas.get(k);
  if (g) return g;
  g = new THREE.SphereGeometry(1, 36, 28, Math.PI / 2 - abre, 2 * abre, 0.18, Math.PI - 0.36);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), s = 1 + ovo * -y;
    p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s);
    uv.setXY(i, 0.5 + 0.5 * p.getX(i), 0.5 + 0.5 * y);
  }
  g.computeVertexNormals(); calotas.set(k, g); return g;
}
/** A capa do cabelo (ou do boné): do alto da cabeça até a linha do cabelo, que é alta na testa e desce atrás. Feita em
 *  faixas a partir do topo, para a borda sair lisa (a de triângulos cortados saía em degraus). A borda fica em
 *  `userData.borda` (pontos da esfera de raio 1): a linha de tinta do cabelo passa por ela.
 *  O cabelo começa acima das sobrancelhas (a pintura do rosto as põe de 0,40 a 0,58 da altura da cabeça; o susto sobe
 *  até 0,58; a franja desce 0,04 e a linha de tinta tem a grossura dela: a borda fica em 0,74 na testa): antes ele descia até 0,20 na testa, cobria as sobrancelhas, e o cabelo grisalho do Fleming, sem linha
 *  entre ele e a pele, parecia uma sombra suja na testa (a "cabeça de dois tons" dos jurados, 2026-12-10). E ela segue o
 *  ângulo em volta da cabeça (`CABELO`): alta na testa e nos lados do rosto, descendo só para trás. Antes ela descia em
 *  linha reta da testa à nuca, e de lado e de três quartos virava uma faixa inclinada que passava no olho (a prova pela
 *  assinatura de 2026-12-10, aos 12,4 s, 15 s e 23 s; dois jurados viram). */
const capas = new Map();
const CABELO = { rosto: 35, lado: 0.45 };
const suave = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function capa(tipo) {
  let g = capas.get(tipo);
  if (g) return g;
  // o boné desce atrás até a nuca (sem isso, de costas a cabeça aparecia careca embaixo dele)
  const frente = tipo === 'cap' ? 0.42 : 0.74, tras = tipo === 'cap' ? -0.3 : -0.42;
  // o boné: um plano inclinado (a aba na testa, a nuca atrás). O cabelo: a linha pelo ângulo em volta da cabeça (0 = a
  // testa, 180° = a nuca), alta na testa e nos lados do rosto (até CABELO.rosto graus), descendo devagar até o lado
  // (CABELO.lado aos 90°) e só atrás até a nuca; a franja: mechas na testa, que a linha de tinta contorna
  const graus = (x, z) => (Math.abs(Math.atan2(x, z)) * 180) / Math.PI;
  const linha = tipo === 'cap'
    ? (x, z) => tras + (frente - tras) * ((z + 1) / 2) ** 2
    : (x, z) => { const g = graus(x, z); return frente + (CABELO.lado - frente) * suave(CABELO.rosto, 90, g) + (tras - CABELO.lado) * suave(90, 180, g) + (z > 0.6 ? 0.045 * Math.sin(x * 24) * (z - 0.6) / 0.4 : 0); };
  const N = 96, M = 18, pos = [], idx = [], borda = [];
  for (let i = 0; i <= N; i++) {
    const phi = (i / N) * Math.PI * 2, sx = Math.sin(phi), cz = Math.cos(phi);
    // o ângulo do topo até a linha: cos(θ) = linha(x, z) com x = sinθ·sx, z = sinθ·cz (bissecção)
    let a = 0, b = Math.PI;
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2, sm = Math.sin(m); if (Math.cos(m) > linha(sm * sx, sm * cz)) a = m; else b = m; }
    for (let j = 0; j <= M; j++) { const th = (a * j) / M; pos.push(Math.sin(th) * sx, Math.cos(th), Math.sin(th) * cz); }
    if (i < N) borda.push([Math.sin(a) * sx, Math.cos(a), Math.sin(a) * cz]);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = (i + 1) * (M + 1) + j;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); g.userData.borda = borda; capas.set(tipo, g); return g;
}
/** A linha de tinta na borda do cabelo (ou do boné): um tubo fino da cor da tinta, sem luz, por cima da borda da capa
 *  já na escala da cabeça (`escala` [x, y, z]). O contorno do mundo não a desenha: a capa fica a 8 mm da pele, pouco
 *  para o salto de profundidade dele. Um tubo por cabeça (a escala de cada uma é outra). */
const TINTA_DO_CABELO = new THREE.MeshBasicMaterial({ color: INK });
function linhaDoCabelo(tipo, escala) {
  const pontos = capa(tipo).userData.borda.map(([x, y, z]) => new THREE.Vector3(x * escala[0], y * escala[1], z * escala[2]));
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos, true), 192, 0.0042, 5, true), TINTA_DO_CABELO);
  tubo.name = 'linha do cabelo'; tubo.layers.set(SEM_TINTA); tubo.castShadow = false; tubo.receiveShadow = false;
  return tubo;
}
const ABA = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false, -Math.PI / 2, Math.PI);

/** Põe um cilindro de unidade entre `a` e `b`, com raio `r`. */
const meio = new THREE.Vector3(), dir = new THREE.Vector3();
function osso(m, a, b, r) {
  dir.subVectors(b, a); const len = dir.length();
  m.position.copy(meio.addVectors(a, b).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(CIMA, len > 1e-6 ? dir.multiplyScalar(1 / len) : CIMA);
  m.scale.set(r, Math.max(len, 1e-4), r);
}
/** Dois ossos de `a` até `alvo` (comprimentos l1 e l2), o do meio puxado para `polo`: devolve o cotovelo/joelho. */
const _d = new THREE.Vector3(), _n = new THREE.Vector3();
function ik(a, alvo, l1, l2, polo, saida) {
  _d.subVectors(alvo, a); let d = _d.length();
  if (d < 1e-6) { saida.copy(a).addScaledVector(polo, l1); return saida; }
  _d.multiplyScalar(1 / d); d = Math.min(d, l1 + l2 - 1e-4);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _n.copy(polo).addScaledVector(_d, -polo.dot(_d));
  if (_n.lengthSq() < 1e-8) _n.set(0, 0, 1).addScaledVector(_d, -_d.z);
  _n.normalize();
  return saida.copy(a).addScaledVector(_d, x).addScaledVector(_n, h);
}

// ---------------- as pinturas (rosto e roupa), guardadas por chave ----------------
class Pinturas {
  constructor(orcamento = 90e6) { this.m = new Map(); this.bytes = 0; this.vez = 0; this.orcamento = orcamento; }
  pegar(chave, w, h, desenhar) {
    let e = this.m.get(chave);
    if (!e) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'); desenhar(new Pen(g), w, h);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      e = { tex, bytes: w * h * 4, usado: 0 }; this.m.set(chave, e); this.bytes += e.bytes;
    }
    e.usado = this.vez;
    return e.tex;
  }
  fechar() {
    this.vez++;
    if (this.bytes <= this.orcamento) return;
    const velhas = [...this.m].filter(([, e]) => e.usado < this.vez - 1).sort((a, b) => a[1].usado - b[1].usado);
    for (const [k, e] of velhas) { if (this.bytes <= this.orcamento * 0.8) break; e.tex.dispose(); this.m.delete(k); this.bytes -= e.bytes; }
  }
}

/** O que a roupa mostra na frente do corpo: botões, o V do jaleco com o bolso e a caneta, o estetoscópio. */
function roupaFrente(p, o, w, h) {
  const u = w / 100, cx = w / 2, Y = v => h * (0.5 - 0.5 * v); // v de -1 (embaixo) a 1 (em cima) no feijão
  if (o.jaleco) {
    const vy = Y(0.05);
    p.poly([[cx - 16 * u, Y(0.98)], [cx + 16 * u, Y(0.98)], [cx, vy]], o.camisa ?? '#7fb3d5', 1.6 * u);
    for (const s of [-1, 1]) p.poly([[cx + s * 16 * u, Y(0.98)], [cx + s * 30 * u, Y(0.62)], [cx + s * 12 * u, Y(0.42)], [cx, vy]], null, 1.5 * u);
    const px = cx + 30 * u, py = Y(0.25);
    p.band([[px + 3 * u, py - 9 * u], [px + 3 * u, py + 2 * u]], '#2f5fb5', 2.6 * u, 0.9 * u, 'round');
    p.poly([[px - 9 * u, py - 2 * u], [px + 9 * u, py - 2 * u], [px + 9 * u, py + 11 * u], [px - 9 * u, py + 11 * u]], o.jacket, 1.4 * u);
    for (const v of [-0.2, -0.5]) { p.dot(cx, Y(v), 3 * u, INK); p.dot(cx, Y(v), 2.2 * u, '#dfe3e8'); }
  } else if (!o.dress) {
    for (let i = 0; i < 4; i++) { const y = Y(0.6 - i * 0.32); p.dot(cx, y, 3 * u, INK); p.dot(cx, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  }
  if (o.estetoscopio) {
    const tubo = '#3b4150';
    p.band([[cx - 14 * u, Y(0.95)], [cx - 26 * u, Y(0.6)], [cx - 22 * u, Y(0.3)]], tubo, 3 * u, 1 * u, 'round');
    p.band([[cx + 14 * u, Y(0.95)], [cx + 24 * u, Y(0.62)], [cx + 16 * u, Y(0.2)]], tubo, 3 * u, 1 * u, 'round');
    p.ell(cx - 22 * u, Y(0.28), 3 * u, 3 * u, '#c9ced6', 1.2 * u);
    p.ell(cx + 16 * u, Y(0.16), 7 * u, 7 * u, '#c9ced6', 1.8 * u);
  }
}

// ---------------- o que a mão segura (3D) ----------------
function objetoPronto(nome) {
  const g = new THREE.Group(), M = (geo, cor, x = 0, y = 0, z = 0, s = [1, 1, 1]) => { const m = new THREE.Mesh(geo, tinta(cor, { boneco: true })); m.position.set(x, y, z); m.scale.set(...s); m.castShadow = true; g.add(m); return m; };
  const caixa = new THREE.BoxGeometry(1, 1, 1), cil = new THREE.CylinderGeometry(1, 1, 1, 16);
  if (nome === 'prancheta') {
    M(caixa, '#b07c4f', 0, 0.12, 0.02, [0.22, 0.3, 0.012]);
    M(caixa, '#fbfaf5', 0, 0.11, 0.028, [0.18, 0.25, 0.004]);
    M(caixa, '#9aa1ab', 0, 0.27, 0.03, [0.07, 0.03, 0.012]);
    g.rotation.x = -0.35;
  } else if (nome === 'celular') {
    M(caixa, '#23262d', 0, 0.06, 0.02, [0.075, 0.15, 0.012]);
    const tela = M(caixa, '#a6dcff', 0, 0.06, 0.0265, [0.062, 0.13, 0.002]); tela.layers.set(SEM_TINTA);
    g.rotation.x = -0.5;
  } else if (nome === 'frasco') {
    M(cil, '#e58a2c', 0, 0.06, 0.02, [0.035, 0.1, 0.035]); M(cil, '#fbfaf5', 0, 0.12, 0.02, [0.038, 0.025, 0.038]);
  } else if (nome === 'caneta') {
    M(cil, '#2f5fb5', 0, 0.05, 0.02, [0.007, 0.15, 0.007]); g.rotation.z = 0.4;
  } else if (nome === 'copo') {
    M(cil, '#fbfaf5', 0, 0.05, 0.02, [0.042, 0.11, 0.042]); M(cil, '#6b4126', 0, 0.104, 0.02, [0.036, 0.004, 0.036]);
  } else if (nome === 'envelope') {
    M(caixa, '#f3e6c4', 0, 0.06, 0.02, [0.22, 0.12, 0.006]);
    const aba = M(new THREE.ConeGeometry(0.11, 0.06, 3), '#e6d4a8', 0, 0.09, 0.024, [1, 1, 0.08]); aba.rotation.z = Math.PI;
    M(cil, '#c0392b', 0, 0.065, 0.026, [0.014, 0.004, 0.014]).rotation.x = Math.PI / 2;
    g.rotation.x = -0.3;
  } else if (nome === 'papel') {
    M(caixa, '#fbfaf5', 0, 0.13, 0.02, [0.2, 0.28, 0.003]);
    for (let i = 0; i < 6; i++) M(caixa, '#8a93a3', -0.01, 0.22 - i * 0.03, 0.022, [0.14 - (i % 3) * 0.02, 0.006, 0.001]);
    g.rotation.x = -0.45;
  } else if (nome === 'livro') {
    M(caixa, '#2f5fb5', 0, 0.1, 0.02, [0.15, 0.21, 0.035]); M(caixa, '#f6f1e4', 0.006, 0.1, 0.02, [0.14, 0.2, 0.03]);
    M(caixa, '#f2c230', 0, 0.14, 0.039, [0.1, 0.02, 0.002]);
    g.rotation.x = -0.25;
  } else if (nome === 'chave') {
    const aro = M(new THREE.TorusGeometry(0.022, 0.007, 8, 18), '#d4b04a', 0, 0.03, 0.02); aro.rotation.y = Math.PI / 2;
    M(caixa, '#d4b04a', 0, 0.08, 0.02, [0.008, 0.07, 0.004]); M(caixa, '#d4b04a', 0.01, 0.105, 0.02, [0.014, 0.008, 0.004]);
    g.scale.setScalar(1.6);
  } else if (nome === 'sacola') {
    M(caixa, '#e9d8b4', 0, -0.2, 0.02, [0.3, 0.32, 0.14]);
    for (const x of [-0.07, 0.07]) M(new THREE.TorusGeometry(0.05, 0.006, 6, 16, Math.PI), '#b08a5a', x * 0.4, -0.04, 0.02);
    M(caixa, '#3bbf7a', 0, -0.17, 0.092, [0.12, 0.1, 0.002]);
  } else if (nome === 'maleta') {
    M(caixa, '#6b4126', 0, -0.17, 0.02, [0.42, 0.3, 0.12]); M(caixa, '#4a2c18', 0, -0.03, 0.02, [0.44, 0.03, 0.13]);
    M(caixa, '#2b2420', 0, 0.01, 0.02, [0.12, 0.025, 0.025]); M(caixa, '#d4b04a', 0, -0.06, 0.082, [0.06, 0.03, 0.006]);
  } else if (nome === 'xicara') {
    M(cil, '#fbfaf5', 0, 0.035, 0.02, [0.04, 0.07, 0.04]); M(cil, '#5a3520', 0, 0.069, 0.02, [0.035, 0.004, 0.035]);
    const asa = M(new THREE.TorusGeometry(0.02, 0.006, 6, 14), '#fbfaf5', 0.045, 0.035, 0.02); asa.rotation.y = 0;
    M(cil, '#fbfaf5', 0, 0.001, 0.02, [0.06, 0.006, 0.06]);
  } else if (nome === 'garrafa') {
    M(cil, '#3f8f5a', 0, 0.09, 0.02, [0.035, 0.18, 0.035]); M(cil, '#3f8f5a', 0, 0.2, 0.02, [0.014, 0.06, 0.014]);
    M(cil, '#f2e6c8', 0, 0.09, 0.02, [0.0355, 0.06, 0.0355]); M(cil, '#c9a64a', 0, 0.235, 0.02, [0.016, 0.014, 0.016]);
  } else if (nome === 'remedio') {
    M(caixa, '#fbfaf5', 0, 0.04, 0.02, [0.13, 0.08, 0.04]); M(caixa, '#e23b3b', -0.035, 0.04, 0.041, [0.04, 0.06, 0.002]);
    M(caixa, '#2f8fd8', 0.025, 0.05, 0.041, [0.06, 0.012, 0.002]);
  } else if (nome === 'seringa') {
    M(cil, '#e8f6fa', 0, 0.06, 0.02, [0.012, 0.1, 0.012]); M(cil, '#e23b3b', 0, 0.04, 0.02, [0.0105, 0.05, 0.0105]);
    M(cil, '#9aa1ab', 0, 0.13, 0.02, [0.003, 0.04, 0.003]); M(caixa, '#c9ced6', 0, 0.005, 0.02, [0.04, 0.006, 0.012]);
    M(cil, '#c9ced6', 0, -0.02, 0.02, [0.004, 0.05, 0.004]);
    g.rotation.z = 0.5;
  } else if (nome === 'lupa') {
    const aro = M(new THREE.TorusGeometry(0.05, 0.008, 8, 24), '#2b2b30', 0, 0.12, 0.02); aro.rotation.x = 0;
    const vidro = M(cil, '#bfe6ff', 0, 0.12, 0.02, [0.046, 0.004, 0.046]); vidro.rotation.x = Math.PI / 2; vidro.layers.set(SEM_TINTA);
    M(cil, '#6b4126', 0, 0.03, 0.02, [0.01, 0.08, 0.01]);
  } else if (nome === 'dinheiro') {
    for (let i = 0; i < 3; i++) { const n = M(caixa, '#6fbf73', 0.01 * i, 0.06, 0.02 + 0.003 * i, [0.16, 0.08, 0.002]); n.rotation.z = (i - 1) * 0.2; }
    M(caixa, '#3f8f5a', 0.02, 0.06, 0.03, [0.04, 0.04, 0.001]);
  } else if (nome === 'cartao') {
    M(caixa, '#2f5fb5', 0, 0.04, 0.02, [0.086, 0.054, 0.003]); M(caixa, '#d4b04a', -0.02, 0.045, 0.022, [0.015, 0.012, 0.001]);
  } else if (nome === 'guardachuva') {
    M(cil, '#2b2b30', 0, 0.45, 0.02, [0.008, 0.9, 0.008]);
    M(new THREE.ConeGeometry(0.55, 0.25, 8, 1, true), '#e23b3b', 0, 0.95, 0.02).material = tinta('#e23b3b', { lados: true, boneco: true });
    const cabo = M(new THREE.TorusGeometry(0.03, 0.008, 6, 12, Math.PI), '#2b2b30', -0.03, 0.0, 0.02); cabo.rotation.z = Math.PI;
  } else if (nome === 'flor') {
    M(cil, '#3f8f5a', 0, 0.1, 0.02, [0.005, 0.2, 0.005]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; M(new THREE.SphereGeometry(1, 10, 8), '#ff6fa8', Math.cos(a) * 0.025, 0.21 + Math.sin(a) * 0.025, 0.02, [0.02, 0.02, 0.008]); }
    M(new THREE.SphereGeometry(1, 10, 8), '#f2c230', 0, 0.21, 0.026, [0.016, 0.016, 0.01]);
  } else if (nome === 'microfone') {
    M(cil, '#2b2b30', 0, 0.06, 0.02, [0.014, 0.14, 0.014]); M(new THREE.SphereGeometry(1, 14, 10), '#9aa1ab', 0, 0.15, 0.02, [0.03, 0.03, 0.03]);
  } else if (nome === 'petri') {
    M(cil, '#d9eef2', 0, 0.02, 0.02, [0.07, 0.012, 0.07]).rotation.x = Math.PI / 2 - 0.4;
    M(cil, '#ead27e', 0, 0.02, 0.026, [0.064, 0.006, 0.064]).rotation.x = Math.PI / 2 - 0.4;
  } else if (nome === 'termometro') {
    M(cil, '#fbfaf5', 0, 0.06, 0.02, [0.008, 0.12, 0.008]); M(new THREE.SphereGeometry(1, 10, 8), '#e23b3b', 0, 0.0, 0.02, [0.009, 0.012, 0.009]);
    M(cil, '#e23b3b', 0, 0.04, 0.025, [0.003, 0.06, 0.003]);
    g.rotation.z = 0.4;
  } else if (nome === 'escova') {
    M(caixa, '#2fb3d8', 0, 0.08, 0.02, [0.014, 0.16, 0.008]); M(caixa, '#fbfaf5', 0, 0.17, 0.028, [0.016, 0.035, 0.014]);
  } else if (nome === 'maca') {
    M(new THREE.SphereGeometry(1, 16, 12), '#d8342c', 0, 0.045, 0.02, [0.045, 0.042, 0.045]); M(cil, '#5a3520', 0, 0.092, 0.02, [0.004, 0.02, 0.004]);
    M(new THREE.SphereGeometry(1, 8, 6), '#3f8f5a', 0.012, 0.095, 0.02, [0.014, 0.005, 0.008]);
  } else return null;
  return g;
}

// ---------------- os nomes que valem (um nome errado é um erro com a lista, nunca um braço solto calado) ----------------
export const GESTOS = ['solto', 'acena', 'aponta', 'alto', 'mostra', 'cintura', 'queixo', 'segura', 'peito', 'cruzado', 'empurra', 'cabeca', 'comemora', 'boca', 'frente'];
export const OBJETOS = ['prancheta', 'celular', 'frasco', 'caneta', 'copo', 'envelope', 'papel', 'livro', 'chave', 'sacola', 'maleta', 'xicara', 'garrafa', 'remedio', 'seringa', 'lupa', 'dinheiro', 'cartao', 'guardachuva', 'flor', 'microfone', 'petri', 'termometro', 'escova', 'maca'];
export const MODOS = ['parado', 'andando', 'correndo', 'sentado', 'deitado', 'caindo'];
/** O ponto [x, z] para onde alguém olha: [x, z], ou 'camera' (a câmera deste quadro: o rosto para quem assiste). */
const alvoXZ = (a, cam) => (a === 'camera' ? (cam && cam.position ? [cam.position.x, cam.position.z] : null) : Array.isArray(a) ? a : null);
/** O rumo (radianos) de quem olha para `g` estando em `pos`: um alvo ([x, z] ou 'camera'), ou a troca de um alvo para
 *  outro (`D.anima.passa`), virando pelo lado curto; sem alvo, `rumo`. */
function rumoDoOlhar(g, pos, cam, rumo) {
  const de = x => { const a = alvoXZ(x, cam); return a ? Math.atan2(a[0] - pos.x, a[1] - pos.z) : rumo; };
  if (!eTroca(g)) return de(g);
  const a = de(g.de), b = de(g.para);
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * g.k;
}
const conferir = (oque, valor, lista) => { if (!lista.includes(valor)) throw new Error(oque + ' "' + valor + '" não existe. Os que valem: ' + lista.join(', ') + '.'); };

// ---------------- os braços: onde vai a mão, a partir do ombro ----------------
/** [x (para fora do corpo), y, z (para a frente)] da mão a partir do ombro, e para onde aponta o cotovelo. Em metros de
 *  adulto; `w` é o vai-e-vem do aceno (-1..1). */
function gesto(nome, w, m) {
  const cy = m.cabecaY - m.ombro[1];
  switch (nome) {
    case 'acena': return [[0.22 + 0.09 * w, 0.3, 0.07], [1, -0.7, -0.3]];
    case 'aponta': return [[0.09, 0.05, 0.47], [1, -0.6, 0]];
    case 'alto': return [[0.17, 0.44, 0.03], [1, 0, -0.3]];
    case 'mostra': return [[0.32, -0.12, 0.2], [0.3, -1, -0.5]];
    case 'cintura': return [[0.05, -0.33, -0.01], [1, 0, -0.3]];
    case 'queixo': return [[-0.12, cy - 0.17, 0.24], [0.6, -1, 0]];
    case 'segura': return [[-0.05, -0.22, 0.27], [0.4, -1, -0.3]];
    case 'peito': return [[-0.1, -0.06, 0.19], [0.6, -1, -0.2]];
    case 'cruzado': return [[-0.26, -0.15, 0.21], [0.6, -0.7, 0.3]];
    case 'empurra': return [[-0.02, 0.0, 0.47], [0.7, -1, 0]];
    case 'cabeca': return [[0.03, cy + 0.08, 0.02], [1, 0, -0.2]];
    case 'comemora': return [[0.06, 0.44, 0.12], [1, -0.2, -0.3]];
    case 'boca': return [[-0.12, cy - 0.1, 0.25], [0.6, -1, 0]];
    case 'frente': return [[0.02, -0.08, 0.42], [0.4, -1, -0.2]];
    default: return [[0.05, -0.45, 0.03], [0.2, -0.3, -1]];       // solto
  }
}

// ---------------- um personagem ----------------
export class Corpo {
  constructor(pai, o, semente, i) {
    this.o = o; this.semente = semente; this.i = i;
    const m = (this.m = medidas(o));
    const raiz = (this.raiz = new THREE.Group()); raiz.name = 'personagem ' + i; raiz.visible = false; pai.add(raiz);
    const M = (geo, cor, pai2 = raiz) => { const x = new THREE.Mesh(geo, tinta(cor, { boneco: true })); x.castShadow = true; x.receiveShadow = true; pai2.add(x); return x; };
    const skin = o.skin ?? SKIN;
    // o tronco e a cabeça giram juntos em volta do quadril
    this.tronco = new THREE.Group(); raiz.add(this.tronco);
    const ovo = o.build === 'stout' ? 0.17 : 0.12;
    this.feijao = M(feijao(ovo), o.jacket, this.tronco);
    this.roupa = new THREE.Mesh(calota(1.15, ovo), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    this.roupa.layers.set(SEM_TINTA); this.roupa.renderOrder = 2; this.tronco.add(this.roupa);
    if (o.dress) {
      this.saia = M(new THREE.CylinderGeometry(m.tr[0] * 0.92, m.tr[0] * 1.45, 1, 28, 1, true), o.dress, this.tronco);
      this.saia.material = tinta(o.dress, { lados: true, boneco: true });
    }
    this.pescoco = new THREE.Group(); this.tronco.add(this.pescoco);
    this.cabeca = new THREE.Group(); this.cabeca.rotation.order = 'YXZ'; this.pescoco.add(this.cabeca);
    const b = 0.94 + 0.08 * (hh(semente, 1) - 0.5);
    this.raios = [m.cab[0], m.cab[1] * b / 0.94, m.cab[2]];
    // a cabeça é chapada (pele, cabelo, boné e coque numa cor só: `plano`), o corpo segue em dois tons
    this.cranio = M(ESFERA, skin, this.cabeca); this.cranio.scale.set(...this.raios); this.cranio.material = tinta(skin, { boneco: true, plano: true });
    this.rosto = new THREE.Mesh(calota(1.2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    this.rosto.scale.set(...this.raios.map(r => r * 1.006)); this.rosto.layers.set(SEM_TINTA); this.rosto.renderOrder = 2; this.cabeca.add(this.rosto);
    const chapeu = o.hat === 'cap' ? 'cap' : o.hat === 'hair' ? 'hair' : null;
    if (chapeu) {
      const cor = chapeu === 'cap' ? o.cap : o.hair ?? '#3a2a20';
      this.cabelo = M(capa(chapeu), cor, this.cabeca); this.cabelo.scale.set(...this.raios.map(r => r * (chapeu === 'cap' ? 1.05 : 1.035)));
      this.cabelo.material = tinta(cor, { lados: true, boneco: true, plano: true });
      this.cabeca.add(linhaDoCabelo(chapeu, this.cabelo.scale.toArray()));
      if (chapeu === 'cap') {
        this.aba2 = M(ABA, shade(o.cap, 0.8), this.cabeca);
        this.aba2.scale.set(this.raios[0] * 0.78, 0.018, this.raios[2] * 0.75); this.aba2.position.set(0, this.raios[1] * 0.42, this.raios[2] * 0.62); this.aba2.rotation.x = 0.18;
      }
    }
    // o chapéu, por cima do cabelo: 'palha' (o de férias: aba larga e a fita), 'coco' (o chapéu-coco), 'cartola'. No
    // `quadro`: `chapeu: false` tira, `chapeu: D.anima.cresce(t, 12)` põe (a escala dele: entra com o "pop", nunca surge
    // de um quadro para o outro; a mão na cabeça junto: `bracos: { dir: D.anima.passa(t, 11.8, 'solto', 'cabeca') }`)
    if (o.chapeu) {
      const TIPOS = { palha: { cor: '#e8c770', fita: '#c8363a', aba: 1.32, alto: 0.13, copa: 0.86 }, coco: { cor: '#2a2420', fita: '#4a3a30', aba: 1.18, alto: 0, copa: 0.9, redonda: true }, cartola: { cor: '#1f1d22', fita: '#6a2f3a', aba: 1.22, alto: 0.3, copa: 0.84 } };
      const T = TIPOS[o.chapeu] || TIPOS.palha, r = this.raios[0], cor = o.corChapeu || T.cor, g = new THREE.Group();
      g.position.y = this.raios[1] * 0.52; g.rotation.x = -0.12; this.cabeca.add(g);
      M(new THREE.CylinderGeometry(r * T.aba, r * T.aba, 0.018, 32), cor, g);
      if (T.redonda) M(new THREE.SphereGeometry(r * T.copa, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cor, g);
      else M(new THREE.CylinderGeometry(r * T.copa * 0.95, r * T.copa, T.alto, 28), cor, g).position.y = T.alto / 2;
      M(new THREE.CylinderGeometry(r * T.copa * 1.015, r * T.copa * 1.015, 0.045, 28), o.fita || T.fita, g).position.y = 0.032;
      g.name = 'chapéu'; this.chapeu = g;
    }
    if (o.coque) { this.coque = M(ESFERA, o.hair ?? '#5a3b2a', this.cabeca); this.coque.material = tinta(o.hair ?? '#5a3b2a', { boneco: true, plano: true }); this.coque.scale.setScalar(0.085); this.coque.position.set(0, this.raios[1] * 0.92, -this.raios[2] * 0.42); }
    // os palitos
    const manga = corDaManga(o.jacket, 0.5), calca = mix(o.pants, INK, 0.55);
    this.membros = { esq: {}, dir: {}, pEsq: {}, pDir: {} };
    for (const k of ['esq', 'dir']) {
      const a = this.membros[k];
      a.braco = M(OSSO, manga); a.ante = M(OSSO, manga); a.cot = M(JUNTA, manga); a.mao = M(JUNTA, INK);
      a.segura = new THREE.Group(); raiz.add(a.segura);
    }
    for (const k of ['pEsq', 'pDir']) {
      const l = this.membros[k];
      l.coxa = M(OSSO, calca); l.canela = M(OSSO, calca); l.joelho = M(JUNTA, calca); l.pe = M(JUNTA, o.boots ?? '#2a2a33');
    }
    // a sombra de contato: uma mancha escura no chão, sem contorno
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(40,30,60,0.55)'); gr.addColorStop(1, 'rgba(40,30,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    this.mancha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    this.mancha.rotation.x = -Math.PI / 2; this.mancha.layers.set(SEM_TINTA); this.mancha.renderOrder = 1; raiz.add(this.mancha);
    this.prontos = {};
    this._v = Array.from({ length: 12 }, () => new THREE.Vector3());
  }

  /** O objeto que a mão segura: um nome pronto ou um Object3D da cena. */
  segurar(lado, coisa) {
    const g = this.membros[lado].segura;
    for (const c of [...g.children]) if (c.userData.daMao) g.remove(c);
    if (!coisa) return;
    let obj = coisa;
    if (typeof coisa === 'string') { conferir('O objeto da mão', coisa, OBJETOS); obj = this.prontos[coisa] || (this.prontos[coisa] = objetoPronto(coisa)); }
    if (!obj) return;
    obj.userData.daMao = true;
    if (!obj.name) obj.name = typeof coisa === 'string' ? coisa : 'o objeto da mão';
    if (obj.parent !== g) g.add(obj);
  }

  /** O personagem neste quadro (os campos de `elenco.quadro`). */
  pose(cam, t, it, pinturas) {
    const o = this.o, m = this.m, R = this.raiz, esc = it.escala || 1;
    const bracosDoQuadro = trocaPorLado(it.bracos);
    R.visible = true;
    R.position.set(it.x || 0, it.y || 0, it.z || 0);
    // o chapéu: só a escala, escrita em todo quadro (sem o campo = 1), então o mesmo segundo dá o mesmo chapéu; o
    // `visible` fica com a cena (a cena antiga que liga e desliga o chapéu continua igual)
    if (this.chapeu) {
      const k = it.chapeu == null || it.chapeu === true ? 1 : it.chapeu === false ? 0 : Math.max(0, +it.chapeu || 0);
      this.chapeu.scale.setScalar(Math.max(1e-4, k));
    }
    R.scale.setScalar(esc);
    // para onde o corpo olha: `rumo` (graus; 0 = +z, de frente para a câmera de sempre), `olhaPara` [x, z], ou o caminho
    let rumo = it.rumo != null ? rad(it.rumo) : 0;
    const olhaPara = alvoXZ(it.olhaPara, cam) || (eTroca(it.olhaPara) ? true : null);
    if (olhaPara) rumo = rumoDoOlhar(it.olhaPara, R.position, cam, rumo);
    const modo = it.modo || 'parado', anda = modo === 'andando' || modo === 'correndo';
    conferir('O modo', modo, MODOS);
    if (bracosDoQuadro) for (const [lado, g] of Object.entries(bracosDoQuadro)) {
      conferir('O braço', lado, ['esq', 'dir']);
      for (const x of eTroca(g) ? [g.de, g.para] : [g]) if (x != null && !Array.isArray(x)) conferir('O gesto', x, GESTOS);
    }
    if (anda && it.direcao && it.rumo == null && !olhaPara) rumo = Math.atan2(it.direcao[0], it.direcao[1]);
    R.rotation.set(0, rumo, rad(it.balanco || 0), 'YXZ');
    const ritmo = this.i * 1.7 + this.semente;
    const corre = modo === 'correndo';
    const v = this._v;
    // de longe, a pintura menor e a vida maior (vida.js)
    const d = cam.position.distanceTo(R.getWorldPosition(v[0])) / esc;
    const vv = vidaDoCorpo(t, it, { i: this.i, semente: this.semente, modo, d });
    // a caminhada: o ciclo (dois passos) em metros do chão; a fase pelo andado, o pé de apoio parado no chão
    const ciclo = (corre ? 1.3 : 0.72) * (it.passo || 1) * m.B.pernas;
    const fase = anda ? ((((it.andou || 0) / esc) / ciclo) % 1 + 1) % 1 : it.fase || 0;
    // o tronco: altura do quadril (o balanço do passo, o pulo), inclinação
    let quadrilY = m.quadril, inclina = rad(it.inclina || 0), roll = 0;
    if (anda) {
      quadrilY += (corre ? 0.05 : 0.028) * Math.cos(4 * Math.PI * fase) - (corre ? 0.04 : 0.01);
      inclina += rad(corre ? 12 : 4); roll = rad((corre ? 3 : 2)) * Math.sin(2 * Math.PI * fase);
    }
    const sentado = modo === 'sentado', deitado = modo === 'deitado';
    if (sentado) quadrilY = (it.assento != null ? it.assento : 0.46) + 0.04;
    // a vida que se vê (vida.js): a respiração, o balanço, o quique e o peso trocando de perna
    const resp = vv.resp, bal = vv.balanco;
    quadrilY += vv.sobe; inclina += vv.inclina;
    this.tronco.position.set(vv.lado, quadrilY + (it.pulo || 0), sentado ? -0.06 : 0);
    this.tronco.rotation.set(inclina, 0, roll + bal);
    this.feijao.position.set(0, m.troncoY - m.quadril, 0); this.feijao.scale.set(m.tr[0], m.tr[1] * resp, m.tr[2]);
    this.roupa.position.copy(this.feijao.position); this.roupa.scale.set(m.tr[0] * 1.006, m.tr[1] * resp * 1.006, m.tr[2] * 1.006);
    if (this.saia) { const h = sentado ? 0.16 : 0.42; this.saia.visible = true; this.saia.scale.set(1, h, sentado ? 1.6 : 1); this.saia.position.set(0, m.troncoY - m.quadril - m.tr[1] * 0.35 - h / 2, sentado ? 0.06 : 0); }
    this.pescoco.position.set(0, m.pescoco - m.quadril, 0);
    this.cabeca.position.set(0, m.cabecaY - m.pescoco, 0);
    // a cabeça: `virado` (-1..1, para os lados), `olhaPara` já virou o corpo; `cabeca` inclina (graus); a fala acena de leve
    const fala = boca(t, it.falando, this.i);
    let yaw = (it.virado || 0) * 0.6, pitch = rad(it.acenaCabeca || 0) + (vv.vivo ? vv.pitch : fala ? 0.035 * Math.sin(t * 2 * Math.PI * 1.6 + ritmo) : 0);
    // o olhar da cabeça: um alvo, ou a troca de um alvo para outro (`D.anima.passa`): a cabeça vira de um ao outro
    const yawDe = g => { const a2 = alvoXZ(g, cam); if (!a2) return yaw; const a = Math.atan2(a2[0] - R.position.x, a2[1] - R.position.z) - rumo; return clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1); };
    if (eTroca(it.olhaCabeca)) { const a = yawDe(it.olhaCabeca.de), b = yawDe(it.olhaCabeca.para); yaw = a + (b - a) * it.olhaCabeca.k; }
    else if (it.olhaCabeca != null) yaw = yawDe(it.olhaCabeca);
    this.cabeca.rotation.set(pitch, yaw + vv.yaw, rad(it.cabeca || 0) + vv.roll);
    // o rosto: a expressão, a boca da fala, a piscada e o olhar viram uma pintura (guardada pela chave)
    const lid = it.piscar === false ? 0 : palpebra(t, this.i * 7 + this.semente, it.trocas);
    if (it.expressao) conferir('A expressão', it.expressao, EXPRESSOES);
    const expr = comBoca(it.expressao || 'neutral', it.boca || fala);
    const S = d < 2.6 ? 1024 : d < 7 ? 512 : d < 16 ? 256 : 128;
    // longe (uma multidão, um plano aéreo): sem as juntas, sem a pintura da roupa e sem sombra própria (a mancha fica)
    const longe = d > 16;
    const olhar = Math.round(clamp(vv.olhar != null ? vv.olhar : it.olhar || 0, -1, 1) * 8) / 8;
    const chaveO = this.chaveRoupa || (this.chaveRoupa = JSON.stringify(o));
    // trocar a imagem de um material não recompila nada; só a primeira imagem (de nenhuma para uma) pede needsUpdate
    const pintar = (mat, tex) => { if (mat.map === tex) return; const tinha = !!mat.map; mat.map = tex; if (!tinha) mat.needsUpdate = true; };
    pintar(this.rosto.material, pinturas.pegar(`r|${S}|${chaveO}|${expr}|${lid}|${olhar}`, S, S, p => rostoSo(p, S / 2, S / 2, S, o, { expr, look: olhar, blink: lid })));
    const SR = S >= 512 ? 512 : 256;
    this.roupa.visible = !longe; this.roupa.userData.lod = true;
    if (!longe) pintar(this.roupa.material, pinturas.pegar(`c|${SR}|${chaveO}`, SR, SR, (p, w, h) => roupaFrente(p, o, w, h)));
    // as pernas
    this.tronco.updateMatrix();
    const pernas = [['pEsq', 1, 0], ['pDir', -1, 0.5]];
    for (const [k, s, off] of pernas) {
      const l = this.membros[k], quadril = v[1].set(s * m.quadrilX + vv.lado, quadrilY + (it.pulo || 0), sentado ? -0.06 : 0);
      const tornozelo = v[2];
      if (sentado) tornozelo.set(s * (m.quadrilX + 0.03), m.pe, 0.36 * m.B.pernas);
      else if (anda) {
        const ph = (fase + off) % 1, passo = ciclo / 2;
        if (ph < 0.5) tornozelo.set(s * m.quadrilX, m.pe, passo / 2 - passo * (ph / 0.5));
        else { const u = (ph - 0.5) / 0.5; tornozelo.set(s * m.quadrilX, m.pe + (corre ? 0.16 : 0.07) * Math.sin(Math.PI * u), -passo / 2 + passo * u); }
      } else tornozelo.set(s * (m.quadrilX + 0.012), m.pe, 0.01);
      if (it.pulo) tornozelo.y += it.pulo;
      const joelho = ik(quadril, tornozelo, m.coxa, m.canela, v[3].set(s * 0.1, sentado ? 0.6 : 0, 1).normalize(), v[4]);
      osso(l.coxa, quadril, joelho, BASE.rPerna); osso(l.canela, joelho, tornozelo, BASE.rPerna);
      l.joelho.position.copy(joelho); l.joelho.scale.setScalar(BASE.rPerna);
      l.pe.position.set(tornozelo.x, tornozelo.y - 0.015, tornozelo.z + 0.035); l.pe.scale.set(0.04, 0.026, 0.07);
    }
    // os braços: o ombro segue o tronco; a mão vai para o gesto (ou balança na caminhada)
    const bracos = bracosDoQuadro || {};
    const seguraLado = it.seguraCom || 'dir';
    for (const [k, s] of [['esq', 1], ['dir', -1]]) {
      const a = this.membros[k];
      const padrao = it.segura && k === seguraLado ? 'segura' : 'solto', troca = eTroca(bracos[k]) ? bracos[k] : null;
      let nome = troca ? (troca.k < 0.5 ? troca.de : troca.para) || padrao : bracos[k] || padrao;
      const w = it.aceno != null ? it.aceno * 2 - 1 : Math.sin(t * 13 + ritmo);
      const alvoDe = g => {
        if (sentado && g === 'solto') return [[0.02, -0.4, 0.22], [0.3, -0.4, -1]];
        const [a1, b1] = Array.isArray(g) ? [g, [0.3, -1, -0.3]] : gesto(g, w, m);
        return [[a1[0], a1[1], a1[2]], [b1[0], b1[1], b1[2]]];
      };
      // um braço sem gesto nem objeto pedido é livre: gesticula sozinho (vida.js); o pedido fica, com uma ênfase
      const livre = !bracos[k] && !(it.segura && k === seguraLado) && !(it.seguraEsq && k === 'esq');
      const ombro = v[5].set(s * m.ombro[0], m.ombro[1] - m.quadril, 0).applyMatrix4(this.tronco.matrix);
      const k2 = m.B.bracos;
      // a mão (no espaço do boneco) e para onde aponta o cotovelo de um gesto
      const daMao = (g, alvo, pv) => {
        let mao, polo;
        if (vv.vivo && livre && !anda) {
          mao = [0, 0, 0]; polo = [0, 0, 0];
          for (const [g2, p] of bracoLivre(t, k, { i: this.i, semente: this.semente, sentado, fala: vv.falaBraco })) {
            const [a1, b1] = alvoDe(g2);
            for (let j = 0; j < 3; j++) { mao[j] += a1[j] * p; polo[j] += b1[j] * p; }
          }
        } else [mao, polo] = alvoDe(g);
        if (vv.vivo && !anda) { const e = maoViva(t, k, g, livre, vv, this); for (let j = 0; j < 3; j++) mao[j] += e[j]; }
        if (anda && (g === 'solto')) { const bal2 = Math.sin(2 * Math.PI * (fase + (s > 0 ? 0.5 : 0))); mao = corre ? [0.06, -0.26, 0.12 + 0.2 * bal2] : [0.06, -0.43, 0.16 * bal2]; polo = corre ? [0.2, -0.2, -1] : polo; }
        if (Array.isArray(g)) {
          // `[x, y, z]` é um ponto do mundo (kit.md): a mão vai até ele, trazido para o espaço do boneco
          R.updateWorldMatrix(true, false);
          R.worldToLocal(alvo.set(g[0], g[1], g[2]));
        } else alvo.set(s * mao[0] * k2, mao[1] * k2, mao[2] * k2).applyQuaternion(this.tronco.quaternion).add(ombro);
        pv.set(s * polo[0], polo[1], polo[2]).applyQuaternion(this.tronco.quaternion).normalize();
      };
      const alvo = v[6], pv = v[7];
      daMao(troca ? troca.de || padrao : nome, alvo, pv);
      // a troca de gesto (`D.anima.passa`): a mão sai de um e chega no outro, sem pular de um quadro para o outro
      if (troca && troca.k > 0) {
        const a2 = this._troca || (this._troca = [new THREE.Vector3(), new THREE.Vector3()]);
        daMao(troca.para || padrao, a2[0], a2[1]);
        alvo.lerp(a2[0], troca.k); pv.lerp(a2[1], troca.k).normalize();
      }
      // a mão nunca passa do alcance do braço: o antebraço é desenhado do cotovelo até a mão, e um alvo longe virava
      // uma vara atravessando o quadro (a prova paga de 2026-12-10, à noite: o braço do Fleming de 11 a 12,5 s)
      const alcance = (m.braco + m.antebraco) * 0.98;
      if (alvo.distanceTo(ombro) > alcance) alvo.sub(ombro).setLength(alcance).add(ombro);
      const cot = ik(ombro, alvo, m.braco, m.antebraco, pv, v[8]);
      osso(a.braco, ombro, cot, BASE.rBraco); osso(a.ante, cot, alvo, BASE.rBraco);
      a.cot.position.copy(cot); a.cot.scale.setScalar(BASE.rBraco);
      a.mao.position.copy(alvo); a.mao.scale.setScalar(BASE.rMao);
      a.segura.position.copy(alvo); a.segura.quaternion.copy(this.tronco.quaternion);
      this.segurar(k, it.segura && k === seguraLado ? it.segura : (it.seguraEsq && k === 'esq' ? it.seguraEsq : null));
    }
    // deitado: o boneco inteiro deita de costas (a cabeça para -z do rumo) a `deitadoAltura` do chão
    if (deitado) { R.rotation.set(-Math.PI / 2, rumo, 0, 'YXZ'); R.position.y = (it.y || 0) + m.tr[2] * esc; }
    else if (modo === 'caindo') { const q = clamp(it.queda == null ? 1 : it.queda, 0, 1); R.rotation.set(-q * Math.PI / 2 * 0.95, rumo, 0, 'YXZ'); R.position.y = (it.y || 0) + q * m.tr[2] * esc; }
    const sombra = it.sombraContato !== false && !deitado;
    this.mancha.visible = sombra; this.mancha.userData.lod = true; this.mancha.position.set(0, 0.012 - (it.pulo || 0) * 0, sentado ? 0.1 : 0.02); this.mancha.scale.set(0.62, 0.5, 1);
    const projeta = it.projeta !== false && !longe;
    R.traverse(x => { if (x.isMesh && x !== this.mancha && x !== this.rosto && x !== this.roupa) x.castShadow = projeta; });
    for (const k of ['esq', 'dir']) { this.membros[k].cot.visible = !longe; this.membros[k].cot.userData.lod = true; }
    for (const k of ['pEsq', 'pDir']) { this.membros[k].joelho.visible = !longe; this.membros[k].joelho.userData.lod = true; }
  }
  /** Onde está a mão (`'dir'` | `'esq'`) no mundo, depois do último quadro. */
  mao(lado = 'dir', saida = new THREE.Vector3()) { return this.membros[lado].mao.getWorldPosition(saida); }
  /** Onde está a cabeça no mundo (o centro). */
  centroDaCabeca(saida = new THREE.Vector3()) { return this.cranio.getWorldPosition(saida); }
  /** Para a conta dos planos (conferir.js): no mundo, os pés, o alto da cabeça, o centro do rosto, para onde o rosto
      olha e a largura do corpo. */
  medida() {
    const R = this.raiz; R.updateMatrixWorld(true);
    const s = R.scale.y, pe = R.getWorldPosition(new THREE.Vector3()), rosto = this.cranio.getWorldPosition(new THREE.Vector3());
    const e = this.cabeca.matrixWorld.elements, f = new THREE.Vector3(e[8], e[9], e[10]).normalize();
    return { pe: pe.toArray(), topo: [rosto.x, rosto.y + this.raios[1] * s * 1.15, rosto.z], rosto: rosto.toArray(), frente: f.toArray(), largura: this.raios[0] * 2.4 * s, pessoa: true };
  }
}

/** Uma troca de gesto de `D.anima.passa`: { de, para, k }. */
export function eTroca(g) { return !!g && typeof g === 'object' && !Array.isArray(g) && typeof g.k === 'number' && ('de' in g || 'para' in g); }
/** O `bracos` de uma pessoa por lado: a troca do `bracos` inteiro (`passa(t, em, { dir: 'mostra' }, { dir: 'alto' })`)
    vira uma troca em cada lado que muda. */
export function trocaPorLado(b) {
  if (!eTroca(b)) return b;
  const de = b.de || {}, para = b.para || {}, out = {};
  for (const lado of ['esq', 'dir']) {
    const a = de[lado] || null, c = para[lado] || null;
    if (a || c) out[lado] = a === c ? a : { de: a, para: c, k: b.k };
  }
  return out;
}

// ---------------- as coisas com rosto (o germe, a pílula, o coração…): personagens que não são gente ----------------
/** Os tipos de coisa, cada um com a cor de sempre (`cor` troca), a altura em metros (`tamanho` troca) e onde fica o rosto. */
export const COISAS = {
  germe: { cor: '#7cc04a', tamanho: 0.5, voa: true },      // a bola de espinhos: o vírus, a bactéria redonda, o fungo
  bacilo: { cor: '#9bd45a', tamanho: 0.45, voa: true },    // o bastão: a bactéria comprida
  pilula: { cor: '#e2384c', cor2: '#f7f4ec', tamanho: 0.6 },// a cápsula de remédio: metade de cada cor
  celula: { cor: '#f29bb0', tamanho: 0.55, voa: true },     // a bolha mole: a célula, o glóbulo
  gota: { cor: '#5fb7ef', tamanho: 0.5 },                  // a gota: a água, o suor, a lágrima, o sangue (cor)
  coracao: { cor: '#e2384c', tamanho: 0.55 },              // o coração
  dente: { cor: '#f8f6ee', tamanho: 0.5 },                 // o dente com as duas raízes
  moeda: { cor: '#f2c230', tamanho: 0.5 },                 // a moeda em pé: o dinheiro, o preço, o desconto
};
export const GESTOS_DA_COISA = ['solto', 'acena', 'alto', 'comemora', 'aberto', 'aponta', 'treme'];
class Coisa {
  constructor(pai, def, i) {
    const tipo = def.tipo || 'germe';
    conferir('A coisa', tipo, Object.keys(COISAS));
    const T = COISAS[tipo], cor = def.cor || T.cor, cor2 = def.cor2 || T.cor2 || shade(cor, 0.75);
    this.tipo = tipo; this.i = i; this.semente = def.semente || i + 1; this.cor = cor; this.tamanho = def.tamanho || T.tamanho; this.voa = T.voa;
    const raiz = (this.raiz = new THREE.Group()); raiz.name = 'coisa ' + tipo + ' ' + i; raiz.visible = false; pai.add(raiz);
    const corpo = (this.corpo = new THREE.Group()); raiz.add(corpo);
    const M = (geo, c, x = 0, y = 0, z = 0, s = [1, 1, 1], pai2 = corpo) => { const m = new THREE.Mesh(geo, tinta(c, { boneco: true })); m.position.set(x, y, z); m.scale.set(...s); m.castShadow = true; m.receiveShadow = true; pai2.add(m); return m; };
    const cil = new THREE.CylinderGeometry(1, 1, 1, 24), cone = new THREE.ConeGeometry(1, 1, 24);
    // o rosto: o centro e os raios da parte da frente onde ele fica pintado (a altura total da coisa é 1)
    let rc = [0, 0.5, 0], rr = [0.42, 0.42, 0.42];
    if (tipo === 'germe') {
      M(ESFERA, cor, 0, 0.5, 0, [0.42, 0.42, 0.42]);
      const esp = shade(cor, 0.7), n = 16;
      for (let k = 0; k < n; k++) {
        const y = 1 - (2 * (k + 0.5)) / n, r = Math.sqrt(1 - y * y), a = k * 2.399963 + this.semente, d = [Math.cos(a) * r, y, Math.sin(a) * r];
        if (d[2] > 0.55 && Math.abs(d[1]) < 0.6) continue; // a frente fica limpa para o rosto
        const haste = M(cil, esp, 0, 0, 0, [0.022, 0.14, 0.022]); haste.position.set(d[0] * 0.48, 0.5 + d[1] * 0.48, d[2] * 0.48);
        haste.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d));
        M(ESFERA, esp, d[0] * 0.57, 0.5 + d[1] * 0.57, d[2] * 0.57, [0.05, 0.05, 0.05]);
      }
    } else if (tipo === 'bacilo') {
      M(cil, cor, 0, 0.5, 0, [0.26, 0.5, 0.26]); M(ESFERA, cor, 0, 0.75, 0, [0.26, 0.26, 0.26]); M(ESFERA, cor, 0, 0.25, 0, [0.26, 0.26, 0.26]);
      for (let k = 0; k < 3; k++) { const f = M(cil, shade(cor, 0.7), 0, 0.02 - k * 0.0, 0, [0.012, 0.16, 0.012]); f.position.set((k - 1) * 0.1, 0.02, -0.05); f.rotation.z = (k - 1) * 0.5; }
      rc = [0, 0.55, 0]; rr = [0.33, 0.34, 0.27];
    } else if (tipo === 'pilula') {
      M(cil, cor, 0, 0.64, 0, [0.24, 0.28, 0.24]); M(ESFERA, cor, 0, 0.78, 0, [0.24, 0.22, 0.24]);
      M(cil, cor2, 0, 0.36, 0, [0.24, 0.28, 0.24]); M(ESFERA, cor2, 0, 0.22, 0, [0.24, 0.22, 0.24]);
      rc = [0, 0.6, 0]; rr = [0.31, 0.34, 0.255];
    } else if (tipo === 'celula') {
      M(ESFERA, cor, 0, 0.48, 0, [0.46, 0.4, 0.44]);
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + this.semente; M(ESFERA, cor, Math.cos(a) * 0.3, 0.48 + Math.sin(a * 1.7) * 0.18, -0.12 - 0.1 * Math.sin(a), [0.2, 0.18, 0.2]); }
      rc = [0, 0.48, 0]; rr = [0.46, 0.4, 0.44];
    } else if (tipo === 'gota') {
      M(ESFERA, cor, 0, 0.36, 0, [0.36, 0.36, 0.36]); M(cone, cor, 0, 0.8, 0, [0.31, 0.5, 0.31]);
      rc = [0, 0.38, 0]; rr = [0.36, 0.34, 0.36];
    } else if (tipo === 'coracao') {
      M(ESFERA, cor, -0.19, 0.68, 0, [0.29, 0.29, 0.26]); M(ESFERA, cor, 0.19, 0.68, 0, [0.29, 0.29, 0.26]);
      const c = M(cone, cor, 0, 0.36, 0, [0.46, 0.66, 0.24]); c.rotation.z = Math.PI;
      rc = [0, 0.58, 0.02]; rr = [0.36, 0.3, 0.27];
    } else if (tipo === 'dente') {
      M(ESFERA, cor, 0, 0.66, 0, [0.4, 0.33, 0.34]);
      for (const s of [-1, 1]) { const r = M(cone, cor, s * 0.17, 0.25, 0, [0.15, 0.42, 0.15]); r.rotation.z = Math.PI + s * 0.12; }
      rc = [0, 0.64, 0]; rr = [0.4, 0.33, 0.34];
    } else if (tipo === 'moeda') {
      const m = M(cil, cor, 0, 0.5, 0, [0.46, 0.09, 0.46]); m.rotation.x = Math.PI / 2;
      const aro = M(new THREE.TorusGeometry(1, 0.06, 8, 40), shade(cor, 0.82), 0, 0.5, 0.045, [0.4, 0.4, 0.4]);
      const aro2 = aro.clone(); aro2.position.z = -0.045; corpo.add(aro2);
      rc = [0, 0.5, 0.046]; rr = [0.4, 0.4, 0.02];
    }
    this.rc = rc;
    this.rosto = new THREE.Mesh(calota(1.0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    this.rosto.position.set(...rc); this.rosto.scale.set(rr[0] * 1.01, rr[1] * 1.01, rr[2] * 1.03);
    this.rosto.layers.set(SEM_TINTA); this.rosto.renderOrder = 2; corpo.add(this.rosto);
    this.o = { skin: cor, build: 'adult' };
    // os bracinhos de palito (opcionais): do lado do rosto, com a mão de bolinha
    this.bracos = {};
    if (def.bracos !== false) for (const [lado, s] of [['dir', -1], ['esq', 1]]) {
      const ombro = new THREE.Group(); ombro.position.set(s * rr[0] * 0.98, rc[1] - rr[1] * 0.15, rc[2]); corpo.add(ombro);
      const b = M(cil, '#2a2a30', 0, -0.13, 0, [0.018, 0.26, 0.018], ombro);
      const mao = M(ESFERA, '#2a2a30', 0, -0.27, 0, [0.04, 0.04, 0.04], ombro);
      this.bracos[lado] = { ombro, s, b, mao };
    }
  }
  /** A coisa neste quadro (os campos de `elenco.quadro`; veja referencias/kit.md). */
  pose(cam, t, it, pinturas) {
    const R = this.raiz, tam = this.tamanho * (it.escala == null ? 1 : it.escala), ritmo = this.i * 1.7 + this.semente;
    R.visible = tam > 0.0005;
    if (!R.visible) return;
    const vida = it.vida !== false, voa = it.voa != null ? it.voa : this.voa, vivo = vida && it.gestos !== false;
    // a vida que se vê: quem voa flutua; quem não voa quica de leve e balança (`gestos: false`: só respira)
    const bob = vida && voa ? 0.06 * Math.sin(t * 2 * Math.PI / 1.9 + ritmo) : vivo ? 0.04 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 1.1 + ritmo)) : 0;
    let tremor = 0; if (it.treme) tremor = it.treme * 0.03 * Math.sin(t * 2 * Math.PI * 11 + ritmo);
    R.position.set((it.x || 0) + tremor * tam * 10, (it.y || 0) + (bob + (it.pulo || 0)) * tam, it.z || 0);
    let rumo = it.rumo != null ? rad(it.rumo) : 0;
    if (alvoXZ(it.olhaPara, cam) || eTroca(it.olhaPara)) rumo = rumoDoOlhar(it.olhaPara, R.position, cam, rumo);
    this._tam = tam;
    R.rotation.set(rad(it.inclina || 0), rumo + rad(it.gira || 0), rad(it.balanco || 0) + (vida && voa ? 0.06 * Math.sin(t * 2 * Math.PI / 2.7 + ritmo) : vivo ? rad(5) * Math.sin(t * 2 * Math.PI / 2.2 + ritmo) : 0), 'YXZ');
    // a vida: respira (estica e encolhe, o volume igual); a célula é mais mole
    const k = vida ? (this.tipo === 'celula' ? (vivo ? 0.07 : 0.05) : vivo ? 0.045 : 0.025) * Math.sin(t * 2 * Math.PI / 1.4 + ritmo) : 0, est = it.estica || 0;
    R.scale.set(tam * (1 - k / 2 - est / 2), tam * (1 + k + est), tam * (1 - k / 2 - est / 2));
    // o gesto de um lado: `bracos` um nome (os dois lados; acena e aponta só a direita), { dir, esq }, ou a troca de
    // um para outro (`D.anima.passa`: { de, para, k }, no `bracos` inteiro ou num lado)
    const doLado = (g, lado) => !g ? 'solto' : typeof g === 'string' ? (g === 'acena' || g === 'aponta' ? (lado === 'dir' ? g : 'solto') : g) : g[lado] || 'solto';
    const ladoDe = lado => { const g = it.bracos; if (eTroca(g)) return { de: doLado(g.de, lado), para: doLado(g.para, lado), k: g.k }; const x = doLado(g, lado); return eTroca(x) ? { de: x.de || 'solto', para: x.para || 'solto', k: x.k } : x; };
    for (const lado of ['dir', 'esq']) { const v = ladoDe(lado); for (const x of eTroca(v) ? [v.de, v.para] : [v]) conferir('O gesto da coisa', x, GESTOS_DA_COISA); }
    for (const [lado, b] of Object.entries(this.bracos)) {
      const w = Math.sin(t * 2 * Math.PI * 2.6 + ritmo), s = b.s;
      const angulos = g => {
        let abre = 25, frente = 0;
        if (g === 'acena') abre = 150 + 22 * w;
        else if (g === 'alto') abre = 160;
        else if (g === 'comemora') abre = 135 + 30 * Math.abs(w);
        else if (g === 'aberto') abre = 95 + (vivo ? 8 * Math.sin(t * 2 * Math.PI / 1.6 + ritmo + s) : 0);
        else if (g === 'aponta') { abre = 20; frente = 90; }
        else if (g === 'treme') abre = 70 + 12 * Math.sin(t * 2 * Math.PI * 9 + ritmo);
        else if (vivo) abre = 30 + 14 * Math.sin(t * 2 * Math.PI / 1.6 + ritmo + s);
        else if (vida) abre = 25 + 5 * w * 0.3;
        return [abre, frente];
      };
      const g = ladoDe(lado);
      let [abre, frente] = angulos(eTroca(g) ? g.de : g);
      if (eTroca(g)) { const [a2, f2] = angulos(g.para); abre += (a2 - abre) * g.k; frente += (f2 - frente) * g.k; }
      b.ombro.rotation.set(-rad(frente), 0, s * rad(abre));
      b.ombro.visible = it.bracos !== false;
    }
    // o rosto: como o das pessoas (a expressão, a boca da fala, a piscada e o olhar viram uma pintura guardada)
    const lid = it.piscar === false ? 0 : palpebra(t, this.i * 7 + this.semente + 50, it.trocas);
    if (it.expressao) conferir('A expressão', it.expressao, EXPRESSOES);
    const expr = comBoca(it.expressao || 'smile', it.boca || boca(t, it.falando, this.i + 20));
    const d = cam.position.distanceTo(R.getWorldPosition(this._v || (this._v = new THREE.Vector3()))) / (tam * 1.2);
    this.rosto.visible = d < 60; this.rosto.userData.lod = true;
    if (this.rosto.visible) {
      const S = d < 2.6 ? 1024 : d < 7 ? 512 : d < 16 ? 256 : 128, olhar = Math.round(clamp(it.olhar || 0, -1, 1) * 8) / 8;
      const tex = pinturas.pegar(`k|${S}|${this.cor}|${expr}|${lid}|${olhar}`, S, S, p => rostoSo(p, S / 2, S / 2, S, this.o, { expr, look: olhar, blink: lid }));
      const mat = this.rosto.material; if (mat.map !== tex) { const tinha = !!mat.map; mat.map = tex; if (!tinha) mat.needsUpdate = true; }
    }
  }
  mao(lado = 'dir', saida = new THREE.Vector3()) { const b = this.bracos[lado]; return b ? b.mao.getWorldPosition(saida) : this.centroDaCabeca(saida); }
  centroDaCabeca(saida = new THREE.Vector3()) { this.raiz.updateMatrixWorld(); return this.rosto.getWorldPosition(saida); }
  /** Para a conta dos planos (conferir.js): como a de uma pessoa (a coisa inteira tem a altura `tamanho`). */
  medida() {
    const R = this.raiz; R.updateMatrixWorld(true);
    const tam = this._tam || this.tamanho, pe = R.getWorldPosition(new THREE.Vector3()), rosto = this.rosto.getWorldPosition(new THREE.Vector3());
    const e = R.matrixWorld.elements, f = new THREE.Vector3(e[8], e[9], e[10]).normalize();
    return { pe: pe.toArray(), topo: [pe.x, pe.y + tam, pe.z], rosto: rosto.toArray(), frente: f.toArray(), largura: tam * 0.8 };
  }
}

/** O corpo de cada `jeito` do desenho (`kit.desenho.mundo(cena, { jeito })`; index.js põe aqui os outros). Sem `jeito`, o
 *  de sempre. */
export const CORPOS = {};
function corpoDaCena(raiz) {
  let c = raiz; while (c.parent) c = c.parent;
  const jeito = (c.userData.estudio && c.userData.estudio.jeito) || null;
  c.userData.temGente = true;
  return (jeito && CORPOS[jeito]) || Corpo;
}

/**
 * `criarCorpos(raiz)`: o elenco 3D de uma cena. `elenco.pessoa({ roupa, semente, pele, cabelo })` dá um personagem; a cada
 * quadro, no fim do `atualizar` (com a câmera já no lugar): `elenco.quadro(camera, t, [ { quem, x, z, … } ], efeitos)`.
 * Quem não está na lista do quadro some.
 */
export function criarCorpos(raiz) {
  const pessoas = [], pinturas = new Pinturas(), cartoes = criarElenco(raiz);
  return {
    ROUPAS,
    pessoa(def = {}) {
      const roupa = typeof def.roupa === 'string' ? ROUPAS[def.roupa] : def.roupa || ROUPAS.paciente;
      const o = { ...roupa, ...(def.pele ? { skin: def.pele } : {}), ...(def.cabelo ? { hair: def.cabelo } : {}) };
      const semente = def.semente || ((pessoas.length * 5 + 3) % 7) + 1;
      const c = new (corpoDaCena(raiz))(raiz, o, semente, pessoas.length); c.nome = def.nome || 'p' + pessoas.length;
      pessoas.push(c); return c;
    },
    /** Muita gente de uma vez (uma multidão, uma plateia, um exército): `n` pessoas com roupas sorteadas pela
     *  `semente` (das `roupas` dadas, ou do povo de sempre). Devolve a lista; cada um entra no `quadro` como qualquer um. */
    multidao(n, op = {}) {
      const povo = op.roupas || ['paciente', 'paciente2', 'senhora', 'atleta', 'crianca'], lista = [];
      for (let k = 0; k < n; k++) {
        const s = (op.semente || 1) * 97 + k * 13, base = ROUPAS[povo[Math.floor(hh(s, 1) * povo.length)]] || ROUPAS.paciente;
        const cores = ['#e2733a', '#5aa36a', '#2f7fd2', '#b25a8a', '#e8c547', '#7b5ac9', '#3fb0a8', '#d94f4f'];
        const o = { ...base, jacket: base.jaleco ? base.jacket : cores[Math.floor(hh(s, 2) * cores.length)], skin: ['#ffe2c2', '#f5c9a0', '#ecd0b6', '#c99067', '#8d5a3b'][Math.floor(hh(s, 3) * 5)] };
        lista.push(this.pessoa({ roupa: o, semente: 1 + Math.floor(hh(s, 4) * 7) }));
      }
      return lista;
    },
    /** Uma coisa com rosto (não é gente): `elenco.coisa({ tipo, cor, cor2, tamanho, semente, bracos })`, `tipo` um de
     *  `COISAS` (germe, bacilo, pilula, celula, gota, coracao, dente, moeda). Entra no `quadro` como uma pessoa. */
    coisa(def = {}) { const c = new Coisa(raiz, def, pessoas.length); pessoas.push(c); return c; },
    /** Muitas coisas iguais (um exército de germes, uma chuva de moedas): `n` com o tamanho e a cor variando um pouco. */
    coisas(n, def = {}) {
      const lista = [], T = COISAS[def.tipo || 'germe'] || COISAS.germe, base = def.cor || T.cor;
      for (let k = 0; k < n; k++) {
        const s = (def.semente || 1) * 53 + k * 7;
        lista.push(this.coisa({ ...def, semente: 1 + k, cor: [base, shade(base, 0.88), mix(base, '#ffffff', 0.12)][Math.floor(hh(s, 2) * 3)], tamanho: (def.tamanho || T.tamanho) * (0.85 + 0.3 * hh(s, 4)) }));
      }
      return lista;
    },
    /** Desenha o elenco neste quadro (veja os campos em referencias/kit.md). `fx`: os efeitos desenhados. */
    quadro(cam, t, lista = [], fx = []) {
      cam.updateMatrixWorld();
      const usados = new Set();
      { const ant = raiz.userData.elencoQuadro, junto = ant && ant.t === t, quem = lista.filter(it => it && it.quem && it.escala !== 0).map(it => it.quem);
        raiz.userData.elencoQuadro = { t, n: (junto ? ant.n : 0) + quem.length, quem: (junto && ant.quem ? ant.quem : []).concat(quem) }; }  // quem entrou no quadro (a conta dos planos: conferir.js)
      for (const it of lista) { if (!it || !it.quem || !it.quem.pose) continue; it.quem.pose(cam, t, it, pinturas); usados.add(it.quem); }
      for (const p of pessoas) if (!usados.has(p)) p.raiz.visible = false;
      pinturas.fechar();
      cartoes.quadro(cam, t, [], fx);
    },
    /** Onde está a mão de alguém no mundo (depois do `quadro`): para pôr um efeito ou um objeto nela. */
    /** A luz das sombras de contato dos efeitos ('dia' | 'dourado' | 'noite'). */
    luz: n => cartoes.luz(n),
    mao: (quem, lado = 'dir') => quem.mao(lado),
    cabeca: quem => quem.centroDaCabeca(),
  };
}
