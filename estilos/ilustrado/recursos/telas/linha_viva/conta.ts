/* A LINHA VIVA sem desenho: onde cada peça está em cada segundo. Tudo é função do tempo, em segundos do vídeo.
   Medidas em px de um palco com o zero no MEIO: 1080 de largura, de -590 a 590 na altura. */

export type Curva = "meio" | "saida" | "entrada" | "mola" | "reta";
const CURVAS: Record<Curva, (p: number) => number> = {
  meio: p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  saida: p => 1 - (1 - p) ** 4,
  entrada: p => p ** 3,
  // passa um pouco do alvo e assenta
  mola: p => (p >= 1 ? 1 : 1 - Math.exp(-6.2 * p) * (Math.cos(8.2 * p) + 0.756 * Math.sin(8.2 * p)) * (1 - p ** 6)),
  reta: p => p,
};
export const preso = (n: number) => Math.max(0, Math.min(1, n));
/** De 0 a 1 entre `em` e `em + dura`. */
export const anda = (t: number, em: number, dura: number, curva: Curva = "meio") => (CURVAS[curva] ?? CURVAS.meio)(preso(dura > 0 ? (t - em) / dura : t >= em ? 1 : 0));
/** Um número entre 0 e 1 que é sempre o mesmo para o mesmo par. */
export const acaso = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7 + 0.5) * 43758.5453;
  return x - Math.floor(x);
};

export type Forma = { d?: string; t?: string; cheio?: boolean; fino?: boolean; tracejado?: boolean; cor?: string } & Record<string, unknown>;
export type Arruma = { tipo: "grade"; colunas: number; dx: number; dy: number } | { tipo: "roda"; raio: number } | { tipo: "pilha"; dy: number };
/** O que muda numa peça ao longo do tempo. */
export type Pose = { x: number; y: number; l: number; a: number; k: number; ky: number; giro: number; opaca: number; grosso: number };
export type Passo = Partial<Pose> & { em: number; dura?: number; curva?: Curva; cor?: string; arruma?: Arruma; forma?: string };
export type Tipo = "grupo" | "traco" | "icone" | "caixa" | "texto" | "cota" | "ponto" | "onda" | "certo" | "varios" | "luz";
export type Peca = Partial<Pose> & {
  id?: string;
  tipo: Tipo;
  em: number;
  saiEm?: number;
  dentro?: string;
  cor?: string;
  entra?: string;
  dura?: number;
  saida?: string;
  passos?: Passo[];
  /** quanto a peça cresce por segundo, sem parar: a câmera que chega perto (0.008) */
  empurra?: number;
  deitado?: Partial<Pick<Pose, "x" | "y" | "k">>;
  formas?: Forma[];
  quadro?: [number, number];
  nome?: string;
  raio?: number;
  tapa?: boolean;
  recorta?: boolean;
  tracejada?: boolean;
  texto?: string;
  corpo?: number;
  peso?: number;
  alinha?: "meio" | "esquerda" | "direita";
  n?: number;
  tam?: number;
  arruma?: Arruma;
  forma?: string;
  cai?: boolean;
};

const EIXOS = ["x", "y", "l", "a", "k", "ky", "giro", "opaca", "grosso"] as const;
const PADRAO: Pose = { x: 0, y: 0, l: 200, a: 200, k: 1, ky: 1, giro: 0, opaca: 1, grosso: 4.5 };
const emOrdem = (p: Peca) => [...(p.passos ?? [])].sort((a, b) => a.em - b.em);

/** A pose de uma peça no segundo `t`, só pelos passos dela (sem a entrada e a saída). */
export const poseEm = (p: Peca, t: number, deitado = false): Pose => {
  const pose = { ...PADRAO };
  for (const e of EIXOS) if (Number.isFinite(p[e])) pose[e] = p[e]!;
  if (deitado) for (const e of ["x", "y", "k"] as const) if (Number.isFinite(p.deitado?.[e])) pose[e] = p.deitado![e]!;
  for (const passo of emOrdem(p)) {
    const q = anda(t, passo.em, passo.dura ?? 0.5, passo.curva);
    if (q > 0) for (const e of EIXOS) if (Number.isFinite(passo[e])) pose[e] += (passo[e]! - pose[e]) * q;
  }
  if (p.empurra) pose.k *= 1 + p.empurra * Math.max(0, t - p.em);
  return pose;
};

/** Quanto dura a entrada: o traço de muitas formas leva mais. */
export const duraDaEntrada = (p: Peca) => p.dura ?? (p.tipo === "texto" ? (p.entra === "embaralha" || p.entra === "revela" ? 1.2 : 0.4) : p.tipo === "traco" || p.tipo === "caixa" ? 0.8 : 0.5);
/** Quanto a forma `i` de `n` já foi riscada: uma depois da outra, cada uma começando antes de a anterior acabar. */
export const riscoDa = (p: Peca, i: number, n: number, t: number) => {
  const dura = duraDaEntrada(p);
  const cada = n > 1 ? dura * Math.max(0.3, 1.6 / n) : dura;
  return anda(t, p.em + (n > 1 ? ((dura - cada) * i) / (n - 1) : 0), cada, "meio");
};

export const SAIDA = 0.35;
/** A saída: quanto já saiu (0 a 1) e o que isso faz com a peça. `voa` sai para longe do meio de quem a segura. */
export const saidaEm = (p: Peca, pose: Pose, t: number, i: number) => {
  const nada = { q: 0, dx: 0, dy: 0, giro: 0, k: 1, opaca: 1, foco: 0 };
  if (p.saiEm === undefined || t < p.saiEm) return nada;
  if (p.saida === "voa") {
    const q = anda(t, p.saiEm + acaso(i, 3) * 0.12, 0.6, "entrada");
    const longe = Math.hypot(pose.x, pose.y) || 1;
    const [ux, uy] = longe > 1 ? [pose.x / longe, pose.y / longe] : [0, 1];
    return { ...nada, q, dx: ux * 1150 * q, dy: uy * 1150 * q, giro: (acaso(i, 7) - 0.5) * 70 * q, opaca: 1 - preso((q - 0.55) / 0.45) };
  }
  if (p.saida === "corte") return { ...nada, q: 1, opaca: 0 };
  const q = anda(t, p.saiEm, SAIDA, "entrada");
  if (p.saida === "foca") return { ...nada, q, dy: -26 * q, opaca: 1 - q, foco: 14 * q };
  if (p.saida === "perto") return { ...nada, q, k: 1 + 0.12 * q, opaca: 1 - q, foco: 6 * q };
  return { ...nada, q, opaca: 1 - q };
};

/** O lugar da cópia `i` de `n`; a última fileira de uma grade fica no meio. */
export const lugarDa = (a: Arruma, i: number, n: number): { x: number; y: number } => {
  if (a.tipo === "roda") {
    const g = (i / n) * 2 * Math.PI - Math.PI / 2;
    return { x: Math.cos(g) * a.raio, y: Math.sin(g) * a.raio };
  }
  if (a.tipo === "pilha") return { x: 0, y: -i * a.dy };
  const c = Math.max(1, Math.round(a.colunas));
  const linhas = Math.ceil(n / c);
  const linha = Math.floor(i / c);
  const nela = linha === linhas - 1 ? n - linha * c : c;
  return { x: ((i % c) - (nela - 1) / 2) * a.dx, y: (linha - (linhas - 1) / 2) * a.dy };
};
/** Onde a cópia `i` está no segundo `t`: as arrumações se seguem, com um atraso pequeno de uma cópia para a outra. */
export const copiaEm = (p: Peca, i: number, t: number) => {
  const n = p.n ?? 1;
  const onde = lugarDa(p.arruma ?? { tipo: "grade", colunas: n, dx: 100, dy: 100 }, i, n);
  for (const passo of emOrdem(p)) {
    if (!passo.arruma) continue;
    const q = anda(t, passo.em + (i / n) * 0.12, passo.dura ?? 0.5, passo.curva);
    const la = lugarDa(passo.arruma, i, n);
    onde.x += (la.x - onde.x) * q;
    onde.y += (la.y - onde.y) * q;
  }
  return onde;
};

/** Quanto a peça que mais corre anda entre dois instantes (px): é o que decide o rastro. */
export const passoDas = (pecas: Peca[], a: number, b: number, deitado = false) =>
  Math.max(
    0,
    ...pecas.map((p, i) => {
      if (b < p.em || (p.saiEm !== undefined && b > p.saiEm + 0.8)) return 0;
      const [u, v] = [poseEm(p, a, deitado), poseEm(p, b, deitado)];
      const [su, sv] = [saidaEm(p, u, a, i), saidaEm(p, v, b, i)];
      const copia = p.tipo === "varios" && p.passos?.some(s => s.arruma) ? Math.hypot(copiaEm(p, 0, a).x - copiaEm(p, 0, b).x, copiaEm(p, Math.floor((p.n ?? 1) / 2), a).y - copiaEm(p, Math.floor((p.n ?? 1) / 2), b).y) : 0;
      return Math.max(Math.hypot(u.x + su.dx - v.x - sv.dx, u.y + su.dy - v.y - sv.dy), Math.abs(u.l * u.k - v.l * v.k) / 2, copia);
    }),
  );

const TIPOS: Tipo[] = ["grupo", "traco", "icone", "caixa", "texto", "cota", "ponto", "onda", "certo", "varios", "luz"];
/** O que impede o desenho de sair, dito com a peça e o que escrever. */
export const erros = (pecas: Peca[], icones: readonly string[]): string[] => {
  const ids = new Map(pecas.filter(p => p.id).map(p => [p.id!, p]));
  const saem: string[] = [];
  pecas.forEach((p, i) => {
    const nome = `peça ${i + 1}${p.id ? ` "${p.id}"` : ""} (${p.tipo})`;
    if (!TIPOS.includes(p.tipo)) saem.push(`${nome}: o tipo não existe. Os que há: ${TIPOS.join(", ")}`);
    if (!Number.isFinite(p.em)) saem.push(`${nome}: falta "em", o segundo em que ela entra`);
    if (p.tipo === "traco" && !p.formas?.length) saem.push(`${nome}: falta "formas": [{ "d": "M…" }], o desenho dela`);
    if (p.tipo === "texto" && typeof p.texto !== "string") saem.push(`${nome}: falta "texto"`);
    if (p.tipo === "icone" && !icones.includes(p.nome ?? "")) saem.push(`${nome}: o ícone "${p.nome}" não existe. Desenhe com "traco" ou use um destes: ${icones.join(", ")}`);
    if (p.tipo === "varios" && !p.formas?.length && !icones.includes(p.forma ?? "")) saem.push(`${nome}: falta a "forma" (um ícone) ou "formas" de cada cópia`);
    for (let quem: Peca | undefined = p, n = 0; quem?.dentro; quem = ids.get(quem.dentro), n++) {
      if (!ids.has(quem.dentro)) { saem.push(`${nome}: está dentro de "${quem.dentro}", que não é o id de nenhuma peça`); break; }
      if (n > pecas.length) { saem.push(`${nome}: uma peça está dentro dela mesma`); break; }
    }
  });
  return saem;
};
