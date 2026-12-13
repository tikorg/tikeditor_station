/**
 * The 3D piece (2026-12-11, Por dentro's `objeto3d` screen): a video piece that is ONE card of the screen
 * `objeto3d` with its object's file, nothing over it, never a loop. The same rule as the editor's `cartaoDo3d`
 * (tik_editor, `resources/app/editor/objeto3d/objeto.ts`), which opens such a piece as the object.
 *
 * Read by `remotion.mjs` (the video of it turning) and by the Galeria's cover (`src/runner/baixar_motor.ts`):
 * when its ground is `transparente`, both paint the ground `midia.py fundo-do-objeto` picks from the product's
 * own light (2026-12-12, the owner: "pode ser a opção B"); an mp4 has no transparency, and before it the video
 * came out on black whatever the product. The picture at an angle stays transparent.
 */
export const TELA_DO_3D = 'objeto3d'

export function ehObjeto3d(peca) {
  if (!peca || peca.tipo !== 'video' || peca.saida === 'gif') return false

  const cartoes = Array.isArray(peca.cartoes) ? peca.cartoes : []
  const sobre = Array.isArray(peca.sobre) ? peca.sobre : []

  return (
    cartoes.length === 1 &&
    !sobre.length &&
    cartoes[0]?.tela === TELA_DO_3D &&
    typeof cartoes[0]?.campos?.modelo === 'string'
  )
}

/** The 3D piece whose ground the station picks: one with no ground of its own (`transparente`). */
export const fundoPeloObjeto = peca =>
  ehObjeto3d(peca) && peca.fundo === 'transparente'
