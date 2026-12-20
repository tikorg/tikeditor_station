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
  'num vídeo novo, quando o pedido ou a memória já dizem tudo o que o cartão perguntaria: perguntar --nada "<onde está cada resposta>"'
].join('\n     ')

/** The card the runner reads at the end of the turn (root of the work folder). */
export const PERGUNTA_ARQUIVO = 'PERGUNTA.json'
/**
 * The note that the order asked: in `dados/`, which every job of the order
 * restores. `aberta` (the runner's) = the job before ended with the card.
 */
export const PERGUNTOU_ARQUIVO = 'dados/perguntou.json'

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

/** The station's mark as `perguntar` and the gateway read it. */
export type MarcaDoCartao = {
  duracao?: true
  elementos?: true
  visuais?: true
  /** (185) The order does not know what it makes: no building call this job, card or not. */
  semTipo?: true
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

  if (lista.length < 1 || lista.length > L.perguntas)
    throw new UsageError(
      `são de 1 a ${L.perguntas} perguntas numa chamada só; vieram ${lista.length}. Fique com as que mudam a peça e decida o resto`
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

if (import.meta.main) {
  await run('perguntar', USAGE, async (argv: string[], env: Env) => {
    const dir = workDir(env)
    const nota = path.join(dir, ...PERGUNTOU_ARQUIVO.split('/'))

    if (turnoDosVisuais(dir)) throw new ToolError('ja_mostrou', JA_MOSTROU)

    // (2026-12-06) the request and the memory answer what the card would ask
    if (argv[0] === SEM_CARTAO) {
      console.log(dispensar(dir, argv.slice(1).join(' ').trim()))

      return
    }

    const texto = (argv.length ? argv.join(' ') : await lerStdin()).trim()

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
    const perguntas = lerPerguntas(comFotos)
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
        perguntas.length >= PERGUNTA_LIMITES.perguntas
          ? 'Falta a pergunta da duração (o pedido não diz quanto tempo o vídeo tem) e o cartão já tem 4 perguntas: tire a que menos muda a peça e inclua { "duracao": [30, 60, 90] }, com 2 a 4 durações em segundos que façam sentido para este pedido.'
          : 'Falta a pergunta da duração: o pedido não diz quanto tempo o vídeo tem. Inclua { "duracao": [30, 60, 90] } no cartão, com 2 a 4 durações em segundos que façam sentido para este pedido (um Reels: 30, 60, 90; um vídeo para o YouTube: 60, 180, 300).'
      )

    mkdirSync(path.dirname(nota), { recursive: true })
    writeFileSync(
      path.join(dir, PERGUNTA_ARQUIVO),
      JSON.stringify({ perguntas }, null, 1)
    )
    // the order asked (the gateway's hold before the duration card lifts)
    writeFileSync(nota, JSON.stringify({ em: new Date().toISOString() }))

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
