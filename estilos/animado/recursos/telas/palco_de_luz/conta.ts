/* As contas do palco, sem React e sem memória: o objeto do pedido posto na caixa do palco, os pontos dentro dele, e o que não
   cabe, dito com a cena e o campo a mudar. */

/** O OBJETO, desenhado por quem escreve o pedido, em qualquer caixa: ele é medido e posto no meio do palco. */
export type Objeto = {
  /** o contorno fechado, o `d` de um SVG */ corpo: string;
  /** o que sai de trás dele e some no escuro, em cima (um cabo, um galho, uma veia) */ tubos?: { d: string; grosso: number }[];
  /** os traços finos de dentro */ linhas?: string[];
  /** os pedaços fechados de dentro */ partes?: string[];
  /** os fios soltos que nascem embaixo */ fios?: boolean;
  /** onde mora a luz, na caixa do desenho */ nucleo?: [number, number];
};
export type Jeito = "acende" | "mil" | "medida" | "camadas" | "cartoes" | "corte" | "enche" | "grafico" | "assina";
export type Item = { em: number; texto?: string; desenho?: string | string[]; partes?: number[]; caminhos?: string[]; forte?: boolean };
export type Cena = {
  em: number; jeito: Jeito; aEm?: number; bEm?: number; texto?: string; textos?: string[]; itens?: Item[]; desenho?: string | string[]; vezes?: number;
  numero?: string; palavra?: string; nivel?: number; quantos?: number; valores?: number[]; faixa?: [number, number];
};
export type Topico = { nome: string; em: number; ate: number; desenho?: "pulso" | "onda" | "barra" | "pontos" };
export type Dados = { objeto?: Objeto; cenas?: Cena[]; topicos?: Topico[]; quem?: { em: number; ate: number }[]; /** segundos de uma batida do objeto */ bate?: number };
export type Icones = Record<string, Record<string, unknown>[]>;
export type P = [number, number];

// ---------- um traço de qualquer coisa (o mesmo leitor da tela `ponto`) ----------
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

const compr = (t: P[]) => t.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - t[i - 1]![0], p[1] - t[i - 1]![1]) : 0), 0);
/** `n` lugares igualmente espaçados num traço. */
export const espaca = (t: P[], n: number): P[] => {
  const passo = compr(t) / (n - 1), sai: P[] = [t[0]!];
  let falta = passo;
  for (let i = 1; i < t.length && sai.length < n; i++) {
    let a = t[i - 1]!;
    let d = Math.hypot(t[i]![0] - a[0], t[i]![1] - a[1]);
    while (d >= falta && sai.length < n - 1 && passo > 0) { const u = falta / d; a = [a[0] + (t[i]![0] - a[0]) * u, a[1] + (t[i]![1] - a[1]) * u]; sai.push(a); d -= falta; falta = passo; }
    falta -= d;
  }
  while (sai.length < n) sai.push(t.at(-1)!);
  return sai;
};
export type Caixa = { x0: number; x1: number; y0: number; y1: number };
export const caixaDe = (ts: P[][]): Caixa => ts.flat().reduce((c, [x, y]) => ({ x0: Math.min(c.x0, x), x1: Math.max(c.x1, x), y0: Math.min(c.y0, y), y1: Math.max(c.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
export const escreve = (ts: P[][]) => ts.map(t => `M${t.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`).join("");
/** Dentro do desenho: o furo de uma asa fica de fora. */
export const dentro = (ts: P[][], x: number, y: number) => {
  let sim = false;
  for (const t of ts) for (let i = 0, j = t.length - 1; i < t.length; j = i++) { const [a, b] = [t[i]!, t[j]!]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) sim = !sim; }
  return sim;
};
const lista = (d?: string | string[]) => (Array.isArray(d) ? d : d ? [d] : []);

/** O palco dá ao objeto uma caixa de até 230 × 158, com o meio em (0, 18). */
const LARGO = 230, ALTO = 158, MEIO_Y = 18;
export const COLUNAS = 40, LINHAS = 25;
export type Pronto = {
  caixa: Caixa; corpo: string; tubos: { d: string; grosso: number }[]; linhas: string[];
  partes: { d: string; meio: P; caixa: Caixa }[]; /** de onde nasce cada fio, embaixo */ beira: (x: number) => number;
  fios: boolean; nucleo: P; pontos: P[]; /** um `d` do desenho, na caixa do palco */ leva: (d: string) => P[][];
};
export const prepara = (o: Objeto): Pronto => {
  const bruto = lerTraco(o.corpo ?? ""), b = caixaDe(bruto);
  const e = Math.min(LARGO / Math.max(1e-6, b.x1 - b.x0), ALTO / Math.max(1e-6, b.y1 - b.y0)), mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
  const poe = ([x, y]: P): P => [(x - mx) * e, (y - my) * e + MEIO_Y];
  const leva = (d: string) => lerTraco(d).map(t => t.map(poe));
  const corpo = bruto.map(t => t.map(poe)), caixa = caixaDe(corpo);
  const partes = (o.partes ?? []).map(d => {
    const ts = leva(d), cx = caixaDe(ts);
    return { d: `${escreve(ts)}Z`, caixa: cx, meio: [(cx.x0 + cx.x1) / 2, (cx.y0 + cx.y1) / 2] as P };
  });
  const beira = (x: number) => {
    let y = -Infinity;
    for (const t of corpo) for (let i = 1; i < t.length; i++) { const [p, q] = [t[i - 1]!, t[i]!]; if (p[0] > x !== q[0] > x) y = Math.max(y, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])); }
    return Number.isFinite(y) ? y : caixa.y1;
  };
  // os mil pontos: sempre os mesmos, espalhados por igual
  const pontos: P[] = [];
  for (let i = 0; pontos.length < COLUNAS * LINHAS && i < 60000; i++) {
    const [x, y] = [caixa.x0 + (caixa.x1 - caixa.x0) * ((i * 0.754877666) % 1), caixa.y0 + (caixa.y1 - caixa.y0) * ((i * 0.569840291) % 1)];
    if (dentro(corpo, x, y)) pontos.push([x, y]);
  }
  return { caixa, corpo: `${escreve(corpo)}Z`, tubos: (o.tubos ?? []).map(q => ({ d: escreve(leva(q.d)), grosso: q.grosso * e })), linhas: (o.linhas ?? []).map(d => escreve(leva(d))), partes, beira, fios: !!o.fios, nucleo: o.nucleo ? poe(o.nucleo) : [0, MEIO_Y], pontos, leva };
};
/** Uma coisa ao lado do objeto (um ícone da biblioteca ou o `d` escrito): cada traço, e a caixa de todos. */
export const outra = (d: string | string[] | undefined, icones: Icones) => {
  const cada = lista(d).flatMap(q => (Object.hasOwn(icones, q) ? tracosDe(q, icones).map(t => [t]) : [lerTraco(q)])).filter(ts => ts.length);
  return { cada, caixa: caixaDe(cada.flat()) };
};

/** "R$ 1.200,50" → o que vem antes, o valor, as casas e o que vem depois. */
export const lerNumero = (texto: string, lingua = "pt-BR") => {
  const m = /\d[\d.,\s\u00a0]*\d|\d/.exec(texto);
  if (!m) return null;
  const virgula = lingua.startsWith("en") ? "." : ",", limpo = m[0].replace(virgula === "," ? /[.\s\u00a0]/g : /[,\s\u00a0]/g, ""), [i, f = ""] = limpo.split(virgula);
  return { antes: texto.slice(0, m.index), depois: texto.slice(m.index + m[0].length), valor: Number(`${i}.${f || 0}`), casas: f.length, separa: /[.,\s\u00a0]/.test(m[0].slice(0, f ? -f.length - 1 : undefined)) };
};
/** O número no meio do caminho, escrito como o do fim. */
export const contando = (texto: string, parte: number, lingua = "pt-BR") => {
  const n = lerNumero(texto, lingua);
  if (!n || parte >= 1) return texto;
  return n.antes + (n.valor * parte).toLocaleString(lingua, { minimumFractionDigits: n.casas, maximumFractionDigits: n.casas, useGrouping: n.separa }) + n.depois;
};
/** A linha de uma lista de valores, do primeiro ao último, passando por todos: `u` de 0 a 1, em px do palco. */
export const linhaDe = (valores: number[]) => {
  const [baixo, cima] = [Math.min(0, ...valores), Math.max(0, ...valores)], y = (v: number) => 120 - (320 * (v - baixo)) / Math.max(1e-6, cima - baixo);
  return (u: number) => { const f = Math.max(0, Math.min(1, u)) * (valores.length - 1), i = Math.min(valores.length - 2, Math.floor(f)), k = f - i; return y(valores[i]! + (valores[i + 1]! - valores[i]!) * k * k * (3 - 2 * k)); };
};

// ---------- o que não cabe ----------
/** O mínimo de cada jeito, em segundos, até a cena seguinte. */
export const MINIMO: Record<Jeito, number> = { acende: 1.4, mil: 1.8, medida: 1.6, camadas: 1.4, cartoes: 1.2, corte: 1.6, enche: 1.8, grafico: 1.8, assina: 1.8 };
const tem = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const erros = (d: Dados, em: number, ate: number, icones: Icones = {}, lingua = "pt-BR"): string[] => {
  const l: string[] = [], cenas = d.cenas ?? [], o = d.objeto;
  if (!o?.corpo) return ["falta `objeto.corpo`: o contorno fechado da coisa DESTE pedido, o \"d\" de um SVG (\"M20 10 C… Z\")"];
  const lido = (q: string) => lerTraco(q).length > 0;
  if (!lido(o.corpo)) return ["`objeto.corpo` não é o \"d\" de um SVG: letras de comando e números, sem a etiqueta <path>"];
  const pronto = prepara(o);
  if (pronto.pontos.length < COLUNAS * LINHAS) l.push("`objeto.corpo` quase não tem miolo: desenhe o CONTORNO da coisa, fechado com Z, e não uma linha");
  for (const [campo, ds] of [["partes", o.partes], ["linhas", o.linhas], ["tubos", o.tubos?.map(q => q.d)]] as const) ds?.forEach((q, i) => { if (!lido(q)) l.push(`\`objeto.${campo}\` ${i + 1} não é o "d" de um SVG`); });
  if (d.bate != null && !(d.bate >= 0.4 && d.bate <= 3)) l.push(`\`bate\` ${d.bate}: os segundos de uma batida, de 0.4 a 3; sem ele, o objeto só respira`);
  if (!cenas.length) l.push("`cenas` está vazia: uma por ideia, [{ em, jeito, … }]");
  const partes = o.partes?.length ?? 0;
  cenas.forEach((c, i) => {
    const fim = cenas[i + 1]?.em ?? ate, nome = `cena ${i + 1} (${c.jeito})`, diz = (q: string) => l.push(`${nome}: ${q}`);
    if (!Object.hasOwn(MINIMO, c.jeito)) return void l.push(`cena ${i + 1}: jeito "${c.jeito}" não existe (${Object.keys(MINIMO).join(", ")})`);
    if (!tem(c.em)) return void diz("falta `em`, o segundo em que ela começa");
    if (!i && c.em > em + 0.05) diz(`começa em ${c.em} e o cartão em ${em}: o palco ficaria vazio`);
    if (fim - c.em < MINIMO[c.jeito] - 0.02) diz(`tem ${(fim - c.em).toFixed(1)} s e precisa de ${MINIMO[c.jeito]}`);
    if (i && cenas[i - 1]!.jeito === c.jeito) diz(`a anterior também é \`${c.jeito}\`: a cada frase o objeto vira OUTRA coisa`);
    if (c.jeito === "assina" && i < cenas.length - 1) diz("ela é a última");
    for (const k of ["aEm", "bEm"] as const) if (tem(c[k]) && (c[k]! < c.em || c[k]! > fim)) diz(`\`${k}\` ${c[k]} fica fora dela (de ${c.em} a ${fim.toFixed(1)})`);
    const itens = c.itens ?? [];
    itens.forEach((q, j) => { if (!tem(q?.em) || q.em < c.em - 0.02 || q.em > fim) diz(`item ${j + 1}: \`em\` dentro da cena (de ${c.em} a ${fim.toFixed(1)})`); });
    const desenha = (q: string | string[] | undefined, onde: string) => { if (!outra(q, icones).cada.length) diz(`${onde}: um ícone da biblioteca (${Object.keys(icones).slice(0, 8).join(", ")}…) ou o "d" de um SVG`); };
    if (c.jeito === "mil" && !(c.numero && lerNumero(c.numero, lingua))) diz("`numero` com um número do pedido (\"100.000\", \"R$ 1.200\")");
    if (c.jeito === "medida") { desenha(c.desenho, "`desenho`, a coisa ao lado"); if (c.vezes != null && !(c.vezes >= 0.1 && c.vezes <= 10)) diz(`\`vezes\` ${c.vezes}: quantas vezes a outra coisa é mais alta, de 0.1 a 10`); }
    if (c.jeito === "cartoes") { if (itens.length < 2 || itens.length > 4) diz("`itens`: de 2 a 4, [{ em, texto, desenho }]"); itens.forEach((q, j) => { if (q.desenho) desenha(q.desenho, `item ${j + 1}, \`desenho\``); else if (j >= partes) diz(`item ${j + 1}: sem \`desenho\`, e o objeto não tem a parte ${j + 1}`); }); }
    if (c.jeito === "corte") {
      if (!partes) diz("o objeto não tem `partes`: sem elas não há o que abrir");
      if (!itens.length || itens.length > 4) diz("`itens`: de 1 a 4, [{ em, partes: [0], caminhos: [\"M…\"] }]");
      itens.forEach((q, j) => { if (!q.partes?.length || q.partes.some(n => !(n >= 0 && n < partes))) diz(`item ${j + 1}: \`partes\` são os números delas no objeto, de 0 a ${partes - 1}`); q.caminhos?.forEach(k => { if (!lido(k)) diz(`item ${j + 1}: um dos \`caminhos\` não é o "d" de um SVG`); }); });
    }
    if (c.jeito === "enche") { if (!c.textos?.[0]) diz("`textos`: a quantidade do copo e, com `bEm`, a das garrafas"); if (tem(c.bEm) && !c.textos?.[1]) diz("com `bEm`, `textos` tem as duas quantidades"); if (c.quantos != null && !(c.quantos >= 2 && c.quantos <= 8)) diz("`quantos`: de 2 a 8 garrafas"); }
    if (c.jeito === "grafico") {
      if (c.valores ? c.valores.length < 3 || c.valores.length > 24 || !c.valores.every(tem) : c.desenho !== "pulso") diz("`valores`: de 3 a 24 números do pedido (ou `desenho`: \"pulso\", a linha de um coração)");
      if (c.faixa && !(c.faixa[0] >= 0 && c.faixa[1] <= 1 && c.faixa[1] - c.faixa[0] >= 0.05)) diz("`faixa`: [de, ate], partes da linha, de 0 a 1");
    }
    if (c.jeito === "assina" && !c.numero && !c.palavra) diz("`numero` ou `palavra`: o que fica aceso no fim");
    if (c.palavra && c.palavra.length > 14) diz("`palavra` tem mais de 14 letras: ela enche o palco");
  });
  const t = d.topicos ?? [];
  if (t.length === 1 || t.length > 5) l.push("`topicos`: de 2 a 5 assuntos, ou nenhum");
  t.forEach((q, i) => { if (!q.nome || q.nome.length > 11) l.push(`assunto ${i + 1}: \`nome\` curto, até 11 letras`); if (!(q.ate > q.em)) l.push(`assunto ${i + 1}: \`ate\` depois de \`em\``); });
  (d.quem ?? []).forEach((q, i) => { if (!(q.ate - q.em >= 1.2)) l.push(`\`quem\` ${i + 1}: quem apresenta fica pelo menos 1,2 s`); });
  return l;
};
