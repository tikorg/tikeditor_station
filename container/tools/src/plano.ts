/**
 * plano preco --quadros <n> --rostos <n> --segundos <n> --fala <n>
 * plano foto "<o quadro>" <x.png> [--pessoa [--foto N]] [--como <quadro.png>]… [--formato retrato] [--nova]
 * plano rosto <quadro.png> --saida <pasta> ["<olhar e expressão>"] [--como <rosto aprovado.png>] [--quantas 3] [--perto x,y] [--assim-mesmo] [--nova]
 * plano viva <quadro.png> "<o que acontece>" <y.mp4> --segundos 3 [--ate <quadro final.png>] [--comparei] [--assim-mesmo] [--sem-mostrar "<as palavras dele>"] [--nova]
 * plano boca <y.mp4> <fala.mp3> <z.mp4>
 *
 * (2026-12-26, CONTRATO_PEDIDOS 230) The shots of a filmed scene, the order's
 * clone inside it (`src/gateway/tools/plano.ts`).
 */

import { parseArgs } from 'node:util'

import type {
  PlanoFormato,
  PlanoRequest,
  PlanoVisual
} from '../../../src/gateway/protocol.ts'

import {
  callTool,
  type Env,
  progressPrinter,
  requireExtension,
  run,
  toWorkPath,
  UsageError
} from './lib.ts'

export const USAGE = `plano preco --quadros <n> --rostos <n> --segundos <n> --fala <n>
plano foto "<o quadro, em inglês>" <x.png> [--pessoa] [--foto <n do clone>] [--como <quadro.png>]… [--formato retrato|feed|quadrado|paisagem]
plano foto "<o quadro, em inglês>" <x.png> --visual filme3d|bicho|desenho3d|massinha [--personagem <desenho.png>]… [--como <quadro.png>]…
plano rosto <quadro.png> --saida <pasta> ["<para onde olha, a expressão>"] [--como <rosto aprovado.png>] [--quantas 3] [--perto 0.4,0.3] [--assim-mesmo]
plano viva <quadro.png> "<o que acontece, em inglês>" <y.mp4> --segundos <3 a 10> [--ate <quadro final.png>] [--comparei] [--assim-mesmo] [--sem-mostrar "<as palavras dele>"]
plano viva <quadro de personagem.png> "<o que acontece, em inglês>" <y.mp4> --segundos <3 a 10> --fala "<a frase>" --quem "<papel>" [--voz <id>]
plano boca <y.mp4> <fala.mp3> <z.mp4>
--nova: o mesmo pedido outra vez, com outro resultado (paga de novo)`

const OPCOES = {
  quadros: { type: 'string' },
  rostos: { type: 'string' },
  segundos: { type: 'string' },
  ate: { type: 'string' },
  fala: { type: 'string' },
  visual: { type: 'string' },
  personagem: { type: 'string', multiple: true },
  quem: { type: 'string' },
  voz: { type: 'string' },
  pessoa: { type: 'boolean' },
  foto: { type: 'string' },
  como: { type: 'string', multiple: true },
  formato: { type: 'string' },
  saida: { type: 'string' },
  quantas: { type: 'string' },
  perto: { type: 'string' },
  'assim-mesmo': { type: 'boolean' },
  comparei: { type: 'boolean' },
  'sem-mostrar': { type: 'string' },
  nova: { type: 'boolean' }
} as const

/** What each command takes besides its arguments: anything else is said, never ignored. */
const DELE: Record<string, { args: [number, number]; opcoes: string[] }> = {
  preco: { args: [0, 0], opcoes: ['quadros', 'rostos', 'segundos', 'fala'] },
  foto: {
    args: [2, 2],
    opcoes: [
      'pessoa',
      'foto',
      'como',
      'visual',
      'personagem',
      'formato',
      'nova'
    ]
  },
  rosto: {
    args: [1, 2],
    opcoes: ['saida', 'como', 'quantas', 'perto', 'assim-mesmo', 'nova']
  },
  viva: {
    args: [3, 3],
    opcoes: [
      'segundos',
      'ate',
      'comparei',
      'assim-mesmo',
      'sem-mostrar',
      'fala',
      'quem',
      'voz',
      'nova'
    ]
  },
  boca: { args: [3, 3], opcoes: [] }
}

function numero(valor: string | undefined, nome: string) {
  const n = Number(valor)

  if (valor === undefined || valor.trim() === '' || !Number.isFinite(n))
    throw new UsageError(`${nome} é um número`)

  return n
}

export function parsePlanoArgs(argv: string[], env: Env): PlanoRequest {
  let lido

  try {
    lido = parseArgs({
      args: argv,
      options: OPCOES,
      strict: true,
      allowPositionals: true
    })
  } catch (error) {
    throw new UsageError((error as Error).message)
  }

  const { values: v } = lido
  const [acao = '', ...a] = lido.positionals
  const regra = DELE[acao]

  if (!regra) throw new UsageError('plano preco, foto, rosto, viva ou boca')

  if (a.length < regra.args[0] || a.length > regra.args[1])
    throw new UsageError(
      `plano ${acao}: confira os argumentos (o texto vai entre aspas)`
    )

  const sobra = Object.keys(v).find(nome => !regra.opcoes.includes(nome))

  if (sobra) throw new UsageError(`plano ${acao} não tem --${sobra}`)

  const arquivo = (extensao: string) => (arg: string) => {
    requireExtension(arg, [extensao])

    return toWorkPath(arg, env)
  }
  const png = arquivo('.png')
  const mp4 = arquivo('.mp4')
  const nova = v.nova === true

  switch (acao) {
    case 'preco':
      return {
        acao,
        quadros: numero(v.quadros, '--quadros'),
        rostos: numero(v.rostos ?? '0', '--rostos'),
        segundos: numero(v.segundos ?? '0', '--segundos'),
        fala: numero(v.fala ?? '0', '--fala')
      }
    case 'foto':
      return {
        acao,
        descricao: a[0]!,
        saida: png(a[1]!),
        // the number of a photo is already asking for the person
        pessoa: v.pessoa === true || v.foto !== undefined,
        foto: v.foto === undefined ? null : numero(v.foto, '--foto'),
        como: (v.como ?? []).map(png),
        visual: (v.visual ?? null) as PlanoVisual | null,
        personagens: (v.personagem ?? []).map(arg => {
          requireExtension(arg, ['.png', '.jpg', '.jpeg', '.webp'])

          return toWorkPath(arg, env)
        }),
        formato: (v.formato ?? 'retrato') as PlanoFormato,
        nova
      }
    case 'rosto':
      if (!v.saida)
        throw new UsageError('--saida é a pasta das tentativas e da folha')

      return {
        acao,
        quadro: png(a[0]!),
        descricao: a[1] ?? '',
        saida: toWorkPath(v.saida, env),
        quantas: v.quantas === undefined ? 3 : numero(v.quantas, '--quantas'),
        perto: v.perto ?? null,
        como: (v.como ?? []).map(png),
        assimMesmo: v['assim-mesmo'] === true,
        nova
      }
    case 'viva':
      return {
        acao,
        quadro: png(a[0]!),
        ate: v.ate === undefined ? null : png(v.ate),
        descricao: a[1]!,
        saida: mp4(a[2]!),
        segundos: numero(v.segundos, '--segundos'),
        assimMesmo: v['assim-mesmo'] === true,
        comparei: v.comparei === true,
        fala: v.fala ?? null,
        quem: v.quem ?? null,
        voz: v.voz ?? null,
        semMostrar: v['sem-mostrar'] ?? null,
        nova
      }
    default:
      return {
        acao: 'boca',
        video: mp4(a[0]!),
        audio: arquivo('.mp3')(a[1]!),
        saida: mp4(a[2]!)
      }
  }
}

if (import.meta.main) {
  await run('plano', USAGE, async (argv: string[], env: Env) => {
    const result = await callTool(
      'plano',
      parsePlanoArgs(argv, env),
      env,
      progressPrinter('plano')
    )

    for (const linha of result.linhas) console.log(linha)
  })
}
