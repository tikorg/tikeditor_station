# O clipe que entra na coisa e mostra acontecer

Um clipe só, sem corte, com cara de filmado: a câmera chega na coisa, entra nela, o mecanismo acontece e a câmera
volta para fora. É o jeito de explicar o que nenhuma câmera alcança: uma agulha que abre o canal e o líquido que desce
por ele, a água que atravessa o café, a tinta que entra na madeira, a raiz que bebe. Serve a qualquer assunto que tem
um dentro.

Você desenha os momentos como imagens, olha cada uma, e só então o clipe passa por elas na ordem. **O pedido manda**: o
que ele diz do assunto, do jeito e do tamanho vale mais do que está aqui.

## Este, o 3D desenhado ou o vídeo simples

| O pedido quer | Use |
| --- | --- |
| ver acontecer, realista, em uns segundos: um procedimento, um mecanismo com começo, meio e fim | este clipe |
| uma explicação longa, com rótulos presos às partes, números, cada coisa na palavra dela, vários planos | a cena 3D (a skill Por dentro). Ela não é cobrada |
| uma cena só, uma coisa só, por baixo de uma frase | `imagem video "<a cena>"` (`referencias/apoio.md`) |
| algo que existe e alguém filmou | a gravação do cliente, a Galeria, o banco |

Ele convive com os outros: a pessoa fala, o clipe entra na frase que explica, a pessoa volta. É a parte cara do pedido:
**um por vídeo** resolve quase sempre, nunca mais de três.

## 1. Os momentos

Escreva de 3 a 5, em ordem. Entre dois vizinhos muda **uma coisa só**.

- **Por fora**, com a ação para começar (o aparelho encostando, a gota na ponta).
- **Por dentro, a ação** (a ponta já lá embaixo).
- **O que ela deixou** (o canal aberto, o caminho livre).
- **O que acontece ali** (o líquido desce e para onde deve parar).
- **Por fora de novo**, o resultado.

**A ação por dentro nunca fica de fora.** Sem ela o clipe vai de "a agulha encostou" a "o canal está aberto" e inventa
como abriu: já saíram dois cortes compridos na pele. Faltou tempo? Tire o canal vazio ou a volta para fora, nunca a ação.

Antes de desenhar, saiba o mecanismo: até onde a coisa vai, onde ela para, o que ela nunca toca. Vem do pedido, de um
documento do cliente ou da `pesquisa`. Um clipe bonito com o mecanismo errado envergonha quem publica.

## 2. As imagens

**Uma de cada vez, nunca em paralelo: cada uma nasce da anterior.** Três imagens descritas do zero são três lugares
diferentes: o clipe não acha caminho entre elas, pula a do meio e faz um corte seco. Uma desenhada e duas editadas a
partir dela são o mesmo lugar em três momentos, e é isso que ele atravessa.

As de `imagem gerar` levam `--tamanho retrato` num vídeo em pé (`paisagem` num deitado), `--fundo opaco` e `--nova` (uma
imagem do acervo não serve de momento). A de `imagem editar` já volta na forma da foto, sem essas opções. O clipe
aproveita o meio: num vídeo em pé, uma faixa de cada lado sai.

1. **A da ação por dentro, a mais difícil, primeiro**: o que entra já está no lugar mais fundo a que chega. Descreva em
   inglês, como uma foto de perto feita por uma lente que está DENTRO do material:
   - vista de lado, com o caminho inteiro no quadro: a superfície por onde entra no alto, a ponta onde ela para embaixo.
     O que abre é da grossura do que entrou: o furo de uma agulha é um fio, nunca um túnel ou uma janela;
   - o material passa de todas as bordas do quadro. Nunca um bloco cortado, uma fatia com laterais ou uma maquete de
     aula: é isso que faz parecer desenho de livro;
   - molhado, translúcido, com luz vindo de trás, formas irregulares como na natureza, fundo desfocado;
   - quantas peças há, onde cada uma começa e onde termina;
   - `no text, no labels, no logo`.
2. **As outras de dentro nascem dela** (tira-se o que entrou e fica o canal; depois o líquido nele), nunca de uma
   descrição nova: `imagem editar "Keep the same material, colours, light, lens and framing. Only this changes: …" --foto
   <a primeira> --cenario mesmo --saida midias/<nome>.png`. Assim os canais, as dobras e a luz ficam no mesmo lugar, e o
   clipe não tem o que inventar.
3. **A de fora** por descrição, com a de dentro como referência quando um objeto aparece nas duas (`--ref`): o mesmo
   aparelho, com a mesma quantidade de pontas. **A do fim** é uma edição da de fora (`--cenario mesmo`): o mesmo ângulo,
   só o resultado muda.

**Olhe cada imagem antes da próxima.** A quantidade bate com a vizinha? Cada ponta termina onde deve? Nada flutua, nada
atravessa o que não devia? Refaça a que errou, sempre a partir da certa: cada imagem custa pouco, o clipe custa muito.

## 3. O clipe

```
imagem video "<em inglês: o que acontece>" --quadro fora.png --quadro acao.png --quadro canal.png --quadro liquido.png --quadro fim.png --segundos 6 --saida midias/<nome>.mp4
```

- O texto conta **só o que se mexe**, na ordem: por onde a câmera entra, o que sai, o que desce, por onde ela volta. O
  que aparece já está nas imagens.
- Diga o que **não** pode acontecer ("it stops at the tips and never spills below them"): o clipe completa o que ficou
  no ar.
- `--segundos` de 3 a 6; cerca de 1,5 por passagem. Um caminho maior são dois clipes: o último quadro de um é o primeiro
  do outro.
- Leva de 4 a 5 minutos e sai sem som. As mesmas imagens com o mesmo texto não são cobradas de novo.

**Olhe o movimento antes de responder**: com ele na peça (abaixo), `frame --peca <id> --movimento 3-6` (do segundo 3 ao 6) dá 6
quadros por segundo. Veja o meio de cada passagem, onde ele inventa. Um erro que só você vê num quadro parado passa;
uma peça que some, dobra ou entra onde não devia, um corte que ninguém fez, não. Quando o comando responde com um AVISO
(um quadro que não aparece, um corte seco), leia e decida antes de montar.

## 4. Na peça

- `projeto midia por midias/<nome>.mp4 --id <nome>`, e ele cobre a frase que explica: `projeto sobre por --midia <nome>
  --em 'fala:"…"' --ate 'fala:"<as palavras seguintes>"'` (`--ate fim` quando é a última). Parar no `fim:"…"` da frase
  deixa a pausa depois dela sem imagem, e o `projeto conferir` recusa.
- **A frase vem antes do clipe**: veja quantos segundos ela dura (`projeto falas`), escreva os momentos na ordem em que
  ela os diz e peça o clipe com esses `--segundos`. Um por cima não muda de velocidade; `--inicio <s>` pula o começo dele.
- O que abre a peça entra com `--entra corte`: com `esmaecer` no segundo 0 o vídeo começa no preto, e a capa também.
- O som é seu: um toque quando entra, uma bolha quando o líquido desce (`referencias/som.md`).
- Nomes de camadas e números vão num cartão ou rótulo por cima, nunca dentro das imagens.

## Quem aparece

- **O cliente mandou a gravação do procedimento ou do resultado?** Ela abre e fecha o vídeo, como está. O clipe entra no
  meio e começa já por dentro, ou numa imagem de fora criada por descrição.
- **Não mandou:** a pessoa de fora é criada por descrição (`a fictional adult …`), nunca parecida com alguém.
- **Uma pessoa de verdade nunca vira quadro**, nem editada: a ferramenta recusa.
