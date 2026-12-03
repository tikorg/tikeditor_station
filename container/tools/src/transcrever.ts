/**
 * transcrever <video|audio> <saida.json> [--ate <segundos>] [--por-trechos]
 *
 * The words of a recording with their times. Inside an order (2026-11-18,
 * CONTRATO_PEDIDOS 75) they are heard in the cloud through the station
 * gateway, with who says each one (`falante`: `A`, `B`…): on ped_83a8e273
 * this machine's transcription dropped a whole voice off the camera of the
 * customer's example video, and the cloud heard both. On this machine
 * (`transcrever.py`, nothing leaves it) when:
 *
 * - `--por-trechos` (`cortar`: each stretch alone, so a retake is never
 *   collapsed): local, as it was;
 * - there is no order (no job token or gateway in the environment: the
 *   runner's own fallback and the Galeria describer's `--ate 60` in its
 *   throwaway containers). Inside an order `--ate` (the first seconds of
 *   an attached video, a quick listen) goes through the cloud too, only
 *   those seconds cut and paid: it is how the agent hears an example;
 * - the cloud fails (any error of the gateway, or no answer): one line on
 *   stderr and the local transcription, so a provider down costs time,
 *   never the order.
 *
 * The output file has the same shape either way (`duracao`, `palavras`,
 * `frases`; the cloud's also `eventos`), so everything that reads one
 * reads the other.
 */

import { spawnSync } from 'node:child_process'
import path from 'node:path'

import { CONTAINER_ENV } from '../../../src/gateway/protocol.ts'

import {
  callTool,
  type Env,
  run,
  toWorkPath,
  ToolError,
  UnreachableError,
  UsageError
} from './lib.ts'

export const USAGE =
  'transcrever <video|audio> <saida.json> [--ate <segundos>] [--por-trechos]'

const LOCAL = path.join(import.meta.dirname, '..', 'transcrever.py')

/** What decides the way: the two paths, `--ate`'s seconds and the flag that keeps it on this machine. */
export function lerArgs(argv: string[]) {
  const posicionais = argv.filter(
    (arg, i) => !arg.startsWith('--') && argv[i - 1] !== '--ate'
  )
  const at = argv.indexOf('--ate')
  const ate =
    at >= 0 ? Number(String(argv[at + 1] ?? '').replace(',', '.')) : null
  const local = argv.includes('--por-trechos')

  return { posicionais, ate, local }
}

/** The cloud only inside an order, not `--por-trechos`, with a call it can read (a bad `--ate` is the machine's to say). */
export const pelaNuvem = (argv: string[], env: Env) => {
  const { posicionais, ate, local } = lerArgs(argv)

  return (
    !local &&
    posicionais.length === 2 &&
    (ate === null || (Number.isFinite(ate) && ate > 0)) &&
    Boolean(env[CONTAINER_ENV.jobToken] && env[CONTAINER_ENV.gatewayUrl])
  )
}

/** `transcrever.py` with the same arguments: its exit code (stdout and stderr as they come). */
function local(argv: string[], env: Env) {
  const feito = spawnSync(
    env.TIK_PYTHON || '/opt/venv/bin/python',
    ['-I', LOCAL, ...argv],
    { stdio: 'inherit', env: env as NodeJS.ProcessEnv }
  )

  if (feito.error) {
    console.error(`transcrever: ${feito.error.message}`)

    return 1
  }

  return feito.status ?? 1
}

if (import.meta.main) {
  const argv = process.argv.slice(2)
  const env = process.env

  if (!pelaNuvem(argv, env)) process.exit(local(argv, env))

  let caiu: string | null = null

  await run('transcrever', USAGE, async () => {
    const { posicionais, ate } = lerArgs(argv)
    const [arquivo, saida] = posicionais as [string, string]
    let body

    // a path outside /work is the command's own mistake: said as one
    try {
      body = {
        arquivo: toWorkPath(arquivo, env),
        saida: toWorkPath(saida, env),
        ...(ate !== null ? { ate } : {})
      }
    } catch (error) {
      if (error instanceof UsageError) throw error
      throw new UsageError(String((error as Error).message))
    }

    try {
      const feito = await callTool('transcrever', body, env)

      console.log(
        `transcrever: ${saida} · ${feito.palavras} palavras · ${feito.segundos.toFixed(1)} s${feito.falantes > 1 ? ` · ${feito.falantes} vozes (cada frase diz quem fala: A, B…)` : ''}`
      )
    } catch (error) {
      if (!(error instanceof ToolError || error instanceof UnreachableError))
        throw error

      caiu = error.message
    }
  })

  if (caiu) {
    console.error(
      `transcrever: a transcrição na nuvem não saiu (${caiu}); vai por esta máquina, mais devagar e sem separar quem fala`
    )
    process.exit(local(argv, env))
  }
}
