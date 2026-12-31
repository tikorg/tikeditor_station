import { AddEquation, CanvasTexture, Color, CustomBlending, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, SRGBColorSpace, type Texture } from "three";
import { ICONES } from "../icones";
/* AS PEÇAS: folha com desenho, letra a letra, e os fundos feitos de luz. A cor sai com a cor pedida: `semTom` desfaz a curva do fim. */
export const TOM = `vec3 semTom(vec3 y) { float j = 0.62; vec3 k = min(vec3(0.985), (y - j) / (1.0 - j)); return mix(y, j + (1.0 - j) * 0.5 * log((1.0 + k) / (1.0 - k)), step(j, y)); }`;
export const sobre = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendEquation: AddEquation } as const;
const VX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
export const desenho = (l: number, a: number, pinta: (c: CanvasRenderingContext2D) => void) => {
  const q = document.createElement("canvas"); q.width = l; q.height = a; const c = q.getContext("2d")!; pinta(c);
  const t = new CanvasTexture(q); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t;
};
export type Folhinha = Mesh;
/** Uma folha com um desenho; `cor` multiplica, `luz` passa do branco e faz brilhar, `op` some. */
export const folhinha = (mapa: Texture, l: number, a: number): Folhinha => {
  const m = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ ...sobre, depthTest: false, side: DoubleSide, uniforms: { mapa: { value: mapa }, cor: { value: new Color("#fff") }, luz: { value: 1 }, op: { value: 1 } }, vertexShader: VX,
    fragmentShader: `uniform sampler2D mapa; uniform vec3 cor; uniform float luz, op; varying vec2 vUv; ${TOM} void main() { vec4 c = texture2D(mapa, vUv); float a = c.a * op; gl_FragColor = vec4(semTom(c.rgb * cor) * luz * a, a); }` }));
  m.scale.set(l, a, 1); return m;
};
export type Fonte = { nome: string; peso: number; aperto?: number; italico?: boolean };
export type Letra = { m: Folhinha; x: number; l: number; c: string };
/** Um texto em letras soltas, em `em` = 1: cada uma tem o seu lugar (`x`, o meio dela) e se mexe sozinha. */
export class Texto {
  readonly grupo = new Group(); readonly letras: Letra[] = []; readonly largura: number;
  constructor(texto: string, f: Fonte) {
    const E = 220, q = document.createElement("canvas").getContext("2d")!; const fonte = `${f.italico ? "italic " : ""}${f.peso} ${E}px "${f.nome}", Inter, sans-serif`; const ap = f.aperto ?? -0.035;
    q.font = fonte; const mede = (s: string) => q.measureText(s).width / E + ap * [...s].length; const todas = [...texto];
    todas.forEach((c, i) => {
      if (c === " ") return; const l = q.measureText(c).width / E, x0 = mede(todas.slice(0, i + 1).join("")) - l - ap, folga = 0.16, L = l + 2 * folga;
      const t = desenho(Math.ceil(L * E), Math.ceil(1.5 * E), k => { k.font = fonte; k.fillStyle = "#fff"; k.textBaseline = "alphabetic"; k.fillText(c, folga * E, 1.1 * E); });
      const m = folhinha(t, L, 1.5); m.userData.meio = l / 2; this.grupo.add(m); this.letras.push({ m, x: x0 + l / 2, l, c });
    });
    this.largura = mede(texto) - ap;
  }
}
/** A altura em que o meio da folha da letra fica quando a linha de base é y = 0. */
export const BASE = 0.35;
const CH = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
export const chao = (frag: string, uniforms: Record<string, { value: unknown }>) => { const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ ...sobre, depthTest: false, uniforms: { asp: { value: 1 }, ...uniforms }, vertexShader: CH,
  fragmentShader: `uniform float asp; varying vec2 vUv; ${TOM} float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); } float n1(float x, float per) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(h1(mod(i, per)), h1(mod(i + 1.0, per)), f); }\n${frag}` })); m.frustumCulled = false; return m as Folhinha; };
/** Um ícone da biblioteca, num quadrado de `t` com o meio em (x, y). */
export const icone = (q: CanvasRenderingContext2D, nome: string, x: number, y: number, t: number, cor: string, grosso = 2) => {
  const formas = Object.hasOwn(ICONES, nome) ? ICONES[nome]! : [];
  q.save(); q.translate(x - t / 2, y - t / 2); q.scale(t / 24, t / 24); q.strokeStyle = q.fillStyle = cor; q.lineWidth = grosso; q.lineCap = "round"; q.lineJoin = "round";
  for (const f of formas) {
    const n = (k: string) => Number(f[k] ?? 0), p = f.t === "path" ? new Path2D(String(f.d)) : new Path2D();
    if (f.t === "circle") p.arc(n("cx"), n("cy"), n("r"), 0, 7);
    if (f.t === "rect") p.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
    if (f.cheio) q.fill(p); else q.stroke(p);
  }
  q.restore();
};
