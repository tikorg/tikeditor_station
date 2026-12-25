# O som: a voz, os efeitos e a música

Abra quando o pedido falar de som ou de música, ou de algo da fala que não pode ser ouvido, e num vídeo com
muitas telas, antes de fechar.
**O pedido manda**: "coloca uma música de fundo", "sem música", "sem esses barulhinhos", "uma música
animada", "a música que mandei" valem mais que tudo aqui.

## A voz primeiro

- A voz é o vídeo. Tudo o mais fica debaixo dela, e nada entra no meio de uma palavra.
- O som da gravação entra como veio: nada é limpo nem igualado sozinho. Uma parte com eco, ruído ou mais
  baixa que as outras: faça o arquivo tratado (`som <gravação>`, ou ffmpeg) e ponha no projeto como em
  `cor.md`, "O que já é feito"; conte ao cliente. O `volume` de um trecho vai de 0 a 100 (`projeto mudar
  <trecho> volume=80`).
- O volume final é acertado quando o cliente baixa: -14 LUFS no YouTube e -16 no Reels e no Feed, o que
  cada plataforma espera. Você cuida da mistura (o que fica abaixo da voz e quanto), não do volume final.
- Você não ouve: confie nas medidas (as do `projeto medir`, o `--abaixo` da música) e não invente volume.

## Os efeitos

- Cada cartão já traz os sons dele, um por coisa que acontece (um item que acende, um clique), nunca um
  por palavra. Um apoio que empurra entra com um sopro baixo, e sopra de novo ao sair.
- **Num vídeo longo e falado, baixo e pouco.** Se o vídeo tem muitas telas e os sons ficam um em cima do
  outro, fique com o sopro dos empurrões e ponha os cartões do trecho cheio com `--sem-som`. Um pedido sem
  efeito nenhum: `--sem-som` em tudo (`projeto cartao por`, `projeto sobre por`). Um efeito solto:
  `projeto efeito por --nome <click|air|bloop|blip-2|pop|key|…> --em …`; tirar um: `projeto tirar
  <id>` (os ids no `projeto ver`).
- **Os sons principais** (os do tutorial da agenda, que o dono escolheu): `click` (o clique do mouse, aperta
  e solta: dois tiques limpos, 124 ms entre eles), `air-short` / `air` / `air-long` (um sopro de ar macio: um corte de zoom, algo que desliza, um
  movimento grande; o meio do sopro cai no `--em`), `bloop` (algo que pousa ou chega), `blip-1` / `blip-2` /
  `blip-3` (algo que acende ou é marcado: grave, médio, agudo; numa lista, um de cada vez, para nunca soar a
  mesma nota duas vezes seguidas) e `detent-1` / `detent-2` / `detent-3` (o tique de algo arrastado ou de um
  contador, um a cada passo) e `sparkle-click` (o brilho de um clique que decide: um tique e um cintilar agudo
  curto, quando partículas saem do que foi clicado; o `--em` é o clique). Para um clique, um corte, algo que chega
  ou acende, use estes antes dos outros.
- **Os sons do motion de marca** (também principais; dizem o que a imagem faz, para um vídeo de marca, de produto ou um reel
  de muito movimento). Um para cada coisa que acontece:

  | O que acontece na tela | Som |
  | --- | --- |
  | algo acende ou se liga (um ponto, um serviço, um item) | `glass-1` / `glass-2` / `glass-3`, um de cada vez |
  | uma peça leve cai no lugar (uma publicação, um cartão, uma foto) | `drop-1` / `drop-2` / `drop-3`; a mais pesada, `drop-low`. Várias seguidas: alterne |
  | uma cascata de peças, um anel que gira | `note-1` / `note-2` / `note-3`, um por peça |
  | a câmera ou uma forma atravessa o quadro | `glide`; perto, `glide-short`. O `--em` é o ponto mais forte |
  | a tensão antes de uma troca | `climb`: o `--em` é a TROCA, ele começa 0,45 s antes e para seco nela |
  | tudo é sugado para um ponto | `implode`: o `--em` é quando fecha |
  | a revelação: a marca, o produto, o nome | `sub`, um ou dois no vídeo inteiro |
  | algo grande pousa macio | `thud` |
  | brilho espalhado, poeira, fios que se ligam | `glitter` |
  | uma peça trava, uma chave liga, um botão abre | `lock` |
  | uma foto é tirada | `lens` |

  Vizinhos: para um clique de mouse, `click`; para o ar de um corte comum, `air-*`; para o que chega numa interface, `bloop`.
- **O sopro antes do corte** (`swell`, e `swell-short` nas trocas leves): um ar que cresce por meio segundo e bate
  no quadro do corte. O `--em` é o segundo do CORTE; o som começa antes sozinho. É dos reels rápidos, de muitos
  cortes (`reel-de-noticia.md`): nas trocas de assunto, nunca em todas, nem dois a menos de 2 s.
- Um efeito do banco no lugar do som do kit (`banco buscar "<termos em inglês>" --tipo efeito`, `banco pegar`,
  `projeto midia por`): `projeto efeito por --midia <id> --nome <o som do kit mais parecido> --em …`. O mesmo
  critério dos outros: um por coisa que acontece, baixo num vídeo falado.
- Numa gravação de tela, cada tecla e cada clique soam no seu segundo: `projeto efeitos teclas`
  (`gravacao-de-tela.md`).
- O vídeo que o Cliente A publicou (11-09) tem um sopro baixo em cada empurrão de apoio, na entrada e na
  saída, e quase nada mais.
- Um efeito de comédia (buzina, risada, "boing") num vídeo de saúde, nunca, a não ser que o pedido peça.

## A música

**Quando.** Pedida, sempre, a não ser que a gravação já tenha a dela. Sem pedido, é escolha:

- A gravação já tem música por baixo da fala (um vídeo que o cliente já editou): nenhuma, pedida ou não. A
  estação ouve a gravação quando a música entra e diz se ela já tem a dela; duas músicas juntas embolam. Se o
  pedido pediu música, diga na resposta que a gravação já tem.

- Um vídeo do YouTube que explica, uma aula: normalmente nenhuma. A voz explicando não precisa de cama,
  e uma música por 10 minutos cansa. O publicado não tem música.
- Um Reels, um anúncio, um vídeo curto de apresentação: uma música baixa ajuda o ritmo. Num reel de autoridade
  (a tela dividida com a palavra gigante, `referencias/enquadramento.md`, forma 6): a música a `--abaixo 20` o
  vídeo todo e um `impact` em cada palavra gigante, como o editor humano medido fez.
- Só na abertura e no fim (o nome do canal antes da primeira palavra, a despedida): um jeito comum de
  vídeos longos de autoridade.
- Um depoimento, uma história triste ou séria: nenhuma, ou bem baixa e calma.

**Qual.** O clima do assunto, sem voz cantada por baixo de fala (as palavras brigam), sem "drop" nem
pancada no meio, e pelo menos tão longa quanto o trecho (ela repete sozinha, mas a emenda se ouve). Saúde
e explicação: piano, ambiente, calmo, "hopeful". Energia (academia, um produto novo): "upbeat",
"corporate". Nunca trilha épica de filme por baixo de um médico falando.

**Como fazer aqui:**

1. `banco buscar "<clima, em inglês>" --tipo musica` ("calm piano", "ambient hopeful", "upbeat
   corporate"). A folha desenha a onda de cada faixa: escolha uma que se mantém ou cresce, sem buraco.
   `banco pegar <n>`. A música que o cliente mandou (em `entrada/`) vem antes do banco.
   **A música do tipo do vídeo.** Num pedido de um tipo de vídeo (Vlog, Documentário…), a lista abre com até 3
   linhas `estilo <clima> · combina com <tipo>`: músicas separadas para esse tipo, que vêm mesmo quando as suas
   palavras não as acham. O estilo de cada uma é o clima dela: fique com uma delas quando o estilo é o clima
   que o pedido e o vídeo pedem; quando nenhuma tem esse clima, escolha nas outras linhas. O aviso da busca
   diz quais estilos as músicas desse tipo têm e qual nenhuma delas tem ("nenhuma é calma"): esse clima só
   vem das outras linhas.
   **Direito autoral.** Cada linha diz `com direito autoral` ou `sem direito autoral`. Uma música com
   direito autoral num vídeo do YouTube gera reclamação e o vídeo não monetiza. Peça do YouTube, ou
   pedido que fala em "sem direito autoral", "monetizar" ou "pode usar no YouTube": busque com
   `--sem-direito`. Reels, Feed e anúncio podem usar as duas. Usou uma com direito autoral: conte na
   resposta, em uma frase ("a música tem direito autoral: no YouTube ela gera reclamação").
2. `projeto midia por /work/entrada/banco/<id>.mp3 --nome "<clima>"`, `projeto medir <a mídia da
   gravação>` (uma vez) e `projeto musica por --midia <id> --abaixo 18 --inicio 8`: `--inicio` pula uma
   introdução calma da faixa; `--abaixo` é quantos dB ela fica debaixo da voz:
   - **12**: presente, para um Reels animado, um anúncio, a abertura antes de alguém falar;
   - **18** (o padrão): debaixo de uma explicação, se ouve sem atrapalhar;
   - **24**: quase não se nota, só enche o silêncio entre as frases.
   Num vídeo sem fala (uma gravação de tela muda) não há voz para medir: a música é o som do vídeo.
   `projeto musica por --midia <id> --volume 50` (40 a 60): `--abaixo` não vale ali, e 20 fica baixo.
3. Onde ela toca: sem `--em` e `--ate`, o vídeo todo, entrando em 1 s e saindo em 1,5 s. Só num trecho:
   `projeto musica por --midia <id> --abaixo 18 --em inicio --ate 'fala:"hoje eu vou"+2'`. Mais alta onde
   ninguém fala (a abertura sem voz, o fim): outro `projeto musica por` naquele trecho, com `--abaixo 12`.
4. `projeto ver` mostra a música e onde ela toca. Tirar: `projeto tirar <id>`.
5. No `HISTORICO.md`, o id e o banco da faixa, e se ela tem direito autoral.

## O que não pode ser ouvido

Quando o pedido não quer que uma palavra ou um pedaço da fala seja ouvido (não falar, esconder, tirar, "só até
tal sílaba"), é o bipe de TV: a imagem continua como foi gravada, a fala some naquele pedaço e toca um tom de
1 kHz do tamanho exato dele. Nunca um corte na gravação para tirar a palavra: cada corte dá um salto na imagem, e
o zoom que esconderia o salto vira um zoom sem motivo no meio da frase.

- Toda vez que a palavra é dita: `projeto bipe por --palavra <a palavra como a transcrição escreveu>`. Cada vez é
  um bloco "Bipe" na faixa Som, que o cliente move, estica ou desliga no editor.
- Só o resto da palavra (o começo pode ser ouvido): `--depois-de <o começo>`. A ferramenta divide o tempo da
  palavra pelas letras; confira a fala com `projeto falas` e ajuste com `projeto mudar <bipe> em=…`.
- Um pedaço que não é uma palavra só: `projeto bipe por --em 'fala:"…"' --ate 'fim:"…"'`. Uma vez só:
  `--vez 2`.
- O que vale para a fala vale para o texto: a legenda e os cartões não escrevem o que o bipe calou.
- O `projeto conferir` avisa quando um corte da gravação cai no meio de uma palavra.

## O silêncio

Uma pausa que a pessoa faz de propósito (antes de uma revelação, depois de uma pergunta forte) é parte da
fala: não ponha som nem tela nela. Com os cortes pedidos, o `cortar` encurta toda pausa maior que
`pausaMax` (0,7 s) para `pausaFica` (0,35 s), no vídeo todo. Um pedido "mais natural" ou uma fala cheia
de pausas de propósito: suba os dois no `cortes-gravacao.json` (1 e 0,5) e
rode de novo `cortar --trechos` e `projeto trechos --de-cortes out/cortado/trechos.json`.
