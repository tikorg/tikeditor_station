# Carrossel

## Quando usar

Ajuda quando o pedido quer um carrossel do feed: de 6 a 10 páginas na ordem de publicação, em imagem ou com
algumas em vídeo ("carrossel em vídeo", "slides que se mexem": os formatos Faixa e Resumo; "retrospectiva", "nosso ano em números": o Resumo), um assunto contado slide a slide, num dos formatos (tweet, cinematográfico, revista, tipográfico, dual, one shot, duas
letras, bilhete, whatsapp, faixa, com desenho, o de costume) ou copiando a arte que o cliente mandou.

## Como um profissional faz

- **Primeiro o formato** (`referencias/formatos.md`): o estilo que o cliente escolheu (`PEDIDO.md`), o
  pedido, a arte dele e o gosto da conta decidem, nesta ordem; sem nada disso, escolha o que serve ao
  assunto e varie. Nenhum formato é o padrão. Um só, do primeiro ao último slide.
- **Um assunto, uma ideia por slide.** O primeiro slide faz a pessoa arrastar: uma pergunta, um erro, um
  número. O último fecha o assunto com a marca.
- **O texto antes do desenho**: escreva o título de cada slide numa lista e leia em sequência. Conta uma
  história? Só então monte. Guarde a lista no `HISTORICO.md`, uma linha por slide: rótulo · título (com a
  expressão em destaque marcada) · o que o visual mostra · o rodapé.
- **O primeiro slide funciona sozinho no feed**: quem vê só ele entende o assunto e quer arrastar.
- **Pouco texto, grande.** Um título de até 3 linhas e UM visual por slide (no Tweet, o texto corrido é o
  visual).
- **Cada slide é cheio ou tem espaço, pelo que ele diz** (`AGENTS.md`, "Cheia ou com espaço"). Marque na lista dos
  textos, ao lado de cada título: `informa` (lista, passos, preços, comparação, agenda: cheio, com o visual até o
  rodapé) ou `ideia` (a capa, uma frase que vira o assunto, o fechamento: a frase enorme de até 6 palavras, no máximo uma linha
  pequena, um vazio inteiro e nenhum visual para encher). Um carrossel bom costuma ter dos dois: o vazio dá
  peso à frase, o cheio entrega. As fontes, as cores e o rodapé são os mesmos nos dois. Um formato que já diz o desenho do slide (Tweet, Revista, Dual, Bilhete…) segue a receita dele.
- **A arte do cliente vale mais** que qualquer formato (`AGENTS.md`, "Quando o cliente manda uma arte
  para copiar").
- **Refazendo uma arte** ("refaz igual", "deixa igual"): a ordem dos slides e os textos são os dela. Uma
  capa mais alta que o slide (3:4) vira o fundo: cobre o slide, e o que sobra em cima e embaixo fica de
  fora, sem cortar texto (`projeto slide por --fundo <imagem> --foco x,y`). Se a arte não tem rodapé, o
  slide não tem.
- **Continuando a arte dele** ("continue", "faz os próximos", mesmo com "nesse estilo" junto): o 1º slide é
  a arte como veio (`projeto slide por --fundo <arte> --foco x,y`, nenhum texto dela cortado) e os outros
  seguem ela: a logo dela recortada da arte e posta com `elemento por --midia` no lugar em que está na
  arte (nunca `bloco marca` nem `--marca`, que são da conta), as cores, a fonte e o número de slide dela
  (`AGENTS.md`, "Continuar a arte dele").
- **Seguindo o estilo dela** ("nesse estilo", "com a minha marca"): o layout, as fontes e as cores dela; o
  assunto e os textos do pedido; nada que está nela entra (as fotos, as pessoas, a logo, o nome) e nenhuma
  foto dela vira fundo (`AGENTS.md`, "Seguir o estilo de uma arte"). A lista, os passos e os números dela
  viram peças da marca (`projeto bloco guardar`, `AGENTS.md`, "As peças da marca"): os outros slides usam o
  bloco, que já sai no jeito dela.
- **As imagens**: as do cliente (anexos) e as de outra peça deste pedido (a logo nova, o mascote) antes da
  Galeria.
- Só fatos, preços e nomes que o pedido ou a conta dão.

**Poucos comandos.** Um slide interno são 4 ou 5 comandos (`slide por`, o rótulo, o título, UM visual),
não 9 ou 10:

- o que é igual em vários slides vai num comando só, com os slides separados por vírgula: o rodapé
  (`projeto bloco marca --peca <id> --slide sl2,sl3,sl4,sl5,sl6 --alinhamento direita`) e o mesmo
  ajuste em todos (`projeto mudar el4 y=44 altura=40 --peca <id> --slide sl2,sl3,sl4,sl5,sl6`);
- o visual é UM bloco (`bloco lista`, `passos`, `numeros`…), não uma forma e um número soltos postos
  um a um; o título é UM elemento (o destaque com `--partes`), nunca dois textos empilhados;
- num slide que informa, a faixa vazia embaixo se resolve no próprio bloco (`--ate 88`: ele enche), não empurrando elemento por
  elemento em cada slide. Um ajuste que não tirou o aviso não se repete nos outros slides.

Olhe a folha (`frame --peca <id>`) e confira, slide por slide, sim ou não:

- o título tem até 3 linhas (a caixa medida diz "em N linhas") e o tamanho dos outros títulos? (O de uma ideia
  só é maior e tem até 6 palavras.)
- o slide informa? Então o visual enche o espaço, sem faixa vazia embaixo.
- o slide diz uma ideia só? Então a frase é enorme e o vazio é um só, inteiro, sem nada posto para encher.
- todo fato do pedido está em algum slide?
- nenhum acento toca a linha de cima? Nenhum texto pequeno com as letras apertadas?
- lidos em sequência, os slides contam o assunto sem buraco?

As medidas não pegam feiura: olhe.

## O que serve da biblioteca

```
projeto peca nova --tipo slides --formato feed --nome "Ferro" --cores '{"cor1":"#0f766e","texto":"#111111","suave":"#6b7280"}' --pontos "cor:cor1,8,93.5,esquerda"
projeto elemento por --peca ferro --texto "O PROBLEMA" --tamanho 30 --peso 700 --cor "#ffffff" --fundo-do-texto cor:cor1 --caixa-alta --espacamento 0.08 --y 7
projeto elemento por --peca ferro --partes '[{"texto":"Três sinais de que "},{"texto":"falta ferro","cor":"cor:cor1"}]' --tamanho 100 --peso 800 --cor cor:texto --abaixo-de el1 --folga 3
projeto bloco lista --peca ferro --slide sl1 --abaixo-de el2 --folga 6 --dados '{"itens":[{"titulo":"Cansaço que não passa","texto":"Mesmo dormindo bem, a energia não volta.","icone":"activity"}]}'
projeto slide por --peca ferro
projeto bloco marca --peca ferro --slide sl2 --alinhamento direita
frame --peca ferro
```

- Empilhe pela caixa medida: cada resposta diz onde o elemento termina; o próximo vai `--abaixo-de`.
- `referencias/formatos.md`: cada formato, quando serve e os comandos dele. Abra antes de montar.
- `referencias/formato.md`: as medidas do formato de costume (margens, rótulo, título, rodapé com os pontos e a
  marca, último slide) e o acabamento da casa (brilho do fundo, ladrilho, fios).
- `referencias/componentes.md`: qual visual para cada tipo de ideia (lista, conversa, comparação, passos…).
- `frame --peca <id>` desenha um quadro por slide e mede: texto coberto, cortado, fora do slide, faixa vazia.

## Exemplo

`exemplo/projeto.json`: três slides de uma padaria fictícia (capa, lista, fechamento); um carrossel de
verdade tem 6 a 10. `exemplo/LEIA.md` diz como foi montado.
