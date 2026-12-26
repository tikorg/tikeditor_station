/**
 * How a slide of a `PecaSlides` is DRAWN: the one implementation the
 * editor (the stage, the thumbnails, a slide on top of a video's stage)
 * and the station's render of "Baixar" share (2026-11-10, wave 3).
 *
 * The station keeps a byte copy at `container/render/slide_desenho.ts`
 * (`tik_editor_worker`, pinned by its `tests/render_pecas_fonte.test.ts`),
 * which its `html.mjs --peca` hands to the order image's Chrome with the
 * types stripped. So this file:
 *
 * - imports NOTHING (no React, no Tailwind class, no other contract): the
 *   render's page has no panel CSS under it, so every property a slide
 *   needs is in {@link slideCss} or set inline here, and nothing a slide
 *   shows may depend on a style inherited from the page around it;
 * - uses only type syntax that erases (no enum, no namespace);
 * - draws with the browser's own layout: both sides are Chrome laying out
 *   the same CSS with the same font FILES, never a second text engine.
 *
 * The units are the contract's (`projeto.ts`): `x`, `y` = the element's
 * top left corner and `largura` its width, in % of the slide; `tamanho` =
 * px at 1080 wide, through `--u` (one 1080th of the drawn width: 1px in
 * the render of a 1080 wide slide, the stage's width / 1080 in the editor).
 *
 * 2026-11-11 (one format for every image): every element of the contract
 * is drawn here (`texto` with its parts, `imagem`, `forma`, `icone`,
 * `vetor`, `marca`), and what is not in the slide itself comes in
 * {@link SlideContexto}: the icon table, the account's brand, the piece's
 * palette and page dots, the faces of the fonts that are not the house's.
 * SVG is only ever built node by node (`createElementNS`), from the
 * closed lists below: no markup from the document is ever parsed.
 */

/** The real size of each format of a slides piece, in px. */
export const SLIDE_TAMANHOS = {
  feed: { largura: 1080, altura: 1350 },
  quadrado: { largura: 1080, altura: 1080 },
  stories: { largura: 1080, altura: 1920 },
  youtube: { largura: 1920, altura: 1080 }
} as const

/** The most a side of a `livre` piece may have, in px. */
export const SLIDE_LADO_MAX = 4096

/**
 * The real size of a slides piece, in px: its format's, or its own
 * `tamanho` when the format is `livre`. Null = it cannot be drawn (a
 * format nobody knows, a `livre` without a size).
 */
export function slideTamanhoDaPeca(peca: {
  formato?: string
  tamanho?: { largura?: number; altura?: number } | null
}): { largura: number; altura: number } | null {
  const lado = (valor: unknown): valor is number =>
    typeof valor === 'number' &&
    Number.isFinite(valor) &&
    valor >= 1 &&
    valor <= SLIDE_LADO_MAX

  if (peca.formato === 'livre') {
    const largura = peca.tamanho?.largura
    const altura = peca.tamanho?.altura

    return lado(largura) && lado(altura) ? { largura, altura } : null
  }

  return (
    (
      SLIDE_TAMANHOS as Record<
        string,
        { largura: number; altura: number } | undefined
      >
    )[peca.formato ?? ''] ?? null
  )
}

/**
 * The font files a slide's text is drawn with. `arquivo` is the name both
 * sides serve it by; `origem` is where the station keeps it
 * (`container/fonts/`), and the editor's copy
 * (`resources/app/editor/slides/fontes/<arquivo>`) is the same bytes. The
 * families are named apart (`TE …`) so the panel's own Inter and Sora
 * never stand in for them.
 */
export const SLIDE_FONTES = [
  {
    familia: 'TE Manrope',
    arquivo: 'Manrope.ttf',
    origem: 'Manrope.ttf',
    pesos: '200 800'
  },
  {
    familia: 'TE Sora',
    arquivo: 'Sora.ttf',
    origem: 'Sora.ttf',
    pesos: '100 800'
  },
  {
    familia: 'TE Inter',
    arquivo: 'Inter.ttf',
    origem: 'Inter.ttf',
    pesos: '100 900'
  },
  {
    familia: 'TE Playfair Display',
    arquivo: 'PlayfairDisplay.ttf',
    origem: 'biblioteca/playfairdisplay/PlayfairDisplay[wght].ttf',
    pesos: '400 900'
  },
  {
    familia: 'TE Bebas Neue',
    arquivo: 'BebasNeue.ttf',
    origem: 'biblioteca/bebasneue/BebasNeue-Regular.ttf',
    pesos: '400'
  },
  {
    familia: 'TE Caveat',
    arquivo: 'Caveat.ttf',
    origem: 'biblioteca/caveat/Caveat[wght].ttf',
    pesos: '400 700'
  },
  {
    familia: 'TE Montserrat',
    arquivo: 'Montserrat.ttf',
    origem: 'biblioteca/montserrat/Montserrat[wght].ttf',
    pesos: '100 900'
  },
  {
    familia: 'TE Space Mono',
    arquivo: 'SpaceMono-Regular.ttf',
    origem: 'biblioteca/spacemono/SpaceMono-Regular.ttf',
    pesos: '400'
  },
  {
    familia: 'TE Space Mono',
    arquivo: 'SpaceMono-Bold.ttf',
    origem: 'biblioteca/spacemono/SpaceMono-Bold.ttf',
    pesos: '700'
  },
  {
    familia: 'TE Anton',
    arquivo: 'Anton.ttf',
    origem: 'biblioteca/anton/Anton-Regular.ttf',
    pesos: '400'
  },
  {
    familia: 'TE Archivo Black',
    arquivo: 'ArchivoBlack.ttf',
    origem: 'biblioteca/archivoblack/ArchivoBlack-Regular.ttf',
    pesos: '400'
  }
] as const

/**
 * The custom property that names the account's font (the brand's `fonte`).
 * Whoever draws sets it with {@link slideMarca}, on the slide or on anything
 * above it; without it `marca` is the house's Manrope.
 */
export const SLIDE_VAR_DA_MARCA = '--te-fonte-marca'

/**
 * Every custom property {@link slideMarca} may set: the account's family
 * and the weights its files have; and, when that family is for titles only
 * ({@link slideSoDeTitulo}), the family and the weights of the running text.
 * Whoever sets them on a node that outlives a brand removes the ones a new
 * brand does not set.
 */
export const SLIDE_VARS_DA_MARCA = [
  SLIDE_VAR_DA_MARCA,
  '--te-marca-peso-de',
  '--te-marca-peso-ate',
  '--te-fonte-corpo',
  '--te-corpo-peso-de',
  '--te-corpo-peso-ate'
] as const

/**
 * How each font of the contract (`FONTES`) is drawn. `marca` is the
 * account's own font ({@link slideMarca}), or the house's Manrope while the
 * account picked none.
 */
export const SLIDE_FAMILIAS = {
  marca: "var(--te-fonte-marca, 'TE Manrope', sans-serif)",
  Sora: "'TE Sora', sans-serif",
  Inter: "'TE Inter', sans-serif",
  Manrope: "'TE Manrope', sans-serif",
  'Playfair Display': "'TE Playfair Display', serif",
  'Bebas Neue': "'TE Bebas Neue', sans-serif",
  Caveat: "'TE Caveat', cursive",
  Montserrat: "'TE Montserrat', sans-serif",
  'Space Mono': "'TE Space Mono', monospace",
  Anton: "'TE Anton', sans-serif",
  'Archivo Black': "'TE Archivo Black', sans-serif"
} as const

/** A text's `fonte` that is a font file of the project: `midia:<id>`. */
const FONTE_MIDIA = 'midia:'

/** A family's name as it may be written inside quotes in CSS. */
function nomeDeFamilia(nome: string) {
  return nome.replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 80)
}

/**
 * How a text's `fonte` is drawn: one of the contract's `FONTES`; or
 * `midia:<id>`, a font file of the project (family `TE midia <id>`); or
 * any other name, a family of the station's catalog (family `TE <name>`).
 * The last two only draw where their face is declared
 * ({@link SlideContexto}'s `faces`, {@link slideFaces}): without it the
 * text falls to the house's font, never to one of the machine.
 */
export function slideFamilia(fonte: string | undefined) {
  if (!fonte) return undefined

  const daCasa = (SLIDE_FAMILIAS as Record<string, string>)[fonte]

  if (daCasa) return daCasa

  const nome = fonte.startsWith(FONTE_MIDIA)
    ? `midia ${fonte.slice(FONTE_MIDIA.length)}`
    : fonte

  return `'TE ${nomeDeFamilia(nome)}', 'TE Manrope', sans-serif`
}

/**
 * One face of a font that is not the house's: `fonte` as the document
 * writes it (a catalog family's name, or `midia:<id>`) and where its file
 * is served.
 */
export type SlideFace = {
  fonte: string
  url: string
  /** `400`, or a range (`100 900`); absent = every weight */
  pesos?: string
  italico?: boolean
}

/** The `@font-face` rules of those faces. */
export function slideFaces(faces: readonly SlideFace[]) {
  return faces
    .map(face => {
      const familia = /'([^']+)'/.exec(slideFamilia(face.fonte) ?? '')?.[1]
      const url = face.url.replace(/['\\\n\r]/g, '')
      const pesos = /^\d{3}( \d{3})?$/.test(face.pesos ?? '')
        ? face.pesos
        : '100 900'

      return familia
        ? `@font-face{font-family:'${familia}';src:url('${url}');font-weight:${pesos};font-style:${face.italico ? 'italic' : 'normal'};font-display:block}`
        : ''
    })
    .join('\n')
}

/**
 * Every `fonte` the texts of these slides name that is not one of the
 * contract's `FONTES`: whoever draws declares a face for each.
 */
export function slideFontesDeFora(slides: readonly SlideSlide[]) {
  const fora = new Set<string>()

  for (const slide of slides) {
    for (const elemento of slide.elementos) {
      if (
        elemento.tipo === 'texto' &&
        elemento.fonte &&
        !(elemento.fonte in SLIDE_FAMILIAS)
      )
        fora.add(elemento.fonte)
    }
  }

  return [...fora]
}

/**
 * The weights the files of one of the contract's fonts have: `[lightest,
 * heaviest]`. Null = not one of them.
 */
export function slidePesosDaCasa(fonte: string): [number, number] | null {
  const familia = /'([^']+)'/.exec(
    (SLIDE_FAMILIAS as Record<string, string>)[fonte] ?? ''
  )?.[1]
  const pesos = SLIDE_FONTES.filter(face => face.familia === familia).flatMap(
    face => face.pesos.split(' ').map(Number)
  )

  return fonte !== 'marca' && pesos.length
    ? [Math.min(...pesos), Math.max(...pesos)]
    : null
}

/**
 * A family of the contract with ONE weight (Anton, Bebas Neue, Archivo
 * Black) is a title's family: heavy, narrow or caps only, never drawn for
 * reading a paragraph. As an account's font it writes the titles; the
 * running text of that account is the house's.
 */
export function slideSoDeTitulo(fonte: string | null | undefined) {
  const pesos = fonte ? slidePesosDaCasa(fonte) : null

  return !!pesos && pesos[0] === pesos[1]
}

/** The family of the running text of an account whose font is for titles only. */
const FONTE_DO_CORPO = 'Manrope'

/**
 * The account's font as the style that makes `marca` draw with it: one of
 * the contract's fonts (never `marca` itself), with the weights its files
 * have (a text asks for 800 and the family stops at 400: it is drawn at
 * 400, never thickened by the browser). Anything else, or none, is no
 * style at all: `marca` stays the house's.
 */
export function slideMarca(fonte: string | null | undefined): SlideEstilo {
  const familia =
    fonte && fonte !== 'marca'
      ? (SLIDE_FAMILIAS as Record<string, string>)[fonte]
      : undefined
  const pesos = familia ? slidePesosDaCasa(fonte!) : null

  if (!familia || !pesos) return {}

  const corpo = slideSoDeTitulo(fonte) ? slidePesosDaCasa(FONTE_DO_CORPO) : null

  return {
    [SLIDE_VAR_DA_MARCA]: familia,
    '--te-marca-peso-de': pesos[0],
    '--te-marca-peso-ate': pesos[1],
    ...(corpo
      ? {
          '--te-fonte-corpo': SLIDE_FAMILIAS[FONTE_DO_CORPO],
          '--te-corpo-peso-de': corpo[0],
          '--te-corpo-peso-ate': corpo[1]
        }
      : {})
  }
}

/** The weights of the house's own font (what `marca` is with no account font). */
const PESOS_DA_CASA = [200, 800] as const

/**
 * The weight a text is DRAWN with: the one asked, held inside the weights
 * its family has, so no browser ever fakes a bold (the editor, the measure,
 * "Baixar" and the SVG's outlines all read this same value).
 *
 * - one of the contract's fonts: its files' weights ({@link SLIDE_FONTES});
 * - a catalogue family: the weights of the faces declared for it;
 * - a font file of the project: as asked (one file is every weight);
 * - `marca` (or none): the account's, through {@link slideMarca}'s
 *   properties; `corpo` = a running text, which an account with a title's
 *   font writes in the house's.
 */
export function slidePeso(
  peso: number | undefined,
  fonte: string | undefined,
  corpo: boolean,
  contexto?: SlideContexto | null
): number | string | undefined {
  if (peso === undefined || peso === null) return undefined

  if (!fonte || fonte === 'marca') {
    const de = `var(--te-marca-peso-de, ${PESOS_DA_CASA[0]})`
    const ate = `var(--te-marca-peso-ate, ${PESOS_DA_CASA[1]})`

    return corpo
      ? `clamp(var(--te-corpo-peso-de, ${de}), ${peso}, var(--te-corpo-peso-ate, ${ate}))`
      : `clamp(${de}, ${peso}, ${ate})`
  }

  const daCasa = slidePesosDaCasa(fonte)
  const declarados = (contexto?.faces ?? [])
    .filter(
      face => face.fonte === fonte && /^\d{3}( \d{3})?$/.test(face.pesos ?? '')
    )
    .flatMap(face => face.pesos!.split(' ').map(Number))
  const faixa =
    daCasa ??
    (declarados.length
      ? [Math.min(...declarados), Math.max(...declarados)]
      : null)

  return faixa ? Math.min(Math.max(peso, faixa[0]!), faixa[1]!) : peso
}

/**
 * The family a text is drawn with. `corpo`: a running text "da marca" is
 * the account's body family when its font is for titles only.
 */
function familiaDoTexto(fonte: string | undefined, corpo: boolean) {
  return corpo && (!fonte || fonte === 'marca')
    ? `var(--te-fonte-corpo, ${SLIDE_FAMILIAS.marca})`
    : slideFamilia(fonte)
}

const ALINHADO = {
  esquerda: 'left',
  centro: 'center',
  direita: 'right'
} as const

/** A media as a slide needs it (the contract's `Midia`, loosely). */
export type SlideMidia = { url?: string; previa?: string }
export type SlideMidias = Record<string, SlideMidia | undefined>
/** The link a media is drawn from. */
export type SlideUrlDe = (midia: SlideMidia | undefined) => string | undefined

/** The contract's `Sombra`, `Traco`, `Pintura`, `Parte`, loosely. */
export type SlideSombra = {
  x: number
  y: number
  borrao: number
  cor: string
  /** a box's shadow only (a shape): grows, or shrinks, before the blur */
  espalhar?: number
}
export type SlideTraco = { cor: string; largura: number }
export type SlidePintura =
  | string
  | {
      tipo: string
      angulo?: number
      paradas: readonly { cor: string; em: number }[]
    }
/** (114) A gradient alone: what a text's letters may be painted with. */
export type SlideGradiente = Exclude<SlidePintura, string>
export type SlideParte = {
  texto: string
  cor?: string
  degrade?: SlideGradiente
  peso?: number
  tamanho?: number
  fundo?: string
  italico?: boolean
}
export type SlideFormaVetor = {
  tipo: string
  geo: Record<string, string | number>
  fill?: string
  stroke?: string
  strokeWidth?: number
  linecap?: string
  linejoin?: string
  fillRule?: string
  transform?: string
  camada?: string
}

/** The contract's `Elemento`, loosely (this file imports nothing). */
export type SlideElemento = {
  id: string
  tipo: string
  x: number
  y: number
  largura: number
  rotacao?: number
  opacidade?: number
  midia?: string
  texto?: string
  partes?: readonly SlideParte[]
  tamanho?: number
  peso?: number
  cor?: string
  degrade?: SlideGradiente
  fundo?: SlidePintura
  raio?: number
  fonte?: string
  alinhamento?: string
  entrelinha?: number
  espacamento?: number
  caixaAlta?: boolean
  italico?: boolean
  contorno?: SlideTraco
  sombra?: SlideSombra
  altura?: number
  encaixe?: string
  foco?: { x: number; y: number }
  ajuste?: { brilho?: number; contraste?: number; saturacao?: number }
  forma?: string
  borda?: SlideTraco
  nome?: string
  traco?: number
  caixa?: { largura: number; altura: number }
  formas?: readonly SlideFormaVetor[]
  parte?: string
}
export type SlideSlide = {
  id: string
  fundo: string
  fundoFoco?: { x: number; y: number }
  cores?: Record<string, string>
  elementos: readonly SlideElemento[]
}

/**
 * One shape of an icon, on a 24 × 24 grid: `t` is the SVG element, the
 * numbers and `d` / `points` its geometry; `cheio` = filled with the
 * icon's color (the rest is stroke only).
 */
export type SlideFormaDeIcone = {
  t: string
  cheio?: boolean
  [chave: string]: string | number | boolean | undefined
}
/** The library's icons by id (`src/telas/icones.json` at the station). */
export type SlideIcones = Record<string, readonly SlideFormaDeIcone[]>

/**
 * What a slide is drawn with that is not in the slide: all optional, and a
 * slide of only texts and images of the house's fonts needs none of it.
 */
export type SlideContexto = {
  /** the icon table: without it an `icone` draws nothing */
  icones?: SlideIcones
  /** the account's brand: `marca` / `marca2`, the `marca` element */
  marca?: {
    nome?: string | null
    cores?: readonly string[] | null
    /** the logo's link, as the page loads it */
    logo?: string | null
  } | null
  /** the piece's palette (`PecaSlides.cores`): what `cor:<nome>` reads */
  cores?: Record<string, string> | null
  /** the piece's page dots (`PecaSlides.pontos`) */
  pontos?: {
    cor: string
    x: number
    y: number
    alinhamento?: string
  } | null
  /** this slide's place in its piece, from 0, and how many there are */
  indice?: number
  total?: number
  /** the faces of the fonts that are not the house's */
  faces?: readonly SlideFace[]
}

/** Inline styles, as React's `style` and `node.style` both take them. */
export type SlideEstilo = Record<string, string | number | undefined>

/**
 * From this `tamanho` up a text is a title: its lines are balanced (no
 * word alone on the last one), as every title of the house was. The
 * editor, the measure and the render lay it out with this same rule.
 */
export const SLIDE_TITULO_DESDE = 56

/**
 * Under this `tamanho` a text never has its letters pulled together: the
 * drawing's default (-0.01 em) glues them when the letters are small.
 */
export const SLIDE_APERTO_DESDE = 40

/** The letters of the monogram, as a share of the disc's width. */
export const SLIDE_MONOGRAMA_LETRA = 0.39

/**
 * The initials an account with no logo is drawn by: the first letter of
 * its first two words that count (a word of 3+ letters, or a capitalised
 * one), else the name's first two letters.
 */
export function slideIniciais(nome: string | null | undefined) {
  const limpo = (nome ?? '').trim()

  if (!limpo) return ''

  return (
    limpo
      .split(/\s+/)
      .filter(palavra => palavra.length > 2 || /^[A-ZÀ-Ú]/.test(palavra))
      .slice(0, 2)
      .map(palavra => (palavra[0] ?? '').toUpperCase())
      .join('') || limpo.slice(0, 2).toUpperCase()
  )
}

/** What `marca` is while the account has no color of its own. */
export const SLIDE_COR_DA_CASA = '#2563eb'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** `a` mixed with `b` by `p` (0 = a): both `#rgb` or `#rrggbb`. */
function misturar(a: string, b: string, p: number) {
  const canais = (cor: string) => {
    const v = cor.slice(1)
    const cheio =
      v.length === 3
        ? v
            .split('')
            .map(letra => letra + letra)
            .join('')
        : v

    return [0, 2, 4].map(i => parseInt(cheio.slice(i, i + 2), 16))
  }
  const de = canais(a)
  const para = canais(b)

  return `#${de
    .map((canal, i) =>
      Math.round(canal + (para[i]! - canal) * p)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

/**
 * A color of the contract as CSS: `marca` and `marca2` are the account's
 * (the second, when the account has only one, is the first darkened, as
 * the video's screens do); `cor:<nome>` is the slide's own palette, then
 * the piece's; `transparente` is no color. Anything else is CSS already.
 */
export function slideCor(
  cor: string | undefined,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
): string | undefined {
  if (cor === undefined || cor === null) return undefined

  const cores = (contexto?.marca?.cores ?? []).filter(
    valor => typeof valor === 'string' && HEX.test(valor)
  )
  const primeira = cores[0] ?? SLIDE_COR_DA_CASA

  if (cor === 'marca') return primeira
  if (cor === 'marca2') return cores[1] ?? misturar(primeira, '#17131f', 0.45)
  if (cor === 'transparente') return 'transparent'

  if (cor.startsWith('cor:')) {
    const nome = cor.slice(4)
    const achada =
      (slide?.cores && Object.hasOwn(slide.cores, nome)
        ? slide.cores[nome]
        : undefined) ??
      (contexto?.cores && Object.hasOwn(contexto.cores, nome)
        ? contexto.cores[nome]
        : undefined)

    // a palette's color may be the account's, never another palette name
    return typeof achada === 'string' && !achada.startsWith('cor:')
      ? slideCor(achada, contexto)
      : 'transparent'
  }

  return cor
}

/** A `Pintura` as a CSS `background`. */
export function slidePintura(
  pintura: SlidePintura | undefined,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
): string | undefined {
  if (pintura === undefined || pintura === null) return undefined
  if (typeof pintura === 'string') return slideCor(pintura, contexto, slide)

  const paradas = (Array.isArray(pintura.paradas) ? pintura.paradas : [])
    .map(parada => `${slideCor(parada.cor, contexto, slide)} ${parada.em}%`)
    .join(', ')

  if (!paradas) return undefined

  return pintura.tipo === 'radial'
    ? `radial-gradient(circle, ${paradas})`
    : `linear-gradient(${pintura.angulo ?? 180}deg, ${paradas})`
}

/**
 * (2026-11-25, CONTRATO_PEDIDOS 114) The gradient a text's letters, or a
 * part's, are painted with, as a CSS `background-image`; nothing for no
 * gradient, or one with no stops. The text then has a transparent colour
 * and its background clipped to its letters.
 */
export function slideDegrade(
  degrade: SlideGradiente | undefined | null,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
): string | undefined {
  if (
    !degrade ||
    typeof degrade !== 'object' ||
    !Array.isArray(degrade.paradas)
  )
    return undefined

  return slidePintura(degrade, contexto, slide)
}

/** (114) A text (or the brand's name) with gradient letters: never a pill. */
function letrasEmDegrade(elemento: {
  degrade?: SlideGradiente
  fundo?: SlidePintura
}) {
  return (
    !elemento.fundo &&
    !!elemento.degrade &&
    typeof elemento.degrade === 'object' &&
    Array.isArray(elemento.degrade.paradas) &&
    elemento.degrade.paradas.length > 0
  )
}

/**
 * The style sheet of a slide: the font faces and the three classes of
 * {@link slideClasse}. `urlDaFonte` says where each `arquivo` of
 * {@link SLIDE_FONTES} is served. Everything a text inherits is set here,
 * so a slide reads the same under any page. `font-optical-sizing: none`:
 * a font with an optical size axis (Inter) would otherwise change its
 * letters, and where a line breaks, with the width the slide is drawn at
 * (the stage's few hundred px against the render's 1080).
 */
export function slideCss(urlDaFonte: (arquivo: string) => string) {
  const faces = SLIDE_FONTES.map(
    fonte =>
      `@font-face{font-family:'${fonte.familia}';src:url('${urlDaFonte(fonte.arquivo)}') format('truetype');font-weight:${fonte.pesos};font-style:normal;font-display:block}`
  )

  return [
    ...faces,
    '.te-slide-caixa{position:absolute;box-sizing:border-box;display:block;margin:0;text-align:left;direction:ltr}',
    '.te-slide-caixa>img{display:block;width:100%;max-width:100%;height:auto;margin:0;border:0}',
    '.te-slide-caixa>svg{display:block;width:100%;height:auto;margin:0;overflow:visible}',
    // A part's ground is a marker stroke under its words, line by line.
    '.te-slide-parte-fundo{padding:0 0.14em;border-radius:0.14em;-webkit-box-decoration-break:clone;box-decoration-break:clone}',
    // One word with a ground is a block around its line (a phrase breaks
    // in lines, so it keeps the marker). As tall as the text's own line
    // plus the padding: the old cover's band (`.faixa`), to the pixel.
    '.te-slide-parte-bloco{display:inline-block;padding:0.04em 0.2em 0.06em;border-radius:0.04em}',
    '.te-slide-pontos{position:absolute;display:flex;transform:translate(-50%,-50%);gap:calc(var(--u) * 8);margin:0}',
    '.te-slide-pontos>span{display:block;width:calc(var(--u) * 10);height:calc(var(--u) * 10);border-radius:999px}',
    // the slide one is on: a dash, not one more dot
    '.te-slide-pontos>span[data-atual]{width:calc(var(--u) * 28)}',
    `.te-slide-texto{font-family:${SLIDE_FAMILIAS.marca};font-style:normal;font-variant:normal;font-stretch:normal;font-kerning:auto;font-feature-settings:normal;font-variation-settings:normal;font-optical-sizing:none;font-synthesis-weight:none;line-height:1.12;letter-spacing:-0.01em;word-spacing:0;text-transform:none;text-indent:0;text-shadow:none;text-decoration:none;text-rendering:auto;white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;hyphens:manual;tab-size:8;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}`,
    // A text with a ground is a pill: it hugs its words.
    '.te-slide-pilula{border-radius:999px;padding:0.5em 1em;letter-spacing:0.06em;white-space:pre}',
    // An account with no logo: a disc of its color with its initials.
    '.te-slide-monograma{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:1;border-radius:50%;color:#ffffff;font-weight:clamp(var(--te-marca-peso-de, 200), 800, var(--te-marca-peso-ate, 800));line-height:1;letter-spacing:0;white-space:pre;overflow:hidden}',
    // A logo given a HEIGHT: as tall as its box and as wide as its own
    // proportion makes it (a wide logo grows sideways, a monogram is a disc
    // of that height), placed in the box by `alinhamento`.
    '.te-slide-logo{display:flex;align-items:center;justify-content:flex-start}',
    '.te-slide-logo>img{flex:none;width:auto;height:100%;max-width:100%;object-fit:contain}',
    '.te-slide-logo>.te-slide-monograma{flex:none;width:auto;height:100%;container-type:size}',
    `.te-slide-logo>.te-slide-monograma>span{font-size:${SLIDE_MONOGRAMA_LETRA * 100}cqh}`
  ].join('\n')
}

/** `--u`: one 1080th of the width the slide is drawn at. */
export function slideUnidade(largura: number): SlideEstilo {
  return { '--u': `${largura / 1080}px` }
}

/** A `tamanho` of the contract (px at 1080 wide) as CSS. */
export function slideTamanho(tamanho: number) {
  return `calc(var(--u) * ${tamanho})`
}

/**
 * A page dot that is not the current one (I1, D13): a quiet grey that
 * shows on the slide's OWN ground, the old carousel's `#d9d8e3` on a light
 * slide and a soft white on a dark one. A ground that is not one colour (a
 * picture, a gradient, none) keeps the dots' own colour at 30%, which was
 * the rule for every slide and vanished on a slide of that colour's tone.
 */
export function slidePontoApagado(
  chao: string | undefined,
  cor: string | undefined
): SlideEstilo {
  if (typeof chao !== 'string' || !HEX.test(chao))
    return { background: cor, opacity: 0.3 }

  const v = chao.slice(1)
  const cheio =
    v.length === 3
      ? v
          .split('')
          .map(letra => letra + letra)
          .join('')
      : v
  const [r, g, b] = [0, 2, 4].map(i => parseInt(cheio.slice(i, i + 2), 16))
  const luz = (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255

  return { background: luz > 0.6 ? '#d9d8e3' : 'rgba(255,255,255,0.28)' }
}

/**
 * A slide's ground: a colour, a CSS gradient, nothing (`transparente`), or
 * a media of the project that covers it (`fundoFoco`: the point of it that
 * stays in view).
 */
export function slideFundo(
  fundo: string,
  midias: SlideMidias,
  urlDe: SlideUrlDe,
  contexto?: SlideContexto | null,
  slide?: {
    cores?: Record<string, string>
    fundoFoco?: { x: number; y: number }
  } | null
): SlideEstilo {
  // `midia:<id>` (contract v2); a bare id is what wave 1 wrote.
  const url = urlDe(midias[fundo.startsWith('midia:') ? fundo.slice(6) : fundo])
  const foco = slide?.fundoFoco

  return url
    ? {
        background: `${foco ? `${foco.x}% ${foco.y}%` : 'center'} / cover no-repeat url('${url}')`
      }
    : { background: slideCor(fundo, contexto, slide) }
}

/** The classes of an element's box. */
export function slideClasse(elemento: SlideElemento) {
  return elemento.tipo === 'texto' ||
    (elemento.tipo === 'marca' && elemento.parte === 'nome')
    ? elemento.fundo
      ? 'te-slide-caixa te-slide-texto te-slide-pilula'
      : 'te-slide-caixa te-slide-texto'
    : elemento.tipo === 'marca' && elemento.altura !== undefined
      ? 'te-slide-caixa te-slide-logo'
      : 'te-slide-caixa'
}

/**
 * A `Sombra` as the offsets and blur of a CSS shadow. `daCaixa`: a box's
 * shadow, the only one that takes `espalhar` (a text's and a drawing's
 * shadow follow their outline: CSS has no spread there).
 */
function sombraCss(
  sombra: SlideSombra,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null,
  daCaixa = false
) {
  const espalhar =
    daCaixa && sombra.espalhar ? ` ${slideTamanho(sombra.espalhar)}` : ''

  return `${slideTamanho(sombra.x)} ${slideTamanho(sombra.y)} ${slideTamanho(sombra.borrao)}${espalhar} ${slideCor(sombra.cor, contexto, slide)}`
}

/** What every element's box has: its place, its turn, how solid it is. */
function lugar(elemento: SlideElemento): SlideEstilo {
  return {
    left: `${elemento.x}%`,
    top: `${elemento.y}%`,
    transform: elemento.rotacao ? `rotate(${elemento.rotacao}deg)` : undefined,
    opacity:
      elemento.opacidade === undefined ? undefined : elemento.opacidade / 100
  }
}

/** The inline style of an element's box. */
export function slideCaixa(
  elemento: SlideElemento,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
): SlideEstilo {
  const caixa = lugar(elemento)
  const cor = (valor: string | undefined) => slideCor(valor, contexto, slide)

  if (elemento.tipo === 'imagem') {
    return {
      ...caixa,
      width: `${elemento.largura}%`,
      height: elemento.altura === undefined ? undefined : `${elemento.altura}%`
    }
  }

  if (elemento.tipo === 'forma') {
    const borda = elemento.borda
    const estilo: SlideEstilo = {
      ...caixa,
      width: `${elemento.largura}%`,
      boxShadow: elemento.sombra
        ? sombraCss(elemento.sombra, contexto, slide, true)
        : undefined
    }

    // A line: one stroke along the middle of its box.
    if (elemento.forma === 'linha') {
      const meio = elemento.y + (elemento.altura ?? 0) / 2

      return {
        ...estilo,
        top: borda
          ? `calc(${meio}% - ${slideTamanho(borda.largura / 2)})`
          : caixa.top,
        height: borda
          ? slideTamanho(borda.largura)
          : `${elemento.altura ?? 0}%`,
        background: borda
          ? cor(borda.cor)
          : slidePintura(elemento.fundo, contexto, slide),
        borderRadius:
          elemento.raio === undefined ? undefined : slideTamanho(elemento.raio)
      }
    }

    return {
      ...estilo,
      height: `${elemento.altura ?? 0}%`,
      background: slidePintura(elemento.fundo, contexto, slide),
      border: borda
        ? `${slideTamanho(borda.largura)} solid ${cor(borda.cor)}`
        : undefined,
      borderRadius:
        elemento.forma === 'elipse'
          ? '50%'
          : elemento.raio === undefined
            ? undefined
            : slideTamanho(elemento.raio)
    }
  }

  const nome = elemento.tipo === 'marca' && elemento.parte === 'nome'

  if (elemento.tipo !== 'texto' && !nome) {
    // the account's logo with a height: its box, and where in it the logo sits
    if (elemento.tipo === 'marca' && elemento.altura !== undefined)
      return {
        ...caixa,
        width: `${elemento.largura}%`,
        height: `${elemento.altura}%`,
        justifyContent:
          elemento.alinhamento === 'centro'
            ? 'center'
            : elemento.alinhamento === 'direita'
              ? 'flex-end'
              : undefined
      }

    return { ...caixa, width: `${elemento.largura}%` }
  }

  const fundo = typeof elemento.fundo === 'string' ? elemento.fundo : undefined
  const contorno = elemento.contorno
  // (114) the letters a gradient: never on a pill (its ground is the box's)
  const letras = fundo
    ? undefined
    : slideDegrade(elemento.degrade, contexto, slide)
  const tamanho = elemento.tamanho ?? (nome ? 48 : 0)
  // under a title's size a text "da marca" is running text
  const corpo = tamanho < SLIDE_TITULO_DESDE

  return {
    ...caixa,
    // A pill hugs its words.
    width: fundo ? undefined : `${elemento.largura}%`,
    // A title's lines are balanced (a pill is one line: nothing to balance).
    textWrap: !fundo && tamanho >= SLIDE_TITULO_DESDE ? 'balance' : undefined,
    fontSize: slideTamanho(tamanho),
    fontWeight: slidePeso(
      elemento.peso ?? (nome ? 800 : undefined),
      elemento.fonte,
      corpo,
      contexto
    ),
    fontFamily: familiaDoTexto(elemento.fonte, corpo),
    fontStyle: elemento.italico ? 'italic' : undefined,
    textAlign: elemento.alinhamento
      ? (ALINHADO as Record<string, string>)[elemento.alinhamento]
      : undefined,
    lineHeight: elemento.entrelinha,
    letterSpacing:
      elemento.espacamento === undefined
        ? // the brand's name takes no `espacamento`: its letters are never
          // pulled together (small, in a footer, they would glue)
          nome
          ? '0em'
          : undefined
        : `${elemento.espacamento}em`,
    textTransform: elemento.caixaAlta ? 'uppercase' : undefined,
    color: letras
      ? 'transparent'
      : cor(elemento.cor ?? (nome ? 'marca' : undefined)),
    background: cor(fundo),
    backgroundImage: letras,
    WebkitBackgroundClip: letras ? 'text' : undefined,
    backgroundClip: letras ? 'text' : undefined,
    // (the letters are transparent: the caret, while editing, in their colour)
    caretColor: letras
      ? cor(elemento.cor ?? (nome ? 'marca' : undefined))
      : undefined,
    borderRadius:
      fundo && elemento.raio !== undefined
        ? slideTamanho(elemento.raio)
        : undefined,
    WebkitTextStroke:
      contorno && !letras
        ? `${slideTamanho(contorno.largura)} ${cor(contorno.cor)}`
        : undefined,
    paintOrder: contorno && !letras ? 'stroke fill' : undefined,
    textShadow:
      elemento.sombra && !letras
        ? sombraCss(elemento.sombra, contexto, slide)
        : undefined,
    filter: letras
      ? filtroDasLetras(contorno, elemento.sombra, contexto, slide)
      : undefined
  }
}

/** The inline style of one part of a text. */
export function slideParte(
  parte: SlideParte,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null,
  elemento?: {
    espacamento?: number
    fonte?: string
    tamanho?: number
    contorno?: SlideTraco
    sombra?: SlideSombra
    fundo?: SlidePintura
    degrade?: SlideGradiente
  } | null
): SlideEstilo {
  // (114) a part's letters a gradient (never with its own marker), each of
  // its lines on its own (`clone`: the box of each line, as the SVG draws it)
  const letras = parte.fundo
    ? undefined
    : slideDegrade(parte.degrade, contexto, slide)
  // the text's outline and shadow, which the text draws over its letters
  // (`text-shadow`, the stroke): over this part they would cover the
  // gradient, so the part draws them behind its own letters. A text whose
  // letters are a gradient already draws them behind all of them.
  const doTexto =
    letras &&
    elemento &&
    !letrasEmDegrade(elemento) &&
    (elemento.contorno || elemento.sombra)
      ? elemento
      : null

  return {
    color: letras ? 'transparent' : slideCor(parte.cor, contexto, slide),
    backgroundImage: letras,
    WebkitBackgroundClip: letras ? 'text' : undefined,
    backgroundClip: letras ? 'text' : undefined,
    WebkitBoxDecorationBreak: letras ? 'clone' : undefined,
    boxDecorationBreak: letras ? 'clone' : undefined,
    WebkitTextStroke: doTexto?.contorno ? '0 transparent' : undefined,
    textShadow: doTexto?.sombra ? 'none' : undefined,
    filter: doTexto
      ? filtroDasLetras(doTexto.contorno, doTexto.sombra, contexto, slide)
      : undefined,
    // (a part is written in its text's family, whatever its own size)
    fontWeight: slidePeso(
      parte.peso,
      elemento?.fonte,
      (elemento?.tamanho ?? SLIDE_TITULO_DESDE) < SLIDE_TITULO_DESDE,
      contexto
    ),
    fontSize:
      parte.tamanho === undefined ? undefined : slideTamanho(parte.tamanho),
    // a small part of a big text ("R$", the cents of a price) keeps its
    // letters apart: the text's negative spacing is for its big letters
    letterSpacing:
      parte.tamanho !== undefined &&
      parte.tamanho < SLIDE_APERTO_DESDE &&
      (elemento?.espacamento ?? -0.01) < 0
        ? '0em'
        : undefined,
    fontStyle:
      parte.italico === undefined
        ? undefined
        : parte.italico
          ? 'italic'
          : 'normal',
    background: slideCor(parte.fundo, contexto, slide)
  }
}

/**
 * The inline style of an image element's `<img>`: how it fills a box with
 * a height, its corners, and its filters in order (the adjustment, the
 * outline that follows its alpha, the shadow).
 */
export function slideImagem(
  elemento: SlideElemento,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
): SlideEstilo {
  const filtros: string[] = []
  const { ajuste, contorno, sombra, foco } = elemento

  if (ajuste?.brilho !== undefined)
    filtros.push(`brightness(${ajuste.brilho}%)`)

  if (ajuste?.contraste !== undefined)
    filtros.push(`contrast(${ajuste.contraste}%)`)

  if (ajuste?.saturacao !== undefined)
    filtros.push(`saturate(${ajuste.saturacao}%)`)

  if (contorno) filtros.push(...contornoDeSombras(contorno, contexto, slide))

  if (sombra) filtros.push(`drop-shadow(${sombraCss(sombra, contexto, slide)})`)

  const comAltura = elemento.altura !== undefined

  return {
    height: comAltura ? '100%' : undefined,
    objectFit: comAltura
      ? elemento.encaixe === 'conter'
        ? 'contain'
        : 'cover'
      : undefined,
    objectPosition: foco ? `${foco.x}% ${foco.y}%` : undefined,
    borderRadius:
      elemento.raio === undefined ? undefined : slideTamanho(elemento.raio),
    filter: filtros.length ? filtros.join(' ') : undefined
  }
}

/**
 * An outline of what is drawn (its alpha), as thick as `largura` all
 * around: eight shadows without blur, one per direction. Filters in a chain
 * ADD UP (each shadow also moves the ones before it: to one side, 0.707 +
 * 1 + 0.707 steps), so each step is the width over 1 + √2.
 */
function contornoDeSombras(
  contorno: SlideTraco,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
) {
  const cor = slideCor(contorno.cor, contexto, slide)
  const passoDe = contorno.largura / (1 + Math.SQRT2)
  const filtros: string[] = []

  for (let passo = 0; passo < 8; passo++) {
    const angulo = (passo * Math.PI) / 4
    const x = Math.round(Math.cos(angulo) * passoDe * 1000) / 1000
    const y = Math.round(Math.sin(angulo) * passoDe * 1000) / 1000

    filtros.push(`drop-shadow(${slideTamanho(x)} ${slideTamanho(y)} 0 ${cor})`)
  }

  return filtros
}

/**
 * (114) A text's outline and shadow drawn BEHIND letters painted with a
 * gradient, as a filter of what is drawn. A `text-shadow` is painted OVER a
 * background clipped to the letters (measured in Chrome: a red shadow
 * covered the gold), and a `-webkit-text-stroke` with no fill colour shows
 * its inner half over them. The outline is the stroke's outer half (what
 * `paint-order: stroke fill` shows of it), so a text keeps its thickness.
 */
function filtroDasLetras(
  contorno: SlideTraco | undefined,
  sombra: SlideSombra | undefined,
  contexto?: SlideContexto | null,
  slide?: { cores?: Record<string, string> } | null
) {
  const filtros = contorno
    ? contornoDeSombras(
        { cor: contorno.cor, largura: contorno.largura / 2 },
        contexto,
        slide
      )
    : []

  if (sombra) filtros.push(`drop-shadow(${sombraCss(sombra, contexto, slide)})`)

  return filtros.length ? filtros.join(' ') : undefined
}

/** Only what is set: `style.x = undefined` writes the word "undefined". */
function estilo(no: HTMLElement | SVGElement, css: SlideEstilo) {
  for (const [chave, valor] of Object.entries(css)) {
    if (valor === undefined || valor === null) {
      continue
    }

    if (chave.startsWith('--')) {
      no.style.setProperty(chave, String(valor))
    } else {
      ;(no.style as unknown as Record<string, string>)[chave] = String(valor)
    }
  }
}

const SVG = 'http://www.w3.org/2000/svg'

/** The SVG elements a drawing may have and the geometry each takes. */
export const SLIDE_FORMAS_SVG: Record<string, readonly string[]> = {
  path: ['d'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  polygon: ['points'],
  polyline: ['points'],
  line: ['x1', 'y1', 'x2', 'y2']
}

/** A geometry value: a number, or the text of a path / a list of points. */
const GEO = /^[-+0-9.,\sA-Za-z]*$/
/** `transform`: only translate, rotate and scale, with numbers. */
export const SLIDE_TRANSFORM =
  /^(\s*(translate|rotate|scale)\(\s*-?[0-9.]+(\s*[,\s]\s*-?[0-9.]+){0,2}\s*\)\s*)+$/
const PONTAS = ['round', 'butt', 'square']
const JUNTAS = ['round', 'miter', 'bevel']

/** One shape of the closed list, with only the geometry it may take. */
function formaSvg(
  documento: Document,
  tipo: string,
  geo: Record<string, unknown>
) {
  const chaves = Object.hasOwn(SLIDE_FORMAS_SVG, tipo)
    ? SLIDE_FORMAS_SVG[tipo]!
    : null

  if (!chaves) return null

  const no = documento.createElementNS(SVG, tipo)

  for (const chave of chaves) {
    const valor = geo[chave]

    if (
      (typeof valor === 'number' && Number.isFinite(valor)) ||
      (typeof valor === 'string' && GEO.test(valor))
    )
      no.setAttribute(chave, String(valor))
  }

  return no
}

/** An `<svg>` that fills its box's width, in its own units. */
function quadroSvg(documento: Document, largura: number, altura: number) {
  const svg = documento.createElementNS(SVG, 'svg')

  svg.setAttribute('viewBox', `0 0 ${largura} ${altura}`)
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')

  return svg
}

/** An icon of the table: strokes of one color on a 24 × 24 grid. */
function desenharIcone(
  documento: Document,
  elemento: SlideElemento,
  formas: readonly SlideFormaDeIcone[],
  cor: string
) {
  const svg = quadroSvg(documento, 24, 24)

  svg.setAttribute('stroke', cor)
  svg.setAttribute('stroke-width', String(elemento.traco ?? 2))
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')

  for (const forma of formas) {
    const no = formaSvg(documento, forma.t, forma)

    if (!no) continue

    if (forma.cheio) no.setAttribute('fill', cor)

    svg.appendChild(no)
  }

  return svg
}

/** A vector drawing: each shape of the document, painted with its colors. */
function desenharVetor(
  documento: Document,
  elemento: SlideElemento,
  cor: (valor: string | undefined) => string | undefined
) {
  const svg = quadroSvg(
    documento,
    elemento.caixa?.largura ?? 100,
    elemento.caixa?.altura ?? 100
  )

  for (const forma of elemento.formas ?? []) {
    const no = formaSvg(documento, forma.tipo, forma.geo ?? {})

    if (!no) continue

    // said or not, the fill is written: a shape of strokes is never black
    no.setAttribute(
      'fill',
      forma.fill === undefined
        ? forma.stroke === undefined
          ? '#000000'
          : 'none'
        : forma.fill === 'none'
          ? 'none'
          : (cor(forma.fill) ?? 'none')
    )

    if (forma.stroke !== undefined) {
      no.setAttribute('stroke', cor(forma.stroke) ?? 'none')
      no.setAttribute('stroke-width', String(forma.strokeWidth ?? 1))
    }

    if (forma.linecap && PONTAS.includes(forma.linecap))
      no.setAttribute('stroke-linecap', forma.linecap)

    if (forma.linejoin && JUNTAS.includes(forma.linejoin))
      no.setAttribute('stroke-linejoin', forma.linejoin)

    if (forma.fillRule === 'evenodd' || forma.fillRule === 'nonzero')
      no.setAttribute('fill-rule', forma.fillRule)

    if (forma.transform && SLIDE_TRANSFORM.test(forma.transform))
      no.setAttribute('transform', forma.transform)

    if (forma.camada) no.setAttribute('data-camada', forma.camada)

    svg.appendChild(no)
  }

  return svg
}

/**
 * A slide drawn with plain DOM nodes into `no` (its ground and one box per
 * element, back to front, then the piece's page dots). The caller gives
 * `no` its width, its height and `--u` ({@link slideUnidade}), and the
 * page {@link slideCss}. `contexto`: what is not in the slide
 * ({@link SlideContexto}).
 */
export function desenharSlide(
  no: HTMLElement,
  slide: SlideSlide,
  midias: SlideMidias,
  urlDe: SlideUrlDe,
  contexto?: SlideContexto | null
) {
  const documento = no.ownerDocument
  const cor = (valor: string | undefined) => slideCor(valor, contexto, slide)

  no.replaceChildren()
  no.style.background = ''
  estilo(no, slideFundo(slide.fundo, midias, urlDe, contexto, slide))

  // the faces of the fonts that are not the house's: the ones the caller
  // names, and every font file of the project a text of this slide uses
  const faces: SlideFace[] = [...(contexto?.faces ?? [])]

  for (const fonte of slideFontesDeFora([slide])) {
    const url = fonte.startsWith(FONTE_MIDIA)
      ? urlDe(midias[fonte.slice(FONTE_MIDIA.length)])
      : undefined

    if (url && !faces.some(face => face.fonte === fonte))
      faces.push({ fonte, url })
  }

  if (faces.length) {
    const folha = documento.createElement('style')

    folha.dataset.slideFaces = '1'
    folha.textContent = slideFaces(faces)
    no.appendChild(folha)
  }

  for (const elemento of slide.elementos) {
    const caixa = documento.createElement('span')

    caixa.className = slideClasse(elemento)
    caixa.dataset.slideEl = elemento.id
    estilo(caixa, slideCaixa(elemento, contexto, slide))

    if (elemento.tipo === 'texto') {
      if (elemento.partes?.length) {
        const partesDoTexto = elemento.partes

        for (const [indice, parte] of partesDoTexto.entries()) {
          const trecho = documento.createElement('span')

          // A line break at the edge of a part with a ground stays out of
          // the ground (inside it, the marker left a stroke on the line
          // above or below).
          const quebras = parte.fundo
            ? /^(\n*)([\s\S]*?)(\n*)$/.exec(parte.texto)
            : null
          const [antes, miolo, depois] = quebras
            ? [quebras[1]!, quebras[2]!, quebras[3]!]
            : ['', parte.texto, '']

          // One word alone (a space, or nothing, on each side; a closing
          // mark may follow) is a block tight to its letters. A phrase, or a
          // piece glued to a word, keeps the marker: a block never breaks
          // in lines and a line could break around it.
          const antesDela = `${partesDoTexto
            .slice(0, indice)
            .map(outra => outra.texto)
            .join('')}${antes}`.slice(-1)
          const depoisDela = `${depois}${partesDoTexto
            .slice(indice + 1)
            .map(outra => outra.texto)
            .join('')}`.slice(0, 1)
          const sozinha =
            !/\s/.test(miolo.trim()) &&
            (antesDela === '' || /\s/.test(antesDela)) &&
            (depoisDela === '' || /[\s.,;:!?…)]/.test(depoisDela))

          if (parte.fundo)
            trecho.className = sozinha
              ? 'te-slide-parte-fundo te-slide-parte-bloco'
              : 'te-slide-parte-fundo'

          trecho.textContent = miolo
          // (114) which part it is: the SVG reads a gradient part's paint here
          trecho.dataset.slideParte = String(indice)
          estilo(trecho, slideParte(parte, contexto, slide, elemento))

          // (224) the text's own corner, on the ground of its parts too
          if (parte.fundo && elemento.raio !== undefined)
            trecho.style.borderRadius = slideTamanho(elemento.raio)

          if (antes) caixa.appendChild(documento.createTextNode(antes))

          caixa.appendChild(trecho)

          if (depois) caixa.appendChild(documento.createTextNode(depois))
        }
      } else {
        caixa.textContent = elemento.texto ?? ''
      }
    } else if (elemento.tipo === 'imagem') {
      const imagem = documento.createElement('img')
      const url = urlDe(midias[elemento.midia ?? ''])

      imagem.alt = ''
      imagem.draggable = false
      estilo(imagem, slideImagem(elemento, contexto, slide))

      if (url) imagem.src = url

      caixa.appendChild(imagem)
    } else if (elemento.tipo === 'icone') {
      const formas =
        contexto?.icones && Object.hasOwn(contexto.icones, elemento.nome ?? '')
          ? contexto.icones[elemento.nome ?? '']
          : undefined

      if (formas)
        caixa.appendChild(
          desenharIcone(
            documento,
            elemento,
            formas,
            cor(elemento.cor) ?? 'currentColor'
          )
        )
    } else if (elemento.tipo === 'vetor') {
      caixa.appendChild(desenharVetor(documento, elemento, cor))
    } else if (elemento.tipo === 'marca') {
      const logo = elemento.parte === 'logo' ? contexto?.marca?.logo : null

      if (logo) {
        const imagem = documento.createElement('img')

        imagem.alt = ''
        imagem.draggable = false
        imagem.src = logo
        caixa.appendChild(imagem)
      } else if (elemento.parte === 'nome') {
        caixa.textContent = contexto?.marca?.nome ?? ''
      } else if (elemento.parte === 'logo') {
        // no logo file: the account's monogram, as wide as the box
        const iniciais = slideIniciais(contexto?.marca?.nome)

        if (iniciais) {
          const disco = documento.createElement('span')

          disco.className = 'te-slide-texto te-slide-monograma'
          disco.dataset.slideMonograma = '1'

          if (elemento.altura === undefined) {
            disco.textContent = iniciais
            estilo(disco, {
              background: cor(elemento.cor ?? 'marca'),
              fontSize: slideTamanho(
                Math.round(
                  elemento.largura * 10.8 * SLIDE_MONOGRAMA_LETRA * 100
                ) / 100
              )
            })
          } else {
            // as tall as its box: the letters follow the disc (`cqh`)
            const letras = documento.createElement('span')

            letras.textContent = iniciais
            disco.appendChild(letras)
            estilo(disco, { background: cor(elemento.cor ?? 'marca') })
          }

          caixa.appendChild(disco)
        }
      }
    }

    no.appendChild(caixa)
  }

  const pontos = contexto?.pontos
  const total = contexto?.total ?? 0

  if (pontos && total > 1) {
    const fila = documento.createElement('span')
    const atual = contexto?.indice ?? 0
    // the slide's ground when it is ONE colour (a picture or a gradient: none)
    const pintura = slideFundo(slide.fundo, midias, urlDe, contexto, slide)
      .background
    const chao = typeof pintura === 'string' ? pintura : undefined

    fila.className = 'te-slide-pontos'
    fila.dataset.slidePontos = '1'
    // `x` is the row's middle, or the end `alinhamento` names
    estilo(fila, {
      left: `${pontos.x}%`,
      top: `${pontos.y}%`,
      transform:
        pontos.alinhamento === 'esquerda'
          ? 'translate(0,-50%)'
          : pontos.alinhamento === 'direita'
            ? 'translate(-100%,-50%)'
            : undefined
    })

    for (let i = 0; i < total; i++) {
      const ponto = documento.createElement('span')

      if (i === atual) ponto.dataset.atual = '1'

      estilo(
        ponto,
        i === atual
          ? { background: cor(pontos.cor) }
          : slidePontoApagado(chao, cor(pontos.cor))
      )
      fila.appendChild(ponto)
    }

    no.appendChild(fila)
  }
}
