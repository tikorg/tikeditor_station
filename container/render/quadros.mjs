// The frame engine: stills of a rendered video, for the agent to LOOK at (the `frame` tool).
// Run by the station against the job's /work.
//
//   node quadros.mjs --video <mp4> --saida <dir> --prefixo reels --segundos 1,5,9
//   node quadros.mjs --video <mp4> --saida <dir> --prefixo reels --folha
//
// --segundos: one full-size JPG per second asked (<prefixo>-<s>.jpg; past the end = the last frame).
// --folha --segundos 40,45,50: the sheet of those seconds (the `frame --midia` of a stretch of a file).
// --folha --lista <json>: ONE sheet of stills of SEVERAL files, [{video, segundo, rotulo}] (`frame --fora`:
// a still of each stretch out of the video of every file, each saying which file and second).
// --lista <json> (no --folha): one 480-px still per item, for a model to describe (`projeto falas --fora`).
// A list's `video` is relative to --raiz (the job's folder: /work in the order container).
// --folha: one contact sheet (<prefixo>-folha.jpg): a still every ~2 s (at most 24), 270 px wide,
// the time written on each, 6 per row (the apptake skill's stills.sh + sheet.py): ffmpeg cuts each
// still at its own second (the label is that frame's time), folha.py (Pillow, `TIK_PYTHON` or python3) lays them out and writes the times. Never
// ffmpeg's drawtext: the order image's static ffmpeg has none, and every sheet failed there.
//
// --cenas (2026-12-11, CONTRATO_PEDIDOS 168): the video's shots (ffmpeg's scene change) and a still every
// ≤ 3 s of each (at most 40), on sheets of at most 16 (8 of a standing video), the second written on each
// still: what a model reads to write the video's scenes. `resultado` adds `duracao`, `cortes`, `quadros`.
//
// stdout: NDJSON lines as the gateway protocol (`ok` with the files, or `erro`).
import { execFile } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseArgs, promisify } from 'node:util'

const run = promisify(execFile)
const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
const fail = mensagem => {
  emit({ tipo: 'erro', erro: { codigo: 'E_ESTACAO', mensagem } })
  process.exit(1)
}

const { values } = parseArgs({
  options: {
    video: { type: 'string' },
    saida: { type: 'string' },
    prefixo: { type: 'string', default: 'video' },
    segundos: { type: 'string' },
    folha: { type: 'boolean' },
    cenas: { type: 'boolean' },
    lista: { type: 'string' },
    raiz: { type: 'string' },
    fonte: {
      type: 'string',
      default: path.join(import.meta.dirname, '..', 'fonts', 'Inter.ttf')
    }
  },
  strict: true
})
if (values.lista) {
  await folhaDaLista()
  process.exit(0)
}
if (!values.video || !values.saida || !existsSync(values.video))
  fail(
    'uso: quadros.mjs --video <mp4> --saida <dir> (--segundos 1,5 | --folha)'
  )
if (!values.folha && !values.segundos && !values.cenas)
  fail('use --segundos, --folha ou --cenas')
mkdirSync(values.saida, { recursive: true })

const duration = Number(
  (
    await run('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      values.video
    ])
  ).stdout.trim()
)
const files = []
if (values.cenas) {
  await cenasDoVideo(duration)
  process.exit(0)
}
try {
  if (values.segundos && !values.folha) {
    for (const value of values.segundos.split(',').map(Number)) {
      const at = Math.max(0, Math.min(value, duration - 0.05))
      const file = path.join(
        values.saida,
        `${values.prefixo}-${value.toFixed(2)}.jpg`
      )
      await run('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-ss',
        String(at),
        '-i',
        values.video,
        '-frames:v',
        '1',
        '-q:v',
        '3',
        file
      ])
      files.push(path.resolve(file))
    }
  } else {
    const count = Math.min(24, Math.max(1, Math.ceil(duration / 2)))
    const step = duration / count
    const stills = mkdtempSync(
      path.join(process.env.TMPDIR || os.tmpdir(), 'folha-')
    )
    // the seconds asked (at most 24), else a still every ~2 s across the video
    const asked = values.segundos
      ? values.segundos
          .split(',')
          .map(Number)
          .filter(n => Number.isFinite(n) && n >= 0)
          .slice(0, 24)
      : null
    // each still cut AT its second (an accurate seek, like --segundos), so the time written on it is
    // the frame's: ffmpeg's fps=1/step filter emits, for slot n, the last frame that rounds to n,
    // i.e. the frame at ~(n + 0.5) × step, and every tile showed half a step later than its label
    // (a tile labelled 7.3 s showed ~8.2 s)
    const times = (
      asked?.length ? asked : Array.from({ length: count }, (_, i) => i * step)
    ).map(at => Math.max(0, Math.min(at, duration - 0.05)))
    try {
      for (const [index, at] of times.entries()) {
        await run('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-ss',
          at.toFixed(3),
          '-i',
          values.video,
          '-frames:v',
          '1',
          '-vf',
          'scale=270:-2',
          '-q:v',
          '3',
          path.join(stills, `q-${String(index + 1).padStart(3, '0')}.jpg`)
        ])
      }
      const cut = readdirSync(stills)
        .filter(name => /^q-\d{3}\.jpg$/.test(name))
        .sort()
      if (!cut.length) throw new Error('nenhum quadro saiu do vídeo')
      const file = path.join(values.saida, `${values.prefixo}-folha.jpg`)
      await run(process.env.TIK_PYTHON || 'python3', [
        path.join(import.meta.dirname, 'folha.py'),
        '--saida',
        file,
        '--fonte',
        values.fonte,
        '--colunas',
        String(Math.min(6, cut.length)),
        '--tempos',
        cut
          .map(name => times[Number(name.slice(2, 5)) - 1].toFixed(2))
          .join(','),
        ...cut.map(name => path.join(stills, name))
      ])
      files.push(path.resolve(file))
    } finally {
      rmSync(stills, { recursive: true, force: true })
    }
  }
  emit({ tipo: 'ok', resultado: { arquivos: files } })
} catch (error) {
  fail(String(error?.stderr || error?.message || error).slice(0, 2000))
}

/** `--folha --lista <json>`: the stills of several files on one sheet, each with its own label. */
async function folhaDaLista() {
  if (!values.saida)
    fail('uso: quadros.mjs --lista <json> [--folha] --saida <dir>')
  let lista
  try {
    lista = JSON.parse(readFileSync(values.lista, 'utf8'))
  } catch (error) {
    fail(`a lista não abriu: ${error?.message ?? error}`)
  }
  // (2026-11-21) a list's videos are paths of the job's folder, resolved against --raiz: inside the
  // order container the folder is /work, never the station's path
  const raiz = path.resolve(values.raiz ?? '.')
  const itens = (Array.isArray(lista) ? lista : [])
    .map(item =>
      item && typeof item.video === 'string'
        ? {
            ...item,
            video: path.isAbsolute(item.video)
              ? item.video
              : path.join(raiz, item.video)
          }
        : item
    )
    .filter(
      item =>
        item &&
        typeof item.video === 'string' &&
        existsSync(item.video) &&
        Number.isFinite(item.segundo) &&
        typeof item.rotulo === 'string'
    )
    .slice(0, 48)
  if (!itens.length)
    fail('a lista não tem nenhum quadro de um arquivo que exista')
  mkdirSync(values.saida, { recursive: true })
  // (2026-11-21) no --folha: one still per item, 480 px wide, for a model to read (the described stretches)
  if (!values.folha) {
    const quadros = []
    for (const [index, item] of itens.entries()) {
      const file = path.join(
        values.saida,
        `q-${String(index + 1).padStart(3, '0')}.jpg`
      )
      try {
        await run('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-ss',
          Math.max(0, item.segundo).toFixed(3),
          '-i',
          item.video,
          '-frames:v',
          '1',
          '-vf',
          'scale=480:-2',
          '-q:v',
          '4',
          file
        ])
        if (existsSync(file))
          quadros.push({ rotulo: item.rotulo, arquivo: path.resolve(file) })
      } catch {}
    }
    if (!quadros.length) fail('nenhum quadro saiu dos arquivos')
    emit({
      tipo: 'ok',
      resultado: { arquivos: quadros.map(q => q.arquivo), quadros }
    })
    return
  }
  const stills = mkdtempSync(
    path.join(process.env.TMPDIR || os.tmpdir(), 'folha-')
  )
  try {
    const feitos = []
    for (const [index, item] of itens.entries()) {
      const file = path.join(
        stills,
        `q-${String(index + 1).padStart(3, '0')}.jpg`
      )
      try {
        await run('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-ss',
          Math.max(0, item.segundo).toFixed(3),
          '-i',
          item.video,
          '-frames:v',
          '1',
          '-vf',
          'scale=270:-2',
          '-q:v',
          '3',
          file
        ])
        if (existsSync(file)) feitos.push({ file, item })
      } catch {}
    }
    if (!feitos.length) throw new Error('nenhum quadro saiu dos arquivos')
    const sheet = path.join(values.saida, `${values.prefixo}-folha.jpg`)
    await run(process.env.TIK_PYTHON || 'python3', [
      path.join(import.meta.dirname, 'folha.py'),
      '--saida',
      sheet,
      '--fonte',
      values.fonte,
      '--colunas',
      String(Math.min(6, feitos.length)),
      '--tempos',
      feitos.map(f => f.item.segundo.toFixed(2)).join(','),
      '--rotulos',
      feitos.map(f => f.item.rotulo.replaceAll('|', '/')).join('|'),
      ...feitos.map(f => f.file)
    ])
    emit({
      tipo: 'ok',
      resultado: {
        arquivos: [path.resolve(sheet)],
        quadros: feitos.map(f => f.item.rotulo)
      }
    })
  } catch (error) {
    fail(String(error?.stderr || error?.message || error).slice(0, 2000))
  } finally {
    rmSync(stills, { recursive: true, force: true })
  }
}

/**
 * `--cenas` (168): the cuts ffmpeg's scene score finds (on a 160-px copy:
 * the score is the same, the decode faster), a still every ≤ 3 s of each
 * shot at its middle(s), at most 40 spread evenly, cut AT its second, then
 * sheets of 4 columns (16 stills of a lying video, 8 of a standing one, so
 * a still stays ~350 px wide under folha.py's 1400 px).
 */
async function cenasDoVideo(duration) {
  if (!Number.isFinite(duration) || duration <= 0)
    fail('não deu pra ler a duração do vídeo')
  const LIMIAR = 0.3
  const PASSO = 3
  const MAX = 40
  const stills = mkdtempSync(
    path.join(process.env.TMPDIR || os.tmpdir(), 'cenas-')
  )
  try {
    const { stderr } = await run(
      'ffmpeg',
      [
        '-v',
        'info',
        '-nostats',
        '-i',
        values.video,
        '-an',
        '-vf',
        `scale=160:-2,select='gt(scene,${LIMIAR})',showinfo`,
        '-f',
        'null',
        '-'
      ],
      { maxBuffer: 64 * 1024 * 1024 }
    )
    const cortes = [...stderr.matchAll(/pts_time:\s*([0-9.]+)/g)]
      .map(match => Number(Number(match[1]).toFixed(2)))
      .filter(at => at > 0.3 && at < duration - 0.3)
    const bordas = [0, ...cortes, duration]
    let segundos = []
    for (let i = 0; i + 1 < bordas.length; i++) {
      const [de, ate] = [bordas[i], bordas[i + 1]]
      const n = Math.max(1, Math.floor((ate - de) / PASSO) + 1)
      for (let k = 0; k < n; k++)
        segundos.push(Number((de + ((ate - de) * (k + 0.5)) / n).toFixed(2)))
    }
    if (segundos.length > MAX)
      segundos = Array.from(
        { length: MAX },
        (_, i) => segundos[Math.round((i * (segundos.length - 1)) / (MAX - 1))]
      )
    const feitos = []
    for (const [index, at] of segundos.entries()) {
      const file = path.join(
        stills,
        `q-${String(index + 1).padStart(3, '0')}.jpg`
      )
      try {
        await run('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-ss',
          Math.max(0, Math.min(at, duration - 0.05)).toFixed(3),
          '-i',
          values.video,
          '-frames:v',
          '1',
          '-vf',
          'scale=384:-2',
          '-q:v',
          '3',
          file
        ])
        if (existsSync(file)) feitos.push({ file, at })
      } catch {}
    }
    if (!feitos.length) throw new Error('nenhum quadro saiu do vídeo')
    const tamanho = (
      await run('ffprobe', [
        '-v',
        'error',
        '-show_entries',
        'stream=width,height',
        '-of',
        'csv=p=0',
        feitos[0].file
      ])
    ).stdout
      .trim()
      .split(',')
      .map(Number)
    const porFolha = tamanho[1] > tamanho[0] ? 8 : 16
    const arquivos = []
    for (let i = 0; i < feitos.length; i += porFolha) {
      const parte = feitos.slice(i, i + porFolha)
      const sheet = path.join(
        values.saida,
        `${values.prefixo}-cenas-${String(arquivos.length + 1).padStart(2, '0')}.jpg`
      )
      await run(process.env.TIK_PYTHON || 'python3', [
        path.join(import.meta.dirname, 'folha.py'),
        '--saida',
        sheet,
        '--fonte',
        values.fonte,
        '--colunas',
        String(Math.min(4, parte.length)),
        '--tempos',
        parte.map(f => f.at.toFixed(2)).join(','),
        ...parte.map(f => f.file)
      ])
      arquivos.push(path.resolve(sheet))
    }
    emit({
      tipo: 'ok',
      resultado: {
        arquivos,
        duracao: Number(duration.toFixed(2)),
        cortes,
        quadros: feitos.map(f => f.at)
      }
    })
  } catch (error) {
    fail(String(error?.stderr || error?.message || error).slice(0, 2000))
  } finally {
    rmSync(stills, { recursive: true, force: true })
  }
}
