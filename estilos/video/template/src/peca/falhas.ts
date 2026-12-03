import { useCallback, useSyncExternalStore } from "react";
import { getRemotionEnvironment } from "remotion";

/*
 * (2026-11-18) A media file that fails in the PLAYER (a link that expired, a file gone, the phone's network):
 * Remotion's buffering (`pauseWhenBuffering`, 4.0.532) answers every "error" event with `.load()` again, at
 * once, forever: measured on the order's page at rest with the recording's link broken, 7 000 requests in
 * 10 s and 48 % of a CPU (owner, the same day: "no meu ipad e iphone toda vez que abro a galeria o negócio
 * começa a esquentar"). A file that failed leaves the player for a while, every element of it at once (its
 * element goes, so nothing loads it and nothing waits for it), and comes back to try again after 2 s, 4 s,
 * 8 s… up to a minute. A new link (the page reads the project again) is another file: it plays at once.
 * Only the player: in a render a media that fails must fail the render, never leave a hole in the video.
 */

const ESPERA_INICIAL_MS = 2000;
const ESPERA_MAXIMA_MS = 60_000;
/** A file back from its wait that plays this long with no new failure starts its count over. */
const PERDAO_MS = 30_000;
/**
 * (2026-11-18, owner: the link that expired after 6 h) The window event a failure sends: the player page
 * (player.tsx) tells the editor, which reads the project again for new links. A new link is a new file here.
 */
export const EVENTO_DA_FALHA = "tikeditor:midia-falhou";

/** The files out now, and how many times each failed. */
const fora = new Set<string>();
const vezes = new Map<string, number>();
const perdoes = new Map<string, ReturnType<typeof setTimeout>>();
const ouvintes = new Set<() => void>();

const avisar = () => ouvintes.forEach(ouvinte => ouvinte());
const ouvir = (ouvinte: () => void) => {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
};

/** How long a file that failed `n` times stays out (ms). */
export const esperaDaFalha = (n: number) => Math.min(ESPERA_MAXIMA_MS, ESPERA_INICIAL_MS * 2 ** Math.max(0, n - 1));

function falhou(src: string) {
  if (fora.has(src)) return;
  const n = (vezes.get(src) ?? 0) + 1;
  vezes.set(src, n);
  fora.add(src);
  clearTimeout(perdoes.get(src));
  avisar();
  window.dispatchEvent(new CustomEvent(EVENTO_DA_FALHA, { detail: src }));
  setTimeout(() => {
    fora.delete(src);
    avisar();
    // back: playing with no failure for a while, its count starts over (a 4G blip long ago never makes the
    // next wait longer)
    perdoes.set(
      src,
      setTimeout(() => {
        if (!fora.has(src)) vezes.delete(src);
      }, PERDAO_MS)
    );
  }, esperaDaFalha(n));
}

/**
 * `fora`: the file failed a moment ago (draw nothing of it); `aoFalhar`: the `onError` of its element,
 * only in the player (`undefined` in a render).
 */
export function useFalhaDaMidia(src: string | undefined): { fora: boolean; aoFalhar: (() => void) | undefined } {
  const noPlayer = getRemotionEnvironment().isPlayer;
  const estaFora = useSyncExternalStore(
    ouvir,
    () => noPlayer && !!src && fora.has(src),
    () => false
  );
  const aoFalhar = useCallback(() => {
    if (src) falhou(src);
  }, [src]);
  return { fora: estaFora, aoFalhar: noPlayer ? aoFalhar : undefined };
}
