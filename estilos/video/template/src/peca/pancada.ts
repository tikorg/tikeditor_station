/* A PANCADA NA BATIDA (2026-12-27, o reel da cadeira; o dono: "ficou incrível"). O quadro INTEIRO (a gravação, as imagens, os
   cartões) reage junto com a música: um instante antes ele se borra para dentro; na batida acende, dá um tranco e abre a cor;
   depois assenta. O cartão `pancada` diz os golpes (`batidas`), esta conta diz o que acontece com o quadro em cada segundo, e
   `NaPancada.tsx` desenha. Sem memória: um quadro sai igual em qualquer ordem. */

export const PANCADAS = ["completa", "zoom", "luz", "tranco", "respiro"] as const;
export type JeitoDaPancada = (typeof PANCADAS)[number];
/** `forca`: 1 (leve), 2 (a de sempre) ou 3 (a virada: escurece antes e um quadro fica em preto e branco). */
export type Golpe = { em: number; jeito?: JeitoDaPancada; forca?: number };
export type NoQuadro = {
  /** quanto o quadro está mais perto (0,06 = 6%), o deslocamento (partes do lado menor) e o giro (graus) */
  perto: number; x: number; y: number; giro: number;
  /** o borrão de zoom (0,1 = os pontos correm 10% para fora), e quanto a cor se abre (0 a 1) */
  borrao: number; cor: number;
  luz: number; escuro: number; cinza: boolean;
};

/** Quanto cada jeito usa de cada coisa: [zoom e borrão, luz, tranco]. */
const PESO: Record<JeitoDaPancada, [number, number, number]> = { completa: [1, 1, 1], zoom: [1, 0.15, 0.25], luz: [0.25, 1, 0], tranco: [0.4, 0.2, 1.25], respiro: [0.35, 0.3, 0] };
const FORCA = [0, 0.36, 0.62, 1];
/** Dois clarões mais perto que isto piscariam mais de 3 vezes por segundo, o que faz mal a quem tem epilepsia: o segundo não acende. */
export const ENTRE_CLAROES = 0.34;
export const ANTES = 0.17, DEPOIS = 0.62;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export type GolpeLido = { em: number; f: number; zoom: number; luz: number; tranco: number; forte: boolean; vira: number };

/** Os golpes em ordem, com o que cada um faz; o que não é um golpe sai da lista. */
export const golpes = (lista: unknown): GolpeLido[] => {
  let acendeu = -9;
  return (Array.isArray(lista) ? (lista as Partial<Golpe>[]) : [])
    .filter((g): g is Golpe => !!g && num(g.em))
    .sort((a, b) => a.em - b.em)
    .map((g, i) => {
      const f = FORCA[Math.round(Math.min(3, Math.max(1, num(g.forca) ? g.forca : 2)))]!;
      const [zoom, luz, tranco] = PESO[g.jeito as JeitoDaPancada] ?? PESO.completa;
      const acende = g.em - acendeu >= ENTRE_CLAROES - 1e-6;
      if (acende && luz * f > 0.2) acendeu = g.em;
      return { em: g.em, f, zoom: zoom * f, luz: acende ? luz * f : 0, tranco: tranco * f, forte: f === 1 && (g.jeito ?? "completa") === "completa" && acende, vira: i * 2.399 };
    });
};

/** O que acontece com o quadro no segundo `t`, ou null (nenhum golpe por perto: o quadro é o de sempre). `W` e `H`: o quadro. */
export const pancadaEm = (lista: GolpeLido[], t: number, W: number, H: number): NoQuadro | null => {
  const o: NoQuadro = { perto: 0, x: 0, y: 0, giro: 0, borrao: 0, cor: 0, luz: 0, escuro: 0, cinza: false };
  let perto = false;
  for (const g of lista) {
    const u = t - g.em + 1e-6;
    if (u < -ANTES || u >= DEPOIS) continue;
    perto = true;
    if (u < 0) {
      const p = Math.max(0, 1 + u / 0.075);
      o.borrao += 0.085 * p * g.zoom;
      o.perto += 0.035 * p * g.zoom;
      if (g.forte) o.escuro = Math.max(o.escuro, 0.52 * (1 + u / ANTES));
      continue;
    }
    const some = Math.min(1, (DEPOIS - u) / 0.12);
    o.perto += 0.062 * g.zoom * Math.exp(-7 * u) * some;
    o.borrao += 0.15 * g.zoom * Math.max(0, 1 - u / 0.11) ** 1.6;
    o.cor += g.zoom * Math.exp(-6.9 * u) * some;
    o.luz += g.luz * Math.exp(-12.6 * u) * some;
    const a = g.tranco * Math.exp(-8.5 * u) * some;
    o.x += 0.0185 * a * Math.cos(2 * Math.PI * 8 * u + g.vira);
    o.y += 0.0139 * a * Math.sin(2 * Math.PI * 7 * u + g.vira * 1.7 + 0.8);
    o.giro += 0.85 * a * Math.sin(2 * Math.PI * 6 * u + g.vira * 0.7);
    if (g.forte && u >= 1 / 30 - 1e-4 && u < 2 / 30 - 1e-4) o.cinza = true;
  }
  if (!perto) return null;
  // o tranco e o giro nunca mostram a beira do quadro: ele chega perto o bastante para cobri-la
  const lado = Math.min(W, H);
  o.perto = Math.max(o.perto, 2 * Math.max((Math.abs(o.x) * lado) / W, (Math.abs(o.y) * lado) / H) + ((Math.abs(o.giro) * Math.PI) / 180) * Math.max(W / H, H / W));
  o.luz = Math.min(1.1, o.luz);
  o.cor = Math.min(1, o.cor);
  o.borrao = Math.min(0.2, o.borrao);
  return o;
};

export type Faisca = { em: number; x: number; y: number; vx: number; vy: number; tam: number; vida: number; freia: number; fase: number };
const acaso = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233 + 4.1) * 43758.5453; return s - Math.floor(s); };
/** As faíscas de cada golpe (x, y e velocidade em partes do lado menor do quadro; o zero é o meio). */
export const faiscas = (lista: GolpeLido[]): Faisca[] =>
  lista.flatMap((g, n) =>
    Array.from({ length: g.f < 0.5 ? 0 : Math.round(56 * g.f * g.f) }, (_, i) => {
      const r = (k: number) => acaso(n * 97 + i, k), a = r(1) * 2 * Math.PI, v = (0.08 + 0.55 * r(2) ** 1.7) * g.f;
      return { em: g.em, x: (r(3) + r(4) - 1) * 0.34, y: (r(5) + r(6) - 1) * 0.34, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 0.055, tam: r(7) < 0.84 ? 1.6 + 2 * r(8) : 4.5 + 3.5 * r(8), vida: 0.7 + 1 * r(9), freia: 1.6 + 1.6 * r(10), fase: r(11) * 6.28 };
    }),
  );
