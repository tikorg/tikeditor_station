# Stories: os formatos

Abra quando o pedido quer Stories do Instagram (1080×1920): um story, uma sequência de stories, uma
caixinha de perguntas. **Nenhum formato é o padrão.**

Quem escolhe, nesta ordem:

1. **O pedido.** Ele pode dar o nome ("sequência de stories", "dica rápida", "caixinha de perguntas", "só
   letra") ou descrever ("um story com uma lista", "conta em 5 stories").
2. **A arte do cliente**, quando ele manda uma para copiar, seguir ou continuar (`AGENTS.md`).
3. **O gosto da conta.** O que a `conta/MEMORIA.md` diz que ele gostou ou não quer.
4. **Você.** O formato que serve ao assunto e ao negócio.

| Formato | Frames | Serve quando |
| --- | --- | --- |
| Narrativa | 3 a 8 | o assunto se conta em passos: um porquê, um antes e depois, um bastidor |
| Dica rápida | 1 ou 2 | uma ideia só, que cabe numa frase |
| Lista | 1 | itens para a pessoa guardar: o que levar, o que evitar, os passos |
| Caixinha de perguntas | 1 | o pedido quer ouvir quem assiste: uma pergunta, um voto, um pedido de dúvidas |
| Tipográfico | 1 a 3 | um aviso, um horário, um preço, uma frase forte; ou quando não há foto boa |

Escreva no `HISTORICO.md` qual foi e por quê.

## O que vale em todos

- **A peça é de Stories**: `projeto peca nova --tipo slides --formato stories --nome "<assunto>"`. Com um
  frame só, `--unica`. Com mais de um, SEM `--unica` (ela recusa o segundo frame) e **uma peça só**: cada
  frame é um slide dela (`projeto slide por --peca <id>`), na ordem em que serão publicados. Nunca uma peça
  por frame.
- **Nada entre y 0 e 14 nem entre y 82 e 100**: o aplicativo cobre (o nome da conta em cima, a caixa de
  mensagem embaixo). O fundo e a foto vão de ponta a ponta; texto, pílula, ícone e marca ficam entre 14 e 82.
  O `projeto conferir` avisa quando algo cai lá.
- **Sem pontos de página** (nunca `--pontos`): o aplicativo já mostra em que frame a pessoa está.
- **Letra maior que no feed**: quem vê está com o celular na mão e o frame passa em 5 segundos. O título de
  130 a 200 px; a frase de apoio de 40 a 46 px; nada abaixo de 28 px.
- **As cores são as da marca da conta** (`marca`, `marca2`), em todo destaque, pílula e fio. Nunca o vermelho
  de "slide de problema" do feed: um Stories não tem slide de problema.
- **O visual do feed não é Stories**: nada de fundo claro com cartão de lista, conversa, chips ou passos
  embaixo do título, a não ser onde o formato pede (a Lista). Cada formato abaixo diz o desenho dele.
- **A marca assina pequena**, perto do y 79: o @ do Instagram da conta (`CONTEXTO.md`) ou `--marca nome`.
  Sem o @ na conta, só `--marca nome`. Nunca um @ inventado.
- **Uma pílula de rótulo** no alto (y 15) diz o que é o frame, quando ajuda ("Dica rápida", "Pergunta da
  semana"): `--texto "<rótulo>" --tamanho 30 --peso 800 --caixa-alta --espacamento 0.1 --fundo-do-texto marca
  --raio 40 --cor "#ffffff"`.
- **As fotos**: primeiro os anexos, depois a Galeria (`galeria buscar`, `galeria pegar <id>`), depois o banco
  (`banco buscar "<termos em inglês>" --tipo foto` desenha uma folha, `banco pegar <n>` traz a escolhida;
  até 4 assuntos numa busca, separados por `|`). Toda foto entra com `projeto midia por <arquivo>`. Foto em
  pé, sempre. Ela mostra o que o frame diz. Nunca uma foto com o nome ou a logo de outra empresa, dinheiro
  estrangeiro ou texto em outra língua que se leia.

## Narrativa

Uma história em 3 a 8 frames: **o gancho, o desenvolvimento, a chamada**. **Cada frame é uma foto de ponta
a ponta**, escura embaixo, com o título branco em caixa alta por cima. É isso que faz dela uma Narrativa.

Comece pelas fotos: escreva o título de cada frame, depois busque uma foto em pé para cada um, todas numa
vez só (`banco buscar "<frame 1>|<frame 2>|<frame 3>" --tipo foto`, termos em inglês, até 4 por busca), e ponha cada uma com
`projeto midia por`. A foto mostra o que o frame diz (a recepção cheia, o celular tocando, a agenda). Só
quando o banco não tem foto que sirva a um frame, esse frame vai sobre a cor escura da marca, com o mesmo
título e a mesma frase: nunca com cartões, balões ou chips no lugar da foto.

```
projeto peca nova --tipo slides --formato stories --nome "<assunto>"
projeto slide por --peca <id> --fundo <foto> --foco 50,30      (o sl1 já existe: projeto mudar sl1 --peca <id> fundo=<foto> foco=50,30)
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 0 --y 0 --largura 100 --altura 26 --fundo '{"tipo":"linear","angulo":180,"paradas":[{"cor":"#000000b3","em":0},{"cor":"#00000000","em":100}]}'
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 0 --y 36 --largura 100 --altura 64 --fundo '{"tipo":"linear","angulo":180,"paradas":[{"cor":"#00000000","em":0},{"cor":"#000000f5","em":62}]}'
projeto elemento por --peca <id> --slide <sl> --texto "2 / 5" --x 53 --y 14.6 --largura 40 --tamanho 28 --peso 700 --cor "#ffffffd9" --fonte Inter --alinhamento direita
projeto elemento por --peca <id> --slide <sl> --texto "<título>" --x 7 --y 60 --largura 86 --tamanho 148 --peso 400 --cor "#ffffff" --fonte "Bebas Neue" --entrelinha 0.93 --caixa-alta
projeto elemento por --peca <id> --slide <sl> --texto "<uma frase>" --x 7 --abaixo-de <título> --folga 1.2 --largura 86 --tamanho 42 --peso 500 --cor "#e7e5e4" --fonte Inter --entrelinha 1.32
```

- **O primeiro frame é o gancho**: uma pergunta, um erro, um número. Quem vê só ele quer o próximo.
- **Os do meio** dizem UMA coisa cada: um título de 2 ou 3 linhas e uma frase.
- **O último é a chamada**: o que fazer agora, numa pílula larga da cor da marca abaixo da frase
  (`--fundo-do-texto marca --raio 60 --alinhamento centro --largura 86`). Num Story a chamada é responder,
  mandar mensagem ou tocar no link; nunca "arraste" nem "link na bio".
- O título e a frase ficam na metade de baixo e **terminam antes do y 82**: ponha o título, leia na caixa
  medida onde ele termina e suba o `y` dele até a frase (ou a chamada) terminar perto de 80. Título de 2
  linhas começa mais embaixo que o de 3.
- O `--foco` deixa o rosto ou o produto na metade de cima, fora do título.
- O número do frame ("2 / 5") no alto à direita e o @ no alto à esquerda, pequenos, no y 14.6. Um fio curto
  da cor da marca acima do título.
- O que é igual em todos os frames vai num comando só: `--slide sl1,sl2,sl3,sl4`.
- A fonte do título pode ser a da marca, se for condensada e pesada. Sem marca assim, Bebas Neue, Anton ou
  Oswald.

## Dica rápida

Uma ideia só, em letra gigante. 1 frame; o segundo, quando há, diz o como.

```
projeto peca nova --tipo slides --formato stories --nome "<assunto>" --unica --fundo "#fbf6ee"
projeto elemento por --peca <id> --texto "Dica rápida" --x 8 --y 15 --tamanho 30 --peso 800 --caixa-alta --espacamento 0.1 --fundo-do-texto marca --raio 40 --cor "#ffffff"
projeto elemento por --peca <id> --partes '[{"texto":"Pão dormido volta com "},{"texto":"5 minutos","cor":"marca"},{"texto":" de forno"}]' --x 8 --y 19.6 --largura 84 --tamanho 164 --peso 400 --cor "#1c1917" --fonte Anton --entrelinha 1.0 --caixa-alta
projeto elemento por --peca <id> --midia <foto> --x 0 --y 57 --largura 100 --altura 43 --encaixe cobrir --foco 50,85
```

- O título é a dica inteira: 3 a 5 linhas curtas, em caixa alta, com UMA expressão na cor da marca (o
  número, o tempo, o resultado).
- Embaixo dele, a foto do que a dica mostra, de ponta a ponta até o pé (o aplicativo cobre só a borda dela),
  ou uma frase de apoio quando não há foto boa. Nunca os dois apertados.
- O segundo frame é de cor sólida (a da marca), com os passos em 2 ou 3 frases grandes. Aí a peça não leva
  `--unica`.

## Lista

Um frame denso, feito para a pessoa printar.

```
projeto peca nova --tipo slides --formato stories --nome "<assunto>" --unica --fundo "<cor escura da marca>"
projeto elemento por --peca <id> --texto "Salva pra não esquecer" --x 8 --y 15 (a pílula)
projeto elemento por --peca <id> --partes '[{"texto":"5 documentos pra levar na "},{"texto":"primeira consulta","cor":"marca2"}]' --x 8 --y 19.4 --largura 84 --tamanho 92 --peso 800 --entrelinha 1.08
projeto bloco lista --peca <id> --slide sl1 --abaixo-de <título> --folga 3 --ate 77 --dados '{"itens":[{"titulo":"Contrato de aluguel","texto":"com todos os aditivos"}]}'
projeto elemento por --peca <id> --marca nome --x 8 --y 79.4 --tamanho 30 --peso 800
```

- O título diz quantos itens e de quê. 3 a 6 itens; mais que isso vira Narrativa.
- Cada item: o nome em negrito (44 a 48 px) e, se precisar, meia frase embaixo (32 a 36 px). Numerados
  quando a ordem importa.
- A lista enche até o y 77 (`--ate 77`), nunca até 86: embaixo o aplicativo cobre.
- Fundo sólido ou uma foto bem escura. A lista é o desenho.

## Caixinha de perguntas

A pergunta no alto e **o meio livre**: é ali que o cliente cola a figurinha de pergunta do Instagram.

```
projeto peca nova --tipo slides --formato stories --nome "<assunto>" --unica --fundo "#fbf6ee"
projeto elemento por --peca <id> --texto "Pergunta da semana" --x 8 --y 15 (a pílula)
projeto elemento por --peca <id> --partes '[{"texto":"Que pão você quer ver na vitrine "},{"texto":"no sábado?","cor":"marca"}]' --x 8 --y 19.6 --largura 84 --tamanho 112 --peso 800 --entrelinha 1.04
projeto elemento por --peca <id> --texto "Escreve aqui embaixo." --x 8 --abaixo-de <pergunta> --folga 2 --largura 84 --tamanho 42 --peso 500
projeto elemento por --peca <id> --icone arrow-down --x 45 --abaixo-de <frase> --folga 2 --largura 10 --cor marca
projeto elemento por --peca <id> --marca nome --x 8 --y 79.4 --largura 84 --alinhamento centro --tamanho 30 --peso 800
```

- A pergunta, a frase e a seta **terminam antes do y 57**. De y 58 a y 77 não vai NADA: nem texto, nem
  ícone, nem cartão, nem um retângulo marcando o lugar. Um brilho fraco de fundo pode passar por trás.
- Uma pergunta só, que se responde em poucas palavras. A frase embaixo diz o que será feito com a resposta.
- Diga na resposta ao cliente que o meio ficou livre para a figurinha de pergunta.

## Tipográfico

Só letra sobre cor sólida. 1 a 3 frames.

```
projeto peca nova --tipo slides --formato stories --nome "<assunto>" --fundo "#0e0e0e"
projeto elemento por --peca <id> --slide sl1 --partes '[{"texto":"Sábado a casa "},{"texto":"abre às 8","cor":"marca"},{"texto":" e fecha às 20."}]' --x 8 --y 20 --largura 84 --tamanho 200 --peso 400 --cor "#f5f1e8" --fonte Anton --entrelinha 1.0 --caixa-alta
projeto elemento por --peca <id> --slide sl1 --texto "<uma frase>" --x 8 --abaixo-de <título> --folga 2 --largura 84 --tamanho 44 --peso 500
```

- O fundo é uma cor sólida: a da marca, o preto ou a segunda cor da marca. Cada frame pode trocar de cor.
- O título enche a largura e a altura livre: 3 a 5 linhas, numa fonte condensada e pesada (a da marca, se
  for assim; senão Anton, Bebas Neue ou League Gothic). Uma expressão na outra cor.
- Um número pode ser o título inteiro ("R$ 45", 400 px), com o que ele é logo embaixo.
- Nada de foto, ícone ou cartão.
