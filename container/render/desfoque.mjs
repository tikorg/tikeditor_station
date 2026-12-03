// THE BLURRED GROUND, MADE ONCE (2026-11-27; the owner, of Cliente A's slow TRAVERSE: "busca uma solução pra
// esse caso"). A trecho that does not fill the frame (the split screen's `quadro`, `encaixe: inteiro`) stands over
// its own file covering the frame, blurred 40 px, darkened to 0,7 and 1,15× larger (template `Gravacao.tsx`,
// `DESFOQUE` in `peca/camadas.ts`). Drawn by the browser on every frame, that blur was half of each such frame:
// the TRAVERSE (69 of its 92 s in a split screen) measured 0,75 s a frame with it and 0,36 s with no ground at
// all (the Windows machine, 4 CPUs, its frames 385–515); the same blur drawn by the browser at an eighth of the
// size and stretched gained only 13%. `remotion.mjs` has ffmpeg make that ground ONCE, at a quarter of the
// frame's size (a blur of 46 px holds nothing a quarter cannot: the fast path's own ground since 2026-11-11, the
// same chain), on the file's own clock; the page only stretches it (`midia.desfocado`). Only for a video the page's
// colour mending knows (`faixaLimitada`, limited range, BT.709 or BT.601): the copy keeps the file's numbers, so the
// page mends it the same way (the mending is linear: before or after the blur and the darkening it gives the same).
// Anything failing: no copy, and the page blurs as before.

export const DESFOQUE = { raio: 40, brilho: 0.7, escala: 1.15 }
/** The ground is made at this fraction of the frame's size. */
export const DESFOQUE_FRACAO = 4
/** Each format's frame (the template's `useLayout`). */
export const QUADRO_DO_FORMATO = {
  reels: [1080, 1920],
  feed: [1080, 1350],
  youtube: [1920, 1080],
  quadrado: [1080, 1080]
}
const MATRIZ_FFMPEG = { bt709: 'bt709', bt601: 'smpte170m' }

/** The ids of the videos a piece shows over their own blur (`Gravacao.tsx`: `quadro` or `encaixe: inteiro`). */
export const midiasSobreODesfoque = peca =>
  new Set(
    (Array.isArray(peca?.trechos) ? peca.trechos : [])
      .filter(
        t =>
          t &&
          t.off !== true &&
          typeof t.midia === 'string' &&
          !t.janela &&
          (t.quadro || t.encaixe === 'inteiro')
      )
      .map(t => t.midia)
  )

/** The ffmpeg arguments of a file's blurred ground for a W×H frame (`fatos`: its upright size and colour). */
export const argsDoDesfoque = (entrada, saida, fatos, W, H) => {
  const par = n => Math.max(2, Math.round(n / 2) * 2)
  const Q = DESFOQUE_FRACAO
  const cobre = Math.max(W / fatos.largura, H / fatos.altura) * DESFOQUE.escala
  const B = DESFOQUE.brilho
  const matriz = MATRIZ_FFMPEG[fatos.cor.matriz]

  return [
    '-v',
    'error',
    '-nostdin',
    '-y',
    '-i',
    entrada,
    '-map',
    '0:v:0',
    '-an',
    '-sn',
    '-dn',
    '-vf',
    [
      `scale=${par((fatos.largura * cobre) / Q)}:${par((fatos.altura * cobre) / Q)}:flags=bilinear`,
      `gblur=sigma=${((DESFOQUE.raio * DESFOQUE.escala) / Q).toFixed(2)}:steps=2`,
      `crop=${par(W / Q)}:${par(H / Q)}`,
      `lutyuv=y='16+(val-16)*${B}':u='128+(val-128)*${B}':v='128+(val-128)*${B}'`,
      'format=yuv420p'
    ].join(','),
    // every frame at its own second: the page plays it with the trecho's own `trimBefore` and speed
    '-fps_mode',
    'passthrough',
    '-enc_time_base:v',
    'demux',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '20',
    '-g',
    '30',
    '-colorspace',
    matriz,
    '-color_primaries',
    matriz === 'bt709' ? 'bt709' : 'smpte170m',
    '-color_trc',
    matriz === 'bt709' ? 'bt709' : 'smpte170m',
    '-color_range',
    'tv',
    '-movflags',
    '+faststart',
    saida
  ]
}

/** The file's colour is one the ground keeps as it is (limited range, a matrix ffmpeg can tag). */
export const desfoqueSabeACor = fatos =>
  !!fatos?.cor && fatos.cor.faixa === 'tv' && !!MATRIZ_FFMPEG[fatos.cor.matriz]
