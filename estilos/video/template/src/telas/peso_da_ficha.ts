import { luminance, type EstiloDaConta } from "../theme";

/* O peso da letra dos cartões de texto (2026-11-25, ponto 3 dos cartões da marca). O dono: "Não aparece o cartão
   da casa numa marca já feita". A ficha da marca mede no site o peso dos títulos e do texto (`titulo.peso`,
   `texto.peso`); a Wedofi escreve tudo em 400, e os nossos cartões de texto saíam em 800 fixo.

   - O que é título ou frase grande (a ideia-chave, o número, o nome no fechamento): `titulo.peso`.
   - O que é texto (o rótulo, o apoio, um item, a linha pequena): `texto.peso`.
   Sem ficha, ou sem o peso na ficha, fica o peso de sempre (`padrao`): uma conta sem ficha não muda.

   Quem chama lê a ficha por `useIdentidade()` (o `"identidade": "livre"` do cartão solta, como no resto). */
export const pesoDoTitulo = (ficha: EstiloDaConta | null, padrao: number): number => ficha?.titulo?.peso ?? padrao;
export const pesoDoTexto = (ficha: EstiloDaConta | null, padrao: number): number => ficha?.texto?.peso ?? padrao;

/** O tom do chão da marca (a cor da ficha, ou a 1ª cor do degradê dela): o fechamento pinta esse chão e quem fica por
    cima dele (a legenda, o selo da conta) lê o tom daqui. Sem chão na ficha: null. Um degradê sem cor legível é escuro. */
export const tomDoChaoDaFicha = (ficha: EstiloDaConta | null): "claro" | "escuro" | null => {
  const chao = ficha?.chao;
  if (!chao?.cor && !chao?.degrade) return null;
  const cor = chao.cor ?? chao.degrade?.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i)?.[0];
  return cor && luminance(cor) >= 0.4 ? "claro" : "escuro";
};
