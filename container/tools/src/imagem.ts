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
 * imagem editar "<o que muda>" --foto <imagem> --cenario mesmo|novo-reto|novo-inclinado [--ref <arquivo>]… --saida <imagem.png>
 *
 * (2026-11-24) The customer's photo or art with one thing changed and the
 * rest as it is: it comes back whole, in the photo's own shape, never cut
 * out. `--ref`: other pictures the change needs.
 * (2026-12-20) `--visual`: the photo is the CLONE's own, with other clothes,
 * glasses or another place: the station puts the real face back over the
 * drawing and keeps it, and `rosto --visual <arquivo>` speaks from it.
 * `--nome` ("Blazer azul"), its name in the clone: the look that speaks
 * stays there as one more photo.
 * `--no-rosto`: the change is on the face or the head (glasses, a cap).
 * (2026-12-19) `--cenario`: what happens to the place ({@link CENARIOS}).
 * The agent looks at the photo and says which; what each one means to the
 * generator is written here, word for word, every time: left to the
 * agent's own words, a level office behind someone photographed leaning
 * came back in 1 of 5 rounds even with the rule read.
 *
 * imagem video "<a cena>" [--movimento "<como se mexe>"] [--formato paisagem|retrato] --saida <apoio.mp4>
 * imagem video "<o que o personagem faz>" --de <a cena do personagem: quadros/personagem-<trecho>.jpg> [--formato retrato|paisagem] --saida <x.mp4>
 *
 * (2026-12-02) `--de`: a drawn character the `imagem` tool made (in its
 * scene, opaque) moving for 4 s with no sound, from its own picture: no
 * scene is drawn. The gateway checks the picture before anything is paid.
 *
 * imagem video "<o que acontece do primeiro ao último quadro>" --quadro <img> --quadro <img> … [--segundos <3 a 6>] --saida <x.mp4>
 *
 * (2026-12-20, CONTRATO_PEDIDOS 189) One clip that passes by 2 to 5 pictures
 * in order, with no cut: how something works or is done. The pictures are
 * made first with `imagem gerar|editar` and looked at; the clip is the dear
 * part.
 *
 * (2026-11-21) A support clip MADE for a sentence no bank illustrates: the
 * scene drawn and animated for 4 s, with no sound and no writing. The still
 * it starts from lands beside it (`<apoio>.jpg` or `.png`): look at it before using.
 *
 * imagem gesto acenar|comemorar|"<em inglês: o gesto>" --peca <id> --cartao <id> --personagem "<em inglês: como ele é>" [--asas]
 *
 * (2026-12-22, CONTRATO_PEDIDOS 201) The `personagem` card's drawing doing the
 * gesture for 3 s, made from the drawing itself and back to it: the station
 * checks it and puts it in the card as poses (one every 1/12 s). At most two
 * tries; both wrong = the card stays as it was and the answer says so.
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
  GESTO_MAX_TEXTO,
  IMAGEM_MAX_DESCRICAO,
  IMAGEM_MAX_REFS,
  IMAGEM_PERCURSO_MAX_QUADROS,
  IMAGEM_PERCURSO_MAX_SEGUNDOS,
  IMAGEM_PERCURSO_MIN_QUADROS,
  IMAGEM_PERCURSO_MIN_SEGUNDOS,
  IMAGEM_VIDEO_MAX_DESCRICAO,
  IMAGEM_VIDEO_MAX_MOVIMENTO,
  NOME_DO_VISUAL,
  nomeDoVisual,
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
  'imagem editar "<o que muda na foto>" --foto <imagem> --cenario mesmo|novo-reto|novo-inclinado [--ref <arquivo>]… --saida <imagem.png>',
  'imagem editar "<a roupa, os óculos ou o lugar>" --foto clone/foto-<n>.<ext> --visual --nome "<Blazer azul>" [--no-rosto] --cenario … [--ref <arquivo>]… --saida midias/<nome>.png',
  'imagem video "<a cena>" [--movimento "<como ela se mexe>"] [--formato paisagem|retrato] --saida <apoio.mp4> [--nova]',
  'imagem video "<em inglês: o que acontece do primeiro ao último quadro>" --quadro <img> --quadro <img> … [--segundos <3 a 6>] --saida <x.mp4>',
  'imagem video "<em inglês: o que o personagem faz>" --de <a cena do personagem: quadros/personagem-<trecho>.jpg> [--formato retrato|paisagem] --saida <x.mp4>',
  'imagem video "<em inglês: o que acontece no trecho>" --peca <id> --em <segundo da peça> [--cartao <id>] --saida <x.mp4>',
  'imagem gesto acenar|comemorar|"<em inglês: o gesto>" --peca <id> --cartao <id> --personagem "<em inglês: como ele é>" [--asas]',
  'imagem 3d --frente <foto> [--tras <foto>] [--esquerda <foto>] [--direita <foto>] --nome <nome>'
].join('\n     ')

/** What is told to the generator of the place around who is in the photo, after the agent's words. */
export const CENARIOS = {
  mesmo:
    'The place stays the same place: in the background, the furniture and the light, change nothing beyond what was asked above.',
  'novo-reto':
    'Straighten the person: this part of the change wins over anything above about keeping their pose. Their torso, shoulders and head become vertical, facing the camera, as if they had been photographed standing straight, with the same face, hair, expression and clothes. Someone already straight stays as they are. The place around them is level.',
  'novo-inclinado':
    "The camera of this photo is crooked, so everything placed around the person is crooked with it: shelves, furniture, walls, corners, doors and the table top all lean by the same angle as the person's body, as if the whole picture had been taken with a tilted camera. Nothing around them is level. The person's pose does not change."
} as const

export type Cenario = keyof typeof CENARIOS

const FALTA_O_CENARIO =
  'diga --cenario, o que aparece atrás da pessoa (que ela fique como está não entra aqui): mesmo (o lugar da foto de partida continua lá, mesmo que uma coisa dele seja trocada, posta ou tirada: um brilho, a cor da camisa, um quadro na parede), novo-inclinado (entra outro lugar e o corpo da pessoa está tombado no quadro: o lugar tomba com ela) ou novo-reto (entra outro lugar e a pessoa está reta no quadro, ou fica reta com a mudança)'

const FUNDOS = ['transparente', 'opaco'] as const
const TAMANHOS = ['quadrado', 'retrato', 'paisagem'] as const
const FORMATOS = ['paisagem', 'retrato'] as const
const LADOS = ['frente', 'tras', 'esquerda', 'direita'] as const

export function parseImagemArgs(argv: string[], env: Env, cwd = process.cwd()) {
  let parsed: {
    values: {
      ref?: string[]
      foto?: string
      cenario?: string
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
      visual?: boolean
      'no-rosto'?: boolean
      de?: string
      peca?: string
      em?: string
      cartao?: string
      quadro?: string[]
      segundos?: string
      personagem?: string
      asas?: boolean
    }
    positionals: string[]
  }

  try {
    parsed = parseArgs({
      args: argv,
      options: {
        ref: { type: 'string', multiple: true },
        foto: { type: 'string' },
        cenario: { type: 'string' },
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
        // (2026-12-20) the clone in other clothes, glasses or place
        visual: { type: 'boolean' },
        'no-rosto': { type: 'boolean' },
        // (2026-12-02) a drawn character moving, from its own picture
        de: { type: 'string' },
        // (2026-12-11) a 3D scene's stretch made again from its own frames
        peca: { type: 'string' },
        em: { type: 'string' },
        cartao: { type: 'string' },
        // (2026-12-20) the pictures one clip passes by, in order
        quadro: { type: 'string', multiple: true },
        segundos: { type: 'string' },
        // (2026-12-22, 201) the character's gesture
        personagem: { type: 'string' },
        asas: { type: 'boolean' }
      },
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values, positionals } = parsed
  const [acao, ...words] = positionals

  if (values.visual && acao !== 'editar')
    throw new UsageError('--visual é do imagem editar, com a foto do clone')

  // (193) the look that speaks stays in the clone, under this name
  const nome = values.visual ? nomeDoVisual(values.nome) : null

  if (values.visual && nome === null) throw new UsageError(NOME_DO_VISUAL)

  if (values['no-rosto'] && !values.visual)
    throw new UsageError(
      '--no-rosto só vale com --visual: diz que a troca fica no rosto ou na cabeça (óculos, boné)'
    )

  if (acao !== 'video' && (values.quadro || values.segundos !== undefined))
    throw new UsageError('--quadro e --segundos são do imagem video')

  if (acao !== 'gesto' && (values.personagem !== undefined || values.asas))
    throw new UsageError('--personagem e --asas são do imagem gesto')

  if (acao === 'gesto') {
    const gesto = words.join(' ').trim()
    const personagem = values.personagem?.trim() ?? ''

    if (!gesto || !personagem || !values.peca || !values.cartao)
      throw new UsageError(
        'imagem gesto acenar|comemorar|"<em inglês: o gesto>" --peca <id> --cartao <id> --personagem "<em inglês: como ele é>" [--asas]'
      )

    if (
      values.saida ||
      values.ref?.length ||
      values.de !== undefined ||
      values.em !== undefined ||
      values.movimento ||
      values.formato ||
      values.fundo ||
      values.tamanho
    )
      throw new UsageError(
        'imagem gesto leva só o gesto, --peca, --cartao, --personagem e --asas: as poses entram no cartão sozinhas'
      )

    if (
      [...gesto].length > GESTO_MAX_TEXTO ||
      [...personagem].length > GESTO_MAX_TEXTO
    )
      throw new UsageError(
        `o gesto e o --personagem têm até ${GESTO_MAX_TEXTO} caracteres cada`
      )

    return {
      acao: 'gesto' as const,
      gesto,
      personagem,
      peca: values.peca,
      cartao: values.cartao,
      ...(values.asas ? { asas: true } : {})
    }
  }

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

    // (2026-12-11) one photo is the station's call: it goes once the order
    // looked for the other sides (the station knows; this command does not)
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

    // (2026-12-20) one clip through several pictures, in order
    if (values.quadro) {
      if (
        values.de !== undefined ||
        values.peca !== undefined ||
        values.em !== undefined ||
        values.cartao !== undefined ||
        values.formato ||
        values.movimento ||
        values.nova ||
        values.ref?.length ||
        values.fundo ||
        values.tamanho ||
        values.arquivo ||
        values.foto
      )
        throw new UsageError(
          'imagem video --quadro leva só o que acontece, os --quadro, --segundos e --saida: a forma do vídeo é a dos quadros'
        )

      if ([...cena].length > IMAGEM_VIDEO_MAX_DESCRICAO)
        throw new UsageError(
          `o que acontece tem ${[...cena].length} caracteres (máximo ${IMAGEM_VIDEO_MAX_DESCRICAO})`
        )

      if (
        values.quadro.length < IMAGEM_PERCURSO_MIN_QUADROS ||
        values.quadro.length > IMAGEM_PERCURSO_MAX_QUADROS
      )
        throw new UsageError(
          `passe de ${IMAGEM_PERCURSO_MIN_QUADROS} a ${IMAGEM_PERCURSO_MAX_QUADROS} --quadro, na ordem em que o vídeo passa por eles`
        )

      const segundos =
        values.segundos === undefined
          ? undefined
          : Number(values.segundos.replace(',', '.'))

      if (
        segundos !== undefined &&
        !(
          segundos >= IMAGEM_PERCURSO_MIN_SEGUNDOS &&
          segundos <= IMAGEM_PERCURSO_MAX_SEGUNDOS
        )
      )
        throw new UsageError(
          `--segundos vai de ${IMAGEM_PERCURSO_MIN_SEGUNDOS} a ${IMAGEM_PERCURSO_MAX_SEGUNDOS}`
        )

      if (!values.saida) throw new UsageError('passe --saida <clipe.mp4>')

      requireExtension(values.saida, ['.mp4'])

      const quadros = values.quadro.map(quadro => {
        requireExtension(quadro, ['.png', '.jpg', '.jpeg', '.webp'])

        const rel = toWorkPath(quadro, env, cwd)

        if (!existsSync(absoluteWorkPath(rel, env)))
          throw new UsageError(`o quadro não existe: ${quadro}`)

        return rel
      })

      return {
        acao: 'video' as const,
        descricao: cena,
        quadros,
        ...(segundos === undefined ? {} : { segundos }),
        saida: toWorkPath(values.saida, env, cwd)
      }
    }

    if (values.segundos !== undefined)
      throw new UsageError('--segundos é do imagem video --quadro')

    // (2026-12-11) a 3D scene's stretch: the piece and the second, never a picture
    if (values.peca !== undefined) {
      if (
        values.de !== undefined ||
        values.formato ||
        values.movimento ||
        values.nova ||
        values.ref?.length ||
        values.fundo ||
        values.tamanho ||
        values.arquivo
      )
        throw new UsageError(
          'imagem video --peca leva só o que acontece, --em, --cartao e --saida: os quadros e o formato são os da peça'
        )

      if ([...cena].length > IMAGEM_VIDEO_MAX_DESCRICAO)
        throw new UsageError(
          `o que acontece tem ${[...cena].length} caracteres (máximo ${IMAGEM_VIDEO_MAX_DESCRICAO})`
        )

      const em = Number(values.em)

      if (values.em === undefined || !Number.isFinite(em) || em < 0)
        throw new UsageError(
          'passe --em <segundo da peça em que o trecho começa>'
        )

      if (!values.saida) throw new UsageError('passe --saida <clipe.mp4>')

      requireExtension(values.saida, ['.mp4'])

      return {
        acao: 'video' as const,
        descricao: cena,
        peca: values.peca,
        em,
        ...(values.cartao ? { cartao: values.cartao } : {}),
        saida: toWorkPath(values.saida, env, cwd)
      }
    }

    if (values.em !== undefined || values.cartao !== undefined)
      throw new UsageError('--em e --cartao são do imagem video --peca')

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

  if (!editing && (values.foto || values.cenario !== undefined))
    throw new UsageError('--foto e --cenario são do imagem editar')

  if (editing && !Object.hasOwn(CENARIOS, values.cenario ?? ''))
    throw new UsageError(FALTA_O_CENARIO)

  if (
    values.movimento ||
    values.formato ||
    values.de !== undefined ||
    values.peca !== undefined ||
    values.em !== undefined ||
    values.cartao !== undefined
  )
    throw new UsageError(
      '--movimento, --formato, --de, --peca, --em e --cartao são do imagem video'
    )

  if (
    values.frente ||
    values.tras ||
    values.esquerda ||
    values.direita ||
    // (193) a look of the clone has a name too
    (values.nome && !values.visual)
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

  const depois = editing ? `\n\n${CENARIOS[values.cenario as Cenario]}` : ''
  const maximo = IMAGEM_MAX_DESCRICAO - depois.length

  if ([...descricao].length > maximo) {
    throw new UsageError(
      `a descrição tem ${[...descricao].length} caracteres (máximo ${maximo})`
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
      descricao: `${descricao}${depois}`,
      foto,
      refs: refPaths,
      saida: toWorkPath(values.saida, env, cwd),
      ...(values.visual ? { visual: true, nome: nome! } : {}),
      ...(values['no-rosto'] ? { noRosto: true } : {})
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

    // (201) the gesture is in the card: no file to name
    if ('acao' in result && result.acao === 'gesto') {
      console.log(`cartão ${result.cartao}: ${result.poses} poses do gesto`)
      console.error(
        `imagem: o gesto ${result.tentativas > 1 ? `na ${result.tentativas}ª tentativa` : result.tentativas ? 'na 1ª tentativa' : 'do cache'} · ${result.feitos}º vídeo gerado do pedido`
      )

      for (const nota of result.notas) console.error(`imagem: ${nota}`)

      return
    }

    console.log(absoluteWorkPath(result.saida, env))

    if ('modelo' in result) {
      const mb = (result.bytes / 1024 / 1024).toFixed(1).replace('.', ',')

      // (2026-12-11) one photo: the sides it does not show are guessed, and
      // another generation with the same photo guesses them again
      const umaFoto = result.fotos === 1

      console.error(
        `imagem: objeto em 3D de ${umaFoto ? '1 foto' : `${result.fotos} fotos`}, ${mb} MB${result.doCache ? ' (já tinha sido criado com estas fotos: nada foi cobrado)' : ` · ${result.feitos}º objeto criado no pedido`}. Na cena: kit.modelo('${result.modelo}'). O arquivo entra no projeto quando você registra a tela (projeto tela nova cena3d, depois de escrever a cena). Confira o objeto de todos os lados, ao lado das fotos (referencias/objeto.md, "Conferir o objeto"): ${umaFoto ? 'os lados que a foto não mostra saíram adivinhados (diga isso na resposta); gerar de novo com a mesma foto adivinha de novo' : 'um lado inventado ou errado = gere de novo com outra foto desse lado'}`
      )

      return
    }

    // (the light preview is asked by `luz previas`, never by this command)
    if ('acao' in result && result.acao === 'luz') return

    if ('clipe' in result && result.clipe) {
      console.error(
        `imagem: clipe de ${result.segundos} s, ${result.largura}×${result.altura}, sem som · o quadro da cena de onde ele parte: ${absoluteWorkPath(result.quadro, env)}`
      )

      for (const nota of result.clipe.notas) console.error(`imagem: ${nota}`)

      return
    }

    if ('percurso' in result && result.percurso) {
      const { percurso } = result

      console.error(
        `imagem: vídeo de ${result.segundos} s que passa por ${percurso.quadros} quadros, ${result.largura}×${result.altura}, sem som${percurso.doCache ? ' · já tinha sido feito com estes quadros: nada foi cobrado' : ` · ${result.feitos}º do pedido`} · olhe com frame no meio de cada passagem antes de pôr na peça: algo entortou, saiu do lugar ou apareceu do nada? Então mude o que acontece ou refaça o quadro errado, e só gere de novo se valer (é a parte cara)`
      )

      for (const nota of percurso.notas) console.error(`imagem: ${nota}`)

      return
    }

    if ('quadro' in result) {
      console.error(
        `imagem: vídeo de ${result.segundos} s, ${result.largura}×${result.altura}, sem som · ${result.feitos}º vídeo gerado do pedido · a imagem de onde ele parte: ${absoluteWorkPath(result.quadro, env)} (olhe antes de usar: é o que a frase diz? tem algo escrito ou errado nela? Então gere de novo com a cena descrita de outro jeito)`
      )

      return
    }

    if (body.acao === 'editar' && 'visual' in body) {
      console.error(
        `imagem: o clone com outro visual, ${result.largura}×${result.altura} · o rosto é o verdadeiro, da foto dele · ${result.feitas}ª imagem do pedido · abra ao lado da foto: a troca é a que ele pediu, inteira, sem corte no pescoço nem no cabelo? Mostre ao cliente antes de gastar o rosto (perguntar, com a foto em cada opção). Para falar: rosto --audio <mídia> --visual ${body.saida} --trecho <id>, com o arquivo como ele saiu`
      )

      return
    }

    if (body.acao === 'editar') {
      console.error(
        `imagem: a foto editada, ${result.largura}×${result.altura}, inteira · ${result.feitas}ª imagem do pedido · abra ao lado da foto de partida: mudou o que foi pedido? O resto ficou igual (rosto, letras, objetos, fundo)? O que entrou acompanha a câmera e a inclinação dela? Se não, edite de novo a MESMA foto de partida dizendo só a mudança, com outras palavras`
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
