/* A conta da PASTA QUE SE ENCHE: das cenas do pedido aos segundos e aos lugares de cada coisa. Nada aqui desenha nem guarda memória:
   qualquer quadro se calcula sozinho. O filme é a lista `cenas`, na ordem de quem escreve; dentro de uma cena o tempo conta do
   começo dela (`s`), as entradas têm sempre a mesma velocidade, e o que sobra de tempo fica na espera, nunca na entrada. */

export type Jeito = "enche" | "pastas" | "confere" | "mural" | "folhas" | "compara" | "assina";
export type Chao = "escuro" | "claro" | "marca";
export type Item = { em?: number; texto?: string; linha?: string; icone?: string; midia?: string };
export type CenaDoPedido = {
  em: number; jeito: Jeito; texto?: string; /** a linha pequena */ linha?: string; /** "R$ 40 mil", "100+": corre até ele */ numero?: string;
  itens?: Item[]; /** o `texto` do item que vence, ou é escolhido */ forte?: string; /** quando ele é escolhido */ forteEm?: number; chao?: Chao;
};
export type Dados = { cenas?: CenaDoPedido[] };
export type Cena = CenaDoPedido & { i: number; de: number; ate: number; dura: number; chao: Chao; antes?: Jeito; depois?: Jeito };
export type Regiao = { x: number; y: number; w: number; h: number };

// ---------- as curvas ----------
export const pr = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const suave = (x: number) => x * x * (3 - 2 * x);
export const sai = (x: number) => 1 - Math.pow(1 - x, 3);
export const entra = (x: number) => x * x * x;
export const vai = (a: number, b: number, x: number) => a + (b - a) * x;
/** Uma mola que passa um pouco do lugar e volta. `x` em segundos. */
export const mola = (x: number, k = 9, w = 15) => (x <= 0 ? 0 : 1 - Math.exp(-k * x) * Math.cos(w * x));
/** O tranco de quem engoliu alguma coisa: zero, sobe, volta. `x` em segundos. */
export const tranco = (x: number) => (x <= 0 || x > 0.7 ? 0 : Math.exp(-7 * x) * Math.sin(17 * x));
/** Um número entre 0 e 1 que é sempre o mesmo para a mesma casa. */
export const acaso = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };

const tem = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// ---------- as cenas ----------
/** As cenas em ordem, cada uma até a seguinte, em segundos do cartão, com o chão dela. */
export const cenas = (d: Dados, ate: number): Cena[] => {
  const l = (d.cenas ?? []).filter(c => c && tem(c.em)).sort((a, b) => a.em - b.em);
  let chao: Chao = "escuro";
  return l.map((c, i) => {
    chao = c.chao ?? chao;
    const de = i ? c.em : 0, fim = l[i + 1]?.em ?? ate;
    return { ...c, i, de, ate: fim, dura: fim - de, chao, ...(i ? { antes: l[i - 1]!.jeito } : {}), ...(l[i + 1] ? { depois: l[i + 1]!.jeito } : {}) };
  });
};

/** O texto de uma escolha, sem maiúscula nem espaço que sobre. */
const igual = (a?: string, b?: string) => !!a && !!b && a.trim().toLocaleLowerCase("pt-BR") === b.trim().toLocaleLowerCase("pt-BR");
/** O item que `forte` nomeia; sem ele, -1. */
export const escolhido = (c: CenaDoPedido) => (c.itens ?? []).findIndex(it => igual(it.texto, c.forte));

/** `enche`: do item na mão até a boca da pasta. */
export const NA_MAO = 0.7, CAI = 0.36;
/** `pastas`: o clique, a grade pronta, e quanto o mergulho leva. */
export const CLIQUE = 0.7, GRADE = 1.35, MERGULHO = 0.5;
/** `mural`: quanto a câmera leva para se afastar e para mergulhar. */
export const AFASTA = 1.1, CHEGA = 0.8;
/** `folhas`: a primeira folha parada, e o número pronto. */
export const ESTOURO = 0.45, CONTADO = 1.7;

const n = (c: CenaDoPedido) => c.itens?.length ?? 0;
/** O mínimo de cada cena, em segundos: a entrada, o que ela faz e um tempo de ler. */
export const MINIMO: Record<Jeito, (c: CenaDoPedido) => number> = {
  enche: c => 1.7 + 0.45 * n(c), pastas: c => (c.forte ? 3 : 2.3), confere: c => 1.6 + 0.35 * n(c), mural: c => (c.forte ? 4 : 2.6),
  folhas: () => 2.8, compara: () => 2, assina: () => 2.6,
};
const ITENS: Record<Jeito, [number, number]> = { enche: [2, 10], pastas: [4, 24], confere: [2, 9], mural: [3, 16], folhas: [2, 10], compara: [2, 2], assina: [0, 8] };
/** As cenas em que cada item entra na palavra dele. */
const NA_FALA: Jeito[] = ["enche", "confere"];

/** O que quebraria o filme, dito com a cena e o campo a mudar. */
export const erros = (d: Dados, ate: number, icones: Record<string, unknown> = {}): string[] => {
  const l: string[] = [], cs = cenas(d, ate);
  if (!cs.length) return ["`cenas` está vazia: uma cena por ideia, [{ em, jeito, texto, itens }]"];
  for (const c of cs) {
    const nome = `cena ${c.i + 1} (${c.jeito})`, pede = MINIMO[c.jeito]?.(c), itens = c.itens ?? [];
    if (pede === undefined) { l.push(`cena ${c.i + 1}: jeito "${c.jeito}" não existe (${Object.keys(MINIMO).join(", ")})`); continue; }
    if (c.dura < pede - 0.02) l.push(`${nome} tem ${c.dura.toFixed(2)} s e precisa de ${pede.toFixed(2)}`);
    const [de, a] = ITENS[c.jeito];
    if (itens.length < de || itens.length > a) l.push(`${nome}: ${de === a ? de : `de ${de} a ${a}`} \`itens\`, e tem ${itens.length}`);
    if (["enche", "pastas", "confere", "assina"].includes(c.jeito) && !c.texto) l.push(`${nome}: falta \`texto\``);
    if (c.jeito === "folhas" && !c.numero) l.push(`${nome}: falta \`numero\` (quantas são)`);
    if (c.numero && !/\d/.test(c.numero)) l.push(`${nome}: \`numero\` precisa de um número ("120", "R$ 40 mil")`);
    if (c.forte && escolhido(c) < 0) l.push(`${nome}: \`forte\` "${c.forte}" não é o \`texto\` de nenhum item`);
    if (c.forteEm !== undefined && !c.forte) l.push(`${nome}: \`forteEm\` sem \`forte\``);
    // o mergulho e o som dele nascem deste segundo
    if (c.forte && c.forteEm === undefined && (c.jeito === "pastas" || c.jeito === "mural")) l.push(`${nome}: falta \`forteEm\`, o segundo em que "${c.forte}" é ${c.jeito === "mural" ? "escolhida" : "clicada"}: o mergulho e o som saem dele`);
    if (tem(c.forteEm) && c.forte) {
      const cedo = c.jeito === "pastas" ? GRADE + 0.6 : c.jeito === "mural" ? AFASTA + 0.9 : 0.6, falta = c.jeito === "pastas" ? MERGULHO : c.jeito === "mural" ? CHEGA + 0.4 : 0.3;
      if (c.forteEm < c.de + cedo - 0.02 || c.forteEm > c.ate - falta + 0.02) l.push(`${nome}: \`forteEm\` ${c.forteEm.toFixed(2)} tem de ficar entre ${(c.de + cedo).toFixed(2)} e ${(c.ate - falta).toFixed(2)}`);
    }
    itens.forEach((it, i) => {
      const onde = `${nome}, item ${i + 1}`;
      if (!it.texto && !it.icone && !it.midia) l.push(`${onde}: falta \`texto\`, \`icone\` ou \`midia\``);
      if (["pastas", "confere"].includes(c.jeito) && !it.texto) l.push(`${onde}: falta o \`texto\``);
      if (it.icone && !Object.hasOwn(icones, it.icone)) l.push(`${onde}: o ícone "${it.icone}" não existe`);
      if (!NA_FALA.includes(c.jeito)) return;
      const cedo = c.jeito === "enche" ? 0.4 : 1;
      if (!tem(it.em)) l.push(`${onde}: falta o \`em\``);
      else if (it.em < c.de + cedo - 0.02) l.push(`${onde}: ${it.em.toFixed(2)} é cedo, a cena só o recebe a partir de ${(c.de + cedo).toFixed(2)}`);
      else if (it.em > c.ate - (c.jeito === "enche" ? NA_MAO + CAI + 0.15 : 0.35) + 0.02) l.push(`${onde}: ${it.em.toFixed(2)} é tarde, a cena acaba em ${c.ate.toFixed(2)}`);
      else if (i && tem(itens[i - 1]!.em) && it.em - itens[i - 1]!.em! < (c.jeito === "enche" ? 0.4 : 0.3)) l.push(`${onde}: perto demais do anterior`);
    });
  }
  return l;
};

// ---------- a pasta ----------
/** O quanto a pasta já engoliu (0 a 1) e o tranco da última coisa que caiu, no segundo `s` da cena. */
export const cheia = (c: Cena, s: number) => {
  const its = c.itens ?? [];
  let f = 0, t = 0;
  for (const it of its) { const cai = (it.em ?? 0) - c.de + NA_MAO + CAI; f += sai(pr(s, cai - 0.08, cai + 0.3)); t += tranco(s - cai); }
  return { f: its.length ? f / its.length : 0, tranco: t };
};
/** Quando a última coisa caiu, contado do começo da cena. */
export const fechouEm = (c: Cena) => Math.max(0, ...(c.itens ?? []).map(it => (it.em ?? 0) - c.de)) + NA_MAO + CAI;

/** As peças que aparecem na boca: 24 lugares, repartidos entre as coisas que caíram. */
export const BOCA = 24;
export const daBoca = (j: number, quantos: number) => Math.min(quantos - 1, Math.floor((((j * 7) % BOCA) * quantos) / BOCA));

// ---------- a grade ----------
export type Casa = { x: number; y: number };
/** A grade de pastas numa caixa: colunas, o tamanho de cada uma, o lugar (do meio da caixa) e o quanto ela rola. */
export const grade = (quantas: number, w: number, h: number): { col: number; passoX: number; passoY: number; larg: number; casas: Casa[]; rola: number } => {
  const deitada = w > h * 1.15, col = deitada ? Math.min(6, Math.max(4, Math.ceil(Math.sqrt(quantas * 1.7)))) : quantas <= 4 ? 2 : 3;
  const lin = Math.ceil(quantas / col), passoX = w / col, passoY = Math.min(passoX * 1.18, Math.max(h / Math.max(2, lin), passoX * (deitada ? 0.8 : 0.96))), larg = Math.min(passoX * 0.68, passoY * 0.72);
  const alto = lin * passoY, rola = Math.max(0, alto - h);
  const casas = Array.from({ length: quantas }, (_, i) => {
    const l = Math.floor(i / col), naLinha = l === lin - 1 ? quantas - l * col : col;
    return { x: (i % col) * passoX - ((naLinha - 1) * passoX) / 2, y: l * passoY - (rola ? (h - passoY) / 2 : ((lin - 1) * passoY) / 2) };
  });
  return { col, passoX, passoY, larg, casas, rola };
};

// ---------- o mural ----------
/** O mural em volta da casa do meio (`meio`: o item escolhido, ou -1): só as casas que o quadro mostra quando a câmera está longe, e qual item fica em cada uma. */
export const mural = (quantos: number, meio: number, w: number, h: number) => {
  const deitado = w > h * 1.15, tw = deitado ? w / 8 : w / 4.6, th = tw * 0.66, vao = tw * 0.07;
  const cx = Math.ceil(w / 2 / (tw + vao) - 0.45), cy = Math.ceil(h / 2 / (th + vao) - 0.45);
  const casas: { x: number; y: number; item: number; meio: boolean; n: number }[] = [];
  // vizinhas nunca são iguais: cada linha começa `passo` itens adiante da de cima
  const outros = Math.max(1, meio >= 0 ? quantos - 1 : quantos), passo = outros <= 2 ? 1 : outros <= 4 ? 2 : 3;
  let k = 0;
  for (let l = -cy; l <= cy; l++) for (let c = -cx; c <= cx; c++) {
    const noMeio = !l && !c, i = (((c + l * passo) % outros) + outros) % outros;
    // o escolhido só mora no meio: em volta dele, os outros
    const item = noMeio && meio >= 0 ? meio : meio >= 0 && i >= meio ? i + 1 : i;
    casas.push({ x: c * (tw + vao), y: l * (th + vao), item, meio: noMeio, n: k++ });
  }
  return { tw, th, casas };
};
/** Quanto a câmera do mural está perto, no segundo `s`: chega de perto, se afasta, e mergulha em `mergulha` (se houver). */
export const zoomDoMural = (s: number, perto: number, mergulha: number | null) => {
  const longe = vai(Math.log(perto), 0, sai(pr(s, 0, AFASTA)));
  const volta = mergulha === null ? 0 : suave(pr(s, mergulha, mergulha + CHEGA)) * Math.log(perto);
  return Math.exp(longe + volta) * (1 + 0.012 * Math.max(0, s - AFASTA));
};

// ---------- as folhas ----------
/** Os pares de folhas que saem do meio: a distância de cada par ao meio, no segundo `s` depois do estouro. O último para perto do texto. */
export const pares = (alcance: number, passo: number, perto: number) => Math.max(2, Math.ceil((alcance - perto) / passo) + 1);
export const distancia = (s: number, par: number, quantos: number, passo: number, perto: number) => {
  const nasce = par * 0.13, x = s - nasce;
  if (x <= 0) return -1;
  return (perto + (quantos - 1 - par) * passo) * (1 - Math.exp(-4.6 * x)) + 9 * x;
};

// ---------- o número ----------
/** "R$ 40 mil" → o que vem antes, os algarismos (com os pontos) e o que vem depois. */
export const lerNumero = (t: string) => { const m = /^(\D*)(\d[\d.,]*)(.*)$/s.exec(t.trim()); return m ? { antes: m[1]!, meio: m[2]!, depois: m[3]! } : { antes: "", meio: t, depois: "" }; };
/** O rolo de um algarismo: em que número ele está (com a fração do que passa), parando da esquerda para a direita. */
export const rolo = (s: number, alvo: number, casa: number, casas: number, dura: number) => {
  const fim = casas < 2 ? dura : vai(dura * 0.5, dura, casa / (casas - 1));
  return alvo - (6 + casa * 4) * (1 - sai(pr(s, 0, fim)));
};
