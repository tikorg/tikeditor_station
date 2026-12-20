/*
 * O palco: desenha uma cena do estúdio com o acabamento aprovado (tom ACES, luz de ambiente, fundo em degradê,
 * borda lisa, sombra da luz principal, canto escurecido, brilho só no que emite luz, vinheta e grão). Lê `cena.userData.estudio` (o que `kit.estudio` escreveu). O modelo
 * nunca mexe aqui: ele descreve a cena, o palco desenha.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { criarAcabamento } from './desenho/acabamento.js';
import { criarAcabamentoFofinho } from './desenho/fofinho.js';
import { criarAcabamentoQuadro } from './desenho/quadro.js';
import { aplicarTecido } from './tecido.js';

const VinhetaGrao = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uForca: { value: 0.55 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; uniform float uForca; varying vec2 vUv;
    float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uT*7.0) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5;
      float v = 1.0 - smoothstep(0.25, 0.85, length(d * vec2(1.0, 0.8)));
      c.rgb *= mix(1.0 - uForca, 1.0, v); c.rgb += (r(vUv * 900.0) - 0.5) * 0.035; gl_FragColor = c; }`
};

function hex(c) { const v = new THREE.Color(c); return [v.r, v.g, v.b]; }
/** Um degradê radial em DataTexture (sem canvas): o centro um pouco acima do meio. */
function degrade([meio, borda]) {
  const W = 64, H = 128, d = new Uint8Array(W * H * 4), a = hex(meio), b = hex(borda);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i - W / 2) / W, y = (j - H * 0.6) / H, t = Math.min(1, Math.hypot(x * 1.6, y * 1.1) * 1.6), o = (j * W + i) * 4;
    for (let k = 0; k < 3; k++) d[o + k] = Math.round(255 * Math.pow(a[k] + (b[k] - a[k]) * t, 1 / 2.2));
    d[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

const DOS_JEITOS = { fofinho: criarAcabamentoFofinho, quadro: criarAcabamentoQuadro };
const doDesenho = cena => !!(cena.userData.estudio && cena.userData.estudio.acabamento === 'desenho');
/** Só o sólido faz e recebe sombra e canto escuro (o raio-X, o vidro e os halos, não). */
function solido(o) { const m = Array.isArray(o.material) ? o.material[0] : o.material; return !!(o.isMesh && m && m.isMeshStandardMaterial && !m.transparent && !(m.transmission > 0)); }
/** O quanto o canto escurece, o lado do mapa da sombra e o quanto a beira dela é macia (2026-12-17, aprovado no reel do gel). */
const CANTO = 0.8, SOMBRA_LADO = 2048, SOMBRA_MACIA = 2.2;

/** `canvas`: onde desenhar. Devolve `{ desenhar(cena, camera, t), tamanho(w, h), medir(obra), renderer }`. */
export function criarPalco(canvas, op = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!op.preservar });
  renderer.setPixelRatio(op.pixelRatio || 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const comp = new EffectComposer(renderer);
  // o `antialias` do canvas não vale para o que o composer desenha: sem isto toda borda sai serrilhada
  comp.renderTarget1.samples = 4; comp.renderTarget2.samples = 4;
  const passo = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.5, 1.15);
  const vg = new ShaderPass(VinhetaGrao);
  const canto = criarCanto();
  comp.addPass(passo); comp.addPass(canto); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(vg);
  const preparadas = new WeakSet();
  /** O canto escurecido (onde duas peças se encostam), em metade da resolução: ele é liso e custa 1/4. */
  function criarCanto() {
    const ao = new GTAOPass(passo.scene, passo.camera, 256, 256, undefined, { samples: 12, distanceExponent: 1, thickness: 1, scale: 1.25, distanceFallOff: 1 }, { samples: 12, rings: 2, radius: 6, lumaPhi: 10, depthPhi: 2, normalPhi: 3 });
    const inteiro = ao.setSize.bind(ao); ao.setSize = (w, h) => inteiro(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
    ao.overrideVisibility = function () { const c = this._visibilityCache; this.scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine) return; c.set(o, o.visible); if (!solido(o)) o.visible = false; }); };
    // no passe das normais o three desenha o fundo em degradê com o material trocado: um quadrado de 2x2 no meio do mundo
    const normais = ao.renderOverride.bind(ao); ao.renderOverride = function (...a) { const f = this.scene.background; this.scene.background = null; try { normais(...a); } finally { this.scene.background = f; } };
    // a conta dá um número inválido em alguns pontos (fio fino, borda do fundo) e o brilho espalhava isso num retângulo preto
    for (const m of [ao.gtaoMaterial, ao.pdMaterial]) { const i = m.fragmentShader.lastIndexOf('}'); m.fragmentShader = m.fragmentShader.slice(0, i) + ' if (!(gl_FragColor.r >= 0.0 && gl_FragColor.r <= 1.0)) gl_FragColor = vec4(1.0); }' + m.fragmentShader.slice(i + 1); m.needsUpdate = true; }
    ao.blendIntensity = CANTO;
    return ao;
  }
  const caixas = new Map(), sombras = new Map();
  /** Quem faz sombra numa cena, decidido no instante em que ela é medida: a luz direcional mais forte (e de onde ela
      vem) e o que brilha por conta própria (esse não faz sombra, salvo a carne). */
  function decidirSombra(cena) {
    let luz = null; cena.traverse(o => { if (o.isDirectionalLight && (!luz || o.intensity > luz.intensity)) luz = o; });
    const acesas = new Set();
    cena.traverse(o => { if (!solido(o)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.emissive && m.emissiveIntensity > 0.9 && m.emissive.getHex() !== 0 && !m.userData.carne) acesas.add(o); });
    return { luz, dir: luz ? luz.position.clone().sub(luz.target.position).normalize() : null, acesas };
  }
  /** A caixa de cada cena, somada em 5 instantes fixos de cada plano, e quem faz sombra nela (no 1º desses instantes):
      a sombra cobre a cena toda e é a mesma em qualquer aba do render (nunca depende do quadro em que a aba começou).
      As do Desenho animado têm a sombra delas. */
  function medir(obra) {
    caixas.clear(); sombras.clear();
    const b = new THREE.Box3();
    for (const p of obra.planos || []) {
      if (!p.cena || doDesenho(p.cena)) continue;
      for (let k = 0; k < 5; k++) {
        const ts = p.de + (p.ate - p.de) * (k + 0.5) / 5;
        try { p.atualizar(ts, ts - p.de); } catch (e) { continue; }
        p.cena.updateMatrixWorld(true);
        if (!sombras.has(p.cena)) sombras.set(p.cena, decidirSombra(p.cena));
        const c = caixas.get(p.cena) || new THREE.Box3(); caixas.set(p.cena, c);
        p.cena.traverse(o => { if (!solido(o)) return; let v = o; while (v) { if (!v.visible) return; v = v.parent; } b.setFromObject(o); if (isFinite(b.min.x) && isFinite(b.max.x)) c.union(b); });
      }
    }
  }
  /** A luz direcional mais forte projeta a sombra, com o enquadramento justo na caixa da cena. */
  function ligarSombra(cena) {
    const caixa = caixas.get(cena), d = sombras.get(cena); if (!caixa || caixa.isEmpty() || !d || !d.luz) return;
    const luz = d.luz;
    cena.traverse(o => { if (!solido(o)) return; o.castShadow = !d.acesas.has(o); o.receiveShadow = true; });
    const centro = caixa.getCenter(new THREE.Vector3()), dir = d.dir, raio = caixa.getSize(new THREE.Vector3()).length() / 2;
    if (!luz.target.parent) cena.add(luz.target);
    luz.target.position.copy(centro); luz.target.updateMatrixWorld(true); luz.position.copy(centro).addScaledVector(dir, raio + 1); luz.updateMatrixWorld(true);
    const cam = luz.shadow.camera; cam.position.copy(luz.position); cam.lookAt(centro); cam.updateMatrixWorld(true);
    const inv = cam.matrixWorld.clone().invert(), l = new THREE.Box3(), q = new THREE.Vector3();
    for (let i = 0; i < 8; i++) { q.set(i & 1 ? caixa.max.x : caixa.min.x, i & 2 ? caixa.max.y : caixa.min.y, i & 4 ? caixa.max.z : caixa.min.z).applyMatrix4(inv); l.expandByPoint(q); }
    const f = 0.02 * raio; cam.left = l.min.x - f; cam.right = l.max.x + f; cam.bottom = l.min.y - f; cam.top = l.max.y + f; cam.near = 0.05; cam.far = raio * 2 + 2; cam.updateProjectionMatrix();
    const texel = Math.max(cam.right - cam.left, cam.top - cam.bottom) / SOMBRA_LADO;
    luz.shadow.mapSize.set(SOMBRA_LADO, SOMBRA_LADO); luz.shadow.bias = -0.0004; luz.shadow.normalBias = texel * 2.2; luz.shadow.radius = SOMBRA_MACIA; luz.castShadow = true;
  }
  /** O `ambiente` da cena em cada material (no three 0.160 a cena não tem `environmentIntensity`: o valor pedido não
      valia e tudo saía com 1, lavado), e o relevo de `kit.material.carne`. Quem escreveu o seu `envMapIntensity` fica. */
  function acertarMateriais(cena, e) {
    const feitos = new Set();
    cena.traverse(o => { for (const m of [].concat(o.material || [])) {
      if (!m.isMeshStandardMaterial || feitos.has(m)) continue; feitos.add(m);
      if (m.envMapIntensity === 1) m.envMapIntensity = e.ambiente != null ? e.ambiente : 0.6;
      if (m.userData.carne) aplicarTecido(m, m.userData.carne);
    } });
  }
  // o acabamento do Desenho animado (contorno de tinta, foco, a cor do desenho): só para a cena que pede
  // (`cena.userData.estudio.acabamento === 'desenho'`, escrito por `kit.desenho.mundo`), criado na primeira vez.
  // As cenas do estúdio seguem pelo caminho de sempre, intocado.
  let desenho = null;
  const jeitos = {};
  function preparar(cena) {
    if (preparadas.has(cena)) return;
    const e = cena.userData.estudio || { fundo: ['#1d2340', '#06070f'], ambiente: 0.6 };
    if (!cena.background) cena.background = degrade(e.fundo);
    if (!cena.environment) cena.environment = ambiente;
    acertarMateriais(cena, e); ligarSombra(cena);
    preparadas.add(cena);
  }
  /** `pr`: quantos pixels por pixel do quadro (opcional; sem ele, o de quando nasceu). */
  function tamanho(w, h, pr) {
    if (pr && pr !== renderer.getPixelRatio()) { renderer.setPixelRatio(pr); comp.setPixelRatio(pr); }
    renderer.setSize(w, h, false); comp.setSize(w, h);
  }
  if (op.largura) tamanho(op.largura, op.altura);
  return {
    renderer, tamanho, medir,
    desenhar(cena, camera, t = 0) {
      // os outros jeitos do desenho (`kit.desenho.mundo(cena, { jeito })`), cada um com o seu acabamento
      const jeito = doDesenho(cena) && cena.userData.estudio.jeito;
      if (jeito) {
        if (!jeitos[jeito]) jeitos[jeito] = DOS_JEITOS[jeito](renderer);
        jeitos[jeito].desenhar(cena, camera, cena.userData.desenho || {});
        return;
      }
      if (doDesenho(cena)) {
        if (!desenho) desenho = criarAcabamento(renderer);
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        desenho.desenhar(cena, camera, cena.userData.desenho || {});
        return;
      }
      preparar(cena);
      const e = cena.userData.estudio || {};
      renderer.toneMappingExposure = e.exposicao || 1.0;
      bloom.strength = e.brilho != null ? e.brilho : 0.22; bloom.threshold = e.limiar != null ? e.limiar : 1.15;
      vg.uniforms.uForca.value = e.vinheta != null ? e.vinheta : 0.55; vg.uniforms.uT.value = t;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
      passo.scene = cena; passo.camera = camera; canto.scene = cena; canto.camera = camera;
      // o raio do canto acompanha a distância da câmera à cena: o mesmo tamanho na tela, perto ou longe
      const c = caixas.get(cena), longe = c && !c.isEmpty() ? camera.position.distanceTo(c.clampPoint(camera.position, new THREE.Vector3()).lerp(c.getCenter(new THREE.Vector3()), 0.3)) : 4;
      canto.updateGtaoMaterial({ radius: 0.07 * longe });
      comp.render();
    }
  };
}
