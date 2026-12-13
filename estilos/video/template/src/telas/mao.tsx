import { useCurrentFrame } from "remotion";
import { fonteDaMarca } from "../fonts";
import { ease, F, ramp } from "../take";
import { letraNaPagina } from "../take/letra";
import { fonts } from "../theme";

/* O traço à mão (2026-12-07, o dynamic edit de um vídeo de referência: E1 palavra escrita letra a letra, E2 seta curva que se
   desenha, E5 ✓ à mão; e as telas que desenham à mão: `traco`, `nota`, `folha`, `rabisco`, `esboco`).

   Medido no vídeo de referência a 30 fps: a palavra aparece da esquerda para a direita, ~1 letra por quadro, a
   última pela metade num quadro (a ponta da caneta vai revelando); a seta começa ~2 quadros depois da última letra
   e se desenha em ~9 quadros, freando no fim; o ✓ é um ponto, o risco curto descendo e o longo subindo, que passa
   da caixa, em 3 a 4 quadros. Nada disso tem som (o ✓ de uma lista tem um tique baixo, que a tela declara).

   Aqui só as peças, sem lugar nem tempo de cartão: quem usa diz o quadro em que começa (`at`) e o tamanho em px.
   Cada traço tem uma irregularidade pequena e FIXA (uma semente do texto), nunca um tremor que anda. */

/** A letra à mão: a Caveat da biblioteca (public/fonts, licença OFL), a mesma que uma marca pode escolher. */
export const letraDaMao = () => fonteDaMarca("Caveat") ?? fonts.text;

/** Um número de 0 a 1 que depende só de `s` (a semente de um traço: o mesmo texto, o mesmo desenho). */
export const semente = (s: string) => {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
};

/** O i-ésimo número de 0 a 1 de uma semente. */
export const sorteio = (s: number, i: number) => {
  const x = Math.sin(s * 9301.17 + i * 78.233 + 1.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Quantos quadros a escrita de `n` letras leva: ~1,1 por letra (o medido), no máximo 24 (0,8 s); `dura` (s) manda. */
export const quadrosDaEscrita = (n: number, dura?: number) => (dura !== undefined && dura > 0 ? Math.max(2, F(dura)) : Math.max(4, Math.min(24, Math.round(n * 1.1))));

let pena: CanvasRenderingContext2D | null | undefined;
/** A largura (px) de `texto` na letra à mão em `corpo` px: medida no canvas quando a letra já está na página (o
    render espera por ela), senão a conta larga de 0,5 por letra. */
export const larguraDaMao = (texto: string, corpo: number) => {
  pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  const pilha = letraDaMao();
  const fonte = `700 100px ${pilha}`;
  if (pena && letraNaPagina(pilha) && document.fonts.check(fonte)) {
    pena.font = fonte;
    return (pena.measureText(texto).width / 100) * corpo;
  }
  return Array.from(texto).length * 0.5 * corpo;
};

/** As letras que se desenham (as que não são espaço). */
export const letrasDe = (texto: string) => Array.from(texto).filter(l => /\S/.test(l)).length;

export type Grossura = "caneta" | "marcador";

/** Uma palavra (ou frase curta) escrita à mão, letra a letra, a partir do quadro `at`. */
export const EscritaAMao: React.FC<{
  texto: string;
  /** o quadro em que a primeira letra começa */
  at: number;
  /** quanto a escrita leva (s); sem isso, ~1,1 quadro por letra */
  dura?: number;
  /** o corpo da letra, em px */
  corpo: number;
  tinta: string;
  /** "marcador" (padrão): o traço grosso do marcador; "caneta": a letra fina */
  grossura?: Grossura;
  /** quanto a palavra inteira pende (graus; padrão: um pouco, pela semente) */
  inclina?: number;
  style?: React.CSSProperties;
}> = ({ texto, at, dura, corpo, tinta, grossura = "marcador", inclina, style }) => {
  const frame = useCurrentFrame();
  const letras = Array.from(texto);
  const n = letrasDe(texto);
  const total = quadrosDaEscrita(n, dura);
  // a letra i começa em at + i × passo e aparece em 2 quadros (a ponta da caneta passando por ela)
  const passo = n > 1 ? (total - 2) / (n - 1) : 0;
  const s = semente(texto);
  const pende = inclina ?? -1.5 - 2 * sorteio(s, 0);
  let k = 0;
  return (
    <span
      data-escrita-a-mao={texto}
      style={{
        display: "inline-block",
        whiteSpace: "pre",
        fontFamily: letraDaMao(),
        fontWeight: 700,
        fontSize: corpo,
        lineHeight: 1.05,
        color: tinta,
        // o marcador: a própria letra com um contorno da mesma tinta por baixo (engrossa sem mudar a forma). O contorno é
        // `currentColor`: a cor que a pessoa dá à peça (`color` do <Pedaco>) pinta a letra e o contorno juntos
        WebkitTextStroke: grossura === "marcador" ? `${(corpo * 0.045).toFixed(2)}px currentColor` : undefined,
        paintOrder: "stroke fill",
        transform: `rotate(${pende.toFixed(2)}deg)`,
        transformOrigin: "0% 60%",
        ...style,
      }}
    >
      {letras.map((l, i) => {
        if (!/\S/.test(l)) return <span key={i}>{l}</span>;
        const j = k++;
        const a = at + j * passo;
        const p = ramp(frame, a, a + 2);
        // cada letra um pouco fora da linha (a mão não é régua), sempre o mesmo desvio
        const dy = (sorteio(s, j + 1) - 0.5) * 0.07;
        const gira = (sorteio(s, j + 40) - 0.5) * 5;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p > 0 ? 1 : 0,
              // a máscara corre da esquerda para a direita; as bordas negativas deixam o contorno do marcador inteiro. A letra
              // escrita fica sem máscara: a sombra que a pessoa dá à peça (`text-shadow` do <Pedaco>) sai inteira, sem o corte
              // na borda direita de cada letra
              clipPath: p < 1 ? `inset(-35% ${((1 - p) * 100).toFixed(2)}% -35% -35%)` : undefined,
              transform: `translateY(${dy.toFixed(3)}em) rotate(${gira.toFixed(2)}deg)`,
            }}
          >
            {l}
          </span>
        );
      })}
    </span>
  );
};

/** Quanto um traço se desenhou no quadro: de `at` em `quadros`, freando no fim (como o medido). */
export const desenhado = (frame: number, at: number, quadros: number) => ramp(frame, at, at + Math.max(1, quadros), ease.out);

type P = { x: number; y: number };
const gira = (v: P, graus: number): P => {
  const r = (graus * Math.PI) / 180;
  return { x: v.x * Math.cos(r) - v.y * Math.sin(r), y: v.x * Math.sin(r) + v.y * Math.cos(r) };
};
const soma = (a: P, b: P, k = 1): P => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const n2 = (n: number) => n.toFixed(2);

/** Um caminho suave por pontos (curvas pelos pontos médios). */
export const suave = (pts: P[]) => {
  if (pts.length < 3) return `M${n2(pts[0]!.x)},${n2(pts[0]!.y)} L${n2(pts[pts.length - 1]!.x)},${n2(pts[pts.length - 1]!.y)}`;
  let d = `M${n2(pts[0]!.x)},${n2(pts[0]!.y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const m = { x: (pts[i]!.x + pts[i + 1]!.x) / 2, y: (pts[i]!.y + pts[i + 1]!.y) / 2 };
    d += ` Q${n2(pts[i]!.x)},${n2(pts[i]!.y)} ${i === pts.length - 2 ? `${n2(pts[i + 1]!.x)},${n2(pts[i + 1]!.y)}` : `${n2(m.x)},${n2(m.y)}`}`;
  }
  return d;
};

export type FormaDaSeta = "curva" | "onda" | "reta";

/** O caminho de uma seta de (0, 0) até `fim` (px) e a direção em que ela chega (para a ponta). `dobra` -1: o
    gancho abre para a esquerda de quem vai (o ")" de uma seta que desce para a direita); 1, o espelho. */
export const caminhoDaSeta = (fim: P, forma: FormaDaSeta, s: number, dobra: 1 | -1 = -1) => {
  const L = Math.hypot(fim.x, fim.y) || 1;
  const u = { x: fim.x / L, y: fim.y / L };
  const lado = { x: -u.y, y: u.x };
  if (forma === "onda") {
    // uma linha ondulada (um S e meio) que endireita na chegada: a ponta fica alinhada com o alvo
    const pts: P[] = [];
    const N = 22;
    const fase = sorteio(s, 3) * 0.6;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const amp = 0.13 * L * Math.min(1, (1 - t) / 0.3) * (0.85 + 0.3 * sorteio(s, i + 5));
      const off = Math.sin((t * 3 + fase) * Math.PI) * amp;
      pts.push(soma(soma({ x: 0, y: 0 }, u, t * L), lado, off));
    }
    const ult = pts[pts.length - 1]!;
    const pen = pts[pts.length - 3]!;
    const chega = { x: ult.x - pen.x, y: ult.y - pen.y };
    const k = Math.hypot(chega.x, chega.y) || 1;
    return { d: suave(pts), chega: { x: chega.x / k, y: chega.y / k } };
  }
  // curva: um gancho ")" que sai rente e chega caindo; reta: só um arco leve (a mão nunca faz uma régua)
  const angulo = forma === "curva" ? 50 + 10 * sorteio(s, 4) : 8 + 6 * sorteio(s, 4);
  const sai = gira(u, dobra * angulo);
  const chega = gira(u, -dobra * angulo);
  const c1 = soma({ x: 0, y: 0 }, sai, 0.5 * L);
  const c2 = soma(fim, chega, -0.45 * L);
  return { d: `M0,0 C${n2(c1.x)},${n2(c1.y)} ${n2(c2.x)},${n2(c2.y)} ${n2(fim.x)},${n2(fim.y)}`, chega };
};

/* Os traços que saem do ponto (0, 0) (seta, círculo, sublinhado) moram num <svg> de 1 × 1 com o resto transbordando:
   um <svg> de largura ou altura 0 não é desenhado (a regra do SVG: zero desliga o elemento), e a primeira prova saiu
   sem nenhuma seta. */

/** Uma seta que se desenha de (0, 0) até `fim` (px), a ponta em V aberto (dois riscos) chegando no fim. */
export const SetaAMao: React.FC<{
  fim: P;
  at: number;
  /** quantos quadros o traço leva (padrão 9, o medido) */
  quadros?: number;
  forma?: FormaDaSeta;
  espessura: number;
  tinta: string;
  ponta?: boolean;
  /** a semente do desenho */
  s?: number;
  /** para que lado o gancho abre (`caminhoDaSeta`); sem dizer, pelo lado para onde a seta vai */
  dobra?: 1 | -1;
}> = ({ fim, at, quadros = 9, forma = "curva", espessura, tinta, ponta = true, s = 0.37, dobra }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const { d, chega } = caminhoDaSeta(fim, forma, s, dobra ?? (fim.x < -0.01 ? 1 : -1));
  const p = desenhado(frame, at, quadros);
  // a ponta nos 3 últimos quadros: os dois riscos saem do fim para trás
  const q = ramp(frame, at + quadros - 2, at + quadros + 2, ease.out);
  const L = Math.hypot(fim.x, fim.y);
  const tam = Math.max(espessura * 3.4, Math.min(0.22 * L, espessura * 6));
  const a1 = soma(fim, gira(chega, 150), tam);
  const a2 = soma(fim, gira(chega, -150), tam);
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <path d={d} fill="none" stroke={tinta} strokeWidth={espessura} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
      {ponta && q > 0 && (
        <path
          d={`M${n2(a1.x)},${n2(a1.y)} L${n2(fim.x)},${n2(fim.y)} L${n2(a2.x)},${n2(a2.y)}`}
          fill="none"
          stroke={tinta}
          strokeWidth={espessura}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - q}
        />
      )}
    </svg>
  );
};

/** Os quadros de um ✓ (o medido: 3 a 4). */
export const QUADROS_DO_CHECK = 4;

/** Um ✓ à mão numa caixa de `tamanho` px (o canto de cima à esquerda em 0, 0): o risco curto descendo e o longo
    subindo, que passa da caixa para cima e para a direita. `forma` "x": dois riscos cruzados. */
export const CheckAMao: React.FC<{ tamanho: number; at: number; tinta: string; espessura?: number; forma?: "check" | "x"; s?: number }> = ({ tamanho: t, at, tinta, espessura, forma = "check", s = 0.5 }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const w = espessura ?? Math.max(2, t * 0.12);
  const j = (i: number) => (sorteio(s, i) - 0.5) * 0.06 * t;
  if (forma === "x") {
    const p1 = desenhado(frame, at, 3);
    const p2 = desenhado(frame, at + 3, 3);
    return (
      <svg width={t} height={t} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
        <path d={`M${n2(0.12 * t + j(1))},${n2(0.1 * t)} Q${n2(0.5 * t + j(2))},${n2(0.45 * t)} ${n2(0.9 * t)},${n2(0.92 * t + j(3))}`} fill="none" stroke={tinta} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p1} />
        {frame >= at + 3 && <path d={`M${n2(0.88 * t + j(4))},${n2(0.08 * t)} Q${n2(0.48 * t)},${n2(0.52 * t + j(5))} ${n2(0.1 * t)},${n2(0.9 * t)}`} fill="none" stroke={tinta} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p2} />}
      </svg>
    );
  }
  const p = desenhado(frame, at, QUADROS_DO_CHECK);
  // o risco curto é ~30% do caminho: ele se faz no primeiro quadro e meio, o longo no resto (a mão acelera subindo)
  const d = `M${n2(0.14 * t)},${n2(0.5 * t + j(1))} Q${n2(0.26 * t)},${n2(0.66 * t)} ${n2(0.4 * t + j(2))},${n2(0.86 * t)} Q${n2(0.62 * t + j(3))},${n2(0.34 * t)} ${n2(1.08 * t)},${n2(-0.18 * t + j(4))}`;
  return (
    <svg width={t} height={t} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <path d={d} fill="none" stroke={tinta} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};

/** Um círculo à mão em volta de uma caixa de `largura` × `altura` px (centro em 0, 0): mais de uma volta, que não
    fecha certinho (a ponta passa do começo), em `quadros` (padrão 10). */
export const CirculoAMao: React.FC<{ largura: number; altura: number; at: number; tinta: string; espessura: number; quadros?: number; s?: number }> = ({ largura, altura, at, tinta, espessura, quadros = 10, s = 0.21 }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = desenhado(frame, at, quadros);
  const pts: P[] = [];
  const N = 36;
  const comeco = -100 + 30 * sorteio(s, 1);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const ang = ((comeco + t * 385) * Math.PI) / 180;
    // o raio cresce um pouco na volta: a segunda passada fica por fora da primeira
    const r = 1 + 0.07 * t + (sorteio(s, i + 2) - 0.5) * 0.03;
    pts.push({ x: Math.cos(ang) * (largura / 2) * r, y: Math.sin(ang) * (altura / 2) * r });
  }
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <path d={suave(pts)} fill="none" stroke={tinta} strokeWidth={espessura} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};

/** Um sublinhado à mão de `largura` px (de 0, 0 para a direita), levemente torto, em `quadros` (padrão 6). */
export const SublinhadoAMao: React.FC<{ largura: number; at: number; tinta: string; espessura: number; quadros?: number; s?: number }> = ({ largura: w, at, tinta, espessura, quadros = 6, s = 0.63 }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = desenhado(frame, at, quadros);
  const dy = (i: number) => (sorteio(s, i) - 0.5) * espessura * 1.6;
  const d = `M0,${n2(dy(1))} Q${n2(w * 0.35)},${n2(espessura * 0.9 + dy(2))} ${n2(w * 0.62)},${n2(dy(3))} T${n2(w * 1.02)},${n2(-espessura * 0.8 + dy(4))}`;
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <path d={d} fill="none" stroke={tinta} strokeWidth={espessura} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};
