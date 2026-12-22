// The measures of a slides piece of the order's project (WP4, 2026-11-11, `ARQUITETURA_UNICA.md`
// 2.11 decision 1 and CA17): the real box of every element of every slide, and the three
// probes every html page of the station already gets (`sonda.js`: a text something covers, a text its
// box cuts; `espaco.js`: a band of nothing, a list spread over its box; `tipografia.js`: a squeezed
// font, a family that is not there, an accent that touches the line above).
//
//   node slides_medir.mjs --projeto <dir> --peca <peca.json> [--saida <dir> [--folha <folha.jpg>]] [--slides 1,3] [--runtime <dir>]
//
// `peca.json` is html.mjs's own `--peca` document (`{ peca, midias, marca? }`, each media's `url` a
// path inside <dir>). With `--saida` the PICTURES are made by `html.mjs --peca` itself, as it is
// (the same engine call "Baixar" makes: <saida>/01.png …); this script never draws a PNG of its own.
// The MEASURES are read from the same drawing code (`slide_desenho.ts`, which marks every element with
// `data-slide-el`) in a page built the way html.mjs builds its own: same fonts, same icon table,
// same brand, same size.
//
// One NDJSON `ok` line: `{ resultado: { tamanho: {largura, altura}, saidas: [...html.mjs's], slides: [{
//   id, ordem, arquivo?, medido, caixas: [{ id, tipo, x, y, largura, altura, linhas?, escrito?, tinta? }]   (% of the slide,
//   the units of the document: x and largura of its width, y and altura of its height),
//   fora: [{ id, tipo, lados }]      an element that is a text, an icon or the brand and leaves the slide,
//   cobertos: [{ texto, por }], cortados: [texto], vazios: [{ tipo: 'faixa' | 'espalhado', … }],
//   tipografia: [linha] }] } }`.
// (K8) the engine never outlives the station that started it, nor its browser the engine
import './orfao.mjs'
import { spawn } from 'node:child_process'
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import http from 'node:http'
import { stripTypeScriptTypes } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'

import {
  SLIDE_FONTES,
  slideFontesDeFora,
  slideTamanhoDaPeca
} from './slide_desenho.ts'
import { chromeArgs, findChrome } from './chrome.mjs'
import { facesDoCatalogo } from './faces_do_catalogo.mjs'

/** The longer side of a sheet (folha.py's rule: wider and the agent's client turns it into a 2 MB PNG). */
const FOLHA_LADO = 1400

const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
const fail = mensagem => {
  emit({ tipo: 'erro', erro: { codigo: 'E_RENDER_FALHOU', mensagem } })
  process.exit(1)
}
const AQUI = import.meta.dirname
const read = nome => readFileSync(path.join(AQUI, nome), 'utf8')
const PROBE = read('sonda.js')
const SPACE = read('espaco.js')
const TYPOGRAPHY = read('tipografia.js')
const SPEC = path.join(AQUI, 'slide_desenho.ts')
const ICONS = path.join(
  AQUI,
  '..',
  '..',
  'estilos',
  'video',
  'template',
  'src',
  'telas',
  'icones.json'
)
const FONTS_DIR = path.join(AQUI, '..', 'fonts')

const { values } = parseArgs({
  options: {
    projeto: { type: 'string' },
    peca: { type: 'string' },
    saida: { type: 'string' },
    slides: { type: 'string' },
    runtime: { type: 'string' },
    folha: { type: 'string' },
    chrome: { type: 'string' }
  },
  strict: true
})

if (!values.projeto || !values.peca)
  fail(
    'uso: slides_medir.mjs --projeto <dir> --peca <peca.json> [--saida <dir>] [--slides 1,3]'
  )

let dados

try {
  dados = JSON.parse(readFileSync(values.peca, 'utf8'))
} catch {
  fail('--peca precisa ser um arquivo JSON')
}

const peca = dados?.peca

if (peca?.tipo !== 'slides' || !Array.isArray(peca.slides))
  fail('--peca: a peça precisa ser de slides')

if (!peca.slides.length) fail('--peca: a peça não tem nenhum slide')

const size = slideTamanhoDaPeca(peca)

const catalogo = facesDoCatalogo(peca.slides)

if (!size) fail(`--peca: formato desconhecido: ${peca.formato}`)

const total = peca.slides.length
const quais = values.slides
  ? values.slides.split(',').map(Number)
  : Array.from({ length: total }, (_, i) => i + 1)

if (quais.some(n => !Number.isInteger(n) || n < 1 || n > total))
  fail(`--slides: números de 1 a ${total}, separados por vírgula`)

const project = realpathSync(values.projeto)

// (--runtime: the folder whose node_modules is the station's one install)
const chrome = findChrome(values.chrome || process.env.TIK_CHROME, [
  project,
  values.runtime
])

if (!chrome)
  fail(
    'não achei o Chrome para medir os slides (TIK_CHROME, ou o do Remotion em node_modules/.remotion)'
  )

/* ---------- the pictures: html.mjs --peca, as it is ---------- */

/** html.mjs's own outputs (`saidas`), or a refusal with its own sentence. */
const desenhar = () =>
  new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        '--disable-warning=ExperimentalWarning',
        path.join(AQUI, 'html.mjs'),
        '--projeto',
        values.projeto,
        '--peca',
        values.peca,
        '--saida',
        values.saida,
        '--chrome',
        chrome
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    let out = ''
    let err = ''
    let saidas = null
    let erro = null

    child.stdout.setEncoding('utf8')
    child.stdout.on('data', chunk => {
      out += chunk

      let end

      while ((end = out.indexOf('\n')) !== -1) {
        const raw = out.slice(0, end)

        out = out.slice(end + 1)

        try {
          const line = JSON.parse(raw)

          if (line.tipo === 'ok') saidas = line.resultado?.saidas ?? []
          else if (line.tipo === 'erro') erro = line.erro?.mensagem ?? ''
          // the pictures are the first half of this engine's work
          else if (line.tipo === 'andando')
            emit({ ...line, pct: Math.round((line.pct ?? 0) / 2) })
        } catch {}
      }
    })
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', chunk => (err = (err + chunk).slice(-2000)))
    child.on('error', reject)
    child.on('close', code =>
      saidas && code === 0
        ? resolve(saidas)
        : reject(new Error(erro || err.trim() || `html.mjs saiu com ${code}`))
    )
  })

/* ---------- the measures: the same drawing, read ---------- */

/** html.mjs's `--peca` page (same size, fonts, icons, brand), kept open to be read. */
const pagina = ({ largura, altura }) => `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>html,body{margin:0;padding:0;overflow:hidden}#slide{position:relative;overflow:hidden;width:${largura}px;height:${altura}px}</style>
<style id="folha"></style>
</head>
<body>
<div id="slide"></div>
<script>window.__slide = new Promise(resolve => (window.__slidePronto = resolve))</script>
<script type="module">
import { desenharSlide, slideCss, slideMarca, slideUnidade } from '/__slide_desenho__.js'
const problemas = []
try {
  const dados = await (await fetch('/__dados__.json')).json()
  const n = Number(new URLSearchParams(location.search).get('s') || 1)
  const slide = dados.peca.slides[n - 1]
  const urlDe = midia =>
    midia && midia.url
      ? '/' + midia.url.split('/').map(encodeURIComponent).join('/')
      : undefined
  document.getElementById('folha').textContent = slideCss(
    arquivo => '/__fontes__/' + arquivo
  )
  const no = document.getElementById('slide')
  no.style.setProperty('--u', slideUnidade(${largura})['--u'])
  for (const [nome, valor] of Object.entries(slideMarca(dados.marca && dados.marca.fonte)))
    no.style.setProperty(nome, valor)
  const marca = dados.marca || null
  desenharSlide(no, slide, dados.midias, urlDe, {
    icones: await (await fetch('/__icones__.json')).json(),
    marca: marca && {
      nome: marca.nome,
      cores: marca.cores,
      logo: marca.logo ? urlDe({ url: marca.logo }) : null
    },
    cores: dados.peca.cores,
    pontos: dados.peca.pontos,
    indice: n - 1,
    total: dados.peca.slides.length,
    faces: dados.faces
  })
  await Promise.all(
    [...document.fonts].map(fonte =>
      fonte.load().catch(() => problemas.push('a fonte ' + fonte.family + ' não carregou'))
    )
  )
  await document.fonts.ready
  await Promise.all(
    [...no.querySelectorAll('img')].map(imagem =>
      imagem.src
        ? imagem.decode().catch(() => problemas.push('uma imagem não carregou: ' + decodeURIComponent(new URL(imagem.src).pathname)))
        : problemas.push('uma imagem do slide não tem arquivo')
    )
  )
} catch (error) {
  problemas.push('o slide não foi desenhado: ' + (error && error.message))
}
window.__slidePronto({ problemas })
</script>
</body>
</html>`

/** Each element's box as the document says it: % of the slide, the corner of the box before any rotation. */
const CAIXAS = `(() => {
  const slide = document.getElementById('slide')
  const base = slide.getBoundingClientRect()
  const r2 = n => Math.round(n * 100) / 100
  const r4 = n => Math.round(n * 10000) / 10000
  const tela = document.createElement('canvas').getContext('2d')
  /**
   * The ink of a one-line text of ONE style, in units of its font size (em):
   * what a box of text does not say (the letters' own outline inside it).
   * \`cap\` = how tall a capital is; \`esquerda\` = from where the line starts
   * to the first letter's ink; \`largura\` = the ink's width; \`sobe\` / \`desce\` =
   * the ink above and below the baseline; \`base\` = the baseline under the
   * box's top; \`avanco\` = the line's whole width (the spacing after the last
   * letter included). Null = a text of parts, or a font that did not load.
   */
  const tintaDe = el => {
    if (el.children.length || !el.classList.contains('te-slide-texto')) return undefined
    const cs = getComputedStyle(el)
    const corpo = parseFloat(cs.fontSize)
    const dito = cs.textTransform === 'uppercase' ? el.textContent.toUpperCase() : el.textContent
    if (!corpo || !dito.trim()) return undefined
    // measured big: the font's own outline, whatever the size it is drawn at
    const N = 1000
    tela.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + N + 'px ' + cs.fontFamily
    if (!document.fonts.check(tela.font, dito)) return undefined
    tela.fontKerning = 'normal'
    tela.textBaseline = 'alphabetic'
    tela.textAlign = 'left'
    tela.letterSpacing = '0px'
    const H = tela.measureText('H')
    tela.letterSpacing = (cs.letterSpacing === 'normal' ? 0 : (parseFloat(cs.letterSpacing) / corpo) * N) + 'px'
    const m = tela.measureText(dito)
    // the baseline: a box of no size sits on it
    const sonda = document.createElement('span')
    sonda.className = el.className
    sonda.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:pre;width:auto;transform:none'
    for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textTransform'])
      sonda.style[k] = cs[k]
    sonda.textContent = 'Hg'
    const pe = document.createElement('span')
    pe.style.cssText = 'display:inline-block;width:0;height:0'
    sonda.appendChild(pe)
    slide.appendChild(sonda)
    const linha = pe.getBoundingClientRect().bottom - sonda.getBoundingClientRect().top
    sonda.remove()
    return {
      cap: r4(H.actualBoundingBoxAscent / N),
      esquerda: r4(-m.actualBoundingBoxLeft / N),
      largura: r4((m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / N),
      sobe: r4(m.actualBoundingBoxAscent / N),
      desce: r4(m.actualBoundingBoxDescent / N),
      base: r4(linha / corpo),
      avanco: r4(m.width / N)
    }
  }
  return [...slide.querySelectorAll('[data-slide-el]')].map(el => {
    // the layout box (a rotation turns the picture, not the place the document names)
    // (an element not turned is read from its painted box: offsets are whole pixels)
    const direto =
      el.offsetParent === slide && getComputedStyle(el).transform !== 'none'
    const rect = el.getBoundingClientRect()
    const left = direto ? el.offsetLeft : rect.left - base.left
    const top = direto ? el.offsetTop : rect.top - base.top
    const width = direto ? el.offsetWidth : rect.width
    const height = direto ? el.offsetHeight : rect.height
    // the lines a text broke into
    const alcance = document.createRange()
    alcance.selectNodeContents(el)
    const riscos = [...alcance.getClientRects()].filter(
      r => r.width > 0 && r.height > 0
    )
    // (parts of other sizes on the same line have other tops: a new line is
    // a box whose middle is under the foot of the line before)
    let linhasDoTexto = 0
    let peDaLinha = -Infinity
    for (const r of [...riscos].sort((a, b) => a.top + a.height / 2 - (b.top + b.height / 2))) {
      if (r.top + r.height / 2 > peDaLinha) {
        linhasDoTexto++
        peDaLinha = r.bottom
      } else peDaLinha = Math.max(peDaLinha, r.bottom)
    }
    const topos = { size: linhasDoTexto }
    // how wide the words themselves are (the box may be wider)
    const escrito = riscos.length
      ? Math.max(...riscos.map(r => r.right)) -
        Math.min(...riscos.map(r => r.left))
      : 0
    return {
      id: el.dataset.slideEl,
      x: r2((left / base.width) * 100),
      y: r2((top / base.height) * 100),
      largura: r2((width / base.width) * 100),
      altura: r2((height / base.height) * 100),
      linhas: topos.size,
      escrito: r2((escrito / base.width) * 100),
      // a one-line text: its INK, read from the font itself
      tinta: topos.size === 1 ? tintaDe(el) : undefined,
      // what is painted, turned or not, against the slide's edges (px)
      pintado: [rect.left - base.left, rect.top - base.top, rect.right - base.left, rect.bottom - base.top]
    }
  })
})()`

const TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.otf': 'font/otf'
}

const midias =
  dados.midias && typeof dados.midias === 'object' ? dados.midias : {}
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://x')
    const send = (type, body) => {
      res.writeHead(200, { 'content-type': type })
      res.end(body)
    }

    if (url.pathname === '/__medir__.html')
      return send('text/html; charset=utf-8', pagina(size))
    if (url.pathname === '/__folha__.html')
      return send('text/html; charset=utf-8', folha.html)
    // the sheet's tiles: the pictures html.mjs just drew
    if (url.pathname.startsWith('/__quadro__/')) {
      const quadro = folha.quadros[Number(url.pathname.slice(12))]

      if (!quadro) throw new Error('fora')

      return send('image/png', readFileSync(quadro))
    }
    if (url.pathname === '/__slide_desenho__.js')
      return send(
        'text/javascript',
        stripTypeScriptTypes(readFileSync(SPEC, 'utf8'))
      )
    if (url.pathname === '/__dados__.json')
      return send(
        'application/json',
        JSON.stringify({
          peca,
          midias,
          marca: dados.marca ?? null,
          faces: catalogo.faces
        })
      )
    if (url.pathname.startsWith('/__catalogo__/')) {
      const arquivo =
        catalogo.arquivos[Number(url.pathname.slice('/__catalogo__/'.length))]

      if (!arquivo) throw new Error('fora')

      return send('font/ttf', readFileSync(path.join(FONTS_DIR, arquivo)))
    }
    if (url.pathname === '/__icones__.json')
      return send(
        'application/json',
        existsSync(ICONS) ? readFileSync(ICONS) : '{}'
      )
    if (url.pathname.startsWith('/__fontes__/')) {
      const name = decodeURIComponent(url.pathname.slice('/__fontes__/'.length))
      const font = SLIDE_FONTES.find(item => item.arquivo === name)

      if (!font) throw new Error('fora')

      return send('font/ttf', readFileSync(path.join(FONTS_DIR, font.origem)))
    }

    // the project's own files only: a path that resolves outside it is 404
    const file = realpathSync(
      path.join(project, decodeURIComponent(url.pathname))
    )

    if (!file.startsWith(project + path.sep) || !statSync(file).isFile())
      throw new Error('fora')

    res.writeHead(200, {
      'content-type':
        TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
    })
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404)
    res.end()
  }
})

let browser = null
let profile = null
/** The sheet being composed: its page and the pictures it shows. */
const folha = { html: '', quadros: [], largura: 0, altura: 0 }

/**
 * One sheet of every slide drawn, side by side, each with its number, its id
 * and its file name, over a checkerboard where the slide is transparent.
 */
function montarFolha(saidas) {
  const n = saidas.length
  const colunas = Math.min(4, n)
  const filas = Math.ceil(n / colunas)
  const vao = 8
  const rotulo = 26
  const escala = Math.min(
    (FOLHA_LADO - (colunas - 1) * vao) / (colunas * size.largura),
    (FOLHA_LADO - (filas - 1) * vao - filas * rotulo) / (filas * size.altura),
    1
  )
  const l = Math.max(1, Math.round(size.largura * escala))
  const a = Math.max(1, Math.round(size.altura * escala))
  const esc = t =>
    String(t).replace(
      /[&<>"]/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
    )

  folha.quadros = saidas.map(s => s.arquivo)
  folha.largura = colunas * l + (colunas - 1) * vao
  folha.altura = filas * (a + rotulo) + (filas - 1) * vao
  folha.html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:#fff;overflow:hidden}
#g{display:grid;grid-template-columns:repeat(${colunas},${l}px);gap:${vao}px}
.q{width:${l}px}
.q i{display:block;width:${l}px;height:${a}px;background:repeating-conic-gradient(#d4d4d8 0% 25%,#f4f4f5 0% 50%) 0 0/20px 20px}
.q img{display:block;width:${l}px;height:${a}px}
.q b{display:block;height:${rotulo}px;font:600 15px/${rotulo}px system-ui,sans-serif;color:#111;white-space:nowrap;overflow:hidden}
</style></head><body><div id="g">${saidas
    .map((s, i) => {
      const slide = peca.slides[s.ordem - 1]

      return `<div class="q"><b>${s.ordem} · ${esc(slide.id)}${slide.nome ? ` · ${esc(slide.nome)}` : ''}</b><i><img src="/__quadro__/${i}"></i></div>`
    })
    .join('')}</div></body></html>`
}

process.on('exit', () => {
  browser?.kill('SIGKILL')

  try {
    if (profile) rmSync(profile, { recursive: true, force: true })
  } catch {}
})

async function medir() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))

  const base = `http://127.0.0.1:${server.address().port}/__medir__.html`

  profile = mkdtempSync(path.join(os.tmpdir(), 'tik-chrome-'))
  browser = spawn(
    chrome,
    // (chrome.mjs: the measure and the drawing open Chrome with the same options, or a line breaks elsewhere)
    chromeArgs({ profile }),
    // fd 3: commands to Chrome, fd 4: its answers and events (NUL-separated JSON)
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] }
  )

  let stderr = ''
  let seq = 0
  let inbox = ''
  let gone = null
  const waiting = new Map()
  const listeners = new Set()
  const quit = reason => {
    gone ??= new Error(`${reason}: ${stderr.trim()}`.slice(0, 2000))

    for (const call of waiting.values()) call.reject(gone)

    waiting.clear()
  }

  browser.stderr.setEncoding('utf8')
  browser.stderr.on('data', chunk => (stderr = (stderr + chunk).slice(-4000)))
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
  browser.on('error', error => quit(`o Chrome não abriu (${error.message})`))
  browser.on('exit', code => quit(`o Chrome saiu (${code})`))
  browser.stdio[3].on('error', () => quit('o Chrome fechou o canal'))

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      if (gone) return reject(gone)

      const id = ++seq

      waiting.set(id, { resolve, reject })
      browser.stdio[3].write(
        JSON.stringify({
          id,
          method,
          params,
          ...(sessionId && { sessionId })
        }) + '\0'
      )
    })
  const event = (method, sessionId) =>
    new Promise(resolve => {
      const listener = message => {
        if (message.method !== method || message.sessionId !== sessionId) return

        listeners.delete(listener)
        resolve(message.params)
      }

      listeners.add(listener)
    })
  const prazo = (promise, ms, what) =>
    Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(
          () =>
            reject(new Error(`o Chrome não mediu ${what} em ${ms / 1000} s`)),
          ms
        ).unref()
      )
    ])
  const valor = async (expression, sessionId) => {
    const lido = await send(
      'Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise: true },
      sessionId
    )

    if (lido.exceptionDetails)
      throw new Error(
        String(
          lido.exceptionDetails.exception?.description ??
            lido.exceptionDetails.text
        ).split('\n')[0]
      )

    return lido.result?.value
  }
  /**
   * The slide's vector drawings (a logo's symbol) drawn at 64 px of the
   * slide's larger side, and the share of that 64 × 64 square with ink (the
   * old kit's check: under 12 % the symbol is a dot in an avatar). Only the
   * `<svg>` drawings: the letters and the ground are not the symbol.
   */
  const TINTA_A_64 = `(async () => {
    const no = document.getElementById('slide')
    const base = no.getBoundingClientRect()
    const k = 64 / Math.max(base.width, base.height)
    const tela = document.createElement('canvas')
    tela.width = tela.height = 64
    const g = tela.getContext('2d')
    const desenhos = [...no.querySelectorAll('[data-slide-el] svg')].filter(
      svg => !svg.parentElement.closest('svg')
    )
    if (!desenhos.length) return null
    for (const svg of desenhos) {
      const r = svg.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const copia = svg.cloneNode(true)
      copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      copia.setAttribute('width', r.width)
      copia.setAttribute('height', r.height)
      copia.style.color = getComputedStyle(svg).color
      const img = new Image()
      img.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(copia))
      await img.decode()
      g.drawImage(
        img,
        (r.left - base.left) * k + (64 - base.width * k) / 2,
        (r.top - base.top) * k + (64 - base.height * k) / 2,
        r.width * k,
        r.height * k
      )
    }
    const px = g.getImageData(0, 0, 64, 64).data
    let tinta = 0
    for (let i = 3; i < px.length; i += 4) if (px[i] > 128) tinta++
    return tinta / (64 * 64)
  })()`
  /**
   * (H1) A mascot's pose: where the DRAWING is inside its picture (the box
   * of what is not transparent, 0 to 1 of the picture's sides). A pose the
   * image tool handed with a wide transparent margin is small in its card:
   * the kit's sheet places each pose by this box.
   */
  const RECORTES = `(async () => {
    const saida = {}
    for (const img of document.querySelectorAll('#slide [data-slide-el] > img')) {
      if (!img.naturalWidth || !img.naturalHeight) continue
      const k = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight))
      const tela = document.createElement('canvas')
      tela.width = Math.max(1, Math.round(img.naturalWidth * k))
      tela.height = Math.max(1, Math.round(img.naturalHeight * k))
      const g = tela.getContext('2d')
      g.drawImage(img, 0, 0, tela.width, tela.height)
      const px = g.getImageData(0, 0, tela.width, tela.height).data
      let x0 = tela.width, y0 = tela.height, x1 = -1, y1 = -1
      for (let y = 0; y < tela.height; y++)
        for (let x = 0; x < tela.width; x++)
          if (px[(y * tela.width + x) * 4 + 3] > 16) {
            if (x < x0) x0 = x
            if (x > x1) x1 = x
            if (y < y0) y0 = y
            if (y > y1) y1 = y
          }
      if (x1 < 0) continue
      const r4 = n => Math.round(n * 10000) / 10000
      saida[img.parentElement.dataset.slideEl] = [
        r4(x0 / tela.width),
        r4(y0 / tela.height),
        r4((x1 + 1) / tela.width),
        r4((y1 + 1) / tela.height)
      ]
    }
    return saida
  })()`
  /**
   * (2026-11-23, the covers) A picture in FRONT of a text: how much of the
   * text's written width the picture's own drawing covers (its alpha, never
   * its box: a person's cut-out is a head over wide shoulders). Per text,
   * the columns of its lines where the picture is solid over half the
   * line's height, as a share of the columns (0 to 1), and the picture's id.
   * The page's probe never sees it (a picture has no words: it reads as the
   * text covering itself). Rotation is not undone: the boxes are the page's.
   */
  const ATRAS = `(async () => {
    const saida = {}
    const els = [...document.querySelectorAll('#slide [data-slide-el]')]
    const alfa = new Map()
    const solido = img => {
      if (alfa.has(img)) return alfa.get(img)
      let lido = null
      try {
        const k = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight))
        const tela = document.createElement('canvas')
        tela.width = Math.max(1, Math.round(img.naturalWidth * k))
        tela.height = Math.max(1, Math.round(img.naturalHeight * k))
        const g = tela.getContext('2d')
        g.drawImage(img, 0, 0, tela.width, tela.height)
        lido = { px: g.getImageData(0, 0, tela.width, tela.height).data, w: tela.width, h: tela.height }
      } catch {}
      alfa.set(img, lido)
      return lido
    }
    for (const [i, el] of els.entries()) {
      if (el.querySelector('img, svg')) continue
      const faixa = document.createRange()
      faixa.selectNodeContents(el)
      const linhas = [...faixa.getClientRects()].filter(l => l.width >= 8 && l.height >= 8)
      if (!linhas.length) continue
      for (const depois of els.slice(i + 1)) {
        const img = depois.querySelector(':scope > img')
        if (!img || !img.naturalWidth || !img.naturalHeight) continue
        const r = img.getBoundingClientRect()
        const a = solido(img)
        if (!a || r.width < 1 || r.height < 1) continue
        let colunas = 0, cobertas = 0
        for (const l of linhas) {
          const n = Math.max(8, Math.round(l.width / 12))
          for (let c = 0; c < n; c++) {
            const x = l.left + (l.width * (c + 0.5)) / n
            let dentro = 0
            for (let k = 0; k < 8; k++) {
              const y = l.top + (l.height * (k + 0.5)) / 8
              const u = (x - r.left) / r.width, v = (y - r.top) / r.height
              if (u < 0 || v < 0 || u >= 1 || v >= 1) continue
              if (a.px[(Math.floor(v * a.h) * a.w + Math.floor(u * a.w)) * 4 + 3] > 128) dentro++
            }
            colunas++
            if (dentro >= 4) cobertas++
          }
        }
        const coberto = colunas ? cobertas / colunas : 0
        if (coberto > (saida[el.dataset.slideEl]?.coberto ?? 0))
          saida[el.dataset.slideEl] = { por: depois.dataset.slideEl, coberto: Math.round(coberto * 1000) / 1000 }
      }
    }
    return saida
  })()`
  const medidos = []

  for (const [i, n] of quais.entries()) {
    const slide = peca.slides[n - 1]
    const um = await prazo(
      (async () => {
        const { targetId } = await send('Target.createTarget', {
          url: 'about:blank'
        })
        const { sessionId } = await send('Target.attachToTarget', {
          targetId,
          flatten: true
        })

        try {
          await send('Page.enable', {}, sessionId)
          await send(
            'Emulation.setDeviceMetricsOverride',
            {
              width: size.largura,
              height: size.altura,
              deviceScaleFactor: 1,
              mobile: false
            },
            sessionId
          )

          const loaded = event('Page.loadEventFired', sessionId)

          await send('Page.navigate', { url: `${base}?s=${n}` }, sessionId)
          await loaded

          const said = JSON.parse(
            (await valor(
              'Promise.resolve(window.__slide).then(said => JSON.stringify(said ?? null))',
              sessionId
            )) ?? 'null'
          )

          if (!said) throw new Error('o slide não terminou de carregar')
          if (said.problemas.length) throw new Error(said.problemas.join('; '))

          const caixas = await valor(CAIXAS, sessionId)
          // a probe that throws is that slide not measured, never a pass
          const sonda = await valor(
            `${PROBE}(${size.largura}, ${size.altura})`,
            sessionId
          ).catch(() => null)
          const espaco = await valor(
            `${SPACE}(${size.largura}, ${size.altura})`,
            sessionId
          ).catch(() => null)
          const tipografia = await valor(TYPOGRAPHY, sessionId).catch(
            () => null
          )

          // a logo's drawing at the size of an avatar: how much of the square has ink
          const tinta64 =
            peca.papel === 'logo'
              ? await valor(TINTA_A_64, sessionId).catch(() => null)
              : null

          // a mascot's pose: the box of the drawing inside its picture
          const recortes =
            peca.papel === 'mascote'
              ? await valor(RECORTES, sessionId).catch(() => null)
              : null

          // a picture in front of a text: the share of the text its drawing covers
          const atras = await valor(ATRAS, sessionId).catch(() => null)

          return { caixas, sonda, espaco, tipografia, tinta64, recortes, atras }
        } finally {
          await send('Target.closeTarget', { targetId }).catch(() => {})
        }
      })(),
      60_000,
      `o slide ${n}`
    )
    const tipoDe = Object.fromEntries(
      (slide.elementos ?? []).map(e => [e.id, e.tipo])
    )
    const apagados = new Set(
      (slide.elementos ?? [])
        .filter(e => (e.opacidade ?? 100) < 30)
        .map(e => e.id)
    )
    const fora = []
    // a picture that leaves the slide: on purpose in a post (CA15), a pose
    // with its feet cut in a mascot's kit (`projeto conferir` decides)
    const imagensFora = []

    for (const caixa of um.caixas) {
      const tipo = tipoDe[caixa.id]
      const [l, t, r, b] = caixa.pintado

      if (tipo === 'imagem') {
        const cortes = {
          esquerda: -l,
          cima: -t,
          direita: r - size.largura,
          baixo: b - size.altura
        }
        const lados = Object.keys(cortes).filter(lado => cortes[lado] > 1)

        if (lados.length)
          imagensFora.push({
            id: caixa.id,
            lados,
            // how much of it is outside, in px of the picture
            px: Math.round(Math.max(...lados.map(lado => cortes[lado])))
          })
      }

      // a picture or a shape may bleed off the slide on purpose (CA15); what is read may not
      const lados = [
        l < -1 ? 'esquerda' : null,
        t < -1 ? 'cima' : null,
        r > size.largura + 1 ? 'direita' : null,
        b > size.altura + 1 ? 'baixo' : null
      ].filter(Boolean)

      // (2026-12-21) nor is a word so faded that nobody reads it (the giant one behind a title): the rule of
      // espaco.js, which does not count it as something of the slide either
      if (
        lados.length &&
        (tipo === 'texto' || tipo === 'icone' || tipo === 'marca') &&
        !apagados.has(caixa.id)
      )
        fora.push({ id: caixa.id, tipo, lados })
    }

    medidos.push({
      id: slide.id,
      ordem: n,
      medido:
        Array.isArray(um.sonda?.itens) &&
        Array.isArray(um.sonda?.cortados) &&
        !!um.espaco &&
        Array.isArray(um.tipografia),
      caixas: um.caixas.map(
        ({ pintado: _pintado, linhas, escrito, tinta, ...caixa }) => ({
          ...caixa,
          tipo: tipoDe[caixa.id] ?? null,
          ...(um.recortes?.[caixa.id]
            ? { recorte: um.recortes[caixa.id] }
            : {}),
          ...(tipoDe[caixa.id] === 'texto'
            ? { linhas, escrito, ...(tinta ? { tinta } : {}) }
            : // (H1) the brand's name and its logo: how wide what is drawn is
              tipoDe[caixa.id] === 'marca'
              ? { escrito }
              : {})
        })
      ),
      fora,
      imagensFora,
      // a text "covered" by its own words is a copy of itself (html.mjs's rule)
      cobertos: (um.sonda?.itens ?? []).filter(item => item.texto !== item.por),
      cortados: um.sonda?.cortados ?? [],
      atras: Object.entries(um.atras ?? {})
        .filter(([, lido]) => lido.coberto > 0)
        .map(([id, lido]) => ({ id, por: lido.por, coberto: lido.coberto })),
      vazios: [
        ...(um.espaco?.faixas ?? []).map(f => ({ tipo: 'faixa', ...f })),
        ...(um.espaco?.espalhados ?? []).map(e => ({ tipo: 'espalhado', ...e }))
      ],
      tipografia: um.tipografia ?? [],
      ...(typeof um.tinta64 === 'number' ? { tinta64: um.tinta64 } : {})
    })
    emit({
      tipo: 'andando',
      pct: Math.round(
        (values.saida ? 50 : 0) +
          ((i + 1) / quais.length) * (values.saida ? 50 : 100)
      ),
      detalhe: `${i + 1} de ${quais.length} slides medidos`
    })
  }

  // the sheet: the pictures already drawn, composed and shot by the same browser
  if (values.folha && folha.html) {
    const { targetId } = await send('Target.createTarget', {
      url: 'about:blank'
    })
    const { sessionId } = await send('Target.attachToTarget', {
      targetId,
      flatten: true
    })

    await send('Page.enable', {}, sessionId)
    await send(
      'Emulation.setDeviceMetricsOverride',
      {
        width: folha.largura,
        height: folha.altura,
        deviceScaleFactor: 1,
        mobile: false
      },
      sessionId
    )

    const loaded = event('Page.loadEventFired', sessionId)

    await send(
      'Page.navigate',
      { url: base.replace('__medir__', '__folha__') },
      sessionId
    )
    await prazo(loaded, 30_000, 'a folha')
    await valor(
      'Promise.all([...document.images].map(i => i.decode().catch(() => {}))).then(() => 1)',
      sessionId
    )

    const { data } = await send(
      'Page.captureScreenshot',
      { format: 'jpeg', quality: 84, fromSurface: true },
      sessionId
    )

    mkdirSync(path.dirname(path.resolve(values.folha)), { recursive: true })
    writeFileSync(values.folha, Buffer.from(data, 'base64'))
    await send('Target.closeTarget', { targetId }).catch(() => {})
  }

  const exited = new Promise(resolve => browser.once('exit', resolve))

  send('Browser.close').catch(() => {})
  await Promise.race([
    exited,
    new Promise(resolve => setTimeout(resolve, 5000).unref())
  ])

  return medidos
}

try {
  if (values.folha && !values.saida)
    throw new Error('--folha pede --saida (a folha é feita dos quadros)')

  const saidas = values.saida ? await desenhar() : []

  if (values.folha && saidas.length > 1) montarFolha(saidas)

  const slides = await medir()

  for (const slide of slides) {
    const saida = saidas.find(s => s.ordem === slide.ordem)

    if (saida) slide.arquivo = saida.arquivo
  }

  emit({
    tipo: 'ok',
    resultado: {
      tamanho: size,
      saidas,
      slides,
      ...(values.folha && folha.html
        ? { folha: path.resolve(values.folha) }
        : {})
    }
  })
  process.exitCode = 0
} catch (error) {
  emit({
    tipo: 'erro',
    erro: {
      codigo: 'E_RENDER_FALHOU',
      mensagem: String(error?.message ?? error).slice(0, 2000)
    }
  })
  process.exitCode = 1
} finally {
  server.close()
  browser?.kill('SIGKILL')
}
