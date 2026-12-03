# Edição e coisas que já morderam

O pedido manda. Isto é o que vale sem ele.

## Edição (um pedido sobre um vídeo que já existe)

O projeto chega como o cliente deixou. `projeto ver` mostra as imagens e os cartões com os ids. Mude só
o que o pedido pede (`AGENTS.md`, "Numa edição"):

| o pedido diz | o que muda |
| --- | --- |
| "Troca a imagem de quando eu falo X" | `banco buscar`, `banco pegar`, `apoio … <outro nome>`, `projeto midia por` (a 1ª linha que o `apoio` imprime) e `projeto mudar <id da imagem> midia=<nova>`. O tempo e o filtro dela ficam |
| "Tira o cartão" | `projeto tirar <id>` |
| "Muda o número" | só o campo: `projeto mudar <cartão> campos='{"valor":18}'` |
| "Música mais calma" | `banco buscar … --tipo musica`, `banco pegar`, `projeto midia por` e `projeto mudar <música> midia=<nova>` |
| uma palavra mal transcrita na legenda | `--trocas` na legenda. A fala nunca muda |
| "Troca essa frase" (narração) | `referencias/clone.md`, "Mudar uma frase" |

Depois: `projeto conferir` e os quadros só do que mudou (`frame --peca <id> --bloco <id>`).

## Coisas que já morderam

- **As palavras do banco mentem**: "chef" é um ator de avental limpo num estúdio; "phone" é uma cabine
  telefônica. Sempre abra a folha e os quadros.
- **Vídeo deitado de 1080p numa tela em pé fica mole** (607 px esticados para 1080). O `apoio` avisa
  `AMPLIADO`: use um 4K, um vídeo em pé, ou deixe a imagem sob um cartão.
- **Muitas coisas numa frase viram uma cena impossível**: três lugares, três horas ou três produtos
  ditos juntos sob uma imagem só (ou num cartão que os junta numa linha) são lidos como uma coisa só,
  que não existe. Uma imagem, ou uma linha de cartão, para cada.
- **Uma imagem genérica sob uma enumeração**: um celular qualquer sob "agenda, recebe pagamento, emite
  receita" perde para a caneta na agenda, a maquininha e a receita, uma em cada palavra.
- **Tela vazia mais que um clarão** é lida como erro. Todo segundo tem uma imagem: confira que cada
  `--ate` é o `--em` da seguinte.
- **Rosto de banco no "eu"**: o público acha que o ator é quem grava. Mãos, objetos, lugares.
- **Nome da marca errado na legenda** ("Estúdio Glan" no lugar de "Studio Glam"): ache em `projeto falas`
  como a transcrição escreveu e ponha em `--trocas`.
- **Música escolhida só pelo nome**: olhe a onda na folha; uma faixa com pancada ou silêncio no meio
  estraga a fala que cai ali.
- **Tarja preta dentro do arquivo do banco** (um filme dentro de 16:9, um vídeo de celular com faixas):
  o `apoio` corta da imagem, nunca da tarja. Não use o arquivo do banco direto, sem o `apoio`.
- **Uma imagem depois que o fechamento começa** fica escondida sob ele: a última imagem acaba onde o
  fechamento entra.
- **A palavra pedida em destaque no fim** ("no final coloca a palavra AGENDA bem visível"): ela é o
  MAIOR texto da tela do fim, sozinha numa linha. Dentro de uma frase ("Escreve AGENDA aqui embaixo"),
  do tamanho das outras palavras, ela não está em destaque.
- Letra de manchete e de citação: as telas `manchete` e `citacao` já escrevem com letra serifada.
