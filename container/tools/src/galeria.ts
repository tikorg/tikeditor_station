/**
 * galeria buscar <palavras> · galeria pegar <id>
 *
 * The account's Galeria (its uploaded images and videos, and the pieces
 * made before). `buscar` lists the items that match the words, one line
 * each (`id · tipo · título — descrição`). `pegar` brings one item into
 * /work/entrada/galeria/ and prints its path: only then is the file here.
 *
 * (2026-12-03, CONTRATO_PEDIDOS 137, slice 4) `galeria subir <arquivo>
 * --titulo "…" --descricao "…"`: the account's agent keeps a file of the
 * order's folder in the Galeria. It is taught by the agent's own brief, so
 * the usage below stays the station's: `subir` says its own usage only in
 * its own mistakes, and our station's gateway refuses it.
 */

import {
  absoluteWorkPath,
  callTool,
  type Env,
  EXIT,
  run,
  toWorkPath,
  UsageError
} from './lib.ts'

export const USAGE = 'galeria buscar <palavras> | galeria pegar <id>'

const SUBIR = 'galeria subir <arquivo> --titulo "…" --descricao "…"'

const ID = /^[A-Za-z0-9_-]{1,80}$/

const TIPO: Record<string, string> = {
  imagem: 'imagem',
  video: 'vídeo',
  audio: 'áudio'
}

export function parseGaleriaArgs(
  argv: string[],
  env: Env = process.env,
  cwd = process.cwd()
) {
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

  if (acao === 'subir') return parseSubir(rest, env, cwd)

  throw new UsageError('use buscar ou pegar')
}

function parseSubir(rest: string[], env: Env, cwd: string) {
  const textos: Record<'titulo' | 'descricao', string | null> = {
    titulo: null,
    descricao: null
  }
  const arquivos: string[] = []

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]!
    const flag = arg.match(/^--(titulo|descricao)(?:=(.*))?$/s)

    if (flag) {
      const value = flag[2] ?? rest[++i]

      if (value === undefined)
        throw new UsageError(`falta o texto de --${flag[1]}: ${SUBIR}`)

      textos[flag[1] as 'titulo' | 'descricao'] = value
      continue
    }

    if (arg.startsWith('--'))
      throw new UsageError(`${arg} não existe aqui: ${SUBIR}`)

    arquivos.push(arg)
  }

  if (arquivos.length !== 1) throw new UsageError(`passe um arquivo: ${SUBIR}`)

  const titulo = textos.titulo?.trim() ?? ''
  const descricao = textos.descricao?.trim() ?? ''

  if (!titulo || !descricao)
    throw new UsageError(
      `o título e a descrição são o que a busca da Galeria lê, e os dois são obrigatórios: ${SUBIR}`
    )

  return {
    acao: 'subir',
    arquivo: naPasta(arquivos[0]!, env, cwd),
    titulo,
    descricao
  } as const
}

/** The file's `/work` path; outside the folder, a line that says what to do. */
function naPasta(arquivo: string, env: Env, cwd: string) {
  try {
    return toWorkPath(arquivo, env, cwd)
  } catch (error) {
    if (!(error instanceof UsageError)) throw error

    throw new UsageError(
      `o arquivo precisa estar dentro da pasta do pedido: copie ${arquivo} para dentro dela e rode de novo`
    )
  }
}

/** A `subir` mistake, said in its own words (exit 2 once `run` is done). */
let subirErrado = false

if (import.meta.main) {
  await run('galeria', USAGE, async (argv: string[], env: Env) => {
    let pedido

    try {
      pedido = parseGaleriaArgs(argv, env)
    } catch (error) {
      // a `subir` mistake says its own usage (in its message), never the
      // station's line below it, which does not name `subir`
      if (argv[0] !== 'subir' || !(error instanceof UsageError)) throw error

      console.error(`galeria: ${error.message}`)
      subirErrado = true

      return
    }

    const result = await callTool('galeria', pedido, env)

    if (result.acao === 'pegar') {
      console.log(absoluteWorkPath(result.arquivo, env))
      // (168) the video's scenes on stderr: stdout stays the path alone
      if (result.cenas?.length) {
        console.error(
          'Cenas deste vídeo (segundos do arquivo; corte dentro de uma cena):'
        )
        for (const linha of result.cenas) console.error(`- ${linha}`)
      }
      return
    }

    if (result.acao === 'subir') {
      const o = `${TIPO[result.tipo] ?? result.tipo} · ${result.titulo ?? 'sem título'}`

      console.log(
        result.existia
          ? `galeria: já estava na Galeria como ${result.id} (${o}): o mesmo arquivo, nada foi guardado de novo`
          : `galeria: guardado na Galeria como ${result.id} (${o})`
      )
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

  if (subirErrado) process.exitCode = EXIT.usage
}
