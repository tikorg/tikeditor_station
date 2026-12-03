// The typography check of every html page: html.mjs evaluates this expression in the `?check=1` tab
// after the page has loaded (fonts, marca.json, images) and adds its lines to the page's own layout
// check. It lives in the engine, not in the template, so every html style gets it (a customer's style
// too) and the agent cannot remove it. One pt-BR line per problem, naming the slide (or the format)
// and the element. It found, on the first real "copy this art" order (2026-10-27): a font squeezed
// with negative letter-spacing to fake a condensed one (the spaces between words vanished), and
// uppercase accents hitting the line above.
//
// (a) negative letter-spacing on text under 40 px, negative word-spacing, text squeezed or
//     stretched with a transform (scaleX ≠ scaleY);
// (b) a font the page asked for that is not what was drawn: a @font-face whose file failed, a family
//     that exists nowhere (a canvas measures the text with that family before a generic fallback: if
//     every generic gives its own width, the family was never there), a weight or an italic the
//     page's @font-face files do not have (the browser fakes them), a font-stretch no @font-face of
//     the family has (it is drawn at the normal width);
// (c) a mark above a letter (Á Ê Õ…) or below it (Ç) whose ink touches the line above or below: each
//     letter's baseline is its text box's top + the font's ascent (measured), its ink from the
//     glyph's own bounds; only letters in the page's flow (nothing absolute or transformed).
;(() => {
  const out = []
  const formato = new URLSearchParams(location.search).get('formato') || 'página'
  const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong', '-apple-system', 'blinkmacsystemfont'])
  const SAMPLE = 'abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789'
  const canvas = document.createElement('canvas').getContext('2d')
  const em = (value, digits = 3) => (Math.round(value * 10 ** digits) / 10 ** digits).toString().replace('.', ',')
  const where = el => el.closest('.slide[id], section[id]')?.id || formato
  // (an element of a project's slide is named by its id too: `#el3`, so a line never lands on another text with the same words)
  const idDe = el => el.closest('[data-slide-el]')?.dataset.slideEl
  const name = el => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '') + (idDe(el) ? '#' + idDe(el) : '')
  const ownText = el => [...el.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join(' ')
  const quote = text => {
    const clean = text.trim().replace(/\s+/g, ' ')
    return clean.length > 40 ? clean.slice(0, 39) + "…" : clean
  }
  const shown = el => {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return false
    const style = getComputedStyle(el)
    return style.visibility !== 'hidden' && parseFloat(style.opacity) > 0
  }
  const texts = [...document.body.querySelectorAll('*')].filter(el => !el.closest('svg, script, style, template, noscript, pre#check') && ownText(el).trim() && shown(el))
  const firstFamily = list => {
    const match = list.match(/^\s*("([^"]*)"|'([^']*)'|[^,]+)/)
    return match ? (match[2] ?? match[3] ?? match[1]).trim() : ''
  }
  const fontOf = style => `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`

  // ---------- (a) spacing that hides letters and words, a squeezed font ----------
  const squeezeOf = el => {
    let ratio = 1
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const transform = getComputedStyle(node).transform
      if (!transform || transform === 'none') continue
      const m = new DOMMatrix(transform)
      const sx = Math.hypot(m.a, m.b)
      const sy = Math.hypot(m.c, m.d)
      if (sx && sy) ratio *= sx / sy
    }
    return ratio
  }
  for (const el of texts) {
    const style = getComputedStyle(el)
    const size = parseFloat(style.fontSize)
    const letters = style.letterSpacing === 'normal' ? 0 : parseFloat(style.letterSpacing)
    const words = style.wordSpacing === 'normal' ? 0 : parseFloat(style.wordSpacing)
    const label = `${where(el)}: ${name(el)} ("${quote(ownText(el))}")`
    if (letters < 0 && size < 40) out.push(`${label} tem letter-spacing negativo (${em(letters / size)}em) em ${Math.round(size)} px: abaixo de 40 px deixe 0 ou positivo (as letras colam e somem os espaços entre as palavras); para letras mais estreitas use uma família condensada (fontes lista condensada)`)
    if (words < 0) out.push(`${label} tem word-spacing negativo: os espaços entre as palavras somem`)
    const squeeze = squeezeOf(el)
    if (Math.abs(squeeze - 1) > 0.03) out.push(`${label} está ${squeeze < 1 ? 'espremido' : 'esticado'} com transform (largura ${Math.round(squeeze * 100)}% da altura): é fonte falsa; use uma família ${squeeze < 1 ? 'condensada' : 'larga'} de verdade (fontes lista)`)
  }

  // ---------- (b) the font asked for is the font drawn ----------
  const faces = [...document.fonts]
  const familyOfFace = face => face.family.replace(/^["']|["']$/g, '')
  for (const face of faces) {
    if (face.status === 'error') out.push(`a fonte "${familyOfFace(face)}" (peso ${face.weight}, ${face.style}) não carregou: confira o arquivo no src do @font-face (ele fica dentro do projeto)`)
  }
  const widths = new Map()
  const widthOf = font => {
    if (!widths.has(font)) {
      canvas.font = font
      widths.set(font, canvas.measureText(SAMPLE).width)
    }
    return widths.get(font)
  }
  const fallbacks = ['monospace', 'serif', 'sans-serif']
  const present = (family, style) => {
    const head = `${style.fontStyle} ${style.fontWeight} 48px`
    const generic = fallbacks.map(g => widthOf(`${head} ${g}`))
    if (new Set(generic).size === 1) return true // the generics are one font here: no way to tell, never a false alarm
    return fallbacks.some((g, i) => widthOf(`${head} "${family.replace(/"/g, '')}", ${g}`) !== generic[i])
  }
  const weightRange = face => {
    const parts = String(face.weight).split(/\s+/).map(part => (part === 'bold' ? 700 : part === 'normal' ? 400 : Number(part)))
    return [parts[0], parts[1] ?? parts[0]]
  }
  const missing = new Map()
  const faked = new Map()
  for (const el of texts) {
    const style = getComputedStyle(el)
    const family = firstFamily(style.fontFamily)
    if (!family || GENERIC.has(family.toLowerCase())) continue
    if (!present(family, style)) {
      if (!missing.has(family)) missing.set(family, [])
      missing.get(family).push(`${where(el)} ${name(el)}`)
      continue
    }
    const own = faces.filter(face => familyOfFace(face).toLowerCase() === family.toLowerCase() && face.status !== 'error')
    // a width (font-stretch) only exists through a @font-face that declares the font's wdth range:
    // by name, the system's font is drawn at its normal width (measured in the order image)
    const stretch = parseFloat(style.fontStretch)
    if (Number.isFinite(stretch) && Math.abs(stretch - 100) > 0.5) {
      const widths = own.map(face => String(face.stretch).split(/\s+/).map(parseFloat)).filter(range => range.every(Number.isFinite))
      if (!widths.some(([low, high = low]) => stretch >= low - 0.5 && stretch <= high + 0.5)) {
        const key = `${family}|stretch`
        if (!faked.has(key)) faked.set(key, `${where(el)}: ${name(el)} ("${quote(ownText(el))}") pede "${family}" com font-stretch ${Math.round(stretch)}%, mas nenhum @font-face dela tem essa largura: sai na largura normal. Traga a família com \`fontes usar "${family}"\` (ele escreve o font-stretch) ou use uma família condensada`)
      }
    }
    if (!own.length) continue // a system font: its weights are the system's
    const weight = Number(style.fontWeight)
    const italic = style.fontStyle !== 'normal'
    const sameStyle = own.filter(face => (face.style !== 'normal') === italic)
    if (italic && !sameStyle.length) {
      const key = `${family}|itálico`
      if (!faked.has(key)) faked.set(key, `${where(el)}: ${name(el)} ("${quote(ownText(el))}") pede "${family}" em itálico, mas o projeto só tem o arquivo normal: o navegador inclina a letra (itálico falso). Use o arquivo itálico da família ou tire o itálico`)
      continue
    }
    const pool = sameStyle.length ? sameStyle : own
    const covered = pool.some(face => {
      const [low, high] = weightRange(face)
      return weight >= low && weight <= high
    })
    const heaviest = Math.max(...pool.map(face => weightRange(face)[1]))
    // (a text that forbids the fake, `font-synthesis-weight: none`, is drawn in the family's own weight)
    if (!covered && weight >= 600 && heaviest < 600 && !/none/.test(style.fontSynthesisWeight || '')) {
      // one line per ELEMENT (a slide's text is named by its id), and the family by the name the
      // agent writes (a slide's faces are declared as `TE <family>`)
      const key = `${family}|${weight}|${el.id || ''}`
      const dita = family.replace(/^TE /, '')
      if (!faked.has(key)) faked.set(key, `${where(el)}: ${name(el)} ("${quote(ownText(el))}") pede "${dita}" ${weight}, mas os arquivos dela no projeto vão só até o peso ${heaviest}: o navegador engrossa a letra (negrito falso). Use um peso que existe (até ${heaviest}) ou traga o arquivo do peso com \`fontes usar "${dita}"\` (\`fontes lista\` mostra os pesos de cada família)`)
    }
  }
  for (const [family, places] of missing) {
    out.push(`${places[0]}${places.length > 1 ? ` (e mais ${places.length - 1})` : ''} pede a fonte "${family}", que não carregou: o texto saiu na fonte reserva. Traga a família com \`fontes usar "${family}"\` e ponha no <style> o @font-face que ele mostra`)
  }
  out.push(...faked.values())

  // ---------- (c) marks above and below letters off the next line ----------
  const ABOVE = /[̀-̛̔͂]/
  const BELOW = /[̣-̨]/
  const placed = new Map()
  const freeFlow = el => {
    if (placed.has(el)) return placed.get(el)
    let ok = true
    for (let node = el; node && node !== document.body && !node.matches('.slide, section'); node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.position === 'absolute' || style.position === 'fixed' || (style.transform && style.transform !== 'none')) {
        ok = false
        break
      }
    }
    placed.set(el, ok)
    return ok
  }
  const metrics = new Map()
  const glyph = (font, char) => {
    const key = font + '\u0000' + char
    if (!metrics.has(key)) {
      canvas.font = font
      const m = canvas.measureText(char)
      metrics.set(key, { ascent: m.fontBoundingBoxAscent, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent })
    }
    return metrics.get(key)
  }
  const boxes = []
  for (const el of texts) {
    if (!freeFlow(el)) continue
    const style = getComputedStyle(el)
    const font = fontOf(style)
    const size = parseFloat(style.fontSize)
    for (const node of el.childNodes) {
      if (node.nodeType !== 3) continue
      const text = node.textContent
      for (let i = 0; i < text.length; i++) {
        const char = text[i]
        if (!char.trim()) continue
        const range = document.createRange()
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const rect = range.getClientRects()[0]
        if (!rect || !rect.width) continue
        const g = glyph(font, char)
        const baseline = rect.top + g.ascent
        const decomposed = char.normalize('NFD')
        boxes.push({ el, char, size, left: rect.left, right: rect.right, baseline, top: baseline - g.up, bottom: baseline + g.down, above: ABOVE.test(decomposed), below: BELOW.test(decomposed), node, i })
      }
    }
  }
  const wordAt = box => {
    const text = box.node.textContent
    let start = box.i
    let end = box.i
    while (start > 0 && /\S/.test(text[start - 1])) start--
    while (end < text.length && /\S/.test(text[end])) end++
    return text.slice(start, end)
  }
  const lineHeightOf = el => {
    const style = getComputedStyle(el)
    const size = parseFloat(style.fontSize)
    return style.lineHeight === 'normal' ? null : parseFloat(style.lineHeight) / size
  }
  const blockOf = el => {
    let node = el
    while (node.parentElement && getComputedStyle(node).display.startsWith('inline')) node = node.parentElement
    return node
  }
  const seen = new Set()
  for (const low of boxes) {
    for (const high of boxes) {
      if (!(low.above || high.below)) continue
      if (high.right <= low.left || high.left >= low.right) continue
      const distance = low.baseline - high.baseline
      if (distance < low.size * 0.3 || distance > Math.max(low.size, high.size) * 1.8) continue
      // the glyphs' boxes overlap (half a pixel of slack for rounding): the ink touches or almost
      const overlap = high.bottom - low.top
      if (overlap <= 0.5) continue
      const culprit = low.above ? low : high
      const key = `${where(culprit.el)}|${name(culprit.el)}|${wordAt(culprit)}`
      if (seen.has(key)) continue
      seen.add(key)
      const block = blockOf(culprit.el)
      const same = block === blockOf(low.above ? high.el : low.el)
      const lh = lineHeightOf(block)
      const need = lh !== null && same ? ` de ${name(block)} (hoje ${lh.toFixed(2).replace('.', ',')}; precisa de pelo menos ${(Math.ceil((lh + (overlap + 1) / low.size) * 100) / 100).toFixed(2).replace('.', ',')})` : ''
      out.push(
        low.above
          ? `${where(low.el)}: ${name(low.el)} — o acento de "${wordAt(low)}" encosta na linha de cima ("${wordAt(high)}"): ${same ? `aumente o line-height${need}` : 'afaste as duas linhas'}`
          : `${where(high.el)}: ${name(high.el)} — o "${high.char}" de "${wordAt(high)}" encosta na linha de baixo ("${wordAt(low)}"): ${same ? `aumente o line-height${need}` : 'afaste as duas linhas'}`
      )
    }
  }
  return [...new Set(out)]
})()
