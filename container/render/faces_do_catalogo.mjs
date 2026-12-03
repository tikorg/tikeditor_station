// The faces of the catalogue families a piece's texts name (`container/fonts/catalogo.json`, the closed
// list the validators take): ONE rule for the two scripts that draw a slides piece, `html.mjs --peca`
// ("Baixar") and `slides_medir.mjs` (the measures), so a text is MEASURED in the family it is drawn
// with. `slide_desenho.ts` only draws such a family where its face is declared (`SlideContexto.faces`);
// without it the text falls to the house's font. Only a file the catalogue lists is ever served
// (`/__catalogo__/<n>`: `arquivos[n]`, relative to `container/fonts`).
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { slideFontesDeFora } from './slide_desenho.ts'

const FONTS_DIR = path.join(import.meta.dirname, '..', 'fonts')

export function facesDoCatalogo(slides) {
  let familias = []

  try {
    familias = JSON.parse(
      readFileSync(path.join(FONTS_DIR, 'catalogo.json'), 'utf8')
    ).familias
  } catch {}

  const faces = []
  const arquivos = []

  for (const fonte of slideFontesDeFora(slides)) {
    const familia = familias.find(item => item.familia === fonte)

    for (const arquivo of familia?.arquivos ?? []) {
      if (typeof arquivo?.arquivo !== 'string') continue

      arquivos.push(arquivo.arquivo)
      faces.push({
        fonte,
        url: `/__catalogo__/${arquivos.length - 1}`,
        ...(/^\d{3}( \d{3})?$/.test(arquivo.pesos ?? '')
          ? { pesos: arquivo.pesos }
          : {}),
        ...(arquivo.estilo === 'italic' ? { italico: true } : {})
      })
    }
  }

  return { faces, arquivos }
}

/**
 * (H1) The same faces for a VIDEO's page (`remotion.mjs`, `projeto_quadros.mjs`): a slides piece drawn
 * over a video (a logo that jumps, a slide on top) names the same catalogue families, and that page has
 * no server of ours to ask a file from, so each face carries its own bytes (`data:`). Without them the
 * text fell to the house's font: the animated logo was not the kit's logo (WP9b D10: letters 3 to 4 %
 * smaller than the symbol's).
 */
export function facesEmDados(pecas) {
  const slides = (Array.isArray(pecas) ? pecas : []).flatMap(peca =>
    peca && peca.tipo === 'slides' && Array.isArray(peca.slides)
      ? peca.slides.filter(slide => slide && Array.isArray(slide.elementos))
      : []
  )
  const { faces, arquivos } = facesDoCatalogo(slides)

  return faces.flatMap((face, i) => {
    try {
      const bytes = readFileSync(path.join(FONTS_DIR, arquivos[i]))

      return [
        {
          ...face,
          url: `data:font/${/\.otf$/i.test(arquivos[i]) ? 'otf' : 'ttf'};base64,${bytes.toString('base64')}`
        }
      ]
    } catch {
      return []
    }
  })
}
