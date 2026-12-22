import { CapsuleGeometry, CircleGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector2, type Texture } from "three";
import { beira, canto, chapa, JOELHO, metal, tela2d } from "../pecas_3d";

/* O NOTEBOOK e as páginas, feitos só com código, sem marca. 1 = um palmo do notebook; ele se apoia em y = 0, a dobradiça
   no fundo (-z), a tela virada para quem olha (+z). */

export const NOTE = { l: 3.4, a: 2.26, e: 0.1, tampa: 0.055, borda: 0.085 };
/** A tela dentro da tampa, e onde fica o meio dela (com a tampa em pé). */
export const VISOR = { l: NOTE.l - 2 * NOTE.borda, a: NOTE.a - NOTE.borda - 0.2, y: NOTE.a / 2 + 0.05 };
/** Quanto a tampa deita para trás, aberta. */
export const ABERTA = 104;

/** Uma página do site numa placa: canto redondo, a parte da página que se vê (`topo`, em alturas da placa) e a luz da tela. */
export type Folha = Mesh;
export const folha = (mapa: Texture, l: number, a: number, raio: number): Folha => {
  const im = mapa.image as { width: number; height: number };
  const m = new ShaderMaterial({
    transparent: true, uniforms: { mapa: { value: mapa }, lados: { value: new Vector2(l, a) }, raio: { value: raio }, topo: { value: 0 }, pagina: { value: im.height / Math.max(1, im.width) }, acesa: { value: 1 }, vidro: { value: 0 }, some: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D mapa; uniform vec2 lados; uniform float raio; uniform float topo; uniform float pagina; uniform float acesa; uniform float vidro; uniform float some; varying vec2 vUv;
      // a página sai com a cor dela: a curva de tom do palco desfeita aqui
      vec3 semTom(vec3 y) { float j = ${JOELHO.toFixed(3)}; vec3 k = min(vec3(0.985), (y - j) / (1.0 - j)); return mix(y, j + (1.0 - j) * 0.5 * log((1.0 + k) / (1.0 - k)), step(j, y)); }
      void main() {
        vec2 p = (vUv - 0.5) * lados; vec2 q = abs(p) - lados * 0.5 + raio; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - raio;
        float w = max(fwidth(d), 1e-5); float a = raio > 0.0005 ? 1.0 - smoothstep(-w, 0.0, d) : 1.0;
        // a largura da página é a da placa; o que passa do fim dela repete a última linha
        float y = (1.0 - vUv.y) * lados.y / lados.x / pagina + topo / pagina;
        vec3 c = texture2D(mapa, vec2(vUv.x, 1.0 - clamp(y, 0.002, 0.998))).rgb;
        vec3 cor = semTom(c) * acesa;
        float s = vUv.x * 0.9 + vUv.y * 0.6; cor += vidro * (0.05 * smoothstep(0.62, 0.66, s) * (1.0 - smoothstep(0.80, 1.05, s)) + 0.004);
        gl_FragColor = vec4(cor, a * some);
      }`,
  });
  return new Mesh(new PlaneGeometry(1, 1), m);
};
/** Dá o tamanho da folha (a página não estica: aparece mais dela). */
export const mede = (f: Folha, l: number, a: number, raio: number) => {
  f.scale.set(l, a, 1);
  (f.material.uniforms.lados!.value as Vector2).set(l, a);
  f.material.uniforms.raio!.value = raio;
};

const teclado = () => tela2d(1400, 560, q => {
  q.fillStyle = "#101113";
  q.beginPath();
  q.roundRect(0, 0, 1400, 560, 26);
  q.fill();
  const fila = (y: number, a: number, larguras: number[]) => {
    const soma = larguras.reduce((s, v) => s + v, 0);
    const vao = 9;
    let x = 14;
    for (const v of larguras) {
      const l = ((1400 - 28 - vao * (larguras.length - 1)) * v) / soma;
      q.fillStyle = "#1e2023";
      q.beginPath();
      q.roundRect(x, y, l, a, 11);
      q.fill();
      q.fillStyle = "rgba(255,255,255,.05)";
      q.beginPath();
      q.roundRect(x, y, l, 5, 3);
      q.fill();
      x += l + vao;
    }
  };
  const um = (n: number) => Array.from({ length: n }, () => 1);
  fila(14, 54, um(14));
  fila(77, 88, [...um(13), 1.6]);
  fila(174, 88, [1.6, ...um(13)]);
  fila(271, 88, [1.9, ...um(11), 1.9]);
  fila(368, 88, [2.4, ...um(10), 2.4]);
  fila(465, 82, [1, 1, 1, 1.3, 5.6, 1.3, 1, 1, 1, 1]);
});

export type Notebook = { grupo: Group; tampa: Group; visor: Folha; abre: (graus: number) => void; meio: Object3D; cantos: Object3D[] };

export const notebook = (pagina: Texture, cor: string): Notebook => {
  const { l, a, e, tampa: et } = NOTE;
  const g = new Group();
  // pouco metal: num estúdio escuro, um metal inteiro fica preto e a cor pedida some
  const casco = (c: string, aspero: number) => new MeshStandardMaterial({ color: new Color(c), metalness: 0.32, roughness: aspero });
  const corpo = casco(cor, 0.42);
  const fio = metal(`#${new Color(cor).lerp(new Color("#ffffff"), 0.35).getHexString()}`, 0.24);
  const deitado = new Group();
  deitado.rotation.x = -Math.PI / 2;
  deitado.position.y = e / 2 + 0.02;
  const b = 0.028;
  const placa = (la: number, al: number, r: number, m: MeshStandardMaterial | MeshBasicMaterial, z: number, y = 0) => {
    const p = new Mesh(chapa(la, al, r), m);
    p.position.set(0, y, z);
    return p;
  };
  const embaixo = placa(l - 2 * b, a - 2 * b, 0.16 - b, metal("#6d6f74", 0.6), -e / 2);
  embaixo.rotation.y = Math.PI;
  deitado.add(new Mesh(beira(l, a, 0.16, [...canto(b, e / 2, 1), ...canto(b, -e / 2, -1)]), fio), placa(l - 2 * b, a - 2 * b, 0.16 - b, corpo, e / 2), embaixo);
  const teclas = new Mesh(new PlaneGeometry(l * 0.83, l * 0.83 * 0.4), new MeshStandardMaterial({ map: teclado(), transparent: true, roughness: 0.62, metalness: 0.05 }));
  teclas.position.set(0, 0.32, e / 2 + 0.003);
  const mouse = new MeshStandardMaterial({ color: new Color(cor).multiplyScalar(0.92), metalness: 0.35, roughness: 0.36 });
  deitado.add(teclas, placa(1.3, 0.78, 0.06, new MeshStandardMaterial({ color: new Color(cor).multiplyScalar(0.55), metalness: 0.3, roughness: 0.5 }), e / 2 + 0.0015, -0.68), placa(1.285, 0.765, 0.054, mouse, e / 2 + 0.003, -0.68));
  // o rebaixo de abrir a tampa, na frente
  const rebaixo = new Mesh(new CapsuleGeometry(0.022, 0.5, 4, 14), metal("#4c4e52", 0.5));
  rebaixo.rotation.z = Math.PI / 2;
  rebaixo.position.set(0, -a / 2 + 0.008, e / 2 - 0.012);
  deitado.add(rebaixo);
  g.add(deitado);

  // a sombra em volta de onde ele se apoia
  const sombra = new Mesh(new PlaneGeometry(l * 1.7, a * 1.9), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela2d(512, 384, q => { q.filter = "blur(26px)"; q.fillStyle = "rgba(0,0,0,.6)"; q.beginPath(); q.roundRect(108, 92, 296, 200, 26); q.fill(); }) }));
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.set(0, 0.001, 0.06);
  sombra.renderOrder = -1;
  g.add(sombra);

  const dobra = new Mesh(new CapsuleGeometry(0.036, l * 0.72, 6, 20), metal("#2b2c30", 0.45));
  dobra.rotation.z = Math.PI / 2;
  dobra.position.set(0, e + 0.02, -a / 2 + 0.035);
  g.add(dobra);

  const tampa = new Group();
  tampa.position.set(0, e + 0.02 + et / 2, -a / 2 + 0.035);
  const casca = new Group();
  casca.position.y = a / 2;
  const bt = 0.02;
  const costas = placa(l - 2 * bt, a - 2 * bt, 0.16 - bt, casco(cor, 0.44), -et / 2);
  costas.rotation.y = Math.PI;
  casca.add(new Mesh(beira(l, a, 0.16, [...canto(bt, et / 2, 1), ...canto(bt, -et / 2, -1)]), fio), placa(l - 2 * bt, a - 2 * bt, 0.16 - bt, new MeshStandardMaterial({ color: "#050506", roughness: 0.3, metalness: 0 }), et / 2), costas);
  const olho = new Mesh(new CircleGeometry(0.014, 20), new MeshBasicMaterial({ color: "#10131c" }));
  olho.position.set(0, a / 2 - NOTE.borda / 2, et / 2 + 0.002);
  casca.add(olho);
  const visor = folha(pagina, VISOR.l, VISOR.a, 0.03);
  visor.position.set(0, VISOR.y - a / 2, et / 2 + 0.004);
  visor.renderOrder = 2;
  const meio = new Object3D();
  meio.position.copy(visor.position);
  casca.add(visor, meio);
  const cantos = ([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([x, y]) => {
    const o = new Object3D();
    o.position.set((x * l) / 2, (y * a) / 2, 0);
    casca.add(o);
    return o;
  });
  const frente = [-1, 1].map(x => {
    const o = new Object3D();
    o.position.set((x * l) / 2, 0.05, a / 2);
    g.add(o);
    return o;
  });
  tampa.add(casca);
  g.add(tampa);
  return { grupo: g, tampa, visor, meio, cantos: [...cantos, ...frente], abre: graus => { tampa.rotation.x = ((90 - graus) * Math.PI) / 180; } };
};

/** As costas de uma placa do anel: escuras, para o fundo do anel não brigar com a frente. */
export const costas = (l: number, a: number, r: number, cor: string) => {
  const m = new Mesh(chapa(l, a, r), new MeshBasicMaterial({ color: cor, side: DoubleSide }));
  m.rotation.y = Math.PI;
  return m;
};
