/**
 * trocar cortes --peca <id>
 * trocar --peca <id>
 *
 * (2026-12-22, CONTRATO_PEDIDOS 205) One take where, at each snap of the
 * fingers, the person is in other clothes and another place while the speech
 * goes on. `cortes` (free) finds the snaps and writes the scenes between them
 * to `dados/cenas/<peça>.json`; the agent writes what each one is; `trocar
 * --peca` makes them and puts the new recording in the piece (the same
 * seconds: nothing on it moves).
 */

import { parseArgs } from 'node:util'

import type { TrocarRequest } from '../../../src/gateway/protocol.ts'

import { callTool, type Env, progressPrinter, run, UsageError } from './lib.ts'

export const USAGE = 'trocar cortes --peca <id>  |  trocar --peca <id>'

export function parseTrocarArgs(argv: string[]): TrocarRequest {
  let lido: ReturnType<typeof parseArgs>

  try {
    lido = parseArgs({
      args: argv,
      options: { peca: { type: 'string' } },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const peca = String(lido.values.peca ?? '').trim()
  const [verbo, ...resto] = lido.positionals

  if (resto.length || (verbo !== undefined && verbo !== 'cortes'))
    throw new UsageError(
      'trocar cortes --peca <id> acha os estalos; trocar --peca <id> faz as cenas'
    )

  if (!peca) throw new UsageError('--peca é a peça de vídeo')

  return { acao: verbo === 'cortes' ? 'cortes' : 'fazer', peca }
}

if (import.meta.main) {
  await run('trocar', USAGE, async (argv: string[], env: Env) => {
    const result = await callTool(
      'trocar',
      parseTrocarArgs(argv),
      env,
      progressPrinter('trocar')
    )

    for (const linha of result.linhas) console.log(linha)
  })
}
