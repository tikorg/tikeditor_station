import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { FPS } from "../../theme";
import type { TelaBase } from "../base";
import { useImagem } from "./imagem";

export type Ponto = {
  /** onde o ponteiro clica, em % da imagem (com `segue: "imagem"`) ou do quadro */
  x: number;
  y: number;
  /** o segundo do clique: o ponteiro chega aí */
  em: number;
  /** "texto": o ponteiro vira o cursor de texto no caminho (um clique num campo); padrão "seta" */
  tipo?: "seta" | "texto";
  /** true: depois deste clique o ponteiro some, e reaparece a caminho do próximo */
  some?: boolean;
  /** (K8) o som DESTE clique no lugar do toque (a regra de sons da tela lê: `doItem`); "nenhum" = calado */
  som?: "click" | "tap" | "success" | "pop" | "nenhum";
};

export type CursorProps = TelaBase & {
  /** os cliques, em ordem */
  pontos: Ponto[];
  /** de onde o ponteiro vem antes do primeiro clique (% como os pontos); sem ele, de baixo e da direita */
  de?: { x: number; y: number };
};

/** Quanto leva cada ida até um clique (s), no máximo. */
const IDA = 0.55;
/** Devagar ao sair, parelho no meio, um pouso longo: a mão de quem mexe no mouse. */
const mao = Easing.bezier(0.45, 0, 0.15, 1);
const entre = (n: number) => Math.max(0, Math.min(1, n));

const Seta: React.FC = () => (
  <svg width={30} height={42} viewBox="0 0 30 42" style={{ display: "block" }}>
    <path d="M2 2 L2 33 L9.5 25.8 L14.6 38.4 L20.2 36.1 L15.2 23.8 L25.6 23.6 Z" fill="#111" stroke="#fff" strokeWidth={2.4} strokeLinejoin="round" />
  </svg>
);
const Texto: React.FC = () => (
  <svg width={18} height={36} viewBox="0 0 18 36" style={{ display: "block", transform: "translate(-9px, -18px)" }}>
    <path d="M3 2h4.5c1.1 0 1.5.6 1.5 1.5V32.5c0 .9.4 1.5 1.5 1.5H15M15 2h-4.5C9.4 2 9 2.6 9 3.5M9 32.5c0 .9-.4 1.5-1.5 1.5H3M5.5 18h7" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
    <path d="M3 2h4.5c1.1 0 1.5.6 1.5 1.5V32.5c0 .9.4 1.5 1.5 1.5H15M15 2h-4.5C9.4 2 9 2.6 9 3.5M9 32.5c0 .9-.4 1.5-1.5 1.5H3M5.5 18h7" fill="none" stroke="#111" strokeWidth={1.8} strokeLinecap="round" />
  </svg>
);

/* O ponteiro do mouse sobre a gravação de uma tela: vai até cada clique num arco curto (a mão nunca anda
   em linha reta), afunda no clique com um anel, vira cursor de texto num campo. É um cartão do tamanho do
   trecho: a caixa dele é o quadro, e os pontos são da imagem (acompanham o zoom, e o ponteiro cresce com
   ela, como numa gravação de tela). */
export const Cursor: React.FC<CursorProps> = ({ em, ate, pontos, de }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const imagem = useImagem();
  const t = frame / FPS;
  const lista = (Array.isArray(pontos) ? pontos : []).filter(p => p && [p.x, p.y, p.em].every(Number.isFinite)).sort((a, b) => a.em - b.em);
  if (t < em || t >= ate || !lista.length) return null;
  const primeiro = lista[0]!;
  const origem = de && Number.isFinite(de.x) && Number.isFinite(de.y) ? de : { x: Math.min(96, primeiro.x + 12), y: Math.min(96, primeiro.y + 16) };
  // a ida até cada clique: começa `IDA` antes dele, ou quando o clique anterior acabou
  const ida = (i: number) => Math.max(0.05, Math.min(IDA, lista[i]!.em - (i ? lista[i - 1]!.em + 0.2 : em)));
  let i = 0;
  for (let n = 0; n < lista.length; n++) if (t >= lista[n]!.em - ida(n)) i = n;
  const para = lista[i]!;
  const vem = i ? lista[i - 1]! : origem;
  const p = t >= para.em ? 1 : t < para.em - ida(i) ? 0 : mao(entre((t - (para.em - ida(i))) / ida(i)));
  const a = imagem.ponto(vem.x, vem.y);
  const b = imagem.ponto(para.x, para.y);
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const arco = Math.sin(Math.PI * p) * Math.min(60, dist * 0.08);
  const x = a.x + (b.x - a.x) * p + (-(b.y - a.y) / (dist || 1)) * arco;
  const y = a.y + (b.y - a.y) * p + ((b.x - a.x) / (dist || 1)) * arco;
  // a forma muda no meio do caminho até a coisa, não na chegada
  const forma = t >= para.em - ida(i) * 0.5 ? (para.tipo ?? "seta") : i ? (lista[i - 1]!.tipo ?? "seta") : "seta";
  // aparece 0,2 s antes da primeira ida; some 0,35 s depois de um clique com `some` e volta na ida seguinte
  let opacidade = entre((t - (primeiro.em - ida(0) - 0.2)) / 0.2);
  const anterior = i && t < para.em - ida(i) ? lista[i - 1]! : t >= para.em ? para : null;
  if (anterior?.some) opacidade *= 1 - entre((t - anterior.em - 0.35) / 0.2);
  else if (i && lista[i - 1]!.some) opacidade *= entre((t - (para.em - ida(i))) / 0.2);
  opacidade *= 1 - entre((t - (ate - 0.2)) / 0.2);
  // o clique: afunda em 70 ms, volta em 120 ms, e um anel abre no ponto
  const ultimo = [...lista].reverse().find(k => k.em <= t);
  const desde = ultimo ? t - ultimo.em : 9;
  const aperto = desde < 0.07 ? desde / 0.07 : desde < 0.19 ? 1 - (desde - 0.07) / 0.12 : 0;
  const anel = entre(desde / 0.35);
  // o ponteiro é o de uma tela de 1440 px de largura, do tamanho que a imagem tem no quadro agora
  const escala = ((bloco?.tamanho ?? 100) / 100) * Math.max(0.9, imagem.largura / 1440) * (imagem.segue && bloco?.x === undefined ? imagem.escala : 1);
  const onde = ultimo ? imagem.ponto(ultimo.x, ultimo.y) : null;
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ pointerEvents: "none" }}>
      {onde && desde < 0.35 && <div style={{ position: "absolute", left: onde.x, top: onde.y, width: 56 * escala, height: 56 * escala, marginLeft: -28 * escala, marginTop: -28 * escala, borderRadius: 999, border: `${Math.max(2, 3 * escala)}px solid rgba(255,255,255,.95)`, boxShadow: "0 0 0 1.5px rgba(17,17,17,.45)", opacity: (1 - anel) * opacidade, transform: `scale(${0.4 + 0.8 * anel})` }} />}
      {opacidade > 0 && (
        <div style={{ position: "absolute", left: x, top: y, opacity: opacidade, transform: `scale(${escala * (1 - 0.14 * aperto)})`, transformOrigin: "0 0", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }}>{forma === "texto" ? <Texto /> : <Seta />}</div>
      )}
    </AbsoluteFill>
  );
};
