import {
  AdditiveBlending, BackSide, BoxGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Texture, TorusGeometry, Vector2, type Material,
} from "three";
import { beira, canto, chapa, estudio, metal, semTom, tela2d } from "../pecas_3d";

/* OS OBJETOS DA ABERTURA, feitos só com código: a lente em peças e o celular de três câmeras. Nada de arquivo 3D nem de
   marca: a cara deles vem da luz (`estudio`) e das cores do cartão. Medida: 1 = o raio do aro da lente. As COSTAS do
   celular olham para +z (a câmera), a tela para -z. A lente da frente é a MESMA nos dois: é ela que leva de um ao outro. */

export const CELULAR = { l: 7.7, a: 16, e: 0.86, raio: 1.3, borda: 0.3 };
/** O meio da primeira lente do celular (é onde a lente solta está desde o começo). */
export const LENTE_1 = { x: -CELULAR.l / 2 + 1.42, y: CELULAR.a / 2 - 1.46, z: CELULAR.e / 2 + 0.4 };
export const TELA = { l: CELULAR.l - 2 * CELULAR.borda, a: CELULAR.a - 2 * CELULAR.borda };

const VERTICE = /* glsl */ `
  varying vec2 vP; varying vec3 vOlho; varying vec3 vN;
  void main() {
    vP = position.xy;
    vec4 m = modelViewMatrix * vec4(position, 1.0);
    // para onde está o olho, visto de dentro da peça (o eixo dela é o z)
    vOlho = transpose(mat3(modelViewMatrix)) * (-m.xyz);
    vN = normal;
    gl_Position = projectionMatrix * m;
  }`;

/** O fundo da lente: preto, com os anéis de dentro em profundidades diferentes (andam quando a lente vira). */
const fundoDaLente = () => new ShaderMaterial({
  vertexShader: VERTICE,
  fragmentShader: /* glsl */ `
    varying vec2 vP; varying vec3 vOlho;
    float aro(vec2 q, float r, float l) { float d = abs(length(q) - r); float w = fwidth(d); return 1.0 - smoothstep(l, l + w * 1.5, d); }
    void main() {
      vec2 v = vOlho.xy / max(0.2, vOlho.z);
      vec2 p = vP / 0.86;
      vec2 q1 = p + v * 0.16; vec2 q2 = p + v * 0.34; vec2 q3 = p + v * 0.5;
      float r1 = length(q1); float r2 = length(q2); float r3 = length(q3);
      float luz = 0.0045;
      // a parede do tubo: recebe luz só de um lado
      float parede = smoothstep(0.60, 0.98, r1) * (1.0 - smoothstep(0.98, 1.0, r1));
      luz += parede * (0.007 + 0.019 * smoothstep(0.1, 0.95, dot(normalize(q1 + 1e-4), normalize(vec2(0.55, -0.83)))));
      luz += 0.060 * aro(q1, 0.90, 0.003) + 0.085 * aro(q2, 0.60, 0.004) + 0.030 * aro(q2, 0.70, 0.002) + 0.055 * aro(q3, 0.36, 0.003);
      // a pupila
      float dentro = 1.0 - smoothstep(0.34, 0.36, r3);
      luz = mix(luz, 0.003 + 0.022 * smoothstep(0.35, -0.3, q3.y + q3.x * 0.4), dentro);
      gl_FragColor = vec4(vec3(luz) * vec3(0.96, 0.98, 1.05), 1.0);
    }`,
});

/** O que o vidro reflete, por cima de tudo: a janela do estúdio (duas folhas) e a faixa de luz em diagonal. */
const reflexoDaLente = () => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { forca: { value: 1 }, janela: { value: 1 } }, vertexShader: VERTICE,
  fragmentShader: /* glsl */ `
    uniform float forca; uniform float janela;
    varying vec2 vP; varying vec3 vOlho;
    float folha(vec2 q, vec2 c, vec2 m, float g, float s) {
      q -= c; q = mat2(cos(g), -sin(g), sin(g), cos(g)) * q; q.x += q.y * 0.18;
      vec2 d = abs(q) - m; return (1.0 - smoothstep(0.0, s, d.x)) * (1.0 - smoothstep(0.0, s, d.y));
    }
    void main() {
      vec2 v = vOlho.xy / max(0.2, vOlho.z);
      vec2 p = vP / 0.86; float r = length(p);
      vec2 q = (p - v * 0.42) * 1.28; q *= 1.0 + 0.35 * dot(q, q);
      float w = fwidth(q.x) * 1.6 + 0.014;
      float j = 0.26 * folha(q, vec2(-0.02, 0.24), vec2(0.17, 0.050), 0.22, w) + 0.52 * folha(q, vec2(0.17, 0.20), vec2(0.045, 0.095), 0.22, w) + 0.62 * folha(q, vec2(-0.27, -0.02), vec2(0.075, 0.036), 0.12, w) + 0.035 * folha(q, vec2(0.06, -0.12), vec2(0.13, 0.11), 0.10, 0.03);
      // a faixa: um corte seco embaixo, suave em cima
      float s = dot(p - v * 0.3, normalize(vec2(1.0, -1.15)));
      float faixa = smoothstep(0.02, 0.05, s) * (1.0 - smoothstep(0.10, 0.62, s));
      float luz = (j * janela + faixa * 0.085) * (1.0 - smoothstep(0.985, 1.0, r));
      // a beira do vidro acende
      luz += 0.10 * smoothstep(0.93, 0.99, r) * (1.0 - smoothstep(0.99, 1.0, r));
      luz *= forca;
      gl_FragColor = vec4(vec3(luz), luz);
    }`,
});

/** O vidro das peças soltas: só a beira aparece, e quanto mais de lado, mais acesa. */
export const vidro = (forca: number, parede = 0) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { forca: { value: forca }, parede: { value: parede } },
  vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
  fragmentShader: /* glsl */ `uniform float forca; uniform float parede; varying vec3 vN; varying vec3 vV;
    void main() { vec3 n = normalize(vN); float f = pow(1.0 - abs(dot(n, normalize(vV))), 2.6); float lado = smoothstep(-0.2, 1.0, n.x * 0.55 + n.y * 0.6) + 0.55 * smoothstep(0.55, 1.0, -n.x); float g = atan(n.y, n.x); float tiras = smoothstep(0.10, 0.0, abs(g - 1.15)) * 0.30 + smoothstep(0.05, 0.0, abs(g - 0.86)) * 0.16 + smoothstep(0.16, 0.0, abs(g + 2.55)) * 0.12 + smoothstep(0.04, 0.0, abs(g - 2.35)) * 0.22; float luz = forca * (0.028 + f * (0.20 + 0.85 * lado) + tiras * parede); gl_FragColor = vec4(vec3(luz), luz); }`,
});

/** A logo dentro da lente. Ela se forma por lâminas que crescem da beira para o meio, uma depois da outra. */
const materialDaLogo = (mapa: Texture, branca: boolean) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { mapa: { value: mapa }, p: { value: 0 }, brilho: { value: -1 }, branca: { value: branca ? 1 : 0 }, some: { value: 1 } }, vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D mapa; uniform float p; uniform float brilho; uniform float branca; uniform float some; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(mapa, vUv); vec2 q = vUv * 2.0 - 1.0; float r = length(q); float n = 12.0;
      float g = fract(atan(-q.x, -q.y) / 6.2831853 + 0.5) * n; float k = floor(g); float meio = abs(fract(g) - 0.5) * 2.0;
      float vez = clamp(p * 1.9 - k / n * 0.9, 0.0, 1.0); vez = 1.0 - pow(1.0 - vez, 2.0);
      float corte = smoothstep(1.02 - vez * 1.10, 1.06 - vez * 1.10, r) * (1.0 - smoothstep(0.35 + vez * 0.8, 0.42 + vez * 0.8, meio));
      if (vez >= 1.0) corte = 1.0;
      float s = q.x * 0.8 + q.y * 0.6; float luz = 0.80 + 0.55 * exp(-pow((s - brilho) / 0.26, 2.0));
      vec3 cor = mix(c.rgb * luz, vec3(luz * 0.95), branca); float a = c.a * corte * some;
      gl_FragColor = vec4(cor, a);
    }`,
});

/** O aro e o vidro da frente: a mesma peça na lente solta e nas três do celular. */
function olho(aroMat: Material) {
  const g = new Group();
  const perfil = [[1.0, -0.2], [1.0, -0.02], [0.994, 0.012], [0.975, 0.03], [0.948, 0.03], [0.94, 0.018], [0.937, -0.004], [0.927, -0.006], [0.922, 0.012], [0.912, 0.02], [0.9, 0.018], [0.893, 0.0], [0.888, -0.02], [0.876, -0.022], [0.872, -0.012], [0.862, -0.012], [0.86, -0.05]].map(([x, y]) => new Vector2(x, y));
  const aro = new Mesh(new LatheGeometry(perfil, 160), aroMat);
  aro.rotation.x = Math.PI / 2;
  const fundo = new Mesh(new CircleGeometry(0.87, 128), fundoDaLente());
  fundo.position.z = -0.035;
  const reflexo = new Mesh(new CircleGeometry(0.87, 128), reflexoDaLente());
  reflexo.position.z = -0.01;
  reflexo.renderOrder = 5;
  g.add(aro, fundo, reflexo);
  return { g, reflexo: reflexo.material as ShaderMaterial };
}

/** Um aro serrilhado (o que se gira na lente). */
function serrilha(raio: number, alto: number, dentes: number) {
  const geo = new CylinderGeometry(raio, raio, alto, dentes * 4, 1, true);
  const p = geo.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const g = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.011 * Math.sign(Math.sin(g * dentes));
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  geo.rotateX(Math.PI / 2);
  return geo;
}

export type Lente = { grupo: Group; abre: (e: number) => void; corpo: Group; logo: Mesh; reflexo: ShaderMaterial };

/** A lente solta: a frente e, atrás dela, as peças de dentro, que se afastam pelo eixo (`abre`: 0 montada, 1 em peças). */
export function lente(mapa: Texture, proporcao: number, branca: boolean): Lente {
  const claro = metal("#c9cbd0", 0.2);
  const escuro = metal("#17181a", 0.42);
  const { g, reflexo } = olho(claro);
  const corpo = new Group();
  const anel = (r: number, fio: number, m: Material) => new Mesh(new TorusGeometry(r, fio, 14, 140), m);
  const tubo = (r: number, alto: number, forca: number) => {
    const t = new Group();
    const parede = new CylinderGeometry(r, r, alto, 140, 1, true);
    parede.rotateX(Math.PI / 2);
    const b1 = anel(r, 0.026, vidro(forca * 1.35));
    const b2 = anel(r, 0.026, vidro(forca * 1.35));
    b1.position.z = alto / 2;
    b2.position.z = -alto / 2;
    t.add(new Mesh(parede, vidro(forca, 1)), b1, b2);
    return t;
  };
  const cheio = (r: number, alto: number, m: Material, dentes = 0) => {
    const t = new Group();
    const parede = dentes ? serrilha(r, alto, dentes) : new CylinderGeometry(r, r, alto, 140, 1, true).rotateX(Math.PI / 2);
    const cima = anel(r * 0.985, 0.02, claro);
    cima.position.z = alto / 2;
    const baixo = anel(r * 0.985, 0.02, claro);
    baixo.position.z = -alto / 2;
    const tampa = new Mesh(new CircleGeometry(r * 0.98, 96), new MeshBasicMaterial({ color: "#040405" }));
    tampa.position.z = alto / 2 - 0.05;
    const costas = new Mesh(new CircleGeometry(r * 0.98, 96), new MeshBasicMaterial({ color: "#030304", side: BackSide }));
    costas.position.z = -alto / 2 + 0.01;
    t.add(new Mesh(parede, m), cima, baixo, tampa, costas);
    return t;
  };
  const disco = (r: number) => {
    const geo = new LatheGeometry(Array.from({ length: 14 }, (_, i) => new Vector2((r * i) / 13, 0.16 * Math.cos(((i / 13) * Math.PI) / 2))), 96);
    geo.rotateX(Math.PI / 2);
    return new Mesh(geo, vidro(0.85));
  };
  // [a peça, o lugar dela montada, quanto se afasta]
  const pecas: [Group | Mesh, number, number][] = [
    [tubo(0.96, 0.16, 1), -0.28, -0.34],
    [anel(0.9, 0.044, claro), -0.36, -0.62],
    [tubo(0.93, 0.12, 0.9), -0.4, -0.86],
    [cheio(0.97, 0.3, escuro, 90), -0.56, -1.12],
    [tubo(0.93, 0.18, 1), -0.72, -1.36],
    [anel(0.88, 0.044, claro), -0.78, -1.62],
    [disco(0.8), -0.84, -1.76],
    [cheio(0.86, 0.2, escuro, 80), -0.92, -1.96],
    [tubo(0.88, 0.14, 0.9), -1.04, -2.16],
    [anel(0.96, 0.052, claro), -1.12, -2.4],
  ];
  pecas.forEach(([p]) => corpo.add(p));
  const maior = 1.06;
  const plano = new PlaneGeometry(proporcao >= 1 ? maior : maior * proporcao, proporcao >= 1 ? maior / proporcao : maior);
  const logo = new Mesh(plano, materialDaLogo(mapa, branca));
  logo.position.z = -0.022;
  logo.renderOrder = 3;
  g.add(corpo, logo);
  return { grupo: g, corpo, logo, reflexo, abre: e => pecas.forEach(([p, perto, longe], i) => { p.position.z = perto + longe * e; p.rotation.z = e * (i % 2 ? 0.5 : -0.4); }) };
}

/** O celular, sem a primeira lente (é a solta que ocupa o lugar dela). `cor`: a do corpo. `papel`: a da tela acesa. */
export function celular(cor: string, papel: string) {
  const { l, a, e, raio, borda } = CELULAR;
  const g = new Group();
  const corpo = new Color(cor);
  const costas = new MeshStandardMaterial({ color: corpo, metalness: 0.55, roughness: 0.46 });
  const lado = new MeshStandardMaterial({ color: corpo.clone().lerp(new Color("#ffffff"), 0.32), metalness: 1, roughness: 0.27 });
  const b = 0.13;
  g.add(new Mesh(beira(l, a, raio, [...canto(b, e / 2, 1), ...canto(b, -e / 2, -1)]), lado));
  const atras = new Mesh(chapa(l - 2 * b, a - 2 * b, raio - b), costas);
  atras.position.z = e / 2;
  g.add(atras);

  // a frente: o vidro preto, a tela acesa e a pílula da câmera
  const frente = new Group();
  frente.rotation.y = Math.PI;
  frente.position.z = -e / 2;
  const preto = new Mesh(chapa(l - 2 * b, a - 2 * b, raio - b), new MeshStandardMaterial({ color: "#020203", metalness: 0, roughness: 0.12 }));
  preto.position.z = 0.002;
  const acesa = new Color(papel);
  acesa.setRGB(semTom(acesa.r), semTom(acesa.g), semTom(acesa.b));
  const tela = new Mesh(chapa(l - 2 * borda, a - 2 * borda, raio - borda), new MeshBasicMaterial({ color: acesa }));
  tela.position.z = 0.006;
  const pilula = new Mesh(chapa(1.85, 0.54, 0.268), new MeshBasicMaterial({ color: "#020203" }));
  pilula.position.set(0, a / 2 - borda - 0.62, 0.01);
  const camera = new Mesh(new CircleGeometry(0.13, 32), new MeshBasicMaterial({ color: "#0d0f16" }));
  camera.position.set(0.6, a / 2 - borda - 0.62, 0.012);
  frente.add(preto, tela, pilula, camera);
  g.add(frente);

  // o bloco das câmeras: uma placa mais alta, com a sombra dela no corpo
  const bl = 4.55;
  const ba = 4.6;
  const cx = LENTE_1.x - 1.24 + bl / 2;
  const cy = LENTE_1.y + 1.26 - ba / 2;
  const sombra = new Mesh(new PlaneGeometry(bl * 1.5, ba * 1.5), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela2d(256, 256, q => { q.filter = "blur(11px)"; q.fillStyle = "rgba(0,0,0,.62)"; q.beginPath(); q.roundRect(43, 46, 170, 170, 46); q.fill(); }) }));
  sombra.position.set(cx + 0.04, cy - 0.1, e / 2 + 0.003);
  const alto = 0.2;
  const quina = beira(bl, ba, 1.24, [[0, e / 2, 1, 0.1], ...canto(0.17, e / 2 + alto, 1).reverse()]);
  const placa = new Mesh(chapa(bl - 0.34, ba - 0.34, 1.07), new MeshStandardMaterial({ color: corpo.clone().lerp(new Color("#ffffff"), 0.05), metalness: 0.5, roughness: 0.44 }));
  placa.position.set(cx, cy, e / 2 + alto);
  const aba = new Mesh(quina, new MeshStandardMaterial({ color: corpo.clone().lerp(new Color("#ffffff"), 0.16), metalness: 0.75, roughness: 0.3, side: DoubleSide }));
  aba.position.set(cx, cy, 0);
  g.add(sombra, aba, placa);

  const aroMat = metal("#c9cbd0", 0.2);
  const reflexos: ShaderMaterial[] = [];
  const pe = LENTE_1.z;
  for (const [x, y] of [[LENTE_1.x, LENTE_1.y - 2.12], [LENTE_1.x + 2.02, LENTE_1.y - 1.06]] as const) {
    const o = olho(aroMat);
    o.g.position.set(x, y, pe);
    g.add(o.g);
    reflexos.push(o.reflexo);
  }
  const chao = e / 2 + alto;
  const flash = new Mesh(new CircleGeometry(0.36, 48), new MeshBasicMaterial({ map: tela2d(128, 128, q => { q.fillStyle = "#d9dadd"; q.fillRect(0, 0, 128, 128); q.fillStyle = "#f7f7f8"; for (let x = 0; x < 7; x++) for (let y = 0; y < 7; y++) { q.beginPath(); q.arc(10 + x * 18, 10 + y * 18, 6.4, 0, 7); q.fill(); } }) }));
  flash.position.set(LENTE_1.x + 2.32, LENTE_1.y + 0.52, chao + 0.012);
  const aroDoFlash = new Mesh(new TorusGeometry(0.37, 0.025, 10, 60), aroMat);
  aroDoFlash.position.copy(flash.position);
  const sensor = new Mesh(new CircleGeometry(0.4, 48), new MeshStandardMaterial({ color: "#0b0b0d", roughness: 0.2, metalness: 0 }));
  sensor.position.set(LENTE_1.x + 2.3, LENTE_1.y - 2.62, chao + 0.012);
  const furo = new Mesh(new CircleGeometry(0.075, 24), new MeshBasicMaterial({ color: "#050506" }));
  furo.position.set(LENTE_1.x + 3.02, LENTE_1.y - 2.3, chao + 0.012);
  g.add(flash, aroDoFlash, sensor, furo);

  // os botões e as emendas da antena, na lateral
  const botao = (lx: 1 | -1, y: number, comprido: number) => {
    const m = new Mesh(new CapsuleGeometry(0.15, comprido, 6, 16), lado);
    m.scale.set(0.42, 1, 1.1);
    m.position.set((lx * l) / 2, y, 0);
    g.add(m);
  };
  botao(-1, 2.6, 1.5);
  botao(-1, -2.4, 1.15);
  botao(1, 4.1, 0.4);
  botao(1, 2.7, 0.95);
  botao(1, 1.1, 0.95);
  const emenda = new MeshStandardMaterial({ color: corpo.clone().multiplyScalar(0.35), metalness: 0.2, roughness: 0.6 });
  for (const lx of [1, -1]) for (const y of [a / 2 - 1.95, -a / 2 + 1.95]) {
    const m = new Mesh(new BoxGeometry(0.012, 0.09, e - 2 * b), emenda);
    m.position.set((lx * l) / 2, y, 0);
    g.add(m);
  }
  return { grupo: g, reflexos, tela };
}

