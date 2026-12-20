/*
 * O jeito QUADRO BRANCO do Desenho animado (tikeditor, 2026-12-20): a mesma cena desenhada de caneta num quadro branco.
 * Não é o desenho de sempre sem a cor: cada linha é um TRAÇO (tem começo e fim, passa um pouco da quina, a grossura varia,
 * a ponta é redonda), tirado da forma de cada coisa a cada quadro: a quina da caixa, a boca do copo, o contorno do que é
 * redondo. Quase nada é pintado: só o que leva a caneta de cor, em riscos. Escolhido por
 * `kit.desenho.mundo(cena, { jeito: 'quadro', acentos: ['#e8590c', '#1c6fd6'] })`; `desenha` (0 a 1, no `mundo.quadro`) = o
 * quanto já foi desenhado.
 *
 * O tremido da mão fica preso no objeto (não no tempo nem na tela): a câmera anda e a linha não ferve. O mesmo segundo dá
 * o mesmo quadro, em qualquer ordem.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { SEM_TINTA, VERT } from './acabamento.js';

const { abs, min, max, hypot, sin, cos, atan2, PI, floor, sqrt } = Math;
const LONGE = 9; // daqui para lá (m), o risco afina com a distância: senão a rua vira um borrão preto
const suave = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
export const ACENTOS = ['#f0641a', '#1f74dc'];
const PAPEL = [0.988, 0.988, 0.98], TINTA = [0.125, 0.135, 0.17], CINZA = [0.72, 0.74, 0.78];
const rgb = hex => { const c = new THREE.Color(hex); c.convertLinearToSRGB(); return [c.r, c.g, c.b]; };

/* ---------------- o ruído da mão (preso no lugar) ---------------- */
const aleat = (i, j, k) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };
function ruido(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), u = suave(x - i), v = suave(y - j), w = suave(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(aleat(i, j, k), aleat(i + 1, j, k), u), L(aleat(i, j + 1, k), aleat(i + 1, j + 1, k), u), v), L(L(aleat(i, j, k + 1), aleat(i + 1, j, k + 1), u), L(aleat(i, j + 1, k + 1), aleat(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}

/* ---------------- os traços: tudo vira uma fita na tela, numa geometria só, refeita a cada quadro ---------------- */
const TRACO_VERT = 'attribute vec4 forma; attribute vec4 cor; attribute float fase; varying vec4 vF; varying vec4 vC; varying float vFase; void main() { vF = forma; vC = cor; vFase = fase; gl_Position = vec4(position, 1.0); }';
const TRACO_FRAG = /* glsl */ `
uniform float desenha; uniform float px; varying vec4 vF; varying vec4 vC; varying float vFase;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  if (vFase > desenha) discard;
  // vF: através (px), meia largura (px), ao longo (px, a partir do começo), o que falta até o fim (px); vC.a: o lugar no objeto
  if (vF.y < 0.35) discard;
  float hw = vF.y, s = vF.z, r = vF.w, a = vF.x;
  hw *= 0.94 + 0.1 * n2(vec2(vC.a * 0.055, sign(a) * 3.0)) ;
  float ponta = max(max(hw - s, hw - r), 0.0), d = length(vec2(a, ponta));
  float k = smoothstep(hw + 0.55, hw - 0.55, d);
  if (k <= 0.004) discard;
  // a tinta: mais carregada na beira, com um fio seco de vez em quando
  float seco = smoothstep(0.62, 0.95, step(hw, 10.0 * px) * n2(vec2(vC.a * 0.012, a / (3.4 * px) + floor(vC.a * 0.0009) * 7.0)));
  float carga = 0.9 + 0.1 * smoothstep(0.35, 0.95, abs(a) / hw);
  gl_FragColor = vec4(mix(vC.rgb, vec3(0.985), 0.16 * seco + (1.0 - carga)), k);
}`;
class Tracos {
  constructor() {
    this.cap = 0; this.n = 0; this.ni = 0; this.geo = new THREE.BufferGeometry();
    this.mat = new THREE.ShaderMaterial({ vertexShader: TRACO_VERT, fragmentShader: TRACO_FRAG, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, uniforms: { desenha: { value: 1 }, px: { value: 1 } } });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.cena = new THREE.Scene(); this.cena.add(this.mesh); this.cam = new THREE.Camera();
    this.cresce(24000);
  }
  cresce(n) {
    const de = k => (this[k] ? this[k] : null), novo = (k, t) => { const a = new Float32Array(n * t), v = de(k); if (v) a.set(v); this[k] = a; };
    novo('P', 3); novo('F', 4); novo('C', 4); novo('S', 1); const i = new Uint32Array(n * 3); if (this.I) i.set(this.I); this.I = i; this.cap = n;
    this.geo.dispose(); this.geo = new THREE.BufferGeometry(); this.mesh.geometry = this.geo;
    for (const [k, t, nome] of [['P', 3, 'position'], ['F', 4, 'forma'], ['C', 4, 'cor'], ['S', 1, 'fase']]) { const b = new THREE.BufferAttribute(this[k], t); b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(nome, b); }
    this.geo.setIndex(new THREE.BufferAttribute(this.I, 1));
  }
  comeca(cam, W, H) {
    this.n = this.ni = 0; this.W = W; this.H = H; this.px = H / 1920; this.V = cam.matrixWorldInverse.elements; this.e = cam.projectionMatrix.elements; this.perto = cam.near;
    this.mat.uniforms.px.value = this.px; this.ordem = 0;
  }
  /** Pontos (x, y, z) no espaço de `M` para pontos de tela: [x px, y px, profundidade até a câmera (m)]. */
  naTela(M, x, y, z, out) {
    const m = M.elements, v = this.V, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
    const a = v[0] * X + v[4] * Y + v[8] * Z + v[12], b = v[1] * X + v[5] * Y + v[9] * Z + v[13], c = -(v[2] * X + v[6] * Y + v[10] * Z + v[14]);
    out[0] = ((a * this.e[0]) / c * 0.5 + 0.5) * this.W; out[1] = ((b * this.e[5]) / c * 0.5 + 0.5) * this.H; out[2] = c; return out;
  }
  ndcZ(c) { return (this.e[10] * -c + this.e[14]) / c; }
  /**
   * Um traço: `pts` (lista plana x, y, z no espaço de `M`). op: larg (px num quadro de 1920 de altura, ou metros com
   * `emMetros`), cor [r, g, b], folga (metros à frente da superfície), max (px, o teto de `emMetros`), treme (px), semente,
   * passa (px além de cada ponta), afina (0..1 nas pontas), fase [de, ate] (quando ele é desenhado).
   */
  traco(pts, M, op) {
    const n = pts.length / 3; if (n < 2) return;
    const px = this.px, X = [], Y = [], D = [], A = [], Q = op.peso ? [] : null, t = [0, 0, 0], s0 = op.semente || 0, tr = (op.treme == null ? 2 : op.treme) * px, e = M.elements, escM = hypot(e[0], e[1], e[2]);
    let ok = false;
    for (let i = 0; i < n; i++) {
      const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2]; this.naTela(M, x, y, z, t);
      if (t[2] < this.perto * 1.5) { if (X.length > 1) this.fita(X, Y, D, A, op, Q); if (Q) Q.length = 0; X.length = Y.length = D.length = A.length = 0; continue; }
      const f = 7.5 * escM, tl = tr * min(1, LONGE / t[2]), qx = x * f + s0 * 3.1, qy = y * f + s0 * 1.7, qz = z * f - s0 * 2.3;
      X.push(t[0] + tl * (ruido(qx, qy, qz) + 0.3 * ruido(qx * 3.1, qy * 3.1, qz * 3.1))); Y.push(t[1] + tl * (ruido(qx + 31.4, qy - 17, qz) + 0.3 * ruido(qx * 3.1 - 9, qy * 3.1 + 5, qz * 3.1)));
      if (Q) Q.push(op.peso[i]); D.push(t[2]); const j = A.length; A.push(j ? A[j - 1] + hypot(x - pts[i * 3 - 3], y - pts[i * 3 - 2], z - pts[i * 3 - 1]) * escM : 0);
      ok = ok || (t[0] > -40 && t[0] < this.W + 40 && t[1] > -40 && t[1] < this.H + 40);
    }
    if (ok && X.length > 1) this.fita(X, Y, D, A, op, Q);
  }
  fita(X, Y, D, A, op, Q = null) {
    const n = X.length, px = this.px, passa = (op.passa || 0) * px;
    // passa um pouco da quina, como a mão faz, e a ponta redonda leva meia largura a mais de fita
    const meia = (op.emMetros ? min((op.larg * this.e[5] * 0.5 * this.H) / D[0], (op.max || 1e4) * px) : op.larg * px) * 0.5, sobra = passa + meia;
    for (const [i, j] of [[0, 1], [n - 1, n - 2]]) { const dx = X[i] - X[j], dy = Y[i] - Y[j], L = hypot(dx, dy) || 1; X[i] += (dx / L) * sobra; Y[i] += (dy / L) * sobra; }
    const S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + hypot(X[i] - X[i - 1], Y[i] - Y[i - 1])); const tot = S[n - 1]; if (tot < 1.5) return;
    // um pedacinho solto afina até sumir, em vez de piscar
    const some = op.some ? suave((tot / px - 16) / 44) : 1; if (some < 0.12) return;
    while (this.n + n * 2 > this.cap || this.ni + n * 6 > this.I.length) this.cresce(this.cap * 2);
    const { P, F, C, I } = this, s0 = op.semente || 0, base = this.n, afina = op.afina || 0, pt = [op.larg * px], [f0, f1] = op.fase || [0, 0];
    for (let i = 0; i < n; i++) {
      const a = max(0, i - 1), b = min(n - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const larg = op.emMetros ? min((op.larg * this.e[5] * 0.5 * this.H) / D[i], (op.max || 1e4) * px) : pt[0] * min(1, LONGE / D[i]), u = S[i] / tot, borda = min(S[i], tot - S[i]) / (34 * px);
      const q0 = Q ? Q[i] : 1, hw = q0 < 0.12 ? -1 : max(0.6, larg * 0.5 * q0 * some * (1 + 0.16 * ruido(A[i] * 16 + s0, s0 * 1.3, 4.2)) * (1 - afina * (1 - suave(borda)))), h1 = max(hw, 0) + 1.2, dz = max(this.perto, D[i] - (op.folga == null ? 0.01 : op.folga)), z = this.ndcZ(dz);
      const fase = f0 + (f1 - f0) * u;
      for (const s of [1, -1]) {
        const q = this.n++; P[q * 3] = ((X[i] + nx * h1 * s) / this.W) * 2 - 1; P[q * 3 + 1] = ((Y[i] + ny * h1 * s) / this.H) * 2 - 1; P[q * 3 + 2] = z;
        // a ponta redonda precisa de meia largura a mais de fita
        F[q * 4] = h1 * s; F[q * 4 + 1] = hw; F[q * 4 + 2] = S[i]; F[q * 4 + 3] = tot - S[i]; C[q * 4] = op.cor[0]; C[q * 4 + 1] = op.cor[1]; C[q * 4 + 2] = op.cor[2]; C[q * 4 + 3] = A[i] * 620 + s0 * 97; this.S[q] = fase;
      }
      if (i < n - 1) { const q = base + i * 2; I[this.ni++] = q; I[this.ni++] = q + 1; I[this.ni++] = q + 2; I[this.ni++] = q + 2; I[this.ni++] = q + 1; I[this.ni++] = q + 3; }
    }
  }
  /** Uma forma pintada (a boca aberta, os dentes): a faixa entre a beira de cima (a primeira metade dos pontos) e a de baixo
   *  (a outra metade, na volta). */
  cheio(pts, M, op) {
    const n = pts.length / 3, t = [0, 0, 0], base = this.n; if (n < 4) return; while (this.n + n > this.cap || this.ni + n * 3 > this.I.length) this.cresce(this.cap * 2);
    for (let i = 0; i < n; i++) {
      this.naTela(M, pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], t); if (t[2] < this.perto * 1.5) { this.n = base; return; }
      const q = this.n++; this.P[q * 3] = (t[0] / this.W) * 2 - 1; this.P[q * 3 + 1] = (t[1] / this.H) * 2 - 1; this.P[q * 3 + 2] = this.ndcZ(t[2] - (op.folga || 0.004));
      this.F.set([0, 60, 1e4, 1e4], q * 4); this.C.set([...op.cor, 0], q * 4); this.S[q] = op.fase ? op.fase[1] : 0;
    }
    for (let i = 0; i < (n >> 1) - 1; i++) { const a = base + i, b = a + 1, c = base + n - 1 - i, d = c - 1; for (const k of [a, b, c, b, d, c]) this.I[this.ni++] = k; }
  }
  desenhar(renderer, desenha) {
    this.mat.uniforms.desenha.value = desenha; for (const k of ['position', 'forma', 'cor', 'fase']) { const b = this.geo.attributes[k]; b.clearUpdateRanges(); b.addUpdateRange(0, this.n * b.itemSize); b.needsUpdate = true; }
    this.geo.index.needsUpdate = true; this.geo.setDrawRange(0, this.ni); renderer.render(this.cena, this.cam);
  }
}

/* ---------------- de onde saem as linhas de cada forma ---------------- */
/** As quinas vivas de uma geometria (a boca do vaso, a borda de um prato): correntes de pontos com as duas faces de cada. */
const quinas = new WeakMap();
function quinasDe(geo) {
  let q = quinas.get(geo); if (q) return q; q = [];
  const p = geo.attributes.position, ix = geo.index, nT = (ix ? ix.count : p.count) / 3; quinas.set(geo, q);
  if (nT > 2600 || geo.userData.lisa) return q;
  const id = new Map(), pos = [], de = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join(); let v = id.get(k); if (v == null) { v = pos.length; id.set(k, v); pos.push([p.getX(i), p.getY(i), p.getZ(i)]); } return v; };
  const ar = new Map();
  for (let t = 0; t < nT; t++) {
    const v = [0, 1, 2].map(k => de(ix ? ix.getX(t * 3 + k) : t * 3 + k)); if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    const [a, b, c] = v.map(k => pos[k]), n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], L = hypot(...n) || 1;
    for (let k = 0; k < 3; k++) { const i = v[k], j = v[(k + 1) % 3], ch = i < j ? i * 1e6 + j : j * 1e6 + i; if (!ar.has(ch)) ar.set(ch, []); ar.get(ch).push(n.map(x => x / L)); }
  }
  const viz = new Map(), bota = (a, b, ns) => { if (!viz.has(a)) viz.set(a, []); viz.get(a).push([b, ns]); };
  for (const [ch, ns] of ar) { if (ns.length === 2 && ns[0][0] * ns[1][0] + ns[0][1] * ns[1][1] + ns[0][2] * ns[1][2] > 0.79) continue; const a = floor(ch / 1e6), b = ch % 1e6; bota(a, b, ns); bota(b, a, ns); }
  const feito = new Set(), anda = (a, b, ns) => { const pts = [a, b], faces = [ns]; feito.add(min(a, b) * 1e6 + max(a, b)); for (;;) { const u = pts[pts.length - 1], vs = viz.get(u); if (vs.length !== 2) break; const prox = vs.find(([w]) => !feito.has(min(u, w) * 1e6 + max(u, w))); if (!prox) break; feito.add(min(u, prox[0]) * 1e6 + max(u, prox[0])); pts.push(prox[0]); faces.push(prox[1]); } q.push({ pts: pts.map(k => pos[k]), faces }); };
  const fila = [...viz.entries()]; for (const passo of [1, 0]) for (const [a, vs] of fila) if (!passo || vs.length !== 2) for (const [b, ns] of vs) if (!feito.has(min(a, b) * 1e6 + max(a, b))) anda(a, b, ns);
  return q;
}
/** A boca de um tubo (a ponta), como quina (com a virada da superfície em cada pedaço). */
function bocas(geo) {
  const n = geo.userData.cano.length / 4, p = geo.attributes.position, m = geo.attributes.normal, l = p.count / n, de = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
  return [n - 2].map(k => { const pts = [], faces = []; for (let j = 0; j < l; j++) { pts.push(de(p, k * l + j)); if (j) faces.push([de(m, k * l + j)]); } return { pts, faces }; });
}
/** O contorno do que é redondo, visto de `c` (a câmera no espaço da forma): onde a superfície vira de costas. */
let G = new Float32Array(4096);
/* as peças prontas (.glb) guardam os números comprimidos (inteiros de até 32767): lidos crus, o risco saía 32 mil vezes maior */
const abertas = new WeakMap();
function numeros(at) {
  if (!at.normalized && !at.isInterleavedBufferAttribute) return at.array;
  let a = abertas.get(at); if (!a) { a = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { a[i * 3] = at.getX(i); a[i * 3 + 1] = at.getY(i); a[i * 3 + 2] = at.getZ(i); } abertas.set(at, a); } return a;
}
function contorno(geo, c) {
  const p = numeros(geo.attributes.position), n = numeros(geo.attributes.normal), q = p.length / 3, ix = geo.index ? geo.index.array : null, nI = ix ? (geo.drawRange.count < Infinity ? min(geo.drawRange.count, ix.length) : ix.length) : q;
  if (G.length < q) G = new Float32Array(q * 2);
  for (let i = 0, j = 0; i < q; i++, j += 3) G[i] = n[j] * (c.x - p[j]) + n[j + 1] * (c.y - p[j + 1]) + n[j + 2] * (c.z - p[j + 2]) || 1e-9;
  // o peso: o quanto a superfície vira ali (um braço apontado para a lente tem o lado inteiro de raspão: aquilo não é contorno)
  const vira = (a, b) => { const d = hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); return d > 1e-7 ? abs(G[a] - G[b]) / d : 0; };
  const pid = new Map(), P = [], viz = [], ponto = (a, b) => { const k = a < b ? a * 2097152 + b : b * 2097152 + a; let v = pid.get(k); if (v == null) { const t = G[a] / (G[a] - G[b]); v = P.length; P.push([p[a * 3] + (p[b * 3] - p[a * 3]) * t, p[a * 3 + 1] + (p[b * 3 + 1] - p[a * 3 + 1]) * t, p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * t, 0]); viz.push([]); pid.set(k, v); } return v; };
  for (let t = 0; t < nI; t += 3) {
    const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, d = ix ? ix[t + 2] : t + 2, sa = G[a] > 0, sb = G[b] > 0, sd = G[d] > 0; if (sa === sb && sb === sd) continue;
    let u, v; if (sa !== sb && sa !== sd) { u = ponto(a, b); v = ponto(a, d); } else if (sb !== sa && sb !== sd) { u = ponto(b, a); v = ponto(b, d); } else { u = ponto(d, a); v = ponto(d, b); }
    if (u !== v) { viz[u].push(v); viz[v].push(u); const k = max(vira(a, b), vira(b, d), vira(a, d)) / hypot(c.x - p[a * 3], c.y - p[a * 3 + 1], c.z - p[a * 3 + 2]); P[u][3] = max(P[u][3], k); P[v][3] = max(P[v][3], k); }
  }
  const visto = new Uint8Array(P.length), out = [], anda = i => { const l = [i]; visto[i] = 1; let a = i; for (;;) { let pr = -1; for (const v of viz[a]) if (!visto[v]) { pr = v; break; } if (pr < 0) break; visto[pr] = 1; l.push(pr); a = pr; } return l; };
  for (let i = 0; i < P.length; i++) if (!visto[i] && viz[i].length === 1) out.push({ pts: anda(i).map(k => P[k]), fecha: false });
  for (let i = 0; i < P.length; i++) if (!visto[i]) { const l = anda(i); if (l.length > 4) out.push({ pts: l.map(k => P[k]), fecha: viz[l[l.length - 1]].includes(i) }); }
  return out;
}
/** Uma corrente crua: alisada e com os pontos a cada `passo` metros (do espaço dela). */
function alisar(pts, fecha, passo, voltas = 3) {
  let a = pts; const n = a.length;
  for (let v = 0; v < voltas; v++) { const b = new Array(n); for (let i = 0; i < n; i++) { const p = fecha ? a[(i + n - 1) % n] : a[max(0, i - 1)], q = fecha ? a[(i + 1) % n] : a[min(n - 1, i + 1)], c = a[i]; b[i] = !fecha && (i === 0 || i === n - 1) ? c : [0, 1, 2, 3].map(k => (p[k] + 2 * c[k] + q[k]) / 4); } a = b; }
  if (fecha) a = [...a, a[0], a[1 % n]];
  const out = [a[0]]; let falta = passo;
  for (let i = 1; i < a.length; i++) { let p = a[i - 1]; const q = a[i]; let d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); while (d >= falta) { const t = falta / d; p = [0, 1, 2, 3].map(k => p[k] + (q[k] - p[k]) * t); out.push(p); d -= falta; falta = passo; } falta -= d; }
  out.push(a[a.length - 1]); return out;
}
/** Mais pontos no meio (curva por todos eles). */
function curva(l, k) {
  if (k < 2 || l.length < 3) return l; const out = [];
  for (let i = 0; i < l.length - 1; i++) { const a = l[max(0, i - 1)], b = l[i], c = l[i + 1], d = l[min(l.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2, 3].map(n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3))); } }
  out.push(l[l.length - 1]); return out;
}
const plano = pts => { const a = new Float32Array(pts.length * 3); pts.forEach((p, i) => { a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; }); return a; };
const reta = (a, b, n) => { const l = []; for (let i = 0; i <= n; i++) l.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n]); return plano(l); };

/* ---------------- o preenchimento: papel, risco de cor, cabelo, ou a pintura passada a caneta ---------------- */
const CHEIO_VERT = 'uniform mat4 base; varying vec3 vP; varying vec2 vUv; varying vec3 vO; void main() { vO = position; vec4 w = modelMatrix * vec4(position, 1.0); vP = (base * vec4(position, 1.0)).xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }';
const CHEIO_FRAG = /* glsl */ `
uniform vec3 papel; uniform vec3 cor; uniform vec3 tinta; uniform vec3 cor2; uniform float desenha; uniform float px; uniform float forca; uniform sampler2D mapa; uniform float ppm; varying vec3 vP; varying vec2 vUv; varying vec3 vO;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
/* riscos paralelos ao longo de v. A ponta da caneta tem sempre a mesma grossura na tela (alvo, em px, vezes cheio); o que o
   zoom muda (ppm: px por metro na peça) é quantos riscos cabem: entre dois nasce um novo, que engrossa aos poucos. Cada risco
   fica no lugar dele e guarda o tremido dele em qualquer zoom: sem isso, a câmera andando trocava o desenho todo de uma vez. */
float riscos(float u, float v, float cheio, float base, float alvo) {
  float g = fwidth(u), q = alvo * px / ppm, nivel = log2(q / base), n = floor(nivel), f = nivel - n, P = 2.0 * base * exp2(n), r = 0.0;
  for (int k = 0; k < 2; k++) {
    float meio = k == 1 ? 0.5 : 0.0, c = (floor(u / P - meio + 0.5) + meio) * P, larg = cheio * q * (k == 1 ? 1.0 - f : 1.0);
    float t = h2(vec2(floor(c / base * 16.0 + 0.5), 3.0)), d = abs(u - c + 0.13 * q * (n2(vec2(v * 7.0 + t * 30.0, t * 91.0)) - 0.5));
    float w = larg * (0.82 + 0.3 * n2(vec2(v * 14.0 + t * 9.0, t * 57.0))) * 0.5;
    r = max(r, smoothstep(w + g * 0.6, w - g * 0.6, d) * smoothstep(0.0, 0.06, larg / q));
  }
  return r;
}
void main() {
  vec3 c = papel; float a = 1.0;
  #if MODO == 1
    float u = vP.x * 0.62 + vP.y * 0.95 + vP.z * 0.42, v = vP.y * 0.6 - vP.x * 0.9 + vP.z * 0.3;
    float r = riscos(u, v, 0.4, 0.011, 46.0) * step(clamp((v + 0.7) / 1.4, 0.0, 1.0), smoothstep(0.55, 1.0, desenha) * 1.02);
    c = mix(papel, mix(cor, papel, 0.04 + 0.12 * n2(vec2(v * 40.0, u * 200.0))), r);
  #elif MODO == 2
    float ang = atan(vP.x, vP.z + 0.03), raio = length(vec2(vP.x, vP.z + 0.03));
    float r2 = riscos(ang * 0.16 + vP.y * 0.05, vP.y * 1.4, forca, 0.0105, 44.0) * smoothstep(0.04, 0.075, raio) * smoothstep(0.93, 0.965, length((vO - vec3(0.0, 0.045, -0.014)) / vec3(0.21, 0.2, 0.208))); // o corte do cabelo, por baixo, fica sem risco
    r2 *= step((0.3 - vP.y) / 0.55 + 0.25 * n2(vec2(ang * 11.0, 2.0)), smoothstep(0.3, 0.6, desenha) * 1.3);
    c = mix(papel, tinta, r2 * 0.94);
  #elif MODO == 3
    vec4 t = texture2D(mapa, vUv); if (t.a < 0.5) discard; t.rgb = pow(max(t.rgb, 0.0), vec3(1.0 / 2.2)); float l = dot(t.rgb, vec3(0.3, 0.59, 0.11)), M = max(t.r, max(t.g, t.b)), s = (M - min(t.r, min(t.g, t.b))) / max(M, 0.001);
    float colorido = smoothstep(0.5, 0.62, s) * smoothstep(0.35, 0.5, M), escuro = smoothstep(0.62, 0.48, l) * (1.0 - colorido);
    float azul = step(t.r, t.b), ok = step(vUv.x * 0.8 + 0.2 * (1.0 - vUv.y), smoothstep(0.5, 0.85, desenha) * 1.02);
    c = mix(c, mix(cor, cor2, azul), colorido * ok * (0.55 + 0.45 * riscos((vUv.x + vUv.y) * 0.3, vUv.x, 0.88, 0.011, 34.0))); c = mix(c, tinta, escuro * ok);
  #elif MODO == 4
    vec4 t4 = texture2D(mapa, vUv); c = pow(max(t4.rgb, 0.0), vec3(1.0 / 2.2)); a = t4.a * step(vUv.x * 0.8 + 0.2 * (1.0 - vUv.y), smoothstep(0.6, 0.95, desenha) * 1.02);
  #endif
  gl_FragColor = vec4(c, a);
}`;
const comum = { papel: { value: new THREE.Vector3(...PAPEL) }, tinta: { value: new THREE.Vector3(...TINTA) }, desenha: { value: 1 }, px: { value: 1 } };
const cheios = new Map();
function cheio(modo, cor = '#000', cor2 = '#000', mapa = null, lados = false, forca = 0.5, perto = false) {
  const k = [modo, cor, cor2, mapa ? mapa.uuid : '', lados, forca, perto].join('|'); let m = cheios.get(k); if (m) return m;
  m = new THREE.ShaderMaterial({ vertexShader: CHEIO_VERT, fragmentShader: CHEIO_FRAG, defines: { MODO: modo }, side: lados ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: perto ? -40 : 3, transparent: modo === 4, depthWrite: modo !== 4,
    uniforms: { ...comum, cor: { value: new THREE.Vector3(...rgb(cor)) }, cor2: { value: new THREE.Vector3(...rgb(cor2)) }, mapa: { value: mapa }, forca: { value: forca }, ppm: { value: 300 }, base: { value: new THREE.Matrix4() } } });
  m.userData.papel = true; cheios.set(k, m); return m;
}

const NADA = new THREE.MeshBasicMaterial({ visible: false });
/* antes de pintar uma peça: quantos pixels tem um metro nela, e em que espaço correm os riscos (a manga usa o do corpo: a
   manga encostada na roupa tem o mesmo risco) */
const _b = new THREE.Matrix4(), _v = new THREE.Vector3(), _e = new THREE.Vector3();
let alturaPx = 1920;
function medida(renderer, cena, cam, geo, mat) {
  const u = mat.uniforms, b = this.userData.base; if (!u || !u.ppm) return;
  const onde = b || this; _v.setFromMatrixPosition(onde.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
  u.ppm.value = (cam.projectionMatrix.elements[5] * 0.5 * alturaPx) / max(0.2, -_v.z);
  if (b) u.base.value.multiplyMatrices(_b.copy(b.matrixWorld).invert(), this.matrixWorld); else u.base.value.makeScale(..._e.setFromMatrixScale(this.matrixWorld).toArray());
  mat.uniformsNeedUpdate = true;
}

const LOUSA_FRAG = /* glsl */ `
uniform sampler2D t; uniform float clarao; uniform vec2 asp; varying vec2 vUv;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 c = texture2D(t, vUv).rgb; vec2 q = vUv * asp;
  // o quadro: a luz da sala de leve, e o que sobrou de apagar (manchas compridas, quase nada)
  vec2 e = mat2(0.94, 0.34, -0.34, 0.94) * q; float passada = n2(e * vec2(1.3, 7.0)) * 0.6 + n2(e * vec2(3.0, 19.0)) * 0.4;
  float apagado = smoothstep(0.52, 0.86, passada) * smoothstep(0.35, 0.75, n2(q * 1.6 + 4.0));
  c *= vec3(1.0) - vec3(0.05, 0.043, 0.032) * apagado - vec3(0.05, 0.046, 0.036) * smoothstep(0.35, 1.05, length((vUv - vec2(0.42, 0.6)) * vec2(0.9, 1.0)));
  gl_FragColor = vec4(mix(c, vec3(1.0), clarao), 1.0);
}`;

/* ---------------- o acabamento ---------------- */
const _inv = new THREE.Matrix4(), _c = new THREE.Vector3(), _s = new THREE.Vector3();
const naSala = o => { for (let x = o.parent; x; x = x.parent) if (x.userData && x.userData.sala) return true; return false; };
/** O que cada peça é: como ela se preenche e que linhas ela dá. Só depende da peça e do tamanho dela agora, nunca do quadro
 *  em que foi vista primeiro: o render reparte os quadros entre abas, e a linha não pode mudar de uma para a outra. */
const fichas = new WeakMap();
const tamanho = o => { const e = o.matrixWorld.elements; return hypot(e[0], e[1], e[2]) + hypot(e[4], e[5], e[6]) + hypot(e[8], e[9], e[10]); };
/** A mão de cada peça (o tremido dela): do lugar dela entre as irmãs e do tamanho da forma. */
function sementeDe(o) { const g = o.geometry; if (g.userData.cano) return 11 + 7.3 * (o.parent ? o.parent.children.indexOf(o) : 0) % 97; if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox.getSize(_s); return ((o.parent ? o.parent.children.indexOf(o) : 0) * 7.13 + s.x * 91.7 + s.y * 53.9 + s.z * 37.1) % 97; }
function ficha(o, acentos, m) {
  const geo = o.geometry, nome = (m.map && m.map.name) || '', U = o.userData, gente = !!U.gente, sala = !gente && naSala(o), f = { m0: m, t: tamanho(o), seed: sementeDe(o), gente, linhas: null, larg: gente ? 10 : 7.8, folga: U.nuvem ? -0.12 : gente ? (U.porBaixo ? 0.001 : U.pele ? 0.007 : geo.userData.cano ? (U.peca === 'gola' ? 0.004 : 0.006) : 0.018) : 0.012 };
  if (U.nuvem) f.larg *= 1.9; // a fumaça: só o contorno do monte (o de dentro fica atrás das outras bolas)
  const lados = m.side === THREE.DoubleSide;
  if (U.quadro === 'nada') f.some = true;
  else if (U.quadro === 'acento') f.mat = cheio(1, acentos[U.lado || 0], acentos[1], null, lados);
  else if (U.quadro === 'cabelo') f.mat = cheio(2, '#000', '#000', null, lados, U.forca || 0.4);
  else if (m.map && !m.userData.pronta && !/^(parede|planks|placas|janela)/.test(nome)) f.mat = m.userData.tinta || m.isMeshBasicMaterial && !m.transparent ? cheio(3, acentos[0], acentos[1], m.map, lados) : cheio(4, '#000', '#000', m.map, true);
  else f.mat = cheio(0, '#000', '#000', null, lados, 0, U.peca === 'gola');
  if (f.some) return f;
  if (f.mat.defines.MODO === 1 || f.mat.defines.MODO === 2) o.onBeforeRender = medida;
  if (U.linhas) { f.linhas = 'dadas'; f.mat = NADA; return f; }
  if (gente || U.nuvem) { f.linhas = U.pele && geo.userData.cano ? null : 'redondo'; return f; }
  if (!geo.boundingBox) geo.computeBoundingBox();
  const T = geo.type, tam = geo.boundingBox.getSize(_s).clone(), e = o.matrixWorld.elements, d = [tam.x * hypot(e[0], e[1], e[2]), tam.y * hypot(e[4], e[5], e[6]), tam.z * hypot(e[8], e[9], e[10])], ord = [0, 1, 2].sort((a, b) => d[a] - d[b]);
  f.d = d; f.ord = ord;
  if (sala && /^(teto|parede)/.test(o.name) || T === 'PlaneGeometry' || T === 'CircleGeometry') return f;
  if (sala && d[ord[2]] > 2.5 && d[ord[0]] < 0.05) { f.linhas = 'chao'; return f; } // o rodapé: só a linha do chão
  if (d[ord[2]] < 0.07) return f; // miudeza: some na simplificação
  if (d[ord[1]] < (sala ? 0.1 : 0.056)) { f.linhas = 'vareta'; f.mat = NADA; return f; } // o pé da cadeira, o puxador: um risco só
  if (geo instanceof THREE.BoxGeometry) { f.linhas = sala || d[ord[0]] < 0.045 ? 'chapa' : 'caixa'; if (sala) f.eixo = d[ord[0]] < 0.065 && ord[0] !== 1 ? ord[0] : 2; return f; }
  if (T === 'CylinderGeometry' && d[1] < 0.05) { f.linhas = 'disco'; return f; }
  f.linhas = 'redondo'; return f;
}

export function criarAcabamentoQuadro(renderer) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, generateMipmaps: false, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const tr = new Tracos(), lousa = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: LOUSA_FRAG, depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, clarao: { value: 0 }, asp: { value: new THREE.Vector2(1, 1.78) } } });
  const quad = new FullScreenQuad(lousa), tam = new THREE.Vector2(), limpa = new THREE.Color();
  let W = 0, H = 0;
  /* a manga e a calça na tela: os discos de que elas são feitas. O contorno que cai DENTRO deles é dobra do cotovelo apontado
     para a lente, não beirada: some (senão vira um alvo de círculos). */
  function discos(c, M, ppm) { const l = [], t = [0, 0, 0], e = M.elements, s = hypot(e[0], e[1], e[2]); for (let i = 0; i < c.length; i += 4) { tr.naTela(M, c[i], c[i + 1], c[i + 2], t); l.push([t[0], t[1], t[2], (c[i + 3] * s * tr.e[5] * 0.5 * tr.H) / max(0.1, t[2]), c[i + 3] * s]); } return l; }
  function linhas(o, f, cam, fase) {
    const geo = o.geometry, M = o.matrixWorld; let op = { larg: f.larg, cor: TINTA, folga: f.folga, semente: f.seed, fase };
    if (f.linhas === 'dadas') { for (const l of o.userData.linhas) tr.traco(plano(l.p), M, { ...op, larg: l.larg, emMetros: true, cor: l.cor ? f.acentos[l.cor - 1] : TINTA, treme: 1.2 }); return; }
    const bb = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox), a = bb.min, b = bb.max;
    _c.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(_inv.copy(M).invert());
    const canto = (i, j, k) => [i ? b.x : a.x, j ? b.y : a.y, k ? b.z : a.z], n = 12;
    if (f.linhas === 'chao') { const l = f.d[0] > f.d[2] ? [[a.x, a.y, b.z], [b.x, a.y, b.z]] : [[(a.x + b.x) / 2, a.y, a.z], [(a.x + b.x) / 2, a.y, b.z]]; tr.traco(reta(l[0], l[1], 60), M, { ...op, larg: 6.4, treme: 2.6 }); return; }
    if (f.linhas === 'vareta') { const k = f.ord[2], m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], p = m.slice(), q = m.slice(); p[k] = a.getComponent(k); q[k] = b.getComponent(k); tr.traco(reta(p, q, 10), M, { ...op, larg: f.larg * 1.06, folga: 0.03 }); return; }
    if (f.linhas === 'chapa') {
      const k = f.eixo != null ? f.eixo : f.ord[0], i = (k + 1) % 3, j = (k + 2) % 3, lado = _c.getComponent(k) > (a.getComponent(k) + b.getComponent(k)) / 2 ? b : a;
      const q = [[a, a], [b, a], [b, b], [a, b]].map(([u, v]) => { const p = [0, 0, 0]; p[k] = lado.getComponent(k); p[i] = u.getComponent(i); p[j] = v.getComponent(j); return p; });
      for (let e = 0; e < 4; e++) tr.traco(reta(q[e], q[(e + 1) % 4], n), M, { ...op, semente: f.seed + e * 5.1, passa: 3 + 5 * aleat(f.seed, e, 1), fase: [fase[0] + ((fase[1] - fase[0]) * e) / 4, fase[0] + ((fase[1] - fase[0]) * (e + 1)) / 4] });
      return;
    }
    if (f.linhas === 'caixa') {
      let e = 0; const frente = [[_c.x < a.x, _c.x > b.x], [_c.y < a.y, _c.y > b.y], [_c.z < a.z, _c.z > b.z]];
      for (let k = 0; k < 3; k++) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++, e++) {
        const i = (k + 1) % 3, j = (k + 2) % 3, vis = (frente[i][u] ? 1 : 0) + (frente[j][v] ? 1 : 0); if (!vis) continue;
        const p = [0, 0, 0], q = [0, 0, 0]; p[k] = 0; q[k] = 1; p[i] = q[i] = u; p[j] = q[j] = v;
        tr.traco(reta(canto(...p), canto(...q), n), M, { ...op, larg: f.larg * (vis === 2 ? 0.82 : 1), semente: f.seed + e * 3.7, passa: 2 + 6 * aleat(f.seed, e, 2), fase: [fase[0] + ((fase[1] - fase[0]) * e) / 12, fase[0] + ((fase[1] - fase[0]) * (e + 3)) / 12] });
      }
      return;
    }
    if (f.linhas === 'disco') {
      const lado = _c.y > 0 ? b.y : a.y, r = (b.x - a.x) / 2, l = []; for (let i = 0; i <= 50; i++) { const g = 0.7 + (i / 50) * 2 * PI * 1.03; l.push([cos(g) * r, lado, sin(g) * r]); }
      tr.traco(plano(l), M, op); return;
    }
    // redondo: as quinas vivas que se veem e o contorno
    const e = M.elements, esc = (hypot(e[0], e[1], e[2]) + hypot(e[4], e[5], e[6]) + hypot(e[8], e[9], e[10])) / 3, passo = (f.gente ? 0.009 : 0.014) / esc;
    // cada corrente começa sempre pelo mesmo lado (o alto, à esquerda): é por ali que a caneta entra
    const A0 = [0, 0, 0], nota = p => { tr.naTela(M, p[0], p[1], p[2], A0); return A0[0] * 0.6 - A0[1]; };
    const vira = (pts, fecha) => { if (fecha) { let m = 0, v = 1e9; pts.forEach((p, i) => { const x = nota(p); if (x < v) { v = x; m = i; } }); pts = [...pts.slice(m), ...pts.slice(0, m)]; const q = pts.length >> 2; nota(pts[q]); const xq = A0[0]; nota(pts[pts.length - 1 - q]); return xq < A0[0] ? [pts[0], ...pts.slice(1).reverse()] : pts; } return nota(pts[0]) > nota(pts[pts.length - 1]) ? pts.slice().reverse() : pts; };
    // a manga muda de forma a cada quadro: em vez das quinas guardadas, só a boca do punho
    const aneis = geo.userData.cano && o.userData.peca === 'gola' ? bocas(geo) : null;
    for (const q of geo.userData.cano ? aneis || [] : quinasDe(geo)) {
      let l = []; const solta = () => { let c = 0; for (let i = 1; i < l.length; i++) c += hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2]); if (l.length > 1 && !(f.gente && c * esc < 0.03)) tr.traco(plano(alisar(vira(l), false, passo, 1)), M, { ...op, some: true, afina: 0.3 }); l = []; };
      for (let i = 0; i < q.faces.length; i++) { const p = q.pts[i], v = q.faces[i].some(n2 => n2[0] * (_c.x - p[0]) + n2[1] * (_c.y - p[1]) + n2[2] * (_c.z - p[2]) > 0); if (v) { if (!l.length) l.push(p); l.push(q.pts[i + 1]); } else solta(); }
      solta();
    }
    // de longe, peça pequena leva traço mais fino; de perto, a curva ganha mais pontos (senão aparece a quina da malha)
    if (!geo.boundingSphere) geo.computeBoundingSphere(); const bs = geo.boundingSphere; tr.naTela(M, bs.center.x, bs.center.y, bs.center.z, A0);
    const ppm = (tr.e[5] * 0.5 * tr.H) / max(0.15, A0[2]), k = max(0.5, min(1, (2 * bs.radius * esc * ppm) / tr.px / 110)), mais = max(1, min(4, Math.ceil((passo * esc * ppm) / tr.px / 9)));
    const U = o.userData, [d0, d1] = f.gente ? [1.5, 1.8] : [0.3, 0.4], cano = geo.userData.cano && discos(geo.userData.cano, M, ppm);
    for (const q of contorno(geo, _c)) {
      const l = curva(alisar(vira(q.pts, q.fecha), q.fecha, passo), mais), peso = l.map(p => suave((p[3] / esc - d0) / d1));
      if (U.pulso) { // onde a mão entra no pulso não há beirada
        const K = U.pulso.geometry.userData.cano, A = U.pulso.matrixWorld.elements, s = hypot(A[0], A[1], A[2]), C = []; for (let i = 0; i < K.length; i += 4) C.push([A[0] * K[i] + A[4] * K[i + 1] + A[8] * K[i + 2] + A[12], A[1] * K[i] + A[5] * K[i + 1] + A[9] * K[i + 2] + A[13], A[2] * K[i] + A[6] * K[i + 1] + A[10] * K[i + 2] + A[14], K[i + 3] * s]);
        l.forEach((p, i) => { const x = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], z = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]; let m = 9; for (const [a, b, c, r] of C) m = min(m, hypot(x - a, y - b, z - c) / r); peso[i] *= suave((m - 1.12) / 0.2); });
      }
      if (cano) l.forEach((p, i) => { tr.naTela(M, p[0], p[1], p[2], A0); for (const [x, y, c, r, R] of cano) if (abs(A0[2] - c) < R * 1.6) { const u = suave((hypot(A0[0] - x, A0[1] - y) / r - 0.74) / 0.14); if (u < peso[i]) peso[i] = u; } });
      if (f.gente) { // um pedacinho solto de linha (menos de 3 cm) é sujeira, não traço
        let i = 0; while (i < l.length) { if (peso[i] < 0.15) { i++; continue; } let j = i, c = 0; while (j + 1 < l.length && peso[j + 1] >= 0.15) { c += hypot(l[j + 1][0] - l[j][0], l[j + 1][1] - l[j][1], l[j + 1][2] - l[j][2]); j++; } const k2 = suave((c * esc - 0.022) / 0.012); for (let x = i; x <= j; x++) peso[x] *= k2; i = j + 1; }
      }
      tr.traco(plano(l), M, { ...op, peso, some: true, afina: q.fecha ? 0 : 0.45, larg: f.larg * k * (o.userData.fino ? 0.72 : 1) });
    }
  }
  return {
    desenhar(cena, cam, op = {}) {
      renderer.getDrawingBufferSize(tam); const w = max(1, Math.round(tam.x)), h = max(1, Math.round(tam.y));
      if (w !== W || h !== H) { W = w; H = h; alturaPx = h; rt.setSize(w, h); lousa.uniforms.asp.value.set(w / h * 1.78, 1.78); }
      const acentos = (cena.userData.estudio.acentos || ACENTOS).slice(0, 2); if (acentos.length < 2) acentos.push(acentos[0]);
      const cores = acentos.map(rgb), desenha = op.desenha == null ? 1 : op.desenha; comum.desenha.value = desenha; comum.px.value = H / 1920;
      cam.updateMatrixWorld(); cena.updateMatrixWorld(true); tr.comeca(cam, W, H);
      const lista = [], gente = [], ceu = [];
      (function anda(o) {
        if (!o.visible) return; if (o.userData && o.userData.ambiente) { ceu.push(o); return; } // no quadro branco não há céu pintado
        if (o.userData.corpoQuadro) gente.push(o.userData.corpoQuadro);
        if (o.isMesh && (o.layers.mask >>> 0) !== 2147483648) {
          let f = fichas.get(o); const nova = !f || (o.material !== f.mat && !f.some);
          if (nova || abs(tamanho(o) - f.t) > f.t * 0.02) { f = ficha(o, acentos, nova ? o.material : f.m0); f.acentos = cores; fichas.set(o, f); if (f.mat) o.material = f.mat; if (f.some) o.layers.set(31); }
          if (!f.some) lista.push([o, f]);
        }
        for (const c of o.children) anda(c);
      })(cena);
      // a ordem de desenhar: um depois do outro, com sobra (cada um leva um terço do tempo)
      lista.sort((a, b) => (b[1].gente ? 1 : 0) - (a[1].gente ? 1 : 0)); // as pessoas primeiro, o lugar depois
      const N = lista.length || 1; lista.forEach(([o, f], i) => { if (f.linhas && f.linhas !== 'nada') { const q = desenha >= 1 ? [0, 0] : [(i / N) * 0.74, (i / N) * 0.74 + 0.24]; linhas(o, f, cam, q); } });
      for (const g of gente) rosto(g, cores, desenha);
      renderer.getClearColor(limpa); const alfa = renderer.getClearAlpha(), auto = renderer.autoClear;
      const bg = cena.background, fog = cena.fog; cena.background = null; cena.fog = null;
      cam.layers.enable(SEM_TINTA); renderer.shadowMap.enabled = false; for (const o of ceu) o.visible = false;
      renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 1); renderer.clear(true, true, true);
      renderer.autoClear = false; renderer.render(cena, cam); tr.desenhar(renderer, desenha); for (const o of ceu) o.visible = true;
      renderer.autoClear = auto; renderer.setClearColor(limpa, alfa); cena.background = bg; cena.fog = fog;
      lousa.uniforms.clarao.value = op.clarao || 0; renderer.setRenderTarget(null); quad.render(renderer);
    },
    dispose() { rt.dispose(); tr.geo.dispose(); tr.mat.dispose(); },
  };
  /* o rosto e o rabisco no chão de cada pessoa */
  function rosto(g, cores, desenha) {
    const C = { tinta: TINTA, papel: PAPEL, cor1: cores[0], cor2: cores[1] }, M = g.rostoF.matrixWorld, fase0 = desenha >= 1 ? [0, 0] : null, L = g.tracosDoRosto(); let q = 0;
    for (const l of L) { const a = 0.22 + (0.4 * q++) / L.length, fase = fase0 || [a, a + 0.07]; const p = plano(l.p); if (l.cheio) tr.cheio(p, M, { cor: C[l.cor], folga: l.cor === 'tinta' ? 0.003 : 0.0045, fase }); else tr.traco(p, M, { larg: l.larg, emMetros: true, max: l.max || 17, cor: C[l.cor], folga: l.cor === 'papel' ? 0.007 : 0.005, treme: 0.7, semente: g.i * 3 + 1, fase }); }
    if (g.noChao) { const l = []; for (let i = 0; i <= 34; i++) { const u = i / 34, x = -0.27 + 0.54 * u; l.push([x, 0.004, 0.03 + 0.085 * (i % 2 ? 1 : -1) * sqrt(max(0, 1 - (2 * u - 1) ** 2)) ]); } tr.traco(plano(l), g.raiz.matrixWorld, { larg: 7, cor: CINZA, folga: 0.0, treme: 1.5, semente: g.i + 5, fase: desenha >= 1 ? [0, 0] : [0.7, 1] }); }
  }
}
