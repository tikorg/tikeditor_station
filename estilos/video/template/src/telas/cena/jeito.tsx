import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { alpha, c, fonts as daCasa, luminance, mix } from "../../theme";
import { ease, fadeIn, ramp, SPRINGS, spr } from "../../take";

/* O "jeito de desenhar" de um vídeo de cenas: as peças
   são as mesmas, muda a pele. Um jeito manda no palco (o fundo), no material (as três faces de um sólido,
   os degradês, as sombras), no contorno (um filtro em volta da peça inteira), na letra, no jeito de entrar
   e na vida depois de entrar. "estudio" é o desenho de hoje, sem mudar nada.

   Uma página desenha um documento só, e um vídeo tem um jeito só: como a marca (theme.ts `c`), o jeito que
   vale é um só por vez (`usarJeito`). */

export type JeitoId = "estudio" | "recorte" | "traco" | "neon" | "chapado";
export type Tom = "escuro" | "claro";
type Entrada = "sobe" | "cai" | "pop" | "desliza" | "propria";
type Pose = { dx: number; dy: number; k: number; o: number; rot: number };

export type Jeito = {
  id: JeitoId;
  /** Quadros por pose: 1 = fluido; 2 ou 3 = animação "de mesa" (stop motion). */
  passo: number;
  /** Uma cor fixa que uma peça escreveu (a parede, a folha, o metal) → a cor dela neste jeito. */
  tinta: (cor: string, escuro: boolean) => string;
  /** As três faces de um sólido. */
  faces: (base: string) => { top: string; front: string; side: string };
  /** Um degradê que uma peça escreveu, entre duas cores → o que este jeito pinta ali. */
  degrade: (angulo: number, a: string, b: string) => string;
  /** Uma sombra de caixa que uma peça escreveu → a deste jeito ("none" = sem sombra). */
  sombra: (css: string, escuro: boolean) => string;
  /** A sombra no chão, embaixo de um objeto em pé. */
  sombraChao: (escuro: boolean) => string;
  /** O filtro em volta da peça inteira (o contorno, a sombra dura, o brilho); `i` = que peça é. */
  /** `ox`/`oy`: o quanto o desenho passa da caixa de cada lado (a peça aumentada): a área do filtro cresce junto. */
  Filtro?: React.FC<{ id: string; w: number; h: number; ox: number; oy: number; i: number; escuro: boolean; f: number }>;
  /** O mesmo contorno como sombra de caixa, para uma PARTE que voa longe da peça (uma moeda, uma bolha). */
  aro?: (i: number, escuro: boolean) => string;
  /** Uma palavra grande escura solta no palco (o nome da conta, um texto "tinta") também ganha a tarja: o contorno é da cor dela. */
  tarja?: boolean;
  /** A letra grande solta (uma palavra, um número): a cor, o contorno e a sombra DELA, na própria letra, sem o
      filtro em volta da peça (uma letra desfocada não dá contorno nítido). */
  letreiro?: (cor: string) => React.CSSProperties;
  /** O chão deste jeito é escuro nos dois tons (a parede do neon): quem escreve por cima (a legenda) usa letra clara. */
  chaoEscuro?: boolean;
  /** As famílias das letras (o que faltar, a da casa). */
  fontes?: { display?: string; mono?: string };
  /** Os neutros do palco, por cima dos de hoje. */
  neutros?: (escuro: boolean) => Partial<Record<"night" | "panel" | "panelHi" | "line" | "txt" | "txt2" | "paper" | "card" | "ink" | "ink2" | "red" | "green" | "gold", string>>;
  /** Como a peça entra (o quadro `f`, o quadro em que entra `at`, que peça é `i`). */
  entrada?: (tipo: Entrada, f: number, at: number, i: number) => Pose;
  /** A vida depois de entrar. */
  vida?: (f: number, at: number, i: number) => { dy: number; rot: number };
  /** O fundo. */
  Palco?: React.FC<PalcoProps>;
};

/** O quadro (px), o quadrado do palco nele (`left`, `top`, `escala` px por unidade) e o chão (unidades). */
export type PalcoProps = { tom: Tom; chao: number; largura: number; altura: number; escala: number; left: number; top: number };
/* O fundo é desenhado em volta do PALCO, não do quadro: o palco fica no meio em pé e à direita deitado. `u` e `v`
   são frações de um quadro em pé imaginário centrado no palco (0…1), que em qualquer formato caem no mesmo
   lugar em relação às peças. */
const emVolta = ({ escala, left, top }: PalcoProps) => {
  const cx = left + 500 * escala;
  const cy = top + 500 * escala;
  return { cx, cy, u: (u: number) => cx + (u - 0.5) * 1102 * escala, v: (v: number) => cy + (v - 0.478) * 1959 * escala };
};

const fonte = (family: string, file: string, weight?: string) => {
  if (typeof document !== "undefined") void loadFont({ family, url: staticFile(`fonts/${file}`), ...(weight ? { weight } : {}) }).catch(() => undefined);
};
// um peso só: o arquivo responde por todos (sem negrito falso, que o navegador engrossaria por conta própria)
fonte("Archivo Black", "ArchivoBlack-Regular.ttf", "100 900");
fonte("Anton", "Anton-Regular.ttf", "100 900");
fonte("Bebas Neue", "BebasNeue-Regular.ttf", "100 900");
fonte("Montserrat", "Montserrat[wght].ttf", "100 900");

const rnd = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7 + 0.5) * 43758.5453;
  return x - Math.floor(x);
};
const ehHex = (cor: string) => /^#[0-9a-f]{6}$/i.test(cor);
const hsl = (cor: string) => {
  if (!ehHex(cor)) return { h: 0, s: 0, l: 0.5 };
  const v = cor.replace("#", "");
  const [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
};
const deHsl = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("");
};
/** A cor com mais (ou menos) saturação, a mesma luz. */
const saturar = (cor: string, k: number) => {
  if (!ehHex(cor)) return cor;
  const { h, s, l } = hsl(cor);
  return deHsl(h, Math.min(1, s * k), l);
};
/** A marca clareada quando é escura demais para brilhar. */
const viva = () => (luminance(c.accent) < 0.18 ? mix(c.accent, "#ffffff", 0.45) : c.accent);
/** A marca para pintar um fundo inteiro: quase branca ou quase preta, o fundo sumia junto com as peças. */
const deFundo = () => (luminance(c.accent) > 0.8 ? mix(c.accent, "#3d3d4a", 0.6) : luminance(c.accent) < 0.03 ? mix(c.accent, "#8f8fa6", 0.4) : c.accent);


/* ---------------------------------------------------------------- os contornos

   O contorno de cada jeito é um filtro em volta da peça inteira. A área do filtro é a caixa da peça mais uma
   margem fixa em unidades (o que o contorno, a sombra ou o brilho passam da borda): nem um ponto a mais, porque
   o desfoque custa pela área (o neon com a área em porcentagem da peça levava 7 vezes o tempo de um render). */

/** O limiar de um campo desfocado: 1 onde ele passa de `t`, com uma rampa de `r` (suaviza a borda em ~1,5 ponto). */
const limiar = (t: number, r = 0.03) => ({ slope: 1 / r, intercept: 0.5 - t / r });
const Limiar: React.FC<{ de: string; em: string; t: number; r?: number }> = ({ de, em, t, r }) => (
  <feComponentTransfer in={de} result={em}>
    <feFuncA type="linear" {...limiar(t, r)} />
  </feComponentTransfer>
);

/* Como o contorno é feito: a silhueta da peça desfocada UMA vez e cortada num limiar dá a silhueta engordada, de
   cantos redondos (engordar com feMorphology dava o mesmo desenho por 3 a 10 vezes o tempo de render: medido em
   21/11, 3 s de vídeo em 151 s contra 50 s). Um fio ou uma letra pequena solta, desfocados, ficam abaixo do
   limiar: não ganham contorno. */

const FiltroRecorte: NonNullable<Jeito["Filtro"]> = ({ id, w, h, ox, oy, escuro }) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-44 - ox} y={-44 - oy} width={w + 88 + 2 * ox} height={h + 88 + 2 * oy} colorInterpolationFilters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="8" result="mole" />
    {/* a borda do papel: a silhueta engordada uns 10 pontos, em branco */}
    <Limiar de="mole" em="liso" t={0.1} />
    <feFlood floodColor="#fffaf0" />
    <feComposite in2="liso" operator="in" result="borda" />
    {/* papel sobre papel: uma sombra curta e macia, para baixo e para a direita (o mesmo desfoque, deslocado) */}
    <feOffset in="mole" dx="8" dy="13" result="longe" />
    <feComponentTransfer in="longe" result="macia">
      <feFuncA type="linear" slope={escuro ? 1.5 : 0.85} intercept="-0.04" />
    </feComponentTransfer>
    <feFlood floodColor="#1a1208" />
    <feComposite in2="macia" operator="in" result="sombra" />
    <feMerge>
      <feMergeNode in="sombra" />
      <feMergeNode in="borda" />
      <feMergeNode in="SourceGraphic" />
    </feMerge>
  </filter>
);

const FiltroTraco: NonNullable<Jeito["Filtro"]> = ({ id, w, h, ox, oy, i, escuro, f }) => {
  const a = viva();
  // a linha treme: a cada 4 quadros o contorno engrossa ou afina um pouco e sai um ponto do lugar (a mão redesenhou)
  const pose = Math.floor(f / 4);
  const t = 0.062 + 0.036 * rnd(pose, i);
  return (
    <filter id={id} filterUnits="userSpaceOnUse" x={-40 - ox} y={-40 - oy} width={w + 80 + 2 * ox} height={h + 80 + 2 * oy} colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="mole" />
      <Limiar de="mole" em="gordo0" t={t} />
      <feOffset in="gordo0" dx={(rnd(pose, i + 3) - 0.5) * 2.6} dy={(rnd(pose, i + 5) - 0.5) * 2.6} result="gordo" />
      {/* o contorno: a silhueta engordada, pintada de tinta, por baixo do desenho */}
      <feFlood floodColor={TINTA} />
      <feComposite in2="gordo" operator="in" result="contorno" />
      {/* a sombra dura: o contorno deslocado, na cor da marca */}
      <feOffset in="gordo" dx="13" dy="15" result="longe" />
      <feFlood floodColor={escuro ? a : mix(a, TINTA, 0.15)} />
      <feComposite in2="longe" operator="in" result="sombra" />
      <feMerge>
        <feMergeNode in="sombra" />
        <feMergeNode in="contorno" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  );
};

const FiltroNeon: NonNullable<Jeito["Filtro"]> = ({ id, w, h, ox, oy, i }) => {
  const cor = neonCor(i);
  return (
    <filter id={id} filterUnits="userSpaceOnUse" x={-48 - ox} y={-48 - oy} width={w + 96 + 2 * ox} height={h + 96 + 2 * oy} colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="mole" />
      {/* o tubo: o anel entre 8 e 13 pontos da silhueta (dois limiares do mesmo desfoque, um tirado do outro) */}
      <Limiar de="mole" em="fora" t={0.097} />
      <Limiar de="mole" em="dentro" t={0.198} />
      <feComposite in="fora" in2="dentro" operator="out" result="anel" />
      <feFlood floodColor={cor} />
      <feComposite in2="anel" operator="in" result="tubo" />
      {/* o miolo branco do tubo */}
      <Limiar de="mole" em="fora2" t={0.127} r={0.02} />
      <Limiar de="mole" em="dentro2" t={0.154} r={0.02} />
      <feComposite in="fora2" in2="dentro2" operator="out" result="fio" />
      <feFlood floodColor="#ffffff" floodOpacity="0.8" />
      <feComposite in2="fio" operator="in" result="miolo" />
      {/* o brilho: o mesmo desfoque, na cor do tubo */}
      <feFlood floodColor={cor} />
      <feComposite in2="mole" operator="in" result="luz" />
      <feMerge>
        <feMergeNode in="luz" />
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="tubo" />
        <feMergeNode in="miolo" />
      </feMerge>
    </filter>
  );
};

const FiltroChapado: NonNullable<Jeito["Filtro"]> = ({ id, w, h, ox, oy, escuro }) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-56 - ox} y={-56 - oy} width={w + 112 + 2 * ox} height={h + 112 + 2 * oy} colorInterpolationFilters="sRGB">
    {/* a sombra reta e longa: a silhueta arrastada em diagonal */}
    {Array.from({ length: 12 }, (_, k) => (
      <feOffset key={k} in="SourceAlpha" dx={(k + 1) * 4} dy={(k + 1) * 4} result={`s${k}`} />
    ))}
    <feMerge result="arrasto">
      {Array.from({ length: 12 }, (_, k) => (
        <feMergeNode key={k} in={`s${k}`} />
      ))}
    </feMerge>
    <feFlood floodColor={escuro ? "#000000" : mix(c.accent, "#111118", 0.55)} floodOpacity={escuro ? 0.42 : 0.3} />
    <feComposite in2="arrasto" operator="in" result="sombra" />
    <feMerge>
      <feMergeNode in="sombra" />
      <feMergeNode in="SourceGraphic" />
    </feMerge>
  </filter>
);

/* ---------------------------------------------------------------- estúdio (hoje) */

const estudio: Jeito = {
  id: "estudio",
  passo: 1,
  tinta: cor => cor,
  faces: base => ({ top: mix(base, "#ffffff", 0.22), front: base, side: mix(base, "#000000", 0.3) }),
  degrade: (angulo, a, b) => `linear-gradient(${angulo}deg, ${a}, ${b})`,
  sombra: css => css,
  sombraChao: escuro => (escuro ? "radial-gradient(ellipse at 56% 50%, rgba(0,0,0,.72), rgba(0,0,0,0) 70%)" : "radial-gradient(ellipse at 56% 50%, rgba(80,55,30,.28), rgba(80,55,30,0) 70%)"),
};

/* ---------------------------------------------------------------- papel recortado */

/* Tudo é papel: o fundo é uma cartolina com morros recortados nas cores da marca, cada peça é um recorte
   com a borda branca do papel e uma sombra curta (papel sobre papel). Sem degradê, sem brilho. A animação
   é de mesa: 12 poses por segundo, a peça cai girando e assenta, e depois "respira" trocando de pose. */
const PAPEL = "#f4ead8";
const FIBRA = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0.16 0'/></filter><rect width='320' height='320' filter='url(#f)'/></svg>`,
)}")`;
const recorte: Jeito = {
  id: "recorte",
  passo: 2,
  tinta: (cor, escuro) => (ehHex(cor) ? saturar(mix(cor, escuro ? "#fff6e4" : "#fff6e4", 0.06), 1.25) : cor),
  faces: base => ({ top: mix(base, "#ffffff", 0.14), front: base, side: mix(base, "#3a2a1a", 0.2) }),
  degrade: (_angulo, a) => a,
  sombra: () => "none",
  sombraChao: () => "radial-gradient(ellipse at 56% 50%, rgba(60,40,20,.0), rgba(60,40,20,0) 70%)",
  Filtro: FiltroRecorte,
  aro: (_i, escuro) => `0 0 0 6px #fffaf0, 6px 10px 9px rgba(26,18,8,${escuro ? 0.6 : 0.32})`,
  // a letra recortada: a mesma borda branca de papel em volta de cada letra
  letreiro: cor => ({ color: luminance(cor) > 0.8 ? "#2a2118" : cor, WebkitTextStroke: "15px #fffaf0", paintOrder: "stroke fill", textShadow: "6px 10px 9px rgba(26,18,8,.38)" }),
  fontes: { display: "Montserrat" },
  neutros: escuro => ({ night: "#232a4a", paper: PAPEL, card: "#fffaf0", panel: "#2d3560", panelHi: "#3a4474", ink: "#2a2118", ink2: "#7d6f5d", txt: "#fff6e4", txt2: escuro ? "#c9c2d8" : "#7d6f5d", red: "#e4572e", green: "#3f9b5b", gold: "#f2b632", line: "rgba(255,246,228,.2)" }),
  entrada: (tipo, f, at, i) => {
    if (tipo === "propria") return { dx: 0, dy: 0, k: 1, o: 1, rot: 0 };
    const e = spr(f, at, { ...SPRINGS.drop, damping: 13 });
    const lado = i % 2 ? 1 : -1;
    return { dx: lado * (1 - e) * 60, dy: -(1 - e) * 240, k: 1, o: fadeIn(e), rot: lado * (1 - e) * 14 };
  },
  vida: (f, at, i) => {
    if (f < at + 14) return { dy: 0, rot: 0 };
    // uma pose nova a cada 12 quadros: o recorte foi mexido à mão entre uma foto e outra
    const pose = Math.floor((f - at) / 12);
    return { dy: (rnd(pose, i) - 0.5) * 5, rot: (rnd(pose, i + 9) - 0.5) * 1.6 };
  },
  Palco: props => {
    const { tom, chao, largura, altura, escala, top } = props;
    const { cx } = emVolta(props);
    const escuro = tom === "escuro";
    const k = escuro ? "e" : "c";
    const fundo = escuro ? "#232a4a" : PAPEL;
    const a = c.accent;
    // os morros: três recortes, do mais claro (longe) ao mais vivo (perto)
    const cores = escuro ? [mix(a, "#232a4a", 0.72), mix(a, "#232a4a", 0.5), mix(a, "#151a30", 0.35)] : [mix(a, PAPEL, 0.78), mix(a, PAPEL, 0.55), mix(a, PAPEL, 0.25)];
    const base = top + chao * escala;
    const morro = (k: number, y: number, amp: number, fase: number) => {
      const pts: string[] = [];
      for (let x = -40; x <= largura + 40; x += 40) pts.push(`${x},${y + Math.sin(x / (260 + k * 70) + fase) * amp + Math.sin(x / 97 + fase * 2) * amp * 0.25}`);
      return `M-40,${altura + 40} L${pts.join(" L")} L${largura + 40},${altura + 40} Z`;
    };
    return (
      <AbsoluteFill style={{ background: fundo, overflow: "hidden" }}>
        <svg width={largura} height={altura} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id={`jeito-papel-sombra-${k}`} x="-10%" y="-30%" width="120%" height="160%">
              <feDropShadow dx="0" dy={-5 * escala} stdDeviation={5 * escala} floodColor="#1a1208" floodOpacity={escuro ? 0.45 : 0.22} />
            </filter>
          </defs>
          {/* o sol (ou a lua): um disco de papel no alto */}
          <circle cx={cx + 300 * escala} cy={Math.max(110 * escala, top - 45 * escala)} r={90 * escala} fill={escuro ? "#fff6e4" : mix(a, "#ffd27a", 0.6)} filter={`url(#jeito-papel-sombra-${k})`} />
          {escuro && Array.from({ length: 16 }, (_, i) => <circle key={i} cx={rnd(i, 1) * largura} cy={rnd(i, 2) * altura * 0.5} r={(3 + rnd(i, 3) * 4) * escala} fill="#fff6e4" />)}
          <path d={morro(0, base - 250 * escala, 46 * escala, 0.4)} fill={cores[0]} filter={`url(#jeito-papel-sombra-${k})`} />
          <path d={morro(1, base - 120 * escala, 38 * escala, 2.1)} fill={cores[1]} filter={`url(#jeito-papel-sombra-${k})`} />
          <path d={morro(2, base + 10 * escala, 26 * escala, 4.4)} fill={cores[2]} filter={`url(#jeito-papel-sombra-${k})`} />
        </svg>
        {/* a fibra do papel: um ladrilho de ruído desenhado uma vez (o mesmo ruído como filtro do quadro inteiro custava a cada quadro) */}
        <AbsoluteFill style={{ backgroundImage: FIBRA, backgroundSize: "320px 320px" }} />
      </AbsoluteFill>
    );
  },
};

/* ---------------------------------------------------------------- traço grosso */

/* Um desenho de caneta: cada peça tem um contorno preto grosso que treme (a linha foi redesenhada a
   cada pose), cores chapadas em três tons e uma sombra dura deslocada. O fundo é um papel com retícula e
   uma mancha grande na cor da marca. As peças entram com um tranco seco. */
const TINTA = "#16130f";
const traco: Jeito = {
  id: "traco",
  passo: 1,
  tinta: cor => (ehHex(cor) ? saturar(cor, 1.5) : cor),
  faces: base => ({ top: mix(base, "#ffffff", 0.34), front: base, side: mix(base, "#000000", 0.34) }),
  degrade: (_angulo, a) => a,
  sombra: () => "none",
  sombraChao: () => "none",
  Filtro: FiltroTraco,
  tarja: true,
  // a letra de gibi: o contorno de tinta em cada letra, a sombra dura na cor da marca; a letra de tinta vira branca
  letreiro: cor => ({ color: "#fffaf0", WebkitTextStroke: `0.06em ${TINTA}`, paintOrder: "stroke fill", textShadow: `0.07em 0.08em 0 ${luminance(cor) < 0.12 ? viva() : luminance(cor) > 0.8 ? TINTA : cor}` }),
  aro: (_i, escuro) => `0 0 0 5px ${TINTA}, 10px 12px 0 5px ${escuro ? viva() : mix(viva(), TINTA, 0.15)}`,
  fontes: { display: "Archivo Black" },
  neutros: escuro => ({ night: "#1b1830", paper: "#fbf3e2", card: "#ffffff", panel: "#2a2646", panelHi: "#37325c", ink: TINTA, ink2: "#5b5347", txt: "#fff8ea", txt2: escuro ? "#cfc8e6" : "#5b5347", red: "#ff4b3e", green: "#22b573", gold: "#ffc531", line: "rgba(255,248,234,.3)" }),
  entrada: (tipo, f, at, i) => {
    if (tipo === "propria") return { dx: 0, dy: 0, k: 1, o: 1, rot: 0 };
    const e = spr(f, at, { ...SPRINGS.pop, damping: 9 });
    return { dx: 0, dy: 0, k: 0.3 + 0.7 * e, o: f >= at ? 1 : 0, rot: (i % 2 ? 1 : -1) * (1 - e) * 10 };
  },
  vida: () => ({ dy: 0, rot: 0 }),
  Palco: props => {
    const { tom, largura, altura, escala } = props;
    const { u, v } = emVolta(props);
    const f = useCurrentFrame();
    const escuro = tom === "escuro";
    const k = escuro ? "e" : "c";
    const fundo = escuro ? "#1b1830" : "#fbf3e2";
    const a = viva();
    const ponto = escuro ? alpha(a, 0.5) : alpha(TINTA, 0.16);
    return (
      <AbsoluteFill style={{ background: fundo, overflow: "hidden" }}>
        <svg width={largura} height={altura} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <pattern id={`jeito-reticula-${k}`} width={26 * escala} height={26 * escala} patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
              <circle cx={13 * escala} cy={13 * escala} r={3.2 * escala} fill={ponto} />
            </pattern>
            <radialGradient id="jeito-reticula-some" gradientUnits="userSpaceOnUse" cx={u(0.5)} cy={v(0.45)} r={1350 * escala}>
              <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#fff" stopOpacity="1" />
            </radialGradient>
            <mask id="jeito-reticula-mascara">
              <rect width={largura} height={altura} fill="url(#jeito-reticula-some)" />
            </mask>
          </defs>
          {/* a mancha da marca atrás do palco */}
          <path
            d={`M${u(0.1)},${v(0.36)} C${u(0.18)},${v(0.2)} ${u(0.82)},${v(0.16)} ${u(0.93)},${v(0.36)} C${u(1.02)},${v(0.56)} ${u(0.84)},${v(0.76)} ${u(0.5)},${v(0.75)} C${u(0.14)},${v(0.76)} ${u(0.02)},${v(0.56)} ${u(0.1)},${v(0.36)} Z`}
            fill={escuro ? mix(a, "#1b1830", 0.72) : mix(a, "#fbf3e2", 0.7)}
          />
          <rect width={largura} height={altura} fill={`url(#jeito-reticula-${k})`} mask="url(#jeito-reticula-mascara)" />
        </svg>
      </AbsoluteFill>
    );
  },
};

/* ---------------------------------------------------------------- neon */

/* A noite de uma rua: uma parede de tijolo escura e cada peça é um letreiro, escura por dentro, com um
   tubo de luz em volta (a cor da marca numa peça, a segunda cor na seguinte) e o que é da marca aceso.
   As peças não deslizam: acendem piscando, como um tubo que liga, e ficam zumbindo. */
const NOITE = "#0c0b1a";
/** As duas cores dos tubos: a da marca e a segunda (ou, sem segunda que brilhe, uma oposta à da marca). */
const neonCores = () => {
  const a = viva();
  const b = luminance(c.second) < 0.12 || !ehHex(c.second) ? deHsl((hsl(a).h + 150) % 360, 0.9, 0.62) : c.second;
  return [a, b] as const;
};
const neonCor = (i: number) => neonCores()[i % 2]!;
const neon: Jeito = {
  id: "neon",
  passo: 1,
  tinta: cor => (ehHex(cor) ? mix(saturar(cor, 1.3), NOITE, 0.8) : cor),
  faces: base => ({ top: mix(base, "#ffffff", 0.12), front: base, side: mix(base, "#000000", 0.4) }),
  degrade: (_angulo, a) => a,
  sombra: () => "none",
  sombraChao: () => "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.7), rgba(0,0,0,0) 70%)",
  Filtro: FiltroNeon,
  aro: i => `0 0 0 3px ${neonCor(i)}, 0 0 20px 3px ${neonCor(i)}`,
  chaoEscuro: true,
  tarja: true,
  // um tubo que forma a letra: a cor clareada, o brilho em volta
  letreiro: cor => {
    const luz = ehHex(cor) && hsl(cor).s > 0.2 ? saturar(cor, 1.4) : viva();
    return { color: mix(luz, "#ffffff", 0.6), textShadow: `0 0 5px ${luz}, 0 0 16px ${luz}, 0 0 44px ${luz}`, background: "none", WebkitBackgroundClip: undefined };
  },
  fontes: { display: "Bebas Neue" },
  neutros: () => ({ night: NOITE, paper: "#14122a", card: "#181632", panel: "#181632", panelHi: "#221f44", ink: "#f2f6ff", ink2: "#a9b0d6", txt: "#f2f6ff", txt2: "#a9b0d6", red: "#ff4d6d", green: "#3dffa2", gold: "#ffd166", line: "rgba(190,200,255,.18)" }),
  entrada: (tipo, f, at) => {
    if (tipo === "propria") return { dx: 0, dy: 0, k: 1, o: 1, rot: 0 };
    const d = f - at;
    // o tubo liga: pisca duas vezes e acende
    const o = d < 0 ? 0 : d < 2 ? 0.7 : d < 4 ? 0.12 : d < 6 ? 0.85 : d < 8 ? 0.3 : 1;
    return { dx: 0, dy: 0, k: 0.97 + 0.03 * ramp(f, at, at + 10, ease.out), o, rot: 0 };
  },
  vida: () => ({ dy: 0, rot: 0 }),
  Palco: props => {
    const { tom, chao, largura, altura, escala, top } = props;
    const { cx, cy } = emVolta(props);
    const f = useCurrentFrame();
    const claro = tom === "claro";
    const [a, b] = neonCores();
    const hum = 1 + 0.06 * Math.sin(f / 5) + 0.03 * Math.sin(f / 1.7);
    const base = top + chao * escala;
    const tijolo = claro ? "#241f3d" : "#15132a";
    const junta = claro ? "#151228" : "#0b0a18";
    return (
      <AbsoluteFill style={{ background: junta, overflow: "hidden" }}>
        <svg width={largura} height={altura} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <pattern id={`jeito-tijolo-${claro ? "c" : "e"}`} width={120 * escala} height={64 * escala} patternUnits="userSpaceOnUse">
              <rect x={2 * escala} y={2 * escala} width={116 * escala} height={28 * escala} rx={3 * escala} fill={tijolo} />
              <rect x={-58 * escala} y={34 * escala} width={116 * escala} height={28 * escala} rx={3 * escala} fill={tijolo} />
              <rect x={62 * escala} y={34 * escala} width={116 * escala} height={28 * escala} rx={3 * escala} fill={tijolo} />
            </pattern>
            <radialGradient id="jeito-neon-luz" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={a} stopOpacity={0.34 * hum} />
              <stop offset="0.6" stopColor={b} stopOpacity={0.1 * hum} />
              <stop offset="1" stopColor={b} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="jeito-neon-chao" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={a} stopOpacity={0.3 * hum} />
              <stop offset="1" stopColor={NOITE} stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width={largura} height={base} fill={`url(#jeito-tijolo-${claro ? "c" : "e"})`} />
          {/* a calçada molhada: a luz desce nela */}
          <rect y={base} width={largura} height={altura - base} fill="#090814" />
          <rect y={base} width={largura} height={Math.min(altura - base, 260 * escala)} fill="url(#jeito-neon-chao)" />
          <rect y={base - 3 * escala} width={largura} height={6 * escala} fill={mix(a, "#ffffff", 0.3)} opacity={0.5 * hum} />
          <ellipse cx={cx} cy={cy - 55 * escala} rx={830 * escala} ry={705 * escala} fill="url(#jeito-neon-luz)" />
        </svg>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.7) 100%)" }} />
      </AbsoluteFill>
    );
  },
};

/* ---------------------------------------------------------------- bloco chapado */

/* Um cartaz: o fundo é a cor da marca inteira, com formas geométricas grandes nos tons dela, e as peças
   são blocos de cor sem sombra macia, sem degradê e sem contorno, com uma sombra reta e longa. As peças
   entram deslizando de um lado, cada uma do seu, e param secas. */
const chapado: Jeito = {
  id: "chapado",
  passo: 1,
  tinta: cor => {
    if (!ehHex(cor)) return cor;
    // poucos tons: cada cor vai para o claro, o meio ou o escuro da mesma família
    const { h, s, l } = hsl(cor);
    return deHsl(h, Math.min(1, s * 1.2), l > 0.7 ? 0.95 : l > 0.4 ? 0.62 : 0.2);
  },
  faces: base => ({ top: mix(base, "#ffffff", 0.3), front: base, side: mix(base, "#000000", 0.42) }),
  degrade: (_angulo, a) => a,
  sombra: () => "none",
  sombraChao: () => "none",
  Filtro: FiltroChapado,
  aro: (_i, escuro) => `12px 12px 0 rgba(0,0,0,${escuro ? 0.42 : 0.2})`,
  fontes: { display: "Anton" },
  neutros: escuro => ({ night: mix(deFundo(), "#0d0d12", 0.72), paper: mix(deFundo(), "#ffffff", 0.8), card: "#ffffff", panel: "#16161d", panelHi: "#24242e", ink: "#111118", ink2: "#55556a", txt: "#ffffff", txt2: escuro ? "rgba(255,255,255,.72)" : "#55556a", red: "#ff5a4f", green: "#18b56a", gold: "#ffc83d", line: "rgba(255,255,255,.2)" }),
  entrada: (tipo, f, at, i) => {
    if (tipo === "propria") return { dx: 0, dy: 0, k: 1, o: 1, rot: 0 };
    const e = ramp(f, at, at + 9, ease.out);
    const lado = i % 2 ? 1 : -1;
    return { dx: lado * (1 - e) * 520, dy: 0, k: 1, o: f >= at ? 1 : 0, rot: 0 };
  },
  vida: () => ({ dy: 0, rot: 0 }),
  Palco: props => {
    const { tom, largura, altura, escala } = props;
    const { cx, cy } = emVolta(props);
    const f = useCurrentFrame();
    const escuro = tom === "escuro";
    const a = deFundo();
    const fundo = escuro ? mix(a, "#0d0d12", 0.72) : mix(a, "#ffffff", 0.8);
    const forte = escuro ? a : mix(a, "#ffffff", 0.15);
    const meio = escuro ? mix(a, "#0d0d12", 0.45) : mix(a, "#ffffff", 0.55);
    const outra = escuro ? mix(c.second, "#0d0d12", 0.2) : mix(c.second, "#ffffff", 0.35);
    const gira = (f / 30) * 2.2;
    const meioY = cy;
    return (
      <AbsoluteFill style={{ background: fundo, overflow: "hidden" }}>
        <svg width={largura} height={altura} style={{ position: "absolute", inset: 0 }}>
          <defs>
          </defs>
          {/* o disco grande atrás do palco, o meio disco no canto, a faixa e os pontos */}
          <circle cx={cx} cy={meioY - 40 * escala} r={430 * escala} fill={meio} />
          <path d={`M${largura},${meioY + 330 * escala} a${300 * escala},${300 * escala} 0 0 0 0,${600 * escala} Z`} fill={forte} />
          <rect x={-40 * escala} y={meioY - 640 * escala} width={360 * escala} height={90 * escala} fill={outra} transform={`rotate(-24 ${0} ${meioY - 600 * escala})`} />
          <g transform={`rotate(${gira} ${largura * 0.14} ${meioY + 520 * escala})`}>
            {Array.from({ length: 16 }, (_, k) => (
              <circle key={k} cx={largura * 0.14 + ((k % 4) - 1.5) * 34 * escala} cy={meioY + 520 * escala + (Math.floor(k / 4) - 1.5) * 34 * escala} r={7 * escala} fill={outra} />
            ))}
          </g>
        </svg>
      </AbsoluteFill>
    );
  },
};


export const JEITOS: Record<JeitoId, Jeito> = { estudio, recorte, traco, neon, chapado };

let atual: Jeito = estudio;
/** O jeito que vale a partir de agora (o do vídeo). Um nome que não existe = o de hoje. */
export const usarJeito = (id?: unknown) => {
  atual = typeof id === "string" && Object.hasOwn(JEITOS, id) ? JEITOS[id as JeitoId] : estudio;
  return atual;
};
/** O jeito que está valendo. */
export const jeito = () => atual;
/** Uma cor fixa de uma peça, no jeito que vale. */
export const t = (cor: string, escuro = false) => atual.tinta(cor, escuro);
/** Um degradê de uma peça, no jeito que vale. */
export const degrade = (angulo: number, a: string, b: string) => atual.degrade(angulo, a, b);
/** Uma sombra de caixa de uma peça, no jeito que vale. */
export const sombra = (css: string, escuro = false) => atual.sombra(css, escuro);
/** O que vale hoje, ou o que vale num jeito novo: o desenho de hoje nunca muda. */
export const ou = <T,>(hoje: T, novo: T): T => (atual.id === "estudio" ? hoje : novo);
/** O contorno de uma parte solta (uma moeda, uma bolha em voo), ou a sombra de hoje. */
export const aro = (hoje: string, i: number, escuro: boolean) => atual.aro?.(i, escuro) ?? hoje;
/** A letra grande solta: o letreiro do jeito (ou nada: a peça desenha a letra como sempre, dentro do contorno). */
export const letreiro = (cor: string): React.CSSProperties => atual.letreiro?.(cor) ?? {};
export const fontesDoJeito = () => ({ display: atual.fontes?.display ?? daCasa.display, mono: atual.fontes?.mono });

/* Um texto pequeno solto no palco (um rótulo embaixo de um relógio, o título em cima de um gráfico). No desenho
   de hoje, a letra direto no palco. Num jeito com contorno, uma letra pequena sozinha viraria um borrão de
   contorno: ela ganha uma tarja de papel por baixo, e o contorno fica em volta da tarja. */
export const Solto: React.FC<{ style: React.CSSProperties; cor?: string; /** a tarja é da marca: a letra na cor dela */ marca?: boolean; /** a sombra de caixa da tarja (o contorno, numa peça sem ele) */ aro?: string; /** false: só no jeito que põe tarja em letra grande */ sempre?: boolean; children: React.ReactNode }> = ({ style, cor, marca, aro, sempre = true, children }) => {
  if (atual.id === "estudio" || (!sempre && !atual.tarja)) return <div style={style}>{children}</div>;
  const n = atual.neutros?.(false) ?? {};
  return (
    <div style={{ ...style, color: marca ? (atual.chaoEscuro ? mix(viva(), "#ffffff", 0.3) : mix(c.accent, "#000000", 0.2)) : (cor ?? n.ink), height: undefined, lineHeight: 1.25 }}>
      <span style={{ display: "inline-block", padding: "3px 16px", borderRadius: 10, background: n.card, boxShadow: aro, whiteSpace: "nowrap" }}>{children}</span>
    </div>
  );
};
