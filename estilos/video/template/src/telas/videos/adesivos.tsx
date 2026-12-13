import { useId } from "react";
import { interpolate } from "remotion";

/* OS ADESIVOS (dynamic edit, 2026-12-07): figurinhas com volume, desenhadas em código (nunca um emoji da plataforma nem a
   arte de alguém), com luz de cima, sombra embaixo e um brilho. Usadas em cima do cartão em destaque (`videos`) e
   soltas no quadro (`adesivo`). Um desenho novo: um componente aqui e o nome dele em `ADESIVOS`. */

export const ADESIVOS_NOMES = ["brilho", "estrela", "coracao", "camera", "dinheiro", "foguete", "raio", "trofeu"] as const;
export type NomeDoAdesivo = (typeof ADESIVOS_NOMES)[number];

/** O salto de um adesivo que nasce num corte (medido num vídeo de referência, 30 q/s, o tamanho linear do adesivo
    novo; quadro 0 = o primeiro depois do corte): chega ao tamanho em ~3 quadros, passa 7% e assenta em ~10. */
const SALTO_Q = [0, 1, 2, 3, 4, 5, 6, 8, 9];
const SALTO_V = [0.05, 0.69, 0.95, 0.99, 1.06, 1.07, 1.06, 1.06, 1];
export const salto = (q: number) => (q < 0 ? 0 : interpolate(q, SALTO_Q, SALTO_V, { extrapolateRight: "clamp" }));

/** A flutuação de quem já pousou: sobe e desce ~3% do tamanho, gira ~3°, nunca para. `fase` desencontra dois juntos. */
export const flutua = (t: number, fase = 0) => ({ y: Math.sin(t * 2.1 + fase) * 0.03, giro: Math.sin(t * 1.6 + fase * 1.7) * 3 });

type Ids = (nome: string) => string;
const useIds = (): Ids => {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return nome => `ad${base}${nome}`;
};

/** Um degradê vertical de luz (em cima) a sombra (embaixo). */
const Luz: React.FC<{ id: string; de: string; ate: string }> = ({ id, de, ate }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor={de} />
    <stop offset="1" stopColor={ate} />
  </linearGradient>
);
const Reflexo: React.FC<{ cx: number; cy: number; rx: number; ry: number; giro?: number }> = ({ cx, cy, rx, ry, giro = -25 }) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#ffffff" opacity={0.55} transform={`rotate(${giro} ${cx} ${cy})`} />;

const estrela4 = (cx: number, cy: number, r: number) => `M${cx} ${cy - r} C${cx + r * 0.16} ${cy - r * 0.16} ${cx + r * 0.16} ${cy - r * 0.16} ${cx + r} ${cy} C${cx + r * 0.16} ${cy + r * 0.16} ${cx + r * 0.16} ${cy + r * 0.16} ${cx} ${cy + r} C${cx - r * 0.16} ${cy + r * 0.16} ${cx - r * 0.16} ${cy + r * 0.16} ${cx - r} ${cy} C${cx - r * 0.16} ${cy - r * 0.16} ${cx - r * 0.16} ${cy - r * 0.16} ${cx} ${cy - r}Z`;
const estrela5 = (cx: number, cy: number, r: number, ri: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? ri : r;
    return `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ") + "Z";

const DESENHOS: Record<NomeDoAdesivo, (id: Ids) => React.ReactNode> = {
  brilho: id => (
    <>
      <defs><Luz id={id("o")} de="#fff3a6" ate="#f2a20c" /></defs>
      {[
        [92, 108, 66],
        [152, 52, 34],
        [150, 158, 24],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <path d={estrela4(x!, y!, r!)} fill={`url(#${id("o")})`} stroke="#c97a06" strokeWidth={2.5} strokeLinejoin="round" />
          <path d={estrela4(x! - r! * 0.12, y! - r! * 0.12, r! * 0.42)} fill="#fffbe0" opacity={0.75} />
        </g>
      ))}
    </>
  ),
  estrela: id => (
    <>
      <defs><Luz id={id("o")} de="#ffe680" ate="#f0a30a" /></defs>
      <path d={estrela5(100, 106, 88, 40)} fill={`url(#${id("o")})`} stroke="#c57d05" strokeWidth={5} strokeLinejoin="round" />
      <path d={estrela5(100, 104, 56, 26)} fill="#ffd34d" opacity={0.65} />
      <Reflexo cx={78} cy={70} rx={18} ry={9} />
    </>
  ),
  coracao: id => (
    <>
      <defs><Luz id={id("v")} de="#ff7a8a" ate="#d1123a" /></defs>
      <path d="M100 176 C40 132 14 100 18 66 C22 34 54 18 80 30 C90 35 96 42 100 50 C104 42 110 35 120 30 C146 18 178 34 182 66 C186 100 160 132 100 176Z" fill={`url(#${id("v")})`} stroke="#a30d2c" strokeWidth={4} strokeLinejoin="round" />
      <Reflexo cx={58} cy={58} rx={20} ry={11} />
      <ellipse cx={136} cy={52} rx={7} ry={4} fill="#ffffff" opacity={0.5} />
    </>
  ),
  camera: id => (
    <>
      <defs>
        <Luz id={id("c")} de="#e9e4dc" ate="#9c958a" />
        <Luz id={id("p")} de="#4a423b" ate="#1d1915" />
        <radialGradient id={id("l")} cx="0.38" cy="0.35" r="0.7"><stop offset="0" stopColor="#6fa6d6" /><stop offset="0.45" stopColor="#1f3c5e" /><stop offset="1" stopColor="#05080d" /></radialGradient>
      </defs>
      <rect x={58} y={40} width={42} height={22} rx={6} fill={`url(#${id("p")})`} />
      <rect x={18} y={56} width={164} height={110} rx={20} fill={`url(#${id("c")})`} stroke="#6b645b" strokeWidth={4} />
      <rect x={18} y={92} width={164} height={50} fill={`url(#${id("p")})`} opacity={0.92} />
      <circle cx={100} cy={112} r={44} fill="#2b2520" stroke="#cfc8bd" strokeWidth={6} />
      <circle cx={100} cy={112} r={32} fill={`url(#${id("l")})`} />
      <ellipse cx={88} cy={100} rx={10} ry={6} fill="#ffffff" opacity={0.6} transform="rotate(-30 88 100)" />
      <rect x={146} y={66} width={22} height={14} rx={4} fill="#fff6d8" stroke="#8f887d" strokeWidth={2} />
      <Reflexo cx={48} cy={70} rx={16} ry={6} giro={-8} />
    </>
  ),
  dinheiro: id => (
    <>
      <defs><Luz id={id("g")} de="#9be39a" ate="#2f8f4a" /><Luz id={id("f")} de="#f6e27a" ate="#d39b16" /></defs>
      {[0, 1, 2].map(i => (
        <rect key={i} x={26 - i * 4} y={70 + i * 22} width={148} height={78} rx={10} fill={`url(#${id("g")})`} stroke="#226b37" strokeWidth={3.5} transform={`rotate(${-8 + i * 5} 100 ${108 + i * 22})`} />
      ))}
      <rect x={18} y={114} width={148} height={78} rx={10} fill={`url(#${id("g")})`} stroke="#226b37" strokeWidth={3.5} transform="rotate(2 92 153)" />
      <rect x={36} y={108} width={26} height={90} rx={5} fill={`url(#${id("f")})`} stroke="#a7760c" strokeWidth={3} transform="rotate(2 92 153)" />
      <circle cx={112} cy={153} r={24} fill="none" stroke="#1f6a35" strokeWidth={5} />
      {/* o cifrão em traço (um texto aqui seria lido como texto da tela) */}
      <path d="M122 141 C118 135 104 135 103 143 C102 151 122 152 121 162 C120 171 105 171 101 165 M112 131 L112 175" fill="none" stroke="#1f6a35" strokeWidth={5} strokeLinecap="round" />
      <Reflexo cx={46} cy={128} rx={18} ry={6} giro={-6} />
    </>
  ),
  foguete: id => (
    <>
      <defs><Luz id={id("b")} de="#ffffff" ate="#c9ced8" /><Luz id={id("v")} de="#ff8a5c" ate="#d8361a" /><Luz id={id("f")} de="#fff1a8" ate="#ff8a00" /></defs>
      <g transform="rotate(40 100 100)">
        <path d="M100 196 C88 172 90 158 100 150 C110 158 112 172 100 196Z" fill={`url(#${id("f")})`} />
        <path d="M70 128 L48 158 L76 150Z M130 128 L152 158 L124 150Z" fill={`url(#${id("v")})`} stroke="#a42a12" strokeWidth={3} strokeLinejoin="round" />
        <path d="M100 8 C136 36 140 96 128 150 L72 150 C60 96 64 36 100 8Z" fill={`url(#${id("b")})`} stroke="#8a91a0" strokeWidth={4} />
        <path d="M100 8 C116 20 126 38 130 56 L70 56 C74 38 84 20 100 8Z" fill={`url(#${id("v")})`} />
        <circle cx={100} cy={92} r={17} fill="#2c6fb8" stroke="#8a91a0" strokeWidth={5} />
        <ellipse cx={95} cy={86} rx={6} ry={4} fill="#ffffff" opacity={0.7} />
      </g>
    </>
  ),
  raio: id => (
    <>
      <defs><Luz id={id("a")} de="#fff27a" ate="#f5a300" /></defs>
      <path d="M118 8 L40 112 L92 112 L74 192 L160 78 L106 78 L130 8Z" fill={`url(#${id("a")})`} stroke="#c47a00" strokeWidth={5} strokeLinejoin="round" />
      <path d="M114 22 L60 100 L84 100" fill="none" stroke="#fffbd6" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
    </>
  ),
  trofeu: id => (
    <>
      <defs><Luz id={id("o")} de="#ffe27a" ate="#d48a07" /></defs>
      <path d="M44 34 C14 34 14 84 56 90 M156 34 C186 34 186 84 144 90" fill="none" stroke="#c98506" strokeWidth={10} strokeLinecap="round" />
      <path d="M46 24 L154 24 C154 92 130 120 100 122 C70 120 46 92 46 24Z" fill={`url(#${id("o")})`} stroke="#b77804" strokeWidth={4} />
      <rect x={90} y={120} width={20} height={34} fill="#d99a10" />
      <rect x={60} y={152} width={80} height={30} rx={6} fill="#5a3a1c" stroke="#3a2410" strokeWidth={3} />
      <rect x={76} y={160} width={48} height={12} rx={3} fill={`url(#${id("o")})`} />
      <Reflexo cx={72} cy={50} rx={10} ry={20} giro={-10} />
    </>
  ),
};

/** Um adesivo desenhado, num quadrado de `tamanho` px, com a sombra embaixo. */
export const Adesivo: React.FC<{ nome: NomeDoAdesivo; tamanho: number; style?: React.CSSProperties }> = ({ nome, tamanho, style }) => {
  const ids = useIds();
  const desenho = DESENHOS[nome] ?? DESENHOS.brilho;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 200 200" style={{ overflow: "visible", filter: `drop-shadow(0 ${(tamanho * 0.05).toFixed(1)}px ${(tamanho * 0.06).toFixed(1)}px rgba(0,0,0,.45))`, ...style }}>
      {desenho(ids)}
    </svg>
  );
};

/** Um brilhinho de quatro pontas (os brilhos em volta do vencedor, as faíscas do celular), `tamanho` px. */
export const Brilhinho: React.FC<{ tamanho: number; cor: string; style?: React.CSSProperties }> = ({ tamanho, cor, style }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 100 100" style={{ overflow: "visible", ...style }}>
    <path d={estrela4(50, 50, 50)} fill={cor} />
    <circle cx={50} cy={50} r={9} fill="#ffffff" opacity={0.85} />
  </svg>
);
