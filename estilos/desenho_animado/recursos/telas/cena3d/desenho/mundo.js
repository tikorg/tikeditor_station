/*
 * O mundo de uma cena do Desenho animado: a luz em dois tons (o lado do sol e o da sombra, com a sombra de verdade
 * no chão), o céu, a neblina, os materiais pintados e a câmera. Quem desenha é o palco (palco.js), com o acabamento
 * do desenho (acabamento.js): o mundo só descreve. Feito para a tela cena3d a partir do world.ts e do lights.ts do kit
 * MIT de mromidev (LICENCA-MIT.txt nesta pasta), sem a história da ponte.
 *
 * Tudo é função do segundo: nada aqui guarda o quadro anterior.
 */
import * as THREE from 'three';
import { TONE, CHAR, untone, twoTone } from './tom.js';
import { LIGHTS, LOOK } from './luzes.js';
import { SEM_TINTA } from './acabamento.js';
import { cloudHD, CLOUD_DAY, CLOUD_GOLD } from './pintura.js';

/* ---------------- as luzes ----------------
 * dia e dourado: as do kit. sala: um interior claro (a sombra mais aberta, o desenho das paredes mais marcado).
 * noite: a nossa (lua fria, sombra azul funda). Os números são multiplicadores lineares da cor do material. */
const SALA = { ...LIGHTS.day, lit: [1.34, 1.29, 1.18], shade: [0.6, 0.58, 0.68], lift: [0.04, 0.05, 0.09], lambert: 0.45, sideK: 0.9, term: 0.25,
  charTint: [1.0, 0.97, 0.95], charShade: 0.9, charGrad: 0.06, bodyGrad: 0.16 };
const NOITE = { ...LIGHTS.day, lit: [0.66, 0.78, 1.12], shade: [0.13, 0.14, 0.27], lift: [0.03, 0.04, 0.11], lambert: 0.4, sideK: 0.82, term: 0.16,
  charTint: [0.8, 0.87, 1.0], charShade: 0.8, charGrad: 0.12, bodyGrad: 0.26, sideTint: [0.8, 0.82, 1.0], actorShadow: true,
  fog: '#33406a', fogNear: 20, fogFar: 200, sunCol: '#c8d6ff', sunI: 1.6, sky: '#4a5a8a', ground: '#202434', hemiI: 0.35,
  bias: -0.0004, normalBias: 0.02 };
const LUZES = {
  dia: { L: LIGHTS.day, K: LOOK.day, nuvem: CLOUD_DAY, cor: 'dia' },
  dourado: { L: LIGHTS.golden, K: LOOK.golden, nuvem: CLOUD_GOLD, cor: 'dourado' },
  sala: { L: SALA, K: { ...LOOK.day, sat: 1.04 }, nuvem: CLOUD_DAY, cor: 'dia' },
  noite: { L: NOITE, K: { sky: { c: ['#3c4872', '#2e3962', '#202b50', '#172041', '#0e1531'], e: [0, 4, 10, 20, 40] }, bounce: [0, 0, 0], sat: 0.95 },
    nuvem: { lit: '#66749f', mid: '#4b5986', shade: '#313c64' }, cor: 'noite' },
};
export const NOMES_DE_LUZ = Object.keys(LUZES);

/* ---------------- os materiais ---------------- */
const mats = new Map();
/** Um material pintado em dois tons: `cor` (hex) e, se quiser, `mapa` (uma textura de pintura.js / cenario.js). O mesmo
 *  pedido devolve o mesmo material (um programa de shader para o mundo todo). */
export function tinta(cor = '#ffffff', op = {}) {
  const chave = [cor, op.mapa ? op.mapa.uuid : '', op.lados ? 2 : 1, op.brilho || 0].join('|');
  let m = mats.get(chave);
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial({ color: new THREE.Color(cor), map: op.mapa || null, side: op.lados ? THREE.DoubleSide : THREE.FrontSide }));
    mats.set(chave, m);
  }
  return m;
}
/** Sombra de verdade: `projeta` (o objeto joga sombra), `recebe` (a sombra cai nele). */
export function sombras(obj, projeta = true, recebe = true) { obj.traverse(o => { if (o.isMesh) { o.castShadow = projeta; o.receiveShadow = recebe; } }); return obj; }
/** Sem o contorno de tinta (o céu, um brilho, uma imagem chapada). */
export function semTinta(obj) { obj.traverse(o => o.layers.set(SEM_TINTA)); return obj; }

/* ---------------- o mundo ---------------- */
const V = a => (a && a.isVector3 ? a.clone() : new THREE.Vector3(...(a || [0, 0, 0])));

/**
 * `criarMundo(cena, op)`: arma a cena para o acabamento do desenho e devolve o mundo. `op`:
 *   luz: 'dia' | 'dourado' | 'sala' | 'noite' (de onde vem a cor das luzes, do céu e da cor final),
 *   sol: [x, y, z] (para onde fica o sol, no mundo; [0.6, 1.1, 0.8] por padrão: do alto, da frente, da direita),
 *   sombra: { centro: [x, y, z], raio } (a área em que a sombra é desenhada: do tamanho do lugar; 8 m por padrão),
 *   ceu: true (o céu em degradê e as nuvens; num interior fechado, false), neblina: true | false | [perto, longe].
 */
export function criarMundo(cena, op = {}) {
  cena.userData.estudio = { ...(cena.userData.estudio || {}), acabamento: 'desenho' };
  const raiz = new THREE.Group(); raiz.name = 'mundo do desenho'; cena.add(raiz);
  const sol = new THREE.DirectionalLight('#fff0d6', 2.6); sol.castShadow = true;
  const sombra = { centro: V(op.sombra && op.sombra.centro), raio: (op.sombra && op.sombra.raio) || 8 };
  sol.shadow.mapSize.set(sombra.raio > 14 ? 4096 : 2048, sombra.raio > 14 ? 4096 : 2048);
  const ceuLuz = new THREE.HemisphereLight('#cfe6ff', '#6c5c8c', 0.5);
  raiz.add(sol, sol.target, ceuLuz);
  let dirSol = V(op.sol || [0.6, 1.1, 0.8]).normalize();
  let nome = LUZES[op.luz] ? op.luz : 'dia';
  const fog = new THREE.Fog('#b8d0ec', 25, 300);

  // o céu: 5 cores pela altura, escritas já "desfeitas" do tom final (untone), para a tela mostrar a cor pedida
  const ceuMat = new THREE.ShaderMaterial({
    uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
      void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
        c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), ceuMat);
  ceu.renderOrder = -1; ceu.frustumCulled = false; ceu.layers.set(SEM_TINTA);
  const nuvens = [];
  if (op.ceu !== false) {
    raiz.add(ceu);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3, d = 300 + (i % 3) * 40, w = 90 + (i % 4) * 22;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 70 + (i % 4) * 24, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(SEM_TINTA); m.renderOrder = -0.5;
      nuvens.push(m); raiz.add(m);
    }
  }
  const mapasDeNuvem = {};
  const nuvemDe = (n, i) => { const k = LUZES[n].nuvem.lit + i; return (mapasDeNuvem[k] = mapasDeNuvem[k] || cloudHD(i, LUZES[n].nuvem)); };

  function aplicarLuz(n) {
    const { L, K } = LUZES[n];
    ceuLuz.color.set(L.sky); ceuLuz.groundColor.set(L.ground); ceuLuz.intensity = L.hemiI;
    sol.color.set(L.sunCol); sol.intensity = L.sunI;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...(K.bounce || [0, 0, 0])); TONE.uSat.value = K.sat || 1;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = ceuMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su['c' + i].value));
    const e = K.sky.e.map(g => THREE.MathUtils.degToRad(g)); su.e.value.set(e[1], e[2], e[3], e[4]);
    if (op.neblina === false) cena.fog = null;
    else {
      untone(L.fog, fog.color);
      fog.near = Array.isArray(op.neblina) ? op.neblina[0] : L.fogNear; fog.far = Array.isArray(op.neblina) ? op.neblina[1] : L.fogFar;
      cena.fog = fog;
    }
    nuvens.forEach((m, i) => { m.material.map = nuvemDe(n, i % 4); m.material.needsUpdate = true; });
  }

  return {
    raiz, sol,
    /** troca a luz ('dia' | 'dourado' | 'sala' | 'noite'); vale a partir do próximo quadro */
    luz(n) { if (LUZES[n]) nome = n; return nome; },
    /** muda para onde fica o sol ([x, y, z] no mundo) */
    direcaoDoSol(d) { dirSol = V(d).normalize(); },
    /**
     * Chame no fim do `atualizar` do plano, com a câmera já no lugar. `op` (o acabamento deste quadro):
     *   foco: um objeto, [x, y, z] ou a distância em metros (o que fica nítido), desfoque: o quanto o resto borra
     *   (em px de um Reels; 0 = tudo nítido; 6 a 14 num close), clarao: 0..1 (o quadro clareia: um estouro, uma
     *   ideia), exposicao (1), tinta: 0..1 (o contorno; 1 por padrão), brilho (0,2 por padrão), luz: troca a luz neste
     *   quadro, corPara + corT: a cor final indo para a de outra luz (0..1).
     */
    quadro(cam, t, q = {}) {
      const n = q.luz && LUZES[q.luz] ? q.luz : nome;
      aplicarLuz(n);
      const L = LUZES[n].L;
      sol.position.copy(sombra.centro).addScaledVector(dirSol, 60); sol.target.position.copy(sombra.centro);
      const sc = sol.shadow.camera, R = sombra.raio;
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
      sol.shadow.bias = L.bias; sol.shadow.normalBias = L.normalBias * (R / 12);
      cam.updateMatrixWorld();
      ceu.position.copy(cam.position);
      for (const m of nuvens) m.lookAt(cam.position.x, m.position.y, cam.position.z);
      cena.background = null;
      cena.userData.desenho = {
        cor: LUZES[n].cor, corPara: q.corPara ? (LUZES[q.corPara] || {}).cor : undefined, corT: q.corT || 0,
        foco: q.foco, desfoque: q.desfoque || 0, clarao: q.clarao || 0, exposicao: q.exposicao || 1,
        tinta: q.tinta == null ? 1 : q.tinta, brilho: q.brilho == null ? 0.2 : q.brilho,
        fundo: op.ceu === false ? (op.fundo || '#e8e4dc') : undefined,
      };
      return n;
    },
  };
}

/* ---------------- a câmera ---------------- */
const clamp01 = x => Math.max(0, Math.min(1, x));
const suave = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
const suave2 = u => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
export const camera = {
  /** Uma câmera de cinema para o 9:16 (fov vertical em graus; 32 a 40 nos planos normais, 22 a 28 num close). */
  nova: (fov = 36) => new THREE.PerspectiveCamera(fov, 9 / 16, 0.1, 900),
  /**
   * O plano: a câmera vai de `de` a `ate` ({ pos: [x,y,z], alvo: [x,y,z], fov? }) com `u` de 0 a 1 ao longo do plano,
   * em curva suave (`curva`: 'suave' | 'lenta' | 'linear'). Um plano parado também anda um pouco (de 2 a 6 % da
   * distância): é o que deixa o desenho vivo.
   */
  plano(cam, de, ate, u, curva = 'suave') {
    const k = curva === 'linear' ? clamp01(u) : curva === 'lenta' ? suave2(u) : suave(u);
    const p0 = V(de.pos), p1 = V(ate.pos || de.pos), a0 = V(de.alvo), a1 = V(ate.alvo || de.alvo);
    cam.position.copy(p0.lerp(p1, k)); cam.up.set(0, 1, 0); cam.lookAt(a0.lerp(a1, k));
    const f0 = de.fov || cam.fov, f1 = ate.fov || f0;
    if (f0 !== f1 || de.fov) { cam.fov = f0 + (f1 - f0) * k; cam.updateProjectionMatrix(); }
    if (de.giro || ate.giro) cam.rotateZ(THREE.MathUtils.degToRad((de.giro || 0) + ((ate.giro || 0) - (de.giro || 0)) * k));
  },
  /** Um tranco: a câmera treme `forca` (0..1) por `dura` segundos a partir de `em` (um estouro, uma batida). */
  tranco(cam, t, em, forca = 0.5, dura = 0.35) {
    const d = t - em; if (d < 0 || d > dura) return;
    const k = forca * (1 - d / dura) ** 2, s = 0.035 * k;
    cam.position.x += Math.sin(d * 71) * s; cam.position.y += Math.sin(d * 53 + 1.3) * s;
    cam.rotateZ(Math.sin(d * 61 + 0.7) * 0.012 * k);
  },
  /** Respira: um balanço quase parado de câmera na mão (0,3 a 1). Use em todo plano parado. */
  respira(cam, t, forca = 0.5) {
    cam.position.x += Math.sin(t * 0.9) * 0.012 * forca; cam.position.y += Math.sin(t * 0.7 + 1) * 0.008 * forca;
  },
};
