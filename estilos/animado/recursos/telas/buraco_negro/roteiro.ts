/* O ROTEIRO DO BURACO NEGRO: a lista de cenas vira tempos e câmera. Nada daqui desenha; tudo é conta do segundo, sem memória. Tempos em
   segundos do cartão; medidas em metades da ALTURA do quadro, com o zero no meio e y para cima. */

export type Jeito = "chega" | "engole" | "solta" | "orbita" | "mergulha" | "assina" | "chama";
export type ItemDoBuraco = { /** quando ele entra, para na frente ou sobe */ em: number; texto?: string; linha?: string; icone?: string; imagem?: string; cor?: string };
export type CenaDoBuraco = {
  em: number;
  jeito: Jeito;
  /** a frase, e o fim dela na cor da marca. Em `chama`: o verbo e a palavra que se digita */ palavra?: string; destaque?: string;
  /** a linha pequena */ linha?: string;
  itens?: ItemDoBuraco[];
};
export const JEITOS: Jeito[] = ["chega", "engole", "solta", "orbita", "mergulha", "assina", "chama"];
/** As cenas em que o buraco está na tela. */
export const temBuraco = (j?: Jeito) => j === "chega" || j === "engole" || j === "solta" || j === "orbita" || j === "mergulha";

export const pr = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const suave = (x: number) => x * x * (3 - 2 * x);
export const sai = (x: number) => 1 - Math.pow(1 - x, 3);
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;
export const acaso = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
/** Uma curva por pontos [tempo, valor], sem quina e sem passar do ponto. */
export const kf = (t: number, p: [number, number][]) => {
  const n = p.length;
  if (t <= p[0]![0]) return p[0]![1];
  if (t >= p[n - 1]![0]) return p[n - 1]![1];
  let i = 0;
  while (t > p[i + 1]![0]) i++;
  const inc = (j: number) => (p[j + 1]![1] - p[j]![1]) / (p[j + 1]![0] - p[j]![0]);
  const m = (j: number) => { if (j === 0) return inc(0); if (j === n - 1) return inc(n - 2); const a = inc(j - 1), b = inc(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = p[i + 1]![0] - p[i]![0], u = (t - p[i]![0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p[i]![1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * p[i + 1]![1] + (u3 - u2) * h * m(i + 1);
};

/* ---- de onde se olha: o que faz dois filmes com as mesmas cenas não terem a mesma cara ---- */
export type Olhar = "lado" | "frente" | "cima" | "baixo" | "perto";
export const OLHARES: Olhar[] = ["lado", "frente", "cima", "baixo", "perto"];
/** `espelho` vira o quadro (1 ou -1); `alto` = a frase em cima e o buraco embaixo; `dentro` e `fora` = o tamanho do disco. */
export type Olho = { olhar: Olhar; espelho: 1 | -1; alto: boolean; dentro: number; fora: number; fecho: "anel" | "sol" };
export const OLHO: Olho = { olhar: "lado", espelho: 1, alto: false, dentro: 2.35, fora: 9.4, fecho: "anel" };
/** O nome da marca sorteia o olhar dela: sempre o mesmo para ela, diferente do vizinho. O que o cartão disser vale mais. */
export const olhoDe = (quem: string, olhar?: Olhar, frase?: "em cima" | "embaixo"): Olho => {
  let h = 2166136261;
  for (const x of quem.trim().toLowerCase()) h = Math.imul(h ^ x.codePointAt(0)!, 16777619) >>> 0;
  const n = (s: number) => { let k = Math.imul(h ^ (s * 0x9e3779b9), 0x85ebca6b) >>> 0; k = Math.imul(k ^ (k >>> 13), 0xc2b2ae35) >>> 0; return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
  return { olhar: olhar ?? OLHARES[Math.floor(n(1) * OLHARES.length)]!, espelho: n(2) < 0.5 ? 1 : -1, alto: frase ? frase === "em cima" : n(3) < 0.4, dentro: 2.1 + 0.8 * n(4), fora: 7.4 + 3.2 * n(5), fecho: n(6) < 0.5 ? "anel" : "sol" };
};

/* ---- os tempos: cada item tem o seu `em`, e a cena precisa deste espaço em volta deles ---- */
/** `ler`: parado antes de cair; `cai`: a queda no fim; `mergulho`: a câmera atravessando; `abre`: a roda se abrindo. */
export const TEMPO = { ler: 1, cai: 0.95, mergulho: 0.55, abre: 0.7 };
const { ler: LER, cai: CAI, mergulho: DIVE } = TEMPO;
/** Em `chama`: a palavra é digitada letra a letra, e o botão é apertado quando o primeiro comentário sobe. */
export const digita = (c: CenaDoBuraco) => { const n = Math.max(1, [...(c.destaque ?? "")].length), de = c.em + 0.6, cada = 0.11; return { de, cada, ate: de + n * cada }; };
export const envia = (c: CenaDoBuraco) => c.itens?.[0]?.em ?? digita(c).ate + 0.35;
/** De quanto depois da cena vem o primeiro item, quanto um espera o outro, e quanto sobra depois do último. */
export const espaco = (c: CenaDoBuraco): [number, number, number] | null =>
  c.jeito === "engole" ? [0.3, 0.2, LER + CAI] : c.jeito === "solta" ? [0.5, 0.4, LER + 0.2 + CAI] : c.jeito === "orbita" ? [TEMPO.abre, 0.7, 0.7 + CAI] : c.jeito === "chama" ? [digita(c).ate - c.em + 0.3, 0.15, 1] : null;
/** O menor tempo de cada cena, em segundos. */
export const minimo = (c: CenaDoBuraco): number => {
  const e = espaco(c), n = c.itens?.length ?? 0;
  if (e && n) return e[0] + (n - 1) * e[1] + e[2];
  return { chega: 1.8, engole: 2.5, solta: 3, orbita: 3, mergulha: 1, assina: 2.2, chama: envia(c) - c.em + 1 }[c.jeito];
};
export const MAXIMO: Record<Jeito, number> = { chega: 5, engole: 8, solta: 12, orbita: 14, mergulha: 2, assina: 5, chama: 10 };

export const erros = (cenas: CenaDoBuraco[], ate: number, passo = 0.5): string[] => {
  if (!cenas.length) return ["escreva `cenas`: [{ em, jeito, … }]"];
  if (cenas.length > 8) return [`são ${cenas.length} cenas, e cabem 8`];
  if (!(passo >= 0.2 && passo <= 1.2)) return ["`passo` é uma batida da música em segundos, de 0.2 a 1.2 (`batida` mede)"];
  const l: string[] = [];
  cenas.forEach((c, i) => {
    if (!JEITOS.includes(c.jeito)) return void l.push(`cena ${i + 1}: o jeito "${c.jeito}" não existe. Há: ${JEITOS.join(", ")}`);
    const nome = `cena ${i + 1} (${c.jeito})`, itens = c.itens ?? [], depois = cenas[i + 1];
    if (!Number.isFinite(c.em)) return void l.push(`${nome}: diga o segundo dela em \`em\``);
    const tem = (depois?.em ?? ate) - c.em, pede = minimo(c);
    if (tem < pede - 0.011) l.push(`${nome}: tem ${tem.toFixed(1)} s e precisa de ${pede.toFixed(1)}. Afaste a seguinte ou tire um item`);
    if (depois && depois.jeito === c.jeito) l.push(`cenas ${i + 1} e ${i + 2}: as duas são \`${c.jeito}\`. Junte ou troque uma`);
    if (c.jeito === "engole" && (itens.length < 2 || itens.length > 8)) l.push(`${nome}: de 2 a 8 coisas em \`itens\` ({ texto, icone })`);
    if (c.jeito === "solta" && (itens.length < 2 || itens.length > 6)) l.push(`${nome}: de 2 a 6 cartões em \`itens\` ({ texto, linha, icone ou imagem, cor })`);
    if (c.jeito === "orbita" && (itens.length < 3 || itens.length > 8)) l.push(`${nome}: de 3 a 8 cartões em \`itens\` ({ texto, linha, icone ou imagem, cor })`);
    if (c.jeito === "chama" && itens.length > 10) l.push(`${nome}: até 10 comentários em \`itens\``);
    const e = espaco(c), quando = itens.map(x => x.em);
    if (e && itens.length && tem >= pede - 0.011) {
      if (!quando.every(Number.isFinite)) l.push(`${nome}: cada item diz o segundo dele em \`em\``);
      else if (quando[0]! < c.em + e[0] - 0.011) l.push(`${nome}: o primeiro item entra ${e[0].toFixed(1)} s ou mais depois da cena`);
      else if (quando.some((x, j) => j > 0 && x < quando[j - 1]! + e[1] - 0.011)) l.push(`${nome}: um item espera ${e[1].toFixed(2)} s ou mais depois do outro`);
      else if (quando.at(-1)! > c.em + tem - e[2] + 0.011) l.push(`${nome}: depois do último item ainda faltam ${e[2].toFixed(1)} s de cena`);
    }
    const maior = c.jeito === "engole" ? 24 : c.jeito === "orbita" || c.jeito === "solta" ? 16 : 20;
    if (["engole", "solta", "orbita", "chama"].includes(c.jeito)) itens.forEach((x, j) => { const n = [...(x.texto ?? "").trim()].length; if (!n || n > maior) l.push(`${nome}, item ${j + 1}: \`texto\` de 1 a ${maior} letras`); if ([...(x.linha ?? "")].length > 60) l.push(`${nome}, item ${j + 1}: \`linha\` passa de 60 letras`); });
    if ((c.jeito === "orbita" || c.jeito === "solta") && (c.palavra || c.destaque)) l.push(`${nome}: aqui quem fala são os cartões. Ponha a frase na cena ao lado`);
    if ([...(c.palavra ?? "")].length + [...(c.destaque ?? "")].length > 34) l.push(`${nome}: \`palavra\` e \`destaque\` juntos passam de 34 letras`);
    if ([...(c.linha ?? "")].length > 60) l.push(`${nome}: \`linha\` passa de 60 letras`);
    if (c.jeito === "chama" && (!c.palavra?.trim() || !c.destaque?.trim() || [...c.destaque].length > 14)) l.push(`${nome}: \`palavra\` é o verbo ("Comente") e \`destaque\`, o que se digita (até 14 letras)`);
    if (c.jeito === "assina" && depois && depois.jeito !== "chama") l.push(`${nome}: depois dela só vem \`chama\``);
    if (c.jeito === "chama" && depois) l.push(`${nome}: ela é a última`);
    if (c.jeito === "mergulha" && depois && temBuraco(depois.jeito)) l.push(`${nome}: ela sai do buraco. Depois dela vêm \`assina\`, \`chama\` ou o próximo cartão do vídeo`);
  });
  if (Math.abs(cenas[0]!.em) > 0.011) l.push("a primeira cena começa no segundo 0 do cartão");
  return l;
};

/** Em `solta`: o lugar de cada cartão ([x, y] do meio) e o lado dele, com o buraco livre no meio. Em metades da altura. */
export const lugares = (n: number, deitado: boolean, largo: number, prop: number): { p: [number, number]; l: number }[] => {
  // em pé: fileiras em cima e embaixo do buraco; deitado: colunas dos dois lados
  const ladoA = Math.ceil(n / 2), grupos = [ladoA, n - ladoA], sai: { p: [number, number]; l: number }[][] = [];
  grupos.forEach((q, g) => {
    const s = g ? -1 : 1, area = deitado ? { l: largo - 0.66, a: 1.72 } : { l: 2 * largo - 0.13, a: 0.6 }, vao = 0.05;
    const l = deitado ? Math.min(area.l, ((area.a - vao * (Math.max(2, q) - 1)) / Math.max(2, q)) * prop) : Math.min((area.l - vao * (Math.max(2, q) - 1)) / Math.max(2, q), area.a * prop), a = l / prop;
    sai.push(Array.from({ length: q }, (_, k) => {
      const m = k - (q - 1) / 2;
      return deitado ? { p: [-s * (0.5 + area.l / 2), -m * (a + vao)], l } : { p: [m * (l + vao), s * (0.27 + area.a / 2)], l };
    }));
  });
  // um de cada lado, alternando: o olho atravessa o buraco a cada cartão
  return Array.from({ length: n }, (_, j) => sai[j % 2]![j >> 1]!);
};

/* ---- a batida: 1 no tempo forte (um em cada quatro), menos nos outros, e some até a próxima ---- */
export const pulso = (t: number, passo: number, cai = 9) => {
  const n = Math.floor(t / passo + 1e-6);
  let p = 0;
  for (let k = 0; k < 3; k++) if (n - k >= 0) p = Math.max(p, ((n - k) % 4 ? 0.42 : 1) * Math.exp(-(t - (n - k) * passo) * cai));
  return p;
};

/* ---- a câmera ---- */
/** `sobe` e `tomba` em graus; `raio` = a sombra; (x, y) = onde ela fica; `longe` = a distância (o disco abre ou fecha). */
export type Vista = { sobe: number; tomba: number; raio: number; x: number; y: number; longe: number };
const entre = (a: Vista, b: Vista, p: number): Vista => ({ sobe: mix(a.sobe, b.sobe, p), tomba: mix(a.tomba, b.tomba, p), raio: Math.exp(mix(Math.log(a.raio), Math.log(b.raio), p)), x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), longe: mix(a.longe, b.longe, p) });

export type Filme = { cenas: CenaDoBuraco[]; ate: number; passo: number; deitado: boolean; olho?: Olho };
export const fimDe = (f: Filme, i: number) => f.cenas[i + 1]?.em ?? f.ate;
/** A última cena que já começou. */
export const agora = (f: Filme, t: number) => { let k = 0; f.cenas.forEach((c, i) => { if (t >= c.em - 1e-6) k = i; }); return k; };
/** Quando a câmera atravessa o buraco: no fim de `mergulha`, ou logo antes de a marca nascer. `null` = esta cena não atravessa. */
export const atravessaEm = (f: Filme, i: number): number | null => {
  const c = f.cenas[i]!, d = f.cenas[i + 1];
  if (!temBuraco(c.jeito)) return null;
  return c.jeito === "mergulha" || (d && !temBuraco(d.jeito)) ? fimDe(f, i) : null;
};

/** Cada olhar: [de, até] de `sobe` e `tomba`; o tamanho da sombra, vezes o da vista de lado; e o quanto ela sai do meio. */
const VER: Record<Olhar, { sobe: [number, number]; tomba: [number, number]; raio: [number, number]; x: number; longe: [number, number] }> = {
  lado: { sobe: [4, 15], tomba: [19, 7], raio: [0.29, 0.37], x: 0.03, longe: [26, 19] },
  // de frente para a beira do disco: uma linha de luz cortando a sombra
  frente: { sobe: [0.8, 3.5], tomba: [-3, 1], raio: [0.2, 0.36], x: 0, longe: [34, 24] },
  // de cima: o disco aberto, um redemoinho
  cima: { sobe: [66, 47], tomba: [34, 4], raio: [0.17, 0.215], x: 0, longe: [30, 26] },
  // por baixo: o arco passa por baixo da sombra
  baixo: { sobe: [-9, -21], tomba: [-24, -10], raio: [0.25, 0.32], x: -0.03, longe: [24, 20] },
  // colado: a sombra não cabe no quadro
  perto: { sobe: [7, 13], tomba: [-34, -22], raio: [0.74, 0.6], x: 0.26, longe: [16, 18] },
};
const repouso = (f: Filme, i: number, t: number): Vista => {
  const c = f.cenas[i]!, u = Math.max(0, t - c.em), d = f.deitado, fim = fimDe(f, i), frase = !!(c.palavra || c.destaque || c.linha), o = f.olho ?? OLHO, V = VER[o.olhar], e = o.espelho, vai = o.alto ? -1 : 1;
  if (c.jeito === "chega") {
    const p = suave(pr(u, 0, Math.max(1.8, fim - c.em))), alto = vai * (frase ? (d ? 0.2 : 0.16) + (o.olhar === "perto" ? (d ? 0.22 : 0.3) : 0) : 0);
    // abrindo o vídeo ela chega pelo olhar dele; no meio, só respira
    return i === 0
      ? { sobe: mix(...V.sobe, p), tomba: e * mix(...V.tomba, p), raio: (d ? 1.36 : 1) * mix(...V.raio, p) * (frase ? 0.84 : 1.12), x: e * mix(V.x * (d ? 5 : 1), o.olhar === "perto" ? V.x * (d ? 2 : 0.4) : 0, p), y: alto, longe: mix(...V.longe, p) }
      : { sobe: mix(V.sobe[1], 13, 0.4) + 2 * p, tomba: e * (V.tomba[1] * 0.5 + 6 * Math.sin(u * 0.8)), raio: (d ? 0.42 : 0.3) * (o.olhar === "cima" ? 0.74 : 1) * (1 + 0.05 * p), x: 0, y: alto, longe: 24 };
  }
  if (c.jeito === "engole") return { sobe: mix(V.sobe[1], 11, 0.35), tomba: e * (6 * Math.sin(u * 0.9) - 10), raio: (d ? 0.3 : 0.2) * (o.olhar === "cima" ? 0.66 : 1) * (1 + 0.1 * suave(pr(t, fim - CAI, fim))), x: 0, y: frase ? vai * (d ? 0.2 : 0.16) : 0, longe: 26 };
  // `solta`: o buraco no meio dos cartões, girando devagar o tempo todo
  if (c.jeito === "solta") return { sobe: mix(V.sobe[1], 26, 0.5) + 5 * Math.sin(u * 0.5), tomba: e * (V.tomba[1] * 0.4 + 5 * u ** 0.9), raio: (d ? 0.27 : 0.15) * (1 + 0.16 * suave(pr(t, fim - CAI, fim))), x: 0, y: 0, longe: 28 };
  if (c.jeito === "orbita") {
    const a = suave(pr(t, c.em + 0.1, c.itens![0]!.em)), z = suave(pr(t, fim - CAI, fim - CAI + 0.4)), k = d ? 1 : 0.56;
    return { sobe: mix(mix(15, 0.6, a), 24, z), tomba: e * mix(mix(12, 0, a), 5, z) + 1.2 * Math.sin(u * 1.3) * a * (1 - z), raio: k * mix(mix(0.38, 0.62, a), 0.27, z), x: 0, y: 0, longe: (d ? 1 : 1.13) * mix(mix(38, 14.7, a), 36, z) };
  }
  return { sobe: 15, tomba: -8 * e, raio: d ? 0.36 : 0.24, x: 0, y: 0, longe: 22 };
};
/** Quanto a cena seguinte demora para tomar a câmera da anterior. */
const PASSAGEM = 0.6;
export const vistaEm = (f: Filme, t: number): Vista => {
  let i = agora(f, t);
  while (i > 0 && !temBuraco(f.cenas[i]!.jeito)) i--;
  const c = f.cenas[i]!, q = i > 0 ? suave(pr(t, c.em, c.em + PASSAGEM)) : 1;
  const v = q < 1 ? entre(repouso(f, i - 1, t), repouso(f, i, t), q) : repouso(f, i, t), z = atravessaEm(f, i);
  if (z === null || t < z - DIVE) return v;
  // atravessa: o quadro tomba, a sombra cresce até ser o quadro inteiro
  const p = suave(pr(t, z - DIVE, z)), cresce = kf(t, [[z - DIVE, 0], [z - 0.3, 0.16], [z - 0.18, 0.42], [z - 0.08, 0.78], [z, 1]]);
  return { sobe: v.sobe + 16 * p, tomba: v.tomba - 30 * p, raio: Math.exp(mix(Math.log(v.raio), Math.log(5), cresce)), x: v.x * (1 - p), y: v.y * (1 - p), longe: mix(v.longe, 14, p) };
};
/** Quantos cartões já passaram pela frente: parado num número inteiro, com a troca pousando na batida. */
export const vezDaRoda = (f: Filme, i: number, t: number) => {
  const c = f.cenas[i]!, l = c.itens!, a = l[0]!.em, n = l.length;
  let v = kf(t, [[c.em, -5], [mix(c.em, a, 0.45), -2.2], [mix(c.em, a, 0.84), -0.3], [a, -0.03], [a + 0.12, 0]]);
  for (let j = 1; j < n; j++) { const e = l[j]!.em; v += kf(t, [[e - 0.24, 0], [e + 0.03, 1.03], [e + 0.16, 1]]); }
  return v + kf(t, [[fimDe(f, i) - CAI, 0], [fimDe(f, i) - CAI + 0.3, 0.2], [fimDe(f, i), 1.4]]);
};
/** Quantos instantes somar no quadro: muitos só quando a imagem corre. */
export const instantes = (f: Filme, t: number): number => {
  const i = agora(f, t), c = f.cenas[i]!, z = atravessaEm(f, i), fim = fimDe(f, i), u = t - c.em;
  if (z !== null && t > z - 0.36) return 32;
  if (z !== null && t > z - DIVE) return 16;
  if (c.jeito === "orbita") {
    if (t < c.itens![0]!.em) return 24;
    if (t > fim - CAI) return 16;
    return c.itens!.some(({ em: e }, j) => j > 0 && t > e - 0.26 && t < e + 0.05) ? 20 : 5;
  }
  if ((c.jeito === "engole" || c.jeito === "solta") && t > fim - CAI) return 16;
  if (c.jeito === "solta" && c.itens!.some(x => t > x.em - 0.05 && t < x.em + 0.3)) return 10;
  if (c.jeito === "assina" && u < 0.7) return 14;
  if (c.jeito === "chama" && t > envia(c)) return 7;
  return i > 0 && u < PASSAGEM ? 10 : 5;
};
/** O tamanho em que um quadro com tantos instantes é desenhado: quanto mais ele corre, menos detalhe se vê. */
export const nitidez = (n: number) => (n >= 20 ? 0.5 : n >= 14 ? 0.6 : n >= 10 ? 0.75 : 1);
