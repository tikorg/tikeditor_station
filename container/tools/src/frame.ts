/**
 * frame [--peca <id>] (--segundos 1,5,9 | --folha | --bloco <id> [--tira])
 * frame --peca <slides> [--slide <id>] [--previa youtube]
 * frame --peca <gif> (--laco | --figurinha)
 *
 * Stills of a piece of the order's project, drawn from its data and
 * written in /work/quadros, to look at. Nothing is rendered inside an
 * order: there is no other kind of still. --peca may be left out when the
 * project has one piece. --folha = one still of each block at rest;
 * --bloco <id> = that block, a trecho too (--tira: five stills across its entrance; across a trecho). The
 * station says what the stills measured.
 */

import { parseArgs } from 'node:util'

import { callTool, type Env, run, splitList, UsageError } from './lib.ts'

export const USAGE = `frame --peca <id> …
  um VÍDEO:    frame --peca <id> (--folha | --segundos 1,5,9 | --bloco <id> [--tira] | --movimento 3-6 | --movimento tudo)
               --folha = um quadro de cada bloco em repouso; --segundos = esses segundos do vídeo; --bloco = esse cartão, imagem ou zoom (--tira: 5 quadros da entrada)
               --movimento tudo = MEDIR o filme inteiro (números, sem imagem): onde fica parado; o conferir de um filme de lançamento exige
               --movimento 3-6 = VER O MOVIMENTO desse trecho (até 6 s): uma tira de 6 quadros por segundo, cada um com quanto do quadro mudou desde o anterior, e os pedaços parados ditos
  um GIF:      frame --peca <id> (--laco | --figurinha)
               --laco = a volta inteira medida (a emenda do último quadro com o primeiro, o desenho na borda, quadro vazio) e uma folha para olhar; --figurinha = cabe em 500.000 bytes? (o mesmo teste do arquivo que o cliente baixa)
  uma IMAGEM:  frame --peca <id> [--slide <id>] [--previa youtube]
               um quadro por slide, medido (a caixa de cada elemento em % do slide, texto coberto ou cortado, faixa vazia); --previa youtube = a capa pequena no fundo do YouTube
  um ARQUIVO:  frame --midia <id> (--de <s> --ate <s> | --fora)
               o que o arquivo mostra entre esses segundos DELE (não os do vídeo), ou em cada pedaço dele que ficou fora do vídeo (--fora), numa folha com o segundo escrito em cada quadro
  TODOS:       frame --fora
               um quadro de cada pedaço sem fala que ficou fora do vídeo, de todos os arquivos, numa folha (cada quadro diz o arquivo e o segundo)`

const MAX_STILLS = 40

export function parseFrameArgs(argv: string[]) {
  let values: {
    segundos?: string
    folha?: boolean
    peca?: string
    bloco?: string
    tira?: boolean
    movimento?: string
    slide?: string
    previa?: string
    laco?: boolean
    figurinha?: boolean
    midia?: string
    de?: string
    ate?: string
    fora?: boolean
  }

  try {
    values = parseArgs({
      args: argv,
      options: {
        segundos: { type: 'string' },
        folha: { type: 'boolean' },
        peca: { type: 'string' },
        bloco: { type: 'string' },
        tira: { type: 'boolean' },
        movimento: { type: 'string' },
        slide: { type: 'string' },
        previa: { type: 'string' },
        laco: { type: 'boolean' },
        figurinha: { type: 'boolean' },
        midia: { type: 'string' },
        de: { type: 'string' },
        ate: { type: 'string' },
        fora: { type: 'boolean' }
      },
      strict: true,
      allowPositionals: false
    }).values
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  // (2026-11-20) a FILE of the project: a stretch of it, or what of it is out of the video
  if (
    values.midia !== undefined ||
    values.de !== undefined ||
    values.ate !== undefined ||
    values.fora
  ) {
    // (2026-11-21) --fora alone: every file's stretches out of the video, on one sheet
    if (
      !values.midia &&
      values.fora &&
      values.de === undefined &&
      values.ate === undefined
    ) {
      const outros = [
        'peca',
        'segundos',
        'folha',
        'bloco',
        'tira',
        'slide',
        'previa',
        'laco',
        'figurinha'
      ].filter(k => (values as Record<string, unknown>)[k] !== undefined)

      if (outros.length)
        throw new UsageError(
          `--fora olha os arquivos, não uma peça: sem --${outros.join(', --')}`
        )

      return { segundos: null, folha: false, fora: true }
    }

    if (!values.midia) throw new UsageError('diga o arquivo: --midia <id>')

    const outros = [
      'peca',
      'segundos',
      'folha',
      'bloco',
      'tira',
      'slide',
      'previa',
      'laco',
      'figurinha'
    ].filter(k => (values as Record<string, unknown>)[k] !== undefined)

    if (outros.length)
      throw new UsageError(
        `--midia olha um arquivo, não uma peça: sem --${outros.join(', --')}`
      )

    if (values.fora) {
      if (values.de !== undefined || values.ate !== undefined)
        throw new UsageError('use --fora ou --de/--ate (um dos dois)')

      return { segundos: null, folha: false, midia: values.midia, fora: true }
    }

    const segundo = (nome: string, valor: string | undefined) => {
      const n = Number(String(valor ?? '').replace(',', '.'))

      if (valor === undefined || !Number.isFinite(n) || n < 0)
        throw new UsageError(
          `--${nome} <segundo do arquivo>: frame --midia ${values.midia} --de <s> --ate <s> (ou --fora)`
        )

      return n
    }
    const de = segundo('de', values.de)
    const ate = segundo('ate', values.ate)

    if (ate <= de) throw new UsageError('--ate vem depois de --de')

    return { segundos: null, folha: false, midia: values.midia, de, ate }
  }

  const folha = values.folha === true

  if (values.tira && !values.bloco)
    throw new UsageError('--tira é de um bloco: --bloco <id> --tira')

  // a piece that repeats: the whole loop, nothing else to say
  if (values.laco || values.figurinha) {
    if (values.laco && values.figurinha)
      throw new UsageError('use --laco ou --figurinha (um de cada vez)')

    if (
      folha ||
      values.segundos !== undefined ||
      values.bloco !== undefined ||
      values.slide !== undefined ||
      values.previa !== undefined
    )
      throw new UsageError(
        '--laco e --figurinha olham a peça inteira: sem --folha, --segundos, --bloco, --slide nem --previa'
      )

    return {
      segundos: null,
      folha: false,
      ...(values.peca !== undefined ? { peca: values.peca } : {}),
      ...(values.laco ? { laco: true } : { figurinha: true })
    }
  }

  // an image piece: nothing else to say (the station refuses these on a video)
  if (values.slide !== undefined || values.previa !== undefined) {
    if (folha || values.segundos !== undefined || values.bloco !== undefined)
      throw new UsageError(
        '--slide e --previa são de uma peça de imagem: sem --folha, --segundos nem --bloco'
      )

    if (values.previa !== undefined && values.previa !== 'youtube')
      throw new UsageError('--previa: só youtube')

    return {
      segundos: null,
      folha: false,
      ...(values.peca !== undefined ? { peca: values.peca } : {}),
      ...(values.slide !== undefined ? { slide: values.slide } : {}),
      ...(values.previa !== undefined ? { previa: 'youtube' as const } : {})
    }
  }

  if (values.bloco !== undefined) {
    if (folha || values.segundos !== undefined)
      throw new UsageError(
        '--bloco já diz o que olhar: sem --segundos nem --folha'
      )
  } else if (folha && values.segundos !== undefined) {
    throw new UsageError('use --segundos ou --folha (um dos dois)')
  }
  // (neither: an image piece needs nothing more; a video is told what to ask by the station)

  let segundos: number[] | null = null

  // (2026-11-23) `--movimento 3-6`: a stretch of the video as a strip, 6 stills a second, to SEE what moves
  if (values.movimento !== undefined) {
    if (folha || values.segundos !== undefined || values.bloco !== undefined)
      throw new UsageError(
        '--movimento já diz o que olhar: sem --folha, --segundos nem --bloco'
      )

    // `--movimento tudo`: the whole film measured (numbers only), what `projeto conferir` asks of a launch film
    if (String(values.movimento).trim() === 'tudo')
      return {
        segundos: null,
        folha: false,
        ...(values.peca !== undefined ? { peca: values.peca } : {}),
        movimento: { tudo: true as const }
      }

    const m = /^\s*(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)\s*$/.exec(
      String(values.movimento)
    )
    const de = m ? Number(m[1]!.replace(',', '.')) : NaN
    const ate = m ? Number(m[2]!.replace(',', '.')) : NaN

    if (!m || !(ate > de))
      throw new UsageError(
        '--movimento <de>-<até>: o trecho do vídeo em segundos (ex.: --movimento 3-6); até 6 s por vez'
      )

    if (ate - de > 6.001)
      throw new UsageError(
        `--movimento ${values.movimento}: até 6 s por vez (a tira tem 6 quadros por segundo); olhe em pedaços`
      )

    return {
      segundos: null,
      folha: false,
      ...(values.peca !== undefined ? { peca: values.peca } : {}),
      movimento: { de, ate }
    }
  }

  if (values.segundos !== undefined) {
    const list = splitList(values.segundos)

    segundos = list.map(value => {
      const n = Number(value.replace(',', '.'))

      if (!Number.isFinite(n) || n < 0) {
        throw new UsageError(`segundo inválido: ${value}`)
      }

      return n
    })

    if (!segundos.length) throw new UsageError('--segundos está vazio')

    if (segundos.length > MAX_STILLS) {
      throw new UsageError(`no máximo ${MAX_STILLS} quadros por vez`)
    }
  }

  return {
    segundos,
    folha,
    ...(values.peca !== undefined ? { peca: values.peca } : {}),
    ...(values.bloco !== undefined
      ? { bloco: values.bloco, tira: values.tira === true }
      : {})
  }
}

if (import.meta.main) {
  await run('frame', USAGE, async (argv: string[], env: Env) => {
    const result = await callTool('frame', parseFrameArgs(argv), env)

    for (const file of result.arquivos) console.log(file)

    for (const nota of result.notas ?? []) console.log(nota)
  })
}
