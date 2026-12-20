import { bump, clamp01, count, ease, ramp, SPRINGS, spr } from "../../take";
// (CONTRATO_PEDIDOS 164) a coisa tem a cor dela em qualquer visual da peça
import { alpha, cDaCoisa as c, fonts, mix } from "../../theme";

/* The objects of the `objeto` screen: each one is a thing of the world that carries what the speech says
   (a year on a calendar, an hour on a clock, a price on a tag, a weight on a scale, a temperature on a
   thermometer), drawn in code in a 400 × 400 box with the brand's colour. Each has ONE move of its own that
   ends on the frame the datum is said (`pousa`): the page flips, the hands turn, the tag swings, the needle
   settles, the column rises. A new object: one component here and its name in `OBJETOS`. */

export type Desenho = {
  /** the current frame, the frame the object entered and the frame the datum lands */
  f: number;
  entra: number;
  pousa: number;
  /** the datum, as it goes on the object ("1997", "14", "7h30", "R$ 89", "72 kg", "38,5°") */
  texto: string;
  /** a short word on the object's head (the calendar's month, the tag's "POR") */
  topo?: string;
  /** thermometer and scale: how far the column or the needle goes, 0 to 100 (default 70) */
  nivel?: number;
  /** clock: where the hands stop, "HH:MM" (default 10:10) */
  ponteiros?: string;
};

export const LADO = 400;

/** The size a text takes to fit `largura` (px of the box) on one line, never above `max`. */
const cabe = (texto: string, max: number, largura: number) => Math.min(max, largura / (0.6 * Math.max(1, texto.length)));

/** The datum on the object: nothing before it is said, then it pops. */
const Dado: React.FC<{ d: Desenho; cor: string; max: number; largura: number; style?: React.CSSProperties }> = ({ d, cor, max, largura, style }) => {
  const e = spr(d.f, d.pousa - 2, SPRINGS.pop);
  return (
    <div data-dado="" style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(d.texto, max, largura), lineHeight: 1, letterSpacing: "-0.03em", color: cor, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", opacity: d.f < d.pousa - 2 ? 0 : Math.min(1, e * 2.5), transform: `scale(${0.6 + 0.4 * e})`, ...style }}>{d.texto}</div>
  );
};

const PAPEL = "linear-gradient(170deg,#ffffff,#f1f1f5)";

/** A desk calendar: the head in the brand's colour with two rings, a blank page that flips over its top edge and shows the datum. */
const Calendario: React.FC<Desenho> = d => {
  const FLIP = 8;
  const vira = ramp(d.f, d.pousa - FLIP, d.pousa, ease.in);
  const pagina: React.CSSProperties = { position: "absolute", left: 30, top: 128, width: 340, height: 242, background: PAPEL, borderRadius: "0 0 40px 40px", display: "flex", alignItems: "center", justifyContent: "center", backfaceVisibility: "hidden" };
  return (
    <div style={{ position: "absolute", inset: 0, transform: "rotate(-4deg)", perspective: 900 }}>
      <div style={{ ...pagina, background: "#dcdce4", transform: "translate(8px, 10px)" }} />
      <div style={pagina}>
        <Dado d={d} cor={c.ink} max={150} largura={300} />
      </div>
      {vira < 1 && (
        <div style={{ ...pagina, transformOrigin: "50% 0%", transform: `rotateX(${-112 * vira}deg)`, flexDirection: "column", gap: 22 }}>
          {[150, 210, 120].map((w, i) => (
            <div key={i} style={{ width: w, height: 16, borderRadius: 8, background: alpha(c.ink, 0.1) }} />
          ))}
        </div>
      )}
      <div style={{ position: "absolute", left: 30, top: 40, width: 340, height: 92, background: `linear-gradient(180deg, ${mix(c.accent, "#ffffff", 0.14)}, ${c.accent})`, borderRadius: "40px 40px 0 0", display: "flex", alignItems: "center", justifyContent: "center", paddingTop: 14, fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(d.topo ?? "", 44, 280), letterSpacing: "0.06em", textTransform: "uppercase", color: c.onAccent }}>{d.topo}</div>
      {[112, 288].map(x => (
        <div key={x} style={{ position: "absolute", left: x - 11, top: 14, width: 22, height: 58, borderRadius: 11, background: `linear-gradient(90deg, ${mix(c.ink, "#ffffff", 0.3)}, ${c.ink})` }} />
      ))}
    </div>
  );
};

/** A wall clock: the hands turn fast and stop on the hour, the hour itself on a pill at its foot. */
const Relogio: React.FC<Desenho> = d => {
  const [h = 10, m = 10] = (d.ponteiros ?? "10:10").split(":").map(Number);
  const hora = Number.isFinite(h) ? h : 10;
  const minuto = Number.isFinite(m) ? m : 10;
  const q = ramp(d.f, d.entra + 4, d.pousa, ease.out);
  const voltaM = (minuto / 60) * 360 + 720 * (q - 1);
  const voltaH = (((hora % 12) + minuto / 60) / 12) * 360 + 60 * (q - 1);
  const bate = 1 + 0.03 * bump(d.f, d.pousa, 8);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0, transform: `scale(${bate})` }}>
        <circle cx={200} cy={160} r={150} fill={c.accent} />
        <circle cx={200} cy={160} r={124} fill="#ffffff" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={200} y1={i % 3 === 0 ? 50 : 55} x2={200} y2={i % 3 === 0 ? 74 : 68} stroke={alpha(c.ink, i % 3 === 0 ? 0.7 : 0.28)} strokeWidth={i % 3 === 0 ? 10 : 6} strokeLinecap="round" transform={`rotate(${i * 30} 200 160)`} />
        ))}
        <line x1={200} y1={160} x2={200} y2={98} stroke={c.ink} strokeWidth={16} strokeLinecap="round" transform={`rotate(${voltaH} 200 160)`} />
        <line x1={200} y1={160} x2={200} y2={62} stroke={c.accent} strokeWidth={10} strokeLinecap="round" transform={`rotate(${voltaM} 200 160)`} />
        <circle cx={200} cy={160} r={14} fill={c.ink} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "10px 32px", borderRadius: 999, background: c.ink, boxShadow: "0 10px 26px rgba(0,0,0,.3)", opacity: d.f < d.pousa - 1 ? 0 : 1 }}>
          <Dado d={d} cor="#ffffff" max={64} largura={250} />
        </div>
      </div>
    </div>
  );
};

/** A price tag hanging by a string from its hole: it swings in and settles, the price on it. */
const Etiqueta: React.FC<Desenho> = d => {
  const t = Math.max(0, d.f - d.entra);
  const balanco = -8 + 16 * Math.exp(-t / 11) * Math.cos(t / 3.2);
  // the hole: the pivot of the swing and the end of the string
  const furo = { x: 84, y: 200 };
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${furo.x}px ${furo.y}px`, transform: `rotate(${balanco}deg)` }}>
        <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0 }}>
          <path d="M 156 50 H 350 A 34 34 0 0 1 384 84 V 316 A 34 34 0 0 1 350 350 H 156 A 34 34 0 0 1 130 338 L 34 226 A 40 40 0 0 1 34 174 L 130 62 A 34 34 0 0 1 156 50 Z" fill={c.accent} />
          <circle cx={furo.x} cy={furo.y} r={19} fill="#ffffff" opacity={0.94} />
        </svg>
        <div style={{ position: "absolute", left: 136, top: 70, width: 236, height: 260, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
          {d.topo && <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(d.topo, 38, 200), letterSpacing: "0.08em", textTransform: "uppercase", color: alpha(c.onAccent, 0.8) }}>{d.topo}</div>}
          <Dado d={d} cor={c.onAccent} max={120} largura={224} />
        </div>
      </div>
      <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={`M 170 -6 C 150 70 120 150 ${furo.x} ${furo.y}`} fill="none" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.95} />
        <circle cx={furo.x} cy={furo.y} r={8} fill="#ffffff" />
      </svg>
    </div>
  );
};

/** A bathroom scale seen from above: the needle swings on its dial and settles, the weight on the display. */
const Balanca: React.FC<Desenho> = d => {
  const alvo = -70 + 140 * clamp01((d.nivel ?? 70) / 100);
  const t = Math.max(0, d.f - d.pousa);
  const q = ramp(d.f, d.entra + 4, d.pousa, ease.out);
  const agulha = -70 + (alvo + 70) * q + (d.f >= d.pousa ? 9 * Math.exp(-t / 6) * Math.sin(t / 1.8) : 0);
  const corpo = mix(c.ink, "#ffffff", 0.1);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0 }}>
        <rect x={24} y={34} width={352} height={342} rx={70} fill={corpo} />
        <rect x={24} y={34} width={352} height={342} rx={70} fill="none" stroke={alpha("#ffffff", 0.1)} strokeWidth={4} />
        {[96, 304].map(x => (
          <rect key={x} x={x - 52} y={224} width={104} height={124} rx={34} fill={alpha("#ffffff", 0.07)} />
        ))}
        <path d="M 96 176 A 104 104 0 0 1 304 176" fill="#ffffff" />
        <path d="M 112 176 A 88 88 0 0 1 288 176" fill="none" stroke={alpha(c.ink, 0.14)} strokeWidth={10} strokeDasharray="3 20" />
        <line x1={200} y1={176} x2={200} y2={96} stroke={c.accent} strokeWidth={9} strokeLinecap="round" transform={`rotate(${agulha} 200 176)`} />
        <circle cx={200} cy={176} r={13} fill={c.accent} />
      </svg>
      <div style={{ position: "absolute", left: 60, right: 60, top: 196, height: 120, borderRadius: 30, background: "#ffffff", boxShadow: "inset 0 0 0 5px rgba(0,0,0,.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Dado d={d} cor={c.ink} max={96} largura={250} />
      </div>
    </div>
  );
};

/** A thermometer: the column rises in the brand's colour and stops, the temperature on a pill beside it. */
const Termometro: React.FC<Desenho> = d => {
  const nivel = clamp01((d.nivel ?? 70) / 100);
  const q = count(d.f, d.entra + 4, d.pousa, 0.08, nivel);
  const alto = 30;
  const pe = 286;
  const y = pe - (pe - alto - 16) * q;
  const pulsa = 1 + 0.06 * bump(d.f, d.pousa, 8);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0 }}>
        <rect x={74} y={14} width={76} height={310} rx={38} fill="#ffffff" />
        <circle cx={112} cy={322} r={66} fill="#ffffff" />
        <rect x={96} y={y} width={32} height={pe - y + 20} rx={16} fill={c.accent} />
        <circle cx={112} cy={322} r={44} fill={c.accent} transform={`translate(${112 * (1 - pulsa)} ${322 * (1 - pulsa)}) scale(${pulsa})`} />
        {[0, 1, 2, 3, 4, 5].map(i => (
          <line key={i} x1={166} y1={56 + i * 40} x2={i % 2 === 0 ? 200 : 188} y2={56 + i * 40} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" opacity={0.92} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 196, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "14px 26px", borderRadius: 34, background: "#ffffff", boxShadow: "0 10px 26px rgba(0,0,0,.22)", opacity: d.f < d.pousa - 1 ? 0 : 1 }}>
          <Dado d={d} cor={c.ink} max={84} largura={170} />
        </div>
      </div>
    </div>
  );
};

/** The datum on a pill of its own, for the objects that have no face to write on. */
const Pilula: React.FC<{ d: Desenho; style: React.CSSProperties; max?: number; largura?: number; escura?: boolean }> = ({ d, style, max = 76, largura = 230, escura }) => (
  <div style={{ position: "absolute", display: "flex", justifyContent: "center", ...style }}>
    <div style={{ padding: "12px 30px", borderRadius: 999, background: escura ? c.ink : "#ffffff", boxShadow: "0 10px 26px rgba(0,0,0,.26)", opacity: d.f < d.pousa - 1 ? 0 : 1 }}>
      <Dado d={d} cor={escura ? "#ffffff" : c.ink} max={max} largura={largura} />
    </div>
  </div>
);

const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0, overflow: "visible", ...style }}>
    {children}
  </svg>
);

const claro = () => mix(c.accent, "#ffffff", 0.3);
const escuro = () => mix(c.accent, "#000000", 0.28);

/** A coin: it spins on its axis and stops face on, the value on it. */
const Moeda: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra, d.pousa, ease.out);
  const sx = Math.cos((1 - q) * Math.PI * 4);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scaleX(${Math.abs(sx) < 0.06 ? 0.06 : sx})` }}>
      <Svg>
        <circle cx={200} cy={206} r={170} fill={escuro()} />
        <circle cx={200} cy={194} r={170} fill={c.accent} />
        <circle cx={200} cy={194} r={136} fill="none" stroke={claro()} strokeWidth={10} strokeDasharray="4 18" strokeLinecap="round" />
      </Svg>
      <div style={{ position: "absolute", left: 70, top: 64, width: 260, height: 260, display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.onAccent} max={120} largura={236} />
      </div>
    </div>
  );
};

/** A piggy bank: a coin falls into its slot on the datum, the amount on a pill at its foot. */
const Cofrinho: React.FC<Desenho> = d => {
  const cai = ramp(d.f, d.pousa - 9, d.pousa, ease.in);
  const pula = 1 + 0.05 * bump(d.f, d.pousa, 9);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg>
        {cai < 1 && <circle cx={196} cy={-10 + 100 * cai} r={30} fill={claro()} stroke={escuro()} strokeWidth={8} />}
        <g transform={`translate(${200 * (1 - pula)} ${300 * (1 - pula)}) scale(${pula})`}>
          {[122, 262].map(x => (
            <rect key={x} x={x} y={266} width={44} height={62} rx={14} fill={escuro()} />
          ))}
          <path d="M 96 92 L 122 44 L 160 96 Z" fill={escuro()} />
          <ellipse cx={196} cy={196} rx={156} ry={116} fill={c.accent} />
          <rect x={150} y={86} width={92} height={16} rx={8} fill={alpha("#000000", 0.42)} />
          <rect x={318} y={160} width={66} height={72} rx={28} fill={claro()} />
          {[340, 362].map(x => (
            <circle key={x} cx={x} cy={196} r={7} fill={escuro()} />
          ))}
          <circle cx={282} cy={150} r={11} fill={c.onAccent} />
          <path d="M 42 190 C 10 170 14 130 40 132" fill="none" stroke={escuro()} strokeWidth={12} strokeLinecap="round" />
        </g>
      </Svg>
      <Pilula d={d} style={{ left: 0, right: 0, bottom: 0 }} />
    </div>
  );
};

/** A shopping cart: it rolls in and brakes, the count or the total on a badge over it. */
const Carrinho: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra, d.pousa, ease.out);
  const x = -150 * (1 - q);
  const freia = d.f >= d.pousa ? -5 * Math.exp(-(d.f - d.pousa) / 5) * Math.cos((d.f - d.pousa) / 1.6) : 0;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg style={{ transform: `translateX(${x}px) rotate(${freia}deg)`, transformOrigin: "200px 340px" }}>
        <path d="M 20 96 H 78 L 132 268 H 318" fill="none" stroke={c.ink} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 92 132 H 366 L 334 236 H 124 Z" fill={c.accent} stroke={c.accent} strokeWidth={20} strokeLinejoin="round" />
        {[160, 224, 288].map(k => (
          <line key={k} x1={k} y1={146} x2={k - 6} y2={224} stroke={alpha(c.onAccent, 0.5)} strokeWidth={9} strokeLinecap="round" />
        ))}
        {[152, 300].map(k => (
          <g key={k} transform={`rotate(${q * 720} ${k} 326)`}>
            <circle cx={k} cy={326} r={30} fill={c.ink} />
            <rect x={k - 4} y={304} width={8} height={18} rx={4} fill="#ffffff" />
          </g>
        ))}
      </Svg>
      <Pilula d={d} style={{ right: -6, top: 16 }} max={64} largura={190} escura />
    </div>
  );
};

/** A receipt: it prints line by line out of the slot and the total lands at its foot. */
const Recibo: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra + 2, d.pousa, ease.out);
  const alto = 70 + 290 * q;
  const dentes = Array.from({ length: 9 }, (_, i) => `L ${290 - i * 30 - 15} ${alto + 16} L ${290 - (i + 1) * 30} ${alto}`).join(" ");
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg>
        <rect x={34} y={10} width={332} height={40} rx={20} fill={c.ink} />
        <path d={`M 50 30 H 350 V ${alto} L 290 ${alto} ${dentes} L 50 ${alto} Z`} fill="#ffffff" transform="translate(0 0)" />
        {[0, 1, 2, 3].map(i =>
          78 + i * 44 < alto - 110 ? (
            <g key={i}>
              <rect x={78} y={78 + i * 44} width={[150, 110, 170, 96][i]} height={14} rx={7} fill={alpha(c.ink, 0.16)} />
              <rect x={280} y={78 + i * 44} width={42} height={14} rx={7} fill={alpha(c.ink, 0.28)} />
            </g>
          ) : null,
        )}
        {q > 0.9 && <line x1={78} y1={258} x2={322} y2={258} stroke={c.accent} strokeWidth={6} strokeDasharray="10 10" />}
      </Svg>
      <div style={{ position: "absolute", left: 70, top: 268, width: 260, height: 84, display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.ink} max={74} largura={250} />
      </div>
    </div>
  );
};

/** An hourglass: the sand runs down and ends on the datum, the time on a pill at its foot. */
const Ampulheta: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra + 3, d.pousa);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg>
        <defs>
          <clipPath id="amp-cima"><path d="M 104 56 H 296 C 296 130 216 150 206 176 H 194 C 184 150 104 130 104 56 Z" /></clipPath>
          <clipPath id="amp-baixo"><path d="M 194 176 H 206 C 216 202 296 222 296 296 H 104 C 104 222 184 202 194 176 Z" /></clipPath>
        </defs>
        <path d="M 104 56 H 296 C 296 130 216 150 206 176 C 216 202 296 222 296 296 H 104 C 104 222 184 202 194 176 C 184 150 104 130 104 56 Z" fill="#ffffff" />
        <rect x={90} y={56 + 100 * q} width={220} height={130} fill={c.accent} clipPath="url(#amp-cima)" />
        <rect x={90} y={296 - 86 * q} width={220} height={100} fill={c.accent} clipPath="url(#amp-baixo)" />
        {q > 0 && q < 1 && <rect x={196} y={170} width={8} height={126 - 86 * q} fill={c.accent} />}
        {[32, 290].map(y => (
          <rect key={y} x={74} y={y} width={252} height={34} rx={17} fill={c.ink} />
        ))}
      </Svg>
      <Pilula d={d} style={{ left: 0, right: 0, bottom: -8 }} max={64} />
    </div>
  );
};

/** A stopwatch: the hand sweeps and stops, the time on its face. */
const Cronometro: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra + 3, d.pousa, ease.out);
  const gira = 360 * clamp01((d.nivel ?? 70) / 100) * q;
  const aperta = 10 * bump(d.f, d.pousa - 1, 6);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg>
        <rect x={172} y={2 + aperta} width={56} height={52} rx={14} fill={c.ink} />
        <rect x={284} y={56} width={44} height={34} rx={12} fill={c.ink} transform="rotate(40 306 73)" />
        <circle cx={200} cy={214} r={170} fill={c.accent} />
        <circle cx={200} cy={214} r={140} fill="#ffffff" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={200} y1={86} x2={200} y2={i % 3 === 0 ? 108 : 100} stroke={alpha(c.ink, i % 3 === 0 ? 0.6 : 0.26)} strokeWidth={i % 3 === 0 ? 9 : 6} strokeLinecap="round" transform={`rotate(${i * 30} 200 214)`} />
        ))}
        <path d={`M 200 214 L 200 96`} stroke={c.accent} strokeWidth={10} strokeLinecap="round" transform={`rotate(${gira} 200 214)`} />
        <circle cx={200} cy={214} r={13} fill={c.ink} />
      </Svg>
      {/* the datum on the watch's own display: the hand passes behind it */}
      <div style={{ position: "absolute", left: 96, top: 244, width: 208, height: 80, borderRadius: 22, background: "#f1f1f4", display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.ink} max={62} largura={184} />
      </div>
    </div>
  );
};

/** A syringe: the liquid is drawn up to the dose and stops, the dose on a pill beside it. */
const Seringa: React.FC<Desenho> = d => {
  const nivel = clamp01((d.nivel ?? 70) / 100);
  const q = count(d.f, d.entra + 3, d.pousa, 0, nivel);
  const cheio = 190 * q;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg style={{ transform: "rotate(-38deg)", transformOrigin: "200px 200px" }}>
        <rect x={194} y={-30} width={12} height={70} rx={6} fill={alpha(c.ink, 0.55)} />
        <rect x={184} y={30} width={32} height={34} rx={8} fill={c.ink} />
        <rect x={150} y={60} width={100} height={230} rx={20} fill="#ffffff" />
        <rect x={164} y={270 - cheio} width={72} height={cheio + 6} rx={10} fill={c.accent} />
        {[0, 1, 2, 3, 4].map(i => (
          <line key={i} x1={214} y1={92 + i * 38} x2={236} y2={92 + i * 38} stroke={alpha(c.ink, 0.35)} strokeWidth={6} strokeLinecap="round" />
        ))}
        <rect x={128} y={282} width={144} height={22} rx={11} fill={c.ink} />
        <rect x={190} y={300} width={20} height={56 + 60 * q} fill={alpha(c.ink, 0.5)} />
        <rect x={150} y={352 + 60 * q} width={100} height={22} rx={11} fill={c.ink} />
      </Svg>
      <Pilula d={d} style={{ right: -4, bottom: 34 }} max={62} largura={180} />
    </div>
  );
};

/** A medicine bottle: it shakes once when the dose is said, the dose on its label. */
const Frasco: React.FC<Desenho> = d => {
  const t = Math.max(0, d.f - d.pousa);
  const treme = d.f >= d.pousa ? 6 * Math.exp(-t / 5) * Math.sin(t * 1.4) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: "200px 380px", transform: `rotate(${treme}deg)` }}>
      <Svg>
        <rect x={112} y={14} width={176} height={78} rx={18} fill={c.ink} />
        {[140, 172, 204, 236, 268].map(x => (
          <rect key={x} x={x - 4} y={24} width={8} height={58} rx={4} fill={alpha("#ffffff", 0.16)} />
        ))}
        <rect x={84} y={88} width={232} height={300} rx={44} fill={c.accent} />
        <rect x={84} y={170} width={232} height={150} fill="#ffffff" />
        <rect x={84} y={170} width={232} height={12} fill={alpha(c.ink, 0.08)} />
      </Svg>
      <div style={{ position: "absolute", left: 92, top: 182, width: 216, height: 138, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        {d.topo && <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(d.topo, 28, 190), letterSpacing: "0.08em", textTransform: "uppercase", color: c.muted }}>{d.topo}</div>}
        <Dado d={d} cor={c.ink} max={84} largura={204} />
      </div>
    </div>
  );
};

/** A measuring tape: the blade runs out of the case and stops, the measure on a pill at its end. */
const Fita: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra + 3, d.pousa, ease.out);
  const comprido = 40 + 190 * q;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg>
        <rect x={168} y={212} width={comprido} height={58} fill="#ffe27a" />
        {Array.from({ length: Math.floor(comprido / 19) }, (_, i) => (
          <line key={i} x1={182 + i * 19} y1={212} x2={182 + i * 19} y2={i % 2 === 0 ? 240 : 228} stroke={alpha(c.ink, 0.7)} strokeWidth={5} />
        ))}
        <rect x={164 + comprido} y={200} width={14} height={84} rx={5} fill={c.ink} />
        <rect x={10} y={76} width={212} height={212} rx={50} fill={c.accent} />
        <circle cx={116} cy={182} r={62} fill={claro()} />
        <circle cx={116} cy={182} r={22} fill={c.ink} />
        <rect x={10} y={236} width={212} height={52} rx={0} fill={escuro()} opacity={0.5} />
      </Svg>
      <Pilula d={d} style={{ right: -6, top: 96 }} max={62} largura={180} />
    </div>
  );
};

const CORACAO = "M 200 356 C 40 250 16 124 108 76 C 164 48 200 88 200 120 C 200 88 236 48 292 76 C 384 124 360 250 200 356 Z";

/** A heart: it beats, and beats harder once on the datum, the number on it. */
const Coracao: React.FC<Desenho> = d => {
  const t = d.f - d.entra;
  const bate = 1 + 0.035 * Math.max(0, Math.sin((t / 22) * Math.PI * 2)) ** 6 * 4 + 0.09 * bump(d.f, d.pousa, 9);
  const linha = ramp(d.f, d.entra + 3, d.pousa);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${Math.min(bate, 1.14)})`, transformOrigin: "200px 220px" }}>
      <Svg>
        <path d={CORACAO} fill={c.accent} />
        <path d="M 40 290 H 130 L 152 248 L 184 328 L 214 258 L 232 290 H 360" fill="none" stroke={alpha(c.onAccent, 0.92)} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${linha} 2`} style={{ clipPath: `path('${CORACAO}')` }} />
      </Svg>
      <div style={{ position: "absolute", left: 70, top: 108, width: 260, height: 130, display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.onAccent} max={104} largura={230} />
      </div>
    </div>
  );
};

/** A drop: it falls, lands with a squash, and the measure is on it. */
const Gota: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra, d.pousa, ease.in);
  const t = Math.max(0, d.f - d.pousa);
  const k = d.f >= d.pousa ? 0.16 * Math.exp(-t / 5) * Math.cos(t / 1.5) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${-170 * (1 - q)}px) scale(${1 + k}, ${1 - k})`, transformOrigin: "200px 380px" }}>
      <Svg>
        <path d="M 200 14 C 200 14 62 190 62 258 A 138 138 0 0 0 338 258 C 338 190 200 14 200 14 Z" fill={c.accent} />
        <path d="M 112 262 A 88 88 0 0 0 168 344" fill="none" stroke={alpha("#ffffff", 0.5)} strokeWidth={14} strokeLinecap="round" />
      </Svg>
      <div style={{ position: "absolute", left: 80, top: 196, width: 240, height: 130, display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.onAccent} max={104} largura={216} />
      </div>
    </div>
  );
};

/** A trophy: it rises and shines once on the datum, the place on the cup. */
const Trofeu: React.FC<Desenho> = d => {
  const brilha = bump(d.f, d.pousa, 10);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${1 + 0.05 * brilha})`, transformOrigin: "200px 380px" }}>
      <Svg style={{ filter: brilha > 0 ? `drop-shadow(0 0 ${(26 * brilha).toFixed(1)}px ${claro()})` : undefined }}>
        <path d="M 96 70 C 30 70 30 180 124 196" fill="none" stroke={escuro()} strokeWidth={22} strokeLinecap="round" />
        <path d="M 304 70 C 370 70 370 180 276 196" fill="none" stroke={escuro()} strokeWidth={22} strokeLinecap="round" />
        <path d="M 92 34 H 308 V 130 A 108 108 0 0 1 92 130 Z" fill={c.accent} />
        <rect x={182} y={232} width={36} height={60} fill={escuro()} />
        <rect x={120} y={288} width={160} height={34} rx={12} fill={escuro()} />
        <rect x={96} y={318} width={208} height={48} rx={14} fill={c.ink} />
      </Svg>
      <div style={{ position: "absolute", left: 104, top: 44, width: 192, height: 170, display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.onAccent} max={120} largura={176} />
      </div>
    </div>
  );
};

const ESTRELA = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 === 0 ? 186 : 86;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${i === 0 ? "M" : "L"} ${(200 + r * Math.cos(a)).toFixed(1)} ${(206 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ") + " Z";

/** A star: it turns in and stops, the grade in its middle. */
const Estrela: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra, d.pousa, ease.out);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg style={{ transform: `rotate(${-144 * (1 - q)}deg) scale(${1 + 0.06 * bump(d.f, d.pousa, 9)})`, transformOrigin: "200px 206px" }}>
        <path d={ESTRELA} fill={c.accent} stroke={c.accent} strokeWidth={34} strokeLinejoin="round" />
      </Svg>
      <div style={{ position: "absolute", left: 104, top: 150, width: 192, height: 120, display: "grid", placeItems: "center" }}>
        <Dado d={d} cor={c.onAccent} max={96} largura={180} />
      </div>
    </div>
  );
};

/** A phone: it buzzes on the datum and the count pops on a badge at its corner. */
const Celular: React.FC<Desenho> = d => {
  const t = Math.max(0, d.f - d.pousa);
  const vibra = d.f >= d.pousa ? 7 * Math.exp(-t / 6) * Math.sin(t * 2.2) : 0;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg style={{ transform: `rotate(${vibra}deg)`, transformOrigin: "200px 200px" }}>
        <rect x={98} y={10} width={204} height={380} rx={40} fill={c.ink} />
        <rect x={112} y={26} width={176} height={348} rx={28} fill="#ffffff" />
        <rect x={168} y={38} width={64} height={16} rx={8} fill={c.ink} />
        {[0, 1, 2].map(i => (
          <g key={i} opacity={d.f >= d.pousa - 12 + i * 5 ? 1 : 0}>
            <rect x={126} y={92 + i * 78} width={148} height={62} rx={16} fill={i === 0 ? mix(c.accent, "#ffffff", 0.82) : alpha(c.ink, 0.06)} />
            <circle cx={150} cy={123 + i * 78} r={13} fill={i === 0 ? c.accent : alpha(c.ink, 0.2)} />
            <rect x={172} y={110 + i * 78} width={84} height={10} rx={5} fill={alpha(c.ink, 0.3)} />
            <rect x={172} y={128 + i * 78} width={56} height={9} rx={4.5} fill={alpha(c.ink, 0.16)} />
          </g>
        ))}
      </Svg>
      <div style={{ position: "absolute", right: 14, top: -6, display: "flex", justifyContent: "center" }}>
        <div style={{ minWidth: 112, height: 112, padding: "0 24px", borderRadius: 999, background: c.accent, boxShadow: "0 10px 26px rgba(0,0,0,.3)", display: "grid", placeItems: "center", opacity: d.f < d.pousa - 1 ? 0 : 1 }}>
          <Dado d={d} cor={c.onAccent} max={70} largura={150} />
        </div>
      </div>
    </div>
  );
};

/** A map pin: it drops on the map and bounces, the place or the distance on a pill at its foot. */
const Alfinete: React.FC<Desenho> = d => {
  const q = ramp(d.f, d.entra + 2, d.pousa, ease.in);
  const t = Math.max(0, d.f - d.pousa);
  const quica = d.f >= d.pousa ? -22 * Math.exp(-t / 5) * Math.abs(Math.sin(t / 2.4)) : -220 * (1 - q);
  const onda = ramp(d.f, d.pousa, d.pousa + 14);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Svg>
        <g transform="translate(200 300) scale(1 0.42) rotate(45) translate(-200 -300)">
          <rect x={90} y={190} width={220} height={220} rx={30} fill="#ffffff" />
          <path d="M 90 270 H 310 M 170 190 V 410 M 250 270 V 410" stroke={alpha(c.ink, 0.14)} strokeWidth={16} />
          <rect x={186} y={206} width={108} height={48} rx={12} fill={mix(c.accent, "#ffffff", 0.78)} />
        </g>
        {d.f >= d.pousa && <ellipse cx={200} cy={300} rx={30 + 70 * onda} ry={(30 + 70 * onda) * 0.42} fill="none" stroke={c.accent} strokeWidth={6} opacity={1 - onda} />}
        <g transform={`translate(0 ${quica})`}>
          <path d="M 200 300 C 200 300 108 196 108 132 A 92 92 0 0 1 292 132 C 292 196 200 300 200 300 Z" fill={c.accent} />
          <circle cx={200} cy={130} r={36} fill="#ffffff" />
        </g>
      </Svg>
      <Pilula d={d} style={{ left: 0, right: 0, bottom: -10 }} max={62} largura={260} />
    </div>
  );
};

/** Uma semana riscada: a folha com os sete dias, e um risco em cada um, um atrás do outro, até o dado. "3 dias" risca três. */
const Semana: React.FC<Desenho> = d => {
  const dias = /^\s*([1-7])\s*dia/i.exec(d.texto);
  const n = dias ? Number(dias[1]) : 7;
  const passo = Math.max(1, (d.pousa - d.entra - 6) / n);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 4, right: 4, top: 46, height: 308, borderRadius: 40, background: PAPEL, overflow: "hidden" }}>
        <div style={{ height: 94, background: `linear-gradient(180deg, ${mix(c.accent, "#ffffff", 0.14)}, ${c.accent})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Dado d={{ ...d, pousa: d.entra + 5 }} cor={c.onAccent} max={56} largura={330} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, padding: "20px 14px 0" }}>
          {[..."STQQSSD"].map((dia, i) => {
            const q = i < n ? ramp(d.f, d.entra + 6 + i * passo, d.entra + 6 + i * passo + 5, ease.out) : 0;
            return (
              <div key={i} style={{ position: "relative", width: 81, height: 77, borderRadius: 18, background: mix(c.accent, "#ffffff", 0.93 - 0.13 * q), display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: 36, color: alpha(c.ink, 1 - 0.55 * q) }}>
                {dia}
                <svg viewBox="0 0 81 77" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                  <path d={`M14 62L${14 + 53 * q} ${62 - 47 * q}`} stroke={c.accent} strokeWidth={8} strokeLinecap="round" opacity={q > 0 ? 1 : 0} />
                </svg>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Um preço grande numa etiqueta deitada, pendurada pelo barbante: o número corre e para no que é dito. */
const Preco: React.FC<Desenho> = d => {
  const t = Math.max(0, d.f - d.entra);
  const balanco = -3 + 13 * Math.exp(-t / 12) * Math.cos(t / 4);
  const [inteiro = ""] = /\d[\d.]*/.exec(d.texto) ?? [];
  const valor = Number(inteiro.replace(/\./g, ""));
  const q = ramp(d.f, d.entra + 5, d.pousa, ease.out);
  // corre do meio até o valor, de passo em passo do tamanho dele (nunca um número quebrado que ninguém disse)
  const passo = 10 ** Math.max(0, String(valor).length - 3);
  const agora = q >= 1 || !inteiro ? d.texto : d.texto.replace(inteiro, (Math.round((valor * (0.4 + 0.6 * q)) / passo) * passo).toLocaleString("pt-BR"));
  const bate = 1 + 0.05 * bump(d.f, d.pousa, 8);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "46px 214px", transform: `rotate(${balanco}deg)` }}>
        <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0 }}>
          <path d="M66 128H376A22 22 0 0 1 398 150V278A22 22 0 0 1 376 300H66A22 22 0 0 1 50 293L8 229A26 26 0 0 1 8 199L50 135A22 22 0 0 1 66 128Z" fill={mix(c.accent, "#0d0c14", 0.72)} stroke={mix(c.accent, "#ffffff", 0.35)} strokeWidth={4} />
          <circle cx={46} cy={214} r={11} fill="none" stroke={mix(c.accent, "#ffffff", 0.5)} strokeWidth={5} />
        </svg>
        <div style={{ position: "absolute", left: 76, top: 128, width: 312, height: 172, display: "flex", flexDirection: "column", justifyContent: "center", gap: 10 }}>
          {d.topo && <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: cabe(d.topo, 22, 290), letterSpacing: ".08em", textTransform: "uppercase", color: mix(c.accent, "#ffffff", 0.6), whiteSpace: "nowrap" }}>{d.topo}</div>}
          <div data-dado="" style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(d.texto, 80, 312), lineHeight: 1, letterSpacing: "-0.03em", color: "#ffffff", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", transform: `scale(${bate})`, transformOrigin: "left center" }}>{agora}</div>
        </div>
      </div>
      <svg width={LADO} height={LADO} viewBox="0 0 400 400" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d="M120 16C90 70 60 130 46 208" fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.9} />
      </svg>
    </div>
  );
};

export const OBJETOS = {
  calendario: Calendario,
  relogio: Relogio,
  etiqueta: Etiqueta,
  balanca: Balanca,
  termometro: Termometro,
  moeda: Moeda,
  cofrinho: Cofrinho,
  carrinho: Carrinho,
  recibo: Recibo,
  ampulheta: Ampulheta,
  cronometro: Cronometro,
  seringa: Seringa,
  frasco: Frasco,
  fita: Fita,
  coracao: Coracao,
  gota: Gota,
  trofeu: Trofeu,
  estrela: Estrela,
  celular: Celular,
  alfinete: Alfinete,
  semana: Semana,
  preco: Preco,
} as const;

export type TipoDeObjeto = keyof typeof OBJETOS;
