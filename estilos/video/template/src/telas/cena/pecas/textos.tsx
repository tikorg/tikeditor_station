import { F, fadeIn, hop, SPRINGS, spr } from "../../../take";
import { alpha, fonts, nomeDaCor, P } from "../paleta";
import { junto } from "../luz";
import { largura, quebrar } from "../medida";
import { aro, jeito, letreiro, ou, Solto, sombra } from "../jeito";
import { peca, useContorno, usePeca, type Base } from "../peca";
import { Simbolo, type Icone } from "./icones";

/* The small text pieces: a chip (a pill with a dot: "entrega hoje", "sai gelada"), a free text on
   the stage (a big word, a label), and a chat bubble that flies in an arc to its place on its word. */

const COR = (escuro: boolean) => ({ vermelho: P.red, verde: P.green, marca: escuro ? P.aHi : P.a, neutro: escuro ? P.txt2 : P.ink2 });

/* ---- chip ---- */

export type Chip = Base & {
  tipo: "chip";
  texto: string;
  /** "neutro" (default), "vermelho", "verde", "marca". */
  cor?: "neutro" | "vermelho" | "verde" | "marca";
  /** A dot before the text (default: on for vermelho/verde). */
  ponto?: boolean;
  icone?: Icone;
  /** Font size (default 30: never under the smallest readable size, LETRA_MIN). */
  tamanho?: number;
};

const CHIP = 30;
const chipT = (p: Chip) => p.tamanho ?? CHIP;
const chipDot = (p: Chip) => p.ponto ?? (p.cor === "vermelho" || p.cor === "verde");
// the text, 32 of padding each side, and the dot (12 + the gap) or the icon (1.1 × the size + the gap)
const chipW = (p: Chip) => largura(p.texto, "mono", chipT(p)) + 64 + (p.icone ? chipT(p) * 1.1 + 12 : chipDot(p) ? 24 : 0);

export const chip = peca<Chip>({
  tamanho: p => ({ w: chipW(p), h: chipT(p) + 32 }),
  camada: "base",
  entrada: "pop",
  sons: p => [{ t: p.em, kind: "chip", on: p.texto }],
  numero: p => /(R\$|US\$|\$|€|£)\s?\d|\d\s?%/.test(p.texto),
  letra: chipT,
  Desenho: ({ p, escuro }) => {
    const kind = nomeDaCor(p.cor, ["neutro", "vermelho", "verde", "marca"], "neutro");
    const c = COR(escuro)[kind];
    const dot = chipDot(p);
    return (
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, borderRadius: 999, background: jeito().id !== "estudio" ? (kind === "neutro" ? P.card : c) : kind === "neutro" ? (escuro ? "rgba(255,255,255,.07)" : "#ffffff") : alpha(c, escuro ? 0.16 : 0.12), border: jeito().id !== "estudio" ? "none" : `1.5px solid ${kind === "neutro" ? (escuro ? P.line : "rgba(60,40,20,.1)") : alpha(c, 0.5)}`, boxShadow: escuro ? "none" : sombra("3px 6px 14px rgba(90,60,30,.1)"), fontFamily: fonts.mono, fontWeight: 700, fontSize: chipT(p), color: jeito().id !== "estudio" ? (kind === "neutro" ? P.ink : jeito().id === "neon" ? "#0c0b1a" : "#ffffff") : kind === "vermelho" && escuro ? "#ff8a8d" : c, whiteSpace: "nowrap" }}>
        {p.icone ? <Simbolo tipo={p.icone} tamanho={chipT(p) * 1.1} cor={jeito().id !== "estudio" && kind !== "neutro" ? "#ffffff" : c} /> : dot ? <div style={{ width: 12, height: 12, borderRadius: 6, background: jeito().id !== "estudio" && kind !== "neutro" ? "#ffffff" : c }} /> : null}
        {junto(p.texto)}
      </div>
    );
  },
});

/* ---- texto ---- */

export type Texto = Base & {
  tipo: "texto";
  texto: string;
  /** Font size, units (default 72). */
  tamanho?: number;
  /** "titulo" (Sora 800, default), "texto" (Inter 700), "mono" (Space Mono, small caps labels). */
  fonte?: "titulo" | "texto" | "mono";
  /** "tinta" (default), "marca", "vermelho", "verde", "cinza". */
  cor?: "tinta" | "marca" | "vermelho" | "verde" | "cinza";
  /** Width to wrap in, units (default: one line as long as the text). */
  largura?: number;
  /** Lines it takes when it wraps (default 1). */
  linhas?: number;
};

const textoW = (p: Texto) =>
  p.largura ?? largura(p.texto, p.fonte === "mono" ? "mono" : p.fonte === "texto" ? "texto700" : "titulo", p.tamanho ?? 72, p.fonte === "mono" ? 3 : -1) + 20;

export const texto = peca<Texto>({
  tamanho: p => ({ w: textoW(p), h: (p.linhas ?? 1) * (p.tamanho ?? 72) * 1.15 }),
  camada: "base",
  entrada: "sobe",
  numero: p => /(R\$|US\$|\$|€|£)\s?\d|\d\s?%/.test(p.texto),
  letra: p => p.tamanho ?? 72,
  letras: true,
  Desenho: ({ p, escuro }) => {
    const contorno = useContorno();
    const c = { tinta: escuro ? P.txt : P.ink, marca: escuro ? P.aHi : P.a, vermelho: P.red, verde: P.green, cinza: escuro ? P.txt2 : P.ink2 }[nomeDaCor(p.cor, ["tinta", "marca", "vermelho", "verde", "cinza"], "tinta")];
    const family = p.fonte === "mono" ? fonts.mono : p.fonte === "texto" ? fonts.text : fonts.display;
    return (
      // a small loose text takes the look's paper strip under it (a big word keeps the outline around its letters)
      (p.tamanho ?? 72) < 48 && !p.largura ? (
        <Solto aro={contorno} marca={p.cor === "marca"} cor={p.cor === "vermelho" ? P.red : p.cor === "verde" ? P.green : undefined} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: family, fontWeight: p.fonte === "texto" ? 700 : 800, fontSize: p.tamanho ?? 72, lineHeight: 1.15, letterSpacing: p.fonte === "mono" ? 3 : -1, color: c, whiteSpace: "nowrap" }}>{junto(p.texto)}</Solto>
      ) : (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: family, fontWeight: p.fonte === "texto" ? 700 : 800, fontSize: p.tamanho ?? 72, lineHeight: 1.15, letterSpacing: p.fonte === "mono" ? 3 : -1, color: c, whiteSpace: p.largura ? "normal" : "nowrap", ...letreiro(c) }}>{junto(p.texto)}</div>
      )
    );
  },
});

/* ---- mensagem (a bubble that flies in) ---- */

export type Mensagem = Base & {
  tipo: "mensagem";
  texto: string;
  /** "eu" = the side of who speaks in the video (the brand's tint, default), "outro" = the other person (white). */
  lado?: "eu" | "outro";
  /** Where it flies from (stage units; default 300 units below its place). */
  vem?: { x: number; y: number };
  /** Seconds of the flight (default 0.45). */
  voo?: number;
  /** Width, units (default 460). */
  largura?: number;
};

/** The bubble's text: Inter 32, 40 a line. */
const MSG = 32;
const MSG_LINHA = 40;
const msgH = (p: Mensagem) => 28 + quebrar(p.texto, "texto", MSG, (p.largura ?? 460) - 44).length * MSG_LINHA;

export const mensagem = peca<Mensagem>({
  tamanho: p => ({ w: p.largura ?? 460, h: msgH(p) }),
  camada: "base",
  entrada: "propria",
  sons: p => [{ t: p.em + (p.voo ?? 0.45), kind: "bubble", on: p.texto }],
  numero: p => /(R\$|US\$|\$|€|£)\s?\d|\d\s?%/.test(p.texto),
  letra: () => MSG,
  solta: true,
  Desenho: ({ p, f, escuro }) => {
    const i = usePeca();
    const at = F(p.em);
    const len = F(p.voo ?? 0.45);
    const from = p.vem ?? { x: p.x, y: p.y + 300 };
    const e = spr(f, at, { ...SPRINGS.soft, damping: 18 });
    const k = Math.min(1, (f - at) / len);
    // a hop from where it comes from to its place: an arc, not a straight line
    const pos = hop({ x: from.x - p.x, y: from.y - p.y }, { x: 0, y: 0 }, Math.max(0, k), 140);
    const mine = (p.lado ?? "eu") === "eu";
    return (
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn(e), transform: `translate(${pos.x}px, ${pos.y}px) scale(${0.45 + 0.55 * Math.max(0, k)})`, padding: "14px 22px", borderRadius: mine ? "22px 22px 6px 22px" : "22px 22px 22px 6px", background: mine ? P.chatOut : ou("#ffffff", P.card), boxShadow: aro("6px 12px 28px rgba(40,30,20,.22)", i, escuro), fontFamily: fonts.text, fontSize: MSG, color: ou("#111b21", mine ? "#111b21" : P.ink), lineHeight: `${MSG_LINHA}px` }}>
        {junto(p.texto)}
      </div>
    );
  },
});
