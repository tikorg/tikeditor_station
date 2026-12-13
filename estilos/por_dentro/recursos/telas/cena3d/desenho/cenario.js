/*
 * O cenário do Desenho animado: peças de montar lugares (uma sala com janela e porta, móveis de consultório, plantas,
 * quadros) com o contorno de tinta e a luz em dois tons do mundo (mundo.js). Cada peça nasce na origem, com o pé no
 * chão e a frente para +z: posicione com `.position.set(x, 0, z)` e gire com `.rotation.y`. Medidas em metros.
 * As pinturas (parede, piso, céu da janela, diploma) são desenhadas aqui em canvas, uma vez por cor.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ctex, rep, rng, planksHD, jit, facadeHD, roofHD } from './pintura.js';
import { tinta, sombras, semTinta } from './mundo.js';

/* ---------------- pinturas ---------------- */
const mancha = (g, x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
/* o texto no tamanho que cabe em `largura` (começa em `tamanho` px e desce) */
const cabe = (g, texto, peso, familia, largura, tamanho) => {
  let s = tamanho; g.font = `${peso} ${s}px ${familia}`;
  while (s > 12 && g.measureText(texto).width > largura) { s -= 2; g.font = `${peso} ${s}px ${familia}`; }
  return s;
};
/* os telhados da cidade na janela (512 × 512, de trás para a frente): a torre ao longe, a fileira do fundo apagada pela
   névoa, a da frente de tijolo e reboco com telhado de ardósia, chaminés e janelas (acesas de noite) */
function telhados(g, r, luz) {
  const noite = luz === 'noite', dourado = luz === 'dourado';
  const nevoa = noite ? '#2c3760' : dourado ? '#e6b99a' : '#bcd3e6';
  const CORPOS = noite ? ['#4a3a4c', '#3d3a52', '#55404a', '#463c3c'] : dourado ? ['#c9714f', '#d99a6a', '#b8644a', '#e0b688'] : ['#c4633f', '#d98a55', '#b4553a', '#e3c79a', '#cfa07a'];
  const TELHA = noite ? '#20233a' : dourado ? '#5a4a5a' : '#4d5568', JANELA = noite ? '#ffd27a' : dourado ? '#7a5a6a' : '#3f5e7e';
  // a torre ao longe: um corpo alto e a ponta
  g.fillStyle = jit(r, nevoa, 0.12, 4, 0.2); g.fillRect(352, 150, 40, 362); g.beginPath(); g.moveTo(344, 152); g.lineTo(372, 80); g.lineTo(400, 152); g.fill();
  g.fillStyle = noite ? '#ffe7a8' : 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(372, 190, 11, 0, 7); g.fill();
  // a fileira do fundo: blocos apagados
  for (let x = -10; x < 520; x += 48 + r() * 30) { const h = 170 + r() * 70, w = 50 + r() * 34; g.fillStyle = jit(r, nevoa, 0.08, 4, 0.2); g.fillRect(x, 512 - h, w, h); g.beginPath(); g.moveTo(x - 4, 512 - h); g.lineTo(x + w / 2, 512 - h - 26); g.lineTo(x + w + 4, 512 - h); g.fill(); }
  // a fileira da frente: casas com telhado, chaminé e janelas
  for (let x = -24; x < 530;) {
    const w = 70 + r() * 46, h = 110 + r() * 80, y = 512 - h, corpo = jit(r, CORPOS[Math.floor(r() * CORPOS.length)], 0.08, 4, 0.15);
    g.fillStyle = corpo; g.fillRect(x, y, w, h);
    g.fillStyle = jit(r, TELHA, 0.08); g.beginPath(); g.moveTo(x - 6, y + 2); g.lineTo(x + w / 2, y - 30 - r() * 12); g.lineTo(x + w + 6, y + 2); g.fill();
    if (r() > 0.35) { const cx = x + w * (0.6 + r() * 0.2); g.fillStyle = jit(r, '#8a4a3a', 0.1); g.fillRect(cx, y - 40, 12, 34); g.fillStyle = '#2a2027'; g.fillRect(cx - 2, y - 42, 16, 5); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) { g.fillStyle = noite && r() > 0.55 ? JANELA : noite ? '#232236' : JANELA; g.fillRect(x + w * (0.2 + i * 0.4), y + 22 + k * 44, w * 0.2, 26); }
    g.strokeStyle = 'rgba(40,30,40,0.55)'; g.lineWidth = 2.5; g.strokeRect(x, y, w, h + 4);
    x += w + 2;
  }
}
export const pinturas = {
  /** reboco pintado: a cor com manchas largas e um pó fino (sem padrão que se repita à vista). `forca` > 1: as manchas
   *  e o pó mais fortes, para o reboco se ler de longe (no celular, a 1 forca a parede parece lisa) */
  parede: (cor = '#e9eef2', forca = 1) => ctex('parede' + cor + (forca === 1 ? '' : '|' + forca), 512, 512, (g, r) => {
    g.fillStyle = cor; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) mancha(g, r() * 512 + dx, r() * 512 + dy, 40 + r() * 110, r() > 0.5 ? '255,255,255' : '90,80,100', 0.05 * forca);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '70,60,80'},${(0.05 + r() * 0.05) * Math.min(forca, 2)})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  }),
  /** azulejo: `n` × `n` peças quadradas com o rejunte escuro, cada uma num tom um pouco diferente e com o brilho do
   *  esmalte no canto (o rejunte é o que se lê de longe) */
  azulejo: (cor = '#d8eadf', junta = '#6f8c7e', n = 4) => ctex('azulejo' + cor + junta + n, 512, 512, (g, r) => {
    const s = 512 / n, j = 5; g.fillStyle = junta; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const x = i * s + j / 2, y = k * s + j / 2, w = s - j;
      g.fillStyle = jit(r, cor, 0.03, 3, 0.12); g.fillRect(x, y, w, w);
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + w * 0.1, y + w * 0.1, w * 0.32, w * 0.06); g.fillRect(x + w * 0.1, y + w * 0.1, w * 0.06, w * 0.22);
      g.fillStyle = 'rgba(40,50,45,0.12)'; g.fillRect(x, y + w - w * 0.07, w, w * 0.07);
    }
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
  /** o céu visto da janela: degradê, nuvens macias e, lá embaixo, uma fileira de copas (`vista` 'arvores') ou os
   *  telhados da cidade (`vista` 'cidade': casas de tijolo e reboco, chaminés, uma torre ao longe; de noite, janelas acesas) */
  janela: (luz = 'dia', vista = 'arvores') => ctex('janela' + luz + (vista === 'arvores' ? '' : vista), 512, 512, (g, r) => {
    const C = { dia: ['#7fb2ea', '#cfe6fb', '#5d9a55', '#3f7a43'], dourado: ['#c98a9a', '#ffd29a', '#7a7a48', '#4e5a36'], noite: ['#16204a', '#3a4a7c', '#1f2c3a', '#141d28'] }[luz] || ['#7fb2ea', '#cfe6fb', '#5d9a55', '#3f7a43'];
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, C[0]); gr.addColorStop(0.75, C[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) { const x = 60 + r() * 400, y = 70 + r() * 170; for (let k = 0; k < 6; k++) mancha(g, x + (k - 3) * 26, y + Math.sin(k * 1.7) * 10, 46 + r() * 20, luz === 'noite' ? '190,200,240' : '255,255,255', 0.5); }
    if (vista === 'cidade') { telhados(g, r, luz); return; }
    for (let x = -20; x < 540; x += 34 + r() * 22) { const h = 70 + r() * 60; g.fillStyle = jit(r, C[3], 0.08); g.beginPath(); g.ellipse(x, 512 - h * 0.45, 34 + r() * 14, h * 0.55, 0, 0, 7); g.fill(); g.fillStyle = jit(r, C[2], 0.08); g.beginPath(); g.ellipse(x - 6, 512 - h * 0.55, 24 + r() * 10, h * 0.4, 0, 0, 7); g.fill(); }
  }),
  /** a folha de um calendário de parede: o mês no cabeçalho vermelho, o ano grande e a grade dos dias */
  calendario: (mes, ano) => ctex('calendario' + (mes || '') + '|' + ano, 384, 512, (g) => {
    g.fillStyle = '#fbf5e4'; g.fillRect(0, 0, 384, 512); g.fillStyle = '#c8363a'; g.fillRect(0, 0, 384, 150);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // sem o mês, o ano vai grande no topo vermelho e a grade dos dias desce até o fim da folha
    const topo = mes ? String(mes) : String(ano);
    cabe(g, topo, 'bold', 'Georgia, serif', 330, mes ? 96 : 110); g.fillStyle = '#ffffff'; g.fillText(topo, 192, 80);
    if (mes) { cabe(g, String(ano), 'bold', 'Georgia, serif', 330, 104); g.fillStyle = '#2a2027'; g.fillText(String(ano), 192, 226); }
    g.strokeStyle = '#a3978a'; g.lineWidth = 3; for (let i = 0; i < (mes ? 4 : 6); i++) for (let k = 0; k < 7; k++) g.strokeRect(24 + k * 48, (mes ? 300 : 186) + i * 48, 48, 48);
    g.strokeStyle = '#2a2027'; g.lineWidth = 10; g.strokeRect(5, 5, 374, 502);
  }),
  /** a folha de uma folhinha de arrancar: o número do dia grande; em cima, o mês e o ano só se vierem (nunca inventados) */
  folhinha: (dia, topo) => ctex('folhinha' + dia + '|' + (topo || ''), 384, 448, (g) => {
    g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, 384, 448); g.fillStyle = '#c8363a'; g.fillRect(0, 0, 384, 96);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (topo) { cabe(g, String(topo), 'bold', 'Georgia, serif', 330, 64); g.fillStyle = '#ffffff'; g.fillText(String(topo), 192, 50); }
    cabe(g, String(dia), 'bold', 'Georgia, serif', 330, 250); g.fillStyle = '#2a2027'; g.fillText(String(dia), 192, 272);
    g.strokeStyle = '#2a2027'; g.lineWidth = 10; g.strokeRect(5, 5, 374, 438);
  }),
  /** a teia de canto: os fios saindo do canto de cima à esquerda e a espiral, no fundo transparente */
  teia: () => ctex('teia', 512, 512, (g, r) => {
    g.clearRect(0, 0, 512, 512); g.strokeStyle = 'rgba(250,250,250,0.92)'; g.lineCap = 'round';
    const raios = 9, ang = i => (i / (raios - 1)) * (Math.PI / 2), L = i => 470 + r() * 30;
    const comp = Array.from({ length: raios }, (_, i) => L(i));
    g.lineWidth = 5; for (let i = 0; i < raios; i++) { g.beginPath(); g.moveTo(4, 4); g.lineTo(4 + comp[i] * Math.cos(ang(i)), 4 + comp[i] * Math.sin(ang(i))); g.stroke(); }
    g.lineWidth = 3.5;
    for (let k = 1; k <= 8; k++) {
      g.beginPath();
      for (let i = 0; i < raios; i++) {
        const d = Math.min(comp[i] - 10, k * 56 + (r() - 0.5) * 10), x = 4 + d * Math.cos(ang(i)), y = 4 + d * Math.sin(ang(i));
        if (i) { const dm = d - 14, am = (ang(i) + ang(i - 1)) / 2; g.quadraticCurveTo(4 + dm * Math.cos(am), 4 + dm * Math.sin(am), x, y); } else g.moveTo(x, y);
      }
      g.stroke();
    }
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
   * op: largura (6), fundo (5), altura (2,8), parede (a cor), reboco (a força das manchas da parede: 1 = de leve, 2,5 = se lê
   *     de longe), piso: 'madeira' | 'placas' | a cor, corPiso, teto (false = sem),
   *     janela: { x, largura, altura, peitoril, luz, vista: 'arvores' | 'cidade' } (na parede do fundo; false = sem),
   *     porta: { lado: 'esquerda' | 'direita', z, cor } (false = sem),
   *     azulejo: true | { altura (1,1), cor, junta, faixa } (a barra de azulejo nas três paredes, até a altura ou até o
   *     peitoril da janela, com a faixa por cima; faixa: false = sem).
   * A sala recebe sombra mas não projeta (a luz entra pela frente aberta).
   */
  sala(op = {}) {
    const W = op.largura || 6, D = op.fundo || 5, H = op.altura || 2.8, e = 0.14;
    const parede = tinta('#ffffff', { mapa: pinturas.parede(op.parede || '#e9eef2', op.reboco || 1) }), lateral = parede;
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
    fundo.position.set(0, 0, zf); fundo.name = 'parede do fundo'; paredes.push(fundo); g.add(fundo);
    if (j) {
      const x0 = j.x - j.largura / 2, x1 = j.x + j.largura / 2, y0 = j.peitoril, y1 = j.peitoril + j.altura;
      const branco = tinta('#f7f7f4'), f = 0.07;
      // o batente sai 15 cm da parede: um degrau de 2 a 5 cm fica no limiar do contorno (o salto de profundidade de
      // 1 a 3 % da distância) e a linha da borda piscava em tracejado com a câmera andando
      g.add(caixa(j.largura + 2 * f, f, e + 0.36, branco, j.x, y0 - f, zf + 0.03), caixa(j.largura + 2 * f, f, e + 0.3, branco, j.x, y1, zf),
        caixa(f, j.altura, e + 0.3, branco, x0 - f / 2, y0, zf), caixa(f, j.altura, e + 0.3, branco, x1 + f / 2, y0, zf),
        caixa(0.04, j.altura, 0.05, branco, j.x, y0, zf), caixa(j.largura, 0.04, 0.05, branco, j.x, y0 + j.altura * 0.55, zf));
      const ceu = new THREE.Mesh(new THREE.PlaneGeometry(j.largura * 1.7, j.altura * 1.6), new THREE.MeshBasicMaterial({ map: pinturas.janela(j.luz, j.vista), fog: false }));
      ceu.position.set(j.x, y0 + j.altura / 2, zf - 0.6); semTinta(ceu); g.add(ceu);
    }
    const xl = -W / 2 - e / 2, xr = W / 2 + e / 2;
    // os nomes voltam no aviso da conta da cena (a câmera colada numa parede)
    const esq = muro(e, H, D + 1, lateral, xl, 0, 0.5), dir = muro(e, H, D + 1, lateral, xr, 0, 0.5);
    esq.name = 'parede da esquerda'; dir.name = 'parede da direita'; g.add(esq, dir);
    paredes.forEach(m => uvDoMundo(m));
    if (op.azulejo) {
      // a barra de azulejo: uma pele de 1,2 cm na frente das paredes (o degrau fica abaixo do contorno) e a faixa por cima,
      // que sai 7 cm (um degrau de 2 a 5 cm fica no limiar do contorno e a linha pisca com a câmera andando)
      const a = { altura: 1.1, cor: '#d8eadf', junta: '#6f8c7e', faixa: '#3f6e5a', ...(op.azulejo === true ? {} : op.azulejo) };
      const ha = j ? Math.min(a.altura, j.peitoril - 0.08) : a.altura, fx = 0.012, mat = tinta('#ffffff', { mapa: pinturas.azulejo(a.cor, a.junta) });
      for (const m of [caixa(W, ha, fx, mat, 0, 0, -D / 2 + fx / 2), caixa(fx, ha, D + 1, mat, -W / 2 + fx / 2, 0, 0.5), caixa(fx, ha, D + 1, mat, W / 2 - fx / 2, 0, 0.5)]) g.add(uvDoMundo(m, 0.6));
      if (a.faixa) { const fm = tinta(a.faixa); g.add(caixa(W, 0.05, 0.07, fm, 0, ha, -D / 2 + 0.035), caixa(0.07, 0.05, D + 1, fm, -W / 2 + 0.035, ha, 0.5), caixa(0.07, 0.05, D + 1, fm, W / 2 - 0.035, ha, 0.5)); }
    }
    if (op.teto !== false) { const teto = new THREE.Mesh(new THREE.PlaneGeometry(W + 2 * e, D + 1), tinta(op.corTeto || '#f2f1ec')); teto.rotation.x = Math.PI / 2; teto.position.set(0, H, 0.5); teto.name = 'teto'; g.add(teto); }
    const rodape = tinta(op.rodape || '#f4f4f1');
    g.add(caixa(W, 0.1, 0.03, rodape, 0, 0, -D / 2 + 0.015), caixa(0.03, 0.1, D + 1, rodape, -W / 2 + 0.015, 0, 0.5), caixa(0.03, 0.1, D + 1, rodape, W / 2 - 0.015, 0, 0.5));
    if (op.porta !== false) {
      const p = { lado: 'esquerda', z: 1.2, cor: '#b9865a', ...(op.porta || {}) }, s = p.lado === 'direita' ? 1 : -1, x = s * (W / 2 - 0.03);
      const porta = grupo(caixa(0.06, 2.1, 0.92, tinta(p.cor), 0, 0, 0), caixa(0.08, 2.18, 0.06, tinta('#f4f4f1'), 0, 0, -0.49), caixa(0.08, 2.18, 0.06, tinta('#f4f4f1'), 0, 0, 0.49),
        caixa(0.08, 0.06, 1.04, tinta('#f4f4f1'), 0, 2.12, 0), cilindro(0.025, 0.025, 0.05, tinta('#c9ced6'), -s * 0.06, 1.0, 0.34, 12));
      porta.children[4].rotation.z = Math.PI / 2;
      porta.position.set(x, 0, p.z); porta.name = 'porta'; g.add(porta);
    }
    sombras(g, false, true);
    g.userData.sala = { largura: W, fundo: D, altura: H, janelaX: j ? j.x : 0 };
    return g;
  },
  /** A mesa de trabalho: tampo de madeira, corpo claro com gaveteiro; `computador: true` põe o monitor e o teclado.
   *  `madeira: true`: a mesa antiga, toda de madeira (o tampo com as tábuas pintadas, o corpo escuro, puxadores de latão). */
  mesa(op = {}) {
    const mad = !!op.madeira, w = op.largura || 1.5, d = op.fundo || 0.72, h = op.altura || 0.76;
    const tampo = tinta(mad ? op.cor || '#b07a50' : op.cor || '#c99a68', mad ? { mapa: planksHD() } : {}), corpo = tinta(op.corpo || (mad ? '#6b4630' : '#f1f3f5'));
    const frente = tinta(mad ? '#7d5538' : '#e4e8ec'), puxador = tinta(mad ? '#c9a24a' : '#9aa1ab');
    const tampoM = caixa(w, 0.05, d, tampo, 0, h - 0.05, 0, 0.012); if (mad) uvDoMundo(tampoM, 1.6);
    const g = grupo(tampoM, caixa(0.05, h - 0.05, d - 0.04, corpo, -w / 2 + 0.06, 0, 0), caixa(0.42, h - 0.05, d - 0.04, corpo, w / 2 - 0.23, 0, 0),
      caixa(w - 0.2, 0.42, 0.02, corpo, 0, h - 0.5, -d / 2 + 0.04));
    // a mesa de madeira tem o gaveteiro dos dois lados (a frente cheia lê como móvel, não como pés)
    if (mad) g.add(caixa(0.42, h - 0.05, d - 0.04, corpo, -w / 2 + 0.23, 0, 0));
    for (const xg of mad ? [w / 2 - 0.23, -w / 2 + 0.23] : [w / 2 - 0.23]) for (let i = 0; i < 3; i++) g.add(caixa(0.36, 0.2, 0.012, frente, xg, 0.06 + i * 0.23, d / 2 - 0.015), caixa(0.12, 0.018, 0.02, puxador, xg, 0.2 + i * 0.23, d / 2 + 0.002));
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
  /** Uma prateleira de parede cheia de vidros: a tábua escura nas mãos-francesas e, em cima, garrafas, frascos redondos e
   *  potes de tamanhos e cores diferentes. Nasce com as costas em z = 0 (encoste na parede) e a tábua em y = 0 (suba com
   *  `.position.y`). op: largura (1,6), cor (a madeira), cheia (false = vazia), cores (os vidros), semente. */
  prateleira(op = {}) {
    const w = op.largura || 1.6, fundo = 0.24, mad = tinta(op.cor || '#5c3d28'), r = rng(op.semente || 7);
    const g = grupo(caixa(w, 0.035, fundo, mad, 0, -0.035, fundo / 2));
    for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) { const m = caixa(0.03, 0.16, 0.03, mad, x, -0.19, 0.03); const b = caixa(0.03, 0.03, fundo - 0.04, mad, x, -0.06, fundo / 2); g.add(m, b); }
    if (op.cheia !== false) {
      const CORES = op.cores || ['#7a4a26', '#5b3a1e', '#3f6fb5', '#2f7a6a', '#8fd06a', '#e05a7a', '#e6f2f2', '#b5653f', '#f2c230'];
      const vidro = tinta('#e8f3f4'), tampa = tinta('#3a2f2a');
      for (let x = -w / 2 + 0.07; x < w / 2 - 0.06;) {
        const tipo = r(), cor = tinta(CORES[Math.floor(r() * CORES.length)]), z = fundo * (0.4 + r() * 0.25);
        if (tipo < 0.45) { // a garrafa: corpo, ombro, gargalo e a rolha
          const rr = 0.035 + r() * 0.02, h = 0.13 + r() * 0.1;
          g.add(cilindro(rr, rr, h, cor, x + rr, 0, z), cilindro(rr * 0.35, rr, 0.04, cor, x + rr, h, z), cilindro(rr * 0.33, rr * 0.33, 0.05, cor, x + rr, h + 0.04, z), cilindro(rr * 0.4, rr * 0.38, 0.022, tampa, x + rr, h + 0.09, z));
          x += rr * 2 + 0.02 + r() * 0.03;
        } else if (tipo < 0.75) { // o frasco redondo: a bola com o líquido e o gargalo de vidro
          const rr = 0.045 + r() * 0.025, bola = new THREE.Mesh(new THREE.SphereGeometry(rr, 16, 12), cor); bola.position.set(x + rr, rr, z);
          g.add(bola, cilindro(rr * 0.3, rr * 0.3, rr * 1.3, vidro, x + rr, rr * 1.7, z)); x += rr * 2 + 0.025;
        } else { // o pote largo de tampa
          const rr = 0.045 + r() * 0.02, h = 0.08 + r() * 0.06;
          g.add(cilindro(rr, rr, h, vidro, x + rr, 0, z), cilindro(rr * 0.92, rr * 0.92, h * 0.7, cor, x + rr, 0.004, z), cilindro(rr * 1.05, rr * 1.05, 0.022, tampa, x + rr, h, z)); x += rr * 2 + 0.02;
        }
      }
    }
    return sombras(g);
  },
  /** Um calendário de parede que mostra a data da fala (a folha de papel e o prego). Nasce virado para +z.
   *  op: ano ('1928', obrigatório), mes ('MAR', só quando a fala diz o mês; sem ele, o ano vai grande no topo); largura (0,4).
   *  Para virar a folha, troque por outro no segundo. */
  calendario(op = {}) {
    if (!op.ano) throw new Error("calendario({ ano, mes? }): o ano que a fala diz (ex.: { ano: '1928' } ou { mes: 'MAR', ano: '2019' }).");
    const w = op.largura || 0.4, h = w * 4 / 3;
    const folha = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tinta('#ffffff', { mapa: pinturas.calendario(op.mes ? String(op.mes) : '', String(op.ano)) })); folha.position.set(0, -h / 2, 0.012);
    const fundo = caixa(w + 0.02, h + 0.02, 0.01, tinta('#2a2027'), 0, -h - 0.01, 0);
    const prego = cilindro(0.012, 0.012, 0.02, tinta('#6a6a70'), 0, 0.01, 0.01, 8); prego.rotation.x = Math.PI / 2;
    folha.userData.texto = (op.mes ? op.mes + ' ' : '') + op.ano;  // a conta dos planos diz quando a folha sai cortada na borda
    const g = sombras(grupo(fundo, folha, prego), false, true); g.name = 'calendário'; return g;
  },
  /** Um prédio de cidade antiga: a fachada pintada de tijolo ou de reboco, `andares` de janelas com venezianas, a porta
   *  no térreo, a cornija e o telhado de duas águas com chaminé. Nasce com a fachada virada para +z, o pé em y = 0 e o
   *  meio em x = 0, z = 0 (a fachada em z = fundo / 2). op: largura (6), andares (3), fundo (6), tijolo (true; false =
   *  reboco na `cor`), veneziana (a cor), telhado (a cor), porta (true), semente. */
  predio(op = {}) {
    const W = op.largura || 6, N = op.andares || 3, D = op.fundo || 6, H = N * 2.8 + 0.5, r = rng(op.semente || 3);
    const VEN = ['#4f7a5a', '#3f5f8a', '#8a3f3a', '#5a4a6a', '#c98a3a', '#2f6a6a'];
    const o = { brick: op.tijolo !== false, wall: op.cor || '#e8d6b4', shutter: op.veneziana || VEN[Math.floor(r() * VEN.length)], door: op.porta !== false };
    const chave = [W, N, D, o.brick ? 'tijolo' : o.wall, o.shutter, o.door].join('|');
    const frente = tinta('#ffffff', { mapa: facadeHD('predio' + chave, W, H, o) }), lado = tinta('#ffffff', { mapa: facadeHD('predioLado' + chave, D, H, { ...o, door: false }) });
    const topo = tinta(o.brick ? '#8a4a36' : '#b9a78a');
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [lado, lado, topo, topo, frente, lado]); corpo.position.y = H / 2;
    const cornija = caixa(W + 0.3, 0.28, D + 0.3, tinta('#ece3d2'), 0, H, 0);
    const alto = D * 0.32, forma = new THREE.Shape([new THREE.Vector2(-D / 2 - 0.2, 0), new THREE.Vector2(D / 2 + 0.2, 0), new THREE.Vector2(0, alto)]);
    const telha = rep(roofHD(op.telhado || '#5a6272', true), 0.3, 0.3);
    const telhado = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: W + 0.3, bevelEnabled: false }).translate(0, 0, -(W + 0.3) / 2).rotateY(Math.PI / 2), tinta('#ffffff', { mapa: telha }));
    telhado.position.y = H + 0.28;
    const xc = (r() - 0.5) * W * 0.6, chamine = grupo(caixa(0.55, alto + 0.9, 0.55, tinta('#9a5040'), xc, H, -D * 0.12), caixa(0.7, 0.14, 0.7, tinta('#2a2027'), xc, H + alto + 0.9, -D * 0.12));
    const g = sombras(grupo(corpo, cornija, telhado, chamine)); g.name = 'prédio'; return g;
  },
  /** Um poste antigo de ferro: o pé, a coluna e a lanterna de vidro no alto (`acesa: true` de noite: o vidro brilha; a
   *  luz que ilumina a rua é uma `luz` sua, ou a da rua antiga pronta). Nasce em pé na origem. op: altura (3,4), acesa. */
  poste(op = {}) {
    const h = op.altura || 3.4, ferro = tinta('#24262c'), vidro = tinta(op.acesa ? '#ffd98a' : '#eef2ee', op.acesa ? { brilho: 1.6 } : {});
    const g = sombras(grupo(cilindro(0.13, 0.17, 0.45, ferro, 0, 0, 0, 10), cilindro(0.05, 0.07, h - 0.45, ferro, 0, 0.45, 0, 10), cilindro(0.17, 0.12, 0.08, ferro, 0, h, 0, 8),
      cilindro(0.13, 0.1, 0.44, vidro, 0, h + 0.08, 0, 8), cilindro(0.02, 0.18, 0.15, ferro, 0, h + 0.52, 0, 8), cilindro(0.025, 0.025, 0.12, ferro, 0, h + 0.67, 0, 6)));
    g.name = 'poste'; return g;
  },
  /** Uma lousa de giz na moldura de madeira, para a palavra que se escreve sozinha. Nasce virada para +z, o pé da
   *  moldura em y = 0. op: largura (1,6), altura (0,9). A cada quadro: `lousa.userData.escrever(texto, k)`, `k` de 0 a 1
   *  (o quanto do texto já está escrito; 1 = inteiro e sublinhado). Só redesenha quando o que se vê muda. */
  lousa(op = {}) {
    const w = op.largura || 1.6, h = op.altura || 0.9, cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const quadro = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tinta('#ffffff', { mapa: tex })); quadro.position.set(0, h / 2 + 0.06, 0.03);
    const mad = tinta(op.cor || '#8a5a34'), m = 0.06;
    const g = grupo(caixa(w + 2 * m, h + 2 * m, 0.03, mad, 0, 0, 0), quadro, caixa(w * 0.9, 0.03, 0.08, mad, 0, 0.02, 0.05));
    const G = cv.getContext('2d'), W = cv.width, H = cv.height, r = rng(op.semente || 11);
    const manchas = Array.from({ length: 26 }, () => [r() * W, r() * H, 60 + r() * 140, 20 + r() * 40]);
    let visto = '';
    g.userData.escrever = (texto = '', k = 1) => {
      const t = String(texto), n = Math.max(0, Math.min(1, k)) * t.length, chave = t + '|' + Math.round(n * 8);
      if (chave === visto) return; visto = chave; quadro.userData.texto = n >= 1 ? t.slice(0, Math.ceil(n)) : null;
      G.fillStyle = '#2f4a3a'; G.fillRect(0, 0, W, H);
      for (const [x, y, a, b] of manchas) { G.fillStyle = 'rgba(255,255,255,0.045)'; G.beginPath(); G.ellipse(x, y, a, b, 0.2, 0, 7); G.fill(); }
      G.textAlign = 'left'; G.textBaseline = 'middle'; const s = cabe(G, t || ' ', 'bold', 'Georgia, serif', W * 0.86, H * 0.42);
      const inteiro = G.measureText(t).width, x0 = (W - inteiro) / 2, cheio = Math.floor(n), parte = G.measureText(t.slice(0, cheio)).width;
      quadro.userData.textoParte = [Math.min(1, inteiro / W), Math.min(1, (s * 1.3) / H)];  // só a palavra: a borda da lousa cortada não é o texto cortado
      G.fillStyle = '#f4f1e6'; G.fillText(t.slice(0, cheio), x0, H * 0.5);
      if (cheio < t.length && n > cheio) { G.globalAlpha = n - cheio; G.fillText(t[cheio], x0 + parte, H * 0.5); G.globalAlpha = 1; }
      if (k >= 1 && t) { G.strokeStyle = '#ffe48a'; G.lineWidth = Math.max(6, s * 0.07); G.lineCap = 'round'; G.beginPath(); G.moveTo(x0, H * 0.5 + s * 0.62); G.lineTo(x0 + inteiro, H * 0.5 + s * 0.56); G.stroke(); }
      tex.needsUpdate = true;
    };
    g.userData.escrever('', 0); g.name = 'lousa';
    return sombras(g, false, true);
  },
  /** A folhinha de arrancar (o tempo passando: os dias voam): o bloco de folhas com o dia grande. Nasce virada para +z,
   *  pendurada pelo prego em y = 0 (encoste na parede). op: dia (o primeiro, 1), topo (o mês ou o ano, SÓ se a fala
   *  disser; sem ele, a faixa vermelha vazia), largura (0,3). A cada quadro: `folhinha.userData.dias(d)`, d de 0 em
   *  diante: mostra o dia + d inteiro, e a folha de antes voa e cai enquanto o d não chega no próximo inteiro (um dia
   *  por segundo: `dias((t - 12) * 1)`; dez dias numa passagem rápida: `dias((t - 12) * 6)`). */
  folhinha(op = {}) {
    const w = op.largura || 0.3, h = (w * 448) / 384, d0 = Math.round(op.dia || 1), topo = op.topo ? String(op.topo) : '';
    const dia = n => ((((d0 - 1 + n) % 31) + 31) % 31) + 1;
    const bloco = caixa(w, h, 0.05, tinta('#e8e0cc'), 0, -h / 2 - 0.02, 0.025);
    const costas = caixa(w + 0.04, h + 0.06, 0.012, tinta('#5a3d2a'), 0, -h / 2 - 0.03, 0);
    const folha = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tinta('#ffffff', { mapa: pinturas.folhinha(dia(0), topo) })); folha.position.set(0, -h / 2 - 0.02, 0.052);
    // a folha que voa: presa pela borda de cima (o pivô em y = topo da folha)
    const pivo = new THREE.Group(); pivo.position.set(0, -0.02, 0.054);
    const voa = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tinta('#ffffff', { mapa: pinturas.folhinha(dia(0), topo), lados: true })); voa.position.y = -h / 2; pivo.add(voa); pivo.visible = false;
    const prego = cilindro(0.012, 0.012, 0.02, tinta('#6a6a70'), 0, 0.0, 0.01, 8); prego.rotation.x = Math.PI / 2;
    folha.userData.texto = (topo ? topo + ' ' : '') + dia(0);
    const g = sombras(grupo(costas, bloco, folha, pivo, prego), false, true); g.name = 'folhinha';
    let visto = '';
    g.userData.dias = (d = 0) => {
      const n = Math.max(0, Math.floor(d)), f = Math.max(0, d) - n, chave = n + '|' + Math.round(f * 30);
      if (chave === visto) return; visto = chave;
      folha.material = tinta('#ffffff', { mapa: pinturas.folhinha(dia(n), topo) }); folha.userData.texto = (topo ? topo + ' ' : '') + dia(n);
      // a folha do dia de antes sai no começo de cada dia: levanta, vira e cai girando (0,35 do dia)
      const k = n > 0 ? f / 0.35 : 1;
      pivo.visible = k < 1;
      if (pivo.visible) {
        voa.material = tinta('#ffffff', { mapa: pinturas.folhinha(dia(n - 1), topo), lados: true });
        const e = k * k;
        pivo.rotation.set(-e * 2.4, 0, (n % 2 ? 1 : -1) * e * 0.9); pivo.position.set((n % 2 ? 1 : -1) * e * w * 1.2, -0.02 - e * h * 2.2, 0.054 + e * 0.25);
      }
    };
    return g;
  },
  /** A teia de canto (o lugar esquecido, o tempo que passou) com a aranha pendurada no fio. Chapada na parede, virada
   *  para +z: o canto de cima à esquerda da teia fica na origem; ponha no canto de cima da parede do fundo (o canto da
   *  direita: `teia.scale.x = -1`). op: tamanho (0,5 m), fio (o quanto a aranha desce, 0,45). A cada quadro:
   *  `teia.userData.aranha(k, t)`, k de 0 (lá em cima, na teia) a 1 (no fim do fio); as pernas mexem com o t. */
  teia(op = {}) {
    const T = op.tamanho || 0.5, fio = op.fio || 0.45;
    const mat = new THREE.MeshLambertMaterial({ map: pinturas.teia(), transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.05 });  // acesa pela luz da cena (de noite, apagada)
    const rede = new THREE.Mesh(new THREE.PlaneGeometry(T, T), mat); rede.position.set(T / 2, -T / 2, 0.01); semTinta(rede);
    const preto = tinta('#1c1a22');
    const aranha = new THREE.Group(), corpo = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), preto), cab = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), preto);
    corpo.scale.set(1, 1.15, 0.9); cab.position.y = -0.035; aranha.add(corpo, cab);
    const pernas = [];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 5), preto); p.geometry.translate(0, -0.03, 0);
      const junta = new THREE.Group(); junta.position.set(s * 0.018, 0.012 - i * 0.012, 0); junta.rotation.z = s * (1.2 + i * 0.18); junta.add(p); aranha.add(junta); pernas.push([junta, s, i]);
    }
    const linha = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 4), new THREE.MeshBasicMaterial({ color: '#f4f4f4' })); linha.geometry.translate(0, -0.5, 0);
    const x0 = T * 0.42, y0 = -T * 0.42; linha.position.set(x0, y0, 0.03); aranha.position.set(x0, y0, 0.03);
    const g = grupo(rede, linha, aranha); g.name = 'teia';
    g.userData.aranha = (k = 0, t = 0) => {
      const u = Math.max(0, Math.min(1, k)), y = y0 - u * fio;
      aranha.position.y = y; linha.scale.y = Math.max(0.001, u * fio); linha.visible = u > 0.01;
      for (const [j, s, i] of pernas) j.rotation.z = s * (1.2 + i * 0.18 + 0.18 * Math.sin(t * 14 + i * 1.7 + (s > 0 ? 0 : 1)));
    };
    g.userData.aranha(0);
    return g;
  },
  /** A mosca (o cheiro, a coisa velha, o tédio): o corpo preto, os olhos vermelhos e as asas que batem. Nasce na origem:
   *  ponha onde ela ronda. A cada quadro: `mosca.userData.voar(t, op)`: ela dá voltas em oito em torno do lugar onde foi
   *  posta (ou de `op.centro` [x, y, z]), num raio `op.raio` (0,35 m); `op.pousada: true` para ela parada (só as asas
   *  tremem). op da peça: tamanho (o corpo, 0,09 m: grande de propósito, para se ver no celular). */
  mosca(op = {}) {
    const S = op.tamanho || 0.09, preto = tinta('#20202a');
    const corpo = new THREE.Mesh(new THREE.SphereGeometry(S / 2, 14, 10), preto); corpo.scale.set(0.8, 0.75, 1.25);
    const olho = x => { const m = new THREE.Mesh(new THREE.SphereGeometry(S * 0.2, 10, 8), tinta('#b8323a')); m.position.set(x, S * 0.08, S * 0.55); return m; };
    const asaMat = new THREE.MeshBasicMaterial({ color: '#f4f9ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const asa = s => { const a = new THREE.Mesh(new THREE.CircleGeometry(S * 0.7, 14), asaMat); a.geometry.translate(s * S * 0.55, 0, 0); a.scale.set(1, 1, 0.55); semTinta(a); const j = new THREE.Group(); j.position.set(0, S * 0.3, -S * 0.05); j.rotation.x = -Math.PI / 2 + 0.6; j.add(a); return j; };  // inclinadas: de lado, a asa ainda aparece
    const ae = asa(-1), ad = asa(1);
    const g = grupo(corpo, olho(-S * 0.18), olho(S * 0.18), ae, ad); g.name = 'mosca';
    let centro = null;
    g.userData.voar = (t = 0, q = {}) => {
      if (!centro) centro = g.position.toArray();
      const c = q.centro || centro, R = q.raio || 0.35, bate = Math.sin(t * 2 * Math.PI * 9);
      ae.rotation.z = 0.5 * bate; ad.rotation.z = -0.5 * bate;
      if (q.pousada) { g.position.set(c[0], c[1], c[2]); return; }
      const a = t * 2.3, x = Math.sin(a) * R, z = Math.sin(a * 2) * R * 0.5, y = 0.08 * Math.sin(t * 7.1) + 0.04 * Math.sin(t * 13.3);
      g.position.set(c[0] + x, c[1] + y, c[2] + z);
      g.rotation.y = Math.atan2(Math.cos(a) * R, Math.cos(a * 2) * R);
    };
    return g;
  },
};
