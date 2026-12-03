// A FILMAGEM (2026-11-23; the owner approved "the junction": the agent draws, the station FILMS).
//
// A launch film's shots are written by the agent as screens of the library with `telas/motion.tsx`: a
// <Mundo> (the pieces, flat, in design px) seen by a camera that is a CSS transform. That picture is the
// one the editor's player, `frame` and the motion lock show, and it stays the piece's truth. At the FINAL
// render only (the Baixar), this module films each shot again with a compositing program (EffectCraft,
// an After Effects-like engine with a headless CLI): the world becomes a plate in a real 3D space, the
// agent's own camera is replayed frame by frame, and the engine adds what CSS cannot: true motion blur
// on the plate, light behind it. Every text and drawing is still the agent's; the engine only films.
//
// How, per run:
//   1. one pass with NO screenshot (`TIK_PLACA=vista`): each <Mundo> says its camera on every frame;
//   2. the frames with exactly ONE world are grouped into shots (two shots overlapping, or a shot under
//      12 frames, stay as rendered);
//   3. per shot, three passes of PNGs: the ground (what is painted under the world), the world flat and
//      with no camera on a transparent ground (the plate, at up to 2x), the front (title, captions);
//   4. a script written here puts the three in a comp (camera at the CSS perspective, the plate under two
//      nulls: X rotation outside, Y inside, the order of the CSS transform) and the CLI renders PNGs;
//   5. ffmpeg lays the filmed frames over `raw` on their seconds; the sound is copied.
//
// It NEVER fails the render: no binary, a pass that breaks, the engine's clock, a frame count that does not
// match → the piece goes out as rendered, with a line in `notas` saying why.
//
// Env: TIK_EFFECTCRAFT (the CLI; default /opt/tikeditor/runtime/effectcraft/bin/effectcraft-cli),
// TIK_FILMAR=0 (off), TIK_FILMAR_NEUTRO=1 (no blur, no light: the acceptance test compares this against
// the plain render), TIK_FILMAR_GUARDAR=<dir> (keeps the passes and the script of each shot there).
import { execFile, spawn } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const LOG = 'TIK_VISTA '
const MIN_FRAMES = 12
const PLATE_MAX = 2
/** The engine's clock for one shot: 3 s a frame, never under 3 min. */
const clockOf = frames => Math.max(180_000, frames * 3_000)
export const BIN_PADRAO =
  '/opt/tikeditor/runtime/effectcraft/bin/effectcraft-cli'

export const binDaFilmagem = () => {
  if (process.env.TIK_FILMAR === '0') return null
  const bin = process.env.TIK_EFFECTCRAFT || BIN_PADRAO

  return existsSync(bin) ? bin : null
}

/** The shots of a run: frames with exactly one world, grouped while the world is the same one. */
export const tomadasDe = (vistas, minimo = MIN_FRAMES) => {
  const quadros = [...vistas.keys()].sort((a, b) => a - b)
  const tomadas = []
  let atual = null

  for (const q of quadros) {
    const doQuadro = vistas.get(q)
    const uma = doQuadro.size === 1 ? [...doQuadro.values()][0] : null

    if (uma && atual && atual.id === uma.id && q === atual.ate + 1) {
      atual.ate = q
      atual.vistas.push(uma)
    } else {
      if (atual) tomadas.push(atual)
      atual = uma ? { id: uma.id, de: q, ate: q, vistas: [uma] } : null
    }
  }
  if (atual) tomadas.push(atual)

  return tomadas.filter(t => t.ate - t.de + 1 >= minimo)
}

/** How many times the frame the plate is rendered at: enough for the closest the camera gets, capped. */
export const escalaDaPlaca = vistas => {
  const perto = Math.max(...vistas.map(v => (v.escala * v.k) / v.sp))

  return Math.min(PLATE_MAX, Math.max(1, Math.ceil(perto * 4) / 4))
}

/** The engine's rotation signs against CSS rotateX / rotateY (TIK_FILMAR_SINAIS="rx,ry" only to measure). */
const SINAIS = (() => {
  const [rx, ry] = (process.env.TIK_FILMAR_SINAIS || '-1,-1')
    .split(',')
    .map(Number)

  return { rx, ry }
})()

const n = (valor, casas = 4) => Number(valor.toFixed(casas))

/**
 * The script of one shot (After Effects object model). `pastas`: the first PNG of each pass. `sinais`: the
 * engine's rotation signs against CSS (measured once by the acceptance test; kept here as the default).
 */
export const roteiroDe = ({
  tomada,
  fps,
  W,
  H,
  S,
  perspectiva,
  pastas,
  cor,
  neutro,
  sinais = SINAIS
}) => {
  const P = W * perspectiva
  const dur = (tomada.ate - tomada.de + 1) / fps
  const chaves = tomada.vistas.map((v, i) => {
    const s = v.escala * v.k

    return [
      n(i / fps, 5),
      // the plate's pixel of the world point the camera looks at
      n((W / 2 + v.sp * (v.x - v.largura / 2)) * S, 2),
      n((H / 2 + v.sp * (v.y - v.altura / 2)) * S, 2),
      n((s / (v.sp * S)) * 100, 4),
      n(v.rx * sinais.rx, 3),
      n(v.ry * sinais.ry, 3)
    ]
  })
  const [r, g, b] = cor
  const sequencia = arquivo =>
    `(function(){var io=new ImportOptions(new File(${JSON.stringify(arquivo)}));io.sequence=true;try{io.forceAlphabetical=true}catch(e){}var f=app.project.importFile(io);try{f.mainSource.conformFrameRate=${fps}}catch(e){}return f})()`

  return `// gerado por container/render/filmar.mjs: a tomada ${tomada.id}, quadros ${tomada.de} a ${tomada.ate}
var W=${W},H=${H},P=${n(P, 2)},FPS=${fps},DUR=${n(dur, 5)};
function tr(l,nome){return l.property("ADBE Transform Group").property(nome)}
var comp=app.project.items.addComp("Main",W,H,1,DUR,FPS);
var chao=comp.layers.add(${sequencia(pastas.chao)});
tr(chao,"ADBE Position").setValue([W/2,H/2]);
var fora=comp.layers.addNull(DUR);fora.threeDLayer=true;fora.name="rx";
tr(fora,"ADBE Anchor Point").setValue([0,0,0]);tr(fora,"ADBE Position").setValue([W/2,H/2,0]);
var dentro=comp.layers.addNull(DUR);dentro.threeDLayer=true;dentro.name="ry";
tr(dentro,"ADBE Anchor Point").setValue([0,0,0]);dentro.parent=fora;tr(dentro,"ADBE Position").setValue([0,0,0]);
${
  neutro
    ? ''
    : `var halo=comp.layers.addShape();halo.name="luz";
(function(){var v=halo.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
v.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([W*0.8,H*1.1]);
v.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([${n(r)},${n(g)},${n(b)},1]);
halo.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2").property(1).setValue(${Math.round(W * 0.1)})})();
halo.threeDLayer=true;halo.parent=dentro;tr(halo,"ADBE Position").setValue([0,0,${Math.round(W * 0.04)}]);tr(halo,"ADBE Opacity").setValue(38);`
}
var placa=comp.layers.add(${sequencia(pastas.mundo)});placa.threeDLayer=true;placa.name="placa";
placa.parent=dentro;tr(placa,"ADBE Position").setValue([0,0,0]);
var CH=${JSON.stringify(chaves)};
var pa=tr(placa,"ADBE Anchor Point"),pe=tr(placa,"ADBE Scale"),px=tr(fora,"ADBE Rotate X"),py=tr(dentro,"ADBE Rotate Y");
for(var i=0;i<CH.length;i++){var c=CH[i];pa.setValueAtTime(c[0],[c[1],c[2],0]);pe.setValueAtTime(c[0],[c[3],c[3],c[3]]);px.setValueAtTime(c[0],c[4]);py.setValueAtTime(c[0],c[5]);}
var cam=comp.layers.addCamera("camera",[W/2,H/2]);
tr(cam,"ADBE Position").setValue([W/2,H/2,-P]);tr(cam,"ADBE Anchor Point").setValue([W/2,H/2,0]);
try{cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(P)}catch(e){writeLn("zoom: "+e)}
var frente=comp.layers.add(${sequencia(pastas.frente)});
tr(frente,"ADBE Position").setValue([W/2,H/2]);
${neutro ? '' : 'placa.motionBlur=true;comp.motionBlur=true;try{comp.shutterAngle=70}catch(e){writeLn("shutter: "+e)}'}
"ok"
`
}

/** The PNGs of a folder in frame order, renamed `<prefixo>00000.png`…: one name pattern for every pass. */
const emOrdem = (pasta, prefixo = 'f') => {
  const nomes = readdirSync(pasta)
    .filter(nome => nome.endsWith('.png'))
    .sort(
      (a, b) =>
        Number(a.match(/(\d+)\.png$/)[1]) - Number(b.match(/(\d+)\.png$/)[1])
    )

  nomes.forEach((nome, i) =>
    renameSync(
      path.join(pasta, nome),
      path.join(pasta, `_${prefixo}${String(i).padStart(5, '0')}.png`)
    )
  )
  nomes.forEach((_, i) =>
    renameSync(
      path.join(pasta, `_${prefixo}${String(i).padStart(5, '0')}.png`),
      path.join(pasta, `${prefixo}${String(i).padStart(5, '0')}.png`)
    )
  )

  return nomes.length
}

const hexParaRgb = hex => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? '').trim())

  if (!m) return [1, 0.45, 0.1]

  return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255)
}

/**
 * (2026-11-27) The station stops a "Baixar" render that goes 20 min with no line (`SILENCIO_DO_MOTOR_MS`). The
 * filming program says nothing while it renders a shot and its clock is 3 s a frame (a 600-frame shot: 30 min):
 * `falar` once every `cadaMs` while `fazer` runs, never past that clock, which kills the program.
 */
export const falandoEnquanto = async (falar, fazer, cadaMs = 60_000) => {
  const relogio = setInterval(falar, cadaMs)

  try {
    return await fazer()
  } finally {
    clearInterval(relogio)
  }
}

/**
 * ffmpeg with `falou` on its own progress (`-progress pipe:1`): the junction encodes the whole video again, and
 * a hung ffmpeg says nothing. Rejects with the error's `stderr`, as `execFile` does.
 */
export const ffmpegFalando = (args, falou) =>
  new Promise((resolve, reject) => {
    const filho = spawn(
      'ffmpeg',
      ['-nostats', '-progress', 'pipe:1', ...args],
      {
        stdio: ['ignore', 'pipe', 'pipe']
      }
    )
    let stderr = ''

    filho.stderr.on('data', d => {
      stderr = (stderr + d).slice(-4000)
    })
    filho.stdout.on('data', d => {
      if (/out_time_us=\d+/.test(String(d))) falou()
    })
    filho.on('error', reject)
    filho.on('close', code =>
      code === 0
        ? resolve()
        : reject(
            Object.assign(new Error(`ffmpeg saiu com ${code}`), { stderr })
          )
    )
  })

/**
 * Films the shots of `raw` in place. Answers `{ tomadas: [{de, ate}], notas: [] }`, or null when there is
 * nothing to film (no engine, no world). Never throws.
 */
export async function filmar({
  raw,
  work,
  serveUrl,
  composition,
  inputProps,
  renderer,
  doNavegador = {},
  concorrencia = 2,
  frameRange = null,
  cor,
  perspectiva = 1.6,
  // (2026-11-27) the decoded frames <OffthreadVideo> keeps, as the render's own passes (remotion.mjs
  // `VIDEO_CACHE_BYTES`). Left to Remotion's default, the TRAVERSE video's first pass grew the compositor
  // to 2,5 GB over a 1440×2560 recording, the render's 4 GB were passed and the kernel killed it.
  cacheDeVideo = 512 * 1024 * 1024,
  andar = () => {}
}) {
  const bin = binDaFilmagem()

  if (!bin) return null
  const notas = []
  const pasta = path.join(work, 'filmagem')
  // (2026-11-27) a pass speaks while its frames come, at most every 10 s: the station stops a "Baixar"
  // render that goes 20 min with no line (`SILENCIO_DO_MOTOR_MS`), and the first pass reads the whole video
  let falouEm = 0
  const aCadaQuadro = detalhe => () => {
    if (Date.now() - falouEm < 10_000) return
    falouEm = Date.now()
    andar(detalhe)
  }

  const guardar = process.env.TIK_FILMAR_GUARDAR || null
  const neutro = process.env.TIK_FILMAR_NEUTRO === '1'

  try {
    const { renderFrames } = renderer
    const fps = composition.fps
    const W = composition.width
    const H = composition.height
    const primeiro = frameRange ? frameRange[0] : 0
    const doTrecho = frameRange ? { frameRange } : {}
    const comum = {
      composition,
      serveUrl,
      inputProps,
      ...doNavegador,
      offthreadVideoCacheSizeInBytes: cacheDeVideo,
      logLevel: 'error',
      muted: true,
      onStart: () => {}
    }
    // 1. the camera of every frame
    const vistas = new Map()

    await renderFrames({
      ...comum,
      ...doTrecho,
      imageFormat: 'none',
      outputDir: null,
      concurrency: Math.max(4, concorrencia),
      envVariables: { TIK_PLACA: 'vista' },
      onFrameUpdate: aCadaQuadro('Filmando as cenas'),
      onBrowserLog: log => {
        if (!log.text.startsWith(LOG)) return

        try {
          const v = JSON.parse(log.text.slice(LOG.length))

          if (!vistas.has(v.q)) vistas.set(v.q, new Map())
          vistas.get(v.q).set(v.id, v)
        } catch {
          // a line that is not ours
        }
      }
    })
    if (!vistas.size) return null
    const tomadas = tomadasDe(vistas)

    if (!tomadas.length) return null
    mkdirSync(pasta, { recursive: true })
    const filmadas = []

    for (const [i, tomada] of tomadas.entries()) {
      const aqui = path.join(pasta, `t${i}`)
      const quadros = tomada.ate - tomada.de + 1
      const S = escalaDaPlaca(tomada.vistas)

      try {
        andar(`Filmando a cena ${i + 1} de ${tomadas.length}`)
        // 3. the three layers of the shot
        for (const camada of ['chao', 'mundo', 'frente']) {
          const dir = path.join(aqui, camada)

          mkdirSync(dir, { recursive: true })
          await renderFrames({
            ...comum,
            frameRange: [tomada.de, tomada.ate],
            imageFormat: 'png',
            outputDir: dir,
            scale: camada === 'mundo' ? S : 1,
            concurrency: concorrencia,
            envVariables: { TIK_PLACA: camada },
            onFrameUpdate: aCadaQuadro(
              `Filmando a cena ${i + 1} de ${tomadas.length}`
            )
          })
          const feitos = emOrdem(dir)

          if (feitos !== quadros)
            throw new Error(
              `a camada ${camada} saiu com ${feitos} quadros, e a cena tem ${quadros}`
            )
        }
        // 4. the engine
        const roteiro = path.join(aqui, 'cena.jsx')
        const projeto = path.join(aqui, 'cena.ecproj')
        const saida = path.join(aqui, 'filmado')

        writeFileSync(
          roteiro,
          roteiroDe({
            tomada,
            fps,
            W,
            H,
            S,
            perspectiva,
            cor: hexParaRgb(cor),
            neutro,
            pastas: {
              chao: path.join(aqui, 'chao', 'f00000.png'),
              mundo: path.join(aqui, 'mundo', 'f00000.png'),
              frente: path.join(aqui, 'frente', 'f00000.png')
            }
          })
        )
        mkdirSync(saida, { recursive: true })
        const relogio = { timeout: clockOf(quadros), killSignal: 'SIGKILL' }
        const cena = `Filmando a cena ${i + 1} de ${tomadas.length}`
        const escrito = await falandoEnquanto(
          () => andar(cena),
          () =>
            run(bin, ['script', roteiro, '--empty', '--save-as', projeto], {
              ...relogio,
              maxBuffer: 8 * 1024 * 1024
            })
        )

        if (/^(zoom|shutter): /m.test(escrito.stdout))
          notas.push(
            `filmagem: ${escrito.stdout.match(/^(zoom|shutter): .*/m)[0].slice(0, 200)}`
          )
        await falandoEnquanto(
          () => andar(cena),
          () =>
            run(
              bin,
              [
                'render',
                '--project',
                projeto,
                '--comp',
                'Main',
                '--out',
                path.join(saida, 'q.png'),
                '--format',
                'png'
              ],
              { ...relogio, maxBuffer: 8 * 1024 * 1024 }
            )
        )
        const filmados = emOrdem(saida, 'q')

        if (filmados !== quadros)
          throw new Error(
            `o programa de filmagem devolveu ${filmados} quadros, e a cena tem ${quadros}`
          )
        if (guardar) {
          mkdirSync(guardar, { recursive: true })
          cpSync(aqui, path.join(guardar, `t${i}`), { recursive: true })
        }
        // (the passes are heavy: a plate at 2x is ~3 MB a frame; only the filmed frames stay)
        for (const camada of ['chao', 'mundo', 'frente'])
          rmSync(path.join(aqui, camada), { recursive: true, force: true })
        filmadas.push({ de: tomada.de, ate: tomada.ate, saida, S })
      } catch (error) {
        if (guardar && existsSync(aqui)) {
          mkdirSync(guardar, { recursive: true })
          cpSync(aqui, path.join(guardar, `t${i}`), { recursive: true })
        }
        rmSync(aqui, { recursive: true, force: true })
        notas.push(
          `filmagem: a cena de ${(tomada.de / fps).toFixed(1)} s a ${((tomada.ate + 1) / fps).toFixed(1)} s ficou como desenhada (${String(error?.stderr || error?.message || error).slice(-300)})`
        )
      }
    }
    if (!filmadas.length) return { tomadas: [], notas }
    // 5. the filmed frames over the picture, on their seconds; the sound as it is
    andar('Juntando as cenas filmadas')
    const entradas = []
    const filtros = []
    let antes = '0:v'

    filmadas.forEach((f, i) => {
      const t0 = (f.de - primeiro) / fps
      const t1 = (f.ate - primeiro + 0.5) / fps

      entradas.push(
        '-framerate',
        String(fps),
        '-i',
        path.join(f.saida, 'q%05d.png')
      )
      filtros.push(
        `[${i + 1}:v]scale=${W}:${H}:out_color_matrix=bt709:out_range=tv,format=yuv420p,setpts=PTS-STARTPTS+${t0.toFixed(5)}/TB[f${i}]`,
        `[${antes}][f${i}]overlay=enable='between(t,${t0.toFixed(5)},${t1.toFixed(5)})':eof_action=pass:format=yuv420[v${i}]`
      )
      antes = `v${i}`
    })
    const junto = path.join(pasta, 'junto.mp4')

    await ffmpegFalando(
      [
        '-v',
        'error',
        '-y',
        '-i',
        raw,
        ...entradas,
        '-filter_complex',
        filtros.join(';'),
        '-map',
        `[${antes}]`,
        '-map',
        '0:a?',
        '-c:a',
        'copy',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '17',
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
        '-movflags',
        '+faststart',
        junto
      ],
      aCadaQuadro('Juntando as cenas filmadas')
    )
    renameSync(junto, raw)

    return {
      tomadas: filmadas.map(f => ({ de: f.de, ate: f.ate, placa: f.S })),
      notas
    }
  } catch (error) {
    notas.push(
      `filmagem: a peça ficou como desenhada (${String(error?.stderr || error?.message || error).slice(-300)})`
    )

    return { tomadas: [], notas }
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}
