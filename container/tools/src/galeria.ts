/**
 * galeria buscar <palavras> · galeria pegar <id>
 *
 * The account's Galeria (its uploaded images and videos, and the pieces
 * made before). `buscar` lists the items that match the words, one line
 * each (`id · tipo · título — descrição`). `pegar` brings one item into
 * /work/entrada/galeria/ and prints its path: only then is the file here.
 */

import { absoluteWorkPath, callTool, type Env, run, UsageError } from './lib.ts'

export const USAGE = 'galeria buscar <palavras> | galeria pegar <id>'

const ID = /^[A-Za-z0-9_-]{1,80}$/

export function parseGaleriaArgs(argv: string[]) {
  const [acao, ...rest] = argv

  if (acao === 'buscar') {
    const palavras = rest.join(' ').trim()

    if (!palavras) throw new UsageError('diga o que procurar')

    return { acao, palavras } as const
  }

  if (acao === 'pegar') {
    if (rest.length !== 1 || !ID.test(rest[0]!)) {
      throw new UsageError('passe um id da Galeria (ex.: arq_…, vid_…, img_…)')
    }

    return { acao, id: rest[0]! } as const
  }

  throw new UsageError('use buscar ou pegar')
}

if (import.meta.main) {
  await run('galeria', USAGE, async (argv: string[], env: Env) => {
    const result = await callTool('galeria', parseGaleriaArgs(argv), env)

    if (result.acao === 'pegar') {
      console.log(absoluteWorkPath(result.arquivo, env))
      return
    }

    if (!result.linhas.length) {
      console.log('galeria: nada com essas palavras')
      return
    }

    for (const line of result.linhas) console.log(line)

    if (result.total > result.linhas.length) {
      console.log(
        `galeria: mais ${result.total - result.linhas.length} com essas palavras; use palavras mais exatas`
      )
    }
  })
}
