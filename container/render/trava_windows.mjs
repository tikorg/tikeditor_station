// (desktop, 2026-12-05) Loaded before an engine (`node --import`) only inside the agent's lock on Windows
// (src/gateway/executor.ts, LocalExecutor). Two things the lock changes there, both found by the 8th measure:
//
// 1. TEMP. Windows points it at the container's own folder,
//    `<USERPROFILE>\AppData\Local\Packages\sandbox.{GUID}\AC\Temp`, whose GUID changes on every run, so the
//    station cannot make it first, and nothing does: html.mjs's Chrome profile failed `ENOENT`. The executor
//    puts USERPROFILE in the run's own folder, so this folder goes with it.
// 2. `taskkill` never returns. Remotion closes its Chrome on Windows with
//    `exec('taskkill /pid <n> /T /F')` and waits for the browser to exit; inside the lock taskkill hangs
//    (measured: still running after 20 s, the process alive), so every video render stopped at its first
//    browser close and ran until its clock. Node's own kill ends the same process at once. So that one
//    command becomes `process.kill(<n>)`: the browser exits, Remotion goes on. Chrome's helpers leave with
//    their browser, and the job object the engine runs in ends anything left when the engine ends.
import childProcess from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import os from 'node:os'

mkdirSync(os.tmpdir(), { recursive: true })

const execDoNode = childProcess.exec
const TASKKILL = /^taskkill \/pid (\d+) \/T \/F$/

childProcess.exec = function exec(comando, ...resto) {
  const pid = typeof comando === 'string' ? TASKKILL.exec(comando)?.[1] : null

  if (!pid) return execDoNode.call(this, comando, ...resto)

  const responder = resto.find(item => typeof item === 'function')
  let erro = null

  try {
    process.kill(Number(pid))
  } catch (falha) {
    erro = falha
  }
  // (exec answers later, never inside the call)
  setImmediate(() => responder?.(erro, '', ''))

  return null
}
syncBuiltinESMExports()
