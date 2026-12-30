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
  por palavra da fala. Só num vídeo SEM fala cada movimento de uma palavra pode ter o seu (`palavra-viva.md`, "O som de cada uma"). Um apoio que empurra entra com um sopro baixo, e sopra de novo ao sair.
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
- **Mais opções** (160 sons, para um vídeo não soar igual ao outro). Escolha pelo que acontece na cena, e varie de um vídeo
  para o outro; dentro do MESMO vídeo, a mesma coisa faz sempre o mesmo som. Os encorpados (impacto, explosão, trovão, digital):
  um ou dois por cena, nunca em fila, nenhum por baixo de uma frase importante. O `--em` é a batida, ou o ponto mais forte do
  que cresce (trailer, subida, sopro); no que dura (digitando, aplausos, contagem, telefone) é o começo.

  - **Câmera**: `camera-hard` foto, clique forte; `camera-lens` foto, clique curto; `camera-phone` foto tirada no celular; `camera-classic` foto, câmera de filme; `camera-long` foto com obturador demorado; `camera-old` foto antiga, clique miúdo; `camera-focus` a lente procura o foco.
  - **Impacto de cinema**: `drum-deep` título ou número que bate; `drum-low` título ou número que bate, mais escuro; `drum-hit` título ou número que bate, mais curto; `trailer-cool` a revelação do vídeo; `trailer-epic` cresce por 2 s e bate na revelação; `trailer-thunder` a revelação, com trovão; `trailer-reverse` a imagem é puxada para trás; `drum-hall` título de cinema, com eco de salão; `boom-hall` revelação curta e pesada; `cine-boom` a revelação maior, uma por vídeo.
  - **Peso grave**: `bass-short` peso por baixo de uma palavra; `bass-future` peso por baixo de tecnologia; `bass-drum` peso por baixo de um corte; `bass-knock` batidas que pedem atenção; `bass-808` peso no ritmo da música; `boom-drop` algo desaba, cauda de 4 s; `bass-dive` a câmera mergulha; `bass-split` a tela racha ou treme; `bass-hit` uma palavra enorme bate na tela.
  - **Explosão e trovão**: `boom-blast` explosão de verdade; `boom-far` explosão ao longe; `boom-shock` energia que se espalha; `thunder-near` tempestade, susto; `thunder-far` tempestade que chega.
  - **Tensão antes da troca**: `riser-trailer` tensão antes da revelação; `riser-synth` tensão por 4 s; o tempo é o começo; `riser-short` tensão; o tempo é a troca; `riser-long` tensão longa; o tempo é a troca; `whoosh-reverse` o ar é puxado até a troca; `riser-sharp` tensão curta que para seca na troca.
  - **Sopro**: `whoosh-air` movimento grande e macio; `whoosh-cut` troca rápida; `whoosh-arrow` algo pequeno passa voando; `whoosh-tunnel` passagem longa e funda; `whoosh-wide` troca grande; `whoosh-firm` um painel atravessa; `whoosh-smooth` um painel entra de leve; `whoosh-quick` algo pequeno sai; `whoosh-deep` algo grande atravessa o quadro.
  - **Fogo**: `fire-short` chama que passa; `fire-wave` uma chama maior passa; `fire-match` um fósforo acende; `flame` fogo que acende em dois sopros.
  - **Digital**: `glitch-break` imagem que falha; `glitch-static` imagem que falha, chiado; `robot-sweep` máquina que lê algo; `scan` leitura de um documento, um rosto; `data` números e códigos correndo; `power-up` um sistema liga; `power-down` um sistema desliga; `static` sinal perdido; `cyber` falha, invasão; `overload` sistema caindo; `ripple-1` uma superfície ondula; `ripple-2` ondula em dois tempos; `ripple-3` ondula rápido; `warp-1` a imagem se deforma e cresce; `warp-2` a imagem se deforma e se desfaz; `grains` partículas que se juntam; `futuristic` uma tela futurista liga.
  - **Aviso e acerto**: `notify-tone` um aviso chega; `notify-bright` uma boa notícia chega; `win-game` prêmio, meta batida; `win-short` deu certo, em festa; `win-soft` deu certo, discreto; `win-bell` conquista; `notify-message` uma mensagem aparece; `success-clear` uma ação deu certo; `confirm-tone` uma ação deu certo num app.
  - **Erro**: `wrong-buzz` resposta errada; `wrong-electric` resposta errada, curta; `wrong-long` resposta errada, longa.
  - **Pop**: `pop-long` um elemento grande aparece; `pop-hard` um elemento aparece com força; `pop-dry` um elemento aparece; `pop-balloon` um elemento estoura; `pop-tiny` um elemento pequeno aparece.
  - **Clique e teclado**: `click-switch` um botão é apertado; `click-typewriter` uma tecla de máquina de escrever; `typing` alguém digita, 2,4 s; `typing-laptop` alguém digita no notebook, 2,4 s; `typewriter` texto antigo, 2,4 s; `key-single` uma tecla só; `key-laptop` uma tecla só, mais leve; `light-pull` a luz acende ou apaga; `hover` o cursor passa por algo.
  - **Brilho e vidro**: `clink-wine` taças; `clink-toast` copos; `clink-soft` um copo; `shimmer` brilho, algo valioso; `glass-reverse` os cacos voltam e viram uma coisa só.
  - **Dinheiro**: `coins-ring` dinheiro que chega; `coins-handle` dinheiro na mão; `coins-bag` dinheiro guardado; `coins-drop` um saco de dinheiro cai.
  - **Papel e escrita**: `paper-slide` uma folha entra; `paper-crinkle` uma folha é amassada; `page-book` uma página vira; `write-sign` uma assinatura; `write-scribble` um rabisco.
  - **Tempo**: `clock-tick` o tempo passa; `countdown-beeps` contagem, 3,4 s; `countdown-simple` contagem, 3,2 s; `countdown-go` bipes em 0, 1 e 2 s; o já em 3 s.
  - **Aplauso e festa**: `applause-end` fim de apresentação; `applause-strong` conquista; `applause-soft` conquista, discreto; `applause-small` grupo pequeno; `drumroll-long` suspense que fecha no golpe; `drum-joke` depois da piada; `fireworks-many` festa; `fireworks-one` festa.
  - **Porta, telefone, campainha**: `door-knock` alguém bate na porta; `door-slam` a porta bate; `door-shut` a porta fecha; `bell-home` alguém chega; `bell-press` alguém chega; `bell-store` alguém entra na loja; `phone-old` ligação, telefone antigo; `phone-office` ligação no escritório; `key-lock` abrir ou trancar; `key-shop` trancar.
  - **Mola e água**: `spring-hit` algo quica; `spring-cartoon` algo quica, engraçado; `spring-metal` algo quica, metálico; `splash` algo cai na água; `splash-jump` alguém mergulha.

  - **Letra e palavra** (26, feitos para texto que se mexe): digitar: `type-short` uma frase curta é digitada, 1,2 s; `type-enter` o que foi digitado é enviado; `type-pop` uma palavra pequena aparece. Bater: `text-slam` uma palavra grande cai e bate na tela; `word-thump-1` uma palavra de cada vez, a primeira; `word-thump-2` a palavra seguinte (alterne com o 1). Passar: `swish-1` uma palavra é levada embora; `swish-2` uma linha entra de lado; `swish-swipe` a segunda linha entra do outro lado e freia; `swish-silk` uma frase sobe e some, sem pressa. Marcar: `letter-ticks` as letras chegam uma a uma, 1 s; `point-ding` uma linha sublinha, um ponto importante; `write-marker` um traço grosso sublinha, 1,3 s; `write-tick` um visto confirma; `sparkle-high` estrelinhas piscam. Falhar: `glitch-burst` uma palavra falha por meio segundo; `glitch-stutter` a imagem gagueja no lugar; `glitch-zap` a imagem fecha num ponto. Máquina de escrever: `typewriter-line` uma linha de máquina de escrever, campainha e volta, 3 s; `typewriter-key` uma letra de máquina de escrever; `typewriter-bell` o fim da linha; `typewriter-return` o carro volta e encosta; o `--em` é o encosto. Título e marca: `riser-noise` 2 s de tensão; o `--em` é a batida; `boom-title` o título do vídeo, depois da tensão, um por vídeo; `logo-bloom` a marca aparece no fim; `ui-pop` um botão ou etiqueta aparece.

  **O sorteio.** Uma peça nova já nasce com o seu (`sorteio` da peça): o pop, o toque, a notificação, o sucesso, o sopro, a
  câmera e outros sons que as TELAS fazem sozinhas tocam uma opção parecida, a mesma no vídeo inteiro. Não é para mexer: o som
  que você põe à mão (`efeito por`, `--som`) é sempre o que você disse.
- **O fim do gancho** (`hook-cut`): um suspense que cresce por 3 s embaixo da fala e para seco no corte para a pessoa
  inteira. O `--em` é o segundo do CORTE, nunca antes de 3 s; uma vez por vídeo. A técnica inteira (o quadro, a música que some
  junto): `corte-do-gancho.md`.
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
