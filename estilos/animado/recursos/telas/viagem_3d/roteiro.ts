/* O ROTEIRO DA VIAGEM: a lista de cenas vira poses e tempos. Nada daqui desenha; tudo é conta do segundo, sem memória. Um
   jeito novo é uma linha em `MINIMO`, uma pose (se usa o celular) e um caso em `cena.ts`. Tempos em segundos do cartão;
   medidas em px de um quadro cujo lado menor tem 540. */

export type Jeito = "ficha" | "chove" | "cresce" | "lista" | "encosta" | "viaja" | "assina";
export type ItemDaViagem = { texto?: string; valor?: string; icone?: string; lat?: number; lon?: number };
export type CenaDaViagem = {
  em: number;
  jeito: Jeito;
  /** o título, e o fim dele nas cores da marca */ palavra?: string; destaque?: string;
  /** a linha pequena */ linha?: string;
  /** na tela do celular: o nome do número, o número e a pílula */ rotulo?: string; numero?: string; selo?: string;
  /** o recado: na ilha do celular, ou na etiqueta de quem chegou */ aviso?: string;
  /** o que está escrito no cartão */ cartao?: string; chip?: boolean;
  itens?: ItemDaViagem[];
};
/** O menor tempo de cada cena, em segundos. A de abrir com `chove` ganha a entrada da ficha. */
export const MINIMO: Record<Jeito, number> = { ficha: 1.6, chove: 2.4, cresce: 2.6, lista: 2, encosta: 2.9, viaja: 2.2, assina: 2 };
/** Daqui em diante a cena já acabou de se mexer. */
export const MAXIMO: Record<Jeito, number> = { ficha: 4, chove: 5, cresce: 5, lista: 5, encosta: 5.5, viaja: 6, assina: 5 };
export const ENTRADA = 1.05;
export const noCelular = (j?: Jeito) => j === "chove" || j === "cresce" || j === "lista" || j === "encosta";

export const erros = (cenas: CenaDaViagem[], ate: number): string[] => {
  if (!cenas.length) return ["escreva `cenas`: [{ em, jeito, palavra, destaque, linha, … }]"];
  if (cenas.length > 10) return [`são ${cenas.length} cenas, e cabem 10`];
  const l: string[] = [];
  cenas.forEach((c, i) => {
    const nome = `cena ${i + 1} (${c.jeito})`, itens = c.itens ?? [];
    if (!Object.hasOwn(MINIMO, c.jeito)) return void l.push(`cena ${i + 1}: o jeito "${c.jeito}" não existe. Há: ${Object.keys(MINIMO).join(", ")}`);
    if (!Number.isFinite(c.em)) return void l.push(`${nome}: diga o segundo dela em \`em\``);
    const tem = (cenas[i + 1]?.em ?? ate) - c.em, pede = MINIMO[c.jeito] + (abreComFicha(cenas, i) ? ENTRADA : 0) + (c.jeito === "viaja" ? 0.8 * Math.max(0, itens.length - 2) : c.jeito === "encosta" ? 0.3 * Math.max(0, itens.length - 2) : 0);
    if (tem < pede - 0.011) l.push(`${nome}: tem ${tem.toFixed(1)} s e precisa de ${pede.toFixed(1)}. Afaste a seguinte`);
    if (cenas[i + 1] && c.jeito === cenas[i + 1]!.jeito) l.push(`cenas ${i + 1} e ${i + 2}: as duas são \`${c.jeito}\`. Junte ou troque uma`);
    if (c.jeito === "viaja") {
      if (itens.length < 1 || itens.length > 5) l.push(`${nome}: de 1 a 5 lugares em \`itens\` ({ texto, lat, lon })`);
      itens.forEach((x, j) => { if (!(Number.isFinite(x.lat) && Number.isFinite(x.lon) && Math.abs(x.lat!) <= 90 && Math.abs(x.lon!) <= 180)) l.push(`${nome}, lugar ${j + 1}: diga \`lat\` e \`lon\` em graus (São Paulo: -23.55, -46.63)`); });
    }
    if (c.jeito === "cresce") {
      if (itens.length < 2 || itens.length > 6) l.push(`${nome}: de 2 a 6 colunas em \`itens\` ({ texto, valor })`);
      else if (!itens.some(x => valorDe(x.valor) > 0) || itens.some(x => !/\d/.test(x.valor ?? "") || valorDe(x.valor) < 0)) l.push(`${nome}: cada coluna precisa do número dela em \`valor\``);
    }
    if ((c.jeito === "lista" || c.jeito === "encosta") && (itens.length < 1 || itens.length > 5)) l.push(`${nome}: de 1 a 5 linhas em \`itens\` ({ icone, texto, valor })`);
    if (c.jeito === "assina" && !c.palavra) l.push(`${nome}: diga o nome em \`palavra\``);
    if (c.jeito === "assina" && i < cenas.length - 1) l.push(`${nome}: ela é a última`);
    if ((c.palavra ?? "").length + (c.destaque ?? "").length > 34) l.push(`${nome}: \`palavra\` e \`destaque\` juntos passam de 34 letras`);
    if (c.numero && !/\d/.test(c.numero)) l.push(`${nome}: \`numero\` não tem número`);
  });
  if (Math.abs(cenas[0]!.em) > 0.011) l.push("a primeira cena começa no segundo 0 do cartão");
  return l;
};
/** A ficha entra pela ilha do celular: só quando o celular ainda não está em cena. */
export const abreComFicha = (cenas: CenaDaViagem[], i: number) => cenas[i]!.jeito === "chove" && !noCelular(cenas[i - 1]?.jeito);

/** "R$ 1.200,50 mil" em antes, valor, casas e depois. */
export const lerNumero = (t: string) => {
  const m = t.match(/\d[\d.]*(?:,\d+)?/);
  if (!m) return { antes: t, valor: 0, casas: 0, depois: "" };
  const so = m[0].replace(/\.$/, ""), i = m.index!;
  return { antes: t.slice(0, i), valor: Number(so.replace(/\./g, "").replace(",", ".")), casas: so.split(",")[1]?.length ?? 0, depois: t.slice(i + so.length) };
};
export const valorDe = (t?: string) => (t && /\d/.test(t) ? lerNumero(t).valor * (/^\s*[-−]/.test(t) ? -1 : 1) : 0);
export const escreveNumero = (v: number, casas: number) => { const [a, b] = v.toFixed(casas).split("."); return a!.replace(/\B(?=(\d{3})+$)/g, ".") + (b ? `,${b}` : ""); };

export const prende = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (x: number) => { x = prende(x); return x * x * (3 - 2 * x); };
export const sai = (x: number, p = 3) => 1 - Math.pow(1 - prende(x), p);
export const vai = (x: number, p = 3) => { x = prende(x); return x < 0.5 ? Math.pow(2 * x, p) / 2 : 1 - Math.pow(2 - 2 * x, p) / 2; };
/** Uma curva que passa por todos os pontos [segundo, v1, v2…] sem passar do ponto. */
export const curva = (K: number[][]) => {
  const n = K.length, m = K[0]!.length - 1;
  const T = K.map((_, i) => Array.from({ length: m }, (_, j) => {
    if (!i || i === n - 1) return 0;
    const a = (K[i]![j + 1]! - K[i - 1]![j + 1]!) / (K[i]![0]! - K[i - 1]![0]!), b = (K[i + 1]![j + 1]! - K[i]![j + 1]!) / (K[i + 1]![0]! - K[i]![0]!);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }));
  return (f: number) => {
    if (f <= K[0]![0]!) return K[0]!.slice(1);
    if (f >= K[n - 1]![0]!) return K[n - 1]!.slice(1);
    let i = 0; while (K[i + 1]![0]! < f) i++;
    const h = K[i + 1]![0]! - K[i]![0]!, u = (f - K[i]![0]!) / h, u2 = u * u, u3 = u2 * u;
    return T[i]!.map((d, j) => (2 * u3 - 3 * u2 + 1) * K[i]![j + 1]! + (u3 - 2 * u2 + u) * h * d + (3 * u2 - 2 * u3) * K[i + 1]![j + 1]! + (u3 - u2) * h * T[i + 1]![j]!);
  };
};

/* ---- o celular: [rx, ry, rz, x, y, ln(px por largura da tela)] ---- */
type Pose = number[];
type Nome = "perto" | "frente" | "deita" | "lado";
const DEITADO: Record<Nome, Pose> = { perto: [-0.62, -0.266, -0.02, 512, 640, 6.285], frente: [-0.055, -0.225, 0, 690, 270, 5.3], deita: [-0.632, 0.52, 0.67, 680, 292, 5.27], lado: [-0.03, -0.45, 0.028, 709, 270, 5.372] };
const EM_PE: Record<Nome, Pose> = { perto: [-0.62, -0.266, -0.02, 300, 960, 6.24], frente: [-0.055, -0.225, 0, 270, 650, 5.53], deita: [-0.632, 0.52, 0.67, 270, 650, 5.5], lado: [-0.03, -0.42, 0.028, 296, 650, 5.5] };
const POSE: Partial<Record<Jeito, Nome>> = { chove: "frente", cresce: "deita", lista: "frente", encosta: "lado" };
export type Trecho = { de: number; ate: number; pose: (t: number) => Pose };
/** O caminho do celular: um trecho por vez em que ele está em cena. */
export const celularDe = (cenas: CenaDaViagem[], ate: number, emPe: boolean): Trecho[] => {
  const P = emPe ? EM_PE : DEITADO, H = emPe ? 960 : 540, sai: Trecho[] = [];
  const mais = (p: Pose, d: Pose) => p.map((v, i) => v + (d[i] ?? 0));
  for (let i = 0; i < cenas.length; i++) {
    if (!noCelular(cenas[i]!.jeito)) continue;
    const K: number[][] = [], s0 = cenas[i]!.em;
    let ultima: Pose = [];
    for (let j = i; ; j++) {
      const c = cenas[j]!, s = c.em, alvo = P[POSE[c.jeito]!], fim = cenas[j + 1]?.em ?? ate;
      if (j === i) {
        if (abreComFicha(cenas, i)) {
          if (i) K.push([s - 0.4, ...mais(P.perto, [0.2, 0, 0, 0, H * 0.9])], [s + 0.12, ...mais(P.perto, [0, 0, 0, 0, 14])]); else K.push([s, ...P.perto]);
          // a câmera recua logo que a ficha some, depressa no começo e assentando devagar
          const a = s + ENTRADA, m = (q: number) => P.perto.map((v, k) => v + (alvo[k]! - v) * q);
          K.push([a - 0.35, ...mais(P.perto, [0.02, 0, -0.01, 4, 14, 0.01])], [a - 0.02, ...m(0.1)], [a + 0.2, ...m(0.55)], [a + 0.45, ...m(0.88)], [a + 1.05, ...alvo]);
        } else if (i) {
          // vem de lado, de costas, e vira para a frente
          for (const [q, ry, x] of [[-0.42, 3.35, 520], [-0.3, 3, 372], [-0.2, 2.6, 245], [-0.1, 1.95, 150], [0, 1.2, 82], [0.12, 0.55, 34], [0.28, 0.14, 7]] as const) K.push([s + q, ...mais(alvo, [0.08 * (ry / 3.35), ry, 0.02, x])]);
          K.push([s + 0.6, ...alvo]);
        } else K.push([s - 0.35, ...mais(alvo, [0.05, 1.7, 0.06, 70, 26, -0.1])], [s + 0.15, ...mais(alvo, [0.02, 0.55, 0.02, 22, 8, -0.03])], [s + 0.75, ...alvo]);
      } else K.push([s - 0.25, ...ultima], [s + 0.08, ...ultima.map((v, k) => v + (alvo[k]! - v) * 0.42)], [s + 0.36, ...ultima.map((v, k) => v + (alvo[k]! - v) * 0.86)], [s + 0.85, ...alvo]);
      // parado ele nunca fica: a câmera chega um tantinho mais perto, dando a volta
      ultima = mais(alvo, [0.005, c.jeito === "cresce" ? -0.13 : 0.1, 0, 0, c.jeito === "cresce" ? 8 : 0, 0.05]);
      const segue = noCelular(cenas[j + 1]?.jeito), corta = cenas[j + 1] && !segue ? fim - 0.3 : segue ? fim - 0.25 : ate + 0.6;
      if (!segue) K.push([Math.max(corta, K.at(-1)![0]! + 0.05), ...ultima]);
      if (cenas[j + 1] && !segue) {
        // cai, e o que vem depois já está no lugar
        const e = K.at(-1)![0]!;
        for (const [q, y, rx] of [[0.1, 0.05, 0.01], [0.2, 0.2, 0.05], [0.31, 0.52, 0.14], [0.46, 1.25, 0.3]] as const) K.push([e + q, ...mais(ultima, [c.jeito === "cresce" ? 0 : rx, 0, -rx * 0.5, 0, y * H])]);
      }
      if (!segue) { sai.push({ de: i ? s0 - 0.42 : -1, ate: cenas[j + 1] ? K.at(-1)![0]! : 1e9, pose: curva(ordena(K)) }); i = j; break; }
    }
  }
  return sai;
};
/** Um ponto que cairia antes do anterior sai: quem chegou primeiro manda. */
const ordena = (K: number[][]) => K.filter((k, i) => !i || K.slice(0, i).every(a => a[0]! < k[0]! - 1e-3));

/* ---- as fichas que caem no pote: discos batendo uns nos outros, contados uma vez, com o mesmo acaso sempre ---- */
export const acaso = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export type Lugar = { x: number; y: number; g: number };
export const POTE = { E: 17.5, D: 376.5, C: 554.5, R: 25.9 };
/** Quantas fichas caem: as do número, quando ele é uma conta de 1 a `cheio` ("12", "12 medalhas"); senão (dinheiro, 1.200) o pote cheio. */
export const fichasDe = (numero: string | undefined, cheio: number) => { const n = numero ? lerNumero(numero) : null; return n && !n.antes.trim() && !n.casas && n.valor >= 1 && n.valor <= cheio ? n.valor : cheio; };
/** `chao` = onde fica o fundo do pote, em pontos da tela do celular. Poucas fichas caem mais espaçadas: a chuva dura o mesmo que a conta do número. Devolve onde a ficha `i` está `f` quadros (de 60) depois da
    primeira cair (null = ainda não caiu). */
export const chuva = (N: number, chao = POTE.C) => {
  const { E, D, R } = POTE, por = 4, h = 1 / 60 / por, passo = Math.min(4.5, 61.5 / N), nasce = (i: number) => i * passo;
  const p = Array.from({ length: N }, (_, i) => ({ x: 197 + (i % 2 ? 27 : -29) + 8 * (acaso(i) - 0.5), y: 2, px: 0, py: 0, g: acaso(i + 50) * 6.28, w: 0, vivo: false }));
  const fita: Lugar[][] = [];
  for (let f = -2; f <= N * passo + 60; f++) {
    for (let k = 0; k < por; k++) {
      const t = f + k / por;
      p.forEach((a, i) => {
        if (!a.vivo) { if (t < nasce(i)) return; a.vivo = true; a.px = a.x - (i % 2 ? 1 : -1) * (20 + 190 * acaso(i + 7)) * h; a.py = a.y - 1130 * h; return; }
        const vx = (a.x - a.px) * 0.9985, vy = (a.y - a.py) * 0.9985; a.px = a.x; a.py = a.y; a.x += vx; a.y += vy + 2100 * h * h;
      });
      for (let r = 0; r < 14; r++) {
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
          const a = p[i]!, b = p[j]!; if (!a.vivo || !b.vivo) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-3; if (d >= 2 * R || (a.y < 70 && b.y < 70)) continue;
          const e = (2 * R - d) * 0.46, nx = dx / d, ny = dy / d; a.x -= nx * e; a.y -= ny * e; b.x += nx * e; b.y += ny * e;
          const at = (b.x - b.px - (a.x - a.px)) * -ny + (b.y - b.py - (a.y - a.py)) * nx, q = at * 0.004; a.x += -ny * q; a.y += nx * q; b.x -= -ny * q; b.y -= nx * q; a.w += at * 0.0006; b.w += at * 0.0006;
        }
        for (const a of p) { if (!a.vivo) continue; a.x = prende(a.x, E + R, D - R); if (a.y > chao - R) { a.y = chao - R; a.px += (a.x - a.px) * 0.05; a.w = (a.x - a.px) / R; } }
      }
      for (const a of p) { if (a.vivo && a.y - a.py > 5.5 / por) a.g += 0.16; a.g += a.w * 0.6; a.w *= 0.9; const v = Math.hypot(a.x - a.px, a.y - a.py), m = 1700 * h; if (v > m) { a.px = a.x - ((a.x - a.px) * m) / v; a.py = a.y - ((a.y - a.py) * m) / v; } }
    }
    fita.push(p.map(a => (a.vivo ? { x: a.x, y: a.y, g: a.g } : { x: 0, y: -999, g: 0 })));
  }
  return (i: number, f: number): Lugar | null => {
    const n = prende(f + 2, 0, fita.length - 1), a = Math.floor(n), q = n - a, A = fita[a]![i]!, B = fita[Math.min(fita.length - 1, a + 1)]![i]!;
    return A.y < -900 ? null : { x: A.x + (B.x - A.x) * q, y: A.y + (B.y - A.y) * q, g: A.g + (B.g - A.g) * q };
  };
};
/** Quantas fichas cada coluna tem no fim: a maior enche, as outras na proporção; a que vale algo tem ao menos uma. */
export const colunasDe = (itens: ItemDaViagem[], cheia = 18) => { const v = itens.map(x => valorDe(x.valor)), m = Math.max(...v, 1e-9); return v.map(x => (x > 0 ? Math.max(1, Math.round((x / m) * cheia)) : 0)); };
/** As `n` primeiras fichas, repartidas pelas colunas sem passar do fim de nenhuma. */
export const reparte = (n: number, fim: number[]) => { const total = fim.reduce((a, b) => a + b, 0), q = Math.min(n, total), r = fim.map(v => Math.floor((v * q) / total)); for (let k = 0; r.reduce((a, b) => a + b, 0) < q; k = (k + 1) % fim.length) if (r[k]! < fim[k]!) r[k]!++; return r; };

/* ---- os lugares do globo ---- */
/** Quando a ficha sai e chega de cada lugar. */
export const paradasDe = (n: number, em: number, fim: number, ultima: boolean) => {
  const sai0 = em + 0.42, fica = ultima ? 0.9 : 1.05, perna = n > 1 ? prende((fim - fica - sai0) / (n - 1), 0.62, 1.7) : 0;
  return Array.from({ length: n }, (_, i) => ({ chega: i ? sai0 + perna * i - 0.08 : em + 0.22, sai: sai0 + perna * i }));
};
/** Quando o cartão encosta em cada linha. */
export const toquesDe = (n: number, em: number, fim: number) => { const a = em + 1.02, b = Math.max(a, Math.min(fim - 1.05, a + 0.42 * (n - 1))); return Array.from({ length: n }, (_, i) => (n > 1 ? a + ((b - a) * i) / (n - 1) : a)); };
