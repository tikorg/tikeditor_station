/**
 * banco buscar "<termos>" [--tipo video|foto|musica|efeito] [--orientacao vertical|horizontal]
 *   [--com-credito] [--sem-direito] [--para-3d] [--pagina N]
 * banco pegar <n|id> [<n|id>…] [--saida <caminho>]
 *
 * Free stock media (estilo Documentário). The station searches and
 * downloads (this machine has no network); this command prints the lines
 * and draws, HERE, what the agent looks at before choosing (Pillow through
 * `container/tools/banco.py`, like `fontes`):
 *
 * - after `buscar`: the contact sheet `quadros/banco-<termos>.jpg`, one
 *   tile per item with its number (a track: its waveform);
 * - after `pegar` of a video: `<nome>-quadros.jpg`, 6 frames of the file
 *   itself, next to it.
 *
 * (2026-11-27) `banco pegar 1 3 6 12` brings them together, {@link
 * PEGAR_JUNTOS} at a time (one call each to the station, which converts one
 * video at a time while the others download), and prints them in the order
 * asked. Cliente A's TRAVERSE asked 13 videos in four `for … banco pegar`
 * loops, one after the other: 44 min with the model idle.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

import type { BancoResult } from '../../../src/gateway/protocol.ts'

import {
  absoluteWorkPath,
  callTool,
  type Env,
  type Progress,
  progressPrinter,
  run,
  ToolError,
  toWorkPath,
  UsageError
} from './lib.ts'

export const USAGE = [
  'banco buscar "<termos em inglês>[ | <outro assunto> | … até 4: uma lista e UMA folha para todos]" [--tipo video|foto|musica|efeito] [--orientacao vertical|horizontal] [--com-credito] [--sem-direito: só música que não gera reclamação de direito autoral no YouTube] [--para-3d: só com --tipo foto, fotos de um objeto de vários lados para o imagem 3d; nunca entram no vídeo] [--pagina N]',
  'banco pegar <número da última busca | id> [<outro número | id> …: vários de uma vez, juntos] [--saida <caminho sem extensão>: só com um]'
].join('\n     ')

const PYTHON_SCRIPT = path.resolve(import.meta.dirname, '..', 'banco.py')
/** The gateway's ids (`tools/banco.ts`): the free banks, Epidemic, Magnific, the acervo's generated (`ac_`). */
const ID =
  /^((px|wc|nasa|mk|ac)_[A-Za-z0-9]{1,40}|es_[me][A-Za-z0-9-]{1,64}|mg_[vf]\d{1,12})$/
/** At most this many items in one `pegar`. */
const PEGAR_MAX = 12
/** How many of them go to the station at once. */
export const PEGAR_JUNTOS = 4

export function parseBancoArgs(argv: string[], env: Env = {}, cwd = '.') {
  const [acao, ...rest] = argv

  if (acao === 'buscar') {
    const { values, positionals } = parseArgs({
      args: rest,
      allowPositionals: true,
      options: {
        tipo: { type: 'string', default: 'video' },
        orientacao: { type: 'string' },
        'com-credito': { type: 'boolean', default: false },
        'sem-direito': { type: 'boolean', default: false },
        'para-3d': { type: 'boolean', default: false },
        pagina: { type: 'string', default: '1' }
      }
    })
    // (K4) several subjects apart by `|`: ONE list and ONE sheet for all of
    // them (`banco buscar "sleeping person | alarm clock | coffee cup"`)
    const grupos = positionals
      .join(' ')
      .split('|')
      .map(grupo => grupo.trim())
      .filter(Boolean)
    const termos = grupos.join(' | ')

    if (!termos) throw new UsageError('diga o que procurar (em inglês)')
    if (grupos.length > 4)
      throw new UsageError(
        'assuntos demais: até 4 numa busca, separados por | ("sleeping person | alarm clock")'
      )
    if (grupos.some(grupo => grupo.length > 120))
      throw new UsageError('termos demais: até 120 letras por assunto')

    const tipo = values.tipo === 'música' ? 'musica' : values.tipo

    if (
      tipo !== 'video' &&
      tipo !== 'foto' &&
      tipo !== 'musica' &&
      tipo !== 'efeito'
    ) {
      throw new UsageError('--tipo é video, foto, musica ou efeito')
    }

    const orientacao = values.orientacao ?? null

    if (
      orientacao !== null &&
      orientacao !== 'vertical' &&
      orientacao !== 'horizontal'
    ) {
      throw new UsageError('--orientacao é vertical ou horizontal')
    }

    if (values['para-3d'] === true && tipo !== 'foto')
      throw new UsageError('--para-3d só vale com --tipo foto')

    const pagina = Number(values.pagina)

    if (!Number.isInteger(pagina) || pagina < 1 || pagina > 10) {
      throw new UsageError('--pagina vai de 1 a 10')
    }

    return {
      acao,
      termos,
      tipo,
      orientacao,
      comCredito: values['com-credito'] === true,
      semDireito: values['sem-direito'] === true,
      paraObjeto: values['para-3d'] === true,
      pagina
    } as const
  }

  if (acao === 'pegar') {
    const { values, positionals } = parseArgs({
      args: rest,
      allowPositionals: true,
      options: { saida: { type: 'string' } }
    })

    if (positionals.length < 1 || positionals.length > PEGAR_MAX) {
      throw new UsageError(
        `passe de 1 a ${PEGAR_MAX} números da última busca ou ids (px_…, mg_v…), separados por espaço`
      )
    }

    const itens = [...new Set(positionals.map(p => p.trim()))]

    for (const item of itens) {
      if (!/^\d{1,2}$/.test(item) && !ID.test(item)) {
        throw new UsageError(
          `"${item}" não é um número da lista nem um id (px_…, mg_v…, es_m…, wc_…, nasa_…, mk_…)`
        )
      }
    }

    if (values.saida && itens.length > 1) {
      throw new UsageError('--saida só com UM número ou id')
    }

    return {
      acao,
      item: itens[0]!,
      itens,
      saida: values.saida ? toWorkPath(values.saida, env, cwd) : null
    } as const
  }

  throw new UsageError('use buscar ou pegar')
}

/** The contact sheet's name: `quadros/banco-<termos>[-p2].jpg`. */
export function sheetName(termos: string, tipo: string, pagina: number) {
  const slug =
    termos
      .normalize('NFD')
      .replace(/\p{M}+/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'busca'

  return `quadros/banco-${tipo}-${slug}${pagina > 1 ? `-p${pagina}` : ''}.jpg`
}

/** Pillow, one JSON job on stdin; null when it worked, else what it said. */
function draw(job: unknown, env: Env) {
  const python = env.TIK_PYTHON || 'python3'
  const result = spawnSync(python, [PYTHON_SCRIPT], {
    input: JSON.stringify(job),
    encoding: 'utf8',
    timeout: 240_000
  })

  if (result.status === 0) return null

  return (result.stderr || result.error?.message || 'falhou').trim().slice(-300)
}

/** What a `pegar` prints: the file, its licence, the credit, the 6 frames of a video (drawn here). */
function linhasDoPegar(result: BancoResult, env: Env) {
  const saida: string[] = []
  const avisos: string[] = []

  if (result.acao !== 'pegar') return { saida, avisos }

  const file = absoluteWorkPath(result.arquivo, env)

  saida.push(file)
  saida.push(`licença: ${absoluteWorkPath(result.licenca, env)}`)

  if (result.creditoNaTela) {
    saida.push(
      `crédito obrigatório na tela enquanto este arquivo aparece: "${result.creditoNaTela}"`
    )
  }

  if (result.tipo === 'video' && existsSync(file)) {
    const sheet = file.replace(/\.[a-z0-9]+$/i, '') + '-quadros.jpg'
    const failed = draw(
      { modo: 'quadros', video: file, saida: sheet, n: 6 },
      env
    )

    if (failed) avisos.push(`banco: os quadros não saíram (${failed})`)
    else
      saida.push(
        `quadros: ${sheet}  (6 momentos do arquivo: olhe antes de cortar)`
      )
  }

  return { saida, avisos }
}

/**
 * (2026-11-27) Several items: {@link PEGAR_JUNTOS} calls to the station at
 * once, each item's lines printed in the order asked, under its name. One
 * that fails says why and the others still come; none came = the last
 * failure (exit as a tool error).
 */
async function pegarVarios(
  itens: string[],
  env: Env,
  onLine: (line: Progress) => void
) {
  const blocos: string[][] = itens.map(() => [])
  let vieram = 0
  let falha: ToolError | null = null
  let proximo = 0

  const vez = async () => {
    while (proximo < itens.length) {
      const i = proximo++
      const item = itens[i]!

      try {
        const result = await callTool(
          'banco',
          { acao: 'pegar', item, saida: null },
          env,
          onLine
        )
        const { saida, avisos } = linhasDoPegar(result, env)

        blocos[i] = [`banco pegar ${item}:`, ...saida, ...avisos]
        vieram++
      } catch (error) {
        if (!(error instanceof ToolError)) throw error

        falha = error
        blocos[i] = [`banco pegar ${item}: ${error.message} [${error.codigo}]`]
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(PEGAR_JUNTOS, itens.length) }, vez)
  )

  for (const bloco of blocos) for (const linha of bloco) console.log(linha)

  console.log(`banco: ${vieram} de ${itens.length} vieram`)

  if (!vieram && falha) throw falha
}

if (import.meta.main) {
  await run('banco', USAGE, async (argv: string[], env: Env) => {
    const body = parseBancoArgs(argv, env)
    const printer = progressPrinter('banco')
    // the heartbeat lines carry nothing to say
    const onLine = (line: Progress) => {
      if (line.detalhe || line.pct !== undefined) printer(line)
    }

    if (body.acao === 'pegar') {
      if (body.itens.length > 1) return pegarVarios(body.itens, env, onLine)

      const result = await callTool(
        'banco',
        { acao: 'pegar', item: body.item, saida: body.saida },
        env,
        onLine
      )
      const { saida, avisos } = linhasDoPegar(result, env)

      for (const linha of saida) console.log(linha)
      for (const aviso of avisos) console.error(aviso)

      return
    }

    const result: BancoResult = await callTool('banco', body, env, onLine)

    if (result.acao === 'buscar') {
      for (const aviso of result.avisos) console.error(`banco: ${aviso}`)

      if (!result.itens.length) {
        console.log(
          'banco: nada com esses termos; tente outras palavras em inglês, mais simples'
        )
        return
      }

      for (const item of result.itens) console.log(item.linha)

      const pagina = body.acao === 'buscar' ? body.pagina : 1
      const sheet = sheetName(result.termos, result.tipo, pagina)
      const abs = absoluteWorkPath(sheet, env)

      mkdirSync(path.dirname(abs), { recursive: true })

      const failed = draw(
        {
          modo: 'folha',
          tipo: result.tipo,
          titulo: `${result.termos} · ${result.tipo}`,
          saida: abs,
          itens: result.itens.map(item => ({
            n: item.n,
            id: item.id,
            linha: item.linha,
            previa: item.previa ? absoluteWorkPath(item.previa, env) : null,
            usado: item.usado ?? null,
            acervo: item.acervo === true
          }))
        },
        env
      )

      if (failed) {
        console.error(`banco: a folha não saiu (${failed})`)
      } else {
        console.log(
          `folha: ${abs}  (abra e olhe antes de escolher: as palavras do banco mentem)`
        )
      }

      console.log(
        'pegar: banco pegar <número> [<número> …] (desta busca; vários de uma vez vêm juntos) ou banco pegar <id>'
      )
      return
    }
  })
}
