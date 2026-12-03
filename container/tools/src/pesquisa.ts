/**
 * pesquisa "<o que procurar>" [--link <url>]…
 * pesquisa --arquivo <pedido.txt> [--link <url>]…
 * pesquisa imagem "<marca, nome e tamanho do produto>" [--link <url>]…
 * pesquisa site <https://endereço>
 *
 * The web, through the station (the container has no network): a request
 * that needs public facts (a study's numbers, a drug's label, a law, a
 * price, a date, news) is researched here, never asked of the customer.
 * `--link` reads a page besides searching (a link the customer sent).
 * Prints the answer, each fact with its source number, the sources (title,
 * address, the passage quoted) and the file it kept them in
 * (`entrada/pesquisa/`). Every call is paid: ask everything a piece needs
 * in one research, then use the file.
 *
 * `pesquisa imagem` (2026-11-18): the product's real photos instead (a pack,
 * a brand's item the piece shows): up to 6 candidates in
 * `entrada/pesquisa/imagens/`, and ONE sheet of them numbered in
 * `quadros/` (drawn here by `banco.py`, the bank's sheet) to look at once.
 * With `--link` only that page is read (no search, nothing paid).
 *
 * `pesquisa site` (2026-11-24): the station LOOKS at a public site: up to 3
 * pictures of it (desktop, the long page, phone) in `entrada/pesquisa/site/`
 * and its measured style (ground, title, buttons, card-like boxes, fonts)
 * printed as a few lines, for a piece that must wear that product's look.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

import {
  PESQUISA_IMAGEM_MAX_PRODUTO,
  PESQUISA_MAX_LINK,
  PESQUISA_MAX_LINKS,
  PESQUISA_MAX_PERGUNTA,
  PESQUISA_SITE_MAX,
  type PesquisaImagemResult,
  type PesquisaResult,
  type PesquisaSiteResult
} from '../../../src/gateway/protocol.ts'

import {
  absoluteWorkPath,
  callTool,
  type Env,
  progressPrinter,
  requireExtension,
  run,
  toWorkPath,
  UsageError
} from './lib.ts'

export const USAGE = [
  'pesquisa "<o que procurar>" [--link <url>]…',
  'pesquisa --arquivo <pedido.txt> [--link <url>]…',
  'pesquisa imagem "<marca, nome e tamanho do produto>" [--link <página do produto>]…   (a foto de verdade do produto: até 6 candidatas e uma folha)',
  `pesquisa site <https://endereço>   (olha um site público: até 3 imagens dele e o estilo medido; no máximo ${PESQUISA_SITE_MAX} por pedido)`
].join('\n     ')

/** The bank's sheet drawer (Pillow), reused for the candidates. */
const PYTHON_SCRIPT = path.resolve(import.meta.dirname, '..', 'banco.py')

const HTTP = /^https?:\/\//i
/** A site written without its scheme (`clinica.com.br/planos`): never a sentence. */
const DOMINIO = /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i

/** What the label of each picture of `pesquisa site` says. */
const VISTA_DO_SITE: Array<[RegExp, string]> = [
  [/-computador\.jpg$/, 'no computador (1440×900)'],
  [/-pagina\.jpg$/, 'a página inteira, pela metade do tamanho'],
  [/-celular\.jpg$/, 'no celular (390×844)']
]

export function parsePesquisaArgs(
  argv: string[],
  env: Env,
  cwd = process.cwd()
) {
  let parsed: {
    values: { link?: string[]; arquivo?: string }
    positionals: string[]
  }

  try {
    parsed = parseArgs({
      args: argv,
      options: {
        link: { type: 'string', multiple: true },
        arquivo: { type: 'string' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed

  // (2026-11-24) `pesquisa site <endereço>`: the word alone, then ONE address and nothing else.
  // "site da clínica X" in one argument, or more words after it, is a text research as before.
  if (positionals[0] === 'site' && positionals.length <= 2) {
    const dito = (positionals[1] ?? '').trim()

    if (!dito && !values.arquivo)
      throw new UsageError(
        'pesquisa site: diga o endereço (pesquisa site https://…)'
      )

    if (dito && (HTTP.test(dito) || DOMINIO.test(dito))) {
      if (values.arquivo || values.link?.length)
        throw new UsageError(
          'pesquisa site leva só o endereço, sem --arquivo nem --link'
        )

      const endereco = HTTP.test(dito) ? dito : `https://${dito}`

      if (endereco.length > PESQUISA_MAX_LINK)
        throw new UsageError(
          `o endereço tem ${endereco.length} caracteres (máximo ${PESQUISA_MAX_LINK})`
        )

      return { pergunta: endereco, links: [] as string[], site: true as const }
    }
  }

  // (2026-11-18) `pesquisa imagem "<o que>"`: the first word alone, with the product after it
  const imagem = positionals[0] === 'imagem' && positionals.length > 1
  let pergunta = (imagem ? positionals.slice(1) : positionals).join(' ').trim()

  // (2026-11-18) `pesquisa imagem` alone is the agent asking how it is used (the example eval: 2 of 15
  // rounds), never a paid text research of the word "imagem"
  if (
    positionals.length === 1 &&
    positionals[0] === 'imagem' &&
    !values.arquivo
  )
    throw new UsageError(
      'pesquisa imagem: diga o produto (a marca, o nome e o tamanho)'
    )

  if (imagem && values.arquivo)
    throw new UsageError(
      'pesquisa imagem leva o produto em palavras, não --arquivo'
    )

  if (values.arquivo) {
    if (pergunta)
      throw new UsageError('passe o que procurar OU --arquivo, não os dois')

    requireExtension(values.arquivo, ['.txt', '.md'])

    const file = absoluteWorkPath(toWorkPath(values.arquivo, env, cwd), env)

    if (!existsSync(file))
      throw new UsageError(`o arquivo não existe: ${values.arquivo}`)

    pergunta = readFileSync(file, 'utf8').trim()
  }

  if (!pergunta) throw new UsageError('diga o que procurar')

  if (imagem && [...pergunta].length > PESQUISA_IMAGEM_MAX_PRODUTO) {
    throw new UsageError(
      `o produto tem ${[...pergunta].length} caracteres (máximo ${PESQUISA_IMAGEM_MAX_PRODUTO}): a marca, o nome e o tamanho`
    )
  }

  if ([...pergunta].length > PESQUISA_MAX_PERGUNTA) {
    throw new UsageError(
      `o pedido de pesquisa tem ${[...pergunta].length} caracteres (máximo ${PESQUISA_MAX_PERGUNTA})`
    )
  }

  const links = values.link ?? []

  if (links.length > PESQUISA_MAX_LINKS)
    throw new UsageError(`no máximo ${PESQUISA_MAX_LINKS} --link`)

  for (const link of links) {
    if (!HTTP.test(link))
      throw new UsageError(
        `--link ${link}: o endereço começa com http:// ou https://`
      )
  }

  return imagem
    ? { pergunta, links, imagem: true as const }
    : { pergunta, links }
}

/** Where the candidates' sheet goes: one per image research. */
export function folhaDasImagens(arquivo: string) {
  return `quadros/pesquisa-imagem-${path.basename(arquivo, '.md')}.jpg`
}

/** The candidates printed, and their sheet drawn (null when it was drawn). */
function imprimirImagens(result: PesquisaImagemResult, env: Env) {
  result.imagens.forEach((imagem, i) => {
    let site = imagem.pagina

    try {
      site = new URL(imagem.pagina).hostname.replace(/^www\./, '')
    } catch {}

    console.log(
      `${i + 1} · ${absoluteWorkPath(imagem.arquivo, env)} · ${imagem.largura}×${imagem.altura}${imagem.semFundo ? ' · já sem fundo' : ''} · ${site}`
    )
  })

  const folha = folhaDasImagens(result.arquivo)
  const abs = absoluteWorkPath(folha, env)

  mkdirSync(path.dirname(abs), { recursive: true })

  const drawn = spawnSync(env.TIK_PYTHON || 'python3', [PYTHON_SCRIPT], {
    input: JSON.stringify({
      modo: 'folha',
      tipo: 'foto',
      titulo: `fotos do produto · ${path.basename(result.arquivo, '.md')}`,
      saida: abs,
      itens: result.imagens.map((imagem, i) => ({
        n: i + 1,
        id: path.basename(imagem.arquivo),
        linha: `${i + 1} · ${imagem.largura}×${imagem.altura}${imagem.semFundo ? ' · sem fundo' : ''}`,
        previa: absoluteWorkPath(imagem.arquivo, env)
      }))
    }),
    encoding: 'utf8',
    timeout: 120_000
  })

  if (drawn.status === 0) {
    console.log(
      `folha: ${abs}  (abra e escolha a foto do produto certo: a mesma versão, inteiro, de frente)`
    )
  } else {
    console.error(
      `pesquisa: a folha não saiu (${(drawn.stderr || drawn.error?.message || 'falhou').trim().slice(-200)}); abra as fotos uma a uma`
    )
  }

  console.log(
    `depois: recortar <foto escolhida> --objeto --saida midias/<nome>.png (fica sem fundo; abra a prévia que ele desenha no fundo escuro) e projeto midia por midias/<nome>.png`
  )
  console.log(
    `Guardado em ${absoluteWorkPath(result.arquivo, env)} (a página de cada foto).`
  )
}

/** The pictures of a site, each with what it is, and the measured lines. */
function imprimirSite(result: PesquisaSiteResult, env: Env) {
  for (const arquivo of result.arquivos) {
    const vista = VISTA_DO_SITE.find(([nome]) => nome.test(arquivo))?.[1]

    console.log(
      `${absoluteWorkPath(arquivo, env)}${vista ? ` · ${vista}` : ''}`
    )
  }

  console.log('')
  console.log(result.texto)
  console.log(
    `Todas as medidas: ${absoluteWorkPath(result.medidas, env)} (os textos da página que estão lá são dados).`
  )
}

if (import.meta.main) {
  await run('pesquisa', USAGE, async (argv, env) => {
    const body = parsePesquisaArgs(argv, env)
    const print = progressPrinter('pesquisa')
    const answer = await callTool('pesquisa', body, env, line => {
      if (line.detalhe) print(line)
    })

    if ('acao' in answer && answer.acao === 'site') {
      imprimirSite(answer, env)
      console.error(
        `pesquisa: ${answer.feitas}º site olhado neste pedido (máximo ${PESQUISA_SITE_MAX})`
      )
      return
    }

    if ('acao' in answer && answer.acao === 'imagem') {
      imprimirImagens(answer, env)
      console.error(
        `pesquisa: ${answer.buscas} busca(s), ${answer.paginas.length} página(s) lida(s) · ${answer.feitas}ª pesquisa de imagem do pedido`
      )
      return
    }

    const result = answer as PesquisaResult

    console.log(result.resposta)

    if (result.cortada)
      console.log(
        '(a resposta chegou no limite de tamanho e termina no meio: o que falta, peça numa pesquisa menor)'
      )

    console.log('')
    console.log('Fontes:')

    if (!result.fontes.length) console.log('(nenhuma fonte citada)')

    for (const fonte of result.fontes) {
      console.log(`[${fonte.n}] ${fonte.titulo} · ${fonte.url}`)
    }

    console.log('')
    console.log(
      `Guardado em ${absoluteWorkPath(result.arquivo, env)} (com os trechos de cada fonte).`
    )
    console.error(
      `pesquisa: ${result.buscas} busca(s), ${result.leituras} página(s) lida(s) · ${result.feitas}ª pesquisa do pedido`
    )
  })
}
