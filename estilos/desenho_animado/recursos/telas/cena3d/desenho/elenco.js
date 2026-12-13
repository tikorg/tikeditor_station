/*
 * O elenco do Desenho animado: personagens de papel (o desenho chapado do boneco.js num cartão de pé no mundo 3D),
 * com sombra de contato no chão, a luz da cena no cartão (tom_cartao.js) e efeitos desenhados (estrelas, estouro,
 * nota, fumaça). Adaptado do cast.ts do kit MIT de mromidev (LICENCA-MIT.txt nesta pasta).
 *
 * O que custa no render é redesenhar e reenviar a imagem de um personagem (medido em 2026-12-08: congelar os
 * personagens tirou 3,5 s de cada quadro do kit). Então:
 * - o que muda a cada quadro e não precisa de desenho novo vai no CARTÃO, não na imagem: a respiração, o balanço do
 *   corpo, o pulo, a escala;
 * - a imagem só muda quando a pose muda (expressão, piscada, braços, passo da caminhada), e as imagens já feitas
 *   ficam guardadas (até ORCAMENTO bytes por elenco): a piscada e a volta pra uma pose custam zero;
 * - nada aqui depende do quadro anterior: o mesmo segundo dá o mesmo quadro em qualquer aba.
 */
import * as THREE from 'three';
import { Pen, bodyFront, bodySide, comBoca, fxShadow, fxContact, fxStars, fxPuff, fxNote, fxRing, fxCreak } from './boneco.js';
import { cardShade, blobMaterial, CARD_K } from './tom_cartao.js';
import { SEM_TINTA } from './acabamento.js';

/** O estouro (nosso): uma estrela de pontas largas, da cor pedida com contorno de tinta e o miolo branco, que nasce
 *  rápido (um terço do tempo), gira de leve e encolhe no fim. Num canvas de 500 x 500; u de 0 a 1. Os raios finos do
 *  kit original viravam espetos pretos num close (o contorno era mais largo que o raio). */
function estouro(p, u, cor) {
  const c = 250, nasce = 1 - (1 - Math.min(1, u / 0.33)) ** 3, some = u > 0.7 ? Math.max(0, 1 - (u - 0.7) / 0.3) : 1, k = nasce * some;
  if (k < 0.02) return;
  const estrela = (R, r, n, gira) => Array.from({ length: n * 2 }, (_, i) => {
    const a = gira + (i * Math.PI) / n, d = i % 2 ? r : R * (i % 4 ? 0.8 : 1);
    return [c + d * Math.cos(a), c + d * Math.sin(a)];
  });
  p.poly(estrela(232 * k, 128 * k, 11, 0.12 + u * 0.35), cor, 9);
  p.poly(estrela(150 * k, 88 * k, 11, 0.4 + u * 0.35), '#ffffff', 0);
}

/** A ideia (nossa): a lâmpada que acende em cima da cabeça. Nasce num pulo (um quarto do tempo), acende com os raios
 *  piscando e some no fim. Num canvas de 400 x 400; u de 0 a 1. */
function ideia(p, u) {
  const nasce = 1 - (1 - Math.min(1, u / 0.25)) ** 3, some = u > 0.8 ? Math.max(0, 1 - (u - 0.8) / 0.2) : 1, k = nasce * some;
  if (k < 0.02) return;
  const cx = 200, cy = 175, R = 72 * k, acesa = u > 0.22;
  if (acesa) for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i * Math.PI) / 8, r0 = R * 1.3, r1 = R * (1.62 + 0.12 * Math.sin(u * 40 + i * 2.1));
    p.line([[cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)], [cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)]], '#ffd23f', 11 * k);
  }
  p.ell(cx, cy, R, R * 1.02, acesa ? '#fff2a0' : '#eeeee6', 7);
  if (acesa) p.ell(cx - R * 0.3, cy - R * 0.35, R * 0.2, R * 0.28, '#ffffff', 0);
  p.poly([[cx - R * 0.42, cy + R * 0.82], [cx + R * 0.42, cy + R * 0.82], [cx + R * 0.36, cy + R * 1.42], [cx - R * 0.36, cy + R * 1.42]], '#a3a8b0', 6);
  for (const f of [1.0, 1.2]) p.stroke([[cx - R * 0.38, cy + R * f], [cx + R * 0.38, cy + R * f]], 5);
}

const ORCAMENTO = 120e6;                 // bytes de imagem guardados por elenco (pixels × 4); as deste quadro nunca saem
export const SU = 0.00216;               // metros por unidade do desenho: 1000 unidades = 2,16 m
const FPS = 30;

// ---------------- as imagens ----------------
const criarImagem = (w, h) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  // sem mipmaps: o tamanho da imagem já vem da distância (`nivel`), e os mipmaps custavam 1/3 a mais de memória
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return { cv, tex, w, h, usado: 0 };
};
class Imagens {
  constructor() { this.vivas = new Map(); this.livres = []; this.pedidos = []; this.vez = 0; this.bytes = 0; }
  pedir(chave, w, h, k, desenhar) { const r = { chave: `${w}x${h}|${chave}`, w, h, k, desenhar, tex: null }; this.pedidos.push(r); return r; }
  fechar() {
    this.vez++;
    for (const r of this.pedidos) {
      let e = this.vivas.get(r.chave);
      if (!e) {
        e = this.reusar(r.w, r.h) || criarImagem(r.w, r.h);
        const g = e.cv.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.desenhar(new Pen(g));
        e.tex.needsUpdate = true;
        this.vivas.set(r.chave, e); this.bytes += e.w * e.h * 4;
      }
      e.usado = this.vez; r.tex = e.tex;
    }
    this.pedidos = [];
    // passou do orçamento: as menos usadas recentemente saem (a textura sai da placa de vídeo; o canvas fica para
    // reuso, no máximo 4); as deste quadro nunca. Uma fala em close gera muitas bocas: sem isso a aba passava de 1 GB.
    if (this.bytes > ORCAMENTO) {
      const velhas = [...this.vivas].filter(([, e]) => e.usado < this.vez).sort((a, b) => a[1].usado - b[1].usado);
      for (const [c, e] of velhas) {
        if (this.bytes <= ORCAMENTO * 0.8) break;
        this.vivas.delete(c); this.bytes -= e.w * e.h * 4; e.tex.dispose();
        if (this.livres.length < 4) this.livres.push(e); else { e.cv.width = e.cv.height = 0; }
      }
    }
  }
  reusar(w, h) { const i = this.livres.findIndex(x => x.w === w && x.h === h); return i >= 0 ? this.livres.splice(i, 1)[0] : null; }
}

// ---------------- os cartões ----------------
let vazio_ = null; // criada na primeira vez (nada de document na hora do import: o Node também lê estes arquivos)
const vazio = () => { if (!vazio_) { const c = document.createElement('canvas'); c.width = c.height = 2; vazio_ = new THREE.CanvasTexture(c); } return vazio_; };
const CORPO = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const QUADRADO = new THREE.PlaneGeometry(1, 1);

class Cartao {
  constructor(pai) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: vazio(), alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: vazio(), alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(CORPO, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = r => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false; this.mesh.userData.lod = true;
    this.mesh.rotation.order = 'YXZ'; this.mesh.renderOrder = 1; this.mesh.layers.set(SEM_TINTA);
    this.r = null;
    pai.add(this.mesh);
  }
  ligar() { const t = this.r && this.r.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
class Efeito {
  constructor(pai) {
    this.mat = new THREE.MeshBasicMaterial({ map: vazio(), alphaTest: 0.5, side: THREE.DoubleSide });
    this.suave = new THREE.MeshBasicMaterial({ map: vazio(), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mancha = blobMaterial(vazio());
    this.mesh = new THREE.Mesh(QUADRADO, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(SEM_TINTA); this.mesh.userData.lod = true;
    this.r = null;
    pai.add(this.mesh);
  }
  ligar(suave) {
    const t = this.r && this.r.tex; if (!t) return;
    if (this.r.chave.includes('|mancha|')) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.mancha.map = t; this.mesh.material = this.mancha; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.suave.map = t; this.mesh.material = suave ? this.suave : this.mat; this.mesh.renderOrder = 0; }
  }
}

// ---------------- vida: piscar ----------------
const hh = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const PALPEBRA = [0.5, 1, 1, 0.5];
/** 0 aberto .. 1 fechado: uma piscada de 4 quadros a cada 0,5–2,3 s, com o ritmo próprio de cada personagem, e
 *  uma piscada em cada troca de expressão (os quadros fechados escondem a troca) */
export function palpebra(t, i, trocas = []) {
  const f = Math.round(t * FPS);
  for (const ts of trocas) { const k = f - Math.round(ts * FPS) + 2; if (k >= 0 && k < 4) return PALPEBRA[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 2000; n++) {
    const k = f - s; if (k >= 0 && k < 4) return PALPEBRA[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
}

/** a boca de quem fala: abre e fecha no ritmo das sílabas (~7 por segundo) enquanto `falando` (true ou [[de, ate], …]
 *  em segundos: os trechos da fala dele), com a boca fechada nas pausas entre palavras */
const ABERTAS = ['o', 'grin', 'smileWide', 'grin'];
export function boca(t, falando, i) {
  if (!falando) return null;
  if (Array.isArray(falando) && !falando.some(([a, b]) => t >= a && t < b)) return null;
  const s = Math.floor(t * 7 + i * 0.37), h = hh(s, i + 3);
  return h < 0.3 ? 'smile' : ABERTAS[Math.floor(hh(s, i + 7) * ABERTAS.length)];
}
const q = (v, n = 120) => Math.round(v * n) / n;
const chaveDe = o => JSON.stringify(o, (_k, v) => (typeof v === 'number' ? q(v) : v));
/** o tamanho da imagem pela distância (px de largura, altura, escala do desenho 600×1000), pensado pro 1080×1920 */
const nivel = d => (d < 2.4 ? [1500, 2500, 2.5] : d < 4.5 ? [1080, 1800, 1.8] : d < 9 ? [600, 1000, 1.0] : d < 18 ? [360, 600, 0.6] : [240, 400, 0.4]);

/** As roupas prontas (o agente cria as suas no mesmo formato: jacket = tronco, pants, boots, hat: 'hair' | 'cap' |
 *  'tophat' | null, hair/cap = cor, dress = vestido, skin = pele, build: 'adult' | 'stout' | 'kid', e as nossas:
 *  jaleco (gola, bolso e aba de jaleco), camisa (a cor por baixo), estetoscopio, oculos, coque). */
export const ROUPAS = {
  medica: { jacket: '#f4f6f8', pants: '#3b4a6b', boots: '#2a2a33', hat: 'hair', hair: '#5a3b2a', coque: true, jaleco: true, estetoscopio: true },
  medico: { jacket: '#f4f6f8', pants: '#33415c', boots: '#2a2a33', hat: 'hair', hair: '#2e2420', jaleco: true, estetoscopio: true, skin: '#e6b48f' },
  paciente: { jacket: '#e2733a', pants: '#3d5a8a', boots: '#f1ede4', hat: 'hair', hair: '#2b2b2b' },
  paciente2: { jacket: '#5aa36a', pants: '#4a4048', boots: '#6a4a3a', hat: 'cap', cap: '#c23b3b', skin: '#c99067' },
  senhora: { jacket: '#b25a8a', pants: '#4a4048', boots: '#4a3a3a', hat: 'hair', hair: '#d9d6d2', dress: '#7b5ac9' },
  crianca: { jacket: '#f08a2c', pants: '#3b5b9a', boots: '#f4f1ea', hat: 'cap', cap: '#e2453c', build: 'kid' },
  atleta: { jacket: '#2f7fd2', pants: '#1f2a44', boots: '#f4f4f4', hat: 'hair', hair: '#3a2a20', build: 'adult', skin: '#c99067' },
};

/**
 * `criarElenco(raiz)`: os personagens de uma cena. `elenco.pessoa({ roupa, semente })` dá um personagem; a cada quadro
 * (no fim do `atualizar`, com a câmera já no lugar) `elenco.quadro(camera, t, [ { quem, x, z, … } ], efeitos)`.
 */
export function criarElenco(raiz, op = {}) {
  const imagens = new Imagens(), cartoes = [], efeitos = [];
  const pessoas = [];
  const cartao = i => { while (cartoes.length <= i) cartoes.push(new Cartao(raiz)); return cartoes[i]; };
  const efeito = i => { while (efeitos.length <= i) efeitos.push(new Efeito(raiz)); return efeitos[i]; };
  const direita = new THREE.Vector3(), cima = new THREE.Vector3(), sol = new THREE.Vector3(0.5, 0.75, -0.4).normalize(), tmp = new THREE.Vector3();
  let nomeLuz = 'dia';

  function solDaCena() {
    let s = null; raiz.traverse(o => { if (!s && o.isDirectionalLight && o.castShadow) s = o; });
    if (s) sol.copy(s.position).sub(s.target.position).normalize();
    return sol;
  }
  /** de onde a luz vem no desenho (ângulo no canvas, em passos de 45°: poucas imagens diferentes) */
  function luz2D(espelho) {
    const sx = sol.dot(direita) * (espelho ? -1 : 1), sy = -sol.dot(cima);
    return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
  }
  const SOMBRA = { dia: [0.2, 0.21, 0.33], dourado: [0.24, 0.2, 0.33], noite: [0.16, 0.17, 0.3] };
  const CAUDA = [0.42, 0.44, 0.62];
  const srgb = v => { const c = Math.max(0, Math.min(1, v)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
  const hex = (c, k) => '#' + c.map(v => Math.round(255 * srgb(1 - (1 - v) * k)).toString(16).padStart(2, '0')).join('');

  return {
    ROUPAS,
    /** Um personagem: `roupa` (o nome de uma de ROUPAS ou o objeto), `semente` (o formato da cabeça: 1 a 7). */
    pessoa(def = {}) {
      const roupa = typeof def.roupa === 'string' ? ROUPAS[def.roupa] : def.roupa || ROUPAS.paciente;
      const p = { i: pessoas.length, o: { ...roupa, ...(def.pele ? { skin: def.pele } : {}), ...(def.cabelo ? { hair: def.cabelo } : {}) },
        semente: def.semente || ((pessoas.length * 5 + 3) % 7) + 1, nome: def.nome || 'p' + pessoas.length };
      p.chave = chaveDe(p.o);
      pessoas.push(p);
      return p;
    },
    /** A luz das sombras de contato ('dia' | 'dourado' | 'noite'). Sem chamar, vale a do último `mundo.quadro` da cena. */
    luz(nome) { nomeLuz = nome; },
    /**
     * Desenha o elenco neste quadro. Cada item:
     *   quem (de `pessoa`), x, z, y (0 = no chão), escala (1 = 1,7 m de adulto), assento (sentado numa cadeira: a altura do
     *     assento em metros, 0,46; o cartão fica na beira da frente do assento),
     *   modo: 'parado' | 'andando' | 'sentado' | 'caindo', andou (metros andados até aqui: o passo acompanha o chão; ou
     *     fase 0..1), passo (o tamanho do passo, 1), direcao [dx, dz] (pra onde anda:
     *     de lado pra câmera o desenho vira perfil),
     *   expressao: neutral | stern | grin | laugh | whistle | nervous | shock | relief | relief_open | dazed | pained | smile | smile_closed,
     *   falando: true | [[de, ate], …] (a boca mexe no ritmo da fala nesses segundos), boca (uma boca fixa: dash | smile |
     *     smileWide | grin | laugh | o | O | frown | smirk | wave | teeth),
     *   trocas: [segundos] (piscada em cada troca de expressão), olhar (-1..1: os olhos), virado (-1 | 0 | 1: a cabeça),
     *   bracos { esq, dir } (os lados da tela): solto | acena | aponta | alto | mostra | cintura | queixo | segura | peito | cruzado,
     *   aceno (0..1, o vai-e-vem do 'acena'), segura: prancheta | celular | frasco | caneta | copo,
     *   inclina (graus, o corpo no desenho), cabeca (graus, a cabeça),
     *   balanco (graus: o cartão inteiro, sem desenho novo), pulo (metros), vida (false = sem respirar nem balançar),
     *   sombraContato (false = sem), projeta (true = sombra de verdade no chão).
     * `fx`: [{ tipo: estrelas | estouro | fumaca | nota | anel | rangido, x, y, z, w, h, u (0..1: o andamento), deitado, cor }].
     */
    quadro(cam, t, lista = [], fx = []) {
      cam.updateMatrixWorld();
      { const ant = raiz.userData.elencoQuadro, n = lista.filter(it => it && it.quem && it.escala !== 0).length; raiz.userData.elencoQuadro = { t, n: (ant && ant.t === t ? ant.n : 0) + n, quem: ant && ant.t === t ? ant.quem : undefined }; }  // quem entrou no quadro (a conta dos planos: conferir.js)
      const corDaCena = raiz.userData && raiz.userData.desenho && raiz.userData.desenho.cor;
      if (corDaCena && SOMBRA[corDaCena]) nomeLuz = corDaCena;
      direita.setFromMatrixColumn(cam.matrixWorld, 0); cima.setFromMatrixColumn(cam.matrixWorld, 1);
      solDaCena();
      let ci = 0, ei = 0; const usados = [], usadosFx = [];
      const fxLista = [...fx];
      for (const it of lista) {
        const p = it.quem; if (!p) continue;
        const esc = it.escala || 1, y0 = it.y || 0;
        const d = cam.position.distanceTo(tmp.set(it.x, y0 + 1.2 * esc, it.z)) / esc;
        const [w, h, k] = nivel(d);
        // de frente ou de perfil: só quem anda de lado pra câmera fica de perfil
        let lado = false, espelho = false;
        if (it.modo === 'andando' && it.direcao) {
          const [dx, dz] = it.direcao, tx = cam.position.x - it.x, tz = cam.position.z - it.z, tl = Math.hypot(tx, tz) || 1, dl = Math.hypot(dx, dz) || 1;
          const c = (tx * dx + tz * dz) / (tl * dl);
          lado = Math.abs(c) < 0.57; espelho = dx * direita.x + dz * direita.z < 0;
        }
        const luz = luz2D(lado && espelho);
        // a fase do passo: pelos metros andados (o pé de apoio fica parado no chão: um ciclo = 2 passos de 370 unidades)
        const fase = it.andou != null ? (((it.andou / (2 * 370 * (it.passo || 1) * SU * esc)) % 1) + 1) % 1 : it.fase || 0;
        const lid = it.piscar === false ? 0 : palpebra(t, p.i * 7 + p.semente, it.trocas);
        const base = { expr: comBoca(it.expressao || 'neutral', it.boca || boca(t, it.falando, p.i)), light: luz, seed: p.semente, blink: lid };
        let chave, desenhar;
        if (lado) {
          const so = { ...base, mode: 'march', phase: q(fase, 24), stride: it.passo || 1, stomp: it.pisada == null ? 0.7 : it.pisada };
          chave = 'L|' + p.chave + '|' + chaveDe(so); desenhar = pen => bodySide(pen, p.o, so);
        } else {
          const modo = { parado: 'stand', andando: 'stroll', sentado: 'sit', caindo: 'fall' }[it.modo || 'parado'] || 'stand';
          const fo = { ...base, mode: modo, phase: q(fase, 24), look: it.olhar || 0, facing: it.virado || 0,
            tilt: it.inclina || 0, headTilt: it.cabeca || 0, bracos: it.bracos || null, seat: it.assento ? q(it.assento / (esc * SU), 1) : null, aceno: it.aceno == null ? null : q(it.aceno, 12), segura: it.segura || null };
          chave = 'F|' + p.chave + '|' + chaveDe(fo); desenhar = pen => bodyFront(pen, p.o, fo);
        }
        const c = cartao(ci++);
        c.r = imagens.pedir(chave, w, h, k, desenhar);
        // a vida no cartão: respira (a altura), balança (o giro) e pula, sem desenho novo
        const vida = it.vida !== false, ritmo = p.i * 1.7 + p.semente;
        const resp = vida ? 1 + 0.012 * Math.sin(t * 2 * Math.PI / 3.1 + ritmo) : 1;
        const bal = (it.balanco || 0) + (vida ? 0.9 * Math.sin(t * 2 * Math.PI / 4.3 + ritmo * 1.3) : 0);
        c.mesh.visible = true;
        c.mesh.position.set(it.x, y0 + (it.pulo || 0), it.z);
        c.mesh.rotation.set(0, Math.atan2(cam.position.x - it.x, cam.position.z - it.z), THREE.MathUtils.degToRad(bal));
        c.mesh.scale.set((lado && espelho ? -1 : 1) * esc, esc * resp, esc);
        c.mesh.castShadow = !!it.projeta;
        usados.push(c);
        if (it.sombraContato !== false && it.modo !== 'caindo') {
          const hl = Math.hypot(sol.x, sol.z) || 1, ox = -sol.x / hl, oz = -sol.z / hl, rot = Math.atan2(-ox, -oz);
          if (nomeLuz === 'dia' && !it.projeta) {
            const el = Math.asin(Math.min(0.99, Math.max(0.1, sol.y)));
            const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * esc, hgt = len + 0.55 * esc, cc = 0.3 * hgt, tc = hex(CAUDA, 1);
            fxLista.push({ chave: 'mancha|cauda|' + tc, cw: 128, ch: 256, desenhar: pen => fxShadow(pen, tc), x: it.x + ox * cc, y: y0 + 0.018, z: it.z + oz * cc, w: 0.72 * esc, h: hgt, deitado: true, rot });
          }
          const cor = hex(SOMBRA[nomeLuz] || SOMBRA.dia, 1);
          fxLista.push({ chave: 'mancha|contato|' + cor, cw: 128, ch: 128, desenhar: pen => fxContact(pen, cor), x: it.x + ox * 0.03 * esc, y: y0 + 0.022, z: it.z + oz * 0.03 * esc, w: 0.52 * esc, h: 0.4 * esc, deitado: true, rot });
        }
      }
      for (const f of fxLista) {
        const pronto = f.desenhar ? f : desenhoDeEfeito(f);
        if (!pronto) continue;
        const e = efeito(ei++);
        e.r = imagens.pedir(pronto.chave, pronto.cw, pronto.ch, 1, pronto.desenhar);
        e.fofo = !!f.suave;
        e.mesh.visible = true;
        e.mesh.position.set(f.x, f.y, f.z);
        if (f.deitado) e.mesh.rotation.set(-Math.PI / 2, 0, f.rot || 0);
        else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(f.rot || 0); }
        e.mesh.scale.set(f.w || 1, f.h || 1, 1);
        usadosFx.push(e);
      }
      for (let i = ci; i < cartoes.length; i++) cartoes[i].mesh.visible = false;
      for (let i = ei; i < efeitos.length; i++) efeitos[i].mesh.visible = false;
      imagens.fechar();
      for (const c of usados) c.ligar();
      for (const e of usadosFx) e.ligar(e.fofo);
    },
  };
}

/** os efeitos desenhados, por tipo; `u` de 0 a 1 é o andamento (quantizado: no máximo 30 imagens por efeito) */
function desenhoDeEfeito(f) {
  const u = q(Math.max(0, Math.min(1, f.u == null ? 0.5 : f.u)), 30);
  switch (f.tipo) {
    case 'estrelas': return { chave: 'estrelas' + u, cw: 420, ch: 210, desenhar: p => fxStars(p, u) };
    case 'estouro': return { chave: 'estouro' + u + (f.cor || ''), cw: 500, ch: 500, desenhar: p => estouro(p, u, f.cor || '#ffe066') };
    case 'fumaca': return { chave: 'fumaca' + u, cw: 400, ch: 400, desenhar: p => fxPuff(p, u) };
    case 'nota': { const k = f.qual || 0; return { chave: 'nota' + k + (f.cor || ''), cw: 220, ch: 260, desenhar: p => fxNote(p, k, f.cor || '#1f2a44') }; }
    case 'anel': return { chave: 'anel' + u, cw: 600, ch: 600, desenhar: p => fxRing(p, u) };
    case 'rangido': return { chave: 'rangido' + u, cw: 300, ch: 300, desenhar: p => fxCreak(p, u) };
    case 'ideia': return { chave: 'ideia' + u, cw: 400, ch: 400, desenhar: p => ideia(p, u) };
    default: return null;
  }
}
