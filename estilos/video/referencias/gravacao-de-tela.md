# Uma gravação de tela

Abra quando a gravação é alguém usando um sistema, um site ou um app (quase sempre sem fala). É o que um
editor sabe fazer, não uma regra: **o pedido manda**. "Mais rápido", "mostra só o resultado", "deixa a
digitação", "sem música", "dá zoom no que estou digitando" valem mais que tudo aqui.

## O caminho

Ela é uma peça de vídeo como outra: é aqui que o zoom mira o campo e o botão, que cada tecla
e cada clique soam no seu segundo, e que as telas da biblioteca entram por cima.

1. **Ler a gravação**: `tela /work/entrada/<gravação>` e abra a folha (`quadros/tela-folha*.jpg`). Cada
   momento tem um número: a digitação (de quando a quando, a caixa, as teclas), cada tela nova, cada clique
   e onde, cada mudança pequena, cada espera.
2. **Decidir os trechos**, como um editor, pelos momentos: o que o pedido nomeia fica; o que mostra o
   caminho (o clique, a tela que abre) fica curto; a espera sai.
3. **Escrever a lista** num arquivo (`out/lista.json`) e rodar `projeto trechos --de out/lista.json`.
4. **O que entra por cima**: o zoom (`projeto zoom por`), os cartões, a música.
5. `projeto conferir`, e os quadros (`frame --peca <id> --folha`), como todo vídeo do projeto.

## Os trechos

Antes da lista, registre a leitura: `projeto tela --midia <id> --de out/tela.json` (o id da gravação está
no `projeto ver`).

```json
[
  { "de": 0.7, "ate": 23.4, "velocidade": 2 },
  { "de": 23.4, "ate": 27.5 },
  { "de": 27.5, "ate": 235.6, "velocidade": 40 },
  { "de": 532.0, "ate": 560.05, "velocidade": 1.5 }
]
```

No exemplo: a digitação (momento 2); o clique em enviar (4) e a tela que abre (5); a espera, passando
rápido; o resultado (39 a 50).

- `de` e `ate` são segundos **da gravação original**, os que o `tela` imprime: corte nesses momentos,
  nunca em segundos redondos. O que fica fora de todos os trechos sai.
- Os trechos vão na ordem da gravação, sem um passar por cima do outro.
- `velocidade` (1 se faltar): 1,5 a 2 numa digitação longa, quando o pedido quer rapidez ou o texto não
  precisa ser lido letra a letra; 1 num clique e no resultado que se quer ver. Uma espera sai inteira
  (corte seco: a tela antes e a tela depois), ou passa em 1 a 3 s bem acelerada quando ver o tempo passar
  diz algo (a barra enchendo, as etapas acendendo).
- Um trecho acelerado toca sem o som da gravação. Numa gravação narrada (alguém explicando enquanto usa:
  `projeto falas --midia <id> --de <o .json do transcrever>`), a fala fica só nos trechos a 1×, e o `fala:"palavras"` funciona com as palavras que ficaram.

As caixas do `tela` valem como estão. Mudou a lista: rode `projeto trechos --de` de novo.

## Os tempos

Os segundos do `tela` são os da gravação original; no vídeo, depois de cortar e acelerar, o segundo é
outro. Todo tempo de um comando (`--em`, `--ate`) aceita:

- `momento:<n>`: o começo do momento `n` do `tela` (o número da folha), já no vídeo. `momento:<n>.fim`: o
  fim dele (uma tela nova: quando ela para de novo).
- `fonte:<s>`: o segundo no vídeo de um segundo `s` da gravação original. Um segundo que caiu num corte não
  tem lugar no vídeo: o comando recusa e a frase diz os trechos em volta.

```
projeto zoom por --em momento:2 --ate momento:2.fim --caixa 480,160,960,224 --chegada 0.6
projeto zoom por --em fonte:24.6 --ate momento:5 --alvo 1360,448 --escala 2 --chegada 0.6
```

O campo, enquanto digita (a caixa do momento 2, como o `tela` imprimiu); o botão, antes do clique (o lugar
do clique do momento 4). No `--ate` do segundo a tela volta inteira sozinha: a resposta chegando.

O zoom e suas formas: `enquadramento.md`, "Numa gravação de tela". Outros jeitos de levar o olho:

- **Um ponto da tela, seco.** Na palavra que aponta para ele ("aqui", "o botão de confirmar"): `projeto zoom por
  --em 'fala:"aqui"' --ate 'fim:"aqui"+0.4' --alvo x,y --escala 2 --chegada 0 --volta 0`. Só a gravação
  aproxima: o círculo da câmera por cima fica do mesmo tamanho.
- **A tela e a câmera juntas, seco.** Quando a fala manda olhar ("olha", "repara nesse número"), a gravação e o
  círculo da câmera por cima crescem juntos, num pulo: `projeto zoom por --em <t> --ate <t> --alvo x,y --escala
  1.5 --chegada 0 --volta 0 --conjunto` (o `--conjunto` por último, ou `--conjunto=<id>,<id>` para só esses).
  Cada por cima que fica do começo ao fim do zoom é partido em três, e o do meio vai para onde a câmera o leva;
  para destacá-lo, mude só ele (`projeto mudar <o do meio> filtro=pb`). É calado: esconda os dois pulos com uma
  passagem (`transicoes.md`). Mover ou tirar esse zoom não devolve o por cima inteiro: a resposta diz como desfazer.
- **A câmera segue a tela.** Num passo a passo no sistema, `projeto zoom seguir` leva a câmera a cada clique e a
  cada campo digitado que o `tela` leu, passa de um ao outro e abre quando a tela muda (`--em`/`--ate` para um
  pedaço; `--escala`, 1,3 sem dizer, para chegar mais perto). Rodar de novo refaz só esses zooms; um zoom seu
  fica. A câmera redonda por cima atrapalha: tire-a desse trecho (`projeto sobre partir <id> --em <t>` nas duas
  beiras e `projeto tirar <a parte do meio>`). O zoom é calado; as teclas e os cliques soam com `projeto efeitos teclas`.
- **De uma tela para outra, dissolvendo.** A tela seguinte entra por cima da primeira e já vem chegando perto:
  `projeto sobre por --midia <tela 2> --em <t> --ate <t> --entra dissolver --aproxima 7` (enche o quadro e cresce
  7% enquanto aparece), e o dissolver curto: `projeto mudar <id> entraDur=0.17` (sem ele, 0,4 s).

## O som

- **As teclas e os cliques**: `projeto efeitos teclas` põe cada tecla e cada clique da gravação no seu
  segundo no vídeo (uma digitação acelerada fica com no máximo 16 teclas por segundo, para não virar um
  chiado). Mudou os trechos: rode de novo. Tirar um: `projeto tirar <id>` (`som.md`).
- Sem fala, as teclas e os cliques são o único som, e sozinhos ficam baixos no vídeo baixado: são estalos
  curtos. Uma música por baixo (`som.md`) dá o volume, a `--abaixo 12`. A não ser que o pedido não queira
  música; o `projeto conferir` avisa. Sem música e sem efeitos, o vídeo sai mudo.

## Numa mudança depois da entrega

O projeto volta como o cliente deixou: os trechos, os zooms, os cartões, a música e os efeitos mudam pelo
id (`projeto ver`, `projeto mudar <id> …`, `projeto tirar <id>`). O `/work/out/` não volta, e a gravação
original pode não voltar: cortar de novo pelos momentos do `tela` pede a gravação em `entrada/` e o `tela`
rodado de novo nela.

## O que um editor faz numa gravação dessas

- Abre no que interessa: um segundo de contexto (a tela onde se vai digitar) e já a ação. O fim é o
  resultado, parado tempo bastante para ser visto (2 a 4 s).
- O que importa é pequeno: o texto digitado, o botão, o número que muda. O zoom leva o olho até lá e volta
  para a tela inteira quando quem assiste precisa saber onde está.
- O que se digita e importa (a palavra do pedido, o filtro): a tela `digitado` com `marcado` pinta só esse
  trecho com o marca-texto da marca, enquanto é digitado. Nunca o texto inteiro.
- Um editor, num pedido destes, deixou 9:20 de gravação em 37 s: a digitação acelerada com o campo cheio no
  quadro, o clique em enviar, as esperas cortadas, as etapas que mudam, e o resultado aberto no fim.
