// The draft's measure of empty space in an html page (2026-11-09): html.mjs --rascunho evaluates this expression in
// each slide's tab next to sonda.js, with the format's width and height, and writes what it returns into the same
// `.sonda.json` (`vazios`). It only reads the page.
//
// Why: the first Clínica Exemplo plans image (tik-4-mini, 2026-11-09) came back twice for space, in the owner's words
// "Ficou muito separado uma descrição da outra, deixa elas um pouco mais juntas": v1's lists were spread over the
// whole card (`justify-content: space-evenly`), v2's cards sat centred with a band of nothing above and below.
// The probe of covered and cut texts saw neither. Two shapes, both measured, never judged:
//   faixas      a band across the whole page where nothing is painted, between the first thing and the last,
//               taller than FAIXA of the page's height, with the texts just above and below it
//   espalhados  three or more blocks stacked in one box whose gap is far taller than the blocks themselves
//               (more than ESPALHADO of the page's height and more than 0.8 times the blocks' median height)
((width, height) => {
  const FAIXA = 0.075;
  const ESPALHADO = 0.045;

  const shown = (el) => {
    for (let at = el; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.3) return false;
    }
    return true;
  };

  const ownText = (el) =>
    [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "");

  /** Something a viewer sees at its place: a picture, its own text, a ground, a line around it, a shadow. */
  const painted = (el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === "img" || tag === "video" || tag === "canvas") return true;
    if (el instanceof SVGElement) return tag === "svg";
    if (ownText(el)) return true;
    const style = getComputedStyle(el);
    if (style.backgroundImage !== "none") return true;
    const alpha = style.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1]?.split(",")[3];
    if (style.backgroundColor !== "transparent" && (alpha === undefined || Number(alpha) > 0.05)) return true;
    if (style.boxShadow !== "none") return true;
    return ["Top", "Right", "Bottom", "Left"].some(side => parseFloat(style[`border${side}Width`]) > 0
      && style[`border${side}Style`] !== "none");
  };

  const words = (el) => ((el).innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 50);

  const all = [...document.body.querySelectorAll("*")].filter(el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < height && r.right > 0 && r.left < width;
  });

  // the page's own grounds are not content: one that covers it all, and a large decoration with no text or picture
  // in it (a glow of colour behind everything: v2's two 1100 px circles filled both of its empty bands)
  const media = (el) => ["img", "video", "canvas", "svg"].includes(el.tagName.toLowerCase())
    || !!el.querySelector("img, video, canvas, svg");
  const content = all.filter(el => {
    const r = el.getBoundingClientRect();
    const area = r.width * r.height;
    if (area >= 0.85 * width * height) return false;
    if (area >= 0.1 * width * height && !words(el) && !media(el)) return false;
    return shown(el) && painted(el);
  });

  // ---- bands across the page
  const spans = content.map(el => {
    const r = el.getBoundingClientRect();
    return [Math.max(0, r.top), Math.min(height, r.bottom), el];
  }).sort((a, b) => a[0] - b[0]);
  const faixas = [];
  let reach = null;
  let last = null;
  for (const [top, bottom, el] of spans) {
    if (reach !== null && top - reach > FAIXA * height) {
      const below = spans.filter(s => s[0] >= top - 1).map(s => words(s[2])).find(Boolean) ?? "";
      faixas.push({ de: Math.round(reach), ate: Math.round(top), acima: words(last) || "", abaixo: below });
    }
    if (reach === null || bottom > reach) {
      reach = bottom;
      last = el;
    }
  }

  // ---- blocks spread inside one box
  const espalhados = [];
  for (const box of all) {
    if (!shown(box)) continue;
    const kids = [...box.children].filter(k => {
      const style = getComputedStyle(k);
      const r = k.getBoundingClientRect();
      return shown(k) && style.position !== "absolute" && style.position !== "fixed" && r.height > 0 && r.width > 0;
    });
    if (kids.length < 3) continue;
    const rects = kids.map(k => k.getBoundingClientRect());
    if (rects.some((r, i) => i && r.top < rects[i - 1].bottom - 2)) continue; // side by side, not stacked
    const heights = rects.map(r => r.height).sort((a, b) => a - b);
    const median = heights[Math.floor(heights.length / 2)];
    const gaps = rects.slice(1).map((r, i) => r.top - rects[i].bottom);
    const widest = Math.max(...gaps);
    if (widest > ESPALHADO * height && widest > 0.8 * median) {
      const at = gaps.indexOf(widest);
      espalhados.push({
        folga: Math.round(widest),
        altura: Math.round(median),
        texto: words(kids[at]) || words(box),
        de: Math.round(rects[0].top),
        ate: Math.round(rects[rects.length - 1].bottom)
      });
    }
  }
  // one line per spread list: the same list measured through its own wrappers once
  const unique = espalhados.filter((e, i) => espalhados.findIndex(o => o.texto === e.texto) === i);
  return { faixas, espalhados: unique };
})
