/**
 * dublar frases --peca <cópia> --para <idioma>
 * dublar --peca <cópia>
 *
 * (2026-12-18, CONTRATO_PEDIDOS 188) A copy of a video piece speaking
 * another language, the mouth following the new speech, through the
 * station gateway. `frases` (free) writes the sentences the piece plays to
 * `dados/dublagem/<peça>.json`, with the voice of each speaker and what the
 * dub will cost; the agent writes each `traducao`; `dublar --peca` makes the
 * voice of each sentence, checks it (a wrong stressed syllable stops it
 * before any lipsync), lipsyncs where someone speaks and swaps the copy's
 * recordings for the dubbed ones (the same seconds: nothing on the piece
 * moves). The original piece and recordings stay as they were.
 */

import { parseArgs } from 'node:util'

import type { DublarRequest } from '../../../src/gateway/protocol.ts'

import { callTool, type Env, progressPrinter, run, UsageError } from './lib.ts'

export const USAGE =
  'dublar frases --peca <cópia> --para es|en|pt-BR  |  dublar --peca <cópia>'

export function parseDublarArgs(argv: string[]): DublarRequest {
  let lido: ReturnType<typeof parseArgs>

  try {
    lido = parseArgs({
      args: argv,
      options: { peca: { type: 'string' }, para: { type: 'string' } },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { peca, para } = lido.values as { peca?: string; para?: string }
  const [verbo, ...resto] = lido.positionals

  if (resto.length || (verbo !== undefined && verbo !== 'frases'))
    throw new UsageError(
      'dublar frases --peca <id> --para <idioma> lista as frases; dublar --peca <id> faz a dublagem'
    )

  if (!peca?.trim())
    throw new UsageError(
      '--peca é a CÓPIA da peça (projeto peca copiar), nunca a original'
    )

  if (verbo === 'frases') {
    if (!para?.trim())
      throw new UsageError('--para é a língua da dublagem: es, en ou pt-BR')

    return { acao: 'frases', peca: peca.trim(), para: para.trim() }
  }

  if (para !== undefined)
    throw new UsageError(
      '--para vai em dublar frases; dublar --peca lê a língua do arquivo'
    )

  return { acao: 'fazer', peca: peca.trim() }
}

if (import.meta.main) {
  await run('dublar', USAGE, async (argv: string[], env: Env) => {
    const result = await callTool(
      'dublar',
      parseDublarArgs(argv),
      env,
      progressPrinter('dublar')
    )

    for (const linha of result.linhas) console.log(linha)
  })
}
