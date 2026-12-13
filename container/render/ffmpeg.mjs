#!/usr/bin/env node
/*
 * `ffmpeg.mjs <ffmpeg|ffprobe> <args…>` (2026-12-09): the station's own
 * ffmpeg or ffprobe arguments, run in the engine's sandbox. The render cut
 * (`src/runner/recorte_do_render.ts`) on a machine whose host may have no
 * ffmpeg: the account's agent's station, where a 12 min 4K recording went to
 * the render whole (≈ 6 h measured against ≈ 1,7 h cut to 1080p).
 *
 * NDJSON on stdout: `andando` every 15 s (the executor stops an engine that
 * says nothing), then `ok` with what the program wrote on stdout (ffprobe's
 * JSON), or `erro` with the end of what it wrote on stderr.
 */

import { spawn } from 'node:child_process'

const SAIDA_MAX = 4 * 1024 * 1024
const ERRO_MAX = 4000
const emit = line => process.stdout.write(`${JSON.stringify(line)}\n`)
const [programa, ...args] = process.argv.slice(2)

if (programa !== 'ffmpeg' && programa !== 'ffprobe') {
  emit({
    tipo: 'erro',
    mensagem: `uso: ffmpeg.mjs <ffmpeg|ffprobe> <args…> (veio ${programa ?? 'nada'})`
  })
  process.exit(2)
}

const child = spawn(programa, args, { stdio: ['ignore', 'pipe', 'pipe'] })
let saida = ''
let erro = ''
const sinal = setInterval(() => emit({ tipo: 'andando' }), 15_000)

child.stdout.on('data', chunk => {
  if (saida.length < SAIDA_MAX) saida += chunk
})
child.stderr.on('data', chunk => {
  erro = (erro + chunk).slice(-ERRO_MAX)
})
child.on('error', error => {
  erro = `${erro}\n${error.message}`.slice(-ERRO_MAX)
})
child.on('close', code => {
  clearInterval(sinal)

  if (code === 0) {
    emit({ tipo: 'ok', resultado: { saida } })
    return
  }

  emit({
    tipo: 'erro',
    mensagem: erro.trim().slice(-2000) || `${programa} saiu com ${code}`
  })
  process.exitCode = 1
})
