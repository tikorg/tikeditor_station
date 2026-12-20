/* O kit do cartão da marca (2026-11-24): o que um cartão da marca de uma conta usa da biblioteca e que o LIGA ao
   vídeo: o lugar no quadro e o editor (Moldura, Pedaco), a pele da conta (Caixa, as cores, a ficha), o tempo do
   vídeo (F, spr), o movimento do cartão inteiro, as peças prontas que falam com o vídeo (o cursor, o fim).

   Um cartão da marca (`"marca": true` no tela.json) é código que o agente escreveu num pedido e que fica guardado
   na marca: os vídeos seguintes da conta usam o mesmo código. Ele importa só daqui, do `./desenho` da pasta dele
   (a cópia congelada de `desenho_do_cartao.ts`: as curvas e as contas de cor), de outros arquivos da pasta dele,
   de "react" e de "remotion". `projeto tela nova` recusa outro import.

   O dono, 2026-11-24, sobre um deploy quebrar um cartão guardado: "isso não pode acontecer". Então:
   - o que só desenha vai congelado com o cartão (`desenho.ts`);
   - daqui nada sai nem muda de forma; só se acrescenta (`tests/cartoes_da_marca.test.ts` fixa a lista);
   - antes de subir a estação, cada cartão guardado é desenhado com a imagem velha e com a nova, e precisam
     sair iguais. */

export { F, spr } from "../take";
export { c, fonts } from "../theme";
export { LogoDaMarca, Pedaco, type Lado, type TelaBase } from "./base";
export { Caixa, Moldura, useCasca, useCoresDaCasca, useMovimento, usePeca, type Casca, type CascaPedida, type Entrada, type Saida } from "./cascas";
export { Icone, ICONES, type IconeDaBiblioteca } from "./icones";
export { useFolha } from "./numero/folha";
export { Chao, CursorDoCartao, Disco, DiscoDaMarca, Fim, LogoInteiro, NomeDaMarca, TelaCheia, useFim, useTomDoChao } from "./pecas_do_cartao";
export { cantoDa, useIdentidade } from "./identidade";
// (2026-12-20) o visual que a pessoa escolheu para o cartão, ou null: ninguém escolheu
export { useAparencia } from "./aparencia";
export { usePalco } from "./palco_contexto";
// (2026-12-06) a vida do vídeo feito à mão: letra por letra, o chão de grade, o papel de parede e o fio do WhatsApp que rola
export { Celular, ChaoDaFicha, ChaoDeGrade, Digitando, GradeDaFicha, FioDaConversa, LetraPorLetra, LinhaDoFio, medidasDoCelular, PAPEL_DO_WHATSAPP, PapelDeParede, peDoWhatsApp, segundosDasLetras, TelaDoWhatsApp, topoDoFio, useBolha, useGradeDaFicha } from "./vida_do_cartao";
export { Vistos } from "./conversa/celular";
