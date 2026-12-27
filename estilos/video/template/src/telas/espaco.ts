import { mix } from "../theme";

/* O ESPAÇO das telas com volume (`predio`, `planta`, `mapa`; 2026-12-20): uma câmera com perspectiva e blocos
   desenhados em SVG, só com contas. Nada de WebGL: o player do editor, o render da estação e a prévia desenham o
   mesmo quadro, sem biblioteca nova nem placa de vídeo.

   Os eixos são os de uma planta na mesa: x para a direita, z para quem olha, y para cima, em metros (ou na unidade
   que a tela quiser). `olhar` devolve a conta que leva um ponto do mundo para a tela; `bloco`, `cilindro` e `sombra`
   devolvem os polígonos já na tela, com a luz de cada face. Quem usa põe na ordem (o de trás primeiro: `emOrdem`). */

export type NaTela = readonly [x: number, y: number, fundo: number];
export type Olhar = (x: number, y: number, z: number) => NaTela;

/** A câmera: gira o mundo (`giro`), olha de cima (`sobe`, em radianos acima do horizonte) para o `alvo`, de longe
    (`dist`). `w` × `h` é a caixa do desenho; `cx`, `cy` onde o alvo cai nela. */
export const olhar = (o: { giro?: number; sobe: number; dist: number; alvo?: readonly [number, number, number]; fov?: number; w: number; h: number; cx?: number; cy?: number }): Olhar => {
  const { giro = 0, sobe, dist, alvo = [0, 0, 0], fov = 30, w, h, cx = w / 2, cy = h / 2 } = o;
  const f = h / 2 / Math.tan((fov * Math.PI) / 360);
  const [cg, sg, cs, ss] = [Math.cos(giro), Math.sin(giro), Math.cos(sobe), Math.sin(sobe)];
  return (x, y, z) => {
    const rx = x * cg + z * sg - alvo[0];
    const rz = -x * sg + z * cg - alvo[2];
    const ry = y - alvo[1];
    const fundo = Math.max(0.05, dist - (ry * ss + rz * cs));
    return [cx + (f * rx) / fundo, cy - (f * (ry * cs - rz * ss)) / fundo, fundo];
  };
};

/** Um número sorteado sempre igual para a mesma semente (cada quadro do render nasce num processo diferente). */
export const sorte = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const n1 = (v: number) => v.toFixed(1);
/** Os pontos de um polígono como o `d` de um <path> (vários juntos viram um desenho só). */
export const traco = (pts: readonly NaTela[]) => `M${pts.map(p => `${n1(p[0])} ${n1(p[1])}`).join("L")}Z`;
/** De frente para quem olha (a face de trás de um bloco não se desenha). */
const deFrente = (p: readonly NaTela[]) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length]!;
    a += p[i]![0] * q[1] - q[0] * p[i]![1];
  }
  return a > 0;
};

/** A luz: de cima, da esquerda e de frente. Uma face vale de ~0,45 (sombra) a ~1,15 (o topo). */
const LUZ = [-0.46, 0.78, 0.42] as const;
export const luzDa = (nx: number, ny: number, nz: number) => 0.52 + 0.8 * Math.max(0, nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]);
/** Uma cor (#rrggbb) com a luz da face: abaixo de 1 escurece para o azul da noite, acima clareia. */
export const iluminar = (cor: string, luz: number) => (luz < 1 ? mix(cor, "#0b0d18", Math.min(0.85, 1 - luz)) : mix(cor, "#ffffff", Math.min(0.5, (luz - 1) * 0.55)));

export type Face = { d: string; cor: string };
export type Solido = { x: number; z: number; y?: number; w: number; d: number; h: number; gira?: number; cor: string };

/** Os quatro cantos do pé de um bloco, na ordem anti-horária vista de cima. */
const cantosDo = (b: Solido): [number, number][] => {
  const [cg, sg] = [Math.cos(b.gira ?? 0), Math.sin(b.gira ?? 0)];
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => {
    const [a, c] = [(i! * b.w) / 2, (j! * b.d) / 2];
    return [b.x + a * cg + c * sg, b.z - a * sg + c * cg];
  });
};

/** As faces que se veem de um bloco (os lados e o topo), com a luz de cada uma. `topo`: outra cor em cima. */
export const bloco = (ver: Olhar, b: Solido, topo?: string): Face[] => {
  const y0 = b.y ?? 0;
  const y1 = y0 + b.h;
  const pes = cantosDo(b);
  const faces: Face[] = [];
  pes.forEach(([x, z], i) => {
    const [x2, z2] = pes[(i + 1) % 4]!;
    const pts = [ver(x, y0, z), ver(x, y1, z), ver(x2, y1, z2), ver(x2, y0, z2)];
    if (!deFrente(pts)) return;
    const L = Math.hypot(x2 - x, z2 - z) || 1;
    faces.push({ d: traco(pts), cor: iluminar(b.cor, luzDa(-(z2 - z) / L, 0, (x2 - x) / L)) });
  });
  const cima = pes.map(([x, z]) => ver(x, y1, z)).reverse();
  if (deFrente(cima)) faces.push({ d: traco(cima), cor: iluminar(topo ?? b.cor, luzDa(0, 1, 0)) });
  return faces;
};

/** Um cilindro em pé (uma mesa redonda, um vaso): os gomos que se veem e o tampo. */
export const cilindro = (ver: Olhar, b: Omit<Solido, "d" | "gira">, gomos = 14): Face[] => {
  const y0 = b.y ?? 0;
  const y1 = y0 + b.h;
  const r = b.w / 2;
  const roda = Array.from({ length: gomos }, (_, i) => {
    const a = (-i / gomos) * Math.PI * 2;
    return [b.x + Math.cos(a) * r, b.z + Math.sin(a) * r, a] as const;
  });
  const faces: Face[] = [];
  roda.forEach(([x, z], i) => {
    const [x2, z2] = roda[(i + 1) % gomos]!;
    const pts = [ver(x2, y0, z2), ver(x2, y1, z2), ver(x, y1, z), ver(x, y0, z)];
    if (!deFrente(pts)) return;
    const m = ((-(i + 0.5)) / gomos) * Math.PI * 2;
    faces.push({ d: traco(pts), cor: iluminar(b.cor, luzDa(Math.cos(m), 0, Math.sin(m))) });
  });
  const cima = roda.map(([x, z]) => ver(x, y1, z));
  faces.push({ d: traco(deFrente(cima) ? cima : [...cima].reverse()), cor: iluminar(b.cor, luzDa(0, 1, 0)) });
  return faces;
};

/** A sombra de um bloco no chão: o pé dele e o topo levado pela luz, num contorno só. */
export const sombra = (ver: Olhar, b: Solido, quanto = 0.55): string => {
  const alto = ((b.y ?? 0) + b.h) * quanto;
  const pes = cantosDo(b);
  const pts = [...pes, ...pes.map(([x, z]) => [x + alto * 0.6, z - alto * 0.5] as [number, number])];
  return traco(casco(pts).map(([x, z]) => ver(x, 0.012, z)));
};

/** O contorno convexo de uns pontos. */
const casco = (pts: [number, number][]): [number, number][] => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const gira = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const meia = (lista: [number, number][]) => {
    const r: [number, number][] = [];
    for (const q of lista) {
      while (r.length > 1 && gira(r[r.length - 2]!, r[r.length - 1]!, q) <= 0) r.pop();
      r.push(q);
    }
    return r.slice(0, -1);
  };
  return [...meia(p), ...meia([...p].reverse())];
};

/** A ordem de pintar blocos vistos de cima e de frente: o que está embaixo, atrás ou mais para fora vai primeiro.
    Vale enquanto a câmera olha do lado +z (um giro pequeno não muda quem tampa quem; um grande se diz em `giro`). Os índices, na ordem. */
export const emOrdem = (blocos: readonly Solido[], giro = 0): number[] => {
  const caixas = blocos.map(b => {
    const p = cantosDo(b);
    const xs = p.map(q => q[0]);
    const zs = p.map(q => q[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: b.y ?? 0, y1: (b.y ?? 0) + b.h, xm: b.x, zm: b.z };
  });
  const e = 0.02;
  /** A tem de vir antes de B? */
  const antes = (a: (typeof caixas)[number], b: (typeof caixas)[number]) => {
    if (a.y1 <= b.y0 + e) return true;
    if (b.y1 <= a.y0 + e) return false;
    if (a.z1 <= b.z0 + e) return true;
    if (b.z1 <= a.z0 + e) return false;
    // com o mundo bem girado, é o lado que fica perto de quem olha que tampa o outro
    if (a.x1 <= b.x0 + e) return Math.abs(giro) > 0.3 ? giro < 0 : a.xm + b.xm < 0;
    if (b.x1 <= a.x0 + e) return Math.abs(giro) > 0.3 ? giro > 0 : a.xm + b.xm > 0;
    return a.zm < b.zm;
  };
  const faltam = caixas.map((a, i) => caixas.reduce((n, b, j) => n + (i !== j && antes(b, a) ? 1 : 0), 0));
  const feito = new Set<number>();
  const ordem: number[] = [];
  while (ordem.length < caixas.length) {
    // o que ninguém segura; num ciclo, o menos seguro (e o mais ao fundo)
    let melhor = -1;
    for (let i = 0; i < caixas.length; i++) {
      if (feito.has(i)) continue;
      if (melhor < 0 || faltam[i]! < faltam[melhor]! || (faltam[i] === faltam[melhor] && caixas[i]!.zm < caixas[melhor]!.zm)) melhor = i;
    }
    feito.add(melhor);
    ordem.push(melhor);
    caixas.forEach((b, j) => {
      if (!feito.has(j) && antes(caixas[melhor]!, b)) faltam[j]!--;
    });
  }
  return ordem;
};
