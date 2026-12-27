import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, TorusGeometry, Vector2, Vector3, type Material } from "three";
import { beira, canto, chapa } from "../pecas_3d";
import { vidro } from "./objetos";

/* A COISA DO NEGÓCIO em 3D: qualquer objeto, montado das partes que o cartão descreve (uma xícara, um pão, um dente, uma
   chave). Não há catálogo: cada parte é uma forma, uma cor e um acabamento. A medida é a de quem escreve: a coisa inteira é
   posta no centro e no tamanho da lente (2 de ponta a ponta), então só a proporção entre as partes conta. */

type P2 = [number, number];
type P3 = [number, number, number];
export type Acabamento = "louca" | "fosco" | "macio" | "metal" | "vidro";
export type Parte = {
  forma: "torno" | "bloco" | "bola" | "cano" | "recorte" | "anel";
  cor?: string;
  acabamento?: Acabamento;
  /** onde fica o meio da forma (no `torno` e no `cano`, o zero das medidas dela): x direita, y cima, z para quem olha */
  em?: P3;
  /** graus em x, y e z */
  gira?: P3;
  /** quantas cópias em volta do eixo (pétalas, dentes de engrenagem), e o eixo: "y" (em pé) ou "z" (de frente) */
  emVolta?: number;
  eixo?: "y" | "z";
  /** torno: [raio, altura] de baixo para cima, e gira em volta do eixo em pé */
  perfil?: P2[];
  /** bloco e bola: largura, altura e fundo */
  tamanho?: P3;
  /** bloco: o raio dos cantos */
  canto?: number;
  /** cano: os pontos por onde passa; e a grossura no começo e no fim */
  caminho?: P3[];
  grosso?: number;
  fino?: number;
  /** recorte: a silhueta de frente, ponto a ponto; `fundo` é a espessura */
  contorno?: P2[];
  fundo?: number;
  /** anel: o raio (a grossura é `grosso`) */
  raio?: number;
  /** false = os cantos do `perfil`, do `caminho` ou do `contorno` ficam vivos */
  liso?: boolean;
};

export const PARTES_NO_MAXIMO = 40;
/** Contando as cópias de `emVolta`: o que o render aguenta sem pesar. */
export const COPIAS_NO_MAXIMO = 160;
const ACABA: Record<Exclude<Acabamento, "vidro">, [metal: number, aspero: number]> = { louca: [0, 0.24], fosco: [0, 0.62], macio: [0, 0.92], metal: [1, 0.24] };
const PEDE: Record<Parte["forma"], (p: Parte) => string | null> = {
  torno: p => (pontos(p.perfil, 2, 2) ? null : "`perfil`: [[raio, altura], …], 2 pontos ou mais"),
  bloco: p => (trio(p.tamanho) ? null : "`tamanho`: [largura, altura, fundo]"),
  bola: p => (trio(p.tamanho) ? null : "`tamanho`: [largura, altura, fundo]"),
  cano: p => (pontos(p.caminho, 3, 2) && p.grosso! > 0 ? null : "`caminho`: [[x, y, z], …], 2 pontos ou mais, e `grosso`"),
  recorte: p => (pontos(p.contorno, 2, 3) && p.fundo! > 0 ? null : "`contorno`: [[x, y], …], 3 pontos ou mais, e `fundo`"),
  anel: p => (p.raio! > 0 && p.grosso! > 0 ? null : "`raio` e `grosso`"),
};
const pontos = (v: number[][] | undefined, n: number, min: number) => Array.isArray(v) && v.length >= min && v.every(q => Array.isArray(q) && q.length === n && q.every(Number.isFinite));
const trio = (v: number[] | undefined) => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && n > 0);
/** Um campo que pode faltar, mas que escrito errado faria a coisa sumir sem aviso. */
const serve = (v: unknown, ok: (n: number) => boolean) => v === undefined || v === null || (typeof v === "number" && Number.isFinite(v) && ok(v));
const tres = (v: unknown) => v === undefined || v === null || (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite));
const copiasDe = (p: Parte) => Math.max(1, Math.round(p.emVolta ?? 1));

export const errosDaCoisa = (partes: Parte[] | undefined): string[] => {
  if (!Array.isArray(partes) || !partes.length) return ["diga o objeto do negócio em `objeto`: as partes dele, [{ forma, cor, … }]"];
  if (partes.length > PARTES_NO_MAXIMO) return [`o objeto tem ${partes.length} partes, e cabem ${PARTES_NO_MAXIMO}: use \`emVolta\` para as que se repetem`];
  const erros = partes.flatMap((p, i) => {
    const quem = `parte ${i + 1} do objeto`;
    if (!p || typeof p !== "object" || Array.isArray(p)) return [`${quem}: é { forma, cor, … }`];
    if (!Object.keys(PEDE).includes(p.forma)) return [`${quem}: a forma "${p.forma}" não existe. Há: ${Object.keys(PEDE).join(", ")}`];
    const falta = PEDE[p.forma](p);
    return [
      ...(falta ? [`${quem} (${p.forma}): diga ${falta}`] : []),
      ...(p.cor && !/^#[0-9a-f]{6}$/i.test(p.cor) ? [`${quem}: a cor é "#rrggbb", e veio "${p.cor}"`] : []),
      ...(p.acabamento && p.acabamento !== "vidro" && !Object.keys(ACABA).includes(p.acabamento) ? [`${quem}: o acabamento "${p.acabamento}" não existe. Há: ${Object.keys(ACABA).join(", ")}, vidro`] : []),
      ...(tres(p.em) ? [] : [`${quem}: \`em\` é [x, y, z]`]),
      ...(tres(p.gira) ? [] : [`${quem}: \`gira\` é [x, y, z], em graus`]),
      ...(serve(p.emVolta, n => n >= 1 && n <= 60) ? [] : [`${quem}: \`emVolta\` é um número de 1 a 60`]),
      ...(p.eixo && p.eixo !== "y" && p.eixo !== "z" ? [`${quem}: o eixo é "y" (em pé) ou "z" (de frente), e veio "${p.eixo}"`] : []),
      ...(serve(p.fino, n => n >= 0) ? [] : [`${quem}: \`fino\` é a grossura no fim, 0 ou mais`]),
      ...(serve(p.canto, n => n >= 0) ? [] : [`${quem}: \`canto\` é o raio, 0 ou mais`]),
    ];
  });
  const copias = erros.length ? 0 : partes.reduce((n, p) => n + copiasDe(p), 0);
  return copias > COPIAS_NO_MAXIMO ? [`o objeto tem ${copias} partes contando as de \`emVolta\`, e cabem ${COPIAS_NO_MAXIMO}: repita menos`] : erros;
};

/** Corta os cantos duas vezes: a linha quebrada vira curva. As pontas de uma linha aberta ficam onde estão. */
const alisa = <T extends number[]>(linha: T[], fechada: boolean, vezes = 3): T[] => {
  let q = linha;
  for (let v = 0; v < vezes; v++) {
    const nova: T[] = fechada ? [] : [q[0]!];
    for (let i = 0; i < q.length - (fechada ? 0 : 1); i++) {
      const [a, b] = [q[i]!, q[(i + 1) % q.length]!];
      nova.push(a.map((n, k) => n * 0.75 + b[k]! * 0.25) as T, a.map((n, k) => n * 0.25 + b[k]! * 0.75) as T);
    }
    if (!fechada) nova.push(q.at(-1)!);
    q = nova;
  }
  return q;
};
const malha = (pos: number[], idx: number[], nor?: number[]) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (nor) g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  return g;
};
const esfera = () => new LatheGeometry(Array.from({ length: 33 }, (_, i) => { const g = (i / 32 - 0.5) * Math.PI; return new Vector2(Math.max(1e-5, Math.cos(g) / 2), Math.sin(g) / 2); }), 64);

const cano = (linha: P3[], grosso: number, fino: number) => {
  const eixo = linha.map(p => new Vector3(...p));
  const rumo = eixo.map((_, i) => eixo[Math.min(eixo.length - 1, i + 1)]!.clone().sub(eixo[Math.max(0, i - 1)]!).normalize());
  const N = 20;
  const [pos, nor, idx]: [number[], number[], number[]] = [[], [], []];
  let lado = new Vector3(Math.abs(rumo[0]!.y) > 0.9 ? 1 : 0, Math.abs(rumo[0]!.y) > 0.9 ? 0 : 1, 0);
  eixo.forEach((p, i) => {
    // (o lado de um anel vem do anterior: o cano não torce nas curvas)
    lado = lado.clone().addScaledVector(rumo[i]!, -lado.dot(rumo[i]!)).normalize();
    const outro = rumo[i]!.clone().cross(lado);
    const r = grosso + ((fino - grosso) * i) / (eixo.length - 1);
    for (let k = 0; k < N; k++) {
      const g = (k / N) * Math.PI * 2;
      const n = lado.clone().multiplyScalar(Math.cos(g)).addScaledVector(outro, Math.sin(g));
      nor.push(n.x, n.y, n.z);
      pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
      if (i) { const [a, b] = [(i - 1) * N + k, (i - 1) * N + ((k + 1) % N)]; idx.push(a, b, a + N, b, b + N, a + N); }
    }
  });
  return malha(pos, idx, nor);
};

const recorte = (contorno: P2[], fundo: number, m: Material) => {
  const area = contorno.reduce((s, [x, y], i) => { const [a, b] = contorno[(i + 1) % contorno.length]!; return s + x * b - a * y; }, 0);
  const volta = area < 0 ? [...contorno].reverse() : contorno;
  const n = volta.length;
  const fora = volta.map((_, i) => { const [a, b] = [volta[(i + n - 1) % n]!, volta[(i + 1) % n]!]; const [x, y] = [b[1] - a[1], a[0] - b[0]]; const c = Math.hypot(x, y) || 1; return [x / c, y / c] as P2; });
  const larg = Math.max(...volta.map(p => p[0])) - Math.min(...volta.map(p => p[0]));
  const b = Math.min(fundo * 0.42, larg * 0.09);
  const faixa = [...canto(b, fundo / 2, 1), ...canto(b, -fundo / 2, -1)];
  const [pos, nor, idx]: [number[], number[], number[]] = [[], [], []];
  faixa.forEach(([d, z, f, c], k) => volta.forEach(([x, y], i) => {
    const [nx, ny] = fora[i]!;
    pos.push(x - nx * d, y - ny * d, z);
    nor.push(nx * f, ny * f, c);
    if (k) { const j = (i + 1) % n; const [A, B, C, D] = [(k - 1) * n + i, (k - 1) * n + j, k * n + i, k * n + j]; idx.push(A, C, B, B, C, D); }
  }));
  const g = new Group();
  g.add(new Mesh(malha(pos, idx, nor), m));
  const dentro = volta.map(([x, y], i) => [x - fora[i]![0] * b, y - fora[i]![1] * b] as P2);
  for (const s of [1, -1]) {
    const face = new Mesh(new ShapeGeometry(new Shape(dentro.map(([x, y]) => new Vector2(x * s, y))), 1), m);
    face.position.z = (s * fundo) / 2;
    face.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(face);
  }
  return g;
};

const material = (p: Parte): Material => {
  if (p.acabamento === "vidro") return vidro(1.5);
  const [metalness, roughness] = ACABA[p.acabamento ?? "louca"];
  const cor = new Color(p.cor ?? "#e9e4da");
  // (o estúdio é escuro de frente: um pouco de luz própria e a cor segue a que foi pedida)
  return new MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: metalness ? 0 : 0.14, metalness, roughness, side: DoubleSide });
};

const formaDe = (p: Parte): Group => {
  const m = material(p);
  const g = new Group();
  const liso = p.liso !== false;
  if (p.forma === "torno") g.add(new Mesh(new LatheGeometry((liso ? alisa(p.perfil!, false) : p.perfil!).map(([r, y]) => new Vector2(Math.max(1e-5, r), y)), 96), m));
  else if (p.forma === "bola") { const e = new Mesh(esfera(), m); e.scale.set(...p.tamanho!); g.add(e); }
  else if (p.forma === "anel") g.add(new Mesh(new TorusGeometry(p.raio!, p.grosso!, 24, 120), m));
  else if (p.forma === "recorte") g.add(recorte(liso ? alisa(p.contorno!, true) : p.contorno!, p.fundo!, m));
  else if (p.forma === "cano") {
    const linha = liso ? alisa(p.caminho!, false) : p.caminho!;
    const fim = p.fino ?? p.grosso!;
    g.add(new Mesh(cano(linha, p.grosso!, fim), m));
    ([[linha[0]!, p.grosso!], [linha.at(-1)!, fim]] as const).forEach(([onde, r]) => { const ponta = new Mesh(esfera(), m); ponta.position.set(...onde); ponta.scale.setScalar(Math.max(1e-4, r * 2)); g.add(ponta); });
  } else {
    const [l, a, f] = p.tamanho!;
    const r = Math.min(p.canto ?? Math.min(l, a, f) * 0.18, l / 2.02, a / 2.02);
    const b = Math.max(1e-4, Math.min(r * 0.9, f * 0.45));
    g.add(new Mesh(beira(l, a, r, [...canto(b, f / 2, 1), ...canto(b, -f / 2, -1)]), m));
    for (const s of [1, -1]) { const face = new Mesh(chapa(l - 2 * b, a - 2 * b, r - b), m); face.position.z = (s * f) / 2; face.rotation.y = s > 0 ? 0 : Math.PI; g.add(face); }
  }
  return g;
};

const RAD = Math.PI / 180;
/** A coisa montada, no centro e com 2 de ponta a ponta (contando a volta que ela dá). */
export const coisa = (partes: Parte[]): Group => {
  const solta = new Group();
  for (const p of partes) for (let i = 0, n = copiasDe(p), molde = formaDe(p); i < n; i++) {
    // (as cópias dividem a mesma malha)
    const g = i ? (molde as unknown as { clone(): Group }).clone() : molde;
    g.position.set(...(p.em ?? [0, 0, 0]));
    const [x, y, z] = p.gira ?? [0, 0, 0];
    g.rotation.set(x * RAD, y * RAD, z * RAD);
    const volta = new Group();
    volta.rotation[p.eixo ?? "y"] = (i / n) * Math.PI * 2;
    volta.add(g);
    solta.add(volta);
  }
  solta.updateMatrixWorld(true);
  const min = [1e9, 1e9, 1e9];
  const max = [-1e9, -1e9, -1e9];
  const v = new Vector3();
  const cada = (faz: (x: number, y: number, z: number) => void) => solta.traverse((o: { geometry?: BufferGeometry; matrixWorld: unknown }) => {
    const q = o.geometry?.attributes.position;
    for (let i = 0; q && i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); faz(v.x, v.y, v.z); }
  });
  cada((...p) => p.forEach((n, k) => { min[k] = Math.min(min[k]!, n); max[k] = Math.max(max[k]!, n); }));
  const [cx, cy, cz] = max.map((n, k) => (n + min[k]!) / 2) as P3;
  let raio = Math.max(1e-6, (max[1]! - min[1]!) / 2);
  cada((x, _, z) => { raio = Math.max(raio, Math.hypot(x - cx, z - cz)); });
  solta.position.set(-cx, -cy, -cz);
  const inteira = new Group();
  inteira.scale.setScalar(1 / raio);
  inteira.add(solta);
  return inteira;
};
