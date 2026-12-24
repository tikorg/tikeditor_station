# Enquadrar a pessoa

Abra antes de pôr o primeiro cartão e sempre que uma tela, um título ou um apoio for disputar o quadro com a
pessoa. É o que um editor sabe fazer, não uma regra: **o pedido manda**. Se o cliente pediu de outro jeito
("me deixa no meio", "sem zoom", "me põe pequeno no canto", "igual ao vídeo que mandei"), faça como ele
pediu, mesmo que aqui diga outra coisa. Sem pedido, escolha a forma que serve àquele trecho.

## Saber onde a pessoa está

- `recortar <gravação> --onde --saida out/pessoa.json` mede a cabeça num quadro a cada 10 s (uns 1 min para
  10 min de gravação), e `projeto pessoa --midia <id> --de out/pessoa.json` guarda a medida no projeto.
  Com ela, o `projeto conferir` diz qual cartão cobre o rosto e em que segundo. Ele só avisa: quem decide
  é você.
- Olhe também o quadro (`frame --peca <id> --bloco <id>` de cada tela). A medida é da cabeça a cada 10 s:
  um gesto largo, uma pessoa que anda ou se inclina, uma tela que ficou mais larga que a coluna, não
  entram nela.

## As formas

O `projeto zoom por` faz as quatro primeiras: `--em … [--ate …] --pessoa direita|esquerda|meio [--escala
1.16] [--chegada 0.4]`. `--escala` de 1 a 1,4. `--pessoa` é para onde ela vai: `direita` (a imagem cresce
da borda esquerda), `meio` (cresce do meio, ela fica onde está), `esquerda` (cresce da borda direita).
`--chegada` é quanto tempo leva para chegar lá, em segundos (0 = corte seco). O zoom vale de `--em` a
`--ate`; quando ele acaba e nenhum outro começa ali, a imagem volta inteira sozinha. A imagem só cresce,
então nunca aparece borda preta. Quanto a pessoa do meio anda com `--pessoa direita` ou `esquerda`: metade
do que a imagem cresceu (1,1 → 5% da largura, 1,16 → 8%, 1,24 → 12%, 1,3 → 15%); e ela fica maior na mesma
medida.

**No YouTube, a primeira é a 5b: o cartão sozinho no meio, grande, com a pessoa desfocada atrás**
(`projeto cartao por … --lado centro --escurece`, `tamanho` de 150 a 185). A tela toma o quadro e a voz
continua; o rosto, desfocado, não conta para a distância. É o que os vídeos que explicam no YouTube fazem
hoje, e o dono preferiu assim (12-10). As formas de lado (1 e 2) ficam para quando o rosto precisa ser
visto naquele trecho: uma emoção, uma história dela, uma reação, por poucos segundos. No vídeo em pé, nada
muda: a forma 6 e a faixa de baixo.

1. **Abrir espaço: a pessoa vai para o lado.** O cartão entra de um lado, a pessoa vai para o outro e
   volta quando ele sai. Num corte seco, na palavra em que o cartão entra, parece outra câmera. Com
   `--chegada` de 0,3 a 0,6 s parece a câmera andando, o que
   chama mais atenção: use pouco. O vídeo que o Cliente A publicou (11-09) fez assim: 1,16 a partir da
   borda, corte seco, a pessoa uns 8% para o lado, de volta quando o cartão saiu.

   ```
   projeto zoom por --em 'fala:"três fatores"' --ate 'fim:"o terceiro"+1.5' --pessoa direita --escala 1.16 --chegada 0
   ```

   O cartão está à esquerda: ela vai para a direita, e volta no `--ate`, quando o cartão saiu.

   Serve quando a pessoa está no meio, o cartão é largo e fica mais que uns segundos. Ir e voltar a cada
   5 s cansa: com vários cartões seguidos do mesmo lado, fique de lado entre eles. Quanto mais cresce,
   mais perto da borda ficam o ombro e a mão que gesticula: olhe o quadro.
2. **O cartão no lado livre, sem mexer na pessoa.** Ela já está fora do meio (a medida da pessoa e o
   quadro dizem): a tela vai para o outro lado e nada mais muda. É o jeito mais calmo.
3. **Aproximar na ênfase (punch-in).** Do meio (`--pessoa meio`), de 1,1 a 1,25, num corte seco na frase
   forte ("e isso é o mais importante"), e de volta depois. Também esconde o salto de um corte de pausa
   (`projeto zoom alternar`). Não abre espaço: o rosto fica maior e no meio. Para o vídeo todo, `projeto zoom
   alternar --jeito seco` faz isso em cada corte e em cada pausa.
4. **Movimento lento (push-in).** `--chegada` de 2 a 6 s, de 1 a 1,06–1,1: dá tensão numa história ou
   numa revelação. Um ou dois num vídeo. Para o vídeo todo, o `--jeito animado` empurra antes de cada tela
   cheia e segura o último até o fim; o `--jeito seco` aproxima devagar um fechado em cada três.
4b. **Aproximar e escurecer.** Na frase mais forte de uma ideia, o rosto chega perto, o fundo escurece e a
   pessoa fica acesa; o resto some e só ela fica. Se um cartão vem com a frase, ele entra só depois.
   - O zoom: `projeto zoom por --em <t> --ate <o fim> --pessoa meio --escala 1.2 --chegada 0.82 --volta 0.43`,
     e `projeto mudar <o zoom> curva=constante` (chega por igual, sem frear).
   - O escuro: `projeto pessoa por --em <o mesmo t> --ate <o mesmo fim> --escurece 78` (forma 6b).
   - O cartão, quando há, entra uns 0,8 s depois do `<t>`, quando o zoom já chegou, e o `<o fim>` é a saída dele.
5. **A tela sozinha no quadro, a voz continuando.** Um apoio (`projeto sobre por`), ou um cartão grande
   sobre um fundo, para uma lista longa, uma tabela, um gráfico. A pessoa volta quando o assunto volta. A
   tela `titulo` nomeia o que um apoio mostra: em cima da pessoa ela atravessa a testa (o `projeto
   conferir` avisa).
5b. **O cartão no meio, e ao lado.** O cartão que toma o quadro (`--escurece --lado centro`) tem a gravação
   escurecida e desfocada embaixo, que chega com ele e sai com ele. Nunca com uma imagem embaixo (atrás do
   desfoque ninguém a vê), e nunca com a gravação apagada: um cartão sobre um fundo liso deixa a tela vazia.
   - **O chão embaixo**, um só no vídeo: o escuro em todos os cartões, ou o vidro fosco em todos (`projeto mudar
     <cartão> sob=claro`: o vídeo desfoca e clareia até um cinza sem cor). A força (`sob.desfoque`, `sob.luz`, de
     0 a 100, 50 = o de sempre) só muda quando o pedido ou a referência pedem.
   - **Ao lado.** A fala sai do que o cartão mostra (uma história dela, o rosto que precisa ser visto) e depois
     volta a ele: o cartão vai para o lado, menor e inclinado, e a pessoa fica nítida: `projeto mudar <cartão>
     troca='fala:"<1ª palavra da frase>"'`. A troca seguinte traz o cartão de volta ao centro, com o desfoque.
     Cada troca no começo de uma frase; uma ida e uma volta por ideia.
   - O lado de cada formato: no YouTube, à esquerda (`aoLado.x=75` põe à direita); no Reels, no Feed e no
     quadrado, embaixo do rosto, nunca subindo. Confira num quadro (`frame`) se o rosto ficou livre.
   - A troca é calada, como o zoom. Um "por cima" que já se move (`vai=`) não troca de lado.
6. **A tela dividida.** A coisa dita numa parte do quadro e a pessoa na outra, as duas o tempo todo: o jeito
   dos reels de autoridade (o assunto em cima, o rosto embaixo, a legenda na emenda), e de quem mostra um
   site, um documento ou um exame enquanto fala. Cada trecho da gravação tem o lugar dele no quadro:
   `projeto mudar <trecho> quadro=embaixo` (a metade de baixo; `embaixo:45` = 45% do quadro; `emcima`;
   `x,y,l,a` = uma caixa qualquer, em % do quadro; `quadro=null` volta à tela cheia). A gravação é cortada
   para cobrir a caixa. A estação mede onde a pessoa está (na primeira caixa de cada gravação, um ou dois minutos)
   e põe o rosto no meio da largura da caixa e o alto da cabeça logo abaixo de onde a imagem de cima some (a
   emenda nunca corta a cabeça; na gravação em cima, o rosto no terço de cima da caixa); a resposta diz o `foco` que
   ficou. Quando a pessoa se mexe para um lado no meio do trecho, a estação parte o trecho numa pausa da fala e
   cada parte fica com o rosto no meio (a resposta diz as partes). Para outro ponto, diga `foco=x,y` (o ponto da
   gravação que fica à vista) e olhe o quadro. A imagem vai por cima, no
   resto: `projeto sobre por --midia <id> --em … --ate … --largura 100` enche a parte que a gravação deixa
   livre naquele segundo (sem `--y` e `--tamanho`), cortada para cobrir; sobre uma faixa da gravação
   (`embaixo`, `emcima`) ela já passa um pouco por cima da gravação e some ali (sem linha na emenda) e entra com um sopro baixo; `--borda rasgada` é
   papel rasgado, `--borda seca` uma linha reta. Uma peça de imagem (`--slides`) passa da emenda e some do mesmo
   jeito. **Quando a frase dá um dado** (um número, uma porcentagem, valores comparados, o estudo e de onde ele
   vem, uma decisão: "55% já tinham", "7,0 contra 7,3", "o FDA tirou da bula"), a parte livre mostra um CARTÃO,
   nunca um slide com o número escrito: `projeto cartao por --tela numero|anel|barras|objeto|carimbo …` num
   trecho dividido já nasce no meio da parte livre; ele conta, enche, cresce ou bate na palavra dita e o cliente
   edita no vídeo. Desenhe um quadro dele (`frame --peca <id> --bloco <cartão>`): o `projeto conferir` diz o
   tamanho que enche a parte livre sem chegar na emenda. Por baixo do cartão, no tempo dele, um chão que cobre a
   parte livre: um vídeo do que a frase diz (`projeto sobre por --midia <id> … --largura 100`, com `filtro=noite`
   o cartão destaca) ou uma peça de imagem só com o fundo da marca; a gravação desfocada sozinha fica cinza. Um
   cartão ali segura a imagem de baixo por todo o tempo dele (os 2 a 4 s de cada imagem valem sem cartão).
   A legenda na emenda: `altura` dela no lugar da emenda, em fração da altura (0,5 numa
   metade/metade); nos trechos em tela cheia ela desce sozinha para o peito. Alterne: os trechos sem `quadro`
   são a tela cheia, para a abertura e as frases fortes. Um pedido de tela dividida ("comigo embaixo", "imagens
   na parte de cima") pede este jeito inteiro, com os respiros, a palavra gigante e a música de baixo: o
   `projeto conferir` dá ERRO num reel curto que abre dividido, fica dividido do começo ao fim, volta à tela
   cheia sem o zoom que assenta, troca de jeito no meio da frase, não tem frase forte grande nem música, ou
   deixa uma imagem de cima parada mais de 6 s.
   Num trecho com `quadro` o zoom mira dentro da caixa (`--pessoa meio --escala 1.15` aproxima o meio dela). Uma
   gravação deitada na faixa cabe inteira na altura dela e a pessoa fica pequena: aproxime com um zoom no rosto
   (`--pessoa meio --escala 1.3`), que o cliente muda no editor; nunca recorte o arquivo.

   **O reel de autoridade, medido num editor humano** (1:24 de reel a partir de 1:54 de gravação). Ele conta
   uma história: cada ASSUNTO da fala é um bloco, e o quadro só muda quando o assunto muda.
   - Abre com a pessoa inteira (a primeira frase, 1 a 3 s, sem `quadro`) e com o zoom que assenta: a imagem
     entra perto e se afasta em 0,3 s (`projeto mudar t1 quadro=null entra=soco`). Só depois a tela divide.
   - **A tela cheia é uma frase inteira**, a que abre um assunto novo ("Falando de peptídeos, as pessoas me
     perguntam muito quais são os melhores… para o lipedema."), do começo dela ao ponto final, 2 a 6 s; e o
     fecho. **A dividida é o assunto que vem depois, inteiro** (3 s ou mais). Nunca um pedaço de frase num
     jeito e o resto no outro: o trecho se parte só no começo de uma frase (`projeto trecho partir t5 --em
     'fala:"Falando de"'`). No reel medido a tela cheia é 23% do vídeo, em 5 blocos, sempre uma frase em que
     ele fala direto com quem assiste e não há uma coisa para mostrar: o gancho (a primeira frase), a frase
     que define o assunto ("A lipedema não é uma simples gordura,"), a que abre um assunto novo ("Falando de
     peptídeos… para o lipedema."), a opinião dele ("como o Klow. Gosto muito, por quê? Porque o Klow tem
     quatro peptídeos,") e o chamado do fim. Escolha de 4 a 6 frases assim, 15 a 30% do vídeo (menos de 15%
     ou mais de 35% é ERRO); cada volta a ela com o zoom que assenta (`projeto mudar <trecho> quadro=null
     entra=soco`). O `projeto conferir` imprime as palavras de cada lado de cada troca: leia em voz alta, e
     onde o lado de lá completa o de cá ("não condiz | as pernas com a parte superior") a troca está no meio
     da frase: leve para o começo dela.
   - **Uma imagem por frase, a que a frase diz**, trocando no começo da frase seguinte (2 a 4 s cada, nenhuma
     por mais de 5): "falando em metabolismo" = o corpo; "tirzepatida, retatrutida" = a caneta de aplicar;
     "energia celular" = a mitocôndria; "captação de glicose" = a corrente do sangue. A imagem entra na
     primeira palavra da frase (`--em 'fala:"<primeira palavra>"'`) e vai até a primeira da seguinte; quando a
     frase diz o NOME de uma coisa, a imagem dessa coisa entra no nome. Imagem que não é do que a frase diz
     (uma textura, uma paisagem) deixa quem assiste perdido: sem imagem boa, aquela frase fica em tela cheia.
   - **A frase forte toma a legenda, grande, na hora em que é dita**: o nome de cada coisa de que o vídeo fala
     ("lipedema", "tirzepatida", "retatrutida", "MOTS-c", cada produto) e a conclusão ("não resolvem"). É o
     campo `fortes` da legenda, com as palavras como a legenda as escreve, até 3 por frase forte: `projeto
     cartao legenda --campos '{…,"fortes":["não resolvem","lipedema","tirzepatida","retatrutida"]}'`. Na tela
     dividida ela aparece na emenda, na tela cheia no peito; uma a cada 8 a 15 s (mais é ruído). O nome de
     uma coisa fica na tela DIVIDIDA, com a imagem dela em cima: não vire tela cheia só para dizer um nome. Ela é a
     própria fala: confira que cada nome está escrito na legenda como o cliente escreve (`--trocas`), e que
     a palavra é mesmo dita no vídeo (uma que o corte tirou não aparece).
   - **A palavra de impacto sai vermelha**: a dor, o problema ou o alerta da fala ("inflamada", "não é
     normal", "risco"), 1 a 3 no vídeo, no campo `impacto` da legenda (`"impacto":["inflamada"]`): grande como
     as fortes, em vermelho. As outras frases fortes ficam na cor da legenda (não ponha `corForte`).
   - A legenda com a `altura` da emenda (o `projeto ver` diz a faixa: "embaixo 50%" = 0,5, "embaixo 62%" = 0,38;
     a faixa sobe sozinha quando a cabeça de quem fala não cabe na metade) acompanha a emenda de cada trecho
     dividido e desce sozinha para o peito nos trechos em
     tela cheia. A imagem de cima passa da emenda e some por cima do alto da gravação (já vem assim).
   - Fecha em tela cheia, com o chamado da última frase ("manda esse vídeo" em `fortes`).
   - O som: uma música baixa o vídeo todo, mesmo sem o pedido falar de música (`referencias/som.md`, "A
     música", com `--abaixo 20`), o sopro de cada imagem nova (já vem com ela) e o do zoom que assenta. Nada mais.
   - **Os cortes da fala são os do `cortar`** (ele corta pelo som). Leia a fala que fica em voz alta: cada
     frase inteira, uma ligando na outra. De uma repetição sai só a primeira tentativa; a pergunta que a
     pessoa faz e responde ("E o que pode ser isso? Isso pode ser lipedema.") fica inteira. O editor medido fez
     16 cortes em 1:54 e o menor pedaço entre dois deles é uma frase inteira (2,7 s): poucos cortes, limpos. Nunca aperte as
     pausas com uma lista de trechos sua: os tempos das palavras erram uns décimos e a palavra sai cortada.
   Nunca monte um arquivo novo com a pessoa empurrada para um lado (ffmpeg): fica preso no vídeo e o cliente
   não mexe nele no editor; é o `quadro` que faz isso.

   ```
   projeto mudar t1 quadro=null entra=soco
   projeto mudar t2 quadro=embaixo && projeto mudar t3 quadro=embaixo
   projeto sobre por --midia px_123 --em 'fala:"lipedema"' --ate 'fim:"inflamada"' --largura 100
   projeto mudar t6 quadro=null entra=soco
   projeto cartao legenda --campos '{"caixaAlta":true,"fonte":"Anton","tamanho":80,"contorno":3,"cor":"#FFD400","altura":0.5,"fortes":["lipedema","não resolvem"],"impacto":["inflamada"]}'
   ```
6a. **A pessoa num cartão.** A caixa com folga dos lados e o canto arredondado, sobre o próprio desfoque: `projeto
   mudar t3 quadro=50,66.7,88,60 canto=5` (`canto` em % do menor lado da caixa; 50 numa caixa quadrada é um círculo;
   `canto=null` volta a reta). O que é dito se monta na faixa livre em cima dela, e um cartão posto ali já nasce no
   meio da faixa. É o jeito "Você explicando": `explicacao-ao-vivo.md` tem os lugares e a ordem. A tela dividida
   (`embaixo`, `emcima`) vai de um lado ao outro e não tem canto.
6b. **A pessoa separada do fundo.** A estação recorta a pessoa da gravação só no pedaço que você marca
   (`projeto pessoa por --em <t> --ate <t>`): ~17 s de máquina por segundo, então poucos segundos, de 1 a 8 s
   por bloco. Três jeitos:
   - **O fundo escurece e ela fica acesa** (`--escurece 78`): na frase mais forte de uma ideia, tudo em volta
     some e só ela fica. Quase sempre com o zoom no mesmo segundo: forma 4b.
   - **O fundo desfoca ou perde a cor** (`--desfoque 12`, `--cor 0`): o fundo fica para trás sem sumir, numa
     lembrança, numa dúvida, numa hipótese.
   - **Ela na frente da tela** (`--frente`): um cartão em tela cheia ou um cenário entra atrás dela (a `roda`
     da tela `videos`, o produto em volta dela), e ela continua falando na frente. O cartão entra com o mesmo
     `--em` ou um pouco antes.
     O arranjo mais forte é o das `cartas` com uma imagem em cada (`midia`: a foto da coisa dita, do `banco` ou
     do cliente): elas sobem sozinhas para cima dos ombros dela, todas acesas e um pouco desfocadas, e ela fala
     no meio. A câmera fica perto do rosto o bloco inteiro (`projeto zoom por --em <o mesmo t> --ate <o mesmo
     fim> --pessoa meio --escala 1.6 --chegada 0`): de longe, as mãos e a borda de baixo do recorte aparecem
     sobre as cartas, e o `projeto conferir` avisa. No visual com brilho e com uma tela cheia atrás dela, a
     sombra escura em volta dela e o escuro da parte de baixo do quadro entram sozinhos (o que estiver
     embaixo, atrás dela, escurece junto); na frente da própria gravação (a chuva), nada disso.
   - Entra em 0,9 s e sai em 0,8 s; `--entra 0` ou `--sai 0` para um corte seco. O bloco acaba antes do fim do
     trecho, ou junto com ele.
   - Nunca numa gravação sem pessoa, numa tela gravada, numa foto, nem embaixo de um apoio que cobre o quadro.
   - Tire um quadro (`frame`) no meio do bloco: o cabelo e as mãos inteiros, sem um contorno claro em volta.
     Borda ruim (o fundo da cor da roupa, uma mão rápida): troque por um zoom ou por um cartão.
7. **Deixar como está.** O @ ou os botões no canto de baixo raramente tocam o rosto, e um título curto
   acima da cabeça também não. Um aviso do `projeto conferir` pode ficar quando o pedido ou a referência
   querem assim: escreva no `HISTORICO.md` por quê.

## Numa gravação de tela: mirar o que importa

Numa gravação de alguém usando um sistema, um site ou um app, o que quem assiste quer ler é pequeno: o
texto que está sendo digitado, o botão do clique, um número que muda. Crescer do meio (`--pessoa meio`) só
corta a borda. O zoom mira um ponto da gravação: `projeto zoom por --em … --ate … --caixa x,y,largura,altura
--chegada 0.8` ou `projeto zoom por --em … --alvo x,y --escala 2 --chegada 0.6`.

- `--caixa x,y,largura,altura`: a parte da gravação que enche o quadro, com uma folga em volta. É a caixa
  que o `tela` imprime em cada momento ("digitação em 480,160 960×224" = `480,160,960,224`), ou a que você
  lê na grade do `tela <gravação> --quadro <segundo>` (uma linha a cada 100 px). A escala sai dela: a linha
  do `projeto zoom por` imprime qual ficou. Uma tela deitada no Reels mostra um terço da largura: mire a
  parte que importa.
- `--alvo x,y` com `--escala`: o ponto vai para o meio do quadro (o botão em que o ponteiro clica).
- `--escala` vai até 2,5 quando mira (acima disso o `projeto conferir` avisa). A 2, cada px da gravação
  vira dois no vídeo: confira no quadro se o texto ainda se lê. Um editor, num pedido destes, usou 1,9 no
  campo do texto, 1,6 numa espera, 2 numa imagem para ler, e a tela inteira entre um e outro.
- Perto da borda, o ponto chega o mais perto do meio que dá: nunca aparece borda preta. Mirar no Reels um
  botão do canto da tela funciona: a câmera anda pela gravação inteira, não só pelo miolo.
- `--chegada` de 0,6 a 0,9 s entre um ponto e outro parece a câmera de quem grava indo até lá; um corte
  seco (`--chegada 0`) serve quando a tela muda inteira. Feche o zoom (o `--ate`) quando quem assiste
  precisa ver onde está: a tela volta inteira sozinha.
- Os números são os px da gravação original: as caixas valem como o `tela` imprimiu, sem converter. Os
  segundos do `tela` também são os da gravação original: `momento:<n>` e `fonte:<s>` levam cada um para o
  segundo dele no vídeo (`gravacao-de-tela.md`, "Os tempos").

```
projeto zoom por --em 1.2 --ate 11.5 --caixa 480,160,960,224 --chegada 0.8
projeto zoom por --em 11.5 --ate 13 --alvo 1360,448 --escala 2 --chegada 0.6
```

O campo, enquanto digita; o botão de enviar, antes do clique; aos 13 s a tela volta inteira: a resposta
chegando.

## Como escolher

- Primeiro o pedido. Depois o vídeo de referência, se ele mandou seguir um: se ali a pessoa vai para o
  lado quando entra um cartão, faça igual. Depois a fala.
- Um jeito para cada tipo de coisa, sempre o mesmo no vídeo: se as listas abrem espaço à esquerda, as
  próximas listas também. Quem assiste aprende o código.
- Corte seco na palavra. Movimento só quando o movimento quer dizer alguma coisa.
- No celular (Reels, Feed), as telas vão para a faixa de baixo e quase nunca tocam o rosto; lá o zoom
  corta o topo da cabeça mais cedo: olhe o quadro.
- Uma gravação em pé no YouTube fica numa coluna à esquerda, sobre o chão claro da marca, e todo cartão vai
  para o painel ao lado dela (qualquer `--lado`): as telas nunca tocam a pessoa.
