/*
 * (2026-11-19, owner: "sempre que o projeto abrir, tem que já carregar tudo daquele projeto, o maximo que der em
 * background") The files the editor downloaded WHOLE and handed to the player, by media id: the page fetches each
 * video and audio of the order once, in the order the timeline plays them, and posts the file itself
 * (`{ t: "arquivo", midia, arquivo: Blob }`, player.tsx). Here it becomes an address of this page (`blob:`), and a
 * media element that mounts after that plays from memory: no request, no buffering, a link that expires no longer
 * matters. Before its file arrives a media plays from its link, as it always did.
 *
 * Only the player has files (a render never gets this message). An address is never revoked: an element mounted
 * with it may still be on screen, and the page hands a file once per media and file.
 */

const enderecos = new Map<string, string>();

/** The file of media `midia`, handed over by the page (a newer one of the same media replaces it). */
export function guardarArquivo(midia: string, arquivo: Blob) {
  enderecos.set(midia, URL.createObjectURL(arquivo));
}

/** The address of the file the page handed over for this media, or undefined. */
export const arquivoDe = (midia: string | undefined) => (midia ? enderecos.get(midia) : undefined);
