# O começo e o fim

Abra sempre, junto com o ritmo, antes de pôr o primeiro cartão. Os primeiros segundos decidem se a pessoa continua
assistindo; os últimos, se ela faz o que o vídeo pediu. **O pedido manda**: "começa com a vinheta",
"abre com a parte mais forte", "termina com o logo", "deixa espaço para a tela final do YouTube" valem
mais que tudo aqui.

## O começo

O vídeo começa na primeira palavra, sem espera nem silêncio antes: o primeiro trecho começa nela
(`projeto mudar <trecho> de='fala:"…"'`). Um vídeo falado com energia (um YouTube que explica, um Reels animado)
pode abrir no túnel: `projeto mudar <1º trecho> entra=tunel` (a pessoa vem de longe e assenta em 0,5 s, com o som
dela); um depoimento ou um vídeo calmo, não.

**Vídeo curto (Reels, Feed: até uns 90 s): algo entra já na PRIMEIRA frase, não na segunda.**
A frase de abertura escrita enquanto é dita (`destaque` com `palavras: true`, começando na primeira
palavra), ou a palavra forte dela num cartão de uma linha, ou a imagem do assunto em tela cheia logo
depois do rosto (aos 2 ou 3 s). Com a pessoa falando para a câmera e a cabeça no alto do quadro, o assunto em 1
a 3 palavras pode abrir como título grande na altura da cabeça, que entra na frente do rosto e passa para trás
dela (`titulo_brilho`: a troca é posta sozinha). "Os primeiros 5 a 10 s são da fala" (abaixo) é do vídeo longo: num vídeo
de 30 s, 7 s só com a pessoa são um quarto dele, e quem assiste no celular já passou. Isto não é pôr
coisa fixa na tela: a frase escrita some quando a frase acaba, e nada entra que a fala não diga. Uma
história ou um depoimento em que a pessoa é o assunto, ou um pedido que pede o vídeo limpo, ficam sem.
Um corte de uma gravação longa também fica sem: é a fala como foi dita.

**A frase que prende acaba num corte.** Quando o vídeo abre com um gancho de verdade, o fim dele pode ganhar o suspense que
para seco e a pessoa inteira na tela: `corte-do-gancho.md`.

O que um editor faz com os primeiros 5 a 10 s de um vídeo longo:

1. **Deixa a fala trabalhar.** A primeira frase é o gancho (a pergunta, a promessa do vídeo, o problema).
   Nada que dispute com ela: nenhum cartão grande, nenhum botão. Num vídeo curto em pé (Reels, até uns
   60 s) a própria frase vai escrita enquanto é dita, embaixo, numa linha (`destaque` com `palavras:
   true`, na primeira palavra): isso não disputa com a fala, é a fala. O que não entra nos primeiros
   segundos é outra coisa por cima dela (uma lista, um botão, uma imagem).
2. **O rosto primeiro, o assunto logo depois.** Os primeiros 3 a 5 s são de quem fala: quem assiste quer
   ver quem é antes de qualquer outra imagem (os juízes de 11-09 tiraram ponto dos dois vídeos que abriram
   em 5 a 6 s de cápsulas, sem o rosto; o `projeto conferir` avisa um apoio antes de 3 s). Depois, um apoio do que
   ela anuncia. O vídeo que o Cliente A publicou (11-09) mostrou ele de 0 a 4 s, pôs comprimidos aos 4 s
   e mais dois apoios até os 27 s, enquanto ele apresentava o assunto.
3. **Quem fala**, pequeno, quando a pessoa se apresenta: o @ (`perfil`) ou o nome. No publicado, o @ de
   0 a 8 s. As outras chamadas vêm depois, uma de cada vez (`referencias/chamadas.md`).
4. **O que vem pela frente**, quando a pessoa diz ("neste vídeo eu vou explicar…"): uma `lista` com os
   tópicos, cada um acendendo na palavra. Sem a pessoa dizer, não.
5. **Vinheta, logo animado, abertura com música**: só quando o pedido ou a referência têm. Três segundos
   de logo antes da fala perdem quem assiste no celular.
6. **Abrir com a frase mais forte do vídeo** (um trecho do meio repetido no começo, antes de tudo): só
   quando o pedido pede, porque muda a ordem do que ele gravou. Como: um trecho a mais, na frente dos outros
   (`projeto trecho por --midia <id> --de 'fala:"…"' --ate 'fim:"…"' --antes <o 1º trecho>`).

## O fim

1. **A chamada que a pessoa faz** ("se inscreve", "agenda pelo link", "entra na comunidade") ganha a tela
   na frase em que ela diz: `inscrever`, `qr`, `perfil` (`referencias/chamadas.md`). O publicado pôs o QR
   da comunidade nos últimos 25 s, até o fim.
2. **Repetir a chamada principal** quando a pessoa se despede, se ela não foi a última coisa na tela.
3. **O vídeo acaba na última palavra**, com um respiro curto: a gravação que sobra depois dela. Se não
   sobra nada, acaba ali. Nunca um quadro parado (o último quadro congelado, uma foto dele) para esticar
   o fim, a não ser que o pedido peça. Nada de tela preta longa, nem créditos.
4. **A tela final do YouTube** (os vídeos e o botão que o cliente põe no YouTube Studio, nos últimos 5 a
   20 s): só quando o pedido fala dela. Aí deixe os últimos 20 s com a pessoa de um lado e o outro livre,
   sem cartão.
5. **Logo ou vinheta no fim, esmaecer para o preto**: só quando o pedido ou a referência têm. Este
   projeto não traz isso pronto: uma peça de imagem por cima do fim (`SKILL.md`, "Quando a biblioteca
   não tem a tela").

## Nunca

- Cortar a primeira frase (o "olá, pessoal", a apresentação) ou a última para o vídeo começar ou acabar
  mais rápido: a fala é dele.
- Pôr o @, os botões e o QR juntos nos primeiros segundos.
