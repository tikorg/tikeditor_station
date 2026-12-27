/* A CONTA DO FILME QUE SE TRANSFORMA. Uma forma só (`f`) atravessa o filme: cada cena do pedido diz no que ela vira
   (`jeito`), e o que nasce dela numa cena se funde nela no começo da seguinte. Por isso QUALQUER ordem emenda.
   Tudo aqui é número: nenhum React, para os testes montarem todos os pares. Um jeito novo é uma função em `POE`. */

/** O que uma forma muda numa cena, e a cena: as de `transforma.tsx`, ditas aqui para os testes lerem este arquivo sozinho. */
export type Muda = { x?: number; y?: number; l?: number; a?: number; raio?: number; giro?: number; cor?: string; opaca?: number; luz?: number; vidro?: number; sombra?: number; z?: number; nasce?: string; funde?: string; atraso?: number };
export type Cena = { em: number; dura?: number; curva?: "mola" | "expo" | "saida" | "entrada" | "meio" | "freia" | "corte"; formas: Record<string, Muda> };

export type Jeito = "palavra" | "roleta" | "conversa" | "cobre" | "grade" | "lista" | "barras" | "enche" | "lados" | "cartao" | "desenha" | "passos" | "sublinha" | "assina";
export type Item = { texto?: string; valor?: number };
export type CenaDoPedido = { em: number; jeito: Jeito; fina?: string; forte?: string; itens?: Item[]; numero?: string; valor?: number; desenho?: string };
export type Dados = { cenas?: CenaDoPedido[] };
export type Cores = { marca: string; noite: string; vazia: string; meia: string; sobre: string };
export type Quadro = { W: number; H: number; cobre: Muda };

/** Um texto por cima das formas, ou (com `casa`) dentro de uma delas. `esquerda`: ele começa em `x`, em vez de ter o meio ali. */
export type Texto = { em: number; sai?: number; fina?: string; forte?: string; x: number; y: number; corpo: number; largura: number; cor: string; entra?: "sobe" | "foco"; casa?: string; esquerda?: boolean };
export type Filme = {
  cenas: Cena[];
  textos: Texto[];
  roletas: { em: number; dura: number; sai?: number; itens: string[]; y: number; passo: number; corpo: number }[];
  riscos: { em: number; sai?: number; y: number; l: number }[];
  desenhos: { em: number; sai?: number; nome: string }[];
  /** quem pula, e em que segundo */
  pulos: Record<string, number>;
  /** os três pontos de quem está digitando */
  digita: { em: number; ate: number; ids: string[] }[];
};

/** Quantos itens o jeito aceita (sem linha aqui: nenhum). */
export const ITENS: Partial<Record<Jeito, [min: number, max: number]>> = { roleta: [2, 8], grade: [2, 12], lista: [2, 5], barras: [2, 5], lados: [2, 2], passos: [2, 5] };
const letras = (c: CenaDoPedido) => (c.fina ?? "").length + (c.forte ?? "").length;
/** O tempo de a letra chegar e ser lida uma vez. */
const ler = (n: number) => 0.6 + n * 0.026 + Math.max(0.5, n * 0.035);
/** O menor tempo de cada cena, em segundos. */
export const minimo = (c: CenaDoPedido): number => {
  const n = c.itens?.length ?? 0;
  const dela = { palavra: 1.3, roleta: 2.4, conversa: 1.7, cobre: 1.3, grade: 1.5 + n * 0.08, lista: 1.1 + n * 0.35, barras: 1.5 + n * 0.15, enche: 2, lados: 2, cartao: 1.6, desenha: 1.6, passos: 1 + n * 0.45, sublinha: 1.4, assina: 1.4 }[c.jeito];
  return Math.round(Math.max(dela, ler(letras(c))) * 100) / 100;
};

/** Uma frase comprida só em `forte` caberia encolhida numa linha: ela se parte na palavra mais perto do meio. */
const emDuas = (c: { fina?: string; forte?: string }): { fina?: string; forte?: string } => {
  const f = (c.forte ?? "").trim();
  if (c.fina || f.length <= 16 || !f.includes(" ")) return {};
  const vaos = [...f.matchAll(/ /g)].map(m => m.index!);
  const corte = vaos.reduce((a, b) => (Math.abs(b - f.length / 2) < Math.abs(a - f.length / 2) ? b : a));
  return { fina: f.slice(0, corte), forte: f.slice(corte + 1) };
};
/** A cena como a conta a lê: um item escrito só como palavra ("6h") é o texto dele, e a frase comprida vem em duas linhas. */
export const lida = (c: Omit<CenaDoPedido, "itens"> & { itens?: (Item | string | number)[] }): CenaDoPedido =>
  ({ ...c, ...emDuas(c), ...(c.itens ? { itens: c.itens.map(i => (typeof i === "object" ? i : { texto: String(i) })) } : {}) }) as CenaDoPedido;

/** O que está errado na lista, em frases que dizem o que mudar. */
export const erros = (d: Dados, ate: number, icones: Record<string, unknown>): string[] => {
  const cenas = d.cenas ?? [];
  if (!cenas.length) return ["escreva `cenas`: [{ em, jeito, … }]"];
  const ruim: string[] = [];
  cenas.forEach((c, i) => {
    const onde = `cena ${i + 1} (${c.jeito})`;
    if (!(c.jeito in POE)) return void ruim.push(`cena ${i + 1}: o jeito "${c.jeito}" não existe. Há: ${Object.keys(POE).join(", ")}`);
    if (!Number.isFinite(c.em)) return void ruim.push(`${onde}: diga o segundo dela em \`em\``);
    const fim = cenas[i + 1]?.em ?? ate;
    const precisa = minimo(c);
    if (fim - c.em < precisa - 0.011) ruim.push(`${onde}: tem ${(fim - c.em).toFixed(2)} s e precisa de ${precisa.toFixed(2)}. Afaste a seguinte, ou corte texto`);
    const quantos = ITENS[c.jeito];
    const n = c.itens?.length ?? 0;
    if (quantos && (n < quantos[0] || n > quantos[1])) ruim.push(`${onde}: \`itens\` vai de ${quantos[0]} a ${quantos[1]}, e veio ${n}`);
    const mudo = c.itens?.findIndex(x => !String(x.texto ?? "").trim()) ?? -1;
    if (quantos && mudo >= 0) ruim.push(`${onde}: o item ${mudo + 1} não tem palavra. Cada um é { "texto": "…" }`);
    const comprido = c.jeito === "grade" ? c.itens?.find(x => (x.texto ?? "").length > 14) : undefined;
    if (comprido) ruim.push(`${onde}: "${comprido.texto}" não se lê numa casa (até 14 letras). Encurte, ou use \`lista\``);
    if (c.jeito === "barras" && c.itens?.some(x => !(Number(x.valor) > 0))) ruim.push(`${onde}: cada item precisa de um \`valor\` maior que zero`);
    if (c.jeito === "enche" && !(Number(c.valor) > 0 && Number(c.valor) <= 100)) ruim.push(`${onde}: \`valor\` é a parte cheia, de 1 a 100`);
    if (c.jeito === "cartao" && !c.numero) ruim.push(`${onde}: diga em \`numero\` o que vai grande no cartão`);
    if (c.jeito === "desenha" && !(c.desenho && c.desenho in icones)) ruim.push(`${onde}: \`desenho\` é o nome de um ícone da biblioteca, e "${c.desenho ?? ""}" não é`);
    if (["palavra", "cobre", "sublinha", "assina"].includes(c.jeito) && !c.forte) ruim.push(`${onde}: diga a palavra dela em \`forte\``);
  });
  if (cenas[0] && Math.abs(cenas[0].em) > 0.011) ruim.push("a primeira cena começa no segundo 0 do cartão");
  return ruim;
};

type Onde = { c: CenaDoPedido; n: number; em: number; sai?: number; dura: number; q: Quadro; cor: Cores; topo: number; meio: number; alto: number; largo: number; corpo: number };
type Peca = {
  /** no que a forma vira */
  f: Muda;
  /** quanto ela leva, e em que curva */
  vai?: number;
  curva?: Cena["curva"];
  /** o que vem depois, em segundos da cena */
  depois?: Cena[];
  textos?: Texto[];
} & Partial<Pick<Filme, "roletas" | "riscos" | "desenhos" | "pulos" | "digita">>;

/** Toda pose é inteira: a forma chega de qualquer cena sem trazer nada da anterior. */
const pose = (cor: string, x: number, y: number, l: number, a: number, raio = Math.min(l, a) / 2, mais: Muda = {}): Muda => ({ x, y, l, a, raio, giro: 0, cor, opaca: 1, luz: 0, vidro: 0, sombra: 0, z: 5, ...mais });
const VAO = 26;
/** A frase da cena, em cima do que a forma faz. */
const emCima = (o: Onde): Texto[] => (letras(o.c) ? [{ em: o.em + 0.3, sai: o.sai, fina: o.c.fina, forte: o.c.forte, x: 0, y: o.topo, corpo: o.corpo, largura: o.largo, cor: "#ffffff" }] : []);
/** A frase da cena, no meio do quadro. */
const noMeio = (o: Onde, corpo: number, mais: Partial<Texto> = {}): Texto => ({ em: o.em + 0.3, sai: o.sai, fina: o.c.fina, forte: o.c.forte, x: 0, y: 0, corpo, largura: o.largo * 0.86, cor: "#ffffff", ...mais });
const dentro = (o: Onde, casa: string, em: number, texto: string | undefined, l: number, corpo: number, cor = "#ffffff", y = 0): Texto[] => (texto ? [{ em, sai: o.sai, forte: texto, x: 0, y, corpo, largura: l * 0.84, cor, casa }] : []);
const canto = (o: Onde, corpo: number) => ({ x: Math.min(o.q.W * 0.33, 440), y: -(corpo * 0.95 + 70) });

const POE: Record<Jeito, (o: Onde) => Peca> = {
  // o ponto ao lado da palavra: a cena mais quieta
  palavra: o => {
    const corpo = Math.min(270, o.q.H * 0.18);
    const { x, y } = canto(o, corpo);
    return { f: pose(o.cor.marca, x, y, 84, 84), textos: [noMeio(o, corpo)] };
  },
  // a janela em que as respostas giram, e param na última
  roleta: o => {
    const corpo = o.q.W > o.q.H ? 76 : 92;
    const itens = (o.c.itens ?? []).map(i => i.texto ?? "");
    return { f: pose(o.cor.marca, 0, o.meio, Math.min(780, o.largo), corpo * 1.9, 50, { vidro: 1 }), textos: emCima(o), roletas: [{ em: o.em + 0.35, dura: Math.min(1.9, o.dura - 0.9), sai: o.sai, itens, y: o.meio, passo: corpo * 1.6, corpo }] };
  },
  // a bolha de quem está respondendo: três pontos saem dela
  conversa: o => {
    const y = -Math.min(200, o.q.H * 0.13);
    const ids = [0, 1, 2].map(i => `c${o.n}_${i}`);
    return {
      f: pose("#ffffff", 0, y, 330, 170, 85, { z: 4 }),
      depois: [{ em: o.em + 0.25, dura: 0.5, curva: "mola", formas: Object.fromEntries(ids.map((id, i) => [id, { nasce: "f", ...pose(i === 1 ? o.cor.marca : o.cor.noite, (i - 1) * 76, y, 40, 40, 20, { z: 6 }) }])) }],
      textos: [noMeio(o, o.corpo, { y: y + 125 + o.corpo * 0.95 })],
      digita: [{ em: o.em + 0.65, ate: o.em + o.dura, ids }],
    };
  },
  // a forma cobre o quadro e é o chão da palavra
  cobre: o => ({ f: { ...pose(o.cor.marca, 0, 0, 0, 0), ...o.q.cobre, z: 9 }, vai: 0.65, curva: "meio", textos: [noMeio(o, Math.min(290, o.q.H * 0.2), { cor: o.cor.sobre, entra: "foco" })] }),
  // ela é uma casa, e dela saem as outras, que se enchem uma a uma
  grade: o => {
    const itens = o.c.itens ?? [];
    const n = itens.length;
    const deitado = o.q.W > o.q.H;
    const colunas = deitado ? (n <= 5 ? n : Math.ceil(n / 2)) : n <= 4 ? 2 : 3;
    const linhas = Math.ceil(n / colunas);
    const lado = Math.min(deitado ? 230 : 300, (o.largo - (colunas - 1) * VAO) / colunas, (o.alto - (linhas - 1) * VAO) / linhas);
    const casa = (i: number) => {
      const linha = Math.floor(i / colunas);
      const nela = linha === linhas - 1 ? n - linha * colunas : colunas;
      return { x: ((i % colunas) - (nela - 1) / 2) * (lado + VAO), y: o.meio + (linha - (linhas - 1) / 2) * (lado + VAO) };
    };
    const mae = Math.floor((n - 1) / 2);
    const id = (i: number) => (i === mae ? "f" : `c${o.n}_${i}`);
    const outras = itens.map((_, i) => i).filter(i => i !== mae);
    const longe = (i: number) => Math.hypot(casa(i).x - casa(mae).x, casa(i).y - casa(mae).y) / (lado + VAO);
    const passo = Math.min(0.12, (o.dura - 1.3) / n);
    const enche = (i: number) => o.em + 0.85 + outras.indexOf(i) * passo;
    return {
      f: pose(o.cor.marca, casa(mae).x, casa(mae).y, lado, lado, lado * 0.2),
      curva: "meio",
      depois: [
        { em: o.em + 0.3, dura: 0.5, curva: "mola", formas: Object.fromEntries(outras.map(i => [id(i), { nasce: "f", ...pose(o.cor.vazia, casa(i).x, casa(i).y, lado, lado, lado * 0.2, { z: 1 }), atraso: longe(i) * 0.05 }])) },
        ...outras.map(i => ({ em: enche(i), dura: 0.22, curva: "saida" as const, formas: { [id(i)]: { cor: o.cor.marca } } })),
      ],
      textos: [...emCima(o), ...itens.flatMap((x, i) => dentro(o, id(i), o.em + 0.4 + longe(i) * 0.06, x.texto, lado, Math.min(56, lado * 0.27), o.cor.sobre))],
      pulos: Object.fromEntries(outras.map(i => [id(i), enche(i)])),
    };
  },
  // ela é a primeira linha, e as outras descem de dentro dela
  lista: o => {
    const itens = o.c.itens ?? [];
    const n = itens.length;
    const a = Math.min(160, (o.alto - (n - 1) * VAO) / n);
    const l = Math.min(o.largo, 940);
    const y = (i: number) => o.meio + (i - (n - 1) / 2) * (a + VAO);
    const passo = Math.min(0.45, (o.dura - 0.9) / n);
    return {
      f: pose(o.cor.marca, 0, y(0), l, a),
      depois: itens.slice(1).map((_, i) => ({ em: o.em + 0.4 + i * passo, dura: 0.5, curva: "mola" as const, formas: { [`c${o.n}_${i + 1}`]: { nasce: i ? `c${o.n}_${i}` : "f", ...pose(o.cor.meia, 0, y(i + 1), l, a, a / 2, { z: 4 - i }) } } })),
      textos: [...emCima(o), ...itens.flatMap((x, i) => dentro(o, i ? `c${o.n}_${i}` : "f", o.em + 0.4 + i * passo, x.texto, l, a * 0.42, i ? "#ffffff" : o.cor.sobre))],
    };
  },
  // ela se parte em barras, cada uma do tamanho do seu número
  barras: o => {
    const itens = o.c.itens ?? [];
    const n = itens.length;
    const maior = Math.max(...itens.map(i => Number(i.valor) || 0), 1);
    const l = Math.min(190, (o.largo - (n - 1) * 40) / n);
    const chao = o.meio + o.alto / 2 - 70;
    const x = (i: number) => (i - (n - 1) / 2) * (l + 40);
    const a = (i: number) => Math.max(l * 0.3, ((Number(itens[i]!.valor) || 0) / maior) * (o.alto - 80));
    const mae = itens.findIndex(i => Number(i.valor) === maior);
    const de = (cor: string, i: number, alto: number) => pose(cor, x(i), chao - alto / 2, l, alto, Math.min(28, alto / 2), { z: i === mae ? 5 : 3 });
    const outras = itens.map((_, i) => i).filter(i => i !== mae);
    return {
      f: de(o.cor.marca, Math.max(0, mae), l * 0.3),
      depois: [
        { em: o.em + 0.3, dura: 0.4, curva: "saida", formas: Object.fromEntries(outras.map(i => [`c${o.n}_${i}`, { nasce: "f", ...de(o.cor.meia, i, l * 0.3) }])) },
        { em: o.em + 0.75, dura: 0.6, curva: "mola", formas: Object.fromEntries(itens.map((_, i) => [i === mae ? "f" : `c${o.n}_${i}`, { ...de(i === mae ? o.cor.marca : o.cor.meia, i, a(i)), atraso: i * 0.1 }])) },
      ],
      textos: [...emCima(o), ...itens.map((item, i) => ({ em: o.em + 0.6 + i * 0.1, sai: o.sai, forte: item.texto, x: x(i), y: chao + 42, corpo: 44, largura: l + 30, cor: "#ffffff" }))],
    };
  },
  // ela corre dentro de um trilho até a parte dela
  enche: o => {
    const l = Math.min(o.largo, 940);
    const a = 110;
    const cheio = Math.max(a, (l * (Number(o.c.valor) || 0)) / 100);
    const de = (largo: number) => pose(o.cor.marca, -l / 2 + largo / 2, o.meio, largo, a);
    return {
      f: de(a),
      depois: [
        { em: o.em + 0.3, dura: 0.45, curva: "expo", formas: { [`c${o.n}_0`]: { nasce: "f", ...pose(o.cor.vazia, 0, o.meio, l, a, a / 2, { z: 1 }) } } },
        { em: o.em + 0.8, dura: Math.min(1, o.dura - 1), curva: "meio", formas: { f: de(cheio) } },
      ],
      textos: [...emCima(o), ...(o.c.numero ? [{ em: o.em + 1.1, sai: o.sai, forte: o.c.numero, x: 0, y: o.meio + a / 2 + o.corpo * 0.7, corpo: o.corpo, largura: l, cor: "#ffffff" }] : [])],
    };
  },
  // ela se parte em duas: o antes, e o depois na cor da marca
  lados: o => {
    const deitado = o.q.W > o.q.H;
    const [l, a] = deitado ? [(o.largo - 40) / 2, o.alto] : [Math.min(o.largo, 900), (o.alto - 40) / 2];
    const onde = (s: number) => (deitado ? { x: (s * (l + 40)) / 2, y: o.meio } : { x: 0, y: o.meio + (s * (a + 40)) / 2 });
    const [antes, depois] = o.c.itens ?? [];
    const lado = (cor: string, s: number, z: number) => pose(cor, onde(s).x, onde(s).y, l, a, 54, { z });
    return {
      f: lado(o.cor.marca, -1, 5),
      depois: [
        { em: o.em + 0.4, dura: 0.6, curva: "mola", formas: { f: lado(o.cor.marca, 1, 5), [`c${o.n}_0`]: { nasce: "f", ...lado(o.cor.meia, -1, 3) } } },
      ],
      textos: [...emCima(o), ...dentro(o, `c${o.n}_0`, o.em + 0.6, antes?.texto, l, Math.min(110, a * 0.3)), ...dentro(o, "f", o.em + 1, depois?.texto, l, Math.min(110, a * 0.3), o.cor.sobre)],
    };
  },
  // ela é um cartão com uma coisa grande dentro: o preço, a data, a vaga
  cartao: o => {
    const l = Math.min(o.largo, 860);
    const a = Math.min(o.alto, 460);
    return { f: pose(o.cor.marca, 0, o.meio, l, a, 60, { sombra: 1 }), curva: "mola", textos: [...emCima(o), ...dentro(o, "f", o.em + 0.4, o.c.numero, l, Math.min(210, a * 0.5), o.cor.sobre)] };
  },
  // ela é o fundo redondo de um desenho que se risca
  desenha: o => {
    const l = Math.min(o.alto, 440);
    return { f: pose(o.cor.marca, 0, o.meio, l, l), curva: "mola", textos: emCima(o), desenhos: [{ em: o.em + 0.35, sai: o.sai, nome: o.c.desenho ?? "" }] };
  },
  // ela anda de parada em parada e deixa uma marca em cada
  passos: o => {
    const itens = o.c.itens ?? [];
    const n = itens.length;
    const deitado = o.q.W > o.q.H;
    const vao = deitado ? o.largo / n : Math.min(190, o.alto / n);
    const casa = (i: number) => (deitado ? { x: (i - (n - 1) / 2) * vao, y: o.meio } : { x: -o.largo / 2 + 60, y: o.meio + (i - (n - 1) / 2) * vao });
    const passo = Math.min(0.7, (o.dura - 0.8) / n);
    const quando = (i: number) => o.em + 0.35 + i * passo;
    const bola = (i: number) => pose(o.cor.marca, casa(i).x, casa(i).y, 92, 92);
    return {
      f: bola(0),
      vai: 0.4,
      depois: itens.slice(1).map((_, i) => ({ em: quando(i + 1) - 0.1, dura: Math.min(0.4, passo), curva: "meio" as const, formas: { f: bola(i + 1), [`c${o.n}_${i}`]: { nasce: "f", ...pose(o.cor.meia, casa(i).x, casa(i).y, 56, 56, 28, { z: 2 }) } } })),
      textos: [...emCima(o), ...itens.map((x, i) => (deitado
        ? { em: quando(i) + 0.1, sai: o.sai, forte: x.texto, x: casa(i).x, y: o.meio + 110, corpo: 60, largura: vao * 0.9, cor: "#ffffff" }
        : { em: quando(i) + 0.1, sai: o.sai, forte: x.texto, x: casa(i).x + 84, y: casa(i).y, corpo: 76, largura: o.largo - 170, cor: "#ffffff", esquerda: true }))],
    };
  },
  // ela é o traço debaixo da palavra que fecha a ideia
  sublinha: o => {
    const corpo = Math.min(230, o.q.H * 0.17);
    return { f: pose(o.cor.marca, 0, corpo * (o.c.fina ? 0.95 : 0.62) + 40, Math.min(640, o.largo), 12), textos: [noMeio(o, corpo)] };
  },
  // o nome, com o ponto e o risco
  assina: o => {
    const corpo = Math.min(240, o.q.H * 0.18);
    const { x, y } = canto(o, corpo);
    return { f: pose(o.cor.marca, x, y, 84, 84), curva: "mola", textos: [noMeio(o, corpo, { entra: "foco" })], riscos: [{ em: o.em + 0.7, sai: o.sai, y: corpo * (o.c.fina ? 0.95 : 0.62) + 20, l: Math.min(520, o.largo) }] };
  },
};
export const JEITOS = Object.keys(POE) as Jeito[];

/** O filme inteiro. `ate`: quanto o cartão dura. `chao`: a cor em que a tela anterior acabou (a forma nasce dela). */
export const monta = (d: Dados, ate: number, q: Quadro, cor: Cores, chao?: string): Filme => {
  const lista = d.cenas ?? [];
  const filme: Filme = { cenas: [], textos: [], roletas: [], riscos: [], desenhos: [], pulos: {}, digita: [] };
  let filhas: string[] = [];
  lista.forEach((c, n) => {
    const espera = !n && chao ? 0.25 : 0;
    const em = c.em + espera;
    const fim = lista[n + 1]?.em;
    const peca = POE[c.jeito]({
      c, n, em, q, cor,
      dura: (fim ?? ate) - em,
      sai: fim === undefined ? undefined : fim - 0.12,
      topo: -q.H * 0.29, meio: q.H * (letras(c) ? 0.13 : 0), alto: q.H * (letras(c) ? 0.46 : 0.7),
      largo: Math.min(q.W * 0.84, 1500), corpo: q.W > q.H ? 120 : Math.min(150, q.H * 0.11),
    });
    if (!n) filme.cenas.push({ em: 0, formas: { f: chao ? { ...pose(chao, 0, 0, 0, 0), ...q.cobre, luz: 0 } : { ...peca.f, l: 0, a: 0, raio: 0 } } });
    // o que nasceu na cena anterior volta para dentro da forma enquanto ela vira a próxima
    filme.cenas.push({ em, dura: peca.vai ?? 0.55, curva: peca.curva ?? "expo", formas: { f: peca.f, ...Object.fromEntries(filhas.map(id => [id, { funde: "f" }])) } });
    const depois = (peca.depois ?? []).slice().sort((a, b) => a.em - b.em);
    filme.cenas.push(...depois);
    filhas = [...new Set(depois.flatMap(x => Object.keys(x.formas)))].filter(id => id !== "f");
    filme.textos.push(...(peca.textos ?? []));
    filme.roletas.push(...(peca.roletas ?? []));
    filme.riscos.push(...(peca.riscos ?? []));
    filme.desenhos.push(...(peca.desenhos ?? []));
    filme.digita.push(...(peca.digita ?? []));
    Object.assign(filme.pulos, peca.pulos);
  });
  return filme;
};
