/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-non-null-assertion */
// OS OBJETOS da tela `resumo`: qualquer forma + UM material (cromo que reflete um estúdio de luzes coloridas) + um balanço lento.
// A cor não está no objeto: vem do lado para onde cada ponto olha, e por isso corre pela peça quando ela vira.
// Oito formas prontas; todo ícone da biblioteca também vira um objeto, com o traço dele em tubo de cromo.
import { CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ICONES } from "../icones";
import { desenhista } from "./desenhista";

const VERT = `varying vec3 vN; varying vec3 vP; varying vec3 vL; void main(){ vL=position; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }`;
const ESTUDIO = `
float g(float x,float s){ return exp(-x*x/(s*s)); }
vec3 estudio(vec3 d,float frio){
  float a=d.x+.22*sin(2.6*d.y+.7)+.10*sin(5.*d.y-d.x*3.); float b=d.y+.20*sin(2.3*d.x+.4)+.08*sin(6.*d.x);
  vec3 c=vec3(.012,.010,.030);
  vec3 rosa=mix(vec3(1.,.13,.33),vec3(.72,.24,1.),frio), azul=vec3(.13,.27,1.), agua=vec3(.08,.58,.98), verde=vec3(.33,.95,.16), roxo=vec3(.42,.14,.95);
  c+=rosa*(smoothstep(.22,.62,b)*(1.-.75*smoothstep(.86,1.05,b)))*1.0;
  c+=rosa*.85*g(a-.10,.17)*g(b-.02,.30);
  c+=azul*1.35*g(a+.40,.24)*smoothstep(.55,-.05,b);
  c+=agua*.75*g(a+.82,.14)*smoothstep(.6,.0,b);
  c+=agua*.70*g(b+.62,.11)*smoothstep(.5,-.3,a);
  c+=roxo*.9*g(a-.52,.13)*smoothstep(.6,.1,b);
  c+=verde*1.0*smoothstep(.80,1.02,a*.80-b*.55);
  c+=verde*.55*g(b+.88,.09);
  c+=vec3(1.,.93,.97)*.95*g(a+.10-.35*b,.045)*smoothstep(-.35,.1,b)*smoothstep(.75,.35,b);
  c+=vec3(.85,.95,1.)*.5*g(a+.60+.25*b,.035)*smoothstep(-.6,-.1,b);
  float faixa=.5+.5*sin(6.2*a+3.4*b+1.1*sin(4.*b+1.)); c*=mix(.16,1.60,smoothstep(.08,.52,faixa)); // as sombras entre as luzes: sem preto não há cromo
  c+=vec3(1.,.94,.98)*1.15*g(faixa-1.,.035)*smoothstep(-.45,.25,b)*smoothstep(1.,.45,b);
  return c; }`;
const cromo = (curva = .35, frio = 0, piso = 0) => new ShaderMaterial({ uniforms: { curva: { value: curva }, frio: { value: frio } }, vertexShader: VERT, fragmentShader: `uniform float curva; uniform float frio; varying vec3 vN; varying vec3 vP; varying vec3 vL; ${ESTUDIO}
  void main(){ vec3 n=normalize(vN), v=normalize(-vP);
    n=normalize(n+curva*vec3(.30*sin(vL.x*2.3+vL.y*1.7+vL.z),.26*sin(vL.y*2.6-vL.x*1.3+vL.z*1.6+.6),0.)); // a chapa nunca é plana: é isso que dobra a luz
    vec3 r=reflect(-v,n); float f=pow(1.-max(0.,dot(n,v)),3.2);
    vec3 c=estudio(r,frio); c=mix(c,estudio(normalize(r+vec3(.25,.1,0.)),frio)*1.25+vec3(.03,.30,.16),f*.5);
    c=max(c,${piso.toFixed(2)}*vec3(1.,.36,.52)*(.8+.5*n.y)); c=c/(1.+.12*c); gl_FragColor=vec4(pow(c,vec3(.95)),1.); }` });
const vidro = (tom = ".016,.014,.035") => new ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vL; ${ESTUDIO} void main(){ vec3 n=normalize(vN),v=normalize(-vP); vec3 r=reflect(-v,n); float f=pow(1.-max(0.,dot(n,v)),3.); vec3 c=vec3(${tom})+estudio(r,0.)*(.07+.5*f); gl_FragColor=vec4(pow(c,vec3(.80)),1.);}` });
const liso = (h: string) => { const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return new ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec3 vN; void main(){ float l=.86+.14*normalize(vN).y; gl_FragColor=vec4(vec3(${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)})*l,1.);}` }); };
const m = (geo: BufferGeometry, mat: ShaderMaterial, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const caixa = (l: number, a: number, e: number, r: number) => new RoundedBoxGeometry(l, a, e, 8, r);
const puxa = (s: InstanceType<typeof Shape>, e: number, b: number, seg = 7) => { const x = new ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 18, steps: 1 }); x.translate(0, 0, -e / 2); return x; };
// polígono com cantos redondos
const poli = (ps: number[][], r: number) => { const s = new Shape(), n = ps.length; ps.forEach((p, i) => { const a = ps[(i + n - 1) % n], b = ps[(i + 1) % n]; const u = (q: number[]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, d * .45) / d; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }; const [x0, y0] = u(a), [x1, y1] = u(b); if (i) s.lineTo(x0, y0); else s.moveTo(x0, y0); s.quadraticCurveTo(p[0], p[1], x1, y1); }); s.closePath(); return s; };
const estrela = (n: number, R: number, r: number, c: number) => poli(Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return [Math.cos(a) * k, Math.sin(a) * k]; }), c);
const G = (...o: any[]) => { const g = new Group(); g.add(...o); return g; };
const seno3 = (x: number, y: number, z: number) => Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x);
const cerebro = () => { const meio = (lado: number) => { const s = new SphereGeometry(1, 260, 190), p = s.attributes.position; const v = new Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone(); const k = 1 + .10 * n.y * (n.y > 0 ? 1 : .3);
      const q = [n.x * 2.5 + lado * 1.7, n.y * 2.5, n.z * 2.5].map((a, j, w) => a + .85 * Math.sin(w[(j + 1) % 3] * 1.25 + j * 2.1 + lado) + .4 * Math.sin(w[(j + 2) % 3] * 2.3 + j));
      const f = seno3(q[0], q[1], q[2]); const ruga = Math.pow(Math.abs(Math.sin(f * 2.5)), .62); // cordões gordos, sulco fino
      const R = .84 + .17 * ruga; let x = n.x * .60 * R * k; if (x * lado < 0) x *= .16; p.setXYZ(i, x + lado * .045, n.y * .80 * R * k - (n.y < 0 ? .06 * n.y : 0), n.z * .98 * R); }
    s.computeVertexNormals(); return s; };
  const c = cromo(.05); return G(m(meio(1), c), m(meio(-1), c), m(new CapsuleGeometry(.13, .22, 8, 20), c, 0, -.72, -.32, .5)); };
const PRONTOS: Record<string, () => Group> = {
  chip: () => { const c = cromo(1.05), k = vidro(".085,.006,.026"), l = cromo(.9, 0, .95); const g = G(m(caixa(1.42, 1.42, .44, .15), c), m(caixa(1.02, 1.02, .10, .05), k, 0, 0, .215));
    const A = new Shape(); [[-.34, -.27], [-.15, .27], [.01, .27], [.20, -.27], [.05, -.27], [.015, -.155], [-.155, -.155], [-.19, -.27]].forEach(([x, y], i) => (i ? A.lineTo(x, y) : A.moveTo(x, y))); A.closePath(); const furo = new Shape(); furo.moveTo(-.115, -.04); furo.lineTo(-.07, .12); furo.lineTo(-.025, -.04); furo.closePath(); A.holes.push(furo);
    g.add(m(puxa(poli([[-.075, -.27], [-.075, .27], [.075, .27], [.075, -.27]], .01), .05, .02, 3), l, -.325, 0, .30), m(puxa(A, .05, .02, 3), l, .135, 0, .30));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const q = (i - 1.5) * .31, p = new CapsuleGeometry(.052, .26, 6, 14); g.add(m(p, c, q, s * .84, 0), m(p, c, s * .84, q, 0, 0, 0, Math.PI / 2)); } return g; },
  cubo: () => { const c = cromo(1.1), k = vidro(), g = G(m(caixa(1.5, 1.5, 1.5, .22), c)); const tri = puxa(poli([[-.30, -.40], [-.30, .40], [.42, 0]], .09), .05, .03, 4);
    for (const [x, y, z, rx, ry] of [[0, 0, .74, 0, 0], [.74, 0, 0, 0, Math.PI / 2], [-.74, 0, 0, 0, -Math.PI / 2], [0, .74, 0, -Math.PI / 2, 0], [0, 0, -.74, 0, Math.PI]]) g.add(m(tri, k, x, y, z, rx, ry)); return g; },
  robo: () => { const c = cromo(.6), k = vidro(), o = liso("eef6b4"); const olho = new CapsuleGeometry(.085, .12, 8, 18); return G(m(caixa(1.62, 1.14, 1.12, .40), c), m(caixa(1.16, .72, .16, .075), k, 0, 0, .515), m(olho, o, -.24, .08, .60), m(olho, o, .24, .08, .60), m(new TorusGeometry(.13, .032, 10, 30, Math.PI), o, 0, -.08, .605, 0, 0, Math.PI),
    m(new CylinderGeometry(.04, .05, .36, 16), c, 0, .72, 0), m(new SphereGeometry(.125, 30, 24), c, 0, .97, 0), ...[-1, 1].flatMap(s => [m(new CylinderGeometry(.16, .19, .20, 30), c, s * .87, 0, 0, 0, 0, Math.PI / 2), m(new SphereGeometry(.135, 28, 22), c, s * 1.03, 0, 0)])); },
  zap: () => G(m(puxa(poli([[.10, 1.0], [-.44, -.10], [-.06, -.10], [-.24, -1.0], [.44, .20], [.06, .20], [.42, 1.0]], .07), .20, .10), cromo(1.15))),
  cerebro,
  varinha: () => { const c = cromo(1.15), b = puxa(estrela(4, .20, .075, .03), .03, .03, 4); return G(m(puxa(estrela(5, .56, .29, .10), .16, .09), c, .30, .42, 0, 0, 0, -.35), m(new CylinderGeometry(.062, .062, 1.0, 20), vidro(), -.235, -.44, 0, 0, 0, -.56), m(new CapsuleGeometry(.072, .14, 8, 20), c, -.535, -.92, 0, 0, 0, -.56), m(b, c, -.42, .62, .05), m(b, c, .96, .34, .05, 0, 0, .2), m(b, c, .55, -.22, .12)); },
  camera: () => { const c = cromo(1.0), k = vidro(), v = liso("ff4d6a"); const carretel = (x: number, y: number, r: number) => { const g = G(m(new CylinderGeometry(r * .86, r * .86, .16, 44), k, 0, 0, 0, Math.PI / 2), m(new TorusGeometry(r * .88, r * .16, 16, 50), c), m(new SphereGeometry(r * .2, 20, 16), c, 0, 0, .09)); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3; g.add(m(new TorusGeometry(r * .13, r * .055, 10, 22), c, Math.cos(a) * r * .52, Math.sin(a) * r * .52, .085)); } g.position.set(x, y, 0); return g; };
    const boca = new CylinderGeometry(.56, .24, .56, 4, 1); boca.rotateY(Math.PI / 4); boca.rotateZ(-Math.PI / 2); const ob = m(caixa(.12, .74, .74, .05), c, .98, -.32, 0);
    const lente = puxa(poli([[-.02, -.17], [-.02, .17], [.50, .42], [.50, -.42]], .07), .42, .07); return G(m(caixa(1.18, .78, .62, .13), c, -.28, -.32, 0), m(caixa(.62, .40, .08, .035), k, -.36, -.32, .29), m(new SphereGeometry(.062, 20, 16), v, -.55, -.32, .33), m(lente, c, .40, -.32, 0), carretel(-.52, .42, .37), carretel(.10, .33, .29)); },
  trofeu: () => { const c = cromo(.7), k = vidro(); const perfil = [[.02, -.42], [.13, -.40], [.30, -.28], [.47, -.02], [.56, .32], [.60, .66], [.64, .72], [.64, .77], [.58, .78], [.53, .70], [.46, .30], [.02, .0]].map(([x, y]) => new Vector2(x, y)); const alca = (s: number) => new TubeGeometry(new CatmullRomCurve3([[.55, .56], [.78, .64], [.93, .50], [.90, .22], [.72, -.02], [.42, -.10]].map(([x, y]) => new Vector3(x * s, y, 0))), 50, .055, 14);
    return G(m(new LatheGeometry(perfil, 72), c), m(alca(1), c), m(alca(-1), c), m(new SphereGeometry(.115, 24, 20), c, 0, -.48, 0), m(new CylinderGeometry(.075, .13, .16, 28), c, 0, -.60, 0), m(caixa(.56, .15, .50, .05), c, 0, -.72, 0), m(caixa(.86, .26, .62, .05), k, 0, -.92, 0), m(puxa(estrela(5, .235, .125, .04), .04, .03, 4), liso("ffd98a"), 0, .30, .60, -.22)); },
};

export const OBJETOS_PRONTOS = Object.keys(PRONTOS);

/** O traço de um ícone (grade de 24) em pontos, um grupo por risco solto. */
const riscos = (nome: string): [number, number][][] => {
  const saida: [number, number][][] = [];
  for (const f of ICONES[nome] ?? []) {
    const n = (k: string) => Number(f[k] ?? 0);
    const [x, y, l, a] = [n("x"), n("y"), n("width"), n("height")];
    const q = Math.min(n("rx"), l / 2, a / 2);
    const d = f.t === "circle"
      ? `M${n("cx") + n("r")} ${n("cy")}A${n("r")} ${n("r")} 0 1 1 ${n("cx") - n("r")} ${n("cy")}A${n("r")} ${n("r")} 0 1 1 ${n("cx") + n("r")} ${n("cy")}`
      : f.t === "rect"
        ? `M${x + q} ${y}H${x + l - q}A${q} ${q} 0 0 1 ${x + l} ${y + q}V${y + a - q}A${q} ${q} 0 0 1 ${x + l - q} ${y + a}H${x + q}A${q} ${q} 0 0 1 ${x} ${y + a - q}V${y + q}A${q} ${q} 0 0 1 ${x + q} ${y}`
        : String(f.d ?? "");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    const total = p.getTotalLength();
    const passo = 0.4;
    let atual: [number, number][] = [];
    for (let i = 0, m = Math.max(2, Math.ceil(total / passo)); i <= m; i++) {
      const o = p.getPointAtLength((total * i) / m);
      const antes = atual[atual.length - 1];
      // (um salto maior que o passo é outro risco do mesmo desenho)
      if (antes && Math.hypot(o.x - antes[0], o.y - antes[1]) > passo * 1.6) { saida.push(atual); atual = []; }
      atual.push([o.x, o.y]);
    }
    saida.push(atual);
  }
  return saida.filter(r => r.length > 1);
};
const deIcone = (nome: string) => {
  const c = cromo(0.55), g = new Group(), R = 0.135;
  for (const r of riscos(nome)) {
    const pts = r.map(([x, y]) => new Vector3((x - 12) / 10, (12 - y) / 10, 0));
    g.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts, false, "centripetal"), pts.length * 3, R, 18, false), c));
    for (const p of [pts[0]!, pts[pts.length - 1]!]) { const b = new Mesh(new SphereGeometry(R, 20, 16), c); b.position.copy(p); g.add(b); }
  }
  g.scale.set(1, 1, 1.5);
  return g;
};

/** O que esta tela sabe desenhar em cromo. */
export const temObjeto = (nome: unknown): nome is string => typeof nome === "string" && (Object.hasOwn(PRONTOS, nome) || Object.hasOwn(ICONES, nome));
const feitos = new Map<string, any>();
const camera = new PerspectiveCamera(22, 1, 0.1, 50);
camera.position.z = 7.2;
const CAMPO = 2 * Math.tan((11 * Math.PI) / 180) * 7.2;
const RAD = Math.PI / 180;

export type Objeto = { nome: string; x: number; y: number; tamanho: number; rx?: number; ry: number; rz?: number; cresce?: number };
/** Desenha os objetos num canvas 2D. `tamanho` = 2 unidades da peça, em px da caixa. */
export const pintar = (x: CanvasRenderingContext2D, objetos: Objeto[], escala: number) => {
  for (const o of objetos) {
    const k = o.cresce ?? 1;
    if (k < 0.01 || !temObjeto(o.nome)) continue;
    let g = feitos.get(o.nome);
    if (!g) feitos.set(o.nome, (g = PRONTOS[o.nome]?.() ?? deIcone(o.nome)));
    g.rotation.set((o.rx ?? 0) * RAD, o.ry * RAD, (o.rz ?? 0) * RAD, "ZXY");
    const cena = new Scene();
    cena.add(g);
    const px = Math.round((o.tamanho * CAMPO * escala) / 2);
    const r = desenhista(px * 2, px * 2);
    r.render(cena, camera);
    x.save();
    Object.assign(x, { shadowColor: "rgba(0,0,0,.55)", shadowBlur: 16 * k * escala, shadowOffsetY: 8 * k * escala, imageSmoothingQuality: "high" });
    x.drawImage(r.domElement, o.x * escala - (px * k) / 2, o.y * escala - (px * k) / 2, px * k, px * k);
    x.restore();
    cena.remove(g);
  }
};
