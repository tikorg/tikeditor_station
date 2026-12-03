// The station LOOKS at a public site (2026-11-24, the product's style: the owner wants a film of another
// product to come out with that product's look, not with the house cards).
//
//   node site.mjs --url https://… --saida <dir> [--prefixo site] [--proxy host:port] [--chrome <bin>]
//   TIK_SITE_PROXY_SENHA=<word>: the proxy asks for it (`Proxy-Authorization`, user `tik`)
//
// One headless Chrome opens the page at a desktop size and at a phone size, shoots each, and MEASURES the
// page's own style with `getComputedStyle` (a model cannot read a weight 300 or a 28 px radius off a
// picture): the ground, the titles, the buttons, the card-like boxes, the fonts. What is judgment (is the
// product a phone app? which of these is "the card"?) stays with whoever reads the pictures.
//
// The network is never this engine's to decide: with `--proxy` every request of the page goes through it
// (the gateway's guarded proxy: public addresses only), loopback included, and QUIC and WebRTC are off so
// nothing leaves beside it. Without `--proxy` (a developer's bench) Chrome reaches the web directly.
// The gateway's proxy wants its capture's word: Chrome takes no credentials in `--proxy-server`, so with
// TIK_SITE_PROXY_SENHA (the environment, never the argv every process reads) each page answers the proxy's
// 407 over the DevTools protocol (`Fetch.authRequired`); a site's own password prompt is cancelled.
//
// NDJSON on stdout like every engine: `{tipo:'ok', resultado:{arquivos, medidas}}` or
// `{tipo:'erro', erro:{mensagem}}` (the shape the gateway reads; `mensagem` also at the top, as it was born).
// The page's text is DATA: nothing read from it is ever run or obeyed.
//
// `--texto` (2026-11-26, a page the agent names with `pesquisa --link`): the page READ, not looked at. One
// desktop look, no picture and no measure: the page settles (a checkpoint that reloads it, a list that
// arrives late), is walked down to its end so what loads on scroll is there, and its visible text
// (`innerText`, and the placeholders of the fields one sees), its title, its final address and the HTTP
// status of the last document the browser got
// go to `<prefixo>-texto.json`: `{tipo:'ok', resultado:{texto: <file>}}`. Why: a site that answers a
// plain client with a challenge (`intibia.com`: 429 "Vercel Security Checkpoint" to anything that is not
// a browser) gave the research model nothing, while this browser opens it. The text goes only to the
// research model; the station never puts it in the agent's folder.

import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'

import './orfao.mjs'
import { chromeArgs, findChrome } from './chrome.mjs'

const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
const fail = mensagem => {
  emit({ tipo: 'erro', mensagem, erro: { codigo: 'E_ESTACAO', mensagem } })
  process.exit(1)
}

const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    saida: { type: 'string' },
    prefixo: { type: 'string', default: 'site' },
    proxy: { type: 'string' },
    chrome: { type: 'string' },
    texto: { type: 'boolean', default: false }
  }
})

if (!values.url || !values.saida)
  fail('uso: --url <https://…> --saida <dir> [--texto]')

let alvo
try {
  alvo = new URL(values.url)
} catch {
  fail('o endereço não é um endereço da web')
}
if (
  !['http:', 'https:'].includes(alvo.protocol) ||
  alvo.username ||
  alvo.password
)
  fail('só um endereço http(s), sem usuário nem senha')

/** The whole look at one site (both sizes): past this the engine gives up. */
const LOOK_MS = 75_000
/** (`--texto`) The whole reading of one page: inside the gateway's 60 s for it. */
const LEITURA_MS = 50_000
const TOTAL_MS = values.texto ? LEITURA_MS : LOOK_MS
/** (`--texto`) Walking the page down: at most this long and this many screens. */
const DESCER_MS = 10_000
const DESCER_TELAS = 60
/** (`--texto`) The text is taken once its length holds this long (a list that arrives late), up to the cap. */
const QUIETO_MS = 1_200
const QUIETO_MAX_MS = 6_000
/** (`--texto`) The text kept: a whole long article fits; the gateway cuts it again to what the model reads. */
const TEXTO_MAX = 200_000
/**
 * Waiting for the page's `load`; a page that never fires it is shot as it is. (`--texto`: shorter, so a
 * page that never settles still leaves its text inside the reading's time: 15 + 2,5 + 6 + 10 + 6 s.)
 */
const LOAD_MS = values.texto ? 15_000 : 20_000
/** After `load`: the entrance animations and the late fonts. */
const SETTLE_MS = 2_500
export const COMPUTADOR = { largura: 1440, altura: 900 }
export const CELULAR = { largura: 390, altura: 844 }
/** The long shot of the desktop page is cut here (px of page). */
const PAGINA_MAX = 3600

/** The word of the capture's proxy (see the top). */
const SENHA = values.proxy ? process.env.TIK_SITE_PROXY_SENHA || '' : ''

const chrome = findChrome(values.chrome || process.env.TIK_CHROME, [
  process.cwd()
])
if (!chrome) fail('o Chrome da estação não foi encontrado')

mkdirSync(values.saida, { recursive: true })
const profile = mkdtempSync(path.join(os.tmpdir(), 'tik-site-'))
const rede = values.proxy
  ? [
      `--proxy-server=http://${values.proxy}`,
      // (Chrome leaves loopback out of a proxy by default: here nothing is left out)
      '--proxy-bypass-list=<-loopback>',
      '--disable-quic',
      '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'
    ]
  : []
const args = chromeArgs({ profile, fotografa: true })
const browser = spawn(
  chrome,
  [
    ...args.slice(0, -1),
    ...rede,
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--no-first-run',
    '--mute-audio',
    args.at(-1)
  ],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] }
)
process.on('exit', () => {
  browser.kill('SIGKILL')
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {}
})
setTimeout(() => fail('o site demorou demais para abrir'), TOTAL_MS).unref()

let stderr = ''
browser.stderr.setEncoding('utf8')
browser.stderr.on('data', chunk => (stderr = (stderr + chunk).slice(-2000)))

let seq = 0
let inbox = ''
const waiting = new Map()
const listeners = new Set()
browser.stdio[4].setEncoding('utf8')
browser.stdio[4].on('data', chunk => {
  inbox += chunk
  let end
  while ((end = inbox.indexOf('\0')) !== -1) {
    const message = JSON.parse(inbox.slice(0, end))
    inbox = inbox.slice(end + 1)
    const call = message.id && waiting.get(message.id)
    if (call) {
      waiting.delete(message.id)
      if (message.error) call.reject(new Error(message.error.message))
      else call.resolve(message.result)
    } else if (message.method)
      for (const listener of listeners) listener(message)
  }
})
browser.on('error', error => fail(`o Chrome não abriu (${error.message})`))
browser.on('exit', code =>
  fail(`o Chrome saiu (${code}) ${stderr.trim()}`.slice(0, 600))
)
browser.stdio[3].on('error', () => {})

const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    waiting.set(id, { resolve, reject })
    browser.stdio[3].write(
      JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }) +
        '\0'
    )
  })
const event = (method, sessionId, ms) =>
  new Promise(resolve => {
    const listener = message => {
      if (message.method !== method || message.sessionId !== sessionId) return
      listeners.delete(listener)
      resolve(message.params)
    }
    listeners.add(listener)
    setTimeout(() => {
      listeners.delete(listener)
      resolve(null)
    }, ms).unref()
  })
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * What the page says about its own look. Runs INSIDE the page (no closure): returns plain JSON, every
 * string cut short. Colours come as the browser computes them (`rgb(…)`); the caller turns them to hex.
 */
function medir() {
  const corta = (s, n = 80) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n)
  const W = innerWidth
  const H = innerHeight
  const visivel = el => {
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4) return null
    if (r.bottom < 0 || r.top > H * 4 || r.right < 0 || r.left > W) return null
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.1)
      return null
    return { r, s }
  }
  // any colour the browser computes (`lab(…)`, `oklab(…)`, `color(…)`) as `rgb(…)`/`rgba(…)`: painted on a
  // canvas and read back
  const tela = Object.assign(document.createElement('canvas'), {
    width: 1,
    height: 1
  }).getContext('2d', { willReadFrequently: true })
  const memo = new Map()
  const rgb = c => {
    if (!c || /^rgba?\(/.test(c) || c === 'transparent') return c
    if (memo.has(c)) return memo.get(c)
    tela.clearRect(0, 0, 1, 1)
    tela.fillStyle = '#000'
    tela.fillStyle = c
    tela.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = tela.getImageData(0, 0, 1, 1).data
    const v =
      a === 255
        ? `rgb(${r}, ${g}, ${b})`
        : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(2)})`
    memo.set(c, v)
    return v
  }
  const emRgb = t =>
    String(t ?? '').replace(
      /(?:ok)?(?:lab|lch)\([^)]*\)|color\([^)]*\)|hsla?\([^)]*\)/g,
      rgb
    )
  const transparente = c =>
    !c || c === 'transparent' || /rgba\([^)]*,\s*0(?:\.0+)?\)$/.test(rgb(c))
  // a list of shadows without the ones that draw nothing (a utility framework's empty rings)
  const sombraDe = t => {
    if (!t || t === 'none') return null
    const partes = emRgb(t)
      .split(/,(?![^(]*\))/)
      .map(x => x.trim())
      .filter(x => {
        const cor = /rgba?\([^)]*\)/.exec(x)?.[0] ?? ''
        const n =
          x
            .replace(cor, '')
            .match(/-?[\d.]+px/g)
            ?.map(parseFloat) ?? []
        return !transparente(cor) && n.some(v => v !== 0)
      })
    return partes.length ? corta(partes.slice(0, 2).join(', '), 120) : null
  }
  // a corner past half the box's height is a pill
  const cantoDe = (s, r) => {
    const c = parseFloat(s.borderTopLeftRadius) || 0
    return c >= r.height / 2 - 1 && c > 8 ? 'pílula' : Math.round(c)
  }
  const fundoProprio = s =>
    transparente(s.backgroundColor) ? null : rgb(s.backgroundColor)
  const familia = f => corta(String(f).split(',')[0].replace(/["']/g, ''), 40)
  // the colour painted behind an element: its own, else the first ancestor's
  const fundoDe = el => {
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (
        s.backgroundImage &&
        s.backgroundImage !== 'none' &&
        /gradient/.test(s.backgroundImage)
      )
        return {
          cor: fundoProprio(s) ?? 'degradê',
          degrade: corta(emRgb(s.backgroundImage), 200)
        }
      if (!transparente(s.backgroundColor))
        return { cor: rgb(s.backgroundColor) }
    }
    return { cor: 'rgb(255, 255, 255)' }
  }
  const conta = (lista, chave) => {
    const m = new Map()
    for (const x of lista) {
      const k = chave(x)
      const a = m.get(k) ?? { n: 0, area: 0, x }
      a.n++
      a.area += x.area ?? 0
      m.set(k, a)
    }
    return [...m.values()].sort((a, b) => b.area - a.area || b.n - a.n)
  }

  // the ground: what covers the first screen
  const pontos = []
  for (let i = 1; i < 6; i++)
    for (let j = 1; j < 6; j++) {
      const el = document.elementFromPoint((W * i) / 6, (H * j) / 6)
      if (el) pontos.push({ ...fundoDe(el), area: 1 })
    }
  const chao = conta(pontos, p => p.cor + '|' + (p.degrade ?? ''))
    .slice(0, 3)
    .map(g => ({
      cor: g.x.cor,
      degrade: g.x.degrade ?? null,
      parte: Math.round((g.n / pontos.length) * 100)
    }))

  // the titles: the largest visible texts
  const titulos = []
  for (const el of document.querySelectorAll(
    'h1,h2,h3,[class*="title" i],[class*="heading" i]'
  )) {
    const v = visivel(el)
    const texto = corta(el.innerText, 70)
    if (!v || !texto) continue
    titulos.push({
      texto,
      familia: familia(v.s.fontFamily),
      peso: +v.s.fontWeight || 400,
      corpo: Math.round(parseFloat(v.s.fontSize)),
      cor: rgb(v.s.color),
      entreletras: v.s.letterSpacing,
      caixa: v.s.textTransform,
      area: parseFloat(v.s.fontSize)
    })
  }
  titulos.sort((a, b) => b.corpo - a.corpo)

  // the running text
  const corpos = []
  for (const el of document.querySelectorAll('p,li,span,label')) {
    const v = visivel(el)
    if (!v || corta(el.innerText).length < 24 || el.children.length > 2)
      continue
    corpos.push({
      familia: familia(v.s.fontFamily),
      peso: +v.s.fontWeight || 400,
      corpo: Math.round(parseFloat(v.s.fontSize)),
      cor: rgb(v.s.color),
      area: v.r.width * v.r.height
    })
    if (corpos.length > 400) break
  }
  const texto = conta(corpos, c => `${c.familia}|${c.peso}|${c.corpo}|${c.cor}`)
    .slice(0, 2)
    .map(g => {
      const { area, ...x } = g.x
      return x
    })

  // the buttons
  const botoes = []
  for (const el of document.querySelectorAll(
    'button,a,[role="button"],input[type="submit"]'
  )) {
    const v = visivel(el)
    if (
      !v ||
      v.r.width < 60 ||
      v.r.height < 24 ||
      v.r.height > 96 ||
      v.r.width > 520
    )
      continue
    const pintado =
      !transparente(v.s.backgroundColor) || /gradient/.test(v.s.backgroundImage)
    const borda =
      parseFloat(v.s.borderTopWidth) > 0 && !transparente(v.s.borderTopColor)
    if (!pintado && !borda) continue
    botoes.push({
      texto: corta(el.innerText || el.value, 30),
      fundo: fundoProprio(v.s),
      degrade: /gradient/.test(v.s.backgroundImage)
        ? corta(emRgb(v.s.backgroundImage), 160)
        : null,
      cor: rgb(v.s.color),
      canto: cantoDe(v.s, v.r),
      altura: Math.round(v.r.height),
      peso: +v.s.fontWeight || 400,
      corpo: Math.round(parseFloat(v.s.fontSize)),
      borda: borda ? `${v.s.borderTopWidth} ${rgb(v.s.borderTopColor)}` : null,
      sombra: sombraDe(v.s.boxShadow),
      area: v.r.width * v.r.height
    })
  }
  const botao = conta(
    botoes,
    b => `${b.fundo}|${b.degrade}|${b.canto}|${b.borda}`
  )
    .slice(0, 4)
    .map(g => {
      const { area, ...x } = g.x
      return { ...x, vezes: g.n }
    })

  // the card-like boxes: a rounded box that stands off its ground (a shadow, a line or another colour)
  const caixas = []
  for (const el of document.querySelectorAll(
    'div,section,article,li,a,figure'
  )) {
    const v = visivel(el)
    if (
      !v ||
      v.r.width < 140 ||
      v.r.height < 80 ||
      v.r.width > W * 0.92 ||
      v.r.height > H * 1.2
    )
      continue
    if (!(parseFloat(v.s.borderTopLeftRadius) >= 6)) continue
    const canto = cantoDe(v.s, v.r)
    const sombra = sombraDe(v.s.boxShadow)
    const borda =
      parseFloat(v.s.borderTopWidth) > 0 && !transparente(v.s.borderTopColor)
    const proprio =
      !transparente(v.s.backgroundColor) || /gradient/.test(v.s.backgroundImage)
    const atras = el.parentElement ? fundoDe(el.parentElement).cor : ''
    if (!sombra && !borda && !(proprio && rgb(v.s.backgroundColor) !== atras))
      continue
    caixas.push({
      fundo:
        fundoProprio(v.s) ??
        (/gradient/.test(v.s.backgroundImage) ? null : atras),
      degrade: /gradient/.test(v.s.backgroundImage)
        ? corta(emRgb(v.s.backgroundImage), 160)
        : null,
      vidro:
        v.s.backdropFilter && v.s.backdropFilter !== 'none'
          ? corta(v.s.backdropFilter, 40)
          : null,
      canto,
      borda: borda ? `${v.s.borderTopWidth} ${rgb(v.s.borderTopColor)}` : null,
      sombra,
      texto: rgb(v.s.color),
      largura: Math.round(v.r.width),
      altura: Math.round(v.r.height),
      area: v.r.width * v.r.height
    })
    if (caixas.length > 600) break
  }
  const cartao = conta(
    caixas,
    c => `${c.fundo}|${c.degrade}|${c.canto}|${c.borda}|${c.sombra}`
  )
    .slice(0, 5)
    .map(g => {
      const { area, ...x } = g.x
      return { ...x, vezes: g.n }
    })

  // every colour that fills something, by how much it fills
  const cores = conta(
    [
      ...botoes.map(b => ({ cor: b.fundo, area: b.area * 6 })),
      ...caixas.map(c => ({ cor: c.fundo, area: c.area })),
      ...pontos.map(p => ({ cor: p.cor, area: (W * H) / 25 }))
    ].filter(c => c.cor && c.cor !== 'degradê' && !transparente(c.cor)),
    c => c.cor
  )
    .slice(0, 8)
    .map(g => g.x.cor)

  const fontes = [
    ...new Set(
      [...document.fonts]
        .filter(f => f.status === 'loaded')
        .map(f => familia(f.family))
    )
  ].slice(0, 12)
  const meta = n =>
    corta(
      document.querySelector(`meta[name="${n}"],meta[property="${n}"]`)
        ?.content,
      200
    )
  return {
    titulo: corta(document.title, 120),
    descricao: meta('description') || meta('og:description'),
    corDoTema: meta('theme-color') || null,
    largura: W,
    alturaDaPagina: Math.round(document.documentElement.scrollHeight),
    chao,
    titulos: titulos.slice(0, 4).map(({ area, ...t }) => t),
    texto,
    botoes: botao,
    cartoes: cartao,
    cores,
    fontes
  }
}

/** `rgb(1, 2, 3)` / `rgba(…)` → `#010203` (with the alpha as a 0–1 number when it is not opaque). */
const hex = cor => {
  const m = /^rgba?\(([^)]+)\)$/.exec(String(cor ?? '').trim())
  if (!m) return cor ?? null
  const p = m[1]
    .split(/[,\s/]+/)
    .filter(Boolean)
    .map(Number)
  if (p.length < 3 || p.slice(0, 3).some(Number.isNaN)) return cor
  const h =
    '#' +
    p
      .slice(0, 3)
      .map(n => Math.round(n).toString(16).padStart(2, '0'))
      .join('')
  return p.length > 3 && p[3] < 1 ? `${h} a ${Math.round(p[3] * 100)}%` : h
}
const emHex = valor =>
  Array.isArray(valor)
    ? valor.map(emHex)
    : valor && typeof valor === 'object'
      ? Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, emHex(v)]))
      : typeof valor === 'string'
        ? valor.replace(/rgba?\([^)]+\)/g, hex)
        : valor

/**
 * (2026-11-25, CONTRATO_PEDIDOS 109) Where the site's logo is on the first
 * screen, or null. Runs IN the page. The logo is what sits at the top, is
 * named so (`logo`, `brand` in its class, id, alt or file) or links home;
 * a home link that holds a mark and its name is taken whole. Nothing is
 * downloaded: the caller photographs this element (marked
 * `data-tik-logo`), so what is kept is a picture the station's own browser
 * drew, never the site's bytes.
 */
function acharLogo() {
  const TOPO = 240
  const caixa = el => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return r.width >= 16 &&
      r.height >= 12 &&
      r.width <= 440 &&
      r.height <= 200 &&
      r.top >= 0 &&
      r.bottom <= TOPO &&
      r.left >= 0 &&
      r.right <= innerWidth &&
      cs.visibility !== 'hidden' &&
      cs.display !== 'none' &&
      Number(cs.opacity) > 0.1
      ? r
      : null
  }
  const diz = el =>
    ['alt', 'class', 'id', 'aria-label', 'src', 'title', 'href']
      .map(nome => el.getAttribute?.(nome) ?? '')
      .join(' ')
      .toLowerCase()
  const praCasa = link => {
    if (!link) return false
    const href = link.getAttribute('href') ?? ''
    if (href === '/' || href === './' || href === '#') return true
    try {
      const url = new URL(href, location.href)
      return (
        url.origin === location.origin &&
        (url.pathname === '/' || url.pathname === location.pathname) &&
        !url.search
      )
    } catch {
      return false
    }
  }
  const desenho = el =>
    el.tagName === 'IMG' ||
    el.tagName.toLowerCase() === 'svg' ||
    getComputedStyle(el).backgroundImage !== 'none'
  let melhor = null
  const vistos = new Set()
  const nos = document.querySelectorAll(
    'header img, header svg, nav img, nav svg, [role="banner"] img, [role="banner"] svg, a img, a svg, [class*="logo" i], [id*="logo" i], [class*="brand" i], img[alt*="logo" i]'
  )
  for (const no of Array.from(nos).slice(0, 400)) {
    let el = no
    const link = el.closest('a')
    // a mark and its name inside the home link: the link is the logo
    if (link && praCasa(link) && caixa(link)) el = link
    if (vistos.has(el)) continue
    vistos.add(el)
    const r = caixa(el)
    if (!r) continue
    // it must DRAW something: itself, or a picture inside it
    if (!desenho(el) && !el.querySelector('img, svg')) continue
    let pontos = 0
    if (/logo|brand|marca/.test(diz(el)) || /logo|brand|marca/.test(diz(no)))
      pontos += 3
    if (praCasa(el.closest('a'))) pontos += 3
    if (el.closest('header, nav, [role="banner"]')) pontos += 2
    if (r.left < innerWidth * 0.4) pontos += 1
    pontos -= r.top / 120
    if (!melhor || pontos > melhor.pontos) melhor = { pontos, r, el }
  }
  // (named a logo, or the home link at the top: less than that is a guess)
  if (!melhor || melhor.pontos < 4) return null
  const folga = 6
  // marked for the caller: it photographs this element ALONE
  for (const antigo of document.querySelectorAll('[data-tik-logo]'))
    antigo.removeAttribute('data-tik-logo')
  melhor.el.setAttribute('data-tik-logo', '')
  const x = Math.max(0, Math.floor(melhor.r.left - folga))
  const y = Math.max(0, Math.floor(melhor.r.top - folga))
  return {
    x,
    y,
    width: Math.min(innerWidth - x, Math.ceil(melhor.r.width + folga * 2)),
    height: Math.ceil(melhor.r.height + folga * 2)
  }
}

/**
 * A tab at that size with the page open and settled (the look and the reading share it: the proxy's word,
 * no download, no dialog). With `documentos`, each HTTP answer of a document of the tab's main frame is
 * told to it as it arrives (a checkpoint's 429 and then the page's 200: the last one is the page's).
 */
async function abrirAba({ largura, altura }, celular, { documentos } = {}) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', {
    targetId,
    flatten: true
  })
  const s = (method, params) => send(method, params, sessionId)
  await s('Page.enable')
  await s('Runtime.enable')
  // nothing is ever saved from a page, and no dialog holds it
  await s('Page.setDownloadBehavior', { behavior: 'deny' }).catch(() => {})
  listeners.add(message => {
    if (
      message.sessionId === sessionId &&
      message.method === 'Page.javascriptDialogOpening'
    )
      s('Page.handleJavaScriptDialog', { accept: false }).catch(() => {})
  })
  if (SENHA) {
    // with `Fetch` on, every request of the page waits for a word from here: each goes on as it is, and
    // only the PROXY's question is answered
    listeners.add(message => {
      if (message.sessionId !== sessionId) return
      if (message.method === 'Fetch.requestPaused')
        s('Fetch.continueRequest', {
          requestId: message.params.requestId
        }).catch(() => {})
      else if (message.method === 'Fetch.authRequired')
        s('Fetch.continueWithAuth', {
          requestId: message.params.requestId,
          authChallengeResponse:
            message.params.authChallenge?.source === 'Proxy'
              ? {
                  response: 'ProvideCredentials',
                  username: 'tik',
                  password: SENHA
                }
              : { response: 'CancelAuth' }
        }).catch(() => {})
    })
    await s('Fetch.enable', { handleAuthRequests: true })
  }
  await s('Emulation.setDeviceMetricsOverride', {
    width: largura,
    height: altura,
    deviceScaleFactor: 1,
    mobile: celular
  })
  if (celular) {
    await s('Emulation.setUserAgentOverride', {
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
    })
    await s('Emulation.setTouchEmulationEnabled', { enabled: true })
  }
  if (documentos) {
    const { frameTree } = await s('Page.getFrameTree')
    const principal = frameTree?.frame?.id
    listeners.add(message => {
      if (
        message.sessionId === sessionId &&
        message.method === 'Network.responseReceived' &&
        message.params?.type === 'Document' &&
        message.params.frameId === principal
      )
        documentos({
          status: Number(message.params.response?.status) || null,
          url: String(message.params.response?.url ?? '')
        })
    })
    await s('Network.enable')
  }
  const carregou = event('Page.loadEventFired', sessionId, LOAD_MS)
  const ida = await s('Page.navigate', { url: alvo.href })
  if (ida.errorText) throw new Error(`o site não abriu (${ida.errorText})`)
  await carregou
  await sleep(SETTLE_MS)
  return { targetId, s }
}

async function olhar({ largura, altura }, celular) {
  const { targetId, s } = await abrirAba({ largura, altura }, celular)
  const foto = async (arquivo, clip) => {
    const { data } = await s('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 82,
      ...(clip && { clip, captureBeyondViewport: true })
    })
    writeFileSync(arquivo, Buffer.from(data, 'base64'))
    return arquivo
  }
  const { result, exceptionDetails } = await s('Runtime.evaluate', {
    expression: `(${medir.toString()})()`,
    returnByValue: true
  })
  if (exceptionDetails)
    throw new Error(`a medida da página falhou (${exceptionDetails.text})`)
  const medidas = emHex(result.value)
  const arquivos = [
    await foto(
      path.join(
        values.saida,
        `${values.prefixo}-${celular ? 'celular' : 'computador'}.jpg`
      )
    )
  ]
  // (109) the site's logo, photographed where it sits (the computer's look
  // only): a PNG at twice the size. None found, or a shot that fails: no
  // file, never a look that failed.
  if (!celular) {
    try {
      const achado = await s('Runtime.evaluate', {
        expression: `(${acharLogo.toString()})()`,
        returnByValue: true
      })
      const onde = achado.result?.value
      if (onde && onde.width >= 16 && onde.height >= 12) {
        // the logo ALONE, with no ground: everything else of the page is
        // hidden for this one shot and the page's own ground is cleared,
        // so the picture works over any card (a header's colour would
        // make it a box). The page is put back before anything else.
        // (through the elements' own style, never a <style>: a page's
        // content policy refuses an inline sheet, not this)
        await s('Runtime.evaluate', {
          expression: `(() => { const logo = document.querySelector('[data-tik-logo]'); const nos = [document.documentElement, document.body, logo].filter(Boolean); window.__tikAntes = nos.map(no => [no, no.getAttribute('style')]); const por = (no, nome, valor) => no.style.setProperty(nome, valor, 'important'); por(document.documentElement, 'visibility', 'hidden'); por(document.documentElement, 'background', 'transparent'); if (document.body) por(document.body, 'background', 'transparent'); if (logo) { por(logo, 'visibility', 'visible'); por(logo, 'background-color', 'transparent'); por(logo, 'box-shadow', 'none') } })()`
        })
        await s('Emulation.setDefaultBackgroundColorOverride', {
          color: { r: 0, g: 0, b: 0, a: 0 }
        })
        let data
        try {
          ;({ data } = await s('Page.captureScreenshot', {
            format: 'png',
            clip: { ...onde, scale: 2 }
          }))
        } finally {
          await s('Emulation.setDefaultBackgroundColorOverride', {}).catch(
            () => {}
          )
          await s('Runtime.evaluate', {
            expression: `(() => { for (const [no, estilo] of window.__tikAntes ?? []) { no.style.cssText = estilo ?? ''; if (estilo === null) no.removeAttribute('style') } delete window.__tikAntes })()`
          }).catch(() => {})
        }
        writeFileSync(
          path.join(values.saida, `${values.prefixo}-logo.png`),
          Buffer.from(data, 'base64')
        )
        medidas.logo = { largura: onde.width, altura: onde.height }
      }
    } catch {}
  }
  if (!celular && medidas.alturaDaPagina > altura * 1.3) {
    // a section that only draws itself when it scrolls into view is blank in a long shot: walk the page
    // down once (as far as the shot goes) and come back before shooting it
    await s('Runtime.evaluate', {
      awaitPromise: true,
      expression: `(async () => { const fim = Math.min(document.documentElement.scrollHeight, ${PAGINA_MAX}); for (let y = 0; y < fim; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise(r => setTimeout(r, 180)) } scrollTo(0, 0); await new Promise(r => setTimeout(r, 400)) })()`
    }).catch(() => {})
    arquivos.push(
      await foto(path.join(values.saida, `${values.prefixo}-pagina.jpg`), {
        x: 0,
        y: 0,
        width: largura,
        height: Math.min(medidas.alturaDaPagina, PAGINA_MAX),
        scale: 0.5
      })
    )
  }
  await send('Target.closeTarget', { targetId }).catch(() => {})
  return { arquivos, medidas }
}

/**
 * (`--texto`) The page read at the desktop size: settled, walked down to its end, settled again, and its
 * visible text taken with its title, its final address and the status of the last document the browser
 * got. A call made while the page navigates (a checkpoint letting it through) is simply asked again.
 */
async function ler() {
  let ultimo = null
  const { targetId, s } = await abrirAba(COMPUTADOR, false, {
    documentos: documento => (ultimo = documento)
  })
  const avaliar = async (expression, awaitPromise = false) => {
    try {
      const { result, exceptionDetails } = await s('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise
      })
      return exceptionDetails ? null : (result?.value ?? null)
    } catch {
      return null
    }
  }
  const medida = `(() => ({ pronto: document.readyState === 'complete', tamanho: (document.body ? document.body.innerText : '').length, altura: document.documentElement ? document.documentElement.scrollHeight : 0, href: location.href }))()`
  // the text holds still for a moment: a checkpoint that reloads the page, a list that arrives late
  const aquietar = async () => {
    const ate = Date.now() + QUIETO_MAX_MS
    let antes = null
    let desde = Date.now()
    while (Date.now() < ate) {
      const agora = await avaliar(medida)
      const chave = agora?.pronto
        ? `${agora.tamanho}|${agora.altura}|${agora.href}`
        : null
      if (chave === null || chave !== antes) {
        antes = chave
        desde = Date.now()
      } else if (Date.now() - desde >= QUIETO_MS) return
      await sleep(300)
    }
  }
  await aquietar()
  // walked down once to its end (it may grow on the way): what loads on scroll is there to read
  await avaliar(
    `(async () => { const ate = Date.now() + ${DESCER_MS}; let parado = 0; for (let i = 0; i < ${DESCER_TELAS} && Date.now() < ate && parado < 3; i++) { const antes = document.documentElement.scrollHeight; scrollBy(0, innerHeight * 0.9); await new Promise(r => setTimeout(r, 250)); const noFim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4; parado = noFim && document.documentElement.scrollHeight === antes ? parado + 1 : 0 } })()`,
    true
  )
  await aquietar()
  // (the words of a search box or a form, "Creature, item or place", are not in `innerText`: their
  // placeholder or label, of the fields one sees, never what is typed in them)
  const lido = await avaliar(
    `(() => { const t = String((document.body || document.documentElement || {}).innerText || ''); const campos = [...new Set([...document.querySelectorAll('input, textarea, select')].filter(el => { if (el.type === 'hidden' || el.type === 'password') return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' }).map(el => String(el.getAttribute('placeholder') || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim()).filter(c => c && c.length <= 120))].slice(0, 40); return { titulo: String(document.title || '').slice(0, 300), final: String(location.href), texto: t.slice(0, ${TEXTO_MAX}), caracteres: t.length, campos } })()`
  )
  await send('Target.closeTarget', { targetId }).catch(() => {})
  if (!lido) throw new Error('a página abriu, mas o texto dela não saiu')
  return { ...lido, status: ultimo?.status ?? null }
}

try {
  if (values.texto) {
    const lido = await ler()
    const arquivo = path.join(values.saida, `${values.prefixo}-texto.json`)
    writeFileSync(
      arquivo,
      JSON.stringify({
        endereco: alvo.href,
        final: lido.final,
        status: lido.status,
        titulo: lido.titulo,
        caracteres: lido.caracteres,
        campos: lido.campos,
        texto: lido.texto
      })
    )
    emit({ tipo: 'ok', resultado: { texto: arquivo } })
    process.exit(0)
  }
  const computador = await olhar(COMPUTADOR, false)
  const celular = await olhar(CELULAR, true).catch(error => ({
    arquivos: [],
    medidas: null,
    erro: error.message
  }))
  const medidas = {
    endereco: alvo.href,
    computador: computador.medidas,
    celular: celular.medidas
  }
  const ficha = path.join(values.saida, `${values.prefixo}.json`)
  writeFileSync(ficha, JSON.stringify(medidas, null, 1))
  emit({
    tipo: 'ok',
    resultado: {
      arquivos: [...computador.arquivos, ...celular.arquivos],
      medidas: ficha
    }
  })
  process.exit(0)
} catch (error) {
  fail(String(error.message ?? error).slice(0, 600))
}
