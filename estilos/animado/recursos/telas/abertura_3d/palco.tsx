import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AdditiveBlending, BufferGeometry, Color, Euler, Float32BufferAttribute, Group, HalfFloatType, Matrix4, Mesh, NoBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry,
  Points, Quaternion, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, WebGLRenderTarget, type Texture,
} from "three";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment } from "remotion";
import { FPS } from "../../theme";
import { estudio, JOELHO, reflexoLeve } from "../pecas_3d";
import { poses, semFoto } from "../palco_3d";
import { tonsDaLuz } from "../transforma";
import { coisa, type Parte } from "./coisa";
import { CELULAR, celular, lente, LENTE_1, TELA, type Lente } from "./objetos";

/* O PALCO DA ABERTURA: desenha a lente e o celular num canvas, com o mesmo chão do `Plano` do filme. Quem diz o que
   acontece é o `roteiro(t)`, uma função do segundo: o mesmo segundo dá sempre o mesmo quadro. O borrão de movimento é
   feito aqui dentro (várias poses somadas em luz, antes de virar cor), nunca com cópias da tela. */

export type Estado = {
  /** a distância da câmera ao que está no meio (use `distancia`) */
  dist: number;
  /** onde o eixo da cena cai no quadro, em partes da ALTURA, do meio (y para baixo) */
  x: number;
  y: number;
  /** 0 = gira e fica em volta da lente; 1 = em volta do meio do celular */
  eixo: number;
  /** graus: `rx` deita para trás (-) e para frente (+), `ry` vira (180 = a tela), `rz` tomba no quadro */
  rx: number;
  ry: number;
  rz: number;
  /** 0 montada, 1 em peças */
  abre: number;
  /** o corpo da lente solta aparece? o celular aparece? */
  corpo: boolean;
  celular: boolean;
  /** a coisa do negócio que aparece: o número da cena dela */
  objeto?: number;
  /** 0 a 1: o tamanho do que está em cena (0 = sumiu; é aí que uma coisa troca com a outra) */
  tam?: number;
  /** 0 a 1: a logo se formando; e o tamanho dela (0 = sumiu lá no fundo) */
  logo: number;
  logoTam: number;
  /** onde está o brilho que corre pela logo (-1,6 a 1,6) */
  brilho: number;
  /** 0 a 1: a janela refletida no vidro */
  janela: number;
  /** o risco de luz: força (0 a 1) e o lugar (partes da altura, do meio) */
  risco: number;
  riscoX: number;
  riscoY: number;
};

const ABERTURA = 30;
const TAN = Math.tan((ABERTURA * Math.PI) / 360);
/** A que distância `unidades` ocupam `parte` da altura do quadro. */
export const distancia = (unidades: number, parte: number) => unidades / parte / (2 * TAN);
const RAD = Math.PI / 180;

const raiz = (s: Estado) => {
  const giro = new Quaternion().setFromEuler(new Euler(s.rx * RAD, s.ry * RAD, s.rz * RAD, "ZXY"));
  const eixo = new Vector3(LENTE_1.x * (1 - s.eixo), LENTE_1.y * (1 - s.eixo), LENTE_1.z * (1 - s.eixo)).applyQuaternion(giro);
  const alto = 2 * TAN * s.dist;
  const tam = Math.max(1e-4, s.tam ?? 1);
  eixo.multiplyScalar(tam);
  return new Matrix4().compose(new Vector3(s.x * alto - eixo.x, -s.y * alto - eixo.y, -eixo.z), giro, new Vector3(tam, tam, tam));
};
const noQuadro = (s: Estado, m: Matrix4, p: [number, number, number], w: number, h: number) => {
  const v = new Vector3(...p).applyMatrix4(m);
  const f = h / 2 / TAN / Math.max(0.05, s.dist - v.z);
  return { x: w / 2 + v.x * f, y: h / 2 - v.y * f };
};
/** Os 4 cantos da tela do celular no quadro (px): em cima à esquerda, à direita, embaixo à direita, à esquerda, como quem
    olha para a tela. `deFrente` = a tela está virada para a câmera. */
export const cantosDaTela = (s: Estado, w: number, h: number) => {
  const m = raiz(s);
  const [x, y, z] = [TELA.l / 2, TELA.a / 2, -CELULAR.e / 2 - 0.006];
  const cantos = ([[x, y, z], [-x, y, z], [-x, -y, z], [x, -y, z]] as [number, number, number][]).map(p => noQuadro(s, m, p, w, h));
  const [a, b, , d] = cantos as [typeof cantos[0], typeof cantos[0], typeof cantos[0], typeof cantos[0]];
  return { cantos, deFrente: (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0 };
};
/** A `matrix3d` que leva um retângulo de `l` × `a` (com o zero no canto) para 4 cantos quaisquer. */
export const paraOsCantos = (l: number, a: number, c: { x: number; y: number }[]) => {
  const [p0, p1, p2, p3] = c as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p0.x, p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y, p0.y, g, h, 1] as const;
  return `matrix3d(${[m[0] / l, m[3] / l, 0, m[6] / l, m[1] / a, m[4] / a, 0, m[7] / a, 0, 0, 1, 0, m[2], m[5], 0, 1].map(n => n.toFixed(9)).join(",")})`;
};

const CHEIO = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

class Palco {
  private render: WebGLRenderer;
  private cena = new Scene();
  private camera = new PerspectiveCamera(ABERTURA, 1, 0.05, 200);
  private raiz = new Group();
  private solta: Lente;
  private aparelho: ReturnType<typeof celular>;
  private coisas: (Group | null)[];
  private poeira: Points;
  private risco: Mesh;
  private alvo: WebGLRenderTarget;
  private soma: WebGLRenderTarget;
  private feito = "";
  private cheio = "";
  private liso: WebGLRenderTarget;
  private junta: Mesh;
  private sai: Mesh;
  private reto = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private so = new Scene();
  private apaga: () => void;

  constructor(caixa: HTMLElement, logo: Texture, proporcao: number, coisas: (Parte[] | null)[], cores: { corpo: string; papel: string; logoBranca: boolean; chao: Vector3[] }) {
    const r = new WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    this.render = r;
    r.autoClear = false;
    r.setClearColor(new Color(0, 0, 0), 0);
    Object.assign(r.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    caixa.appendChild(r.domElement);
    this.apaga = estudio(r, this.cena);
    this.solta = lente(logo, proporcao, cores.logoBranca);
    this.solta.grupo.position.set(LENTE_1.x, LENTE_1.y, LENTE_1.z);
    this.aparelho = celular(cores.corpo, cores.papel);
    this.raiz.matrixAutoUpdate = false;
    this.raiz.add(this.solta.grupo, this.aparelho.grupo);
    // a coisa de cada cena fica no lugar da lente: a câmera é a mesma
    this.coisas = coisas.map(partes => {
      if (!partes) return null;
      const g = coisa(partes);
      g.position.set(LENTE_1.x, LENTE_1.y, LENTE_1.z);
      this.raiz.add(g);
      return g;
    });
    this.cena.add(this.raiz);
    reflexoLeve(this.cena);

    // a poeira no ar: poucos pontos, fracos, que andam devagar
    const n = 46;
    const pos: number[] = [];
    const acaso = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < n; i++) pos.push(acaso(i) - 0.5, acaso(i + 90) - 0.5, acaso(i + 180));
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
    this.poeira = new Points(geo, new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: { t: { value: 0 }, alto: { value: 1920 }, lados: { value: 0.5625 }, perto: { value: 0 } },
      vertexShader: "uniform float t; uniform float alto; uniform float lados; uniform float perto; varying float vL; void main() { vec2 p = position.xy; p += vec2(sin(t * 0.5 + position.z * 20.0), cos(t * 0.4 + position.z * 31.0)) * 0.012; p *= 1.0 + perto * (0.4 + position.z); vL = 0.05 + 0.22 * position.z * position.z; gl_Position = vec4(p * 2.0, 0.0, 1.0); gl_PointSize = alto * (0.0011 + 0.0016 * position.z); }",
      fragmentShader: "varying float vL; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = vL * (1.0 - smoothstep(0.2, 1.0, d)); gl_FragColor = vec4(vec3(a), a); }" }));
    this.poeira.frustumCulled = false;
    this.risco = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: { forca: { value: 0 }, onde: { value: new Vector3() }, lados: { value: 0.5625 } }, vertexShader: CHEIO,
      fragmentShader: "uniform float forca; uniform vec3 onde; uniform float lados; varying vec2 vUv; void main() { vec2 p = vec2((vUv.x - 0.5) * lados, 0.5 - vUv.y) - onde.xy; float a = forca * (0.55 * exp(-abs(p.x) * 17.0) * exp(-abs(p.y) * 900.0) + 0.16 * exp(-dot(p, p) * 900.0) + 0.05 * exp(-abs(p.x) * 9.0) * exp(-abs(p.y) * 160.0)); gl_FragColor = vec4(vec3(a), a); }" }));
    this.risco.frustumCulled = false;
    this.risco.renderOrder = 20;
    this.cena.add(this.poeira, this.risco);

    const opcoes = { type: HalfFloatType, depthBuffer: true, samples: 4 };
    this.alvo = new WebGLRenderTarget(8, 8, opcoes);
    this.liso = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: true, samples: 0 });
    this.soma = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false });
    this.junta = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending, uniforms: { de: { value: this.alvo.texture }, peso: { value: 1 } }, vertexShader: CHEIO, fragmentShader: "uniform sampler2D de; uniform float peso; varying vec2 vUv; void main() { gl_FragColor = texture2D(de, vUv) * peso; }" }));
    this.sai = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { de: { value: this.soma.texture }, quadro: { value: new Vector3() }, chao: { value: cores.chao } }, vertexShader: CHEIO,
      fragmentShader: `uniform sampler2D de; uniform vec3 quadro; uniform vec3 chao[3]; varying vec2 vUv;
        vec3 tom(vec3 x) { float j = ${JOELHO.toFixed(3)}; return mix(x, j + (1.0 - j) * tanh((x - j) / (1.0 - j)), step(j, x)); }
        vec3 tela(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float acaso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() { vec4 c = texture2D(de, vUv); float a = clamp(c.a, 0.0, 1.0);
          // o chão do filme, desenhado aqui com um grão que o olho não vê: num escuro liso, 8 bits fazem degraus
          float d = length((vUv - 0.5) * quadro.xy) / quadro.z;
          vec3 atras = d < 0.62 ? mix(chao[0], chao[1], d / 0.62) : mix(chao[1], chao[2], min(1.0, (d - 0.62) / 0.38));
          vec3 cor = mix(atras, tela(tom(c.rgb / max(a, 1e-4))), a); cor += (acaso(gl_FragCoord.xy) + acaso(gl_FragCoord.yx + 7.0) - 1.0) / 255.0 * (1.0 - smoothstep(0.7, 0.9, cor.g)); gl_FragColor = vec4(clamp(cor, 0.0, 1.0), 1.0); }` }));
    for (const m of [this.junta, this.sai]) m.frustumCulled = false;
  }

  private poe(s: Estado, t: number) {
    this.camera.position.set(0, 0, s.dist);
    this.camera.near = Math.max(0.05, s.dist - 30);
    this.camera.far = s.dist + 40;
    this.camera.updateProjectionMatrix();
    this.raiz.matrix.copy(raiz(s));
    this.raiz.matrixWorldNeedsUpdate = true;
    this.solta.corpo.visible = s.corpo;
    // (a frente da lente é também a do celular: some só quando a coisa do negócio está em cena)
    this.solta.grupo.visible = s.corpo || s.celular;
    this.coisas.forEach((g, i) => { if (g) g.visible = s.objeto === i && (s.tam ?? 1) > 0.002; });
    this.solta.abre(s.abre);
    this.aparelho.grupo.visible = s.celular;
    const m = this.solta.logo.material as ShaderMaterial;
    this.solta.logo.visible = s.logo > 0 && s.logoTam > 0.04;
    this.solta.logo.scale.setScalar(Math.max(0.001, s.logoTam));
    m.uniforms.p!.value = s.logo;
    m.uniforms.brilho!.value = s.brilho;
    m.uniforms.some!.value = Math.min(1, Math.max(0, (s.logoTam - 0.05) / 0.16));
    this.solta.reflexo.uniforms.janela!.value = s.janela;
    const p = (this.poeira.material as ShaderMaterial).uniforms;
    p.t!.value = t;
    p.perto!.value = Math.max(0, 1 - s.dist / 16);
    const f = (this.risco.material as ShaderMaterial).uniforms;
    f.forca!.value = s.risco;
    (f.onde!.value as Vector3).set(s.riscoX, s.riscoY, 0);
    this.risco.visible = s.risco > 0.01;
  }

  desenha(roteiro: (t: number) => Estado, t: number, w: number, h: number, borra: boolean) {
    const r = this.render;
    const px = Math.min(2, Math.max(0.25, window.devicePixelRatio || 1));
    const [W, H] = [Math.round(w * px), Math.round(h * px)];
    // (no render o React passa aqui a cada conta que a página refaz: o mesmo instante não é desenhado de novo)
    const instante = `${t} ${W} ${H}`;
    if (borra && this.feito === instante) return;
    this.feito = instante;
    if (this.cheio !== `${W} ${H}`) {
      this.cheio = `${W} ${H}`;
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.camera.aspect = W / H;
      for (const m of [this.poeira, this.risco]) (m.material as ShaderMaterial).uniforms.lados!.value = W / H;
      (this.poeira.material as ShaderMaterial).uniforms.alto!.value = H;
      ((this.sai.material as ShaderMaterial).uniforms.quadro!.value as Vector3).set(W, H, Math.hypot(W, H) * 0.42);
    }
    const { n, parte } = borra ? this.copias(roteiro, t, W, H) : { n: 1, parte: 1 };
    // parada: um desenho só, com a beira suavizada pelo 4×. Andando: cada pose cai em outro pedaço do pixel e a soma já
    // suaviza, sem o 4× (sem placa de vídeo ele custa mais que o desenho)
    const parada = n === 1;
    const alvo = parada ? this.alvo : this.liso;
    const [aw, ah] = [Math.round(W * parte), Math.round(H * parte)];
    // (a soma tem o tamanho do desenho: só a última passada, a que vira cor, é no tamanho do quadro)
    for (const x of [alvo, this.soma]) if (x.width !== aw || x.height !== ah) x.setSize(aw, ah);
    r.setRenderTarget(this.soma);
    r.clear();
    for (let i = 0; i < n; i++) {
      const s = t + ((i / n) * 0.5) / FPS;
      this.poe(roteiro(s), s);
      if (!parada) this.camera.setViewOffset(aw, ah, ((i * 0.618) % 1) - 0.5, ((i * 0.382 + 0.25) % 1) - 0.5, aw, ah);
      else this.camera.clearViewOffset();
      r.setRenderTarget(alvo);
      r.clear();
      r.render(this.cena, this.camera);
      (this.junta.material as ShaderMaterial).uniforms.de!.value = alvo.texture;
      (this.junta.material as ShaderMaterial).uniforms.peso!.value = 1 / n;
      this.copia(this.junta, this.soma);
    }
    r.setRenderTarget(null);
    r.clear();
    this.copia(this.sai, null);
  }
  private copia(m: Mesh, para: WebGLRenderTarget | null) {
    this.so.clear();
    this.so.add(m);
    this.render.setRenderTarget(para);
    this.render.render(this.so, this.reto);
  }
  /** Quantas poses somar: uma a cada poucos px do ponto que mais anda enquanto o obturador está aberto. */
  private copias(roteiro: (t: number) => Estado, t: number, w: number, h: number) {
    const [a, b] = [roteiro(t), roteiro(t + 0.5 / FPS)];
    const [ma, mb] = [raiz(a), raiz(b)];
    const { x, y, z } = LENTE_1;
    const pontos: [number, number, number][] = [[x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z]];
    if (a.celular) pontos.push([CELULAR.l / 2, CELULAR.a / 2, 0], [-CELULAR.l / 2, CELULAR.a / 2, 0], [CELULAR.l / 2, -CELULAR.a / 2, 0], [-CELULAR.l / 2, -CELULAR.a / 2, 0]);
    if (a.objeto !== undefined) pontos.push([x + 0.8, y + 0.8, z], [x - 0.8, y + 0.8, z], [x + 0.8, y - 0.8, z], [x - 0.8, y - 0.8, z], [x, y, z + 1]);
    if (a.corpo) pontos.push([x, y, z - 1.1 - 2.4 * a.abre]);
    const anda = pontos.map(p => {
      const [i, j] = [noQuadro(a, ma, p, w, h), noQuadro(b, mb, p, w, h)];
      const perto = Math.abs(i.x - w / 2) < w && Math.abs(i.y - h / 2) < h;
      return perto ? Math.hypot(i.x - j.x, i.y - j.y) : 0;
    });
    return poses(Math.max(0, ...anda), Math.max(w, h));
  }
  fecha() {
    this.apaga();
    this.alvo.dispose();
    this.liso.dispose();
    this.soma.dispose();
    this.render.dispose();
    this.render.forceContextLoss();
    this.render.domElement.remove();
  }
}

const rgb = (cor: string) => new Vector3(...([1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255) as [number, number, number]));

/** A lente e o celular no quadro. `t` = o segundo da cena; `logo` = o endereço da logo que se forma na lente (null = a
    lente vazia); `corpo` = a cor do celular; `papel` = a cor da tela acesa (a do chão da próxima cena); `noite` e `luz` = os do `Plano` em volta. */
export const LenteECelular: React.FC<{ t: number; largura: number; altura: number; roteiro: (t: number) => Estado; logo: string | null; coisas: string; logoBranca?: boolean; corpo: string; papel: string; noite: string; luz?: number; some?: boolean }> = ({ t, largura, altura, roteiro, logo, coisas, logoBranca = false, corpo, papel, noite, luz = 1, some = false }) => {
  const caixa = useRef<HTMLDivElement>(null);
  const palco = useRef<Palco | null>(null);
  const [espera] = useState(() => delayRender("abertura_3d: a cena 3D", { timeoutInMilliseconds: 120_000 }));
  const solto = useRef(false);
  const desenhar = useRef(() => {});
  desenhar.current = () => {
    if (!palco.current || some) return;
    palco.current.desenha(roteiro, t, largura, altura, !getRemotionEnvironment().isPlayer);
  };
  useEffect(() => {
    if (semFoto()) { if (!solto.current) { solto.current = true; continueRender(espera); } return; }
    let vivo = true;
    const monta = (mapa: Texture, proporcao: number) => {
      if (!vivo || !caixa.current) return;
      mapa.colorSpace = SRGBColorSpace;
      mapa.anisotropy = 8;
      palco.current = new Palco(caixa.current, mapa, proporcao, JSON.parse(coisas) as (Parte[] | null)[], { corpo, papel, logoBranca, chao: tonsDaLuz(noite, luz).map(rgb) });
      desenhar.current();
    };
    const vazia = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    new TextureLoader().setCrossOrigin("anonymous").loadAsync(logo ?? vazia)
      .then((m: Texture) => monta(m, (m.image.naturalWidth || 1) / (m.image.naturalHeight || 1)))
      .catch((erro: unknown) => { if (vivo && !getRemotionEnvironment().isPlayer) cancelRender(new Error(`abertura_3d: a cena não abriu: ${erro instanceof Error ? erro.message : String(erro)}`)); })
      .finally(() => { if (!solto.current) { solto.current = true; continueRender(espera); } });
    return () => {
      vivo = false;
      palco.current?.fecha();
      palco.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logo, coisas, logoBranca, corpo, papel, noite, luz]);
  useLayoutEffect(() => desenhar.current());
  return <div ref={caixa} style={{ position: "absolute", inset: 0, visibility: some ? "hidden" : undefined }} />;
};
