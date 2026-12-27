import {
  BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, HalfFloatType, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NoBlending, OrthographicCamera, PlaneGeometry, PMREMGenerator, PointLight, Scene, ShaderMaterial, Shape, ShapeGeometry, SRGBColorSpace, Vector2, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from "three";

/* AS PEÇAS 3D das telas do Animado: placas de canto redondo com a beira lisa, o metal, um desenho virando textura e o
   estúdio de luz. Tudo por código, nenhum arquivo 3D. */

/** A curva de tom do filme (linear → linear): reta até `JOELHO`, depois encosta em 1 sem estourar. `semTom` é a volta. */
export const JOELHO = 0.6;
export const semTom = (y: number) => (y <= JOELHO ? y : JOELHO + (1 - JOELHO) * Math.atanh(Math.min(0.9999, (y - JOELHO) / (1 - JOELHO))));

export const metal = (cor: string, aspero: number) => new MeshStandardMaterial({ color: new Color(cor), metalness: 1, roughness: aspero });

/** Um contorno de retângulo redondo, com a normal de cada ponto (anti-horário). */
export function contorno(l: number, a: number, r: number, n = 20) {
  const pontos: { x: number; y: number; nx: number; ny: number }[] = [];
  const centros = [[l / 2 - r, a / 2 - r], [-l / 2 + r, a / 2 - r], [-l / 2 + r, -a / 2 + r], [l / 2 - r, -a / 2 + r]] as const;
  centros.forEach(([cx, cy], q) => {
    for (let i = 0; i <= n; i++) {
      const g = ((q + i / n) * Math.PI) / 2;
      pontos.push({ x: cx + r * Math.cos(g), y: cy + r * Math.sin(g), nx: Math.cos(g), ny: Math.sin(g) });
    }
  });
  return pontos;
}

/** Um perfil [para dentro, z, normal para fora, normal z] varrido pelo contorno: a beira de uma placa, com a luz lisa. */
export function beira(l: number, a: number, r: number, perfil: [number, number, number, number][]) {
  const volta = contorno(l, a, r);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const n = volta.length;
  perfil.forEach(([d, z, fora, cima]) => volta.forEach(p => {
    pos.push(p.x - p.nx * d, p.y - p.ny * d, z);
    nor.push(p.nx * fora, p.ny * fora, cima);
  }));
  for (let k = 0; k < perfil.length - 1; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [A, B, C, D] = [k * n + i, k * n + j, (k + 1) * n + i, (k + 1) * n + j];
    idx.push(A, C, B, B, C, D);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
export const canto = (r: number, z0: number, sinal: 1 | -1, passos = 8): [number, number, number, number][] =>
  Array.from({ length: passos + 1 }, (_, i) => {
    const g = ((sinal > 0 ? 1 - i / passos : i / passos) * Math.PI) / 2;
    return [r - r * Math.cos(g), z0 + sinal * (r * Math.sin(g) - r), Math.cos(g), sinal * Math.sin(g)];
  });

export function chapa(l: number, a: number, r: number) {
  const s = new Shape(contorno(l, a, r).map(p => new Vector2(p.x, p.y)));
  return new ShapeGeometry(s, 1);
}

export const tela2d = (l: number, a: number, pinta: (c: CanvasRenderingContext2D) => void) => {
  const q = document.createElement("canvas");
  q.width = l;
  q.height = a;
  pinta(q.getContext("2d")!);
  const t = new CanvasTexture(q);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/* O REFLEXO EM TABELA. Num render sem placa de vídeo, a conta que o three refaz em cada ponto para achar o reflexo do
   estúdio é a metade do quadro. Aqui ela é feita uma vez só: o estúdio inteiro (dobrado num quadrado, por octaedro) em 9
   asperezas, de 0,2 a 1, e cada ponto só lê a dele. O desenho sai igual. Material mais liso que 0,2 fica com a conta de sempre. */
const LADO = 128;
const NIVEIS = 9;
const LISO = 0.2;
export const TABELA = "tabelaDoReflexo";
const LEITURA = `
#ifdef ENVMAP_TYPE_CUBE_UV
  uniform sampler2D ${TABELA};
  vec4 textureCubeUV(sampler2D sala, vec3 d, float aspero) {
    d /= abs(d.x) + abs(d.y) + abs(d.z);
    vec2 p = d.y >= 0.0 ? d.xz : (1.0 - abs(d.zx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.z >= 0.0 ? 1.0 : -1.0);
    float f = clamp((aspero - ${LISO}) * 10.0, 0.0, ${NIVEIS - 1}.0);
    float i = min(floor(f), ${NIVEIS - 2}.0);
    vec2 u = ((p * 0.5 + 0.5) * ${LADO - 2}.0 + 1.0 + vec2(0.0, i * ${LADO}.0)) / vec2(${LADO}.0, ${LADO * NIVEIS}.0);
    return vec4(mix(textureLod(${TABELA}, u, 0.0).rgb, textureLod(${TABELA}, u + vec2(0.0, ${(1 / NIVEIS).toFixed(9)}), 0.0).rgb, f - i), 1.0);
  }
#endif
`;
export const tabelaDe = (render: WebGLRenderer, sala: Texture) => {
  const alto = (sala.image as { height: number }).height;
  const maior = Math.log2(alto) - 2;
  const alvo = new WebGLRenderTarget(LADO, LADO * NIVEIS, { type: HalfFloatType, depthBuffer: false });
  const m = new ShaderMaterial({
    depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { sala: { value: sala } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    // (a borda de 1 ponto de cada quadrado repete o outro lado da dobra: a leitura mistura os vizinhos)
    fragmentShader: `
      #define ENVMAP_TYPE_CUBE_UV
      #define CUBEUV_TEXEL_WIDTH ${(1 / (3 * Math.max(2 ** maior, 112))).toFixed(9)}
      #define CUBEUV_TEXEL_HEIGHT ${(1 / alto).toFixed(9)}
      #define CUBEUV_MAX_MIP ${maior.toFixed(1)}
      #include <common>
      #include <cube_uv_reflection_fragment>
      uniform sampler2D sala; varying vec2 vUv;
      void main() {
        float y = vUv.y * ${NIVEIS}.0;
        vec2 p = (vec2(vUv.x, fract(y)) * ${LADO}.0 - 1.0) / ${LADO - 2}.0 * 2.0 - 1.0;
        if (abs(p.x) > 1.0) p = vec2(sign(p.x) * (2.0 - abs(p.x)), -p.y);
        if (abs(p.y) > 1.0) p = vec2(-p.x, sign(p.y) * (2.0 - abs(p.y)));
        vec3 d = vec3(p.x, 1.0 - abs(p.x) - abs(p.y), p.y);
        if (d.y < 0.0) d.xz = (1.0 - abs(d.zx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.z >= 0.0 ? 1.0 : -1.0);
        gl_FragColor = vec4(textureCubeUV(sala, normalize(d), ${LISO} + floor(y) * 0.1).rgb, 1.0);
      }`,
  });
  const folha = new Mesh(new PlaneGeometry(2, 2), m);
  folha.frustumCulled = false;
  const so = new Scene();
  so.add(folha);
  const antes = render.getRenderTarget();
  render.setRenderTarget(alvo);
  render.render(so, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  render.setRenderTarget(antes);
  folha.geometry.dispose();
  m.dispose();
  return alvo;
};
/** Põe o reflexo em tabela nos materiais que já estão na cena. Quem monta a cena chama uma vez, com tudo dentro. */
export const reflexoLeve = (cena: Scene) => {
  const tabela = cena.userData[TABELA] as Texture | undefined;
  if (!tabela) return;
  cena.traverse((o: { material?: unknown }) => {
    for (const m of [o.material].flat() as MeshStandardMaterial[]) {
      if (!m?.isMeshStandardMaterial || m.roughness < LISO || ((m as { clearcoat?: number }).clearcoat && (m as { clearcoatRoughness?: number }).clearcoatRoughness! < LISO)) continue;
      // (o material que já mexe no próprio shader continua mexendo; `userData.chave` diz qual é a mexida)
      const antes = m.onBeforeCompile as unknown as (x: unknown, r: unknown) => void, chave = String(m.userData.chave ?? "");
      m.onBeforeCompile = (x: { uniforms: Record<string, unknown>; fragmentShader: string }, r?: unknown) => {
        antes.call(m, x, r);
        x.uniforms[TABELA] = { value: tabela };
        x.fragmentShader = x.fragmentShader.replace("#include <cube_uv_reflection_fragment>", LEITURA);
      };
      m.customProgramCacheKey = () => TABELA + chave;
      m.needsUpdate = true;
    }
  });
};

/** A luz: um estúdio escuro com poucas caixas de luz, que é o que o metal e o vidro mostram na beira. */
export function estudio(render: WebGLRenderer, cena: Scene) {
  const sala = new Scene();
  sala.add(new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: new Color(0.022, 0.022, 0.024), side: BackSide })));
  const caixa = (x: number, y: number, z: number, l: number, a: number, forca: number) => {
    const m = new Mesh(new PlaneGeometry(l, a), new MeshBasicMaterial({ color: new Color(forca, forca, forca * 1.02), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sala.add(m);
  };
  caixa(-3, 15, 7, 18, 7, 3.4); // o teto
  caixa(-16, 2, 3, 3.2, 22, 9); // a tira da esquerda
  caixa(16, 3, -1, 2.2, 24, 10); // a tira da direita
  caixa(6, 9, 16, 12, 7, 0.95); // a janela atrás da câmera
  caixa(-9, -9, 15, 12, 5, 0.35); // o chão, bem fraco
  caixa(4, -15, 2, 14, 3, 1.2);
  const pmrem = new PMREMGenerator(render);
  const alvo = pmrem.fromScene(sala, 0.018, 0.1, 100);
  cena.environment = alvo.texture;
  pmrem.dispose();
  const tabela = tabelaDe(render, alvo.texture);
  cena.userData[TABELA] = tabela.texture;
  const sol = new DirectionalLight("#ffffff", 0.55);
  sol.position.set(-5, 9, 10);
  // uma lâmpada perto, em cima: é ela que faz as costas do celular irem do claro ao escuro
  const perto = new PointLight("#ffffff", 290, 0, 2);
  perto.position.set(-3.5, 9.5, 8.5);
  cena.add(sol, perto);
  return () => { alvo.dispose(); tabela.dispose(); };
}
