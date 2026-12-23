import { BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, type Material, type Texture } from "three";
import { mix } from "../../theme";
import { PORTES, type TipoDePeca } from "./conta";

/* AS PEÇAS da miniatura, todas em código: caixas de beira macia, cilindros e esferas, numa paleta só. Cada uma nasce com o
   pé em y = 0, no meio do lugar dela, de frente para +z. As de parede nascem com o MEIO em 0 e as costas em z = 0. Uma peça
   nova é mais uma linha em `FAZ`, com o tamanho em `PORTES` (conta.ts). */

export type Paleta = { marca: string; tecido: string; madeira: string; escura: string; claro: string; preto: string; metal: string; verde: string; barro: string; parede: string; faixa: string; piso: string };
export type Luz = { x: number; y: number; z: number; forca: number };
/** O que muda quando anoitece: as lâmpadas, as telas e o céu da janela. */
export type Oficina = { mat: (cor: string) => Material; lampada: MeshBasicMaterial; tela: MeshBasicMaterial; ceu: MeshBasicMaterial; cor: Paleta; placa?: { arte: Texture; proporcao: number }; geo: BufferGeometry[] };

export const oficina = (cor: Paleta): Oficina => {
  const feitos = new Map<string, Material>();
  return {
    cor, geo: [],
    mat: c => { const m = feitos.get(c) ?? new MeshLambertMaterial({ color: new Color(c) }); feitos.set(c, m); return m; },
    lampada: new MeshBasicMaterial({ color: "#fff3d6" }), tela: new MeshBasicMaterial({ color: "#26303c" }), ceu: new MeshBasicMaterial({ color: "#bfe3f5" }),
  };
};

type Lapis = {
  g: Group;
  /** caixa de beira macia: largura, altura, fundo; o pé em `y` */
  cx: (l: number, a: number, f: number, cor: string | Material, x?: number, y?: number, z?: number, r?: number) => Mesh;
  /** cilindro: raio de cima, raio de baixo, altura */
  ci: (r1: number, r2: number, a: number, cor: string | Material, x?: number, y?: number, z?: number, lados?: number) => Mesh;
  es: (r: number, cor: string | Material, x?: number, y?: number, z?: number, ax?: number, ay?: number, az?: number) => Mesh;
  /** um cano de um ponto ao outro */
  cano: (r: number, cor: string, a: [number, number, number], b: [number, number, number]) => Mesh;
  aro: (r: number, grosso: number, cor: string | Material, x: number, y: number, z: number) => Mesh;
  /** uma folha: gota comprida, do pé (x, y, z) para o lado `gira` graus, deitada `tomba` graus */
  folha: (c: number, l: number, cor: string, x: number, y: number, z: number, gira: number, tomba: number) => Mesh;
};
const lapis = (o: Oficina): Lapis => {
  const g = new Group();
  const poe = (geo: BufferGeometry, cor: string | Material, x: number, y: number, z: number) => {
    o.geo.push(geo);
    const m = new Mesh(geo, typeof cor === "string" ? o.mat(cor) : cor);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = !(m.material as { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial;
    g.add(m);
    return m;
  };
  return {
    g,
    cx: (l, a, f, cor, x = 0, y = 0, z = 0, r = 0.02) => {
      const c = Math.min(r, l / 2.1, a / 2.1, f / 2.1);
      if (c < 0.006) return poe(new BoxGeometry(l, a, f), cor, x, y + a / 2, z);
      const s = new Shape();
      const [w, h] = [l / 2 - c, f / 2 - c];
      const q = Math.max(0.001, Math.min(c, w, h));
      s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h);
      const geo = new ExtrudeGeometry(s, { depth: a - 2 * c, bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 3, curveSegments: 4 });
      geo.rotateX(-Math.PI / 2);
      return poe(geo, cor, x, y + c, z);
    },
    ci: (r1, r2, a, cor, x = 0, y = 0, z = 0, lados = 28) => poe(new CylinderGeometry(r1, r2, a, lados), cor, x, y + a / 2, z),
    es: (r, cor, x = 0, y = 0, z = 0, ax = 1, ay = 1, az = 1) => { const m = poe(new SphereGeometry(r, 22, 16), cor, x, y, z); m.scale.set(ax, ay, az); return m; },
    cano: (r, cor, a, b) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
      const c = Math.hypot(...d);
      const m = poe(new CapsuleGeometry(r, c, 4, 10), cor, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.quaternion.setFromUnitVectors(m.up.clone().set(0, 1, 0), m.up.clone().set(d[0] / c, d[1] / c, d[2] / c));
      return m;
    },
    aro: (r, grosso, cor, x, y, z) => poe(new TorusGeometry(r, grosso, 10, 40), cor, x, y, z),
    folha: (c, l, cor, x, y, z, gira, tomba) => {
      const geo = new SphereGeometry(0.5, 12, 8);
      geo.scale(l, c, l * 0.18);
      geo.translate(0, c / 2, 0);
      geo.rotateX((tomba * Math.PI) / 180);
      geo.rotateY((gira * Math.PI) / 180);
      return poe(geo, cor, x, y, z);
    },
  };
};
/** Uma conta que dá sempre o mesmo "acaso" para o mesmo número. */
const acaso = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const pes = (d: Lapis, l: number, f: number, a: number, cor: string, r = 0.022) => { for (const x of [-1, 1]) for (const z of [-1, 1]) d.ci(r, r * 0.8, a, cor, (x * l) / 2, 0, (z * f) / 2, 12); };
const copa = (d: Lapis, n: number, alto: number, c: number, l: number, y: number, verdes: string[]) => {
  for (let i = 0; i < n; i++) d.folha(c * (0.75 + 0.4 * acaso(i)), l, verdes[i % verdes.length]!, 0, y + alto * (i / n), 0, i * 137.5, 18 + 52 * (1 - i / n) + 8 * acaso(i + 9));
};
/** Um maço de flores: os cabos abrem, cada um com a sua flor. */
const maco = (d: Lapis, n: number, x: number, y: number, z: number, abre: number, alto: number, r: number, cores: string[], verde: string, semente = 0) => {
  for (let i = 0; i < n; i++) {
    const g = i * 2.39996;
    const q = abre * Math.sqrt((i + 0.4) / n);
    const [fx, fy, fz] = [x + Math.cos(g) * q, y + alto * (1 - 0.35 * (q / abre) ** 2) + 0.03 * acaso(i + semente), z + Math.sin(g) * q];
    d.cano(0.006, verde, [x + Math.cos(g) * q * 0.25, y, z + Math.sin(g) * q * 0.25], [fx, fy, fz]);
    const c = cores[(i + semente) % cores.length]!;
    d.es(r, c, fx, fy, fz, 1, 0.72, 1);
    d.es(r * 0.42, mix(c, "#fff1b8", 0.72), fx, fy + r * 0.55, fz, 1, 0.6, 1);
    if (i % 2) d.folha(alto * 0.62, r * 1.3, i % 4 === 1 ? verde : mix(verde, "#ffffff", 0.16), x, y, z, i * 137.5, 38);
  }
};
const floridas = (cor: Paleta) => [cor.marca, "#ffd25e", "#ffffff", mix(cor.marca, "#ffffff", 0.45), "#f28a6a"];
const enfileira = (d: Lapis, x0: number, x1: number, y: number, z: number, alto: number, cores: string[], semente: number) => {
  for (let x = x0, i = semente; x < x1 - 0.03; i++) {
    const l = 0.028 + 0.03 * acaso(i);
    if (acaso(i + 50) < 0.86) d.cx(l * 0.92, alto * (0.7 + 0.3 * acaso(i + 20)), 0.17, cores[Math.floor(acaso(i + 70) * cores.length)]!, x + l / 2, y, z, 0);
    x += l;
  }
};

type Faz = (d: Lapis, o: Oficina, cor?: string) => Luz | void;
export const FAZ: Record<TipoDePeca, Faz> = {
  sofa: (d, { cor }, c = cor.tecido) => {
    const e = mix(c, "#000000", 0.12);
    pes(d, 1.6, 0.6, 0.1, cor.escura); d.cx(1.86, 0.24, 0.8, e, 0, 0.1, 0, 0.05); d.cx(1.86, 0.5, 0.22, c, 0, 0.3, -0.3, 0.08);
    for (const s of [-1, 1]) { d.cx(0.2, 0.44, 0.8, c, s * 0.84, 0.14, 0, 0.08); d.cx(0.72, 0.16, 0.58, mix(c, "#ffffff", 0.08), s * 0.365, 0.32, 0.09, 0.06); }
    const a = d.cx(0.36, 0.34, 0.13, cor.marca, -0.5, 0.46, -0.1, 0.06); a.rotation.x = -0.25; const b = d.cx(0.34, 0.32, 0.13, cor.claro, 0.52, 0.46, -0.1, 0.06); b.rotation.x = -0.25;
  },
  poltrona: (d, { cor }, c = cor.marca) => { pes(d, 0.6, 0.55, 0.16, cor.escura); d.cx(0.8, 0.2, 0.74, mix(c, "#000000", 0.1), 0, 0.15, 0, 0.06); d.cx(0.8, 0.6, 0.2, c, 0, 0.25, -0.27, 0.09); for (const s of [-1, 1]) d.cx(0.15, 0.36, 0.7, c, s * 0.33, 0.24, 0.02, 0.07); d.cx(0.5, 0.14, 0.52, mix(c, "#ffffff", 0.12), 0, 0.34, 0.08, 0.05); },
  cadeira: (d, { cor }, c = cor.tecido) => { pes(d, 0.36, 0.36, 0.44, cor.escura, 0.018); d.cx(0.46, 0.07, 0.46, c, 0, 0.43, 0, 0.03); for (const s of [-1, 1]) d.ci(0.014, 0.014, 0.42, cor.escura, s * 0.17, 0.47, -0.2, 10); d.cx(0.44, 0.28, 0.06, c, 0, 0.62, -0.2, 0.03); },
  cadeira_giratoria: (d, { cor }, c = cor.preto) => {
    for (let i = 0; i < 5; i++) { const g = (i * Math.PI * 2) / 5 + 0.3; d.cano(0.018, cor.metal, [0, 0.1, 0], [Math.cos(g) * 0.26, 0.06, Math.sin(g) * 0.26]); d.es(0.035, cor.preto, Math.cos(g) * 0.27, 0.035, Math.sin(g) * 0.27); }
    d.ci(0.028, 0.028, 0.34, cor.metal, 0, 0.1); d.cx(0.5, 0.1, 0.5, c, 0, 0.44, 0.02, 0.045); d.cx(0.46, 0.5, 0.08, c, 0, 0.55, -0.22, 0.04); for (const s of [-1, 1]) d.cx(0.05, 0.2, 0.28, mix(c, "#ffffff", 0.12), s * 0.27, 0.5, 0.02, 0.02);
  },
  banqueta: (d, { cor }, c = cor.marca) => { d.ci(0.17, 0.18, 0.03, cor.metal); d.ci(0.025, 0.025, 0.62, cor.metal, 0, 0.02); d.ci(0.18, 0.17, 0.08, c, 0, 0.62); },
  mesa: (d, { cor }, c = cor.madeira) => { d.cx(1.5, 0.05, 0.7, c, 0, 0.7, 0, 0.018); pes(d, 1.32, 0.54, 0.7, cor.escura, 0.024); d.cx(0.4, 0.42, 0.56, cor.claro, 0.46, 0.27, -0.01); for (const y of [0.3, 0.5]) d.cx(0.14, 0.018, 0.02, cor.metal, 0.46, y + 0.08, 0.28, 0); d.cx(1.3, 0.3, 0.02, mix(c, "#000000", 0.14), 0, 0.4, -0.27, 0); },
  mesa_redonda: (d, { cor }, c = cor.madeira) => { d.ci(0.42, 0.42, 0.04, c, 0, 0.7); d.ci(0.03, 0.03, 0.68, cor.preto, 0, 0.02); d.ci(0.22, 0.24, 0.03, cor.preto); },
  mesa_de_centro: (d, { cor }, c = cor.madeira) => { d.ci(0.39, 0.39, 0.04, c, 0, 0.34); for (let i = 0; i < 3; i++) { const g = (i * Math.PI * 2) / 3; d.cano(0.018, cor.escura, [Math.cos(g) * 0.24, 0.34, Math.sin(g) * 0.24], [Math.cos(g) * 0.32, 0.02, Math.sin(g) * 0.32]); } },
  balcao: (d, { cor }, c = cor.marca) => { d.cx(1.94, 0.98, 0.54, c, 0, 0.02, 0, 0.02); for (let i = 0; i < 12; i++) d.cx(0.03, 0.8, 0.02, mix(c, "#000000", 0.16), -0.88 + i * 0.16, 0.1, 0.275, 0); d.cx(2, 0.06, 0.6, cor.madeira, 0, 0.99, 0, 0.018); },
  bancada: (d, { cor }, c = cor.claro) => { d.cx(1.56, 0.74, 0.5, c, 0, 0.08, 0, 0.012); d.cx(1.5, 0.08, 0.44, cor.preto, 0, 0, -0.02, 0); d.cx(1.6, 0.05, 0.55, cor.madeira, 0, 0.83, 0, 0.014); for (let i = 0; i < 3; i++) { if (i) d.cx(0.012, 0.7, 0.01, mix(c, "#000000", 0.22), -0.78 + i * 0.52, 0.1, 0.25, 0); d.cx(0.16, 0.02, 0.025, cor.metal, -0.52 + i * 0.52, 0.7, 0.262, 0); } },
  estante: (d, { cor }, c = cor.madeira) => {
    const e = mix(c, "#000000", 0.12);
    for (const s of [-1, 1]) d.cx(0.04, 1.95, 0.34, c, s * 0.53, 0, 0, 0.008);
    d.cx(1.04, 1.9, 0.02, e, 0, 0.03, -0.155, 0);
    [0.05, 0.43, 0.81, 1.19, 1.57, 1.91].forEach((y, i) => { d.cx(1.04, 0.035, 0.32, c, 0, y, 0, 0.006); if (i < 5) { const m = i % 2 ? 0.12 : -0.16; enfileira(d, -0.5, m, y + 0.035, 0.02, 0.28, [cor.marca, cor.claro, cor.barro, cor.verde, cor.tecido, cor.escura], i * 17); if (i % 2) d.ci(0.06, 0.045, 0.13, cor.barro, 0.33, y + 0.035, 0.02); else { d.cx(0.26, 0.12, 0.2, cor.claro, 0.26, y + 0.035, 0, 0.01); } if (i === 1) for (let j = 0; j < 7; j++) d.folha(0.16, 0.05, cor.verde, 0.33, y + 0.15, 0.02, j * 51, 28 + (j % 3) * 14); } });
  },
  armario: (d, { cor }, c = cor.claro) => { d.cx(0.92, 1.82, 0.42, c, 0, 0.06, 0, 0.015); d.cx(0.86, 0.07, 0.36, cor.preto, 0, 0, -0.02, 0); d.cx(0.012, 1.72, 0.01, mix(c, "#000000", 0.25), 0, 0.11, 0.21, 0); for (const s of [-1, 1]) d.cx(0.02, 0.26, 0.03, cor.metal, s * 0.06, 0.88, 0.225, 0.008); d.cx(0.95, 0.03, 0.45, cor.madeira, 0, 1.87, 0, 0.008); },
  gaveteiro: (d, { cor }, c = cor.madeira) => { pes(d, 0.38, 0.32, 0.1, cor.escura); d.cx(0.5, 0.52, 0.43, c, 0, 0.1, 0, 0.015); for (const y of [0.14, 0.36]) { d.cx(0.44, 0.2, 0.015, mix(c, "#ffffff", 0.14), 0, y, 0.216, 0.006); d.es(0.02, cor.metal, 0, y + 0.1, 0.235); } },
  vitrine: (d, { cor, tela }, c = cor.marca) => { d.cx(1.2, 0.6, 0.6, c, 0, 0, 0, 0.02); d.cx(1.16, 0.03, 0.56, cor.claro, 0, 0.6, 0, 0); for (const x of [-0.57, 0.57]) for (const z of [-0.27, 0.27]) d.cx(0.03, 0.56, 0.03, cor.metal, x, 0.6, z, 0); d.cx(1.12, 0.02, 0.4, cor.claro, 0, 0.88, -0.04, 0); d.cx(1.2, 0.04, 0.6, cor.madeira, 0, 1.16, 0, 0.012); void tela; for (let i = 0; i < 5; i++) { d.ci(0.075, 0.085, 0.09, [cor.barro, cor.claro, cor.madeira][i % 3]!, -0.44 + i * 0.22, 0.63, 0.12); d.ci(0.06, 0.07, 0.07, [cor.marca, cor.madeira, cor.barro][i % 3]!, -0.44 + i * 0.22, 0.9, 0); } },
  geladeira: (d, { cor }, c = cor.claro) => { d.cx(0.7, 1.72, 0.62, c, 0, 0.03, 0, 0.04); d.cx(0.66, 0.012, 0.01, mix(c, "#000000", 0.3), 0, 1.16, 0.31, 0); for (const [y, a] of [[0.72, 0.36], [1.24, 0.24]] as const) d.cx(0.03, a, 0.04, cor.metal, -0.27, y, 0.32, 0.01); },
  cama: (d, { cor }, c = cor.tecido) => { d.cx(1.55, 1, 0.1, cor.madeira, 0, 0, -0.97, 0.03); d.cx(1.5, 0.24, 1.95, cor.madeira, 0, 0.08, 0.02, 0.03); d.cx(1.44, 0.22, 1.88, cor.claro, 0, 0.3, 0.03, 0.08); d.cx(1.5, 0.12, 1.25, c, 0, 0.44, 0.36, 0.05); for (const s of [-1, 1]) d.cx(0.6, 0.16, 0.36, cor.claro, s * 0.34, 0.5, -0.66, 0.07); d.cx(0.5, 0.15, 0.24, cor.marca, 0, 0.54, -0.42, 0.06); },
  maca: (d, { cor }, c = cor.tecido) => { d.cx(0.6, 0.5, 1.6, cor.claro, 0, 0.06, 0, 0.02); d.cx(0.54, 0.06, 1.5, cor.preto, 0, 0, 0, 0); for (const z of [-0.4, 0.4]) { d.cx(0.015, 0.36, 0.7, mix(cor.claro, "#000000", 0.08), 0.305, 0.13, z, 0); d.cx(0.03, 0.02, 0.18, cor.metal, 0.315, 0.38, z, 0); } d.cx(0.72, 0.13, 1.34, c, 0, 0.58, 0.27, 0.05); const e = d.cx(0.72, 0.13, 0.62, c, 0, 0.62, -0.62, 0.05); e.rotation.x = 0.5; d.cx(0.42, 0.008, 1.3, "#ffffff", 0, 0.71, 0.28, 0); const t = d.cx(0.44, 0.1, 0.24, cor.claro, 0, 0.84, -0.74, 0.045); t.rotation.x = 0.5; },
  cadeira_odontologica: (d, { cor, lampada }, c = cor.marca) => {
    d.cx(0.5, 0.08, 0.8, cor.claro, 0, 0, 0.05, 0.03); d.cx(0.26, 0.34, 0.36, cor.claro, 0, 0.06, 0, 0.04); d.cx(0.6, 0.13, 0.6, c, 0, 0.4, 0.08, 0.06);
    const p = d.cx(0.5, 0.11, 0.66, c, 0, 0.36, 0.6, 0.05); p.rotation.x = 0.22; const e = d.cx(0.58, 0.13, 0.84, c, 0, 0.6, -0.48, 0.06); e.rotation.x = 0.72; const b = d.cx(0.3, 0.12, 0.24, mix(c, "#ffffff", 0.18), 0, 0.98, -0.8, 0.05); b.rotation.x = 0.72;
    for (const s of [-1, 1]) d.cx(0.08, 0.05, 0.42, cor.claro, s * 0.34, 0.6, 0.02, 0.02);
    d.cano(0.022, cor.metal, [0.3, 0.1, -0.3], [0.42, 1.72, -0.4]); d.cano(0.02, cor.metal, [0.42, 1.72, -0.4], [0.06, 1.62, 0.12]); d.cx(0.34, 0.07, 0.18, cor.claro, 0.02, 1.54, 0.14, 0.03); d.cx(0.26, 0.015, 0.11, lampada, 0.02, 1.525, 0.14, 0);
    return { x: 0, y: 1.42, z: 0.15, forca: 1 };
  },
  equipo: (d, { cor, tela }, c = cor.claro) => { d.cx(0.5, 0.06, 0.5, cor.metal, 0, 0, 0, 0.02); d.cx(0.34, 0.72, 0.36, c, 0, 0.06, -0.02, 0.04); d.cx(0.52, 0.05, 0.4, cor.marca, 0, 0.8, 0.04, 0.02); for (let i = 0; i < 4; i++) d.cano(0.011, i % 2 ? cor.metal : cor.preto, [-0.17 + i * 0.11, 0.85, 0.16], [-0.17 + i * 0.11, 1.0, 0.1]); d.cano(0.02, cor.metal, [0, 0.8, -0.14], [0, 1.5, -0.14]); d.cx(0.5, 0.34, 0.04, cor.preto, 0, 1.42, -0.1, 0.015); d.cx(0.45, 0.29, 0.01, tela, 0, 1.445, -0.075, 0); },
  cadeira_de_barbeiro: (d, { cor }, c = cor.marca) => { d.ci(0.27, 0.29, 0.05, cor.metal); d.ci(0.07, 0.09, 0.34, cor.metal, 0, 0.05); d.cx(0.6, 0.14, 0.56, c, 0, 0.4, 0, 0.05); const e = d.cx(0.54, 0.54, 0.12, c, 0, 0.52, -0.27, 0.05); e.rotation.x = -0.12; d.cx(0.28, 0.16, 0.1, mix(c, "#000000", 0.15), 0, 1.02, -0.34, 0.04); for (const s of [-1, 1]) { d.cx(0.09, 0.05, 0.4, cor.preto, s * 0.3, 0.66, 0.02, 0.02); d.cx(0.04, 0.24, 0.06, cor.metal, s * 0.3, 0.44, 0.08, 0); } d.cx(0.42, 0.03, 0.14, cor.metal, 0, 0.16, 0.42, 0.01); d.cano(0.016, cor.metal, [0, 0.3, 0.2], [0, 0.18, 0.4]); },
  lavatorio: (d, { cor }, c = cor.marca) => { d.cx(0.56, 0.4, 0.5, cor.preto, 0, 0, 0.26, 0.05); d.cx(0.58, 0.14, 0.62, c, 0, 0.36, 0.22, 0.05); const e = d.cx(0.56, 0.13, 0.62, c, 0, 0.5, -0.12, 0.05); e.rotation.x = 1.0; d.cx(0.5, 0.74, 0.34, cor.claro, 0, 0, -0.4, 0.04); d.cx(0.56, 0.2, 0.46, "#ffffff", 0, 0.72, -0.34, 0.08); d.cx(0.4, 0.02, 0.3, mix(cor.metal, "#ffffff", 0.3), 0, 0.915, -0.34, 0.008); d.cano(0.016, cor.metal, [0, 0.9, -0.53], [0, 1.06, -0.44]); },
  pia: (d, { cor }, c = cor.claro) => { d.cx(0.72, 0.76, 0.44, c, 0, 0.04, 0, 0.015); d.cx(0.012, 0.66, 0.01, mix(c, "#000000", 0.25), 0, 0.09, 0.221, 0); for (const s of [-1, 1]) d.es(0.018, cor.metal, s * 0.06, 0.62, 0.235); d.cx(0.76, 0.05, 0.48, cor.madeira, 0, 0.8, 0, 0.012); d.ci(0.19, 0.13, 0.1, "#ffffff", 0, 0.84, 0.03); d.ci(0.165, 0.165, 0.004, mix(cor.metal, "#ffffff", 0.35), 0, 0.939, 0.03); d.cano(0.014, cor.metal, [0, 0.85, -0.17], [0, 1.08, -0.17]); d.cano(0.014, cor.metal, [0, 1.08, -0.17], [0, 1.05, -0.02]); d.ci(0.03, 0.03, 0.13, cor.marca, 0.27, 0.85, -0.08); },
  biombo: (d, { cor }, c = cor.tecido) => { [-1, 0, 1].forEach(i => { const m = d.cx(0.44, 1.5, 0.03, mix(c, "#ffffff", 0.35), i * 0.43, 0.14, 0, 0.012); m.rotation.y = i === 0 ? 0.42 : -0.42; for (const s of [-1, 1]) { const g = i === 0 ? 0.42 : -0.42; d.ci(0.014, 0.014, 1.68, cor.metal, i * 0.43 + s * 0.215 * Math.cos(g), 0, -s * 0.215 * Math.sin(g), 10); } }); },
  balanca: (d, { cor, tela }) => { d.cx(0.42, 0.07, 0.5, cor.claro, 0, 0, 0.02, 0.02); d.cx(0.34, 0.012, 0.36, cor.preto, 0, 0.07, 0.06, 0); d.ci(0.022, 0.022, 1.2, cor.metal, 0, 0.06, -0.2, 12); d.cx(0.3, 0.17, 0.05, cor.claro, 0, 1.2, -0.18, 0.02); d.cx(0.21, 0.08, 0.01, tela, 0, 1.25, -0.15, 0); },
  suporte_de_soro: (d, { cor }) => { for (let i = 0; i < 4; i++) { const g = (i * Math.PI) / 2 + 0.78; d.cano(0.014, cor.metal, [0, 0.08, 0], [Math.cos(g) * 0.2, 0.04, Math.sin(g) * 0.2]); } d.ci(0.014, 0.014, 1.75, cor.metal, 0, 0.07, 0, 10); d.cano(0.01, cor.metal, [-0.14, 1.8, 0], [0.14, 1.8, 0]); d.cx(0.15, 0.24, 0.05, mix(cor.marca, "#ffffff", 0.55), 0.13, 1.53, 0, 0.024); },
  esteira: (d, { cor, tela }, c = cor.preto) => { d.cx(0.7, 0.15, 1.6, c, 0, 0.02, 0, 0.03); d.cx(0.5, 0.01, 1.45, "#4a4c55", 0, 0.17, 0.05, 0); for (const s of [-1, 1]) { d.cx(0.06, 0.012, 1.5, cor.marca, s * 0.3, 0.17, 0.03, 0); d.cano(0.026, cor.metal, [s * 0.31, 0.14, -0.62], [s * 0.31, 1.16, -0.74]); d.cano(0.024, c, [s * 0.31, 1.0, -0.7], [s * 0.31, 0.98, -0.26]); } const p = d.cx(0.66, 0.26, 0.07, c, 0, 1.1, -0.74, 0.03); p.rotation.x = -0.3; const v = d.cx(0.36, 0.17, 0.01, tela, 0, 1.15, -0.7, 0); v.rotation.x = -0.3; },
  bicicleta: (d, { cor, tela }, c = cor.marca) => { for (const z of [-0.45, 0.45]) d.cx(0.46, 0.06, 0.07, cor.preto, 0, 0, z, 0.02); d.cano(0.035, c, [0, 0.06, 0.42], [0, 0.42, -0.1]); d.cano(0.03, c, [0, 0.06, -0.42], [0, 1.0, -0.34]); d.cano(0.03, c, [0, 0.36, 0], [0, 0.82, 0.28]); const r = d.ci(0.26, 0.26, 0.07, cor.preto, 0, 0.3, -0.3, 32); r.rotation.z = Math.PI / 2; const q = d.ci(0.16, 0.16, 0.08, cor.metal, 0, 0.3, -0.3, 32); q.rotation.z = Math.PI / 2; d.cx(0.2, 0.07, 0.28, cor.preto, 0, 0.84, 0.28, 0.03); d.cano(0.02, cor.preto, [-0.2, 1.04, -0.26], [0.2, 1.04, -0.26]); d.cx(0.2, 0.14, 0.04, cor.preto, 0, 1.08, -0.36, 0.015); d.cx(0.15, 0.1, 0.01, tela, 0, 1.1, -0.335, 0); },
  halteres: (d, { cor }) => { for (const s of [-1, 1]) { d.cx(0.05, 0.76, 0.06, cor.preto, s * 0.6, 0, -0.12, 0.01); d.cx(0.05, 0.05, 0.44, cor.preto, s * 0.6, 0, 0, 0.01); } [[0.26, 0.06], [0.6, -0.08]].forEach(([y, z], k) => { const t = d.cx(1.24, 0.03, 0.26, cor.metal, 0, y, z, 0); t.rotation.x = 0.2; for (let i = 0; i < 5; i++) { const x = -0.48 + i * 0.24; const r = (k ? 0.05 : 0.065) + 0.005 * i; for (const s of [-1, 1]) { const m = d.ci(r, r, 0.06, i % 2 ? cor.marca : cor.preto, x, y! + 0.03 + r - 0.03, z! + s * 0.085, 14); m.rotation.x = Math.PI / 2; } const b = d.ci(0.016, 0.016, 0.14, cor.metal, x, y! + r - 0.07, z!, 10); b.rotation.x = Math.PI / 2; } }); },
  bola: (d, { cor }, c = cor.marca) => { d.es(0.32, c, 0, 0.32, 0); },
  colchonete: (d, { cor }, c = cor.tecido) => { d.cx(0.62, 0.035, 1.66, c, 0, 0, 0, 0.012); },
  tapete: (d, { cor }, c = mix(cor.tecido, cor.claro, 0.55)) => { d.cx(2.3, 0.018, 1.7, c, 0, 0, 0, 0.007); d.cx(2.06, 0.006, 1.46, mix(c, "#ffffff", 0.3), 0, 0.017, 0, 0); d.cx(1.98, 0.006, 1.38, c, 0, 0.02, 0, 0); },
  tapete_redondo: (d, { cor }, c = mix(cor.tecido, cor.claro, 0.55)) => { d.ci(1, 1, 0.016, c, 0, 0, 0, 56); d.ci(0.8, 0.8, 0.006, mix(c, "#ffffff", 0.3), 0, 0.015, 0, 56); d.ci(0.74, 0.74, 0.006, c, 0, 0.018, 0, 56); },
  planta: (d, { cor }, c = cor.barro) => { d.ci(0.17, 0.12, 0.28, c); d.ci(0.15, 0.15, 0.01, "#4b3427", 0, 0.275); copa(d, 16, 0.12, 0.46, 0.13, 0.26, [cor.verde, mix(cor.verde, "#ffffff", 0.16), mix(cor.verde, "#000000", 0.16)]); },
  planta_grande: (d, { cor }, c = cor.claro) => { d.ci(0.23, 0.17, 0.4, c); d.ci(0.21, 0.21, 0.01, "#4b3427", 0, 0.39); d.ci(0.022, 0.03, 0.5, cor.escura, 0, 0.36, 0, 10); copa(d, 26, 0.55, 0.6, 0.19, 0.5, [cor.verde, mix(cor.verde, "#ffffff", 0.16), mix(cor.verde, "#000000", 0.16)]); },
  balde_de_flores: (d, { cor }, c = cor.metal) => { d.ci(0.17, 0.12, 0.36, c); d.aro(0.17, 0.012, mix(c, "#ffffff", 0.3), 0, 0.36, 0).rotation.x = Math.PI / 2; maco(d, 15, 0, 0.32, 0, 0.21, 0.42, 0.062, floridas(cor), cor.verde); },
  expositor_de_flores: (d, { cor }, c = cor.madeira) => {
    for (let i = 0; i < 3; i++) {
      const [y, z] = [0.22 + i * 0.27, 0.24 - i * 0.24];
      d.cx(1.3, 0.04, 0.25, c, 0, y, z, 0.008);
      for (const s of [-1, 1]) d.cx(0.04, y, 0.22, cor.escura, s * 0.6, 0, z, 0);
      for (let j = 0; j < 4; j++) { const x = -0.465 + j * 0.31; d.ci(0.085, 0.06, 0.13, j % 2 ? cor.barro : cor.claro, x, y + 0.04, z); maco(d, 7, x, y + 0.15, z, 0.1, 0.19, 0.045, [floridas(cor)[(i * 2 + j) % 5]!], cor.verde, i * 4 + j); }
    }
  },
  luminaria_de_pe: (d, { cor, lampada }, c = cor.preto) => { d.ci(0.17, 0.18, 0.03, c); d.ci(0.014, 0.014, 1.34, c, 0, 0.02, 0, 10); d.ci(0.13, 0.21, 0.28, lampada, 0, 1.34, 0, 36); return { x: 0, y: 1.42, z: 0, forca: 1 }; },
  ring_light: (d, { cor, lampada }) => { for (let i = 0; i < 3; i++) { const g = (i * Math.PI * 2) / 3 + 0.5; d.cano(0.013, cor.preto, [0, 0.5, 0], [Math.cos(g) * 0.24, 0.02, Math.sin(g) * 0.24]); } d.ci(0.014, 0.014, 1.0, cor.preto, 0, 0.3, 0, 10); d.aro(0.23, 0.035, cor.claro, 0, 1.5, -0.012); d.aro(0.23, 0.028, lampada, 0, 1.5, 0.012); d.cx(0.09, 0.17, 0.015, cor.preto, 0, 1.415, 0.01, 0); return { x: 0, y: 1.5, z: 0.3, forca: 0.8 }; },
  camera: (d, { cor }) => { for (let i = 0; i < 3; i++) { const g = (i * Math.PI * 2) / 3 + 0.5; d.cano(0.015, cor.preto, [0, 1.12, 0], [Math.cos(g) * 0.24, 0.02, Math.sin(g) * 0.24]); } d.cx(0.24, 0.16, 0.13, cor.preto, 0, 1.17, 0, 0.02); d.cx(0.1, 0.05, 0.08, cor.preto, 0, 1.32, 0, 0.01); const l = d.ci(0.055, 0.06, 0.16, mix(cor.preto, "#ffffff", 0.18), 0, 1.17, 0.13); l.rotation.x = Math.PI / 2; const v = d.ci(0.043, 0.043, 0.01, "#5f8fc0", 0, 1.245, 0.212); v.rotation.x = Math.PI / 2; d.es(0.014, "#ff4d3a", 0.08, 1.335, 0.05); },
  caixa_de_som: (d, { cor }) => { d.cx(0.3, 1, 0.3, cor.preto, 0, 0, 0, 0.02); for (const [y, r] of [[0.28, 0.1], [0.56, 0.1], [0.82, 0.05]] as const) { const m = d.ci(r, r, 0.02, "#5b5d68", 0, y - 0.01, 0.152); m.rotation.x = Math.PI / 2; } },
  computador: (d, { cor, tela }) => { d.cx(0.2, 0.015, 0.16, cor.metal, 0, 0, -0.08, 0.005); d.cx(0.04, 0.16, 0.03, cor.metal, 0, 0.01, -0.1, 0); d.cx(0.6, 0.36, 0.03, cor.preto, 0, 0.12, -0.08, 0.012); d.cx(0.56, 0.32, 0.006, tela, 0, 0.14, -0.062, 0); d.cx(0.4, 0.016, 0.13, cor.claro, -0.04, 0, 0.13, 0.005); d.cx(0.06, 0.02, 0.09, cor.claro, 0.24, 0, 0.13, 0.008); },
  notebook: (d, { cor, tela }) => { d.cx(0.34, 0.016, 0.23, cor.metal, 0, 0, 0.03, 0.006); const t = d.cx(0.34, 0.22, 0.012, cor.metal, 0, 0.012, -0.1, 0.005); t.rotation.x = -0.22; const v = d.cx(0.31, 0.19, 0.004, tela, 0, 0.026, -0.093, 0); v.rotation.x = -0.22; },
  abajur: (d, { cor, lampada }, c = cor.marca) => { d.es(0.075, c, 0, 0.08, 0, 1, 1.05, 1); d.ci(0.01, 0.01, 0.14, cor.metal, 0, 0.15, 0, 8); d.ci(0.085, 0.135, 0.18, lampada, 0, 0.26, 0, 30); return { x: 0, y: 0.36, z: 0, forca: 0.55 }; },
  vaso: (d, { cor }, c = cor.barro) => { d.ci(0.065, 0.05, 0.12, c); copa(d, 11, 0.04, 0.22, 0.06, 0.11, [cor.verde, mix(cor.verde, "#ffffff", 0.18)]); },
  flores: (d, { cor }, c = cor.claro) => { d.ci(0.055, 0.045, 0.16, c); maco(d, 9, 0, 0.14, 0, 0.11, 0.21, 0.042, floridas(cor), cor.verde); },
  livros: (d, { cor }) => { [cor.marca, cor.claro, cor.tecido, cor.barro].forEach((c, i) => { const m = d.cx(0.25 - i * 0.015, 0.035, 0.18, c, 0, i * 0.036, 0, 0.004); m.rotation.y = (i % 2 ? 0.14 : -0.1) * (i + 1) * 0.5; }); },
  cafeteira: (d, { cor }, c = cor.metal) => { d.cx(0.5, 0.05, 0.34, cor.preto, 0, 0, 0, 0.01); d.cx(0.48, 0.22, 0.16, c, 0, 0.05, -0.08, 0.02); d.cx(0.5, 0.14, 0.32, c, 0, 0.25, 0, 0.03); d.cx(0.3, 0.03, 0.02, cor.marca, 0, 0.31, 0.16, 0); for (const s of [-1, 1]) { d.ci(0.03, 0.03, 0.05, cor.preto, s * 0.12, 0.2, 0.08); d.cano(0.012, cor.preto, [s * 0.12, 0.215, 0.09], [s * 0.12, 0.2, 0.23]); d.ci(0.032, 0.024, 0.05, "#ffffff", s * 0.12, 0.05, 0.08); } },
  xicara: (d, { cor }) => { d.ci(0.055, 0.055, 0.008, "#ffffff"); d.ci(0.036, 0.026, 0.055, cor.marca, 0, 0.008); d.ci(0.031, 0.031, 0.003, "#4a2c1c", 0, 0.061); },
  bolos: (d, { cor }) => { [cor.barro, cor.claro, cor.marca].forEach((c, i) => { const x = -0.24 + i * 0.24; d.ci(0.09, 0.09, 0.01, cor.metal, x, 0.07); d.ci(0.012, 0.05, 0.07, cor.metal, x, 0, 0, 14); d.ci(0.075, 0.08, 0.08, c, x, 0.08); d.es(0.018, "#c33a3a", x, 0.175, 0); }); },
  registradora: (d, { cor, tela }) => { d.cx(0.32, 0.08, 0.3, cor.preto, 0, 0, 0, 0.012); d.cx(0.04, 0.12, 0.03, cor.metal, 0, 0.07, -0.03, 0); const t = d.cx(0.3, 0.2, 0.02, cor.preto, 0, 0.13, 0, 0.008); t.rotation.x = -0.4; const v = d.cx(0.27, 0.17, 0.004, tela, 0, 0.145, 0.014, 0); v.rotation.x = -0.4; },
  microfone: (d, { cor }) => { d.ci(0.075, 0.08, 0.02, cor.preto); d.cano(0.009, cor.metal, [0, 0.02, 0], [0, 0.22, 0]); d.ci(0.04, 0.036, 0.09, cor.preto, 0, 0.22); d.es(0.044, cor.metal, 0, 0.34, 0, 1, 1.15, 1); },
  frascos: (d, { cor }) => { [cor.marca, cor.claro, cor.tecido, cor.barro].forEach((c, i) => { const [x, a] = [-0.155 + i * 0.105, 0.12 + 0.05 * acaso(i + 3)]; d.ci(0.036, 0.036, a, c, x, 0, (i % 2) * 0.03, 16); d.ci(0.016, 0.016, 0.04, cor.preto, x, a, (i % 2) * 0.03, 10); }); },
  televisao_de_mesa: (d, { cor, tela }) => { d.cx(0.3, 0.02, 0.18, cor.preto, 0, 0, 0, 0.006); d.cx(0.05, 0.06, 0.04, cor.preto, 0, 0.01, 0, 0); d.cx(1, 0.56, 0.04, cor.preto, 0, 0.06, 0, 0.012); d.cx(0.95, 0.51, 0.006, tela, 0, 0.085, 0.022, 0); },
  janela: (d, { cor, ceu }) => { d.cx(1.3, 1.2, 0.05, cor.claro, 0, -0.6, 0.02, 0.01); d.cx(1.18, 1.08, 0.01, ceu, 0, -0.54, 0.047, 0); d.cx(0.04, 1.08, 0.03, cor.claro, 0, -0.54, 0.055, 0); d.cx(1.18, 0.04, 0.03, cor.claro, 0, 0.1, 0.055, 0); d.cx(1.42, 0.05, 0.16, cor.madeira, 0, -0.66, 0.08, 0.012); },
  porta: (d, { cor }, c = cor.madeira) => { d.cx(0.95, 2.1, 0.05, cor.claro, 0, -1.05, 0.02, 0); d.cx(0.8, 2.02, 0.05, c, 0, -1.05, 0.04, 0.008); for (const [y, a] of [[-0.85, 0.74], [0.06, 0.74]] as const) d.cx(0.54, a, 0.01, mix(c, "#000000", 0.1), 0, y, 0.066, 0); d.es(0.032, cor.metal, 0.31, -0.05, 0.095); },
  quadro: (d, { cor }, c = cor.marca) => { d.cx(0.62, 0.8, 0.04, cor.madeira, 0, -0.4, 0.02, 0.008); d.cx(0.54, 0.72, 0.01, cor.claro, 0, -0.36, 0.042, 0); const s = d.ci(0.13, 0.13, 0.006, c, 0.04, 0.09, 0.05, 32); s.rotation.x = Math.PI / 2; const f = d.ci(0.19, 0.19, 0.006, cor.verde, -0.06, -0.16, 0.052, 32); f.rotation.x = Math.PI / 2; f.scale.z = 0.55; },
  diploma: (d, { cor }) => { d.cx(0.5, 0.38, 0.03, cor.escura, 0, -0.19, 0.015, 0.006); d.cx(0.44, 0.32, 0.01, "#fffdf6", 0, -0.16, 0.03, 0); d.cx(0.22, 0.022, 0.004, cor.preto, 0, 0.07, 0.037, 0); for (const y of [0.02, -0.02, -0.06]) d.cx(0.32, 0.01, 0.004, "#b9b3a4", 0, y, 0.037, 0); const m = d.ci(0.028, 0.028, 0.006, cor.marca, 0.14, -0.115, 0.038, 18); m.rotation.x = Math.PI / 2; },
  relogio: (d, { cor }) => { const a = d.ci(0.18, 0.18, 0.04, cor.preto, 0, -0.02, 0.02, 36); a.rotation.x = Math.PI / 2; const b = d.ci(0.155, 0.155, 0.01, "#ffffff", 0, -0.005, 0.042, 36); b.rotation.x = Math.PI / 2; d.cano(0.007, cor.preto, [0, 0, 0.052], [-0.055, 0.05, 0.052]); d.cano(0.006, cor.preto, [0, 0, 0.052], [0.075, 0.07, 0.052]); },
  prateleira: (d, { cor }) => { d.cx(1.1, 0.04, 0.24, cor.madeira, 0, -0.2, 0.12, 0.008); enfileira(d, -0.48, -0.1, -0.16, 0.11, 0.27, [cor.marca, cor.claro, cor.tecido, cor.barro], 5); d.ci(0.055, 0.045, 0.1, cor.barro, 0.1, -0.16, 0.12); for (let j = 0; j < 7; j++) d.folha(0.18, 0.05, cor.verde, 0.1, -0.07, 0.12, j * 51, 24 + (j % 3) * 14); d.cx(0.2, 0.24, 0.03, cor.preto, 0.36, -0.16, 0.08, 0.005); d.cx(0.16, 0.2, 0.01, cor.claro, 0.36, -0.14, 0.095, 0); },
  televisao: (d, { cor, tela }) => { d.cx(1.35, 0.8, 0.05, cor.preto, 0, -0.4, 0.035, 0.012); d.cx(1.29, 0.74, 0.006, tela, 0, -0.37, 0.063, 0); },
  espelho: (d, { cor, lampada }) => { d.cx(0.75, 1.05, 0.03, cor.madeira, 0, -0.525, 0.015, 0.01); d.cx(0.66, 0.96, 0.01, "#cfe0e8", 0, -0.48, 0.03, 0); const b = d.cx(0.1, 1.05, 0.004, "#e6f1f5", 0.08, -0.5, 0.036, 0); b.rotation.z = -0.35; b.scale.y = 0.86; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) d.es(0.028, lampada, s * 0.352, -0.38 + i * 0.25, 0.04); return { x: 0, y: 0.1, z: 0.5, forca: 0.6 }; },
  placa: (d, o, c = o.cor.claro) => {
    const { t } = PORTES.placa;
    const pr = o.placa?.proporcao ?? 3;
    const [l, a] = [Math.min(t[0], t[2] * pr), Math.min(t[2], t[0] / pr)];
    if (!o.placa) { d.cx(l, a, 0.05, c, 0, -a / 2, 0.025, 0.02); return; }
    d.cx(l + 0.16, a + 0.14, 0.05, c, 0, -(a + 0.14) / 2, 0.03, 0.02);
    // a arte não pega a luz do cômodo inteira: de noite ela segue legível, como um letreiro
    const m = d.cx(l, a, 0.004, new MeshBasicMaterial({ map: o.placa.arte, transparent: true }), 0, -a / 2, 0.058, 0);
    o.geo.push(m.geometry = new PlaneGeometry(l, a));
    m.position.set(0, 0, 0.06);
  },
};

export const peca = (tipo: TipoDePeca, o: Oficina, cor?: string): { grupo: Group; luz?: Luz } => {
  const d = lapis(o);
  const luz = FAZ[tipo](d, o, cor);
  return { grupo: d.g, luz: luz || undefined };
};

/** O cômodo: a placa do chão com as tábuas, as duas paredes com a faixa e o rodapé. */
export const comodo = (o: Oficina, lado: number, alto: number): Group => {
  const d = lapis(o);
  const { parede, faixa, piso, marca, claro } = o.cor;
  const g = 0.12;
  const m = lado / 2;
  d.cx(lado + 2 * g, 0.2, lado + 2 * g, marca, m, -0.3, m, 0.03);
  d.cx(lado + 2 * g, 0.12, lado + 2 * g, mix(piso, "#000000", 0.16), m, -0.12, m, 0.02);
  const n = 12;
  for (let i = 0; i < n; i++) d.cx(lado / n - 0.012, 0.012, lado, mix(piso, i % 3 === 0 ? "#ffffff" : "#000000", 0.03 + 0.05 * acaso(i)), ((i + 0.5) * lado) / n, -0.006, m, 0);
  // a da direita (z = 0) e a da esquerda (x = 0)
  d.cx(lado + g, alto, g, parede, m - g / 2, 0, -g / 2, 0.006);
  d.cx(g, alto, lado + g, parede, -g / 2, 0, m - g / 2, 0.006);
  const f = 0.95;
  d.cx(lado, f, 0.012, faixa, m, 0, 0.004, 0);
  d.cx(0.012, f, lado, faixa, 0.004, 0, m, 0);
  d.cx(lado, 0.035, 0.03, claro, m, f, 0.01, 0);
  d.cx(0.03, 0.035, lado, claro, 0.01, f, m, 0);
  d.cx(lado, 0.1, 0.025, claro, m, 0, 0.012, 0);
  d.cx(0.025, 0.1, lado, claro, 0.012, 0, m, 0);
  for (const q of d.g.children as Mesh[]) q.castShadow = false;
  return d.g;
};

/** O nome da marca escrito, para a placa de quem não tem logo. */
export const nomeEscrito = (nome: string, pilha: string, cor: string): { arte: Texture; proporcao: number } => {
  const q = document.createElement("canvas");
  const c = q.getContext("2d")!;
  const f = `800 160px ${pilha}`;
  c.font = f;
  // um nome comprido numa linha só fica miúdo na parede: ele quebra no espaço que deixa as duas linhas mais iguais
  const palavras = nome.trim().split(/\s+/);
  const larga = (l: string) => c.measureText(l).width;
  const linhas = larga(nome) < 900 || palavras.length < 2 ? [nome] : palavras.slice(1).map((_, i) => [palavras.slice(0, i + 1).join(" "), palavras.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(larga)) - Math.max(...b.map(larga)))[0]!;
  q.width = Math.ceil(Math.max(...linhas.map(larga))) + 40;
  q.height = 220 + (linhas.length - 1) * 172;
  c.font = f; c.fillStyle = cor; c.textBaseline = "middle"; c.textAlign = "center";
  linhas.forEach((l, i) => c.fillText(l, q.width / 2, 116 + i * 172));
  const arte = new CanvasTexture(q);
  arte.colorSpace = SRGBColorSpace;
  arte.anisotropy = 8;
  return { arte, proporcao: q.width / q.height };
};
