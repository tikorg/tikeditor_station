import { segue, type Passo } from "../transforma";
import { errosDaCoisa, type Parte } from "./coisa";
import { distancia, type Estado } from "./palco";

/* O ROTEIRO DA CÂMERA, tirado da lista de cenas: cada `jeito` diz a pose em que o celular ou a lente fica, e a emenda entre
   dois jeitos quaisquer é daqui (do celular para a lente, a câmera mergulha no vidro; da lente para o celular, sai dele; a
   luz cobre o quadro e a troca acontece embaixo dela). Um jeito novo é um caso em `poeCena`. */

export type JeitoDaAbertura = "tela" | "costas" | "pecas" | "logo" | "luz" | "objeto";
export type CenaDaAbertura = { em: number; jeito: JeitoDaAbertura; fina?: string; forte?: string; /** jeito "objeto": as partes da coisa do negócio (`coisa.ts`) */ objeto?: Parte[] };
type Coisa = "celular" | "lente" | "objeto" | null;
const COISA: Record<JeitoDaAbertura, Coisa> = { tela: "celular", costas: "celular", pecas: "lente", logo: "lente", luz: null, objeto: "objeto" };
/** O menor tempo de cada cena, em segundos. */
export const MINIMO: Record<JeitoDaAbertura, number> = { tela: 1.5, costas: 1.5, pecas: 0.7, logo: 1.7, luz: 1.2, objeto: 1.2 };
/** Até onde a última cena pode começar, e o maior tempo de uma cena até a seguinte: passou disso, o 3D já acabou de se mexer e o
   quadro fica esperando. O fim do cartão não entra na conta: quem o estica no editor nunca quebra a tela. */
export const ULTIMA_COMECA = 7;
export const CENA_MAXIMA = 4;
/** A logo diz tudo quando se forma: com outra cena depois, ela sai antes de cansar. */
export const LOGO_MAXIMA = 2.8;
/** Quanto o que está em cena leva para sumir girando antes de a coisa do negócio entrar (ou ela, antes de outra). */
export const SOME = 0.32;
/** Quanto a câmera leva para entrar no vidro (ou a luz para cobrir o quadro) antes de a cena seguinte começar. */
export const MERGULHO = 0.45;
export const COBRE = 0.5;
/** Deitado, o objeto fica à esquerda e a fala à direita (em pé, a fala fica em cima do celular e embaixo da lente). */
const LADO = 0.4;

export const erros = (cenas: CenaDaAbertura[], ate: number): string[] => {
  if (!cenas.length) return ["escreva `cenas`: [{ em, jeito, fina, forte }]"];
  const ruim: string[] = [];
  cenas.forEach((c, i) => {
    if (!(c.jeito in COISA)) return void ruim.push(`cena ${i + 1}: o jeito "${c.jeito}" não existe. Há: ${Object.keys(COISA).join(", ")}`);
    if (!Number.isFinite(c.em)) return void ruim.push(`cena ${i + 1} (${c.jeito}): diga o segundo dela em \`em\``);
    const tem = (cenas[i + 1]?.em ?? ate) - c.em;
    if (tem < MINIMO[c.jeito] - 0.011) ruim.push(`cena ${i + 1} (${c.jeito}): tem ${tem.toFixed(2)} s e precisa de ${MINIMO[c.jeito]}. Afaste a seguinte`);
    const cabe = c.jeito === "logo" ? LOGO_MAXIMA : CENA_MAXIMA;
    if (cenas[i + 1] && tem > cabe + 0.011) ruim.push(`cena ${i + 1} (${c.jeito}): tem ${tem.toFixed(1)} s, e para depois de ${cabe}. Adiante a seguinte`);
    if (c.jeito === "objeto") ruim.push(...errosDaCoisa(c.objeto).map(e => `cena ${i + 1}: ${e}`));
    // (duas coisas diferentes seguidas são duas cenas: uma vira a outra)
    if (c.jeito === cenas[i + 1]?.jeito && c.jeito !== "objeto") ruim.push(`cenas ${i + 1} e ${i + 2}: as duas são \`${c.jeito}\`. Junte as falas ou troque uma`);
  });
  const ultima = cenas.at(-1)!.em;
  if (ultima > ULTIMA_COMECA + 0.011) ruim.push(`a última cena começa em ${ultima.toFixed(1)} s, e a abertura vai só até uns 9: comece-a até ${ULTIMA_COMECA}. O resto do filme é outra tela (filme_continuo, ponto ou a que o assunto pedir)`);
  if (Math.abs(cenas[0]!.em) > 0.011) ruim.push("a primeira cena começa no segundo 0 do cartão");
  return ruim;
};

type Numero = Exclude<keyof Estado, "corpo" | "celular" | "objeto">;

/** O estado da câmera e do objeto em cada segundo do cartão. */
export const roteiroDe = (cenas: CenaDaAbertura[], deitado: boolean): ((t: number) => Estado) => {
  const lenteDe = (parte: number) => Math.log(distancia(2, parte)); // `parte`: o aro em partes da altura
  const celularDe = (parte: number) => Math.log(distancia(16, parte));
  const inicio: Record<Numero, number> = { tam: 1, dist: celularDe(deitado ? 5.2 : 2.5), x: 0, y: 0, eixo: 1, rx: 0, ry: 180, rz: 0, abre: 0, logo: 0, logoTam: 1, brilho: -1.6, janela: 1, risco: 0, riscoX: -0.14, riscoY: -0.16 };
  const passos = Object.fromEntries(Object.keys(inicio).map(k => [k, [] as Passo[]])) as Record<Numero, Passo[]>;
  const vai = (campo: Numero, em: number, dura: number, valor: number, curva: Passo[3] = "meio") => void passos[campo].push([em, dura, valor, curva]);
  const trocas: { em: number; coisa: Coisa; cena: number }[] = [];
  let giro = 180;
  // o celular vira sempre para o mesmo lado: o próximo ângulo igual, à frente do de agora
  const vira = (alvo: number) => { let v = alvo; while (v < giro - 60) v += 360; giro = v; return v; };
  const lado = deitado ? -LADO : 0;
  /** O vidro enchendo o quadro: a pose em que o celular e a lente são a mesma imagem. */
  const noVidro = (em: number, dura: number) => {
    vai("dist", em, dura, lenteDe(1.7), dura ? "entrada" : "corte");
    for (const k of ["x", "y", "rx", "rz"] as const) vai(k, em, dura * 0.92, 0, dura ? "meio" : "corte");
    vai("eixo", em - (dura ? 0.25 : 0), dura ? 0.6 : 0, 0, dura ? "meio" : "corte");
  };

  cenas.forEach((c, i) => {
    const s = c.em;
    const antes = cenas[i - 1];
    const coisa = COISA[c.jeito];
    const dela = antes ? COISA[antes.jeito] : null;
    const some = Boolean(dela) && (coisa === "objeto" || (coisa !== null && dela === "objeto"));
    if (coisa && (coisa !== dela || coisa === "objeto")) {
      trocas.push({ em: antes && !dela ? s - 0.05 : s, coisa, cena: i });
      if (some) {
        // a coisa do negócio: a de antes some girando, e a nova cresce do mesmo ponto. Com o tamanho em zero, a pose troca
        vai("ry", s - SOME, SOME, giro + (dela === "lente" ? 25 : 70), "entrada");
        vai("tam", s - SOME, SOME, 0, "entrada");
        vai("tam", s, 0.6, 1, "saida");
        vai("ry", s, 0, vira(360), "corte");
        for (const [k, v] of [["dist", coisa === "celular" ? celularDe(deitado ? 0.8 : 0.62) : lenteDe(deitado ? 0.6 : 0.44)], ["x", lado], ["y", deitado || coisa === "celular" ? 0 : -0.12], ["rx", 0], ["rz", 0], ["eixo", coisa === "celular" ? 1 : 0], ["abre", 0], ["logo", 0], ["janela", 1], ["brilho", -1.6], ["risco", 0]] as [Numero, number][]) vai(k, s, 0, v, "corte");
      } else if (coisa === "objeto") {
        // a abrir o vídeo, ou vinda da luz: ela já está lá, perto, e a câmera recua
        const em = i ? s - 0.05 : s;
        vai("ry", em, 0, vira(360), "corte");
        for (const [k, v] of [["dist", lenteDe(deitado ? 0.8 : 0.52)], ["x", lado], ["y", deitado ? 0 : -0.06], ["rx", 4], ["rz", 0], ["eixo", 0], ["abre", 0]] as [Numero, number][]) vai(k, em, 0, v, "corte");
      } else if (dela) {
        // de um para o outro pelo vidro; de frente para a câmera, o celular começa a virar antes
        const cedo = antes!.jeito === "tela" ? 0.35 : 0;
        vai("ry", s - MERGULHO - cedo, MERGULHO + cedo, vira(360));
        vai("abre", s - MERGULHO, 0.3, 0);
        noVidro(s - MERGULHO, MERGULHO);
      } else if (i || coisa === "lente") {
        // vinda da luz (ou a abrir o vídeo): já está lá dentro quando o quadro se descobre
        vai("ry", s - 0.05, 0, vira(360), "corte");
        vai("abre", s - 0.05, 0, 0, "corte");
        noVidro(s - 0.05, 0);
      }
    }
    if (dela === "lente" && antes!.jeito === "logo" && coisa && !some) {
      vai("logo", s - 0.35, 0.35, 0);
      vai("janela", s - 0.2, 0.25, 1);
      vai("brilho", s, 0, -1.6, "corte");
    } else if (antes?.jeito === "luz") {
      vai("logo", s - 0.05, 0, 0, "corte");
      vai("janela", s - 0.05, 0, 1, "corte");
      vai("brilho", s - 0.05, 0, -1.6, "corte");
    }

    if (c.jeito === "objeto") {
      if (some) { vai("ry", s, 0, giro - 150, "corte"); vai("ry", s, 1, giro, "saida"); }
      vai("dist", s, 1.1, lenteDe(deitado ? 0.62 : 0.43), "freia");
      vai("x", s, 0.8, lado);
      vai("y", s, 0.9, deitado ? 0 : -0.12);
      vai("rx", s, 0.9, 15);
      vai("rz", s, 0.9, -5);
    } else if (c.jeito === "tela") {
      // a primeira começa com a frase enchendo o quadro; as outras já chegam com o celular inteiro
      const em = i ? s : s + 0.8;
      vai("dist", em, 0.75, celularDe(deitado ? 0.74 : 0.6));
      vai("rx", em, 0.7, 5);
      vai("ry", em, 0.75, i ? vira(531) : 171);
      vai("rz", em, 0.7, -5);
      vai("x", em, 0.75, 0);
      vai("y", em, 0.75, 0);
      vai("eixo", em, 0.6, 1);
    } else if (c.jeito === "costas") {
      vai("x", s, 0.9, lado);
      vai("y", s, 0.8, deitado ? 0 : 0.085);
      vai("eixo", s, 0.6, 1);
      vai("rx", s, 0.9, -7);
      vai("ry", s, 1, vira(378));
      vai("rz", s, 0.95, 8);
      vai("dist", s + (i ? 0.3 : 0), i ? 1 : 1.1, celularDe(deitado ? 0.82 : 0.64));
      vai("risco", s + 0.35, 0.3, 0.5);
      vai("risco", s + 1.1, 0.35, 0);
      vai("riscoX", s, 0, -0.14, "corte");
      vai("riscoY", s, 0, -0.16, "corte");
      vai("riscoX", s + 0.3, 1, 0.12);
      vai("riscoY", s + 0.3, 1, -0.03);
    } else if (c.jeito === "pecas") {
      vai("dist", s + 0.02, 1.1, lenteDe(deitado ? 0.5 : 0.36), "freia");
      vai("x", s + 0.05, 0.85, lado);
      vai("y", s + 0.05, 0.85, deitado ? 0 : -0.17);
      vai("rx", s + 0.02, 0.62, -56);
      vai("rz", s + 0.02, 0.62, -26);
      vai("ry", s + 0.02, 0.8, vira(355));
      vai("abre", s + 0.06, 0.58, 0.85, "saida");
    } else if (c.jeito === "logo") {
      vai("rx", s + 0.03, 0.75, -4);
      vai("ry", s + 0.03, 0.8, vira(355));
      vai("rz", s + 0.03, 0.75, 0);
      vai("x", s + 0.05, 0.85, lado);
      vai("y", s + 0.05, 0.85, deitado ? 0 : -0.17);
      vai("abre", s, 0.52, 0);
      vai("dist", s + (dela === "lente" ? 0.43 : 0.02), 0.7, lenteDe(deitado ? 0.62 : 0.475));
      vai("logo", s + 0.38, 0.8, 1);
      vai("janela", s + 0.38, 0.25, 0);
      // o brilho volta a passar enquanto ela estiver em cena (um cartão esticado no editor não para)
      for (let b = s + 0.93, fim = cenas[i + 1]?.em ?? s + 30; b < fim - 0.4; b += 1.5) { if (b > s + 1) vai("brilho", b, 0, -1.6, "corte"); vai("brilho", b, 0.7, 1.6); }
      vai("risco", s + 0.08, 0.3, 0.8);
      vai("risco", s + 0.88, 0.45, 0);
      vai("riscoX", s, 0, lado - 0.2, "corte");
      vai("riscoY", s, 0, deitado ? -0.075 : -0.25, "corte");
      vai("riscoX", s + 0.03, 0.95, lado + 0.03);
      vai("riscoY", s + 0.03, 0.95, deitado ? -0.02 : -0.19);
    } else if (dela) {
      // a luz: a câmera avança um pouco enquanto ela sai
      vai("dist", s - COBRE, COBRE, dela !== "celular" ? lenteDe(deitado ? 0.9 : 0.72) : celularDe(deitado ? 1.1 : 0.85), "entrada");
    }
  });
  if (!trocas.length || trocas[0]!.em > 0) trocas.unshift({ em: 0, coisa: trocas[0]?.coisa ?? null, cena: trocas[0]?.cena ?? 0 });

  return t => {
    const v = Object.fromEntries((Object.keys(inicio) as Numero[]).map(k => [k, segue(t, inicio[k], passos[k])])) as Record<Numero, number>;
    const { coisa, cena } = [...trocas].reverse().find(x => t >= x.em) ?? trocas[0]!;
    // a logo e a coisa do negócio seguem vivas até o fim da cena: a câmera chega mais perto e elas viram devagar
    const [perto, viraMais, deita] = cenas.reduce((soma, c, i) => {
      if (c.jeito !== "logo" && c.jeito !== "objeto") return soma;
      const u = Math.max(0, t - c.em - (c.jeito === "logo" ? 0.9 : 0.4));
      const volta = segue(t, 1, [[(cenas[i + 1]?.em ?? 1e8) - 0.3, 0.6, 0, "meio"]]);
      const chega = (1 - Math.exp(-u / 2.6)) * volta;
      const w = c.jeito === "logo" ? [-0.2, 15 * Math.sin(u * 1.25), 5 * Math.sin(u * 0.9)] : [-0.14, 42 * Math.sin(u * 0.7), 3 * Math.sin(u * 1.1)];
      return [soma[0]! + w[0]! * chega, soma[1]! + w[1]! * volta, soma[2]! + w[2]! * volta];
    }, [0, 0, 0]) as [number, number, number];
    // nada fica parado: um balanço pequeno, que some quando o vidro enche o quadro
    const solto = Math.min(1, Math.max(0, (t - 0.8) * 2));
    const vida = (a: number, w: number, f = 0) => a * Math.sin(t * w + f) * solto;
    return { ...v, dist: Math.exp(v.dist + perto), x: v.x + vida(0.002, 1.3), y: v.y + vida(0.0025, 1.7, 1), rx: v.rx + deita + vida(1.2, 1.9), ry: v.ry + viraMais + vida(1.4, 1.4, 2), corpo: coisa === "lente", celular: coisa === "celular", ...(coisa === "objeto" ? { objeto: cena } : {}) };
  };
};

/** De 0 (nada) a 1 (o quadro inteiro): quanto a luz cobre no segundo `t`. */
export const luzEm = (cenas: CenaDaAbertura[], t: number): number =>
  Math.max(0, ...cenas.map((c, i) => (c.jeito !== "luz" ? 0 : segue(t, i ? 0 : 1, [...(i ? [[c.em - COBRE, COBRE, 1, "entrada"] as Passo] : []), ...(cenas[i + 1] ? [[cenas[i + 1]!.em, COBRE, 0, "saida"] as Passo] : [])]))));
