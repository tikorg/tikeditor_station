import { createContext, useContext, useId } from "react";
import { useCurrentFrame } from "remotion";
import type { SfxEvent } from "../../sfx";
import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { jeito } from "./jeito";

/* What every piece shares: where it stands on the stage, when it enters, how it enters, its quiet
   life once it is there, how it leaves. A piece only draws itself (`Desenho`, w × h stage units);
   this wrapper does the rest, the same way for all of them. */

export type Tom = "escuro" | "claro";

/** The scene a piece is drawn in (its tone, window and how it goes out): the pieces pick their colours by it. */
export type CenaInfo = { tom: Tom; de: number; ate: number; sai: "corte" | "funde" | "mergulho"; /** the scene fades out whole after `ate`: its pieces stay to the end */ ficam?: boolean };
export const CenaContext = createContext<CenaInfo>({ tom: "escuro", de: 0, ate: 1e9, sai: "corte" });
export const useCena = () => useContext(CenaContext);

/** Every piece has these. Places are stage units (the 1000 × 1000 square); times are seconds of the film. */
export type Base = {
  /** Centre of the piece, 0 (left) … 1000 (right). */
  x: number;
  /** Centre of the piece, 0 (top) … 1000 (bottom). */
  y: number;
  /** When it enters: the word that says it (seconds of the video; in the project, fala:"palavra"). */
  em: number;
  /** Size, 1 = the piece's own size (each piece says it). */
  escala?: number;
  /** Leaves at this word before the scene ends (default: stays until the scene ends). */
  saiEm?: number;
  /** No idle float once it is there (it still enters and leaves). */
  parado?: boolean;
  /** No sound of its own (the project's sound table skips it: pecas/index.ts `sonsDaCena`). */
  mudo?: boolean;
  /** Its number is the customer's own (said in the recording or in a document they sent): no "valores ilustrativos" for it. */
  doCliente?: boolean;
};

export type Entrada = "sobe" | "cai" | "pop" | "desliza" | "propria";

/** What the library knows about a piece kind (pecas/index.ts lists them). */
export type Def<P> = {
  /** Its size at escala 1, stage units. The film checks the box stays on the stage. */
  tamanho: (p: P) => { w: number; h: number };
  /** "base" = a thing in the scene (two never overlap); "cima" = drawn over another on purpose. */
  camada: "base" | "cima";
  /** How the wrapper brings it in; "propria" = the piece draws its own entrance. */
  entrada: Entrada;
  /** Every other moment it reacts to (each one a spoken word). */
  tempos?: (p: P) => number[];
  /** Its sounds; the film adds them to the score. */
  sons?: (p: P) => SfxEvent[];
  /** It shows a number: the film turns the "valores ilustrativos" note on unless the number is the customer's. */
  numero?: (p: P) => boolean;
  /** It moves on its own all the time (no idle float from the wrapper); a function when that depends on its props. */
  semVida?: boolean | ((p: P) => boolean);
  /** The box's centre when it is not (x, y): an arrow's box is around its path. */
  centro?: (p: P) => { x: number; y: number };
  /** Its parts fly far from its box (coins, a bubble in flight): the look's outline goes on each part (`useContorno`), not around the box. */
  solta?: boolean;
  /** It is big loose letters (a word, a number): a look may draw them as a sign of its own (`letreiro`), with no outline around the piece. */
  letras?: boolean;
  /** It covers the whole stage (the torch's darkness): no box checks. */
  inteira?: boolean;
  /** What of its text does not fit the drawing (`node cenas.mjs` warns, with the limit). */
  avisos?: (p: P) => string[];
  /** The smallest text it draws that a viewer must read (what the order wrote), units at escala 1: the lister warns under LETRA_MIN (medida.ts). */
  letra?: (p: P) => number;
  /** Parts a stamp must never cover (its title), in the piece's own units (0…w, 0…h): the film moves a carimbo off them. */
  protege?: (p: P) => { x0: number; y0: number; x1: number; y1: number }[];
  /** The drawing, `w × h` units, at frame `f`. */
  Desenho: React.FC<{ p: P; f: number; escuro: boolean }>;
};

/** Defines a piece kind (keeps the props' type). */
export const peca = <P,>(def: Def<P>): Def<P> => def;

/** The piece moves on its own (no idle float): its kind says so, for these props. */
export const semVidaDe = <P,>(def: Def<P>, p: P) => (typeof def.semVida === "function" ? def.semVida(p) : !!def.semVida);

/* ---- the quiet life after the entrance: a slow float, different per piece so they never move in step ---- */

/** How far a piece floats up and down (units). The film's reach check counts it. */
export const VIDA_AMP = 12;

/** Vertical float (units) and tilt (degrees) of piece `i` at frame `f`, faded in after it landed at `at`. */
export const vida = (f: number, at: number, i: number) => {
  const on = ramp(f, at + 14, at + 34, ease.inOut);
  if (on <= 0) return { dy: 0, rot: 0 };
  const t = (f - at) / 30;
  const period = 2.7 + 0.45 * (i % 3);
  const phase = i * 1.9;
  return {
    dy: on * VIDA_AMP * Math.sin((2 * Math.PI * t) / period + phase),
    rot: on * 0.9 * Math.sin((2 * Math.PI * t) / (period * 1.37) + phase * 0.6),
  };
};

/** Frames a piece takes to leave (ease-in: it accelerates away; shorter than the entrance). */
export const SAIDA = 7;

/** How long before frame 0 the cover's piece entered: every entrance has settled by frame 0. */
export const CAPA_ANTES = 1.5;

export const PecaView: React.FC<{ p: Base & { tipo: string }; def: Def<any>; i: number; capa?: boolean; marca?: string }> = ({ p: dada, def, i, capa, marca }) => {
  const real = useCurrentFrame();
  const fid = `contorno-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const pele = jeito();
  // a "de mesa" look holds each pose for `passo` frames
  const f = pele.passo > 1 ? Math.floor(real / pele.passo) * pele.passo : real;
  const cena = useCena();
  // the cover (`capa` on the scene): the scene's first frame is the picture shown before play, so its
  // first piece is already in, landed, on it (whatever word it was given): its entrance, and the
  // entrance a piece draws itself, ran before the scene starts; its other moments stay on their words
  const p = capa ? { ...dada, em: Math.min(dada.em, cena.de) - CAPA_ANTES } : dada;
  const at = F(p.em);
  if (f < at - 1) return null;
  const { w, h } = def.tamanho(p);
  const c = def.centro?.(p) ?? p;
  const s = p.escala ?? 1;

  // the entrance
  let dx = 0;
  let dy = 0;
  let k = 1;
  let o = 1;
  if (def.entrada === "sobe") {
    const e = spr(f, at, SPRINGS.soft);
    dy = (1 - e) * 70;
    o = fadeIn(e);
  } else if (def.entrada === "cai") {
    const e = spr(f, at, SPRINGS.drop);
    dy = -(1 - e) * 760;
    o = fadeIn(e);
  } else if (def.entrada === "pop") {
    const e = spr(f, at, SPRINGS.pop);
    k = 0.55 + 0.45 * e;
    o = fadeIn(e);
  } else if (def.entrada === "desliza") {
    const e = spr(f, at, SPRINGS.soft);
    dx = (1 - e) * 110;
    o = fadeIn(e);
  }

  let rot = 0;
  if (pele.entrada) ({ dx, dy, k, o, rot } = pele.entrada(def.entrada, f, at, i));

  // the quiet life
  const life = p.parado || semVidaDe(def, p) ? { dy: 0, rot: 0 } : pele.vida ? pele.vida(f, at, i) : vida(f, at, i);

  // the exit: at `saiEm`; else at the scene's end: before a cut, carried out during a cross-fade,
  // never before a dive (the camera flies into it) nor when the scene fades out whole
  const leaveAt = p.saiEm !== undefined ? F(p.saiEm) : cena.sai === "mergulho" || cena.ficam ? null : cena.sai === "funde" ? F(cena.ate) - 3 : F(cena.ate) - SAIDA;
  const x = leaveAt === null ? 0 : ramp(f, leaveAt, leaveAt + SAIDA, ease.in);
  if (x >= 1) return null;

  const caixa = {
    // the piece's declared box (stage units, at rest): who measures a frame reads it beside the drawn one
    "data-peca": marca,
    "data-tipo": p.tipo,
    "data-camada": def.inteira ? "inteira" : def.camada,
    "data-caixa": [c.x - (w * s) / 2, c.y - (h * s) / 2, c.x + (w * s) / 2, c.y + (h * s) / 2].map(n => Math.round(n)).join(","),
  };
  const lugar = { position: "absolute", left: c.x - w / 2, top: c.y - h / 2, width: w, height: h, opacity: o * (1 - x), transformOrigin: "50% 50%" } as const;
  const move = `translate(${dx}px, ${dy + life.dy + x * 34}px) rotate(${life.rot + rot}deg)`;
  const escala = `scale(${s * k * (1 - 0.06 * x)})`;
  // the look's outline, hard shadow or glow goes around the whole piece, BEFORE its scale (the same line on a
  // small and a big piece). Not around a piece that covers the stage (the torch's dark) nor one whose parts
  // fly far from its box (coins, a bubble in flight): those take the look part by part (`contorno`)
  // a look whose ground is dark in both tones (the neon's wall) draws every piece as in the dark
  const escuro = cena.tom === "escuro" || pele.chaoEscuro === true;
  const semContorno = def.inteira || def.solta || (def.letras && pele.letreiro);
  const Filtro = semContorno ? undefined : pele.Filtro;
  // a piece drawn bigger than its box (its `escala`, the overshoot of its entrance) passes the box by half the
  // growth on each side: the filter area follows, or the outline and the piece itself are cut at the old edge
  const cresce = Math.max(1, s * k * (1 - 0.06 * x));
  const fora = (lado: number) => Math.ceil((lado * (cresce - 1)) / 2);
  if (!Filtro)
    return (
      <div {...caixa} style={{ ...lugar, transform: `${move} ${escala}` }}>
        <PecaCtx.Provider value={i}>
          <def.Desenho p={p} f={f} escuro={escuro} />
        </PecaCtx.Provider>
      </div>
    );
  return (
    <div style={{ ...lugar, transform: move, filter: `url(#${fid})` }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <Filtro id={fid} w={w} h={h} ox={fora(w)} oy={fora(h)} i={i} escuro={cena.tom === "escuro"} f={real} />
        </defs>
      </svg>
      {/* the drawn box is the scaled one: the measures read it here */}
      <div {...caixa} style={{ position: "absolute", inset: 0, transformOrigin: "50% 50%", transform: escala }}>
        <PecaCtx.Provider value={i}>
          <def.Desenho p={p} f={f} escuro={escuro} />
        </PecaCtx.Provider>
      </div>
    </div>
  );
};

/** Which piece of the film is being drawn (the look alternates by it: the neon's two colours). */
const PecaCtx = createContext(0);
/** Which piece of the film this drawing is. */
export const usePeca = () => useContext(PecaCtx);
/** The look's outline for one PART of a piece that flies away from its box (a coin, a bubble): the same filter the
    wrapper puts around a whole piece. `undefined` in the look of today. */
export const useContorno = () => {
  const i = useContext(PecaCtx);
  const cena = useCena();
  return jeito().aro?.(i, cena.tom === "escuro");
};
