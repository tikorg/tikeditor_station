// The Remotion render engine: ONE piece of the editor → one MP4 (or a GIF, a sticker). Run by the
// station (the gateway's render slot), never by the agent: the minutes are measured outside the agent.
//
//   node remotion.mjs --projeto <dir> --dados <peca.json> --saida <file.mp4|.gif> [--lufs -16] [--rascunho | --previa] [--concorrencia 2] [--quadros 0-29]
//
// (H2, 2026-11-12: the old mode, `--composicao <id>` of a style's own template, is gone with the
// templates it rendered; the engine draws only the `Peca` composition from a document.)
//
// `--dados`: ONE piece of the editor, the document `{ peca, midias, pecas }` (the contract's shapes; the
// same JSON the editor's player plays, so what plays is what comes out) as the input props of the
// project's `Peca` composition, whose size and length come from the document. The project is the
// style's template (or the order's own copy when the agent wrote a screen). A document with an error
// is refused before any frame (the composition's own check, `estrito`). A media whose `url` is a file
// of this machine (an absolute path or file://) is copied into the bundle; a link is fetched by
// Remotion; a name without a scheme is a file of the project's `public/`. `--lufs` defaults to the piece's
// format (−14 YouTube).
//
// A LOOP (WP3c, 2026-11-11: the GIF, the sticker and the animated logo are ordinary video pieces, drawn by
// the one template; the `animacao` engine's files, made here). The file asked says what comes out:
//   <x>.gif   any video piece: the frames as PNG with their alpha, drawn at 1080 px (960: GIF_DRAW), then
//             ffmpeg: on the ground, one frame in two (15 fps), down (Lanczos) to the larger side 480 px
//             (a draft: drawn at its own 240), palette by difference (`palettegen=stats_mode=diff`) and
//             `sierra2_4a`. No sound.
//   <x>.webp  the WhatsApp sticker, of a `quadrado` piece: the frames drawn by Chrome at 512 px (never a
//             larger render scaled down: the same frames `frame --figurinha` tested), transparent where
//             the piece is (`fundo: "transparente"`), then figurinha.py's ladder until it fits 500.000
//             bytes. It does not fit at the last rung: `erro` with the number, nothing written.
//   <x>.mp4   of a piece with `saida: "gif"`: the loop repeated until LOOP_MIN_S (6 s), on the ground,
//             H.264, a silent track. (Any other piece: the video, as before.) With `--story` (I1): the
//             same loop as wide as a 1080×1920 frame of that ground, in its middle (a story).
// `peca.primeiro` (seconds; WP9 defect 13, the old animacao engine's `primeiro`): the three files open on
// that frame of the loop (the frames rotated, `firstFrameOf`); the chat stops a sticker on its first frame.
// The ground of the gif and of the loop's mp4 (neither holds an alpha worth showing): the piece's `fundo`
// when it is a colour; under a transparent piece its `fundoDoGif` (#RRGGBB), else white. The sticker never
// reads `fundoDoGif`: it stays transparent.
//
// Final: 30 fps H.264 (crf 18, yuv420p, bt709) + AAC, then two-pass loudnorm to --lufs (−16 Reels
// and Feed, −14 YouTube), true peak −1.5 dBTP, the picture copied (the apptake skill's build.sh).
// --rascunho: half scale, crf 28, no loudness pass.
// --previa (2026-11-27, CONTRATO_PEDIDOS 127): the person's quick look: drawn as --rascunho, never the agent's probe,
// "Prévia" laid in the top-right corner (`marca_previa.py`).
//
// FAST PATH (2026-11-11, the WP9 proof's defect 14: a 60 s cut of a recording took 15 s in the old ffmpeg
// engine and ~2 min here, the browser decoding the recording frame by frame; measured on this Mac: 9 s
// against 112 s, 28 s of CPU against 225 s). A final render of a `--dados` piece that is ONLY the recording
// cut and framed, with cards over it, is made in two layers, by the same one engine and the same template:
//   1. one pass over every frame with NO screenshot (`imageFormat: none`, ~2 ms a frame): the composition,
//      drawing only the cards (`soCartoes`), says per frame the fingerprint of what is drawn and the box of
//      what is PAINTED, and on its first frame the piece of the FILE that fills every frame (the template's
//      own camera: `src/peca/camadas.ts`), every video on top of each frame, and the few frames only the page can
//      draw (`nav`). The template also says when the piece does not qualify (a video on top that moves, a
//      filter, a card with a video inside…): then, and whenever anything here fails, the render goes the usual
//      way, whole. Never a wrong frame for speed.
//   2. the cards are drawn (transparent PNG) only on the frames where the fingerprint changes, and only
//      their BAND (G3): the frames whose box fits one band of the frame are drawn as that band (a caption
//      is a strip: a fifth of the pixels to shoot and to lay over), the others whole; the band is checked
//      against one whole frame before it is trusted. A caption that changes on every frame goes this way too.
//   3. ffmpeg cuts and frames the recording straight from the file, on the frame of the file the page shows at
//      any speed (2026-11-27, `noRelogio`) (crop + Lanczos; a camera that moves, each frame's own window
//      exactly, `janelaExata`; a recording stretched
//      2× or more is cleaned and sharpened as cortes.mjs did: `hqdn3d`, two steps up, `unsharp`; a trecho
//      shown whole over its own blur: the template's blur, made here), in the file's own colour ("COLOUR",
//      below), lays over it the videos on top ("OVERLAYS", 2026-11-27: a still picture or a slide on top is
//      drawn with the cards) and the cards, and encodes (crf 18, `veryfast`: the old cuts' own setting), in
//      pieces, several at a time, each starting when its pictures are drawn. The page's frames (a film burn, a
//      light leak, a strong punch's blur: "THE PAGE'S FRAMES") are drawn whole by the page and spliced in. A
//      trecho with its light made better (2026-12-12, CONTRATO_PEDIDOS 175) is read from its lit files: each
//      frame's crop names the file and its second, as the page plays it ("THE LIGHT MADE BETTER", below).
//   4. beside 1 to 3, the sound: cut from the file with the trecho's volume and its 2-frame ramps — or, in a
//      piece with music or sound effects or a trecho at another speed (2026-11-27; they were a reason to go
//      the usual way), the WHOLE
//      piece's sound by Remotion with no picture (`codec: 'wav'` = `imageFormat: 'none'`), the template's
//      own mix — and brought to the piece's loudness by the same two passes the usual way runs after its
//      render.
// Cards (and the page's frames of the hybrid) that would cost as much as the usual way: not worth it, the usual
// way (`FAST_CARD_SHARE`). `--inteiro`
// forces the usual way (tests compare the two). `ok` says which one ran (`caminho`) and the band (`faixa`).
// The bundle is kept between renders ("THE BUNDLE KEPT", below), and one browser serves the whole render.
// TIK_TEMPOS=1 (measures only): where the time went, one JSON line on stderr.
//
// Before bundling, the project's own `preparar.mjs` runs when it exists (a template's pre-render
// step). The project's `webpack.mjs` (default export: the webpack override) is applied, the same
// one its remotion.config.ts uses; webpack's cache is off (it would go into the read-only
// node_modules of the image). @remotion/* is
// resolved from the project's node_modules (in the image: the style's install, by overlay).
//
// What reached the video: `ok` carries `entradas`, every media file of the project's `public/` that
// Remotion LOADED while rendering (renderMedia's `onDownload`: each `<OffthreadVideo>` source a frame
// was drawn from, each audio track mixed in; a clip whose <Sequence> lies outside the timeline, or that
// no component shows, is never loaded), with the sha256 of the bundle copy it rendered. The
// conferência matches the face clips of `rosto` against it (a clip made and left out is not billed).
//
// stdout: NDJSON lines as the gateway protocol (`andando` with %, then `ok` or `erro`).
// (K8) the engine never outlives the station that started it, nor its browser the engine
import './orfao.mjs'
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  constants,
  copyFileSync,
  createReadStream,
  existsSync,
  linkSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs, promisify } from 'node:util'
import { binDaFilmagem, filmar } from './filmar.mjs'
import {
  argsDoDesfoque,
  desfoqueSabeACor,
  midiasSobreODesfoque,
  QUADRO_DO_FORMATO
} from './desfoque.mjs'

import { facesEmDados } from './faces_do_catalogo.mjs'
import { fundoPeloObjeto } from './objeto3d.mjs'
import {
  ligar,
  ligarRecortes,
  RECORTE_NO_RENDER_MAX_S,
  recortarPedaco,
  recusaDaPessoa,
  segundosDe
} from './pessoa_recortada.mjs'
import { pacoteEm, pastaDaChamada } from './pacote.mjs'
import { desenhaEm3d, desenhoDo3d, semPlacaDeNovo } from './placa.mjs'
import {
  iluminarPedacos,
  ligarLuzes,
  LUZ_NO_RENDER_MAX_S,
  receitaDe,
  recusaDaLuz,
  segundosDe as segundosDeLuz
} from './luz_feita.mjs'

const run = promisify(execFile)
// The decoded frames <OffthreadVideo> keeps. Remotion's default is half the memory it sees, ~2 GB of the
// render's 4 GB: on a 165 s recording that plus Chrome and node reached the limit and the render was killed
// (15 times on 2026-10-30, with 12 GB free on the box). At 512 MB the compositor stays at ~0.6 GB; more
// memory alone only grows the cache (CLAUDE.md, "Render memory").
const VIDEO_CACHE_BYTES = 512 * 1024 * 1024
// How long one frame may wait for what it draws (Remotion's `delayRender`; its default is 30 s). The first
// frame of a video copies that WHOLE file into Remotion's assets folder (the src is the bundle's own server):
// a 2,5 GB iPhone clip did not arrive in time on 2026-11-20 (Cliente A's "Maceió", twice). The station now
// cuts the big videos before the render (`src/runner/recorte_do_render.ts`); this is the net under it.
const DELAY_RENDER_MS = 120_000
// The draft's probe (the Selfie template's src/reel/sonda.ts logs a line every 5th frame). A text
// covered this many samples IN A ROW (0,5 s at 30 fps) is a spot; a whip or a card sliding past is
// shorter (the template's own "Desistiu" stamp over a time, 0,4 s). A text that types itself and is on
// screen 0,2 s or more, but whole for less than WHOLE_MIN_S, is a spot too: the judges' frames
// catch it cut. Both go next to the draft (`<video>.sonda.json`) for the draft's review, with `amostras`:
// how many frames the page sampled (it logs every 5th, found or not; 0 = a project without the probe,
// so the review reads "not measured", never "nothing found").
const PROBE = 'TIK_SOBREPOSTO '
const PROBE_SUFFIX = '.sonda.json'
const PROBE_EVERY = 5
const PROBE_RUN = 4
// the typed texts are read every 2nd frame (one typed just before the camera leaves is on screen a few
// frames); on screen 3 reads (0,2 s) or more counts
const PROBE_EVERY_TYPED = 2
const TYPED_SEEN = 3
const WHOLE_MIN_S = 1
const coveredSpans = (covered, fps) => {
  const byPair = new Map()
  for (const [quadro, itens] of [...covered].sort((a, b) => a[0] - b[0])) {
    for (const item of itens) {
      // a text "covered" by its own words is a copy of the same scene (the camera's motion blur)
      if (item.texto === item.por) continue
      const key = `${item.texto}|${item.por}`
      const runs = byPair.get(key) ?? []
      const run = runs.at(-1)
      if (run && quadro - run.ate === PROBE_EVERY) {
        run.ate = quadro
        run.n++
      } else runs.push({ ...item, de: quadro, ate: quadro, n: 1 })
      byPair.set(key, runs)
    }
  }
  return [...byPair.values()]
    .flat()
    .filter(run => run.n >= PROBE_RUN)
    .sort((a, b) => a.de - b.de)
    .map(run => ({
      texto: run.texto,
      por: run.por,
      de: Number((run.de / fps).toFixed(1)),
      ate: Number((run.ate / fps).toFixed(1))
    }))
}
const typedSpans = (typing, fps) => {
  const byText = new Map()
  for (const [quadro, itens] of [...typing].sort((a, b) => a[0] - b[0])) {
    for (const item of itens) {
      const seen = byText.get(item.inteiro) ?? {
        de: quadro,
        ate: quadro,
        vezes: 0,
        inteiras: 0,
        maior: '',
        maiorN: 0
      }
      seen.ate = quadro
      seen.vezes++
      if (item.n >= item.total) seen.inteiras++
      else if (item.n >= seen.maiorN) {
        seen.maiorN = item.n
        seen.maior = item.inteiro.slice(
          0,
          item.inteiro.length - (item.total - item.n)
        )
      }
      byText.set(item.inteiro, seen)
    }
  }
  return [...byText]
    .filter(
      ([, seen]) =>
        seen.vezes >= TYPED_SEEN &&
        (seen.inteiras * PROBE_EVERY_TYPED) / fps < WHOLE_MIN_S
    )
    .map(([texto, seen]) => ({
      texto,
      visto: seen.maior,
      de: Number((seen.de / fps).toFixed(1)),
      ate: Number((seen.ate / fps).toFixed(1)),
      inteiro_s: Number(((seen.inteiras * PROBE_EVERY_TYPED) / fps).toFixed(1))
    }))
    .sort((a, b) => a.de - b.de)
}
// the texts on screen with their size (the template's sonda.ts `sized`, every PROBE_EVERY-th frame): a text on screen
// PROBE_RUN samples or more in a row is a run with its tallest height and the tallest OTHER text on the same frames
// (one that holds it or that it holds is the same line: "AGENDA" inside "Escreve AGENDA aqui embaixo"). The review
// checks a text the request asks to stand out against them; at most TEXT_RUNS, the longest kept
const TEXT_RUNS = 200
const textSpans = (sizes, fps) => {
  const runs = []
  const open = new Map()
  for (const [quadro, textos] of [...sizes].sort((a, b) => a[0] - b[0])) {
    for (const item of textos) {
      let outro = null
      for (const other of textos)
        if (
          !other.texto.includes(item.texto) &&
          !item.texto.includes(other.texto) &&
          (!outro || other.altura > outro.altura)
        )
          outro = other
      const run = open.get(item.texto)
      if (run && quadro - run.ate === PROBE_EVERY) {
        run.ate = quadro
        run.n++
        run.altura = Math.max(run.altura, item.altura)
        if (outro && (!run.outro || outro.altura > run.outro.altura))
          run.outro = outro
      } else {
        const novo = {
          texto: item.texto,
          de: quadro,
          ate: quadro,
          n: 1,
          altura: item.altura,
          outro
        }
        runs.push(novo)
        open.set(item.texto, novo)
      }
    }
  }
  return runs
    .filter(run => run.n >= PROBE_RUN)
    .sort((a, b) => b.n - a.n)
    .slice(0, TEXT_RUNS)
    .sort((a, b) => a.de - b.de)
    .map(run => ({
      texto: run.texto,
      de: Number((run.de / fps).toFixed(1)),
      ate: Number((run.ate / fps).toFixed(1)),
      altura: run.altura,
      ...(run.outro
        ? { maiorOutro: { texto: run.outro.texto, altura: run.outro.altura } }
        : {})
    }))
}
// a text its own box cuts (an ellipsis, a row too short for its lines) this many samples in a row
const clippedSpans = (clipped, fps) => {
  const runs = []
  const open = new Map()
  for (const [quadro, textos] of [...clipped].sort((a, b) => a[0] - b[0])) {
    for (const texto of textos) {
      const run = open.get(texto)
      if (run && quadro - run.ate === PROBE_EVERY) {
        run.ate = quadro
        run.n++
      } else {
        const fresh = { texto, de: quadro, ate: quadro, n: 1 }
        runs.push(fresh)
        open.set(texto, fresh)
      }
    }
  }
  return runs
    .filter(run => run.n >= PROBE_RUN)
    .sort((a, b) => a.de - b.de)
    .map(run => ({
      texto: run.texto,
      de: Number((run.de / fps).toFixed(1)),
      ate: Number((run.ate / fps).toFixed(1))
    }))
}
const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
// Where the time of a render goes (TIK_TEMPOS=1, measures only): each stage's name and the ms since the
// start, one JSON line on stderr at the end. Never on stdout (the gateway's protocol).
const T0 = Date.now()
const tempos = []
const marca = nome => tempos.push([nome, Date.now() - T0])
const dizTempos = () => {
  if (process.env.TIK_TEMPOS !== '1') return
  let antes = 0
  const etapas = tempos.map(([nome, ms]) => {
    const linha = [nome, ms - antes]
    antes = ms
    return linha
  })
  process.stderr.write(
    `TIK_TEMPOS ${JSON.stringify({ total: Date.now() - T0, etapas })}\n`
  )
}
// (2026-12-17) set while this call draws its 3D on the computer's card (`placa.mjs`): a failure goes again without it
let naPlaca = null
const fail = mensagem => {
  if (naPlaca) semPlacaDeNovo()
  emit({ tipo: 'erro', erro: { codigo: 'E_RENDER_FALHOU', mensagem } })
  process.exit(1)
}

// `--lufs -14` (how the gateway's render tool and the usage line write it): parseArgs refuses a
// separate value that starts with a dash, so the pair is joined into `--lufs=-14` first.
const argv = process.argv.slice(2)
for (let i = 0; i < argv.length - 1; i++) {
  if (argv[i] === '--lufs' && /^-\d/.test(argv[i + 1])) {
    argv.splice(i, 2, `--lufs=${argv[i + 1]}`)
  }
}

const { values } = parseArgs({
  args: argv,
  options: {
    projeto: { type: 'string' },
    // one piece of the editor: the document { peca, midias, pecas } (JSON file)
    dados: { type: 'string' },
    saida: { type: 'string' },
    lufs: { type: 'string', default: '-16' },
    rascunho: { type: 'boolean' },
    // (2026-11-27, CONTRATO_PEDIDOS 127) the person's quick look: a draft with no probe, marked "Prévia"
    previa: { type: 'boolean' },
    concorrencia: { type: 'string', default: '2' },
    // tests only: a frame range "a-b" instead of the whole composition
    quadros: { type: 'string' },
    // never the fast path (the header's "FAST PATH"): the browser draws every frame
    inteiro: { type: 'boolean' },
    // the loop's mp4 as a story: 1080×1920, the loop in the middle of its ground
    story: { type: 'boolean' }
  },
  strict: true
})
if (!values.projeto || !values.dados || !values.saida) {
  fail(
    'uso: remotion.mjs --projeto <dir> --dados <peca.json> --saida <file.mp4> [--lufs -16] [--rascunho | --previa]'
  )
}
// (owner, 2026-11-27) "Prévia": the same draw as a draft (half scale, quick JPEG frames, crf 28, no filming, no
// loudness pass), so every `values.rascunho` below holds for it, but it is the PERSON's file: never the agent's
// probe (`TIK_SONDA`, the `.sonda.json`), and "Prévia" laid in a corner (`marcarPrevia`). Measured on a 39 s
// Reels of a 4K recording read from its light copy: 89 s against 633 s of the final.
const previa = Boolean(values.previa)
if (previa) values.rascunho = true
const project = path.resolve(values.projeto)
const output = path.resolve(values.saida)
// the editor's piece: the document is the composition's input props
let document = null
try {
  document = JSON.parse(readFileSync(path.resolve(values.dados), 'utf8'))
} catch (error) {
  fail(`não li o documento ${values.dados}: ${error.message}`)
}
if (!document || typeof document !== 'object' || Array.isArray(document)) {
  fail(`${values.dados}: o documento é um objeto { peca, midias, pecas }`)
}
if (!document.peca || typeof document.peca !== 'object') {
  fail(`${values.dados}: o documento não tem a peça (peca)`)
}
// (2026-11-21, estilo Por dentro) um vídeo com uma tela 3D desenha com WebGL: na placa de vídeo do computador quando há
// uma, senão por software (`placa.mjs`). Os outros abrem o Chrome exatamente como antes.
const desenho3d = desenhaEm3d(project, document)
  ? await desenhoDo3d(project)
  : null
const gl3d = desenho3d?.opcoes ?? {}
naPlaca = desenho3d?.placa ?? null
const compositionId = 'Peca'
// what the file asked is (the header's "A LOOP"): a gif, a sticker, a loop's mp4; null = a video
const extensao = path.extname(output).toLowerCase()
const laco =
  extensao === '.gif'
    ? 'gif'
    : extensao === '.webp'
      ? 'webp'
      : document.peca.saida === 'gif'
        ? 'mp4'
        : null
if (values.story && laco !== 'mp4')
  fail(
    `--story é o mp4 de uma peça que se repete (saida: "gif"): a peça "${document.peca.id}" ${laco ? 'foi pedida como ' + extensao : 'é um vídeo'}`
  )
if (laco === 'webp' && document.peca.formato !== 'quadrado') {
  fail(
    `a figurinha é quadrada (512×512): a peça "${document.peca.id}" é ${document.peca.formato}. Faça uma cópia quadrada (projeto peca copiar --formato quadrado) e baixe a figurinha dela`
  )
}
// the loudness of the piece's format, unless the caller said one
const lufs = !argv.some(arg => arg.startsWith('--lufs'))
  ? document.peca?.formato === 'youtube'
    ? '-14'
    : '-16'
  : values.lufs
const GIF_SIDE = 480
const GIF_EVERY = 2
// The gif's frames are drawn larger than the file and brought down by ffmpeg (Lanczos), as the `animacao`
// engine did (1080 → 480): Chrome drawing straight at 480 left more dither in the highlights and a frame
// further from the old file (measured 2026-11-11, editor_build/andamento/M-mascote-motor.md). The larger
// side drawn: the first of these that gives every frame a whole number of px (quadrado 1080×1080, feed
// 864×1080; youtube and reels 960×540: 1080 would be 607,5). A draft is drawn at its own size.
const GIF_DRAW = [1080, 960]
const gifDrawScale = (width, height) => {
  const maior = Math.max(width, height)
  const whole = n => Math.abs(n - Math.round(n)) < 1e-6
  const side =
    GIF_DRAW.find(
      s => whole((width * s) / maior) && whole((height * s) / maior)
    ) ?? GIF_SIDE

  return Math.min(1, side / maior)
}
/**
 * The frame a loop's files open on: the piece's `primeiro` (seconds) as an EVEN frame of the loop.
 * 0 without it. Past the loop's end: the render's `erro` (nothing is drawn from a wrong second).
 */
const firstFrameOf = (peca, fps, total) => {
  const primeiro = Number(peca?.primeiro)
  if (!Number.isFinite(primeiro) || primeiro <= 0) return 0
  const k = 2 * Math.round((primeiro * fps) / 2)
  if (k >= total)
    fail(
      `"primeiro" é ${String(primeiro).replace('.', ',')} s e o laço da peça "${peca.id}" tem ${(total / fps).toFixed(2).replace('.', ',')} s: o primeiro quadro dos arquivos é um segundo de dentro do laço (projeto peca mudar ${peca.id} --primeiro <s>)`
    )
  return k
}
/** What a whole picture of the cards costs against a frame of the usual way. The fast path gives up only when
    it cannot be quicker: the page's frames (whole frames of the usual way) + the cards' pictures × this (the
    frames where they change × the share of the frame their band is) reach the piece's frames. Measured
    2026-11-28 on Cliente A's TRAVERSE (92 s, the cards changing on 2612 of 2776 frames, all drawn whole, 19
    clips on top, a split screen; the Windows machine, 4 CPUs): the usual way 979 s (0,35 s a frame), the fast
    way 288 s, of which 195 s drew the 2612 pictures, the clips and the recording (~0,07 s a frame: 0,21 of a
    frame of the usual way); 0,3 keeps a margin. It replaced a fixed 600 whole frames (2026-11-11), set when
    the cards' pass still had the page fetch the recording's frames. */
const FAST_CARD_SHARE = 0.3
/** A band this share of the frame or more is not worth it: the cards are drawn on the whole frame. */
const FAST_BAND_MAX = 0.7
/** Alpha (0–255) outside the band, on the checked frame, above which the band is not trusted. */
const FAST_BAND_ALPHA = 6
/** Browser tabs of the pass that takes no screenshot, and of a long run of band pictures. */
const FAST_TABS = Math.max(4, Math.min(8, os.availableParallelism()))
/** A stretch of the recording is encoded in up to this many pieces at a time, none shorter than… */
const FAST_PARTS = 4
const FAST_PART_MIN = 240
/** A run of frames that fits the band, shorter than this, is drawn whole with its neighbours. */
const FAST_EPOCH_MIN = 15
/** More epochs than this (a film that goes in and out of the band all the time): one, the whole frame. */
const FAST_MAX_EPOCHS = 16
/** …and each piece starts this long before its second (dropped after the frame rate is made). */
const FAST_LEAD_S = 0.5
/** The delivered file says its colour: BT.709, limited range. */
const COR_DA_SAIDA = [
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-color_range',
  'tv'
]
/** The delivered sound (after the level): AAC 192k, 48 kHz. */
const SOM_FINAL = ['-ar', '48000', '-c:a', 'aac', '-b:a', '192k']
/** From this much stretch a recording shows its compression: cleaned and sharpened (cortes.mjs, 2026-11-02). */
const SMALL_SOURCE_FACTOR = 2
const CLEAN = 'hqdn3d=3:2:3:3'
const SHARPEN = 'unsharp=9:9:0.5:5:5:0.2'
/** The sound's ramp at each edge of a trecho, seconds (the template's RAMPA_DO_SOM: 2 frames of 30). */
const SOUND_RAMP_S = 2 / 30
/** WhatsApp's animated sticker (github.com/WhatsApp/stickers): 512×512, ≤ 500 KB. */
const FIGURINHA = { lado: 512, bytes: 500 * 1000 }
/** A loop's mp4 repeats until it lasts this long (a story shorter than that reads as a glitch). */
const LOOP_MIN_S = 6
/** The story of a loop (`--story`): the loop in the middle of this frame. */
const STORY = { largura: 1080, altura: 1920 }
/**
 * The loop's video and its story: the frames (RGB pictures from the browser) laid on the ground in planar
 * RGB, then ONE conversion to the file's Y,U,V with the matrix SAID (K6, 2026-11-13). With no matrix said,
 * ffmpeg wrote BT.601 (its default for a picture) into a file tagged BT.709: every colour of a GIF piece
 * came out shifted in its MP4 (an orange 245,97,7 written as Y,U,V 129,67,199 where BT.709 is 121,74,197).
 */
const LOOP_709 = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
/**
 * (2026-11-27) THE FAST PATH'S MOVING CAMERA. The window of the file each frame shows (`janelas`, one per frame of the
 * piece: x, y, l, a in px of a `largura`×`altura` file, the template's `recorteDoQuadro`) brought to `Wo`×`Ho` as the
 * browser draws it: at its fractional place and size, ONE resampling. `crop` takes whole pixels: measured against the
 * usual way on a moving zoom (2026-11-27, a fine texture and the TRAVERSE recording), a window rounded to them steps
 * 1,3 to 4,6 px from one frame to the next and drops to 23 dB where the exact one moves 0,10 to 0,52 px and keeps 36 dB. So
 * the window is resampled by `perspective` (bilinear, 1/256 px: closer to the page's own drawing than bicubic, 1 to
 * 2 dB), whose corners are each frame's own (a table on its frame count `in`, which starts at 1). Its output is its input's size:
 * the file is cut to the windows' reach (whole px, a margin for the taps), padded with its own edge up to the frame,
 * and the frame is cut out. A window larger than the frame (the file brought down) is brought down first, once.
 * `depois`: what runs on the cut before it is resampled (the colour).
 */
const janelaExata = (janelas, largura, altura, Wo, Ho, depois = '') => {
  const par = n => Math.floor(n / 2) * 2
  const menor = Math.min(...janelas.map(j => Math.min(Wo / j.l, Ho / j.a)))
  const reduz = menor < 0.999
  const Ws = reduz ? par(largura * menor) : largura
  const Hs = reduz ? par(altura * menor) : altura
  const sx = Ws / largura
  const sy = Hs / altura
  const js = janelas.map(j => ({
    x: j.x * sx,
    y: j.y * sy,
    l: j.l * sx,
    a: j.a * sy
  }))

  const MARGEM = 4
  const X0 = Math.max(0, par(Math.min(...js.map(j => j.x)) - MARGEM))
  const Y0 = Math.max(0, par(Math.min(...js.map(j => j.y)) - MARGEM))
  const bw = Math.min(
    Ws - X0,
    par(Math.max(...js.map(j => j.x + j.l)) + MARGEM - X0 + 2)
  )
  const bh = Math.min(
    Hs - Y0,
    par(Math.max(...js.map(j => j.y + j.a)) + MARGEM - Y0 + 2)
  )
  const Wc = Math.max(bw, Wo)
  const Hc = Math.max(bh, Ho)
  // the cut padded up to the frame with its own edge (`fillborders` smears at most half of what it gets: in steps
  // that at most double it)
  const borda = []

  for (let w = bw; w < Wc; ) {
    const n = Math.min(Wc, 2 * w)

    borda.push(`pad=${n}:${bh}:0:0`, `fillborders=right=${n - w}:mode=smear`)
    w = n
  }
  for (let h = bh; h < Hc; ) {
    const n = Math.min(Hc, 2 * h)

    borda.push(`pad=${Wc}:${n}:0:0`, `fillborders=bottom=${n - h}:mode=smear`)
    h = n
  }
  // each corner, frame by frame: output pixel u samples the file at u0 + u / m (pixel centres: + 0,5 / m − 0,5)
  const cantos = js.map(j => {
    const mx = Wo / j.l
    const my = Ho / j.a
    const u0 = j.x - X0 + 0.5 / mx - 0.5
    const v0 = j.y - Y0 + 0.5 / my - 0.5

    return [u0, u0 + Wc / mx, v0, v0 + Hc / my].map(v => v.toFixed(3))
  })
  // a value per frame as an expression of `in`: runs of one value, found by halves
  const tabela = c => {
    const corridas = []

    cantos.forEach((v, k) => {
      if (corridas.at(-1)?.v === v[c]) corridas.at(-1).ate = k
      else corridas.push({ de: k, ate: k, v: v[c] })
    })

    const metade = (lo, hi) => {
      if (lo === hi) return corridas[lo].v
      const m = (lo + hi + 1) >> 1

      return `if(lt(in\\,${corridas[m].de + 1})\\,${metade(lo, m - 1)}\\,${metade(m, hi)})`
    }

    return { expr: metade(0, corridas.length - 1), fixo: corridas.length === 1 }
  }
  const [u0, u1, v0, v2] = [0, 1, 2, 3].map(tabela)
  const fixo = [u0, u1, v0, v2].every(t => t.fixo)

  return [
    ...(reduz ? [`scale=${Ws}:${Hs}:flags=lanczos`] : []),
    `crop=${bw}:${bh}:${X0}:${Y0}`,
    ...(depois ? [depois] : []),
    ...borda,
    `perspective=x0='${u0.expr}':y0='${v0.expr}':x1='${u1.expr}':y1='${v0.expr}':x2='${u0.expr}':y2='${v2.expr}':x3='${u1.expr}':y3='${v2.expr}'` +
      `:interpolation=linear:sense=source:eval=${fixo ? 'init' : 'frame'}`,
    `crop=${Wo}:${Ho}:0:0`
  ].join(',')
}
const thousands = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
// Remotion looks for its browser in <cwd>/node_modules/.remotion (and downloads one there if it is
// missing, which fails offline): run from the project, whose node_modules is the image's install.
process.chdir(project)
const entry = path.join(project, 'src', 'index.ts')
if (!existsSync(entry)) fail('o projeto não tem src/index.ts')

const require = createRequire(path.join(project, 'package.json'))
const load = async name => import(pathToFileURL(require.resolve(name)).href)

const probe = async file => {
  const { stdout } = await run('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height:format=duration',
    '-of',
    'json',
    file
  ])
  const data = JSON.parse(stdout)
  return {
    largura: data.streams[0].width,
    altura: data.streams[0].height,
    duracaoS: Number(Number(data.format.duration).toFixed(3))
  }
}

/**
 * COLOUR (2026-11-11, G3). What a recording's numbers mean is said by its matrix and its range. The fast
 * path used to leave that to ffmpeg, which reads a file that says nothing as BT.601 and converted it to
 * the BT.709 the output declares: a phone or screen recording in HD with no tags (most of them) came out
 * with every colour shifted (the proof's blue: Y,U,V 84,196,97 in the file, 82,194,100 delivered; the
 * usual way, through the browser, gave 83,196,97). Now the file's own tags are read and the scaler is
 * told them; a file that says nothing is BT.709 from 720 lines up and BT.601 below (what every player
 * assumes, the browser included), limited range unless the pixel format is a full-range one. What the
 * fast path does not convert well (BT.2020, HDR transfer) goes the usual way: `cor` null.
 */
const colourOf = video => {
  const dito = String(video.color_space ?? 'unknown')
  const matriz =
    dito === 'bt709'
      ? 'bt709'
      : dito === 'smpte170m' || dito === 'bt470bg'
        ? 'bt601'
        : dito === 'unknown' || dito === 'unspecified'
          ? (video.height ?? 0) >= 720
            ? 'bt709'
            : 'bt601'
          : // (2026-12-22) `gbr` on a YUV picture is a wrong label (a bank clip of the Cliente A's reel: ONE of 26 files
            // sent the whole piece the usual way, 1 h instead of minutes): in HD it is read as the page reads it, BT.601
            dito === 'gbr' &&
              /^yuvj?4/.test(String(video.pix_fmt)) &&
              (video.height ?? 0) >= 720
            ? 'bt601'
            : null
  const hdr = ['smpte2084', 'arib-std-b67'].includes(
    String(video.color_transfer)
  )
  const faixa =
    video.color_range === 'pc' || /^yuvj/.test(String(video.pix_fmt))
      ? 'pc'
      : 'tv'

  return {
    cor: matriz && !hdr ? { matriz, faixa } : null,
    corDita: `${dito}${hdr ? `, ${video.color_transfer}` : ''}`
  }
}

/** A video of 8 bits, 4:2:0, limited range and no HDR curve (what `peca/cor.tsx` knows how to mend). */
const faixaLimitada = async file => {
  try {
    const { stdout } = await run('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=pix_fmt,color_range,color_transfer',
      '-of',
      'json',
      file
    ])
    const video = JSON.parse(stdout).streams?.[0]

    return (
      video?.pix_fmt === 'yuv420p' &&
      video.color_range !== 'pc' &&
      !['smpte2084', 'arib-std-b67'].includes(String(video.color_transfer))
    )
  } catch {
    return false
  }
}

/**
 * The alpha of a top-to-bottom gradient the template reported (`[px from the box's top, alpha]`, the stops of its
 * CSS `linear-gradient`) at `y` px from that top: linear between the stops, the first and the last held outside.
 */
const alfaDasParadas = (paradas, y) => {
  if (y <= paradas[0][0]) return paradas[0][1]

  for (let i = 1; i < paradas.length; i++) {
    const [a, va] = paradas[i - 1]
    const [b, vb] = paradas[i]

    if (y <= b) return b > a ? va + ((vb - va) * (y - a)) / (b - a) : vb
  }

  return paradas.at(-1)[1]
}

const byte = alfa => Math.round(255 * Math.min(1, Math.max(0, alfa)))

/** A mask of `l`×`a` px (PGM, 8 bits): row `y` has the alpha `alfaDaLinha(y)` (0..1), times `noPonto(x, y)` when given. */
const escreverMascara = (arquivo, l, a, alfaDaLinha, noPonto = null) => {
  const linhas = Buffer.alloc(l * a)

  for (let y = 0; y < a; y++) {
    const alfa = alfaDaLinha(y)

    if (!noPonto) linhas.fill(byte(alfa), y * l, (y + 1) * l)
    else
      for (let x = 0; x < l; x++) linhas[y * l + x] = byte(alfa * noPonto(x, y))
  }
  writeFileSync(
    arquivo,
    Buffer.concat([Buffer.from(`P5\n${l} ${a}\n255\n`), linhas])
  )
}

/** A picture of `l`×`a` px of ONE colour (`#rrggbb`) whose row `y` has the alpha `alfaDaLinha(y)` (PAM, RGBA). */
const escreverCamada = (arquivo, l, a, cor, alfaDaLinha) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16))
  const pontos = Buffer.alloc(l * a * 4)

  for (let y = 0; y < a; y++) {
    const alfa = byte(alfaDaLinha(y))

    for (let x = 0; x < l; x++) pontos.set([r, g, b, alfa], (y * l + x) * 4)
  }
  writeFileSync(
    arquivo,
    Buffer.concat([
      Buffer.from(
        `P7\nWIDTH ${l}\nHEIGHT ${a}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`
      ),
      pontos
    ])
  )
}

/** How much of the pixel whose corner is (`x`, `y`) a box of `l`×`a` px with corners of radius `r` covers (4×4 samples). */
const noCantoRedondo = (l, a, r) => (x, y) => {
  const fora = (px, py) => {
    const cx = px < r ? r : px > l - r ? l - r : px
    const cy = py < r ? r : py > a - r ? a - r : py

    return (
      (px - cx) ** 2 + (py - cy) ** 2 > r * r ||
      px < 0 ||
      py < 0 ||
      px > l ||
      py > a
    )
  }
  // (only a pixel near a corner or an edge is sampled)
  if (x > r + 1 && x < l - r - 2 && y > 1 && y < a - 2) return 1
  if (y > r + 1 && y < a - r - 2 && x > 1 && x < l - 2) return 1

  let dentro = 0

  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      if (!fora(x + (i + 0.5) / 4, y + (j + 0.5) / 4)) dentro++

  return dentro / 16
}

/**
 * A CSS `filter` of the template (`FILTRO` in `peca/linha.ts`, the text the page draws with) as ffmpeg filters on
 * planar RGB, function by function in its order, each clamped as the page does (proven against the usual way on
 * "noite" and "pb", 2026-11-27): `brightness` multiplies, `contrast` moves away from the middle grey, `saturate`,
 * `grayscale` and `sepia` are the CSS matrices (Filter Effects 1). '' with no filter; null for a function it does not know.
 */
const filtroRgb = css => {
  if (!css) return ''

  const funcoes = [...String(css).matchAll(/([a-z-]+)\(\s*([\d.]+)\s*\)/g)]

  if (
    funcoes.map(f => f[0]).join(' ') !== String(css).trim().replace(/\s+/g, ' ')
  )
    return null

  const lut = expr => `lutrgb=r='${expr}':g='${expr}':b='${expr}'`
  const matriz = m =>
    `colorchannelmixer=rr=${m[0][0]}:rg=${m[0][1]}:rb=${m[0][2]}:gr=${m[1][0]}:gg=${m[1][1]}:gb=${m[1][2]}:br=${m[2][0]}:bg=${m[2][1]}:bb=${m[2][2]}`
  const cadeia = funcoes.map(([, nome, valor]) => {
    const v = Number(valor)
    // (grayscale's and sepia's amount is how far from the colour; saturate's how much colour)
    const s = nome === 'grayscale' || nome === 'sepia' ? 1 - Math.min(1, v) : v

    if (nome === 'brightness') return lut(`clip(val*${v}\\,0\\,255)`)
    if (nome === 'contrast')
      return lut(`clip((val-127.5)*${v}+127.5\\,0\\,255)`)
    if (nome === 'saturate')
      return matriz([
        [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s]
      ])
    if (nome === 'grayscale')
      return matriz([
        [0.2126 + 0.7874 * s, 0.7152 - 0.7152 * s, 0.0722 - 0.0722 * s],
        [0.2126 - 0.2126 * s, 0.7152 + 0.2848 * s, 0.0722 - 0.0722 * s],
        [0.2126 - 0.2126 * s, 0.7152 - 0.7152 * s, 0.0722 + 0.9278 * s]
      ])
    if (nome === 'sepia')
      return matriz([
        [0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s],
        [0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s],
        [0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s]
      ])

    return null
  })

  return cadeia.includes(null) ? null : cadeia.map(f => `,${f}`).join('')
}

/** THE BLURRED GROUND, MADE ONCE (`desfoque.mjs`): `local`'s ground for a W×H frame into `destino`; true when made. */
const fazerDesfoque = async (local, destino, W, H) => {
  try {
    const fatos = await probeMedia(local)

    if (!desfoqueSabeACor(fatos)) return false

    await run('ffmpeg', argsDoDesfoque(local, destino, fatos, W, H), {
      maxBuffer: 16 * 1024 * 1024
    })

    return existsSync(destino) && statSync(destino).size > 0
  } catch {
    rmSync(destino, { force: true })
    return false
  }
}

/** A media file's picture size (upright), its frames a second, its clock's start, its colour, and whether it has sound. */
const probeMedia = async file => {
  const { stdout } = await run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'stream=codec_type,width,height,pix_fmt,avg_frame_rate,color_space,color_range,color_transfer,duration:stream_side_data=rotation:format=duration,start_time',
    '-of',
    'json',
    file
  ])
  const lido = JSON.parse(stdout)
  const streams = lido.streams ?? []
  const video = streams.find(stream => stream.codec_type === 'video')

  if (!video) throw new Error(`${path.basename(file)} não tem imagem`)

  const rotation = Math.abs(video.side_data_list?.[0]?.rotation ?? 0)
  const sideways = rotation === 90 || rotation === 270

  const [num, den] = String(video.avg_frame_rate ?? '0/1')
    .split('/')
    .map(Number)

  return {
    largura: sideways ? video.height : video.width,
    altura: sideways ? video.width : video.height,
    fps: den ? num / den : 0,
    // (2026-11-27) where the file's clock starts (ffmpeg counts a seek from there)
    inicio: Number(lido.format?.start_time) || 0,
    // (seconds; a picture has none)
    duracao: Number(video.duration ?? lido.format?.duration) || null,
    ...colourOf(video),
    som: streams.some(stream => stream.codec_type === 'audio')
  }
}

/** ffmpeg with its progress: `onSeconds` hears the seconds written so far. */
const ffmpegAndando = (args, onSeconds) =>
  new Promise((resolve, reject) => {
    const child = spawn(
      'ffmpeg',
      ['-v', 'error', '-y', '-nostats', '-progress', 'pipe:1', ...args],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    let err = ''

    child.stderr.on('data', d => {
      err = (err + d).slice(-2000)
    })
    child.stdout.on('data', d => {
      const us = String(d)
        .match(/out_time_us=(\d+)/g)
        ?.pop()
        ?.match(/\d+/)?.[0]

      if (us) onSeconds(Number(us) / 1e6)
    })
    child.on('error', reject)
    child.on('close', code =>
      code === 0
        ? resolve()
        : reject(new Error(err.trim() || `ffmpeg saiu com ${code}`))
    )
  })

const sha256 = file =>
  new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(file)
      .on('data', chunk => hash.update(chunk))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject)
  })

// A src Remotion loaded → the file of `public/` it names (`http://localhost:<port>/public/fala/x.mp4`
// in a render; `/static-<hash>/` in the studio), or null (another host, a data: url, outside public).
const publicFileOf = src => {
  let url
  try {
    url = new URL(src)
  } catch {
    return null
  }
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return null
  const match = url.pathname.match(/^\/(?:public|static-[0-9a-z]+)\/(.+)$/)
  if (!match) return null
  let rel
  try {
    rel = decodeURIComponent(match[1])
  } catch {
    return null
  }
  rel = path.posix.normalize(rel)
  if (rel.startsWith('../') || rel === '..' || path.posix.isAbsolute(rel))
    return null
  return rel
}

/** A file to its place: a rename, or a copy when the two are on different disks. */
const mover = (de, para) => {
  try {
    renameSync(de, para)
  } catch {
    copyFileSync(de, para)
    rmSync(de, { force: true })
  }
}

/**
 * (owner, 2026-11-27: "gratis com a marca") The quick look with "Prévia" in its top-right corner: a white
 * word on a dark pill (`marca_previa.py`, Pillow: the order image's ffmpeg has no drawtext), laid over the
 * drawn frames by `overlay`, the sound copied. Free only WITH the mark: the mark failing fails the quick look
 * (`erro`, nothing charged, the person asks again), never an unmarked file.
 */
const marcarPrevia = async (raw, destino) => {
  const selo = `${raw}.previa.png`

  try {
    const { largura } = await probe(raw)
    await run(process.env.TIK_PYTHON || 'python3', [
      path.join(import.meta.dirname, 'marca_previa.py'),
      '--largura',
      String(largura),
      '--saida',
      selo
    ])
    const margem = Math.max(8, Math.round(largura * 0.037))

    await run(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-i',
        raw,
        '-i',
        selo,
        '-filter_complex',
        `[0:v][1:v]overlay=W-w-${margem}:${margem}:format=auto,format=yuv420p[v]`,
        '-map',
        '[v]',
        '-map',
        '0:a?',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '28',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_range',
        'tv',
        '-c:a',
        'copy',
        '-movflags',
        '+faststart',
        destino
      ],
      { maxBuffer: 16 * 1024 * 1024 }
    )
    rmSync(raw, { force: true })
  } catch (error) {
    rmSync(selo, { force: true })
    fail(
      `a marca da prévia não entrou: ${String(error?.message ?? error).slice(0, 300)}`
    )
  } finally {
    rmSync(selo, { force: true })
  }
}

/**
 * The loudness filter that brings a file's sound to the piece's level (two-pass loudnorm, the apptake
 * skill's build.sh: this is the measuring pass, the filter it answers is the second), or null when the
 * file has no sound to level (no track, or one that measures -inf).
 */
const nivelDe = async file => {
  const goal = `I=${lufs}:TP=-1.5:LRA=11`
  const { stdout: tracks } = await run('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'a',
    '-show_entries',
    'stream=index',
    '-of',
    'csv=p=0',
    file
  ])

  if (!tracks.trim()) return null

  const measured = await run(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostats',
      '-i',
      file,
      '-vn',
      '-af',
      `loudnorm=${goal}:print_format=json`,
      '-f',
      'null',
      '-'
    ],
    { maxBuffer: 16 * 1024 * 1024 }
  )
  const json = JSON.parse(measured.stderr.match(/\{\s*"input_i"[\s\S]*?\}/)[0])

  if (!Number.isFinite(Number(json.input_i))) return null

  return `loudnorm=${goal}:measured_I=${json.input_i}:measured_TP=${json.input_tp}:measured_LRA=${json.input_lra}:measured_thresh=${json.input_thresh}:offset=${json.target_offset}:linear=true`
}

// THE BUNDLE KEPT and this run`s own folder of temporaries: `pacote.mjs` (shared with `projeto_quadros.mjs`).
// Everything this render writes outside its outputs is born under `work` (TMPDIR points at it) and goes
// with the process, `fail()` included (it exits inside the `try`: the `finally` below never ran for it).
const work = pastaDaChamada('render-')
let navegadorAberto = null
try {
  const { bundle } = await load('@remotion/bundler')
  const { renderMedia, selectComposition, openBrowser } =
    await load('@remotion/renderer')
  const override = existsSync(path.join(project, 'webpack.mjs'))
    ? (await import(pathToFileURL(path.join(project, 'webpack.mjs')).href))
        .default
    : c => c

  emit({ tipo: 'andando', pct: 0, detalhe: 'Preparando o projeto' })
  // the template's own pre-render step, when it has one (collect the voice files, measure the
  // levels, mix the keystrokes): the render never uses stale data the agent forgot to rebuild
  if (existsSync(path.join(project, 'preparar.mjs'))) {
    try {
      await run('node', ['preparar.mjs'], {
        cwd: project,
        maxBuffer: 16 * 1024 * 1024
      })
    } catch (error) {
      fail(
        `preparar.mjs falhou: ${String(error.stderr || error.message).slice(-2000)}`
      )
    }
  }
  // One browser for the whole render (the selection, the fast path's passes, the frames), opened while
  // the bundle is made: each call opening its own was ~0,3 s a time, five times in a cut.
  const abrindo = openBrowser('chrome', { logLevel: 'error', ...gl3d }).catch(
    () => null
  )
  // no webpack cache: Remotion writes it into node_modules/.cache, which is the image's (read-only).
  // The BUNDLE itself is kept (header, "THE BUNDLE KEPT"): the same project again takes its copy.
  const bundleDir = path.join(work, 'bundle')
  const doGuardado = await pacoteEm({
    project,
    bundleDir,
    fazer: outDir =>
      bundle({
        entryPoint: entry,
        webpackOverride: override,
        outDir,
        enableCaching: false
      })
  })

  const serveUrl = bundleDir
  const navegador = await abrindo

  navegadorAberto = navegador

  const fecharNavegador = async () => {
    await navegadorAberto?.close({ silent: true }).catch(() => {})
    navegadorAberto = null
  }
  const doNavegador = navegador ? { puppeteerInstance: navegador } : {}
  /** The ground of a 3D piece with none (above, where it is used): `{fundo, luz}`, or `{erro}`. */
  const medirFundoDoObjeto = async () => {
    const pasta = path.join(work, 'fundo-do-objeto')

    try {
      const { renderFrames } = await load('@remotion/renderer')
      const transparente = await selectComposition({
        serveUrl,
        id: compositionId,
        ...doNavegador,
        inputProps
      })

      mkdirSync(pasta, { recursive: true })
      await renderFrames({
        composition: transparente,
        serveUrl,
        inputProps,
        ...doNavegador,
        ...gl3d,
        timeoutInMilliseconds: DELAY_RENDER_MS,
        imageFormat: 'png',
        outputDir: pasta,
        scale: 0.25,
        frameRange: [0, 0],
        concurrency: 1,
        onStart: () => {},
        onFrameUpdate: () => {}
      })
      const quadro = readdirSync(pasta).find(nome => nome.endsWith('.png'))

      if (!quadro) return { erro: 'o primeiro quadro não saiu' }
      const { stdout } = await run(process.env.TIK_PYTHON || 'python3', [
        path.join(import.meta.dirname, 'midia.py'),
        'fundo-do-objeto',
        '--entrada',
        path.join(pasta, quadro)
      ]).catch(error => ({ stdout: String(error?.stdout ?? '') }))
      const linha = JSON.parse(String(stdout).trim().split('\n').at(-1) || '{}')

      return linha.tipo === 'ok'
        ? linha.resultado
        : { erro: linha.erro?.mensagem ?? 'não medi o objeto' }
    } catch (error) {
      return { erro: String(error?.message ?? error).slice(0, 300) }
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  }

  marca(doGuardado ? 'bundle (guardado)' : 'bundle')
  // the document's media that are files of this machine go into the bundle's public/ (the page only
  // loads what its server serves); the copy the browser plays (`previa`) is never rendered
  let inputProps
  // the videos whose blurred ground ffmpeg made ("THE BLURRED GROUND, MADE ONCE"): `ok` says them
  const desfocadas = []
  // (CONTRATO_PEDIDOS 151) the stretches of a recording whose person this render cut: `ok` says them
  const recortadas = []
  // (CONTRATO_PEDIDOS 175) the stretches of a recording this render lit: `ok` says them
  const iluminadas = []
  if (document) {
    const midias = {}
    // the videos shown over their own blur, and the frame they fill
    const sobreODesfoque = midiasSobreODesfoque(document.peca)
    const quadro = QUADRO_DO_FORMATO[document.peca?.formato]
    for (const [id, midia] of Object.entries(
      document.midias && typeof document.midias === 'object'
        ? document.midias
        : {}
    )) {
      if (!midia || typeof midia !== 'object') continue
      const { previa: _, ...rest } = midia
      const url = typeof rest.url === 'string' ? rest.url : ''
      const local = url.startsWith('file://')
        ? fileURLToPath(url)
        : path.isAbsolute(url)
          ? url
          : null
      if (local) {
        if (!existsSync(local) || !statSync(local).isFile()) {
          fail(`a mídia "${id}" aponta para ${local}, que não existe`)
        }
        const rel = `midia/${id.replace(/[^\w.-]/g, '_')}${path.extname(local).toLowerCase()}`
        mkdirSync(path.join(bundleDir, 'public', 'midia'), { recursive: true })
        // (a link when the file is on the same disk, else a copy: a recording of an hour is hundreds of MB)
        try {
          linkSync(local, path.join(bundleDir, 'public', rel))
        } catch {
          copyFileSync(
            local,
            path.join(bundleDir, 'public', rel),
            constants.COPYFILE_FICLONE
          )
        }
        rest.url = rel
        // the frames Remotion extracts of a limited-range 8-bit 4:2:0 video reach the page darker (its
        // swscale tables; G4): the page undoes it on the media marked here (template `peca/cor.tsx`)
        if (rest.tipo === 'video' && (await faixaLimitada(local)))
          rest.faixaLimitada = true
      } else if (!url && typeof midia.previa === 'string') {
        // a document read before the API signed the file itself: the light copy is all there is
        rest.url = midia.previa
      }
      // the ground of a trecho over its own blur, made once by ffmpeg (the page stretches it): a file of this
      // machine (the station's renders) or of the project's public/ (the agent's own drafts and finals)
      const arquivo =
        local ??
        (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)
          ? path.join(bundleDir, 'public', url)
          : null)

      // (TIK_SEM_DESFOQUE_PRONTO=1: tests only, the page blurs as before, to compare the two)
      if (
        rest.tipo === 'video' &&
        quadro &&
        sobreODesfoque.has(id) &&
        arquivo &&
        existsSync(arquivo) &&
        process.env.TIK_SEM_DESFOQUE_PRONTO !== '1' &&
        (rest.faixaLimitada || (await faixaLimitada(arquivo)))
      ) {
        const relDesfoque = `midia/${id.replace(/[^\w.-]/g, '_')}.desfocado.mp4`

        mkdirSync(path.join(bundleDir, 'public', 'midia'), { recursive: true })
        if (
          await fazerDesfoque(
            arquivo,
            path.join(bundleDir, 'public', relDesfoque),
            quadro[0],
            quadro[1]
          )
        ) {
          rest.desfocado = relDesfoque
          desfocadas.push(id)
        }
      }
      midias[id] = rest
    }
    // (2026-12-08, CONTRATO_PEDIDOS 151) the person cut out: each cut with its file linked like a media, and the
    // stretches under a block no cut covers cut here (`pessoa_recortada.mjs`), into `recortes/` next to the output,
    // said in `ok` (`recortadas`: the caller keeps them in the project, so the next render cuts nothing); past
    // RECORTE_NO_RENDER_MAX_S of recording the render is refused (the time counts in the render's limit). A Prévia
    // (quick, free, drawn from the light copy) cuts nothing: a block with no cut yet is drawn without its effect
    const pessoa = ligarRecortes(
      { ...document, midias },
      {
        raiz: null,
        publica: path.join(bundleDir, 'public'),
        pasta: 'midia/recortes'
      }
    )
    if (pessoa.faltam.length && !previa) {
      if (segundosDe(pessoa.faltam) > RECORTE_NO_RENDER_MAX_S) {
        const recusa = recusaDaPessoa(pessoa.faltam)
        emit({ tipo: 'erro', erro: recusa })
        process.exit(1)
      }
      const pasta = path.join(path.dirname(output), 'recortes')
      for (const f of pessoa.faltam) {
        const url = pessoa.midias[f.midia]?.url
        const gravacao =
          typeof url === 'string' && !/^[a-z][a-z0-9+.-]*:/i.test(url)
            ? path.join(bundleDir, 'public', url)
            : null
        if (!gravacao || !existsSync(gravacao)) {
          fail(
            `a gravação "${f.midia}" não está nesta máquina: a pessoa de ${f.de.toFixed(1)} a ${f.ate.toFixed(1)} s não foi recortada`
          )
        }
        let feito
        try {
          feito = await recortarPedaco(gravacao, f, pasta)
        } catch (error) {
          fail(
            `a pessoa da gravação "${f.midia}" de ${f.de.toFixed(1)} a ${f.ate.toFixed(1)} s não foi recortada: ${error.message}`
          )
        }
        const rel = `midia/recortes/${path.basename(feito.arquivo)}`
        ligar(feito.arquivo, path.join(bundleDir, 'public', rel))
        const m = pessoa.midias[f.midia]
        pessoa.midias[f.midia] = {
          ...m,
          pessoaRecortada: [
            ...(m.pessoaRecortada ?? []),
            { de: feito.de, ate: feito.ate, url: rel }
          ]
        }
        recortadas.push({
          midia: f.midia,
          de: feito.de,
          ate: feito.ate,
          arquivo: path.relative(path.dirname(output), feito.arquivo)
        })
      }
      marca('recortes')
    }
    Object.assign(midias, pessoa.midias)
    // (2026-12-11, CONTRATO_PEDIDOS 175) the light made better: each lit stretch with its file linked like a media,
    // and the parts of the lit trechos no stretch covers lit here from the recording's recipe (`luz_feita.mjs`), into
    // `luzes/` next to the output, said in `ok` (`iluminadas`: the caller keeps them in the project, so the next
    // render lights nothing); past LUZ_NO_RENDER_MAX_S of recording the render is refused. A Prévia lights nothing:
    // a trecho with no lit stretch yet is drawn as the recording
    const luz = ligarLuzes(
      { ...document, midias },
      {
        raiz: null,
        publica: path.join(bundleDir, 'public'),
        pasta: 'midia/luz'
      }
    )
    if (luz.faltam.length && !previa) {
      if (segundosDeLuz(luz.faltam) > LUZ_NO_RENDER_MAX_S) {
        emit({ tipo: 'erro', erro: recusaDaLuz(luz.faltam) })
        process.exit(1)
      }
      const pasta = path.join(path.dirname(output), 'luzes')
      const grupos = new Map()
      for (const f of luz.faltam) {
        const chave = `${f.midia}\u0000${f.tipo}`
        grupos.set(chave, [...(grupos.get(chave) ?? []), f])
      }
      for (const pedacos of grupos.values()) {
        const { midia: id, tipo } = pedacos[0]
        const url = luz.midias[id]?.url
        const gravacao =
          typeof url === 'string' && !/^[a-z][a-z0-9+.-]*:/i.test(url)
            ? path.join(bundleDir, 'public', url)
            : null
        const receita = receitaDe(luz.midias[id])
        if (!gravacao || !existsSync(gravacao) || !receita) {
          fail(
            `a ${!receita ? 'receita da luz' : 'gravação'} de "${id}" não está nesta máquina: a luz de ${pedacos
              .map(p => `${p.de.toFixed(1)} a ${p.ate.toFixed(1)} s`)
              .join(', ')} não foi feita`
          )
        }
        let feitos
        try {
          feitos = await iluminarPedacos(
            gravacao,
            receita,
            tipo,
            pedacos,
            pasta
          )
        } catch (error) {
          fail(`a luz da gravação "${id}" não foi feita: ${error.message}`)
        }
        for (const feito of feitos) {
          const rel = `midia/luz/${path.basename(feito.arquivo)}`
          ligar(feito.arquivo, path.join(bundleDir, 'public', rel))
          const m = luz.midias[id]
          luz.midias[id] = {
            ...m,
            luz: {
              ...m.luz,
              feitas: [
                ...(m.luz?.feitas ?? []),
                { tipo, de: feito.de, ate: feito.ate, url: rel }
              ]
            }
          }
          iluminadas.push({
            midia: id,
            tipo,
            de: feito.de,
            ate: feito.ate,
            arquivo: path.relative(path.dirname(output), feito.arquivo)
          })
        }
      }
      marca('luzes')
    }
    Object.assign(midias, luz.midias)
    // (H1) the catalogue families a slides piece over this video is written in, with their files
    const faces = facesEmDados(document.pecas)
    inputProps = {
      ...document,
      midias,
      ...(faces.length ? { faces } : {}),
      estrito: true,
      audio: 'full'
    }
  }
  marca('midias')
  // (2026-12-12, the owner: "pode ser a opção B") the 3D piece with no ground (`objeto3d.mjs`): an mp4 has no
  // transparency and came out on black whatever the product. Its first frame is drawn small with its alpha, and
  // the ground `midia.py fundo-do-objeto` picks from what it draws goes under the whole video: a light product
  // on a dark ground, a dark one on a light ground. A loop never (no 3D piece is one); nothing measured = as before.
  let fundoDoObjeto = null
  if (inputProps && !laco && fundoPeloObjeto(document.peca)) {
    fundoDoObjeto = await medirFundoDoObjeto()
    if (fundoDoObjeto?.fundo)
      inputProps = {
        ...inputProps,
        peca: { ...inputProps.peca, fundo: fundoDoObjeto.fundo }
      }
    marca('fundo do objeto')
  }
  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    ...doNavegador,
    ...(inputProps ? { inputProps } : {})
  })
  marca('selecionar')
  const raw = path.join(work, 'render.mp4')
  // (the fast path levels the sound itself, beside the picture: `raw` is then the finished file)
  let nivelado = false
  const loaded = new Set()
  // a draft's probe (the template's sonda.ts): frame → the texts covered and by what, the texts typing
  const covered = new Map()
  const clipped = new Map()
  const typing = new Map()
  const sizes = new Map()
  // the frames the page sampled (every PROBE_EVERY-th logs, found or not): 0 = nothing was measured
  const sampled = new Set()
  let last = -1
  const frameRange = values.quadros
    ? values.quadros.split('-').map(Number)
    : null
  // what a loop's files say besides the file itself (the sticker's rung)
  let figurinha = null
  // the fast path's own facts, when it ran (the header's "FAST PATH")
  let rapido = null
  let lento = null
  // (2026-12-22) the fast path given up: its passes still running stop, and say no more progress
  let largarRapido = () => {}

  /**
   * The header's "FAST PATH": writes `raw` (picture + sound, before the loudness pass) and answers its
   * facts, or answers null with `lento` = why the piece goes the usual way. Never throws for the piece.
   */
  async function fastPath() {
    // what the document itself already says (no browser is opened to hear it); whether the piece qualifies is the
    // template's own rule (`foraDoCaminhoRapido`), told in the layers' pass
    const naPeca = lista =>
      Array.isArray(lista) && lista.some(item => item && item.off !== true)

    // (2026-11-27, owner: "sim" to the fast path with music and sound effects) a music or an effect is only
    // sound: the picture goes the fast way as ever, and the sound is the WHOLE piece's, mixed by the template
    // (`trilhaDaPeca`); 50 of the 57 videos rendered 11-14 → 11-27 had one and went the usual way for it alone
    // (2026-11-29, CONTRATO_PEDIDOS 134) a TV bleep too: the recording's sound cut from the file (`cortarSom`) would
    // keep the word and never play the tone; the template's mix silences the stretch and plays it
    const comTrilha =
      naPeca(document.peca.musicas) ||
      naPeca(document.peca.efeitos) ||
      naPeca(document.peca.bipes)
    const { renderFrames, renderMedia, makeCancelSignal } =
      await load('@remotion/renderer')
    const fps = composition.fps
    const total = composition.durationInFrames
    const W = composition.width
    const H = composition.height
    const camada = { ...inputProps, soCartoes: true, audio: 'sfx' }
    // (the props a composition draws with are the ones it was SELECTED with. The layers' compositions are
    // the piece's with their own props, size and length, written here: selecting each again opened a
    // browser tab and ran the template's metadata for ~0,3 s a time)
    const composicaoDe = (props, mais = {}) => ({
      ...composition,
      ...mais,
      props: { ...composition.props, ...props }
    })
    const lidos = new Map()
    const { cancelSignal, cancel } = makeCancelSignal()
    let largado = false
    let fora = null

    largarRapido = () => {
      largado = true
      cancel()
    }
    // the recording's piece of every frame (the first frame's line says all of them: only the timeline's
    // arithmetic), and the sound, started the moment they are known: it is cut, measured and levelled
    // beside the two passes of the picture, never after them
    let recortes = null
    let desfoque = null
    let som = null
    // the videos on top of every frame, from below, and what does not change in each (the header's "OVERLAYS")
    let sobres = null
    let fixos = null
    // (2026-11-27) the frames only the page draws, whole ("THE PAGE'S FRAMES"): [de, ate) ranges of the piece
    let faixasDaPagina = []

    // (2026-12-12, CONTRATO_PEDIDOS 175) the lit file a frame's picture comes from (the template's `recorteDoQuadro`,
    // `luz.url`) goes by its own id, `luz:<url>`: measured and read like a media
    const DA_LUZ = 'luz:'
    // where each media's file is: the bundle's copy, or the link the document gave
    const arquivoDe = id => {
      const url = id.startsWith(DA_LUZ)
        ? id.slice(DA_LUZ.length)
        : inputProps.midias?.[id]?.url

      if (typeof url !== 'string' || !url) return null
      if (/^https?:\/\//i.test(url)) return url

      const local = path.join(bundleDir, 'public', url)

      return existsSync(local) ? local : null
    }
    // (2026-11-27) `b` is `a`'s file `n` frames later at `a`'s speed: a stretch played on, never a jump (at a speed
    // other than 1 the next trecho starts on a frame of the file, not where the last one's frames would fall)
    const velocidadeDe = r => r.velocidade ?? 1
    const segue = (a, b, n) =>
      velocidadeDe(a) === velocidadeDe(b) &&
      Math.abs(b.segundo - (a.segundo + (n * velocidadeDe(a)) / fps)) < 1e-3
    const tamanhos = new Map()
    const medirMidias = async ids => {
      for (const id of ids)
        if (!tamanhos.has(id)) tamanhos.set(id, await probeMedia(arquivoDe(id)))
    }

    /**
     * The sound of a piece with music or sound effects, into `cru` (PCM): the WHOLE composition's sound, by the
     * same Remotion and the same template as the usual way (the recording's stretches with their volumes and
     * ramps, each music with its fades and its turns, each effect at its moment and gain), so the mix is the
     * usual way's own, never a second copy of it here. An audio codec is a render with no picture (Remotion:
     * `imageFormat: 'none'`): no frame is drawn, no video decoded, the sounds only.
     */
    const trilhaDaPeca = async cru => {
      // (2026-11-28, measured on the Clomid: with the whole composition this pass took 150–250 s, the page still
      // fetching every recording frame its <OffthreadVideo> shows) the composition as the fast path's own passes
      // draw it, `soCartoes`: the recording's sound only (Gravacao.tsx `semImagem` keeps `Sons`, the same
      // <Audio> of every trecho the usual way plays), the music and the effects, and no picture of any video
      const trilha = { ...inputProps, soCartoes: true, audio: 'full' }

      await renderMedia({
        composition: composicaoDe(trilha),
        serveUrl,
        inputProps: trilha,
        ...doNavegador,
        codec: 'wav',
        outputLocation: cru,
        timeoutInMilliseconds: DELAY_RENDER_MS,
        concurrency: Number(values.concorrencia),
        offthreadVideoCacheSizeInBytes: VIDEO_CACHE_BYTES,
        logLevel: 'error',
        cancelSignal,
        // the music and effect files reached the video (the conferência's `entradas`)
        onDownload: src => {
          loaded.add(src)
        }
      })
    }

    /** The sound of the piece: each stretch of the file with its volume and ramps, joined (PCM) — or, with
        music or effects, the whole piece's (`trilhaDaPeca`) — then brought to the piece's loudness exactly
        as the usual way does (`nivelDe`). Answers the file. */
    const fazerSom = async () => {
      const cru = path.join(work, 'som.wav')
      const pronto = path.join(work, 'som.m4a')

      // (2026-11-27) a trecho at another speed: its sound is stretched by the template's own mix too (`cortarSom`
      // cuts the file at its own pace)
      if (comTrilha || recortes.some(r => velocidadeDe(r) !== 1))
        await trilhaDaPeca(cru)
      else await cortarSom(cru)

      return nivelar(cru, pronto)
    }

    /** The recording's own sound, cut from the file: each stretch with its volume and ramps, joined (PCM). */
    const cortarSom = async cru => {
      const falas = []

      for (const r of recortes) {
        const fala = falas.at(-1)

        if (
          fala &&
          fala.r.midia === r.midia &&
          fala.r.volume === r.volume &&
          segue(fala.r, r, fala.n)
        )
          fala.n++
        else falas.push({ r, n: 1 })
      }

      await medirMidias(new Set(falas.map(fala => fala.r.midia)))

      const entradas = falas.flatMap(fala => {
        const dur = (fala.n / fps).toFixed(6)

        return tamanhos.get(fala.r.midia).som
          ? [
              '-ss',
              fala.r.segundo.toFixed(5),
              '-t',
              dur,
              '-i',
              arquivoDe(fala.r.midia)
            ]
          : ['-f', 'lavfi', '-t', dur, '-i', 'anullsrc=r=48000:cl=stereo']
      })
      const cadeias = falas.map((fala, i) => {
        const dur = fala.n / fps
        const rampa = Math.min(SOUND_RAMP_S, dur / 2)

        return (
          `[${i}:a:0]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${dur.toFixed(6)},atrim=0:${dur.toFixed(6)},` +
          `volume=${(Math.max(0, fala.r.volume) / 100).toFixed(4)},` +
          `afade=t=in:d=${rampa.toFixed(4)},afade=t=out:st=${Math.max(0, dur - rampa).toFixed(4)}:d=${rampa.toFixed(4)}[a${i}]`
        )
      })
      // (PCM between the cut and the level: an AAC here was a second lossy pass, and ffmpeg took 6 s to
      // write it from the recording against 0,1 s for the same sound as PCM, measured 2026-11-11)
      await run(
        'ffmpeg',
        [
          '-v',
          'error',
          '-y',
          ...entradas,
          '-filter_complex',
          `${cadeias.join(';')};${falas.map((_, i) => `[a${i}]`).join('')}concat=n=${falas.length}:v=0:a=1[a]`,
          '-map',
          '[a]',
          '-c:a',
          'pcm_s16le',
          cru
        ],
        { cwd: work, maxBuffer: 16 * 1024 * 1024 }
      )
    }

    /** `cru` brought to the piece's loudness exactly as the usual way does; silence when it has none. */
    const nivelar = async (cru, pronto) => {
      const filtro = await nivelDe(cru)

      await run(
        'ffmpeg',
        filtro
          ? [
              '-v',
              'error',
              '-y',
              '-i',
              cru,
              '-af',
              filtro,
              ...SOM_FINAL,
              pronto
            ]
          : [
              '-v',
              'error',
              '-y',
              '-f',
              'lavfi',
              '-t',
              (total / fps).toFixed(6),
              '-i',
              'anullsrc=r=48000:cl=stereo',
              ...SOM_FINAL,
              pronto
            ],
        { maxBuffer: 16 * 1024 * 1024 }
      )
      marca('(som, ao lado)')

      return pronto
    }

    try {
      await renderFrames({
        composition: composicaoDe(camada),
        serveUrl,
        inputProps: camada,
        ...doNavegador,
        imageFormat: 'none',
        // (the page's lines are read by `onBrowserLog`; never echoed into this engine's NDJSON)
        logLevel: 'error',
        outputDir: null,
        muted: true,
        // (nothing is drawn nor decoded in this pass: more tabs cost little and shorten it)
        concurrency: Math.max(FAST_TABS, Number(values.concorrencia)),
        envVariables: { TIK_CAMADA: '1' },
        cancelSignal,
        onStart: () => {},
        onFrameUpdate: done => {
          const pct = Math.floor((done / total) * 15)

          if (pct > last) {
            last = pct
            emit({ tipo: 'andando', pct, detalhe: `Renderizando ${pct}%` })
          }
        },
        onBrowserLog: log => {
          if (!log.text.startsWith('TIK_CAMADA ')) return

          try {
            const linha = JSON.parse(log.text.slice('TIK_CAMADA '.length))

            if (linha.fora && !fora) {
              fora = String(linha.fora)
              cancel()
            } else lidos.set(linha.q, linha)

            if (!fora && !recortes && Array.isArray(linha.rs)) {
              // (a template of before the videos on top says none: it sends a piece with one the usual way itself)
              const ss = linha.ss ?? Array.from({ length: total }, () => [])
              const sd = linha.sd ?? {}

              if (
                linha.rs.length === total &&
                linha.rs.every(
                  r =>
                    r &&
                    arquivoDe(r.midia) &&
                    (!r.luz?.url || arquivoDe(DA_LUZ + r.luz.url))
                ) &&
                Array.isArray(ss) &&
                ss.length === total &&
                ss.every(
                  lista =>
                    Array.isArray(lista) &&
                    lista.every(d => arquivoDe(d.m) && sd[d.s])
                )
              ) {
                recortes = linha.rs
                desfoque = linha.desfoque ?? null
                sobres = ss
                fixos = sd
                faixasDaPagina = Array.isArray(linha.nav) ? linha.nav : []
                som = fazerSom().catch(error => ({ erro: error }))
              } else if (!fora) {
                fora = 'uma mídia da peça não é um arquivo que o ffmpeg leia'
                cancel()
              }
            }
          } catch {
            // a line that is not ours
          }
        }
      })
    } catch (error) {
      lento =
        fora ??
        `a passada das camadas falhou: ${String(error?.message ?? error).split('\n')[0]}`

      return null
    }

    if (fora) return ((lento = fora), null)
    marca('passada sem foto')

    const quadros = Array.from({ length: total }, (_, q) => lidos.get(q))

    if (!recortes || quadros.some(q => !q || typeof q.d !== 'string'))
      return (
        (lento = `nem todo quadro disse a camada dele (${quadros.filter(Boolean).length} de ${total}; o primeiro que falta: ${quadros.findIndex(q => !q || typeof q.d !== 'string')})`),
        null
      )

    // THE PAGE'S FRAMES (2026-11-27). A few frames of a piece hold what the cards' layer cannot carry (the
    // template's `quadrosDoNavegador`: a film burn or a light leak, blended with the frame UNDER them; the blur of a
    // strong punch): those frames are drawn WHOLE by the page, the very one of the usual way (`renderFrames` of the
    // piece's own composition, over its frame range), and spliced between the recording's pieces, frame for frame;
    // the sound is still made once, for the whole piece. Their cards are drawn with them: no picture of the layer.
    const naPagina = new Set(
      faixasDaPagina.flatMap(([de, ate]) =>
        Array.from({ length: Math.max(0, ate - de) }, (_, k) => de + k)
      )
    )
    // the frames where the cards change (the first one always, and the first after the browser's)
    const mudam = quadros
      .map((q, i) =>
        !naPagina.has(i) &&
        (i === 0 || q.d !== quadros[i - 1].d || naPagina.has(i - 1))
          ? i
          : -1
      )
      .filter(i => i >= 0)
    // THE BAND. Each frame said the box of what its cards paint (the template's `caixaPintada`). A caption
    // lives in a strip of the frame, and both the screenshot and the overlay cost by the pixel: the frames
    // whose box fits in ONE band (the one that makes the whole cheapest) are drawn and laid over the
    // recording as that band only; the others (a title crossing the frame on its way in, a full screen)
    // as the whole frame. The film is cut in EPOCHS, runs of frames of one kind: each is encoded on its
    // own, with its own pictures.
    const even = n => Math.max(2, Math.round(n / 2) * 2)
    const caixas = quadros.map((q, i) =>
      Array.isArray(q.b) && !naPagina.has(i) ? q.b : null
    )
    const semCartoes = caixas.every(b => !b)
    const inteiro = W * H
    const area = b => (b ? (b[2] - b[0]) * (b[3] - b[1]) : 0)
    const dentro = (b, B) =>
      !b || (b[0] >= B[0] && b[1] >= B[1] && b[2] <= B[2] && b[3] <= B[3])
    let banda = null

    if (!semCartoes) {
      // the distinct boxes of the frames that change, each with how many frames it is
      const distintas = new Map()

      for (const q of mudam) {
        const b = caixas[q]

        if (!b) continue

        const chave = b.join(',')
        const tem = distintas.get(chave)

        if (tem) tem.n++
        else distintas.set(chave, { b, n: 1 })
      }

      const lista = [...distintas.values()]
      // candidate bands: what fits between a top and a bottom taken from the boxes (on a 16 px grid)
      const grade = n => Math.round(n / 16) * 16
      const topos = [...new Set(lista.map(c => grade(c.b[1])))].slice(0, 80)
      const pes = [...new Set(lista.map(c => grade(c.b[3])))].slice(0, 80)
      let melhor = { custo: mudam.length, B: null }

      for (const topo of topos)
        for (const pe of pes) {
          if (pe <= topo) continue

          const membros = lista.filter(
            c => c.b[1] >= topo - 8 && c.b[3] <= pe + 8
          )

          if (!membros.length) continue

          const B = membros.reduce(
            (u, c) => [
              Math.min(u[0], c.b[0]),
              Math.min(u[1], c.b[1]),
              Math.max(u[2], c.b[2]),
              Math.max(u[3], c.b[3])
            ],
            [...membros[0].b]
          )
          const n = lista
            .filter(c => dentro(c.b, B))
            .reduce((soma, c) => soma + c.n, 0)
          const vazios = mudam.filter(q => !caixas[q]).length
          const custo =
            ((n + vazios) * area(B)) / inteiro + (mudam.length - n - vazios)

          if (custo < melhor.custo) melhor = { custo, B }
        }

      if (melhor.B && area(melhor.B) < inteiro * FAST_BAND_MAX) {
        const x = Math.max(0, Math.floor(melhor.B[0] / 2) * 2)
        const y = Math.max(0, Math.floor(melhor.B[1] / 2) * 2)

        banda = {
          x,
          y,
          l: Math.min(W, Math.ceil(melhor.B[2] / 2) * 2) - x,
          a: Math.min(H, Math.ceil(melhor.B[3] / 2) * 2) - y
        }
      }
    }

    // the epochs: runs of frames that fit the band, and runs that do not (a run in the band shorter than
    // half a second is not worth a piece of its own)
    const naBanda = caixas.map(
      b =>
        !!banda &&
        dentro(b, [banda.x, banda.y, banda.x + banda.l, banda.y + banda.a])
    )

    // (the page's frames are not the layer's: they go with the epoch they stand in)
    for (let q = 1; q < total; q++)
      if (naPagina.has(q)) naBanda[q] = naBanda[q - 1]
    let epocas = []

    for (let q = 0; q < total; q++) {
      const epoca = epocas.at(-1)

      if (epoca && epoca.naBanda === naBanda[q]) epoca.n++
      else epocas.push({ de: q, n: 1, naBanda: naBanda[q] })
    }

    epocas = epocas.reduce((lista, epoca) => {
      const curta = epoca.naBanda && epoca.n < FAST_EPOCH_MIN
      const antes = lista.at(-1)
      const nova = { ...epoca, naBanda: curta ? false : epoca.naBanda }

      if (antes && antes.naBanda === nova.naBanda) antes.n += nova.n
      else lista.push(nova)

      return lista
    }, [])

    if (epocas.length > FAST_MAX_EPOCHS)
      epocas = [{ de: 0, n: total, naBanda: false }]

    // each epoch's pictures: its first frame, and every frame of it where the cards change
    for (const epoca of epocas)
      epoca.quadros = [
        epoca.de,
        ...mudam.filter(q => q > epoca.de && q < epoca.de + epoca.n)
      ]

    const fotosDe = sim =>
      epocas
        .filter(epoca => epoca.naBanda === sim)
        .reduce((soma, epoca) => soma + epoca.quadros.length, 0)
    const fotos = semCartoes ? 0 : fotosDe(true) + fotosDe(false)
    // what the fast way costs, in frames of the usual way: the cards' pictures × the share of the frame each
    // one is × FAST_CARD_SHARE, and the page's frames whole
    const custo =
      (semCartoes
        ? 0
        : ((fotosDe(true) * (banda ? banda.l * banda.a : 0)) / inteiro +
            fotosDe(false)) *
          FAST_CARD_SHARE) + naPagina.size

    if (process.env.TIK_TEMPOS === '1')
      process.stderr.write(
        `TIK_FAIXA ${JSON.stringify({ banda, epocas: epocas.map(e => [e.de, e.n, e.naBanda, e.quadros.length]), custo })}\n`
      )

    if (custo >= total)
      return (
        (lento = `os cartões mudam em ${mudam.length} de ${total} quadros${banda && fotosDe(true) ? `, ${fotosDe(true)} deles numa faixa de ${banda.l}×${banda.a} px` : ''}${naPagina.size ? `, e ${naPagina.size} quadros são da página` : ''} (desenhar isso em camadas não é mais rápido)`),
        null
      )

    try {
      // 2. the cards, only where they change: the band's pictures and the whole-frame ones, side by side
      const desenhar = async (pasta, quadrosDaCamada, daFaixa, andar) => {
        const props = {
          ...camada,
          quadros: quadrosDaCamada,
          ...(daFaixa ? { faixa: daFaixa } : {})
        }

        mkdirSync(pasta, { recursive: true })

        if (!quadrosDaCamada.length) return []

        await renderFrames({
          composition: composicaoDe(props, {
            durationInFrames: quadrosDaCamada.length,
            width: daFaixa?.l ?? W,
            height: daFaixa?.a ?? H
          }),
          serveUrl,
          inputProps: props,
          ...doNavegador,
          imageFormat: 'png',
          logLevel: 'error',
          outputDir: pasta,
          muted: true,
          cancelSignal,
          concurrency: Math.max(
            Number(values.concorrencia),
            // (a band is light: a long run of them gets more tabs than whole frames do)
            daFaixa && quadrosDaCamada.length > 100 ? FAST_TABS : 0
          ),
          onStart: () => {},
          onFrameUpdate: andar ?? (() => {})
        })

        return readdirSync(pasta)
          .filter(name => name.endsWith('.png'))
          .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
          .map(name => path.join(pasta, name))
      }
      const quadrosDe = sim =>
        epocas
          .filter(epoca => epoca.naBanda === sim)
          .flatMap(epoca => epoca.quadros)
      // A LAYER: the pictures of every epoch of one kind (the band's, or the whole-frame ones), drawn by
      // one run into one folder in the epochs' order (`element-<n>.png`, Remotion's own names). The
      // recording's pieces do not wait for the run to end: each starts when ITS pictures are on disk
      // (`prontoAte`), so the encoder works while the browser still draws the rest.
      const feitas = new Map()
      const acordar = c => {
        c.espera = c.espera.filter(quem => {
          if (c.erro) quem.reject(c.erro)
          else if (c.ate >= quem.ate) quem.resolve()
          else return true

          return false
        })
      }
      const prontoAte = (c, ate) =>
        c.erro
          ? Promise.reject(c.erro)
          : c.ate >= Math.min(ate, c.lista.length)
            ? Promise.resolve()
            : new Promise((resolve, reject) =>
                c.espera.push({
                  ate: Math.min(ate, c.lista.length),
                  resolve,
                  reject
                })
              )
      const camadaDe = (nome, sim, daFaixa) => {
        const lista = quadrosDe(sim)
        const pasta = path.join(work, `c-${nome}`)
        const c = {
          nome,
          lista,
          padrao: path.join(
            pasta,
            `element-%0${String(Math.max(0, lista.length - 1)).length}d.png`
          ),
          feito: new Array(lista.length).fill(false),
          // every picture before `ate` is on disk
          ate: 0,
          espera: [],
          erro: null
        }
        let base = 0

        for (const epoca of epocas) {
          if (epoca.naBanda !== sim) continue

          epoca.camada = c
          epoca.base = base
          base += epoca.quadros.length
        }

        c.fim = desenhar(pasta, lista, daFaixa, (done, indice) => {
          c.feito[indice] = true
          while (c.ate < lista.length && c.feito[c.ate]) c.ate++
          acordar(c)
          feitas.set(nome, done)

          if (largado) return

          const pct =
            15 +
            Math.floor(
              ([...feitas.values()].reduce((a, b) => a + b, 0) / fotos) * 30
            )

          if (pct > last && pct <= 45) {
            last = pct
            emit({ tipo: 'andando', pct, detalhe: `Renderizando ${pct}%` })
          }
        }).then(
          arquivos => {
            if (arquivos.length !== lista.length)
              throw new Error(
                `saíram ${arquivos.length} de ${lista.length} quadros dos cartões`
              )

            c.ate = lista.length
            acordar(c)
          },
          error => {
            c.erro = error
            acordar(c)
          }
        )

        return c
      }
      // (settles when the band is decided: true, or the cards drawn again on the whole frame)
      let decidida = Promise.resolve()
      let camadas = []

      if (!semCartoes) {
        // The band is trusted only after ONE whole frame is checked against it: the frame of the band's
        // epochs whose own box is the largest, drawn whole beside the band's pictures. Anything painted
        // outside the band there (a shadow longer than the template's sum, a drawing no rule saw): every
        // card is drawn on the whole frame. Never a card cut for speed.
        const daBanda = quadrosDe(true)
        const maior = daBanda.reduce(
          (m, q) => (area(caixas[q]) > area(caixas[m]) ? q : m),
          daBanda[0] ?? 0
        )

        camadas = [
          camadaDe('banda', true, banda),
          camadaDe('inteiro', false, null)
        ]

        const sobra = daBanda.length
          ? desenhar(path.join(work, 'confere'), [maior], null).then(
              async ([arquivo]) => {
                // the alpha of the whole frame, outside the band: its four sides, each measured
                const lados = [
                  [W, banda.y, 0, 0],
                  [W, H - banda.y - banda.a, 0, banda.y + banda.a],
                  [banda.x, banda.a, 0, banda.y],
                  [W - banda.x - banda.l, banda.a, banda.x + banda.l, banda.y]
                ].filter(([l, a]) => l > 0 && a > 0)

                if (!lados.length) return 0

                const { stderr } = await run(
                  'ffmpeg',
                  [
                    '-v',
                    'info',
                    '-nostats',
                    '-i',
                    arquivo,
                    '-filter_complex',
                    `[0:v]format=rgba,alphaextract,format=gray,split=${lados.length}${lados.map((_, i) => `[l${i}]`).join('')};` +
                      lados
                        .map(
                          ([l, a, x, y], i) =>
                            `[l${i}]crop=${l}:${a}:${x}:${y},signalstats,metadata=print:key=lavfi.signalstats.YMAX[o${i}]`
                        )
                        .join(';'),
                    ...lados.flatMap((_, i) => [
                      '-map',
                      `[o${i}]`,
                      '-f',
                      'null',
                      '-'
                    ])
                  ],
                  { maxBuffer: 4 * 1024 * 1024 }
                ).catch(error => ({ stderr: String(error.stderr ?? '') }))
                const lidos = [...stderr.matchAll(/YMAX=(\d+)/g)].map(m =>
                  Number(m[1])
                )

                // (a side that was not measured is a band not proven)
                return lidos.length === lados.length ? Math.max(...lidos) : 255
              }
            )
          : Promise.resolve(0)

        decidida = sobra.then(async alfa => {
          // (alpha above a hair outside the band: something is painted there)
          if (alfa <= FAST_BAND_ALPHA) return

          await Promise.all(camadas.map(c => c.fim))

          for (const epoca of epocas) epoca.naBanda = false

          if (fotos * FAST_CARD_SHARE + naPagina.size >= total)
            throw new Error(
              `os cartões pintam fora da faixa medida e mudam em ${mudam.length} quadros`
            )

          camadas = [camadaDe('de-novo', false, null)]
        })
        // (a rejection is heard by the pieces that wait for it)
        decidida.catch(() => {})
      }

      // (2026-12-12, CONTRATO_PEDIDOS 175; the owner: "temos que ensinar já agora") THE LIGHT MADE BETTER. A frame of a
      // lit trecho says its picture apart (`luz`: the lit file and ITS second, the page's own arithmetic,
      // `imagemDaLuzNoQuadro`; a hole no lit stretch covers: the recording at the page's second). The picture is read
      // from there, its rectangle brought from the recording's pixels to the lit file's (the page stretches the file
      // into the same box: `objectFit: fill`); the sound stays the recording's (`recortes`, cut above)
      const luzes = [
        ...new Set(
          recortes.flatMap(r => (r.luz?.url ? [DA_LUZ + r.luz.url] : []))
        )
      ]

      await medirMidias(luzes)

      const deQuem = new Map(
        recortes.flatMap(r =>
          r.luz?.url ? [[DA_LUZ + r.luz.url, r.midia]] : []
        )
      )

      for (const id of luzes) {
        const feita = tamanhos.get(id)
        const midia = inputProps.midias[deQuem.get(id)]

        if (
          !(midia?.largura && midia?.altura) ||
          Math.abs(
            (feita.largura / feita.altura) * (midia.altura / midia.largura) - 1
          ) > 0.01
        )
          return (
            (lento = `a luz feita "${id.slice(DA_LUZ.length)}" tem ${feita.largura}×${feita.altura} e a gravação ${midia?.largura}×${midia?.altura}`),
            null
          )
      }

      const figuras = recortes.map(r => {
        if (!r.luz) return r
        if (!r.luz.url) return { ...r, segundo: r.luz.segundo }

        const id = DA_LUZ + r.luz.url
        const feita = tamanhos.get(id)
        const midia = inputProps.midias[r.midia]
        const kx = feita.largura / midia.largura
        const ky = feita.altura / midia.altura

        return {
          ...r,
          midia: id,
          segundo: r.luz.segundo,
          x: r.x * kx,
          y: r.y * ky,
          l: r.l * kx,
          a: r.a * ky
        }
      })

      // 3. the recording: one stretch per framing, straight from the file (a lit frame: from its lit file)
      const mesmoArquivo = (a, b) =>
        a.midia === b.midia &&
        a.volume === b.volume &&
        JSON.stringify(a.caixa ?? null) === JSON.stringify(b.caixa ?? null)
      const igual = (a, b) =>
        mesmoArquivo(a, b) &&
        a.x === b.x &&
        a.y === b.y &&
        a.l === b.l &&
        a.a === b.a
      // (2026-11-27) A CAMERA THAT MOVES (a zoom on its way there or back, the punch of a cut settling): its
      // window changes on every frame. A stretch of the file played on whose window moves somewhere is ONE plan
      // (`anda`) drawn frame by frame with each frame's own window, exactly (`janelaExata`); a stretch whose
      // window only jumps (a zoom that cuts in) is a plan per framing, as before.
      const corridas = []

      figuras.forEach((r, i) => {
        const corrida = corridas.at(-1)

        if (
          corrida &&
          mesmoArquivo(corrida.r, r) &&
          segue(corrida.r, r, corrida.n)
        )
          corrida.n++
        else corridas.push({ r, de: i, n: 1 })
      })

      const planos = corridas.flatMap(corrida => {
        const janelas = figuras.slice(corrida.de, corrida.de + corrida.n)

        if (
          janelas.some(
            (r, k) =>
              k >= 2 &&
              !igual(janelas[k - 1], r) &&
              !igual(janelas[k - 2], janelas[k - 1])
          )
        )
          return [
            {
              ...corrida,
              anda: true,
              // (stretched 2× or more somewhere: the cleaned and sharpened chain for the whole plan, no pop midway)
              pequena: janelas.some(r => H / r.a >= SMALL_SOURCE_FACTOR)
            }
          ]

        const deEnquadramento = []

        janelas.forEach((r, k) => {
          const plano = deEnquadramento.at(-1)

          if (plano && igual(plano.r, r)) plano.n++
          else deEnquadramento.push({ r, de: corrida.de + k, n: 1 })
        })

        return deEnquadramento
      })

      // (2026-11-27) The page's frames beside a stretch the fast path cleans and sharpens (a file stretched 2× or more,
      // which the page draws plain): the sharpness would step at both ends of them (measured: 3,3 on ffmpeg's frames,
      // 2,2 on the page's, 2,5 all along the usual way). The usual way. (A split screen's box is drawn plain, and
      // since its band fades as the page's, a burn on its cut splices within 0,9 at 54×96, 39 dB: it goes.)
      const limpa = q => {
        const plano = planos.find(p => q >= p.de && q < p.de + p.n)

        return (
          !!plano &&
          !plano.r.caixa &&
          (plano.anda ? plano.pequena : H / plano.r.a >= SMALL_SOURCE_FACTOR)
        )
      }

      if (
        faixasDaPagina.some(
          ([de, ate]) =>
            (de > 0 && limpa(de - 1)) || (ate < total && limpa(ate))
        )
      )
        return (
          (lento =
            'os quadros da página ficariam ao lado de uma gravação esticada, que o caminho rápido limpa e realça'),
          null
        )

      const usadas = [...new Set(figuras.map(r => r.midia))]

      await medirMidias(usadas)

      for (const id of usadas) {
        const cor = tamanhos.get(id).cor

        if (!cor)
          return (
            (lento = `a cor da mídia "${id}" (${tamanhos.get(id).corDita}) pede o caminho de sempre`),
            null
          )
      }

      // the videos on top (the header's "OVERLAYS"): only what was proven equal to the page goes this way
      const porCima = [...new Set(sobres.flat().map(d => d.m))]

      await medirMidias(porCima)

      for (const id of porCima) {
        const fonte = tamanhos.get(id)
        const midia = inputProps.midias[id]

        // (proven: 8 bits, 4:2:0, limited range, no HDR curve, what `peca/cor.tsx` mends on the page)
        if (!fonte.cor || !(await faixaLimitada(arquivoDe(id))))
          return (
            (lento = `a cor do vídeo por cima "${id}" (${fonte.corDita}) pede o caminho de sempre`),
            null
          )
        // the page cut the file by the document's size (`c`): the file must have that shape
        if (
          Math.abs(
            (fonte.largura / fonte.altura) * (midia.altura / midia.largura) - 1
          ) > 0.005
        )
          return (
            (lento = `o vídeo por cima "${id}" tem ${fonte.largura}×${fonte.altura} e o documento diz ${midia.largura}×${midia.altura}`),
            null
          )
      }
      for (const [id, fixo] of Object.entries(fixos)) {
        const desenhos = sobres.flat().filter(d => d.s === id)

        if (fixo.f && filtroRgb(fixo.f) === null)
          return (
            (lento = `o filtro do vídeo por cima ${id} (${fixo.f}) pede o caminho de sempre`),
            null
          )
        // (a block that fades or changes size is drawn by the page: the masks are of the block at rest)
        if (
          desenhos.some(
            d =>
              d.o !== 1 ||
              d.b[2] !== desenhos[0].b[2] ||
              d.b[3] !== desenhos[0].b[3]
          )
        )
          return (
            (lento = `o vídeo por cima ${id} muda de tamanho ou de opacidade`),
            null
          )
      }

      // A long stretch is encoded in pieces, several at a time (the scaler and the overlay are one thread
      // each; x264 at `veryfast` leaves cores idle): each piece is a stretch of its own, cut from the file
      // at its own second.
      const aoMesmoTempo = Math.max(
        1,
        Math.min(FAST_PARTS, Math.floor(os.availableParallelism() / 2))
      )
      const alvo = Math.max(FAST_PART_MIN, Math.ceil(total / aoMesmoTempo))
      // (a piece is of ONE framing and ONE epoch: cut where either changes, then into pieces of `alvo`)
      const pedacosDosPlanos = planos.flatMap(plano =>
        epocas.flatMap((epoca, e) => {
          const de = Math.max(plano.de, epoca.de)
          const ate = Math.min(plano.de + plano.n, epoca.de + epoca.n)

          if (ate <= de) return []

          const k = Math.max(1, Math.round((ate - de) / alvo))
          const n = Math.ceil((ate - de) / k)

          return Array.from({ length: k }, (_, i) => de + i * n)
            .filter(q => q < ate)
            .map(q => ({
              r: figuras[q],
              de: q,
              n: Math.min(n, ate - q),
              e,
              // (a moving camera: each frame's own window)
              ...(plano.anda
                ? {
                    janelas: figuras.slice(q, q + Math.min(n, ate - q)),
                    pequena: plano.pequena
                  }
                : {})
            }))
        })
      )
      // (a stretch of a piece, from its frame `de`: the recording's own facts at that frame)
      const trechoDoPedaco = (pedaco, de, n) => ({
        ...pedaco,
        r: figuras[de],
        de,
        n,
        ...(pedaco.janelas ? { janelas: figuras.slice(de, de + n) } : {})
      })
      // …and of ONE set of videos on top, each in one place and on its own clock: cut where that changes
      const sobreDe = q =>
        JSON.stringify(sobres[q].map(d => [d.s, d.m, d.c, d.b, d.o]))
      const cortaAntes = q =>
        sobreDe(q) !== sobreDe(q - 1) ||
        sobres[q].some(
          (d, j) => Math.abs(d.t - sobres[q - 1][j].t - 1 / fps) > 0.5 / fps
        )
      const pedacos = pedacosDosPlanos
        .flatMap(pedaco => {
          const cortes = [pedaco.de]

          for (let q = pedaco.de + 1; q < pedaco.de + pedaco.n; q++)
            if (cortaAntes(q)) cortes.push(q)

          return cortes.map((de, k) =>
            trechoDoPedaco(
              pedaco,
              de,
              (cortes[k + 1] ?? pedaco.de + pedaco.n) - de
            )
          )
        })
        // (the page's frames: cut out of the recording's pieces, and pieces of their own)
        .flatMap(pedaco => {
          const partes = []
          let de = pedaco.de

          for (let q = pedaco.de; q <= pedaco.de + pedaco.n; q++)
            if (q === pedaco.de + pedaco.n || naPagina.has(q)) {
              if (q > de) partes.push(trechoDoPedaco(pedaco, de, q - de))
              de = q + 1
            }

          return partes
        })
        .concat(
          faixasDaPagina
            .filter(([de, ate]) => ate > de)
            .map(([de, ate]) => ({ daPagina: true, de, n: ate - de }))
        )
        .sort((a, b) => a.de - b.de)
      const feitosDe = pedacos.map(() => 0)
      const andar = () => {
        const pct =
          45 + Math.floor((feitosDe.reduce((a, b) => a + b, 0) / total) * 47)

        if (pct > last && pct <= 92) {
          last = pct
          emit({ tipo: 'andando', pct, detalhe: `Renderizando ${pct}%` })
        }
      }
      /** The page's frames (header, "THE PAGE'S FRAMES"): drawn whole by the piece's own composition, as the
          usual way draws them (PNG, then the usual way's own BT.709 conversion), encoded as the recording's pieces
          are, so they join them with no encode. */
      // (one page piece at a time: each is a whole render of the piece's frames, beside ffmpeg's pieces)
      let vezDaPagina = Promise.resolve()
      const daPagina = (pedaco, i) => {
        const vez = vezDaPagina.then(() => umaDaPagina(pedaco, i))

        vezDaPagina = vez.catch(() => {})

        return vez
      }
      const umaDaPagina = async (pedaco, i) => {
        const pasta = path.join(work, `pagina-${i}`)
        const parte = `plano-${i}.mp4`

        mkdirSync(pasta, { recursive: true })
        await renderFrames({
          composition,
          serveUrl,
          inputProps,
          ...doNavegador,
          frameRange: [pedaco.de, pedaco.de + pedaco.n - 1],
          imageFormat: 'png',
          outputDir: pasta,
          muted: true,
          timeoutInMilliseconds: DELAY_RENDER_MS,
          offthreadVideoCacheSizeInBytes: VIDEO_CACHE_BYTES,
          concurrency: Number(values.concorrencia),
          logLevel: 'error',
          cancelSignal,
          onStart: () => {},
          onFrameUpdate: done => {
            feitosDe[i] = done / 2
            andar()
          },
          onDownload: src => {
            loaded.add(src)
          }
        })

        const fotos = readdirSync(pasta)
          .filter(name => name.endsWith('.png'))
          .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))

        if (fotos.length !== pedaco.n)
          throw new Error(
            `a página desenhou ${fotos.length} de ${pedaco.n} quadros (${pedaco.de} em diante)`
          )

        // (one sequence from 0, whatever the range named them)
        fotos.forEach((name, k) =>
          renameSync(
            path.join(pasta, name),
            path.join(pasta, `q-${String(k).padStart(5, '0')}.png`)
          )
        )
        await ffmpegAndando(
          [
            '-framerate',
            String(fps),
            '-i',
            path.join(pasta, 'q-%05d.png'),
            '-vf',
            // (Remotion's own conversion of its PNG frames to BT.709, `ffmpeg-args.js`)
            'zscale=matrix=709:range=limited:primariesin=709:primaries=709:transferin=709:transfer=709,format=yuv420p',
            '-frames:v',
            String(pedaco.n),
            '-r',
            String(fps),
            '-c:v',
            'libx264',
            '-crf',
            '18',
            '-preset',
            'veryfast',
            '-pix_fmt',
            'yuv420p',
            ...COR_DA_SAIDA,
            path.join(work, parte)
          ],
          () => {}
        )
        rmSync(pasta, { recursive: true, force: true })
        feitosDe[i] = pedaco.n
        andar()

        return parte
      }
      // OVERLAYS (2026-11-27). The videos on top of a piece, from below, each laid over the recording with what
      // stands under it (the block's ground, the seam's shadow: pictures of one colour), as the page draws them
      // (`PorCima.tsx`, `sobresDoQuadro`): the file's part (`c`) cut and scaled to its box (`b`), in RGB with the
      // file's own matrix, the CSS filter in RGB (`filtroRgb`), the box's alpha (the edge that bleeds into the
      // recording, the round corners: `mascaraDaSobre`), then the frame's BT.709. Its frame on each frame of the
      // piece: the one on screen at its second, on the clip's own clock as the recording's (`noRelogio`: a 25 or
      // 23,976 fps clip rounding to the nearest showed the next frame on one frame in six, measured against the
      // usual way), the last one held past its end (as the page does). The cards go over all of it.
      const imagens = new Map()
      const imagemDe = (chave, fazer) => {
        if (!imagens.has(chave)) imagens.set(chave, fazer())

        return imagens.get(chave)
      }
      // (what stands under a block, the same on every frame: its file and where it goes)
      const camadaDaSobre = (id, n, c) =>
        imagemDe(`${id}:${n}`, () => {
          const arquivo = path.join(
            work,
            `sobre-${id.replace(/[^\w-]/g, '_')}-${n}.pam`
          )
          const [x, y] = [Math.round(c.x), Math.round(c.y)]

          escreverCamada(arquivo, even(c.l), even(c.a), c.cor, linha =>
            c.k ? alfaDasParadas(c.k, y + linha + 0.5 - c.y) : (c.alfa ?? 1)
          )

          return { arquivo, x, y }
        })
      // (the alpha of the box the picture is drawn in, at rest: null when it is a plain rectangle)
      const mascaraDaSobre = (d, fixo) =>
        fixo.k || fixo.r
          ? imagemDe(`${d.s}:mascara`, () => {
              const arquivo = path.join(
                work,
                `sobre-${d.s.replace(/[^\w-]/g, '_')}.pgm`
              )
              const [bx, by, bl, ba] = d.b
              // (the picture's pixel x, y is the frame's round(bx) + x, round(by) + y: its corner, in the box)
              const [x0, y0] = [Math.round(bx) - bx, Math.round(by) - by]
              const canto = fixo.r ? noCantoRedondo(bl, ba, fixo.r) : null

              escreverMascara(
                arquivo,
                even(bl),
                even(ba),
                y => (fixo.k ? alfaDasParadas(fixo.k, y0 + y + 0.5) : 1),
                canto ? (x, y) => canto(x0 + x, y0 + y) : null
              )

              return arquivo
            })
          : null
      const porCimaDaParte = (pedaco, i, entrada) => {
        const desenhos = sobres[pedaco.de]

        if (!desenhos.length) return null

        const grafo = []
        let saida = 'g'
        const sobrePor = (rotulo, x, y) => {
          const depois = `gs${i}_${grafo.length}`

          grafo.push(
            `[${saida}][${rotulo}]overlay=x=${x}:y=${y}:format=yuv420[${depois}]`
          )
          saida = depois
        }
        // (a picture that does not change, read once and held for the piece's frames)
        const parada = `loop=loop=-1:size=1,trim=end_frame=${pedaco.n},settb=1/${fps},setpts=N`
        const comoImagem = arquivo =>
          entrada(['-framerate', String(fps), '-i', arquivo])
        const noQuadro = `scale=out_color_matrix=bt709:out_range=tv,format=yuva420p,setpts=N+${pedaco.de}`

        desenhos.forEach((d, j) => {
          const fixo = fixos[d.s]
          const fonte = tamanhos.get(d.m)

          fixo.baixo.forEach((c, n) => {
            const camada = camadaDaSobre(d.s, n, c)

            grafo.push(
              `[${comoImagem(camada.arquivo)}:v]${parada},${noQuadro}[sb${i}_${j}_${n}]`
            )
            sobrePor(`sb${i}_${j}_${n}`, camada.x, camada.y)
          })

          const [bx, by, bl, ba] = d.b
          const cx = Math.round(d.c[0] * fonte.largura)
          const cy = Math.round(d.c[1] * fonte.altura)
          const cw = Math.min(
            fonte.largura - cx,
            Math.max(2, Math.round((d.c[2] - d.c[0]) * fonte.largura))
          )
          const ch = Math.min(
            fonte.altura - cy,
            Math.max(2, Math.round((d.c[3] - d.c[1]) * fonte.altura))
          )
          // from LEAD before its second, never past its last second (past its end the last frame holds): a whole
          // number of the piece's frames before it
          const pulo = Math.min(
            Math.floor(d.t * fps + 1e-6),
            Math.max(
              Math.floor(Math.min(FAST_LEAD_S, d.t) * fps + 1e-6),
              Math.ceil((d.t - ((fonte.duracao ?? Infinity) - 1)) * fps - 1e-6)
            )
          )
          const ini = d.t - pulo / fps
          const mascara = mascaraDaSobre(d, fixo)

          grafo.push(
            `[${entrada(['-ss', Math.max(0, ini - 1 - fonte.inicio).toFixed(5), '-i', arquivoDe(d.m)])}:v:0]` +
              `setpts='ceil((T-${ini.toFixed(9)})*${fps}-1e-6)/(${fps}*TB)',fps=${fps}:start_time=0,tpad=stop_mode=clone:stop_duration=${((pulo + pedaco.n) / fps + 1).toFixed(3)},` +
              `trim=start_frame=${pulo}:end_frame=${pulo + pedaco.n},setpts=PTS-STARTPTS,` +
              `crop=${cw}:${ch}:${cx}:${cy},scale=${even(bl)}:${even(ba)}:flags=lanczos,` +
              `scale=in_color_matrix=${fonte.cor.matriz}:in_range=${fonte.cor.faixa}:flags=accurate_rnd+full_chroma_int,format=gbrp` +
              `${filtroRgb(fixo.f)},format=gbrap,settb=1/${fps},setpts=N` +
              (mascara
                ? `[sm${i}_${j}];[${comoImagem(mascara)}:v]${parada},format=gray[sk${i}_${j}];[sm${i}_${j}][sk${i}_${j}]alphamerge`
                : '') +
              `,${noQuadro}[so${i}_${j}]`
          )
          sobrePor(`so${i}_${j}`, Math.round(bx), Math.round(by))
        })

        return { grafo: grafo.join(';'), saida }
      }
      const encodar = async (pedaco, i) => {
        if (pedaco.daPagina) return daPagina(pedaco, i)
        const fonte = tamanhos.get(pedaco.r.midia)
        const l = Math.min(even(pedaco.r.l), fonte.largura)
        const a = Math.min(even(pedaco.r.a), fonte.altura)
        const x = Math.round(
          Math.max(0, Math.min(fonte.largura - l, pedaco.r.x))
        )
        const y = Math.round(
          Math.max(0, Math.min(fonte.altura - a, pedaco.r.y))
        )
        const crop = `crop=${l}:${a}:${x}:${y}`
        // The colour is the FILE's (header, "COLOUR"). A file already in BT.709 limited range is not
        // converted at all, only labelled; another matrix or the full range is converted by the
        // `colorspace` filter (the scaler's own matrix conversion is coarse: a BT.601 grey of 126 came
        // out 124). The frames go on labelled, so nothing downstream converts them again.
        const dita =
          'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv'
        const cor =
          fonte.cor.matriz === 'bt709' && fonte.cor.faixa === 'tv'
            ? dita
            : `colorspace=ispace=${fonte.cor.matriz === 'bt601' ? 'smpte170m' : 'bt709'}:iprimaries=bt709:itrc=bt709:irange=${fonte.cor.faixa}:space=bt709:primaries=bt709:trc=bt709:range=tv:fast=1:format=yuv420p,${dita}`
        // The piece starts LEAD before its second and drops those frames after the frame rate is made: the
        // frame on screen at the piece's first instant is the file's frame of that instant (a file of 10
        // frames a second cut between two of them showed the NEXT one, up to 3 frames early), and a cleaner
        // that looks at the frames before has them.
        // (2026-11-27) WHICH frame of the file: the browser shows, on each frame of the piece, the LAST frame of the
        // file at or before its instant, (trimBefore + frame × speed) / FPS (Remotion's `getMediaTime`; measured on
        // a file whose frames say their number, at 1,15, 2 and 0,5 and in 30, 25 and 29,97 fps; to the nearest, a file of
        // 25 or 23,976 frames a second showed the NEXT frame on one frame in six). So each frame of the file
        // is given the first frame of the piece it is shown on, read from its own time on the file's clock
        // (`-copyts`: the time ffmpeg gives a frame after a seek is rounded to the file's ticks), and `fps` keeps
        // for each frame of the piece the last one given to it or before. At speed 1 on a 30 fps file each frame
        // is given its own: the cut of before. Then the lead is a whole number of the piece's frames.
        const velocidade = velocidadeDe(pedaco.r)
        const pulo = Math.floor(
          (Math.min(FAST_LEAD_S, pedaco.r.segundo) * fps) / velocidade + 1e-6
        )
        const zero = pedaco.r.segundo - (pulo * velocidade) / fps
        const noRelogio =
          `setpts='ceil((T-${zero.toFixed(9)})*${fps}/${velocidade}-1e-6)/(${fps}*TB)',` +
          `fps=${fps}:start_time=0,trim=start_frame=${pulo}`
        // a small recording stretched a lot: its blocks out first, then two steps up with a little edge in each
        // (a moving camera: the plan decides it once, for all of its frames, and each frame gets its own window)
        const janelas = pedaco.janelas
        const imagem = janelas
          ? pedaco.pequena
            ? `${CLEAN},${noRelogio},${janelaExata(janelas, fonte.largura, fonte.altura, even(W / 2), even(H / 2), cor)},unsharp=5:5:0.6:3:3:0.2,scale=${W}:${H}:flags=lanczos,${SHARPEN}`
            : `${noRelogio},${janelaExata(janelas, fonte.largura, fonte.altura, W, H, cor)}`
          : H / a >= SMALL_SOURCE_FACTOR
            ? `${CLEAN},${crop},${cor},scale=${even(W / 2)}:${even(H / 2)}:flags=lanczos,unsharp=5:5:0.6:3:3:0.2,scale=${W}:${H}:flags=lanczos,${SHARPEN}`
            : `${crop},${cor},scale=${W}:${H}:flags=lanczos`
        // (a file with more frames a second than the piece: the frames are dropped BEFORE the scaler)
        const muitos = fonte.fps > fps + 0.5
        const caixa = pedaco.r.caixa
        // the inputs after the recording and the cards' pictures (a mask, a clip on top): each says its index
        const mais = []
        const entrada = args => (
          mais.push(args),
          (semCartoes ? 1 : 2) + mais.length - 1
        )
        // (the seconds a looped picture is read for: the piece, its lead and a margin)
        const segundosDaMascara = (pulo + pedaco.n) / fps + 3
        let gravacao

        if (!caixa)
          gravacao = janelas
            ? `${imagem},setsar=1`
            : muitos
              ? `${noRelogio},${imagem},setsar=1`
              : `${imagem},setsar=1,${noRelogio}`
        else {
          // A trecho that does not fill the frame (`encaixe: inteiro`): the picture whole in its box, over
          // the same file covering the frame, blurred and darkened, as the template draws it (Gravacao.tsx:
          // blur 40 px, brightness 0,7, 1,15× larger; the numbers come from the document's first line). The
          // blur is made at a quarter of the size (a blur of 46 px holds nothing a quarter cannot).
          const B = desfoque ?? { raio: 40, brilho: 0.7, escala: 1.15 }
          const Q = 4
          const cobre = Math.max(W / fonte.largura, H / fonte.altura) * B.escala
          const bl = even(caixa.l)
          const ba = even(caixa.a)
          const fundo =
            `scale=${even((fonte.largura * cobre) / Q)}:${even((fonte.altura * cobre) / Q)}:flags=bilinear,` +
            `gblur=sigma=${((B.raio * B.escala) / Q).toFixed(2)}:steps=2,crop=${even(W / Q)}:${even(H / Q)},` +
            `scale=${W}:${H}:flags=bicubic,` +
            `lutyuv=y='16+(val-16)*${B.brilho}':u='128+(val-128)*${B.brilho}':v='128+(val-128)*${B.brilho}'`

          // the band of a split screen fades into its blur at the edge that meets it (the template's `someDaFaixa`):
          // the same alpha, row by row, from the box's own top, laid where the box is laid
          // (2026-12-20, CONTRATO_PEDIDOS 191) and the box with round corners (`caixa.raio`): the same mask, its corner's
          // alpha point by point; its shadow comes with the cards (Gravacao.tsx, `BeiraDoTrecho`)
          const some = caixa.some
          const raio = caixa.raio
          const faixa =
            some || raio
              ? (() => {
                  const arquivo = path.join(work, `faixa-${i}.pgm`)
                  const x0 = Math.round(caixa.x) - caixa.x
                  const y0 = Math.round(caixa.y) - caixa.y
                  const canto = raio
                    ? noCantoRedondo(caixa.l, caixa.a, raio)
                    : null

                  escreverMascara(
                    arquivo,
                    bl,
                    ba,
                    y => (some ? alfaDasParadas(some, y0 + y + 0.5) : 1),
                    canto ? (x, y) => canto(x0 + x, y0 + y) : null
                  )

                  return `,format=yuva420p[fm${i}];[${entrada(['-loop', '1', '-framerate', String(fps), '-t', segundosDaMascara.toFixed(3), '-i', arquivo])}:v]format=gray[fk${i}];[fm${i}][fk${i}]alphamerge`
                })()
              : ''
          // (a moving camera moves the picture in its box, the ground stays; the band's fade is a picture on the
          // piece's own frames: the clock first then)
          const antesDoRelogio = muitos || janelas || some || raio
          gravacao =
            `${antesDoRelogio ? `${noRelogio},` : ''}${cor},split[fa${i}][fb${i}];` +
            `[fb${i}]${fundo}[bg${i}];[fa${i}]${janelas ? janelaExata(janelas, fonte.largura, fonte.altura, bl, ba) : `${crop},scale=${bl}:${ba}:flags=lanczos`}${faixa}[fg${i}];` +
            `[bg${i}][fg${i}]overlay=x=${Math.round(caixa.x)}:y=${Math.round(caixa.y)}:format=yuv420,${dita},setsar=1${antesDoRelogio ? '' : `,${noRelogio}`}`
        }

        const parte = `plano-${i}.mp4`
        // Each picture of the cards stays until the next change. The pictures are read as a sequence (one a
        // frame) and each is put on the frame it belongs to: in a time base of one frame, picture j has the
        // time mudam[j], written as a sum of steps (exact: a concat list with durations rounds every time
        // to the image reader's 1/25 s, and a card came in a frame late). A piece reads from the picture
        // on screen at its first frame.
        // (the pictures of an epoch are followed, in the folder, by the next epoch's of the same layer: the
        // last term sends those far past the piece's end)
        await decidida

        const epoca = epocas[pedaco.e]
        const fotosDaEpoca = epoca.quadros
        const i0 = fotosDaEpoca.findLastIndex(q => q <= pedaco.de)
        const iN = fotosDaEpoca.findLastIndex(q => q < pedaco.de + pedaco.n)
        const noTempo =
          fotosDaEpoca
            .slice(i0 + 1)
            .map((q, j) => `+${q - fotosDaEpoca[i0 + j]}*gte(N\\,${j + 1})`)
            .join('') + `+10000000*gte(N\\,${fotosDaEpoca.length - i0})`

        // the piece's pictures are on disk
        if (!semCartoes) await prontoAte(epoca.camada, epoca.base + iN + 1)

        // (2026-11-27) THE PIECE'S PICTURES IN ONE FORMAT. Chrome writes a picture with nothing see-through in
        // it (a veil at its height, a card that fills the frame) as RGB, the others as RGBA, and ffmpeg rebuilds
        // its whole graph when an input changes format midway, every counter in it starting again (the pictures'
        // `N`, the recording's trim and frame numbers): from such a picture on, the cards landed on other frames
        // (a dip to black 25 frames early, measured) and the recording jumped. So the pictures the piece lays
        // over go first into one lossless RGBA file (a graph with nothing to count: rebuilt, it loses nothing).
        const fotosDoPedaco = path.join(work, `camada-${i}.nut`)

        if (!semCartoes)
          await run(
            'ffmpeg',
            [
              '-v',
              'error',
              '-y',
              '-framerate',
              String(fps),
              '-start_number',
              String(epoca.base + i0),
              '-i',
              epoca.camada.padrao,
              '-frames:v',
              String(iN - i0 + 1),
              '-c:v',
              'ffv1',
              '-pix_fmt',
              'rgba',
              fotosDoPedaco
            ],
            { maxBuffer: 16 * 1024 * 1024 }
          )

        const lugar = epoca.naBanda ? banda : { x: 0, y: 0 }
        const porCima = porCimaDaParte(pedaco, i, entrada)
        const filtro =
          semCartoes && !porCima
            ? `[0:v:0]${gravacao},tpad=stop_mode=clone:stop_duration=2,setpts=PTS-STARTPTS,format=yuv420p[v]`
            : // (the recording's last frame holds when the file ends before the trecho does; the time base of
              // every layer is one frame, the piece's clock)
              `[0:v:0]${gravacao},tpad=stop_mode=clone:stop_duration=2,settb=1/${fps},setpts=N+${pedaco.de}[g];` +
              (porCima ? `${porCima.grafo};` : '') +
              (semCartoes
                ? `[${porCima.saida}]setpts=PTS-STARTPTS,format=yuv420p[v]`
                : `[1:v:0]settb=1/${fps},setpts='${fotosDaEpoca[i0]}${noTempo}',scale=out_color_matrix=bt709:out_range=tv,format=yuva420p,${dita}[c];` +
                  `[${porCima?.saida ?? 'g'}][c]overlay=x=${lugar.x}:y=${lugar.y}:eof_action=repeat:format=yuv420,setpts=PTS-STARTPTS,format=yuv420p[v]`)
        // (a caption that changes on every frame is a long sum: past what one argument may hold, the
        // graph goes in a file, which ffmpeg 7 reads)
        const grafo = path.join(work, `plano-${i}.txt`)
        const emArquivo = filtro.length > 100_000

        if (emArquivo) writeFileSync(grafo, filtro)
        await ffmpegAndando(
          [
            // (the file's own clock, as the page reads it: a file whose clock starts at 2 s shows its first frame
            // until then, measured; and the decoding from a second before, `noRelogio` drops what comes before.
            // ffmpeg adds the file's start to a seek itself)
            '-copyts',
            '-ss',
            Math.max(0, zero - 1 - fonte.inicio).toFixed(5),
            '-i',
            arquivoDe(pedaco.r.midia),
            ...(semCartoes ? [] : ['-i', fotosDoPedaco]),
            ...mais.flat(),
            emArquivo ? '-/filter_complex' : '-filter_complex',
            emArquivo ? grafo : filtro,
            '-map',
            '[v]',
            '-an',
            '-frames:v',
            String(pedaco.n),
            '-r',
            String(fps),
            '-c:v',
            'libx264',
            '-crf',
            '18',
            '-preset',
            'veryfast',
            '-pix_fmt',
            'yuv420p',
            ...COR_DA_SAIDA,
            path.join(work, parte)
          ],
          seconds => {
            feitosDe[i] = Math.min(pedaco.n, seconds * fps)
            andar()
          }
        )
        feitosDe[i] = pedaco.n
        andar()

        return parte
      }
      const partes = new Array(pedacos.length)
      let proximo = 0

      await Promise.all(
        Array.from({ length: aoMesmoTempo }, async () => {
          while (proximo < pedacos.length) {
            const i = proximo++

            partes[i] = await encodar(pedacos[i], i)
          }
        })
      )
      // (the layers' runs have ended by now: every piece waited for its pictures)
      await Promise.all(camadas.map(c => c.fim))
      marca('cartoes e planos')
      writeFileSync(
        path.join(work, 'planos.txt'),
        partes.map(parte => `file '${parte}'`).join('\n') + '\n'
      )

      const pronto = await som

      if (!pronto || pronto.erro) throw pronto?.erro ?? new Error('sem som')

      // the picture and the levelled sound, joined: nothing is encoded again
      await run(
        'ffmpeg',
        [
          '-v',
          'error',
          '-y',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          path.join(work, 'planos.txt'),
          '-i',
          pronto,
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-c',
          'copy',
          ...COR_DA_SAIDA,
          '-movflags',
          '+faststart',
          raw
        ],
        { cwd: work, maxBuffer: 16 * 1024 * 1024 }
      )
      marca('juntar')
      nivelado = true

      // what reached the video: the files the layers read (the conferência's `entradas`)
      for (const id of [...usadas, ...porCima]) {
        const url = id.startsWith(DA_LUZ)
          ? id.slice(DA_LUZ.length)
          : inputProps.midias[id].url

        if (!/^https?:\/\//i.test(url))
          loaded.add(
            `http://localhost/public/${url.split('/').map(encodeURIComponent).join('/')}`
          )
      }

      return {
        caminho: 'rapido',
        quadros: total,
        quadrosDosCartoes: semCartoes ? 0 : mudam.length,
        ...(naPagina.size ? { quadrosDaPagina: naPagina.size } : {}),
        ...(banda && epocas.some(epoca => epoca.naBanda)
          ? { faixa: banda, quadrosNaFaixa: fotosDe(true) }
          : {}),
        planos: planos.length,
        // (the videos on top that ffmpeg drew)
        ...(Object.keys(fixos).length
          ? { sobre: Object.keys(fixos).length }
          : {})
      }
    } catch (error) {
      lento = `o caminho rápido falhou: ${String(
        error?.stderr || error?.message || error
      )
        .trim()
        .split('\n')
        .slice(-2)
        .join(' ')
        .slice(0, 400)}`
      rmSync(raw, { force: true })
      // (the sound's ffmpeg, if it still runs, writes into `work`, which is removed at the end)
      await som?.catch?.(() => {})

      return null
    }
  }

  if (laco) {
    const { renderFrames } = await load('@remotion/renderer')
    const maior = Math.max(composition.width, composition.height)
    const scale =
      laco === 'webp'
        ? FIGURINHA.lado / composition.width
        : laco === 'gif'
          ? values.rascunho
            ? Math.min(1, GIF_SIDE / 2 / maior)
            : gifDrawScale(composition.width, composition.height)
          : values.rascunho
            ? 0.5
            : 1
    const seq = path.join(work, 'quadros')

    mkdirSync(seq)
    // (a loop's frames are drawn by a browser Remotion opens for THEM, at their scale, as `frame --figurinha`
    // draws them: through the shared one the sticker came out 1% off the size the test had told, 2026-11-11)
    await fecharNavegador()
    await renderFrames({
      composition,
      serveUrl,
      inputProps,
      timeoutInMilliseconds: DELAY_RENDER_MS,
      imageFormat: 'png',
      outputDir: seq,
      scale,
      concurrency: Number(values.concorrencia),
      offthreadVideoCacheSizeInBytes: VIDEO_CACHE_BYTES,
      ...(frameRange ? { frameRange } : {}),
      onDownload: src => {
        loaded.add(src)
      },
      onStart: () => {},
      onFrameUpdate: done => {
        const total = frameRange
          ? frameRange[1] - frameRange[0] + 1
          : composition.durationInFrames
        const pct = Math.floor((done / total) * 90)
        if (pct > last) {
          last = pct
          emit({ tipo: 'andando', pct, detalhe: `Renderizando ${pct}%` })
        }
      }
    })
    // the frames in order, under names ffmpeg reads as one sequence
    const nomes = readdirSync(seq)
      .filter(name => name.endsWith('.png'))
      .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
    if (!nomes.length) fail('o motor não desenhou nenhum quadro')
    const fps = composition.fps
    // `primeiro` (s) of a loop: the files OPEN on that frame. The frames are rotated (frame k becomes the
    // first, the ones before it go to the end): the loop is the same and still closes, only its start
    // moves. An even number of frames, so "one frame in two" keeps the same frames the gif and the
    // sticker would keep without it. A frame range (tests) is never rotated.
    const giro = frameRange ? 0 : firstFrameOf(document.peca, fps, nomes.length)
    nomes.forEach((name, i) =>
      renameSync(
        path.join(seq, name),
        path.join(
          seq,
          `q${String((i - giro + nomes.length) % nomes.length).padStart(5, '0')}.png`
        )
      )
    )
    const pattern = path.join(seq, 'q%05d.png')
    const fundo = document.peca.fundo
    const hex = cor =>
      typeof cor === 'string' && /^#[0-9a-f]{6}$/i.test(cor)
        ? cor.slice(1)
        : null
    // under a transparent piece: the colour the piece chose for these two files (`fundoDoGif`), else white
    const ground =
      hex(fundo) ??
      (fundo === undefined
        ? '000000'
        : ((fundo === 'transparente' ? hex(document.peca.fundoDoGif) : null) ??
          'ffffff'))
    const first = await probe(path.join(seq, 'q00000.png'))
    const size = `${first.largura}x${first.altura}`
    const ff = args =>
      run('ffmpeg', ['-v', 'error', '-y', ...args], {
        maxBuffer: 16 * 1024 * 1024
      })

    mkdirSync(path.dirname(output), { recursive: true })
    if (laco === 'gif') {
      const rate = fps / GIF_EVERY
      // the file's own size (what a frame drawn straight at GIF_SIDE measures): the frames drawn larger
      // come down to it AFTER the ground is under them (scaling the alpha first leaves a fringe). In
      // planar RGB from the overlay to the palette: through ffmpeg's default (yuv420) the scaled white
      // ground came out 253,253,253 and the colours lost their edge to the halved chroma
      const k = Math.min(1, (values.rascunho ? GIF_SIDE / 2 : GIF_SIDE) / maior)
      const [w, h] = [composition.width, composition.height].map(n =>
        Math.round(n * k)
      )
      const menor =
        first.largura === w && first.altura === h
          ? ''
          : `,scale=${w}:${h}:flags=lanczos,format=gbrp`
      await ff([
        '-f',
        'lavfi',
        '-i',
        `color=c=0x${ground}:s=${size}:r=${fps}`,
        '-framerate',
        String(fps),
        '-i',
        pattern,
        '-filter_complex',
        `[0][1]overlay=shortest=1:format=gbrp,select='not(mod(n\\,${GIF_EVERY}))',setpts=N/(${rate})/TB${menor},split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`,
        '-r',
        String(rate),
        '-loop',
        '0',
        output
      ])
    } else if (laco === 'webp') {
      let answer = null
      try {
        const { stdout } = await run(
          process.env.TIK_PYTHON || 'python3',
          [
            path.join(import.meta.dirname, 'figurinha.py'),
            '--quadros',
            seq,
            '--fps',
            String(fps),
            '--saida',
            output,
            '--lado',
            String(FIGURINHA.lado),
            '--bytes',
            String(FIGURINHA.bytes)
          ],
          { maxBuffer: 16 * 1024 * 1024 }
        )
        answer = JSON.parse(stdout.trim().split('\n').pop())
      } catch (error) {
        try {
          answer = JSON.parse(String(error.stdout).trim().split('\n').pop())
        } catch {
          fail(
            `a figurinha não foi feita: ${String(error.stderr || error.message).slice(-600)}`
          )
        }
      }
      if (answer?.tipo !== 'ok')
        fail(answer?.erro?.mensagem ?? 'a figurinha não foi feita')
      figurinha = answer.resultado
      if (!figurinha.cabe)
        fail(
          `a figurinha não coube em ${thousands(figurinha.limite)} bytes nem na qualidade mais baixa (${thousands(figurinha.bytes)} bytes com ${figurinha.mostrados} de ${figurinha.quadros} quadros). Deixe o corpo parado durante o gesto, alongue a pausa parada ou diminua o gesto, e teste com frame --peca ${document.peca.id} --figurinha, que diz o mesmo número`
        )
    } else {
      const turns = Math.max(1, Math.ceil((LOOP_MIN_S * fps) / nomes.length))
      // --story: the ground at 1080×1920 (half of it in a draft) and the loop as wide as it, in the middle
      // (the old GIF style's `story.mp4`: "the square in the middle, the same length")
      const story = values.story
        ? values.rascunho
          ? { w: STORY.largura / 2, h: STORY.altura / 2 }
          : { w: STORY.largura, h: STORY.altura }
        : null
      await ff([
        '-f',
        'lavfi',
        '-i',
        `color=c=0x${ground}:s=${story ? `${story.w}x${story.h}` : size}:r=${fps}`,
        '-stream_loop',
        String(turns - 1),
        '-framerate',
        String(fps),
        '-i',
        pattern,
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=48000:cl=stereo',
        '-filter_complex',
        story
          ? `[1]scale=${story.w}:-2:flags=lanczos[q];[0][q]overlay=x=0:y=(H-h)/2:shortest=1:format=gbrp,${LOOP_709}[v]`
          : `[0][1]overlay=shortest=1:format=gbrp,${LOOP_709}[v]`,
        '-map',
        '[v]',
        '-map',
        '2:a:0',
        '-shortest',
        '-r',
        String(fps),
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        values.rascunho ? '28' : '18',
        '-pix_fmt',
        'yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_range',
        'tv',
        '-c:a',
        'aac',
        '-b:a',
        '96k',
        '-movflags',
        '+faststart',
        output
      ])
    }
  } else if (
    document &&
    !values.rascunho &&
    !values.inteiro &&
    !frameRange &&
    (rapido = await fastPath())
  ) {
    // the two layers are joined in `raw`: the loudness pass below is the usual one
  } else {
    // (the usual way opens its own browser, as it always did: the shared one was for the selection and
    // the fast path)
    largarRapido()

    // (said now, not only in the `ok`: a render that dies on the way leaves why it went this way)
    if (lento) process.stderr.write(`caminho de sempre: ${lento}\n`)

    await fecharNavegador()

    // (2026-12-22, the Cliente A's reel: two renders killed at 46%) the fast path had already said up to 45%, and
    // this way counts from 0: it wrote nothing until it passed that, over 20 min in a long piece, and the station took
    // it for hung (SILENCIO_DO_MOTOR_MS). It goes on from where the bar stands
    const partida = Math.max(0, last)

    await renderMedia({
      composition,
      serveUrl,
      ...(inputProps ? { inputProps } : {}),
      outputLocation: raw,
      ...gl3d,
      timeoutInMilliseconds: DELAY_RENDER_MS,
      codec: 'h264',
      crf: values.rascunho ? 28 : 18,
      pixelFormat: 'yuv420p',
      // The frames go from the browser to the encoder as PNG in a FINAL render (K6, 2026-11-13). Remotion's
      // default is JPEG (quality 80, chroma halved): every colour lost a level there before the encoder
      // (a page's green 30,180,60 delivered as Y 135 where BT.709 says 136, on the Mac and on x86 alike),
      // and on x86, where the frame extraction of a recording already rounds a saturated colour down,
      // the two added up to 2 levels (tests/render_cor.test.ts, red inside the order image). With PNG
      // the page's own colours are exact and a BT.709 recording stays within 1 level on both platforms.
      // The price, measured in the order image (4 CPUs, 1080p, 23,4 s of a busy picture, twice each):
      // 109 s against 99,5 s, +10% of render time. A draft (half scale, crf 28) is only looked at: it
      // keeps the quick JPEG.
      // (K7, measured again in the image with grain in the recording: +22% to +53%, the smooth synthetic
      // picture above was the cheapest case. A JPEG of quality 95 or 100 gives the SAME flat colours as
      // 80 (measured; why was not: likely the JPEG's own colour conversion rather than its compression):
      // it does not close the colour, so PNG stays. The table for the owner: ../prova/k7/png-jpeg.md.)
      imageFormat: values.rascunho ? 'jpeg' : 'png',
      colorSpace: 'bt709',
      audioCodec: 'aac',
      audioBitrate: '256k',
      scale: values.rascunho ? 0.5 : 1,
      concurrency: Number(values.concorrencia),
      offthreadVideoCacheSizeInBytes: VIDEO_CACHE_BYTES,
      ...(frameRange ? { frameRange } : {}),
      // every asset Remotion fetches to draw a frame or mix a track (once per src)
      onDownload: src => {
        loaded.add(src)
      },
      // (the filming's acceptance test compares the plain picture, drawn once a frame, with the filmed one)
      ...(!values.rascunho && process.env.TIK_SEM_BORRAO === '1'
        ? { envVariables: { TIK_SEM_BORRAO: '1' } }
        : {}),
      ...(values.rascunho && !previa
        ? {
            envVariables: { TIK_SONDA: '1' },
            onBrowserLog: log => {
              if (!log.text.startsWith(PROBE)) return
              try {
                const { quadro, itens, cortados, digitando, textos } =
                  JSON.parse(log.text.slice(PROBE.length))
                if (Array.isArray(itens)) sampled.add(quadro)
                if (itens) covered.set(quadro, itens)
                if (cortados) clipped.set(quadro, cortados)
                if (digitando) typing.set(quadro, digitando)
                if (Array.isArray(textos)) sizes.set(quadro, textos)
              } catch {
                // a line that is not the probe's
              }
            }
          }
        : {}),
      onProgress: ({ progress }) => {
        const pct =
          partida +
          Math.floor(progress * ((values.rascunho ? 100 : 95) - partida))

        if (pct > last) {
          last = pct
          emit({ tipo: 'andando', pct, detalhe: `Renderizando ${pct}%` })
        }
      }
    })
  }

  marca('imagem')
  // THE FILMING (filmar.mjs): a final render of a piece with shots written in `telas/motion.tsx` has each
  // shot filmed again by the compositing engine, over `raw`. It never fails the render.
  let filmagem = null
  if (document && !values.rascunho && !laco && binDaFilmagem()) {
    if (!navegadorAberto)
      navegadorAberto = await openBrowser('chrome', {
        logLevel: 'error',
        ...gl3d
      }).catch(() => null)
    filmagem = await filmar({
      raw,
      work,
      serveUrl,
      composition,
      inputProps,
      renderer: await load('@remotion/renderer'),
      doNavegador: navegadorAberto
        ? { puppeteerInstance: navegadorAberto }
        : {},
      concorrencia: Number(values.concorrencia),
      frameRange,
      cor: document.marca?.cores?.[0],
      cacheDeVideo: VIDEO_CACHE_BYTES,
      andar: detalhe => emit({ tipo: 'andando', pct: 95, detalhe })
    })
    await navegadorAberto?.close({ silent: true }).catch(() => {})
    navegadorAberto = null
    marca('filmagem')
  }
  // what reached the video, hashed from the copy the render used (the bundle's public/)
  const entradas = []
  // (the ramp of greys the page measures the frame extraction with, `peca/cor.tsx`, is the template's
  // own instrument, never an input of the order)
  for (const rel of new Set(
    [...loaded]
      .map(publicFileOf)
      .filter(file => file && file !== 'cor/rampa.mp4')
  )) {
    const copy = path.join(bundleDir, 'public', rel)
    const file = existsSync(copy) ? copy : path.join(project, 'public', rel)
    if (!existsSync(file) || !statSync(file).isFile()) continue
    entradas.push({ arquivo: `public/${rel}`, sha256: await sha256(file) })
  }
  entradas.sort((a, b) => a.arquivo.localeCompare(b.arquivo))
  marca('sha das entradas')

  mkdirSync(path.dirname(output), { recursive: true })
  if (laco) {
    // a loop's file is already where it was asked: no sound to level, no probe
  } else if (previa) {
    await marcarPrevia(raw, output)
  } else if (values.rascunho) {
    mover(raw, output)
    writeFileSync(
      output + PROBE_SUFFIX,
      JSON.stringify({
        amostras: sampled.size,
        cobertos: coveredSpans(covered, composition.fps),
        cortados: clippedSpans(clipped, composition.fps),
        digitados: typedSpans(typing, composition.fps),
        textos: textSpans(sizes, composition.fps)
      })
    )
  } else if (nivelado) {
    mover(raw, output)
  } else {
    const filtro = await nivelDe(raw)

    if (!filtro) {
      // a piece with no sound at all (an editor's piece with every volume at 0): Remotion writes no audio
      // track, or one that measures -inf. There is nothing to bring to a level: the video goes out with a
      // silent track (every delivered MP4 has one)
      await run('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        raw,
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=48000:cl=stereo',
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-shortest',
        '-c:v',
        'copy',
        ...SOM_FINAL,
        '-movflags',
        '+faststart',
        output
      ])
    } else {
      await run('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        raw,
        '-c:v',
        'copy',
        '-af',
        filtro,
        ...SOM_FINAL,
        '-movflags',
        '+faststart',
        output
      ])
    }
  }
  // (ffprobe gives an animated WebP no size nor length: the sticker's facts are figurinha.py's)
  const facts = figurinha
    ? {
        largura: figurinha.lado,
        altura: figurinha.lado,
        duracaoS: figurinha.segundos
      }
    : await probe(output)
  marca('volume')
  dizTempos()
  emit({ tipo: 'andando', pct: 100, detalhe: 'Renderizando 100%' })
  emit({
    tipo: 'ok',
    resultado: {
      saidas: [
        { arquivo: output, ordem: 1, ...facts, bytes: statSync(output).size }
      ],
      ...(figurinha ? { figurinha } : {}),
      // which way the picture was made (the header's "FAST PATH"); `porque`: why not the fast one
      ...(rapido ? rapido : lento ? { caminho: 'inteiro', porque: lento } : {}),
      // the videos whose blurred ground ffmpeg made (`desfoque.mjs`)
      ...(desfocadas.length ? { desfocadas } : {}),
      ...(recortadas.length ? { recortadas } : {}),
      // the 3D piece's ground (`{fundo, luz}`; `{erro}`: it stayed as the piece is)
      ...(fundoDoObjeto ? { fundoDoObjeto } : {}),
      ...(iluminadas.length ? { iluminadas } : {}),
      ...(filmagem
        ? {
            filmagem: filmagem.tomadas,
            ...(filmagem.notas.length ? { notas: filmagem.notas } : {})
          }
        : {}),
      entradas
    }
  })
} catch (error) {
  fail(String(error?.stack || error?.message || error).slice(0, 4000))
} finally {
  await navegadorAberto?.close({ silent: true }).catch(() => {})
  rmSync(work, { recursive: true, force: true })
}
// (2026-11-27) The render's work ends here: nothing it opened decides when it exits. Cliente A's TRAVERSE
// video wrote `ok` with its file done and never exited: a browser started right after the filming pass was
// OOM-killed stayed open and held the event loop, and the station waits for the exit (it closes an engine that
// does not exit 30 s after its last line now too: `FIM_SEM_SAIDA_MS`). Once stdout is written out.
process.stdout.write('', () => process.exit(process.exitCode ?? 0))
