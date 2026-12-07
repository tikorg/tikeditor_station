# Selfie com o vídeo que o cliente gravou

Abra antes de começar quando o `PEDIDO.md` traz uma gravação do cliente falando.

0. O cliente pediu os cortes (`AGENTS.md`, "Cortar uma gravação")? `cortar` primeiro. Dali em diante os
   trechos são os que o `cortar` deixou (`projeto trechos --de-cortes out/cortado/trechos.json`), nos
   passos abaixo também.
1. Leia a fala (`entrada/transcricao.json`, ou `projeto falas` depois do passo 2): ela é a ordem do vídeo.
   Corrija NA TELA os nomes que a transcrição errou; a fala você não muda.
2. A gravação entra inteira: `projeto midia por entrada/<o vídeo>`, `projeto peca nova --formato <o do
   pedido>`, `projeto trecho por --midia <id>`. Onde a pessoa está: `recortar entrada/<o vídeo> --onde
   --saida out/pessoa.json` e `projeto pessoa --midia <id> --de out/pessoa.json` (o `projeto conferir`
   passa a dizer quando um cartão cobre o rosto).
3. Todo momento é uma palavra dele: `fala:"palavra dita"`, `fala:"hoje"#2` para a 2ª vez que ela é dita,
   `fim:"…"` para quando termina. Nunca um segundo no palpite.
4. Os cortes para o filme: uma imagem ou uma tela cheia entra na palavra que nomeia a coisa e sai na
   palavra que volta para ele (`--entra corte --sai corte`). A voz continua por baixo. O vídeo abre nele
   (uns 3 s) e fecha nele.
5. O fim: o vídeo vai até a última palavra, inteira, e acaba com a gravação. O respiro é o que ela tem
   depois da palavra. Nunca um quadro parado no fim (`GOSTO.md`, "A fala nunca é cortada"). Nunca
   termina antes da última palavra.
6. Cartões, filme e sons: abra `referencias/componentes.md` e dê a cada coisa concreta que ele fala a peça
   que a mostra (a foto do que ele apresenta, o preço que ele diz, o número que conta, os itens que ele lista; a tela quando ele fala de um sistema; a palavra do comentário quando ele pede um). As fotos e os vídeos que ele mandou junto (`entrada/ANEXOS.md`) vêm antes de qualquer outra imagem. A gravação toca inteira, com o que o `cortar` deixou; nunca corte uma palavra
   dela à mão.
7. `projeto conferir`, a folha (`frame --peca <id> --folha`) e a lista de `referencias/componentes.md`,
   "Olhe a folha".
