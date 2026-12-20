/*
 * O jeito FOFINHO do Desenho animado (tikeditor, 2026-12-20): a mesma cena com cara de filme 3D de criança. Sem contorno
 * de tinta: tudo tem volume, a luz da janela é quente e a sombra é macia e colorida, a pele deixa a luz passar, a malha
 * tem ponto, os cantos dos móveis são redondos. Escolhido por `kit.desenho.mundo(cena, { jeito: 'fofinho' })`.
 *
 * Aqui ficam a luz, os materiais, a troca das peças do cenário e o acabamento; os personagens ficam em
 * fofinho_corpo.js. Nada disto roda numa cena sem o campo `jeito`: o palco (palco.js) escolhe por cena.
 * Tudo depende só do que a cena e a câmera são no quadro: o mesmo segundo dá o mesmo quadro, em qualquer ordem.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LFB } from './tom.js';
import { SEM_TINTA, Foco, Saida, CORES, VERT } from './acabamento.js';
import { ctex } from './pintura.js';

/* ---------------- a luz ----------------
 * chave: o sol (quente, entra pela janela); ceu e chao: a luz que vem de cima e a que volta do piso (nunca cinza: é o que
 * tira a cara de boneco de plástico); frente: a luz fraca de quem filma, para o rosto nunca apagar; rim: o fio de luz
 * na borda, que solta a pessoa do fundo. Multiplicadores lineares da cor do material. */
const LUZ_FOFA = {
  sala: { chave: [1.18, 0.96, 0.7], ceu: [0.36, 0.38, 0.46], chao: [0.36, 0.26, 0.22], frente: [0.2, 0.175, 0.165], rim: [0.62, 0.52, 0.42], pontos: 0.16, janela: 1 },
  dia: { chave: [1.55, 1.34, 1.02], ceu: [0.44, 0.5, 0.64], chao: [0.34, 0.28, 0.22], frente: [0.12, 0.11, 0.1], rim: [0.6, 0.6, 0.6], pontos: 0.15 },
  dourado: { chave: [1.75, 0.98, 0.5], ceu: [0.42, 0.33, 0.48], chao: [0.4, 0.22, 0.18], frente: [0.14, 0.1, 0.1], rim: [1.1, 0.66, 0.36], pontos: 0.4 },
  noite: { chave: [0.34, 0.42, 0.74], ceu: [0.15, 0.18, 0.36], chao: [0.13, 0.1, 0.17], frente: [0.11, 0.1, 0.13], rim: [0.36, 0.44, 0.8], pontos: 1 },
};
const U = {
  uChave: { value: new THREE.Vector3() }, uCeuF: { value: new THREE.Vector3() }, uChaoF: { value: new THREE.Vector3() },
  uFrente: { value: new THREE.Vector3() }, uRim: { value: new THREE.Vector3() }, uPontosF: { value: 0.2 },
  uJanela: { value: 0 }, // o sol entrando por uma janela (o desenho dos vidros no chão e na parede)
  uLadoSombra: { value: 9.6 }, // o lado da área da sombra, em metros
};
function aplicarLuz(nome) {
  const L = LUZ_FOFA[nome] || LUZ_FOFA.dia;
  U.uChave.value.set(...L.chave); U.uCeuF.value.set(...L.ceu); U.uChaoF.value.set(...L.chao);
  U.uFrente.value.set(...L.frente); U.uRim.value.set(...L.rim); U.uPontosF.value = L.pontos; U.uJanela.value = L.janela || 0;
}

/* A cor final: o tom neutro de sempre com uma curva mais aberta (a sombra nunca fecha em preto), quente no claro. */
Object.assign(CORES, {
  fofo_sala: { ky: [0, 0.112, 0.285, 0.575, 0.815, 0.935, 1], sat: [1.06, 1.04, 1.0], tintS: [0.004, 0.012], tintM: [-0.004, 0.004], tintH: [-0.014, 0.006], vig: [0.13, 0.45] },
  fofo_dia: { ky: [0, 0.108, 0.275, 0.56, 0.805, 0.93, 1], sat: [1.1, 1.08, 1.02], tintS: [0.008, 0.006], tintM: [0, 0.002], tintH: [-0.006, 0.002], vig: [0.1, 0.45] },
  fofo_dourado: { ky: [0, 0.105, 0.27, 0.555, 0.8, 0.93, 1], sat: [1.1, 1.12, 1.08], tintS: [0.012, 0.01], tintM: [-0.004, 0.004], tintH: [-0.016, 0.008], vig: [0.16, 0.42] },
  fofo_noite: { ky: [0, 0.1, 0.26, 0.54, 0.79, 0.92, 1], sat: [1.05, 1.05, 1.0], tintS: [0.02, 0.0], tintM: [0.008, 0], tintH: [0, 0], vig: [0.2, 0.4] },
});

/* ---------------- o material ----------------
 * Um Lambert do three com a conta da luz trocada: o sol com terminador largo (na pele, o vermelho passa mais longe: a
 * luz atravessa), o céu e o chão, o brilho largo de quem reflete a janela, o fio de luz da borda e o relevo de cada
 * coisa (o ponto da malha, o fio do cabelo). `tipo` escolhe o ramo na compilação. */
const TIPOS = { brinquedo: 0, pele: 1, malha: 2, cabelo: 3, parede: 4, madeira: 5, metal: 6, olho: 7, pano: 8, rosto: 9, palpebra: 10 };

const PARS = /* glsl */ `
uniform vec3 uChave; uniform vec3 uCeuF; uniform vec3 uChaoF; uniform vec3 uFrente; uniform vec3 uRim;
uniform float uPontosF; uniform float uLadoSombra; uniform float uJanela;
uniform mat3 normalMatrix;
varying vec3 vObj; varying vec3 vCru; varying vec2 vT;
float gTan = 0.0;
float ruido3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  #define HH(a) fract(sin(dot(a, vec3(127.1, 311.7, 74.7))) * 43758.5453)
  return mix(mix(mix(HH(i), HH(i + vec3(1,0,0)), f.x), mix(HH(i + vec3(0,1,0)), HH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(HH(i + vec3(0,0,1)), HH(i + vec3(1,0,1)), f.x), mix(HH(i + vec3(0,1,1)), HH(i + vec3(1,1,1)), f.x), f.y), f.z);
}
/* o relevo: uma altura (metros) em função do ponto do objeto, ou do tubo (a volta, o comprimento); a normal vira pela
   inclinação dela */
#ifdef TUBO
vec3 lugar() { return vec3(vT.x, vT.y, 0.0); }
#define VOLTA(p) (p.x)
#define AO_LONGO(p) (p.y)
#define SOLTO(p) vec3(cos(p.x * 6.28318) * 0.05, p.y, sin(p.x * 6.28318) * 0.05)
#else
vec3 lugar() { return vObj; }
#define VOLTA(p) (atan(p.x, p.z) / 6.28318)
#define AO_LONGO(p) (p.y)
#define SOLTO(p) (p)
#endif
#if TIPO == 2
#define RELEVO 1.0
#define SOME vec2(0.0024, 0.0065)
float altura(vec3 p) {
  // o ponto da malha: colunas de "V"
  float s = abs(fract(VOLTA(p) * uMalha.x) - 0.5) * 2.0, v = AO_LONGO(p) * uMalha.y + s * 0.5;
  float fio = sqrt(max(0.0, 1.0 - pow(abs(s - 0.5) * 2.0, 2.0)));
  return fio * (0.6 + 0.4 * cos(6.28318 * v)) * 0.0021;
}
#elif TIPO == 3
#define RELEVO 1.0
#define SOME vec2(0.002, 0.006)
float altura(vec3 p) {
  float a = atan(p.x, p.z);
  return (sin(a * 46.0 + p.y * 18.0 + 2.5 * sin(p.y * 31.0)) * 0.6 + sin(a * 97.0 - p.y * 25.0) * 0.4) * 0.0006 * smoothstep(0.0, 0.06, length(p.xz));
}
#elif TIPO == 8
#define RELEVO 1.0
#define SOME vec2(0.006, 0.02)
float altura(vec3 p) { p = SOLTO(p); return ruido3(p * vec3(24.0, 8.0, 24.0)) * 0.0062 + ruido3(p * 620.0) * 0.00028; }
#endif
#ifdef RELEVO
vec3 comRelevo(vec3 N, vec3 P) {
  vec3 c = lugar(), dx = dFdx(c), dy = dFdy(c), px = dFdx(P), py = dFdy(P);
  #ifdef TUBO
    dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
  #endif
  float forca = RELEVO * (1.0 - smoothstep(SOME.x, SOME.y, max(length(px), length(py))));
  if (forca <= 0.001) return N;
  float h = altura(c), hx = altura(c + dx) - h, hy = altura(c + dy) - h;
  vec3 r1 = cross(py, N), r2 = cross(N, px); float det = dot(px, r1);
  return normalize(abs(det) * N - sign(det) * forca * (hx * r1 + hy * r2));
}
#else
vec3 comRelevo(vec3 N, vec3 P) { return N; }
#endif
`;

/* A sombra macia: procura quem tapa o sol ali e abre a beira conforme a distância dele (perto, firme; longe, larga). O
 * plano de quem recebe corrige a comparação de cada amostra: sem isso, o chão se enchia de riscos. */
const SOMBRA = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
/* uma janela de quatro vidros, de beira macia */
float vidros(vec2 j, vec2 h) { vec2 f = abs(j) - h; return smoothstep(0.1, -0.1, max(f.x, f.y)) * mix(0.25, 1.0, smoothstep(0.015, 0.1, abs(j.x)) * smoothstep(0.015, 0.1, abs(j.y))); }
vec2 espiral(int i, float n) { float r = sqrt((float(i) + 0.5) / n), a = float(i) * 2.39996323; return vec2(cos(a), sin(a)) * r; }
float comparaLiso(sampler2D m, vec2 uv, vec2 tam, float z) {
  vec2 t = 1.0 / tam, f = fract(uv * tam - 0.5), b = (floor(uv * tam - 0.5) + 0.5) * t;
  float a00 = step(z, unpackRGBAToDepth(texture2D(m, b))), a10 = step(z, unpackRGBAToDepth(texture2D(m, b + vec2(t.x, 0.0))));
  float a01 = step(z, unpackRGBAToDepth(texture2D(m, b + vec2(0.0, t.y)))), a11 = step(z, unpackRGBAToDepth(texture2D(m, b + t)));
  return mix(mix(a00, a10, f.x), mix(a01, a11, f.x), f.y);
}
float sombraFofa(sampler2D m, vec2 tam, float bias, float raio, vec4 c) {
  vec3 p = c.xyz / c.w; p.z += bias;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  vec3 dx = dFdx(p), dy = dFdy(p); float det = dx.x * dy.y - dx.y * dy.x;
  vec2 inc = abs(det) > 1e-12 ? vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det : vec2(0.0);
  float teto = gTan * uLadoSombra / 139.0; float li = length(inc); if (li > teto) inc *= teto / li;
  float busca = 0.11 / uLadoSombra, soma = 0.0, n = 0.0;
  // cada achado pesa menos na beira da busca e conta aos poucos: sem degrau (quem tapa é pequeno: um dedo, uma bolinha)
  for (int i = 0; i < 16; i++) { vec2 o = espiral(i, 16.0); float w = 1.05 - dot(o, o); o *= busca; float k = p.z + dot(inc, o) - 0.0002 - unpackRGBAToDepth(texture2D(m, p.xy + o)); w *= clamp(k / 0.0002, 0.0, 1.0); soma += w * k; n += w; }
  if (n < 0.01) return 1.0;
  float dist = (soma / n + 0.0002) * 139.0;
  float r = clamp(dist * 0.13, 0.014, 0.11) / uLadoSombra, v = 0.0;
  for (int i = 0; i < 22; i++) { vec2 o = espiral(i, 22.0) * r; v += comparaLiso(m, p.xy + o, tam, p.z + dot(inc, o)); }
  return mix(1.0, v / 22.0, clamp(n / 1.2, 0.0, 1.0));
}
#endif
`;
const LUZES_F = LFB.replace('getShadow( directionalShadowMap[ i ]', 'sombraFofa( directionalShadowMap[ i ]');
if (!LUZES_F.includes('sombraFofa(')) throw new Error('fofinho.js: o lights_fragment_begin do three mudou');

/* O rosto pintado na própria pele: a boca (um desenho contínuo, que abre e fecha sem trocar de figura), as bochechas e a
 * sombra de dentro da órbita. Em metros da cabeça. */
const ROSTO = /* glsl */ `
#if TIPO == 9 || TIPO == 10
uniform vec4 uBoca;    // x, y do meio, meia largura, curva (para cima = sorriso)
uniform vec4 uAbre;    // para cima, para baixo, dentes, língua
uniform vec4 uMais;    // onda (nervoso), rubor, dentes cerrados, o lado do sorriso
uniform vec3 uOlhosEm; // x, y dos olhos, o raio da órbita
float gDentro = 0.0; float gLabio = 0.0; vec2 gLabioDir = vec2(0.0);
void pintarRosto(inout vec3 cor, vec3 q) {
  if (q.z < 0.0) return;
  vec3 pele = cor;
  // a órbita e as bochechas
  for (int s = -1; s <= 1; s += 2) {
    vec2 o = (q.xy - vec2(float(s) * uOlhosEm.x, uOlhosEm.y)) / vec2(uOlhosEm.z, uOlhosEm.z * 1.12);
    cor *= mix(vec3(1.0), vec3(0.93, 0.8, 0.77), 0.75 * exp(-dot(o, o) * 1.1));
    vec2 b = (q.xy - vec2(float(s) * uOlhosEm.x * 1.62, uOlhosEm.y - 0.066)) / vec2(0.05, 0.038);
    cor = mix(cor, pele * vec3(1.02, 0.62, 0.55), uMais.y * exp(-dot(b, b)));
  }
  cor = mix(cor, pele * vec3(1.02, 0.74, 0.68), 0.14 * exp(-dot(q.xy - vec2(0.0, uOlhosEm.y - 0.05), q.xy - vec2(0.0, uOlhosEm.y - 0.05)) / 0.0011));
  // a boca
  float x = (q.x - uBoca.x) / uBoca.z, f = max(1.0 - x * x, 0.0), r = sqrt(f);
  float c = uBoca.y + uBoca.w * (x * x) + uMais.w * x + uMais.x * sin(x * 7.5) * r;
  float fio = 0.0021 * (0.35 + 0.65 * r);
  float yu = c + max(uAbre.x * r, fio), yl = c - max(uAbre.y * pow(f, 0.46), fio);
  float aa = max(fwidth(q.y), 0.0004) * 1.1;
  float d = min(yu - q.y, q.y - yl);
  float cabe = 1.0 - smoothstep(1.0 - aa / uBoca.z, 1.0 + aa / uBoca.z, abs(x));
  float dentro = smoothstep(-aa, aa, d) * cabe;
  float alt = max(yu - yl, 1e-4), aberta = smoothstep(0.006, 0.014, alt);
  // o lábio: um friso um pouco mais rosado em volta, a sombra embaixo do lábio e a covinha nos cantos
  float fora = max(-d, 0.0) * step(abs(x), 1.0) + step(1.0, abs(x)) * 1.0;
  float labio = exp(-fora * fora / 0.00005) * cabe;
  cor = mix(cor, pele * vec3(0.93, 0.6, 0.57), 0.6 * labio);
  float baixo = (yl - 0.0125 - q.y) / 0.007; cor *= 1.0 - 0.13 * exp(-baixo * baixo) * smoothstep(1.0, 0.3, abs(x));
  vec2 cov = vec2((abs(q.x - uBoca.x) - uBoca.z * 1.07) / 0.0075, (q.y - (uBoca.y + uBoca.w)) / 0.011);
  cor *= mix(vec3(1.0), vec3(0.8, 0.58, 0.55), 0.75 * exp(-dot(cov, cov)) * smoothstep(0.003, 0.012, uBoca.w));
  // por dentro: escuro em cima, a língua embaixo, os dentes redondos
  vec3 in_ = mix(vec3(0.085, 0.012, 0.02), vec3(0.2, 0.03, 0.04), smoothstep(yu, yl, q.y));
  vec2 lg = vec2(x / 0.66, (q.y - (yl + alt * 0.1)) / (alt * 0.36 + 1e-4));
  in_ = mix(in_, vec3(0.72, 0.17, 0.17), uAbre.w * (1.0 - smoothstep(0.75, 1.0, length(lg))));
  float dt = smoothstep(-aa, aa, q.y - (yu - uAbre.z * (0.75 + 0.25 * f))) * smoothstep(0.97, 0.9, abs(x));
  in_ = mix(in_, vec3(0.93, 0.89, 0.82), dt * step(0.0005, uAbre.z));
  // os dentes cerrados: cheio de dentes, com o risco do meio
  float risco = smoothstep(0.0, aa * 1.6, abs(q.y - (yu + yl) * 0.5)) * smoothstep(0.0, aa * 1.6, abs(fract(x * 3.0 + 0.5) - 0.5) * uBoca.z / 3.0);
  in_ = mix(in_, mix(vec3(0.55, 0.42, 0.4), vec3(0.93, 0.89, 0.82), risco), uMais.z);
  vec3 linha = pele * vec3(0.27, 0.085, 0.085);
  cor = mix(cor, mix(linha, in_, aberta), dentro);
  gDentro = dentro * aberta;
}
#endif
#if TIPO == 10
/* A pálpebra é a pele do rosto levantada pelo olho: a mesma pintura, no mesmo lugar, e na beirada a mesma curva. Sem isso
   aparecia a emenda da bolinha com o rosto: uma mancha em volta do olho fechado. */
uniform mat4 uCab;       // a cabeça no mundo
uniform sampler2D uPele; // a pele em volta do olho: a normal (xyz) e a fundura (w), no espaço da cabeça
varying vec3 vCab;
float gSolta = 0.0;      // 0 na beirada (rente ao rosto), 1 no alto da pálpebra
vec3 normalDaPalpebra(vec3 n) {
  vec4 p = texture2D(uPele, (vec2(abs(vCab.x), vCab.y) - vec2(PELE_X, PELE_Y)) / PELE_LADO);
  gSolta = smoothstep(0.0, 0.0125, vCab.z - p.w);
  vec3 f = mat3(viewMatrix) * (mat3(uCab) * vec3(p.x * (vCab.x < 0.0 ? -1.0 : 1.0), p.yz));
  f = normalize(f);
  // a parte que olha para baixo (a pálpebra de baixo, com o olho meio aberto) fica quase rente: escura, vira olheira
  gSolta *= 1.0 - 0.8 * smoothstep(0.0, 0.45, dot(f - n, normalize(mat3(viewMatrix) * (mat3(uCab) * vec3(0.0, 1.0, 0.0)))));
  return normalize(mix(f, n, gSolta));
}
#endif
#if TIPO == 7
uniform vec3 uIris; uniform vec4 uOlhar; // para onde olha (x, y), o tamanho da íris, o da pupila
float gBrilho = 0.0;
void pintarOlho(inout vec3 cor, vec3 p) {
  vec3 n = normalize(p), g = normalize(vec3(uOlhar.xy, 1.0));
  float a = acos(clamp(dot(n, g), -1.0, 1.0)), aa = fwidth(a) * 1.2, R = uOlhar.z;
  vec3 e = n - g * dot(n, g); float al = e.y / max(length(e), 1e-4), ang = atan(e.y, e.x);
  cor = vec3(0.96, 0.95, 0.93);
  float u = a / R;
  vec3 iris = uIris * mix(0.5, 1.75, smoothstep(0.75, -0.95, al * min(u, 1.0)));
  iris *= 0.86 + 0.2 * sin(ang * 23.0 + 3.0 * sin(ang * 7.0)) * smoothstep(0.35, 0.8, u);
  iris = mix(iris, uIris * 0.16, smoothstep(0.78, 1.0, u));
  cor = mix(iris, cor, smoothstep(-aa, aa, a - R));
  cor = mix(vec3(0.012, 0.009, 0.012), cor, smoothstep(-aa, aa, a - R * uOlhar.w));
  // as luzinhas: a da janela (grande) e a do chão (pequena); presas à luz, não ao olhar
  vec2 b1 = (n.xy - vec2(uOlhar.x * 0.5 - 0.25, uOlhar.y * 0.5 + 0.3)), b2 = (n.xy - vec2(uOlhar.x * 0.5 + 0.2, uOlhar.y * 0.5 - 0.25));
  gBrilho = (1.0 - smoothstep(0.125, 0.125 + aa, length(b1 * vec2(1.0, 0.86)))) + 0.75 * (1.0 - smoothstep(0.055, 0.055 + aa, length(b2)));
  gBrilho *= step(0.0, n.z);
}
#endif
`;

const LUZ = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 N = comRelevo(geometryNormal, -vViewPosition), V = geometryViewDir, L = directionalLights[ 0 ].direction;
  vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 alb = diffuseColor.rgb;
  float nl = dot(N, L), nv = clamp(dot(N, V), 0.0, 1.0), up = 0.5 + 0.5 * dot(N, upV);
  #if TIPO == 1 || TIPO == 9 || TIPO == 10
    const vec3 W = vec3(0.46, 0.26, 0.2); const vec3 PEN = vec3(0.72, 1.0, 1.12); const float RUG = 0.52; const float F0 = 0.035; const float PELO = 0.22;
  #elif TIPO == 2 || TIPO == 8
    const vec3 W = vec3(0.3, 0.27, 0.25); const vec3 PEN = vec3(0.9, 1.0, 1.05); const float RUG = 0.95; const float F0 = 0.015; const float PELO = 0.5;
  #elif TIPO == 3
    const vec3 W = vec3(0.3, 0.25, 0.22); const vec3 PEN = vec3(0.9, 1.0, 1.05); const float RUG = 0.6; const float F0 = 0.03; const float PELO = 0.3;
  #elif TIPO == 4
    const vec3 W = vec3(0.2); const vec3 PEN = vec3(0.82, 1.0, 1.1); const float RUG = 1.0; const float F0 = 0.0; const float PELO = 0.0;
  #elif TIPO == 5
    const vec3 W = vec3(0.16); const vec3 PEN = vec3(0.85, 1.0, 1.08); const float RUG = 0.36; const float F0 = 0.03; const float PELO = 0.0;
  #elif TIPO == 6
    const vec3 W = vec3(0.1); const vec3 PEN = vec3(1.0); const float RUG = 0.3; const float F0 = 0.5; const float PELO = 0.0;
  #elif TIPO == 7
    const vec3 W = vec3(0.6); const vec3 PEN = vec3(0.6); const float RUG = 0.08; const float F0 = 0.04; const float PELO = 0.0;
  #else
    const vec3 W = vec3(0.22, 0.18, 0.16); const vec3 PEN = vec3(0.86, 1.0, 1.06); const float RUG = 0.46; const float F0 = 0.035; const float PELO = 0.1;
  #endif
  vec3 sol = clamp((vec3(nl) + W) / (1.0 + W), 0.0, 1.0); sol = sol * mix(sol, vec3(1.0), 0.45);
  // o lado que já virou do sol não precisa da sombra dele mesmo (ela serrilhava ali)
  sunVis = mix(1.0, sunVis, smoothstep(-0.02, 0.24, dot(geometryNormal, L)));
  #if (TIPO == 4 || TIPO == 5) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if (uJanela > 0.0) {
    // o sol entra por uma janela grande: a parede e o chão acendem só no desenho dos vidros (a beira macia)
    vec2 j = (vDirectionalShadowCoord[ 0 ].xy / vDirectionalShadowCoord[ 0 ].w - vec2(0.5, 0.475)) * uLadoSombra;
    float dentro = max(vidros(j - vec2(-0.95, 2.72), vec2(0.82, 0.66)), vidros(j - vec2(1.15, 0.02), vec2(0.78, 0.62)));
    sunVis *= mix(1.0, 0.52 + 0.62 * dentro, uJanela);
  }
  #endif
  #if TIPO == 1 || TIPO == 9 || TIPO == 10 || TIPO == 7
    sunVis = mix(1.0, sunVis, 0.78); // a pele espalha a luz: a sombra nela nunca corta duro
  #endif
  vec3 sombra = pow(vec3(clamp(sunVis, 0.0, 1.0)), PEN);
  vec3 amb = mix(uChaoF, uCeuF, smoothstep(0.05, 0.95, up)) + uFrente * (0.35 + 0.65 * nv);
  // a luz que bate e volta na própria cor: a sombra fica mais viva, nunca cinza
  vec3 vivo = mix(alb, alb * alb * 1.25, 0.35);
  #if TIPO == 1 || TIPO == 9 || TIPO == 10
    vivo = mix(alb, alb * alb * 1.1, 0.2) * vec3(1.14, 0.99, 0.97);
  #endif
  vec3 cor = alb * uChave * sol * sombra + vivo * amb;
  #if TIPO == 1 || TIPO == 9 || TIPO == 10
    float passa = smoothstep(-0.35, 0.02, nl) * (1.0 - smoothstep(0.02, 0.5, nl));
    cor += alb * uChave * vec3(0.13, 0.03, 0.018) * passa * (0.4 + 0.6 * sombra.r);
  #endif
  #if TIPO == 7
    cor = alb * (0.42 + 0.3 * uChave * sol * (0.4 + 0.6 * sombra) + amb * 0.6);
  #endif
  // o brilho: a janela refletida (larga e macia) e o sol
  vec3 R = reflect(-V, N); float f5 = pow(1.0 - nv, 5.0), F = F0 + (1.0 - F0) * f5 * (1.0 - RUG * 0.85);
  vec3 ceu = mix(uChaoF * 1.1, uCeuF * 1.9 + 0.12, smoothstep(-0.35 - RUG * 0.5, 0.35 + RUG * 0.5, dot(R, upV)));
  ceu += uChave * 1.5 * smoothstep(0.75 - RUG * 0.9, 0.97 - RUG * 0.2, dot(R, L)) * (1.0 - RUG * 0.7) * (0.3 + 0.7 * sunVis);
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0), e = 2.0 / max(RUG * RUG * RUG, 0.02);
  float espec = pow(nh, e) * (e + 6.0) * 0.012 * max(nl, 0.0) * sunVis;
  #if TIPO == 7
    cor += (uCeuF * 0.5 + 0.1) * f5 * 0.5; // o olho: só a borda molhada; o brilho é o desenhado
  #elif TIPO == 6
    cor = mix(cor * 0.5, alb * ceu * 1.15, 0.72) + uChave * espec * 1.4;
  #elif TIPO == 3
    // o fio do cabelo: a faixa de luz corre atravessada ao fio
    vec3 T = upV - N * dot(upV, N); T /= max(length(T), 1e-3);
    float th = dot(T, H), faixa = pow(max(0.0, sqrt(max(0.0, 1.0 - th * th))), 48.0) * smoothstep(-0.2, 0.5, nl);
    float th2 = dot(T, normalize(upV * 0.8 + V)), fa2 = pow(max(0.0, sqrt(max(0.0, 1.0 - th2 * th2))), 30.0) * smoothstep(0.0, 0.8, up);
    cor += (alb * 1.3 + 0.05) * uChave * faixa * 0.5 * (0.25 + 0.75 * sunVis) + (alb * 1.2 + 0.02) * uCeuF * fa2 * 0.55;
  #else
    cor += ceu * F + uChave * espec * (1.0 - RUG * 0.6);
  #endif
  // a penugem do pano (a borda clareia na cor dele) e o fio de luz que solta do fundo
  cor += alb * (uCeuF + uChave * 0.35) * PELO * pow(1.0 - nv, 2.4);
  #if TIPO != 4 && TIPO != 5 && TIPO != 7
    vec3 dirRim = normalize(upV * 0.75 - V * 0.45 + L * 0.55);
    cor += (alb * 0.75 + 0.1) * uRim * pow(1.0 - nv, 3.2) * smoothstep(0.1, 0.75, dot(N, dirRim)) * (0.35 + 0.65 * sunVis);
  #endif
  #if TIPO == 9
    // dentro da boca não bate sol
    cor = mix(cor, alb * (0.55 + 0.35 * uChave * max(nl, 0.0) * sunVis + 0.25 * uCeuF), gDentro);
  #endif
  #if TIPO == 7
    cor = mix(cor, vec3(1.45, 1.42, 1.36), clamp(gBrilho, 0.0, 1.0));
  #endif
  #if NUM_POINT_LIGHTS > 0
  {
    vec3 pontos = vec3(0.0); PointLight pl; IncidentLight il;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      pl = pointLights[ i ];
      getPointLightInfo( pl, geometryPosition, il );
      pontos += il.color * smoothstep( -0.35, 0.7, dot( N, il.direction ) );
    }
    #pragma unroll_loop_end
    pontos *= uPontosF; pontos *= 1.0 / (1.0 + 0.3 * max(pontos.r, max(pontos.g, pontos.b)));
    cor += alb * pontos;
  }
  #endif
  reflectedLight.directDiffuse = cor;
  reflectedLight.indirectDiffuse = vec3(0.0);
}
#endif
`;

/** O pedaço da cabeça guardado para a pálpebra (metros): o canto de baixo, do lado do nariz, e o lado do quadrado. */
export const PELE = { x: 0.005, y: -0.083, lado: 0.17 };
const feitos = new Map();
/** Um material do jeito fofinho: `cor`, `tipo` (um de TIPOS), `mapa`, `lados`, `brilho` + `corBrilho` + `mapaBrilho` (o que
 *  acende). `proprios`: uniforms só deste material (o rosto, o olho): aí ele não é dividido com ninguém. */
export function fofo(op = {}) {
  const { cor = '#ffffff', tipo = 'brinquedo', mapa = null, lados = false, brilho = 0, corBrilho = null, mapaBrilho = null, malha = [34, 62], tubo = false, proprios = null } = op;
  const n = TIPOS[tipo] == null ? 0 : TIPOS[tipo];
  const chave = proprios ? null : [cor, n, mapa ? mapa.uuid : '', lados, brilho, corBrilho, mapaBrilho ? mapaBrilho.uuid : '', malha, tubo].join('|');
  if (chave && feitos.has(chave)) return feitos.get(chave);
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(cor), map: mapa, side: lados ? THREE.DoubleSide : THREE.FrontSide });
  if (brilho > 0) { m.emissive = new THREE.Color(corBrilho || cor); m.emissiveIntensity = brilho; m.emissiveMap = mapaBrilho; }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, proprios || {}, { uMalha: { value: new THREE.Vector2(...malha) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n#define TIPO ${n}\nvarying vec3 vObj; varying vec3 vCru; varying vec2 vT; uniform vec4 uBoca; uniform vec4 uAbre;\n#if TIPO == 10\nuniform mat4 uCab; varying vec3 vCab;\n#endif`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCru = position; vObj = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vT = uv;\n#if TIPO == 9\n// a boca que abre leva o queixo junto\ntransformed.y -= uAbre.y * 0.5 * smoothstep(uBoca.y + 0.004, uBoca.y - 0.045, position.y) * smoothstep(0.0, 0.08, position.z);\n#endif\n#if TIPO == 10\nvCab = (inverse(uCab) * modelMatrix * vec4(position, 1.0)).xyz;\n#endif\n');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n#define TIPO ${n}\n${tubo ? '#define TUBO' : ''}\n#define PELE_X ${PELE.x.toFixed(4)}\n#define PELE_Y ${PELE.y.toFixed(4)}\n#define PELE_LADO ${PELE.lado.toFixed(4)}\nuniform vec2 uMalha;\n` + PARS + ROSTO)
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + SOMBRA)
      .replace('#include <color_fragment>', '#include <color_fragment>\n#if TIPO == 9\npintarRosto(diffuseColor.rgb, vCru);\n#endif\n#if TIPO == 7\npintarOlho(diffuseColor.rgb, vCru);\n#endif\n#if TIPO == 10\npintarRosto(diffuseColor.rgb, vCab);\n#endif\n')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#if TIPO == 10\nnormal = normalDaPalpebra(normal); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.97, 0.9, 0.88), gSolta);\n#endif\n')
      .replace('#include <lights_fragment_begin>', 'float sunVis = 1.0;\n#if NUM_DIR_LIGHTS > 0\n{ float c0 = clamp(dot(normal, directionalLights[0].direction), 0.05, 1.0); gTan = min(sqrt(1.0 - c0 * c0) / c0, 6.0); }\n#endif\n' + LUZES_F)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LUZ);
  };
  m.customProgramCacheKey = () => 'fofinho2_' + n + (tubo ? '_t' : '');
  m.userData.fofo = tipo;
  if (chave) feitos.set(chave, m);
  return m;
}

/* ---------------- as pinturas deste jeito ---------------- */
/** O piso de tábuas do jeito fofinho: tábuas largas e claras, cada uma num tom, a fresta macia (sem risco de tinta). */
const tabuas = () => ctex('fofoTabuas', 1024, 1024, (g, r) => {
  const n = 5, s = 1024 / n, tons = ['#e2ab74', '#d99c63', '#e8b783', '#dfa56c', '#d4965f'];
  for (let i = 0; i < n; i++) {
    let x = -Math.floor(r() * 500);
    while (x < 1024) {
      const L = 520 + Math.floor(r() * 260);
      g.fillStyle = tons[Math.floor(r() * tons.length)]; g.fillRect(x, i * s, L, s);
      // o veio: ondas largas, quase apagadas
      for (let k = 0; k < 5; k++) { const y = i * s + s * (0.14 + 0.18 * k), am = 3 + r() * 6, f = r() * 6; g.strokeStyle = `rgba(150,84,38,${0.1 + r() * 0.08})`; g.lineWidth = 3 + r() * 5; g.beginPath(); for (let q = 0; q <= L; q += 32) g.lineTo(x + q, y + am * Math.sin(q / 90 + f)); g.stroke(); }
      const borda = (x0, y0, x1, y1, w, h) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(112,58,26,0.6)'); gr.addColorStop(0.35, 'rgba(112,58,26,0.14)'); gr.addColorStop(1, 'rgba(112,58,26,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, h); };
      borda(x, 0, x + 14, 0, 14, 0); g.save(); g.translate(0, i * s);
      const gr = g.createLinearGradient(x, 0, x + 14, 0); gr.addColorStop(0, 'rgba(112,58,26,0.6)'); gr.addColorStop(1, 'rgba(112,58,26,0)'); g.fillStyle = gr; g.fillRect(x, 0, 14, s); g.restore();
      x += L;
    }
    for (const [y0, y1] of [[i * s, i * s + 16], [(i + 1) * s, (i + 1) * s - 16]]) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(112,58,26,0.62)'); gr.addColorStop(0.4, 'rgba(112,58,26,0.12)'); gr.addColorStop(1, 'rgba(112,58,26,0)'); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), 1024, 16); }
  }
});
const repetidas = new Map();
function comoNo(tex, nova) {
  const k = tex.uuid; let t = repetidas.get(k);
  if (!t) { t = nova.clone(); t.repeat.copy(tex.repeat); t.offset.copy(tex.offset); t.needsUpdate = true; repetidas.set(k, t); }
  return t;
}

/** A cor de uma peça no mundo fofinho: o cinza e o branco frio esquentam, o preto vira um marrom escuro, o resto ganha
 *  um pouco mais de cor. */
const _hsl = { h: 0, s: 0, l: 0 }, QUENTE = new THREE.Color('#fff0dc'), CAFE = new THREE.Color('#4a3a3c');
export function aquecer(cor) {
  const c = new THREE.Color(cor); c.getHSL(_hsl, THREE.SRGBColorSpace);
  const frio = 1 - Math.min(1, _hsl.s * Math.min(_hsl.l, 1 - _hsl.l) * 2 / 0.16);
  if (_hsl.l < 0.32) c.lerp(CAFE, 0.5 * frio + 0.12); else { c.lerp(QUENTE, 0.42 * frio); if (_hsl.l > 0.8) c.multiplyScalar(0.86); }
  if (frio < 0.6) { c.getHSL(_hsl, THREE.SRGBColorSpace); c.setHSL(_hsl.h, Math.min(1, _hsl.s * 1.1), _hsl.l * 0.98 + 0.02, THREE.SRGBColorSpace); }
  return '#' + c.getHexString(THREE.SRGBColorSpace);
}

/* ---------------- a troca das peças do cenário ---------------- */
const gemeos = new WeakMap();
/** O material fofinho de um material pintado em dois tons (`tinta`): um para cada, guardado. */
function gemeo(m) {
  let g = gemeos.get(m);
  if (g) return g;
  const nome = m.map ? m.map.name || '' : '', cor = '#' + m.color.getHexString(THREE.SRGBColorSpace), lados = m.side === THREE.DoubleSide;
  const acende = m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() !== 0 ? { brilho: m.emissiveIntensity, corBrilho: '#' + m.emissive.getHexString(THREE.SRGBColorSpace), mapaBrilho: m.emissiveMap } : {};
  if (/^parede/.test(nome)) g = fofo({ cor: aquecer(nome.slice(6).split('|')[0]), tipo: 'parede', lados });
  else if (/^planks/.test(nome)) g = fofo({ cor: '#ffffff', tipo: 'madeira', mapa: comoNo(m.map, tabuas()), lados });
  else if (m.map) g = fofo({ cor, tipo: 'parede', mapa: m.map, lados, ...acende });
  else if (/^#(9aa1ab|c9ced6|8d949c)$/.test(cor)) g = fofo({ cor: '#d9cdbf', tipo: 'metal', lados });
  else g = fofo({ cor: acende.brilho ? cor : aquecer(cor), tipo: 'brinquedo', lados, ...acende });
  gemeos.set(m, g);
  return g;
}

const redondas = new Map();
const guardada = (k, f) => { let g = redondas.get(k); if (!g) { g = f(); redondas.set(k, g); } return g; };
/** A mesma caixa ou o mesmo cilindro com os cantos redondos, do tamanho que ele tem no mundo (as peças de mão são caixas de
 *  unidade esticadas: a conta desfaz a escala, para o canto sair redondo e não achatado). */
function arredondar(mesh) {
  const g = mesh.geometry, s = mesh.scale, q = v => Math.round(v * 1e4) / 1e4;
  if (g.constructor === THREE.BoxGeometry && !(mesh.material.map && !/^planks/.test(mesh.material.map.name || ''))) {
    const w = q(g.parameters.width * s.x), h = q(g.parameters.height * s.y), d = q(g.parameters.depth * s.z), m = Math.min(w, h, d), maior = Math.max(w, h, d);
    if (!(m > 0.003) || maior > 4) return;
    const r = Math.min(0.03, m * 0.42, 0.012 + maior * 0.03), lisos = maior > 0.25 ? 4 : 3;
    mesh.geometry = guardada(['c', w, h, d, q(s.x), q(s.y), q(s.z)].join('|'), () => new RoundedBoxGeometry(w, h, d, lisos, r).scale(1 / s.x, 1 / s.y, 1 / s.z));
  } else if (g.type === 'CylinderGeometry' && !g.parameters.openEnded && g.parameters.thetaLength > 6.2 && g.parameters.radialSegments >= 8 && Math.abs(s.x - s.z) < 1e-4) {
    const a = q(g.parameters.radiusTop * s.x), b = q(g.parameters.radiusBottom * s.x), h = q(g.parameters.height * s.y), r = Math.min(0.016, Math.min(a || 1, b || 1) * 0.35, h * 0.35);
    if (!(h > 0.003) || a < 0.002 || b < 0.002 || Math.max(a, b) > 0.8) return;
    mesh.geometry = guardada(['y', a, b, h, q(s.x), q(s.y)].join('|'), () => {
      const pts = [new THREE.Vector2(0, -h / 2)];
      for (let i = 0; i <= 4; i++) { const t = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(b - r + r * Math.sin(t), -h / 2 + r - r * Math.cos(t))); }
      for (let i = 0; i <= 4; i++) { const t = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(a - r + r * Math.cos(t), h / 2 - r + r * Math.sin(t))); }
      pts.push(new THREE.Vector2(0, h / 2));
      return new THREE.LatheGeometry(pts, Math.max(24, g.parameters.radialSegments)).scale(1 / s.x, 1 / s.y, 1 / s.z);
    });
  }
}
const vistos = new WeakSet();
/** Veste a cena inteira: cada peça pintada (`tinta`) troca de material e ganha canto redondo. Roda a cada quadro (uma peça
 *  nova, a folha que troca de pintura): quem já trocou passa direto. */
export function vestir(cena) {
  cena.traverse(o => {
    if (!o.isMesh || !o.material || o.material.userData === undefined) {
      if (o.isMesh && Array.isArray(o.material)) o.material = o.material.map(m => (m.userData && m.userData.tinta ? gemeo(m) : m));
      return;
    }
    const m = o.material;
    if (m.userData.tinta) { if (!vistos.has(o)) { arredondar(o); vistos.add(o); } o.material = gemeo(m); }
  });
}

/* ---------------- o acabamento ---------------- */
const CANTO_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tProf; uniform vec2 texel; uniform float cNear; uniform float cFar; uniform float p00; uniform float p11; uniform float raio;
varying vec2 vUv;
float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tProf, uv).x, cNear, cFar); }
vec3 ponto(vec2 uv) { float d = dist(uv); vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / p00, n.y * d / p11, -d); }
void main() {
  vec3 P = ponto(vUv);
  if (-P.z > 60.0) { gl_FragColor = vec4(1.0, -P.z, 0.0, 1.0); return; }
  vec3 r = ponto(vUv + vec2(texel.x, 0.0)) - P, l = P - ponto(vUv - vec2(texel.x, 0.0));
  vec3 c = ponto(vUv + vec2(0.0, texel.y)) - P, b = P - ponto(vUv - vec2(0.0, texel.y));
  vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(c.z) < abs(b.z) ? c : b, N = normalize(cross(dx, dy));
  // dois tamanhos de canto: o encosto de perto (4 cm) e o vão grande (a cadeira no chão, o armário na parede)
  float gira = 6.28318 * fract(52.9829189 * fract(dot(mod(gl_FragCoord.xy, 4.0), vec2(0.06711056, 0.00583715)) * 17.0)), soma = 0.0, peso = 0.0;
  for (int i = 0; i < 16; i++) {
    float f = (float(i) + 0.5) / 16.0, R = raio * mix(0.25, 1.0, f * f) , a = float(i) * 2.39996323 + gira;
    vec2 o = vec2(cos(a) * p00, sin(a) * p11) * R * sqrt(f) * 0.5 / -P.z;
    vec3 v = ponto(vUv + o) - P; float q = length(v) + 1e-4;
    soma += max(0.0, dot(v / q, N) - 0.08) * smoothstep(R * 2.2, R * 0.3, q); peso += 1.0;
  }
  gl_FragColor = vec4(clamp(1.0 - 1.9 * soma / peso, 0.0, 1.0), -P.z, 0.0, 1.0);
}`;
const JUNTA_FRAG = /* glsl */ `
uniform sampler2D tCor; uniform sampler2D tCanto; uniform vec2 texel; uniform float forca; varying vec2 vUv;
void main() {
  vec4 c = texture2D(tCor, vUv); float z = texture2D(tCanto, vUv).g, s = 0.0, w = 0.0;
  for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) {
    vec2 q = texture2D(tCanto, vUv + (vec2(float(i), float(j)) + 0.5) * texel).rg; float k = exp(-abs(q.g - z) / (0.02 * z + 0.004)) + 1e-4;
    s += q.r * k; w += k;
  }
  float ao = mix(1.0, s / w, forca);
  // o canto escurece para um vinho quente, nunca para o cinza
  gl_FragColor = vec4(c.rgb * mix(vec3(0.2, 0.085, 0.085), vec3(1.0), pow(ao, 1.15)), c.a);
}`;

/** O acabamento do jeito fofinho (a mesma chamada do acabamento do desenho: `desenhar(cena, camera, op)`). */
export function criarAcabamentoFofinho(renderer) {
  const rtCor = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: false, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  const alvo = (filtro = THREE.LinearFilter) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: false, depthBuffer: false, minFilter: filtro, magFilter: filtro });
  const a = alvo(), b = alvo(), canto = alvo(THREE.NearestFilter), foco = new Foco({ maxCoC: 26 }), saida = new Saida();
  const brilho = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.7, 1.1);
  const texel = new THREE.Vector2(1, 1);
  const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, uniforms });
  const mCanto = mat(CANTO_FRAG, { tProf: { value: rtCor.depthTexture }, texel: { value: texel }, cNear: { value: 0.1 }, cFar: { value: 900 }, p00: { value: 1 }, p11: { value: 1 }, raio: { value: 0.2 } });
  const mJunta = mat(JUNTA_FRAG, { tCor: { value: rtCor.texture }, tCanto: { value: canto.texture }, texel: { value: texel }, forca: { value: 0.9 } });
  const quad = new FullScreenQuad(mCanto), tam = new THREE.Vector2(), olhar = new THREE.Vector3(), ponto = new THREE.Vector3(), limpa = new THREE.Color();
  let W = 0, H = 0, corAtual = '';
  function medir() {
    renderer.getDrawingBufferSize(tam); const w = Math.max(1, Math.round(tam.x)), h = Math.max(1, Math.round(tam.y));
    if (w === W && h === H) return; W = w; H = h;
    for (const r of [rtCor, a, b, canto]) r.setSize(w, h);
    foco.tamanho(w, h); brilho.setSize(w, h); texel.set(1 / w, 1 / h);
  }
  function distancia(cam, f) {
    if (typeof f === 'number') return Math.max(0.3, f);
    if (f && f.isObject3D) f.getWorldPosition(ponto); else if (f && f.isVector3) ponto.copy(f); else if (Array.isArray(f) && f.length === 3) ponto.set(...f); else return 10;
    cam.getWorldDirection(olhar); return Math.max(0.3, ponto.sub(cam.position).dot(olhar));
  }
  return {
    desenhar(cena, cam, op = {}) {
      medir(); vestir(cena);
      const nome = op.cor || 'dia'; aplicarLuz(nome);
      // a sombra: um mapa menor (a beira é larga: cada ponto dele tem ~1,3 cm) e a folga de quem recebe
      cena.traverse(o => { if (!o.isDirectionalLight || !o.castShadow) return; const L = o.shadow.camera.right - o.shadow.camera.left, n = L > 28 ? 2048 : 768; U.uLadoSombra.value = L; if (o.shadow.mapSize.x !== n) { o.shadow.mapSize.set(n, n); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } } o.shadow.bias = -0.00012; o.shadow.normalBias = 0.012; });
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      cam.layers.enable(SEM_TINTA);
      const para = op.corPara ? 'fofo_' + op.corPara : null, chave = nome + '|' + para + '|' + (op.corT || 0);
      if (chave !== corAtual) { saida.cor('fofo_' + nome, para, op.corT || 0); corAtual = chave; }
      renderer.getClearColor(limpa); const alfa = renderer.getClearAlpha();
      renderer.setClearColor(op.fundo != null ? aquecer(op.fundo) : 0xcfe3f2, 1);
      renderer.setRenderTarget(rtCor); renderer.clear(true, true, true); renderer.render(cena, cam);
      renderer.setClearColor(limpa, alfa);
      const e = cam.projectionMatrix.elements, u = mCanto.uniforms; u.cNear.value = cam.near; u.cFar.value = cam.far; u.p00.value = e[0]; u.p11.value = e[5];
      quad.material = mCanto; renderer.setRenderTarget(canto); quad.render(renderer);
      quad.material = mJunta; renderer.setRenderTarget(a); quad.render(renderer);
      foco.desenhar(renderer, cam, distancia(cam, op.foco), op.desfoque || 0, rtCor.depthTexture, a, b);
      const fb = op.brilho != null ? op.brilho : 0.2;
      if (fb > 0) { brilho.strength = 0.08 + fb * 0.5; brilho.render(renderer, null, a, 0, false); }
      saida.desenhar(renderer, a.texture, { exposicao: op.exposicao || 1, clarao: op.clarao || 0 });
    },
    dispose() { rtCor.depthTexture.dispose(); for (const r of [rtCor, a, b, canto]) r.dispose(); brilho.dispose(); },
  };
}
