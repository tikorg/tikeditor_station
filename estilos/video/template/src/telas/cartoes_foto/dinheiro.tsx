import type { Caixa } from "../claro";
import { assenta } from "../claro";

/* O DINHEIRO QUE CAI (2026-12-22): maços desenhados em perspectiva (a face de cima com o miolo da nota, os lados com o
   risco das folhas, a cinta) caem um atrás do outro e a pilha cresce até virar um bloco. É dinheiro de lugar nenhum:
   nenhum rosto, nenhum número de cédula. Tudo sai do tempo (nada de sorteio): o mesmo quadro é sempre o mesmo. */

const PAPEL = "#dfe6dc";
const PAPEL_2 = "#c3cdbf";
const LADO = "#a9b5a6";
const LADO_2 = "#8f9c8d";
const TRACO = "#7d8b7b";
const CINTA = "#e2a336";
const CINTA_2 = "#c08524";

/** Um ponto do chão inclinado: x para a direita e para baixo, y para a esquerda e para baixo, z para cima. */
const iso = (x: number, y: number, z: number): [number, number] => [(x - y) * 0.9, (x + y) * 0.42 - z];
const p = (...pts: [number, number][]) => pts.map(q => q.map(n => n.toFixed(1)).join(",")).join(" ");

/** Um bloco de maços de `w` × `d` com `alto`, o canto de trás em (0, 0): as três faces, as cintas e as notas de cima. */
const Bloco: React.FC<{ w: number; d: number; alto: number; colunas?: number; filas?: number }> = ({ w, d, alto, colunas = 1, filas = 1 }) => {
  const folhas = Math.max(1, Math.floor(alto / 9));
  const cw = w / colunas;
  const cd = d / filas;
  return (
    <g strokeLinejoin="round">
      {/* a face da esquerda (y = d) e a da direita (x = w) */}
      <polygon points={p(iso(0, d, 0), iso(w, d, 0), iso(w, d, alto), iso(0, d, alto))} fill={LADO} />
      <polygon points={p(iso(w, d, 0), iso(w, 0, 0), iso(w, 0, alto), iso(w, d, alto))} fill={LADO_2} />
      {Array.from({ length: folhas }, (_, i) => {
        const z = ((i + 0.5) / folhas) * alto;
        return <polyline key={i} points={p(iso(0, d, z), iso(w, d, z), iso(w, 0, z))} fill="none" stroke={i % 3 === 2 ? "#6f7d6e" : "#97a594"} strokeWidth={i % 3 === 2 ? 1.6 : 0.8} />;
      })}
      <polygon points={p(iso(0, 0, alto), iso(w, 0, alto), iso(w, d, alto), iso(0, d, alto))} fill={PAPEL} stroke={PAPEL_2} strokeWidth={1} />
      {Array.from({ length: colunas * filas }, (_, k) => {
        const x = (k % colunas) * cw;
        const y = Math.floor(k / colunas) * cd;
        const [mx, my] = iso(x + cw / 2, y + cd / 2, alto);
        const b = 0.08;
        return (
          <g key={k}>
            <polygon points={p(iso(x + cw * b, y + cd * b * 1.6, alto), iso(x + cw * (1 - b), y + cd * b * 1.6, alto), iso(x + cw * (1 - b), y + cd * (1 - b * 1.6), alto), iso(x + cw * b, y + cd * (1 - b * 1.6), alto))} fill="none" stroke={TRACO} strokeWidth={1.6} />
            <polygon points={p(iso(x + cw * 0.4, y, alto), iso(x + cw * 0.6, y, alto), iso(x + cw * 0.6, y + cd, alto), iso(x + cw * 0.4, y + cd, alto))} fill={CINTA} />
            <ellipse cx={mx} cy={my} rx={cd * 0.2} ry={cd * 0.11} fill={CINTA_2} />
            {[0.22, 0.78].map(f => {
              const [ex, ey] = iso(x + cw * f, y + cd / 2, alto);
              return <ellipse key={f} cx={ex} cy={ey} rx={cd * 0.17} ry={cd * 0.095} fill={PAPEL_2} stroke={TRACO} strokeWidth={1.2} />;
            })}
          </g>
        );
      })}
      {/* as cintas que descem pela face da frente */}
      {Array.from({ length: colunas }, (_, k) => {
        const x = k * cw;
        return <polygon key={k} points={p(iso(x + cw * 0.4, d, 0), iso(x + cw * 0.6, d, 0), iso(x + cw * 0.6, d, alto), iso(x + cw * 0.4, d, alto))} fill={CINTA_2} />;
      })}
    </g>
  );
};

/** Quantos maços caem por segundo em cada pilha. */
const POR_SEGUNDO = 7;
const QUEDA = 0.42;

export const Dinheiro: React.FC<{ caixa: Caixa; t: number; dura: number; semente: number }> = ({ caixa, t, dura, semente }) => {
  if (t < 0) return null;
  // o desenho tem 400 de largura; a altura é a da caixa
  const k = caixa.w / 400;
  const H = caixa.h / k;
  const W = 210;
  const D = 118;
  // a base: o canto da frente encosta no pé da caixa
  const base = H - 24 - (W + D) * 0.42;
  const teto = Math.max(60, Math.min(base - 26, 250));
  // a pilha cresce com os maços que já pousaram e desacelera perto do fim
  const pousados = Math.max(0, t - QUEDA);
  const alto = teto * (1 - Math.exp((-2.6 * pousados) / Math.max(1, dura - 0.4)));
  const n0 = Math.max(0, Math.floor((t - QUEDA) * POR_SEGUNDO));
  const n1 = Math.floor(t * POR_SEGUNDO);
  const x0 = 200 - ((W - D) * 0.9) / 2;
  const sombra = Math.min(1, t / 0.4);
  return (
    <svg data-dinheiro width={caixa.w} height={caixa.h} viewBox={`0 0 400 ${H}`} style={{ position: "absolute", left: caixa.x, top: caixa.y, overflow: "visible" }}>
      <ellipse cx={200} cy={base + (W + D) * 0.24} rx={188} ry={74} fill="#2a3560" opacity={0.13 * sombra} />
      <g transform={`translate(${x0} ${base})`}>{alto > 5 && <Bloco w={W} d={D} alto={alto} colunas={2} filas={2} />}</g>
      {Array.from({ length: Math.max(0, n1 - n0 + 1) }, (_, j) => {
        const i = n0 + j;
        const q = (t - i / POR_SEGUNDO) / QUEDA;
        if (q < 0 || q >= 1) return null;
        const lado = ((i * 7 + semente * 3) % 5) / 4;
        const fundo = ((i * 5 + semente) % 4) / 3;
        const x = lado * (W - 100);
        const y = fundo * (D - 56);
        const [ix, iy] = iso(x, y, alto);
        const de = -base - 40;
        const cai = de + (iy - de) * q * q;
        return (
          <g key={i} transform={`translate(${x0 + ix} ${base + cai}) rotate(${((1 - q) * (i % 2 ? 9 : -9)).toFixed(1)})`} opacity={Math.min(1, q * 6)}>
            <Bloco w={104} d={58} alto={17} />
          </g>
        );
      })}
    </svg>
  );
};

/** Poucas notas soltas que caem planando e pousam: um preço baixo. */
export const Notas: React.FC<{ caixa: Caixa; t: number; u: number }> = ({ caixa, t, u }) => {
  const w = Math.min(caixa.w * 0.44, 330 * u);
  const h = w * 0.44;
  const lugares = [
    { x: 0.3, y: 0.34, g: -11 },
    { x: 0.66, y: 0.42, g: 9 },
    { x: 0.48, y: 0.68, g: -4 },
  ];
  return (
    <>
      {lugares.map((l, i) => {
        const e = assenta(t, i * 0.16, 0.62);
        if (e <= 0) return null;
        const plana = Math.sin(t * 5 + i * 2) * Math.max(0, 1 - e) * 60 * u;
        return (
          <svg key={i} width={w} height={h} viewBox="0 0 220 96" style={{ position: "absolute", left: caixa.x + caixa.w * l.x - w / 2 + plana, top: caixa.y + caixa.h * l.y - h / 2 - (1 - e) * caixa.h * 1.3, transform: `rotate(${(l.g + (1 - e) * 40 * (i % 2 ? 1 : -1)).toFixed(1)}deg)`, opacity: Math.min(1, e * 3), filter: `drop-shadow(0 ${10 * u}px ${14 * u}px rgba(28,38,84,.22))` }}>
            <rect x={1} y={1} width={218} height={94} rx={5} fill={PAPEL} stroke={LADO_2} strokeWidth={2} />
            <rect x={10} y={9} width={200} height={78} rx={3} fill="none" stroke={TRACO} strokeWidth={2} />
            <ellipse cx={110} cy={48} rx={27} ry={30} fill={PAPEL_2} stroke={TRACO} strokeWidth={2} />
            {[38, 182].map(x => <circle key={x} cx={x} cy={48} r={13} fill="none" stroke={TRACO} strokeWidth={2} />)}
            {[22, 74].map(y => [62, 142].map(x => <rect key={`${x}${y}`} x={x} y={y - 2} width={16} height={4} fill={TRACO} />))}
          </svg>
        );
      })}
    </>
  );
};
