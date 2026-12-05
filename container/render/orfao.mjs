// (K8, 2026-11-13) An engine never outlives the station that started it.
//
// The paid round E5 ended with 5 `chrome-headless-shell` of renders with no parent, four of them alive for
// more than two hours: the station was stopped by its pid in the middle of a render (SIGKILL: no handler
// runs), the engine went on, or died and left its browser (Remotion's Chrome is started detached, in a
// process group of its own, so not even killing the engine's group takes it). In production that is
// memory held at every restart in the middle of a render.
//
// `import './orfao.mjs'` at the top of an engine that opens a browser:
// - it remembers who started it; when that process is gone (this one was handed to pid 1, or to whoever
//   adopts orphans), it kills everything under itself and exits;
// - on its own way out (an exit, SIGTERM, SIGINT, SIGHUP) it kills everything under itself too.
// Inside the order's container the engine IS pid 1 (it has no parent to lose): the container's own end
// takes the browser, and `docker kill` is the executor's job.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

/** Every live pid and its parent: from /proc where there is one (no `ps` in a slim image), else `ps`. */
export function processos() {
  const pares = []

  if (existsSync('/proc/self/stat')) {
    for (const nome of readdirSync('/proc')) {
      if (!/^\d+$/.test(nome)) continue

      try {
        // "pid (comm) state ppid …": the name may hold spaces and parentheses
        const stat = readFileSync(`/proc/${nome}/stat`, 'utf8')
        const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1])

        pares.push([Number(nome), ppid])
      } catch {}
    }

    return pares
  }

  const ps = spawnSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' })

  for (const linha of String(ps.stdout ?? '').split('\n')) {
    const [pid, ppid] = linha.trim().split(/\s+/).map(Number)

    if (pid > 0 && ppid >= 0) pares.push([pid, ppid])
  }

  return pares
}

/** Every pid under `raiz`, at any depth (not `raiz` itself). */
export function descendentes(raiz, pares = processos()) {
  const achados = []
  const fila = [raiz]

  while (fila.length) {
    const pai = fila.shift()

    for (const [pid, ppid] of pares)
      if (ppid === pai && pid !== raiz && !achados.includes(pid)) {
        achados.push(pid)
        fila.push(pid)
      }
  }

  return achados
}

/** SIGKILL to everything under `raiz` (listed before the first kill: a killed parent hands its children away). */
export function matarDescendentes(raiz = process.pid) {
  const todos = descendentes(raiz)

  for (const pid of todos)
    try {
      process.kill(pid, 'SIGKILL')
    } catch {}

  return todos.length
}

/**
 * (desktop, 2026-12-03) Windows never hands an orphan to another parent: `process.ppid` keeps the dead
 * station's pid, so there the parent is asked whether it still lives. And it has no `ps`: the way out
 * takes the whole tree at once, this engine included (`taskkill /T`, by each process's parent).
 */
const WINDOWS = process.platform === 'win32'

export function vivo(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (erro) {
    return erro?.code === 'EPERM'
  }
}

const pai = process.ppid
let saindo = false
const sair = codigo => {
  if (saindo) return

  saindo = true

  if (WINDOWS)
    spawnSync('taskkill', ['/PID', String(process.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
      timeout: 15_000
    })

  matarDescendentes()
  process.exit(codigo)
}

// (pid 1 has no parent to lose; `TIK_ORFAO=0` turns the watch off for a test that wants an orphan)
if (process.pid !== 1 && pai > 1 && process.env.TIK_ORFAO !== '0') {
  setInterval(() => {
    if (process.ppid !== pai || (WINDOWS && !vivo(pai))) sair(143)
  }, 1000).unref()

  for (const sinal of ['SIGTERM', 'SIGINT', 'SIGHUP'])
    process.on(sinal, () => sair(143))
}

process.on('exit', () => {
  if (!saindo) matarDescendentes()
})
