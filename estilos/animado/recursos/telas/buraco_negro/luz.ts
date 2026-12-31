/* A LUZ: soma os instantes do quadro (o borrão de movimento e a beira lisa), deixa o brilho vazar e dobra a curva de tom. */
import { AdditiveBlending, GLSL3, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";
const V = "out vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const passe = (frag: string, uniforms: Record<string, { value: unknown }>, soma = false) => { const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, transparent: soma, blending: soma ? AdditiveBlending : NoBlending, uniforms, vertexShader: V, fragmentShader: "precision highp float; in vec2 v; out vec4 sai;\n" + frag })); m.frustumCulled = false; return m; };
const alvo = () => new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
export class Luz {
  readonly soma = alvo(); private a = [alvo(), alvo(), alvo(), alvo()]; private b = [alvo(), alvo(), alvo(), alvo()];
  private cena = new Scene(); private olho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private junta = passe("uniform sampler2D de; uniform float peso; void main() { sai = vec4(texture(de, v).rgb * peso, 1.0); }", { de: { value: null }, peso: { value: 1 } }, true);
  private desce = passe("uniform sampler2D de; uniform vec2 px; uniform float corte; void main() { vec3 c = vec3(0.0); for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) c += texture(de, v + px * vec2(i, j)).rgb; c *= 0.25; sai = vec4(max(vec3(0.0), min(c, vec3(4.0)) - corte), 1.0); }", { de: { value: null }, px: { value: new Vector2() }, corte: { value: 0 } });
  private borra = passe("uniform sampler2D de; uniform vec2 px; void main() { vec3 c = texture(de, v).rgb * 0.1964; float w[4] = float[4](0.1747, 0.1210, 0.0665, 0.0286); float o[4] = float[4](1.0, 2.0, 3.0, 4.0); for (int i = 0; i < 4; i++) c += (texture(de, v + px * o[i]).rgb + texture(de, v - px * o[i]).rgb) * w[i]; sai = vec4(c / 0.978, 1.0); }", { de: { value: null }, px: { value: new Vector2() } });
  private fim = passe(`uniform sampler2D de, b0, b1, b2, b3; uniform float brilho, zoom, grito; vec3 tela(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    float acaso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() { vec2 k = (v - 0.5) / zoom + 0.5; vec2 g = (k - 0.5) * 0.022 * grito; vec3 c = vec3(texture(de, k + g).r, texture(de, k).g, texture(de, k - g).b) + brilho * (0.30 * texture(b0, k).rgb + 0.26 * texture(b1, k).rgb + 0.24 * texture(b2, k).rgb + 0.22 * texture(b3, k).rgb);
      vec3 j = vec3(0.62); c = mix(c, j + (1.0 - j) * tanh((c - j) / (1.0 - j)), step(j, c)); sai = vec4(tela(c) + (acaso(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }`, { de: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, brilho: { value: 1 }, zoom: { value: 1 }, grito: { value: 0 } });
  /** A pancada da música: aproxima o quadro e soma brilho. */
  zoom = 1; sobra = 0;
  /** O grito: as cores se separam para as beiras. */
  grito = 0;
  constructor(private r: WebGLRenderer) {}
  private corre(m: Mesh, para: WebGLRenderTarget | null) { this.cena.clear(); this.cena.add(m); this.r.setRenderTarget(para); this.r.render(this.cena, this.olho); }
  comeca(W: number, H: number) { this.soma.setSize(W, H); for (let i = 0; i < 4; i++) { const k = 4 << i; for (const x of [this.a[i]!, this.b[i]!]) x.setSize(Math.ceil(W / k), Math.ceil(H / k)); } this.r.setRenderTarget(this.soma); this.r.setClearColor(0, 0); this.r.clear(); }
  mais(de: Texture, peso: number) { const u = (this.junta.material as ShaderMaterial).uniforms; u.de!.value = de; u.peso!.value = peso; this.corre(this.junta, this.soma); }
  termina(brilho: number) {
    let de: WebGLRenderTarget = this.soma;
    for (let i = 0; i < 4; i++) {
      const d = (this.desce.material as ShaderMaterial).uniforms, b = (this.borra.material as ShaderMaterial).uniforms, A = this.a[i]!, B = this.b[i]!;
      d.de!.value = de.texture; d.px!.value.set((i ? 0.5 : 1) / de.width, (i ? 0.5 : 1) / de.height); d.corte!.value = i ? 0 : 0.05; this.corre(this.desce, A);
      b.de!.value = A.texture; b.px!.value.set(1 / A.width, 0); this.corre(this.borra, B); b.de!.value = B.texture; b.px!.value.set(0, 1 / A.height); this.corre(this.borra, A); de = A;
    }
    const u = (this.fim.material as ShaderMaterial).uniforms; u.de!.value = this.soma.texture; this.a.forEach((x, i) => (u["b" + i]!.value = x.texture)); u.brilho!.value = brilho + this.sobra; u.zoom!.value = this.zoom; u.grito!.value = this.grito; this.corre(this.fim, null);
  }  fecha() { for (const x of [this.soma, ...this.a, ...this.b]) x.dispose(); }
}
