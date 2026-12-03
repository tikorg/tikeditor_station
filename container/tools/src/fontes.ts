/**
 * fontes lista [palavra] · fontes grade <imagem> [--caixa x,y,l,a]
 * · fontes comparar <imagem> --caixa x,y,l,a --texto "<o texto da caixa>"
 *     [--familias "A,B:900,entrada/fonte.ttf"] [--categoria condensada]
 * · fontes usar <família|entrada/arquivo.ttf>… [--pesos 700,900] [--familia "<nome>"] [--peso 900]
 * · fontes conferir
 *
 * The station's font library (container/fonts: catalogo.json + the files)
 * for every style, on this machine (nothing leaves it, like `transcrever`):
 *
 * - `lista` prints the catalog (family, category, weights, looks, use,
 *   the commercial fonts it stands in for), filtered by a word;
 * - `grade` draws a coordinate grid on an image (or on a box of it,
 *   enlarged), so the agent reads exact pixels before cropping or copying;
 * - `comparar` writes the text of a box of the reference in each candidate
 *   family at the same height, ranks them (container/tools/fontes.py says
 *   how) and draws one sheet to look at: the agent picks, never guesses;
 * - `usar` checks a family of the library (or a font file the customer
 *   attached) and prints the exact `projeto` lines that write a text with
 *   it: a font in the order's project is data, nothing is copied;
 * - `conferir` (the image's build) fails when fontconfig misses a family.
 *
 * Every path is inside /work (realpath, like the gateway tools); the
 * drawing half is Pillow (`TIK_PYTHON`), fed one JSON job on stdin.
 */

import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync
} from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { inflateSync } from 'node:zlib'

import {
  absoluteWorkPath,
  type Env,
  run,
  toWorkPath,
  ToolError,
  UsageError,
  workDir
} from './lib.ts'

export const USAGE = [
  'fontes lista [palavra]',
  'fontes grade <imagem> [--caixa x,y,largura,altura]',
  'fontes comparar <imagem> --caixa x,y,largura,altura --texto "<o texto da caixa>" [--familias "A,B:900,entrada/f.ttf"] [--categoria condensada]',
  'fontes usar <família|arquivo de fonte>… [--pesos 700,900] [--familia "<nome>"] [--peso 900]',
  'fontes conferir'
].join('\n     ')

/** The library: container/fonts next to this command (in the image and on a dev machine). */
export const FONTS_DIR = path.resolve(import.meta.dirname, '..', '..', 'fonts')

const PYTHON_SCRIPT = path.resolve(import.meta.dirname, '..', 'fontes.py')
const FONT_EXTENSIONS = ['.ttf', '.otf', '.woff', '.woff2']
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']
const MAX_TEXT = 80
/** Families `comparar` leaves out when no --familias / --categoria is given. */
const NOT_BY_DEFAULT = ['manuscrita', 'mono']
/** The generic families fontconfig must point to these (container/fonts/fontconfig.conf). */
export const GENERICS: Record<string, string> = {
  'sans-serif': 'Inter',
  serif: 'Lora',
  monospace: 'Space Mono'
}

export type FontFile = {
  arquivo: string
  /** CSS font-weight: "900", or "100 900" for a variable font. */
  pesos: string
  estilo: 'normal' | 'italic'
  /** CSS font-stretch range of a wdth axis: "62% 125%". */
  largura?: string
}

export type Family = {
  familia: string
  pasta: string
  categoria: string
  parece: string
  uso: string
  substitui: string[]
  arquivos: FontFile[]
  licenca: string
}

export function readCatalog(dir = FONTS_DIR): Family[] {
  return JSON.parse(readFileSync(path.join(dir, 'catalogo.json'), 'utf8'))
    .familias
}

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export function findFamily(catalog: Family[], name: string) {
  return catalog.find(family => fold(family.familia) === fold(name.trim()))
}

function weightsOf(family: Family) {
  const normal = family.arquivos.filter(file => file.estilo === 'normal')
  const ranges = normal.filter(file => file.pesos.includes(' '))
  const parts = ranges.length
    ? ranges.map(file => file.pesos.replace(' ', '–'))
    : [normal.map(file => file.pesos).join(' ')]

  if (family.arquivos.some(file => file.estilo === 'italic'))
    parts.push('+ itálico')

  const width = family.arquivos.find(file => file.largura)?.largura

  if (width) parts.push(`largura ${width.replace(' ', '–')} (font-stretch)`)

  return parts.join(' ')
}

/** The catalog as the agent reads it, grouped by category; `word` filters any field. */
export function listCatalog(catalog: Family[], word?: string) {
  const wanted = word ? fold(word) : null
  const shown = catalog.filter(
    family =>
      !wanted ||
      fold(
        [
          family.familia,
          family.categoria,
          family.parece,
          family.uso,
          ...family.substitui
        ].join(' ')
      ).includes(wanted)
  )

  if (!shown.length)
    return [
      `fontes: nenhuma família com "${word}". Rode \`fontes lista\` para ver todas.`
    ]

  const lines = [
    `${shown.length} de ${catalog.length} famílias. Para usar uma: fontes usar "<família>". Para achar a mais parecida com uma arte: fontes comparar.`
  ]

  for (const category of [...new Set(shown.map(f => f.categoria))]) {
    lines.push('', category)

    for (const family of shown.filter(f => f.categoria === category)) {
      lines.push(
        `- ${family.familia} · ${weightsOf(family)} · ${family.parece} · uso: ${family.uso} · no lugar de: ${family.substitui.join(', ')}`
      )
    }
  }

  return lines
}

/*
|--------------------------------------------------------------------------
| A font file the customer attached
|--------------------------------------------------------------------------
*/

export type FontFacts = {
  familia: string
  pesos: string
  estilo: 'normal' | 'italic'
  largura?: string
}

type Tables = Map<string, Buffer>

function sfntTables(data: Buffer, start = 0): Tables {
  const tables: Tables = new Map()
  const count = data.readUInt16BE(start + 4)

  for (let i = 0; i < count; i++) {
    const entry = start + 12 + i * 16
    const tag = data.toString('latin1', entry, entry + 4)
    const offset = data.readUInt32BE(entry + 8)
    const length = data.readUInt32BE(entry + 12)

    tables.set(tag, data.subarray(offset, offset + length))
  }

  return tables
}

function woffTables(data: Buffer): Tables {
  const tables: Tables = new Map()
  const count = data.readUInt16BE(12)

  for (let i = 0; i < count; i++) {
    const entry = 44 + i * 20
    const tag = data.toString('latin1', entry, entry + 4)
    const offset = data.readUInt32BE(entry + 4)
    const compressed = data.readUInt32BE(entry + 8)
    const original = data.readUInt32BE(entry + 12)
    const bytes = data.subarray(offset, offset + compressed)

    tables.set(tag, compressed < original ? inflateSync(bytes) : bytes)
  }

  return tables
}

function familyName(name: Buffer) {
  const count = name.readUInt16BE(2)
  const strings = name.readUInt16BE(4)
  const found: Record<number, string> = {}

  for (let i = 0; i < count; i++) {
    const record = 6 + i * 12
    const platform = name.readUInt16BE(record)
    const language = name.readUInt16BE(record + 4)
    const id = name.readUInt16BE(record + 6)
    const length = name.readUInt16BE(record + 8)
    const offset = strings + name.readUInt16BE(record + 10)

    if (id !== 1 && id !== 16) continue

    const raw = name.subarray(offset, offset + length)

    if (platform === 3 && (language === 0x409 || !found[id])) {
      found[id] = Buffer.from(raw).swap16().toString('utf16le')
    } else if (platform === 1 && !found[id]) {
      found[id] = raw.toString('latin1')
    }
  }

  return found[16] || found[1] || null
}

/** Weight words of a file name, for a font whose tables cannot be read (WOFF2). */
function weightFromName(name: string) {
  const words: Array<[RegExp, number]> = [
    [/thin|hairline/i, 100],
    [/extra-?light|ultra-?light/i, 200],
    [/semi-?bold|demi-?bold/i, 600],
    [/extra-?bold|ultra-?bold/i, 800],
    [/black|heavy/i, 900],
    [/light/i, 300],
    [/medium/i, 500],
    [/bold/i, 700]
  ]

  return String(words.find(([pattern]) => pattern.test(name))?.[1] ?? 400)
}

/**
 * The family name, weight(s), style and width range of a font file, from
 * its tables (TTF, OTF, TTC, WOFF); a WOFF2 (brotli + transformed tables)
 * or an unreadable file falls back to its file name. Null when the bytes
 * are not a font at all.
 */
export function readFontFacts(file: string): FontFacts | null {
  const data = readFileSync(file)

  if (data.length < 12) return null

  const signature = data.toString('latin1', 0, 4)
  const stem = path
    .basename(file, path.extname(file))
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim()
  const fromName: FontFacts = {
    familia:
      stem
        .replace(
          /\b(thin|hairline|extra ?light|ultra ?light|light|regular|book|medium|semi ?bold|demi ?bold|bold|extra ?bold|ultra ?bold|black|heavy|italic|oblique|vf|variable)\b/gi,
          ''
        )
        .replace(/\s+/g, ' ')
        .trim() || stem,
    pesos: weightFromName(stem),
    estilo: /italic|oblique/i.test(stem) ? 'italic' : 'normal'
  }
  let tables: Tables

  try {
    if (signature === 'wOF2') return fromName
    if (signature === 'wOFF') tables = woffTables(data)
    else if (signature === 'ttcf')
      tables = sfntTables(data, data.readUInt32BE(12))
    else if (
      signature === 'OTTO' ||
      signature === 'true' ||
      data.readUInt32BE(0) === 0x00010000
    )
      tables = sfntTables(data)
    else return null
  } catch {
    return fromName
  }

  try {
    const name = tables.get('name')
    const os2 = tables.get('OS/2')
    const fvar = tables.get('fvar')
    const facts: FontFacts = {
      familia: (name && familyName(name)) || fromName.familia,
      pesos: os2 ? String(os2.readUInt16BE(4)) : fromName.pesos,
      estilo: os2 && os2.readUInt16BE(62) & 1 ? 'italic' : fromName.estilo
    }

    if (fvar) {
      const axesAt = fvar.readUInt16BE(4)
      const count = fvar.readUInt16BE(8)
      const size = fvar.readUInt16BE(10)

      for (let i = 0; i < count; i++) {
        const axis = axesAt + i * size
        const tag = fvar.toString('latin1', axis, axis + 4)
        const min = Math.round(fvar.readInt32BE(axis + 4) / 65536)
        const max = Math.round(fvar.readInt32BE(axis + 12) / 65536)

        if (tag === 'wght') facts.pesos = `${min} ${max}`
        if (tag === 'wdth') facts.largura = `${min}% ${max}%`
      }
    }

    return facts
  } catch {
    return fromName
  }
}

/*
|--------------------------------------------------------------------------
| usar: a font in the order's project is DATA
|--------------------------------------------------------------------------
|
| 2026-11-11 (CA16): nothing is copied and no code is written. A family of
| the library is named by a slide's text (`--fonte "<família>"`); the
| customer's own file enters the project as a media (`projeto midia por
| <arquivo>`) and a text names it as `midia:<id>`. `usar` checks the family
| or the file and prints the exact lines.
|
*/

type UseItem =
  | { tipo: 'familia'; family: Family; files: FontFile[] }
  | { tipo: 'arquivo'; file: string; facts: FontFacts }

export function parseUsarArgs(argv: string[], env: Env, catalog: Family[]) {
  let parsed

  try {
    parsed = parseArgs({
      args: argv,
      options: {
        pesos: { type: 'string' },
        familia: { type: 'string' },
        peso: { type: 'string' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed

  if (!positionals.length)
    throw new UsageError('diga a família (ou o arquivo de fonte) que vai usar')

  const pesos = values.pesos
    ? values.pesos.split(',').map(value => value.trim())
    : null
  const items: UseItem[] = positionals.map(item => {
    if (FONT_EXTENSIONS.some(ext => item.toLowerCase().endsWith(ext))) {
      const relative = toWorkPath(item, env)
      const file = absoluteWorkPath(relative, env)

      if (!existsSync(file) || !statSync(file).isFile())
        throw new UsageError(`o arquivo não existe: ${item}`)

      const facts = readFontFacts(file)

      if (!facts) throw new UsageError(`${item} não é um arquivo de fonte`)

      if (values.familia) facts.familia = values.familia.trim()
      if (values.peso) facts.pesos = values.peso.trim()

      return { tipo: 'arquivo', file, facts }
    }

    const family = findFamily(catalog, item)

    if (!family) {
      throw new UsageError(
        `"${item}" não está na biblioteca. Veja as famílias com \`fontes lista\` (ou \`fontes lista <palavra>\`).`
      )
    }

    const files = pesos
      ? family.arquivos.filter(
          file =>
            file.pesos.includes(' ') ||
            pesos.includes(file.pesos) ||
            file.estilo === 'italic'
        )
      : family.arquivos

    if (!files.length) {
      throw new UsageError(
        `${family.familia} não tem os pesos ${pesos?.join(', ')} (tem: ${weightsOf(family)})`
      )
    }

    return { tipo: 'familia', family, files }
  })

  return items
}

function usar(argv: string[], env: Env) {
  const catalog = readCatalog()
  const items = parseUsarArgs(argv, env, catalog)

  for (const item of items) {
    if (item.tipo === 'arquivo') {
      const rel = path.relative(workDir(env), item.file)

      console.log(
        `${rel}: a fonte "${item.facts.familia}" (pesos ${item.facts.pesos.replace(' ', ' a ')}, ${item.facts.estilo === 'italic' ? 'itálico' : 'normal'}), um arquivo do cliente. Ela entra no projeto como mídia e o texto a chama pelo id:`
      )
      console.log(`  projeto midia por ${JSON.stringify(rel)}`)
      console.log(
        `  projeto elemento por --peca <id> --texto "…" --fonte midia:<o id que a linha de cima responder> --peso ${item.facts.pesos.split(' ').at(-1)}`
      )
      continue
    }

    const pesos = [...new Set(item.files.map(file => file.pesos))]
    const eixo = pesos.find(p => p.includes(' '))
    const exemplo = eixo ? eixo.split(' ').at(-1)! : pesos.at(-1)!

    console.log(
      `${item.family.familia}: da biblioteca (pesos ${eixo ? eixo.replace(' ', ' a ') : pesos.join(', ')}${item.files.some(file => file.estilo === 'italic') ? ', com itálico' : ''}). Nada a copiar: o texto de uma imagem a chama pelo nome:`
    )
    console.log(
      `  projeto elemento por --peca <id> --texto "…" --fonte ${JSON.stringify(item.family.familia)} --peso ${exemplo}`
    )
    console.log(
      `  projeto mudar <elemento> --peca <id> fonte=${JSON.stringify(item.family.familia)} peso=${exemplo}   (um texto que já existe)`
    )
  }

  console.log(
    'Use um peso que a família tem (um que ela não tem sai falso, engrossado pelo navegador). Depois olhe: frame --peca <id>.'
  )
}

/*
|--------------------------------------------------------------------------
| grade and comparar (Pillow)
|--------------------------------------------------------------------------
*/

const BOX = /^\s*-?\d+(\.\d+)?%?\s*(,\s*-?\d+(\.\d+)?%?\s*){3}$/

function python(env: Env) {
  if (env.TIK_PYTHON) return env.TIK_PYTHON

  return existsSync('/opt/venv/bin/python') ? '/opt/venv/bin/python' : 'python3'
}

function nextFree(env: Env, prefix: string) {
  const dir = path.join(workDir(env), 'quadros')

  mkdirSync(dir, { recursive: true })

  const taken = new Set(readdirSync(dir))
  let n = 1

  while (taken.has(`${prefix}-${n}.png`)) n++

  return path.join(dir, `${prefix}-${n}.png`)
}

function imageArg(arg: string | undefined, env: Env) {
  if (!arg) throw new UsageError('diga a imagem (dentro de /work)')

  const lower = arg.toLowerCase()

  if (!IMAGE_EXTENSIONS.some(ext => lower.endsWith(ext))) {
    throw new UsageError(
      `${arg} precisa ser uma imagem (${IMAGE_EXTENSIONS.join(', ')}); de um vídeo, tire um quadro antes`
    )
  }

  const file = absoluteWorkPath(toWorkPath(arg, env), env)

  if (!existsSync(file)) throw new UsageError(`a imagem não existe: ${arg}`)

  return file
}

function outputArg(arg: string | undefined, env: Env, prefix: string) {
  if (!arg) return nextFree(env, prefix)

  if (!arg.toLowerCase().endsWith('.png'))
    throw new UsageError('--saida termina em .png')

  return absoluteWorkPath(toWorkPath(arg, env), env)
}

function runPython(job: Record<string, unknown>, env: Env) {
  const result = spawnSync(python(env), ['-I', PYTHON_SCRIPT], {
    input: JSON.stringify(job),
    encoding: 'utf8',
    timeout: 120_000
  })

  if (result.error)
    throw new ToolError(
      'E_FONTES',
      `o Python não rodou (${result.error.message})`
    )

  if (result.status !== 0) {
    const message =
      result.stderr
        .trim()
        .split('\n')
        .at(-1)
        ?.replace(/^fontes:\s*/, '') || 'falhou sem explicação'

    throw new ToolError('E_FONTES', message)
  }

  return JSON.parse(result.stdout)
}

export function parseCompararArgs(argv: string[], env: Env, catalog: Family[]) {
  let parsed

  try {
    parsed = parseArgs({
      args: argv,
      options: {
        caixa: { type: 'string' },
        texto: { type: 'string' },
        familias: { type: 'string' },
        categoria: { type: 'string' },
        saida: { type: 'string' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed

  if (positionals.length !== 1) throw new UsageError('passe UMA imagem')

  const imagem = imageArg(positionals[0], env)

  if (!values.caixa || !BOX.test(values.caixa)) {
    throw new UsageError(
      '--caixa x,y,largura,altura em pixels da imagem (ou em %), em volta de UMA linha de texto, com uma folga dos lados: use `fontes grade` para ler as coordenadas'
    )
  }

  const texto = (values.texto ?? '').trim()

  if (!texto || texto.includes('\n') || texto.length > MAX_TEXT) {
    throw new UsageError(
      `--texto é o texto daquela linha, exatamente como está na arte (uma linha, até ${MAX_TEXT} letras)`
    )
  }

  const toFile = (file: FontFile) => {
    const [low, high = low] = file.pesos.split(' ').map(Number)
    const width = file.largura?.split(' ').map(part => parseFloat(part))

    return {
      caminho: path.join(FONTS_DIR, file.arquivo),
      pesos: [low, high],
      larguras: width ?? null,
      estilo: file.estilo
    }
  }
  const candidatas: Array<{ familia: string; arquivos: unknown[] }> = []

  if (values.familias) {
    for (const raw of values.familias.split(',').map(part => part.trim())) {
      if (!raw) continue

      if (FONT_EXTENSIONS.some(ext => raw.toLowerCase().endsWith(ext))) {
        const file = absoluteWorkPath(toWorkPath(raw, env), env)
        const facts = existsSync(file) ? readFontFacts(file) : null

        if (!facts)
          throw new UsageError(`${raw} não é um arquivo de fonte em /work`)

        candidatas.push({
          familia: facts.familia,
          arquivos: [
            toFile({
              arquivo: '',
              pesos: facts.pesos,
              estilo: facts.estilo,
              largura: facts.largura
            })
          ].map(item => ({ ...item, caminho: file }))
        })
        continue
      }

      const [name, weight] = raw.split(':').map(part => part.trim())
      const family = findFamily(catalog, name!)

      if (!family) {
        throw new UsageError(
          `"${name}" não está na biblioteca (veja \`fontes lista\`)`
        )
      }

      const files = family.arquivos
        .filter(file => file.estilo === 'normal')
        .map(toFile)
        .flatMap(file => {
          if (!weight) return [file]

          const wanted = Number(weight)
          const [low, high] = file.pesos

          return wanted >= low! && wanted <= high!
            ? [{ ...file, pesos: [wanted, wanted] }]
            : []
        })

      if (!files.length) {
        throw new UsageError(
          `${family.familia} não tem o peso ${weight} (tem: ${weightsOf(family)})`
        )
      }

      candidatas.push({ familia: family.familia, arquivos: files })
    }
  } else {
    const categories = values.categoria
      ? values.categoria.split(',').map(part => fold(part.trim()))
      : null

    for (const family of catalog) {
      const category = fold(family.categoria)

      if (
        categories
          ? !categories.includes(category)
          : NOT_BY_DEFAULT.includes(category)
      )
        continue

      candidatas.push({
        familia: family.familia,
        arquivos: family.arquivos
          .filter(file => file.estilo === 'normal')
          .map(toFile)
      })
    }
  }

  if (!candidatas.length || candidatas.every(c => !c.arquivos.length))
    throw new UsageError('nenhuma família para comparar com esses filtros')

  return {
    acao: 'comparar',
    imagem,
    caixa: values.caixa,
    texto,
    saida: outputArg(values.saida, env, 'fontes'),
    rotulos: path.join(FONTS_DIR, 'Inter.ttf'),
    candidatas
  }
}

export function parseGradeArgs(argv: string[], env: Env) {
  let parsed

  try {
    parsed = parseArgs({
      args: argv,
      options: { caixa: { type: 'string' }, saida: { type: 'string' } },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed

  if (positionals.length !== 1) throw new UsageError('passe UMA imagem')

  if (values.caixa && !BOX.test(values.caixa))
    throw new UsageError('--caixa x,y,largura,altura (pixels ou %)')

  return {
    acao: 'grade',
    imagem: imageArg(positionals[0], env),
    caixa: values.caixa ?? null,
    saida: outputArg(values.saida, env, 'grade'),
    rotulos: path.join(FONTS_DIR, 'Inter.ttf')
  }
}

const decimal = (value: number, digits = 2) =>
  value.toFixed(digits).replace('.', ',')

function show(file: string, env: Env) {
  return path.relative(workDir(env), file).split(path.sep).join('/')
}

/*
|--------------------------------------------------------------------------
| conferir (the image's build)
|--------------------------------------------------------------------------
*/

function conferir() {
  const catalog = readCatalog()
  const listed = spawnSync('fc-list', ['--format', '%{family}\\n'], {
    encoding: 'utf8'
  })

  if (listed.error || listed.status !== 0) {
    throw new ToolError(
      'E_FONTES',
      'fc-list não rodou: o fontconfig está instalado?'
    )
  }

  const names = new Set(
    listed.stdout
      .split('\n')
      .flatMap(line => line.split(','))
      .map(name => name.trim())
  )
  const missing = catalog
    .map(family => family.familia)
    .filter(name => !names.has(name))
  const wrong = Object.entries(GENERICS)
    .map(([generic, wanted]) => {
      const match = spawnSync('fc-match', ['-f', '%{family[0]}', generic], {
        encoding: 'utf8'
      }).stdout.trim()

      return match === wanted
        ? null
        : `${generic} → ${match} (esperado ${wanted})`
    })
    .filter(Boolean)

  if (missing.length || wrong.length) {
    throw new ToolError(
      'E_FONTES',
      [
        missing.length ? `o fontconfig não acha: ${missing.join(', ')}` : '',
        wrong.length ? `famílias genéricas erradas: ${wrong.join('; ')}` : ''
      ]
        .filter(Boolean)
        .join(' · ')
    )
  }

  console.log(
    `fontes: as ${catalog.length} famílias do catálogo estão no sistema; ${Object.entries(
      GENERICS
    )
      .map(([generic, wanted]) => `${generic} → ${wanted}`)
      .join(', ')}`
  )
}

if (import.meta.main) {
  await run('fontes', USAGE, async (argv: string[], env: Env) => {
    const [acao, ...rest] = argv

    if (acao === 'lista') {
      for (const line of listCatalog(
        readCatalog(),
        rest.join(' ').trim() || undefined
      ))
        console.log(line)
      return
    }

    if (acao === 'usar') return usar(rest, env)

    if (acao === 'conferir') return conferir()

    if (acao === 'grade') {
      const job = parseGradeArgs(rest, env)
      const result = runPython(job, env)
      const box = job.caixa
        ? ` na caixa ${result.caixa[0]},${result.caixa[1]} a ${result.caixa[2]},${result.caixa[3]} (aumentada ${decimal(result.zoom, 1)}×)`
        : ''

      console.log(show(result.saida, env))
      console.log(
        `fontes: imagem ${result.tamanho[0]}×${result.tamanho[1]} px; grade a cada ${result.passo} px${box}. Os números são pixels da imagem original. Abra a imagem.`
      )
      return
    }

    if (acao === 'comparar') {
      const result = runPython(parseCompararArgs(rest, env, readCatalog()), env)

      console.log(show(result.saida, env))
      console.log(
        'fontes: as mais parecidas primeiro. letras = largura das letras (1,00 = igual à arte; acima = mais largas); traço = grossura (acima = mais grossa); espaçamento = o letter-spacing que deixaria a linha do mesmo comprimento. Abra a folha e escolha olhando as letras.'
      )

      result.ranking.slice(0, 12).forEach(
        (
          item: {
            familia: string
            peso: number
            largura: number | null
            estilo: string
            razaoLetras: number
            razaoTraco: number
            espacamentoEm: number
          },
          index: number
        ) => {
          console.log(
            `${index + 1}. ${item.familia} ${item.peso}${item.largura !== null ? ` (font-stretch: ${item.largura}%)` : ''} · letras ${decimal(item.razaoLetras)} · traço ${decimal(item.razaoTraco)} · espaçamento ${item.espacamentoEm >= 0 ? '+' : ''}${decimal(item.espacamentoEm, 3)}em`
          )
        }
      )
      return
    }

    throw new UsageError('use lista, grade, comparar, usar ou conferir')
  })
}
