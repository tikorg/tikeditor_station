// Stills of ONE piece of the editor's project, drawn from its data: what the agent looks at now that an
// order renders no video (2026-11-10, AGENTE_NOVO.md 2). The same composition and the same document
// `{ peca, midias, pecas }` the customer's player and "Baixar" draw, one still per second asked.
//
//   node projeto_quadros.mjs --projeto <dir> --dados <doc.json> --raiz <dir> --saida <dir> --prefixo <p>
//                            --segundos 1.5,12,30 [--nomes a,b,c] [--folha <sheet.jpg> --fonte <ttf>]
//                            [--escala 0.5] [--formato jpeg|png] [--exato] [--cena-do-clipe]
//
// - One bundle and one browser for every still of the call. The bundle is the station`s KEPT one when
//   the project did not change (`pacote.mjs`, the same copy "Baixar" renders from): a `frame` no longer
//   pays webpack. This call`s clone of it, with the media linked in, lives in the call`s own folder
//   under TMPDIR and goes with the process, however it ends (K3, 2026-11-12: until then every `frame`
//   left a `remotion-webpack-bundle-*` of 34 MB behind when it was cut short).
// - A media whose `url` is a path (relative to --raiz, or absolute) is hard-LINKED into the bundle (a
//   recording is gigabytes); only when the link cannot be made (another disk) it is copied, and the
//   result says how many of each. An http(s) url is left to Remotion.
// - Every still is measured: the resting box of each card and overlay (`geometria`, % of the frame), each
//   piece with its own shadow and the text-shadow the browser computed for it (`sombras`, only when one is), and,
//   on a frame the probe samples (every 5th: the second asked is moved to the nearest one, at most
//   0,07 s), each text something covers or its own box cuts, and each text's height.
// - `--folha`: the stills side by side with their seconds (folha.py).
// - `--exato` (2026-12-11, `imagem video --peca`): each still on the frame of its own second (the nearest),
//   never moved to a frame the probe samples: the scene's frames a clip starts and ends on.
// - `--cena-do-clipe` (2026-12-11, `imagem video --peca`): a 3D scene's screen draws only its picture (no
//   label, panel or caption over it: the clip's model would redraw their letters; in the piece they stay over
//   the clip) and says, on each still, which of its planos it drew and whether a passage between two was
//   under way (`plano` { indice, passagem }; none when no such screen is on).
// - `--sequencia <dir> [--lado 512]` (WP3c, `frame --peca <id> --laco | --figurinha`): no stills; EVERY
//   frame of the piece as a PNG with its alpha (`q00000.png` …), drawn by the browser with the frame's
//   width at --lado px (a sticker's 512: the frames "Baixar" makes the sticker from). `ok` { sequencia,
//   quadros, fps, largura, altura, fim }.
// stdout: NDJSON, like every engine: `andando`, then `ok` { arquivos, quadros: [{ segundo, arquivo,
// geometria, cobertos, cortados, textos }], fim, largura, altura } or `erro` { mensagem }.
// A document the composition refuses (a card whose fields break its screen, a block that cannot be
// drawn) is the `erro`, with the reasons: nothing is drawn with a piece missing.
// (K8) the engine never outlives the station that started it, nor its browser the engine
import './orfao.mjs'
import { execFile } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs, promisify } from 'node:util'

import { facesEmDados } from './faces_do_catalogo.mjs'
import { ligarRecortes } from './pessoa_recortada.mjs'
import { ligarLuzes } from './luz_feita.mjs'
import { pacoteEm, pastaDaChamada } from './pacote.mjs'
import { desenhaEm3d, desenhoDo3d, semPlacaDeNovo } from './placa.mjs'

const run = promisify(execFile)
// How long one frame may wait for what it draws (Remotion's `delayRender`, 28 s by default here): the first
// frame of a video copies that WHOLE file into Remotion's assets. On 2026-12-09 a 12 min 4K HEVC 10-bit
// recording (5,7 GB) drew 0 of 4 stills in 28 s and 4 of 4 in 118 s with this. The same net as the render
// (remotion.mjs); the light copy of a heavy video, when it has come, is what the stills read.
const ESPERA_MS = 120_000
const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
// (2026-12-17) set while the 3D is drawn on the computer's card (`placa.mjs`): a failure goes again without it
let naPlaca = null
const fail = mensagem => {
  if (naPlaca) semPlacaDeNovo()
  emit({ tipo: 'erro', erro: { mensagem } })
  process.exit(1)
}

// (K9) When a frame fails, Remotion is still closing that frame's page on its own (a
// `Target.closeTarget` nobody awaits) while this engine closes the browser. With the machine busy the
// browser went first, that call was rejected with "Target closed" and, being nobody's, it ended the
// process BEFORE the engine said what was wrong: the agent read a protocol stack instead of the
// sentence about its piece (`tela_logo_animado`, red in the whole suite on Linux, green alone). A
// call the browser refuses because it is already closing is not a failure of the drawing; anything
// else nobody caught still ends the process, as before.
process.on('unhandledRejection', erro => {
  if (/Target closed/.test(String(erro?.message ?? erro))) return

  throw erro
})

const { values } = parseArgs({
  options: {
    projeto: { type: 'string' },
    dados: { type: 'string' },
    raiz: { type: 'string' },
    saida: { type: 'string' },
    prefixo: { type: 'string', default: 'peca' },
    segundos: { type: 'string' },
    nomes: { type: 'string' },
    folha: { type: 'string' },
    fonte: { type: 'string' },
    escala: { type: 'string', default: '0.5' },
    // `png`: a still with no compression loss (a pixel comparison); the agent's stills are jpeg
    formato: { type: 'string', default: 'jpeg' },
    // the last N stills are drawn and measured but stay out of the sheet (the editor's review reads them)
    'fora-da-folha': { type: 'string', default: '0' },
    // (2026-11-23) with --folha: the stills are a stretch of the video in order; measure how much changes
    // from each to the next (folha.py) and answer it as `movimento`
    movimento: { type: 'boolean', default: false },
    // (2026-12-10) `projeto tela nova`: the screen's own check of what it draws (`conta` of the still: a 3D
    // scene's plan count, desenho/conferir.js), asked only there, never on a `frame`
    'conferir-tela': { type: 'boolean', default: false },
    // (2026-12-11) the frame of each second exactly, and the plano a 3D scene drew there
    exato: { type: 'boolean', default: false },
    'cena-do-clipe': { type: 'boolean', default: false },
    // every frame as a PNG with its alpha, the frame's width at --lado px
    sequencia: { type: 'string' },
    lado: { type: 'string', default: '512' }
  }
})

if (
  !values.projeto ||
  !values.dados ||
  (values.sequencia ? false : !values.saida || !values.segundos)
)
  fail(
    'uso: projeto_quadros.mjs --projeto <dir> --dados <doc.json> (--saida <dir> --segundos 1,5,9 | --sequencia <dir> [--lado 512])'
  )

const FPS = 30
/** The template's probe samples every 5th frame (src/take/sonda.ts). */
const SONDA_A_CADA = 5
/** Where the piece's local media are linked, inside the bundle's public folder. */
const PASTA = 'midia-do-projeto'
const project = path.resolve(values.projeto)
const raiz = path.resolve(values.raiz ?? '.')
const saida = path.resolve(values.saida ?? values.sequencia)
const segundos = (values.segundos ?? '0')
  .split(',')
  .map(Number)
  .filter(n => Number.isFinite(n) && n >= 0)
const nomes = (values.nomes ?? '').split(',').filter(Boolean)

// (2026-12-31) the whole film measured is 6 stills a second, up to 90 s: with 60 for every call,
// `frame --movimento tudo` failed on any film over 10 s
const MAX = values.movimento ? 541 : 60

if (!segundos.length || segundos.length > MAX)
  fail(`--segundos: de 1 a ${MAX} números`)

let doc

try {
  doc = JSON.parse(readFileSync(path.resolve(values.dados), 'utf8'))
} catch (error) {
  fail(`não li o documento ${values.dados}: ${error.message}`)
}

if (!doc?.peca || doc.peca.tipo !== 'video')
  fail('o documento não tem uma peça de vídeo (peca)')

if (!existsSync(path.join(project, 'src', 'index.ts')))
  fail('o projeto não tem src/index.ts')

// Remotion looks for its browser in <cwd>/node_modules/.remotion
process.chdir(project)

const require = createRequire(path.join(project, 'package.json'))
const load = name => import(pathToFileURL(require.resolve(name)).href)
const absoluta = url => /^[a-z][a-z0-9+.-]*:/i.test(url)
let serveUrl = null
// this call`s folder: the bundle`s clone and every temporary file (removed when the process ends)
const work = pastaDaChamada('quadros-')
let browser = null
let falha = null

try {
  const { bundle } = await load('@remotion/bundler')
  const { renderFrames, renderStill, selectComposition, openBrowser } =
    await load('@remotion/renderer')
  const override = (
    await import(pathToFileURL(path.join(project, 'webpack.mjs')).href)
  ).default

  emit({ tipo: 'andando', pct: 2, detalhe: 'Preparando os quadros' })
  serveUrl = path.join(work, 'bundle')
  await pacoteEm({
    project,
    bundleDir: serveUrl,
    fazer: outDir =>
      bundle({
        entryPoint: path.join(project, 'src', 'index.ts'),
        webpackOverride: override,
        publicDir: path.join(project, 'public'),
        outDir,
        enableCaching: false
      })
  })

  // the media: linked into the bundle's public folder (the same file, no copy)
  // a folder of its own: a project's public/ may already have a `midia/`
  const publica = path.join(serveUrl, 'public', PASTA)
  const midias = {}
  let ligadas = 0
  let copiadas = 0

  mkdirSync(publica, { recursive: true })

  for (const [id, midia] of Object.entries(doc.midias ?? {})) {
    const url = midia?.url

    if (typeof url !== 'string' || absoluta(url)) {
      midias[id] = midia
      continue
    }

    const origem = path.isAbsolute(url) ? url : path.join(raiz, url)

    if (!existsSync(origem)) {
      // drawn without it: the still says so where the media would be
      midias[id] = { ...midia, url: undefined }
      continue
    }

    const nome = `${id}${path.extname(origem).toLowerCase()}`
    const destino = path.join(publica, nome)

    rmSync(destino, { force: true })

    try {
      linkSync(origem, destino)
      ligadas++
    } catch {
      // another disk (a link cannot cross it): the file is copied this once
      copyFileSync(origem, destino)
      copiadas++
    }

    midias[id] = { ...midia, url: `${PASTA}/${nome}`, previa: undefined }
  }

  // (2026-12-08, CONTRATO_PEDIDOS 151) the person cut out: each cut in the order's folder linked like a media
  // (`pessoa_recortada.mjs`); a stretch with no cut is drawn without the effect (the page says it)
  Object.assign(
    midias,
    ligarRecortes(
      { ...doc, midias },
      {
        raiz,
        publica: path.join(serveUrl, 'public'),
        pasta: `${PASTA}/recortes`
      }
    ).midias
  )
  // (2026-12-11, CONTRATO_PEDIDOS 175) the lit stretches the same way (`luz_feita.mjs`): a trecho whose light was not
  // made yet is drawn as the recording
  Object.assign(
    midias,
    ligarLuzes(
      { ...doc, midias },
      {
        raiz,
        publica: path.join(serveUrl, 'public'),
        pasta: `${PASTA}/luz`
      }
    ).midias
  )

  // `estrito`: a document that cannot be drawn whole is an error with its reasons
  // (H1) the catalogue families a slides piece over this video is written in, with their files
  const faces = facesEmDados(doc.pecas)
  const inputProps = {
    ...doc,
    midias,
    ...(faces.length ? { faces } : {}),
    audio: 'full',
    estrito: true
  }

  // (2026-11-21, estilo Por dentro) a tela 3D desenha com WebGL: na placa de vídeo quando há uma (`placa.mjs`)
  const desenho3d = desenhaEm3d(project, doc)
    ? await desenhoDo3d(project)
    : null

  naPlaca = desenho3d?.placa ?? null
  browser = await openBrowser('chrome', {
    browserExecutable: process.env.TIK_CHROME || null,
    ...(desenho3d?.opcoes ?? {})
  })

  const composition = await selectComposition({
    serveUrl,
    id: 'Peca',
    inputProps,
    puppeteerInstance: browser,
    timeoutInMilliseconds: ESPERA_MS
  })
  // the whole piece, frame by frame, with its alpha (a loop to measure): no stills
  if (values.sequencia) {
    const dir = path.resolve(values.sequencia)
    const lado = Number(values.lado)

    if (!(lado >= 64 && lado <= 1080)) throw new Error('--lado: de 64 a 1080')

    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })

    const total = composition.durationInFrames
    let dito = -1

    // The engine opens its OWN browser for these frames, exactly as "Baixar" does (remotion.mjs): a
    // browser opened here and handed over draws the same piece one pixel to the side at a fractional
    // scale (measured 2026-11-11: every frame differed, and the sticker's test said 473.120 bytes at
    // quality 65 where the file came out with 496.880 at 75). Same frames = the same bytes.
    await browser.close({ silent: true }).catch(() => {})
    browser = null
    await renderFrames({
      composition,
      serveUrl,
      inputProps,
      imageFormat: 'png',
      outputDir: dir,
      scale: lado / composition.width,
      concurrency: 2,
      timeoutInMilliseconds: ESPERA_MS,
      onStart: () => {},
      onFrameUpdate: feitos => {
        const pct = Math.round(10 + (88 * feitos) / total)

        if (pct > dito) {
          dito = pct
          emit({
            tipo: 'andando',
            pct,
            detalhe: `Quadro ${feitos} de ${total}`
          })
        }
      }
    })

    const nomes = readdirSync(dir)
      .filter(name => name.endsWith('.png'))
      .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))

    if (nomes.length !== total)
      throw new Error(`saíram ${nomes.length} de ${total} quadros`)

    // `primeiro` (s) of the piece: the loop's files open on that frame, so the sequence is handed over
    // rotated exactly as "Baixar" rotates it (remotion.mjs, `firstFrameOf`: an even frame of the loop);
    // what is measured (the first frame, the seam, the sticker's bytes) is the file's
    const primeiro = Number(doc?.peca?.primeiro)
    const giro =
      Number.isFinite(primeiro) && primeiro > 0
        ? 2 * Math.round((primeiro * FPS) / 2)
        : 0

    if (giro >= total)
      throw new Error(
        `"primeiro" é ${String(primeiro).replace('.', ',')} s e o laço tem ${(total / FPS).toFixed(2).replace('.', ',')} s: é um segundo de dentro do laço`
      )

    nomes.forEach((name, i) =>
      renameSync(
        path.join(dir, name),
        path.join(
          dir,
          `q${String((i - giro + total) % total).padStart(5, '0')}.png`
        )
      )
    )
    // (laco.py measures the seam in the piece's own order: it turns the frames back by this)
    if (giro)
      writeFileSync(path.join(dir, 'giro.json'), JSON.stringify({ giro }))

    emit({
      tipo: 'ok',
      resultado: {
        sequencia: dir,
        quadros: total,
        fps: FPS,
        largura: Math.round(composition.width * (lado / composition.width)),
        altura: Math.round(composition.height * (lado / composition.width)),
        fim: total / FPS
      }
    })
    process.exit(0)
  }

  const ultimo = composition.durationInFrames - 1
  const quadros = []

  mkdirSync(saida, { recursive: true })

  for (const [i, segundo] of segundos.entries()) {
    // the nearest frame the probe samples (`--exato`: the second's own frame)
    const frame = values.exato
      ? Math.max(0, Math.min(ultimo, Math.round(segundo * FPS)))
      : Math.max(
          0,
          Math.min(
            ultimo - (ultimo % SONDA_A_CADA),
            Math.round((segundo * FPS) / SONDA_A_CADA) * SONDA_A_CADA
          )
        )
    const nome = nomes[i] ?? String(i + 1).padStart(2, '0')
    const arquivo = path.join(
      saida,
      `${values.prefixo}-${nome}.${values.formato === 'png' ? 'png' : 'jpg'}`
    )
    let geometria = []
    let sombras = []
    let sonda = null
    let conta = null
    let plano = null

    await renderStill({
      serveUrl,
      composition,
      inputProps,
      frame,
      output: arquivo,
      scale: Number(values.escala) || 0.5,
      ...(values.formato === 'png'
        ? { imageFormat: 'png' }
        : { imageFormat: 'jpeg', jpegQuality: 84 }),
      puppeteerInstance: browser,
      timeoutInMilliseconds: ESPERA_MS,
      envVariables: {
        TIK_GEOMETRIA: '1',
        TIK_SONDA: '1',
        ...(values['conferir-tela'] ? { TIK_CONFERIR_TELA: '1' } : {}),
        ...(values['cena-do-clipe'] ? { TIK_CENA_DO_CLIPE: '1' } : {})
      },
      onBrowserLog: log => {
        try {
          if (log.text.startsWith('TIK_TELA_AVISO ')) {
            const lido = JSON.parse(log.text.slice(15))

            if (
              lido &&
              Array.isArray(lido.linhas) &&
              Array.isArray(lido.avisos)
            )
              conta = {
                linhas: lido.linhas.map(String).slice(0, 4),
                avisos: lido.avisos.map(String).slice(0, 12),
                // (2026-12-17) the sounds the scene's code declares, by scene (the station checks them: `sons_da_cena.ts`)
                ...(lido.sons && typeof lido.sons === 'object'
                  ? { sons: lido.sons }
                  : {}),
                // (2026-12-20) the ways of drawing its scenes were built in (the station holds them to the model picked)
                ...(Array.isArray(lido.jeitos)
                  ? { jeitos: lido.jeitos.map(String).slice(0, 8) }
                  : {})
              }
          } else if (log.text.startsWith('TIK_CENA_PLANO ')) {
            const lido = JSON.parse(log.text.slice(15))

            if (lido && Number.isInteger(lido.indice))
              plano = {
                indice: lido.indice,
                passagem:
                  typeof lido.passagem === 'string' ? lido.passagem : null
              }
          } else if (log.text.startsWith('TIK_GEOMETRIA ')) {
            const lido = JSON.parse(log.text.slice(14))

            geometria = lido.itens ?? geometria
            sombras = lido.sombras ?? []
          } else if (log.text.startsWith('TIK_SOBREPOSTO '))
            sonda = JSON.parse(log.text.slice(15))
        } catch {}
      }
    })
    quadros.push({
      segundo: Number((frame / FPS).toFixed(3)),
      pedido: segundo,
      arquivo,
      geometria,
      // measured = the probe wrote its line AND the stage had a size when it looked (`palco`: Peca.tsx).
      // A line without it comes from a probe that ran before the layout: it saw nothing, so it says nothing.
      medido: sonda !== null && sonda.palco === true,
      cobertos: sonda?.palco === true ? (sonda.itens ?? []) : [],
      cortados: sonda?.palco === true ? (sonda.cortados ?? []) : [],
      textos: sonda?.palco === true ? (sonda.textos ?? []) : [],
      // (sombra, 2026-11-20) each piece with its own shadow, as the browser drew it
      ...(sombras.length ? { sombras } : {}),
      ...(conta ? { conta } : {}),
      ...(plano ? { plano } : {})
    })
    emit({
      tipo: 'andando',
      pct: Math.round(10 + (90 * (i + 1)) / segundos.length),
      detalhe: `Quadro ${i + 1} de ${segundos.length}`
    })
  }

  const arquivos = quadros.map(q => q.arquivo)
  const fora = Math.max(0, Math.floor(Number(values['fora-da-folha'])) || 0)
  const naFolha = quadros.slice(0, quadros.length - fora)

  let movimento = null

  if (values.folha && naFolha.length > 1) {
    const folha = path.resolve(values.folha)
    const medida = values.movimento ? path.join(work, 'movimento.json') : null

    await run(process.env.TIK_PYTHON || 'python3', [
      path.join(import.meta.dirname, 'folha.py'),
      '--saida',
      folha,
      '--fonte',
      values.fonte ??
        path.join(import.meta.dirname, '..', 'fonts', 'Inter.ttf'),
      '--colunas',
      String(Math.min(values.movimento ? 6 : 4, naFolha.length)),
      ...(medida ? ['--movimento', medida] : []),
      '--tempos',
      naFolha.map(q => q.segundo.toFixed(2)).join(','),
      ...naFolha.map(q => q.arquivo)
    ])
    arquivos.unshift(folha)

    if (medida) {
      try {
        movimento = JSON.parse(readFileSync(medida, 'utf8'))
      } catch {
        movimento = null
      }
    }
  }

  emit({
    tipo: 'ok',
    resultado: {
      arquivos,
      quadros,
      ...(movimento ? { movimento } : {}),
      // how each local media reached the bundle (a link costs nothing; a copy is the file's size)
      midias: { ligadas, copiadas },
      fim: composition.durationInFrames / FPS,
      largura: composition.width,
      altura: composition.height
    }
  })
} catch (error) {
  falha = String(error?.stderr || error?.message || error).slice(0, 3000)
} finally {
  await browser?.close({ silent: true }).catch(() => {})

  rmSync(work, { recursive: true, force: true })
}

if (falha !== null) fail(falha)
