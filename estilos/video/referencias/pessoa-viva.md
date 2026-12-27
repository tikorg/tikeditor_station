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
| "sumiu", "acabou", a última frase | `sopro` | a pessoa se desfaz em pontinhos | `vazio`: a sala sem ela |

Os exemplos são o SENTIDO, não palavras a procurar. A frase não pede nenhum? Não ponha.

## O que não muda

- **Um a cada 8 a 10 s, no máximo, e nenhum repetido** no mesmo vídeo. Num Reels de 40 s são 3 ou 4. O resto é a pessoa.
- **De 1,2 a 2 s cada** (`teclado`, `comentario` e `jornal`, 2 a 2,5 s: a palavra precisa ficar pronta antes de sair). Curto demais não se entende; comprido cansa.
- **Só com UMA pessoa, de frente, da cintura para cima.** Duas pessoas, alguém pequeno ou de costas: outro caminho.
- **Dentro de um trecho só**, sem corte de câmera no meio.
- **O nome do jornal e a manchete são inventados na hora e nunca imitam um jornal de verdade**, nem dizem algo que a fala
  não disse. O mesmo vale para o número da `parede` e as curtidas: o número dito, ou nenhum exagero.
- **Assunto sério**: `foco`, `aproxima`, `camadas`, `rabisco`. Nada de `manga`, `etiquetas` ou `cedula`.
- **`sopro` é fim de fala**: a pessoa não volta. Logo depois vem um corte ou o fim. Parede lisa atrás dela, a sala vazia
  sai sozinha; com coisas atrás, peça uma foto do lugar sem ninguém e passe em `vazio`.
- **`aproxima`, `camadas` e `sopro` mostram a parede atrás da pessoa.** Lisa, ela se completa sozinha. Com um logo ou um quadro
  bem atrás da cabeça fica uma mancha: use a foto em `vazio`, ou outro efeito.
- **O recorte custa máquina** (uns 17 s por segundo de vídeo, numa vez só por trecho). Decida os momentos antes de pôr.
- **Legenda e outros cartões saem** enquanto o efeito está no quadro.
- Confira em movimento, nunca num quadro só: `frame --peca <id> --movimento 3-5`.
