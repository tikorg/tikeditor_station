/* A conta do PONTO: das palavras do pedido e dos segundos de cada cena ao `Filme` que o motor (`motor.ts`) pinta. Nada aqui
   desenha: as letras são medidas por uma `Regra`, e o caminho do ponto sai do lugar das letras, em qualquer quadro. O filme
   é a lista `cenas`, na ordem de quem escreve: cada `jeito` é uma função que põe as peças dela e leva o ponto, e qualquer uma
   emenda em qualquer outra. Dentro, o tempo é em quadros (30 por segundo) contados do começo do cartão. */

export type Passo = {
  /** quando pousa */ em: number;
  /** quanto leva a viagem até aqui */ dura?: number;
  x: number; y: number; r?: number;
  /** "quica" (bola: anda macio e sobe numa parábola), "risca" (dispara e freia) ou "reta" */ jeito?: "quica" | "risca" | "reta" | "arco" | "cai" | "freia" | "macio";
  /** quanto a viagem passa por cima da reta (px) */ alto?: number;
  /** a força do anel do pouso; 0 não tem */ anel?: number;
  /** quanto amassa ao pousar */ amassa?: number;
  /** o ponto sai borrado, e não em cápsula */ borra?: boolean;
  /** passa por trás das letras */ atras?: boolean;
  /** anda por estes lugares, e não em linha reta */ por?: [number, number][];
  /** corta a cápsula: muda de lugar sem rastro */ corta?: boolean;
};
export type Palavra = {
  tipo: "palavra"; texto: string; x: number; y: number; corpo: number; peso?: number; familia?: string; cor?: string; claraEm?: number;
  em: number; entra?: "sobe" | "lado" | "corte"; passo?: number; sai?: number; saida?: "sobe" | "some" | "desce"; passoSai?: number; duraSai?: number; de?: number;
  /** a letra (índice) que nasce sem pingo: [de, até] são os trechos em que o ponto laranja é o pingo */
  pingo?: { i: number; fora: [number, number][] }[];
  /** a letra (índice) que dá o lugar ao ponto, nos trechos em que ele está nela */ oco?: { i: number; fora: [number, number][] }[];
  /** letras com entrada própria */ letras?: Record<number, { em?: number; entra?: "sobe" | "lado" }>;
  fatias?: { em: number; x: number; dy: number[]; dx?: number[] }[]; juntaEm?: number;
  /** a linha de base de cada letra segue a curva */ sobeNa?: { em: number; passo: number; base: number[] };
  /** a palavra cresce e volta, em volta do meio dela */ respira?: Tempo<{ z: number }>;
  /** letra pintada do ponto */ pinta?: { i: number; em: number };
};
export type Tempo<T> = ({ em: number } & T)[];
export type Regua = { tipo: "regua"; em: number; ate: number; x: number; l: number; y: number; tinta?: string; cortes: { em: number; x: number }[]; /** a faixa do som entra e a câmera mergulha nela; sem elas a régua só se apaga */ som?: number; mergulha?: number; foco: [number, number] };
export type Medidor = { tipo: "medidor"; em: number; ate: number; x: number; y: number; passo: number; colunas: number; fileiras: number; niveis: { em: number; v: number[] }[]; suga: number; alvo: [number, number] };
export type Face = { familia: string; peso: number; altos: number[]; largo: number };
export type Bloco = {
  tipo: "bloco"; /** letras claras, num chão escuro */ claro?: boolean; em: number; ate: number; linhas: string[]; faces: Record<string, Face>; /** o meio de cada linha, a partir do centro do bloco */ meios: number[];
  de: { em: number; palavra: string; familia: string; peso: number; corpo: number; x: number; y: number; passo: number; desce: number; dura: number };
  /** trocas de letra: que linhas, para que face, o eixo do giro e o passo entre letras */
  trocas: { em: number; linhas: number[]; face: string; eixo: "x" | "y"; passo?: number; dura?: number; /** quanto cada linha espera a de cima */ desce?: number }[];
  pose: Tempo<{ x: number; y: number; z: number; ry: number; rx?: number }>;
  estica?: { linha: number; letra: number; quadros: [number, number][] };
  selecao?: { em: number; ate: number; a: [number, number]; dura: number }; sublinha?: { em: number; ate: number; x: number; y: number };
};
export type Curva = { tipo: "curva"; tinta?: string; em: number; ate: number; x: number; y: number; l: number; a: number; n: number; potencia: number; pontos: number[]; rotulo?: string; /** a curva se deita nesta linha antes de sumir: [de, até, y] */ vira?: [number, number, number] };
export type Chave = { tipo: "chave"; em: number; ate: number; x: number; y: number; l: number; a: number; escurece: number; some: number };
export type Reticula = { tipo: "reticula"; em: number; ate: number; roda: number; fecha: number; x: number; y: number; ondas: { em: number; cor: string; /** por quantos quadros tinge o quadro inteiro */ inteira?: number }[] };
/** um traço que o ponto desenha: cada trecho cresce junto com a viagem que termina em `em` */
export type Traco = { tipo: "traco"; cor: string; grosso: number; trechos: { em: number; dura: number; pontos: [number, number][] }[]; ate: number };
/** um disco parado: a marca que o ponto deixa onde pousou */
export type Disco = { tipo: "disco"; x: number; y: number; r: number; em: number; ate: number };
/** um número que conta de zero até ele */
export type Numero = { tipo: "numero"; antes: string; valor: number; casas: number; depois: string; x: number; y: number; corpo: number; cor: string; em: number; dura: number; ate: number };
export type Peca = Palavra | Regua | Medidor | Bloco | Curva | Chave | Reticula | Traco | Disco | Numero;
export type Chao = "claro" | "escuro" | "marca";
export type Filme = {
  W: number; H: number; dura: number; cor: string; papel: string; tinta: string; noite: string; familia: string;
  passos: Passo[]; pecas: Peca[]; /** `abre`: em quantos quadros o chão novo cresce, a partir do ponto; 0 é um corte */ fundo: { em: number; chao: Chao; abre?: number }[]; camera: Tempo<{ z: number; x?: number; y?: number; corta?: boolean }>;
  /** pulsos do ponto parado, na batida */ pulsos?: { em: number; forca: number; anel?: number }[];
  /** trechos com movimento borrado: de, até e quanto o obturador fica aberto (0.62) */ borrao: [number, number, number?][];
  /** a linha que o ponto puxa atrás dele */ fios?: { em: number; ate: number; topo?: number; y: number; dura: number; recolhe?: number }[];
  aneis?: { em: number; x: number; y: number; de: number; ate: number; dura: number; grosso: number; opaca: number }[];
};

// ---------- as medidas ----------
/** Mede letras, em partes do corpo (corpo 1). No filme é o canvas; no teste, uma conta. */
export type Regra = {
  largura: (texto: string, familia: string, peso: number) => number;
  /** as beiras da tinta: esquerda e direita a partir de onde a letra começa, o topo e o pé a partir da linha */
  caixa: (ch: string, familia: string, peso: number) => { e: number; d: number; t: number; b: number };
};
type Medida = { xs: number[]; largo: number };
const guarda = new WeakMap<Regra, { l: Map<string, Medida>; c: Map<string, ReturnType<Regra["caixa"]>> }>();
const daRegra = (r: Regra) => { let g = guarda.get(r); if (!g) { g = { l: new Map(), c: new Map() }; guarda.set(r, g); } return g; };
/** Onde começa cada letra, com o ajuste entre pares da própria fonte. */
export const larguraEm = (r: Regra, texto: string, familia: string, peso: number): Medida => {
  const { l } = daRegra(r), id = `${familia}|${peso}|${texto}`;
  let m = l.get(id);
  if (!m) { const letras = [...texto]; m = { xs: letras.map((ch, i) => r.largura(letras.slice(0, i + 1).join(""), familia, peso) - r.largura(ch, familia, peso)), largo: r.largura(texto, familia, peso) }; l.set(id, m); }
  return m;
};
export const caixaEm = (r: Regra, ch: string, familia: string, peso: number) => {
  const { c } = daRegra(r), id = `${familia}|${peso}|${ch}`;
  let m = c.get(id);
  if (!m) { m = r.caixa(ch, familia, peso); c.set(id, m); }
  return m;
};
export type Lugar = { cx: number; cy: number; l: number; a: number; ox: number; oy: number };
/** Uma linha do bloco: as letras esticadas até encher a largura da face. */
export const lugaresDaLinha = (r: Regra, txt: string, face: Face, linha: number, meio: number): Lugar[] => {
  const letras = [...txt], m = larguraEm(r, txt, face.familia, face.peso), cs = letras.map(ch => caixaEm(r, ch, face.familia, face.peso));
  const e0 = m.xs[0]! + cs[0]!.e, d1 = m.xs[letras.length - 1]! + cs[letras.length - 1]!.d, kx = face.largo / (d1 - e0), alto = caixaEm(r, "H", face.familia, face.peso).t, ky = face.altos[linha]! / alto;
  return cs.map((q, i) => { const e = (m.xs[i]! + q.e - e0) * kx - face.largo / 2, d = (m.xs[i]! + q.d - e0) * kx - face.largo / 2; return { cx: (e + d) / 2, cy: meio, l: kx, a: ky, ox: -(q.e + q.d) / 2, oy: alto / 2 }; });
};
const FOCO = 4000;
/** Do bloco para o quadro. `ry` e `rx` em radianos. */
export const projecao = (pose: { x: number; y: number; z: number; ry: number; rx: number }) => (x: number, y: number, z: number) => {
  const x1 = x * Math.cos(pose.ry) + z * Math.sin(pose.ry), z1 = z * Math.cos(pose.ry) - x * Math.sin(pose.ry);
  const y1 = y * Math.cos(pose.rx) - z1 * Math.sin(pose.rx), z2 = y * Math.sin(pose.rx) + z1 * Math.cos(pose.rx), k = (pose.z * FOCO) / (FOCO + z2);
  return [pose.x + x1 * k, pose.y + y1 * k] as const;
};
// ---------- o que o pedido diz ----------
export type Jeito = "quica" | "troca" | "corta" | "som" | "volume" | "sobe" | "chave" | "cores" | "desenha" | "conta" | "lista" | "caminho" | "assina";
export type Item = { em: number; texto?: string; cor?: string };
export type CenaDoPedido = {
  em: number; jeito: Jeito; texto?: string; /** a linha pequena */ linha?: string; itens?: Item[]; chao?: Chao;
  /** "desenha": o nome de um ícone da biblioteca, ou o `d` de um traço SVG */ desenho?: string;
  /** "conta": "1.200", "98%", "R$ 40 mil" */ numero?: string; /** "volume": a palavra em 1 a 3 linhas */ partes?: string[];
  /** "corta": a linha do tempo de um editor de vídeo embaixo da palavra, só quando o assunto é vídeo */ regua?: boolean;
};
export type Dados = { cenas?: CenaDoPedido[]; /** segundos de uma batida da música */ batida?: number; /** o fim emenda no começo */ volta?: boolean };
export type Tintas = { cor: string; papel: string; tinta: string; noite: string };
export type Familias = { texto: string; faces: { familia: string; peso: number }[] };
export type Icones = Record<string, Record<string, unknown>[]>;
export type Cena = CenaDoPedido & { i: number; de: number; ate: number; chao: Chao; antes?: Jeito; depois?: Jeito };

const tem = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** O chão em que cada jeito termina; os outros deixam o que acharam. */
const DEIXA: Partial<Record<Jeito, Chao>> = { som: "claro", chave: "escuro", cores: "claro" };
/** As cenas em ordem, cada uma até a seguinte (em segundos), com o chão dela. */
export const cenas = (d: Dados, ate: number): Cena[] => {
  const l = (d.cenas ?? []).filter(c => c && tem(c.em)).sort((a, b) => a.em - b.em);
  let chao: Chao = "claro";
  return l.map((c, i) => {
    const meu: Chao = c.jeito === "som" || c.jeito === "cores" ? "escuro" : c.jeito === "chave" ? "claro" : (c.chao ?? chao);
    chao = DEIXA[c.jeito] ?? meu;
    return { ...c, i, de: i ? c.em : 0, ate: l[i + 1]?.em ?? ate, chao: meu, ...(i ? { antes: l[i - 1]!.jeito } : {}), ...(l[i + 1] ? { depois: l[i + 1]!.jeito } : {}) };
  });
};

const palavras = (t?: string) => (t ?? "").split(" ").filter(Boolean).length;
/** Quanto cada jeito pede, no mínimo: batidas inteiras do começo dela até a seguinte. */
export const MINIMO: Record<Jeito, (c: CenaDoPedido) => number> = {
  quica: c => (c.linha ? 5.5 + palavras(c.linha) / 2 : 4), troca: c => Math.max(2, c.itens?.length ?? 1), corta: () => 7, som: () => 4, volume: () => 6, sobe: () => 7.5, chave: () => 3,
  cores: c => 1.5 + (c.itens?.length ?? 1), desenha: () => 6, conta: () => 6, lista: c => 1.5 + (c.itens?.length ?? 1), caminho: c => 1.5 + (c.itens?.length ?? 1), assina: c => 4 + (c.itens?.length ?? 0),
};
/** [mínimo, máximo] de itens, e se cada um tem texto */
const ITENS: Partial<Record<Jeito, [number, number, boolean]>> = { troca: [1, 6, true], volume: [1, 10, false], cores: [2, 5, false], lista: [2, 6, true], caminho: [2, 5, true], assina: [0, 2, true] };
const PEDE: Partial<Record<Jeito, "texto" | "desenho" | "numero">> = { quica: "texto", corta: "texto", volume: "texto", sobe: "texto", assina: "texto", desenha: "desenho", conta: "numero" };
/** O que quebraria o filme, dito com a cena e o campo a mudar. */
export const erros = (d: Dados, ate: number, icones: Icones = {}): string[] => {
  const l: string[] = [], c = cenas(d, ate), B = d.batida ?? 0.5;
  if (!c.length) return ["`cenas` está vazia: uma cena por ideia, [{ em, jeito, texto }]"];
  if (!(B >= 0.35 && B <= 0.75)) return [`\`batida\` ${B}: os segundos entre dois tempos da música, de 0.35 (171 por minuto) a 0.75 (80)`];
  for (const x of c) {
    const nome = `cena ${x.i + 1} (${x.jeito})`, pede = MINIMO[x.jeito]?.(x);
    if (pede === undefined) { l.push(`cena ${x.i + 1}: jeito "${x.jeito}" não existe (${Object.keys(MINIMO).join(", ")})`); continue; }
    const dura = x.ate - x.de, falta = PEDE[x.jeito], q = ITENS[x.jeito], itens = x.itens ?? [];
    if (dura < pede * B - 0.02) l.push(`${nome} tem ${dura.toFixed(2)} s e precisa de ${(pede * B).toFixed(2)} (${pede} batidas)`);
    if (x.jeito === "som" && dura > 4 * B + 0.1) l.push(`${nome} dura 4 batidas (${(4 * B).toFixed(2)} s): a cena seguinte começa em ${(x.de + 4 * B).toFixed(2)}`);
    if (falta && !x[falta]) l.push(`${nome}: falta \`${falta}\``);
    if (q && (itens.length < q[0] || itens.length > q[1])) l.push(`${nome}: de ${q[0]} a ${q[1]} \`itens\``);
    itens.forEach((it, i) => {
      const onde = `${nome}, item ${i + 1}`;
      if (!tem(it.em)) l.push(`${onde}: falta o \`em\``);
      else if (it.em < x.de - 0.01 || it.em > x.ate - 0.2) l.push(`${onde}: ${it.em} fica fora da cena (${x.de} a ${x.ate})`);
      else if (i && it.em - itens[i - 1]!.em < B * (x.jeito === "volume" ? 0.45 : 0.9)) l.push(`${onde}: perto demais do anterior`);
      if (q?.[2] && !it.texto) l.push(`${onde}: falta o \`texto\``);
      if (x.jeito === "cores" && !/^#[0-9a-f]{6}$/i.test(it.cor ?? "")) l.push(`${onde}: "${it.cor}" não é uma cor "#rrggbb"`);
    });
    const letras = [...(x.texto ?? "")].length, junta = /\s/.test(x.texto ?? "");
    if ((x.jeito === "sobe" && (letras < 4 || letras > 12 || junta)) || (x.jeito === "volume" && (letras < 2 || letras > 15 || junta))) l.push(`${nome}: \`texto\` é UMA palavra, de ${x.jeito === "sobe" ? "4 a 12" : "2 a 15"} letras`);
    if (x.jeito === "volume" && x.partes && (x.partes.length > 3 || x.partes.join("") !== x.texto)) l.push(`${nome}: \`partes\` são de 1 a 3 pedaços que, juntos, dão o \`texto\``);
    if (x.jeito === "volume" && tem(itens[0]?.em) && itens[0]!.em < x.de + 2.5 * B - 0.02) l.push(`${nome}: a primeira troca, 2,5 batidas depois do começo`);
    if (x.jeito === "chave" && x.i && (DEIXA[c[x.i - 1]!.jeito] ?? c[x.i - 1]!.chao) !== "claro") l.push(`${nome}: a chave apaga a luz, então a cena antes dela é num chão claro`);
    if (x.jeito === "desenha" && x.desenho && !tracosDe(x.desenho, icones).length) l.push(`${nome}: \`desenho\` é um ícone da biblioteca (${Object.keys(icones).slice(0, 12).join(", ")}…) ou o "d" de um traço SVG ("M10 80 L50 20 L90 80")`);
    if (x.jeito === "conta" && x.numero && !/\d/.test(x.numero)) l.push(`${nome}: \`numero\` precisa de um número ("1.200", "98%")`);
  }
  return l;
};

// ---------- um traço de qualquer coisa ----------
type P = [number, number];
/** Os lugares de um caminho SVG, um trecho por "M". */
export const lerTraco = (d: string): P[][] => {
  const sai: P[][] = [], q = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g) ?? [];
  let k = 0, cmd = "", x = 0, y = 0, x0 = 0, y0 = 0, ax = 0, ay = 0, atual: P[] = [], antes = "";
  const n = () => Number(q[k++]), poe = (px: number, py: number) => { atual.push([px, py]); x = px; y = py; };
  const cubica = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => { const [a, b] = [x, y]; for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; atual.push([u * u * u * a + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * b + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); } x = x3; y = y3; ax = x2; ay = y2; };
  const arco = (rx: number, ry: number, gira: number, grande: number, sentido: number, X: number, Y: number) => {
    const f = (gira * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f), dx = (x - X) / 2, dy = (y - Y) / 2, a = c * dx + s * dy, b = c * dy - s * dx;
    if (!rx || !ry || (!dx && !dy)) return poe(X, Y);
    rx = Math.abs(rx); ry = Math.abs(ry); const w = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2); if (w > 1) { rx *= w; ry *= w; }
    const m = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))) * (grande === sentido ? -1 : 1), u = (m * rx * b) / ry, v = (-m * ry * a) / rx, ox = c * u - s * v + (x + X) / 2, oy = s * u + c * v + (y + Y) / 2;
    const g0 = Math.atan2((b - v) / ry, (a - u) / rx); let dg = Math.atan2((-b - v) / ry, (-a - u) / rx) - g0; if (sentido && dg < 0) dg += 2 * Math.PI; if (!sentido && dg > 0) dg -= 2 * Math.PI;
    for (let i = 1; i <= 24; i++) { const g = g0 + (dg * i) / 24; atual.push([ox + rx * Math.cos(g) * c - ry * Math.sin(g) * s, oy + rx * Math.cos(g) * s + ry * Math.sin(g) * c]); } x = X; y = Y;
  };
  while (k < q.length) {
    if (/[a-z]/i.test(q[k]!)) cmd = q[k++]!; else if (!cmd) return [];
    const r = cmd === cmd.toLowerCase(), X = r ? x : 0, Y = r ? y : 0, C = cmd.toUpperCase();
    if (C === "M") { atual = []; sai.push(atual); poe(X + n(), Y + n()); x0 = x; y0 = y; cmd = r ? "l" : "L"; }
    else if (!sai.length) return [];
    else if (C === "L") poe(X + n(), Y + n()); else if (C === "H") poe(X + n(), y); else if (C === "V") poe(x, Y + n());
    else if (C === "C") cubica(X + n(), Y + n(), X + n(), Y + n(), X + n(), Y + n());
    else if (C === "S") { const [a, b] = /[CS]/.test(antes) ? [2 * x - ax, 2 * y - ay] : [x, y]; cubica(a, b, X + n(), Y + n(), X + n(), Y + n()); }
    else if (C === "Q" || C === "T") { const [a, b] = C === "Q" ? [X + n(), Y + n()] : /[QT]/.test(antes) ? [2 * x - ax, 2 * y - ay] : [x, y], X3 = X + n(), Y3 = Y + n(); cubica(x + (2 / 3) * (a - x), y + (2 / 3) * (b - y), X3 + (2 / 3) * (a - X3), Y3 + (2 / 3) * (b - Y3), X3, Y3); ax = a; ay = b; }
    else if (C === "A") { const [rx, ry, g] = [n(), n(), n()]; arco(rx, ry, g, n(), n(), X + n(), Y + n()); }
    else if (C === "Z") { poe(x0, y0); atual = [[x0, y0]]; sai.push(atual); cmd = ""; }
    else return [];
    antes = C;
  }
  return sai.some(t => t.some(p => !p.every(Number.isFinite))) ? [] : sai.filter(t => t.length > 1);
};
/** Os traços de um ícone da biblioteca ou de um `d` escrito para este pedido. */
export const tracosDe = (desenho: string, icones: Icones): P[][] => {
  const formas = Object.hasOwn(icones, desenho) ? icones[desenho]! : [{ t: "path", d: desenho }];
  return formas.flatMap(q => {
    const v = (k: string) => Number(q[k] ?? 0);
    if (q.t === "circle" || q.t === "ellipse") { const rx = v(q.t === "circle" ? "r" : "rx"), ry = v(q.t === "circle" ? "r" : "ry"); return [Array.from({ length: 41 }, (_, i) => [v("cx") + rx * Math.sin((i * Math.PI) / 20), v("cy") - ry * Math.cos((i * Math.PI) / 20)] as P)]; }
    if (q.t === "rect") { const [x, y, l, a] = [v("x"), v("y"), v("width"), v("height")], r = Math.min(v("rx"), l / 2, a / 2); return lerTraco(`M${x + r} ${y}H${x + l - r}A${r} ${r} 0 0 1 ${x + l} ${y + r}V${y + a - r}A${r} ${r} 0 0 1 ${x + l - r} ${y + a}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + a - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}`); }
    if (q.t === "line") return [[[v("x1"), v("y1")], [v("x2"), v("y2")]] as P[]];
    return typeof q.d === "string" ? lerTraco(q.d) : [];
  });
};
const comprido = (t: P[]) => t.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - t[i - 1]![0], p[1] - t[i - 1]![1]) : 0), 0);
/** O lugar a `u` (0 a 1) do comprimento de um traço. */
export const noTraco = (t: P[], u: number): P => {
  let falta = comprido(t) * Math.max(0, Math.min(1, u));
  for (let i = 1; i < t.length; i++) { const [a, b] = [t[i - 1]!, t[i]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (falta <= l && l > 0) return [a[0] + ((b[0] - a[0]) * falta) / l, a[1] + ((b[1] - a[1]) * falta) / l]; falta -= l; }
  return t.at(-1)!;
};
/** "R$ 1.200,50 mil" em antes, valor, casas e depois. */
export const lerNumero = (t: string) => {
  const m = t.match(/\d[\d.]*(?:,\d+)?/)!, so = m[0].replace(/\.$/, ""), i = m.index!;
  return { antes: t.slice(0, i), valor: Number(so.replace(/\./g, "").replace(",", ".")), casas: so.split(",")[1]?.length ?? 0, depois: t.slice(i + so.length) };
};
/** 1200 com 0 casas: "1.200". */
export const escreveNumero = (v: number, casas: number) => { const [a, b] = v.toFixed(casas).split("."); return a!.replace(/\B(?=(\d{3})+$)/g, ".") + (b ? `,${b}` : ""); };

// ---------- onde o ponto mora numa palavra ----------
export type Morada = { jeito: "pingo" | "letra" | "fim"; i: number; x: number; y: number; r: number };
/** O lugar do ponto: o pingo do i; sem i, o lugar de um o; sem nenhum dos dois, o ponto final. (`í` tem acento, não pingo.) */
export const morada = (r: Regra, p: { texto: string; x: number; y: number; corpo: number; peso?: number; familia: string }, so?: Morada["jeito"]): Morada => {
  const letras = [...p.texto], peso = p.peso ?? 700, m = larguraEm(r, p.texto, p.familia, peso);
  const i = letras.indexOf("i"), o = letras.indexOf("o");
  if (i >= 0 && (!so || so === "pingo")) return pingoEm(r, p, i);
  if (o >= 0 && (!so || so === "letra")) { const q = caixaEm(r, "o", p.familia, peso); return { jeito: "letra", i: o, x: p.x + (m.xs[o]! + (q.e + q.d) / 2) * p.corpo, y: p.y - ((q.t - q.b) / 2) * p.corpo, r: ((q.t + q.b) / 2) * p.corpo }; }
  return { jeito: "fim", i: letras.length, x: p.x + (m.largo + 0.2) * p.corpo, y: p.y - 0.135 * p.corpo, r: 0.135 * p.corpo };
};
const pingoEm = (r: Regra, p: { texto: string; x: number; y: number; corpo: number; peso?: number; familia: string }, i: number): Morada => {
  const peso = p.peso ?? 700, q = caixaEm(r, "i", p.familia, peso), raio = (q.d - q.e) / 2;
  return { jeito: "pingo", i, x: p.x + (larguraEm(r, p.texto, p.familia, peso).xs[i]! + q.e + raio) * p.corpo, y: p.y - (q.t - raio) * p.corpo, r: raio * p.corpo };
};

/** Um número que parece sorteado e é sempre o mesmo. */
const acaso = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** O matiz (graus) e a força de uma cor: o lugar dela na roda. */
export const naRoda = (cor: string): [number, number] => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255) as [number, number, number];
  const M = Math.max(r, g, b), n = Math.min(r, g, b), q = M - n, l = (M + n) / 2;
  if (q < 0.004) return [0, 0];
  const h = M === r ? ((g - b) / q + 6) % 6 : M === g ? (b - r) / q + 2 : (r - g) / q + 4;
  return [h * 60, q / (1 - Math.abs(2 * l - 1))];
};

/** Os saltos do ponto na curva, um a cada meia batida. */
const ANEL = 315, SALTOS = 8;
const letras_ = (t: string) => Math.max(1, [...t].length);
/** Uma palavra em linhas parecidas, de até 5 letras. */
export const emPartes = (t: string) => { const l = [...t], n = Math.ceil(l.length / 5), sai: string[] = []; for (let i = 0, k = n; k; k--) { const q = Math.ceil((l.length - i) / k); sai.push(l.slice(i, i + q).join("")); i += q; } return sai; };
/** O filme inteiro. `W` e `H`: o quadro; o palco fica com 1080 no lado menor. */
export const monta = (d: Dados, ate: number, W0: number, H0: number, regra: Regra, tintas: Tintas, fam: Familias, icones: Icones = {}): Filme => {
  const kk = 1080 / Math.min(W0, H0), W = W0 * kk, H = H0 * kk, cx = W / 2, cy = H / 2, deitado = W > H, D = ate * 30, F = (s: number) => s * 30;
  const familia = fam.texto, util = deitado ? 1360 : 920, baixo = H < 1500;
  const f: Filme = { W, H, dura: D, ...tintas, familia, passos: [], pecas: [], fundo: [], camera: [{ em: 0, z: 1 }], pulsos: [], borrao: [], fios: [] };
  const B = (d.batida ?? 0.5) * 30, meia = B / 2, k = B / 15, lista = cenas(d, ate).map(c => ({ ...c, de: F(c.de), ate: F(c.ate) })), volta = d.volta !== false, ultima = lista.at(-1)!;
  const letra = (c: Cena) => (c.chao === "claro" ? tintas.tinta : tintas.papel);
  /** o lugar que o ponto final pede, quando a palavra não tem i nem o */
  const semCasa = (texto: string) => (morada(regra, { texto, x: 0, y: 0, corpo: 1, familia }).jeito === "fim" ? 0.35 : 0);

  const mexe = (a: number, b: number, aberto?: number) => f.borrao.push(aberto ? [a, b, aberto] : [a, b]);
  const vai = (em: number, a: { x: number; y: number; r?: number }, p: Partial<Passo> = {}) => { f.passos.push({ em, x: a.x, y: a.y, ...(a.r === undefined ? {} : { r: a.r }), ...p }); };
  /** corpo com que o texto cabe, já contando o ponto final que ele pode ganhar */
  const cabe = (texto: string, largo: number, maior: number, peso: number, sobra = 0) => Math.min(maior, largo / (larguraEm(regra, texto, familia, peso).largo + sobra));
  const noMeio = (texto: string, corpo: number, peso: number, sobra = 0) => cx - ((larguraEm(regra, texto, familia, peso).largo + sobra) * corpo) / 2;
  const escreve = (p: Omit<Palavra, "tipo">): Palavra => { const q: Palavra = { tipo: "palavra", ...p }; f.pecas.push(q); mexe(p.em - 1, p.em + 14); if (p.sai !== undefined) mexe(p.sai - 1, p.sai + 9); return q; };
  const inteira = (p: Palavra) => ({ texto: p.texto, x: p.x, y: p.y, corpo: p.corpo, peso: p.peso ?? 700, familia });
  /** o ponto mora na palavra durante estes trechos: a letra abre o lugar dele */
  const mora = (p: Palavra, m: Morada, fora: [number, number][]) => { if (m.jeito === "pingo") p.pingo = [...(p.pingo ?? []), { i: m.i, fora }]; if (m.jeito === "letra") p.oco = [{ i: m.i, fora }]; };
  /** parado, ele bate com a música */
  const pulsa = (de: number, fim: number, forca = 0.22) => { for (let b = de; b < fim - 5; b += B) f.pulsos!.push({ em: b, forca }); };

  // ---- as peças: cada uma põe a sua cena e leva o ponto
  const POE: Record<Jeito, (c: Cena) => void> = {
    quica(c) {
      const T = c.de, texto = c.texto!, linha = c.linha ?? "", corpo = cabe(texto, util * (palavras(texto) > 1 ? 1 : 0.8), deitado ? 270 : 236, 700, 0.35), y = cy - (baixo ? 20 : 62), x = noMeio(texto, corpo, 700, semCasa(texto)), casa = morada(regra, { texto, x, y, corpo, familia }), Tn = T + 4 * B;
      for (const [em, dura, alto] of [[3.6, 3.5, 24], [14, 8, 74], [29, 15, 300], [36.6, 7.6, 47], [44.2, 7.6, 47]] as const) vai(T + em * k, casa, { jeito: "quica", alto, dura: dura * k });
      const letras: NonNullable<Palavra["letras"]> = {};
      [...texto].forEach((_, i) => { letras[i] = i === casa.i ? { em: T + 24.3 * k } : i < casa.i ? { em: T + 36.4 * k + 0.5 * i, entra: "lado" } : { em: T + 44.2 * k + 0.5 * (i - casa.i) }; });
      const p = escreve({ texto, x, y, corpo, cor: letra(c), em: T + 24 * k, letras, de: 150, sai: c.ate - 9, passoSai: Math.min(0.9, 5 / letras_(texto)) });
      mora(p, casa, [[0, linha ? Tn + 1 : 1e6]]); mexe(T + 36 * k, T + 58 * k);
      for (let b = T + 59.6 * k; b <= (linha ? Tn + 1 : c.ate - 8); b += B) vai(b, casa, { dura: B, alto: 175, jeito: "quica" });
      if (!linha) return;
      const cl = cabe(linha, util * 0.94, deitado ? 128 : 112, 700, 0.35), xl = noMeio(linha, cl, 700, 0.3), yl = y + (baixo ? 170 : 186), m = larguraEm(regra, linha, familia, 700), ls: NonNullable<Palavra["letras"]> = {}, vezes: { x: number; em: number }[] = [];
      let i = 0;
      linha.split(" ").forEach((w, q) => { const n = letras_(w), em = Tn + meia * (q + 1); for (let j = 0; j < n; j++) ls[i + j] = { em: em - 2.2 + 0.05 * j }; vezes.push({ x: xl + ((m.xs[i]! + (m.xs[i + n] ?? m.largo)) / 2) * cl, em }); i += n + 1; });
      const p2 = escreve({ texto: linha, x: xl, y: yl, corpo: cl, cor: letra(c), em: Tn, de: 50, letras: ls, sai: c.ate - 8, passoSai: 0.2 });
      mexe(Tn, vezes.at(-1)!.em + 12);
      vezes.forEach((v, q) => vai(v.em, { x: v.x, y: yl - cl * 0.9, r: 0.145 * cl }, { dura: q ? meia : Math.min(6.6, meia), alto: q ? 80 : 128, jeito: "quica" }));
      const pousa = vezes.at(-1)!.em + B; vai(pousa, morada(regra, inteira(p2), "fim"), { dura: B, alto: 157, jeito: "quica" }); pulsa(pousa + B, c.ate - 8);
    },
    troca(c) {
      const itens = c.itens!, y = cy + 72, sai = c.ate - 9;
      if (c.linha) { const corpo = cabe(c.linha, util, 62, 600); escreve({ texto: c.linha, x: noMeio(c.linha, corpo, 600), y: y - (baixo ? 226 : 240), corpo, cor: letra(c), peso: 600, em: c.de - 0.6, passo: 0.6, de: 70, sai, passoSai: 0.2 }); }
      itens.forEach((w, q) => {
        const texto = w.texto!, em = F(w.em), fim = q === itens.length - 1 ? sai : F(itens[q + 1]!.em) - 1, sobra = semCasa(texto), corpo = cabe(texto, util, deitado ? 230 : 200, 700, sobra);
        const p = escreve({ texto, x: noMeio(texto, corpo, 700, sobra), y, corpo, cor: letra(c), em: em - 1, passo: Math.min(0.8, 9 / letras_(texto)), sai: fim, passoSai: Math.min(0.4, 5 / letras_(texto)) }), m = morada(regra, inteira(p));
        vai(em + 1.5, m, { dura: 4.2, alto: 50, jeito: "risca" }); mora(p, m, [[0, 1e6]]); pulsa(em + B, fim);
      });
    },
    corta(c) {
      const texto = c.texto!, temSom = c.depois === "som", comRegua = temSom || c.regua === true, y = cy - (baixo ? 60 : 0), R = c.de + 2 * B, junta = c.de + 5.5 * B, sai = temSom ? c.ate - 20 : c.ate - 9, sobra = semCasa(texto), corpo = cabe(texto, util, deitado ? 230 : 200, 700, sobra);
      if (c.linha) { const cl = cabe(c.linha, util, 62, 600); escreve({ texto: c.linha, x: noMeio(c.linha, cl, 600), y: y - (baixo ? 226 : 240), corpo: cl, cor: letra(c), peso: 600, em: c.de - 0.6, passo: 0.6, de: 70, sai: R - 5, passoSai: 0.2 }); }
      const p = escreve({ texto, x: noMeio(texto, corpo, 700, sobra), y, corpo, cor: letra(c), em: c.de - 1, passo: 0.8, sai, passoSai: 0.4 }), m = morada(regra, inteira(p));
      vai(c.de + 1.5, m, { dura: 4.2, alto: 50, jeito: "risca" }); pulsa(c.de + B, R - 2);
      const topo = y - corpo - (baixo ? 130 : 390), yr = baixo ? H - 370 : y + 505, l = deitado ? 1500 : 998, meio = p.x + (larguraEm(regra, texto, familia, 700).largo * corpo) / 2, largo = larguraEm(regra, texto, familia, 700).largo * corpo;
      const xs = [0.36, 0.79, 0.57].map(q => p.x + largo * q), kc = corpo / 200;
      const dys = [[-49, 0], [0, 42, -25], [0, 24, 49, 0], [34, 0, 24, 49, -20]], dxs = [[-7, 1], [-8, 6, -4], [-3, -15, 13, 0], [-12, -3, -15, 13, 0]];
      const cortes = xs.map((x, j) => ({ em: c.de + (3.5 + j / 2) * B, x }));
      vai(R + 1.5, { x: meio, y: topo, r: 22 }, { dura: 4.5, jeito: "risca" });
      cortes.forEach(q => vai(q.em + 0.8, { x: q.x, y: topo, r: 22 }, { dura: 2.4, jeito: "risca" }));
      vai(junta + 3.6, m, { dura: 4, jeito: "risca" }); pulsa(junta + B, sai);
      p.fatias = cortes.map((q, j) => ({ em: q.em, x: q.x, dy: dys[j]!.map(v => v * kc), dx: dxs[j]!.map(v => v * kc) })); p.juntaEm = junta;
      mora(p, m, [[0, R - 2.5], [junta + 2.6, 1e6]]);
      cortes.forEach(q => mexe(q.em - 1, q.em + 4)); mexe(junta - 1, junta + 5);
      f.fios!.push({ em: R - 1.5, ate: junta + 5, y: comRegua ? yr + 177 : y + (baixo ? 130 : 390), dura: 9, recolhe: junta - 0.5 });
      const r: Regua = { tipo: "regua", tinta: letra(c), em: R, ate: c.ate, x: cx - l / 2, l, y: yr, cortes, foco: [meio - 41, yr + 257] };
      if (temSom) {
        r.som = c.ate - 22; r.mergulha = c.ate - 5.6; r.ate = c.ate + 0.6;
        const cai = { x: meio - 41, y: yr + 257 }; vai(c.ate - 6.8, { ...cai, r: 21 }, { dura: 8.3, jeito: "cai", anel: 0.8, amassa: 0.35 }); vai(c.ate, { ...cai, r: 16 }, { dura: 6, jeito: "reta", anel: 0, amassa: 0 });
        f.fios!.push({ em: c.ate - 13.6, ate: c.ate + 1, topo: topo, y: -40, dura: 1 }); mexe(c.ate - 29, c.ate + 1);
      }
      if (comRegua) f.pecas.push(r); f.camera.push({ em: R, z: 1 }, { em: c.ate - 6, z: 1.03 }, { em: c.ate, z: 1 });
    },
    som(c) {
      const passo = 52, colunas = deitado ? 30 : 16, fileiras = baixo ? 14 : 22, x = cx - ((colunas - 1) / 2) * passo, y = baixo ? cy + 320 : cy + 600, col = deitado ? 6 : 2, px = x + col * passo;
      const suga = c.de + 4 * B - 27, niveis: { em: number; v: number[] }[] = [];
      for (let t = 0; t < c.ate - c.de; t += 2) {
        const bate = Math.exp(-(t % B) / 6), cresce = Math.min(1, 0.45 + t / 60);
        niveis.push({ em: c.de + t, v: Array.from({ length: colunas }, (_, a) => { const morro = 0.55 + 0.45 * Math.sin(a * 0.72 + Math.floor(t / B) * 1.9), g = acaso(a * 7 + Math.floor(t / 4) * 31); return Math.max(1, Math.min(fileiras, Math.round(fileiras * cresce * (0.3 + 0.4 * morro * (0.45 + 0.55 * bate) + 0.25 * g)))); }) });
      }
      const topo = (t: number) => y - Math.min(fileiras - 1, niveis.filter(n => n.em <= t).at(-1)!.v[col]!) * passo;
      vai(c.de + 4, { x: px, y: topo(c.de + 4), r: 11 }, { dura: 4, jeito: "quica", alto: 60, amassa: 0 });
      for (let t = c.de + 12; t < suga - 8; t += meia) vai(t, { x: px, y: topo(t), r: 11 }, { dura: 3, jeito: "freia", anel: 0, amassa: 0 });
      vai(suga - 1, { x: px, y, r: 11 }, { dura: 3.2, jeito: "freia", anel: 0.8, amassa: 0 }); vai(suga + 7, { x: px, y, r: 11 }, { dura: 5, jeito: "reta", anel: 0, amassa: 0 }); vai(c.ate - 0.6, { x: px, y, r: 56 }, { dura: 18, jeito: "reta", anel: 0, amassa: 0 });
      f.pecas.push({ tipo: "medidor", em: c.de, ate: c.ate, x, y, passo, colunas, fileiras, niveis, suga, alvo: [px, y] });
      f.fundo.push({ em: c.ate, chao: "claro" }); f.camera.push({ em: c.de, z: 1 }, { em: c.ate - 1, z: 1.06 }, { em: c.ate, z: 1 });
    },
    volume(c) {
      const linhas = (c.partes ?? emPartes(c.texto!)).map(t => t.toLocaleUpperCase("pt-BR")), n = linhas.length, junto = linhas.join("").toLocaleLowerCase("pt-BR"), palavra = junto[0]!.toLocaleUpperCase("pt-BR") + junto.slice(1);
      const largo = deitado ? 1080 : 940, total = baixo ? 800 : 960, vao = 34, alto = Math.min(420, (total - vao * (n - 1)) / n), meios = linhas.map((_, i) => (i - (n - 1) / 2) * (alto + vao));
      const faces: Bloco["faces"] = {}, nomes = fam.faces.map((_, i) => (i ? `f${i}` : "inicio"));
      fam.faces.forEach((q, i) => { faces[nomes[i]!] = { ...q, altos: linhas.map(() => alto), largo: largo * [1, 0.98, 0.95, 1, 0.86, 0.98][i % 6]! }; });
      const corpo = cabe(palavra, util * 0.86, 124, 700, 0.3), x = noMeio(palavra, corpo, 700, 0.3), y = cy - (baixo ? 120 : 250), De = c.de, parte = De + 22, E = c.ate;
      const ts = c.itens!.map(q => F(q.em)).filter(t => t > parte + 9 && t < E - 4), trocas: Bloco["trocas"] = [], todas = linhas.map((_, i) => i);
      const pose: Bloco["pose"] = [{ em: parte, x: cx, y: cy + 10, z: 0.97, ry: 0, rx: 0 }, { em: parte + 22, x: cx + 8, y: cy + 14, z: 1, ry: 0, rx: 0 }];
      const gira = ts[2] ?? E - 20; pose.push({ em: gira, x: cx, y: cy, z: 1.03, ry: 2, rx: 0 }, { em: E - 16, x: cx + 6, y: cy, z: baixo ? 1.12 : 1.13, ry: 32, rx: 0 }, { em: E - 8, x: cx, y: cy, z: 1.05, ry: 0, rx: 0 }, { em: E - 3, x: cx, y: cy, z: 1.05, ry: 0, rx: 0 });
      const poseEm = (t: number) => { const v = (k: "x" | "y" | "z" | "ry") => { let i = pose.findIndex(q => q.em > t); if (i < 0) i = pose.length; const a = pose[Math.max(0, i - 1)]!, b = pose[Math.min(pose.length - 1, i)]!, p = b.em > a.em ? Math.max(0, Math.min(1, (t - a.em) / (b.em - a.em))) : 0, e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; return a[k] + (b[k] - a[k]) * e; }; return { x: v("x"), y: v("y"), z: v("z"), ry: (v("ry") * Math.PI) / 180, rx: 0 }; };
      const na = (t: number, bx: number, by: number) => { const [px, py] = projecao(poseEm(t))(bx, by, 0); return { x: px, y: py }; };
      const b: Bloco = { tipo: "bloco", claro: c.chao !== "claro", em: De + 1, ate: E + 0.5, linhas, faces, meios, trocas, pose, de: { em: parte, palavra, familia, peso: 700, corpo, x, y, passo: 0.7, desce: 1, dura: 4.4 } };
      const seco = { anel: 0, amassa: 0, borra: true } as const;
      vai(De + 4, morada(regra, { texto: palavra, x, y, corpo, familia }, "fim"), { dura: 5, jeito: "freia", amassa: 0.15 });
      vai(parte + 0.5, { x: x - 20, y: y - corpo * 0.3, r: 18.5 }, { dura: 9, alto: 220, jeito: "arco", amassa: 0, borra: true });
      const beira = largo / 2 + 36;
      let livre = parte + 8;
      ts.forEach((t, k) => {
        const ultima = k === ts.length - 1, face = nomes[(k + 1) % nomes.length]!, umaLinha = k < 2 && n > 1 && ts.length > 2;
        if (umaLinha && k === 0 && t - livre >= 12) {
          // seleciona a linha do meio, arrastando de um canto ao outro
          const L = Math.floor(n / 2), a = na(t, -beira, meios[L]! - alto / 2 - 8), z = na(t, beira, meios[L]! + alto / 2 + 8);
          vai(t - 9, { ...a, r: 19.8 }, { dura: 4.5, jeito: "freia", ...seco }); vai(t + 0.7, { ...z, r: 19.8 }, { dura: 6, jeito: "freia", ...seco, anel: 1 });
          b.selecao = { em: t - 5.3, ate: t + 9, a: [a.x, a.y], dura: 6 }; trocas.push({ em: t, linhas: [L], face, eixo: "x", passo: 1.15, dura: 4.5 }); livre = t + 3;
        } else if (umaLinha && k === 1 && t - livre >= 16) {
          // sublinha a última
          const L = n - 1, a = na(t, -beira, meios[L]! + alto / 2 + 26), z = na(t, beira, meios[L]! + alto / 2 + 26);
          vai(t - 11, { ...a, r: 20 }, { dura: 4, jeito: "quica", alto: 40, ...seco }); vai(t + 7, { ...z, r: 20 }, { dura: 11.5, jeito: "macio", ...seco, anel: 1 });
          b.sublinha = { em: t - 4.5, ate: t + 16, x: a.x, y: a.y }; trocas.push({ em: t, linhas: [L], face, eixo: "y", passo: 1.75, dura: 4.5 }); livre = t + 8;
        } else {
          if (k === 2 && t - livre >= 15 && !b.estica && ts.length > 3) {
            // puxa o pé de uma letra para baixo antes de trocar tudo
            const L = n - 1, i = [...linhas[L]!].length - 1, q = lugaresDaLinha(regra, linhas[L]!, faces[nomes[2 % nomes.length]!]!, L, meios[L]!)[i]!, cabeMais = Math.min(2, 1 + (H / 2 - 70 - (meios[L]! + alto / 2)) / alto);
            const p0 = na(t - 11, q.cx, meios[L]! + alto / 2), p1 = na(t - 3, q.cx, meios[L]! - alto / 2 + alto * cabeMais);
            vai(t - 11, { ...p0, r: 20 }, { dura: 3.5, jeito: "freia", ...seco }); vai(t - 3, { ...p1, r: 20 }, { dura: 7, jeito: "risca", ...seco });
            const e = (v: number) => 1 + (cabeMais - 1) * v; b.estica = { linha: L, letra: i, quadros: [[t - 11.5, 1], [t - 9.5, e(0.05)], [t - 7.5, e(0.34)], [t - 5.5, e(0.74)], [t - 3, e(1)], [t - 1.5, e(0.56)], [t + 0.5, 1]] };
          }
          // cada batida numa letra, na ordem de leitura; o bloco inteiro vira a partir dela
          const todasAsLetras = linhas.flatMap((s, L) => [...s].map((_, i) => [L, i] as const)), [L, i] = todasAsLetras[Math.max(0, k - 2) % todasAsLetras.length]!, q = lugaresDaLinha(regra, linhas[L]!, faces[face]!, L, meios[L]!)[i]!;
          const pulo = Math.min(5, Math.max(3, t - (ts[k - 1] ?? t - 9) - 2.4)), aqui = na(t, q.cx, q.cy - alto * 0.24);
          vai(t + 0.8, { ...aqui, r: 17.5 }, { dura: pulo, alto: 80, jeito: "arco", ...seco, anel: 1 }); vai(t + 3, { x: aqui.x - 10, y: aqui.y + 8, r: 17.5 }, { dura: 1.3, jeito: "reta", ...seco });
          trocas.push({ em: t, linhas: todas, face, eixo: ultima ? "x" : "y", passo: 0.4, dura: 4.4, desce: 0.4 }); livre = t + 3;
        }
      });
      const fim = { x: cx + largo * 0.32, y: cy - (baixo ? 150 : 260) }; vai(E - 4, { ...fim, r: 16 }, { dura: 7, alto: 200, jeito: "arco", anel: 0, amassa: 0 });
      pose.push({ em: E + 0.5, x: fim.x, y: fim.y, z: 0.08, ry: 0, rx: 0 }); f.pecas.push(b); mexe(De, De + 9); mexe(parte - 9, E + 2, 0.42);
    },
    sobe(c) {
      const texto = c.texto!, n = SALTOS, maior = deitado ? 1360 : 943, a = baixo ? 420 : 534, y0 = baixo ? cy + 300 : cy + 247, S = c.de + 2 * B, y = baixo ? cy + 90 : cy + 70;
      const sobra = morada(regra, { texto, x: 0, y: 0, corpo: 1, familia }).jeito === "fim" ? 0.34 : 0, corpo = cabe(texto, maior, baixo ? 270 : 254, 700, sobra), x = noMeio(texto, corpo, 700, sobra), m = larguraEm(regra, texto, familia, 700), l = m.largo * corpo * 0.945, x0 = cx - l / 2, naAltura = (k: number) => y0 - a * Math.pow(Math.max(0, Math.min(1, k)), 2.2);
      const base = [...texto].map((_, i) => { const e = x + m.xs[i]! * corpo, z = x + (m.xs[i + 1] ?? m.largo) * corpo; return y - (naAltura(((e + z) / 2 + (z - e) * 0.28 - x0) / l) - 36); });
      const p = escreve({ texto, x, y, corpo, cor: letra(c), em: c.de, passo: 0.98, sobeNa: { em: S, passo: 0.9, base }, sai: c.ate - 1.5, passoSai: 0.5 }), mo = morada(regra, inteira(p));
      mora(p, mo, [[0, S - 0.4]]); mexe(S - 1, S + 16);
      vai(c.de + 7.2, mo, { dura: 5, jeito: "cai", amassa: 0.2 }); pulsa(c.de + B, S - 4, 0.25);
      const vira = c.depois === "chave" ? ([cx - 209, cx + 209, cy] as [number, number, number]) : undefined, pontos = [S + B - 2];
      vai(S + 2.5, { x: x0, y: y0, r: 18.4 }, { dura: 3.6, alto: 54, jeito: "risca" });
      for (let k = 1; k <= n; k++) { const em = S + B + meia * (k - 1); pontos.push(em - 1.4); vai(em, { x: x0 + (l * k) / n, y: naAltura(k / n), r: 18.4 + (12 * k) / n }, { dura: 3, alto: 21, jeito: "risca" }); }
      f.pecas.push({ tipo: "curva", tinta: letra(c), em: S + 0.6, ate: c.ate - 1.7, x: x0, y: y0, l, a, n, potencia: 2.2, pontos, ...(vira ? { vira } : {}) });
      f.camera.push({ em: S, z: 1 }, { em: c.ate - 3, z: 1.07 }, { em: c.ate + 1, z: 1 });
    },
    chave(c) {
      const A = c.de + 1.5 * B, segue = c.depois === "cores", ck = lista[c.i + 1], some = c.ate - (segue ? 5.7 : 6), volta = c.ate - 7;
      const texto = c.texto ?? "", corpo = texto ? cabe(texto, util * 0.8, 74, 600) : 0;
      f.pecas.push({ tipo: "reticula", em: A + 0.5, ate: segue ? ck!.ate + 0.1 : volta, roda: segue ? ck!.de : 1e6, fecha: segue ? ck!.ate - 6.2 : 1e6, x: cx, y: cy, ondas: segue ? ondas(ck!.itens!, ck!) : [] });
      f.pecas.push({ tipo: "chave", em: c.de, ate: c.ate + 0.6, x: cx, y: cy, l: 413, a: 203, escurece: A - 2, some });
      if (texto) escreve({ texto, x: noMeio(texto, corpo, 600), y: cy + 229, corpo, peso: 600, cor: tintas.tinta, em: c.de + 0.2, passo: 0.72, de: 60, claraEm: A - 1.6, sai: segue ? c.ate - 6.4 : volta - 1, passoSai: 0.38 });
      vai(c.de + 1.8, { x: cx - 105, y: cy, r: 87 }, { dura: 5, alto: 40, jeito: "risca", amassa: 0.12, anel: 0.62 }); vai(A + 0.2, { x: cx + 106, y: cy, r: 87 }, { dura: 4, jeito: "risca", amassa: 0.12, anel: 0.62 });
      pulsa(A + B, c.ate - 12, 0.06);
      f.fundo.push({ em: A - 0.4, chao: "escuro" }); mexe(c.de - 2, c.de + 12); mexe(A - 4, A + 3);
    },
    cores(c) {
      const daChave = c.antes === "chave";
      if (!daChave) { f.pecas.push({ tipo: "reticula", em: c.de, ate: c.ate + 0.1, roda: c.de + 1, fecha: c.ate - 6.2, x: cx, y: cy, ondas: ondas(c.itens!, c) }); }
      f.fundo.push({ em: c.ate, chao: "claro" });
      vai(c.de - (daChave ? 4.2 : -2), { x: cx, y: cy, r: 18.6 }, { dura: 6, jeito: "risca", anel: 0 });
      c.itens!.forEach((q, i) => { const [h, s] = naRoda(q.cor!), g = (h * Math.PI) / 180, longe = ANEL * Math.min(0.9, Math.max(0.12, s)); vai(F(q.em), { x: cx + Math.cos(g) * longe, y: cy - Math.sin(g) * longe, r: 17.7 }, { dura: 3.8, jeito: "risca" }); pulsa(F(q.em) + B, (c.itens![i + 1] ? F(c.itens![i + 1]!.em) : c.ate - 15), 0.24); });
      vai(c.ate - 10.8, { x: cx, y: cy, r: 18.4 }, { dura: 4, jeito: "risca" }); f.pulsos!.push({ em: c.ate - 5.8, forca: 0.33 }); mexe(c.de - 6, c.de + 2);
    },
    desenha(c) {
      const lado = baixo ? 360 : deitado ? 480 : 560, meio = cy - (c.texto ? (baixo ? 90 : 130) : 0), brutos = tracosDe(c.desenho!, icones), xs = brutos.flat().map(p => p[0]), ys = brutos.flat().map(p => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], e = lado / Math.max(x1 - x0, y1 - y0, 0.001), ts = brutos.map(t => t.map(([x, y]) => [cx + (x - (x0 + x1) / 2) * e, meio + (y - (y0 + y1) / 2) * e] as P));
      const todo = ts.reduce((n, t) => n + comprido(t), 0), pulo = Math.min(5, (1.2 * B) / ts.length), risca = 3 * B - pulo * ts.length, trechos: Traco["trechos"] = [];
      let em = c.de + 1;
      ts.forEach((t, i) => { const dura = Math.max(1, (risca * comprido(t)) / todo); vai(em + pulo, { x: t[0]![0], y: t[0]![1], r: 17 }, { dura: pulo - 0.4, alto: 30, jeito: i ? "arco" : "risca", anel: i ? 0 : 0.8, amassa: 0 }); em += pulo; vai(em + dura, { x: t.at(-1)![0], y: t.at(-1)![1], r: 17 }, { dura: dura - 0.05, jeito: "reta", por: t, anel: 0, amassa: 0 }); trechos.push({ em: em + dura, dura: dura - 0.05, pontos: t }); em += dura; });
      mexe(c.de, em); f.pecas.push({ tipo: "traco", cor: letra(c), grosso: baixo ? 11 : 14, trechos, ate: c.ate - 4 });
      if (!c.texto) return pulsa(c.de + 4 * B, c.ate - 6);
      const sobra = semCasa(c.texto), corpo = cabe(c.texto, util, deitado ? 130 : 118, 700, sobra), p = escreve({ texto: c.texto, x: noMeio(c.texto, corpo, 700, sobra), y: meio + lado / 2 + (baixo ? 150 : 210), corpo, cor: letra(c), em: c.de + 3 * B, passo: Math.min(0.7, B / letras_(c.texto)), sai: c.ate - 9, passoSai: Math.min(0.4, 5 / letras_(c.texto)) }), m = morada(regra, inteira(p));
      vai(c.de + 4 * B, m, { dura: 0.7 * B, alto: 90, jeito: "quica" }); mora(p, m, [[0, 1e6]]); pulsa(c.de + 5 * B, c.ate - 8);
    },
    conta(c) {
      const raio = baixo ? 250 : 330, meio = cy - (c.texto ? (baixo ? 90 : 110) : 0), q = lerNumero(c.numero!), volta = /^\s*%/.test(q.depois) ? Math.max(0.02, Math.min(1, q.valor / 100)) : 1, roda = Array.from({ length: 73 }, (_, i) => { const a = ((i / 72) * volta - 0.25) * 2 * Math.PI; return [cx + raio * Math.cos(a), meio + raio * Math.sin(a)] as P; });
      const corpo = Math.min(baixo ? 150 : 200, (raio * 1.62) / larguraEm(regra, q.antes + escreveNumero(q.valor, q.casas) + q.depois, familia, 700).largo), em = c.de + 4 * B, dura = 3 * B;
      vai(c.de + 5, { x: roda[0]![0], y: roda[0]![1], r: 24 }, { dura: 5, jeito: "risca" }); vai(em, { x: roda.at(-1)![0], y: roda.at(-1)![1], r: 24 }, { dura, jeito: "macio", por: roda, amassa: 0 }); mexe(c.de, c.de + 8);
      f.pecas.push({ tipo: "traco", cor: letra(c), grosso: 10, trechos: [{ em, dura, pontos: roda }], ate: c.ate - 4 }, { tipo: "numero", ...q, x: cx, y: meio + corpo * 0.35, corpo, cor: letra(c), em: c.de + B, dura, ate: c.ate - 4 });
      if (c.texto) { const cl = cabe(c.texto, util, 84, 600); escreve({ texto: c.texto, x: noMeio(c.texto, cl, 600), y: meio + raio + (baixo ? 130 : 170), corpo: cl, cor: letra(c), peso: 600, em: c.de + 2 * B, passo: Math.min(0.6, B / letras_(c.texto)), de: 80, sai: c.ate - 9, passoSai: Math.min(0.3, 5 / letras_(c.texto)) }); }
      pulsa(em + B, c.ate - 6);
    },
    lista(c) {
      const itens = c.itens!, n = itens.length, x = cx - util / 2 + 34, passo = Math.min(baixo ? 125 : 170, (baixo ? 620 : 900) / n), corpo = Math.min(baixo ? 74 : 96, ...itens.map(w => cabe(w.texto!, util - 90, 96, 700))), alto = c.texto ? 130 : 0, y0 = cy - ((n - 1) * passo + alto) / 2 + alto + corpo * 0.36;
      if (c.texto) { const cl = cabe(c.texto, util, 62, 600); escreve({ texto: c.texto, x: x - 20, y: y0 - passo * 0.55 - 75, corpo: cl, cor: letra(c), peso: 600, em: c.de - 0.6, passo: 0.6, de: 70, sai: c.ate - 9, passoSai: 0.2 }); }
      itens.forEach((w, i) => {
        const em = F(w.em), aqui = { x, y: y0 + i * passo - corpo * 0.3, r: corpo * 0.17 }, vaga = Math.min(8, B * 0.6);
        vai(em, aqui, { dura: i ? vaga : 5, alto: i ? 70 : 40, jeito: "quica" }); if (i < n - 1) f.pecas.push({ tipo: "disco", ...aqui, r: aqui.r * 0.8, em: F(itens[i + 1]!.em) - vaga, ate: c.ate - 5 });
        escreve({ texto: w.texto!, x: x + 56, y: y0 + i * passo, corpo, cor: letra(c), em: em - 1, passo: Math.min(0.6, 9 / letras_(w.texto!)), de: 90, sai: c.ate - 10 + 0.4 * i, passoSai: Math.min(0.2, 4 / letras_(w.texto!)) });
      });
      pulsa(F(itens.at(-1)!.em) + B, c.ate - 6);
    },
    caminho(c) {
      const itens = c.itens!, n = itens.length, alto = c.texto ? 60 : 0, passo = deitado ? (W - 420) / Math.max(1, n - 1) : Math.min(300, (baixo ? 640 : 1100) / Math.max(1, n - 1)), lado = deitado ? 110 : 250;
      const onde = itens.map((_, i) => (deitado ? [210 + i * passo, cy + alto + (i % 2 ? lado : -lado)] : [cx + (i % 2 ? lado + 110 : -lado - 110), cy + alto + (i - (n - 1) / 2) * passo]) as P);
      if (c.texto) { const cl = cabe(c.texto, util, 62, 600); escreve({ texto: c.texto, x: noMeio(c.texto, cl, 600), y: Math.min(...onde.map(p => p[1])) - (deitado ? 180 : 130), corpo: cl, cor: letra(c), peso: 600, em: c.de - 0.6, passo: 0.6, de: 70, sai: c.ate - 9, passoSai: 0.2 }); }
      const trechos: Traco["trechos"] = [];
      itens.forEach((w, i) => {
        const em = F(w.em), p = onde[i]!, a = onde[i - 1], r = 26, aqui = { x: p[0], y: p[1], r };
        if (!a) vai(em, aqui, { dura: 5, jeito: "risca" });
        else {
          const dura = Math.min(em - F(itens[i - 1]!.em) - 2, 1.4 * B), pontos = Array.from({ length: 31 }, (_, j) => { const t = j / 30, s = t * t * (3 - 2 * t); return (deitado ? [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * s] : [a[0] + (p[0] - a[0]) * s, a[1] + (p[1] - a[1]) * t]) as P; });
          vai(em, aqui, { dura, jeito: "macio", por: pontos }); trechos.push({ em, dura, pontos }); mexe(em - dura, em); f.pecas.push({ tipo: "disco", x: a[0], y: a[1], r: r * 0.7, em: em - dura, ate: c.ate - 5 });
        }
        const largo = deitado ? Math.min(passo * 1.5, 2 * p[0] - 60, 2 * (W - p[0]) - 60) : 2 * lado + 110, corpo = cabe(w.texto!, largo, deitado ? 72 : 84, 700), l = larguraEm(regra, w.texto!, familia, 700).largo * corpo;
        escreve({ texto: w.texto!, x: deitado ? p[0] - l / 2 : i % 2 ? p[0] - 58 - l : p[0] + 58, y: deitado ? p[1] + (i % 2 ? 60 + corpo : -60) : p[1] + corpo * 0.35, corpo, cor: letra(c), em: em - 1, passo: Math.min(0.6, 9 / letras_(w.texto!)), de: 80, sai: c.ate - 10 + 0.4 * i, passoSai: Math.min(0.2, 4 / letras_(w.texto!)) });
      });
      f.pecas.unshift({ tipo: "traco", cor: letra(c), grosso: 5, trechos, ate: c.ate - 4 }); pulsa(F(itens.at(-1)!.em) + B, c.ate - 6);
    },
    assina(c) {
      const nome = c.texto!, bloco = deitado ? 980 : 820, corpo = cabe(nome, bloco, 214, 700, 0.335), largo = (larguraEm(regra, nome, familia, 700).largo + 0.335) * corpo, x = cx - largo / 2, linhas = c.itens ?? [], y = cy - 32 - (linhas.length - 1) * 10;
      const Z = c.de, D = c.ate, some = { sai: D - 8.2, saida: "some" as const, duraSai: 5 }, bate = linhas.flatMap(q => { const e = F(q.em) + 13.5; return [{ em: e - 6, z: 1 }, { em: e + 9, z: 1.05 }, { em: e + 24, z: 1 }]; }).sort((p, q) => p.em - q.em).filter((q, i, l) => !i || q.em > l[i - 1]!.em + 1);
      const p = escreve({ texto: nome, x, y, corpo, cor: letra(c), em: Z, passo: 0.85, ...some, ...(bate.length ? { respira: bate } : {}) }), final = morada(regra, inteira(p), "fim");
      vai(Z + 4.2, final, { dura: 3.9, alto: 79, jeito: "freia" });
      let ultimo = Z + 4.2;
      linhas.forEach((q, k) => {
        const c0 = cabe(q.texto!, Math.max(largo * 1.06, deitado ? 760 : 700), 60, 600), yl = y + 118 + k * 94, em = F(q.em), ls = [...q.texto!], w = escreve({ texto: q.texto!, x: x + 4, y: yl, corpo: c0, cor: letra(c), peso: k ? 500 : 600, em, passo: 0.36, de: 55, ...some }), t = inteira(w);
        const site = ls.findIndex((ch, i) => ch === "." && /\S/.test(ls[i + 1] ?? "")), is = ls.flatMap((ch, i) => (ch === "i" ? [i] : [])), r = 0.12 * c0;
        let pousos: Morada[];
        if (site >= 0) { const b = caixaEm(regra, ".", familia, t.peso), m = larguraEm(regra, q.texto!, familia, t.peso); pousos = [{ jeito: "letra", i: site, x: t.x + (m.xs[site]! + (b.e + b.d) / 2) * c0, y: yl - ((b.t - b.b) / 2) * c0, r }]; w.pinta = { i: site, em: em + 14 }; }
        else if (is.length) pousos = [...new Set([is[0]!, is.at(-1)!])].map(i => ({ ...pingoEm(regra, t, i), r }));
        else pousos = [{ jeito: "fim", i: 0, x: t.x + (larguraEm(regra, q.texto!, familia, t.peso).largo * c0) / 2, y: yl - 0.95 * c0, r }];
        pousos.forEach((m, j) => { const quando = em + 13.5 + B * j, sai = quando + 8; if (m.jeito === "pingo") w.pingo = [...(w.pingo ?? []), { i: m.i, fora: [[quando - 1, sai]] }]; vai(quando, m, { dura: 7.2, alto: 105, jeito: "quica" }); ultimo = quando; });
      });
      let t = ultimo + 23;
      if (linhas.length && t < D - 26) vai(t, final, { dura: 10, alto: 176, jeito: "quica", amassa: 0.25 }); else t = ultimo;
      for (t += B; t < D - 24; t += B) vai(t, final, { dura: 6.8, alto: 62, jeito: "quica", amassa: 0.35 });
      for (const q of [25, 21.8, 19.2, 16.2]) if (D - q > t - B + 4 && D - q - 3.4 > (f.passos.at(-1)?.em ?? 0) - 0.1) vai(D - q, final, { dura: 3, alto: 20, jeito: "quica", anel: 0 });
      f.camera.push({ em: Z + 60, z: 1 }, { em: D - 12, z: 1.022 }, { em: D - 5, z: 1 });
    },
  };
  function ondas(c: Item[], ck: Cena) { return [...c.map((q, i) => ({ em: F(q.em) - 2.8, cor: q.cor!, ...(i ? (i === 1 ? { inteira: 6 } : {}) : { inteira: 60 }) })), { em: ck.ate - 13.8, cor: "#efeeec" }]; }

  lista.forEach((c, i) => {
    const antes = lista[i - 1], era = antes ? (DEIXA[antes.jeito] ?? antes.chao) : undefined;
    // chão novo: o ponto se abre até ser o chão; quando o som vem de um corte, a câmera já mergulhou no escuro
    if (era !== c.chao) f.fundo = f.fundo.filter(q => q.em < c.de - 3);
    if (era !== c.chao) f.fundo.push(!i || (c.jeito === "som" && c.antes === "corta") ? { em: i ? c.de + 0.6 : -9, chao: c.chao } : { em: c.de - 3, chao: c.chao, abre: 8 });
    POE[c.jeito](c);
  });
  f.passos.sort((a, b) => a.em - b.em);
  const primeiro = f.passos[0]!, casa = { x: primeiro.x, y: primeiro.y, r: primeiro.r ?? 23 };
  f.passos.unshift({ em: -1, ...casa, anel: 0 });
  const some = D - 8.2, fica = 1e6;
  for (const p of f.pecas) {
    if (p.tipo === "palavra") {
      if (p.sai === undefined || p.sai < ultima.de || p.sai < D - 24) continue;
      if (!volta) { p.sai = undefined; continue; }
      p.sai = some; p.saida = "some"; p.duraSai = 5;
    } else if (!volta && p.ate > D - 12 && p.tipo !== "bloco") p.ate = fica;
  }
  if (volta) {
    const chao = lista[0]!.chao;
    f.fundo = f.fundo.filter(q => q.em < D - 7);
    if (chao !== f.fundo.at(-1)?.chao) f.fundo.push({ em: D - 7, chao, abre: 6 });
    f.passos = f.passos.filter(p => p.em < D - 6);
    vai(D - 3, casa, { dura: 6.2, alto: 200, jeito: "quica", anel: 0, amassa: 0.22 });
  }
  f.camera.sort((a, b) => a.em - b.em); f.fundo.sort((a, b) => a.em - b.em);
  // dois saltos nunca se atropelam: o de depois encurta
  f.passos.forEach((p, i) => { const a = f.passos[i - 1]; if (a) p.dura = Math.max(0.3, Math.min(p.dura ?? 6, p.em - a.em - 0.02)); });
  return f;
};
