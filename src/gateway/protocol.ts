/**
 * The station gateway's wire protocol: what the order container says to the
 * gateway. Plan: `.claude/plans/tikeditor.md` (Ferramentas da estação, P5,
 * P6, the invariants table).
 *
 * Who talks:
 * - the commands in `container/tools/` (projeto, frame, voz, rosto,
 *   imagem, banco, galeria, avisar), run by the agent inside the order
 *   container;
 * - opencode itself, whose providers point at the LLM proxy paths below as
 *   their `baseURL` (`container/opencode/opencode.json`).
 * Stage 2 implements the server side in `src/gateway/`; this file is the
 * contract both sides read. Internal to this repo: never copied elsewhere.
 *
 * Wire:
 * - Base `$TIK_GATEWAY_URL` (in the container `http://gateway:8480`). The
 *   container's network reaches the gateway and nothing else.
 * - Auth: the job's token `$TIK_PEDIDO_TOKEN` in `authorization: Bearer …`
 *   (the tools, the OpenAI client) or `x-api-key` (the Anthropic client).
 *   The token names one job; it dies when the job ends (401 after). It is
 *   never a provider key: the real keys exist only in the gateway.
 * - Paths in bodies are {@link WorkPath}: relative to `/work`. The gateway
 *   reads and writes the job's own `/work` on the station (it has to: the
 *   stills are drawn from the project). Stage 2 MUST resolve every path with `realpath` and
 *   refuse one that leaves the job's folder (the agent can plant a symlink).
 * - A refused call (auth, validation) answers a
 *   4xx with {@link GatewayErrorBody} before anything streams. An accepted
 *   call answers 200 `application/x-ndjson`: {@link ToolLine}s, at least
 *   one every {@link GATEWAY_HEARTBEAT_SECONDS} (so no client or proxy
 *   times out on a 2-minute face), ending with exactly one `ok` or `erro`.
 * - Nothing in `mensagem` or `detalhe` names a model or a provider: the
 *   agent reads them and the customer may read what the agent writes.
 *
 * The bar (`progress.ts`, ARQUITETURA_UNICA 3.6): `transcricao` 0 to 10
 * (the runner, only with a recording), `edicao` 10 to 95 by the fraction
 * of what the order asks for that already has its piece (the `projeto`
 * tool, after every accepted change), `conferencia` 95 to 100 (the
 * runner). It never goes down. The chat's steps are the agent's own
 * (`projeto --passo`) and travel with the project's changes.
 *
 * Where the tools run: `voz`, `rosto`, `imagem` and `banco` call the
 * providers from the gateway. `frame` and `projeto tela nova` run the
 * engines in `container/render/` from the SAME image, against the job's
 * `/work`, outside the agent's container (a slot per machine), so the
 * minutes are measured by the station and not by the agent. Nothing is
 * rendered inside an order: a file is only made on "Baixar".
 */

import type { Step, StepState } from '../contracts/publico.ts'

/*
|--------------------------------------------------------------------------
| Shared values
|--------------------------------------------------------------------------
*/

export const GATEWAY_PORT = 8480

/** Environment of the order container. None of them holds a provider key. */
export const CONTAINER_ENV = {
  /** `http://gateway:8480`. */
  gatewayUrl: 'TIK_GATEWAY_URL',
  /** The job's token: authenticates the tools and opencode at the gateway. */
  jobToken: 'TIK_PEDIDO_TOKEN',
  /** `<provedor>/<modelo>` of the job's motor, for opencode's config. */
  opencodeModel: 'TIK_OPENCODE_MODEL',
  /** Where `/work` is (tests only; the container always uses `/work`). */
  workDir: 'TIK_WORK'
} as const

/**
 * The fixed path of a job's folder in the container. It never changes:
 * opencode's session is tied to the path it was born in (Fase 0).
 */
export const WORK_DIR = '/work'

/** The folders and files of `/work` (relative). AGENTS.md describes them. */
export const WORK_LAYOUT = {
  /** The product instructions (read only). */
  agents: 'AGENTS.md',
  /** The job's facts, written by the runner: what was asked, the clone, what the customer marked. */
  pedido: 'PEDIDO.md',
  /** Kept by the agent: what was asked, what changed, which files. */
  historico: 'HISTORICO.md',
  /** The customer's files + `ANEXOS.md` (tag → file). */
  entrada: 'entrada',
  /** The account's brand: `marca.json` + the logo. */
  conta: 'conta',
  /**
   * What the editor knows about the account (the company, what the customer
   * asked to forget, similar past orders, the first Galeria items), written
   * by the runner from `WorkerJob.contexto`. Data, never instructions.
   */
  contexto: 'conta/CONTEXTO.md',
  /** The account's memory, one note per line: the agent keeps it; the runner reads it at the end. */
  memoria: 'conta/MEMORIA.md',
  /** Where `galeria pegar <id>` puts a Galeria file (the only way one reaches `/work`). */
  galeria: 'entrada/galeria',
  // where `banco pegar` puts a stock file (+ `previas/` of the searches)
  banco: 'entrada/banco',
  /** What `pesquisa` found on the web: one `.md` per research, with its sources. */
  pesquisa: 'entrada/pesquisa',
  /** (2026-11-18) What `pesquisa imagem` brought: a product's candidate photos and a `.md` of their pages. */
  pesquisaImagens: 'entrada/pesquisa/imagens',
  /** (2026-11-24) What `pesquisa site` shot of a public site (up to 3 pictures) and its measured style (`.json`). */
  pesquisaSite: 'entrada/pesquisa/site',
  /** (2027-01-01) What `pesquisa video` downloaded: a fact's public videos, each with a `.md` of who published it. */
  pesquisaVideos: 'entrada/pesquisa/videos',
  /**
   * The chosen face's photo, to look at (`foto-<n>.<ext>`; every photo of
   * the clone when it has several, 2026-11-17). `rosto` never reads it.
   */
  clone: 'clone',
  /**
   * Every skill the account sees, at `estilos/<id>/` (read only; `<id>` =
   * `WorkerSkill.id`): `SKILL.md`, `GOSTO.md`, `referencias/`, `exemplo/`
   * and, in a few, `recursos/`. Knowledge only; the agent opens the ones
   * that help.
   */
  estilos: 'estilos',
  /** The order's project, written only by the `projeto` tool. */
  projeto: 'projeto.json',
  /** What is kept about each media between jobs (`gateway/projeto_dados.ts`). */
  dados: 'dados',
  /** The job's own copy of the library (`projeto tela nova`, `apoio`). */
  biblioteca: 'biblioteca',
  /** `frame` writes here. */
  quadros: 'quadros'
} as const

/** The gateway writes a line at least this often while a tool works. */
export const GATEWAY_HEARTBEAT_SECONDS = 15

/** One `voz` is one sentence: a longer text is refused (422). */
export const VOZ_MAX_CHARACTERS = 300

/** How long a command waits for its answer, in seconds. */
export const TOOL_TIMEOUT_SECONDS = {
  voz: 180,
  rosto: 40 * 60,
  frame: 300,
  galeria: 15 * 60,
  // one image at high quality takes 1–3 min at the provider
  imagem: 10 * 60,
  // a 4K clip of a few hundred MB from the bank
  banco: 15 * 60,
  // several searches and pages read at the provider: 30–60 s measured, 5 min of room
  pesquisa: 5 * 60,
  // (2027-01-01) a public video downloaded: the engine gives up at 9 min (`LINK_ENGINE_SECONDS`), the capture at 9 min 40
  pesquisaVideo: 11 * 60,
  // the line is judged before it reaches the customer
  avisar: 60,
  // the order's project: a change takes milliseconds; a media
  // the agent made goes up to the API inside the call (a treated recording)
  projeto: 30 * 60,
  // (2026-11-18) an hour of speech: its sound cut, sent and heard in the cloud
  transcrever: 20 * 60,
  // (2026-12-18, CONTRATO_PEDIDOS 188) a piece dubbed: the original brought (up to 30 min for a phone's 4K),
  // the takes, the check, and the lipsync window after window (37 s of video took ~8 min on 12-17)
  dublar: 90 * 60,
  // (2026-12-22, CONTRATO_PEDIDOS 205) 4 to 8 min a scene, three at a time
  trocar: 90 * 60,
  // (2026-12-26, CONTRATO_PEDIDOS 230) a still in ~1 min, a clip in 2 to 6
  plano: 40 * 60,
  // (2027-01-01, CONTRATO_PEDIDOS 264) the machine's start (~4 min), a wait for its turn, up to 240 frames
  cinema: 75 * 60
} as const

export const GATEWAY_ROUTES = {
  health: '/saude',
  voz: '/ferramentas/voz',
  rosto: '/ferramentas/rosto',
  frame: '/ferramentas/frame',
  galeria: '/ferramentas/galeria',
  imagem: '/ferramentas/imagem',
  banco: '/ferramentas/banco',
  // the web, searched and read by the station (2026-11-17)
  pesquisa: '/ferramentas/pesquisa',
  // (2027-01-01) a public video of a fact, downloaded (`pesquisa video <link>`)
  pesquisaVideo: '/ferramentas/pesquisa-video',
  avisar: '/ferramentas/avisar',
  // the order's editable project: the agent's one way to write it (2026-11-10)
  projeto: '/ferramentas/projeto',
  // (2026-11-18) the words of a recording, who says each one, heard in the cloud
  transcrever: '/ferramentas/transcrever',
  // (2026-12-18, CONTRATO_PEDIDOS 188) a piece of video spoken in another language, the mouth following
  dublar: '/ferramentas/dublar',
  // (2026-12-22, CONTRATO_PEDIDOS 205) other clothes and another place at each snap of the fingers
  trocar: '/ferramentas/trocar',
  // (2026-12-26, CONTRATO_PEDIDOS 230) the shots of a filmed scene, the clone in them
  plano: '/ferramentas/plano',
  // (2027-01-01, CONTRATO_PEDIDOS 264) a 3D scene's frames on our cloud GPU
  cinema: '/ferramentas/cinema'
} as const

export type ToolName = Exclude<keyof typeof GATEWAY_ROUTES, 'health'>

/**
 * 2026-11-07: the container's opencode plugin asks here after every tool
 * call (`container/opencode/fila.ts`): `POST` with the job's token answers
 * `{mensagens: [{id, texto, em}]}`, the customer's messages the agent has
 * not read (now read). Not a tool: the agent never calls it.
 */
export const INBOX_ROUTE = '/fila'

/**
 * (2026-11-18) How long `/fila` waits for the API to confirm the messages
 * before handing them (one try): under the plugin's own clock
 * (`INBOX_TIMEOUT_MS` of `container/opencode/fila.ts`, 3 s), so an answer
 * never lands on a tool call that stopped waiting. No word in time: none
 * is handed, they wait for the next tool call.
 */
export const INBOX_CLAIM_TIMEOUT_MS = 2000

/**
 * The LLM proxy. opencode's `baseURL`s are `${TIK_GATEWAY_URL}/llm/openai/v1`
 * and `${TIK_GATEWAY_URL}/llm/anthropic/v1`; the gateway forwards
 * `/llm/<provider>/<rest>` to the provider's API at `/<rest>` with the real
 * key in place of the token. Rules (stage 2):
 * - only the job's motor model (`WorkerJob.motor.modelo`): any other model
 *   is 403 and logged;
 * - every response is measured (input, cached, cache write, output tokens;
 *   streamed answers included) into one `WorkerUsageLine` per call;
 * - the job's ceiling (`WorkerJob.teto`, 2026-10-28): past it a call waits
 *   while the runner asks the API for more (heartbeat `noTeto`); a higher
 *   ceiling lets it go, a pause answers 402 `E_TETO_DE_GASTO` (the job ends
 *   `pausado`, never fails for it);
 * - a provider refusal or error reaches the client as is (opencode needs
 *   it), but what the job reports outside says `E_GERACAO_FALHOU`.
 */
export const LLM_PROXY_PATHS = {
  openai: '/llm/openai',
  anthropic: '/llm/anthropic'
} as const

/*
|--------------------------------------------------------------------------
| Errors
|--------------------------------------------------------------------------
*/

export const GATEWAY_ERRORS = {
  /** 401: no token, an unknown one, or the job already ended. */
  invalidToken: 'E_TOKEN_INVALIDO',
  /** 422: the body does not match the route's request. */
  validation: 'E_VALIDACAO',
  /** 404: no such route on the gateway (or an LLM path a job may not call). */
  notFound: 'E_NAO_ENCONTRADO',
  /** 422: a path outside `/work`, missing, or of the wrong kind. */
  invalidPath: 'E_CAMINHO_INVALIDO',
  /** 422: `voz` got more than one sentence ({@link VOZ_MAX_CHARACTERS}). */
  sentenceTooLong: 'E_FRASE_LONGA',
  /** 422: `rosto` got an audio this job's `voz` did not make (or changed). */
  audioNotFromVoz: 'E_AUDIO_NAO_E_DA_VOZ',
  /**
   * (2026-11-18) 422: `rosto --audio` of a sentence a ROLE says (`voz
   * --quem`, this turn or an earlier one): the clone's face says only its
   * own voice's sentences.
   */
  audioOfRole: 'E_AUDIO_DE_PAPEL',
  /** 422: `rosto --de` of a file that is not an audio or video the customer attached to this job. */
  notAttachment: 'E_NAO_E_ANEXO',
  /** 409: the job has no voice or no face (a recorded video, an image, a clone of one part). */
  noClone: 'E_SEM_CLONE',
  /**
   * (owner, 2026-11-18, CONTRATO_PEDIDOS 80) 409: a building call before
   * the card, on an order that owes the duration question (`cartao.ts`).
   * Nothing runs; the agent asks with `perguntar`.
   */
  cardFirst: 'E_PERGUNTE_ANTES',
  /** 404: `galeria pegar` of an id that is not in this job's Galeria. */
  notInGallery: 'E_FORA_DA_GALERIA',
  /**
   * (2026-12-03, CONTRATO_PEDIDOS 137, slice 4) `galeria subir` refused:
   * 403 on our station (only the account's agent keeps files in the
   * Galeria), or the API's refusal in its words (a kind the Galeria does
   * not take, too big, the order no longer open). Nothing is kept.
   */
  galleryRefused: 'E_GALERIA_RECUSOU',
  /**
   * (2026-12-02, CONTRATO_PEDIDOS 137) 403: a paid tool, or an LLM call of
   * the station, on the account's agent (fase 1: no key of ours on the
   * customer's machine). Nothing runs, nothing is metered; the agent does
   * the order without it (`ferramentas_pagas.ts`).
   */
  paidTool: 'E_FERRAMENTA_PAGA',
  /** 402: the job reached its spending ceiling. */
  ceiling: 'E_TETO_DE_GASTO',
  /**
   * 409: `rosto` asked for more face than a job that creates may still make
   * (its face seconds are fixed: `JobEntry.faceIsFixed`). Nothing is spent
   * and the job goes on: the sentence goes with the voice over pictures.
   */
  faceUsedUp: 'E_ROSTO_ACABOU',
  /** In an `erro` line: the voice could not be made (nothing charged). */
  vozFailed: 'E_VOZ_FALHOU',
  /** In an `erro` line: the face could not be made (nothing charged). */
  rostoFailed: 'E_ROSTO_FALHOU',
  /** In an `erro` line: the Galeria file could not be brought (nothing written). */
  galleryFailed: 'E_GALERIA_FALHOU',
  /** In an `erro` line: the image could not be made (nothing written). */
  imageFailed: 'E_IMAGEM_FALHOU',
  /** In an `erro` line: the description was refused as content: describe it another way. */
  imageRefused: 'E_IMAGEM_RECUSADA',
  /** 409: this job already made {@link IMAGEM_MAX_PER_JOB} images. */
  imageLimit: 'E_IMAGEM_LIMITE',
  /** 409 (no bank of that tipo on the station) or an `erro` line: nothing written. */
  bancoFailed: 'E_BANCO_FALHOU',
  /** 404: `banco pegar` of a number or id this job's searches did not give. */
  notInBanco: 'E_FORA_DO_BANCO',
  /** (2026-11-29) The acervo already has a picture or scene close to the one asked: nothing generated. */
  acervoTem: 'E_ACERVO_TEM',
  /** In an `erro` line: the research could not be done (nothing written, nothing charged). */
  researchFailed: 'E_PESQUISA_FALHOU',
  /**
   * (2026-11-18) In an `erro` line: the cloud did not transcribe (nothing
   * charged). The `transcrever` command then transcribes on the machine.
   */
  transcriptionFailed: 'E_TRANSCRICAO_FALHOU',
  /** 409: this job already made {@link PESQUISA_MAX_PER_JOB} researches. */
  researchLimit: 'E_PESQUISA_LIMITE',
  /** 422: `projeto` refused the change (nothing written); the message says the block and why. */
  projectRefused: 'E_PROJETO_RECUSADO',
  /**
   * (2026-12-18, CONTRATO_PEDIDOS 188) `dublar`: a step of the dub could not
   * be done (the original not brought, the lipsync, an engine). What was
   * paid stays in the cache: the same call again pays nothing twice.
   */
  dubbingFailed: 'E_DUBLAGEM_FALHOU',
  /**
   * (188) `dublar`: the dub was checked and some sentences must be done again
   * (a take that does not fit its seconds, a wrong stressed syllable, words
   * skipped), each named. Nothing of the lipsync was paid.
   */
  dubbingRedo: 'E_DUBLAGEM_REFAZER',
  /** (2026-12-22, CONTRATO_PEDIDOS 205) `trocar`: a scene was not made. What was paid stays in the cache. */
  sceneSwapFailed: 'E_TROCA_FALHOU',
  /** (2026-12-26, CONTRATO_PEDIDOS 230) `plano`: a still or a clip was not made. What was paid stays in the cache. */
  shotFailed: 'E_PLANO_FALHOU',
  /** (2027-01-01, CONTRATO_PEDIDOS 264) `cinema`: the frames were not drawn (the scene's own error included, said in words). */
  sceneFailed: 'E_CENA_FALHOU',
  /** In an `erro` line: anything else that broke on the station. */
  internal: 'E_ESTACAO'
} as const

export type GatewayErrorCode =
  (typeof GATEWAY_ERRORS)[keyof typeof GATEWAY_ERRORS]

export type GatewayError = { codigo: GatewayErrorCode; mensagem: string }

export type GatewayErrorBody = { erro: GatewayError }

/*
|--------------------------------------------------------------------------
| The answer stream
|--------------------------------------------------------------------------
*/

/** A path relative to `/work`, POSIX, never absolute, never `..`. */
export type WorkPath = string

export type ToolLine<Result> =
  | {
      tipo: 'andando'
      /** 0–100 of this call, when known (render). */
      pct?: number
      /** pt-BR for the agent ("Na fila do render", "Frase 2 de 6"). */
      detalhe?: string
    }
  | { tipo: 'ok'; resultado: Result }
  | { tipo: 'erro'; erro: GatewayError }

/*
|--------------------------------------------------------------------------
| voz
|--------------------------------------------------------------------------
|
| `voz "<texto>" [--trecho]`: one sentence in the job's voice
| (`WorkerJob.voz`, never a voice the request names) as an audio MEDIA of
| the project: `midias/voz-<n>.mp3`, uploaded and written like any file
| the agent makes, its word times in `dados/falas.voz-<n>.json`.
| `--quem "<papel>" [--voz <id>]` (2026-11-18): the voice of a role of
| the order instead (`WorkerJob.papeis`, or the agent's pick among
| `vozesParaPapeis`); a role with no voice and no `--voz`, or a `--voz`
| another than the role's: 422 saying what to write.
| `--trecho`: also a trecho of it at the end of the video piece; the
| breath after it (0.2 s) is in its own audio. Content
| cache (P6): hash(texto, voice, settings) → the same bytes, the same
| media, `doCache: true`, cost 0. One usage line `voz` (characters).
|
*/

export type Palavra = {
  /** The word as written in `texto` (punctuation kept). */
  w: string
  /** Start and end, seconds from the start of the file. */
  s: number
  e: number
  /** (2026-11-18) Who says it in a transcription (`A`, `B`…); never on a `voz` sentence. */
  falante?: string
}

/** The sidecar `.json` of a `voz` file. */
export type FalaFile = {
  texto: string
  segundos: number
  palavras: Palavra[]
}

export type VozRequest = {
  texto: string
  /** Also a trecho of this audio at the end of the video piece (right after what it has). */
  trecho?: boolean
  /** The video piece of `trecho`, when the project has more than one. */
  peca?: string
  /**
   * (2026-11-17) The silence after THIS sentence, in seconds, at the end of
   * its own audio ({@link VOZ_PAUSA}). Absent = the breath between two
   * sentences; the last sentence of a section takes a longer one.
   */
  pausa?: number
  /**
   * (2026-11-18, CONTRATO_PEDIDOS 75) The ROLE that says it ("quem
   * pergunta", ≤ `ROLE_MAX_CHARACTERS`): its voice is the role's
   * (`WorkerJob.papeis`), never the order's. Absent = the main voice.
   */
  quem?: string
  /**
   * (2026-11-18) Only with `quem`, for a role with no voice yet: an `id` of
   * `WorkerJob.vozesParaPapeis`; the role keeps it for the rest of the turn.
   */
  voz?: string
}

/** `voz --pausa`: the breath after a sentence, at the end of its audio (s). */
export const VOZ_PAUSA = { padrao: 0.2, min: 0.15, max: 1.5 } as const

export type VozResult = {
  /** The audio media of the project (`voz-<n>`); null when the file was made and the project did not take it. */
  midia: string | null
  /** The mp3 in the job's folder (`midias/voz-<n>.mp3`). */
  arquivo: WorkPath
  segundos: number
  caracteres: number
  palavras: Palavra[]
  doCache: boolean
  /** The trecho `--trecho` created. */
  trecho: string | null
  /** What the project said, or the command that finishes by hand. */
  linhas: string[]
  /**
   * (2026-11-16) Who spoke: the name of the voice the sentence was said in
   * (the ready voice of the script's language, which may not be the one
   * PEDIDO.md names, or the clone's). Absent from a gateway of before.
   */
  voz?: string
  /** (2026-11-18) `--quem`: the role that said it, as the order writes it. */
  papel?: string
}

/*
|--------------------------------------------------------------------------
| rosto
|--------------------------------------------------------------------------
|
| `rosto --audio <mídia de voz> [--trecho <id>]`: the job's face
| (`WorkerJob.rosto`, from the gateway's own copy of the photo, never
| `/work/clone`) speaking that audio, 9:16 1080p, as a video MEDIA of the
| project (`midias/rosto-<áudio>.mp4`). The audio must be a file THIS
| job's `voz` wrote, unchanged (the gateway checks its sha256): the face
| only ever says the account's consented voice. The clip may open a little
| before the first word: the gateway measures where the speech starts
| inside it, writes the words to `dados/falas.<vídeo>.json` on the clip's
| clock and, with `--trecho <id>`, swaps that trecho's media for the clip
| with `de`/`ate` moved by that start (the piece's clock does not change).
| `rosto --de <anexo> --inicio <s> --fim <s> [--trecho]` (the dublagem,
| owner 2026-10-28: a clone that is only a face): the face says that
| stretch of an audio or video the customer attached to THIS job
| (`entrada/<file>`, its sha256 = the one downloaded at the claim), cut by
| the gateway itself (`midia.py` through the executor, from the gateway's
| own copy of the file, outside `/work`). `--trecho`: the clip as a new
| trecho at the end of the piece. Never any other sound. At most
| {@link DUBBING_MAX_SECONDS} a stretch.
| Content cache (P6): hash(audio, photo, model), kept by photo and by what
| it says (`cache.ts`). One usage line `rosto` (seconds); the ceiling's
| `rostoSegundos` counts both kinds. A clip that ends in no trecho of the
| project is not charged (the runner's `naoCobrar`).
| Detalhe "Frase N de M": N = the audio's place among the job's sentences
| (`voz` files and cuts, creation order), M = how many there are now. On
| failure the line is `erro` E_ROSTO_FALHOU and the gateway records a
| `rosto_falhou` failure for that sentence: its audio trecho stays, the
| agent covers it with a card or an image and says so (never a still
| photo talking).
| `--foto <n>` (2026-11-17, a clone with several photos, `WorkerJob.fotos`):
| the face of photo n of the clone, and from then on the job's photo (the
| next calls with no `--foto` speak from it too). A number the clone has no
| ready photo of: 422, nothing done. The usage line carries the photo's id
| (`WorkerUsageLine.foto`), the result its number (only when there are 2+).
|
*/

/** The longest stretch `rosto --de` cuts: one sentence. */
export const DUBBING_MAX_SECONDS = 30

export type RostoRequest = (
  | {
      /** An audio media this job's `voz` made (`voz-<n>`), or its file. */
      audio: string
    }
  | {
      /** An audio or video the customer attached, `entrada/<file>`. */
      de: WorkPath
      /** The stretch, seconds from the start of the file. */
      inicio: number
      fim: number
    }
) & {
  /**
   * With `audio`: the id of the trecho that plays that audio; its media
   * becomes the clip, the piece's clock untouched. With `de`: `true` puts
   * the clip as a new trecho at the end of the video piece.
   */
  trecho?: string | boolean
  /** The video piece of `trecho`, when the project has more than one. */
  peca?: string
  /** (2026-11-17) The number of the clone's photo to speak from (`clone/foto-<n>.…`); it stays the job's photo. */
  foto?: number
  /**
   * (2026-12-27, CONTRATO_PEDIDOS 234) The level of the clone's face; it stays
   * the job's, as `foto`. Never with `imagem`.
   */
  qualidade?: 'padrao' | 'fiel'
  /**
   * (2026-12-02) With `audio` only: a picture the `imagem` tool drew (a
   * drawn character in its scene, opaque) speaks instead of the clone's
   * photo (`desenhos.ts`: the station's record, then a look that it is a
   * drawn character, never a photo of a person). The job's face seconds as
   * any face; no photo id on the usage line.
   */
  imagem?: WorkPath
  /** (2026-12-02) With `imagem`: what the character does while it speaks (the face model's motion prompt). */
  gesto?: string
  /**
   * (2026-12-20, CONTRATO_PEDIDOS 190) Speaks from this look of the clone
   * (`imagem editar --visual`), found by its bytes; this call only, never with
   * `foto` nor `imagem`. (193) It becomes one more photo of the clone, and the
   * usage line names that one; the photo it was made from when it could not.
   */
  visual?: WorkPath
  /**
   * (2026-11-18, CONTRATO_PEDIDOS 78) With `audio`: a ROLE's sentence (`voz
   * --quem`) the clone listens to on camera before he says `audio`. The
   * face model gets it as silence; the clip plays it over that silence.
   * With `trecho`, that trecho (the answer's) and the role's right before
   * it become one trecho of the clip.
   */
  ouvindo?: string
}

export type RostoResult = {
  /** The video media of the project; null when the clip was made and the project did not take it. */
  midia: string | null
  /** The clip in the job's folder (`midias/rosto-….mp4`). */
  arquivo: WorkPath
  /** The clip's length. */
  segundos: number
  /** Where the speech starts inside the clip, and how long it is. */
  inicio: number
  fala: number
  frase: number
  de: number
  doCache: boolean
  /** The trecho that now plays the clip. */
  trecho: string | null
  linhas: string[]
  /** (2026-11-17) The number of the clone's photo that spoke; only when the clone has 2+. */
  foto?: number
}

/*
|--------------------------------------------------------------------------
| transcrever
|--------------------------------------------------------------------------
|
| (2026-11-18, CONTRATO_PEDIDOS 75) `transcrever <arquivo> <saida.json>`
| inside an order: the words of an audio or video of `/work`, each with
| who says it (`falante`: `A`, `B`…), heard in the cloud (the gateway cuts
| the sound with `midia.py fala` through the executor, sends it with the
| station's key and writes the answer, in `transcrever`'s shape, to
| `saida`). One usage line `transcricao` (seconds heard). The command
| falls back on the machine's own transcription when this fails, and
| never comes here with `--por-trechos` (each stretch alone stays local).
|
*/

export type TranscreverRequest = {
  /** The audio or video, in `/work`. */
  arquivo: WorkPath
  /** Where the transcription goes (`.json`, in `/work`). */
  saida: WorkPath
  /** `--ate`: only its first seconds are cut, sent and paid. */
  ate?: number
}

/*
|--------------------------------------------------------------------------
| dublar
|--------------------------------------------------------------------------
|
| (2026-12-18, CONTRATO_PEDIDOS 188) A COPY of a video piece spoken in
| another language with the mouth following (`src/gateway/tools/dublar.ts`).
| `dublar frases --peca <cópia> --para <idioma>` (free) writes the
| sentences the piece plays to `dados/dublagem/<peça>.json`; the agent
| writes each `traducao`; `dublar --peca <cópia>` makes the voice of each
| sentence, hears it back (a wrong stressed syllable stops it before any
| lipsync), lipsyncs the windows where someone speaks and swaps the
| recording of the copy's trechos for the dubbed one (same clock: nothing
| on the piece moves). Usage lines: `voz`, `transcricao`,
| and the lipsync as `imagem` with seconds (its model's name).
|
*/

export type DublarRequest =
  | { acao: 'frases'; peca: string; para: string }
  | { acao: 'fazer'; peca: string }

export type DublarResult = {
  /** What the agent reads: what was done, what to do next. */
  linhas: string[]
  /** `frases`: the file to fill. */
  arquivo?: WorkPath
  frases?: number
  /** `fazer`: the dubbed recordings (old media id → new). */
  midias?: Record<string, string>
  /** `fazer`: seconds of video lipsynced in this call (the cache's not counted). */
  segundosLipsync?: number
}

/*
|--------------------------------------------------------------------------
| trocar
|--------------------------------------------------------------------------
|
| (2026-12-22, CONTRATO_PEDIDOS 205) One take where, at each snap of the
| fingers, the person is in other clothes and another place while the speech
| goes on (`src/gateway/tools/trocar.ts`). `trocar cortes --peca <id>` (free)
| writes the scenes between the snaps to `dados/cenas/<peça>.json`; the agent
| writes what each one is; `trocar --peca <id>` makes them and swaps the
| recording of the piece's trechos for the new one (same clock). Usage line:
| `imagem` with the window's seconds (the model's name).
|
*/

export type TrocarRequest =
  | { acao: 'cortes'; peca: string }
  | { acao: 'fazer'; peca: string }

export type TrocarResult = {
  linhas: string[]
  /** `cortes`: the file to fill. */
  arquivo?: WorkPath
  cenas?: number
  /** `fazer`: the new recordings (old media id → new). */
  midias?: Record<string, string>
  /** `fazer`: seconds paid in this call (the cache's not counted). */
  segundosPagos?: number
}

/*
|--------------------------------------------------------------------------
| plano
|--------------------------------------------------------------------------
|
| (2026-12-26, CONTRATO_PEDIDOS 230) The shots of a FILMED scene
| (`src/gateway/tools/plano.ts`, the `cinema` style): the whole scene made as
| a film still, the order's clone in it, then moving. `preco` (free) says
| what the film costs and writes it down: nothing is paid before a LATER
| turn (the customer's answer). `foto` makes a still, `rosto` remakes only
| the head of one with the clone's photos, `viva` moves one, `boca` makes a
| clip say a sentence of the clone's voice. Usage line: `imagem`.
|
*/

/** (2027-01-01, CONTRATO_PEDIDOS 264) A 3D scene drawn on our cloud GPU (`src/gateway/tools/cinema.ts`); the `cinema` command asks it, never the agent by hand. */
export type CinemaRequest = {
  acao: 'desenhar'
  /** The scene's folder in one `.tar`. */
  pacote: string
  /** The scene's file inside it. */
  cena: string
  modo: 'prova' | 'filme'
  /** Frames from 1. */
  quadros: number[]
  largura: number
  altura: number
  semFundo: boolean
  /** Where the frames come back, in one `.tar`. */
  saida: string
}

export type CinemaResult = {
  /** Null = no frame was drawn. */
  saida: WorkPath | null
  /** What Blender said of the scene (`rodar.py`'s `montada`). */
  montada: Record<string, unknown> | null
  /** Seconds of each frame drawn. */
  tempos: number[]
  feitos: number
  /** Why it stopped before the last frame; '' = it did not. */
  aviso: string
}

/** Frames of one call: ~10 s of film. */
export const CINEMA_MAX_QUADROS = 240
export const CINEMA_MAX_QUADROS_PROVA = 12
export const CINEMA_MAX_PACOTE_BYTES = 300 * 1024 * 1024

export type PlanoRequest =
  | {
      acao: 'preco'
      quadros: number
      rostos: number
      segundos: number
      fala: number
    }
  | {
      acao: 'foto'
      descricao: string
      saida: string
      pessoa: boolean
      /** The clone's photo of `pessoa`, by number; null = the order's. */
      foto: number | null
      /** Shots of `plano` whose clothes, place and light stay. */
      como: string[]
      /** (2026-12-26, 232) A character's film, in one of the looks: nobody real is in it. */
      visual?: PlanoVisual | null
      /** Drawings of the account's characters who are in the shot (`imagem` made them). */
      personagens?: string[]
      formato: PlanoFormato
      nova: boolean
    }
  | {
      acao: 'rosto'
      quadro: string
      /** Where the person looks and the expression. */
      descricao: string
      /** A folder: the tries and `folha.jpg`. */
      saida: string
      quantas: number
      /** `x,y` (0 to 1): which face of the still. */
      perto: string | null
      /** One approved shot: the state of the face (dirt, frost, sweat) that stays. */
      como: string[]
      /** Pay although no photo of the clone is turned like the still, or its head is big for the body. */
      assimMesmo: boolean
      nova: boolean
    }
  | {
      acao: 'viva'
      quadro: string
      /** (2026-12-31, 263) The shot it ends on: one take from `quadro` to it, with no cut. */
      ate?: string | null
      descricao: string
      saida: string
      segundos: number
      /** Move a still whose head was measured big for the body. */
      assimMesmo: boolean
      /** A near face that could not be measured was compared by eye. */
      comparei: boolean
      /** (232) What a character says in the shot, and the role whose voice it is: never in a shot of the clone. */
      fala?: string | null
      quem?: string | null
      voz?: string | null
      /** The customer's words that he does not want to see the stills first; null = he sees them. */
      semMostrar: string | null
      nova: boolean
    }
  | { acao: 'boca'; video: string; audio: string; saida: string }

export const PLANO_FORMATOS = [
  'retrato',
  'feed',
  'quadrado',
  'paisagem'
] as const
export type PlanoFormato = (typeof PLANO_FORMATOS)[number]
export const PLANO_VISUAIS = [
  'filme3d',
  'bicho',
  'desenho3d',
  'massinha'
] as const
/** (2026-12-26, CONTRATO_PEDIDOS 232) The looks of a character's film. */
export type PlanoVisual = (typeof PLANO_VISUAIS)[number]
export const PLANO_MAX_PERSONAGENS = 3
/** One line of a character in one shot. */
export const PLANO_MAX_FALA = 90
export const PLANO_MIN_SEGUNDOS = 3
export const PLANO_MAX_SEGUNDOS = 10
export const PLANO_MAX_DESCRICAO = 2500
export const PLANO_MAX_COMO = 3
export const PLANO_MAX_TENTATIVAS = 4
/** Per job: the stills made and the seconds moved. */
export const PLANO_FOTOS_MAX_PER_JOB = 60
export const PLANO_SEGUNDOS_MAX_PER_JOB = 90

export type PlanoResult = { linhas: string[]; arquivos: WorkPath[] }

export type TranscreverResult = {
  saida: WorkPath
  segundos: number
  palavras: number
  frases: number
  /** How many voices were heard (1 = one person; 0 = nobody said a word). */
  falantes: number
}

/*
|--------------------------------------------------------------------------
| frame
|--------------------------------------------------------------------------
|
| `frame --peca <id> --segundos 1,5,9 | --folha | --bloco <id> [--tira]`:
| stills of a PIECE of the order's project, drawn from its data by the
| library (`container/render/projeto_quadros.mjs`), for the agent to LOOK
| at. Nothing is ever rendered inside an order: there is no other kind of
| still. `--peca` may be left out when the project has one piece.
| Writes into `quadros/`. `folha` = one still of each block once it rests;
| `bloco` = stills of that block (with `tira`, five across its entrance,
| to see what moves).
|
*/

export type FrameRequest = {
  /** The piece; null/absent = the project's only piece. */
  peca?: string | null
  /** Seconds on the piece's clock; null with `folha` or `bloco`. */
  segundos: number[] | null
  folha: boolean
  bloco?: string | null
  tira?: boolean
  /**
   * (2026-11-23, the agent's eyes on motion) A stretch of the video (seconds
   * of the piece, at most 6 s) as a strip of 6 stills a second on one sheet,
   * each with how much of the frame changed since the one before, and the
   * still stretches said in words.
   */
  movimento?: { de: number; ate: number } | { tudo: true } | null
  /** A slides piece: only this slide (absent = every slide). */
  slide?: string | null
  /** A slides piece: the picture as it is seen small (`youtube`: a thumbnail on YouTube's ground). */
  previa?: 'youtube' | null
  /** A piece that repeats (WP3c): the whole loop drawn and measured (the seam, the edge, the first frame). */
  laco?: boolean
  /** A piece that repeats (WP3c): the sticker's test (512 px, 500.000 bytes), no file kept. */
  figurinha?: boolean
  /**
   * (2026-11-20) A FILE of the project, not a piece: what it shows between
   * `de` and `ate` (its own seconds), or every stretch of it out of the
   * video (`fora`), on one sheet with the file's seconds written. Drawn from
   * the file's light copy in the folder, never from the original.
   */
  midia?: string | null
  de?: number | null
  ate?: number | null
  fora?: boolean
}

export type FrameResult = {
  arquivos: WorkPath[]
  /** What the stills measured (a text covered or cut, a card off the frame). */
  notas?: string[]
}

/*
|--------------------------------------------------------------------------
| projeto
|--------------------------------------------------------------------------
|
| `projeto <coisa> <verbo> …`: the agent's one way to write the order's
| editable project (`/work/projeto.json`, `src/contracts/projeto.ts`). One
| call = one change, validated and written whole, shown in the customer's
| editor at once with the step the agent names (`passo`).
|
| - `aplicar`: operations of `src/gateway/projeto_ops.ts`, all or nothing.
| - `ver`, `falas`, `conferir`: what the agent reads (nothing changes).
| - `dados`: what is kept about a media between jobs (its words, what
|   `tela` read, where the person is, its loudness), from a file of /work.
| - `midia`: a file the agent made (a cut of bank footage, a treated
|   recording, a song) enters the project; the station uploads it.
| Refused (422 E_PROJETO_RECUSADO): nothing was written; the message says
| the block and why.
*/

export type ProjetoRequest =
  | {
      comando: 'aplicar'
      ops?: Array<Record<string, unknown>>
      /** The operations as a JSON file of /work (a long list). */
      opsDe?: WorkPath | null
      passo?: string | null
    }
  | { comando: 'ver'; peca?: string | null }
  | {
      comando: 'falas'
      peca?: string | null
      midia?: string | null
      /** (2026-11-20) only what of each media is out of the video, and where it went back */
      fora?: boolean
    }
  | { comando: 'conferir'; peca?: string | null }
  | {
      comando: 'dados'
      tipo: 'falas' | 'tela' | 'pessoa' | 'volume'
      midia: string
      /** A JSON file of /work (`falas`, `tela`, `pessoa`). */
      arquivo?: WorkPath | null
      /** LUFS (`volume`). */
      valor?: number | null
    }
  | {
      comando: 'midia'
      arquivo: WorkPath
      nome?: string | null
      id?: string | null
      /** What the command measured of the file (ffprobe, in the container). */
      fatos: {
        tipo: 'video' | 'imagem' | 'audio' | 'fonte'
        duracao?: number | null
        largura?: number | null
        altura?: number | null
        lufs?: number | null
        /** A PNG or WebP with no pixel that is not opaque. */
        semTransparencia?: boolean | null
      }
      passo?: string | null
    }
  | { comando: 'arquivo'; midia: string }
  /** A screen the agent wrote in the order's project is registered (`projeto tela nova`). */
  | {
      comando: 'tela_nova'
      tela: string
      /** A ready screen of a skill's resources (a folder of /work), copied in first. */
      de?: WorkPath | null
      passo?: string | null
    }
  /**
   * (2026-12-21, CONTRATO_PEDIDOS 197) The drawing under the texts of a drawn
   * style's slides (`projeto cena`, `cena_do_slide.ts`): `{ pecas }` of the
   * slide named, or `{ "<slide>": { pecas } }`.
   */
  | {
      comando: 'cena'
      peca?: string | null
      slide?: string | null
      /** (224) a screen of the video as the ground (`slide_em_video.ts`) */
      tela?: string | null
      /** (224) the slide also moves / is a picture again */
      emVideo?: boolean
      parado?: boolean
      dados?: Record<string, unknown> | null
      dadosDe?: WorkPath | null
      passo?: string | null
    }
  /**
   * (2026-11-24, CONTRATO_PEDIDOS 105) The product's style of this order
   * (`projeto estilo`): read with no `valores`; set field by field
   * (`{ "cartao.canto": 24, "moldura": "celular" }`, null removes one) only
   * when the account has none of its own.
   */
  | { comando: 'estilo'; valores?: Record<string, unknown> | null }
  /**
   * (2026-11-24, CONTRATO_PEDIDOS 107) The brand this order uses
   * (`projeto marca`): with no `acao`, the one in force and the account's
   * list; `usar` switches the order to one of the account's (`alvo`: its
   * id, else its name); `nova` creates a brand in this job (`nome`, at most
   * 2 hex `cores`, the `site` it comes from, `principal` only when the
   * customer asked for it in words).
   */
  | {
      comando: 'marca'
      acao?: 'usar' | 'nova' | null
      alvo?: string | null
      nome?: string | null
      cores?: string[] | null
      site?: string | null
      /** (110) the brand's font, one of `WORKER_NEW_BRAND_FONTS` */
      fonte?: string | null
      /** (110) the brand's logo: a picture the customer sent, a path under `entrada/` */
      logo?: string | null
      principal?: boolean
    }

export type ProjetoResult = {
  /** What the command prints, in order. */
  linhas: string[]
  erros?: string[]
  avisos?: string[]
  /** `arquivo`: where the media's file is in /work, when the station knows. */
  arquivo?: WorkPath | null
}

/*
|--------------------------------------------------------------------------
| galeria
|--------------------------------------------------------------------------
|
| The account's Galeria (`WorkerJob.contexto.galeria`: uploads and past
| pieces, closest to the order first). The runner writes its first lines
| into `conta/CONTEXTO.md`; this tool answers the rest. Nothing is paid.
| - `galeria buscar <palavras>`: the items whose título, descrição or file
|   name have those words (accents and case aside), best first, at most
|   12 lines `id · tipo · título — descrição` (as CONTEXTO.md writes them).
| - `galeria pegar <id>`: the gateway downloads that item's signed url
|   (sha256 and size checked when the job gives them) into
|   `entrada/galeria/<título as a slug>.<ext>` and answers the path. The
|   url never reaches `/work` or the answer; the container has no network.
|   The gateway keeps what each job fetched (id, path, sha256): the runner
|   reports `FimRequest.usou` from it. The same id again answers the same
|   file. An id the job does not have: 404 E_FORA_DA_GALERIA.
| - (2026-12-03, CONTRATO_PEDIDOS 137, slice 4) `galeria subir <arquivo>
|   --titulo "…" --descricao "…"`, the account's agent only: an image, a
|   video or an audio of the job's folder kept in the account's Galeria
|   with those texts (`ToolDeps.subirNaGaleria`: the API's upload path, no
|   credit). The same bytes the account already keeps answer that item
|   (`existia`). On our station: 403 E_GALERIA_RECUSOU, nothing runs. The
|   API's refusal (kind, size, the order closed): E_GALERIA_RECUSOU with
|   its words.
|
*/

export type GaleriaRequest =
  | { acao: 'buscar'; palavras: string }
  | { acao: 'pegar'; id: string }
  | { acao: 'subir'; arquivo: WorkPath; titulo: string; descricao: string }

export type GaleriaResult =
  | {
      acao: 'buscar'
      /** At most 12, best first, ready to print. */
      linhas: string[]
      /** How many items matched (more than `linhas` when there are more). */
      total: number
    }
  | {
      acao: 'pegar'
      id: string
      arquivo: WorkPath
      /** `audio` only in the account's agent's Galeria (slice 4). */
      tipo: 'imagem' | 'video' | 'audio'
      bytes: number
      /** This job had already fetched it: the same file, not downloaded again. */
      jaEstava: boolean
      /**
       * (2026-12-11, CONTRATO_PEDIDOS 168) A video's scenes, one line each
       * ("12,0 a 31,0 s: …", the file's seconds); absent when none are made.
       */
      cenas?: string[]
    }
  | {
      acao: 'subir'
      /** The Galeria's id (`arq_…`). */
      id: string
      tipo: 'imagem' | 'video' | 'audio'
      titulo: string | null
      descricao: string | null
      /** The account already kept these bytes: that item, nothing new (its own texts). */
      existia: boolean
    }

/*
|--------------------------------------------------------------------------
| imagem
|--------------------------------------------------------------------------
|
| `imagem gerar "<descrição>" [--ref <arquivo>]… --saida <x.png>
| [--fundo transparente|opaco] [--tamanho quadrado|retrato|paisagem]`: one
| image drawn by the station's image model, the way `logos/mascot/gen.py`
| makes our cats. The container has no network: the gateway reads the
| references from the job's `/work` (realpath, ≤ {@link IMAGEM_MAX_REFS},
| png/jpg/webp), calls the provider with the station's key, and writes the
| PNG at `saida` (never under `entrega/`). Transparent: the alpha fixed and
| the image cropped to the drawing with 3% around it (`gen.py`'s finish);
| `transparente: false` = the provider drew a ground anyway (ask again).
| Paid: the tool meters the tokens into US$ itself and counts them against
| the job's ceiling (the contract has no `imagem` usage kind yet:
| `estilos/mascote/INTEGRACAO.md`). Refused as content: `E_IMAGEM_RECUSADA`;
| anything else from the provider: `E_IMAGEM_FALHOU` (a 429 / out of credit
| also raises the `credito_fornecedor` alert). At most
| {@link IMAGEM_MAX_PER_JOB} images per job (409 `E_IMAGEM_LIMITE`).
|
*/

export const IMAGEM_MAX_REFS = 5
export const IMAGEM_MAX_DESCRICAO = 4000
export const IMAGEM_MAX_PER_JOB = 30

export type ImagemRequest = {
  acao: 'gerar'
  descricao: string
  /** Reference images inside `/work` (the same character, a logo, a drawing). */
  refs: WorkPath[]
  /** `.png`, inside `/work`, not under `entrega/`. */
  saida: WorkPath
  fundo: 'transparente' | 'opaco'
  tamanho: 'quadrado' | 'retrato' | 'paisagem'
  /**
   * (2026-11-29) Generate even when the acervo already has a picture close
   * to this one (`E_ACERVO_TEM` listed them): the agent looked and none serves.
   */
  nova?: boolean
}

/*
| `imagem editar "<o que muda>" --foto <imagem> --cenario <qual> [--ref
| <arquivo>]… --saida <x.png>` (2026-11-24): the customer's photo (or art) with one thing
| changed and the rest as it is. The same model, route, cap, usage line and
| ceiling as `gerar`; the photo goes first among the references, the picture
| comes whole (opaque, never cropped) in the size nearest to the photo's
| shape, and the gateway says before the agent's words that only the asked
| change is made.
*/
export type ImagemEditarRequest = {
  acao: 'editar'
  /**
   * What changes, in the agent's words, then what `--cenario` says of the
   * place around (2026-12-19, the client's own words: `CENARIOS`).
   */
  descricao: string
  /** The picture being edited, inside `/work`. */
  foto: WorkPath
  /** Other pictures the change needs (the object to put in, the logo). */
  refs: WorkPath[]
  /** `.png`, inside `/work`, not under `entrega/`. */
  saida: WorkPath
  /**
   * (2026-12-20, CONTRATO_PEDIDOS 190) `foto` is a photo of the order's clone,
   * and what changes is what it wears, its glasses or the place: the real face
   * goes back over the drawing (`midia.py vestir`) and the station keeps the
   * picture as a look of that photo (`visuais.ts`), for `rosto --visual`. A
   * drawing the face does not fit is refused: nothing is written. Our station
   * only (never the account's agent).
   */
  visual?: boolean
  /** With `visual`, always (193): what it is, in the customer's words ("Blazer azul"): the photo's name in the clone. */
  nome?: string
  /** With `visual`: the change is on the face or the head (glasses, a cap): kept over the real face. */
  noRosto?: boolean
}

/**
 * (193) The contract's `WORKER_LOOK_NAME_MAX`, written here: this file rides in the order image without the
 * contract, so it takes only types from it (`tests/imagem_publica.test.ts` holds the two equal).
 */
export const NOME_DO_VISUAL_MAX = 40

/**
 * (193) `--nome` of a look as the API takes it: one line, 1 to
 * {@link NOME_DO_VISUAL_MAX} letters; null when it is not.
 */
export function nomeDoVisual(arg: unknown) {
  const nome = typeof arg === 'string' ? arg.trim().replace(/\s+/g, ' ') : ''

  return nome && [...nome].length <= NOME_DO_VISUAL_MAX ? nome : null
}

export const NOME_DO_VISUAL = `--visual leva --nome: o que muda, em até ${NOME_DO_VISUAL_MAX} letras e no idioma do cliente ("Blazer azul", "De óculos"). É o nome da foto no clone dele, se ele falar com esse visual.`

/*
| `imagem video "<a cena>" [--movimento "<como ela se mexe>"] [--formato
| paisagem|retrato] --saida <x.mp4>` (2026-11-21): a support clip MADE for
| the sentence when no bank has it (an anatomy render, a cell, a product in
| use): one still drawn from the description and animated for
| {@link IMAGEM_VIDEO_SEGUNDOS} s, 720p, no sound. The gateway writes the
| clip at `saida` and its still beside it (`<x>.jpg` or `.png`, to look at). Paid: one
| `imagem` usage line per clip (its seconds, the still inside), a fixed projection against the
| ceiling. At most {@link IMAGEM_VIDEO_MAX_PER_JOB} per job (the same 409).
*/
export const IMAGEM_VIDEO_MAX_PER_JOB = 8
export const IMAGEM_VIDEO_MAX_DESCRICAO = 1500
export const IMAGEM_VIDEO_MAX_MOVIMENTO = 500
export const IMAGEM_VIDEO_SEGUNDOS = 4

/*
| `imagem video "<o que acontece do primeiro ao último>" --quadro <img>
| --quadro <img> … [--segundos <n>] --saida <x.mp4>` (2026-12-20,
| CONTRATO_PEDIDOS 189; `tools/percurso.ts`): ONE clip that passes by the
| pictures in order, with no cut (the camera goes into the skin, the
| mechanism happens, it comes back out). The pictures are the agent's own,
| made and looked at first with `imagem gerar|editar`, so nothing is
| animated that nobody saw. 1080p, no sound, 30 frames a second with none
| repeated. At most {@link IMAGEM_PERCURSO_MAX_PER_JOB} per order.
*/
export const IMAGEM_PERCURSO_MAX_PER_JOB = 3
export const IMAGEM_PERCURSO_MIN_QUADROS = 2
/** The most measured (2026-12-20), and what one remote call may carry up. */
export const IMAGEM_PERCURSO_MAX_QUADROS = 5
/** The piece's seconds one clip may be asked for. */
export const IMAGEM_PERCURSO_MIN_SEGUNDOS = 3
export const IMAGEM_PERCURSO_MAX_SEGUNDOS = 6
/** Below this per picture-to-picture stretch, nothing has time to be seen. */
export const IMAGEM_PERCURSO_SEGUNDOS_POR_TRECHO = 1
/** With no `--segundos`: this much per stretch, inside the two limits. */
export const percursoSegundos = (quadros: number) =>
  Math.min(
    IMAGEM_PERCURSO_MAX_SEGUNDOS,
    Math.max(IMAGEM_PERCURSO_MIN_SEGUNDOS, 1.5 * (quadros - 1))
  )

export type ImagemVideoRequest = {
  acao: 'video'
  /** What the scene shows. */
  descricao: string
  /** How it moves (the camera, the thing); none = a slow push-in. */
  movimento?: string
  /** (absent with `peca`: the piece's own) */
  formato?: 'paisagem' | 'retrato'
  /**
   * (2026-12-11) A 3D scene's stretch made again from its own frames
   * (`tools/clipe_cena.ts`): the video piece, the piece's second it starts
   * on, and (optional) its card. `descricao` is then what happens there.
   */
  peca?: string
  em?: number
  cartao?: string
  /** `.mp4`, inside `/work`, not under `entrega/`. */
  saida: WorkPath
  /** (2026-11-29) Generate even when the acervo already has a close scene. */
  nova?: boolean
  /**
   * (2026-12-02) A drawn character the `imagem` tool made, opaque (its
   * scene), moving with no sound: no still is drawn, the clip starts from
   * it (`desenho_que_fala.ts` decides whether it may). `descricao` is then
   * what the character does. Never offered to nor kept public in the acervo.
   */
  de?: WorkPath
  /**
   * (2026-12-20, CONTRATO_PEDIDOS 189) The pictures one clip passes by, in
   * order (2 to 5, all standing or all lying): each made by the `imagem`
   * tool for this account. `descricao` is then what happens from the first
   * to the last; no `movimento`, `formato` (the pictures' own) nor `nova`.
   */
  quadros?: WorkPath[]
  /** With `quadros`: the clip's seconds in the piece (none = {@link percursoSegundos}). */
  segundos?: number
}

export type ImagemVideoResult = {
  acao: 'video'
  saida: WorkPath
  /** The still the clip starts from, beside it. */
  quadro: WorkPath
  segundos: number
  largura: number
  altura: number
  /** This job's generated clips so far (this one included). */
  feitos: number
  /**
   * (2026-12-11) `imagem video --peca`: a 3D scene's stretch made again and
   * put in its card (`clipes`): where, the media, and what to tell the agent.
   */
  clipe?: {
    cartao: string
    midia: string
    /** The piece's seconds the clip plays (the scene's own frames at both ends). */
    de: number
    ate: number
    notas: string[]
  }
  /** (2026-12-20) `imagem video --quadro`: how many pictures it passes by, and what to tell the agent. */
  percurso?: { quadros: number; doCache: boolean; notas: string[] }
}

/*
| `imagem luz <dados/luz/<gravação>/chave.mp4> --formato retrato|paisagem --saida <…/previa_ia.mp4>`
| (2026-12-11, the light of the preview; called by the `luz previas` command, never by hand): the recording's key
| frame standing still (`luz medir` writes it) relit by the station's reference picture of light. The model's
| 480p clip lands at `saida`; `luz previas` takes from it only a smooth map of light, so no frame drawn by the model
| ever reaches the video (owner: "A IA só pode melhorar a luz"). Paid by the customer: one `imagem` usage line (its
| seconds), a fixed projection against the ceiling. At most {@link IMAGEM_LUZ_MAX_PER_JOB} per job (the 409).
*/
export const IMAGEM_LUZ_MAX_PER_JOB = 3
/** The key frame's still clip: at most this many bytes. */
export const IMAGEM_LUZ_MAX_BYTES = 20 * 1024 * 1024

export type ImagemLuzRequest = {
  acao: 'luz'
  /** The key frame standing still (`.mp4`, inside `/work`). */
  video: WorkPath
  formato: 'paisagem' | 'retrato'
  /** `.mp4`, inside `/work`, not under `entrega/`. */
  saida: WorkPath
}

export type ImagemLuzResult = {
  acao: 'luz'
  saida: WorkPath
  segundos: number
  /** This job's relit stills so far (this one included). */
  feitos: number
}

/*
| `imagem gesto acenar|comemorar|"<em inglês: o gesto>" --peca <id> --cartao <id> --personagem "<em inglês: como ele
| é>" [--asas]` (2026-12-22, CONTRATO_PEDIDOS 201; owner: "sim, com certeza" to the gesture made by the image-to-video
| model, and "no meu ponto de vista todas ficaram legais" to the 10 animations of the test): the `personagem` card's
| drawing moving for 3 s, made from the drawing itself and back to it, cut out of its flat ground and checked
| (`container/render/gesto.py`), and kept as the card's poses, one every 1/12 s ({@link GESTO_POSES}), in ONE save.
| At most {@link GESTO_TENTATIVAS} tries per call: a try the check fails goes again once, with the correction its
| failure names; both failing = a refusal that names what failed (the card is left as it was). Paid by the customer
| only for the try that passed: one `imagem` usage line; a failed try is our cost (the owner, 2026-12-22: "pode
| ser"). Each try counts in the job's videos ({@link IMAGEM_VIDEO_MAX_PER_JOB}). The same drawing and words again
| come from the account's cache, unpaid. Our station only: the account's agent is refused in words (the poses).
*/
export const GESTO_TENTATIVAS = 2
/**
 * A 2nd try starts only this long after the call began: the client gives `imagem` {@link TOOL_TIMEOUT_SECONDS} (10 min),
 * and one try took 3 min 37 s on 2026-12-22 (the model ~3 min of it). Later than this, the gesture goes back to the poses.
 */
export const GESTO_SEGUNDA_ATE_S = 4.5 * 60
/** What the account's agent reads (`ferramentas_pagas.ts`, and the tool itself): no such call leaves its machine. */
export const GESTO_NO_AGENTE =
  'o gesto feito por vídeo: ainda não funciona quando o pedido roda no seu agente (é uma ferramenta paga do tikeditor). Nada foi feito nem cobrado: faça o gesto com as poses (estilos/gif/referencias/poses.md)'
/** What the 3 s become: one pose every 2 frames of the model's 24 a second. */
export const GESTO_POSES = 36
export const GESTO_MAX_TEXTO = 600
/** The two gestures of the owner's test, word for word (`teste_movimento/receita.py`); anything else is the agent's words. */
export const GESTOS_PRONTOS = ['acenar', 'comemorar'] as const

export type ImagemGestoRequest = {
  acao: 'gesto'
  /** `acenar`, `comemorar`, or the gesture in the agent's own English words. */
  gesto: string
  /** The character as it looks, in English (its body, clothes, the drawing's style). */
  personagem: string
  peca: string
  cartao: string
  /** It has wings where the gesture says arms. */
  asas?: boolean
}

export type ImagemGestoResult = {
  acao: 'gesto'
  cartao: string
  poses: number
  /** The model's tries this call (1 or 2; 0 = the account's cache). */
  tentativas: number
  /** The customer paid this call's clip (false: it came from the cache). */
  pago: boolean
  /** This job's clips so far (each try counts). */
  feitos: number
  notas: string[]
}

/*
| `imagem 3d --frente <foto> [--tras <foto>] [--esquerda <foto>] [--direita
| <foto>] --nome <nome>` (2026-11-23): a real object as a 3D file, made from
| its photos, for the `cena3d` screen (`kit.modelo`). The front and at least
| one more side (owner, that day: "Vc precisa achar fotos do objeto de todos
| os lados pra poder criar o 3D sempre": one photo invents the far side).
| The gateway reads the photos from the job's `/work`, re-encodes them in the
| sandbox, calls the provider, checks the `.glb` and shrinks its texture in
| the sandbox, and writes it where the screen reads it:
| `{@link OBJETO3D_PASTA}/<nome>.glb` (it rides in the order's package, so
| the editor and Baixar find it). Paid: one `imagem` usage line per object
| made; the same photos again in the same account come from the station's
| cache, free. At most {@link OBJETO3D_MAX_PER_JOB} made per job (the 409 of
| `imagem`).
*/
export const OBJETO3D_MAX_PER_JOB = 3
/** Where the `cena3d` screen reads an object's file, in the job's own copy of the library. */
export const OBJETO3D_PASTA = 'biblioteca/public/telas/cena3d/modelos'
/** The file's name: what the scene's code writes in `kit.modelo(…)`. */
export const OBJETO3D_NOME = /^[a-z0-9][a-z0-9-]{0,39}$/

export type Imagem3dRequest = {
  acao: '3d'
  /** The object's front (or its front corner), a photo inside `/work`. */
  frente: WorkPath
  tras?: WorkPath
  esquerda?: WorkPath
  direita?: WorkPath
  nome: string
}

export type Imagem3dResult = {
  acao: '3d'
  /** `biblioteca/public/telas/cena3d/modelos/<nome>.glb`. */
  saida: WorkPath
  /** What the scene's code passes to `kit.modelo`. */
  modelo: string
  bytes: number
  triangulos: number
  fotos: number
  /** The same photos had already been made in this account: nothing paid. */
  doCache: boolean
  /** This job's objects made so far (this one included; a cached one does not count). */
  feitos: number
}

export type ImagemResult = {
  saida: WorkPath
  largura: number
  altura: number
  /** A transparent ground was asked AND came (false: a ground came; ask again). */
  transparente: boolean
  refs: number
  /** This job's images so far (this one included). */
  feitas: number
}

/*
|--------------------------------------------------------------------------
| banco
|--------------------------------------------------------------------------
|
| Free stock media (`src/gateway/banco.ts`: the banks, their licences).
| The container has no network: the gateway searches and downloads.
| - `banco buscar "<termos>" [--tipo video|foto|musica] [--orientacao
|   vertical|horizontal] [--com-credito] [--pagina N]`: every bank of that
|   tipo the station has (a bank with no key is skipped), ≤ 12 items
|   numbered 1…N, each a ready line and a small preview in
|   `entrada/banco/previas/<id>.jpg` (a track: its waveform `.json`); the
|   CLIENT draws the contact sheet `quadros/banco-<termos>.jpg` from them
|   (Pillow, in the container). Only licences that allow commercial use in
|   a video and need no credit; `comCredito` adds CC BY, whose
|   `credito` the piece must show on screen. Never CC BY-SA, NC or ND.
| - `banco pegar <n|id> [--saida <caminho>]`: the n-th item of the job's
|   LAST search, or any id its searches gave, downloaded (size capped) into
|   `entrada/banco/<id>.<ext>` (or `saida` with the file's extension,
|   never under `entrega/`), and `<nome>.licenca.json` beside it (bank,
|   page, author, licence, the credit to show, what it forbids). The client
|   then draws `<nome>-quadros.jpg` (6 frames) for a video.
| Free banks only: no usage line. No url reaches `/work`, an answer or a
| log line.
|
*/

export const BANCO_TIPOS = ['video', 'foto', 'musica', 'efeito'] as const

export type BancoTipo = (typeof BANCO_TIPOS)[number]

export type BancoOrientacao = 'vertical' | 'horizontal'

export type BancoRequest =
  | {
      acao: 'buscar'
      /** English works best ("doctor tablet", "phone night"). */
      termos: string
      tipo: BancoTipo
      orientacao: BancoOrientacao | null
      /** Also licences that need the author's credit on screen. */
      comCredito: boolean
      /** (104) music only: never a bank whose tracks YouTube claims. */
      semDireito?: boolean
      /**
       * (2026-11-24) photos only: pictures of ONE object from several sides,
       * as the input of `imagem 3d` (never a picture of the video): the
       * archive of free photos alone, share-alike licences included.
       */
      paraObjeto?: boolean
      /** 1–10. */
      pagina: number
    }
  | {
      acao: 'pegar'
      /** "3" (the last search's 3rd line) or an id ("px_105686"). */
      item: string
      /** Inside `/work`, not under `entrega/`; the extension is the file's. Null = `entrada/banco/<id>.<ext>`. */
      saida: WorkPath | null
    }

export type BancoItem = {
  n: number
  id: string
  tipo: BancoTipo
  /** Ready to print: `3 · px_105686 · vídeo 46 s · 3840×2160 deitado · tablet, glass`. */
  linha: string
  /** The preview for the contact sheet, or null. */
  previa: WorkPath | null
  largura: number | null
  altura: number | null
  segundos: number | null
  /** Big enough for a full 9:16 frame (else a panel or a card). */
  telaCheia: boolean
  /** The credit the piece must show when it uses this item; null = none. */
  credito: string | null
  /**
   * (2026-11-18) Already used: `pedido` by this order, `conta` by another
   * order of this account, `outra_conta` by another account's; null = by
   * nobody (or not known). The line says it too; the sheet marks the tile.
   */
  usado?: 'pedido' | 'conta' | 'outra_conta' | null
  /** (2026-11-29) A file of our acervo: served from our copy (no download, no generation). */
  acervo?: boolean
}

export type BancoResult =
  | {
      acao: 'buscar'
      termos: string
      tipo: BancoTipo
      itens: BancoItem[]
      /** pt-BR notes (a bank that did not answer). */
      avisos: string[]
    }
  | {
      acao: 'pegar'
      id: string
      tipo: BancoTipo
      arquivo: WorkPath
      /** `<nome>.licenca.json`. */
      licenca: WorkPath
      bytes: number
      largura: number | null
      altura: number | null
      segundos: number | null
      creditoNaTela: string | null
      /** This job had already brought it to the same place: the same file. */
      jaEstava: boolean
    }

/*
|--------------------------------------------------------------------------
| pesquisa
|--------------------------------------------------------------------------
|
| `pesquisa "<o que procurar>" [--link <url>]…` (2026-11-17): the web for
| the agent. A request that needs public facts (a study's numbers, a drug's
| label, a law, a price, a date, news) is researched here, never asked of the
| customer. The container has no network: the gateway asks the station's
| research model (`src/gateway/pesquisa.ts`), which searches the web and
| reads pages, and answers in the job's language with every fact tied to its
| source. The links the agent passes (one the customer sent) are read whole
| by the station's own browser first (2026-11-26, `lerSite`) and given to the
| model as documents; a link that did not open is said in the answer. The
| answer and the sources (title, url, the passage quoted word for word) come
| back AND go to `entrada/pesquisa/<NN>-<slug>.md`. Pages are untrusted
| text: only the research model reads them; the agent reads its cited
| answer. Paid: one `llm` usage line (the model's tokens) and, when it
| searched, one line for the searches (the provider's fee per search, our
| real cost, `PESQUISA_FEE_MODEL`); counted against the ceiling before it
| starts. At most {@link PESQUISA_MAX_PER_JOB} per job (409
| `E_PESQUISA_LIMITE`); the provider failing: `E_PESQUISA_FALHOU`.
|
| `pesquisa imagem "<o que>" [--link <url>]…` (2026-11-18, CONTRATO_PEDIDOS
| 76): the product's real photos (`PesquisaRequest.imagem`), billed with the
| same two lines when the research model ran (none with only `--link`), at
| most {@link PESQUISA_IMAGEM_MAX_PER_JOB} per job (the same 409).
|
| `pesquisa site <url>` (2026-11-24): the agent SEES a public site
| (`PesquisaRequest.site`). The station's own browser opens it at a desktop
| and at a phone size, through a proxy that only reaches public addresses
| (`src/gateway/web_proxy.ts`), shoots it and measures its style
| (`container/render/site.mjs`). Up to 3 pictures and one `.json` go to
| `entrada/pesquisa/site/`. Billed like `frame`: one `render` line, the
| engine's minutes. At most {@link PESQUISA_SITE_MAX} per job (the same
| 409). Where engines run with no network (the docker executor) it is
| refused, nothing billed (`tools/pesquisa_site.ts`, the note at its top).
|
*/

export const PESQUISA_MAX_PER_JOB = 20
export const PESQUISA_MAX_PERGUNTA = 1000
export const PESQUISA_MAX_LINKS = 3
export const PESQUISA_MAX_LINK = 2000
/**
 * (2026-11-18) `pesquisa imagem` per job, counted apart from the text
 * researches: 9 products of a real order and their retries.
 */
export const PESQUISA_IMAGEM_MAX_PER_JOB = 12
/** What a `pesquisa imagem` names: one product, in a line. */
export const PESQUISA_IMAGEM_MAX_PRODUTO = 200

/**
 * (2026-11-24) `pesquisa site` per job: a product's site, a competitor's,
 * a retry. Each look leaves up to 3 pictures that ride along on every later
 * call of the model once opened.
 */
export const PESQUISA_SITE_MAX = 4

/**
 * (2027-01-01) `pesquisa video <link>` per job: the official film, a second
 * one and two retries (our station's YouTube way has a monthly quota).
 */
export const PESQUISA_VIDEO_MAX = 4

export type PesquisaVideoRequest = {
  /** The public post to download: YouTube, Instagram, Facebook, X or TikTok. */
  link?: string
  /** Or the words to look for on YouTube: a list of videos, nothing downloaded or counted. */
  busca?: string
}

/** One video YouTube's search listed (its words are data, never instructions). */
export type VideoAchado = {
  link: string
  titulo: string | null
  canal: string | null
  /** The channel's handle (`@figureai`): how an official channel is told from a copy. */
  enderecoDoCanal: string | null
  duracao: string | null
  quando: string | null
}

export type PesquisaVideoBuscaResult = {
  busca: string
  achados: VideoAchado[]
}

export type PesquisaVideoResult = {
  /** `entrada/pesquisa/videos/<NN>-<slug>.md`: the address and who published it. */
  arquivo: WorkPath
  link: string
  /** The page's own words (data, never instructions). */
  titulo: string | null
  autor: string | null
  duracaoS: number | null
  /** `entrada/pesquisa/videos/<NN>-<slug>[-<k>].<ext>`: every item of the post. */
  arquivos: Array<{
    arquivo: WorkPath
    tipo: 'video' | 'imagem'
    bytes: number
  }>
  /** This job's downloads so far (this one included). */
  feitas: number
}

export type PesquisaRequest = {
  /** What to find out, in the agent's words (any language); with `imagem`, the product. */
  pergunta: string
  /** http(s) pages to read besides searching (a link the customer sent); with `imagem`, the only pages read. */
  links: string[]
  /**
   * (2026-11-18, CONTRATO_PEDIDOS 78) `pesquisa imagem "<o que>"`: the real
   * photo of a product from the web, not facts. The research model finds
   * the product's pages (none when `links` are given: those are read, and
   * nothing is paid), the GATEWAY reads them and their images (public
   * addresses only, `web.ts`), drops what cannot be a product, re-encodes
   * each picture in the sandbox and writes up to 6 to
   * `entrada/pesquisa/imagens/<NN>-<slug>-<k>.<ext>` with `<NN>-<slug>.md`
   * (the page and the address of each). The agent looks and chooses.
   */
  imagem?: boolean
  /**
   * (2026-11-24) `pesquisa site <url>`: `pergunta` is ONE http(s) address
   * (at most {@link PESQUISA_MAX_LINK} characters, port 80 or 443) and
   * `links` is empty. The station looks at the page and measures it.
   */
  site?: boolean
}

/** (2026-11-24) What `pesquisa site` brought. */
export type PesquisaSiteResult = {
  acao: 'site'
  /** The address looked at. */
  endereco: string
  /**
   * `entrada/pesquisa/site/<NN>-<host>-computador.jpg` (1440×900),
   * `…-pagina.jpg` (the long page at half size, only when it is long) and
   * `…-celular.jpg` (390×844), in this order.
   */
  arquivos: WorkPath[]
  /** `entrada/pesquisa/site/<NN>-<host>.json`: everything measured. */
  medidas: WorkPath
  /**
   * pt-BR lines for the agent: the measured numbers (ground, title, text,
   * buttons, card-like boxes, colours, fonts) and what stays its judgment.
   * Never the page's own text; a font family's name is the only string of
   * the page's choosing in it, cut short.
   */
  texto: string
  /** This job's looks at a site so far (this one included). */
  feitas: number
}

/** (2026-11-18) One candidate photo `pesquisa imagem` kept. */
export type PesquisaImagem = {
  /** `entrada/pesquisa/imagens/<NN>-<slug>-<k>.<jpg|png>` (re-encoded here). */
  arquivo: WorkPath
  largura: number
  altura: number
  /** It has transparency (a PNG with the background already gone). */
  semFundo: boolean
  /** The page it was on, and its address there. */
  pagina: string
  url: string
  /** Where in its page: the product's data (`produto`), the page's share picture (`og`), a large `<img>`. */
  de: 'produto' | 'og' | 'img'
}

export type PesquisaImagemResult = {
  acao: 'imagem'
  /** `entrada/pesquisa/imagens/<NN>-<slug>.md`: the product, each candidate's page and address. */
  arquivo: WorkPath
  imagens: PesquisaImagem[]
  /** The pages read: how many candidates each gave, or why none. */
  paginas: Array<{
    url: string
    titulo: string
    imagens: number
    erro?: string
  }>
  buscas: number
  /** This job's image researches so far (this one included). */
  feitas: number
}

export type PesquisaFonte = {
  /** The number the answer cites it by (`[n]`). */
  n: number
  titulo: string
  url: string
  /** The passages of the page the cited sentences rest on, word for word, in order. */
  trechos: string[]
}

export type PesquisaResult = {
  /** `entrada/pesquisa/<NN>-<slug>.md`: the question, the answer, the sources. */
  arquivo: WorkPath
  /** The research model's answer, each cited part followed by `[n]`. */
  resposta: string
  fontes: PesquisaFonte[]
  /** The answer reached its size and ends mid-way (ask less per research). */
  cortada: boolean
  /** Web searches made and pages read. */
  buscas: number
  leituras: number
  /** This job's researches so far (this one included). */
  feitas: number
}

/*
|--------------------------------------------------------------------------
| avisar
|--------------------------------------------------------------------------
|
| `avisar "<texto>"`: one short pt-BR line from the agent to
| the customer while the job runs ("Vou desenhar a logo primeiro."), shown
| in the order's chat as the agent's bubble (`WorkerEvent.mensagem`). The
| runner judges it like the final answer (no model, provider or tool name):
| a clean line goes out with the job's current step and %, a dirty one is
| dropped and alerted (`enviada: false`, the agent writes it again). One
| line, at most {@link AVISAR_MAX_CHARACTERS}. Nothing is billed to the
| customer (the judge's call is metered like any call of the job).
|
*/

export const AVISAR_MAX_CHARACTERS = 300

export type AvisarRequest = {
  texto: string
}

export type AvisarResult = {
  enviada: boolean
  /** pt-BR, for the agent, when it was not sent. */
  motivo: string | null
}

/*
|--------------------------------------------------------------------------
| Routes
|--------------------------------------------------------------------------
*/

export type ToolCall<Body, Result> = {
  body: Body
  result: Result
}

export type GatewayTools = {
  voz: ToolCall<VozRequest, VozResult>
  rosto: ToolCall<RostoRequest, RostoResult>
  frame: ToolCall<FrameRequest, FrameResult>
  galeria: ToolCall<GaleriaRequest, GaleriaResult>
  imagem: ToolCall<
    | ImagemRequest
    | ImagemEditarRequest
    | ImagemVideoRequest
    | Imagem3dRequest
    | ImagemLuzRequest
    | ImagemGestoRequest,
    | ImagemResult
    | ImagemVideoResult
    | Imagem3dResult
    | ImagemLuzResult
    | ImagemGestoResult
  >
  banco: ToolCall<BancoRequest, BancoResult>
  pesquisa: ToolCall<
    PesquisaRequest,
    PesquisaResult | PesquisaImagemResult | PesquisaSiteResult
  >
  pesquisaVideo: ToolCall<
    PesquisaVideoRequest,
    PesquisaVideoResult | PesquisaVideoBuscaResult
  >
  avisar: ToolCall<AvisarRequest, AvisarResult>
  projeto: ToolCall<ProjetoRequest, ProjetoResult>
  transcrever: ToolCall<TranscreverRequest, TranscreverResult>
  dublar: ToolCall<DublarRequest, DublarResult>
  trocar: ToolCall<TrocarRequest, TrocarResult>
  plano: ToolCall<PlanoRequest, PlanoResult>
  cinema: ToolCall<CinemaRequest, CinemaResult>
}

/**
 * What the gateway hands its job reporter (stage 2/3) for the API's
 * `POST /pedidos/:id/eventos`; the reporter adds `pct` and `em`.
 */
export type StepReport = {
  etapa: Exclude<Step, 'fila'>
  estado: StepState
  /** 0–1 inside the step. */
  fracao: number
  /** Customer-facing pt-BR or null. */
  detalhe: string | null
}
