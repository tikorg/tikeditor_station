// THE BUNDLE KEPT, and the ONE folder an engine run writes its temporaries in (K3, 2026-11-12).
//
// Two engines bundle the project with webpack: `remotion.mjs` (what "Baixar" renders) and
// `projeto_quadros.mjs` (every `frame` of a video piece). Until K3 only the first kept its bundle; the
// second called Remotion's `bundle()` with no `outDir`, so EVERY `frame` made a new
// `remotion-webpack-bundle-*` (34 MB) in the temporary folder and paid webpack's 6 s again. A run that
// ended by `process.exit` inside its `try` (every `fail()`), by a signal or by a test's timeout never
// reached the `finally` that removed it: 1.047 of those folders (33 GB) in under two days of tests.
//
// - `pastaDaChamada(prefixo)`: ONE folder per engine run, under TMPDIR. `TMPDIR` of this process is
//   pointed at it, so whatever Remotion, Chrome, ffmpeg or Python make as "temporary" is born inside it,
//   and it is removed when the process ends, whatever the way: the end of the script, `process.exit`
//   (an `exit` listener, synchronous), SIGTERM, SIGINT, SIGHUP. Only SIGKILL escapes, and that one is
//   the caller's: the station's executor gives every run a folder of its own and removes it when the
//   child is gone (`src/gateway/executor.ts`).
// - `pacoteEm({ project, bundleDir, fazer })`: the bundle of `project` in `bundleDir`, from the kept
//   copy when there is one, else made by `fazer(bundleDir)` and kept.
//
// The kept copy (2026-11-11, G3): the bundle's OUTPUT in a folder of the station (`TIK_PACOTES`, else
// `.cache/pacotes` next to this repo; `TIK_PACOTES=0`: never), under a key that is the sha256 of
// everything the bundle is made from: every file of the project (after `preparar.mjs`; not
// `node_modules` nor `out`), the versions of Remotion and of node, and the install's own lock. The same
// project again: its copy is cloned into the run's folder (the order's media go into the CLONE, never
// into the kept one). Kept: the PACOTES_MAX used last. A folder that cannot be written (the order
// image's root is read-only): every run bundles, as before.
import { createHash } from 'node:crypto'
import {
  constants,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { fontesPeloNome } from './fontes_pelo_nome.mjs'

const PACOTES =
  process.env.TIK_PACOTES === '0'
    ? null
    : path.resolve(
        process.env.TIK_PACOTES ||
          path.join(import.meta.dirname, '..', '..', '.cache', 'pacotes')
      )
const PACOTES_MAX = Math.max(1, Number(process.env.TIK_PACOTES_MAX) || 12)
/** A file larger than this is told by its size and date, not read (a recording in a job's `public/`). */
const PACOTE_LER_ATE = 16 * 1024 * 1024

/**
 * This run's own folder, with TMPDIR pointed at it, removed when the process ends (any way but
 * SIGKILL). Call it once, before anything that may write a temporary file is loaded.
 */
export function pastaDaChamada(prefixo) {
  const work = mkdtempSync(
    path.join(process.env.TMPDIR || os.tmpdir(), prefixo)
  )
  const limpar = () => {
    // (a browser that is still closing may write one more file while the folder goes: tried again)
    try {
      rmSync(work, {
        recursive: true,
        force: true,
        maxRetries: 8,
        retryDelay: 150
      })
    } catch {}
  }

  process.env.TMPDIR = work
  process.on('exit', limpar)

  for (const [sinal, codigo] of [
    ['SIGTERM', 143],
    ['SIGINT', 130],
    ['SIGHUP', 129]
  ])
    process.on(sinal, () => {
      // the browser this run opened gets the signal's news a moment later and may write once more into
      // the folder (seen under load: the folder came back, empty): removed now, and again at `exit`
      limpar()
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400)
      process.exit(codigo)
    })

  return work
}

/** Where this project's bundle is (or would be) kept, or null when nothing is kept. */
export function pacoteGuardado(project) {
  if (!PACOTES) return null

  try {
    const hash = createHash('sha256')
    const versao = name => {
      try {
        return JSON.parse(
          readFileSync(
            path.join(project, 'node_modules', name, 'package.json'),
            'utf8'
          )
        ).version
      } catch {
        return '?'
      }
    }
    const instalado = path.join(project, 'node_modules', '.package-lock.json')

    hash.update(
      [
        'pacote 2',
        versao('@remotion/bundler'),
        versao('remotion'),
        versao('react'),
        versao('tailwindcss'),
        process.versions.node,
        existsSync(instalado)
          ? createHash('sha256').update(readFileSync(instalado)).digest('hex')
          : '-'
      ].join('\n')
    )

    const andar = dir => {
      for (const entry of readdirSync(dir, { withFileTypes: true }).sort(
        (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
      )) {
        if (
          dir === project &&
          ['node_modules', 'out', '.git', '.cache'].includes(entry.name)
        )
          continue

        const full = path.join(dir, entry.name)
        const stat = statSync(full)

        if (stat.isDirectory()) {
          andar(full)
          continue
        }

        hash.update(`\n${path.relative(project, full)}\0${stat.size}\0`)

        if (stat.size > PACOTE_LER_ATE) hash.update(String(stat.mtimeMs))
        else hash.update(readFileSync(full))
      }
    }

    andar(project)

    return path.join(PACOTES, hash.digest('hex').slice(0, 40))
  } catch {
    return null
  }
}

/** Keeps a bundle just made (a copy under a temporary name, then a rename: never half a bundle). */
function guardarPacote(bundleDir, guardado) {
  const provisorio = `${guardado}.${process.pid}.tmp`

  try {
    mkdirSync(PACOTES, { recursive: true })
    // only the bundle's CODE is kept: `public/` (the account's logo, whatever the order put there) never
    // leaves the run's folder; a run that takes the kept copy puts its own `public/` beside it
    cpSync(bundleDir, provisorio, {
      recursive: true,
      mode: constants.COPYFILE_FICLONE,
      filter: source =>
        path.relative(bundleDir, source).split(path.sep)[0] !== 'public'
    })
    renameSync(provisorio, guardado)

    // (a run killed mid-copy leaves its temporary folder: an hour later nobody is writing it)
    for (const name of readdirSync(PACOTES))
      if (
        /\.tmp$/.test(name) &&
        Date.now() - statSync(path.join(PACOTES, name)).mtimeMs > 3_600_000
      )
        rmSync(path.join(PACOTES, name), { recursive: true, force: true })

    const velhos = readdirSync(PACOTES)
      .filter(name => /^[0-9a-f]{40}$/.test(name))
      .map(name => ({
        name,
        em: statSync(path.join(PACOTES, name)).mtimeMs
      }))
      .sort((a, b) => b.em - a.em)
      .slice(PACOTES_MAX)

    for (const { name } of velhos)
      rmSync(path.join(PACOTES, name), { recursive: true, force: true })
  } catch {
    rmSync(provisorio, { recursive: true, force: true })
  }
}

/**
 * The project's bundle in `bundleDir` (a folder of this run). True: it came from the kept copy; false:
 * `fazer(bundleDir)` made it (and it was kept, when the station keeps bundles). `plataforma`: tests only
 * (the system's, else).
 */
export async function pacoteEm({ project, bundleDir, fazer, plataforma }) {
  const guardado = pacoteGuardado(project)

  if (guardado && existsSync(path.join(guardado, 'index.html'))) {
    let clonado = false

    try {
      cpSync(guardado, bundleDir, {
        recursive: true,
        mode: constants.COPYFILE_FICLONE
      })
      // (the kept copy has no `public/`: this project's own, as the bundler would have copied it)
      rmSync(path.join(bundleDir, 'public'), { recursive: true, force: true })
      if (existsSync(path.join(project, 'public')))
        cpSync(path.join(project, 'public'), path.join(bundleDir, 'public'), {
          recursive: true,
          dereference: true,
          mode: constants.COPYFILE_FICLONE
        })
      // (the ones used last are the ones kept)
      utimesSync(guardado, new Date(), new Date())
      clonado = true
    } catch {
      rmSync(bundleDir, { recursive: true, force: true })
    }

    if (clonado) {
      // (desktop, `fontes_pelo_nome.mjs`) off Linux, the catalogue's faces: on THIS run's copy only
      fontesPeloNome({ bundleDir, plataforma })

      return true
    }
  }

  await fazer(bundleDir)

  if (guardado) guardarPacote(bundleDir, guardado)

  // (desktop, `fontes_pelo_nome.mjs`) off Linux, every family of the catalogue as a face of the page, as
  // fontconfig has them on Linux: after the kept copy was made, so neither it nor its key ever carries them
  fontesPeloNome({ bundleDir, plataforma })

  return false
}
