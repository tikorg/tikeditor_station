import { Group, HalfFloatType, Mesh, type Object3D, PerspectiveCamera, PlaneGeometry, type Scene, ShaderMaterial, Vector2, Vector3, Vector4, type WebGLRenderer, WebGLRenderTarget } from "three";
import { tela2d } from "../pecas_3d";
import { folha } from "./objetos";

/* O TÍTULO, letra por letra (e a linha de baixo, palavra por palavra): cada uma sobe um pouco, sai do desfoque e pousa.
   As medidas são as do quadro (1 = um px de um quadro de 540 de altura), o x de cada letra é o do texto inteiro escrito. */

export type Trecho = { s: string; cor: string | string[] };
export type Titulo = { grupo: Group; /** `t` = quadros (de 60) desde o começo; `a` = a saída; `tom` = quanto o degradê já correu */ poe: (t: number, a?: number, foco?: number) => void; largura: number };

export function titulo(trechos: Trecho[], o: { t: number; familia: string; p?: number; junta?: number; por?: "letra" | "palavra"; passo: number; dura: number; sobe: number; /** de quantos px à esquerda cada letra vem */ corre?: number; foco: number; nitidez?: number }): Titulo {
  const k = o.nitidez ?? 3, junta = (o.junta ?? -0.05) * o.t;
  const fonte = `${o.p ?? 600} ${o.t}px "${o.familia}", Inter, sans-serif`;
  const regua = document.createElement("canvas").getContext("2d")!;
  regua.font = fonte; regua.letterSpacing = `${junta}px`;
  const tudo = trechos.map(t => t.s).join("");
  const mede = (s: string) => regua.measureText(s).width;
  const g = new Group();
  const partes: { m: ShaderMaterial; malha: Mesh; x: number; l: number; a: number; ordem: number }[] = [];
  let i = 0, ordem = 0;
  for (const tr of trechos) {
    const ini = i, x0 = mede(tudo.slice(0, ini)), larg = mede(tr.s);
    const pedacos = o.por === "palavra" ? tr.s.match(/\S+\s*/g) ?? [] : [...tr.s];
    for (const p of pedacos) {
      // (o fim dela no texto inteiro menos a largura dela: o "o" de "To" entra por baixo do T)
      const x = mede(tudo.slice(0, i) + p) - mede(p); i += p.length;
      if (!p.trim()) { ordem += 0.4; continue; }
      const l = mede(p.trimEnd()), m = o.foco * 1.6 + 4, L = l + 2 * m, A = o.t * 1.3 + 2 * m;
      const mapa = tela2d(Math.ceil(L * k), Math.ceil(A * k), q => {
        q.scale(k, k); q.font = fonte; q.letterSpacing = `${junta}px`; q.textBaseline = "alphabetic";
        if (Array.isArray(tr.cor)) { const gr = q.createLinearGradient(m + x0 - x, 0, m + x0 - x + larg, 0); tr.cor.forEach((c, j, v) => gr.addColorStop(j / (v.length - 1), c)); q.fillStyle = gr; } else q.fillStyle = tr.cor;
        q.fillText(p.trimEnd(), m, m + o.t);
      });
      const mat = folha(mapa), malha = new Mesh(new PlaneGeometry(L, A), mat);
      malha.renderOrder = 30;
      mat.depthTest = false;
      partes.push({ m: mat, malha, x: x - m + L / 2, l: L, a: A, ordem: ordem++ });
      g.add(malha);
    }
  }
  return {
    grupo: g, largura: mede(tudo),
    poe: (t, a = 1, foco = 0) => {
      g.visible = a > 0.004 && t > 0;
      for (const p of partes) {
        // aparece logo e assenta devagar: a queda é exponencial, sem tranco no fim
        const q = Math.max(0, t - p.ordem * o.passo) * (27 / o.dura), u = q, e = 1 - Math.exp(-Math.pow(q / 6.6, 2)), ve = 1 - Math.exp(-Math.pow(q / 2.6, 1.6)), f = o.foco * Math.exp(-q / 3.4) + foco;
        p.malha.visible = u > 0.002;
        // a linha de base fica em y = 0
        p.malha.position.set(p.x - (o.corre ?? 0) * (1 - e), -(p.a / 2 - (o.foco * 1.6 + 4) - o.t) - o.sobe * (1 - e), 0);
        p.m.uniforms.a!.value = a * ve;
        // (menos de um sétimo de px não se vê, e cada ponto borrado custa 33 leituras)
        (p.m.uniforms.foco!.value as Vector2).set(f < 0.15 ? 0 : f / p.l, f < 0.15 ? 0 : f / p.a);
      }
    },
  };
}

/** O TEXTO DESENHADO UMA VEZ POR QUADRO. O borrão de movimento soma de 8 a 20 poses, e as letras (paradas no lugar, com o
    desfoque delas) custavam mais que tudo o que se mexe: aqui elas viram uma imagem no tamanho do quadro, e cada pose só a cola.
    `grupo` some do desenho de sempre enquanto a imagem vale; quando o texto corre, ele volta para as poses. */
export function decalque(grupo: Object3D, abertura: number, dura: number) {
  const CAMADA = 7, alvo = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false }), olho = new PerspectiveCamera(abertura, 1, 0.02, 200), tam = new Vector2(), v = new Vector3();
  olho.layers.set(CAMADA);
  const mat = new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, uniforms: { mapa: { value: alvo.texture }, caixa: { value: new Vector4() } },
    vertexShader: "uniform vec4 caixa; varying vec2 vUv; void main() { vec2 p = mix(caixa.xy, caixa.zw, uv); vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D mapa; varying vec2 vUv; void main() { gl_FragColor = texture2D(mapa, vUv); }",
  });
  const malha = new Mesh(new PlaneGeometry(2, 2), mat); malha.frustumCulled = false; malha.renderOrder = 30; malha.visible = false;
  let feito = -1e9, medida = "", noDecalque = false;
  const camada = (n: number) => { noDecalque = n !== 0; grupo.traverse((o: Object3D) => o.layers.set(n)); };
  return {
    malha,
    /** `t` = o instante da pose; `corre` diz se o texto anda enquanto o obturador está aberto. A cena já está arrumada em `t`. */
    poe: (t: number, render: WebGLRenderer | null, cena: Scene | null, corre: () => boolean) => {
      if (!render || !cena) return;
      render.getDrawingBufferSize(tam);
      if (t >= feito - 1e-6 && t <= feito + dura + 1e-6 && medida === `${tam.x} ${tam.y}`) return;
      feito = t; medida = `${tam.x} ${tam.y}`;
      if (corre()) { malha.visible = false; if (noDecalque) camada(0); return; }
      if (!noDecalque) camada(CAMADA);
      // só o pedaço do quadro em que há letra
      olho.aspect = tam.x / tam.y; olho.updateProjectionMatrix(); olho.updateMatrixWorld(true); cena.updateMatrixWorld(true);
      let [x0, y0, x1, y1] = [1, 1, -1, -1];
      grupo.traverseVisible((o: Object3D) => {
        if (!(o instanceof Mesh)) return;
        const g = (o.geometry as PlaneGeometry).parameters;
        for (const [a, b] of [[-1, -1], [1, 1]] as const) { v.set((a * g.width) / 2, (b * g.height) / 2, 0).applyMatrix4(o.matrixWorld).project(olho); x0 = Math.min(x0, v.x); y0 = Math.min(y0, v.y); x1 = Math.max(x1, v.x); y1 = Math.max(y1, v.y); }
      });
      malha.visible = x1 > x0 && y1 > y0;
      if (!malha.visible) return;
      (mat.uniforms.caixa!.value as Vector4).set(Math.max(-1, x0), Math.max(-1, y0), Math.min(1, x1), Math.min(1, y1));
      if (alvo.width !== tam.x || alvo.height !== tam.y) alvo.setSize(tam.x, tam.y);
      const antes = render.getRenderTarget();
      render.setRenderTarget(alvo); render.clear(); render.render(cena, olho); render.setRenderTarget(antes);
    },
    fecha: () => { alvo.dispose(); mat.dispose(); },
  };
}
