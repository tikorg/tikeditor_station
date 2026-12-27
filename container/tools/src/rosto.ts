/**
 * rosto --audio <mídia de voz> [--ouvindo <fala de um papel>] [--trecho <id>] [--peca <id>] [--foto <n>]
 * rosto --de <anexo> --inicio <s> --fim <s> [--trecho] [--peca <id>] [--foto <n>]
 * rosto --audio <mídia de voz> --imagem <a pose do personagem (o id da mídia, ex.: base, ou o arquivo)> [--gesto "<o que ele faz>"] --trecho <id> [--peca <id>]
 *
 * The job's face speaking one sentence, through the station gateway, as a
 * video MEDIA of the project (`midias/rosto-….mp4`). The photo is the one
 * chosen for the job; `--foto <n>` (2026-11-17, a clone with several
 * photos: `clone/foto-<n>.…`) speaks from photo n, and from then on the
 * job's photo is that one (the gateway keeps it). What it says is either
 * a sentence the `voz` command made for this job (`--audio voz-3`), or a
 * stretch of an audio or video the customer attached (`--de`, the
 * dublagem: the gateway cuts it itself).
 * `--trecho <id>` (with --audio): the trecho that plays that sentence now
 * plays the clip, every word on the same second of the piece.
 * `--trecho` (with --de): the clip goes to the end of the video piece.
 * `--visual <arquivo>` (2026-12-20): speaks from a look of the clone made
 * with `imagem editar --visual` (other clothes, glasses, another place).
 * Only this sentence: each one says its look.
 * If it fails, the sentence stays as sound under a card or an image:
 * never a still photo "talking".
 * `--qualidade padrao|fiel` (2026-12-27): the level of the clone's face (Fiel:
 * closer to the person, dearer, only of a photo taken from their video). From
 * this call on it is the order's.
 * `--ouvindo <voz-N>` (2026-11-18, with --audio): the clone on camera
 * LISTENING to a role's sentence (`voz --quem`) and then saying his own;
 * with `--trecho <the answer's>`, the role's trecho right before it and the
 * answer's become one trecho of the clip.
 */

import { existsSync } from 'node:fs'
import { parseArgs } from 'node:util'

import type { RostoRequest } from '../../../src/gateway/protocol.ts'

import {
  absoluteWorkPath,
  callTool,
  type Env,
  progressPrinter,
  run,
  toWorkPath,
  UsageError
} from './lib.ts'

export const USAGE =
  'rosto --audio <mídia de voz> [--ouvindo <frase de outro papel, que o clone escuta antes>] [--trecho <id do trecho>] | rosto --de <anexo> --inicio <s> --fim <s> [--trecho] | rosto --audio <mídia de voz> --imagem <a pose do personagem> [--gesto "<em inglês: o que ele faz enquanto fala>"] --trecho <id>   ·   [--peca <id>] [--foto <número da foto do clone> | --visual <outro visual do clone, feito com imagem editar --visual>] [--qualidade padrao|fiel]'

const seconds = (name: string, value: string | undefined) => {
  const number = Number(String(value ?? '').replace(',', '.'))

  if (value === undefined || !value.trim() || !Number.isFinite(number)) {
    throw new UsageError(`--${name} é um número de segundos (ex.: 3.2)`)
  }

  return number
}

export function parseRostoArgs(
  argv: string[],
  env: Env,
  cwd = process.cwd()
): RostoRequest {
  if (argv.some(arg => arg === '--saida' || arg.startsWith('--saida='))) {
    throw new UsageError(
      'o rosto não leva mais --saida: ele devolve a mídia de vídeo já no projeto'
    )
  }

  // --trecho takes the trecho's id with --audio and nothing with --de
  const dublagem = argv.some(arg => arg === '--de' || arg.startsWith('--de='))
  let values: {
    audio?: string
    de?: string
    inicio?: string
    fim?: string
    trecho?: string | boolean
    peca?: string
    foto?: string
    qualidade?: string
    ouvindo?: string
    imagem?: string
    gesto?: string
    visual?: string
  }

  try {
    values = parseArgs({
      args: argv,
      options: {
        audio: { type: 'string' },
        de: { type: 'string' },
        inicio: { type: 'string' },
        fim: { type: 'string' },
        trecho: { type: dublagem ? 'boolean' : 'string' },
        peca: { type: 'string' },
        foto: { type: 'string' },
        qualidade: { type: 'string' },
        ouvindo: { type: 'string' },
        imagem: { type: 'string' },
        gesto: { type: 'string' },
        visual: { type: 'string' }
      },
      strict: true,
      allowPositionals: false
    }).values
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  if (Boolean(values.audio) === Boolean(values.de)) {
    throw new UsageError(
      'passe --audio (uma frase feita com voz, ex.: voz-1) ou --de (um áudio ou vídeo que o cliente mandou)'
    )
  }

  if (values.peca !== undefined && values.trecho === undefined)
    throw new UsageError('--peca só vale com --trecho')

  const peca = values.peca ? { peca: values.peca } : {}

  // (2026-11-17) the number of a photo of the clone (`clone/foto-<n>.…`), never a path
  if (values.foto !== undefined && !/^\s*[1-9]\d*\s*$/.test(values.foto))
    throw new UsageError(
      `--foto é o número de uma foto do clone (1, 2, 3…: \`clone/foto-<n>\`), não "${values.foto}"`
    )

  // (2026-12-20) a look of the clone: a picture, never with another one
  if (
    values.visual !== undefined &&
    (values.foto !== undefined || values.imagem !== undefined)
  )
    throw new UsageError(
      '--visual já é uma foto do clone: não vale junto com --foto nem com --imagem'
    )

  // (2026-12-27) the level of the clone's face; from this call on it is the order's
  if (
    values.qualidade !== undefined &&
    values.qualidade !== 'padrao' &&
    values.qualidade !== 'fiel'
  )
    throw new UsageError(
      `--qualidade é padrao ou fiel, não "${values.qualidade}"`
    )

  if (values.qualidade !== undefined && values.imagem !== undefined)
    throw new UsageError(
      '--qualidade é do rosto do clone: não vale com --imagem'
    )

  let foto: {
    foto?: number
    visual?: string
    qualidade?: 'padrao' | 'fiel'
  } = {}

  if (values.foto !== undefined) foto = { foto: Number(values.foto) }

  if (values.visual !== undefined) {
    const visual = toWorkPath(values.visual, env, cwd)

    if (!existsSync(absoluteWorkPath(visual, env)))
      throw new UsageError(`o visual não existe: ${values.visual}`)

    foto = { visual }
  }

  if (values.qualidade !== undefined) foto.qualidade = values.qualidade

  if (values.ouvindo !== undefined && (values.de || !values.ouvindo.trim()))
    throw new UsageError(
      '--ouvindo vale com --audio e leva a frase de outro papel (ex.: rosto --audio voz-3 --ouvindo voz-2 --trecho t3)'
    )

  // (2026-12-02) a drawn character speaking: only with --audio, alone
  if (values.gesto !== undefined && values.imagem === undefined)
    throw new UsageError(
      '--gesto vale com --imagem: o que o personagem desenhado faz enquanto fala'
    )

  if (
    values.imagem !== undefined &&
    (values.de || values.ouvindo !== undefined || values.foto !== undefined)
  )
    throw new UsageError(
      '--imagem vale só com --audio (sem --de, --ouvindo nem --foto): rosto --audio voz-1 --imagem <a pose do personagem> --trecho t1'
    )

  let imagem: { imagem?: string; gesto?: string } = {}

  if (values.imagem !== undefined) {
    const arquivo = toWorkPath(values.imagem, env, cwd)
    const existe = existsSync(absoluteWorkPath(arquivo, env))
    // (2026-12-02) a media id of the project, as `--audio voz-1`: the
    // station finds its file (ped_848's first eval round wrote `--imagem confuso`)
    const midia = values.imagem.trim()
    const comoMidia =
      !existe &&
      /^[\w][\w.-]*$/.test(midia) &&
      !/\.(png|jpe?g|webp|gif)$/i.test(midia)

    if (!existe && !comoMidia)
      throw new UsageError(`a imagem não existe: ${values.imagem}`)

    if (values.gesto !== undefined && !values.gesto.trim())
      throw new UsageError('--gesto vazio: diga o gesto, ou tire --gesto')

    imagem = {
      imagem: existe ? arquivo : midia,
      ...(values.gesto?.trim() ? { gesto: values.gesto.trim() } : {})
    }
  }

  if (values.de) {
    const de = toWorkPath(values.de, env, cwd)

    if (!existsSync(absoluteWorkPath(de, env))) {
      throw new UsageError(
        `o arquivo não existe: ${values.de} (veja entrada/ANEXOS.md)`
      )
    }

    return {
      de,
      inicio: seconds('inicio', values.inicio),
      fim: seconds('fim', values.fim),
      ...(values.trecho ? { trecho: true } : {}),
      ...peca,
      ...foto
    }
  }

  if (values.inicio !== undefined || values.fim !== undefined) {
    throw new UsageError('--inicio e --fim só valem com --de')
  }

  const trecho = values.trecho

  if (trecho !== undefined && (typeof trecho !== 'string' || !trecho.trim()))
    throw new UsageError(
      'com --audio, --trecho leva o id do trecho que toca essa frase (projeto ver)'
    )

  return {
    audio: values.audio!.trim(),
    ...(values.ouvindo ? { ouvindo: values.ouvindo.trim() } : {}),
    ...(typeof trecho === 'string' ? { trecho: trecho.trim() } : {}),
    ...imagem,
    ...peca,
    ...foto
  }
}

if (import.meta.main) {
  await run('rosto', USAGE, async (argv, env) => {
    const body = parseRostoArgs(argv, env)
    const result = await callTool('rosto', body, env, progressPrinter('rosto'))
    const cache = result.doCache ? ' · do cache, sem custo' : ''

    console.log(
      `rosto: ${result.midia ?? '(fora do projeto)'} · ${result.arquivo} · ${result.segundos.toFixed(2)} s · frase ${result.frase} de ${result.de}${result.trecho ? ` · trecho ${result.trecho}` : ''}${result.foto ? ` · foto ${result.foto}` : ''}${cache}`
    )

    for (const linha of result.linhas) console.log(linha)
  })
}
