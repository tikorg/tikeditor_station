/**
 * luz medir <gravação> [--segundo <s>]
 * luz previas <gravação> [--sem-ia]
 *
 * (2026-12-11, the "AI Maxxing" ad; owner: "A IA só pode melhorar a luz, não
 * pode mudar a boca ou mudar o rosto, cenário, etc, apenas a luz") The light
 * of a recording made better, nothing else. Its folder is
 * `dados/luz/<the recording's name>/`: it goes with the project, so the
 * customer's answer (another job) finds the paid preview made, and
 * `receita.npz` (what lighting the recording needs, anywhere) goes up with
 * the stills when the card is asked.
 *
 * - `medir`: the key frame (or `--segundo`), the person in it, and whether
 *   the camera stays still (`luz.py`, local and free).
 * - `previas`: the stills the customer picks from, in the folder: `manter.jpg`
 *   (as it is), `gratis.jpg` (the free light) and, when the camera stays still
 *   and the shape is 9:16 or 16:9, `ia.jpg` (the AI light): the key frame is
 *   relit by the gateway (`imagem luz`, PAID by the customer, ~165 credits,
 *   whatever is picked later) and only a smooth map of light is taken from it.
 *   `--sem-ia`: no paid preview (the request asked the free light).
 *
 * (2026-12-12) No `aplicar` here: a trecho's light is the project's (`projeto
 * luz <trecho…> gratis|ia`), which lights only the stretches the pieces use
 * (the owner: "Só os trechos usados") and bills the machine time ("sim, temos
 * que cobrar"); the whole recording in this container was neither.
 */

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

import type { WorkPath } from '../../../src/gateway/protocol.ts'

import {
  absoluteWorkPath,
  callTool,
  type Env,
  progressPrinter,
  run,
  ToolError,
  toWorkPath,
  UsageError
} from './lib.ts'

export const USAGE = [
  'luz medir <gravação> [--segundo <s>]',
  'luz previas <gravação> [--sem-ia]'
].join('\n     ')

const PYTHON_SCRIPT = fileURLToPath(new URL('../luz.py', import.meta.url))

/** The recording's folder of stills and recipe: `dados/luz/<name>`. */
export function pastaDa(gravacao: WorkPath): WorkPath {
  const nome = path.posix
    .basename(gravacao)
    .replace(/\.[^.]+$/, '')
    .replace(/[^A-Za-z0-9_-]+/g, '_')

  return `dados/luz/${nome || 'gravacao'}` as WorkPath
}

export function parseLuzArgs(argv: string[], env: Env, cwd = process.cwd()) {
  let parsed

  // (before the flags: an `aplicar` of before, `--tipo` and all, is told where the light went)
  if (argv.find(a => !a.startsWith('-')) === 'aplicar')
    throw new UsageError(
      'a luz de um trecho é do projeto: projeto luz <trecho…> gratis|ia (ilumina só os trechos usados)'
    )

  try {
    parsed = parseArgs({
      args: argv,
      options: {
        segundo: { type: 'string' },
        'sem-ia': { type: 'boolean' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed
  const [acao, arquivo, ...resto] = positionals

  if (acao !== 'medir' && acao !== 'previas')
    throw new UsageError('diga medir ou previas')

  if (!arquivo || resto.length) throw new UsageError('passe uma gravação')

  const gravacao = toWorkPath(arquivo, env, cwd)
  const segundo = values.segundo === undefined ? null : Number(values.segundo)

  if (segundo !== null && !(Number.isFinite(segundo) && segundo >= 0))
    throw new UsageError('--segundo é um número de segundos')

  if (segundo !== null && acao !== 'medir')
    throw new UsageError('--segundo só no medir')

  if (values['sem-ia'] && acao !== 'previas')
    throw new UsageError('--sem-ia só no previas')

  // (2026-12-12) An edit does not bring the recording again (only its light copy): a recording an earlier turn
  // measured keeps its measure, stills and recipe in its folder (`dados/` goes with the project), so `medir` says that
  // measure and `previas` works from the folder. Never measured: nothing to light here.
  const semGravacao = !existsSync(absoluteWorkPath(gravacao, env))

  if (semGravacao && !medidaDe(absoluteWorkPath(pastaDa(gravacao), env)))
    throw new UsageError(
      `a gravação não está nesta pasta: ${arquivo}. Numa edição a gravação não vem de novo: a luz só dá numa gravação que o projeto ver mostra com "luz medida"; sem isso, diga ao cliente que a luz dessa gravação não dá para melhorar agora`
    )

  if (semGravacao && segundo !== null)
    throw new UsageError(
      `--segundo mede de novo, e numa edição a gravação não vem: a medida de antes vale (luz medir ${arquivo})`
    )

  return {
    acao,
    gravacao,
    pasta: pastaDa(gravacao),
    segundo,
    semIa: Boolean(values['sem-ia']),
    semGravacao
  }
}

/** `luz.py` with these arguments: its exit code (stderr as it comes, stdout returned). */
function python(args: string[], env: Env) {
  const feito = spawnSync(
    env.TIK_PYTHON || '/opt/venv/bin/python',
    ['-I', PYTHON_SCRIPT, ...args],
    {
      stdio: ['ignore', 'pipe', 'inherit'],
      env: env as NodeJS.ProcessEnv,
      maxBuffer: 16 * 1024 * 1024
    }
  )

  if (feito.error) {
    console.error(`luz: ${feito.error.message}`)

    return { status: 1, stdout: '' }
  }

  return { status: feito.status ?? 1, stdout: String(feito.stdout ?? '') }
}

type Medida = { parada?: boolean; ia?: boolean; formato?: string | null }

function medidaDe(pasta: string): Medida | null {
  try {
    return JSON.parse(readFileSync(path.join(pasta, 'medida.json'), 'utf8'))
  } catch {
    return null
  }
}

/** `medir`'s next step, by what the measure said. */
function proximo(medida: Medida) {
  return medida.ia
    ? 'Câmera parada: dá a luz da IA. Próximo: luz previas <gravação> (paga a prévia, ~165 créditos, mesmo se o cliente escolher manter; uma prévia já feita não paga de novo)'
    : 'Só a luz grátis (a câmera mexe, ou o vídeo não é 9:16 nem 16:9). Próximo: luz previas <gravação> (sem custo)'
}

/**
 * The stills of the folder, when every one asked is there (`manter`, `gratis` and, with `ia`, the AI one whose
 * paid preview is this key frame's): their paths; else null.
 */
export function fotosFeitas(pasta: string, ia: boolean) {
  const opcoes = ['manter', 'gratis', ...(ia ? ['ia'] : [])]
  const fotos = opcoes.map(opcao => path.join(pasta, `${opcao}.jpg`))

  if (!fotos.every(foto => existsSync(foto))) return null
  if (ia && !previaIaFeita(pasta)) return null

  return fotos
}

/** The key frame's fingerprint: the paid preview is made once per key frame. */
function chaveDe(pasta: string) {
  return createHash('sha256')
    .update(readFileSync(path.join(pasta, 'chave.png')))
    .digest('hex')
}

/**
 * (CONTRATO_PEDIDOS 175, owner: the paid preview is charged once) The AI
 * light's preview of this folder's key frame is already made: its clip is
 * there and was made from THIS key frame (`previa_ia.json` keeps its hash).
 * A second `luz previas` then calls nothing paid.
 */
export function previaIaFeita(pasta: string) {
  if (!existsSync(path.join(pasta, 'previa_ia.mp4'))) return false

  try {
    const antes = JSON.parse(
      readFileSync(path.join(pasta, 'previa_ia.json'), 'utf8')
    ) as { chave?: unknown }

    return antes.chave === chaveDe(pasta)
  } catch {
    return false
  }
}

/** What {@link previaIaFeita} reads, written after the paid preview came back. */
export const marcarPreviaIa = (pasta: string) =>
  writeFileSync(
    path.join(pasta, 'previa_ia.json'),
    JSON.stringify({ chave: chaveDe(pasta) })
  )

if (import.meta.main) {
  await run('luz', USAGE, async (argv, env) => {
    const pedido = parseLuzArgs(argv, env)
    const gravacao = absoluteWorkPath(pedido.gravacao, env)
    const pasta = absoluteWorkPath(pedido.pasta, env)

    // (an edit: the measure of the earlier turn, as it was)
    if (pedido.acao === 'medir' && pedido.semGravacao) {
      const medida = medidaDe(pasta) ?? {}

      console.log(pasta)
      console.error(
        `luz: esta gravação já foi medida num turno anterior (numa edição a gravação não vem de novo; a medida e as fotos ficaram). ${fotosFeitas(pasta, medida.ia === true) ? 'Próximo: luz previas <gravação> (as fotos já estão feitas: sem custo)' : proximo(medida)}`
      )

      return
    }

    if (pedido.acao === 'medir') {
      const feito = python(
        [
          'medir',
          gravacao,
          '--saida',
          pasta,
          ...(pedido.segundo !== null
            ? ['--segundo', String(pedido.segundo)]
            : [])
        ],
        env
      )

      if (feito.status) process.exit(feito.status)

      const medida = medidaDe(pasta) ?? {}

      console.log(pasta)
      console.error(`luz: ${proximo(medida)}`)

      return
    }

    // previas: the paid preview only when the AI light serves this
    // recording, once per key frame (a run again pays nothing again)
    const medida = medidaDe(pasta)

    if (!medida)
      throw new UsageError(
        `rode antes: luz medir ${path.relative(process.cwd(), gravacao) || gravacao}`
      )

    // (an edit) the stills the earlier turn made are this key frame's: nothing runs again
    const feitas = fotosFeitas(pasta, medida.ia === true && !pedido.semIa)

    if (pedido.semGravacao && feitas) {
      for (const foto of feitas) console.log(foto)
      console.error(
        `luz: as fotos já estavam feitas num turno anterior (sem custo de novo): ${feitas.length} opções. Olhe os quadros e mostre ao cliente com: perguntar '[{"luz": "${pedido.gravacao}"}]'`
      )

      return
    }

    let ia: string | null = null

    if (medida.ia && !pedido.semIa) {
      if (previaIaFeita(pasta)) {
        ia = path.join(pasta, 'previa_ia.mp4')
        console.error(
          'luz: a prévia da IA deste quadro já estava feita (sem custo de novo)'
        )
      } else {
        const print = progressPrinter('luz')

        try {
          const result = await callTool(
            'imagem',
            {
              acao: 'luz',
              video: `${pedido.pasta}/chave.mp4` as WorkPath,
              formato: medida.formato === 'paisagem' ? 'paisagem' : 'retrato',
              saida: `${pedido.pasta}/previa_ia.mp4` as WorkPath
            },
            env,
            line => {
              if (line.detalhe) print(line)
            }
          )

          ia = absoluteWorkPath((result as { saida: WorkPath }).saida, env)
          marcarPreviaIa(pasta)
        } catch (error) {
          if (!(error instanceof ToolError)) throw error

          // (the account's own agent, or the provider down) the two free
          // options still go: the card says nothing about the AI light
          console.error(
            `luz: a luz da IA não deu agora (${error.message}): o cartão leva só manter e grátis`
          )
        }
      }
    }

    const feito = python(['previas', pasta, ...(ia ? ['--ia', ia] : [])], env)

    if (feito.status) process.exit(feito.status)

    const opcoes = ['manter', 'gratis', ...(ia ? ['ia'] : [])]

    for (const opcao of opcoes) console.log(path.join(pasta, `${opcao}.jpg`))
    console.error(
      `luz: ${opcoes.length} opções (${opcoes.join(', ')}). Olhe os quadros e mostre ao cliente com: perguntar '[{"luz": "${pedido.gravacao}"}]'`
    )
  })
}
