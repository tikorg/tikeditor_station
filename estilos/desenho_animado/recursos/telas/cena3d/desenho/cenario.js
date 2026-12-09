/*
 * O cenário do Desenho animado: peças de montar lugares (uma sala com janela e porta, móveis de consultório, plantas,
 * quadros) com o contorno de tinta e a luz em dois tons do mundo (mundo.js). Cada peça nasce na origem, com o pé no
 * chão e a frente para +z: posicione com `.position.set(x, 0, z)` e gire com `.rotation.y`. Medidas em metros.
 * As pinturas (parede, piso, céu da janela, diploma) são desenhadas aqui em canvas, uma vez por cor.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ctex, rep, rng, planksHD, jit } from './pintura.js';
import { tinta, sombras, semTinta } from './mundo.js';

/* ---------------- pinturas ---------------- */
const mancha = (g, x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
export const pinturas = {
  /** reboco pintado: a cor com manchas largas e um pó fino (sem padrão que se repita à vista) */
  parede: (cor = '#e9eef2') => ctex('parede' + cor, 512, 512, (g, r) => {
    g.fillStyle = cor; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) mancha(g, r() * 512 + dx, r() * 512 + dy, 40 + r() * 110, r() > 0.5 ? '255,255,255' : '90,80,100', 0.05);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '70,60,80'},${0.05 + r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  }),
  /** piso vinílico em placas: rejunte fino e cada placa num tom um pouco diferente */
  placas: (cor = '#dcd6cc', n = 4) => ctex('placas' + cor + n, 1024, 1024, (g, r) => {
    const s = 1024 / n; g.fillStyle = '#9d958a'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = jit(r, cor, 0.035, 3, 0.1); g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      for (let k = 0; k < 4; k++) mancha(g, i * s + r() * s, j * s + r() * s, 30 + r() * 70, r() > 0.5 ? '255,255,255' : '80,70,60', 0.05);
    }
  }),
  /** o tabuado de madeira do kit (2048 px, 8 tábuas por volta) */
  madeira: () => planksHD(),
  /** o céu visto da janela: degradê, nuvens macias e uma fileira de copas lá embaixo */
  janela: (luz = 'dia') => ctex('janela' + luz, 512, 512, (g, r) => {
    const C = { dia: ['#7fb2ea', '#cfe6fb', '#5d9a55', '#3f7a43'], dourado: ['#c98a9a', '#ffd29a', '#7a7a48', '#4e5a36'], noite: ['#16204a', '#3a4a7c', '#1f2c3a', '#141d28'] }[luz] || ['#7fb2ea', '#cfe6fb', '#5d9a55', '#3f7a43'];
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, C[0]); gr.addColorStop(0.75, C[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) { const x = 60 + r() * 400, y = 70 + r() * 170; for (let k = 0; k < 6; k++) mancha(g, x + (k - 3) * 26, y + Math.sin(k * 1.7) * 10, 46 + r() * 20, luz === 'noite' ? '190,200,240' : '255,255,255', 0.5); }
    for (let x = -20; x < 540; x += 34 + r() * 22) { const h = 70 + r() * 60; g.fillStyle = jit(r, C[3], 0.08); g.beginPath(); g.ellipse(x, 512 - h * 0.45, 34 + r() * 14, h * 0.55, 0, 0, 7); g.fill(); g.fillStyle = jit(r, C[2], 0.08); g.beginPath(); g.ellipse(x - 6, 512 - h * 0.55, 24 + r() * 10, h * 0.4, 0, 0, 7); g.fill(); }
  }),
  /** um diploma: papel creme, título, linhas e o selo vermelho */
  diploma: () => ctex('diploma', 512, 384, (g, r) => {
    g.fillStyle = '#f6efdc'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#c3a868'; g.lineWidth = 10; g.strokeRect(18, 18, 476, 348); g.lineWidth = 3; g.strokeRect(34, 34, 444, 316);
    g.fillStyle = '#5a4a3a'; g.fillRect(150, 80, 212, 18); for (let i = 0; i < 5; i++) g.fillRect(90 + (i % 2) * 20, 140 + i * 30, 332 - (i % 2) * 40, 7);
    g.fillStyle = '#c23b3b'; g.beginPath(); g.arc(400, 300, 30, 0, 7); g.fill(); g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(400, 300, 16, 0, 7); g.fill();
  }),
  /** uma pintura de paisagem: céu, morros e o sol */
  arte: (seed = 1) => ctex('arte' + seed, 512, 384, (g) => {
    const r = rng(seed * 77 + 5);
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#f4c08a'); gr.addColorStop(1, '#f7e3c0'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#f08a4b'; g.beginPath(); g.arc(150 + r() * 220, 130, 46, 0, 7); g.fill();
    ['#6f9a7a', '#4d7a62', '#355a4a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 384); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 230 + i * 45 + Math.sin(x / 70 + i * 2 + r()) * 30); g.lineTo(512, 384); g.fill(); });
  }),
  /** um cartaz de saúde: um coração e linhas de texto */
  cartaz: (cor = '#e2453c') => ctex('cartaz' + cor, 384, 512, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 384, 512); g.fillStyle = cor; g.fillRect(0, 0, 384, 70);
    g.beginPath(); g.moveTo(192, 330); g.bezierCurveTo(60, 250, 90, 130, 192, 190); g.bezierCurveTo(294, 130, 324, 250, 192, 330); g.fill();
    g.fillStyle = '#3b4a6b'; for (let i = 0; i < 4; i++) g.fillRect(60, 370 + i * 30, 264 - (i === 3 ? 90 : 0), 10);
  }),
  /** o mostrador de um relógio de parede às `h` horas e `m` minutos */
  relogio: (h = 10, m = 10) => ctex('relogio' + h + ':' + m, 256, 256, (g) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    g.fillStyle = '#2a2a33'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, i % 3 ? 4 : 7, 0, 7); g.fill(); }
    g.strokeStyle = '#2a2a33'; g.lineCap = 'round';
    for (const [a, l, w] of [[((h % 12) + m / 60) / 12, 55, 10], [m / 60, 85, 6]]) { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a * Math.PI * 2) * l, 128 - Math.cos(a * Math.PI * 2) * l); g.stroke(); }
  }),
  /** a tela de um computador ou celular: um app claro com um cabeçalho e cartões */
  tela: (cor = '#2f7fd2') => ctex('tela' + cor, 512, 320, (g) => {
    g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, 512, 320); g.fillStyle = cor; g.fillRect(0, 0, 512, 46);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { g.fillRect(24 + i * 160, 70, 144, 100); } g.fillStyle = cor; for (let i = 0; i < 3; i++) g.fillRect(40 + i * 160, 90, 60, 12);
    g.fillStyle = '#cbd5e1'; for (let i = 0; i < 4; i++) g.fillRect(24, 196 + i * 28, 464 - (i % 2) * 120, 12);
  }),
};

/* ---------------- montagem ---------------- */
const caixa = (w, h, d, mat, x = 0, y = 0, z = 0, raio = 0) => {
  const geo = raio > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(raio, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y + h / 2, z); return m;
};
const cilindro = (r0, r1, h, mat, x = 0, y = 0, z = 0, lados = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, lados), mat); m.position.set(x, y + h / 2, z); return m; };
const grupo = (...filhos) => { const g = new THREE.Group(); filhos.flat().forEach(f => f && g.add(f)); return g; };
/** UV pelo lugar no mundo (1 volta da pintura a cada `m` metros): peças vizinhas de uma parede emendam sem costura */
const uvDoMundo = (mesh, m = 2.5) => {
  const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = mesh.position, k = 1 / m;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + o.x, y = p.getY(i) + o.y, z = p.getZ(i) + o.z, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, x * k, z * k); else if (ax >= az) uv.setXY(i, z * k, y * k); else uv.setXY(i, x * k, y * k);
  }
  uv.needsUpdate = true; return mesh;
};
const pintado = (tex, w, h) => { const t = rep(tex, w, h); t.needsUpdate = true; return t; };

export const cenario = {
  /**
   * A sala: chão, três paredes (fundo, esquerda, direita; a frente fica aberta para a câmera) e rodapé.
   * op: largura (6), fundo (5), altura (2,8), parede (a cor), piso: 'madeira' | 'placas' | a cor, corPiso, teto (false = sem),
   *     janela: { x, largura, altura, peitoril, luz } (na parede do fundo; false = sem), porta: { lado: 'esquerda' | 'direita', z, cor } (false = sem).
   * A sala recebe sombra mas não projeta (a luz entra pela frente aberta).
   */
  sala(op = {}) {
    const W = op.largura || 6, D = op.fundo || 5, H = op.altura || 2.8, e = 0.14;
    const parede = tinta('#ffffff', { mapa: pinturas.parede(op.parede || '#e9eef2') }), lateral = parede;
    const pisoTex = op.piso === 'placas' ? pintado(pinturas.placas(op.corPiso || '#dcd6cc'), (W + 4) / 2.4, (D + 6) / 2.4)
      : op.piso && op.piso !== 'madeira' ? null : pintado(pinturas.madeira(), (W + 4) / 1.8, (D + 6) / 1.8);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(W + 4, D + 6), tinta(pisoTex ? '#ffffff' : op.piso, { mapa: pisoTex }));
    chao.rotation.x = -Math.PI / 2; chao.position.set(0, 0, 1); chao.receiveShadow = true;
    const g = grupo(chao);
    const paredes = [];
    const muro = (...a) => { const m = caixa(...a); paredes.push(m); return m; };
    // a parede do fundo, com o vão da janela
    const zf = -D / 2 - e / 2, j = op.janela === false ? null : { x: -0.6, largura: 1.6, altura: 1.25, peitoril: 0.95, luz: 'dia', ...(op.janela || {}) };
    // a parede do fundo é UMA peça (o vão da janela recortado nela): peças encostadas davam riscos de tinta nas emendas
    const v2 = pts => pts.map(([x, y]) => new THREE.Vector2(x, y));
    const forma = new THREE.Shape(v2([[-W / 2 - e, 0], [W / 2 + e, 0], [W / 2 + e, H], [-W / 2 - e, H]]));
    if (j) forma.holes.push(new THREE.Path(v2([[j.x - j.largura / 2, j.peitoril], [j.x - j.largura / 2, j.peitoril + j.altura], [j.x + j.largura / 2, j.peitoril + j.altura], [j.x + j.largura / 2, j.peitoril]])));
    const fundo = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: e, bevelEnabled: false }).translate(0, 0, -e / 2), parede);
    fundo.position.set(0, 0, zf); paredes.push(fundo); g.add(fundo);
    if (j) {
      const x0 = j.x - j.largura / 2, x1 = j.x + j.largura / 2, y0 = j.peitoril, y1 = j.peitoril + j.altura;
      const branco = tinta('#f7f7f4'), f = 0.07;
      // o batente sai 15 cm da parede: um degrau de 2 a 5 cm fica no limiar do contorno (o salto de profundidade de
      // 1 a 3 % da distância) e a linha da borda piscava em tracejado com a câmera andando
      g.add(caixa(j.largura + 2 * f, f, e + 0.36, branco, j.x, y0 - f, zf + 0.03), caixa(j.largura + 2 * f, f, e + 0.3, branco, j.x, y1, zf),
        caixa(f, j.altura, e + 0.3, branco, x0 - f / 2, y0, zf), caixa(f, j.altura, e + 0.3, branco, x1 + f / 2, y0, zf),
        caixa(0.04, j.altura, 0.05, branco, j.x, y0, zf), caixa(j.largura, 0.04, 0.05, branco, j.x, y0 + j.altura * 0.55, zf));
      const ceu = new THREE.Mesh(new THREE.PlaneGeometry(j.largura * 1.7, j.altura * 1.6), new THREE.MeshBasicMaterial({ map: pinturas.janela(j.luz), fog: false }));
      ceu.position.set(j.x, y0 + j.altura / 2, zf - 0.6); semTinta(ceu); g.add(ceu);
    }
    const xl = -W / 2 - e / 2, xr = W / 2 + e / 2;
    g.add(muro(e, H, D + 1, lateral, xl, 0, 0.5), muro(e, H, D + 1, lateral, xr, 0, 0.5));
    paredes.forEach(m => uvDoMundo(m));
    if (op.teto !== false) { const teto = new THREE.Mesh(new THREE.PlaneGeometry(W + 2 * e, D + 1), tinta(op.corTeto || '#f2f1ec')); teto.rotation.x = Math.PI / 2; teto.position.set(0, H, 0.5); g.add(teto); }
    const rodape = tinta(op.rodape || '#f4f4f1');
    g.add(caixa(W, 0.1, 0.03, rodape, 0, 0, -D / 2 + 0.015), caixa(0.03, 0.1, D + 1, rodape, -W / 2 + 0.015, 0, 0.5), caixa(0.03, 0.1, D + 1, rodape, W / 2 - 0.015, 0, 0.5));
    if (op.porta !== false) {
      const p = { lado: 'esquerda', z: 1.2, cor: '#b9865a', ...(op.porta || {}) }, s = p.lado === 'direita' ? 1 : -1, x = s * (W / 2 - 0.03);
      const porta = grupo(caixa(0.06, 2.1, 0.92, tinta(p.cor), 0, 0, 0), caixa(0.08, 2.18, 0.06, tinta('#f4f4f1'), 0, 0, -0.49), caixa(0.08, 2.18, 0.06, tinta('#f4f4f1'), 0, 0, 0.49),
        caixa(0.08, 0.06, 1.04, tinta('#f4f4f1'), 0, 2.12, 0), cilindro(0.025, 0.025, 0.05, tinta('#c9ced6'), -s * 0.06, 1.0, 0.34, 12));
      porta.children[4].rotation.z = Math.PI / 2;
      porta.position.set(x, 0, p.z); g.add(porta);
    }
    sombras(g, false, true);
    g.userData.sala = { largura: W, fundo: D, altura: H };
    return g;
  },
  /** A mesa de trabalho: tampo de madeira, corpo claro com gaveteiro; `computador: true` põe o monitor e o teclado. */
  mesa(op = {}) {
    const w = op.largura || 1.5, d = op.fundo || 0.72, h = op.altura || 0.76, tampo = tinta(op.cor || '#c99a68'), corpo = tinta(op.corpo || '#f1f3f5');
    const g = grupo(caixa(w, 0.05, d, tampo, 0, h - 0.05, 0, 0.012), caixa(0.05, h - 0.05, d - 0.04, corpo, -w / 2 + 0.06, 0, 0), caixa(0.42, h - 0.05, d - 0.04, corpo, w / 2 - 0.23, 0, 0),
      caixa(w - 0.2, 0.42, 0.02, corpo, 0, h - 0.5, -d / 2 + 0.04));
    for (let i = 0; i < 3; i++) g.add(caixa(0.36, 0.2, 0.012, tinta('#e4e8ec'), w / 2 - 0.23, 0.06 + i * 0.23, d / 2 - 0.015), caixa(0.12, 0.018, 0.02, tinta('#9aa1ab'), w / 2 - 0.23, 0.2 + i * 0.23, d / 2 + 0.002));
    if (op.computador) {
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.31), new THREE.MeshBasicMaterial({ map: pinturas.tela(op.corDaTela) }));
      tela.position.set(-0.1, h + 0.33, -0.12 + 0.016); semTinta(tela);
      g.add(caixa(0.58, 0.36, 0.03, tinta('#2a2d34'), -0.1, h + 0.15, -0.12, 0.01), tela, caixa(0.05, 0.14, 0.05, tinta('#2a2d34'), -0.1, h, -0.13), caixa(0.22, 0.012, 0.16, tinta('#2a2d34'), -0.1, h, -0.13),
        caixa(0.42, 0.018, 0.14, tinta('#e8ebef'), -0.1, h, 0.12, 0.006), caixa(0.07, 0.02, 0.1, tinta('#e8ebef'), 0.22, h, 0.12, 0.01));
    }
    if (op.papeis !== false) g.add(caixa(0.22, 0.012, 0.3, tinta('#fbfaf5'), w / 2 - 0.3, h, 0.06), caixa(0.07, 0.1, 0.07, tinta('#3f7fd2'), -w / 2 + 0.2, h, -0.15, 0.01));
    return sombras(g);
  },
  /** Uma cadeira simples (a do paciente): assento e encosto estofados, pés de metal. */
  cadeira(op = {}) {
    const est = tinta(op.cor || '#4f9a94'), metal = tinta('#9aa1ab');
    const g = grupo(caixa(0.48, 0.08, 0.46, est, 0, 0.42, 0, 0.03), caixa(0.46, 0.4, 0.07, est, 0, 0.52, -0.21, 0.03));
    for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) g.add(caixa(0.035, 0.42, 0.035, metal, x, 0, z));
    return sombras(g);
  },
  /** A cadeira giratória de escritório (a de quem atende). */
  cadeiraGiratoria(op = {}) {
    const est = tinta(op.cor || '#3b4150'), metal = tinta('#8d949c');
    const g = grupo(caixa(0.5, 0.09, 0.48, est, 0, 0.46, 0, 0.035), caixa(0.46, 0.55, 0.08, est, 0, 0.6, -0.22, 0.035), cilindro(0.03, 0.03, 0.4, metal, 0, 0.06, 0));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, p = caixa(0.32, 0.035, 0.05, metal, Math.sin(a) * 0.15, 0.04, Math.cos(a) * 0.15); p.rotation.y = a + Math.PI / 2; g.add(p, cilindro(0.03, 0.03, 0.04, tinta('#2a2d34'), Math.sin(a) * 0.29, 0, Math.cos(a) * 0.29, 10)); }
    return sombras(g);
  },
  /** A maca de exame: colchão, o papel por cima, a cabeceira um pouco erguida, estrutura de metal e o degrau. */
  maca(op = {}) {
    const L = op.comprimento || 1.9, w = op.largura || 0.68, h = op.altura || 0.74, est = tinta(op.cor || '#7ab8b0'), metal = tinta('#c9ced6');
    const cab = caixa(0.6, 0.1, w, est, 0, 0, 0, 0.04); cab.position.set(-L / 2 + 0.3, h + 0.16, 0); cab.rotation.z = -0.32;
    const g = grupo(caixa(L - 0.55, 0.12, w, est, 0.27, h - 0.04, 0, 0.04), cab, caixa(L - 0.6, 0.006, w * 0.6, tinta('#ffffff'), 0.27, h + 0.08, 0),
      caixa(L - 0.1, 0.06, w - 0.08, metal, 0, h - 0.12, 0), caixa(0.4, 0.14, 0.3, tinta('#e4e8ec'), 0.2, 0, w / 2 + 0.25, 0.02));
    for (const [x, z] of [[-L / 2 + 0.1, -w / 2 + 0.08], [L / 2 - 0.1, -w / 2 + 0.08], [-L / 2 + 0.1, w / 2 - 0.08], [L / 2 - 0.1, w / 2 - 0.08]]) g.add(caixa(0.045, h - 0.12, 0.045, metal, x, 0, z));
    return sombras(g);
  },
  /** Um armário alto de portas (frascos, prontuários), com puxadores. */
  armario(op = {}) {
    const w = op.largura || 0.9, h = op.altura || 1.9, d = op.fundo || 0.45, cor = tinta(op.cor || '#eef1f3'), puxa = tinta('#8d949c');
    const g = grupo(caixa(w, h, d, cor, 0, 0, 0, 0.015), caixa(w / 2 - 0.02, h - 0.1, 0.02, tinta(op.porta || '#f8f9fa'), -w / 4, 0.05, d / 2), caixa(w / 2 - 0.02, h - 0.1, 0.02, tinta(op.porta || '#f8f9fa'), w / 4, 0.05, d / 2),
      caixa(0.02, 0.22, 0.03, puxa, -0.05, h * 0.5, d / 2 + 0.02), caixa(0.02, 0.22, 0.03, puxa, 0.05, h * 0.5, d / 2 + 0.02));
    return sombras(g);
  },
  /** Uma planta no vaso: folhas grandes de desenho (esferas achatadas em dois verdes). */
  planta(op = {}) {
    const h = op.altura || 1.1, vaso = tinta(op.vaso || '#c46a3f'), verdes = [tinta(op.cor || '#4f9a4a'), tinta('#6cb35a')], r = rng(op.semente || 3);
    const g = grupo(cilindro(0.2, 0.15, 0.36, vaso, 0, 0, 0, 18), cilindro(0.215, 0.215, 0.05, vaso, 0, 0.33, 0, 18), cilindro(0.025, 0.03, h * 0.55, tinta('#6b4a2e'), 0, 0.36, 0, 6));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + r(), y = 0.45 + (i / 9) * (h - 0.5), d = 0.08 + 0.18 * (1 - i / 9);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.17 - i * 0.008, 14, 10), verdes[i % 2]);
      f.scale.set(1.25, 0.42, 0.62); f.position.set(Math.cos(a) * d, y, Math.sin(a) * d); f.rotation.set(r() * 0.6 - 0.3, -a, 0.5 - r() * 0.3);
      g.add(f);
    }
    return sombras(g);
  },
  /** Um quadro de parede: `tipo` 'diploma' | 'arte' | 'cartaz', com moldura. Nasce virado para +z (encoste na parede). */
  quadro(op = {}) {
    const tipo = op.tipo || 'diploma', w = op.largura || (tipo === 'cartaz' ? 0.5 : 0.62), h = op.altura || (tipo === 'cartaz' ? 0.68 : 0.46);
    const tex = tipo === 'arte' ? pinturas.arte(op.semente || 1) : tipo === 'cartaz' ? pinturas.cartaz(op.cor) : pinturas.diploma();
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tinta('#ffffff', { mapa: tex })); tela.position.z = 0.026;
    const g = grupo(caixa(w + 0.07, h + 0.07, 0.025, tinta(op.moldura || '#5a4030'), 0, -h / 2 - 0.035, 0), tela);
    tela.receiveShadow = true; g.children[0].castShadow = true; g.children[0].receiveShadow = true;
    return g;
  },
  /** Um relógio de parede que marca `hora` (h, m). Nasce virado para +z. */
  relogio(op = {}) {
    const [hh, mm] = op.hora || [10, 10], r = op.raio || 0.17;
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.04, 32), tinta(op.cor || '#2a2d34')); aro.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(new THREE.CircleGeometry(r, 32), tinta('#ffffff', { mapa: pinturas.relogio(hh, mm) })); face.position.z = 0.021;
    return sombras(grupo(aro, face));
  },
};
