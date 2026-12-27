# O ponto que conduz: um olho só, de uma ideia à outra

Abra para um vídeo limpo e gráfico, de palavras, números e traços, em que uma coisa vira a outra sem corte. Um ponto da cor da marca
leva o olho: é o pingo da palavra que nasce, a caneta que desenha, o marcador que desce a lista. **Não é um filme pronto: são
treze peças.** Você escolhe quais entram, em que ordem, quantas vezes e em que chão. Se dois clientes recebessem a mesma
sequência com as palavras trocadas, um dos dois vídeos estaria errado.

Uma peça sozinha também serve: um cartão de 2 a 4 s no meio de um vídeo falado, de um documentário, de um anúncio.

## O que faz funcionar (vale em qualquer estilo)

- **Um guia só para o olho.** Quem vê nunca procura onde olhar: o que chega sai de onde o anterior parou.
- **A palavra vira o que ela diz.** "Reforma" se parte e se refaz; "crescer" sobe; "98%" se enche. Procure no pedido o verbo de
  cada ideia, e escolha a peça que faz aquele verbo.
- **Tudo cai no tempo da música**, e quase nada cai fora dele. É isso que dá a sensação de acabado.
- **Contraste de tamanho e de pausa.** Depois de uma cena cheia, uma palavra só. Uma palavra enorme pede uma pequena antes.
- **Muda o chão quando muda o assunto**, nunca para enfeitar.

## A ordem do trabalho

1. **Que ideia fica?** Uma frase. Depois a história do pedido em 3 a 8 passos, sem pensar em peça ainda: uma pergunta e a
   resposta, um antes e um depois, um processo, uma conta, uma novidade, um convite.
2. **Uma peça por passo**, pela tabela: a que faz o verbo dele. Peça sem motivo não entra, por mais bonita que seja.
3. **Escreva a sequência em uma linha e olhe para ela.** Começa por `quica`, passa pelo meio e assina? É o caminho óbvio: só fique
   com ele se o pedido for uma apresentação. Um preço pode abrir no número; um convite, na data; um processo, no desenho.
   **O tamanho sai da sequência, nunca o contrário:** cada cena dura o mínimo dela e no máximo umas 3 batidas a mais, para ler
   (em segundos, batidas × `batida`: 8 batidas a 0,5 são 4 s). Quase toda cena fica entre 2 e 4,5 s, e o filme dá de 15 a 25 s com 5
   a 8 cenas. "Você decide" é isso, mesmo que o cartão tenha oferecido 30. Se você for perguntar a duração, ofereça 15, 20 e 30. Pediram mais longo? Entram mais ideias do
   pedido, nunca cenas esticadas; se o pedido não tem mais ideias, entregue mais curto e diga.
4. **A música é escolhida pelo assunto**, e o filme anda no tempo DELA: `banco buscar "<…>" --tipo musica`, `banco pegar` de três ou
   quatro e `batida entrada/banco/<a música>.mp3 --ate 40` (o arquivo, não o id da mídia). `batida` = 60 dividido pelas batidas por
   minuto (100 = 0.6; 120 = 0.5; 140 = 0.43). Cada `em` cai num tempo dela ou na metade dele, e o vídeo começa num tempo forte
   (`--inicio`).
5. `projeto trecho por --vazio <os segundos do seu filme>`, antes da tela.
   Depois `projeto tela nova ponto --de estilos/animado/recursos/telas/ponto --passo "<…>"` com os SEUS campos. As palavras do exemplo são de um ateliê inventado: nada dele vai para o cliente.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

O tempo é em batidas, do `em` da cena até o da seguinte. Menos que o mínimo é recusado, com o número da cena.

| `jeito` | O que faz | Serve para | Campos | Mínimo |
| --- | --- | --- | --- | --- |
| `quica` | o ponto quica e a palavra nasce dele; a linha entra palavra por palavra | uma pergunta, um nome, um "e se" | `texto`, `linha` | 4; com `linha`, 5,5 + meia por palavra |
| `troca` | uma palavra dá lugar à outra no mesmo lugar | opções, públicos, o que se faz | `linha`, `itens` (1 a 6) | 1 por item (2 ou mais) |
| `corta` | a palavra é cortada em pedaços e se refaz | quebra, erro, reforma, edição | `texto`, `linha`, `regua` | 7 |
| `som` | barras de som enchem a tela e o ponto as engole | voz, música, barulho que acaba | nada | 4 exatas |
| `volume` | UMA palavra enorme em 3D, que troca de letra | o peso de uma palavra | `texto`, `itens` (cada troca, só `em`), `partes` | 6; a 1ª troca em 2,5 |
| `sobe` | a palavra sobe numa curva e o ponto pula nela | crescer, melhorar, aprender | `texto` (4 a 12 letras) | 7,5 |
| `chave` | um interruptor apaga a luz | noite, descanso, acabar com algo | `texto` | 3; vem de um chão claro, deixa escuro |
| `cores` | a roda de cores, e o ponto escolhe | cor, moda, casa, beleza | `itens` (2 a 5: `em`, `cor`) | 1,5 + 1 por cor |
| `desenha` | o ponto desenha um objeto num traço só | a COISA do negócio, na frente de quem vê | `desenho`, `texto` | 6 |
| `conta` | o ponto dá a volta e o número corre até o valor (uma % para na parte dela) | preço, resultado, tempo, quantidade | `numero`, `texto` | 6 |
| `lista` | o ponto desce e cada item nasce ao lado dele | o que inclui, regras, erros | `texto`, `itens` (2 a 6) | 1,5 + 1 por item |
| `caminho` | o ponto anda de parada em parada, com a linha atrás | um processo, um antes e depois | `texto`, `itens` (2 a 5) | 1,5 + 1 por item |
| `assina` | o nome, e uma ou duas linhas | quem é, o que faz e onde encontrar | `texto`, `itens` (até 2) | 4 + 1 por linha |

- `desenho`: o nome de um ícone da biblioteca, ou o traço que VOCÊ escreve para este cliente, o `d` de um SVG de linha
  (`"M10 80 L50 20 L90 80 …"`), sem preenchimento e com poucos trechos: uma fachada, um dente, uma xícara. O escrito para ele vale
  mais que o ícone.
- `regua: true`, em `corta`: a linha do tempo de um editor de vídeo embaixo da palavra. Só quando o assunto é vídeo.
- `itens`, em `assina`: o que o pedido mandou pôr no fim (o que a empresa faz, o endereço, o @). Pediu, entra.
- `numero`: como se lê (`"R$ 1.200"`, `"98%"`, `"15 min"`). Só número do pedido ou da conta.
- `chao`, em cada cena: `claro`, `escuro` ou `marca` (a tela na cor da marca, com o ponto claro). Sem ele, fica o da cena anterior.
  O novo se abre a partir do ponto. `som`, `chave` e `cores` já têm o seu.
- Onde o ponto mora numa palavra: no pingo do primeiro i; sem i, no lugar do primeiro o; sem nenhum, no ponto final. Não escreva
  ponto no fim de nada.
- Emendas que ganham algo a mais quando estão juntas: `corta` e `som` (a câmera mergulha), `sobe` e `chave`, `chave` e `cores`.
- No cartão todo: `batida`, `volta` (o último quadro emenda no primeiro; `volta: false` quando o vídeo continua depois dele), `letra`,
  `marca`, `papel`, `noite`.

## Pedidos diferentes, filmes diferentes

A mesma ideia pede peças diferentes conforme o que ela é no pedido. Pense assim, com o assunto DESTE cliente:

- **O que é a notícia?** Se é um número, uma data ou um preço, ele abre o filme. Se é uma coisa que se vê, o desenho dela abre. Se é
  uma dúvida de quem assiste, a pergunta abre.
- **O que muda do começo ao fim?** Uma quantidade corre, um processo anda de parada em parada, um problema se quebra, uma melhora
  sobe. Se nada muda, é uma ideia só: faça curto, com uma ou duas peças.
- **Que clima o pedido tem?** Coisa calma pede poucas peças, longas, num chão só, com música lenta. Coisa urgente pede cenas no
  mínimo delas e o chão trocando.
- **O que só este cliente tem?** O desenho escrito para ele, a palavra que ele usa, a conta dele. Todo filme tem pelo menos uma cena
  que não serviria para mais ninguém.

## O som

Cada peça já traz os seus, presos ao segundo dela e à `batida`. Não ponha outros por cima. Num filme inteiro a música entra a 40 ou 45,
sem abaixar no fim, porque ela também emenda: `projeto musica por --midia <id> --em 0 --ate <fim do filme> --inicio <s> --volume 40
--entra-dur 0 --sai-dur 0`. Sem dizer, a música sobe em 1 s e desce em 1,5 s sozinha, e a emenda fica com um buraco de
silêncio. Num bloco que já existe, também ao trocar a música: `projeto mudar <música> entraDur=0 saiDur=0`. O trecho
da música tem um número inteiro de compassos (compasso = 4 × `batida`) e o `--inicio` cai no começo de um deles: assim ela também
recomeça no lugar certo. Com `volta: false`, o fim da música pode baixar. Com narração, `fala:"…"` no `em` da cena põe a peça na palavra dita.

## Confira, em pé e deitado

- Leia a sequência de peças: ela conta ESTE pedido? Trocando as palavras, serviria para outra empresa qualquer? Então refaça.
- Cada palavra fica parada tempo bastante para se ler uma vez?
- O desenho se reconhece sem a palavra embaixo?
- Tudo o que o pedido mandou dizer está na tela, inclusive a frase do fim?
- O primeiro e o último quadro (`frame --peca <id> --movimento 0-1` e o último segundo): o ponto no mesmo lugar, nada escrito sobrando?
