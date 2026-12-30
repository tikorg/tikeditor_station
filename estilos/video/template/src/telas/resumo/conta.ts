/* AS CONTAS da tela `resumo`, sem desenho nenhum: a volta de 5 s, o número que rola e as escalas de cor do fundo. */

export const VOLTA = 5;
/** O segundo da volta em que a página está inteira e parada: é nele que ela começa e termina (a foto do slide). */
export const INTEIRA = 3.4;
export const lim = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const seg = (t: number, a: number, b: number) => lim((t - a) / (b - a));
export const solta = (x: number) => 1 - (1 - x) ** 3;
export const suave = (x: number) => x * x * (3 - 2 * x);
export const entre = (a: number, b: number, x: number) => a + (b - a) * x;

/** Os dois relógios de um instante do cartão. `cena`: o que entra e sai, sempre no mesmo passo (é nele que os sons caem);
    `vida`: o que respira sem parar. Volta inteira = começa pronta, sai, entra e termina pronta; "vazio" = começa vazia,
    monta e fica. `dura` maior que a volta: a página fica pronta por mais tempo, e o que respira fecha a volta no fim dela. */
export const relogios = (passou: number, dura: number | undefined, comeca: "pronto" | "vazio" | undefined) => {
  const t = Math.max(0, passou);
  const d = typeof dura === "number" && dura > VOLTA ? dura : VOLTA;
  const vida = (t * (VOLTA / d) + (comeca === "vazio" ? 0 : INTEIRA)) % VOLTA;
  if (comeca === "vazio") return { cena: Math.min(t, INTEIRA), vida };
  return { cena: t >= VOLTA ? INTEIRA : (t + INTEIRA) % VOLTA, vida };
};

/** 0 → 1 na entrada, macia no começo e no fim, e 1 → 0 na saída: a saída é a entrada ao contrário. */
export const vive = (t: number, de: number, leva: number, sai = 4.42, some = 0.4) => solta(seg(t, de, de + leva) ** 1.35) * (1 - suave(seg(t, sai, sai + some)));

/** Quando a 1ª casa pousa, e quanto depois pousa cada uma das outras: os mesmos números dos `sons` do tela.json (`letras:numero`). */
export const POUSA = 1.42;
export const PASSO_DO_POUSO = 0.18;
/** O campo: quando a 1ª letra é escrita e o passo das outras (`letras:campo`). */
export const ESCREVE = 0.65;
export const PASSO_DA_LETRA = 0.12;

export type Casa = { letra: string; passo: number; aceso: number; rola: boolean };
/** O número em casas: cada algarismo sobe até o dele, da esquerda para a direita, e volta a zero (apagado) no fim. */
export const casasDe = (alvo: string, t: number, de: number): Casa[] => {
  const letras = [...alvo];
  const total = letras.filter(l => /\d/.test(l)).length;
  const apaga = 1 - suave(seg(t, 4.5, 4.9));
  let k = -1;
  return letras.map((letra, i) => {
    if (!/\d/.test(letra)) return { letra, passo: 0, aceso: entre(0.4, 1, solta(seg(t, de, de + 0.4)) * apaga), rola: false };
    k++;
    const voltas = total < 4 ? Math.min(1, k) : k === 0 ? 0 : k < total * 0.66 ? 1 : 2;
    const passos = Number(letra) + 10 * voltas;
    const ini = de + k * 0.055;
    const u = seg(t, ini, POUSA + PASSO_DO_POUSO * i);
    const sai = seg(t, 4.45, 4.89);
    // arranca devagar e freia longo (medido casa a casa)
    const passo = sai > 0 ? Number(letra) * (1 - suave(sai)) : passos * (1 - (1 - u ** 1.3) ** 1.75);
    return { letra, passo, aceso: entre(0.4, 1, solta(seg(t, ini, ini + 0.35)) * apaga), rola: true };
  });
};

/* ---------- as cores ---------- */

const paraHex = (n: number[]) => `#${n.map(x => Math.round(255 * lim(x)).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: string, b: string, p: number) => { const y = partes(b); return paraHex(partes(a).map((n, i) => n + (y[i]! - n) * p)); };
const luminance = (cor: string) => { const [r, g, b] = partes(cor).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const partes = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
/** A mesma cor, `graus` adiante na roda, com o brilho pedido (0 a 1) e viva. */
export const roda = (cor: string, graus: number, claro: number, viva = 0.75) => {
  const [r, g, b] = partes(cor);
  const M = Math.max(r, g, b);
  const d = M - Math.min(r, g, b);
  const h = (!d ? 250 : 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4)) + graus + 720;
  const f = (n: number) => {
    const x = (n + h / 30) % 12;
    return claro - Math.min(claro, 1 - claro) * viva * Math.max(-1, Math.min(x - 3, 9 - x, 1));
  };
  return paraHex([f(0), f(8), f(4)]);
};
const acende = (cor: string, piso: number) => {
  let x = cor;
  for (let i = 0; i < 12 && luminance(x) < piso; i++) x = mix(x, "#ffffff", 0.12);
  return x;
};
export type CoresDoResumo = { fundo?: string; destaque?: string; segunda?: string };
const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : null);

/** As duas cores de letra e as duas escalas do fundo, a partir da cor da marca. */
export const tintasDe = (marca: string, pedidas?: CoresDoResumo) => {
  const crua = hex(pedidas?.destaque) ?? marca;
  const a = acende(crua, 0.42);
  const b = acende(hex(pedidas?.segunda) ?? roda(crua, 175, 0.8, 0.9), 0.36);
  const chao = hex(pedidas?.fundo) ?? mix(crua, "#0d0d10", 0.97);
  return { a, b, chao, escalas: [escala(chao, a, b), escala(chao, b, a)] as const };
};
export type TintasDoResumo = ReturnType<typeof tintasDe>;

/** Uma escala de calor de 12 pontos: o chão, a cor de fora escura, um azul claro de passagem, e a cor do meio. */
export const PONTOS = [0, 0.12, 0.28, 0.4, 0.5, 0.6, 0.68, 0.74, 0.8, 0.86, 0.92, 1];
const escala = (chao: string, meio: string, fora: string): string[] => {
  const f = roda(fora, 0, 0.55, 0.78);
  const passa = mix(roda(fora, -30, 0.66, 0.9), "#7fd0ff", 0.35);
  return [chao, mix(chao, f, 0.1), mix(chao, f, 0.32), mix(chao, f, 0.52), f, passa, mix(passa, "#ffffff", 0.35), mix(meio, "#ffffff", 0.7), mix(meio, "#000000", 0.28), mix(meio, "#000000", 0.14), meio, mix(meio, "#ffffff", 0.25)];
};
export const rgbDe = (h: string) => partes(h);
