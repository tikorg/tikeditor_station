import React from "react";
import { mix } from "../../theme";
import { sorte } from "../espaco";
import { escreve, type P, type Pronto } from "./conta";

/* O OBJETO DO FILME: o desenho que veio em `objeto`, já medido (`conta.ts`), com duas caras. Chapado e cinza (`vida` 0) ou aceso e
   translúcido (`vida` 1); `sobe` é até onde a luz já subiu nele, e `cauda`, os fios soltos, que chegam depois do corpo.
   O que dá o acabamento: linha fina, o miolo claro, um ponto branco só, e o que sai do corpo sumindo no escuro. */

const FIOS = Array.from({ length: 17 }, (_, i) => ({
  x: -0.38 + (i * 0.76) / 16, longo: 92 + 58 * sorte(i * 3.1 + 1), grosso: 0.7 + 1.3 * sorte(i * 5.7 + 2), fase: sorte(i * 7.9 + 3) * 6.28, ramo: i % 2 === 0,
}));
export type VivoProps = { objeto: Pronto; marca: string; vida: number; sobe?: number; abre?: number; luzes?: number[]; fibra?: number; t: number; cauda?: (solta: number) => { x: number; y: number }; bate?: number };
/** Apagar um grupo que tem desfoque dentro: quase opaco (0,6 a 1), o Chrome pinta por um quadro uma cópia do desenho acima
    dele quando isso é feito com `opacity`; com o filtro, não. O Safari não filtra dentro do SVG: ali a faixa fica opaca. */
export const apaga = (a: number): { opacity?: number; style?: React.CSSProperties } => (a >= 1 ? {} : a > 0.6 ? { style: { filter: `opacity(${a.toFixed(4)})` } } : { opacity: Math.max(0, a) });
export const Corpo: React.FC<VivoProps> = ({ objeto: o, marca, vida, sobe = 1, abre = 0, luzes = [], fibra = 0, t, cauda, bate = 0 }) => {
  const id = React.useId().replace(/:/g, "");
  const cinza = "#8b877f";
  const [claro, meio, fundo] = [mix(marca, "#ffffff", 0.62), mix(marca, "#ffffff", 0.18), mix(marca, "#050608", 0.6)];
  const { x0, x1, y0: topo } = o.caixa;
  const [larg, meioX] = [x1 - x0, (x0 + x1) / 2];
  const linha = 210 - 350 * sobe;
  const soltos = o.fios ? FIOS : [];
  const fio = (f: (typeof FIOS)[number], i: number, vivo: boolean) => {
    const raiz = meioX + f.x * larg;
    const y0 = o.beira(raiz) - 8;
    const pts = Array.from({ length: 11 }, (_, j) => {
      const u = j / 10;
      const c = cauda ? cauda(u) : { x: 0, y: 0 };
      const onda = Math.sin(t * 1.5 + f.fase - u * 3.4) * 7 * u + Math.sin(t * 0.7 + f.fase * 2) * 4 * u;
      return [raiz + f.x * larg * 0.22 * u + onda + c.x, y0 + f.longo * u + c.y] as const;
    });
    // uma curva lisa pelos pontos
    const curva = (de: number, desvio = 0) => {
      const l = pts.slice(de).map(([x, y], j, q) => [x + desvio * (j / Math.max(1, q.length - 1)) ** 1.4, y] as const);
      const n = (v: number) => v.toFixed(2);
      return l.slice(1, -1).reduce((d, [x, y], j) => `${d}Q${n(x)} ${n(y)} ${n((x + l[j + 2]![0]) / 2)} ${n((y + l[j + 2]![1]) / 2)}`, `M${n(l[0]![0])} ${n(l[0]![1])}`);
    };
    const cor = vivo ? `url(#${id}f)` : `url(#${id}fc)`;
    // a gota de luz que desce pelo fio
    const g = (t * 0.33 + f.fase) % 1;
    const n = Math.min(9, Math.floor(g * 10));
    const [gx, gy] = [0, 1].map(d => pts[n]![d]! + (pts[n + 1]![d]! - pts[n]![d]!) * (g * 10 - n));
    return (
      <g key={i}>
        <path d={curva(0)} fill="none" stroke={cor} strokeWidth={f.grosso * 1.25} strokeLinecap="round" />
        {f.ramo && <path d={curva(4, i % 4 ? 17 : -17)} fill="none" stroke={cor} strokeWidth={f.grosso * 0.7} strokeLinecap="round" />}
        {vivo && i % 3 === 0 && <circle cx={gx} cy={gy} r={1.7} fill="#ffffff" opacity={Math.sin(Math.PI * g) * 0.9} />}
      </g>
    );
  };
  return (
    <g>
      <defs>
        <radialGradient id={`${id}v`} gradientUnits="userSpaceOnUse" cx={o.nucleo[0] - 6} cy={o.nucleo[1] - 2} r={Math.max(104, larg * 0.62)}>
          <stop offset="0" stopColor={mix(marca, "#ffffff", 0.5)} stopOpacity={0.95} />
          <stop offset="0.4" stopColor={meio} stopOpacity={0.82} />
          <stop offset="0.8" stopColor={mix(marca, "#050608", 0.38)} stopOpacity={0.86} />
          <stop offset="1" stopColor={fundo} stopOpacity={0.92} />
        </radialGradient>
        <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="222"><stop offset="0" stopColor={claro} stopOpacity={0.95} /><stop offset="0.5" stopColor={marca} stopOpacity={0.8} /><stop offset="1" stopColor={marca} stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}fc`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="212"><stop offset="0" stopColor={cinza} stopOpacity={0.85} /><stop offset="1" stopColor={cinza} stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="0" y1="-130" x2="0" y2="-84"><stop offset="0" stopColor="#000" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <mask id={`${id}k`} maskUnits="userSpaceOnUse" x={-160} y={-150} width={320} height={320}><rect x={-160} y={-150} width={320} height={320} fill={`url(#${id}m)`} /></mask>
        <clipPath id={`${id}s`}><rect x={-200} y={linha} width={400} height={700} /></clipPath>
        <clipPath id={`${id}a`}><rect x={-200} y={-300} width={400} height={300 + linha} /></clipPath>
        <clipPath id={`${id}c`}><path d={o.corpo} clipRule="evenodd" /></clipPath>
        <filter id={`${id}g`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="13" /></filter>
        <filter id={`${id}p`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={`${id}q`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      {(vida < 1 || sobe < 1) && (
        <g opacity={sobe < 1 ? 1 : 1 - vida} clipPath={sobe < 1 ? `url(#${id}a)` : undefined}>
          {soltos.map((f, i) => fio(f, i, false))}
          <g mask={`url(#${id}k)`}>{o.tubos.map(({ d, grosso: g }, i) => <path key={i} d={d} fill="none" stroke={mix(cinza, "#000000", 0.3)} strokeWidth={g} />)}</g>
          <path d={o.corpo} fillRule="evenodd" fill={cinza} />
        </g>
      )}
      {vida > 0 && (
        <g {...apaga(vida)} clipPath={sobe < 1 ? `url(#${id}s)` : undefined}>
          <path d={o.corpo} fillRule="evenodd" fill={marca} opacity={0.5 + 0.25 * bate} filter={`url(#${id}g)`} />
          <g>{soltos.map((f, i) => fio(f, i, true))}</g>
          <g mask={`url(#${id}k)`}>
            {o.tubos.map(({ d, grosso: g }, i) => <g key={i}><path d={d} fill="none" stroke={claro} strokeWidth={g + 1.6} opacity={0.85} /><path d={d} fill="none" stroke={mix(marca, "#08090c", 0.62)} strokeWidth={g - 0.6} /><path d={d} fill="none" stroke={meio} strokeWidth={g * 0.36} opacity={0.5} filter={`url(#${id}q)`} /></g>)}
          </g>
          <path d={o.corpo} fillRule="evenodd" fill={mix(marca, "#08090c", 0.72)} />
          <path d={o.corpo} fillRule="evenodd" fill={`url(#${id}v)`} opacity={1 - 0.82 * abre} />
          <g clipPath={`url(#${id}c)`}>
            {/* as linhas do volume, e as fibras que acendem quando a fala é do músculo */}
            {Array.from({ length: 13 }, (_, i) => {
              const x = meioX + larg * (-0.6 + i * 0.098);
              const k = clamp(fibra * 1.9 - i * 0.07);
              const d = `M${x} -70C${x - 26} -22 ${meioX + (x - meioX) * 0.5 - 12} 48 ${meioX + (x - meioX) * 0.12 + 20} 104`;
              return <g key={i} opacity={1 - abre}><path d={d} fill="none" stroke={claro} strokeWidth={0.8} opacity={0.3} />{k > 0 && <path d={d} fill="none" stroke="#ffffff" strokeWidth={1.7} pathLength={1} strokeDasharray={`${k.toFixed(3)} 2`} opacity={0.75} />}</g>;
            })}
            <g fill="none" stroke={claro} strokeLinecap="round" opacity={0.75 * (1 - abre)}>{o.linhas.map((d, i) => <path key={i} d={d} strokeWidth={i ? 1.3 : 2.2} />)}</g>
            <ellipse cx={x0 + 0.29 * larg} cy={topo + 26} rx={0.2 * larg} ry={11} fill="#ffffff" opacity={0.5 * (1 - abre)} transform={`rotate(-24 ${x0 + 0.29 * larg} ${topo + 26})`} filter={`url(#${id}p)`} />
          </g>
          {abre > 0 && o.partes.map(({ d, meio: [mx, my] }, i) => {
            const a = luzes[i] ?? 0;
            return <g key={i} opacity={abre}>{a > 0.02 && <path d={d} fill={marca} opacity={0.8 * a} filter={`url(#${id}p)`} />}<path d={d} fill={mix(mix(marca, "#08090c", 0.84), mix(marca, "#ffffff", 0.12), a)} stroke={mix(marca, "#ffffff", 0.35 + 0.4 * a)} strokeWidth={1.3} strokeLinejoin="round" />{a > 0.02 && <ellipse cx={mx} cy={my} rx={9} ry={7} fill="#ffffff" opacity={0.85 * a} filter={`url(#${id}p)`} />}</g>;
          })}
          <path d={o.corpo} fillRule="evenodd" fill="none" stroke={mix(marca, "#ffffff", 0.75)} strokeWidth={1.5} />
          {/* o ponto mais claro do quadro: um só */}
          <g opacity={1 - abre}><circle cx={o.nucleo[0]} cy={o.nucleo[1]} r={19 + 7 * bate} fill="#ffffff" opacity={0.6} filter={`url(#${id}p)`} /><circle cx={o.nucleo[0]} cy={o.nucleo[1]} r={7 + 2 * bate} fill="#ffffff" filter={`url(#${id}q)`} /></g>
        </g>
      )}
      {sobe > 0.01 && sobe < 0.99 && <rect x={meioX - larg / 2 - 48} y={linha - 0.8} width={larg + 96} height={1.6} rx={0.8} fill="#ffffff" />}
    </g>
  );
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));


/** A coisa que fica ao lado do objeto, só na linha: cada traço se risca, e o que é fechado ganha um cinza por dentro. */
export const Ao: React.FC<{ cada: P[][][]; p: number; grosso: number }> = ({ cada, p, grosso }) => {
  const id = React.useId().replace(/:/g, "");
  return (
    <g stroke="#d8d4cb" strokeWidth={grosso} strokeLinejoin="round" strokeLinecap="round">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#565a61" /><stop offset="1" stopColor="#26292e" /></linearGradient></defs>
      {cada.map((ts, i) => {
        const fechado = ts.every(t => Math.hypot(t[0]![0] - t.at(-1)![0], t[0]![1] - t.at(-1)![1]) < 0.01);
        const vez = Math.min(0.12, 0.8 / cada.length) * i;
        return <path key={i} d={escreve(ts)} pathLength={1} strokeDasharray={`${Math.max(0.001, clamp(p * 2 - vez)).toFixed(3)} 2`} fill={fechado ? `url(#${id})` : "none"} fillOpacity={clamp(p * 2 - 0.6 - vez * 0.4)} />;
      })}
    </g>
  );
};
