/* A conta do "E se…?": onde a foto de dentro cai no quadro e onde está cada bolinha a cada segundo. Sem React: os testes leem
   daqui. Os pontos (`alvos`, `de`, `mergulho`) são porcentagens DA IMAGEM, como quem a abriu os lê. */

export type Ponto = { x: number; y: number };
export type Cara = "nenhuma" | "feliz" | "sono" | "brava" | "susto";
export type Grupo = { em: number; nome?: string; cor?: string; cara?: Cara; quantas?: number; encaixa?: boolean; de?: Ponto };
export type Caixa = { x: number; y: number; l: number; a: number };
/** Uma bolinha num segundo: onde, de que tamanho, girada quanto, e quanto dela se vê. */
export type Bola = { g: number; i: number; x: number; y: number; r: number; giro: number; ve: number; pousada: boolean };

/** Uma parte do filme: a `pessoa` (ou outra coisa inteira) na tela, ou a câmera `dentro` dela. */
export type Parte = { em: number; jeito: "pessoa" | "dentro"; imagem?: string; titulo?: string; fina?: string; forte?: string; espanto?: boolean; alvos?: Ponto[]; saida?: Ponto; entra?: Ponto };

/** O que está errado na lista de partes, em frases que dizem o que mudar. */
export const erros = (partes: Parte[], grupos: { em: number; encaixa?: boolean }[], ate: number): string[] => {
  if (!partes.length) return ["escreva `partes`: [{ em, jeito: \"pessoa\" ou \"dentro\", imagem, … }]"];
  const ruim: string[] = [];
  partes.forEach((p, i) => {
    if (p.jeito !== "pessoa" && p.jeito !== "dentro") return void ruim.push(`parte ${i + 1}: \`jeito\` é "pessoa" ou "dentro"`);
    if (!Number.isFinite(p.em)) return void ruim.push(`parte ${i + 1}: diga o segundo dela em \`em\``);
    const tem = (partes[i + 1]?.em ?? ate) - p.em;
    if (tem < 1.5 - 0.011) ruim.push(`parte ${i + 1} (${p.jeito}): tem ${tem.toFixed(2)} s e precisa de 1.5`);
  });
  if (!partes.some(p => p.jeito === "dentro")) ruim.push("falta uma parte `dentro`: sem ela não há o que mostrar");
  grupos.forEach((g, i) => { const p = parteEm(partes, g.em); if (p?.jeito !== "dentro") ruim.push(`grupo ${i + 1}: o \`em\` dele cai fora de uma parte \`dentro\``); else if (g.encaixa && !p.alvos?.length) ruim.push(`grupo ${i + 1}: ele encaixa, e a parte \`dentro\` dele não diz os \`alvos\``); });
  return ruim;
};
/** A parte que está na tela no segundo `t`. */
export const parteEm = <T extends { em: number }>(partes: T[], t: number): T | undefined => partes.filter(p => t >= p.em - 1e-4).at(-1) ?? partes[0];

/** Quanto a bolinha leva da saída até o ponto, e o passo entre uma e outra. */
export const VOO = 0.85;
export const PASSO = 0.16;
/** Quanto a bolinha expulsa leva para sumir. */
export const EXPULSA = 0.7;

const aperta = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v: number) => { const p = aperta(v); return p * p * (3 - 2 * p); };
const freia = (v: number) => 1 - (1 - aperta(v)) ** 3;
export const acaso = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** A imagem cobre o quadro inteiro, pelo meio (o que sobra sai dos lados ou de cima e de baixo). */
export const cobrir = (W: number, H: number, proporcao: number): Caixa => {
  const l = Math.max(W, H * proporcao);
  const a = l / proporcao;
  return { x: (W - l) / 2, y: (H - a) / 2, l, a };
};
/** A foto de dentro no quadro: cobre tudo, mas encolhe (até a largura do quadro) quando os pontos das pontas sairiam dele, e anda para
    o lado para os pontos ficarem no meio. Em pé, o que faltar embaixo é o escuro onde ficam as letras. */
export const enquadrar = (W: number, H: number, proporcao: number, alvos: Ponto[]): Caixa => {
  const q = cobrir(W, H, proporcao);
  if (alvos.length < 2) return q;
  const xs = alvos.map(a => a.x);
  const [a, b] = [Math.min(...xs), Math.max(...xs)];
  const l = Math.max(W * 1.02, Math.min(q.l, (W - 210) / (1.1 * Math.max(0.05, (b - a) / 100))));
  const alto = l / proporcao;
  return { x: Math.min(0, Math.max(W - l, W / 2 - ((a + b) / 200) * l)), y: alto < H ? 0 : (H - alto) / 2, l, a: alto };
};
export const noQuadro = (p: Ponto, q: Caixa): Ponto => ({ x: q.x + (p.x / 100) * q.l, y: q.y + (p.y / 100) * q.a });

/** O raio de uma bolinha: um quarto da distância entre dois pontos vizinhos, entre 3% e 7% do lado menor do quadro. */
export const raioDe = (alvos: Ponto[], menor: number): number => {
  let perto = Infinity;
  alvos.forEach((a, i) => alvos.slice(i + 1).forEach(b => { perto = Math.min(perto, Math.hypot(a.x - b.x, a.y - b.y)); }));
  return aperta(perto === Infinity ? menor * 0.06 : perto * 0.25, menor * 0.03, menor * 0.07);
};

export const naOrdem = (grupos: Grupo[]) => [...grupos].sort((a, b) => a.em - b.em);
export const quantasTem = (g: Grupo, alvos: number) => Math.round(aperta(g.quantas ?? (g.encaixa ? alvos + 3 : 7), 1, 16));
/** O segundo em que a bolinha `i` do grupo pousa no ponto `i`. */
export const pousaEm = (g: Grupo, i: number) => g.em + i * PASSO + VOO;

/** Onde as bolinhas soltas ficam: o vão entre a saída e os pontos. */
export const vao = (alvos: Ponto[], de: Ponto, r: number, W: number, H: number) => {
  const xs = alvos.length ? alvos.map(a => a.x) : [W * 0.3, W * 0.7];
  const ys = alvos.length ? Math.min(...alvos.map(a => a.y)) : H * 0.62;
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const alto = Math.max(r, ys - r * 2.8 - de.y);
  return { x, y: de.y + alto / 2, l: Math.max(r * 5, (Math.max(...xs) - Math.min(...xs)) / 2 + r * 0.6), a: alto / 2, baixo: alto < r * 5 };
};

/** Todas as bolinhas no segundo `t`. `alvos` já em px do quadro. Quem chega por último toma o ponto de quem estava nele. */
export const bolas = (grupos: Grupo[], alvos: Ponto[], de: (g: Grupo) => Ponto, r: number, W: number, H: number, t: number): Bola[] => {
  const lista = naOrdem(grupos);
  const todas: Bola[] = [];
  lista.forEach((g, gi) => {
    const o = de(g);
    const v = vao(alvos, o, r, W, H);
    const total = quantasTem(g, alvos.length);
    const pousam = g.encaixa ? Math.min(total, alvos.length) : 0;
    const depois = lista.slice(gi + 1);
    for (let i = 0; i < total; i++) {
      const sai = g.em + i * PASSO;
      if (t < sai) continue;
      const u = t - sai;
      const nasce = freia(u / 0.3);
      const treme = { x: Math.sin(t * 1.7 + i * 2.1 + gi) * r * 0.28, y: Math.cos(t * 1.4 + i * 1.3 + gi) * r * 0.28 };
      const s = acaso(i + gi * 17);
      if (i < pousam) {
        const alvo = alvos[i]!;
        const p = aperta(u / VOO);
        // sobe um pouco, passa por um lado e cai no ponto
        const meio = { x: (o.x + alvo.x) / 2 + (s - 0.5) * r * 5, y: o.y + (alvo.y - o.y) * 0.3 };
        const e = suave(p);
        const vem = { x: (1 - e) ** 2 * o.x + 2 * e * (1 - e) * meio.x + e * e * alvo.x, y: (1 - e) ** 2 * o.y + 2 * e * (1 - e) * meio.y + e * e * alvo.y };
        const b = u - VOO;
        const pulo = b > 0 && b < 0.45 ? -Math.sin((b / 0.45) * Math.PI) * r * 0.45 * (1 - b / 0.45) : 0;
        const toma = depois.find(d => d.encaixa && i < Math.min(quantasTem(d, alvos.length), alvos.length));
        const fora = toma ? t - (pousaEm(toma, i) - 0.08) : -1;
        if (fora >= EXPULSA) continue;
        const f = fora > 0 ? freia(fora / EXPULSA) : 0;
        const lado = i % 2 ? 1 : -1;
        todas.push({ g: gi, i, x: vem.x + lado * f * r * 3.4, y: vem.y + pulo - f * r * 4.2, r: r * nasce, giro: (1 - e) * (s - 0.5) * 70 + lado * f * 160, ve: 1 - suave((fora / EXPULSA - 0.45) / 0.55), pousada: p >= 1 && f === 0 });
        continue;
      }
      // as soltas: uma roda em volta do nome, no vão, cada uma no seu passo
      const n = i - pousam;
      const ang = (n / Math.max(1, total - pousam)) * Math.PI * 2 + s * 0.7 + gi * 0.6 + t * 0.16;
      const e = freia(u / 1.1);
      const prox = depois[0];
      const velha = prox ? suave((t - prox.em) / 0.9) : 0;
      // num vão baixo não há roda: elas ficam dos dois lados do nome, em zigue-zague, sem uma cobrir a outra
      const porLado = Math.ceil((total - pousam) / 2);
      const k = Math.floor(n / 2);
      const roda = v.baixo ? { x: (n % 2 ? 1 : -1) * (k % 2 ? 1 : 0.6), y: porLado > 1 ? (k / (porLado - 1)) * 2 - 1 : 0 } : { x: Math.cos(ang), y: Math.sin(ang) };
      const abre = (v.baixo ? 1 : 0.82 + 0.3 * acaso(i + 40)) + velha * 0.8;
      todas.push({ g: gi, i, x: o.x + (v.x + roda.x * v.l * abre - o.x) * e + treme.x, y: o.y + (v.y + roda.y * v.a * Math.min(1, abre) - o.y) * e + treme.y, r: r * (0.62 + 0.3 * s) * nasce, giro: Math.sin(t * 1.1 + i) * 14, ve: 1 - velha, pousada: false });
    }
  });
  return todas.filter(b => b.ve > 0.01 && b.r > 0.5);
};

/** Quem está em cada ponto no segundo `t`, e há quanto tempo. */
export const noPonto = (grupos: Grupo[], alvos: number, i: number, t: number): { g: number; ha: number } | null => {
  let quem: { g: number; ha: number } | null = null;
  naOrdem(grupos).forEach((g, gi) => {
    if (g.encaixa && i < Math.min(quantasTem(g, alvos), alvos) && t >= pousaEm(g, i)) quem = { g: gi, ha: t - pousaEm(g, i) };
  });
  return quem;
};
