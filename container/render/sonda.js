// The draft's probe of an html page (2026-11-03): html.mjs --rascunho evaluates this expression in each
// slide's tab right before its screenshot, with the format's width and height, and writes what it
// returns next to the draft (`<saida>/<formato>.sonda.json` for slides, `<saida>/<formato>.png.sonda.json`
// for one image). It only reads the page: it never changes a pixel.
//
// The DOM logic is the Selfie template's `estilos/selfie/template/src/reel/sonda.ts` (`covered` and
// `clipped` and what they call), with the types stripped and nothing else changed: tests/sonda.test.ts
// fails when the two drift apart (edit both, and the five template copies). Outside `npm run lint`'s glob
// like tipografia.js: never prettier it, the test compares its quotes and parentheses with the source.
// A video samples it every 5th frame; a still is what the viewer sees the whole time, so each slide is
// read once.
//   itens    each visible text something painted covers (6 points per line, elementsFromPoint, the text
//            still in the stack, ≥ 2 hits; opacity ≥ 0,5 counting `filter: opacity()`), and by what
//   cortados each text its own box cuts: an ellipsis, or a line 5–85 % inside the box that clips it
//            (only the text's box and its parent's)
;((width, height) => {
  const visible = (el, opacity) => {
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

  const ownText = (el) =>
    [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "");

  /** Paints at this point: an image, a video, a canvas, an SVG shape (hit only where it paints), its own text, an opaque enough background. */
  const painted = (el) => {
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
  const words = (el) => ((el).innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);

  /** What a viewer reads on the thing on top: its own text, else the nearest text up its card. */
  const label = (el) => {
    for (let at = el, up = 0; at && up < 4; at = at.parentElement, up++) {
      const text = words(at);
      if (text) return text;
    }
    return el.tagName.toLowerCase();
  };

  /** The texts covered in this frame (pure DOM reads). */
  const covered = (width, height) => {
    const opacity = new Map();
    const found = new Map();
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
        let by = null;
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
  const clipped = (width, height) => {
    const opacity = new Map();
    const found = new Set();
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

  return { itens: covered(width, height), cortados: clipped(width, height) };
})
