import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ClampToEdgeWrapping, Color, DataTexture, FloatType, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Texture, UnsignedByteType, Vector2, Vector3, type WebGLRenderer, type WebGLRenderTarget } from "three";

/* O BURACO NEGRO, só com código. A luz faz a curva de verdade: a órbita de cada raio (u'' = 1,5u² - u, com o raio do buraco
   valendo 1) é resolvida uma vez por distância e guardada numa tabela. Cada ponto da tela só consulta onde o seu raio cruza o
   disco: na frente, por trás (o arco de cima e o de baixo) e na segunda volta (o fio). Sem marchar raio a raio, cabe sem placa. */

const LINHAS = 640, COLUNAS = 480, VOLTA = Math.PI * 3;
export const CRITICO = Math.sqrt(27) / 2;
/** O ângulo, visto da câmera, da beira da sombra. */
export const beiraDaSombra = (d: number) => Math.asin(Math.min(1, (CRITICO * Math.sqrt(1 - 1 / d)) / d));
const tabela = (d: number, maior: number, dados: Float32Array) => {
  const ac = beiraDaSombra(d), u0 = 1 / d, h = VOLTA / (COLUNAS - 1);
  for (let j = 0; j < LINHAS; j++) {
    const x = (2 * j) / (LINHAS - 1) - 1;
    const a = Math.max(1e-4, ac + x * x * x * (x < 0 ? ac : maior - ac));
    let u = u0, w = (u0 * Math.sqrt(1 - u0)) / Math.tan(a), fim = 0;
    for (let i = 0; i < COLUNAS; i++) {
      dados[j * COLUNAS + i] = fim || u;
      if (fim) continue;
      const f = (q: number) => 1.5 * q * q - q;
      const k1 = w, l1 = f(u), k2 = w + (h / 2) * l1, l2 = f(u + (h / 2) * k1), k3 = w + (h / 2) * l2, l3 = f(u + (h / 2) * k2), k4 = w + h * l3, l4 = f(u + h * k3);
      u += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4); w += (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
      if (u > 1) fim = 1.2; else if (u < -0.03) fim = -0.03;
    }
  }
};

// os fios do disco: ruído comprido no giro e fino no raio, que fecha a volta sem emenda
const LT = 1024, LR = 1024;
const sorte = (i: number, j: number, s: number) => { let h = (i * 374761393 + j * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ruido = (x: number, y: number, volta: number, s: number) => {
  const i = Math.floor(x), j = Math.floor(y); let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const m = (k: number) => ((k % volta) + volta) % volta;
  const a = sorte(m(i), j, s), b = sorte(m(i + 1), j, s), c = sorte(m(i), j + 1, s), d = sorte(m(i + 1), j + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fios = () => {
  const p = new Uint8Array(LT * LR * 4);
  for (let j = 0; j < LR; j++) for (let i = 0; i < LT; i++) {
    const g = i / LT, r = j / LR;
    // a correnteza entorta os fios: é o que faz os ganchos nas pontas
    const torto = r + 0.040 * (ruido(g * 4, r * 5, 4, 1) - 0.5) + 0.018 * (ruido(g * 9, r * 12, 9, 2) - 0.5);
    const largo = ruido(g * 4, torto * 17, 4, 3), medio = ruido(g * 7, torto * 50, 7, 4), fino = ruido(g * 11, torto * 150, 11, 5), claro = ruido(g * 6, torto * 9, 6, 6);
    const k = (j * LT + i) * 4;
    p[k] = largo * 255; p[k + 1] = medio * 255; p[k + 2] = fino * 255; p[k + 3] = claro * 255;
  }
  const t = new DataTexture(p, LT, LR, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping; t.wrapT = ClampToEdgeWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};

/** De onde se olha: `sobe` e `volta` em graus em volta do buraco, `tomba` gira o quadro; `raio` = a sombra em partes da metade
    da ALTURA do quadro; (x, y) = onde ela fica, em metades da altura a partir do meio, y para cima. `longe` = a distância. */
export type Vista = { sobe: number; volta?: number; tomba: number; raio: number; x: number; y: number; longe: number };
export type Aparencia = { dentro?: number; fora?: number; forca?: number; giro?: number; aro?: number; /** quantas vezes mais grosso é o fio da beira: câmera correndo pede mais, senão as amostras viram rendado */ grosso?: number; quente?: string; meio?: string; fundo?: string; opaco?: number; neblina?: number; ligado?: number };

export class Buraco {
  private dados = new Float32Array(LINHAS * COLUNAS);
  private tab = new DataTexture(this.dados, COLUNAS, LINHAS, RedFormat, FloatType);
  private feita = "";
  readonly material: ShaderMaterial;
  private cena = new Scene();
  private olho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  constructor() {
    this.tab.minFilter = this.tab.magFilter = NearestFilter;
    this.material = new ShaderMaterial({
      glslVersion: GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendEquation: AddEquation,
      uniforms: {
        tab: { value: this.tab }, fios: { value: fios() }, atras: { value: null as Texture | null }, temAtras: { value: 0 }, ligado: { value: 1 }, lados: { value: new Vector2() }, solto: { value: new Vector2() }, foco: { value: 1 }, meio: { value: new Vector2() }, tomba: { value: 0 },
        olho: { value: new Vector3() }, dir: { value: [new Vector3(), new Vector3(), new Vector3()] }, ac: { value: 1 }, maior: { value: 1 }, t: { value: 0 }, dentro: { value: 2.2 }, fora: { value: 9 }, forca: { value: 1 }, aro: { value: 1 }, grosso: { value: 1 }, opaco: { value: 0.6 }, neblina: { value: 1 },
        quente: { value: new Color() }, morno: { value: new Color() }, fundo: { value: new Color() },
      },
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        precision highp float; precision highp sampler2D;
        uniform sampler2D tab, fios, atras; uniform float temAtras, ligado; uniform vec2 lados, solto, meio; uniform float foco, tomba, ac, maior, t, dentro, fora, forca, aro, grosso, opaco, neblina; uniform vec3 olho, dir[3], quente, morno, fundo;
        out vec4 sai;
        float U(float linha, float f) { vec2 p = vec2(clamp(f / ${VOLTA.toFixed(6)}, 0.0, 1.0) * ${COLUNAS - 1}.0, linha); vec2 i = min(floor(p), vec2(${COLUNAS - 2}.0, ${LINHAS - 2}.0)); vec2 q = p - i; ivec2 k = ivec2(i);
          return mix(mix(texelFetch(tab, k, 0).r, texelFetch(tab, k + ivec2(1, 0), 0).r, q.x), mix(texelFetch(tab, k + ivec2(0, 1), 0).r, texelFetch(tab, k + ivec2(1, 1), 0).r, q.x), q.y); }
        vec4 disco(float r, vec3 onde, vec3 vem, float vez) {
          float v = (r - dentro) / (fora - dentro); if (v < -0.02 || v > 1.0) return vec4(0.0);
          float g = atan(onde.z, onde.x) / 6.2831853; float w = 0.55 * pow(dentro / r, 1.5);
          float rr = sqrt(clamp(v, 0.0, 1.0));
          vec4 a = textureLod(fios, vec2(g - w * t, rr), vez * 1.2), b = textureLod(fios, vec2(g * 2.0 + 0.37 - w * 2.0 * t, rr * 0.93 + 0.05), vez * 1.2);
          float fio = 0.30 * a.r + 0.40 * a.g + 0.30 * b.b; fio = smoothstep(0.34, 0.76, fio);
          float brilho = 0.16 + 1.5 * fio * fio + 1.1 * smoothstep(0.58, 0.84, a.g * 0.5 + b.g * 0.5) * (0.4 + b.b);
          brilho *= 0.35 + 1.3 * smoothstep(0.2, 0.8, a.a);
          float some = smoothstep(-0.02, 0.05, v) * pow(1.0 - v, 1.35); 
          // o lado que vem para a câmera acende, o que vai embora apaga
          vec3 corre = normalize(vec3(-onde.z, 0.0, onde.x)); float beta = 0.46 / sqrt(r - 0.6); float dop = 1.0 / (1.0 + beta * dot(corre, vem)); dop = dop * dop * dop;
          float e = brilho * some * dop * (0.55 + 1.1 * pow(dentro / r, 0.8)) * forca;
          vec3 cor = mix(fundo, morno, smoothstep(0.0, 0.36, e)); cor = mix(cor, quente, smoothstep(0.55, 1.9, e));
          return vec4(cor * e, clamp(opaco * some * (0.35 + fio), 0.0, 1.0));
        }
        void main() {
          vec3 h = fract(vec3(gl_FragCoord.xyx + solto.xyx * 97.0) * vec3(0.1031, 0.1030, 0.0973)); h += dot(h, h.yxz + 33.33); vec2 treme = (fract((h.xx + h.yz) * h.zy) - 0.5) * min(grosso - 1.0, 4.0); vec2 p = (gl_FragCoord.xy + solto + treme - 0.5 * lados) / (0.5 * lados.y) - meio;
          float s = sin(tomba), c = cos(tomba); vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
          vec3 d = normalize(dir[0] * q.x + dir[1] * q.y + dir[2] * foco);
          float D = length(olho); vec3 P = olho / D; float ca = dot(d, -P); float a = acos(clamp(ca, -1.0, 1.0));
          vec3 Q = d + P * ca; Q /= max(length(Q), 1e-6);
          float x = (a - ac) / (a < ac ? ac : maior - ac); x = sign(x) * pow(abs(x), 1.0 / 3.0); float linha = clamp((x + 1.0) * 0.5, 0.0, 1.0) * ${LINHAS - 1}.0;
          float f0 = atan(-P.y, Q.y); if (f0 < 0.0) f0 += 3.14159265;
          vec3 luz = vec3(0.0); float passa = 1.0; bool caiu = a < ac;
          for (int k = 0; k < 3; k++) {
            float f = f0 + 3.14159265 * float(k); if (f > ${(VOLTA - 0.02).toFixed(4)}) break;
            float u = U(linha, f); if (u >= 0.98 || u <= 0.0) break;
            vec3 onde = cos(f) * P + sin(f) * Q; vec3 vem = normalize(-sin(f) * P + cos(f) * Q);
            vec4 m = disco(1.0 / u, onde, vem, float(k)); luz += passa * m.rgb; passa *= 1.0 - m.a;
          }
          // o fio da última volta da luz, em cima da beira
          float lado = 0.65 + 0.35 * q.x / max(length(q), 1e-3); float px = 2.0 / lados.y / foco; float z = (a - ac * 1.004) / max(px * 1.1, ac * 0.0045) / grosso;
          luz += passa * aro * lado * exp(-z * z) * mix(morno, quente, 0.72) * 0.85 / grosso;
          // a luz solta em volta
          float n = a / ac; vec3 plano = vec3(q, 0.0); float raso = exp(-abs(q.y) * 1.6);
          if (!caiu) { luz += neblina * fundo * (0.10 * exp(-(n - 1.0) * 2.0) + 0.09 * raso * exp(-n * 0.35));
            if (temAtras > 0.5) { float e2 = 1.0 - 1.9 / (n * n); vec2 v = (p * e2 + meio) * vec2(lados.y / lados.x, 1.0) * 0.5 + 0.5; vec4 bg = texture(atras, clamp(v, 0.0, 1.0)); if (all(greaterThan(v, vec2(0.0))) && all(lessThan(v, vec2(1.0)))) luz += passa * bg.rgb * smoothstep(1.0, 1.12, n); } }
          else luz += neblina * fundo * 0.03 * smoothstep(0.5, 1.0, n);
          float n1 = a / ac; sai = vec4(luz, temAtras > 0.5 ? 1.0 : caiu ? max(1.0 - passa, smoothstep(1.0, 0.985, n1)) : 1.0 - passa) * ligado;
        }`,
    });
    const m = new Mesh(new PlaneGeometry(2, 2), this.material); m.frustumCulled = false; this.cena.add(m);
  }
  pinta(r: WebGLRenderer, alvo: WebGLRenderTarget | null, W: number, H: number, v: Vista, t: number, ap: Aparencia = {}, atras: Texture | null = null, solto: [number, number] = [0, 0]) {
    const R = Math.PI / 180, u = this.material.uniforms, ac = beiraDaSombra(v.longe), foco = v.raio / Math.tan(ac);
    // o canto do quadro que fica mais longe do buraco diz até que ângulo a tabela precisa ir
    const canto = Math.hypot(W / H + Math.abs(v.x), 1 + Math.abs(v.y)), maior = Math.max(ac * 1.2, Math.atan(canto / foco) * 1.02);
    const chave = `${v.longe.toFixed(4)} ${maior.toFixed(4)}`;
    if (chave !== this.feita) { this.feita = chave; tabela(v.longe, maior, this.dados); this.tab.needsUpdate = true; }
    const s = v.sobe * R, g = (v.volta ?? 0) * R, frente = new Vector3(Math.sin(g) * Math.cos(s), Math.sin(s), Math.cos(g) * Math.cos(s));
    u.olho!.value.copy(frente).multiplyScalar(v.longe);
    const olha = frente.clone().negate(), lado = new Vector3(0, 1, 0).cross(frente).normalize(), alto = frente.clone().cross(lado);
    u.dir!.value = [lado, alto, olha]; u.lados!.value.set(W, H); u.solto!.value.set(...solto); u.foco!.value = foco; u.meio!.value.set(v.x, v.y); u.tomba!.value = v.tomba * R; u.ac!.value = ac; u.maior!.value = maior; u.t!.value = t * (ap.giro ?? 1);
    u.dentro!.value = ap.dentro ?? 2.35; u.fora!.value = ap.fora ?? 9.4; u.forca!.value = ap.forca ?? 0.62; u.aro!.value = ap.aro ?? 1; u.grosso!.value = ap.grosso ?? 1; u.opaco!.value = ap.opaco ?? 0.6; u.neblina!.value = ap.neblina ?? 1;
    u.ligado!.value = ap.ligado ?? 1; u.quente!.value.set(ap.quente ?? "#fff1dc"); u.morno!.value.set(ap.meio ?? "#ea8a34"); u.fundo!.value.set(ap.fundo ?? "#8f4714"); u.atras!.value = atras; u.temAtras!.value = atras ? 1 : 0;
    r.setRenderTarget(alvo); r.render(this.cena, this.olho);
  }  fecha() { this.tab.dispose(); (this.material.uniforms.fios!.value as DataTexture).dispose(); this.material.dispose(); }
}
