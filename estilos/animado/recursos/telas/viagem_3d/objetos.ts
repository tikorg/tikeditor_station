import {
  BackSide, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry,
  LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, RGBAFormat, Scene, ShaderMaterial,
  IcosahedronGeometry, Vector2, Vector3, type Material, type Texture, type WebGLRenderer,
} from "three";
import { beira, canto, chapa, JOELHO, metal, TABELA, tabelaDe, tela2d } from "../pecas_3d";

/* OS OBJETOS DA VIAGEM, feitos só com código: a moeda em relevo, o celular, o cartão, o globo de pontos e o estúdio claro
   que ilumina todos. Nada daqui sabe da história: quem move é a tela. */

/* ---- o ouro ---- */
/** Do escuro ao aceso: bronze, ouro, mel, pêssego. A luz que bate escolhe a cor (o metal de verdade ficaria amarelo). */
const OURO: [number, string][] = [[0, "#3a1c04"], [0.08, "#74420c"], [0.18, "#a86d2a"], [0.32, "#ca8d42"], [0.52, "#dea05a"], [0.9, "#ebb074"], [1.6, "#f7d8bd"]];
/** Os sete tons do metal da ficha: os do ouro, ou os de uma cor só, da sombra dela à luz. */
export const tonsDe = (cor?: string): [number, string][] => {
  if (!cor) return OURO;
  const m = (para: string, q: number) => `#${new Color(cor).lerp(new Color(para), q).getHexString()}`;
  return OURO.map(([p], i) => [p, [m("#000000", 0.86), m("#000000", 0.66), m("#000000", 0.42), m("#000000", 0.18), cor, m("#ffffff", 0.3), m("#ffffff", 0.72)][i]!]);
};
const ouroDe = (m: MeshStandardMaterial, tons: [number, string][]) => {
  m.userData.chave = `ouro ${tons.map(t => t[1]).join("")}`;
  m.onBeforeCompile = (s: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
    const v = (c: string) => { const k = new Color(c); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`; };
    const passos = tons.slice(1).map(([p, c], i) => `r = mix(r, ${v(c)}, smoothstep(${tons[i]![0].toFixed(3)}, ${p.toFixed(3)}, l));`).join(" ");
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `{ float l = dot(outgoingLight, vec3(0.5, 0.45, 0.05)); vec3 r = ${v(tons[0]![1])}; ${passos} outgoingLight = r; }\n#include <opaque_fragment>`);
  };
  return m;
};

/* ---- a luz ---- */
/** O estúdio CLARO: a sala é branca e quente, o teto acende, o chão e a frente são mais escuros. É ele que faz o ouro ir do
    pêssego (olhando para cima) ao bronze (de frente). */
export function estudioClaro(render: WebGLRenderer, cena: Scene) {
  render.localClippingEnabled = true;
  const sala = new Scene();
  sala.add(new Mesh(new IcosahedronGeometry(20, 24), new ShaderMaterial({ side: BackSide, vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; void main() { vec3 n = normalize(d); float y = n.y;
      float l = mix(0.24, 0.72, smoothstep(-0.85, 0.02, y)); l = mix(l, 1.55, smoothstep(0.0, 0.5, y)); l += 0.75 * smoothstep(0.45, 1.0, y);
      vec3 k = n - normalize(vec3(-0.55, 0.62, 0.62)); l += 2.4 * exp(-dot(k, k) * 10.0); k = n - normalize(vec3(-0.95, 0.05, 0.3)); l += 0.6 * exp(-dot(k, k) * 6.0);
      k = n - normalize(vec3(0.95, 0.1, 0.25)); l += 0.5 * exp(-dot(k, k) * 8.0);
      k = n - vec3(0.05, -0.05, 1.0); l *= 1.0 - 0.68 * exp(-dot(k, k) * 3.8); // atrás de quem olha é escuro: de frente, o ouro vira bronze
      gl_FragColor = vec4(l * mix(vec3(1.0, 0.9, 0.8), vec3(1.0, 0.985, 0.96), smoothstep(-0.5, 0.4, y)), 1.0); }` })));
  const pmrem = new PMREMGenerator(render);
  const alvo = pmrem.fromScene(sala, 0.03, 0.1, 100);
  pmrem.dispose();
  cena.environment = alvo.texture;
  const tabela = tabelaDe(render, alvo.texture);
  cena.userData[TABELA] = tabela.texture;
  const sol = new DirectionalLight("#fff6ea", 0.5);
  sol.position.set(-6, 9, 9);
  cena.add(sol, sol.target);
  return () => { alvo.dispose(); tabela.dispose(); };
}

/* ---- as folhas: um desenho plano na cor certa ---- */
export const SEM_TOM = /* glsl */ `vec3 semTom(vec3 y) { float j = ${JOELHO.toFixed(3)}; vec3 k = min(vec3(0.985), (y - j) / (1.0 - j)); return mix(y, j + (1.0 - j) * 0.5 * log((1.0 + k) / (1.0 - k)), step(j, y)); }`;
/** Um desenho (canvas) numa placa: sai na cor em que foi pintado. `foco` = borrão em partes da placa, `a` = quanto aparece. */
export const folha = (mapa: Texture, vidro = 0) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { mapa: { value: mapa }, a: { value: 1 }, foco: { value: new Vector2() }, vidro: { value: vidro }, corre: { value: 0 }, luz: { value: 1 } },
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
  fragmentShader: /* glsl */ `
    uniform sampler2D mapa; uniform float a; uniform vec2 foco; uniform float vidro; uniform float corre; uniform float luz; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    ${SEM_TOM}
    vec4 le(vec2 u) { vec4 c = texture2D(mapa, u, -0.7); c.rgb *= c.a; return c; }
    void main() {
      vec4 c = le(vUv);
      if (foco.x + foco.y > 1e-5) {
        float s = 1.0;
        for (int i = 1; i < 33; i++) { float r = sqrt(float(i) / 32.0); float g = float(i) * 2.39996; float p = exp(-2.0 * r * r); c += le(vUv + foco * r * vec2(cos(g), sin(g))) * p; s += p; }
        c /= s;
      }
      vec3 cor = c.rgb / max(c.a, 1e-4) * luz;
      if (vidro > 0.0) {
        // a luz que passa na frente do plástico: uma faixa larga que anda quando a peça vira
        float f = vUv.x * 0.9 + vUv.y * 0.35 + corre; cor += vidro * vec3(1.0, 0.72, 0.72) * exp(-pow((f - 0.6) / 0.16, 2.0));
      }
      gl_FragColor = vec4(semTom(clamp(cor, 0.0, 1.0)), c.a * a);
    }`,
});

/* ---- a moeda ---- */
/** Quanto a moeda tem de grossa, em raios. */
export const GROSSA = 0.24;
/** Do desenho em alturas (cinza) para as normais. */
const normais = (q: HTMLCanvasElement, forca: number) => {
  const n = q.width;
  const d = q.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, n, n).data;
  const s = new Uint8Array(n * n * 4);
  const h = (x: number, y: number) => d[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4]! / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h(x - 1, y) - h(x + 1, y)) * forca, dy = (h(x, y + 1) - h(x, y - 1)) * forca;
    const m = 1 / Math.hypot(dx, dy, 1), i = ((n - 1 - y) * n + x) * 4;
    s[i] = (dx * m * 0.5 + 0.5) * 255; s[i + 1] = (dy * m * 0.5 + 0.5) * 255; s[i + 2] = (m * 0.5 + 0.5) * 255; s[i + 3] = 255;
  }
  const t = new DataTexture(s, n, n, RGBAFormat);
  t.colorSpace = LinearSRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};
/** O que vai cunhado no meio: recebe a folha com o zero no centro e 1 = o raio da moeda, y para baixo. Pinta com a cor já posta. */
export type Cunho = (q: CanvasRenderingContext2D) => void;
const caraDaMoeda = (cunho: Cunho, lado: number) => {
  const desenha = (pinta: (q: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = c.height = lado;
    const q = c.getContext("2d", { willReadFrequently: true })!;
    q.translate(lado / 2, lado / 2); q.scale(lado / 2, lado / 2);
    pinta(q);
    return c;
  };
  const anel = (q: CanvasRenderingContext2D, r: number, l: number, cor: string) => { q.strokeStyle = cor; q.lineWidth = l; q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); };
  const raios = (q: CanvasRenderingContext2D, de: number, ate: number, cor: string, l: number) => {
    q.strokeStyle = cor; q.lineWidth = l;
    for (let i = 0; i < 128; i++) { const g = (i / 128) * Math.PI * 2; q.beginPath(); q.moveTo(Math.cos(g) * de, Math.sin(g) * de); q.lineTo(Math.cos(g) * ate, Math.sin(g) * ate); q.stroke(); }
  };
  const perolas = (q: CanvasRenderingContext2D, cor: string, r: number) => { q.fillStyle = cor; for (let i = 0; i < 88; i++) { const g = (i / 88) * Math.PI * 2; q.beginPath(); q.arc(Math.cos(g) * 0.805, Math.sin(g) * 0.805, r, 0, 7); q.fill(); } };
  const macio = (px: number) => `blur(${(px * lado) / 1024}px)`;
  const alto = desenha(q => {
    q.fillStyle = "#404040"; q.fillRect(-1, -1, 2, 2);
    raios(q, 0.36, 0.745, "#5a5a5a", 0.012);
    q.filter = macio(2.2); perolas(q, "#a8a8a8", 0.0155);
    q.filter = macio(4); anel(q, 0.955, 0.13, "#d0d0d0");
    q.filter = macio(5); q.fillStyle = "#b8b8b8"; cunho(q);
  });
  const cor = desenha(q => {
    q.fillStyle = "#a86e24"; q.fillRect(-1, -1, 2, 2);
    raios(q, 0.36, 0.745, "#c98f40", 0.012);
    anel(q, 0.86, 0.03, "#a96a1e");
    perolas(q, "#f3c884", 0.0145);
    q.filter = macio(1.5); anel(q, 0.95, 0.12, "#e0a550");
    q.filter = macio(5); q.fillStyle = "rgba(110,58,10,.65)"; q.save(); q.translate(0.006, 0.014); cunho(q); q.restore();
    q.filter = "none"; q.fillStyle = "#f7c27a"; cunho(q);
  });
  const mapa = new CanvasTexture(cor);
  mapa.colorSpace = "srgb"; mapa.anisotropy = 8;
  return { mapa, relevo: normais(alto, 8 * (lado / 1024)) };
};
const beiraDaMoeda = (dentes: number, lisa: boolean) => {
  const t = tela2d(16, 64, q => { const g = q.createLinearGradient(0, 0, 16, 0); g.addColorStop(0, "#8a4d14"); g.addColorStop(0.35, "#e9ab58"); g.addColorStop(0.7, "#e2a04c"); g.addColorStop(1, "#8a4d14"); if (lisa) { q.fillStyle = "#e9ab58"; q.fillRect(0, 0, 16, 64); q.fillStyle = "#7d4510"; q.fillRect(0, 0, 16, 8); q.fillRect(0, 56, 16, 8); q.fillStyle = "#f3bd6e"; q.fillRect(0, 26, 16, 12); return; } q.fillStyle = g; q.fillRect(0, 0, 16, 64); q.fillStyle = "#e3a552"; q.fillRect(0, 0, 16, 7); q.fillRect(0, 57, 16, 7); });
  t.wrapS = 1000; // RepeatWrapping
  t.repeat.set(dentes, 1);
  return t;
};
/** As três partes da moeda (a beira serrilhada, a cara e a coroa), deitada no plano xy, raio 1, grossa em z. */
export type Moeda = { partes: { geo: BufferGeometry; mat: Material }[] };
export const moeda = (cunho: Cunho, tons: [number, string][], fina = false, grossa = GROSSA): Moeda => {
  const { mapa, relevo } = caraDaMoeda(cunho, fina ? 256 : 1024);
  const ouro = (extra: object) => ouroDe(new MeshStandardMaterial({ color: "#ffffff", metalness: 0.88, roughness: 0.3, envMapIntensity: fina ? 0.95 : 1, ...extra }), tons);
  // (a miúda fica sempre de frente para quem olha: sem mais luz, a pilha inteira vira bronze)
  const cara = ouro({ map: mapa, normalMap: relevo, ...(fina ? { envMapIntensity: 1.5 } : {}) });
  const dentes = fina ? 40 : 128;
  const e = grossa / 2, b = Math.min(0.03, e * 0.5), n = fina ? 44 : 180;
  const perfil = [[0.965, -e], [1 - b * 0.4, -e + b * 0.35], [1, -e + b], [1, e - b], [1 - b * 0.4, e - b * 0.35], [0.965, e]].map(([x, y]) => new Vector2(x, y));
  const lado = new LatheGeometry(perfil, n);
  lado.rotateX(Math.PI / 2);
  // (o torno espalha a textura pela altura: a serrilha é o u)
  const disco = new CircleGeometry(0.97, fina ? 40 : 128);
  // a cara é um tantinho abaulada (só na luz): é isso que faz o brilho escorrer de um lado ao outro quando ela vira
  if (!fina) { const no = disco.getAttribute("normal"), po = disco.getAttribute("position"); for (let i = 0; i < no.count; i++) { const v = new Vector3(po.getX(i) * 0.34, po.getY(i) * 0.34, 1).normalize(); no.setXYZ(i, v.x, v.y, v.z); } }
  const frente = disco.clone().translate(0, 0, e);
  const tras = disco.clone().rotateY(Math.PI).translate(0, 0, -e);
  return { partes: [{ geo: lado, mat: ouro({ map: beiraDaMoeda(dentes, fina), roughness: 0.42, side: DoubleSide }) }, { geo: frente, mat: cara }, { geo: tras, mat: cara }] };
};
/** Uma moeda só. */
export const umaMoeda = (m: Moeda) => { const g = new Group(); for (const p of m.partes) g.add(new Mesh(p.geo, p.mat)); return g; };
/** Muitas moedas de uma vez: `poe(i, matriz)`, e `mostra(n)`. */
export const moedas = (m: Moeda, quantas: number) => {
  const g = new Group();
  const lotes = m.partes.map(p => { const x = new InstancedMesh(p.geo, p.mat, quantas); x.frustumCulled = false; g.add(x); return x; });
  return { grupo: g, poe: (i: number, x: Matrix4) => lotes.forEach(l => l.setMatrixAt(i, x)), fim: () => lotes.forEach(l => { l.instanceMatrix.needsUpdate = true; }) };
};

/* ---- o celular ---- */
/** 1 = a largura da tela acesa. A tela olha para +z, no plano z = 0. */
export const APARELHO = { l: 1, a: 2.185, raio: 0.15, moldura: 0.02, metal: 0.015, e: 0.12 };
export function aparelho(cor: string, mapaDaTela: Texture, marca?: Texture) {
  const { l, a, raio, moldura, metal: m, e } = APARELHO;
  const g = new Group();
  const L = l + 2 * (moldura + m), A = a + 2 * (moldura + m), R = raio + moldura + m;
  const base = new Color(cor);
  // a mesma cor, acesa: é ela que brilha na lateral e na marca das costas
  const hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl);
  const viva = new Color().setHSL(hsl.h, hsl.s > 0.12 ? 1 : hsl.s, 0.58);
  const lado = metal(cor, 0.3);
  lado.color = base.clone().lerp(viva, 0.12).multiplyScalar(0.8);
  const vidro = new MeshStandardMaterial({ color: base.clone().multiplyScalar(0.72), metalness: 0.6, roughness: 0.42 });
  const b = 0.036;
  // a beira arredondada do corpo; a tela fica rente à frente dele
  const corpo = new Mesh(beira(L, A, R, [...canto(b, 0.004, 1), ...canto(b, -e, -1)]), lado);
  g.add(corpo);
  const preto = new Mesh(chapa(l + 2 * moldura + 0.004, a + 2 * moldura + 0.004, raio + moldura), new MeshBasicMaterial({ color: "#0b0507" }));
  preto.position.z = 0.0045;
  const aba = new Mesh(chapa(L - 0.01, A - 0.01, R - 0.005), new MeshStandardMaterial({ color: base.clone().multiplyScalar(0.36), metalness: 0.9, roughness: 0.35 }));
  aba.position.z = 0.003;
  const geoTela = chapa(l, a, raio);
  const p = geoTela.attributes.position!, uv: number[] = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / l + 0.5, p.getY(i) / a + 0.5);
  geoTela.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  const tela = new Mesh(geoTela, folha(mapaDaTela));
  tela.position.z = 0.006;
  g.add(aba, preto, tela);
  // as costas: o vidro, a barra das câmeras e a marca de quem pediu
  const costas = new Group();
  costas.rotation.y = Math.PI;
  costas.position.z = -e;
  const chao = new Mesh(chapa(L - 2 * b, A - 2 * b, R - b), new MeshStandardMaterial({ color: base.clone().multiplyScalar(0.6), metalness: 0.8, roughness: 0.36 }));
  const placa = new Mesh(chapa(L - 0.07, A - 0.76, 0.13), vidro);
  placa.position.set(0, -0.34, 0.0025);
  costas.add(chao, placa);
  const barraL = L - 0.09, barraA = 0.6, by = A / 2 - 0.045 - barraA / 2, alto = 0.03;
  const barra = new Mesh(beira(barraL, barraA, 0.2, [[0, 0, 1, 0.1], ...canto(0.03, alto, 1).slice().reverse()]), new MeshStandardMaterial({ color: base.clone().multiplyScalar(0.55), metalness: 0.8, roughness: 0.42 }));
  (barra.material as MeshStandardMaterial).side = DoubleSide;
  barra.position.set(0, by, 0);
  const topo = new Mesh(chapa(barraL - 0.06, barraA - 0.06, 0.17), new MeshStandardMaterial({ color: base.clone().multiplyScalar(0.85), metalness: 0.8, roughness: 0.36 }));
  topo.position.set(0, by, alto);
  costas.add(barra, topo);
  const aro = metal(cor, 0.22), escuro = new MeshStandardMaterial({ color: "#0a0a0d", metalness: 0.3, roughness: 0.12 }), olho = new MeshStandardMaterial({ color: "#4a505a", metalness: 0.9, roughness: 0.3 });
  for (const [x, y] of [[-0.34, 0.15], [-0.34, -0.15], [-0.075, 0]] as const) {
    const lente = new Group();
    const tubo = new Mesh(new CylinderGeometry(0.105, 0.108, 0.05, 48, 1, true).rotateX(Math.PI / 2), aro);
    const frente = new Mesh(new CircleGeometry(0.094, 48), escuro);
    const anel = new Mesh(new LatheGeometry([[0.094, 0], [0.098, 0.006], [0.105, 0]].map(([u, v]) => new Vector2(u, v)), 48).rotateX(Math.PI / 2), aro);
    const dentro = new Mesh(new CircleGeometry(0.045, 32), olho);
    const pupila = new Mesh(new CircleGeometry(0.028, 32), escuro);
    frente.position.z = 0.022; anel.position.z = 0.025; dentro.position.z = 0.024; pupila.position.z = 0.026;
    lente.add(tubo, frente, anel, dentro, pupila);
    lente.scale.setScalar(1.12);
    lente.position.set(x, by + y, alto + 0.024);
    costas.add(lente);
  }
  const flash = new Mesh(new CircleGeometry(0.045, 32), new MeshBasicMaterial({ color: "#f2dcc0" }));
  flash.position.set(0.33, by + 0.12, alto + 0.003);
  const sensor = new Mesh(new CircleGeometry(0.036, 32), escuro);
  sensor.position.set(0.33, by - 0.12, alto + 0.003);
  costas.add(flash, sensor);
  if (marca) {
    const s = new Mesh(new PlaneGeometry(0.26, 0.26), new MeshStandardMaterial({ map: marca, transparent: true, metalness: 0.8, roughness: 0.3, color: viva.clone().lerp(new Color("#ffffff"), 0.45) }));
    s.position.set(0, -A * 0.13, 0.004);
    costas.add(s);
  }
  g.add(costas);
  const botao = (sx: 1 | -1, y: number, c: number) => { const x = new Mesh(new BoxGeometry(0.012, c, 0.034), aba.material); x.position.set(sx * (L / 2 + 0.004), y, -e / 2); g.add(x); };
  botao(1, 0.33, 0.28);
  return { grupo: g, tela, cantos: [[L / 2, A / 2], [-L / 2, A / 2], [L / 2, -A / 2], [-L / 2, -A / 2]] as [number, number][] };
}

/* ---- o cartão ---- */
export const CARTAO = { l: 0.905, a: 0.569, raio: 0.045 };
export function cartao(frente: Texture, verso: Texture, cor: string) {
  const { l, a, raio } = CARTAO;
  const g = new Group();
  const lado = (mapa: Texture) => {
    const geo = chapa(l, a, raio), p = geo.attributes.position!, uv: number[] = [];
    for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / l + 0.5, p.getY(i) / a + 0.5);
    geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    return new Mesh(geo, folha(mapa, 0.0001));
  };
  const [f, v] = [lado(frente), lado(verso)];
  f.position.z = 0.0045; v.rotation.y = Math.PI; v.position.z = -0.0045;
  g.add(new Mesh(beira(l, a, raio, [[0, 0.0045, 1, 0], [0, -0.0045, 1, 0]]), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(0.7), side: DoubleSide })), f, v);
  // (a tela também é translúcida: sem ordem fixa, o cartão some atrás dela quando o aparelho está de lado)
  g.traverse((o: Mesh) => { o.renderOrder = 5; });
  return { grupo: g, frente: f.material as ShaderMaterial, verso: v.material as ShaderMaterial };
}

/* ---- o globo de pontos ---- */
const RAD = Math.PI / 180;
export const naEsfera = (lat: number, lon: number, r = 1) => new Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)).multiplyScalar(r);
/** `terra(lon, lat)` diz onde há terra. As cores vão de `de` (esquerda de quem olha) a `ate` (direita). */
export function globoDePontos(terra: (lon: number, lat: number) => boolean, o: { base: string; de: string; ate: string; onda: string }) {
  const g = new Group();
  const esfera = new Mesh(new IcosahedronGeometry(1, 48), new ShaderMaterial({ uniforms: { base: { value: new Color(o.base) } }, vertexShader: "varying vec3 vN; void main() { vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 base; varying vec3 vN; ${SEM_TOM} void main() { vec3 n = normalize(vN); float l = dot(n, normalize(vec3(-0.42, 0.62, 0.66))); vec3 c = base * mix(vec3(0.5, 0.46, 0.44), vec3(1.0), smoothstep(-0.85, 0.5, l)); c = mix(c, base * 1.06, 0.6 * smoothstep(0.35, 1.0, l)); gl_FragColor = vec4(semTom(clamp(c, 0.0, 1.0)), 1.0); }` }));
  const lugares: Vector3[] = [];
  const passo = 1.72;
  for (let k = 0, lat = -58; lat < 82; lat += passo, k++) {
    const n = Math.round((360 * Math.cos(lat * RAD)) / 1.74);
    for (let i = 0; i < n; i++) { const lon = -180 + ((i + (k % 2) * 0.5) * 360) / n; if (terra(lon, lat)) lugares.push(naEsfera(lat, lon)); }
  }
  const u = { de: { value: new Color(o.de) }, ate: { value: new Color(o.ate) }, quente: { value: new Color(o.onda) }, centro: { value: new Vector3() }, raio: { value: 1 }, /** quantos raios a bola já andou de lado: o degradê é do quadro, não dela */ foi: { value: 0 }, onda: { value: [new Vector3(0, 1, 0), new Vector3(0, 1, 0)] }, anda: { value: new Vector2(-1, -1) }, forca: { value: new Vector2() } };
  const mat = new ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
      uniform vec3 centro; uniform float raio; uniform float foi; uniform vec3 onda[2]; uniform vec2 anda; uniform vec2 forca; varying float vLado; varying float vOnda; varying float vAlto; varying float vFrente;
      void main() {
        vec3 c = normalize(instanceMatrix[3].xyz); float p = 0.0;
        for (int i = 0; i < 2; i++) { float d = acos(clamp(dot(c, onda[i]), -1.0, 1.0)); p += forca[i] * exp(-pow((d - anda[i]) / 0.13, 2.0)); }
        vec4 m = instanceMatrix * vec4(position * (1.0 + 0.28 * min(p, 1.0)), 1.0);
        m.xyz *= 1.0 + 0.012 * p;
        vec4 w = modelMatrix * m; vec3 q = (w.xyz - centro) / raio; vLado = q.x + foi; vAlto = q.y; vFrente = q.z; vOnda = min(p, 1.0);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 de; uniform vec3 ate; uniform vec3 quente; varying float vLado; varying float vOnda; varying float vAlto; varying float vFrente;
      ${SEM_TOM}
      void main() {
        vec3 c = mix(de, ate, smoothstep(-0.25, 1.0, vLado));
        c = mix(c, quente * 0.8, 0.45 * smoothstep(0.25, 0.95, vAlto) * smoothstep(-0.9, 0.0, vLado));
        c = mix(c, quente, vOnda * 0.75);
        gl_FragColor = vec4(semTom(c), 1.0);
      }`,
  });
  const pontos = new InstancedMesh(new CircleGeometry(0.0143, 10), mat, lugares.length);
  const x = new Matrix4(), olha = new Matrix4(), cima = new Vector3(0, 1, 0), zero = new Vector3();
  lugares.forEach((p, i) => { olha.lookAt(p, zero, cima); x.copy(olha).setPosition(p.clone().multiplyScalar(1.0025)); pontos.setMatrixAt(i, x); });
  pontos.frustumCulled = false;
  g.add(esfera, pontos);
  return { grupo: g, u, quantos: lugares.length };
}
/** Um fio que cresce (o caminho): o tubo inteiro é feito uma vez e `ate` (0 a 1) diz quanto dele aparece. */
export function fio(pontos: Vector3[], grosso: number, cor: string, a = 1) {
  const n = pontos.length, m = 8, pos: number[] = [], idx: number[] = [], v: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = pontos[Math.min(n - 1, i + 1)]!.clone().sub(pontos[Math.max(0, i - 1)]!).normalize();
    const u = pontos[i]!.clone().normalize(), w = new Vector3().crossVectors(t, u).normalize(), c = new Vector3().crossVectors(w, t);
    for (let j = 0; j < m; j++) { const g = (j / m) * Math.PI * 2; const p = pontos[i]!.clone().addScaledVector(w, Math.cos(g) * grosso).addScaledVector(c, Math.sin(g) * grosso); pos.push(p.x, p.y, p.z); v.push(i / (n - 1)); }
    if (i) for (let j = 0; j < m; j++) { const [A, B, C, D] = [(i - 1) * m + j, (i - 1) * m + ((j + 1) % m), i * m + j, i * m + ((j + 1) % m)]; idx.push(A, C, B, B, C, D); }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("parte", new Float32BufferAttribute(v, 1));
  geo.setIndex(idx);
  const mat = new ShaderMaterial({ transparent: a < 1, depthWrite: a >= 1, side: DoubleSide, uniforms: { cor: { value: new Color(cor) }, ate: { value: 0 }, a: { value: a } }, vertexShader: "attribute float parte; varying float vP; void main() { vP = parte; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `uniform vec3 cor; uniform float ate; uniform float a; varying float vP; ${SEM_TOM} void main() { if (vP > ate) discard; gl_FragColor = vec4(semTom(cor), a); }` });
  const x = new Mesh(geo, mat);
  x.frustumCulled = false;
  return x;
}
