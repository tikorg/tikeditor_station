/* A medida do papel recortado da `faixa`: a tela o desenha e a legenda "marcada" se põe em cima dele. */

/** Quantas linhas o título ocupa no papel (até 3). */
export const linhasDoRecorte = (texto: string) => Math.min(3, Math.max(1, Math.ceil(texto.replace(/\*/g, "").trim().length / 24)));
/** O respiro de cima e o de baixo do papel, em px de um quadro de 1080. */
export const RESPIRO_DO_RECORTE = { cima: 34, baixo: 36 };
export const LETRA_DO_RECORTE = 78;
export const ENTRELINHA_DO_RECORTE = 1.12;
/** A altura do papel, em px de um quadro de 1080. */
export const alturaDoRecorte = (texto: string) => RESPIRO_DO_RECORTE.cima + RESPIRO_DO_RECORTE.baixo + linhasDoRecorte(texto) * LETRA_DO_RECORTE * ENTRELINHA_DO_RECORTE;
