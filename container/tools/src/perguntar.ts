/**
 * perguntar <<'FIM'
 * [{ "pergunta": "Qual história contar?", "opcoes": ["…", "…"] }]
 * FIM
 * · perguntar '<the same JSON as one argument>'
 *
 * The agent asks the customer when a decision would be a guess (owner,
 * 2026-11-14; since 2026-12-02, CONTRATO_PEDIDOS 136, at any moment and as
 * many times as the order needs: "quero deixar isso free").
 * Local, like `fontes`: nothing leaves this machine and nothing is spent.
 * It checks the card (1 to 4 questions, 2 to 4 options each, short texts,
 * never an option that only opens the field), gives every question and
 * option its id, writes `/work/PERGUNTA.json` and says what to do next:
 * end the turn now with one short sentence. The station ends the job with
 * the card (`FimRequest.pergunta`); the customer's answer is the order's
 * next message.
 *
 * Accepting a card leaves a note in `dados/` (the folder that goes from one
 * job of the order to the next): the order asked at least once (the
 * gateway's hold before the duration card reads it). It limits nothing
 * since 2026-12-02 (until then a second card was refused). A card that is
 * refused for its shape writes nothing, so the agent may fix it and ask
 * again.
 *
 * The VOICE question (owner, 2026-11-14, step 2) is one more item of the
 * same card, written with no text and no options: `{ "voz": true }`. The
 * agent does not know the account's voices; the API lists them when the
 * customer reads the card (`WorkerQuestion.tipo: 'voz'`). At most one per
 * card; it may be the card's only question.
 *
 * (2026-11-18, CONTRATO_PEDIDOS 75; owner: "deve ser possível usar quantas
 * vozes forem necessárias") The voice of a ROLE: `{ "voz": true, "para":
 * "quem pergunta" }` ("Qual voz para quem pergunta?"), one per person who
 * speaks besides the one who narrates. Several roles in one card, each
 * once (equal by `papelKey`); the one without `para` is still who
 * narrates, at most one. A role empty or past `ROLE_MAX_CHARACTERS` is a
 * usage error.
 *
 * The LOOK question (owner, 2026-11-15, step 3) is one more ready-made
 * item: `{ "visual": true }` ("Quer ver o visual antes?"; the API shows
 * "Sim, me mostra" and "Não, pode fazer"). At most one per card. The
 * station drops it on an order that is not an illustrated video nor a
 * carousel, or that has a recording (`conferencia.ts`). Answered yes, the
 * next turn makes 2 or 3 looks and ends with `mostrar` (`mostrar.ts`).
 * (2026-12-02, 136) No card in the turn that showed the looks
 * (`VISUAIS.json` in the folder) nor in the turn of the customer's pick
 * (`dados/mostrou.json` with `escolha`); a later turn asks like any other.
 *
 * (owner, 2026-11-18, CONTRATO_PEDIDOS 80) The LENGTH: `{ "duracao": [30,
 * 60, 90] }`, 2 to 4 lengths in seconds the agent picks for the order; the
 * title ("Quanto tempo, mais ou menos?") and each option's words ("Uns 30
 * s") are this command's. When the station's mark `CARTAO.json` says the
 * card owes it (a video whose words do not say its length), a card without
 * it is refused. TICK BOXES: `"multipla": true` on an ordinary question
 * ("Elementos do vídeo"); any number of its options may be ticked. The
 * look question `{ "visual": true }` is refused (owner, 2026-11-18: the
 * card never offers the looks; they are shown only when the request asks).
 *
 * (2026-11-26, CONTRATO_PEDIDOS 117) A post's LINK that did not download:
 * `{ "link": "arq_…" }`, the `arq_` of a link the station's mark
 * (`LINKS.json`, written from the job's `falhou` attachments) lists. The
 * customer reads "O reel não baixou. Como seguimos?" with "Subir o vídeo",
 * "Tentar o link de novo" and "Seguir sem o vídeo" (the API's words). One
 * per link.
 *
 * (owner, 2026-12-11, CONTRATO_PEDIDOS 175) The LIGHT of a recording:
 * `{ "luz": "<gravação>" }`, after `luz previas <gravação>`. This command
 * reads the stills of `dados/luz/<name>/` and writes the options itself
 * ("Manter como está", "Melhorar grátis" and, when the paid preview was
 * made, "Melhorar com IA"), each with its still: the customer sees the
 * three side by side. At most one per card.
 *
 * (owner, 2026-12-20, CONTRATO_PEDIDOS 192: "tem que deixar o usuário decidir
 * isso mostrando exemplos de como vai ficar no editor") The MODEL of a new
 * video, picked seeing 4 ready ones move. When the station's mark says the
 * card owes it (`aparencia`), this command adds the item itself, past the 4
 * questions. The agent only says which 4 fit, best first: `--modelos
 * a,b,c,d`, with the questions or with `--nada`; {@link quatroModelos} checks
 * and completes them (none said = the house's 4, never an error). The caption
 * is refused among the agent's own questions (the model has it). The one way
 * out is the customer's own words: `--sem-visual <what> "<them>"`, checked against
 * the request.
 *
 * (owner, 2026-12-20, CONTRATO_PEDIDOS 190: "dar opções pro nosso cliente
 * sempre") PICTURES on an ordinary question: `"foto": "midias/blazer.png"`
 * on each option ("Qual roupa?"), and the customer picks by seeing. Every
 * option has one or none has; at most one such question per card, never
 * one of tick boxes.
 *
 * The JSON comes on stdin (a heredoc: the shell quotes nothing inside it)
 * or as ONE argument. The station reads the file with {@link lerPerguntas}
 * too: one rule for what the agent wrote and for what the customer gets.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { WorkerQuestion } from '../../../src/contracts/publico.ts'

import {
  papelKey,
  ROLE_MAX_CHARACTERS,
  WORKER_LUZ_IMAGE_CHARS
} from './contrato.ts'
import {
  absoluteWorkPath,
  type Env,
  run,
  ToolError,
  toWorkPath,
  UsageError,
  workDir
} from './lib.ts'
import { pastaDa } from './luz.ts'

export const USAGE = [
  "perguntar <<'FIM'",
  '[{ "pergunta": "<até 60 caracteres>", "opcoes": ["<até 40>", "<até 40>"] }]',
  'FIM',
  '(1 a 4 perguntas numa chamada só, 2 a 4 opções em cada; em qualquer turno, quantas vezes o pedido precisar)',
  'quanto tempo o vídeo tem, quando o pedido não diz: mais um item { "duracao": [30, 60, 90] } (2 a 4 durações em segundos)',
  'caixinhas (várias respostas numa pergunta só): "multipla": true na pergunta; caixinha desmarcada = não',
  'a caixinha "Música" (ou uma pergunta sobre a música) ganha "Subir a sua música" no cartão; outro nome: { "texto": "Trilha", "musica": true }',
  'quem narra, se ninguém foi escolhido: mais um item { "voz": true } (sem texto e sem opções)',
  'a voz de cada outra pessoa que fala (um papel): { "voz": true, "para": "<papel, até 40>" }, um item por papel',
  'um link de post que não baixou (entrada/ANEXOS.md): { "link": "arq_…" }, um item por link',
  'uma escolha que se vê (2 a 4 visuais, roupas, capas já feitos): a foto em cada opção, { "texto": "Blazer", "foto": "midias/blazer.png" }; uma pergunta assim por cartão',
  'a luz de uma gravação, depois de `luz previas <gravação>`: { "luz": "<gravação>" } (as fotos e as opções são deste comando)',
  'pedido que ainda não diz o que fazer: { "ideias": [{ "texto": "<até 40>", "peca": "video" }, …] } (2 a 4 ideias; peca: imagem, motion, video ou 3d)',
  'o roteiro escrito na resposta, para ele aprovar: { "roteiro": { "titulo": "<até 60>", "peca": "video", "segundos": 30 } } (o cartão diz "Pode montar" e "Outra ideia")',
  'num vídeo novo, quando o pedido ou a memória já dizem tudo o que o cartão perguntaria: perguntar --nada "<onde está cada resposta>"',
  'num vídeo novo, os 4 modelos que o cliente vai ver em movimento, do que mais combina para o que menos (os nomes estão no PEDIDO.md): perguntar --modelos <id>,<id>,<id>,<id>, junto com as perguntas ou com --nada',
  'ele fala de uma peça que a conta já fez, sem anexar ("igual ao dos óculos"): some --igual <vid_… ou img_…>, e o cartão abre com ela já marcada',
  'num vídeo pronto que ele quer em outro estilo, sem dizer qual: perguntar --modelos (a lista) e depois perguntar --modelos <id>,<id>,<id>,<id>',
  'o modelo, o estilo e a legenda ele escolhe ali: não pergunte; só quando o pedido diz o nome de um modelo ou descreve o visual (de que traço, material ou cores o vídeo é feito; não que imagens entram, onde ficam, nem o corte), ou que é só cortar ou dublar: perguntar --sem-visual <o modelo, corte, dublagem ou outro> "<só as palavras do pedido que dizem isso, até 10>"',
  'num carrossel, imagem, logo ou mascote novo, os 4 estilos de cada um que o cliente vai ver, do que mais combina para o que menos (os nomes estão no PEDIDO.md): perguntar --estilos <id>,<id>,<id>,<id>, junto com as perguntas ou sozinho; o pedido já diz com palavras qual é: perguntar --sem-visual <o estilo, foto, existe ou outro> "<as palavras dele>"',
  'o PEDIDO.md diz que o cliente deixou o estilo com você: escolha um e diga qual, perguntar --modelos <id> (vídeo) ou --estilos <id> (imagem); fica anotado e nada disso vai para ele'
].join('\n     ')

/** The card the runner reads at the end of the turn (root of the work folder). */
export const PERGUNTA_ARQUIVO = 'PERGUNTA.json'
/**
 * The note that the order asked: in `dados/`, which every job of the order
 * restores. `aberta` (the runner's) = the job before ended with the card.
 */
export const PERGUNTOU_ARQUIVO = 'dados/perguntou.json'

/** (CONTRATO_PEDIDOS 192) The note of the order's model: the card's answer. */
export const VISUAL_ARQUIVO = 'dados/visual.json'

/** (CONTRATO_PEDIDOS 197) The note of the order's styles, by kind of piece: the card's answers. */
export const ESTILOS_ARQUIVO = 'dados/estilos.json'

/** The contract's limits (`WorkerQuestion`). */
export const PERGUNTA_LIMITES = {
  perguntas: 4,
  opcoesMin: 2,
  opcoesMax: 4,
  texto: 60,
  opcao: 40
} as const

/** The voice question's title: fixed, never the agent's words. */
export const PERGUNTA_DE_VOZ = 'Qual voz?'

/** (CONTRATO_PEDIDOS 117) The link question's title: the API writes the customer's (by the post's kind). */
export const PERGUNTA_DE_LINK = 'O link não baixou. Como seguimos?'

/**
 * (117) The station's mark at the root of the work folder: the links of
 * this job that did not download (`work.ts`, `marcarLinks`), the only
 * `arq_` a link item may name: `{ "naoBaixaram": [{ "arquivo", … }] }`.
 */
export const LINKS_ARQUIVO = 'LINKS.json'

const ARQUIVO_ID = /^arq_[A-Za-z0-9_-]{1,80}$/

/** The link item, as the agent writes it (`{link: 'arq_…'}`) or as the card keeps it (`{tipo: 'link'}`). */
const pedeLink = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  ((item as { link?: unknown }).link !== undefined ||
    (item as { tipo?: unknown }).tipo === 'link')

/** (117) The links of this job that did not download (`LINKS.json`), by their `arq_`. */
export function linksQueNaoBaixaram(dir: string): string[] {
  try {
    const lido = JSON.parse(readFileSync(path.join(dir, LINKS_ARQUIVO), 'utf8'))

    return (Array.isArray(lido?.naoBaixaram) ? lido.naoBaixaram : [])
      .map((link: { arquivo?: unknown }) => link?.arquivo)
      .filter(
        (id: unknown): id is string =>
          typeof id === 'string' && ARQUIVO_ID.test(id)
      )
  } catch {
    return []
  }
}

/** (2026-11-18) The title of a role's voice question: only the role is the agent's. */
export const perguntaDeVozPara = (papel: string) => `Qual voz para ${papel}?`

/** The voice item, as the agent writes it (`{voz: true}`) or as the card keeps it (`{tipo: 'voz'}`). */
const pedeVoz = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  ((item as { voz?: unknown }).voz === true ||
    (item as { tipo?: unknown }).tipo === 'voz')

/** (CONTRATO_PEDIDOS 175) The light question's title and options: fixed, never the agent's words. */
export const PERGUNTA_DE_LUZ = 'Como fica a luz?'
export const OPCOES_DE_LUZ = {
  manter: 'Manter como está',
  gratis: 'Melhorar grátis',
  ia: 'Melhorar com IA'
} as const
const FOTO_JPEG = 'data:image/jpeg;base64,'

/** The light item, as the agent writes it (`{luz: '<gravação>'}`) or as the card keeps it (`{tipo: 'luz'}`). */
const pedeLuz = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  ((item as { luz?: unknown }).luz !== undefined ||
    (item as { tipo?: unknown }).tipo === 'luz')

/**
 * (CONTRATO_PEDIDOS 175) The agent's `{ "luz": "<gravação>" }` with its
 * stills, read from the recording's folder (`luz previas` wrote them): the
 * card's item as it is kept, `{tipo: 'luz', opcoes: [{id, imagem}]}`. The
 * AI option only when its still is there (the paid preview was made).
 */
export function comFotosDaLuz(item: unknown, env: Env, cwd = process.cwd()) {
  const gravacao = (item as { luz?: unknown }).luz

  if (typeof gravacao !== 'string' || !gravacao.trim())
    throw new UsageError(
      'a luz: { "luz": "<gravação>" }, a mesma gravação do `luz previas`'
    )

  const pasta = absoluteWorkPath(
    pastaDa(toWorkPath(gravacao.trim(), env, cwd)),
    env
  )
  const opcoes = (['manter', 'gratis', 'ia'] as const).flatMap(id => {
    const arquivo = path.join(pasta, `${id}.jpg`)

    if (!existsSync(arquivo)) return []

    return [
      { id, imagem: FOTO_JPEG + readFileSync(arquivo).toString('base64') }
    ]
  })

  if (
    !opcoes.some(o => o.id === 'manter') ||
    !opcoes.some(o => o.id === 'gratis')
  )
    throw new UsageError(
      `a luz de ${gravacao.trim()} não tem as fotos: rode antes luz medir e luz previas nessa gravação`
    )

  return { tipo: 'luz', opcoes }
}

/** The sides and qualities a photo is tried at, until it fits the card ({@link WORKER_LUZ_IMAGE_CHARS}). */
const LADOS_DA_FOTO = [640, 560, 480, 400, 320]
const QUALIDADES_DA_FOTO = [4, 7, 11]

/** A picture of `/work` as the card carries it: a small JPEG in a data URI. */
function fotoDoCartao(rel: string, env: Env) {
  const arquivo = absoluteWorkPath(rel, env)

  for (const lado of LADOS_DA_FOTO)
    for (const qualidade of QUALIDADES_DA_FOTO) {
      const feita = spawnSync(
        'ffmpeg',
        [
          ...['-nostdin', '-v', 'error', '-i', arquivo, '-frames:v', '1'],
          '-vf',
          `scale=w='min(iw,${lado})':h='min(ih,${lado})':force_original_aspect_ratio=decrease,format=yuvj420p`,
          ...['-q:v', String(qualidade), '-c:v', 'mjpeg', '-f', 'image2pipe'],
          'pipe:1'
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 60_000 }
      )

      if (feita.status !== 0 || !feita.stdout?.length)
        throw new ToolError('foto_ilegivel', `não consegui ler a foto: ${rel}`)

      const imagem = FOTO_JPEG + feita.stdout.toString('base64')

      if (imagem.length <= WORKER_LUZ_IMAGE_CHARS) return imagem
    }

  throw new ToolError('foto_grande', `a foto não coube no cartão: ${rel}`)
}

/**
 * (2026-12-20, CONTRATO_PEDIDOS 190) An ordinary question whose options are
 * SEEN: `{ "texto": "Blazer", "foto": "midias/blazer.png" }`, each photo made
 * small here. The customer picks by looking (owner: "dar opções pro nosso
 * cliente sempre"), before anything dearer is made. All the options or none.
 */
export function comFotosDasOpcoes(
  item: unknown,
  env: Env,
  cwd = process.cwd()
): unknown {
  const opcoes = (item as { opcoes?: unknown } | null)?.opcoes

  if (
    !Array.isArray(opcoes) ||
    !opcoes.some(o => o && typeof o === 'object' && 'foto' in o)
  )
    return item

  return {
    ...(item as object),
    opcoes: opcoes.map((opcao, k) => {
      const { foto, ...resto } = (
        opcao && typeof opcao === 'object' ? opcao : { texto: opcao }
      ) as Record<string, unknown>

      if (typeof foto !== 'string' || !foto.trim())
        throw new UsageError(
          `opção ${k + 1}: falta a "foto". Numa pergunta com fotos, toda opção tem a dela: { "texto": "Blazer", "foto": "midias/blazer.png" }`
        )

      const rel = toWorkPath(foto.trim(), env, cwd)

      if (!/\.(png|jpe?g|webp)$/i.test(rel))
        throw new UsageError(
          `opção ${k + 1}: a foto é .png, .jpg ou .webp, não ${foto}`
        )

      if (!existsSync(absoluteWorkPath(rel, env)))
        throw new UsageError(`opção ${k + 1}: a foto não existe: ${foto}`)

      return { ...resto, imagem: fotoDoCartao(rel, env) }
    })
  }
}

/** The look question's title: fixed, never the agent's words. */
export const PERGUNTA_DE_VISUAL = 'Quer ver o visual antes?'

/**
 * (owner, 2026-12-16, CONTRATO_PEDIDOS 185) Before the order knows what it
 * makes: the ideas' title and the script's (an image's is "…com esse
 * texto?"), fixed; the API writes them in the panel's language and the
 * script's two options ("Pode montar", "Outra ideia").
 */
export const PERGUNTA_DE_IDEIAS = 'Qual ideia você quer fazer?'
export const PERGUNTA_DE_ROTEIRO = 'Posso montar com esse roteiro?'
export const PERGUNTA_DE_TEXTO = 'Posso montar com esse texto?'

/** (185) What an idea or a script is made as. */
export const TIPOS_DA_IDEIA = ['imagem', 'motion', 'video', '3d'] as const

/** (185) The ideas item, as the agent writes it (`{ideias: […]}`) or as the card keeps it. */
const pedeIdeias = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  ((item as { ideias?: unknown }).ideias !== undefined ||
    (item as { tipo?: unknown }).tipo === 'ideias')

/** (185) The script item, as the agent writes it (`{roteiro: {…}}`) or as the card keeps it. */
const pedeRoteiro = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  ((item as { roteiro?: unknown }).roteiro !== undefined ||
    (item as { tipo?: unknown }).tipo === 'roteiro')

/** (185) A card that asks before the order knows what it makes. */
export const antesDoTipo = (perguntas: WorkerQuestion[]) =>
  perguntas.some(p => p.tipo === 'ideias' || p.tipo === 'roteiro')

const TIPO_DA_IDEIA_ERRADO =
  '"peca" é o que a ideia vira: "imagem" (post, carrossel), "motion" (animação), "video" (gravação, narração, alguém falando) ou "3d"'

/** (CONTRATO_PEDIDOS 192) The look question's title: fixed, the API writes the customer's. */
export const PERGUNTA_DE_APARENCIA = 'Como vai ser o vídeo?'

/** (192) The look item: only the station's ({@link comAparencia}) or as the card keeps it. */
const pedeAparencia = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  (item as { tipo?: unknown }).tipo === 'aparencia'

/**
 * (CONTRATO_PEDIDOS 197) The style questions' titles, by kind of piece: fixed,
 * the API writes the customer's.
 */
export const PERGUNTAS_DE_ESTILO: Record<string, string> = {
  post: 'Qual o estilo?',
  animado: 'Qual o estilo da animação?',
  logo: 'Como vai ser a logo?',
  mascote: 'Como vai ser o mascote?'
}

/** (197) A style item: only the station's ({@link comEstilos}) or as the card keeps it. */
const pedeEstilo = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  (item as { tipo?: unknown }).tipo === 'estilo'

/** (192, 197) What the station adds by itself, past the agent's 4. */
const daEstacao = (item: unknown) => pedeAparencia(item) || pedeEstilo(item)

/** (CONTRATO_PEDIDOS 80) The duration question's title: fixed, never the agent's words. */
export const PERGUNTA_DE_DURACAO = 'Quanto tempo, mais ou menos?'

/** (CONTRATO_PEDIDOS 80) The lengths a duration option may say, seconds (the API's `DURATION_LIMITS`). */
export const DURACAO_LIMITES = { min: 5, max: 3600 } as const

/**
 * (CONTRATO_PEDIDOS 80) The station's mark at the root of the work folder:
 * `{ "duracao": true }` = this turn's card owes the duration question
 * (`src/runner/pergunta.ts` writes it before the agent starts; the gateway
 * holds every building call until the card is asked).
 * (2026-12-06) `{ "elementos": true }` = a new video: the card goes before
 * building, with what the request and the memory do not say (caption,
 * music, the speech's speed, the length). Cliente A's two selfie ads
 * (`ped_6c1262f4…`, `ped_9fc918aa…`) were built with no card: a music he
 * took out, a speed nobody asked, no caption question. Owner: "o HITL
 * deveria ter perguntado … Entender e montar baseado na necessidade é o
 * essencial desse produto". `perguntar --nada "<onde o pedido ou a memória
 * responde>"` says the request answers it all: it writes `dispensado` here
 * and the hold lifts (never with `duracao`, nor with `visuais`: looks the
 * request asked for come in the answer's turn).
 */
export const CARTAO_ARQUIVO = 'CARTAO.json'

/**
 * (CONTRATO_PEDIDOS 192) The models this order can have, in the order of the
 * house, what it cannot (and why), and the account's last one. The station
 * writes it (`src/gateway/modelos_do_video.ts`): this container has no table.
 */
export type ModelosDoCartao = {
  podem: Array<{
    id: string
    nome: string
    familia: string
    gasta?: true
    /** (198) it is 3D: the ones a 3D script's card offers */
    tres?: true
    /** (198) only in a turn of change: what it is for and the skill that makes it */
    serve?: string
    skill?: string
  }>
  fora: NonNullable<WorkerQuestion['fora']>
  ultimo?: string
}

/**
 * (CONTRATO_PEDIDOS 197) The styles one kind of piece may have, in the order
 * of the house, and the account's last one of that kind
 * (`src/gateway/estilos_de_imagem.ts` writes it).
 */
export type EstilosDoCartao = {
  de: string
  /** `como` = how it is made: read by the agent when the request's own words ask for it */
  podem: Array<{ id: string; nome: string; familia: string; como: string }>
  ultimo?: string
  /** `post`: the order makes only a carousel, or only a single image */
  monta?: 'carrossel' | 'imagem'
}

/** The station's mark as `perguntar` and the gateway read it. */
export type MarcaDoCartao = {
  duracao?: true
  elementos?: true
  visuais?: true
  /** (185) The order does not know what it makes: no building call this job, card or not. */
  semTipo?: true
  /**
   * (192) A new video nobody picked the model of: the card carries that
   * question, added by `perguntar`. With `semTipo`, only the script's card
   * of a video does.
   */
  aparencia?: true
  /** (192) With `aparencia`: what the card may offer. */
  modelos?: ModelosDoCartao
  /**
   * (CONTRATO_PEDIDOS 198) The order has its video and the customer may want it
   * in another style: the card MAY carry the models, only when the agent says
   * `--modelos`. It owes nothing and holds nothing.
   */
  troca?: ModelosDoCartao
  /**
   * (197) The kinds of piece whose style nobody picked yet, each a question of
   * the card. With `semTipo`, only the script's card of an image has them.
   */
  estilos?: EstilosDoCartao[]
  /** (197) The customer's words that settle a kind's style (`--sem-visual`), by kind: no question about it in this job. */
  estilosDitos?: Record<string, string>
  /** (192) The customer's request, what `--sem-visual` is checked against. */
  pedido?: string
  /** (200) The agent already read what `outro` is, beside its own words. */
  outroLido?: true
  /** (2026-12-27) The agent was already told, once, that the request names a model ({@link modeloNoPedido}). */
  ditoLido?: true
  /** (192) The customer's words that settle the look (`--sem-visual`): no look question in this job. */
  visualDito?: string
  /**
   * (owner, 2027-01-01, CONTRATO_PEDIDOS 266) The words leave the style to the
   * editor (`WorkerJob.deixaOEstilo`): the agent still says which
   * (`--modelos`, `--estilos`), and the first is kept as the order's instead of
   * asked ({@link escolherPorEle}).
   */
  livre?: true
  dispensado?: { texto: string; em: string }
}

/** The mark in this folder, or null (none, or unreadable). */
export function lerMarcaDoCartao(dir: string): MarcaDoCartao | null {
  try {
    const lida = JSON.parse(
      readFileSync(path.join(dir, CARTAO_ARQUIVO), 'utf8')
    )

    return lida && typeof lida === 'object' ? (lida as MarcaDoCartao) : null
  } catch {
    return null
  }
}

/** (2026-12-06) The way to say the request answers it all (`perguntar --nada "…"`). */
export const SEM_CARTAO = '--nada'

/** (192) The way to say the request's own words settle the look (`perguntar --sem-visual <what> "…"`). */
export const SEM_VISUAL = '--sem-visual'

/** (192) The way to say which models the card shows, best first (`perguntar --modelos a,b,c,d`). */
export const MODELOS = '--modelos'

/** (197) The way to say which styles the card shows, best first, the kinds in one list (`perguntar --estilos a,b,c,d`). */
export const ESTILOS = '--estilos'

/** The shortest reason `--nada` takes (where each answer is, in words). */
const DISPENSA_MIN = 12

/** A duration option's words, as the API writes them in Portuguese (`durationLabel`). */
export function rotuloDeDuracao(segundos: number) {
  return segundos >= 120 && segundos % 60 === 0
    ? `Uns ${segundos / 60} min`
    : `Uns ${segundos} s`
}

/** The duration item, as the agent writes it (`{duracao: [30, 60]}`) or as the card keeps it (`{tipo: 'duracao'}`). */
const pedeDuracao = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  (Array.isArray((item as { duracao?: unknown }).duracao) ||
    (item as { tipo?: unknown }).tipo === 'duracao')

/** The seconds of a duration item: the agent's list, or the kept card's options. */
const segundosDoItem = (item: unknown): unknown[] => {
  const campos = item as { duracao?: unknown; opcoes?: unknown }

  if (Array.isArray(campos.duracao)) return campos.duracao

  return Array.isArray(campos.opcoes)
    ? campos.opcoes.map(opcao => (opcao as { segundos?: unknown })?.segundos)
    : []
}

/** The look item, as the agent writes it (`{visual: true}`) or as the card keeps it (`{tipo: 'visual'}`). */
const pedeVisual = (item: unknown) =>
  Boolean(item) &&
  typeof item === 'object' &&
  ((item as { visual?: unknown }).visual === true ||
    (item as { tipo?: unknown }).tipo === 'visual')

/** The note of the round of looks (`mostrar.ts` writes it; the runner leaves `escolha` on the pick's turn). */
export const MOSTROU_ARQUIVO = 'dados/mostrou.json'

/** The looks the runner reads at the end of the turn (`mostrar.ts`; root of the work folder: one turn's). */
export const VISUAIS_ARQUIVO = 'VISUAIS.json'

/** (2026-12-02, 136) The two turns of the looks ask nothing: the one that showed them and the pick's. */
export const JA_MOSTROU =
  'Neste turno não há perguntas: ele mostra os visuais, ou monta a peça em cima do visual que o cliente escolheu. Decida com o que tem e faça.'

/** (136) This turn showed the looks (`VISUAIS.json`) or builds on the customer's pick (`mostrou.json` `escolha`). */
export function turnoDosVisuais(dir: string) {
  if (existsSync(path.join(dir, VISUAIS_ARQUIVO))) return true

  try {
    return (
      JSON.parse(
        readFileSync(path.join(dir, ...MOSTROU_ARQUIVO.split('/')), 'utf8')
      )?.escolha === true
    )
  } catch {
    return false
  }
}

const SEM_LISTA = 'mande uma lista: [{ "pergunta": "…", "opcoes": ["…", "…"] }]'

/**
 * (owner, 2026-11-18, CONTRATO_PEDIDOS 82) The box of a question of tick
 * boxes that is the music, by its words (folded), and a question about the
 * music. Either one gets "Subir a sua música" on the card.
 */
const OPCAO_DE_MUSICA =
  /^(musica|music|trilha|trilha sonora|musica de fundo|musica de fondo|background music)$/
const PERGUNTA_DE_MUSICA = /(^|\W)(musica|music|trilha)(\W|$)/

/** How long a stdin that sends nothing is waited for. */
const STDIN_MS = 5000

const fold = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/**
 * An option that answers nothing and only opens the field ("Outro",
 * "Nenhuma das opções"): the card always has "Outra resposta" and "Pular".
 * "Outros médicos" is a real answer.
 */
const SO_ABRE_O_CAMPO =
  /^(?:outr[oa]s?|nenhum(?:a|as|es)?|n d a|nda|nao sei|tanto faz|voce decide)(?: (?:coisa|opcao|resposta|das? (?:opcoes|alternativas|anteriores|acima)|dessas|destas|delas|deles))?$/

const umaLinha = (valor: unknown) =>
  typeof valor === 'string' ? valor.replace(/\s+/g, ' ').trim() : ''

/**
 * The card from what the agent wrote (a list, or `{perguntas: […]}`; a
 * question's text as `pergunta` or `texto`; an option as a string or
 * `{texto}`), with the ids this command gives: `q1…`, and `a1…` inside
 * each question. Throws a {@link UsageError} saying what to fix.
 */
export function lerPerguntas(entrada: unknown): WorkerQuestion[] {
  const L = PERGUNTA_LIMITES
  const lista = Array.isArray(entrada)
    ? entrada
    : entrada && typeof entrada === 'object'
      ? (entrada as { perguntas?: unknown }).perguntas
      : null

  if (!Array.isArray(lista)) throw new UsageError(SEM_LISTA)

  // (192) the look is the station's, past the agent's 4
  const dele = lista.filter(item => !daEstacao(item)).length

  if (lista.length < 1 || dele > L.perguntas)
    throw new UsageError(
      `são de 1 a ${L.perguntas} perguntas numa chamada só; vieram ${dele}. Fique com as que mudam a peça e decida o resto`
    )

  const vistas = new Set<string>()
  const papeis = new Set<string>()
  const links = new Set<string>()
  let voz = false
  let visual = false
  let duracao = false
  let luz = false
  let fotos = false
  let antes = false
  let aparencia = false
  const estilos = new Set<string>()

  const lidas = lista.map((item, i): WorkerQuestion => {
    const onde = `pergunta ${i + 1}`

    // (owner, 2026-12-16, CONTRATO_PEDIDOS 185) before the order knows what
    // it makes: the ideas, each with what it is made as, or the script
    // (written in the answer) with its title and kind
    if (pedeIdeias(item) || pedeRoteiro(item)) {
      if (antes)
        throw new UsageError(
          `${onde}: o cartão leva as ideias OU o roteiro, uma vez só`
        )

      antes = true

      if (pedeRoteiro(item)) {
        const dado = item as { roteiro?: unknown }
        const campos = (
          dado.roteiro !== undefined ? dado.roteiro : item
        ) as Record<string, unknown> | null
        const titulo = umaLinha(campos?.titulo)
        const peca = campos?.peca as (typeof TIPOS_DA_IDEIA)[number]
        const segundos =
          campos?.segundos === undefined ? null : Number(campos.segundos)

        if (!titulo)
          throw new UsageError(
            `${onde}: o roteiro leva o título da ideia ({ "roteiro": { "titulo": "…", "peca": "video" } })`
          )

        if (titulo.length > L.texto)
          throw new UsageError(
            `${onde}: o título tem ${titulo.length} caracteres, o máximo é ${L.texto}. Encurte: "${titulo}"`
          )

        if (!TIPOS_DA_IDEIA.includes(peca))
          throw new UsageError(`${onde}: ${TIPO_DA_IDEIA_ERRADO}`)

        if (segundos === null && peca !== 'imagem')
          throw new UsageError(
            `${onde}: o roteiro de um vídeo leva a duração dele em segundos ("segundos": 30)`
          )

        if (
          segundos !== null &&
          (peca === 'imagem' ||
            !Number.isInteger(segundos) ||
            segundos < DURACAO_LIMITES.min ||
            segundos > DURACAO_LIMITES.max)
        )
          throw new UsageError(
            peca === 'imagem'
              ? `${onde}: uma imagem não tem "segundos"`
              : `${onde}: "segundos" é a duração do roteiro, um inteiro de ${DURACAO_LIMITES.min} a ${DURACAO_LIMITES.max}`
          )

        return {
          id: `q${i + 1}`,
          texto: peca === 'imagem' ? PERGUNTA_DE_TEXTO : PERGUNTA_DE_ROTEIRO,
          opcoes: [],
          tipo: 'roteiro',
          peca,
          titulo,
          ...(segundos !== null ? { segundos } : {})
        }
      }

      const dado = item as { ideias?: unknown; opcoes?: unknown }
      const ideias = Array.isArray(dado.ideias)
        ? dado.ideias
        : Array.isArray(dado.opcoes)
          ? dado.opcoes
          : []

      if (ideias.length < L.opcoesMin || ideias.length > L.opcoesMax)
        throw new UsageError(
          `${onde}: são de ${L.opcoesMin} a ${L.opcoesMax} ideias; vieram ${ideias.length}`
        )

      const ditas = new Set<string>()

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_IDEIAS,
        opcoes: ideias.map((ideia, k) => {
          const lugar = `${onde}, ideia ${k + 1}`
          const campos = (ideia ?? {}) as { texto?: unknown; peca?: unknown }
          const dito = umaLinha(campos.texto)
          const peca = campos.peca as (typeof TIPOS_DA_IDEIA)[number]

          if (!dito) throw new UsageError(`${lugar}: sem texto`)

          if (dito.length > L.opcao)
            throw new UsageError(
              `${lugar}: ${dito.length} caracteres, o máximo é ${L.opcao}. Encurte: "${dito}"`
            )

          if (SO_ABRE_O_CAMPO.test(fold(dito)))
            throw new UsageError(
              `${lugar}: tire "${dito}". O cartão já tem "Observação" e "Pular"; cada ideia é uma peça de verdade`
            )

          if (ditas.has(fold(dito)))
            throw new UsageError(`${onde}: ideias iguais ("${dito}")`)

          if (!TIPOS_DA_IDEIA.includes(peca))
            throw new UsageError(`${lugar}: ${TIPO_DA_IDEIA_ERRADO}`)

          ditas.add(fold(dito))

          return { id: `a${k + 1}`, texto: dito, peca }
        }),
        tipo: 'ideias'
      }
    }

    // who narrates: no words and no options of the agent's (the account's
    // voices are listed for the customer by the API)
    if (pedeVoz(item)) {
      const campos = item as { para?: unknown; papel?: unknown }
      const dito = campos.para ?? campos.papel

      // (2026-11-18) the voice of a role: one per person who speaks
      if (dito !== undefined) {
        const papel = umaLinha(dito)

        if (!papel)
          throw new UsageError(
            `${onde}: "para" é o papel de quem fala, em palavras ("para": "quem pergunta")`
          )

        if (papel.length > ROLE_MAX_CHARACTERS)
          throw new UsageError(
            `${onde}: o papel tem ${papel.length} caracteres, o máximo é ${ROLE_MAX_CHARACTERS}. Encurte: "${papel}"`
          )

        if (papeis.has(papelKey(papel)))
          throw new UsageError(
            `${onde}: o papel "${papel}" já tem a pergunta de voz neste cartão`
          )

        papeis.add(papelKey(papel))

        return {
          id: `q${i + 1}`,
          texto: perguntaDeVozPara(papel),
          opcoes: [],
          tipo: 'voz',
          papel
        }
      }

      if (voz)
        throw new UsageError(
          `${onde}: a pergunta de voz só entra uma vez no cartão`
        )

      voz = true

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_VOZ,
        opcoes: [],
        tipo: 'voz'
      }
    }

    // (CONTRATO_PEDIDOS 192) the look, chosen seeing it: no word of the
    // agent's, the panel shows the examples
    // (197) a style, chosen seeing it: the station's words, the names as options
    if (pedeEstilo(item)) {
      const campos = item as Pick<
        WorkerQuestion,
        'de' | 'estilos' | 'opcoes' | 'monta' | 'igual'
      >
      const de = campos.de ?? ''

      if (!Object.hasOwn(PERGUNTAS_DE_ESTILO, de) || estilos.has(de))
        throw new UsageError(
          `${onde}: a escolha do estilo é da estação, uma por tipo de peça`
        )

      estilos.add(de)

      return {
        id: `q${i + 1}`,
        texto: PERGUNTAS_DE_ESTILO[de]!,
        opcoes: (Array.isArray(campos.opcoes) ? campos.opcoes : [])
          .slice(0, MODELOS_NO_CARTAO)
          .map(opcao => ({
            id: String(opcao?.id),
            texto: String(opcao?.texto)
          })),
        tipo: 'estilo',
        de,
        estilos: (Array.isArray(campos.estilos) ? campos.estilos : [])
          .filter(id => typeof id === 'string')
          .slice(0, MODELOS_NO_CARTAO),
        ...(typeof campos.igual === 'string' ? { igual: campos.igual } : {}),
        ...(campos.monta === 'carrossel' || campos.monta === 'imagem'
          ? { monta: campos.monta }
          : {})
      }
    }

    if (pedeAparencia(item)) {
      if (aparencia)
        throw new UsageError(
          `${onde}: a escolha do visual só entra uma vez no cartão`
        )

      aparencia = true

      const { modelos, fora, igual } = item as WorkerQuestion

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_APARENCIA,
        opcoes: [],
        tipo: 'aparencia',
        ...(Array.isArray(modelos) ? { modelos } : {}),
        ...(Array.isArray(fora) ? { fora } : {}),
        ...(typeof igual === 'string' ? { igual } : {})
      }
    }

    // (CONTRATO_PEDIDOS 175) the light of a recording: the stills and the
    // words are this command's (`comFotosDaLuz`), checked again here
    if (pedeLuz(item)) {
      if (luz)
        throw new UsageError(
          `${onde}: a pergunta da luz só entra uma vez no cartão`
        )

      luz = true

      const lidas = (item as { opcoes?: unknown }).opcoes

      if (!Array.isArray(lidas) || !lidas.length)
        throw new UsageError(
          `${onde}: a luz é { "luz": "<gravação>" }, depois de luz previas`
        )

      const opcoes = (['manter', 'gratis', 'ia'] as const).flatMap(id => {
        const lida = lidas.find(
          (opcao: { id?: unknown } | null) => opcao?.id === id
        ) as { imagem?: unknown } | undefined
        const imagem = lida?.imagem

        if (!lida) return []

        if (
          typeof imagem !== 'string' ||
          !imagem.startsWith(FOTO_JPEG) ||
          imagem.length > WORKER_LUZ_IMAGE_CHARS
        )
          throw new UsageError(
            `${onde}: a foto de "${OPCOES_DE_LUZ[id]}" não serve (rode luz previas de novo)`
          )

        return [{ id, texto: OPCOES_DE_LUZ[id], imagem }]
      })

      if (opcoes.length < L.opcoesMin || opcoes[0]?.id !== 'manter')
        throw new UsageError(
          `${onde}: a luz vai com "Manter como está" e "Melhorar grátis" (rode luz previas de novo)`
        )

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_LUZ,
        opcoes,
        tipo: 'luz'
      }
    }

    // (117) a post's link that did not download: the API writes the question
    if (pedeLink(item)) {
      const campos = item as { link?: unknown; arquivo?: unknown }
      const arquivo = umaLinha(
        typeof campos.link === 'string' ? campos.link : campos.arquivo
      )

      if (!ARQUIVO_ID.test(arquivo))
        throw new UsageError(
          `${onde}: o link é o arq_ do link que não baixou, como está no entrada/ANEXOS.md ({ "link": "arq_…" })`
        )

      if (links.has(arquivo))
        throw new UsageError(`${onde}: esse link já está no cartão`)

      links.add(arquivo)

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_LINK,
        opcoes: [],
        tipo: 'link',
        arquivo
      }
    }

    // the looks before the piece: a fixed question too (the API shows yes / no)
    if (pedeVisual(item)) {
      if (visual)
        throw new UsageError(
          `${onde}: a pergunta do visual só entra uma vez no cartão`
        )

      visual = true

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_VISUAL,
        opcoes: [],
        tipo: 'visual'
      }
    }

    // (CONTRATO_PEDIDOS 80) the length: the agent picks the seconds, the
    // words are this command's
    if (pedeDuracao(item)) {
      if (duracao)
        throw new UsageError(
          `${onde}: a pergunta da duração só entra uma vez no cartão`
        )

      duracao = true

      const lista = segundosDoItem(item)

      if (lista.length < L.opcoesMin || lista.length > L.opcoesMax)
        throw new UsageError(
          `${onde}: são de ${L.opcoesMin} a ${L.opcoesMax} durações, em segundos ("duracao": [30, 60, 90]); vieram ${lista.length}`
        )

      const segundos = lista.map(valor => Number(valor))

      for (const valor of segundos)
        if (
          !Number.isInteger(valor) ||
          valor < DURACAO_LIMITES.min ||
          valor > DURACAO_LIMITES.max
        )
          throw new UsageError(
            `${onde}: cada duração é um número inteiro de segundos, de ${DURACAO_LIMITES.min} a ${DURACAO_LIMITES.max} (3 minutos = 180)`
          )

      if (new Set(segundos).size !== segundos.length)
        throw new UsageError(`${onde}: durações repetidas`)

      return {
        id: `q${i + 1}`,
        texto: PERGUNTA_DE_DURACAO,
        opcoes: [...segundos]
          .sort((a, b) => a - b)
          .map((valor, k) => ({
            id: `a${k + 1}`,
            texto: rotuloDeDuracao(valor),
            segundos: valor
          })),
        tipo: 'duracao'
      }
    }

    const campos = (item ?? {}) as Record<string, unknown>
    const texto = umaLinha(
      typeof item === 'string' ? '' : (campos.pergunta ?? campos.texto)
    )

    if (!texto) throw new UsageError(`${onde}: sem texto ("pergunta": "…")`)

    if (texto.length > L.texto)
      throw new UsageError(
        `${onde}: ${texto.length} caracteres, o máximo é ${L.texto}. Encurte: "${texto}"`
      )

    if (vistas.has(fold(texto)))
      throw new UsageError(`${onde}: repete outra pergunta ("${texto}")`)

    vistas.add(fold(texto))

    const opcoes = Array.isArray(campos.opcoes) ? campos.opcoes : []

    if (opcoes.length < L.opcoesMin || opcoes.length > L.opcoesMax)
      throw new UsageError(
        `${onde}: são de ${L.opcoesMin} a ${L.opcoesMax} opções ("opcoes": ["…", "…"]); vieram ${opcoes.length}`
      )

    const ditas = new Set<string>()

    // (190) the options seen: a photo in each, one such question per card
    const comFoto = opcoes.filter(
      o => (o as { imagem?: unknown } | null)?.imagem !== undefined
    ).length

    if (comFoto) {
      if (fotos)
        throw new UsageError(
          `${onde}: só uma pergunta do cartão mostra fotos nas opções`
        )

      if (comFoto !== opcoes.length)
        throw new UsageError(
          `${onde}: numa pergunta com fotos, toda opção tem a dela`
        )

      if (campos.multipla === true)
        throw new UsageError(
          `${onde}: com fotos, ele escolhe uma: tire "multipla"`
        )

      fotos = true
    }

    return {
      id: `q${i + 1}`,
      texto,
      opcoes: opcoes.map((opcao, k) => {
        const lugar = `${onde}, opção ${k + 1}`
        const dito = umaLinha(
          typeof opcao === 'string'
            ? opcao
            : (opcao as { texto?: unknown } | null)?.texto
        )

        if (!dito) throw new UsageError(`${lugar}: sem texto`)

        if (dito.length > L.opcao)
          throw new UsageError(
            `${lugar}: ${dito.length} caracteres, o máximo é ${L.opcao}. Encurte: "${dito}"`
          )

        if (SO_ABRE_O_CAMPO.test(fold(dito)))
          throw new UsageError(
            `${lugar}: tire "${dito}". O cartão já tem "Observação" e "Pular"; cada opção é uma resposta de verdade`
          )

        if (ditas.has(fold(dito)))
          throw new UsageError(`${onde}: opções iguais ("${dito}")`)

        ditas.add(fold(dito))

        // (CONTRATO_PEDIDOS 82) the box that is the music: by its word, or
        // marked ({ "texto": "Trilha", "musica": true }); the card offers
        // to upload one
        const musica =
          campos.multipla === true &&
          ((opcao as { musica?: unknown } | null)?.musica === true ||
            OPCAO_DE_MUSICA.test(fold(dito)))

        const imagem = (opcao as { imagem?: unknown } | null)?.imagem

        if (
          imagem !== undefined &&
          (typeof imagem !== 'string' ||
            !imagem.startsWith(FOTO_JPEG) ||
            imagem.length > WORKER_LUZ_IMAGE_CHARS)
        )
          throw new UsageError(
            `${lugar}: a foto não serve: diga o arquivo, "foto": "midias/<nome>.png"`
          )

        return {
          id: `a${k + 1}`,
          texto: dito,
          ...(musica ? { musica: true as const } : {}),
          ...(imagem !== undefined ? { imagem: imagem as string } : {})
        }
      }),
      // (CONTRATO_PEDIDOS 80) tick boxes: any number of the options
      ...(campos.multipla === true ? { multipla: true as const } : {}),
      // (CONTRATO_PEDIDOS 82) a question about the music offers the upload
      ...(campos.multipla !== true &&
      (campos.musica === true || PERGUNTA_DE_MUSICA.test(fold(texto)))
        ? { musica: true as const }
        : {})
    }
  })

  // (185) the question before the kind leads the card (the API's rule too)
  const primeira = lidas.findIndex(
    p => p.tipo === 'ideias' || p.tipo === 'roteiro'
  )

  return primeira > 0
    ? [lidas[primeira]!, ...lidas.filter((_, k) => k !== primeira)]
    : lidas
}

/**
 * (2026-12-06) `perguntar --nada "<reason>"`: the agent says the request and
 * the memory answer what a new video's card would ask. Kept in the mark
 * (`dispensado`, read by the gateway's hold and logged by the runner); never
 * when the length is owed or the looks wait for the answer's turn.
 */
export function dispensar(dir: string, texto: string): string {
  const marca = lerMarcaDoCartao(dir)

  if (marca?.semTipo)
    throw new UsageError(
      'O pedido ainda não diz o que fazer: nada se monta neste turno. Ofereça as ideias ({ "ideias": … }) ou o roteiro para ele aprovar ({ "roteiro": … }).'
    )

  if (!marca?.elementos && !marca?.duracao)
    return 'Nenhum cartão é devido neste turno: monte.'

  if (marca.duracao)
    throw new UsageError(
      'O pedido não diz quanto tempo o vídeo tem: essa pergunta não se dispensa. Pergunte com `perguntar`, incluindo { "duracao": [30, 60, 90] } e o que mais faltar.'
    )

  if (marca.visuais)
    throw new UsageError(
      'O pedido quer ver opções antes: elas vêm no turno da resposta ao cartão. Pergunte com `perguntar` o que falta deste vídeo.'
    )

  if (texto.length < DISPENSA_MIN)
    throw new UsageError(
      'Diga onde está cada resposta: perguntar --nada "o pedido diz sem legenda e com a música que mandou; a memória diz a fala como veio". Se alguma delas o pedido e a memória não dizem (legenda, música, a velocidade da fala, cartões e imagens enquanto ele fala), pergunte.'
    )

  writeFileSync(
    path.join(dir, CARTAO_ARQUIVO),
    JSON.stringify({
      ...marca,
      dispensado: { texto: texto.slice(0, 500), em: new Date().toISOString() }
    })
  )

  return [
    `Anotado: sem cartão neste pedido (${texto.slice(0, 200)}).`,
    'Monte. Na resposta, diga em uma frase o que você seguiu do pedido ou da memória (ex.: "Sem legenda e com a sua música, como você pediu.").'
  ].join('\n')
}

/** (192) How many models the card shows before "Ver todos". */
export const MODELOS_NO_CARTAO = 4

/**
 * (owner, 2026-12-20, CONTRATO_PEDIDOS 192: "como o agente vai decidir que
 * tipo de vídeo recomendar ali para o cliente escolher?") The 4 models of the
 * card: the agent's, in its order, held to what is true of every card:
 * - only what this order can have, each once; fewer than 4 are completed by
 *   the order of the house;
 * - the account's last model is one of them;
 * - they are never all of one family (there has to be something to compare);
 * - one that spends more is never the first ("Escolhe você" makes the first).
 * Whatever comes in, 4 go out (or all, when the order can have fewer).
 * (197) The styles of one kind of piece go by the same rule; a kind with one
 * family (a logo, a mascot) has no other to bring in.
 */
export function quatroModelos(
  pedidos: readonly string[],
  { podem, ultimo }: Pick<ModelosDoCartao, 'podem' | 'ultimo'>
): string[] {
  const de = new Map(podem.map(modelo => [modelo.id, modelo]))
  const familia = (id: string | undefined) => de.get(id ?? '')?.familia
  const todos = [
    ...new Set([...pedidos.filter(id => de.has(id)), ...de.keys()])
  ]
  const primeiro = todos.findIndex(id => !de.get(id)?.gasta)

  if (primeiro > 0) todos.unshift(...todos.splice(primeiro, 1))

  const quatro = todos.slice(0, MODELOS_NO_CARTAO)
  // whose place may be taken: the last one, never the first nor the account's
  const troca = (novo: string) => {
    for (let i = quatro.length - 1; i > 0; i--)
      if (quatro[i] !== ultimo) {
        quatro[i] = novo

        return
      }
  }

  if (ultimo && de.has(ultimo) && !quatro.includes(ultimo)) troca(ultimo)

  if (quatro.every(id => familia(id) === familia(quatro[0]))) {
    const outra = todos.find(id => familia(id) !== familia(quatro[0]))

    if (outra) troca(outra)
  }

  return quatro
}

/** (192) `--modelos a,b,c,d` (or `--modelos=a,b,c,d`; 197, `--estilos`) out of the arguments, wherever it came. */
export function tirarModelos(argv: readonly string[], chave: string = MODELOS) {
  const resto: string[] = []
  const modelos: string[] = []
  let disse = false
  const ler = (lista: string) =>
    modelos.push(...lista.split(/[\s,]+/).filter(Boolean))

  for (let i = 0; i < argv.length; i++) {
    const parte = argv[i]!

    if (parte.startsWith(`${chave}=`)) ler(parte.slice(chave.length + 1))
    else if (parte === chave) {
      // ("a, b, c" with no quotes comes in pieces)
      do ler(argv[++i] ?? '')
      while (/^[\w,]+$/.test(argv[i + 1] ?? ''))
    } else {
      resto.push(parte)
      continue
    }

    disse = true
  }

  return { argv: resto, modelos: disse ? modelos : null }
}

/** (192, 197) What a card of ideas reads in an order that already says what it makes. */
const IDEIAS_NUM_VIDEO =
  'Este pedido já diz o que fazer: as ideias vão como as opções de uma pergunta comum, no mesmo cartão com o que mais falta: { "pergunta": "Qual ideia você quer?", "opcoes": ["<até 40>", "<até 40>"] }. O item { "ideias": … } é só do pedido que não diz o que criar.'

/** (192) A question or a box about the caption: the look question has it, with its examples. */
const DA_LEGENDA =
  /(^| )(legendas?|legendad[oa]s?|subtitul[oa]s?|captions?|subtitles?)( |$)/

/** (198) The scripts that make a video somebody picks the model of. */
const ROTEIROS_DE_VIDEO = new Set(['video', '3d'])

/**
 * (owner, 2026-12-21, CONTRATO_PEDIDOS 198: "eu esperava que nosso editor
 * perguntasse, que tipo de 3D você quer?") The 3D ones: what the four of a 3D
 * script's card are picked from ("Ver todos" still has every model). A mark
 * that says none (a station of before) offers all.
 */
function soEm3d(modelos: ModelosDoCartao): ModelosDoCartao {
  const podem = modelos.podem.filter(modelo => modelo.tres)

  return podem.length ? { ...modelos, podem } : modelos
}

/** (198) What `perguntar --modelos` with no id answers in a turn of change. */
export const listaDaTroca = ({ podem }: ModelosDoCartao) =>
  [
    'Os estilos que este vídeo pode ter:',
    ...podem.map(
      ({ id, nome, serve, gasta }) =>
        `- ${id} (${nome}): ${serve ?? ''}${gasta ? ' (gasta mais créditos)' : ''}`
    ),
    'Mande os 4 que mais combinam com o que este vídeo conta e com o que ele disse agora, do que mais combina para o que menos: perguntar --modelos <id>,<id>,<id>,<id>. Ele escolhe vendo cada um em movimento, e o vídeo é refeito no próximo turno.',
    `Ele já disse com palavras qual destes quer? Não pergunte: refaça o vídeo inteiro numa peça nova (projeto peca nova … --modelo <id>) com a skill dele, aproveitando o texto, a narração e a música, e tire a antiga. As skills: ${podem.map(({ id, skill }) => `${id} = estilos/${skill}/SKILL.md`).join('; ')}.`
  ].join('\n')

/**
 * (CONTRATO_PEDIDOS 192) The card with the model question, when the station's
 * mark owes it: added here, at the end, whatever the agent asked, with the 4
 * models ({@link quatroModelos} of the agent's `modelos`). Not on a
 * card of ideas (nobody knows yet if it is a video; an order that already is
 * one has its ideas as a plain question), only on a script's that makes a
 * video. A caption among the agent's questions would be asked twice,
 * with answers that may disagree: refused, saying how to write it.
 */
export function comAparencia(
  perguntas: WorkerQuestion[],
  marca: MarcaDoCartao | null,
  modelos: readonly string[] = []
): WorkerQuestion[] {
  if (!marca?.aparencia) return perguntas

  // the order already is a video: a card of ideas alone would end the round
  // with no length and no model asked, and the next turn owes neither
  if (!marca.semTipo && perguntas.some(p => p.tipo === 'ideias'))
    throw new UsageError(IDEIAS_NUM_VIDEO)

  const roteiro = perguntas.find(p => p.tipo === 'roteiro')

  if (
    perguntas.some(p => p.tipo === 'ideias' || p.tipo === 'aparencia') ||
    (roteiro && !ROTEIROS_DE_VIDEO.has(roteiro.peca ?? '')) ||
    (marca.semTipo && !roteiro)
  )
    return perguntas

  for (const p of perguntas)
    if (
      !p.tipo &&
      [p.texto, ...p.opcoes.map(o => o.texto)].some(dito =>
        DA_LEGENDA.test(fold(dito))
      )
    )
      throw new UsageError(
        `Tire a legenda de "${p.texto}": o cliente escolhe a legenda (e se quer uma) vendo os exemplos, na escolha do modelo que a estação já põe neste cartão. Sobrou uma caixinha só? Vire uma pergunta de duas opções: { "pergunta": "Música de fundo?", "opcoes": ["Com música", "Sem música"], "musica": true }.`
      )

  // (198) a question whose every option is the name of a model is this same
  // question in words: it leaves, the one that shows them moving stays
  const nomes = new Set(marca.modelos?.podem.map(({ nome }) => fold(nome)))
  const repetida = (p: WorkerQuestion) =>
    !p.tipo &&
    p.opcoes.length > 1 &&
    p.opcoes.every(({ texto }) => nomes.has(fold(texto)))

  return [
    ...perguntas.filter(p => !repetida(p)),
    {
      id: `q${perguntas.length + 1}`,
      texto: PERGUNTA_DE_APARENCIA,
      opcoes: [],
      tipo: 'aparencia',
      ...(marca.modelos
        ? {
            modelos: quatroModelos(
              modelos,
              roteiro?.peca === '3d' ? soEm3d(marca.modelos) : marca.modelos
            ),
            ...(marca.modelos.fora.length ? { fora: marca.modelos.fora } : {})
          }
        : {})
    }
  ]
}

/** (197) A question of the agent's about the look: the style question is it, with its examples. */
const DO_ESTILO = /(^| )(estilos?|visual|style|look|simbolo|symbol)( |$)/

/**
 * (CONTRATO_PEDIDOS 197) The card with one style question for each kind of
 * piece the station's mark owes, at the end, whatever the agent asked: up to
 * 4 of its `estilos` of that kind ({@link quatroModelos}), completed by the
 * house's. In an order that does not know what it makes, only with the script
 * of an image. A question of the agent's about the style would be asked twice:
 * refused.
 */
export function comEstilos(
  perguntas: WorkerQuestion[],
  marca: MarcaDoCartao | null,
  pedidos: readonly string[] = []
): WorkerQuestion[] {
  const deve = marca?.estilos ?? []

  if (!deve.length) return perguntas

  if (!marca?.semTipo && perguntas.some(p => p.tipo === 'ideias'))
    throw new UsageError(IDEIAS_NUM_VIDEO)

  if (
    marca?.semTipo &&
    perguntas.find(p => p.tipo === 'roteiro')?.peca !== 'imagem'
  )
    return perguntas

  // (2026-12-22) or in other words, with the styles' own names as its
  // options (the eval's N9: "Qual logo combina com a clínica?" offering
  // "Um símbolo", "A inicial", "Só o nome")
  const nomes = new Set(
    deve.flatMap(({ podem }) => podem.map(estilo => fold(estilo.nome)))
  )
  const comOsNomes = (p: WorkerQuestion) =>
    p.opcoes.filter(opcao => nomes.has(fold(opcao.texto))).length >= 2

  for (const p of perguntas)
    if (!p.tipo && (DO_ESTILO.test(fold(p.texto)) || comOsNomes(p)))
      throw new UsageError(
        `Tire a pergunta "${p.texto}": o estilo o cliente escolhe vendo os exemplos, na escolha que a estação já põe neste cartão (perguntar --estilos <os 4>).`
      )

  return [
    ...perguntas,
    ...deve
      .filter(({ de }) => Object.hasOwn(PERGUNTAS_DE_ESTILO, de))
      .map((dele, k) => {
        const estilos = quatroModelos(pedidos, dele)

        return {
          id: `q${perguntas.length + k + 1}`,
          texto: PERGUNTAS_DE_ESTILO[dele.de]!,
          opcoes: estilos.map(id => ({
            id,
            texto: dele.podem.find(estilo => estilo.id === id)!.nome
          })),
          tipo: 'estilo' as const,
          de: dele.de,
          estilos,
          ...(dele.monta ? { monta: dele.monta } : {})
        }
      })
  ]
}

/** (CONTRATO_PEDIDOS 215) The account's piece the request talks about without attaching it. */
export const IGUAL = '--igual'

/** (215) `--igual <id>` out of the arguments, wherever it came. */
export function tirarIgual(argv: readonly string[]) {
  const onde = argv.findIndex(
    parte => parte === IGUAL || parte.startsWith(`${IGUAL}=`)
  )

  if (onde < 0) return { argv: [...argv], igual: null }

  const junto = argv[onde]!.slice(IGUAL.length + 1)
  const igual = (junto || argv[onde + 1] || '').trim()

  if (!/^(vid|img)_[A-Za-z0-9]+$/.test(igual))
    throw new UsageError(
      `${IGUAL} é o id de uma peça que a conta já fez (vid_… ou img_…), como está em conta/CONTEXTO.md`
    )

  return {
    argv: [...argv.slice(0, onde), ...argv.slice(onde + (junto ? 1 : 2))],
    igual
  }
}

/** (215) The card with that piece marked, on the question a piece of its kind answers. */
export function comIgual(
  perguntas: WorkerQuestion[],
  igual: string | null
): WorkerQuestion[] {
  if (!igual) return perguntas

  const leva = (p: WorkerQuestion) =>
    igual.startsWith('vid_')
      ? p.tipo === 'aparencia'
      : p.tipo === 'estilo' && p.de === 'post'

  if (!perguntas.some(leva))
    throw new UsageError(
      `este cartão não leva a escolha de ${igual.startsWith('vid_') ? 'um vídeo' : 'um post'}: mande sem ${IGUAL}`
    )

  return perguntas.map(p => (leva(p) ? { ...p, igual } : p))
}

/** (192) The fewest words of the customer `--sem-visual` takes. */
const PALAVRAS_DO_CLIENTE = 2

/** (192) The most words `--sem-visual` takes: the ones that say it, never the whole request. */
const PALAVRAS_DO_VISUAL = 10

/** (192) What the customer's words may ask for besides a model of the house. */
const SEM_MODELO = {
  corte:
    'só cortar a gravação, sem nada por cima, nem legenda ("edita esse vídeo" não é só cortar)',
  dublagem: 'só dublar, sem mudar mais nada',
  // (owner, 2026-12-22, `ped_11b26d71…`: "em formato tela divida" went as
  // `outro` and the customer saw no example) a layout is not a look
  outro:
    'um visual que ele descreve (de que traço, material ou cores tudo é feito) ou mostra num exemplo, e não é nenhum dos modelos; que imagens entram, onde cada coisa fica no quadro, o corte, o zoom e a velocidade não são visual: o modelo entra dentro deles, e quem escolhe é ele'
} as const

/**
 * (197) The most words `--sem-visual foto` takes: what changes in his own
 * file is often the whole request. (2026-12-22, eval of the 0.1.24 batch: "coloca
 * ele num consultório, com a mesa na frente e uma estante atrás", 13 words, was
 * refused at 10 in 15 of 15 rounds, and the refusal sent 3 to the styles; "coloca
 * essas duas logos lado a lado, com um x no meio, pra anunciar a parceria", 15,
 * in 7 of 12 of the rounds that asked.)
 */
const PALAVRAS_DA_FOTO = 20

/**
 * (197) The same for what is not a video, and the kinds each one is about.
 * `nota` goes only in the list to pick from, never in a refusal: there it read
 * as "this has a style" and sent the agent to the styles (the same eval).
 */
const SEM_ESTILO: Record<
  string,
  { dito: string; nota?: string; tipos?: string[]; palavras?: number }
> = {
  foto: {
    dito: 'só a foto, a arte ou as logos que ele mandou, mudadas ou juntadas do jeito que ele diz (tirar o fundo, trocar uma cor, vetorizar, juntar numa só)',
    nota: 'uma peça nova com elas dentro tem estilo',
    palavras: PALAVRAS_DA_FOTO
  },
  existe: {
    dito: 'usar a logo ou o mascote que ele já tem, sem criar outro',
    tipos: ['logo', 'mascote']
  },
  outro: {
    dito: 'um jeito que ele descreve ou mostra e não é nenhum dos estilos'
  }
}

/**
 * (197) `--sem-visual` about a style: the kinds the words settle, or null when
 * `oQue` is not about one. With more than one kind owed, `foto`, `existe` and
 * `outro` say which: `outro:logo`.
 */
function tiposDitos(marca: MarcaDoCartao, oQue: string): string[] | null {
  const deve = marca.estilos ?? []
  const doEstilo = deve.find(({ podem }) => podem.some(e => e.id === oQue))

  if (doEstilo) return [doEstilo.de]

  const [motivo, qual] = oQue.split(':') as [string, string | undefined]
  const sem = Object.hasOwn(SEM_ESTILO, motivo) ? SEM_ESTILO[motivo] : undefined

  if (!sem) return null

  const cabem = deve
    .map(({ de }) => de)
    .filter(de => !sem.tipos || sem.tipos.includes(de))

  if (qual) return cabem.includes(qual) ? [qual] : null

  // (in an order with a video, `outro` alone is the video's, as before)
  return cabem.length === 1 && !(motivo === 'outro' && marca.aparencia)
    ? cabem
    : null
}

/** (197) What `--sem-visual` may say of the styles still owed, one per line. */
const opcoesSemEstilo = (marca: MarcaDoCartao) => {
  const deve = (marca.estilos ?? []).map(({ de }) => de)
  const cabem = (tipos?: string[]) =>
    deve.filter(de => !tipos || tipos.includes(de))

  return Object.entries(SEM_ESTILO).flatMap(([id, { dito, nota, tipos }]) => {
    const dele = cabem(tipos)
    const diz = nota ? `${dito}; ${nota}` : dito

    return dele.length === 1 && !(id === 'outro' && marca.aparencia)
      ? [`- ${id}: ${diz}`]
      : dele.map(de => `- ${id}:${de}: ${diz}`)
  })
}

/** (197) The style named by the words is the order's, as if it was picked on the card. */
function guardarEstiloDito(dir: string, de: string, id: string) {
  const arquivo = path.join(dir, ...ESTILOS_ARQUIVO.split('/'))
  let antes: object = {}

  try {
    antes = JSON.parse(readFileSync(arquivo, 'utf8')) ?? {}
  } catch {}

  mkdirSync(path.dirname(arquivo), { recursive: true })
  writeFileSync(arquivo, JSON.stringify({ ...antes, [de]: id }))
}

/** (2026-12-26, CONTRATO_PEDIDOS 231) The same for a video's model: the next turn's PEDIDO.md says how it is made. */
function guardarModeloDito(dir: string, modelo: string) {
  const arquivo = path.join(dir, ...VISUAL_ARQUIVO.split('/'))

  mkdirSync(path.dirname(arquivo), { recursive: true })
  writeFileSync(arquivo, JSON.stringify({ modelo, dito: true }))
}

/**
 * (CONTRATO_PEDIDOS 192, 200) `perguntar --sem-visual <o que> "<the customer's
 * words>"`: the request itself says how the video looks, or asks for
 * something with no look to pick. Two proofs: WHAT the words ask for (one of
 * the order's models, `corte`, `dublagem`, `outro`), and the words, which
 * have to be in the request. (Measured: with the words alone, the agent once
 * quoted a whole request that said nothing of the look.) The mark then owes
 * no model question.
 */
export function semVisual(dir: string, oQue: string, trecho: string): string {
  const marca = lerMarcaDoCartao(dir)
  const estilos = marca?.estilos ?? []

  if (!marca?.aparencia && !estilos.length)
    return 'Este cartão já não leva a escolha do modelo: siga.'

  // (197) the words are about what is not a video
  const tipos = tiposDitos(marca!, oQue)
  const estilo = estilos.flatMap(({ podem }) => podem).find(e => e.id === oQue)
  const podem = (marca!.aparencia && marca!.modelos?.podem) || []
  const modelo = podem.find(m => m.id === oQue)
  const fora =
    marca!.aparencia && marca!.modelos?.fora.some(m => m.modelo === oQue)
  const comoPergunta = tipos
    ? 'perguntar --estilos <os 4>'
    : 'perguntar --modelos <os 4>'

  if (fora)
    throw new UsageError(
      `o modelo "${oQue}" precisa de alguém falando (uma gravação ou um clone com rosto), e este pedido não tem. Quem escolhe é o cliente, entre os que dão: perguntar --modelos <os 4>.`
    )

  if (
    !tipos &&
    !modelo &&
    !(marca!.aparencia && Object.hasOwn(SEM_MODELO, oQue))
  )
    throw new UsageError(
      [
        'diga primeiro o que as palavras dele pedem: perguntar --sem-visual <o que> "<as palavras dele>". Um de:',
        ...(marca!.aparencia
          ? Object.entries(SEM_MODELO).map(([id, dito]) => `- ${id}: ${dito}`)
          : []),
        ...podem.map(m => `- ${m.id}: ${m.nome}`),
        ...opcoesSemEstilo(marca!),
        ...estilos.flatMap(({ podem }) =>
          podem.map(e => `- ${e.id}: ${e.nome}`)
        ),
        `O pedido não diz nenhum deles? Então não dispense: quem escolhe é ele, vendo os exemplos (${marca!.aparencia ? 'perguntar --modelos <os 4>' : 'perguntar --estilos <os 4>'}).`
      ].join('\n')
    )

  const dito = fold(trecho)
  const palavras = dito.split(' ').length
  const motivo = oQue.split(':')[0]!
  const teto =
    (tipos &&
      !estilo &&
      Object.hasOwn(SEM_ESTILO, motivo) &&
      SEM_ESTILO[motivo]!.palavras) ||
    PALAVRAS_DO_VISUAL

  if (
    palavras < PALAVRAS_DO_CLIENTE ||
    !` ${fold(marca!.pedido ?? '')} `.includes(` ${dito} `)
  )
    throw new UsageError(
      `"${trecho.slice(0, 120)}" não está no pedido. Copie daqui as palavras dele que dizem como ${tipos ? 'a peça é ("no estilo neon", "tira o fundo dessa foto")' : 'o vídeo é ("no estilo documentário", "só corta os silêncios")'}. Se ele não disse, não dispense: quem escolhe é ele, vendo os exemplos.`
    )

  if (palavras > teto)
    throw new UsageError(
      `copie só as palavras que pedem isso (até ${teto}), não o pedido inteiro. Nenhuma pede ${(estilo ?? modelo) ? `"${(estilo ?? modelo)!.nome}"` : tipos ? SEM_ESTILO[motivo]!.dito : SEM_MODELO[oQue as keyof typeof SEM_MODELO]}? Então não dispense: quem escolhe é ele, vendo os exemplos (${comoPergunta}).`
    )

  if (tipos) {
    const ficam = estilos.filter(({ de }) => !tipos.includes(de))
    const { estilos: _estilos, ...sem } = marca!

    if (estilo) guardarEstiloDito(dir, tipos[0]!, estilo.id)

    writeFileSync(
      path.join(dir, CARTAO_ARQUIVO),
      JSON.stringify({
        ...sem,
        ...(ficam.length ? { estilos: ficam } : {}),
        estilosDitos: {
          ...marca!.estilosDitos,
          ...Object.fromEntries(tipos.map(de => [de, trecho.slice(0, 300)]))
        }
      })
    )

    return [
      `Anotado: o pedido já diz isso ("${trecho.slice(0, 120)}"). O cartão não leva essa escolha.${estilo ? ` O estilo é ${estilo.nome}, do começo ao fim. ${estilo.como}` : ''}`,
      ficam.length || marca!.aparencia
        ? 'Ainda falta ele escolher o resto: siga com `perguntar`.'
        : marca!.elementos || marca!.duracao
          ? 'Pergunte o que mais faltar com `perguntar`, ou `perguntar --nada "<onde está cada resposta>"`.'
          : 'Siga.'
    ].join('\n')
  }

  // (200) `outro` is the way out with no model to check the words against, and
  // a layout still went by it ("formato tela divida", 3 in 30): the first time
  // the agent reads what a look is, beside its own words
  if (oQue === 'outro' && !marca!.outroLido) {
    writeFileSync(
      path.join(dir, CARTAO_ARQUIVO),
      JSON.stringify({ ...marca!, outroLido: true })
    )

    throw new UsageError(
      `confira antes: "outro" é ${SEM_MODELO.outro}. "${trecho}" diz de que traço, material ou cores o vídeo é feito, ou aponta um exemplo que ele mandou? Se diz, repita esta mesma chamada inteira. Se diz só o formato ou o que aparece, quem escolhe é ele: perguntar --modelos <os 4>, com as perguntas que faltam.`
    )
  }

  const {
    aparencia: _aparencia,
    pedido: _pedido,
    modelos: _modelos,
    outroLido: _outroLido,
    ...resto
  } = marca!

  writeFileSync(
    path.join(dir, CARTAO_ARQUIVO),
    JSON.stringify({
      ...resto,
      // (197) the styles still owed are checked against it too
      ...(estilos.length ? { pedido: marca!.pedido } : {}),
      visualDito: trecho.slice(0, 300)
    })
  )

  if (modelo) guardarModeloDito(dir, modelo.id)

  return [
    `Anotado: o pedido já diz como o vídeo é ("${trecho.slice(0, 120)}"). O cartão não leva a escolha do modelo.${modelo ? ` Crie a peça com \`--modelo ${modelo.id}\`.` : ''}`,
    marca!.elementos || marca!.duracao || estilos.length
      ? 'Pergunte o que mais faltar com `perguntar`, ou `perguntar --nada "<onde está cada resposta>"`.'
      : 'Siga.'
  ].join('\n')
}

/**
 * (2026-12-27) The model the request calls by its name ("no estilo A viagem da
 * ficha"), and the words that say it: the card would ask what he already said.
 * Only after "estilo" or "modelo" (many names are plain words: "Papel",
 * "Vidro"), the longest name there ("3D fofinho", not "3D"), and only when the
 * request names one: with two, or none, the customer picks.
 */
export function modeloNoPedido(marca: MarcaDoCartao | null) {
  if (!marca?.aparencia || marca.semTipo) return null

  const pedido = ` ${fold(marca.pedido ?? '')} `
  const achados = (marca.modelos?.podem ?? []).flatMap(({ id, nome }) =>
    ['estilo', 'modelo'].flatMap(antes => {
      const palavras = `${antes} ${fold(nome)}`

      return pedido.includes(` ${palavras} `) ? [{ id, nome, palavras }] : []
    })
  )
  const ditos = achados.filter(
    ({ palavras }) =>
      !achados.some(outro => outro.palavras.startsWith(`${palavras} `))
  )

  return new Set(ditos.map(({ id }) => id)).size === 1 ? ditos[0]! : null
}

/**
 * (owner, 2027-01-01, CONTRATO_PEDIDOS 266) The words leave the style to the
 * editor ("Escolhe você o estilo … e monta direto"): what the card would ask is
 * picked here, the agent's first of each kind, as "Escolhe você" on the card
 * does ({@link quatroModelos}: one that spends more is never it). Kept as the
 * order's, and the mark owes it no more. Every kind owed has to have a valid
 * id of the agent's: the house's order is never a choice made for the subject.
 */
export function escolherPorEle(
  dir: string,
  marca: MarcaDoCartao,
  modelos: readonly string[],
  estilos: readonly string[]
): string[] {
  const doVideo = marca.aparencia ? marca.modelos : undefined
  const deles = marca.estilos ?? []
  const falta = [
    ...(doVideo && !doVideo.podem.some(({ id }) => modelos.includes(id))
      ? [`${MODELOS} <id> (os ids em "Os modelos deste vídeo", no PEDIDO.md)`]
      : []),
    ...(deles.some(({ podem }) => !podem.some(({ id }) => estilos.includes(id)))
      ? [
          `${ESTILOS} <id>${deles.length > 1 ? `, um de cada tipo (${deles.map(({ de }) => de).join(', ')})` : ''} (os ids em "Os estilos", no PEDIDO.md)`
        ]
      : [])
  ]

  if (falta.length)
    throw new UsageError(
      `o cliente deixou o estilo com você: escolha o que mais combina com o assunto e diga qual, na mesma chamada: perguntar ${falta.join(' ')}. Nada disso vai para ele.`
    )

  const linhas: string[] = []

  if (doVideo) {
    const id = quatroModelos(modelos, doVideo)[0]!
    const nome = doVideo.podem.find(modelo => modelo.id === id)!.nome

    guardarModeloDito(dir, id)
    linhas.push(
      `O modelo do vídeo é ${nome}, escolhido por você: crie a peça com \`--modelo ${id}\`.`
    )
  }

  for (const dele of deles) {
    const id = quatroModelos(estilos, dele)[0]!
    const estilo = dele.podem.find(um => um.id === id)!

    guardarEstiloDito(dir, dele.de, id)
    linhas.push(
      `O estilo (${dele.de}) é ${estilo.nome}, escolhido por você, do começo ao fim. ${estilo.como}`
    )
  }

  const {
    aparencia: _aparencia,
    modelos: _modelos,
    estilos: _estilos,
    pedido: _pedido,
    ...resto
  } = marca

  writeFileSync(
    path.join(dir, CARTAO_ARQUIVO),
    JSON.stringify({
      ...resto,
      ...(doVideo ? { visualDito: DEIXOU_COM_VOCE } : {}),
      ...(deles.length
        ? {
            estilosDitos: {
              ...marca.estilosDitos,
              ...Object.fromEntries(
                deles.map(({ de }) => [de, DEIXOU_COM_VOCE])
              )
            }
          }
        : {})
    })
  )

  return linhas
}

/** (266) What the mark keeps in the place of the customer's words. */
const DEIXOU_COM_VOCE = 'o cliente deixou o estilo com o editor'

/** (CONTRATO_PEDIDOS 80) Whether the station's mark says this turn's card owes the duration question. */
export function devePerguntarDuracao(dir: string) {
  try {
    return (
      JSON.parse(readFileSync(path.join(dir, CARTAO_ARQUIVO), 'utf8'))
        ?.duracao === true
    )
  } catch {
    return false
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
      // what came is being read: the wait is only for a stdin that sends nothing
      clearTimeout(prazo)
    })
    process.stdin.on('end', fim)
    process.stdin.on('error', fim)
  })
}

/** The card as the runner reads it at the end, and the note that the order asked. */
function gravar(dir: string, nota: string, perguntas: WorkerQuestion[]) {
  mkdirSync(path.dirname(nota), { recursive: true })
  writeFileSync(
    path.join(dir, PERGUNTA_ARQUIVO),
    JSON.stringify({ perguntas }, null, 1)
  )
  // the order asked (the gateway's hold before the duration card lifts)
  writeFileSync(nota, JSON.stringify({ em: new Date().toISOString() }))
}

/** (192) What the agent reads of the models that went: its closing line has to match the card. */
function modelosDitos(
  perguntas: WorkerQuestion[],
  marca: MarcaDoCartao | null,
  pedidos: readonly string[] | null
): string[] {
  const foram = perguntas.find(p => p.tipo === 'aparencia')?.modelos
  // (197) the styles, by their names on the card
  const estilos = perguntas.flatMap(p =>
    p.tipo === 'estilo'
      ? [
          `O cliente vê um exemplo de cada estilo, nesta ordem: ${p.opcoes.map(o => o.texto).join(', ')}${(marca?.estilos?.find(({ de }) => de === p.de)?.podem.length ?? 0) > p.opcoes.length ? ' (e pode abrir todos)' : ''}. O que ele escolher vem no PEDIDO.md do próximo turno.`
        ]
      : []
  )

  if (!foram) return estilos

  const nome = (id: string) =>
    marca?.modelos?.podem.find(modelo => modelo.id === id)?.nome ?? id
  const mudou = pedidos?.length && pedidos.join() !== foram.join()

  return [
    `O cliente vê em movimento, nesta ordem: ${foram.map(nome).join(', ')} (e pode abrir todos). O que ele escolher vem no PEDIDO.md do próximo turno.${mudou ? ' A lista mudou um pouco da sua: entra o que dá para fazer neste pedido, o último modelo dele e pelo menos um de jeito diferente.' : ''}`,
    ...estilos
  ]
}

const FIM_DO_TURNO = [
  'Termine o turno AGORA: não rode mais nenhuma ferramenta e não monte nada.',
  'Responda com UMA frase curta, sem repetir as perguntas (ex.: "Antes de montar, escolha como o vídeo vai ser.").',
  'A resposta dele chega como a próxima mensagem deste pedido, nesta mesma conversa.'
]

if (import.meta.main) {
  await run('perguntar', USAGE, async (args: string[], env: Env) => {
    // (192) before anything reads the arguments: it goes with every way to ask
    // (215) and so does the piece the request talks about
    const { argv: semIgual, igual } = tirarIgual(args)
    const semModelos = tirarModelos(semIgual)
    const { modelos } = semModelos
    // (197) the styles, the same way
    const { argv, modelos: estilos } = tirarModelos(semModelos.argv, ESTILOS)
    const disseQuais = modelos !== null || estilos !== null
    const dir = workDir(env)
    const nota = path.join(dir, ...PERGUNTOU_ARQUIVO.split('/'))

    if (turnoDosVisuais(dir)) throw new ToolError('ja_mostrou', JA_MOSTROU)

    const lida = lerMarcaDoCartao(dir)
    // (198) in a turn of change the models go only when the agent says so
    const troca = modelos !== null && lida?.troca
    let marca: MarcaDoCartao | null = troca
      ? { ...lida, aparencia: true, modelos: troca }
      : lida

    if (troca && !modelos.length && !argv.length) {
      console.log(listaDaTroca(troca))

      return
    }

    // (198) ids it made up without seeing the list: this turn's PEDIDO.md has none
    const inventados = troca
      ? modelos.filter(
          id =>
            !troca.podem.some(modelo => modelo.id === id) &&
            !troca.fora.some(({ modelo }) => modelo === id)
        )
      : []

    if (troca && inventados.length)
      throw new ToolError(
        'uso',
        `não há modelo ${inventados.map(id => `"${id}"`).join(', ')}. E não pergunte o estilo com palavras: o cartão dos modelos já é essa pergunta.\n${listaDaTroca(troca)}`
      )

    // (192) the request's own words say how the video looks; (200) the
    // questions sent along on stdin are asked in the same call (C1: the voice
    // was dropped in silence, and the agent said the card had gone)
    let doVisual = ''

    if (argv[0] === SEM_VISUAL) {
      console.log(semVisual(dir, argv[1] ?? '', argv.slice(2).join(' ').trim()))
      doVisual = (await lerStdin()).trim()

      // (0.1.24 eval, VI18 #9 and #12) `[]` sent along is nothing sent along:
      // "vieram 0" right after "Anotado" read as the note refused
      if (!/^[[{]/.test(doVisual) || /^\[\s*\]$/.test(doVisual)) return

      marca = lerMarcaDoCartao(dir)
    }

    // (2026-12-27) the request names the model and the agent was going to ask it
    // again: said once, so that a name he mentions to refuse still gets the card
    const dito =
      !troca && argv[0] !== SEM_VISUAL && !marca?.ditoLido
        ? modeloNoPedido(marca)
        : null

    if (dito) {
      writeFileSync(
        path.join(dir, CARTAO_ARQUIVO),
        JSON.stringify({ ...marca!, ditoLido: true })
      )

      throw new UsageError(
        `o pedido já diz o estilo ("${dito.palavras}"), e o cartão ia perguntar de novo. Nada foi mandado. Rode perguntar --sem-visual ${dito.id} "${dito.palavras}", com as perguntas que faltam na mesma chamada. Só se ele citou esse nome para dizer que não quer: repita esta chamada.`
      )
    }

    // (266) the words leave the style to the editor: kept here, never asked;
    // what else the card asks goes on without it
    let escolhidos: string[] = []

    if (
      marca?.livre &&
      !troca &&
      !marca.semTipo &&
      (marca.aparencia || marca.estilos?.length)
    ) {
      escolhidos = escolherPorEle(dir, marca, modelos ?? [], estilos ?? [])
      console.log(escolhidos.join('\n'))
      marca = lerMarcaDoCartao(dir)
    }

    // (2026-12-20) `--nada` with questions on stdin too: the questions are
    // asked (V2 #10: `--modelos … --nada "…" <<'FIM'` with the two roles'
    // voices, and the card went with only the models)
    const junto = argv[0] === SEM_CARTAO ? (await lerStdin()).trim() : ''
    const comPerguntas = /^[[{]/.test(junto)
    const nada = argv[0] === SEM_CARTAO && !comPerguntas
    // (2026-12-06) the request and the memory answer what the card would
    // ask; (192) the look is still the person's: a card with only it
    const lido = comPerguntas
      ? junto
      : doVisual ||
        (argv.length || !disseQuais
          ? argv.join(' ').trim()
          : (await lerStdin()).trim())

    // (266) only the style came: nothing goes to the customer
    if (escolhidos.length && disseQuais && !nada && !lido) {
      console.log(
        marca?.elementos || marca?.duracao
          ? 'Nada foi para o cliente. Pergunte com `perguntar` só o que muda a peça e só ele sabe, ou `perguntar --nada "<onde está cada resposta>"`, e monte.'
          : 'Nada foi para o cliente: monte agora. Na resposta, diga em uma frase o estilo que você escolheu.'
      )

      return
    }

    const soOVisual =
      (nada || (disseQuais && !lido)) &&
      (marca?.aparencia === true || Boolean(marca?.estilos?.length)) &&
      !marca!.semTipo &&
      !marca!.duracao

    if (nada && !soOVisual) {
      console.log(dispensar(dir, argv.slice(1).join(' ').trim()))

      return
    }

    if (soOVisual) {
      const so = comIgual(
        comEstilos(
          comAparencia([], marca, modelos ?? []),
          marca,
          estilos ?? []
        ),
        igual
      )

      gravar(dir, nota, so)
      console.log(
        [
          marca!.estilos?.length
            ? 'Anotado. O cartão vai só com o que ele escolhe vendo os exemplos.'
            : 'Anotado. O cartão vai só com a escolha do modelo do vídeo.',
          ...modelosDitos(so, marca, modelos),
          ...FIM_DO_TURNO
        ].join('\n')
      )

      return
    }

    if (disseQuais && !lido && !marca?.aparencia && !marca?.estilos?.length)
      throw new UsageError(
        'este cartão não leva a escolha do modelo nem do estilo: o cliente já escolheu, ou não há peça nova para escolher (um vídeo novo, ou um carrossel, imagem, logo ou mascote novos). Mande só as perguntas, ou siga.'
      )

    const texto =
      lido || (argv.length || disseQuais ? '' : await lerStdin()).trim()

    if (!texto) throw new UsageError(SEM_LISTA)

    let entrada: unknown

    try {
      entrada = JSON.parse(texto)
    } catch (error) {
      throw new UsageError(
        `as perguntas não são um JSON válido (${(error as Error).message}). ${SEM_LISTA[0]!.toUpperCase()}${SEM_LISTA.slice(1)}`
      )
    }

    // (2026-12-02, CONTRATO_PEDIDOS 136) no limit of rounds: an order may
    // ask at any turn, as many times as it needs
    // (CONTRATO_PEDIDOS 175) the agent names the recording; the stills
    // come from its folder
    const lista = Array.isArray(entrada)
      ? entrada
      : (entrada as { perguntas?: unknown } | null)?.perguntas
    const comFotos = Array.isArray(lista)
      ? lista.map(item =>
          item && typeof item === 'object' && 'luz' in item
            ? comFotosDaLuz(item, env)
            : comFotosDasOpcoes(item, env)
        )
      : entrada
    const perguntas = comIgual(
      comEstilos(
        comAparencia(lerPerguntas(comFotos), marca, modelos ?? []),
        marca,
        estilos ?? []
      ),
      igual
    )
    const podem = linksQueNaoBaixaram(dir)

    for (const p of perguntas)
      if (p.tipo === 'link' && !podem.includes(p.arquivo ?? ''))
        throw new UsageError(
          podem.length
            ? `${p.arquivo} não é um link deste pedido que não baixou. Os que não baixaram: ${podem.join(', ')}`
            : 'nenhum link deste pedido deixou de baixar: tire o item { "link": … }'
        )

    // (owner, 2026-11-18) the card never offers the looks: they are shown
    // only when the request asks to see options first
    if (perguntas.some(p => p.tipo === 'visual'))
      throw new UsageError(
        'O cartão não oferece ver o visual antes: os visuais só aparecem quando o pedido pede para ver opções. Tire o { "visual": true }.'
      )

    // (CONTRATO_PEDIDOS 80) the station's mark: this card owes the length
    // (185: not the ideas' nor the script's card: the order does not know
    // what it makes yet, and a script says its own length)
    if (
      devePerguntarDuracao(dir) &&
      !perguntas.some(p => p.tipo === 'duracao') &&
      !antesDoTipo(perguntas)
    )
      throw new UsageError(
        perguntas.filter(p => !daEstacao(p)).length >=
        PERGUNTA_LIMITES.perguntas
          ? 'Falta a pergunta da duração (o pedido não diz quanto tempo o vídeo tem) e o cartão já tem 4 perguntas: tire a que menos muda a peça e inclua { "duracao": [30, 60, 90] }, com 2 a 4 durações em segundos que façam sentido para este pedido.'
          : 'Falta a pergunta da duração: o pedido não diz quanto tempo o vídeo tem. Inclua { "duracao": [30, 60, 90] } no cartão, com 2 a 4 durações em segundos que façam sentido para este pedido (um Reels: 30, 60, 90; um vídeo para o YouTube: 60, 180, 300).'
      )

    gravar(dir, nota, perguntas)

    console.log(
      [
        `${perguntas.length} ${perguntas.length === 1 ? 'pergunta anotada' : 'perguntas anotadas'}: o cliente recebe ${perguntas.length === 1 ? 'ela' : 'elas'} num cartão quando este turno terminar.`,
        ...(perguntas.some(p => p.tipo === 'voz' && !p.papel)
          ? [
              'A pergunta de voz mostra a ele as vozes da conta; a que ele escolher já vem pronta no próximo turno (`voz` fala com ela).'
            ]
          : []),
        ...(perguntas.some(p => p.tipo === 'voz' && p.papel)
          ? [
              'Cada pergunta de voz de um papel mostra a ele as vozes para aquele papel; a que ele escolher vem no próximo turno no PEDIDO.md ("As vozes deste pedido"), e `voz "<frase>" --quem "<papel>"` fala com ela.'
            ]
          : []),
        ...(perguntas.some(p => p.tipo === 'duracao')
          ? [
              'A duração que ele escolher vem no próximo turno como a duração pedida (PEDIDO.md).'
            ]
          : []),
        ...(perguntas.some(p => p.tipo === 'luz')
          ? [
              `O cartão mostra a gravação com cada luz (${perguntas
                .find(p => p.tipo === 'luz')!
                .opcoes.map(o => o.texto)
                .join(
                  ', '
                )}). A escolha dele vem no próximo turno: "Melhorar grátis" = projeto luz <os trechos dessa gravação> gratis; "Melhorar com IA" = projeto luz <os trechos dessa gravação> ia; "Manter como está" = nada muda.`
            ]
          : []),
        ...(perguntas.some(p => !p.tipo && p.opcoes.some(o => o.imagem))
          ? [
              'O cartão mostra a foto de cada opção, com o nome dela. A escolha dele vem no próximo turno pelo nome: guarde os arquivos como estão.'
            ]
          : []),
        ...(perguntas.some(p => p.tipo === 'link')
          ? [
              'O cartão do link oferece a ele subir o arquivo, tentar o link de novo ou seguir sem: o arquivo que chegar vem no próximo turno com a mesma etiqueta (entrada/ANEXOS.md).'
            ]
          : []),
        ...modelosDitos(perguntas, marca, modelos),
        'Termine o turno AGORA: não rode mais nenhuma ferramenta e não monte nada.',
        // (185) the script goes in the answer: it is what the card approves
        perguntas.some(p => p.tipo === 'roteiro')
          ? 'Responda com o roteiro, curto e numerado: é o que ele aprova no cartão. O que falta para montar (fotos, nomes) vai no roteiro, sem FALTOU.md; não repita as perguntas.'
          : 'Responda com UMA frase curta, sem repetir as perguntas (ex.: "Antes de seguir, preciso saber duas coisas.").',
        'A resposta dele chega como a próxima mensagem deste pedido, nesta mesma conversa.'
      ].join('\n')
    )
  })

  // stdin may still be open (a pipe nobody closes): the command is done
  process.exit()
}
