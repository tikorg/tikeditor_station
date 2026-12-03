/**
 * avisar "<uma linha para o cliente>"
 *
 * One short line from the editor to the customer while the
 * order runs ("Vou desenhar a logo primeiro."). The station checks it (no
 * name of a tool, program or provider) and shows it in the order's chat;
 * a line that does not pass is not sent, and the command says so.
 */

import { parseArgs } from 'node:util'

import { AVISAR_MAX_CHARACTERS } from '../../../src/gateway/protocol.ts'

import { callTool, type Env, run, UsageError } from './lib.ts'

export const USAGE = 'avisar "<uma linha para o cliente>"'

export function parseAvisarArgs(argv: string[]) {
  let parsed

  try {
    parsed = parseArgs({
      args: argv,
      options: {},
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const texto = parsed.positionals.join(' ').trim()

  if (!texto) throw new UsageError('escreva a linha para o cliente')

  if (/[\r\n]/.test(texto)) throw new UsageError('uma linha só')

  if (texto.length > AVISAR_MAX_CHARACTERS) {
    throw new UsageError(
      `uma linha curta: ${texto.length} caracteres (máximo ${AVISAR_MAX_CHARACTERS})`
    )
  }

  return { texto }
}

if (import.meta.main) {
  await run('avisar', USAGE, async (argv: string[], env: Env) => {
    const result = await callTool('avisar', parseAvisarArgs(argv), env)

    console.log(
      result.enviada
        ? 'enviada ao cliente'
        : `não enviada${result.motivo ? `: ${result.motivo}` : ''}`
    )
  })
}
