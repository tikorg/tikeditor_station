/*
 * O acabamento do Desenho animado, desenhado pelo palco quando a cena pede (`cena.userData.estudio.acabamento =
 * 'desenho'`). Em ordem, a cada quadro:
 *   1. a cena inteira num alvo com 4 amostras (MSAA), em luz linear, com a profundidade guardada;
 *   2. o contorno de tinta: o MUNDO de novo (sem os personagens nem o céu, que ficam na camada SEM_TINTA) em normal e
 *      profundidade; a linha nasce do lado de perto de um salto de profundidade e nas dobras (normal virando), com a
 *      largura dada em pixels de um quadro 1080×1920 (a mesma linha em qualquer escala);
 *   3. o foco de lente: dois passes de disco (16 e 64 amostras), o raio pelo quanto a coisa está fora do foco, sem
 *      halo (uma amostra só conta se o disco dela chega aqui; o fundo nunca invade o que está na frente);
 *   4. o brilho do que emite luz (só acima de 1, como um sol ou uma lâmpada);
 *   5. o tom neutro (Khronos PBR Neutral), a cor da luz (dia, dourado, noite: uma curva, a saturação por zona e o
 *      matiz das sombras), a vinheta e o clarão branco de um corte no tempo, já em sRGB na tela.
 * Tudo depende só do que a cena e a câmera são no quadro: o mesmo segundo dá o mesmo quadro.
 *
 * Adaptado do kit MIT de mromidev (ink.ts, lensblur.ts, grade.ts; LICENCA-MIT.txt nesta pasta)
 * para os passes do three 0.160 da estação, sem dependência nova.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/** A camada do que nunca leva contorno: personagens (cartões virados pra câmera), céu, nuvens, fumaça. */
export const SEM_TINTA = 3;

export const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// ---------------------------------------------------------------- contorno
const TINTA = {
  cor: '#030303', forca: 1.0,
  larguraPerto: 5.1, larguraLonge: 3.3, distPerto: 6, distLonge: 90, dobra: 0.8,
  saltoDe: 0.01, saltoAte: 0.03, anguloDe: 35, anguloAte: 50, concavo: 0.7,
  opacidadeLonge: 0.95, someDe: 150, someAte: 450,
};

const NORMAL_VERT = `
#include <common>
uniform mat3 cutUv;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  vN = transformedNormal;
  vCut = (cutUv * vec3(uv, 1.0)).xy;
  #include <begin_vertex>
  #include <project_vertex>
  vV = mvPosition.xyz;
}`;
const NORMAL_FRAG = `
uniform sampler2D tCut;
uniform float cut;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  if (cut > 0.0 && texture2D(tCut, vCut).a < cut) discard;
  vec3 n;
  if (dot(vN, vN) < 1e-8) n = normalize(cross(dFdx(vV), dFdy(vV)));
  else n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  gl_FragColor = vec4(n, 1.0);
}`;

const MASCARA_FRAG = `
#include <packing>
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler2D tMainDepth;
uniform vec2 texel;
uniform float cNear;
uniform float cFar;
uniform float p00;
uniform float p11;
uniform float wNear;
uniform float wFar;
uniform float dNear;
uniform float dFar;
uniform float creaseScale;
uniform float depthLo;
uniform float depthHi;
uniform float cosLo;
uniform float cosHi;
uniform float concaveGain;
uniform float farOpacity;
uniform float fadeNear;
uniform float fadeFar;
uniform float strength;
uniform float pxScale;
uniform vec2 fogRange;
uniform float fogStart;
varying vec2 vUv;
const vec2 STEP[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, -1.0));
const float SLEN[4] = float[4](1.0, 1.0, 1.41421, 1.41421);
#define RMAX 9
float dist(sampler2D t, vec2 uv) { return -perspectiveDepthToViewZ(textureLod(t, uv, 0.0).x, cNear, cFar); }
vec3 viewPos(vec2 uv, float d) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / p00, n.y * d / p11, -d); }
float crease(vec3 n0, vec3 P0, float zc, vec2 uq, float zq) {
  vec4 nq = textureLod(tNormal, uq, 0.0);
  if (nq.a < 0.5 || abs(zq - zc) > zc * depthLo) return 0.0;
  float k = 1.0 - smoothstep(cosHi, cosLo, dot(n0, nq.xyz));
  if (dot(viewPos(uq, zq) - P0, n0) > 0.0) k *= concaveGain;
  return k;
}
void main() {
  vec4 nc = textureLod(tNormal, vUv, 0.0);
  if (nc.a < 0.5) { gl_FragColor = vec4(0.0); return; }
  float zc = dist(tDepth, vUv);
  float zm = dist(tMainDepth, vUv);
  zm = min(zm, dist(tMainDepth, vUv + vec2(texel.x, 0.0)));
  zm = min(zm, dist(tMainDepth, vUv - vec2(texel.x, 0.0)));
  zm = min(zm, dist(tMainDepth, vUv + vec2(0.0, texel.y)));
  zm = min(zm, dist(tMainDepth, vUv - vec2(0.0, texel.y)));
  if (zm < zc * 0.985 - 0.03) { gl_FragColor = vec4(0.0); return; }
  float t = clamp(log(zc / dNear) / log(dFar / dNear), 0.0, 1.0);
  float w = mix(wNear, wFar, t) * pxScale;
  float hc = 0.5 * w * creaseScale;
  float Wc = 1.0 / zc;
  vec3 n0 = nc.xyz;
  vec3 P0 = viewPos(vUv, zc);
  float eD = 0.0, eN = 0.0;
  for (int a = 0; a < 4; a++) {
    for (int r = 1; r <= RMAX; r++) {
      vec2 o = STEP[a] * texel * float(r);
      float d = (float(r) - 0.5) * SLEN[a];
      float cw = clamp(w + 0.5 - d, 0.0, 1.0);
      float ch = clamp(hc + 0.5 - d, 0.0, 1.0);
      if (cw <= 0.0 && ch <= 0.0) break;
      float z1 = dist(tDepth, vUv - o), z2 = dist(tDepth, vUv + o);
      float s = (1.0 / z1 + 1.0 / z2 - 2.0 * Wc) / Wc;
      eD = max(eD, smoothstep(depthLo, depthHi, -s) * cw);
      if (ch > 0.0) eN = max(eN, max(crease(n0, P0, zc, vUv - o, z1), crease(n0, P0, zc, vUv + o, z2)) * ch);
    }
  }
  float ink = max(eD, eN) * strength * mix(1.0, farOpacity, t) * (1.0 - smoothstep(fadeNear, fadeFar, zc));
  float f0 = max(fogRange.x, fogStart);
  float fogK = fogRange.y > f0 ? clamp((zc - f0) / (fogRange.y - f0), 0.0, 1.0) : 0.0;
  gl_FragColor = vec4(ink, fogK, 0.0, 1.0);
}`;

const JUNTA_FRAG = `
uniform sampler2D inputBuffer;
uniform sampler2D tMask;
uniform vec2 texel;
uniform vec3 inkColor;
uniform vec3 fogColor;
uniform float fogInk;
varying vec2 vUv;
float m(float x, float y) { return texture2D(tMask, vUv + vec2(x, y) * texel).r; }
void main() {
  float a = (4.0 * m(0.0, 0.0)
    + 2.0 * (m(1.0, 0.0) + m(-1.0, 0.0) + m(0.0, 1.0) + m(0.0, -1.0))
    + m(1.0, 1.0) + m(-1.0, 1.0) + m(1.0, -1.0) + m(-1.0, -1.0)) / 16.0;
  vec4 c = texture2D(inputBuffer, vUv);
  float fk = texture2D(tMask, vUv).g;
  fk = max(fk, max(texture2D(tMask, vUv + vec2(texel.x, 0.0)).g, texture2D(tMask, vUv - vec2(texel.x, 0.0)).g));
  fk = max(fk, max(texture2D(tMask, vUv + vec2(0.0, texel.y)).g, texture2D(tMask, vUv - vec2(0.0, texel.y)).g));
  vec3 inkC = mix(inkColor, fogColor, fk * fogInk);
  vec3 g = pow(max(c.rgb, 0.0), vec3(1.0 / 2.2));
  gl_FragColor = vec4(pow(mix(g, pow(inkC, vec3(1.0 / 2.2)), a), vec3(2.2)), c.a);
}`;

class Tinta {
  constructor() {
    const o = TINTA;
    this.rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      generateMipmaps: false, depthBuffer: true, samples: 0,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    });
    this.mascaraRT = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      generateMipmaps: false, depthBuffer: false,
    });
    this.normal = new THREE.ShaderMaterial({
      vertexShader: NORMAL_VERT, fragmentShader: NORMAL_FRAG, side: THREE.DoubleSide,
      uniforms: { tCut: { value: null }, cut: { value: 0 }, cutUv: { value: new THREE.Matrix3() } },
    });
    // um material recortado (imagem + alphaTest: uma placa, um relógio) guarda a forma no passe de normais
    this.normal.onBeforeRender = (_r, _s, _c, _g, objeto, grupo) => {
      const mat = objeto.material, gi = grupo && grupo.materialIndex != null ? grupo.materialIndex : 0;
      const src = Array.isArray(mat) ? mat[gi] : mat, u = this.normal.uniforms;
      const map = src && src.alphaTest > 0 ? src.map : null;
      u.tCut.value = map; u.cut.value = map ? src.alphaTest : 0;
      if (map) { map.updateMatrix(); u.cutUv.value.copy(map.matrix); }
      this.normal.uniformsNeedUpdate = true;
    };
    const texel = new THREE.Vector2(1, 1);
    this.texel = texel;
    this.mascara = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MASCARA_FRAG, depthTest: false, depthWrite: false, uniforms: {
      tNormal: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tMainDepth: { value: null },
      texel: { value: texel }, cNear: { value: 0.2 }, cFar: { value: 1500 }, p00: { value: 1 }, p11: { value: 1 },
      wNear: { value: o.larguraPerto }, wFar: { value: o.larguraLonge }, dNear: { value: o.distPerto }, dFar: { value: o.distLonge },
      creaseScale: { value: o.dobra }, depthLo: { value: o.saltoDe }, depthHi: { value: o.saltoAte },
      cosLo: { value: Math.cos(o.anguloDe * Math.PI / 180) }, cosHi: { value: Math.cos(o.anguloAte * Math.PI / 180) },
      concaveGain: { value: o.concavo }, farOpacity: { value: o.opacidadeLonge },
      fadeNear: { value: o.someDe }, fadeFar: { value: o.someAte }, strength: { value: o.forca }, pxScale: { value: 1 },
      fogRange: { value: new THREE.Vector2(0, 0) }, fogStart: { value: 60 },
    } });
    this.junta = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: JUNTA_FRAG, depthTest: false, depthWrite: false, uniforms: {
      inputBuffer: { value: null }, tMask: { value: this.mascaraRT.texture }, texel: { value: texel },
      inkColor: { value: new THREE.Color(o.cor) }, fogColor: { value: new THREE.Color() }, fogInk: { value: 0.3 },
    } });
    this.quad = new FullScreenQuad(this.mascara);
    this.limpa = new THREE.Color();
  }
  tamanho(w, h) {
    this.rt.setSize(w, h); this.mascaraRT.setSize(w, h);
    this.texel.set(1 / w, 1 / h);
    this.mascara.uniforms.pxScale.value = h / 1920;
  }
  /** `forca` 0 = sem contorno (o passe nem roda). */
  forca(v) { this.mascara.uniforms.strength.value = v; }
  /** A cena desenhada (`entrada`, com a profundidade `prof`) com o contorno, escrita em `saida`. */
  desenhar(renderer, cena, cam, entrada, prof, saida) {
    const autoClear = renderer.autoClear, sombraAuto = renderer.shadowMap.autoUpdate;
    const mascara = cam.layers.mask, troca = cena.overrideMaterial, fundo = cena.background;
    renderer.getClearColor(this.limpa); const alfa = renderer.getClearAlpha();
    renderer.autoClear = false;
    // 1) só o mundo: normais + profundidade (sem personagens, céu, nuvens; as sombras não são refeitas)
    cam.layers.disable(SEM_TINTA);
    cena.overrideMaterial = this.normal; cena.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.rt); renderer.clear(true, true, false);
    renderer.render(cena, cam);
    cam.layers.mask = mascara; cena.overrideMaterial = troca; cena.background = fundo;
    renderer.shadowMap.autoUpdate = sombraAuto;
    renderer.setClearColor(this.limpa, alfa);
    // 2) a máscara das linhas
    const u = this.mascara.uniforms, e = cam.projectionMatrix.elements;
    u.cNear.value = cam.near; u.cFar.value = cam.far; u.p00.value = e[0]; u.p11.value = e[5];
    u.tMainDepth.value = prof;
    const neblina = cena.fog;
    if (neblina && neblina.isFog) { u.fogRange.value.set(neblina.near, neblina.far); this.junta.uniforms.fogColor.value.copy(neblina.color); }
    else u.fogRange.value.set(0, 0);
    this.quad.material = this.mascara;
    renderer.setRenderTarget(this.mascaraRT); this.quad.render(renderer);
    // 3) a linha sobre a cena
    this.junta.uniforms.inputBuffer.value = entrada;
    this.quad.material = this.junta;
    renderer.setRenderTarget(saida); this.quad.render(renderer);
    renderer.autoClear = autoClear;
  }
}

// ---------------------------------------------------------------- foco de lente
const FOCO_FRAG = `
#include <packing>
uniform sampler2D inputBuffer;
uniform sampler2D depthBuffer;
uniform vec2 resolution;
uniform vec2 texelSize;
uniform float cameraNear;
uniform float cameraFar;
uniform float focus;
uniform float cInf;
uniform float nearScale;
uniform float maxCoC;
varying vec2 vUv;
#define GOLDEN 2.39996323
float getViewZ(float d) { return perspectiveDepthToViewZ(d, cameraNear, cameraFar); }
float readDepth(vec2 uv) { return texture2D(depthBuffer, uv).x; }
float cocAt(float d, float s) {
  float c = cInf * s * (1.0 - focus / max(d, 1e-3));
  if (c < 0.0) c *= nearScale;
  return clamp(c, -maxCoC * s, maxCoC * s);
}
float distAt(vec2 uv) { return -getViewZ(readDepth(uv)); }
void main() {
  vec2 uv = vUv;
  vec4 inputColor = texture2D(inputBuffer, uv);
  float s = resolution.y / 1920.0;
  float d0 = distAt(uv);
  float r0 = abs(cocAt(d0, s));
  float R = r0 * SPREAD;
  vec3 acc = inputColor.rgb; float wsum = 1.0;
  if (R > 0.5) {
    for (int i = 0; i < TAPS; i++) {
      float rr = sqrt((float(i) + 0.5) / float(TAPS)) * R;
      float a = float(i) * GOLDEN + ROT;
      vec2 suv = uv + vec2(cos(a), sin(a)) * rr * texelSize;
      float ds = distAt(suv);
      float rs = abs(cocAt(ds, s)) * SPREAD;
      if (ds > d0) rs = min(rs, R);
      float w = clamp(rs - rr + 0.5, 0.0, 1.0);
      acc += texture2D(inputBuffer, suv).rgb * w; wsum += w;
    }
  }
  vec3 col = acc / wsum;
#if NEAR_TAPS > 0
  float M = maxCoC * s;
  vec3 fg = vec3(0.0); float fw = 0.0, cov = 0.0;
  for (int i = 0; i < NEAR_TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * M;
    if (rr <= R) continue;
    float a = float(i) * GOLDEN + 1.0;
    vec2 suv = uv + vec2(cos(a), sin(a)) * rr * texelSize;
    float ds = distAt(suv);
    if (ds >= d0 * 0.97) continue;
    float rs = abs(cocAt(ds, s));
    float w = clamp(rs - rr + 0.5, 0.0, 1.0);
    fg += texture2D(inputBuffer, suv).rgb * w; fw += w;
    cov += w * (M * M) / max(rs * rs, 1.0);
  }
  if (fw > 0.0) col = mix(col, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));
#endif
  gl_FragColor = vec4(col, inputColor.a);
}`;

const PRE = { TAPS: 16, SPREAD: '0.2870', NEAR_TAPS: 0, ROT: '0.6100' };
const PRINCIPAL = { TAPS: 64, SPREAD: '0.9580', NEAR_TAPS: 32, ROT: '0.0000' };

export class Foco {
  constructor({ maxCoC = 24, nearScale = 1.2 } = {}) {
    this.resolucao = new THREE.Vector2(1, 1); this.texel = new THREE.Vector2(1, 1);
    const mat = defines => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FOCO_FRAG, defines, depthTest: false, depthWrite: false, uniforms: {
      inputBuffer: { value: null }, depthBuffer: { value: null }, resolution: { value: this.resolucao }, texelSize: { value: this.texel },
      cameraNear: { value: 0.2 }, cameraFar: { value: 1500 }, focus: { value: 10 }, cInf: { value: 0 },
      nearScale: { value: nearScale }, maxCoC: { value: maxCoC },
    } });
    this.pre = mat(PRE); this.principal = mat(PRINCIPAL);
    this.quad = new FullScreenQuad(this.pre);
  }
  tamanho(w, h) { this.resolucao.set(w, h); this.texel.set(1 / w, 1 / h); }
  /** `cInf` < 0,25 px = sem foco (os passes nem rodam: devolve false). */
  desenhar(renderer, cam, foco, cInf, prof, a, b) {
    if (!(cInf >= 0.25)) return false;
    for (const m of [this.pre, this.principal]) {
      const u = m.uniforms; u.depthBuffer.value = prof; u.cameraNear.value = cam.near; u.cameraFar.value = cam.far;
      u.focus.value = foco; u.cInf.value = cInf;
    }
    this.pre.uniforms.inputBuffer.value = a.texture; this.quad.material = this.pre;
    renderer.setRenderTarget(b); this.quad.render(renderer);
    this.principal.uniforms.inputBuffer.value = b.texture; this.quad.material = this.principal;
    renderer.setRenderTarget(a); this.quad.render(renderer);
    return true;
  }
}

// ---------------------------------------------------------------- tom neutro + cor da luz
/** A curva (7 nós fixos em KX), a saturação de sombra/meio/luz, o matiz (Cb, Cr) por zona e a vinheta. */
export const CORES = {
  dia: { ky: [0, 0.1, 0.28, 0.6, 0.835, 0.945, 1], sat: [1.0, 1.05, 1.0], tintS: [0.01, 0.002], tintM: [0, 0], tintH: [0.006, 0], vig: [0.12, 0.45] },
  dourado: { ky: [0, 0.09, 0.245, 0.54, 0.8, 0.93, 1], sat: [1.0, 1.12, 1.15], tintS: [0.02, 0.002], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.2, 0.4] },
  // o interior de dia (nossa): S um pouco mais funda que o dia, sombra fria, luz quente, vinheta
  sala: { ky: [0, 0.085, 0.25, 0.55, 0.81, 0.935, 1], sat: [0.98, 1.08, 1.06], tintS: [0.025, -0.004], tintM: [0.002, 0.003], tintH: [-0.012, 0.009], vig: [0.2, 0.4] },
  // noite (nossa): S mais funda, azul nas sombras e no meio, um pouco menos de cor, vinheta forte
  noite: { ky: [0, 0.075, 0.22, 0.5, 0.77, 0.91, 1], sat: [0.9, 0.95, 0.95], tintS: [0.035, -0.006], tintM: [0.018, -0.004], tintH: [0, 0], vig: [0.26, 0.38] },
};
const KX = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
function tangentes(ky) {
  const n = KX.length, h = [], d = [], m = new Array(n).fill(0);
  for (let k = 0; k < n - 1; k++) { h.push(KX[k + 1] - KX[k]); d.push((ky[k + 1] - ky[k]) / h[k]); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let k = 1; k < n - 1; k++) {
    if (d[k - 1] * d[k] <= 0) { m[k] = 0; continue; }
    const w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1];
    m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k]);
  }
  return m;
}
const tintRGB = (cb, cr, v) => v.set(cr * 1.5748, cb * -0.18733 + cr * -0.46813, cb * 1.8556);

const SAIDA_FRAG = `
uniform sampler2D inputBuffer;
uniform float exposicao;
uniform float gradeKy[7];
uniform float gradeKm[7];
uniform vec3 gradeSat;
uniform vec3 gradeTintS;
uniform vec3 gradeTintM;
uniform vec3 gradeTintH;
uniform vec2 gradeVig;
uniform float gradeAmount;
uniform float clarao;
varying vec2 vUv;
vec3 neutro(vec3 color) {
  const float StartCompression = 0.8 - 0.04;
  const float Desaturation = 0.15;
  color *= exposicao;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < StartCompression) return color;
  float d = 1.0 - StartCompression;
  float newPeak = 1.0 - d * d / (peak + d - StartCompression);
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / (Desaturation * (peak - newPeak) + 1.0);
  return mix(color, vec3(newPeak), g);
}
vec3 srgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
float hermite(float v, float x0, float x1, float y0, float y1, float m0, float m1) {
  float h = x1 - x0, t = (v - x0) / h, t2 = t * t, t3 = t2 * t;
  return (2.0 * t3 - 3.0 * t2 + 1.0) * y0 + (t3 - 2.0 * t2 + t) * h * m0 + (-2.0 * t3 + 3.0 * t2) * y1 + (t3 - t2) * h * m1;
}
float curva(float v) {
  v = clamp(v, 0.0, 1.0);
  if (v < 0.1)  return hermite(v, 0.0, 0.1, gradeKy[0], gradeKy[1], gradeKm[0], gradeKm[1]);
  if (v < 0.25) return hermite(v, 0.1, 0.25, gradeKy[1], gradeKy[2], gradeKm[1], gradeKm[2]);
  if (v < 0.5)  return hermite(v, 0.25, 0.5, gradeKy[2], gradeKy[3], gradeKm[2], gradeKm[3]);
  if (v < 0.75) return hermite(v, 0.5, 0.75, gradeKy[3], gradeKy[4], gradeKm[3], gradeKm[4]);
  if (v < 0.9)  return hermite(v, 0.75, 0.9, gradeKy[4], gradeKy[5], gradeKm[4], gradeKm[5]);
  return hermite(v, 0.9, 1.0, gradeKy[5], gradeKy[6], gradeKm[5], gradeKm[6]);
}
void main() {
  vec4 entrada = texture2D(inputBuffer, vUv);
  vec3 src = srgb(neutro(entrada.rgb));
  vec3 c = vec3(curva(src.r), curva(src.g), curva(src.b));
  const vec3 W = vec3(0.2126, 0.7152, 0.0722);
  float y = dot(c, W);
  float wS = 1.0 - smoothstep(0.0, 0.55, y);
  float wH = smoothstep(0.45, 1.0, y);
  float wM = 1.0 - wS - wH;
  float s = gradeSat.y + (gradeSat.x - gradeSat.y) * wS + (gradeSat.z - gradeSat.y) * wH;
  c = vec3(y) + s * (c - vec3(y));
  c += wS * gradeTintS + wM * gradeTintM + wH * gradeTintH;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p) * 0.70710678;
  c *= 1.0 - gradeVig.x * smoothstep(gradeVig.y, 1.0, r);
  c = clamp(c, 0.0, 1.0);
  vec3 o = mix(src, c, gradeAmount);
  o = mix(o, vec3(1.0), clarao);
  gl_FragColor = vec4(o, 1.0);
}`;

export class Saida {
  constructor() {
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SAIDA_FRAG, depthTest: false, depthWrite: false, uniforms: {
      inputBuffer: { value: null }, exposicao: { value: 1 },
      gradeKy: { value: CORES.dia.ky.slice() }, gradeKm: { value: tangentes(CORES.dia.ky) },
      gradeSat: { value: new THREE.Vector3() }, gradeTintS: { value: new THREE.Vector3() }, gradeTintM: { value: new THREE.Vector3() },
      gradeTintH: { value: new THREE.Vector3() }, gradeVig: { value: new THREE.Vector2() }, gradeAmount: { value: 1 }, clarao: { value: 0 },
    } });
    this.quad = new FullScreenQuad(this.mat);
    this.cor('dia');
  }
  /** A cor de uma luz, ou a mistura de duas (`para`, `t` de 0 a 1: o pôr do sol chegando). */
  cor(de, para = null, t = 0) {
    const p = CORES[de] || CORES.dia, q = para ? CORES[para] || CORES.dia : null, L = (a, b) => (q ? a + (b - a) * t : a);
    const ky = p.ky.map((v, i) => L(v, q ? q.ky[i] : v)), u = this.mat.uniforms;
    u.gradeKy.value = ky; u.gradeKm.value = tangentes(ky);
    u.gradeSat.value.set(...p.sat.map((v, i) => L(v, q ? q.sat[i] : v)));
    const par = k => [L(p[k][0], q ? q[k][0] : 0), L(p[k][1], q ? q[k][1] : 0)];
    tintRGB(...par('tintS'), u.gradeTintS.value); tintRGB(...par('tintM'), u.gradeTintM.value); tintRGB(...par('tintH'), u.gradeTintH.value);
    u.gradeVig.value.set(...par('vig'));
  }
  desenhar(renderer, entrada, { exposicao = 1, clarao = 0 } = {}) {
    const u = this.mat.uniforms; u.inputBuffer.value = entrada; u.exposicao.value = exposicao; u.clarao.value = clarao;
    renderer.setRenderTarget(null); this.quad.render(renderer);
  }
}

// ---------------------------------------------------------------- a cadeia
/**
 * O acabamento de um palco. `desenhar(cena, camera, op)`: `op.foco` (metros até o plano em foco, ao longo do olhar
 * da câmera; ou um ponto THREE.Vector3/Object3D), `op.desfoque` (raio do disco no infinito, px de 1080×1920; 0 =
 * nítido), `op.cor` ('dia' | 'dourado' | 'noite'), `op.corPara` + `op.corT` (a passagem de uma luz pra outra),
 * `op.clarao` (0..1, o clarão branco), `op.exposicao`, `op.tinta` (0..1, a força do contorno), `op.brilho` (o brilho
 * do que emite luz; 0 = sem), `op.fundo` (a cor de limpeza, atrás do céu).
 */
export function criarAcabamento(renderer) {
  const rtCor = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples: 4, generateMipmaps: false, depthBuffer: true,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const alvo = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: false, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const a = alvo(), b = alvo();
  const tinta = new Tinta(), foco = new Foco(), saida = new Saida();
  const brilho = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.6, 1.0);
  const tam = new THREE.Vector2(), olhar = new THREE.Vector3(), ponto = new THREE.Vector3(), limpa = new THREE.Color();
  let W = 0, H = 0, corAtual = '';

  function medir() {
    renderer.getDrawingBufferSize(tam);
    const w = Math.max(1, Math.round(tam.x)), h = Math.max(1, Math.round(tam.y));
    if (w === W && h === H) return;
    W = w; H = h;
    rtCor.setSize(w, h); a.setSize(w, h); b.setSize(w, h);
    tinta.tamanho(w, h); foco.tamanho(w, h);
    brilho.setSize(w, h);
  }
  function distanciaDoFoco(cam, f) {
    if (typeof f === 'number') return Math.max(0.3, f);
    if (f && f.isObject3D) f.getWorldPosition(ponto); else if (f && f.isVector3) ponto.copy(f); else if (Array.isArray(f) && f.length === 3) ponto.set(f[0], f[1], f[2]); else return 10;
    cam.getWorldDirection(olhar);
    return Math.max(0.3, ponto.sub(cam.position).dot(olhar));
  }
  return {
    desenhar(cena, cam, op = {}) {
      medir();
      if (!renderer.shadowMap.enabled) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
      cam.layers.enable(SEM_TINTA);
      const chave = (op.cor || 'dia') + '|' + (op.corPara || '') + '|' + (op.corT || 0);
      if (chave !== corAtual) { saida.cor(op.cor || 'dia', op.corPara || null, op.corT || 0); corAtual = chave; }
      // 1) a cena, em luz linear (o tom vem no fim)
      renderer.getClearColor(limpa); const alfa = renderer.getClearAlpha();
      renderer.setClearColor(op.fundo != null ? op.fundo : 0xcfe3f2, 1);
      renderer.setRenderTarget(rtCor); renderer.clear(true, true, true);
      renderer.render(cena, cam);
      renderer.setClearColor(limpa, alfa);
      // 2) o contorno (a: a cena com tinta)
      const forcaTinta = op.tinta != null ? op.tinta : 1;
      if (forcaTinta > 0) { tinta.forca(forcaTinta); tinta.desenhar(renderer, cena, cam, rtCor.texture, rtCor.depthTexture, a); }
      else copiar(renderer, rtCor.texture, a);
      // 3) o foco
      foco.desenhar(renderer, cam, distanciaDoFoco(cam, op.foco), op.desfoque || 0, rtCor.depthTexture, a, b);
      // 4) o brilho, somado em `a`
      const forcaBrilho = op.brilho != null ? op.brilho : 0.5;
      if (forcaBrilho > 0) { brilho.strength = forcaBrilho; brilho.render(renderer, null, a, 0, false); }
      // 5) tom, cor, vinheta, clarão -> tela
      saida.desenhar(renderer, a.texture, { exposicao: op.exposicao || 1, clarao: op.clarao || 0 });
    },
    dispose() {
      rtCor.depthTexture && rtCor.depthTexture.dispose(); rtCor.dispose(); a.dispose(); b.dispose();
      tinta.rt.depthTexture && tinta.rt.depthTexture.dispose(); tinta.rt.dispose(); tinta.mascaraRT.dispose(); brilho.dispose();
    },
  };
}

const COPIA = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }', depthTest: false, depthWrite: false, uniforms: { t: { value: null } } });
const quadCopia = new FullScreenQuad(COPIA);
function copiar(renderer, textura, destino) { COPIA.uniforms.t.value = textura; renderer.setRenderTarget(destino); quadCopia.render(renderer); }
