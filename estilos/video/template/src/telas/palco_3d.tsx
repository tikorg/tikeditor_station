import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AdditiveBlending, Euler, Group, HalfFloatType, Mesh, NoBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader,
  Vector3, WebGLRenderer, WebGLRenderTarget, type Object3D, type Texture,
} from "three";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment } from "remotion";
import { FPS } from "../theme";
import { estudio, JOELHO, reflexoLeve } from "./pecas_3d";
import { tonsDaLuz } from "./transforma";

/* O PALCO 3D das telas: um canvas com o estúdio de luz, o chão do `Plano` do filme e o borrão de movimento feito aqui
   dentro (várias poses somadas em luz, antes de virar cor). A tela entrega uma `Cena3D`: o que há nela e o que acontece em
   cada segundo. O mesmo segundo dá sempre o mesmo quadro. */

/** De onde se olha: em volta de `alvo`, a `dist`; `rx` sobe a câmera, `ry` dá a volta (graus), `rz` tomba o quadro; `x`/`y`
    dizem onde o alvo cai, em partes da altura do quadro, a partir do meio (y para baixo). */
export type Olhar = { dist: number; alvo: [number, number, number]; rx: number; ry: number; rz?: number; x?: number; y?: number };
export type Cena3D = {
  grupo: Object3D;
  /** arruma a cena no segundo `t` e diz de onde se olha e a cor do chão */
  poe: (t: number) => { olhar: Olhar; chao: string };
  /** os pontos que mais andam: por eles se sabe quanto borrar */
  marcos: Object3D[];
  /** a abertura da câmera, em graus (30 se não vier) */
  abertura?: number;
  /** a luz própria da cena, no lugar do estúdio escuro de sempre; devolve quem a apaga */
  estudio?: (render: WebGLRenderer, cena: Scene) => () => void;
  /** quanto o obturador fica aberto, em segundos (meio quadro se não vier) */
  obturador?: number;
  /** o quadro em movimento é desenhado no tamanho inteiro (letra pequena e beira fina na cena): custa mais */
  inteiro?: boolean;
  fecha?: () => void;
};

const ABERTURA = 30;
const TAN = Math.tan((ABERTURA * Math.PI) / 360);
/** Quantas poses somar no quadro em que o ponto mais rápido anda `anda` px, e em que tamanho desenhar cada uma. Parado = uma
    só, inteira. Andando, uma pose a cada 3,6 px, depois a cada 6 (o rastro já é maior que a diferença), e quanto mais
    comprido o rastro, menor o desenho: o borrão esconde, e sem placa de vídeo o tempo é poses × tamanho². */
export const poses = (anda: number, maior: number) => {
  const passos = anda / ((3.6 * maior) / 1920);
  if (passos <= 1) return { n: 1, parte: 1 };
  const n = Math.min(18, Math.max(4, Math.ceil(passos <= 8 ? passos : 8 + (passos - 8) * 0.6)));
  return { n, parte: n < 6 ? 0.85 : n < 9 ? 0.66 : n < 13 ? 0.54 : 0.45 };
};
/** A que distância `unidades` ocupam `parte` da altura do quadro. */
export const distanciaDe = (unidades: number, parte: number) => unidades / parte / (2 * TAN);
const RAD = Math.PI / 180;
const CHEIO = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const rgb = (cor: string) => new Vector3(...([1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255) as [number, number, number]));

export class Palco {
  private render: WebGLRenderer;
  private cena = new Scene();
  private camera = new PerspectiveCamera(ABERTURA, 1, 0.02, 200);
  private alvo: WebGLRenderTarget;
  private liso: WebGLRenderTarget;
  private soma: WebGLRenderTarget;
  private junta: Mesh;
  private sai: Mesh;
  private reto = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private so = new Scene();
  private apaga: () => void;
  private tan = TAN;
  private aberto = 0.5 / FPS;
  private cores = new Map<string, Vector3[]>();
  private feito = "";
  private cheio = "";

  constructor(caixa: HTMLElement, private atos: Cena3D, private luz: number) {
    const r = new WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    this.render = r;
    r.autoClear = false;
    r.setClearColor(0x000000, 0);
    Object.assign(r.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    caixa.appendChild(r.domElement);
    this.apaga = (atos.estudio ?? estudio)(r, this.cena);
    if (atos.abertura) {
      this.camera.fov = atos.abertura;
      this.tan = Math.tan((atos.abertura * Math.PI) / 360);
    }
    if (atos.obturador) this.aberto = atos.obturador;
    const raiz = new Group();
    raiz.add(atos.grupo);
    this.cena.add(raiz);
    reflexoLeve(this.cena);
    this.alvo = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: true, samples: 4 });
    this.liso = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: true, samples: 0 });
    this.soma = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false });
    this.junta = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending, uniforms: { de: { value: this.alvo.texture }, peso: { value: 1 } }, vertexShader: CHEIO, fragmentShader: "uniform sampler2D de; uniform float peso; varying vec2 vUv; void main() { gl_FragColor = texture2D(de, vUv) * peso; }" }));
    this.sai = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { de: { value: this.soma.texture }, quadro: { value: new Vector3() }, chao: { value: [new Vector3(), new Vector3(), new Vector3()] } }, vertexShader: CHEIO,
      fragmentShader: `uniform sampler2D de; uniform vec3 quadro; uniform vec3 chao[3]; varying vec2 vUv;
        vec3 tom(vec3 x) { float j = ${JOELHO.toFixed(3)}; return mix(x, j + (1.0 - j) * tanh((x - j) / (1.0 - j)), step(j, x)); }
        vec3 tela(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float acaso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() { vec4 c = texture2D(de, vUv); float a = clamp(c.a, 0.0, 1.0);
          float d = length((vUv - 0.5) * quadro.xy) / quadro.z;
          vec3 atras = d < 0.62 ? mix(chao[0], chao[1], d / 0.62) : mix(chao[1], chao[2], min(1.0, (d - 0.62) / 0.38));
          vec3 cor = mix(atras, tela(tom(c.rgb / max(a, 1e-4))), a); cor += (acaso(gl_FragCoord.xy) + acaso(gl_FragCoord.yx + 7.0) - 1.0) / 255.0 * (1.0 - smoothstep(0.7, 0.9, cor.g)); gl_FragColor = vec4(clamp(cor, 0.0, 1.0), 1.0); }` }));
    for (const m of [this.junta, this.sai]) m.frustumCulled = false;
  }

  private olha(o: Olhar) {
    const giro = new Quaternion().setFromEuler(new Euler(-o.rx * RAD, o.ry * RAD, (o.rz ?? 0) * RAD, "YXZ"));
    const alto = 2 * this.tan * o.dist;
    // o alvo cai em (x, y) do quadro: a câmera anda de lado, sem virar
    const lado = new Vector3(-(o.x ?? 0) * alto, (o.y ?? 0) * alto, o.dist).applyQuaternion(giro);
    this.camera.position.set(...o.alvo).add(lado);
    this.camera.quaternion.copy(giro);
    this.camera.near = Math.max(0.02, o.dist * 0.05);
    this.camera.far = o.dist + 60;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }
  private poe(t: number) {
    const e = this.atos.poe(t);
    this.olha(e.olhar);
    return e;
  }
  private lugares(t: number, w: number, h: number) {
    this.poe(t);
    this.cena.updateMatrixWorld(true);
    return this.atos.marcos.map(m => {
      const v = new Vector3().setFromMatrixPosition(m.matrixWorld).project(this.camera);
      return { x: (v.x * w) / 2, y: (v.y * h) / 2, dentro: v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6 && m.visible };
    });
  }

  desenha(t: number, w: number, h: number, borra: boolean) {
    const r = this.render;
    const px = Math.min(2, Math.max(0.25, window.devicePixelRatio || 1));
    const [W, H] = [Math.round(w * px), Math.round(h * px)];
    // (o React passa aqui a cada conta que a página refaz: o mesmo instante não é desenhado de novo)
    const instante = `${t} ${W} ${H} ${borra}`;
    if (this.feito === instante) return;
    this.feito = instante;
    if (this.cheio !== `${W} ${H}`) {
      this.cheio = `${W} ${H}`;
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.camera.aspect = W / H;
      ((this.sai.material as ShaderMaterial).uniforms.quadro!.value as Vector3).set(W, H, Math.hypot(W, H) * 0.42);
    }
    this.camera.clearViewOffset();
    let [n, parte] = [1, 1];
    if (borra) {
      const [a, b] = [this.lugares(t, W, H), this.lugares(t + this.aberto, W, H)];
      const anda = Math.max(0, ...a.map((p, i) => (p.dentro ? Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y) : 0)));
      ({ n, parte } = poses(anda, Math.max(W, H)));
      // (letra e beira finas viram cópias separadas com poses longe uma da outra: aqui elas ficam a 2 px)
      if (this.atos.inteiro && n > 1) { n = Math.min(20, Math.max(8, Math.ceil(anda / ((2 * Math.max(W, H)) / 1920)))); parte = n > 12 ? 0.75 : 1; }
    }
    // parada: um desenho só, com a beira suavizada pelo 4×. Andando: cada pose cai em outro pedaço do pixel e a soma já
    // suaviza, sem o 4× (sem placa de vídeo ele custa mais que o desenho)
    const parada = n === 1;
    const alvo = parada ? this.alvo : this.liso;
    const [aw, ah] = [Math.round(W * parte), Math.round(H * parte)];
    // (a soma tem o tamanho do desenho: só a última passada, a que vira cor, é no tamanho do quadro)
    for (const x of [alvo, this.soma]) if (x.width !== aw || x.height !== ah) x.setSize(aw, ah);
    r.setRenderTarget(this.soma);
    r.clear();
    let chao = "#000000";
    for (let i = 0; i < n; i++) {
      const e = this.poe(t + (i / n) * this.aberto);
      if (!i) chao = e.chao;
      if (!parada) this.camera.setViewOffset(aw, ah, ((i * 0.618) % 1) - 0.5, ((i * 0.382 + 0.25) % 1) - 0.5, aw, ah);
      else this.camera.clearViewOffset();
      r.setRenderTarget(alvo);
      r.clear();
      r.render(this.cena, this.camera);
      const u = (this.junta.material as ShaderMaterial).uniforms;
      u.de!.value = alvo.texture;
      u.peso!.value = 1 / n;
      this.copia(this.junta, this.soma);
    }
    let tons = this.cores.get(chao);
    if (!tons) this.cores.set(chao, (tons = tonsDaLuz(chao, this.luz).map(rgb)));
    (this.sai.material as ShaderMaterial).uniforms.chao!.value = tons;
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
  fecha() {
    this.apaga();
    this.atos.fecha?.();
    this.alvo.dispose();
    this.liso.dispose();
    this.soma.dispose();
    this.render.dispose();
    this.render.forceContextLoss();
    this.render.domElement.remove();
  }
}

/** Uma imagem virando textura. Grande demais para a placa de vídeo, ela encolhe antes. */
export const textura = async (url: string): Promise<Texture> => {
  const t: Texture = await new TextureLoader().setCrossOrigin("anonymous").loadAsync(url);
  const im = t.image as HTMLImageElement;
  const maior = Math.max(im.naturalWidth, im.naturalHeight);
  if (maior > 8192) {
    const q = document.createElement("canvas");
    q.width = Math.round((im.naturalWidth * 8192) / maior);
    q.height = Math.round((im.naturalHeight * 8192) / maior);
    q.getContext("2d")!.drawImage(im, 0, 0, q.width, q.height);
    t.image = q;
  }
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

/** A filmagem do render final (`filmar.mjs`) passa antes por todos os quadros SEM foto, só para ler a câmera dos <Mundo>: o
    3D não é montado nem desenhado nela, senão o vídeo pagaria duas vezes. */
export const semFoto = () => typeof process !== "undefined" && process.env.TIK_PLACA === "vista";

/** O canvas da cena. `chave` muda = a cena é montada de novo; `monta` pode esperar imagens e letras. */
export const Palco3D: React.FC<{ nome: string; chave: string; monta: () => Promise<Cena3D>; t: number; largura: number; altura: number; luz?: number }> = ({ nome, chave, monta, t, largura, altura, luz = 1 }) => {
  const caixa = useRef<HTMLDivElement>(null);
  const palco = useRef<Palco | null>(null);
  const [espera] = useState(() => delayRender(`${nome}: a cena 3D`, { timeoutInMilliseconds: 120_000 }));
  const solto = useRef(false);
  const desenhar = useRef(() => {});
  desenhar.current = () => palco.current?.desenha(t, largura, altura, !getRemotionEnvironment().isPlayer);
  useEffect(() => {
    if (semFoto()) { if (!solto.current) { solto.current = true; continueRender(espera); } return; }
    let vivo = true;
    monta()
      .then(cena => {
        if (!vivo || !caixa.current) return cena.fecha?.();
        palco.current = new Palco(caixa.current, cena, luz);
        desenhar.current();
      })
      .catch((erro: unknown) => { if (vivo && !getRemotionEnvironment().isPlayer) cancelRender(new Error(`${nome}: a cena não abriu: ${erro instanceof Error ? erro.message : String(erro)}`)); })
      .finally(() => { if (!solto.current) { solto.current = true; continueRender(espera); } });
    return () => {
      vivo = false;
      palco.current?.fecha();
      palco.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, luz]);
  useLayoutEffect(() => desenhar.current());
  return <div ref={caixa} style={{ position: "absolute", inset: 0 }} />;
};
