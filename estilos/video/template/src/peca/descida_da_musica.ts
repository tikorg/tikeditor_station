/*
 * How a song comes in and goes out: THE rule, in one file with no import.
 *
 * This file lives twice, byte for byte (tik_editor's
 * `tests/e2e/painel_copias.mjs` keeps the two equal): the template's
 * `estilos/video/template/src/peca/descida_da_musica.ts` (the editor's player
 * and every render play a song with it, `Som.tsx`) and the editor's
 * `resources/app/editor/video/descida_da_musica.ts` (a song's block draws
 * with it what the player plays). Change one, copy it over the other.
 *
 * (owner, 2026-12-11: "temos que desenhar sempre a descida no bloco da
 * musica, o feedback de como ta ficando a edição é muito importante, até pra
 * pessoa optar por tirar isso e deixar 9% pro vídeo todo")
 *
 * A song's block comes in over `entraDur` seconds and goes out over `saiDur`
 * (CONTRATO_PEDIDOS 165): none said = 1 s and 1,5 s, as every song did
 * before; 0 = a dry cut, at its volume from its first frame to its last.
 * Two blocks of the SAME file, one ending where the other starts, are one
 * song that changes volume: no ramp on the edge they share, the volume
 * slides from one to the other over `DESLIZE` seconds.
 */

/** A song's ramps when its block says none (s). */
export const ENTRADA_DA_MUSICA = 1
export const SAIDA_DA_MUSICA = 1.5
/** How long the volume takes from one block to the next of the same song (s). */
export const DESLIZE = 0.8
/** Two blocks follow each other when one ends less than this from where the other starts (s). */
export const COLADO = 0.05

/** What the rule reads of a song's block (`Musica` of the contract; `volume` 0 to 200, 100 = the file as it is). */
export type BlocoDaMusica = {
  id: string
  midia: string
  em: number
  ate: number
  volume: number
  entraDur?: number
  saiDur?: number
}

const segundos = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isFinite(valor) && valor >= 0

/** How long a block's song takes to come in (s): its `entraDur`, else 1. */
export const entradaDaMusica = (m: { entraDur?: number }) =>
  segundos(m.entraDur) ? m.entraDur : ENTRADA_DA_MUSICA

/** How long a block's song takes to go out (s): its `saiDur`, else 1,5. */
export const saidaDaMusica = (m: { saiDur?: number }) =>
  segundos(m.saiDur) ? m.saiDur : SAIDA_DA_MUSICA

/** Slow at the start and at the end, as a camera that moves (0 → 1): the template's `suave`. */
export const suaveDaMusica = (p: number) => {
  const x = Math.min(1, Math.max(0, p))

  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

/** How far up a ramp of `dura` seconds is `passou` seconds in (0 → 1): a ramp of 0 s is up at once. */
export const rampaDaMusica = (passou: number, dura: number) =>
  dura > 0 ? suaveDaMusica(passou / dura) : passou >= 0 ? 1 : 0

/** The block of the same song that ends where `m` starts, and the one that starts where `m` ends. */
export const vizinhasDe = <T extends BlocoDaMusica>(
  m: T,
  todas: readonly T[]
): { antes: T | undefined; depois: T | undefined } => ({
  antes: todas.find(
    o => o.id !== m.id && o.midia === m.midia && Math.abs(o.ate - m.em) <= COLADO
  ),
  depois: todas.find(
    o => o.id !== m.id && o.midia === m.midia && Math.abs(o.em - m.ate) <= COLADO
  )
})

/** How long a block's ramps last as it plays (s): 0 on an edge it shares with the same song. */
export const rampasDaMusica = (m: BlocoDaMusica, todas: readonly BlocoDaMusica[]) => {
  const { antes, depois } = vizinhasDe(m, todas)

  return {
    entra: antes ? 0 : entradaDaMusica(m),
    sai: depois ? 0 : saidaDaMusica(m),
    antes: !!antes,
    depois: !!depois
  }
}

/**
 * A song's block's volume at `t`, of its file (0 to 2): its ramps only on
 * the edges that do not meet another block of the same song; on one that
 * does, the volume slides from the block before to this one.
 */
export const volumeDaMusicaEm = (
  m: BlocoDaMusica,
  todas: readonly BlocoDaMusica[],
  t: number
) => {
  const { antes, depois } = vizinhasDe(m, todas)

  // (on the edge they share only one of the two plays: the frame of the `ate` is the next block's)
  if (t < m.em || (depois ? t >= depois.em : t > m.ate)) return 0

  const entra = antes ? 1 : rampaDaMusica(t - m.em, entradaDaMusica(m))
  const sai = depois ? 1 : rampaDaMusica(m.ate - t, saidaDaMusica(m))
  const nivel = antes
    ? antes.volume + (m.volume - antes.volume) * suaveDaMusica((t - m.em) / DESLIZE)
    : m.volume

  return (Math.min(entra, sai) * nivel) / 100
}
