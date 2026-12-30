/*
 * The sounds of one card: THE rule, in one file with no import.
 *
 * This file lives twice, byte for byte (`tests/projeto_template.test.ts`
 * keeps the two equal): `src/gateway/sons_da_tela.ts` (the `projeto` tool
 * writes a card's sounds into the document with it) and
 * `estilos/video/template/src/telas/sons_da_tela.ts` (the template's
 * registry, `registro.ts`). Change one, copy it over the other.
 *
 * A screen declares its sounds in its `tela.json` (`sons`), one line per
 * thing that happens, never per word:
 *
 *   som     a sound of the kit
 *   em      WHEN: "entrada" (the card's `em`) · "cada:<lista>" (the `em` of
 *           each item of `campos.<lista>`) · "campo:<campo>" (the time kept
 *           in `campos.<campo>`; without the field, nothing sounds; a time
 *           of 0 is a time) · "palavra:<campo>" (`campos.<campo>` is a
 *           sentence whose words come in one by one: the instant the LAST
 *           word it marks between *asterisks* lands (the marked stretch is
 *           whole), or its last word when none is marked; with `de`, `ate`)
 *           · "letras:<campo>" (K8: `campos.<campo>` is a word the screen
 *           types letter by letter: one sound per letter, the first at the
 *           time kept in `campos.<de>` (or `padrao` seconds after the
 *           card's `em`), the next ones `passo` seconds apart; 12 at most)
 *           "cada:<lista>.<itens>" (2026-12-26, CONTRATO_PEDIDOS 231): the `em`
 *           of each item of the list each item of `campos.<lista>` carries
 *           (the scenes of a film, and what happens inside each)
 *   quando  (231) only with "cada:": { <field>: [values] | true }: only the
 *           items of `campos.<lista>` whose field is one of the values (true:
 *           holds something) sound; with "cada:<lista>.<itens>" it is still
 *           the OUTER item that is read (a scene of that kind)
 *   padrao  with "campo:" (K8): the field is optional and the screen does
 *           the thing all the same, this many seconds after the card's
 *           `em` (the closing card's name falls 0,25 s in when no `nomeEm`
 *           is given): the sound plays then. Without `padrao`, no field,
 *           no sound
 *   passo   only with "letras:": seconds from a letter to the next
 *   apos    only with "entrada" (K8): { lista, se, texto, porSegundo, mais }
 *           the thing waits for lines the screen TYPES first: when the
 *           items of `campos.<lista>` whose field `se` is on are written
 *           (each from its `em`, `porSegundo` letters of its `texto` a
 *           second), plus `mais` seconds. No such item: the card's `em`.
 *           (The closing screen's brand comes after its typed lines left:
 *           its pop played 2 s before the brand was there.)
 *   no      only with "cada:": the item's time field, when it is not `em`
 *           ("valorEm": the price of a row lands)
 *   nos     only with "palavra:": the field that holds when EACH word comes
 *           in ([{ em }], one per word, in order: the words as they are
 *           said). With it the marked word lands at its own time; `de` and
 *           `ate` only count without it
 *   varre   only with `nos`: the sound never plays before the FIRST marked
 *           word plus this many seconds (the colour sweeps the stretch)
 *   de/ate  only with "palavra:": the fields that hold when the first and
 *           the last word are said (`ate` absent in the card: a word every
 *           `PASSO_DA_PALAVRA` seconds); without `campos.<de>`, the card's `em`
 *   atraso  seconds after that instant (default 0)
 *   mais    { campo, padrao, vezes }: plus `vezes` × the NUMBER of the field
 *           (or `padrao` without it): how a sound follows a duration the
 *           screen is given (the search types for `digitar` seconds)
 *   ganho   the volume (default: the kit's)
 *   minimo  only with "cada:": the item sounds when it enters more than
 *           `minimo` seconds after the card
 *   se      only sounds when `campos.<se>` exists and is not empty
 *   seNao   only sounds when `campos.<seNao>` is absent or empty
 *           (K8: a list of fields = none of them holds anything)
 *   seIgual { campo, valores, ausente? }: only sounds when `campos.<campo>`
 *           is one of `valores` (or holds nothing and `ausente` is true):
 *           the cut's whoosh of a screen only in its full-frame form
 *   doItem  only with "cada:": the name of a field of the ITEM that may say
 *           its own sound ("mensagens": [{ …, "som": "notify" }]): a sound
 *           of the kit plays in the place of `som`, at the kit's own
 *           volume; "nenhum" = that item is silent; anything else = `som`
 *   junto   (2026-12-27, CONTRATO_PEDIDOS 248) only with "cada:": a second
 *           sound of an item that already has one on another line (the
 *           line crosses, then the other): with a sound of its own in this
 *           field (or "nenhum"), the item plays only that
 *   doVolume (2026-12-17) only with "cada:": the name of a field of the ITEM that
 *           holds its volume, in % of the level it would play at (0 to 200:
 *           the sounds of a 3D scene over a recording that has music)
 *   alterna (2026-12-11) only with "cada:": the sounds the items take in
 *           turn, the first item that sounds the first ("blip-2", "blip-1",
 *           "blip-3": a list that lights item by item never rings the same
 *           note twice in a row), at the line's own volume; `som` is the
 *           first of them, for a reader of before that does not know this
 *           field (an item's own `doItem` sound still wins)
 *   ciclo   (2026-12-29, CONTRATO_PEDIDOS 258) only with "entrada": the
 *           screen plays a turn on its own clock ("leque", "esteira",
 *           "janela", "convite"), with no time in its fields. One sound per
 *           thing of the turn, or one at its end, stretched like the drawing
 *           when the card says its own `dura`:
 *             lista    the field whose items count (at most `ate` of them);
 *                      without it, one sound, `atraso` seconds into the turn
 *             extra    a field that, filled, is one more item, in front
 *             grupo    items per step (2: the belt moves two at a click)
 *             aoMenos  fewer steps than this = the turn plays twice
 *             passo    seconds from a step to the next; `divide`: never more
 *                      than `divide` ÷ the number of steps
 *             desde    the first step that sounds (1: the first item stays)
 *             fim      true: one sound, `atraso` seconds from the last step's end
 *             sobra    seconds of the turn after its steps
 *             natural  the turn's length, when it does not come from the steps
 *           An older reader does not know it: one sound, at `atraso`
 *   pedaco  (peças, 2026-11-15) the piece of the card the sound belongs to
 *           (a key of the screen's `pedacos`: "@logo", "@nome", "frase"):
 *           the piece taken out (`apagado` in the card's `pedacos`) is
 *           silent, and a "palavra:" sound is silent while the piece shows
 *           something that is not its words (an image, an icon, the logo:
 *           no word lands). A piece taken out by its FIELD is already
 *           silent by `se` / `seNao`
 *   sobre   what it is (for the table of sounds; changes nothing)
 */

export type SomDaTela = {
  som: string
  /** `entrada` · `cada:<lista>` · `campo:<campo>` · `palavra:<campo>` · `letras:<campo>` */
  em: string
  atraso?: number
  padrao?: number
  passo?: number
  apos?: {
    lista: string
    se: string
    texto: string
    porSegundo: number
    mais: number
  }
  mais?: { campo: string; padrao: number; vezes: number }
  ganho?: number
  minimo?: number
  no?: string
  nos?: string
  varre?: number
  de?: string
  ate?: string
  se?: string
  seNao?: string | string[]
  seIgual?: { campo: string; valores: unknown[]; ausente?: boolean }
  doItem?: string
  junto?: string
  doVolume?: string
  alterna?: string[]
  quando?: Record<string, unknown[] | boolean | undefined>
  ciclo?: CicloDaTela
  pedaco?: string
  sobre?: string
}

/** (258) A screen's own turn: what the steps are and how long it lasts. */
export type CicloDaTela = {
  lista?: string
  extra?: string
  ate?: number
  grupo?: number
  aoMenos?: number
  passo?: number
  divide?: number
  desde?: number
  fim?: boolean
  sobra?: number
  natural?: number
}

/** (peças) What the rule reads of a card's `pedacos` (the contract's `Pedaco`). */
export type PedacoDosSons = {
  apagado?: unknown
  troca?: { tipo?: unknown } | null
}

/** One sound that plays: `ganho` absent = the kit's own. */
export type SomTocado = {
  t: number
  som: string
  ganho?: number
  /** how many times that level (absent = 1) */
  vezes?: number
  sobre?: string
  /** (233) the item said this sound: the video's draw leaves it alone */
  proprio?: true
}

/**
 * (258) The seconds of a turn's sounds, counted from the card's `em`: the
 * same sums as the drawings' (`telas/leque`, `esteira`, `janela`), so a sound
 * is never late or early for what it follows, whatever the number of items.
 */
export function segundosDoCiclo(
  c: CicloDaTela,
  atraso: number,
  campos: Record<string, unknown>
): number[] {
  const itens = c.lista === undefined ? null : campos[c.lista]
  const n =
    Math.min(c.ate ?? Infinity, Array.isArray(itens) ? itens.length : 0) +
    (c.extra !== undefined && cheio(campos[c.extra]) ? 1 : 0)

  if (c.lista !== undefined && !n) return []

  const passos = Math.ceil(n / (c.grupo ?? 1))
  const vezes = passos < (c.aoMenos ?? 0) ? passos * 2 : passos
  const passo = Math.min(
    c.passo ?? 0,
    c.divide === undefined ? Infinity : c.divide / Math.max(1, n)
  )
  const natural = c.natural ?? vezes * passo + (c.sobra ?? 0)
  const dura = campos.dura
  const k = numero(dura) && dura > 0 && natural > 0 ? dura / natural : 1

  if (c.lista === undefined) return [atraso * k]
  if (c.fim) return [(vezes * passo + atraso) * k]

  return Array.from(
    { length: vezes },
    (_, i) => (i * passo + atraso) * k
  ).slice(c.desde ?? 0)
}

/** What an item writes in its `doItem` field to make no sound. */
export const SOM_NENHUM = 'nenhum'

const numero = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v)
/** With "palavra:" and no end time: a word every 5 frames of 30 (the screens' own pace). */
export const PASSO_DA_PALAVRA = 5 / 30
const eLetra = (palavra: string) => /[\p{L}\p{N}]/u.test(palavra)

/**
 * When the marked stretch of a sentence that comes in word by word is whole:
 * the LAST word between *asterisks* lands ("Chegou o bolo *mais pedido*":
 * when "pedido" lands, as the old scores did), or the sentence's last word
 * when none is marked. The words (those with a letter or a digit) are spread
 * evenly from `de` to `ate`; without `ate`, one every `PASSO_DA_PALAVRA`.
 */
export function palavraMarcadaEm(
  frase: string,
  de: number,
  ate?: number,
  /** when each word comes in (`nos`): the marked one lands at its own time */
  cada?: unknown,
  /** with `cada`: never before the first marked word plus this (the sweep) */
  varre?: number
) {
  const palavras = frase.split(/\s+/).filter(eLetra)

  if (!palavras.length) return de

  // (a stretch opens at a word that starts with * and closes at the one that
  // ends with it, punctuation after the * or not: "*número e data*.")
  const abre = palavras.findIndex(p => p.startsWith('*'))
  const fecha =
    abre < 0
      ? -1
      : palavras.findIndex(
          (p, i) =>
            i >= abre && /\*[^\p{L}\p{N}*]*$/u.test(p.slice(i === abre ? 1 : 0))
        )
  const k =
    abre < 0 ? palavras.length - 1 : fecha < 0 ? palavras.length - 1 : fecha
  const dita = Array.isArray(cada)
    ? (cada[k] as { em?: unknown } | undefined)?.em
    : undefined

  if (Array.isArray(cada) && cada.length === palavras.length && numero(dita)) {
    // the brand's colour sweeps the marked stretch from its FIRST word, in
    // `varre` seconds: the sound waits for the sweep too (the old sales
    // video's knock: 0.3 s after the stretch starts)
    const primeira = (cada[abre < 0 ? k : abre] as { em?: unknown } | undefined)
      ?.em

    return varre !== undefined && numero(primeira)
      ? Math.max(dita, primeira + varre)
      : dita
  }

  const passo =
    ate !== undefined && palavras.length > 1
      ? (ate - de) / (palavras.length - 1)
      : PASSO_DA_PALAVRA

  return de + k * passo
}

/** The sounds of a picture laid over the video, by how it comes and goes. */
export type Passagens = Record<string, number>

/** (2026-12-11) The kit's level of `air` and `air-short` (the tutorial's). */
const AR = 0.028

/**
 * The sounds of ONE block that comes in or goes out by a passage (a picture
 * over the video; `cobre`: it fills the frame): what the hand-made scores of
 * the old templates did at each of these moments. (2026-12-11, CONTRATO_PEDIDOS
 * 162: the soft whoosh is the agenda tutorial's swell of air, `air` on a
 * slide or a trip and `air-short` on a cut, at its own level; a piece with
 * the order's bundle plays the whoosh of before, `PRINCIPAL_NO_PACOTE`.)
 *
 *   empurrar   a swell of air in the middle of the slide, in and out
 *   viagem     coming in: a swell of air at 0,7 of the trip (the
 *              camera travels to it). Going out is silent: what arrives
 *              makes the sound (a screen that enters by `viagem` has its own)
 *   soco, clarao   coming in: a short swell of air on the cut (a part of the
 *              film starts). A block that opens the piece (`em` under 0,2 s)
 *              is no passage: silent
 *   queimado   the same, with the kit's fire (`fire`, its loudest point on
 *              the cut; owner, 2026-11-18: the film burn's fire "deveria
 *              entrar como efeito sonoro e não música")
 *   corte, esmaecer, dissolver, preto, luz   silent (a film of pictures
 *              would click at every cut; a calm passage has no sound;
 *              the one cut that deserves a sound says it: `projeto sobre por
 *              --som open`)
 *
 * `duracao`: seconds of each passage (`lugares.json`, `passagem`). `ordem`:
 * how many blocks came in by the same covering passage before it.
 */
export function sonsDaPassagem(
  bloco: {
    em: number
    ate: number
    entra?: string
    sai?: string
    entraDe?: unknown
    entraDur?: number
  },
  duracao: Passagens,
  cobre = true,
  ordem = 0
): SomTocado[] {
  const tocados: SomTocado[] = []
  const d = (passagem: string | undefined) => duracao[passagem ?? ''] ?? 0
  // (the kit's `air` and `air-short`: half on a picture that does not fill the frame)
  const forte = cobre ? AR : AR / 2

  if (bloco.entra === 'empurrar')
    tocados.push({
      t: bloco.em + d('empurrar') / 2,
      som: 'air',
      ganho: AR,
      sobre: 'empurra'
    })
  else if (bloco.entra === 'viagem' || bloco.entra === 'descida')
    tocados.push({
      // (late in the trip: the old scores put it where the camera is fastest and about to land)
      t: bloco.em + d('viagem') * 0.7,
      som: 'air',
      ganho: forte,
      sobre: 'viagem'
    })
  else if (
    (bloco.entra === 'soco' || bloco.entra === 'clarao') &&
    bloco.em >= 0.2
  )
    tocados.push({
      t: bloco.em,
      som: 'air-short',
      ganho: forte,
      sobre: 'começa uma parte'
    })
  else if (bloco.entra === 'quadradinhos' || nasceNaIris(bloco))
    tocados.push(...sonsDaPeca(bloco, cobre))
  else tocados.push(...sonsDoVeu(bloco, cobre, ordem))

  if (bloco.sai === 'empurrar')
    tocados.push({
      t: bloco.ate - d('empurrar') / 2,
      som: 'air',
      ganho: AR,
      sobre: 'empurra'
    })

  return tocados
}

/**
 * (2026-11-19, the Cliente B reels the owner pointed at: "o próprio editor
 * do Cliente B acaba alternando entre vários diferentes. Podemos ter todos")
 * The sounds of the passages that cover a cut, by family: a passage plays
 * one of its own by its ORDER among the same passages of the piece (the 1st
 * film burn the 1st of the family, the 2nd the 2nd…): two burns in a row
 * never sound the same. Measured in his reels: the sound starts WITH the
 * picture and its hit lands before the cut (0.12 to 0.23 s), never on it.
 */
export const FAMILIA_DO_VEU: Record<string, readonly string[]> = {
  apagao: ['puff', 'swoosh', 'crackle'],
  queimado: ['shutter', 'snap', 'air-hit'],
  // (CONTRATO_PEDIDOS 150) the flash that undoes a state: a strong
  // whoosh that rises into the white (measured: it starts ~0.35 s before the
  // peak); the estouro and the holofote are silent, as in the reference.
  // (176) the whoosh is the tutorial's long swell of air, `air-long`: a piece
  // with a bundle of before plays its whoosh (`PRINCIPAL_NO_PACOTE`)
  lampejo: ['air-long', 'rise', 'swoosh']
}

/** Seconds from a passage's hit to its cut. */
export const GOLPE_ANTES_DO_CORTE = 0.13

/** The sound of a covering passage, by its order; `null` = none has one. */
export function somDoVeu(passagem: string, ordem: number): string | null {
  const familia = FAMILIA_DO_VEU[passagem]

  return familia
    ? familia[Math.max(0, Math.floor(ordem)) % familia.length]!
    : null
}

/**
 * The film burn and the blackout a block comes in by (`entra: 'queimado'`
 * or `'apagao'`, a picture over the video or a CARD): one of the passage's
 * family by `ordem` (how many blocks of the piece came in by the same
 * passage before it), its hit before the cut, at its own level (half, on a
 * picture that does not fill the frame). A block that opens the piece is no
 * passage: silent. Going out by it is silent: what comes next makes its own
 * sound. (Until 2026-11-19 the film burn played the kit's `fire` on the cut:
 * the owner turned the fires down.)
 */
export function sonsDoVeu(
  bloco: { em: number; entra?: string },
  cobre = true,
  ordem = 0
): SomTocado[] {
  const som =
    bloco.entra !== undefined && bloco.em >= 0.2
      ? somDoVeu(bloco.entra, ordem)
      : null

  return som
    ? [
        {
          t: Math.max(0, bloco.em - GOLPE_ANTES_DO_CORTE),
          som,
          ...(cobre ? {} : { ganho: 0.1 }),
          sobre:
            bloco.entra === 'apagao'
              ? 'apagão'
              : bloco.entra === 'lampejo'
                ? 'lampejo'
                : 'filme queimando'
        }
      ]
    : []
}

/**
 * (2026-12-07, CONTRATO_PEDIDOS 152, measured in a reference video) The
 * passages born from a block's piece:
 *
 *   quadradinhos   coming in: two short low clicks while it builds (the
 *              kit's `tick` until 176, now the tutorial's `blip-2`, at 7% and
 *              31% of the build: 0,09 s and 0,38 s of its 1,2 s); going out:
 *              silent
 *   forma with `entraDe` (the iris)   a short low whoosh as the circle
 *              starts (the kit's `puff`), its hit before the cut like the
 *              veils'
 *   vira, amassar   silent. An exit happens after the block's end and
 *              never sounds
 *
 * A block that opens the piece (`em` under 0,2 s) is no passage: silent.
 */
export function sonsDaPeca(
  bloco: { em: number; entra?: string; entraDe?: unknown; entraDur?: number },
  cobre = true
): SomTocado[] {
  if (bloco.em < 0.2) return []
  if (bloco.entra === 'quadradinhos') {
    const dura =
      typeof bloco.entraDur === 'number' && bloco.entraDur > 0
        ? bloco.entraDur
        : MONTA_EM_QUADRADINHOS

    return [0.07, 0.31].map(parte => ({
      t: bloco.em + parte * dura,
      som: 'blip-2',
      ...(cobre ? {} : { ganho: 0.1 }),
      sobre: 'monta em quadradinhos'
    }))
  }

  return nasceNaIris(bloco)
    ? [
        {
          t: Math.max(0, bloco.em - GOLPE_ANTES_DO_CORTE),
          som: 'puff',
          ...(cobre ? {} : { ganho: 0.2 }),
          sobre: 'a íris'
        }
      ]
    : []
}

/** Seconds the `quadradinhos` entrance takes when `entraDur` says none. */
export const MONTA_EM_QUADRADINHOS = 1.2

/** The shape's iris: a `forma` entrance with `entraDe`. */
const nasceNaIris = (bloco: { entra?: string; entraDe?: unknown }) =>
  bloco.entra === 'forma' &&
  typeof bloco.entraDe === 'object' &&
  bloco.entraDe !== null

/** The old name of {@link sonsDoVeu}. */
export const sonsDoQueimado = sonsDoVeu

/**
 * (2026-11-25, owner: "e se a gente quiser mudar o efeito sonoro de algum?
 * ou tirar o som, aumentar/diminuir volume… se colocar o efeito, ele tbm
 * adiciona o efeito sonoro lá embaixo") The cuts of the recording itself and
 * the sound each one makes. The player no longer makes these sounds: they are
 * `Efeito`s of the document, one per cut, its `grupo` the cut's
 * (`grupoDoCorte`: `entra:<trecho>` or `sai:<trecho>`), put by whoever sets
 * the passage (the editor, the `projeto` tool) with THESE functions.
 *
 * A cut between two trechos takes the `entra` of the trecho that starts,
 * else the `sai` of the one that ends; the first trecho's `entra` opens the
 * video (`abre`), the last one's `sai` closes it (on its last frame). The
 * times are the player's: each trecho ends on the frame nearest its end in the
 * running sum, and one shorter than a frame is left out.
 */
export const FPS_DOS_CORTES = 30

/** What the rule reads of a trecho (the contract's `Trecho`). */
export type TrechoDoCorte = {
  id: string
  de: number
  ate: number
  velocidade?: number
  entra?: string
  sai?: string
  /** (152) where the shape's iris on its starting cut is born */
  entraDe?: unknown
}

/** A trecho on the piece's clock: its first frame and how many it lasts. */
export type TrechoNoQuadro = TrechoDoCorte & { f0: number; n: number }

/** One cut that has a passage. `id` + `ponta` = the trecho that holds it. */
export type CorteDaGravacao = {
  t: number
  tipo: string
  id: string
  ponta: 'entra' | 'sai'
  abre: boolean
  /** (152) a `forma` born from a block or a point (`entraDe`): the iris */
  iris?: true
}

/** A cut's sound: the block of the Som track it is. */
export type SomDoCorte = SomTocado & { grupo: string }

/** The `grupo` of a cut's sound. */
export const grupoDoCorte = (corte: Pick<CorteDaGravacao, 'id' | 'ponta'>) =>
  `${corte.ponta}:${corte.id}`

/** The cut a sound's `grupo` names, or `null` (not a cut's sound). */
export function corteDoGrupo(
  grupo: string
): Pick<CorteDaGravacao, 'id' | 'ponta'> | null {
  const [ponta, ...resto] = grupo.split(':')
  const id = resto.join(':')

  return id && (ponta === 'entra' || ponta === 'sai') ? { id, ponta } : null
}

/** The trechos on the piece's clock, as the player counts them. */
export function quadrosDosTrechos<T extends TrechoDoCorte>(
  trechos: readonly T[]
): (T & { f0: number; n: number })[] {
  const lidos: (T & { f0: number; n: number })[] = []
  let soma = 0
  let quadro = 0

  for (const trecho of trechos) {
    soma += (trecho.ate - trecho.de) / (trecho.velocidade ?? 1)

    const fim = Math.round(soma * FPS_DOS_CORTES)

    if (fim - quadro < 1) continue

    lidos.push({ ...trecho, f0: quadro, n: fim - quadro })
    quadro = fim
  }

  return lidos
}

/**
 * The cuts that have a passage, in time order. `passagens`: the passages a
 * cut of the recording takes (`PASSAGENS_DO_TRECHO`); "corte" and anything
 * else is a hard cut.
 */
export function cortesDosTrechos(
  trechos: readonly TrechoNoQuadro[],
  passagens: readonly string[]
): CorteDaGravacao[] {
  const da = (p: string | undefined) =>
    p !== undefined && p !== 'corte' && passagens.includes(p) ? p : null
  const cortes: CorteDaGravacao[] = []

  trechos.forEach((trecho, i) => {
    const antes = i > 0 ? trechos[i - 1] : undefined
    const entra = da(trecho.entra)
    const sai = antes ? da(antes.sai) : null
    const t = trecho.f0 / FPS_DOS_CORTES

    if (entra)
      cortes.push({
        t,
        tipo: entra,
        id: trecho.id,
        ponta: 'entra',
        abre: !i,
        ...(nasceNaIris(trecho) ? { iris: true as const } : {})
      })
    else if (sai && antes)
      cortes.push({ t, tipo: sai, id: antes.id, ponta: 'sai', abre: false })
  })

  const ultimo = trechos[trechos.length - 1]
  const fecha = ultimo ? da(ultimo.sai) : null

  if (ultimo && fecha)
    cortes.push({
      t: Math.max(0, (ultimo.f0 + ultimo.n - 1) / FPS_DOS_CORTES),
      tipo: fecha,
      id: ultimo.id,
      ponta: 'sai',
      abre: false
    })

  return cortes
}

/**
 * The second a cut's `grupo` sits on, whatever its passage (a sound the
 * person put there follows it): `entra:<id>` where that trecho starts,
 * `sai:<id>` where it ends (the last trecho: its last frame). `null`: that
 * trecho is not on the clock.
 */
export function segundoDoGrupo(
  trechos: readonly TrechoNoQuadro[],
  grupo: string
): number | null {
  const corte = corteDoGrupo(grupo)
  const i = corte ? trechos.findIndex(t => t.id === corte.id) : -1

  if (!corte || i < 0) return null

  const trecho = trechos[i]!

  if (corte.ponta === 'entra') return trecho.f0 / FPS_DOS_CORTES

  return i === trechos.length - 1
    ? Math.max(0, (trecho.f0 + trecho.n - 1) / FPS_DOS_CORTES)
    : (trecho.f0 + trecho.n) / FPS_DOS_CORTES
}

/**
 * (2026-12-11, CONTRATO_PEDIDOS 163) The tunnel's sound, seconds after its
 * cut: ONE per cut, like every passage (`refazerSonsDosCortes` keeps one
 * block per cut). The kit's `impact` is the whole move: the air rises over
 * its first 0,42 s (its `lead`) while the picture rushes in, and hits as it
 * settles (`PASSAGEM.tunel`, 0,5 s).
 */
export const SOM_DO_TUNEL = { som: 'impact', depois: 0.45 } as const

/**
 * (2026-12-20, CONTRATO_PEDIDOS 191) The line of light's sound, seconds after
 * its cut: the kit's whoosh, at its loudest in the middle of the way down
 * (`PASSAGEM.varredura`, 0,53 s), where the approved video had it.
 */
export const SOM_DA_VARREDURA = { som: 'whoosh', depois: 0.3 } as const

/**
 * The sound of each cut. One that opens the video, or sits in its first
 * 0,2 s, is silent, but for the tunnel (`SOM_DO_TUNEL`: it is the
 * opening). The film burn and the blackout play one of their family
 * by the cut's ORDER among the cuts of the same passage (two burns in a row
 * never sound the same), its hit `GOLPE_ANTES_DO_CORTE` before the cut; the
 * punch and the flash a short swell of air on the cut (`air-short`; a soft
 * whoosh until 2026-12-11); the other passages none.
 * The level is the kit's (the block's volume 100).
 */
export function sonsDosCortes(
  cortes: readonly CorteDaGravacao[]
): SomDoCorte[] {
  const ordem = new Map<string, number>()

  return cortes
    .filter(corte => corte.tipo === 'tunel' || (!corte.abre && corte.t >= 0.2))
    .flatMap((corte): SomDoCorte[] => {
      const n = ordem.get(corte.tipo) ?? 0

      ordem.set(corte.tipo, n + 1)

      // (2026-12-11, CONTRATO_PEDIDOS 163) the tunnel, the opening's too: the
      // rush while the picture comes and the hit as it settles, in one sound
      if (corte.tipo === 'tunel')
        return [
          {
            t: corte.t + SOM_DO_TUNEL.depois,
            som: SOM_DO_TUNEL.som,
            grupo: grupoDoCorte(corte),
            sobre: 'passagem tunel'
          }
        ]

      // (2026-12-20, CONTRATO_PEDIDOS 191) the line of light: the air goes
      // down with it
      if (corte.tipo === 'varredura')
        return [
          {
            t: corte.t + SOM_DA_VARREDURA.depois,
            som: SOM_DA_VARREDURA.som,
            grupo: grupoDoCorte(corte),
            sobre: 'passagem varredura'
          }
        ]

      // (152) the iris: a short low whoosh before the cut, like a veil's
      const daFamilia = corte.iris ? 'puff' : somDoVeu(corte.tipo, n)
      const som =
        daFamilia ??
        (corte.tipo === 'soco' || corte.tipo === 'clarao' ? 'air-short' : null)

      return som
        ? [
            {
              t: Math.max(
                0,
                daFamilia ? corte.t - GOLPE_ANTES_DO_CORTE : corte.t
              ),
              som,
              grupo: grupoDoCorte(corte),
              sobre: `passagem ${corte.tipo}`
            }
          ]
        : []
    })
}

/** What the rule reads of a sound effect of the document (`Efeito`). */
export type EfeitoDoCorte = {
  id: string
  grupo: string
  nome: string
  em: number
}

/** The cuts' sounds to put, change and take out, by the effect's id. */
export type SonsDosCortesAjuste = {
  por: { grupo: string; nome: string; em: number }[]
  mudar: { id: string; valor: { em?: number; nome?: string } }[]
  tirar: string[]
}

const milesimo = (s: number) => Math.round(s * 1000) / 1000
/** A sound this close to where the rule put it is still the rule's. */
const NO_LUGAR_DA_REGRA = 0.02

/**
 * The cuts' sounds after the trechos went from `antes` to `depois` (a cut,
 * a trim, a speed, a new order, a passage picked), as one step with that
 * change. Per cut (`grupo`):
 *
 * - its passage changed (a new one, none, or the cut gone): its blocks
 *   become the new passage's sound (the first keeps its id and volume), or
 *   go when it has none;
 * - same passage: a block where the rule put it (same sound, same second)
 *   is the rule's and goes where the rule puts it now (another sound of the
 *   family when the cut's order among the same passages moved); one the
 *   person moved or swapped stays theirs and moves with its cut; a cut whose
 *   trecho left the clock takes its blocks with it;
 * - a cut with no block gets the rule's sound only when it had none before
 *   (the person took it out: it stays out).
 */
export function refazerSonsDosCortes(
  efeitos: readonly EfeitoDoCorte[],
  antes: readonly TrechoDoCorte[],
  depois: readonly TrechoDoCorte[],
  passagens: readonly string[]
): SonsDosCortesAjuste {
  const quadrosAntes = quadrosDosTrechos(antes)
  const quadrosDepois = quadrosDosTrechos(depois)
  const cortesAntes = cortesDosTrechos(quadrosAntes, passagens)
  const cortesDepois = cortesDosTrechos(quadrosDepois, passagens)
  const porGrupo = <T extends { grupo: string }>(lista: T[]) =>
    new Map(lista.map(x => [x.grupo, x]))
  const regraAntes = porGrupo(sonsDosCortes(cortesAntes))
  const regraDepois = porGrupo(sonsDosCortes(cortesDepois))
  const tipoAntes = new Map(cortesAntes.map(c => [grupoDoCorte(c), c.tipo]))
  const tipoDepois = new Map(cortesDepois.map(c => [grupoDoCorte(c), c.tipo]))
  const blocos = new Map<string, EfeitoDoCorte[]>()

  for (const efeito of efeitos)
    if (corteDoGrupo(efeito.grupo))
      blocos.set(efeito.grupo, [...(blocos.get(efeito.grupo) ?? []), efeito])

  const ajuste: SonsDosCortesAjuste = { por: [], mudar: [], tirar: [] }
  const ultimo = quadrosDepois[quadrosDepois.length - 1]
  const fim = ultimo ? (ultimo.f0 + ultimo.n) / FPS_DOS_CORTES : 0
  const virar = (efeito: EfeitoDoCorte, som: SomDoCorte | undefined) => {
    if (!som) return void ajuste.tirar.push(efeito.id)

    const em = milesimo(som.t)
    const valor = {
      ...(Math.abs(efeito.em - em) > 1e-6 ? { em } : {}),
      ...(efeito.nome !== som.som ? { nome: som.som } : {})
    }

    if (Object.keys(valor).length) ajuste.mudar.push({ id: efeito.id, valor })
  }

  for (const grupo of new Set([...blocos.keys(), ...regraDepois.keys()])) {
    const deles = blocos.get(grupo) ?? []
    const era = regraAntes.get(grupo)
    const sera = regraDepois.get(grupo)

    if (!deles.length) {
      if (sera && (!era || tipoAntes.get(grupo) !== tipoDepois.get(grupo)))
        ajuste.por.push({ grupo, nome: sera.som, em: milesimo(sera.t) })

      continue
    }

    if (tipoAntes.get(grupo) !== tipoDepois.get(grupo)) {
      deles.forEach((efeito, i) => virar(efeito, i ? undefined : sera))

      continue
    }

    const deAntes = segundoDoGrupo(quadrosAntes, grupo)
    const deDepois = segundoDoGrupo(quadrosDepois, grupo)

    for (const efeito of deles) {
      const daRegra =
        era !== undefined &&
        efeito.nome === era.som &&
        Math.abs(efeito.em - era.t) < NO_LUGAR_DA_REGRA

      if (daRegra) virar(efeito, sera)
      else if (deDepois === null) ajuste.tirar.push(efeito.id)
      else if (deAntes !== null && Math.abs(deDepois - deAntes) > 1e-6)
        ajuste.mudar.push({
          id: efeito.id,
          valor: {
            em: milesimo(
              Math.min(fim, Math.max(0, efeito.em + deDepois - deAntes))
            )
          }
        })
    }
  }

  return ajuste
}

/**
 * (2026-12-11, CONTRATO_PEDIDOS 162) The sound a cut played before the
 * tutorial's swell of air took its place: a document of before keeps it.
 */
const DO_PLAYER_DE_ANTES: Record<string, string> = {
  'air-short': 'whoosh-soft',
  air: 'whoosh-soft'
}

/**
 * The cuts' sounds a document that never had them is missing (a piece made
 * before 2026-11-25, when the player made them itself): the rule's sound of
 * every cut with no block, at the player's own second and level, as that
 * player played it (the soft whoosh of a punch, never today's air).
 */
export function sonsQueFaltam(
  efeitos: readonly EfeitoDoCorte[],
  trechos: readonly TrechoDoCorte[],
  passagens: readonly string[]
): SonsDosCortesAjuste['por'] {
  const comBloco = new Set(efeitos.map(efeito => efeito.grupo))

  return sonsDosCortes(cortesDosTrechos(quadrosDosTrechos(trechos), passagens))
    .filter(som => !comBloco.has(som.grupo))
    .map(som => ({
      grupo: som.grupo,
      nome: DO_PLAYER_DE_ANTES[som.som] ?? som.som,
      em: milesimo(som.t)
    }))
}

const cheio = (v: unknown) =>
  Array.isArray(v)
    ? v.length > 0
    : v !== undefined && v !== null && v !== '' && v !== false

/**
 * The sounds of a card of a screen that declares `sons`. `campos`: the
 * card's fields with their times on the piece's clock; `em`: the card's
 * own; `noKit`: is this name a sound of the kit?
 */
export function sonsDaRegra(
  sons: readonly SomDaTela[],
  em: number,
  campos: Record<string, unknown>,
  noKit: (nome: string) => boolean,
  /** (peças) the card's `pedacos`: a sound of a piece taken out is silent */
  pedacos?: Record<string, PedacoDosSons> | null
): SomTocado[] {
  const tocados: SomTocado[] = []

  for (const s of sons) {
    if (!noKit(s.som)) continue

    if (s.pedaco !== undefined && pedacos && typeof pedacos === 'object') {
      const p = pedacos[s.pedaco]

      if (p && typeof p === 'object') {
        if (p.apagado === true) continue
        // (an image, an icon or the logo in the place of a sentence: no word lands)
        if (
          s.em.startsWith('palavra:') &&
          p.troca &&
          typeof p.troca === 'object' &&
          p.troca.tipo !== 'texto'
        )
          continue
      }
    }

    if (s.se !== undefined && !cheio(campos[s.se])) continue

    if (
      s.seNao !== undefined &&
      (Array.isArray(s.seNao) ? s.seNao : [s.seNao]).some(campo =>
        cheio(campos[campo])
      )
    )
      continue

    if (s.seIgual !== undefined) {
      const valor = campos[s.seIgual.campo]
      const vale =
        valor === undefined || valor === null || valor === ''
          ? s.seIgual.ausente === true
          : s.seIgual.valores.includes(valor)

      if (!vale) continue
    }

    const depois =
      (s.atraso ?? 0) +
      (s.mais
        ? (numero(campos[s.mais.campo])
            ? (campos[s.mais.campo] as number)
            : s.mais.padrao) * s.mais.vezes
        : 0)
    // (2026-12-11) the line's own sounds: `som`, and those it takes in turn
    const daLinha = (som: string) =>
      som === s.som || (s.alterna?.includes(som) ?? false)
    const um = (quando: number, som = s.som): SomTocado => ({
      t: quando + depois,
      som,
      // (an item's own sound plays at the kit's volume: the line's was
      // tuned for the line's sound)
      ...(!daLinha(som) || s.ganho === undefined ? {} : { ganho: s.ganho }),
      ...(s.sobre ? { sobre: s.sobre } : {})
    })

    if (s.em === 'entrada' && s.ciclo) {
      for (const t of segundosDoCiclo(s.ciclo, depois, campos))
        tocados.push(um(em + t - depois))
    } else if (s.em === 'entrada') {
      const escritas = s.apos
        ? (Array.isArray(campos[s.apos.lista])
            ? (campos[s.apos.lista] as unknown[])
            : []
          ).flatMap(item => {
            const o = item as Record<string, unknown> | null

            return o &&
              typeof o === 'object' &&
              cheio(o[s.apos!.se]) &&
              numero(o.em) &&
              typeof o[s.apos!.texto] === 'string'
              ? [
                  o.em +
                    (o[s.apos!.texto] as string).length / s.apos!.porSegundo
                ]
              : []
          })
        : []

      tocados.push(
        um(escritas.length ? Math.max(...escritas) + s.apos!.mais : em)
      )
    } else if (s.em.startsWith('cada:')) {
      const [lista, dentro] = s.em.slice(5).split('.') as [string, string?]
      const deFora = (
        Array.isArray(campos[lista]) ? (campos[lista] as unknown[]) : []
      ).filter(
        item =>
          !s.quando ||
          (item &&
            typeof item === 'object' &&
            Object.entries(s.quando).every(([campo, vale]) => {
              const v = (item as Record<string, unknown>)[campo]

              if (vale === true) return cheio(v)

              return Array.isArray(vale) ? vale.includes(v) : true
            }))
      )
      const itens =
        dentro === undefined
          ? deFora
          : deFora.flatMap(item => {
              const l = (item as Record<string, unknown> | null)?.[dentro]

              return Array.isArray(l) ? (l as unknown[]) : []
            })
      const vez = (s.alterna ?? []).filter(noKit)
      let soaram = 0

      for (const item of itens) {
        if (!item || typeof item !== 'object') continue

        const quando = (item as Record<string, unknown>)[s.no ?? 'em']

        if (
          !numero(quando) ||
          !(quando - em > (s.minimo ?? Number.NEGATIVE_INFINITY))
        )
          continue

        const dele =
          s.doItem === undefined
            ? undefined
            : (item as Record<string, unknown>)[s.doItem]

        if (dele === SOM_NENHUM) continue

        // (248) the item said its own sound, and this line only goes along
        if (
          s.junto !== undefined &&
          typeof (item as Record<string, unknown>)[s.junto] === 'string'
        )
          continue

        // (an item with its own sound takes no turn: the next one goes on
        // from where the line was)
        const proprio = typeof dele === 'string' && noKit(dele)

        const volume =
          s.doVolume === undefined
            ? undefined
            : (item as Record<string, unknown>)[s.doVolume]

        tocados.push({
          ...um(
            quando,
            proprio ? dele : vez.length ? vez[soaram++ % vez.length]! : s.som
          ),
          ...(numero(volume)
            ? { vezes: Math.min(200, Math.max(0, volume)) / 100 }
            : {}),
          ...(proprio ? { proprio: true as const } : {})
        })
      }
    } else if (s.em.startsWith('campo:')) {
      const quando = campos[s.em.slice(6)]

      // (a card that enters at second 0 with its time at 0: 0 is a time)
      if (numero(quando)) tocados.push(um(quando))
      else if (numero(s.padrao)) tocados.push(um(em + s.padrao))
    } else if (s.em.startsWith('letras:')) {
      const palavra = campos[s.em.slice(7)]

      if (typeof palavra !== 'string' || !palavra.trim()) continue

      const de = s.de !== undefined ? campos[s.de] : undefined
      const primeira = numero(de) ? de : em + (s.padrao ?? 0)
      const letras = Math.min(12, Array.from(palavra.trim()).length)

      for (let i = 0; i < letras; i++)
        tocados.push(um(primeira + i * (s.passo ?? 0.1)))
    } else if (s.em.startsWith('palavra:')) {
      const frase = campos[s.em.slice(8)]

      if (typeof frase !== 'string' || !frase.trim()) continue

      const de = s.de !== undefined ? campos[s.de] : undefined
      const ate = s.ate !== undefined ? campos[s.ate] : undefined

      tocados.push(
        um(
          palavraMarcadaEm(
            frase,
            numero(de) ? de : em,
            numero(ate) ? ate : undefined,
            s.nos !== undefined ? campos[s.nos] : undefined,
            s.varre === undefined ? undefined : s.varre - (s.atraso ?? 0)
          )
        )
      )
    }
  }

  return tocados
}
