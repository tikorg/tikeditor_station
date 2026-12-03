/**
 * mostrar <<'FIM'
 * [{ "peca": "v1", "nome": "Noite" }, { "peca": "v2", "nome": "Papel e laranja" }]
 * FIM
 * · mostrar '<the same JSON as one argument>'
 *
 * The agent SHOWS 2 or 3 looks of the same story before it makes the piece
 * (owner, 2026-11-15, step 3; `CONTRATO_PEDIDOS.md` 53). Only on a turn the
 * customer asked for it: he answered "Sim, me mostra" to the card's look
 * question, the job was claimed with `mostrar`, and the station left
 * `/work/MOSTRAR.json` in the folder before the agent's first turn (the
 * mark this command reads: the pieces the order had before this turn).
 * Each look is a short piece of the project made in THIS turn. Local, like
 * `perguntar`: nothing leaves this machine and nothing is spent.
 *
 * It checks the looks (2 or 3, a short name each, no name and no piece
 * twice, every piece in the project and born in this turn), writes
 * `/work/VISUAIS.json` and the round's note `/work/dados/mostrou.json`,
 * and says what to do next: end the turn now with one short sentence. The
 * station ends the job with the card "Qual visual?" (`FimRequest.visuais`);
 * the customer's pick is the order's next message.
 *
 * ONE round per order: the note lives in `dados/` (the folder that goes
 * from one job of the order to the next) and a second call is refused (in
 * the turn that showed: the looks are noted, end the turn; in a later job:
 * build on the picked look). A call refused for its shape writes nothing,
 * so the agent may fix it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { WorkerLook } from '../../../src/contracts/publico.ts'
import { type Env, run, ToolError, UsageError, workDir } from './lib.ts'
import { MOSTROU_ARQUIVO, VISUAIS_ARQUIVO } from './perguntar.ts'

export { MOSTROU_ARQUIVO, VISUAIS_ARQUIVO }

export const USAGE = [
  "mostrar <<'FIM'",
  '[{ "peca": "<id da peça>", "nome": "<até 40 caracteres>" }, { "peca": "…", "nome": "…" }]',
  'FIM',
  '(2 ou 3 visuais numa chamada só, cada um uma peça curta feita neste turno; uma vez por pedido)'
].join('\n     ')

/** The station's mark that THIS turn ends with the looks (root of the work folder: never in the archive). */
export const MOSTRAR_ARQUIVO = 'MOSTRAR.json'

/** The project, as `projeto` keeps it in the folder. */
const PROJETO_ARQUIVO = 'projeto.json'

/** The contract's limits (`WorkerLook`, `FimRequest.visuais`). */
export const VISUAL_LIMITES = { min: 2, max: 3, nome: 40 } as const

export const NAO_E_TURNO_DE_VISUAL =
  'Este turno não é de mostrar visuais (o cliente não pediu para ver antes). Tire do projeto o que for só amostra, monte o que foi pedido e termine como sempre.'

/** A second call in the turn that showed (a look turn sent back by the conferência runs it again). */
export const VISUAIS_JA_ANOTADOS =
  'Os visuais deste turno já estão anotados: o que você corrigiu nas mesmas peças já vale, não precisa mostrar de novo. Termine o turno AGORA com UMA frase curta; a peça final só depois que o cliente escolher.'

export const JA_MOSTROU_VISUAIS =
  'Você já mostrou os visuais neste pedido. Monte a peça em cima do visual que o cliente escolheu e tire os outros do projeto.'

const SEM_LISTA =
  'mande uma lista: [{ "peca": "<id>", "nome": "…" }, { "peca": "<id>", "nome": "…" }]'

/** How long a stdin that sends nothing is waited for. */
const STDIN_MS = 5000

const fold = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

const umaLinha = (valor: unknown) =>
  typeof valor === 'string' ? valor.replace(/\s+/g, ' ').trim() : ''

/**
 * The looks from what the agent wrote (a list, `{visuais: […]}` or
 * `{opcoes: […]}`; a piece as `peca` or `id`). With `projeto` (the tool
 * always gives it), every piece must be in the project and must not be
 * one the order had before this turn. Throws a {@link UsageError} saying
 * what to fix.
 */
export function lerVisuais(
  entrada: unknown,
  projeto?: { pecas: readonly string[]; deAntes: readonly string[] }
): WorkerLook[] {
  const L = VISUAL_LIMITES
  const lista = Array.isArray(entrada)
    ? entrada
    : entrada && typeof entrada === 'object'
      ? ((entrada as { visuais?: unknown }).visuais ??
        (entrada as { opcoes?: unknown }).opcoes)
      : null

  if (!Array.isArray(lista)) throw new UsageError(SEM_LISTA)

  if (lista.length < L.min)
    throw new UsageError(
      `são ${L.min} ou ${L.max} visuais; ${lista.length === 1 ? 'veio 1' : `vieram ${lista.length}`}. Monte mais um visual da mesma história (outra peça curta) e chame de novo`
    )

  if (lista.length > L.max)
    throw new UsageError(
      `são ${L.min} ou ${L.max} visuais; vieram ${lista.length}. Fique com os ${L.max} mais diferentes entre si e tire os outros do projeto (projeto peca tirar <id>)`
    )

  const nomes = new Set<string>()
  const pecas = new Set<string>()

  return lista.map((item, i): WorkerLook => {
    const onde = `visual ${i + 1}`
    const campos = (item ?? {}) as Record<string, unknown>
    const peca = umaLinha(campos.peca ?? campos.id)
    const nome = umaLinha(campos.nome)

    if (!peca) throw new UsageError(`${onde}: sem a peça ("peca": "<id>")`)

    if (!nome)
      throw new UsageError(
        `${onde}: sem nome ("nome": "…", como o cliente lê: "Noite", "Papel e laranja")`
      )

    if (nome.length > L.nome)
      throw new UsageError(
        `${onde}: o nome tem ${nome.length} caracteres, o máximo é ${L.nome}. Encurte: "${nome}"`
      )

    if (nomes.has(fold(nome)))
      throw new UsageError(
        `${onde}: o nome "${nome}" repete o de outro visual. Dê a cada um o nome do que ele tem de diferente`
      )

    nomes.add(fold(nome))

    if (pecas.has(peca))
      throw new UsageError(
        `${onde}: a peça "${peca}" já é outro visual. Cada visual é uma peça própria`
      )

    pecas.add(peca)

    if (projeto) {
      if (!projeto.pecas.includes(peca))
        throw new UsageError(
          `${onde}: a peça "${peca}" não está no projeto (projeto ver mostra os ids). Monte o visual como uma peça curta e chame de novo`
        )

      if (projeto.deAntes.includes(peca))
        throw new UsageError(
          `${onde}: a peça "${peca}" já existia antes deste turno. Um visual é uma peça NOVA (projeto peca nova)`
        )
    }

    return { peca, nome }
  })
}

/** The ids of the pieces the folder's project has (a missing or broken file has none). */
function pecasDoProjeto(dir: string): string[] {
  try {
    const lido = JSON.parse(
      readFileSync(path.join(dir, PROJETO_ARQUIVO), 'utf8')
    ) as { pecas?: Array<{ id?: unknown }> }

    return (Array.isArray(lido.pecas) ? lido.pecas : []).flatMap(peca =>
      typeof peca?.id === 'string' ? [peca.id] : []
    )
  } catch {
    return []
  }
}

/** What stdin brings, or '' when it brings nothing in {@link STDIN_MS} (never a command that hangs). */
async function lerStdin(): Promise<string> {
  if (process.stdin.isTTY) return ''

  return new Promise(resolve => {
    let texto = ''
    const fim = () => {
      clearTimeout(prazo)
      process.stdin.pause()
      resolve(texto)
    }
    const prazo = setTimeout(fim, STDIN_MS)

    process.stdin.setEncoding('utf8')
    process.stdin.on('data', pedaco => {
      texto += pedaco
      clearTimeout(prazo)
    })
    process.stdin.on('end', fim)
    process.stdin.on('error', fim)
  })
}

if (import.meta.main) {
  await run('mostrar', USAGE, async (argv: string[], env: Env) => {
    const dir = workDir(env)
    const marca = path.join(dir, MOSTRAR_ARQUIVO)
    const nota = path.join(dir, ...MOSTROU_ARQUIVO.split('/'))

    if (existsSync(nota))
      throw new ToolError(
        'ja_mostrou',
        // the list is one turn's: still here = this very turn showed
        existsSync(path.join(dir, VISUAIS_ARQUIVO))
          ? VISUAIS_JA_ANOTADOS
          : JA_MOSTROU_VISUAIS
      )

    if (!existsSync(marca))
      throw new ToolError('nao_e_turno_de_visual', NAO_E_TURNO_DE_VISUAL)

    let deAntes: string[] = []

    try {
      const lida = JSON.parse(readFileSync(marca, 'utf8')) as {
        pecasDeAntes?: unknown
      }

      if (Array.isArray(lida.pecasDeAntes))
        deAntes = lida.pecasDeAntes.filter(id => typeof id === 'string')
    } catch {}

    const texto = (argv.length ? argv.join(' ') : await lerStdin()).trim()

    if (!texto) throw new UsageError(SEM_LISTA)

    let entrada: unknown

    try {
      entrada = JSON.parse(texto)
    } catch (error) {
      throw new UsageError(
        `os visuais não são um JSON válido (${(error as Error).message}). ${SEM_LISTA[0]!.toUpperCase()}${SEM_LISTA.slice(1)}`
      )
    }

    const opcoes = lerVisuais(entrada, {
      pecas: pecasDoProjeto(dir),
      deAntes
    })

    mkdirSync(path.dirname(nota), { recursive: true })
    writeFileSync(
      path.join(dir, VISUAIS_ARQUIVO),
      JSON.stringify({ opcoes }, null, 1)
    )
    writeFileSync(
      nota,
      JSON.stringify({
        em: new Date().toISOString(),
        pecas: opcoes.map(o => o.peca)
      })
    )
    console.log(
      [
        `${opcoes.length} visuais anotados (${opcoes.map(o => o.nome).join(', ')}): o cliente vê os ${opcoes.length} e escolhe um quando este turno terminar.`,
        'Termine o turno AGORA: não rode mais nenhuma ferramenta e não monte a peça final.',
        'Responda com UMA frase curta (ex.: "Montei três visuais da mesma história: escolha o que mais combina.").',
        'A escolha dele chega como a próxima mensagem deste pedido, nesta mesma conversa: aí você monta a peça em cima do visual escolhido e tira os outros.'
      ].join('\n')
    )
  })
  // stdin may still be open (a pipe nobody closes): the command is done
  process.exit()
}
