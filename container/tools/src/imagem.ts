/**
 * imagem gerar "<descrição>" [--ref <arquivo>]… --saida <imagem.png>
 *   [--fundo transparente|opaco] [--tamanho quadrado|retrato|paisagem]
 * imagem gerar --arquivo <descrição.txt> [--ref …] --saida <imagem.png> …
 *
 * One image drawn by the station's image generator (estilo Mascote), through
 * the gateway: the container has no network. The references (up to 5: the
 * same character in another pose, a logo, a drawing the customer sent) keep
 * the new image faithful to them. With a transparent ground (the default)
 * the image comes cropped to the drawing, ready to place over anything.
 * Every call is paid: make what the piece needs, look at it, then decide.
 *
 * imagem editar "<o que muda>" --foto <imagem> [--ref <arquivo>]… --saida <imagem.png>
 *
 * (2026-11-24) The customer's photo or art with one thing changed and the
 * rest as it is: it comes back whole, in the photo's own shape, never cut
 * out. `--ref`: other pictures the change needs.
 *
 * imagem video "<a cena>" [--movimento "<como se mexe>"] [--formato paisagem|retrato] --saida <apoio.mp4>
 * imagem video "<o que o personagem faz>" --de <a cena do personagem: quadros/personagem-<trecho>.jpg> [--formato retrato|paisagem] --saida <x.mp4>
 *
 * (2026-12-02) `--de`: a drawn character the `imagem` tool made (in its
 * scene, opaque) moving for 4 s with no sound, from its own picture: no
 * scene is drawn. The gateway checks the picture before anything is paid.
 *
 * (2026-11-21) A support clip MADE for a sentence no bank illustrates: the
 * scene drawn and animated for 4 s, with no sound and no writing. The still
 * it starts from lands beside it (`<apoio>.jpg` or `.png`): look at it before using.
 *
 * imagem 3d --frente <foto> [--tras <foto>] [--esquerda <foto>] [--direita <foto>] --nome <nome>
 *
 * (2026-11-23) A real object as a 3D file for the `cena3d` screen, made from
 * photos of the SAME object: the front and at least one more side. It lands
 * where the screen reads it; the answer prints the `kit.modelo('…')` line.
 */

import { existsSync, readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

import {
  IMAGEM_MAX_DESCRICAO,
  IMAGEM_MAX_REFS,
  IMAGEM_VIDEO_MAX_DESCRICAO,
  IMAGEM_VIDEO_MAX_MOVIMENTO,
  OBJETO3D_NOME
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
  'imagem gerar "<descrição>" [--ref <arquivo>]… --saida <imagem.png> [--fundo transparente|opaco] [--tamanho quadrado|retrato|paisagem] [--nova]',
  'imagem gerar --arquivo <descrição.txt> [--ref <arquivo>]… --saida <imagem.png> [--fundo …] [--tamanho …]',
  'imagem editar "<o que muda na foto>" --foto <imagem> [--ref <arquivo>]… --saida <imagem.png>',
  'imagem video "<a cena>" [--movimento "<como ela se mexe>"] [--formato paisagem|retrato] --saida <apoio.mp4> [--nova]',
  'imagem video "<em inglês: o que o personagem faz>" --de <a cena do personagem: quadros/personagem-<trecho>.jpg> [--formato retrato|paisagem] --saida <x.mp4>',
  'imagem 3d --frente <foto> [--tras <foto>] [--esquerda <foto>] [--direita <foto>] --nome <nome>'
].join('\n     ')

const FUNDOS = ['transparente', 'opaco'] as const
const TAMANHOS = ['quadrado', 'retrato', 'paisagem'] as const
const FORMATOS = ['paisagem', 'retrato'] as const
const LADOS = ['frente', 'tras', 'esquerda', 'direita'] as const

export function parseImagemArgs(argv: string[], env: Env, cwd = process.cwd()) {
  let parsed: {
    values: {
      ref?: string[]
      foto?: string
      saida?: string
      arquivo?: string
      fundo?: string
      tamanho?: string
      movimento?: string
      formato?: string
      frente?: string
      tras?: string
      esquerda?: string
      direita?: string
      nome?: string
      nova?: boolean
      de?: string
    }
    positionals: string[]
  }

  try {
    parsed = parseArgs({
      args: argv,
      options: {
        ref: { type: 'string', multiple: true },
        foto: { type: 'string' },
        saida: { type: 'string' },
        arquivo: { type: 'string' },
        fundo: { type: 'string' },
        tamanho: { type: 'string' },
        movimento: { type: 'string' },
        formato: { type: 'string' },
        frente: { type: 'string' },
        tras: { type: 'string' },
        esquerda: { type: 'string' },
        direita: { type: 'string' },
        nome: { type: 'string' },
        // (2026-11-29) generate although the acervo has a close one
        nova: { type: 'boolean' },
        // (2026-12-02) a drawn character moving, from its own picture
        de: { type: 'string' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed
  const [acao, ...words] = positionals

  if (acao === '3d') {
    if (
      words.length ||
      values.ref?.length ||
      values.fundo ||
      values.tamanho ||
      values.arquivo ||
      values.movimento ||
      values.formato ||
      values.saida ||
      values.de !== undefined
    )
      throw new UsageError(
        'imagem 3d leva só as fotos (--frente, --tras, --esquerda, --direita) e --nome'
      )

    if (!values.frente)
      throw new UsageError('passe --frente <foto>: a foto da frente do objeto')

    const fotos: Partial<Record<(typeof LADOS)[number], string>> = {}

    for (const lado of LADOS) {
      const foto = values[lado]

      if (!foto) continue

      requireExtension(foto, ['.png', '.jpg', '.jpeg', '.webp'])

      const rel = toWorkPath(foto, env, cwd)

      if (!existsSync(absoluteWorkPath(rel, env)))
        throw new UsageError(`a foto não existe: ${foto}`)

      fotos[lado] = rel
    }

    if (Object.keys(fotos).length < 2)
      throw new UsageError(
        'uma foto só não basta: passe a frente e pelo menos mais um lado (--tras, --esquerda, --direita), fotos do MESMO objeto'
      )

    const nome = values.nome?.trim() ?? ''

    if (!OBJETO3D_NOME.test(nome))
      throw new UsageError(
        'passe --nome <nome>: letras minúsculas, números e hífen (carro, cafeteira-vermelha)'
      )

    return {
      acao: '3d' as const,
      frente: fotos.frente!,
      ...(fotos.tras ? { tras: fotos.tras } : {}),
      ...(fotos.esquerda ? { esquerda: fotos.esquerda } : {}),
      ...(fotos.direita ? { direita: fotos.direita } : {}),
      nome
    }
  }

  if (acao === 'video') {
    const cena = words.join(' ').trim()

    if (!cena) throw new UsageError('descreva a cena: o que aparece nela')

    if ([...cena].length > IMAGEM_VIDEO_MAX_DESCRICAO) {
      throw new UsageError(
        `a cena tem ${[...cena].length} caracteres (máximo ${IMAGEM_VIDEO_MAX_DESCRICAO})`
      )
    }

    if (values.ref?.length || values.fundo || values.tamanho || values.arquivo)
      throw new UsageError(
        'imagem video leva só a cena, --movimento, --formato e --saida'
      )

    const movimento = values.movimento?.trim()

    if (movimento && [...movimento].length > IMAGEM_VIDEO_MAX_MOVIMENTO) {
      throw new UsageError(
        `o movimento tem ${[...movimento].length} caracteres (máximo ${IMAGEM_VIDEO_MAX_MOVIMENTO})`
      )
    }

    const formato = values.formato ?? (values.de ? 'retrato' : 'paisagem')

    if (!(FORMATOS as readonly string[]).includes(formato))
      throw new UsageError('--formato é paisagem ou retrato')

    if (!values.saida) throw new UsageError('passe --saida <apoio.mp4>')

    requireExtension(values.saida, ['.mp4'])

    let de: { de?: string } = {}

    if (values.de !== undefined) {
      if (values.nova)
        throw new UsageError(
          '--nova não vale com --de: o personagem é da conta, nada vem do acervo'
        )

      requireExtension(values.de, ['.png', '.jpg', '.jpeg', '.webp'])

      const rel = toWorkPath(values.de, env, cwd)

      if (!existsSync(absoluteWorkPath(rel, env)))
        throw new UsageError(`a imagem não existe: ${values.de}`)

      de = { de: rel }
    }

    return {
      acao: 'video' as const,
      descricao: cena,
      ...(movimento ? { movimento } : {}),
      formato: formato as (typeof FORMATOS)[number],
      saida: toWorkPath(values.saida, env, cwd),
      ...(values.nova ? { nova: true } : {}),
      ...de
    }
  }

  const editing = acao === 'editar'

  if (acao !== 'gerar' && !editing)
    throw new UsageError(
      'use imagem gerar …, imagem editar …, imagem video … ou imagem 3d …'
    )

  if (editing && (values.fundo || values.tamanho))
    throw new UsageError(
      'imagem editar não leva --fundo nem --tamanho: a foto volta inteira, no formato dela'
    )

  if (editing && !values.foto)
    throw new UsageError('passe --foto <imagem>: a foto que vai ser editada')

  if (!editing && values.foto) throw new UsageError('--foto é do imagem editar')

  if (values.movimento || values.formato || values.de !== undefined)
    throw new UsageError('--movimento, --formato e --de são do imagem video')

  if (
    values.frente ||
    values.tras ||
    values.esquerda ||
    values.direita ||
    values.nome
  )
    throw new UsageError('as fotos dos lados e --nome são do imagem 3d')

  let descricao = words.join(' ').trim()

  if (values.arquivo) {
    if (descricao)
      throw new UsageError('passe a descrição OU --arquivo, não os dois')

    requireExtension(values.arquivo, ['.txt', '.md'])

    const file = absoluteWorkPath(toWorkPath(values.arquivo, env, cwd), env)

    if (!existsSync(file))
      throw new UsageError(`o arquivo não existe: ${values.arquivo}`)

    descricao = readFileSync(file, 'utf8').trim()
  }

  if (!descricao)
    throw new UsageError(
      editing ? 'diga o que muda na foto' : 'descreva a imagem'
    )

  if ([...descricao].length > IMAGEM_MAX_DESCRICAO) {
    throw new UsageError(
      `a descrição tem ${[...descricao].length} caracteres (máximo ${IMAGEM_MAX_DESCRICAO})`
    )
  }

  if (!values.saida) throw new UsageError('passe --saida <imagem.png>')

  requireExtension(values.saida, ['.png'])

  const fundo = values.fundo ?? 'transparente'
  const tamanho = values.tamanho ?? 'quadrado'

  if (!(FUNDOS as readonly string[]).includes(fundo))
    throw new UsageError('--fundo é transparente ou opaco')

  if (!(TAMANHOS as readonly string[]).includes(tamanho))
    throw new UsageError('--tamanho é quadrado, retrato ou paisagem')

  const refs = values.ref ?? []

  if (refs.length + (editing ? 1 : 0) > IMAGEM_MAX_REFS)
    throw new UsageError(
      editing
        ? `no máximo ${IMAGEM_MAX_REFS - 1} --ref além da foto`
        : `no máximo ${IMAGEM_MAX_REFS} --ref`
    )

  const refPaths = refs.map(ref => {
    requireExtension(ref, ['.png', '.jpg', '.jpeg', '.webp'])

    const rel = toWorkPath(ref, env, cwd)

    if (!existsSync(absoluteWorkPath(rel, env)))
      throw new UsageError(`a referência não existe: ${ref}`)

    return rel
  })

  if (editing) {
    requireExtension(values.foto!, ['.png', '.jpg', '.jpeg', '.webp'])

    const foto = toWorkPath(values.foto!, env, cwd)

    if (!existsSync(absoluteWorkPath(foto, env)))
      throw new UsageError(`a foto não existe: ${values.foto}`)

    return {
      acao: 'editar' as const,
      descricao,
      foto,
      refs: refPaths,
      saida: toWorkPath(values.saida, env, cwd)
    }
  }

  return {
    acao: 'gerar' as const,
    descricao,
    refs: refPaths,
    saida: toWorkPath(values.saida, env, cwd),
    fundo: fundo as (typeof FUNDOS)[number],
    tamanho: tamanho as (typeof TAMANHOS)[number],
    ...(values.nova ? { nova: true } : {})
  }
}

if (import.meta.main) {
  await run('imagem', USAGE, async (argv, env) => {
    const body = parseImagemArgs(argv, env)
    const print = progressPrinter('imagem')
    // the heartbeat lines carry nothing to say: only the ones with a detail print
    const result = await callTool('imagem', body, env, line => {
      if (line.detalhe) print(line)
    })

    console.log(absoluteWorkPath(result.saida, env))

    if ('modelo' in result) {
      const mb = (result.bytes / 1024 / 1024).toFixed(1).replace('.', ',')

      console.error(
        `imagem: objeto em 3D de ${result.fotos} fotos, ${mb} MB${result.doCache ? ' (já tinha sido criado com estas fotos: nada foi cobrado)' : ` · ${result.feitos}º objeto criado no pedido`}. Na cena: kit.modelo('${result.modelo}'). O arquivo entra no projeto quando você registra a tela (projeto tela nova cena3d, depois de escrever a cena). Confira o objeto de todos os lados, ao lado das fotos (referencias/objeto.md, "Conferir o objeto"): um lado inventado ou errado = gere de novo com outra foto desse lado`
      )

      return
    }

    if ('quadro' in result) {
      console.error(
        `imagem: vídeo de ${result.segundos} s, ${result.largura}×${result.altura}, sem som · ${result.feitos}º vídeo gerado do pedido · a imagem de onde ele parte: ${absoluteWorkPath(result.quadro, env)} (olhe antes de usar: é o que a frase diz? tem algo escrito ou errado nela? Então gere de novo com a cena descrita de outro jeito)`
      )

      return
    }

    if (body.acao === 'editar') {
      console.error(
        `imagem: a foto editada, ${result.largura}×${result.altura}, inteira · ${result.feitas}ª imagem do pedido · abra ao lado da original: mudou o que foi pedido? O resto ficou igual (rosto, letras, objetos, fundo)? Se não, edite de novo a foto ORIGINAL dizendo só a mudança, com outras palavras`
      )

      return
    }

    if (body.acao !== 'gerar') return

    console.error(
      `imagem: ${result.largura}×${result.altura} · ${result.refs} referência(s) · ${result.feitas}ª imagem do pedido`
    )

    if (body.fundo === 'transparente' && !result.transparente) {
      console.error(
        'imagem: o fundo NÃO veio transparente: gere de novo (a descrição já pede fundo transparente; não mude o resto)'
      )
    }
  })
}
