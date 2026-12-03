/**
 * voz "<frase>" [--quem "<papel>" [--voz <id>]] [--trecho] [--peca <id>] [--pausa <s>]
 *
 * One sentence spoken in the job's voice, through the station gateway, as
 * an audio MEDIA of the project: the gateway writes `midias/voz-<n>.mp3`,
 * puts the media in the project (the customer's editor sees it) and keeps
 * the time of every word (`projeto falas`, `fala:"…"`). `--trecho` also
 * puts it at the end of the video piece. Every sentence's audio ends with a
 * short breath; `--pausa <s>` makes THIS one's longer (the last sentence of
 * a section, 2026-11-17). One call per sentence: an edit that changes one sentence
 * redoes only that one, and a sentence already made comes back from the
 * cache at no cost, as the same media.
 *
 * (2026-11-18, CONTRATO_PEDIDOS 75) `--quem "<papel>"`: the sentence of
 * another person of the piece ("quem pergunta", "a recepcionista"), in
 * that role's voice (PEDIDO.md, "As vozes deste pedido"); `--voz <id>`
 * gives a voice to a role that has none, from the list PEDIDO.md names.
 * `--voz` alone is a usage error: the main voice is the order's.
 */

import { parseArgs } from 'node:util'

import {
  VOZ_MAX_CHARACTERS,
  VOZ_PAUSA,
  type VozRequest,
  type VozResult
} from '../../../src/gateway/protocol.ts'

import { ROLE_MAX_CHARACTERS } from './contrato.ts'
import { callTool, run, UsageError } from './lib.ts'

export const USAGE =
  'voz "<uma frase>" [--quem "<papel>" [--voz <id>]] [--trecho] [--peca <id>] [--pausa <segundos depois da frase>]'

export function parseVozArgs(argv: string[]): VozRequest {
  let lido: ReturnType<typeof parseArgs>

  try {
    lido = parseArgs({
      args: argv,
      options: {
        trecho: { type: 'boolean' },
        peca: { type: 'string' },
        pausa: { type: 'string' },
        quem: { type: 'string' },
        voz: { type: 'string' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  if (lido.positionals.length !== 1) {
    throw new UsageError(
      lido.positionals.length > 1 && /\.mp3$/i.test(lido.positionals[1]!)
        ? 'a voz não leva mais o arquivo de saída: ela devolve a mídia (voz-<n>) já no projeto'
        : 'passe UMA frase entre aspas'
    )
  }

  const texto = lido.positionals[0]!.trim()

  if (!texto) throw new UsageError('a frase está vazia')

  if (texto.length > VOZ_MAX_CHARACTERS) {
    throw new UsageError(
      `uma frase por vez: ${texto.length} caracteres (máximo ${VOZ_MAX_CHARACTERS})`
    )
  }

  const { trecho, peca, pausa, quem, voz } = lido.values as {
    trecho?: boolean
    peca?: string
    pausa?: string
    quem?: string
    voz?: string
  }

  if (peca !== undefined && !trecho)
    throw new UsageError('--peca só vale com --trecho')

  if (voz !== undefined && quem === undefined)
    throw new UsageError(
      '--voz só vale com --quem "<papel>": escolhe a voz de um papel; a voz principal é a do pedido'
    )

  const papel = quem?.replace(/\s+/g, ' ').trim()

  if (quem !== undefined && !papel)
    throw new UsageError(
      '--quem é o papel de quem fala: --quem "quem pergunta"'
    )

  if (papel && papel.length > ROLE_MAX_CHARACTERS)
    throw new UsageError(
      `--quem tem ${papel.length} caracteres, o máximo é ${ROLE_MAX_CHARACTERS}: um nome curto do papel`
    )

  if (voz !== undefined && !voz.trim())
    throw new UsageError('--voz é o id de uma voz da lista do PEDIDO.md')

  const segundos =
    pausa === undefined ? undefined : Number(pausa.replace(',', '.'))

  if (
    segundos !== undefined &&
    (!Number.isFinite(segundos) ||
      segundos < VOZ_PAUSA.min ||
      segundos > VOZ_PAUSA.max)
  )
    throw new UsageError(
      `--pausa é o silêncio depois da frase, em segundos, de ${VOZ_PAUSA.min} a ${VOZ_PAUSA.max} (sem ela: ${VOZ_PAUSA.padrao})`
    )

  return {
    texto,
    ...(trecho ? { trecho: true } : {}),
    ...(peca ? { peca } : {}),
    ...(segundos !== undefined ? { pausa: segundos } : {}),
    ...(papel ? { quem: papel } : {}),
    ...(voz?.trim() ? { voz: voz.trim() } : {})
  }
}

/**
 * The command's first line. (2026-11-16) It names who spoke ("· na voz de
 * Keren"): the station may say the script in the ready voice of its
 * language, not the one PEDIDO.md names, and the agent's words to the
 * customer name the voice he hears.
 */
export function vozLinha(result: VozResult) {
  const cache = result.doCache ? ' · do cache, sem custo' : ''
  // (2026-11-18) a role's sentence says whose it is: "· quem pergunta, na voz de Matheus"
  const quem = result.voz
    ? ` · ${result.papel ? `${result.papel}, ` : ''}na voz de ${result.voz}`
    : ''

  return `voz: ${result.midia ?? '(fora do projeto)'} · ${result.arquivo} · ${result.segundos.toFixed(2)} s · ${result.palavras.length} palavras${result.trecho ? ` · trecho ${result.trecho}` : ''}${quem}${cache}`
}

if (import.meta.main) {
  await run('voz', USAGE, async (argv, env) => {
    const result = await callTool('voz', parseVozArgs(argv), env)

    console.log(vozLinha(result))

    for (const linha of result.linhas) console.log(linha)
  })
}
