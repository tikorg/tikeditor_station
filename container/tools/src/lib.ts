/**
 * What every command in `container/tools/` shares: the job's token and the
 * gateway's url from the environment, paths inside `/work`, the call to the
 * gateway and its NDJSON answer (`src/gateway/protocol.ts`), and the exit
 * codes. The commands are thin: they validate their arguments, send one
 * request and print what came back. No provider key exists here.
 *
 * Messages are pt-BR (the agent reads them) and never name a provider.
 */

import { existsSync, realpathSync } from 'node:fs'
import path from 'node:path'

import {
  CONTAINER_ENV,
  GATEWAY_ERRORS,
  GATEWAY_ROUTES,
  TOOL_TIMEOUT_SECONDS,
  WORK_DIR,
  type GatewayTools,
  type ToolLine,
  type ToolName,
  type WorkPath
} from '../../../src/gateway/protocol.ts'

export type Env = Record<string, string | undefined>

export const EXIT = {
  ok: 0,
  /** The gateway refused or the tool failed (the message says why). */
  tool: 1,
  /** Wrong arguments, or the job's environment is missing. */
  usage: 2,
  /** The gateway did not answer. */
  unreachable: 3
} as const

/** Wrong arguments or a missing environment: exit 2 with the usage. */
export class UsageError extends Error {}

/** The gateway answered no (4xx or an `erro` line): exit 1. */
export class ToolError extends Error {
  codigo: string

  constructor(codigo: string, message: string) {
    super(message)
    this.codigo = codigo
  }
}

/** The gateway could not be reached: exit 3. */
export class UnreachableError extends Error {}

export function workDir(env: Env) {
  return path.resolve(env[CONTAINER_ENV.workDir] || WORK_DIR)
}

/**
 * The real path of `target`: its deepest existing ancestor through
 * `realpath` (a symlinked folder, `/var` → `/private/var`), plus the rest.
 */
function real(target: string) {
  let existing = target
  const rest: string[] = []

  while (!existsSync(existing) && path.dirname(existing) !== existing) {
    rest.unshift(path.basename(existing))
    existing = path.dirname(existing)
  }

  return path.join(realpathSync(existing), ...rest)
}

/**
 * An argument path (absolute or relative to the current folder) as a
 * {@link WorkPath}. Refuses anything outside `/work` and `/work` itself.
 * The gateway resolves it again on its side (symlinks included).
 */
export function toWorkPath(arg: string, env: Env, cwd = process.cwd()) {
  const root = real(workDir(env))
  const full = real(path.resolve(cwd, arg))
  const relative = path.relative(root, full)

  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new UsageError(
      `o arquivo precisa ficar dentro de ${workDir(env)}: ${arg}`
    )
  }

  return relative.split(path.sep).join('/') as WorkPath
}

export function absoluteWorkPath(relative: WorkPath, env: Env) {
  return path.join(workDir(env), ...relative.split('/'))
}

export function requireExtension(arg: string, extensions: string[]) {
  const lower = arg.toLowerCase()

  if (!extensions.some(extension => lower.endsWith(extension))) {
    throw new UsageError(
      `${arg} precisa terminar em ${extensions.join(' ou ')}`
    )
  }
}

/** The gateway's url and the job's token, or a usage error naming what is missing. */
export function gatewayConfig(env: Env) {
  const token = env[CONTAINER_ENV.jobToken]
  const url = env[CONTAINER_ENV.gatewayUrl]

  if (!token) {
    throw new UsageError(
      `falta ${CONTAINER_ENV.jobToken} (o token do pedido): rode este comando dentro do pedido`
    )
  }

  if (!url) {
    throw new UsageError(
      `falta ${CONTAINER_ENV.gatewayUrl} (o endereço da estação): rode este comando dentro do pedido`
    )
  }

  return { url: url.replace(/\/+$/, ''), token }
}

async function* ndjsonLines(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder()
  let buffer = ''

  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true })

    let index = buffer.indexOf('\n')

    while (index >= 0) {
      const line = buffer.slice(0, index).trim()

      buffer = buffer.slice(index + 1)

      if (line) yield line

      index = buffer.indexOf('\n')
    }
  }

  const rest = (buffer + decoder.decode()).trim()

  if (rest) yield rest
}

function errorFromBody(status: number, text: string) {
  try {
    const parsed = JSON.parse(text)

    if (parsed?.erro?.codigo) {
      return new ToolError(parsed.erro.codigo, parsed.erro.mensagem)
    }
  } catch {}

  return new ToolError(
    GATEWAY_ERRORS.internal,
    `a estação respondeu ${status} sem explicação`
  )
}

export type Progress = Extract<ToolLine<unknown>, { tipo: 'andando' }>

/**
 * One call to a gateway tool: POST the body, read the NDJSON lines, hand
 * the `andando` ones to `onProgress`, return the `ok` result or throw.
 */
export async function callTool<Name extends ToolName>(
  name: Name,
  body: GatewayTools[Name]['body'],
  env: Env,
  onProgress: (line: Progress) => void = () => {}
): Promise<GatewayTools[Name]['result']> {
  const { url, token } = gatewayConfig(env)
  let response: Response

  try {
    response = await fetch(url + GATEWAY_ROUTES[name], {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/x-ndjson'
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TOOL_TIMEOUT_SECONDS[name] * 1000)
    })
  } catch (error) {
    const reason =
      (error as Error).name === 'TimeoutError'
        ? 'não respondeu a tempo'
        : 'não respondeu'

    throw new UnreachableError(`a estação ${reason} (${url})`)
  }

  if (!response.ok || !response.body) {
    throw errorFromBody(response.status, await response.text())
  }

  try {
    for await (const raw of ndjsonLines(response.body)) {
      let line: ToolLine<GatewayTools[Name]['result']>

      try {
        line = JSON.parse(raw)
      } catch {
        continue
      }

      if (line.tipo === 'andando') onProgress(line)
      if (line.tipo === 'ok') return line.resultado
      if (line.tipo === 'erro') {
        throw new ToolError(line.erro.codigo, line.erro.mensagem)
      }
    }
  } catch (error) {
    if (error instanceof ToolError) throw error

    throw new UnreachableError('a conexão com a estação caiu no meio')
  }

  throw new ToolError(
    GATEWAY_ERRORS.internal,
    'a estação encerrou a resposta sem resultado'
  )
}

/**
 * (K8) `projeto bloco --help` printed the whole usage (12 KB) to an agent
 * that asked about one command. With a command named before `--help`, only
 * its lines: a usage lists each command on a line indented by two spaces,
 * and what continues it on deeper lines. No command named, or one the
 * usage does not list: the whole of it, as before.
 */
export function usageOf(usage: string, argv: string[]) {
  const words = argv.filter(arg => !arg.startsWith('-'))
  const [command, second] = words

  if (!command) return usage

  const lines = usage.split('\n')
  const groups: string[][] = []

  for (const line of lines) {
    if (/^ {2}\S/.test(line)) groups.push([line])
    else if (/^ {3,}\S/.test(line) && groups.length) groups.at(-1)!.push(line)
    else if (line.trim() !== '') groups.push([])
  }

  const of = groups.filter(group =>
    new RegExp(`^ {2}${command.replace(/[^\w-]/g, '')}(\\s|$)`).test(
      group[0] ?? ''
    )
  )
  const narrowed = second ? of.filter(g => g.join('\n').includes(second)) : of
  const chosen = narrowed.length ? narrowed : of

  if (!chosen.length) return usage

  return [
    lines[0],
    ...chosen.flat(),
    `(só as linhas de "${command}"; a ajuda inteira: ${lines[0]!.split(' ')[0]} --help)`
  ].join('\n')
}

/** Runs a command's main with the exit codes above. */
/** The flags that ask how a command is used. */
export const AJUDA = new Set(['--help', '-h', '--ajuda'])

export async function run(
  command: string,
  usage: string,
  main: (argv: string[], env: Env) => Promise<void>
) {
  // asking how a command is used is not a mistake (2026-11-10: `projeto
  // --help` answered "diga o comando" and exit 2); in Portuguese too
  // (2026-11-18: `perguntar --ajuda` was read as the card's JSON, and the
  // agent asked in the chat instead of the card)
  if (process.argv.slice(2).some(arg => AJUDA.has(arg))) {
    console.log(`uso: ${usageOf(usage, process.argv.slice(2))}`)
    process.exitCode = EXIT.ok

    return
  }

  try {
    await main(process.argv.slice(2), process.env)
    process.exitCode = EXIT.ok
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(`${command}: ${error.message}`)
      console.error(`uso: ${usage}`)
      process.exitCode = EXIT.usage
    } else if (error instanceof ToolError) {
      console.error(`${command}: ${error.message} [${error.codigo}]`)
      process.exitCode = EXIT.tool
    } else if (error instanceof UnreachableError) {
      console.error(`${command}: ${error.message}`)
      process.exitCode = EXIT.unreachable
    } else {
      console.error(`${command}: erro inesperado: ${(error as Error).message}`)
      process.exitCode = EXIT.tool
    }
  }
}

/** Splits "1,5,9" / "reels,feed". */
export function splitList(value: string) {
  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

/** Prints progress lines without flooding: only when they change enough. */
export function progressPrinter(command: string) {
  let lastPct = -10
  let lastDetail = ''

  return (line: Progress) => {
    const pct = line.pct ?? null
    const detail = line.detalhe ?? ''

    if (detail === lastDetail && (pct === null || pct - lastPct < 5)) return

    lastDetail = detail

    if (pct !== null) lastPct = pct

    const parts = [detail, pct === null ? '' : `${Math.round(pct)}%`]

    console.error(`${command}: ${parts.filter(Boolean).join(' · ')}`)
  }
}
