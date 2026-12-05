// The catalogue families a video project calls BY NAME, on a computer with no fontconfig (the desktop
// app, PLANO etapa 3, 2026-12-03).
//
// Inside the order image the font library (`container/fonts`, `catalogo.json`) is a font folder of the
// system: fontconfig (`container/fonts/fontconfig.conf`) gives Chrome each family by its name. So a
// project's code may write `font-family: Montserrat` with no @font-face of its own, and the render draws
// Montserrat. Chrome on Windows and on macOS never reads fontconfig: on the customer's computer the same
// name fell to a font of the system. Measured in step 1 (02/12, the same pieces on Linux, Windows and macOS):
// the doctor's name label of "Cafeína por dentro" (the order's `cena3d/motor.js`: `font-family:
// Montserrat,"Arial Black",…`) came out in Arial Black on both.
//
// There, the bundle's page gets every family of the catalogue as `@font-face` rules, and behaves as a font
// of the system does on Linux:
// - a family the PAGE declares itself (a `@font-face` of its CSS, a style it adds later, `loadFont` or any
//   `document.fonts.add`) hides the system's font of that name; so the page's script removes our rules of
//   that family the moment the page declares it. Without that, faces of one name pool into one family and
//   match by weight first: a project's Montserrat 400 asked at 900 drew the catalogue's 900 here, its own
//   400 made bold on the server (measured, 03/12);
// - a face is only fetched when a text asks for it (the page's server serves the files: `__catalogo__/`
//   of the run's copy of the bundle, each file linked, else copied), and Remotion waits for every font the
//   frame asks for before the frame is taken (`document.fonts.ready` after each seek);
// - only on the run's copy of the bundle (`pacote.mjs`), never on the kept copy nor in its key.
// Linux: nothing changes (fontconfig, as in the image).
//
// The Remotion engines get it through `pacote.mjs`: `remotion.mjs` (the video, and the GIF: `peca.saida:
// 'gif'`) and `projeto_quadros.mjs` (the frames). A slides piece (`html.mjs --peca`, `slides_medir.mjs`) needs
// none: its page declares every family it draws as a face (`SLIDE_FONTES`, `faces_do_catalogo.mjs`).
//
// Not covered: a GENERIC family (`sans-serif`, `serif`, `system-ui`, `monospace`), which fontconfig maps to
// Inter, Lora and Space Mono (a face cannot stand for a generic); a `@font-face` a script adds with
// `insertRule` or `adoptedStyleSheets` (CSS-in-JS) for a catalogue name; and a canvas that draws a family by
// name before any text of the page used it (no template does). On Windows and macOS those are drawn as the
// system draws them.
import {
  constants,
  copyFileSync,
  linkSync,
  mkdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'

const FONTS_DIR = path.join(import.meta.dirname, '..', 'fonts')
/** Where the page finds the files: a folder of the bundle, beside its `index.html`. */
export const PASTA_DO_CATALOGO = '__catalogo__'

/** The faces of the catalogue, as `fontes usar` writes them: `{ familia, arquivo, weight, style, stretch? }`. */
export function facesDoCatalogo(familias) {
  const faces = []

  for (const familia of familias ?? []) {
    if (typeof familia?.familia !== 'string') continue

    for (const arquivo of familia.arquivos ?? []) {
      if (typeof arquivo?.arquivo !== 'string') continue
      if (
        path.isAbsolute(arquivo.arquivo) ||
        arquivo.arquivo.split(/[\\/]/).includes('..')
      )
        continue

      faces.push({
        familia: familia.familia,
        arquivo: arquivo.arquivo,
        weight: /^\d{3,4}( \d{3,4})?$/.test(arquivo.pesos ?? '')
          ? arquivo.pesos
          : '400',
        style: arquivo.estilo === 'italic' ? 'italic' : 'normal',
        ...(/^\d+% \d+%$/.test(arquivo.largura ?? '')
          ? { stretch: arquivo.largura }
          : {})
      })
    }
  }

  return faces
}

/** A family's key: what the page's script compares (CSS family names are case-insensitive). */
export const chaveDaFamilia = familia =>
  String(familia)
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .toLowerCase()

/**
 * The page's own declarations take the family from us (in the page, first thing in its head): each
 * `@font-face` of a style or link it adds (now or later, parsed or loaded), each face it adds to
 * `document.fonts`. Our rules of that family go (their `<style>` removed), so the page's faces are the only
 * ones of the name, as on Linux. Plain ES5, no module: it runs before anything of the bundle.
 */
const SCRIPT = `(function(){
var nossos={};[].forEach.call(document.querySelectorAll('style[data-tik-catalogo]'),function(s){nossos[s.getAttribute('data-tik-catalogo')]=s});
function chave(f){return String(f).trim().replace(/^(['"])(.*)\\1$/,'$2').toLowerCase()}
function tirar(f){var k=chave(f),s=nossos[k];if(s){delete nossos[k];s.remove()}}
function varrer(regras){for(var i=0;i<regras.length;i++){var r=regras[i];if(r.type===5)tirar(r.style.getPropertyValue('font-family'));else if(r.type===3){try{r.styleSheet&&varrer(r.styleSheet.cssRules)}catch(e){}}else if(r.cssRules)varrer(r.cssRules)}}
function folha(e){if(!e||e.nodeType!==1)return;if((e.tagName==='STYLE'||e.tagName==='LINK')&&!e.hasAttribute('data-tik-catalogo')&&e.sheet){try{varrer(e.sheet.cssRules)}catch(x){}}if(e.querySelectorAll&&e.firstElementChild)[].forEach.call(e.querySelectorAll('style,link'),folha)}
try{var p=Object.getPrototypeOf(document.fonts),add=p.add;p.add=function(f){if(f&&f.family)tirar(f.family);return add.apply(this,arguments)}}catch(x){}
new MutationObserver(function(rs){rs.forEach(function(r){var t=r.target.nodeType===3?r.target.parentNode:r.target;if(t&&t.tagName==='STYLE')folha(t);[].forEach.call(r.addedNodes,folha)})}).observe(document,{childList:true,subtree:true,characterData:true});
document.addEventListener('load',function(e){folha(e.target)},true);
function tudo(){[].forEach.call(document.querySelectorAll('style,link'),folha)}
document.addEventListener('DOMContentLoaded',tudo);addEventListener('load',tudo);
})()`

/**
 * What goes into the page's head: per family one `<style data-tik-catalogo="<key>">` with a `@font-face` per
 * face (each file under `PASTA_DO_CATALOGO/`, relative to the page), then the script that takes a family
 * away when the page declares it.
 */
export function cabecaDoCatalogo(faces) {
  const porFamilia = new Map()

  for (const face of faces) {
    const url = [PASTA_DO_CATALOGO, ...face.arquivo.split(/[\\/]/)]
      .map(encodeURIComponent)
      .join('/')
    const formato = /\.otf$/i.test(face.arquivo) ? 'opentype' : 'truetype'
    const chave = chaveDaFamilia(face.familia)

    porFamilia.set(chave, [
      ...(porFamilia.get(chave) ?? []),
      `@font-face{font-family:${JSON.stringify(face.familia)};` +
        `src:url(${JSON.stringify(url)}) format('${formato}');` +
        `font-weight:${face.weight};font-style:${face.style};` +
        (face.stretch ? `font-stretch:${face.stretch};` : '') +
        'font-display:block}'
    ])
  }

  return (
    [...porFamilia]
      .map(
        ([chave, regras]) =>
          `<style data-tik-catalogo="${chave.replace(/[&"<>]/g, '')}">${regras.join('\n')}</style>`
      )
      .join('') + `<script data-tik-catalogo>${SCRIPT}</script>`
  )
}

/** `de` at `para`: a hard link (no copy, nothing to follow when the folder goes), else a copy. */
function porArquivo(de, para) {
  mkdirSync(path.dirname(para), { recursive: true })

  try {
    linkSync(de, para)
  } catch {
    copyFileSync(de, para, constants.COPYFILE_FICLONE)
  }
}

/**
 * Off Linux: every face of the catalogue declared in `bundleDir/index.html` (its first stylesheets, right
 * after its charset, and the script that gives a family back to the page) and its file put in
 * `bundleDir/__catalogo__/`. Answers how many faces (0 on
 * Linux). Throws when the bundle's page cannot be read or written: a render that would draw the wrong
 * letters fails loudly instead.
 */
export function fontesPeloNome({
  bundleDir,
  plataforma = process.platform,
  fontsDir = FONTS_DIR
}) {
  if (plataforma === 'linux') return 0

  const faces = facesDoCatalogo(
    JSON.parse(readFileSync(path.join(fontsDir, 'catalogo.json'), 'utf8'))
      .familias
  )

  for (const arquivo of new Set(faces.map(face => face.arquivo)))
    porArquivo(
      path.join(fontsDir, arquivo),
      path.join(bundleDir, PASTA_DO_CATALOGO, ...arquivo.split(/[\\/]/))
    )

  const pagina = path.join(bundleDir, 'index.html')
  const html = readFileSync(pagina, 'utf8')
  // after the charset (it must stay in the page's first 1024 bytes), before every other rule of the page
  const charset = /<meta charset[^>]*>/i.exec(html)
  const head = /<head[^>]*>/i.exec(html)
  const marca = charset ?? head

  if (!marca) throw new Error(`${pagina}: página sem <head>`)

  const em = marca.index + marca[0].length

  writeFileSync(
    pagina,
    html.slice(0, em) + cabecaDoCatalogo(faces) + html.slice(em)
  )

  return faces.length
}
