import React from "react";

/* O BONECO: um esqueleto de palito num espaço em que ele tem 100 de altura, o pé no zero e o y para baixo. Olha para a
   esquerda. Uma pose é um punhado de ângulos em graus: 0 aponta para o chão, 90 para a frente dele, 180 para cima. */

type P = { x: number; y: number };
type Corpo = { quadril: P; tronco: number; cabeca?: number; bracos: [number, number][]; pernas: [number, number][] };
export type Pose = { corpo: (t: number, g: number) => Corpo; atras?: Peca; frente?: Peca; naMao?: "celular" | "livro" | "copo" | "garfo"; empe?: boolean };
export type Cores = { tinta: string; papel: string; cor: string };
/** `espelho`: o boneco está virado para a direita; o que é letra se desvira. */
type Peca = React.FC<Cores & { t: number; g: number; espelho?: boolean }>;

const rad = Math.PI / 180;
const vai = (p: P, ang: number, l: number): P => ({ x: p.x - Math.sin(ang * rad) * l, y: p.y + Math.cos(ang * rad) * l });
const [COXA, CANELA, TRONCO, BRACO, ANTE, CABECA] = [22, 22, 32, 17, 16, 8.5];

export const juntasDe = (c: Corpo) => {
  const pescoco = vai(c.quadril, 180 - c.tronco, TRONCO);
  const ombro = vai(c.quadril, 180 - c.tronco, TRONCO - 3);
  const cabeca = vai(pescoco, 180 - (c.cabeca ?? c.tronco), CABECA);
  const membros = (de: P, m: [number, number][], a: number, b: number) => m.map(([x, y]) => { const meio = vai(de, x, a); return [de, meio, vai(meio, y, b)] as const; });
  return { pescoco, cabeca, bracos: membros(ombro, c.bracos, BRACO, ANTE), pernas: membros(c.quadril, c.pernas, COXA, CANELA) };
};
const mistura = (a: Corpo, b: Corpo, p: number): Corpo => {
  const m = (x: number, y: number) => x + (y - x) * p;
  const pares = (x: [number, number][], y: [number, number][]) => x.map((v, i) => [m(v[0], y[i]![0]), m(v[1], y[i]![1])] as [number, number]);
  return { quadril: { x: m(a.quadril.x, b.quadril.x), y: m(a.quadril.y, b.quadril.y) }, tronco: m(a.tronco, b.tronco), cabeca: m(a.cabeca ?? a.tronco, b.cabeca ?? b.tronco), bracos: pares(a.bracos, b.bracos), pernas: pares(a.pernas, b.pernas) };
};
const comemora = (t: number): Corpo => {
  const pulo = Math.abs(Math.sin(t * 6)) * 7;
  return { quadril: { x: 0, y: -43 - pulo }, tronco: 0, bracos: [[142 + Math.sin(t * 12) * 8, 165], [-142 - Math.sin(t * 12) * 8, -165]], pernas: [[12 + pulo * 1.5, 8 - pulo * 2], [-12 - pulo, -10 - pulo * 3]] };
};

const L: React.FC<{ d: string; w?: number; cor?: string; fill?: string; o?: number }> = ({ d, w = 2.4, cor, fill = "none", o }) => <path d={d} stroke={cor ?? "currentColor"} strokeWidth={w} fill={fill} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
const Fumaca: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => <>{[0, 1].map(i => { const u = (t * 0.45 + i * 0.5) % 1; const s = Math.sin(t * 2.4 + i * 2) * 1.6; return <L key={i} d={`M${x + i * 3.4} ${y - u * 7}q${s} -3 0 -5.5t0 -5.5`} w={1.1} o={Math.sin(u * Math.PI) * 0.5} />; })}</>;
const Mesa: React.FC<{ de: number; ate: number; y: number; papel: string }> = ({ de, ate, y, papel }) => <><L d={`M${de + 4} ${y}V0M${ate - 4} ${y}V0`} /><rect x={de} y={y - 1.6} width={ate - de} height={3.4} rx={1.7} fill={papel} stroke="currentColor" strokeWidth={2.2} /></>;
const Cadeira: Peca = ({ papel }) => <><L d="M8 -21L6 0M27 -21L30 0M27 -21L32 -54" /><rect x={5} y={-22.5} width={25} height={3.6} rx={1.8} fill={papel} stroke="currentColor" strokeWidth={2.2} /></>;
const senta = (bracos: [number, number][], tronco = 5): Corpo => ({ quadril: { x: 16, y: -25 }, tronco, bracos, pernas: [[86, 4], [94, 14]] });

const passada = (t: number, giro: number, abre: number, dobra: number): [number, number][] => [0, Math.PI].map(f => { const a = t * giro + f; const coxa = 4 + abre * Math.sin(a); return [coxa, coxa - 6 - dobra * Math.max(0, Math.cos(a))]; });

export const POSES: Record<string, Pose> = {
  parado: { empe: true, corpo: (t, g) => ({ quadril: { x: 0, y: -43.4 }, tronco: Math.sin(t * 1.5) * 1.4, bracos: [[14 + g * 60, 24 + g * 70], [-13, -6]], pernas: [[9, 9], [-9, -9]] }) },
  descansa: {
    naMao: "celular",
    corpo: (t, g) => ({ quadril: { x: 20, y: -24 }, tronco: -24 + Math.sin(t * 1.3), cabeca: -14, bracos: [[34, 118 + g * 26], [30, 78]], pernas: [[92, 14 + Math.sin(t * 1.8) * 3], [84, 34 + Math.sin(t * 1.8) * 5]] }),
    atras: ({ papel, t }) => <><L d="M12 -19L4 0M26 -19L36 0M27 -20L44 -58" /><rect x={-2} y={-21.5} width={31} height={3.6} rx={1.8} fill={papel} stroke="currentColor" strokeWidth={2.2} /><Mesa de={-58} ate={-34} y={-27} papel={papel} /><path d="M-51 -38h9v8q0 1.5 -1.5 1.5h-6q-1.5 0 -1.5 -1.5zM-42 -36q4.5 0 4.5 2.5t-4.5 2.5" fill={papel} stroke="currentColor" strokeWidth={2} /><Fumaca x={-48.5} y={-40} t={t} /></>,
  },
  grava: {
    naMao: "celular", empe: true,
    corpo: (t, g) => ({ quadril: { x: -6 + Math.sin(t * 2.2) * 0.8, y: -43.4 }, tronco: Math.sin(t * 2.2) * 2, bracos: [[112 + g * 12, 148 + g * 22], [-16, 12 + Math.sin(t * 3) * 8]], pernas: [[9, 9], [-9, -9]] }),
    atras: ({ cor, papel, t }) => <><circle cx={42} cy={-66} r={21} fill={cor} opacity={0.13 + 0.03 * Math.sin(t * 3)} /><circle cx={42} cy={-66} r={13.5} fill={papel} stroke="currentColor" strokeWidth={3.6} /><L d="M42 -52V-13M42 -13L33 0M42 -13L51 0M42 -13V0" /></>,
  },
  corre: {
    empe: true,
    corpo: t => ({ quadril: { x: 4, y: -45.5 - Math.abs(Math.sin(t * 9)) * 2.5 }, tronco: 11, bracos: [[42 * Math.sin(t * 9 + Math.PI), 42 * Math.sin(t * 9 + Math.PI) + 78], [42 * Math.sin(t * 9), 42 * Math.sin(t * 9) + 78]], pernas: passada(t, 9, 38, 62) }),
    atras: ({ papel, t }) => <><L d="M-38 -3L-46 -50M-46 -50H-33" /><rect x={-42} y={-3.5} width={84} height={6} rx={3} fill={papel} stroke="currentColor" strokeWidth={2.2} />{[0, 1, 2, 3, 4].map(i => { const x = -36 + ((i * 15 + t * 62) % 75); return <L key={i} d={`M${x} -0.5h4`} w={1.3} o={0.55} />; })}{[0, 1, 2].map(i => { const u = (t * 1.7 + i * 0.33) % 1; return <L key={i} d={`M${26 + u * 22} ${-68 + i * 17}h${10 - u * 5}`} w={1.6} o={0.5 * (1 - u)} />; })}</>,
  },
  caminha: {
    empe: true,
    corpo: t => ({ quadril: { x: 0, y: -43.5 + Math.abs(Math.sin(t * 5)) * 1.2 }, tronco: 3, bracos: [[24 * Math.sin(t * 5 + Math.PI), 24 * Math.sin(t * 5 + Math.PI) + 14], [24 * Math.sin(t * 5), 24 * Math.sin(t * 5) + 14]], pernas: passada(t, 5, 23, 26) }),
    atras: ({ cor, t }) => <>{[0, 1].map(i => { const x = -48 + ((i * 48 + t * 20) % 96); const o = Math.min(1, (48 - Math.abs(x)) / 16); return <g key={i} opacity={Math.max(0, o)}><L d={`M${x} 0V-34`} /><circle cx={x} cy={-46} r={15} fill={cor} opacity={0.22} /><circle cx={x} cy={-46} r={15} fill="none" stroke="currentColor" strokeWidth={2} /></g>; })}</>,
  },
  treina: {
    empe: true,
    corpo: t => { const s = 0.5 - 0.5 * Math.cos(t * 3.2); return { quadril: { x: 3 * (1 - s), y: -43 + (1 - s) * 5 }, tronco: 5 * (1 - s), cabeca: 0, bracos: [[48 + s * 124, 168 + s * 10], [40 + s * 130, 172 + s * 6]], pernas: [[12 + (1 - s) * 16, 9 - (1 - s) * 21], [-10 + (1 - s) * 16, -9 - (1 - s) * 21]] }; },
    frente: ({ papel, cor, t }) => { const c = POSES.treina!.corpo(t, 0); const m = juntasDe(c).bracos[0]![2]; return <><circle cx={m.x} cy={m.y} r={14} fill={papel} stroke="currentColor" strokeWidth={2.8} /><circle cx={m.x} cy={m.y} r={9} fill={cor} opacity={0.3} /><circle cx={m.x} cy={m.y} r={2.6} fill="currentColor" /></>; },
  },
  trabalha: {
    corpo: (t, g) => senta([[24, 72 + Math.sin(t * 17) * 4 + g * 20], [16, 76 + Math.sin(t * 17 + 2) * 4]]),
    atras: Cadeira,
    frente: ({ papel, cor }) => <><Mesa de={-56} ate={-6} y={-35} papel={papel} /><path d="M-22 -37.5L-28 -56H-46L-40 -37.5Z" fill={papel} stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" /><path d="M-26.5 -41L-30 -52.5H-42L-38.3 -41Z" fill={cor} opacity={0.3} /><L d="M-40 -37.5H-10" w={2.6} /></>,
  },
  le: { naMao: "livro", corpo: (t, g) => senta([[34, 98 + g * 8 + Math.sin(t * 1.5) * 2], [26, 94]], 2), atras: Cadeira },
  come: {
    naMao: "garfo",
    corpo: t => { const s = 0.5 - 0.5 * Math.cos(t * 3); return senta([[30 + s * 22, 66 + s * 82], [20, 70]]); },
    atras: Cadeira,
    frente: ({ papel, cor, t }) => <><Mesa de={-56} ate={-6} y={-35} papel={papel} /><path d="M-44 -41H-18Q-20 -36.5 -26 -36.5H-36Q-42 -36.5 -44 -41Z" fill={papel} stroke="currentColor" strokeWidth={2} /><path d="M-40 -41.5Q-31 -52 -22 -41.5Z" fill={cor} opacity={0.4} stroke="currentColor" strokeWidth={1.8} /><Fumaca x={-33} y={-51} t={t} /></>,
  },
  bebe: { naMao: "copo", empe: true, corpo: t => { const s = 0.5 - 0.5 * Math.cos(t * 2.6); return { quadril: { x: 0, y: -43.4 }, tronco: -s * 4, bracos: [[30 + s * 34, 74 + s * 84], [-14, -4]], pernas: [[9, 9], [-9, -9]] }; } },
  dorme: {
    corpo: t => ({ quadril: { x: -6, y: -26 }, tronco: -88, cabeca: -80, bracos: [[78, 84], [60, 110]], pernas: [[91, 88 + Math.sin(t) * 1], [96, 80]] }),
    atras: ({ papel }) => <><L d="M-56 -30V0M46 -44V0" w={3} /><rect x={-56} y={-19} width={102} height={9} rx={3} fill={papel} stroke="currentColor" strokeWidth={2.2} /><rect x={25} y={-26} width={20} height={8} rx={4} fill={papel} stroke="currentColor" strokeWidth={2} /></>,
    frente: ({ papel, cor, t, espelho }) => { const a = Math.sin(t * 1.6) * 1.4; return <><path d={`M-54 -17V-28Q-30 ${-34 - a} 4 ${-33 - a}Q14 -32 14 -17Z`} fill={papel} stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" /><path d={`M-54 -17V-28Q-30 ${-34 - a} 4 ${-33 - a}Q14 -32 14 -17Z`} fill={cor} opacity={0.2} />{[0, 1, 2].map(i => { const u = (t * 0.4 + i / 3) % 1; const l = 3 + u * 5; return <L key={i} d={espelho ? `M${34 + u * 9 + l} ${-44 - u * 34}h${-l}l${l} ${l}h${-l}` : `M${34 + u * 9} ${-44 - u * 34}h${l}l${-l} ${l}h${l}`} w={1.7} o={Math.sin(u * Math.PI)} />; })}</>; },
  },
};
export const poseDe = (id?: string): Pose => POSES[id ?? ""] ?? POSES.parado!;
/** De onde sai o que ele faz: a mão da frente. */
export const maoDe = (id: string | undefined, t: number): P => juntasDe(poseDe(id).corpo(t, 1)).bracos[0]![2];

/** `g`: quanto do gesto (0 a 1), a cada coisa que ele soma. `festa`: 0 a 1, os braços para cima no fim (só quem está em pé). */
export const Boneco: React.FC<Cores & { pose?: string; t: number; g: number; festa: number; espelho?: boolean }> = ({ pose, t, g, festa, espelho, ...cores }) => {
  const { corpo, atras: Atras, frente: Frente, naMao, empe } = poseDe(pose);
  const f = empe ? festa : 0;
  const c = f > 0 ? mistura(corpo(t, g), comemora(t), f) : corpo(t, g);
  const j = juntasDe(c);
  const linha = (m: readonly P[]) => `M${m.map(p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("L")}`;
  const [frente, tras] = [j.bracos[0]!, j.bracos[1]!];
  const mao = frente[2]!;
  const ang = c.bracos[0]![1];
  return (
    <g color={cores.tinta}>
      {Atras && <Atras {...cores} t={t} g={g} espelho={espelho} />}
      <L d={linha(tras)} w={3} />
      <L d={linha(j.pernas[1]!)} w={3.2} />
      <L d={linha(j.pernas[0]!)} w={3.2} />
      <L d={linha([c.quadril, j.pescoco])} w={3.4} />
      <circle cx={j.cabeca.x} cy={j.cabeca.y} r={CABECA} fill={cores.papel} stroke="currentColor" strokeWidth={3} />
      {Frente && f < 0.5 && <Frente {...cores} t={t} g={g} espelho={espelho} />}
      <L d={linha(frente)} w={3} />
      {naMao && (
        <g transform={`translate(${mao.x.toFixed(2)} ${mao.y.toFixed(2)}) rotate(${(ang - 160).toFixed(1)})`}>
          {naMao === "celular" && <><rect x={-4.5} y={-13} width={9} height={15} rx={2} fill={cores.papel} stroke="currentColor" strokeWidth={2} /><rect x={-2.6} y={-10.8} width={5.2} height={10} rx={0.8} fill={cores.cor} opacity={0.35} /></>}
          {naMao === "copo" && <><path d="M-4.5 -11H4.5L3.5 2H-3.5Z" fill={cores.papel} stroke="currentColor" strokeWidth={1.9} strokeLinejoin="round" /><path d="M-3.7 -6H3.7L3.1 1H-3.1Z" fill={cores.cor} opacity={0.4} /></>}
          {naMao === "garfo" && <L d="M0 2V-9M-2 -13V-9H2V-13M0 -13V-9" w={1.5} />}
          {naMao === "livro" && <g transform="rotate(58)"><path d="M0 0L-13 -3V-19L0 -16L13 -19V-3Z" fill={cores.papel} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" /><L d="M0 0V-16" w={1.6} /><path d="M-13 -3V-19L0 -16V0Z" fill={cores.cor} opacity={0.25} /></g>}
        </g>
      )}
    </g>
  );
};

/* ---- as coisas que se acumulam: um quadrado de 100, no meio do zero ---- */
type Coisa = React.FC<Cores>;
const T = { stroke: "currentColor", strokeWidth: 6, strokeLinejoin: "round", strokeLinecap: "round" } as const;
export const COISAS: Record<string, Coisa> = {
  post: ({ papel, cor }) => <><rect x={-33} y={-42} width={66} height={84} rx={11} fill={papel} {...T} /><path d="M-22 6L-7 -20L4 -5L11 -14L23 6Z" fill={cor} /><path d="M-20 19H20M-20 30H6" {...T} strokeWidth={5} fill="none" /></>,
  moeda: ({ papel, cor }) => <><circle r={40} fill={papel} {...T} /><circle r={29} fill={cor} opacity={0.35} /><path d="M9 -13Q0 -21 -8 -14T0 0T8 14T-9 13M0 -24V24" {...T} strokeWidth={5} fill="none" /></>,
  nota: ({ papel, cor }) => <><rect x={-45} y={-27} width={90} height={54} rx={7} fill={papel} {...T} /><circle r={14} fill={cor} opacity={0.55} /><path d="M-32 -13V13M32 -13V13" {...T} strokeWidth={5} /></>,
  livro: ({ papel, cor }) => <><path d="M-30 -40H26Q32 -40 32 -34V40H-22Q-32 40 -32 30V-36Z" fill={papel} {...T} /><path d="M-16 -40H26Q32 -40 32 -34V24H-16Z" fill={cor} opacity={0.4} /><path d="M-32 30Q-32 24 -22 24H32M-16 -38V24" {...T} strokeWidth={5} fill="none" /></>,
  copo: ({ papel, cor }) => <><path d="M-29 -40H29L21 40H-21Z" fill={papel} {...T} /><path d="M-23 -14H23L18 35H-18Z" fill={cor} opacity={0.45} /></>,
  cafe: ({ papel, cor }) => <><path d="M-32 -26H20V18Q20 34 4 34H-16Q-32 34 -32 18Z" fill={papel} {...T} /><path d="M20 -14Q40 -14 40 2T20 18" {...T} fill="none" /><path d="M-26 -12H14V16Q14 28 2 28H-14Q-26 28 -26 16Z" fill={cor} opacity={0.4} /></>,
  prato: ({ papel, cor }) => <><circle r={41} fill={papel} {...T} /><circle r={24} fill={cor} opacity={0.4} /><circle r={24} fill="none" {...T} strokeWidth={4} /></>,
  hamburguer: ({ papel, cor }) => <><path d="M-38 -8Q-36 -38 0 -38T38 -8Z" fill={papel} {...T} /><rect x={-41} y={-6} width={82} height={17} rx={8} fill={cor} opacity={0.75} /><rect x={-41} y={-6} width={82} height={17} rx={8} fill="none" {...T} strokeWidth={5} /><path d="M-37 13H37V20Q37 34 24 34H-24Q-37 34 -37 20Z" fill={papel} {...T} /></>,
  fruta: ({ papel, cor }) => <><path d="M0 -18Q-14 -30 -29 -18Q-43 0 -26 28Q-16 42 0 35Q16 42 26 28Q43 0 29 -18Q14 -30 0 -18Z" fill={papel} {...T} /><path d="M0 -18Q14 -30 29 -18Q43 0 26 28Q16 42 0 35Z" fill={cor} opacity={0.4} /><path d="M0 -18Q0 -36 13 -42" {...T} fill="none" /></>,
  tenis: ({ papel, cor }) => <><path d="M-42 -16Q-26 -8 -16 -30L22 0Q42 4 42 22V28H-42Z" fill={papel} {...T} /><path d="M-42 14H42V28H-42Z" fill={cor} opacity={0.6} /><path d="M-6 -18L-14 -8M6 -9L-2 1M-42 14H41" {...T} strokeWidth={5} fill="none" /></>,
  halter: ({ papel, cor }) => <><path d="M-20 0H20" {...T} strokeWidth={9} />{[-1, 1].map(s => <g key={s}><rect x={s * 28 - 10} y={-29} width={20} height={58} rx={6} fill={papel} {...T} /><rect x={s * 28 - 10} y={-29} width={20} height={58} rx={6} fill={cor} opacity={0.35} /></g>)}</>,
  lua: ({ papel, cor }) => <><path d="M12 -40A41 41 0 1 0 40 16A33 33 0 0 1 12 -40Z" fill={papel} {...T} /><path d="M12 -40A41 41 0 1 0 40 16A33 33 0 0 1 12 -40Z" fill={cor} opacity={0.35} /></>,
  cigarro: ({ papel, cor }) => <><rect x={-44} y={-2} width={88} height={20} rx={4} fill={papel} {...T} /><rect x={18} y={-2} width={26} height={20} rx={4} fill={cor} opacity={0.6} /><path d="M-38 -14Q-46 -24 -36 -31T-36 -46" {...T} strokeWidth={5} fill="none" opacity={0.6} /></>,
  pessoa: ({ papel, cor }) => <><path d="M-34 41Q-34 6 0 6T34 41Z" fill={papel} {...T} /><path d="M-34 41Q-34 6 0 6T34 41Z" fill={cor} opacity={0.4} /><circle cy={-18} r={21} fill={papel} {...T} /></>,
  coracao: ({ papel, cor }) => <><path d="M0 37Q-42 8 -42 -14Q-42 -36 -22 -36Q-7 -36 0 -20Q7 -36 22 -36Q42 -36 42 -14Q42 8 0 37Z" fill={papel} {...T} /><path d="M0 37Q-42 8 -42 -14Q-42 -36 -22 -36Q-7 -36 0 -20Q7 -36 22 -36Q42 -36 42 -14Q42 8 0 37Z" fill={cor} opacity={0.6} /></>,
  hora: ({ papel, cor }) => <><circle r={40} fill={papel} {...T} /><path d="M0 0V-34A34 34 0 0 1 34 0Z" fill={cor} opacity={0.5} /><path d="M0 -24V0H18" {...T} fill="none" /></>,
  papel: ({ papel, cor }) => <><path d="M-31 -42H12L31 -23V42H-31Z" fill={papel} {...T} /><path d="M-17 -10H17M-17 7H17M-17 24H4" {...T} stroke={cor} strokeWidth={6} fill="none" /></>,
};
