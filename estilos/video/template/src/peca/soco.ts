/* (2026-11-25, o reel do Cliente E; o dono: "achei meio fraco. não tem nenhuma opção pra aumentar a intensidade
   dele") A força de um `soco`, num lugar só: a câmera da gravação (`linha.ts`), a sobreposta (`escalaDoPlano`) e o
   cartão (`telas/base.tsx`) leem daqui, sem que uma tela importe a linha do tempo inteira. */

/** Quanto mais perto um bloco entra no `soco` sem força dita (1,1×). */
export const SOCO = 0.1;

/** A força dita (`entraForca`/`saiForca`, o `FORCA_DO_SOCO` do contrato): de 5 a 100, a imagem entra `forca / 200`
    mais perto (100 = 1,5×). */
export const FORCA_DO_SOCO = { min: 5, max: 100 } as const;

/** Quanto mais perto o soco entra: a força dita, senão `padrao` (a da peça: um vídeo de antes nasce como era). */
export const socoDaForca = (forca: unknown, padrao: number) =>
  typeof forca === "number" && Number.isFinite(forca) ? Math.min(FORCA_DO_SOCO.max, Math.max(FORCA_DO_SOCO.min, forca)) / 200 : padrao;

/** A força dita, quando ela é uma (um inteiro de 5 a 100); torta = nenhuma. */
export const forcaValida = (v: unknown) =>
  typeof v === "number" && Number.isInteger(v) && v >= FORCA_DO_SOCO.min && v <= FORCA_DO_SOCO.max ? v : undefined;

/** (o mesmo reel medido: o quadro do corte chega borrado e fica nítido em ~0,1 s, bem antes de o zoom assentar) O
    borrão de um soco mais forte que o do lugar: `largura` × o que passa da força do lugar, em larguras do quadro (60
    numa peça sem tela dividida: ~11 px num quadro de 1080; 0,14 borrava a cara inteira, bem mais que o humano),
    sumindo em `dura` s. Na força do lugar, ou abaixo, nenhum. */
export const BORRAO_DO_SOCO = { largura: 0.05, dura: 0.12 } as const;
