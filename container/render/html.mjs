// The html render engine: a piece of slides of an order's project (or a list of SVGs) → PNGs, shot by
// the image's Chrome (Remotion's chrome-headless-shell, the same binary the videos render with). Run by
// the station ("Baixar": src/runner/baixar_motor.ts), never by the agent.
//
// (I1, 2026-11-12: the page modes of the styles' own templates, `--pagina <x.html> --formatos a,b
// [--slides] [--rascunho]` with the page's `?check=1`, left with those templates. Two modes stay.)
//
// The project is served on 127.0.0.1 (a random port, this process only); nothing outside the project
// is served. Chrome is driven over the DevTools protocol on a pipe (as Remotion drives it), never by its
// one-shot `--dump-dom` / `--screenshot`: in the order image on Linux (Chromium 149's headless shell)
// that mode never returns, even on about:blank (2026-10-27, the first real order). Each shot is a
// fresh tab: the size's viewport and 8 s of virtual time that waits for every pending fetch.
//
// stdout: NDJSON lines as the gateway protocol (`andando`, then `ok` with the files or `erro`).
//
//   node html.mjs --projeto <dir> --peca peca.json --saida <dir> [--so <n>] [--opaco] [--vetor]
//
// --peca (the editor's "Baixar" of an image piece, 2026-11-10: src/runner/baixar_motor.ts): a
// `PecaSlides` of an order's project drawn from its JSON, one PNG per slide in order
// (<saida>/01.png …) at the format's real size (SLIDE_TAMANHOS). `peca.json` = `{ peca, midias }`,
// each media's `url` a path inside <dir>. The drawing is NOT this engine's: the page runs
// `slide_desenho.ts` (a byte copy of the API's `resources/contracts/slide_desenho.ts`, the same code
// the editor's stage runs) with its types stripped, and the fonts are the files of container/fonts
// that file names (the editor serves the same bytes). No layout or typography check here: what a
// person drew by hand is never refused for how it looks. A font or an image that does not load is.
// Since 2026-11-11 (ARQUITETURA_UNICA WP5-E): the size may be the piece's own (`formato: 'livre'`); a
// slide whose ground does not cover it (`fundo: 'transparente'`) comes out with ALPHA (0 where nothing
// is drawn), unless `--opaco` (a JPG: Chrome's white page stays); a family of the station's catalogue
// (`container/fonts/catalogo.json`) is drawn in its own files (`contexto.faces`); `--so <n>` draws one
// slide; `--vetor` writes, beside each `NN.png`, `NN.plano.json`: the slide read from its own page
// (`planoDoSlide`), which `vetor.py` turns into an SVG with every text as outlines.
//
//   node html.mjs --projeto <dir> --rasterizar '[{"svg":"kit/icone.svg","png":"icone.png","largura":1024,"altura":1024}]' --saida <dir>
//
// --rasterizar (pedido único, a kit style's final render: src/gateway/kit.ts): each SVG of the
// project drawn at exactly that size into <saida>/<png> with a TRANSPARENT ground (the page and
// Chrome's default white both cleared), the way a logo goes into a video or over a photo.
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

const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
const fail = mensagem => {
  emit({ tipo: 'erro', erro: { codigo: 'E_RENDER_FALHOU', mensagem } })
  process.exit(1)
}

const { values } = parseArgs({
  options: {
    projeto: { type: 'string' },
    saida: { type: 'string' },
    chrome: { type: 'string' },
    rasterizar: { type: 'string' },
    peca: { type: 'string' },
    // --peca: never a transparent ground (a JPG has no alpha: white, as the editor's page)
    opaco: { type: 'boolean' },
    // --peca: beside each PNG, what `vetor.py` needs to write the slide as an SVG
    vetor: { type: 'boolean' },
    // --peca: only this slide (1 = the first), written with its own number
    so: { type: 'string' }
  },
  strict: true
})
const RASTER_PAGE = '__rasterizar__.html'
const PIECE_PAGE = '__peca__.html'
const PIECE_SPEC = path.join(import.meta.dirname, 'slide_desenho.ts')
const PIECE_ICONS = path.join(
  import.meta.dirname,
  '..',
  '..',
  'estilos',
  'video',
  'template',
  'src',
  'telas',
  'icones.json'
)
const FONTS_DIR = path.join(import.meta.dirname, '..', 'fonts')
let rasters = null
// --peca: `{ peca, midias, size }` of the slides piece to draw
let piece = null
if (values.peca !== undefined) {
  if (!values.projeto || !values.saida)
    fail('uso: html.mjs --projeto <dir> --peca <peca.json> --saida <dir>')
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
  // the format's size, or the piece's own (`livre`)
  const size = slideTamanhoDaPeca(peca)
  if (!size)
    fail(
      `--peca: formato desconhecido${peca.formato === 'livre' ? ' (livre sem tamanho)' : ''}: ${peca.formato}`
    )
  const midias =
    dados.midias && typeof dados.midias === 'object' ? dados.midias : {}
  for (const [id, midia] of Object.entries(midias)) {
    const url = midia?.url
    if (
      typeof url !== 'string' ||
      !url ||
      path.isAbsolute(url) ||
      /^[a-z][a-z0-9+.-]*:/i.test(url) ||
      url.split('/').includes('..')
    )
      fail(`--peca: a mídia ${id} precisa de um caminho dentro do projeto`)
  }
  // the account's brand as a slide draws it (2026-11-11): the font of a
  // text "da marca", the colours `marca` / `marca2` name, the name and the
  // logo of a `marca` element. The logo is a file inside the project, like
  // a media.
  const dentro = url =>
    typeof url === 'string' &&
    url &&
    !path.isAbsolute(url) &&
    !/^[a-z][a-z0-9+.-]*:/i.test(url) &&
    !url.split('/').includes('..')
  const m = dados.marca && typeof dados.marca === 'object' ? dados.marca : null
  const marca = m
    ? {
        ...(typeof m.fonte === 'string' ? { fonte: m.fonte } : {}),
        ...(typeof m.nome === 'string' ? { nome: m.nome } : {}),
        ...(Array.isArray(m.cores)
          ? { cores: m.cores.filter(cor => typeof cor === 'string') }
          : {}),
        ...(dentro(m.logo) ? { logo: m.logo } : {})
      }
    : null
  piece = { peca, midias, size, marca, ...facesDoCatalogo(peca.slides) }
} else if (values.rasterizar !== undefined) {
  if (!values.projeto || !values.saida)
    fail('uso: html.mjs --projeto <dir> --rasterizar <json> --saida <dir>')
  try {
    rasters = JSON.parse(values.rasterizar)
  } catch {
    fail('--rasterizar precisa ser uma lista JSON')
  }
  const name = /^[a-z0-9][a-z0-9-]{0,60}\.png$/
  if (
    !Array.isArray(rasters) ||
    !rasters.length ||
    rasters.some(
      item =>
        typeof item?.svg !== 'string' ||
        !item.svg.endsWith('.svg') ||
        item.svg.split('/').includes('..') ||
        path.isAbsolute(item.svg) ||
        !name.test(String(item?.png)) ||
        !(
          Number.isInteger(item.largura) &&
          item.largura > 0 &&
          item.largura <= 4096
        ) ||
        !(
          Number.isInteger(item.altura) &&
          item.altura > 0 &&
          item.altura <= 4096
        )
    )
  )
    fail('--rasterizar: cada item é {svg, png, largura, altura} (até 4096 px)')
} else {
  // (I1, 2026-11-12) the page modes (`--pagina`, `--formatos`, `--slides`,
  // `--rascunho`, the page's `?check=1`) left with the styles' own
  // templates: nothing ran them any more
  fail(
    'uso: html.mjs --projeto <dir> --peca <peca.json> --saida <dir> [--so <n>] [--opaco] [--vetor]   |   --rasterizar \'[{"svg","png","largura","altura"}]\' --saida <dir>'
  )
}
const project = realpathSync(values.projeto)
const pagina = piece ? PIECE_PAGE : RASTER_PAGE

/**
 * --peca --vetor, run INSIDE the slide's page after its PNG is shot: what
 * `vetor.py` needs to write the slide as an SVG. Nothing is laid out here:
 * every number is read from the DOM `slide_desenho.ts` drew (each letter's
 * place, each box), so the SVG is the same picture. `modo`:
 * - `rasters`: what cannot be a vector (a picture, a ground that is a
 *   picture or a CSS gradient) with the rectangle to shoot;
 * - `so` + `alvo`: only that thing shows (-1: only the ground); `tudo`: back;
 * - `plano`: the slide's turned boxes straightened, then everything measured.
 */
function planoDoSlide(modo, alvo) {
  const no = document.getElementById('slide')
  const { slide, slideCor } = window.__slideDados
  const W = no.clientWidth
  const H = no.clientHeight
  const u = W / 1080
  const caixas = [...no.children].filter(
    filho => filho.dataset.slideEl !== undefined || filho.dataset.slidePontos
  )
  const dado = caixa =>
    slide.elementos.find(elemento => elemento.id === caixa.dataset.slideEl)
  const base = no.getBoundingClientRect()
  const ret = r => ({
    x: r.left - base.left,
    y: r.top - base.top,
    w: r.width,
    h: r.height
  })
  const ehRaster = caixa => !!caixa.querySelector(':scope > img')
  const fundo = getComputedStyle(no)
  const fundoRaster = fundo.backgroundImage !== 'none'

  if (modo === 'rasters') {
    const lista = fundoRaster
      ? [{ alvo: -1, clip: { x: 0, y: 0, w: W, h: H } }]
      : []
    caixas.forEach((caixa, i) => {
      if (!ehRaster(caixa)) return
      const e = dado(caixa) || {}
      // what the picture paints outside its box: its outline, its shadow
      // (the outline is eight shadows in a chain, as thick as asked all around)
      const m =
        2 +
        u *
          ((e.contorno ? e.contorno.largura * 1.1 : 0) +
            (e.sombra
              ? Math.max(Math.abs(e.sombra.x), Math.abs(e.sombra.y)) +
                2 * e.sombra.borrao
              : 0))
      const r = ret(caixa.getBoundingClientRect())
      const x = Math.max(0, Math.floor(r.x - m))
      const y = Math.max(0, Math.floor(r.y - m))
      const x1 = Math.min(W, Math.ceil(r.x + r.w + m))
      const y1 = Math.min(H, Math.ceil(r.y + r.h + m))
      if (x1 > x && y1 > y)
        lista.push({ alvo: i, clip: { x, y, w: x1 - x, h: y1 - y } })
    })
    return lista
  }

  if (modo === 'so') {
    caixas.forEach((caixa, i) => {
      caixa.style.visibility = i === alvo ? '' : 'hidden'
    })
    if (alvo !== -1) {
      no.dataset.fundoDeAntes = no.style.background
      no.style.background = 'none'
    }
    return true
  }

  if (modo === 'tudo') {
    for (const caixa of caixas) caixa.style.visibility = ''
    if (no.dataset.fundoDeAntes !== undefined) {
      no.style.background = no.dataset.fundoDeAntes
      delete no.dataset.fundoDeAntes
    }
    return true
  }

  const problemas = []
  const cor = valor => {
    // computed colours are `rgb(r, g, b)` / `rgba(r, g, b, a)`
    const m = /^rgba?[(]([^)]+)[)]$/.exec(valor || '')
    if (!m) return null
    const [r, g, b, a] = m[1].split(/[,/ ]+/).map(Number)
    if (a === 0) return null
    return { r, g, b, a: a === undefined || Number.isNaN(a) ? 1 : a }
  }
  const px = valor => parseFloat(valor) || 0

  /** A colour of the contract (`marca`, `cor:<nome>`, CSS) as the page computes it. */
  const corLida = valor => {
    const sonda = document.createElement('i')
    sonda.style.color = slideCor(valor, window.__slideDados.contexto, slide)
    no.appendChild(sonda)
    const lida = cor(getComputedStyle(sonda).color)
    sonda.remove()
    return lida
  }
  /** A gradient of the contract as `vetor.py` paints it (its stops read by the page). */
  const gradienteLido = g => ({
    gradiente: g.tipo === 'radial' ? 'radial' : 'linear',
    angulo: g.angulo === undefined ? 180 : g.angulo,
    paradas: (g.paradas || []).map(parada => ({
      cor: corLida(parada.cor) || { r: 0, g: 0, b: 0, a: 0 },
      em: parada.em
    }))
  })
  /** (114) A gradient of a text's (or a part's) letters, when it is drawn: never with a ground. */
  const degradeDe = coisa =>
    coisa &&
    !coisa.fundo &&
    coisa.degrade &&
    typeof coisa.degrade === 'object' &&
    Array.isArray(coisa.degrade.paradas) &&
    coisa.degrade.paradas.length
      ? coisa.degrade
      : null

  /** The face that drew a text: the first family of its list with a loaded face. */
  const carregadas = new Map()
  for (const face of document.fonts) {
    if (face.status !== 'loaded') continue
    const familia = face.family.replace(/^["']|["']$/g, '')
    if (!carregadas.has(familia)) carregadas.set(familia, [])
    carregadas.get(familia).push(face)
  }
  const familiaDe = lista => {
    for (const nome of lista.split(',')) {
      const limpo = nome.trim().replace(/^["']|["']$/g, '')
      if (carregadas.has(limpo)) return limpo
    }
    return null
  }

  /** Where the baseline of a text of this style is, below the top of its letters' box. */
  const subidas = new Map()
  const subidaDe = (dono, estilo) => {
    const chave = [
      estilo.fontFamily,
      estilo.fontSize,
      estilo.fontWeight,
      estilo.fontStyle
    ].join('|')
    if (subidas.has(chave)) return subidas.get(chave)
    const sonda = document.createElement('span')
    sonda.className = 'te-slide-texto'
    sonda.style.cssText =
      'position:absolute;left:0;top:0;visibility:hidden;white-space:pre;letter-spacing:0;line-height:normal'
    sonda.style.fontFamily = estilo.fontFamily
    sonda.style.fontSize = estilo.fontSize
    sonda.style.fontWeight = estilo.fontWeight
    sonda.style.fontStyle = estilo.fontStyle
    sonda.textContent = 'Hg'
    const pe = document.createElement('span')
    pe.style.cssText = 'display:inline-block;width:0;height:0'
    sonda.appendChild(pe)
    no.appendChild(sonda)
    const faixa = document.createRange()
    faixa.selectNodeContents(sonda.firstChild)
    const subida =
      pe.getBoundingClientRect().bottom - faixa.getClientRects()[0].top
    sonda.remove()
    subidas.set(chave, subida)
    return subida
  }

  /** A painted box: its ground, its border, its corners, its shadow. */
  const caixaPintada = (el, r, pintura) => {
    const cs = getComputedStyle(el)
    const fill = pintura || cor(cs.backgroundColor)
    const borda = px(cs.borderTopWidth)
    const traco =
      borda > 0 && cs.borderTopStyle !== 'none' ? cor(cs.borderTopColor) : null
    const sombra =
      /^(rgba?[(][^)]+[)]) (-?[0-9.]+)px (-?[0-9.]+)px ([0-9.]+)px(?: (-?[0-9.]+)px)?/.exec(
        cs.boxShadow
      )
    if (!fill && !traco && !sombra) return null
    const raio = cs.borderTopLeftRadius
    const rx = raio.includes('%')
      ? (parseFloat(raio) / 100) * r.w
      : Math.min(px(raio), r.w / 2, r.h / 2)
    const ry = raio.includes('%')
      ? (parseFloat(raio) / 100) * r.h
      : Math.min(px(raio), r.w / 2, r.h / 2)
    return {
      tipo: 'caixa',
      ...r,
      rx,
      ry,
      fill,
      ...(traco ? { borda: { cor: traco, largura: borda } } : {}),
      ...(sombra
        ? {
            sombra: {
              cor: cor(sombra[1]),
              x: Number(sombra[2]),
              y: Number(sombra[3]),
              borrao: Number(sombra[4]),
              // (a box's shadow grown, or shrunk, before its blur)
              espalhar: Number(sombra[5] || 0)
            }
          }
        : {})
    }
  }

  /** The letters of a text box, each where the page put it. */
  const letras = (caixa, e) => {
    const runs = []
    const anda = document.createTreeWalker(caixa, NodeFilter.SHOW_TEXT)
    const faixa = document.createRange()
    // (114) the text's letters a gradient: laid on the whole text box
    const doTexto = degradeDe(e)
    const pinturaDoTexto = doTexto
      ? {
          ...gradienteLido(doTexto),
          caixa: ret(caixa.getBoundingClientRect())
        }
      : null
    for (let texto = anda.nextNode(); texto; texto = anda.nextNode()) {
      const dono = texto.parentElement
      const cs = getComputedStyle(dono)
      const familia = familiaDe(cs.fontFamily)
      if (!familia) {
        problemas.push(
          'um texto está numa fonte que não tem arquivo aqui: ' + cs.fontFamily
        )
        continue
      }
      const subida = subidaDe(dono, cs)
      const run = {
        familia,
        peso: Number(cs.fontWeight) || 400,
        italico: cs.fontStyle === 'italic',
        tamanho: px(cs.fontSize),
        cor: cor(cs.color),
        glifos: []
      }
      const maiuscula = cs.textTransform === 'uppercase'
      const dados = texto.data
      for (let i = 0; i < dados.length; ) {
        const ponto = dados.codePointAt(i)
        const n = ponto > 0xffff ? 2 : 1
        const letra = String.fromCodePoint(ponto)
        faixa.setStart(texto, i)
        faixa.setEnd(texto, i + n)
        i += n
        if (/\s/.test(letra)) continue
        const r = faixa.getClientRects()[0]
        if (!r || !r.width) continue
        run.glifos.push({
          c: maiuscula ? letra.toUpperCase() : letra,
          x: r.left - base.left,
          y: r.top - base.top + subida,
          l: r.width
        })
      }
      if (!run.glifos.length) continue
      // (114) a part whose letters are a gradient: each of its lines its own box
      // (`box-decoration-break: clone`), so the run is cut by line
      const daParte = dono.closest('[data-slide-parte]')
      const parte =
        daParte && e && Array.isArray(e.partes)
          ? e.partes[Number(daParte.dataset.slideParte)]
          : null
      const degradeDaParte = degradeDe(parte)
      if (degradeDaParte) {
        const pintura = gradienteLido(degradeDaParte)
        const linhas = [...daParte.getClientRects()].map(ret)
        const porLinha = new Map()
        for (const glifo of run.glifos) {
          // the line whose box holds the letter's baseline (else the nearest)
          let melhor = 0
          let distancia = Infinity
          linhas.forEach((linha, i) => {
            const d =
              glifo.y < linha.y
                ? linha.y - glifo.y
                : glifo.y > linha.y + linha.h
                  ? glifo.y - linha.y - linha.h
                  : 0
            if (d < distancia) {
              distancia = d
              melhor = i
            }
          })
          if (!porLinha.has(melhor)) porLinha.set(melhor, [])
          porLinha.get(melhor).push(glifo)
        }
        for (const [i, glifos] of porLinha)
          runs.push({
            ...run,
            cor: null,
            pintura: { ...pintura, caixa: linhas[i] },
            glifos
          })
        continue
      }
      if (run.cor) {
        runs.push(run)
        continue
      }
      // letters with no colour of their own over a text whose letters are a gradient
      if (pinturaDoTexto) {
        runs.push({ ...run, pintura: pinturaDoTexto })
        continue
      }
      // letters the page paints with a background we did not read: never left out quietly
      if (cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text')
        problemas.push(
          'um texto em degradê não pôde ser lido para o SVG: ' +
            (e ? e.id : '?')
        )
    }
    return runs
  }

  // straight boxes: a turned box is measured as it was laid out, and turned in the SVG
  const giros = caixas.map(caixa => {
    const giro = caixa.style.transform
    if (/rotate/.test(giro)) caixa.style.transform = 'none'
    return giro
  })
  const itens = []
  caixas.forEach((caixa, i) => {
    const e = dado(caixa)
    const r = ret(caixa.getBoundingClientRect())
    const cs = getComputedStyle(caixa)
    const grupo = {
      // the element's own id: the layer's name in the SVG
      id: e ? e.id : caixa.dataset.slidePontos ? 'pontos' : undefined,
      rotacao: e && e.rotacao ? e.rotacao : 0,
      cx: r.x + r.w / 2,
      cy: r.y + r.h / 2,
      opacidade: Number(cs.opacity),
      itens: []
    }
    if (caixa.dataset.slidePontos) {
      // the page dots: the row is moved by a transform of its own, kept
      for (const ponto of caixa.children) {
        const feito = caixaPintada(ponto, ret(ponto.getBoundingClientRect()))
        if (feito)
          grupo.itens.push({
            ...feito,
            opacidade: Number(getComputedStyle(ponto).opacity)
          })
      }
    } else if (ehRaster(caixa)) {
      grupo.raster = i
      grupo.rotacao = 0
      grupo.opacidade = 1
    } else if (!e) {
      return
    } else if (e.tipo === 'forma') {
      let pintura = null
      if (e.fundo && typeof e.fundo === 'object' && e.forma !== 'linha') {
        pintura = {
          gradiente: e.fundo.tipo === 'radial' ? 'radial' : 'linear',
          angulo: e.fundo.angulo === undefined ? 180 : e.fundo.angulo,
          paradas: (e.fundo.paradas || []).map(parada => ({
            cor: corLida(parada.cor) || { r: 0, g: 0, b: 0, a: 0 },
            em: parada.em
          }))
        }
      }
      const feito = caixaPintada(caixa, r, pintura)
      if (feito) grupo.itens.push(feito)
    } else if (e.tipo === 'icone' || e.tipo === 'vetor') {
      const svg = caixa.querySelector(':scope > svg')
      if (svg) {
        const s = ret(svg.getBoundingClientRect())
        grupo.itens.push({
          tipo: 'svg',
          ...s,
          xml: new XMLSerializer().serializeToString(svg)
        })
      }
    } else {
      // a text (or the brand's name): its pill, the marker under a part, its letters
      const pilula = caixaPintada(caixa, r)
      if (pilula) grupo.itens.push(pilula)
      // an account with no logo: the disc its initials are written on
      for (const disco of caixa.querySelectorAll('[data-slide-monograma]')) {
        const feito = caixaPintada(disco, ret(disco.getBoundingClientRect()))
        if (feito) grupo.itens.push(feito)
      }
      for (const parte of caixa.querySelectorAll('.te-slide-parte-fundo')) {
        for (const linha of parte.getClientRects()) {
          const feito = caixaPintada(parte, ret(linha))
          if (feito) grupo.itens.push(feito)
        }
      }
      const contorno = px(cs.webkitTextStrokeWidth)
      const sombra =
        /^(rgba?[(][^)]+[)]) (-?[0-9.]+)px (-?[0-9.]+)px ([0-9.]+)px/.exec(
          cs.textShadow
        )
      // (114) letters in a gradient: the page draws the outline and the shadow as a
      // filter behind them; the SVG draws them as for any text, from the element
      const emDegrade = degradeDe(e)
      grupo.itens.push({
        tipo: 'texto',
        runs: letras(caixa, e),
        ...(emDegrade && e.contorno
          ? {
              contorno: {
                cor: corLida(e.contorno.cor),
                largura: e.contorno.largura * u
              }
            }
          : contorno > 0
            ? {
                contorno: {
                  cor: cor(cs.webkitTextStrokeColor),
                  largura: contorno
                }
              }
            : {}),
        ...(emDegrade && e.sombra
          ? {
              sombra: {
                cor: corLida(e.sombra.cor),
                x: e.sombra.x * u,
                y: e.sombra.y * u,
                borrao: e.sombra.borrao * u
              }
            }
          : sombra
            ? {
                sombra: {
                  cor: cor(sombra[1]),
                  x: Number(sombra[2]),
                  y: Number(sombra[3]),
                  borrao: Number(sombra[4])
                }
              }
            : {})
      })
    }
    itens.push(grupo)
  })
  caixas.forEach((caixa, i) => {
    caixa.style.transform = giros[i]
  })

  return {
    largura: W,
    altura: H,
    titulo: window.__slideDados.titulo,
    fundo: fundoRaster ? null : cor(fundo.backgroundColor),
    fundoRaster,
    itens,
    problemas
  }
}

/** A family's name as `slide_desenho.ts` writes it inside quotes (`nomeDeFamilia`). */
const nomeDeFamilia = nome => nome.replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 80)

/**
 * --peca --vetor: the file of every face the page may have drawn a text
 * with, by the family's CSS name: the house's (`SLIDE_FONTES`), the
 * catalogue's, the project's own font files. `vetor.py` takes each letter's
 * outline from there.
 */
function fontesDoPlano() {
  const fontes = {}
  const por = (familia, face) => (fontes[familia] ??= []).push(face)
  const pesos = texto => {
    const [de, ate] = String(texto ?? '')
      .split(' ')
      .map(Number)
    return Number.isFinite(de) && de > 0 ? [de, ate || de] : [1, 1000]
  }
  for (const fonte of SLIDE_FONTES)
    por(fonte.familia, {
      arquivo: path.join(FONTS_DIR, fonte.origem),
      pesos: pesos(fonte.pesos),
      italico: false
    })
  piece.faces.forEach((face, i) =>
    por(`TE ${nomeDeFamilia(face.fonte)}`, {
      arquivo: path.join(FONTS_DIR, piece.arquivos[i]),
      pesos: pesos(face.pesos),
      italico: !!face.italico
    })
  )
  for (const fonte of slideFontesDeFora(piece.peca.slides)) {
    const midia = fonte.startsWith('midia:') && piece.midias[fonte.slice(6)]
    if (midia?.url)
      por(`TE ${nomeDeFamilia(`midia ${fonte.slice(6)}`)}`, {
        arquivo: path.join(project, midia.url),
        pesos: [1, 1000],
        italico: false
      })
  }
  return fontes
}

/**
 * --peca: the page that draws slide `?s=<n>`. Everything it shows comes from `slide_desenho.ts`;
 * this page only gives the slide its size, waits for every font file and every image, and
 * resolves `window.__slide` with what did not load (awaited before the shot).
 */
const piecePage = ({ largura, altura }) => `<!doctype html>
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
import { desenharSlide, slideCor, slideCss, slideMarca, slideUnidade } from '/__slide_desenho__.js'
const problemas = []
let dadosDoSlide = null
try {
  const dados = await (await fetch('/__dados__.json')).json()
  const n = Number(new URLSearchParams(location.search).get('s') || 1)
  const slide = dados.peca.slides[n - 1]
  dadosDoSlide = slide
  window.__slideDados = {
    slide,
    slideCor,
    contexto: null,
    // (what the file is called when someone opens it in a drawing program)
    titulo:
      dados.peca.slides.length > 1 &&
      slide.nome &&
      !String(dados.peca.nome).includes(slide.nome)
        ? dados.peca.nome + ' · ' + slide.nome
        : dados.peca.nome
  }
  const urlDe = midia =>
    midia && midia.url
      ? '/' + midia.url.split('/').map(encodeURIComponent).join('/')
      : undefined
  document.getElementById('folha').textContent = slideCss(
    arquivo => '/__fontes__/' + arquivo
  )
  const no = document.getElementById('slide')
  no.style.setProperty('--u', slideUnidade(${largura})['--u'])
  // a text "da marca" is written with the account's font (the document's \`marca.fonte\`)
  for (const [nome, valor] of Object.entries(slideMarca(dados.marca && dados.marca.fonte)))
    no.style.setProperty(nome, valor)
  // what is not in the slide: the library's icons, the account's brand,
  // the piece's palette and page dots, the slide's place in the piece
  const marca = dados.marca || null
  const contexto = {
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
  }
  window.__slideDados.contexto = contexto
  desenharSlide(no, slide, dados.midias, urlDe, contexto)
  await Promise.all(
    [...document.fonts].map(fonte =>
      fonte.load().catch(() => problemas.push('a fonte ' + fonte.family + ' não carregou'))
    )
  )
  await document.fonts.ready
  const imagens = [...no.querySelectorAll('img')]
  const fundo = /^midia:/.test(slide.fundo)
    ? urlDe(dados.midias[slide.fundo.slice(6)])
    : urlDe(dados.midias[slide.fundo])
  if (fundo) {
    const imagem = new Image()
    imagem.src = fundo
    imagens.push(imagem)
  }
  await Promise.all(
    imagens.map(imagem =>
      imagem.src
        ? imagem.decode().catch(() => problemas.push('uma imagem não carregou: ' + decodeURIComponent(new URL(imagem.src).pathname)))
        : problemas.push('uma imagem do slide não tem arquivo')
    )
  )
} catch (error) {
  problemas.push('o slide não foi desenhado: ' + (error && error.message))
}
// a ground that does not cover the slide: the PNG keeps what is behind it clear
let transparente = false
try {
  const no = document.getElementById('slide')
  const fundo = getComputedStyle(no)
  const alfa = /^rgba[(].*,[ ]*([0-9.]+)[)]$/.exec(fundo.backgroundColor)
  transparente =
    fundo.backgroundImage === 'none' && !!alfa && Number(alfa[1]) < 1 &&
    !!dadosDoSlide && !!dadosDoSlide.fundo
} catch {}
window.__slidePronto({ problemas, transparente })
</script>
</body>
</html>`

// (Remotion's chrome-headless-shell inside the project's node_modules, or --chrome / TIK_CHROME)
const chrome = findChrome(values.chrome || process.env.TIK_CHROME, [project])
if (!chrome)
  fail(
    'Chrome não encontrado (o node_modules do projeto não tem o chrome-headless-shell)'
  )

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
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

// a static server of the project folder only: a path that resolves outside it (`..`, a symlink) is 404
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://x')
    // --rasterizar: the SVG alone at its size, nothing around it, a transparent page
    if (rasters && url.pathname === `/${RASTER_PAGE}`) {
      const svg = url.searchParams.get('svg') ?? ''
      const l = Number(url.searchParams.get('l'))
      const a = Number(url.searchParams.get('a'))
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(
        `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}img{display:block;width:${l}px;height:${a}px}</style></head><body><img src="/${svg.split('/').map(encodeURIComponent).join('/')}" alt=""></body></html>`
      )
      return
    }
    // --peca: the page, the drawing code (types stripped), the document, the font files
    if (piece) {
      const send = (type, body) => {
        res.writeHead(200, { 'content-type': type })
        res.end(body)
      }
      if (url.pathname === `/${PIECE_PAGE}`)
        return send('text/html; charset=utf-8', piecePage(piece.size))
      if (url.pathname === '/__slide_desenho__.js')
        return send(
          'text/javascript',
          stripTypeScriptTypes(readFileSync(PIECE_SPEC, 'utf8'))
        )
      if (url.pathname === '/__dados__.json')
        return send(
          'application/json',
          JSON.stringify({
            peca: piece.peca,
            midias: piece.midias,
            marca: piece.marca,
            faces: piece.faces
          })
        )
      // the library's icon table (the `icone` element): the video
      // library's own file, the one table every side draws from
      if (url.pathname === '/__icones__.json')
        return send(
          'application/json',
          existsSync(PIECE_ICONS) ? readFileSync(PIECE_ICONS) : '{}'
        )
      if (url.pathname.startsWith('/__catalogo__/')) {
        const arquivo =
          piece.arquivos[Number(url.pathname.slice('/__catalogo__/'.length))]
        if (!arquivo) throw new Error('fora')
        return send('font/ttf', readFileSync(path.join(FONTS_DIR, arquivo)))
      }
      if (url.pathname.startsWith('/__fontes__/')) {
        const name = decodeURIComponent(
          url.pathname.slice('/__fontes__/'.length)
        )
        const font = SLIDE_FONTES.find(item => item.arquivo === name)
        if (!font) throw new Error('fora')
        return send('font/ttf', readFileSync(path.join(FONTS_DIR, font.origem)))
      }
    }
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
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}/${pagina.split('/').map(encodeURIComponent).join('/')}`

const profile = mkdtempSync(path.join(os.tmpdir(), 'tik-chrome-'))
const browser = spawn(
  chrome,
  // (chrome.mjs: the same options for the Chrome that measures a text and the ones that draw it)
  chromeArgs({ profile, fotografa: true }),
  // fd 3: commands to Chrome, fd 4: its answers and events (NUL-separated JSON)
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] }
)
// a fail() exits the process: Chrome and its profile never outlive this engine
process.on('exit', () => {
  browser.kill('SIGKILL')
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {}
})

let stderr = ''
browser.stderr.setEncoding('utf8')
browser.stderr.on('data', chunk => (stderr = (stderr + chunk).slice(-4000)))

let seq = 0
let inbox = ''
const waiting = new Map()
const listeners = new Set()
const fromChrome = browser.stdio[4]
fromChrome.setEncoding('utf8')
fromChrome.on('data', chunk => {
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
let gone = null
const quit = reason => {
  gone ??= new Error(`${reason}: ${stderr.trim()}`.slice(0, 2000))
  for (const call of waiting.values()) call.reject(gone)
  waiting.clear()
}
browser.on('error', error => quit(`o Chrome não abriu (${error.message})`))
browser.on('exit', code => quit(`o Chrome saiu (${code})`))
browser.stdio[3].on('error', () => quit('o Chrome fechou o canal'))

const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    if (gone) return reject(gone)
    const id = ++seq
    waiting.set(id, { resolve, reject })
    browser.stdio[3].write(
      JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }) +
        '\0'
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
const deadline = (promise, ms, what) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () =>
          reject(new Error(`o Chrome não terminou ${what} em ${ms / 1000} s`)),
        ms
      ).unref()
    )
  ])

/**
 * One shot in a fresh tab, a PNG at `file`: a slide of a piece (`slide`: real time, the page says
 * when its fonts and images are in; `plan`: also the slide read for `vetor.py`), or an SVG alone at
 * its size on a transparent page (`transparent`: 8 s of virtual time, paused while a fetch is pending).
 */
const shoot = (
  url,
  { largura, altura },
  { file, transparent = false, slide = false, opaque = false, plan = null } = {}
) =>
  deadline(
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
            width: largura,
            height: altura,
            deviceScaleFactor: 1,
            mobile: false
          },
          sessionId
        )
        // --rasterizar: Chrome's default white ground cleared (the PNG keeps its alpha)
        if (transparent)
          await send(
            'Emulation.setDefaultBackgroundColorOverride',
            { color: { r: 0, g: 0, b: 0, a: 0 } },
            sessionId
          )
        if (slide) {
          // --peca: real time. The page itself says when every font file and every image is
          // in (a decode is not a fetch: virtual time would run out before it), and what failed.
          const loaded = event('Page.loadEventFired', sessionId)
          await send('Page.navigate', { url }, sessionId)
          await loaded
          const read = await send(
            'Runtime.evaluate',
            {
              expression:
                'Promise.resolve(window.__slide).then(said => JSON.stringify(said ?? null))',
              awaitPromise: true,
              returnByValue: true
            },
            sessionId
          )
          const said = JSON.parse(read.result?.value ?? 'null')
          if (!said) throw new Error('o slide não terminou de carregar')
          if (said.problemas.length) throw new Error(said.problemas.join('; '))
          // a ground that is not there stays not there in the PNG (2026-11-11:
          // the white version of a logo was invisible on Chrome's white page)
          if (said.transparente && !opaque)
            await send(
              'Emulation.setDefaultBackgroundColorOverride',
              { color: { r: 0, g: 0, b: 0, a: 0 } },
              sessionId
            )
        } else {
          // no virtual time runs before the navigation starts, so the budget is the page's
          await send(
            'Emulation.setVirtualTimePolicy',
            { policy: 'pause' },
            sessionId
          )
          await send('Page.navigate', { url }, sessionId)
          const expired = event('Emulation.virtualTimeBudgetExpired', sessionId)
          await send(
            'Emulation.setVirtualTimePolicy',
            { policy: 'pauseIfNetworkFetchesPending', budget: 8000 },
            sessionId
          )
          await expired
        }
        const { data } = await send(
          'Page.captureScreenshot',
          { format: 'png', fromSurface: true, captureBeyondViewport: false },
          sessionId
        )
        writeFileSync(file, Buffer.from(data, 'base64'))
        if (plan) {
          // --vetor: the slide read from its own page, for `vetor.py`
          const ler = async (modo, alvo) => {
            const read = await send(
              'Runtime.evaluate',
              {
                expression: `(${planoDoSlide})(${JSON.stringify(modo)}, ${Number(alvo ?? 0)})`,
                returnByValue: true
              },
              sessionId
            )
            if (read.exceptionDetails)
              throw new Error(
                `o slide não foi lido para o SVG: ${String(read.exceptionDetails.exception?.description ?? read.exceptionDetails.text).split('\n')[0]}`
              )
            return read.result.value
          }
          const rasters = {}
          const lista = await ler('rasters')
          if (lista.length)
            await send(
              'Emulation.setDefaultBackgroundColorOverride',
              { color: { r: 0, g: 0, b: 0, a: 0 } },
              sessionId
            )
          for (const { alvo, clip } of lista) {
            await ler('so', alvo)
            const shot = await send(
              'Page.captureScreenshot',
              {
                format: 'png',
                fromSurface: true,
                captureBeyondViewport: false,
                clip: {
                  x: clip.x,
                  y: clip.y,
                  width: clip.w,
                  height: clip.h,
                  scale: 1
                }
              },
              sessionId
            )
            rasters[alvo] = { ...clip, png: shot.data }
          }
          await ler('tudo')
          const plano = await ler('plano')
          if (plano.problemas.length)
            throw new Error(plano.problemas.join('; '))
          writeFileSync(
            plan,
            JSON.stringify({ ...plano, rasters, fontes: fontesDoPlano() })
          )
        }
        return null
      } finally {
        await send('Target.closeTarget', { targetId }).catch(() => {})
      }
    })(),
    120_000,
    url.slice(url.lastIndexOf('/') + 1)
  )

/** Closes Chrome and waits for it to exit (killed after 5 s), then removes its profile. */
const closeChrome = async () => {
  if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
    const exited = new Promise(resolve => browser.once('exit', resolve))
    send('Browser.close').catch(() => {})
    await deadline(exited, 5000, 'de fechar').catch(() => {
      browser.kill('SIGKILL')
      return deadline(exited, 5000, 'de fechar').catch(() => {})
    })
  }
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {}
}

/** A refusal inside the render: the catch below turns it into the `erro` line. */
const refuse = mensagem => {
  throw new Error(mensagem)
}

/** Width and height of a PNG, from its IHDR. */
const pngSize = file => {
  const head = readFileSync(file).subarray(0, 24)
  return { largura: head.readUInt32BE(16), altura: head.readUInt32BE(20) }
}

try {
  if (piece) {
    const { largura, altura } = piece.size
    const total = piece.peca.slides.length
    const outputs = []
    const so = values.so === undefined ? null : Number(values.so)
    if (so !== null && !(Number.isInteger(so) && so >= 1 && so <= total))
      refuse(`--so: a peça tem ${total} slide(s), não o ${values.so}`)
    mkdirSync(values.saida, { recursive: true })
    for (let n = 1; n <= total; n++) {
      if (so !== null && n !== so) continue
      const file = path.join(values.saida, `${String(n).padStart(2, '0')}.png`)
      rmSync(file, { force: true })
      await shoot(`${base}?s=${n}`, piece.size, {
        file,
        slide: true,
        opaque: values.opaco,
        plan: values.vetor
          ? path.join(values.saida, `${String(n).padStart(2, '0')}.plano.json`)
          : null
      })
      if (!existsSync(file)) refuse(`o Chrome não gerou ${path.basename(file)}`)
      const measured = pngSize(file)
      if (measured.largura !== largura || measured.altura !== altura)
        refuse(
          `${path.basename(file)} saiu ${measured.largura}×${measured.altura}, esperado ${largura}×${altura}`
        )
      outputs.push({
        formato: piece.peca.formato,
        arquivo: path.resolve(file),
        ordem: n,
        largura,
        altura,
        duracaoS: null,
        bytes: statSync(file).size
      })
      emit({
        tipo: 'andando',
        pct: so === null ? Math.round((n / total) * 100) : 100,
        detalhe:
          so === null ? `${n} de ${total} imagens` : `a imagem ${n} de ${total}`
      })
    }
    emit({ tipo: 'ok', resultado: { saidas: outputs } })
    process.exitCode = 0
  } else if (rasters) {
    mkdirSync(values.saida, { recursive: true })
    const outputs = []
    for (const [index, item] of rasters.entries()) {
      if (!existsSync(path.join(project, item.svg)))
        refuse(`o SVG não existe: ${item.svg}`)
      const file = path.join(values.saida, item.png)
      rmSync(file, { force: true })
      await shoot(
        `${base}?svg=${encodeURIComponent(item.svg)}&l=${item.largura}&a=${item.altura}`,
        item,
        { file, transparent: true }
      )
      if (!existsSync(file)) refuse(`o Chrome não gerou ${item.png}`)
      const measured = pngSize(file)
      if (measured.largura !== item.largura || measured.altura !== item.altura)
        refuse(
          `${item.png} saiu ${measured.largura}×${measured.altura}, esperado ${item.largura}×${item.altura}`
        )
      outputs.push({
        arquivo: path.resolve(file),
        ordem: index + 1,
        largura: item.largura,
        altura: item.altura,
        duracaoS: null,
        bytes: statSync(file).size
      })
      emit({
        tipo: 'andando',
        pct: Math.round(((index + 1) / rasters.length) * 100),
        detalhe: `${index + 1} de ${rasters.length} imagens`
      })
    }
    emit({ tipo: 'ok', resultado: { saidas: outputs } })
    process.exitCode = 0
  }
} catch (error) {
  const mensagem = String(error?.message || error).slice(0, 2000)
  emit({ tipo: 'erro', erro: { codigo: 'E_RENDER_FALHOU', mensagem } })
  process.exitCode = 1
} finally {
  server.close()
  await closeChrome()
  process.exit()
}
