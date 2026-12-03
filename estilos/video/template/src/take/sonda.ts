import { useLayoutEffect } from "react";
import { getRemotionEnvironment, useCurrentFrame, useVideoConfig } from "remotion";

/* The draft's overlap probe (2026-11-02). The pairwise judges named a card or a text covering another
   text in every video of one model of round 14 ("o cartão Pix cobre o horário de Carla Dias", "o nome da
   consulta das 14h encoberto", "CARTÃO cortado"), and the blind describer cannot see it at its size.
   Overlap is geometry, so it is measured here, not judged: every EVERY-th frame of a DRAFT render
   (remotion.mjs sets TIK_SONDA), each visible text is sampled at six points and, at each, the first
   painted thing above it is asked for; a painted thing that is not the text itself covers it. The
   render keeps what stays covered half a second or more and the review tells the agent where. The texts
   that type themselves (`Field`, `CommentCta`: `data-inteiro`) are logged with how much is written, and
   the render tells which never stay whole on screen (the judges named a value cut mid-word in 13 of 21
   videos of that model, and 1 time in the other's in the same 21). Each visible text's height goes too (`sized`,
   2026-11-04), for a text the request asks to stand out. It only measures: it never changes a frame. */

const EVERY = 5;
// a text typed just before the camera leaves is on screen a few frames: read those every 2nd frame (cheap)
const EVERY_TYPED = 2;
const LOG = "TIK_SOBREPOSTO ";

const visible = (el: Element, opacity: Map<Element, number>): number => {
  const known = opacity.get(el);
  if (known !== undefined) return known;
  const style = getComputedStyle(el);
  // the camera's motion blur draws N copies of the scene with `filter: opacity(1/N)`, not `opacity`
  const blur = style.filter.match(/opacity\(([\d.]+)(%?)\)/);
  const filtered = blur ? Number(blur[1]) / (blur[2] ? 100 : 1) : 1;
  const own = style.visibility === "hidden" || style.display === "none" ? 0 : Number(style.opacity) * filtered;
  const parent = el.parentElement;
  const value = own * (parent ? visible(parent, opacity) : 1);
  opacity.set(el, value);
  return value;
};

const ownText = (el: Element) =>
  [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "");

/** Paints at this point: an image, a video, a canvas, an SVG shape (hit only where it paints), its own text, an opaque enough background. */
const painted = (el: Element) => {
  const tag = el.tagName.toLowerCase();
  if (tag === "img" || tag === "video" || tag === "canvas") return true;
  if (el instanceof SVGElement) return tag !== "svg" && tag !== "g";
  if (ownText(el)) return true;
  const style = getComputedStyle(el);
  if (style.backgroundImage !== "none") return true;
  const alpha = style.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1]?.split(",")[3];
  return style.backgroundColor !== "transparent" && (alpha === undefined ? true : Number(alpha) > 0.3);
};

// innerText keeps the line breaks between a card's blocks ("Pix recebido R$ 350,00", not "Pix recebidoR$ 350,00")
const words = (el: Element) => ((el as HTMLElement).innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);

/** What a viewer reads on the thing on top: its own text, else the nearest text up its card. */
const label = (el: Element) => {
  for (let at: Element | null = el, up = 0; at && up < 4; at = at.parentElement, up++) {
    const text = words(at);
    if (text) return text;
  }
  return el.tagName.toLowerCase();
};

export type Coberto = { texto: string; por: string };

/** The texts covered in this frame (pure DOM reads). */
export const covered = (width: number, height: number): Coberto[] => {
  const opacity = new Map<Element, number>();
  const found = new Map<string, Coberto>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? "").trim();
    const leaf = node.parentElement;
    if (!text || !leaf || visible(leaf, opacity) < 0.5) continue;

    const range = document.createRange();
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) {
      if (line.width < 8 || line.height < 8) continue;
      if (line.right < 0 || line.bottom < 0 || line.left > width || line.top > height) continue;

      let hits = 0;
      let by: Element | null = null;
      // two heights: a card over the lower half of a line cuts it (round 15: the Pix over "Retorno · 15:00–15:40")
      for (const [fx, fy] of [[0.25, 0.3], [0.5, 0.3], [0.75, 0.3], [0.25, 0.7], [0.5, 0.7], [0.75, 0.7]]) {
        const x = line.left + line.width * fx;
        const y = line.top + line.height * fy;
        if (x < 0 || y < 0 || x > width || y > height) continue;
        const stack = document.elementsFromPoint(x, y);
        // a text its own box clips away here (a chat message scrolled under the header) is not seen: not covered
        const at = stack.findIndex(el => el === leaf || leaf.contains(el));
        if (at < 0) continue;
        const top = stack.slice(0, at).find(el => !el.contains(leaf) && painted(el) && visible(el, opacity) >= 0.5);
        if (!top) continue;
        hits++;
        by ??= top;
      }
      // two of the six points: a corner brushing the text is not covering it
      if (hits >= 2 && by) {
        const item = { texto: words(leaf) || text.slice(0, 60), por: label(by) };
        found.set(`${item.texto}|${item.por}`, item);
      }
    }
  }
  return [...found.values()];
};

const CLIPS = new Set(["hidden", "clip"]);

/** The texts their own box cuts in this frame: an ellipsis, or a line partly outside the box that clips it
    (round 16: agenda rows too short for their two lines, "Retorno · Marina Costa" with the top of the
    letters gone). Only the text's own box and its parent count: a list scrolling under its header (the
    chat) is a box further up. */
export const clipped = (width: number, height: number): string[] => {
  const opacity = new Map<Element, number>();
  const found = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? "").trim();
    const leaf = node.parentElement;
    if (!text || !leaf || visible(leaf, opacity) < 0.5) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter(
      line => line.width >= 8 && line.height >= 8 && line.right > 0 && line.bottom > 0 && line.left < width && line.top < height,
    );
    if (!lines.length) continue;

    let cut = false;
    for (const box of [leaf, leaf.parentElement]) {
      if (!box || cut) continue;
      const style = getComputedStyle(box);
      if (style.textOverflow === "ellipsis" && box.scrollWidth > box.clientWidth + 1) cut = true;
      else if (CLIPS.has(style.overflowX) || CLIPS.has(style.overflowY)) {
        const clip = box.getBoundingClientRect();
        cut = lines.some(line => {
          const w = Math.max(0, Math.min(line.right, clip.right) - Math.max(line.left, clip.left));
          const h = Math.max(0, Math.min(line.bottom, clip.bottom) - Math.max(line.top, clip.top));
          const seen = (w * h) / (line.width * line.height);
          return seen > 0.05 && seen < 0.85;
        });
      }
    }
    // (K8) a line that leaves its own CARD sideways (a title wider than its pill), or the frame while its
    // card is not a full screen: nothing clips it, so the box test above never saw it, and the frame's
    // edge (or the card's) cut the words all the same. Sideways only: a list that scrolls goes up and down
    if (!cut) {
      const card = leaf.closest("[data-bloco]");
      if (card) {
        const box = card.getBoundingClientRect();
        cut = lines.some(line => {
          const out = Math.max(0, line.right - box.right) + Math.max(0, box.left - line.left);
          const full = box.left <= 1 && box.top <= 1 && box.right >= width - 1 && box.bottom >= height - 1;
          const off = full ? 0 : Math.max(0, line.right - width) + Math.max(0, -line.left);
          return Math.max(out, off) > Math.max(6, line.width * 0.06);
        });
      }
    }
    if (cut) found.add(words(leaf) || text.slice(0, 60));
  }
  return [...found];
};

export type Digitando = { inteiro: string; n: number; total: number };

/** The texts that type themselves (`data-inteiro` on `Field` and `CommentCta`) on screen in this frame, and how much of each is written. */
export const typing = (width: number, height: number): Digitando[] => {
  const opacity = new Map<Element, number>();
  const found: Digitando[] = [];
  for (const el of document.querySelectorAll("[data-inteiro]")) {
    const whole = el.getAttribute("data-inteiro") ?? "";
    // an empty value has no box of its own: its row's box says whether it is on screen
    const box = (el.parentElement ?? el).getBoundingClientRect();
    if (!whole || box.width < 8 || box.right < 0 || box.bottom < 0 || box.left > width || box.top > height) continue;
    if (visible(el, opacity) < 0.5) continue;
    const label = el.getAttribute("data-rotulo");
    found.push({ inteiro: label ? `${label}: ${whole}` : whole, n: (el.textContent ?? "").length, total: whole.length });
  }
  return found;
};

export type Escrito = { texto: string; altura: number };

/** A box whose texts are all single letters (two or more): a word, or a line, an entrance splits letter by letter. */
const spelled = (el: Element) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let letters = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const part = (node.textContent ?? "").trim();
    if (part.length > 1) return false;
    if (part) letters++;
  }
  return letters > 1;
};

/** The texts on screen in this frame and their size (2026-11-04): each visible text's tallest line as a fraction of the
    frame's height (its glyph box, after the camera's transforms). A letter alone is read with its word when an
    entrance splits that word letter by letter. The review checks the text the request asks to stand out against the other texts
    on the same screen ("AGENDA bem visível": one model's the tallest text there, the other's smaller than "Cliente A"). */
export const sized = (width: number, height: number): Escrito[] => {
  const opacity = new Map<Element, number>();
  const found = new Map<string, number>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? "").trim();
    const leaf = node.parentElement;
    if (!text || !leaf || visible(leaf, opacity) < 0.5) continue;

    const range = document.createRange();
    range.selectNodeContents(node);
    let tallest = 0;
    for (const line of range.getClientRects()) {
      if (line.width < 1 || line.height < 1) continue;
      if (line.right < 0 || line.bottom < 0 || line.left > width || line.top > height) continue;
      tallest = Math.max(tallest, line.height);
    }
    if (!tallest) continue;

    // a lone letter climbs only through boxes of single letters: a monogram ("DG") or a caption's word ("é")
    // stays itself, never its card's texts run together (round 24: "DGCliente AEscreve aqui embaixoAGENDA…")
    let block: Element = leaf;
    if (text.length === 1)
      for (let up = 0; up < 3 && block.parentElement && spelled(block.parentElement); up++) block = block.parentElement;
    // the letters' own boxes are blocks (a flex row): innerText would space them ("S I N A I S")
    const texto = block === leaf ? words(leaf) : (block.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (texto) found.set(texto, Math.max(found.get(texto) ?? 0, tallest / height));
  }
  return [...found].map(([texto, altura]) => ({ texto, altura: Number(altura.toFixed(4)) }));
};

/** In the film's root: logs what is covered, what is typing and each text's size every EVERY-th frame of a draft render (TIK_SONDA). */
export const useSonda = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  useLayoutEffect(() => {
    if ((frame % EVERY && frame % EVERY_TYPED) || !getRemotionEnvironment().isRendering) return;
    if (typeof process === "undefined" || process.env.TIK_SONDA !== "1") return;
    try {
      const itens = frame % EVERY ? undefined : covered(width, height);
      const cortados = frame % EVERY ? undefined : clipped(width, height);
      const digitando = frame % EVERY_TYPED ? undefined : typing(width, height);
      const textos = frame % EVERY ? undefined : sized(width, height);
      // every EVERY-th frame logs, found or not: the render counts the samples, so a draft with nothing
      // covered reads "measured", and a project without the probe (restored from before it) reads "not measured"
      if (itens || digitando?.length)
        console.log(LOG + JSON.stringify({ quadro: frame, itens, cortados, digitando, textos }));
    } catch {
      // a probe never breaks a render
    }
  });
};
