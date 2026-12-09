/*
 * O palco: desenha uma cena do estúdio com o acabamento aprovado (tom ACES, luz de ambiente, fundo em degradê,
 * brilho só no que emite luz, vinheta e grão). Lê `cena.userData.estudio` (o que `kit.estudio` escreveu). O modelo
 * nunca mexe aqui: ele descreve a cena, o palco desenha.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { criarAcabamento } from './desenho/acabamento.js';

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

/** `canvas`: onde desenhar. Devolve `{ desenhar(cena, camera, t), tamanho(w, h), renderer }`. */
export function criarPalco(canvas, op = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!op.preservar });
  renderer.setPixelRatio(op.pixelRatio || 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const comp = new EffectComposer(renderer);
  const passo = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.5, 1.15);
  const vg = new ShaderPass(VinhetaGrao);
  comp.addPass(passo); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(vg);
  const preparadas = new WeakSet();
  // o acabamento do Desenho animado (contorno de tinta, foco, a cor do desenho): só para a cena que pede
  // (`cena.userData.estudio.acabamento === 'desenho'`, escrito por `kit.desenho.mundo`), criado na primeira vez.
  // As cenas do estúdio seguem pelo caminho de sempre, intocado.
  let desenho = null;
  function preparar(cena) {
    if (preparadas.has(cena)) return;
    const e = cena.userData.estudio || { fundo: ['#1d2340', '#06070f'], ambiente: 0.6 };
    if (!cena.background) cena.background = degrade(e.fundo);
    if (!cena.environment) cena.environment = ambiente;
    cena.environmentIntensity = e.ambiente != null ? e.ambiente : 0.6;
    preparadas.add(cena);
  }
  /** `pr`: quantos pixels por pixel do quadro (opcional; sem ele, o de quando nasceu). */
  function tamanho(w, h, pr) {
    if (pr && pr !== renderer.getPixelRatio()) { renderer.setPixelRatio(pr); comp.setPixelRatio(pr); }
    renderer.setSize(w, h, false); comp.setSize(w, h);
  }
  if (op.largura) tamanho(op.largura, op.altura);
  return {
    renderer, tamanho,
    desenhar(cena, camera, t = 0) {
      if (cena.userData.estudio && cena.userData.estudio.acabamento === 'desenho') {
        if (!desenho) desenho = criarAcabamento(renderer);
        desenho.desenhar(cena, camera, cena.userData.desenho || {});
        return;
      }
      preparar(cena);
      const e = cena.userData.estudio || {};
      renderer.toneMappingExposure = e.exposicao || 1.0;
      bloom.strength = e.brilho != null ? e.brilho : 0.22; bloom.threshold = e.limiar != null ? e.limiar : 1.15;
      vg.uniforms.uForca.value = e.vinheta != null ? e.vinheta : 0.55; vg.uniforms.uT.value = t;
      passo.scene = cena; passo.camera = camera;
      comp.render();
    }
  };
}
