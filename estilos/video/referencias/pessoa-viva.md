# A pessoa viva: a gravação vira o efeito

Abra quando alguém fala para a câmera e uma frase tem uma imagem dentro. A tela `pessoa_viva` recorta quem fala e muda a
cena em volta por 1 a 2 segundos, com a pessoa ainda falando, e volta sozinha para a gravação.
**O pedido manda**: "sem efeitos", "mais sóbrio", "só na abertura" valem mais que tudo aqui.

`projeto cartao por --tela pessoa_viva --em 'fala:"saiu até no jornal"' --ate 'fim:"no jornal"+0.5' --campos '{"efeito":"jornal","apoio":"Diário da Cidade","texto":"Padaria faz 50 anos"}'`

## A frase escolhe o efeito

| Quem fala diz… | `efeito` | O que se vê | Campos |
| --- | --- | --- | --- |
| "olha para mim", "eu, por exemplo", "quem é essa pessoa" | `selecao` | um cursor seleciona o rosto | `texto`: a etiqueta |
| "queria ser três", "a equipe toda", "todo mundo faz igual" | `fila` | cópias saem para os lados | |
| "das oito às seis", "o dia inteiro", "na hora certa" | `relogio` | a sala vira um mostrador | `itens`: as palavras do dia |
| "você pesquisa…", "digita aí", "a primeira coisa que vem" | `teclado` | o teclado completa a palavra | `apoio`: o começo, `texto`: a palavra |
| uma palavra que não sai da cabeça | `anel` | a palavra gira em volta da cabeça | `texto` |
| "por trás disso tem código, dados, regras" | `codigo` | a imagem vira texto | `texto` |
| "cem posts", "300 clientes", "todo dia" | `parede` | a parede enche e o número conta | `numero`, `texto`: o rótulo |
| "vamos entrar nesse assunto" | `mergulho` | a câmera atravessa uma letra | `texto` |
| "comenta aqui que eu te mando" | `comentario` | o comentário cai, sai, tem resposta | `texto`, `apoio`, `numero` |
| "tem várias partes", "por camadas" | `camadas` | o quadro se abre em quatro folhas | `texto`, `itens`: 4 nomes |
| "a ideia", "no papel", uma opinião | `rabisco` | a sala vira papel, a palavra é rabiscada | `apoio`, `texto` |
| "corta isso", "pela metade" | `corte` | o quadro é cortado e desliza | |
| "é tanta coisa na cabeça" | `etiquetas` | etiquetas se empilham na cabeça | `itens`: 3 a 5 |
| "presta atenção em mim", "o foco é" | `foco` | o foco sai do fundo e vai para a pessoa | |
| "vale dinheiro", um preço | `cedula` | o retrato gravado numa cédula | `apoio` ou `numero`, `texto` |
| "me manda um áudio", "ele me falou" | `audio` | uma mensagem de voz toca | `texto`: o nome, `apoio`: "Entregue" |
| um basta, uma virada, um susto | `manga` | quadro de mangá, em preto e branco | `texto`: 1 palavra |
| "aí caiu a ficha" | `aproxima` | a sala cresce, a pessoa fica | |
| "saiu a notícia", "deu no jornal" | `jornal` | primeira página, que rasga no fim | `apoio`: o jornal, `texto`: a manchete |
| "olha tudo que eu já fiz", trabalhos que rodeiam a pessoa | `orbita` | as imagens do cliente giram em volta dela | `itens`: 4 a 8 `imagem` |
| "já postei mais de cem", "olha a quantidade" (há imagens dele) | `mural` | a parede enche das imagens dele | `itens`: 4 a 8 `imagem` |
| "me manda as fotos", "é só soltar aqui e pedir" | `solta` | o alto do quadro vira página, as imagens caem na caixa, a frase é digitada | `itens`: 3 a 6 `imagem`, `texto`, `apoio` |
| "esse vídeo aqui", "quando você me vê no feed" | `moldura` | a gravação vira um post e a cabeça sai dele | `texto`: o @, `apoio`: a frase |
| "todo mundo está falando", "o que mais me perguntam" | `recortes` | papéis caem na parede; o último é marcado | `itens`: 4 a 10 `texto` |
| "subiu", "a partir daí cresceu", números ditos em ordem | `grafico` | a linha corre atrás dela e acende na virada | `itens`: `texto` + `valor`, `texto`: a etiqueta |
| "por trás desse vídeo", "enquanto você vê, já foi feito" | `recuo` | a câmera recua: a gravação era uma janela, os passos se conferem | `itens`: até 5 `texto`, `apoio`, `texto` |
| "entra no meu site", "olha essa tela" | `tela` | a sala vira a tela do cliente, ela na frente | `itens`: 1 `imagem` (ou linhas de `texto` + `texto`), `apoio`: o endereço |
| um número ou palavra de festa, assunto leve | `colagem` | ela vira adesivo numa colagem de papel | `texto`: até 8 letras |
| "imagina só", uma explicação divertida com coisas que se desenham | `giz` | a sala escurece, giz em volta dela, desenhos ao lado | `itens`: até 4 `desenho` (e `texto` curto) |
| "a cara do momento", uma apresentação de si, o tema do vídeo | `capa` | capa de revista, o nome atrás da cabeça | `texto`: 4 a 8 letras, `itens`: até 3 chamadas |
| a palavra-tema, elegante, sem barulho | `vidro` | letreiro de vidro na parede, o reflexo passa | `texto`: 1 palavra |
| "ele me respondeu na hora", um assistente, um aplicativo | `aparelho` | um celular torto ao lado do rosto, atrás do ombro | `itens`: até 4 mensagens, `apoio`: o nome, `texto`: o botão |
| "são três passos", "o que levar", com a pessoa em cena | `quadro` | um quadro na parede confere item por item | `itens`: 2 a 5, `texto`: o título |
| "vem comigo", a virada para outra cena | `atravessa` | a câmera entra no peito dela e a cena seguinte cresce lá de dentro | |
| "sumiu", "acabou", a última frase | `sopro` | a pessoa se desfaz em pontinhos | `vazio`: a sala sem ela |

Os exemplos são o SENTIDO, não palavras a procurar. A frase não pede nenhum? Não ponha.

## Os parecidos

- **Uma palavra atrás da cabeça**: `rabisco` é opinião, à mão; `capa` apresenta alguém ou um tema; `vidro` é calmo e fino.
- **Uma parede cheia**: `parede` conta um número com a própria gravação; `mural` mostra as imagens DELE; `recortes` são frases.
- **Sem recortar a pessoa, mais leve**: uma conversa para ler com calma é a `conversa`; uma lista que fica na tela, a `lista`.
  `aparelho` e `quadro` são o momento curto, com ela na frente. O zoom seco na palavra é o `projeto zoom por`.
- **`atravessa` vai em cima do corte**, metade de cada lado: `--em` 0,5 s antes do segundo em que o trecho acaba, `--ate` 0,5 s
  depois. A cena seguinte nasce pequena no peito da pessoa e cresce, com ela mesma esticada em volta. O trecho seguinte entra em corte
  seco (nenhum `entra`) e precisa ser outra gravação dela, ou outro momento. Sem corte embaixo, sai na mesma gravação. O peito precisa aparecer no trecho que sai: com o rosto
  enchendo o quadro, escolha outro efeito. Fica mais forte entre duas gravações diferentes (outra roupa, outra sala) do que na mesma.

## O que não muda

- **Um a cada 8 a 10 s, no máximo, e nenhum repetido** no mesmo vídeo. Num Reels de 40 s são 3 ou 4. O resto é a pessoa.
- **De 1,2 a 2 s cada** (`teclado`, `comentario`, `jornal`, `solta`, `recuo`, `recortes`, `giz` e `grafico`, 2 a 2,5 s: a palavra precisa ficar pronta antes de sair). Curto demais não se entende; comprido cansa.
- **Só com UMA pessoa, de frente, da cintura para cima.** Duas pessoas, alguém pequeno ou de costas: outro caminho.
- **Dentro de um trecho só**, sem corte de câmera no meio.
- **O nome do jornal e a manchete são inventados na hora e nunca imitam um jornal de verdade**, nem dizem algo que a fala
  não disse. O mesmo vale para o número da `parede` e as curtidas: o número dito, ou nenhum exagero.
- **Assunto sério**: `foco`, `aproxima`, `camadas`, `rabisco`, `vidro`, `grafico`. Nada de `manga`, `etiquetas`, `cedula`, `colagem` ou `giz`.
- **Imagem, tela e número são do cliente**: em `orbita`, `mural`, `solta` e `tela` só entram imagens que ele mandou ou que já são
  dele; no `grafico`, só valores que a fala ou um documento diz (sem pelo menos três, outro caminho); em `recortes`, frases que a
  fala diz ou perguntas que ele contou, nunca uma notícia inventada. Nenhuma marca de rede ou de programa de outro.
- **`sopro` é fim de fala**: a pessoa não volta. Logo depois vem um corte ou o fim. Parede lisa atrás dela, a sala vazia
  sai sozinha; com coisas atrás, peça uma foto do lugar sem ninguém e passe em `vazio`.
- **`aproxima`, `camadas`, `moldura`, `vidro` e `sopro` mostram a parede atrás da pessoa.** Lisa, ela se completa sozinha. Com um logo ou um quadro
  bem atrás da cabeça fica uma mancha: use a foto em `vazio`, ou outro efeito.
- **`vidro`, `capa` e `giz` ficam na parede em cima da cabeça.** Um logo ou um quadro ali briga com a palavra e com os desenhos: use
  `rabisco` ou `colagem`, que cobrem a parede. Pediram um desses mesmo assim? Faça, e diga na resposta que o logo aparece junto. `tela` e `solta` no deitado pedem os dois braços inteiros dentro do quadro para ela ir para o lado.
- **O recorte custa máquina** (uns 17 s por segundo de vídeo, numa vez só por trecho). Decida os momentos antes de pôr.
- **Legenda e outros cartões saem** enquanto o efeito está no quadro.
- Confira em movimento, nunca num quadro só: `frame --peca <id> --movimento 3-5`.
