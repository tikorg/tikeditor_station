# Vídeo

## Quando usar

Ajuda em qualquer pedido de vídeo: como um editor monta a linha do tempo de uma peça (os trechos da
gravação, os cortes, os cartões na palavra, as imagens de apoio, o zoom, a música, a legenda quando o
pedido pede), em qualquer formato e duração.

## Como um editor trabalha

1. **Ouve tudo antes de mexer.** `projeto falas` imprime a fala com os segundos. Leia inteira. Uma parte
   que chegou sem a fala: `transcrever entrada/<parte> out/<parte>.json` e `projeto falas --midia <id> --de
   out/<parte>.json`.
2. **Acha as partes**: a abertura, cada assunto, o fim. Um vídeo de 2 minutos tem 3 a 6 partes. Escreva a
   lista delas antes de pôr qualquer coisa: para cada uma, as frases que mostram algo (um número, uma
   lista, uma comparação, uma etapa, um mito e a verdade, uma consequência) e a tela de cada uma. Num vídeo
   que explica, uma parte costuma ter duas ou três telas; uma parte sem nenhuma diz por quê.
3. **Limpa a gravação** quando o pedido pede (ou diz só "edita"): `cortar` e `projeto trechos --de-cortes`
   (`AGENTS.md`, "Cortar uma gravação").
4. **Decide o que entra na tela, parte por parte.** Só onde a fala precisa: uma lista que ela enumera, um
   número que prova, uma comparação, um nome difícil, um chamado. Entre uma coisa e outra, a pessoa
   sozinha.
5. **Olha a folha** (`frame --peca <id> --folha`) e corrige o que não se lê, o que cobre o rosto, o que
   entra na hora errada.

## Cada cartão, item a item

- Entra quando a fala chega no assunto. Sai quando o assunto acaba (`--ate 'fim:"…"+1.5'`), não antes.
- Cada item acende na palavra em que é dito: o `em` do item é `fala:"palavras do item"`.
- O que o pedido pede (o @, um QR, os botões) entra onde e quando ele pediu. Ele não disse como:
  `referencias/chamadas.md`.
- O vídeo que ele mandou seguir tem uma barra de busca: a tela `busca`, como a dele.
- Toda tela já escreve com a fonte e as cores da marca. As telas `perfil` e `inscrever` já mostram o logo.
- O logo solto só quando o pedido pede: `projeto logo por --em <t> --ate <t>`. Ele sai pequeno, no canto
  de cima à direita; `--x`, `--y` e `--tamanho` mudam. Olhe o quadro. Sem pedido, sem logo.
- Uma imagem de apoio a cada 15 a 30 s, de 2 a 5 s, em tela cheia; a voz continua e o cartão aberto
  continua por cima (`referencias/apoio.md`). Imagem de banco é vídeo (o padrão do `banco buscar`): vídeo
  se mexe sozinho. Foto só quando ela é a coisa certa, nunca parada numa caixa sobre o fundo.
- **As passagens.** Dentro de uma ideia, corte seco. Quando a ideia ou a seção muda, a troca ganha uma
  passagem que diz algo (`--entra`/`--sai` no `projeto sobre por` e no cartão): `viagem` ou `descida` (o
  swipe, energia), `dissolver` (uma coisa vira a outra), `queimado` (filme queimando), `luz` (luz vazando),
  `clarao` (a virada, a boa notícia), `preto` (fim de capítulo), `soco` (a palavra forte), `tunel` (a abertura com
  energia: só o 1º trecho), `varredura` (a linha de luz que troca a roupa ou o lugar da pessoa: só entre dois
  trechos na mesma caixa), `estouro` (a troca de capítulo, com desfoque), `lampejo` (desfaz um estado ou pula), `vira` (a coisa citada vira a cena), `amassar` (a
  ideia descartada), `particulas` (a ideia que sai de cena). Um Reels de 30 a 60 s tem de 2 a 4, escolhidas pelo
  tom; nunca o vídeo inteiro só de corte seco, nunca uma a cada corte. Como e onde: `referencias/transicoes.md`.
- **O corte do gancho.** Um vídeo curto (Reels, notícia, corte, anúncio) em que a pessoa começa fazendo ou falando algo que
  chama atenção para o que vem, e depois explica: a troca entre os dois ganha o suspense que cresce e para seco: quadro de perto ou dividido até ali,
  `projeto efeito por --nome hook-cut --em <a 1ª palavra da explicação>`, a música some junto, e a pessoa inteira e limpa.
  Uma vez só, nunca antes de 3 s, nem em depoimento ou assunto delicado. Abra `referencias/corte-do-gancho.md` antes.
- **A música.** Um Reels, um anúncio, um vídeo curto narrado: uma música baixa por baixo da voz, do começo ao
  fim (`banco buscar "<clima>" --tipo musica`; `referencias/som.md`). Sem ela, cada respiro entre duas
  frases é silêncio. O pedido manda: "sem música" vale.

## O tamanho das coisas (o que mais se erra)

A ferramenta põe cada cartão no lugar certo, no tamanho padrão (`tamanho` 100). O padrão é o mínimo, não
o alvo: na folha, um cartão que parece um selo perdido no quadro está pequeno.

- **Em pé (Reels, Stories)**: um cartão com texto (`destaque`, `lista`, `numero`, `chips`) ocupa de 60% a
  86% da largura do quadro (uma frase de 3 a 5 palavras no padrão dá 60% a 80%). Menos de 60%: `projeto
  mudar <cartão> tamanho=120` (até 140). Nunca abaixo de 100.
- **Deitado (YouTube)**: o cartão fica no meio, com a pessoa desfocada atrás (`--escurece --lado centro`), de
  45% a 60% da largura: `tamanho=150` a `185`; um desenho alto (um frasco, um relógio) fica menor. Se o
  `frame --folha` disser que ele sai do quadro, diminua o `tamanho`: o lugar do meio já é o meio. Ao lado da
  pessoa (quando o rosto precisa ser visto ali), no padrão ele sai com uns 36% da largura e some na tela
  grande: a frase-chave e a lista ocupam perto da metade (45% a 55%), `tamanho=130` a `150`, do lado em que
  a pessoa não está.
- **O texto do cartão** se lê no celular com o vídeo pequeno: a linha principal com 3,5% da altura do
  quadro ou mais (no Reels, uns 65 px). Texto que só se lê ampliando a folha está pequeno.
- **A logo no fechamento** é a peça principal daquela tela: de 25% a 40% da largura do quadro, no meio.
  Uma logo miúda num cartão branco quase vazio é fechamento fraco: aumente o cartão (`tamanho=130`) ou
  use o `fechamento` "cheia".
  Quem fecha é a tela `fechamento`, que põe o logo e o nome juntos. `projeto logo por` é o selo do canto: numa
  conta em que o logo é só o símbolo, ele fecha o vídeo sem o nome da marca.
- **O nome da marca nunca se parte em duas linhas** ("Clínica Vida" numa, "Plena" na outra): mude o `tamanho`, a
  frase ou onde a linha quebra, e olhe o quadro com a frase inteira.
- **Tela, print ou gravação de tela**: o campo ou o botão de que a fala trata tem de se ler. O print
  inteiro num quadro deixa o texto minúsculo: um `projeto zoom por --caixa x,y,largura,altura` em cada
  campo citado, chegando na palavra (`--chegada 0.6`), e de volta ao print inteiro entre um e outro. Um
  tutorial de prints sem nenhum zoom está errado. O zoom mira o TEXTO que a fala cita, não o campo
  inteiro (um campo largo e vazio vira área branca com letra minúscula): `--caixa <a caixa do texto>
  --letra <altura da letra em px do print>` aproxima até a letra ficar com 3% da altura do quadro ou
  mais e mostra o começo do texto; a resposta diz os px na tela. Nunca recorte o print por fora (um
  programa seu, o `ffmpeg`) para fazer as vezes do zoom. O print e a gravação do cliente entram como
  vieram: nunca esconda, borre nem cubra um nome ou um dado deles, a não ser que o pedido peça. Num corte em pé de uma tela deitada, o zoom vai na
  parte da tela que importa, nunca o meio dela com as linhas cortadas dos dois lados.
- **Nada encosta em nada**: 4% do quadro de vão entre a legenda e um cartão, entre dois cartões, entre um
  cartão e a borda segura. A legenda pedida num vídeo com cartões embaixo sobe para `altura` 0.5 a 0.55
  (o cartão de baixo começa perto de 60%): olhe um quadro em que os dois estão na tela
  (`referencias/legenda.md`).

## Vídeo narrado, sem ninguém na câmera

- **Cada segundo tem uma imagem**: uma cena desenhada (tela `cena`), uma imagem de apoio, uma tela cheia
  ou um print. Cidades, andares, planta, dois preços: `conexoes`, `andares`, `planta_azul` e `duelo` com `"forma": "cheia"`. Um trecho de narração só com o fundo liso e um cartão pequeno é buraco, não respiro: some
  os trechos sem nada por baixo (`projeto ver`) e feche cada um.
- Os 3 a 5 s finais também: a última cena, ou o `fechamento` "cheia", vai até o `fim`.
- Cenas desenhadas (tela `cena`): 3 a 5 peças por cena, a principal grande (peça pequena, como
  `mensagem`, `relogio` ou `calendario`, com `escala` 1,3 ou mais; `cartao` 1,25; `celular` 0,88 a 0,93;
  `fachada` 0,95 a 1,05; `painel` 1,0), o palco de 1000 × 1000 ocupado de y 150 a y 850 (não tudo no alto), e numa
  lista cada item com o seu número (a peça `etiqueta` "01", "02", "03"). Um boneco ou um chip sozinho no
  alto do quadro é cena vazia. As cenas de um vídeo têm todas o mesmo `jeito` de desenhar (o catálogo, tela
  `cena`, descreve os cinco; escolha pelo assunto e pela marca). A 1ª e a 2ª peça entram no primeiro segundo da cena (o `projeto conferir`
  mede o que já está na tela 1,2 s depois de ela abrir e na metade dela, não a cena completa); em pé o
  palco é um quadrado no meio do quadro, então a peça de baixo desce até perto de y 850. A skill das cenas desenhadas, quando o pedido a traz, tem a tabela das peças
  e dois exemplos medidos.
- Imagens de banco: `referencias/apoio.md`.

## Antes de responder, olhe

- Nada cobre o rosto (o cartão que toma o quadro desfoca a pessoa atrás dele). Nada cortado na borda.
- O texto certo, sem erro de nome. Cada tela no momento dela.
- O que se mexe (um cartão entrando, um zoom chegando): `frame --peca <id> --bloco <id> --tira`.
- Outro formato (`projeto peca copiar`): abra a folha dele também. No celular os cartões vão para a faixa
  de baixo e o rosto fica no meio; ajuste o que saiu do lugar. A cópia mantém o `tamanho` de cada cartão
  (a resposta dela diz qual): o que sai do quadro em pé diminui só até caber (a folha diz o tamanho), e
  nenhum cartão em pé fica abaixo de 60% da largura; uma imagem de apoio pequena vira tela cheia ou
  metade da largura.
- Mudou algo que se vê? Olhe de novo só o que mudou.

## A fala faz isto → a tela mostra aquilo

| A pessoa… | Tela (o catálogo tem os campos) |
| --- | --- |
| conta coisas chegando uma a uma (mensagens no WhatsApp, pedidos, pacientes chamando; a troca de pergunta e resposta é a `conversa`) | `avisos` (caem e empilham); do mesmo tipo, em profundidade: `pilha` |
| diz o que o produto ou o sistema faz (as funções, os serviços) | `grade` (cada função com o ícone, uma em destaque), em vez de `lista` ou `chips`; o que ele liga em volta da marca: `orbita` |
| acompanha um trabalho que anda e termina | `andamento` (a barra enche e o cursor aperta), `tarefa` (o cursor marca) |
| dá o total de um período com os dias dele (a semana, o mês, "o dia mais cheio") | `medidor` |
| oferece uma coisa com preço, data e botão | `oferta` (o preço vai nela, nunca num `numero` solto); a escolha entre opções: `escolha` |
| fala de uma coisa que se vê (o produto, o lugar) ou de uma pessoa atendida | `vitrine`, `fila` (várias, parando em uma); `ficha` |
| enumera ("são três coisas", "primeiro… segundo…") | pelo que os itens são: coisas curtas, uma por vez, cada uma com um ícone, `cartas` (coisas que se veem: uma imagem em cada carta e a pessoa falando na frente delas, enquadramento.md 6b); palavras soltas, `chips`; texto longo ou números, `lista` (acende item por item). Um dado dito no meio deles (uma dose, um prazo, um preço) sai da enumeração e ganha a tela dele |
| dá um número solto que prova (um total, uma contagem, um aumento) | `numero`; dois a quatro valores da mesma coisa: `barras` |
| dá uma parte de um todo (uma porcentagem de um grupo, "73% dos pacientes", "9 em cada 10"; um aumento ou uma queda, "40% a menos", é da `numero`) | `anel` (três visuais e a tela cheia: varie) |
| dá um dado que mora num objeto (uma hora ou um tanto de horas, um ano, uma data, um prazo em dias, um peso, uma dose, uma nota, uma distância) | `objeto`, com o `tipo` pelo que o dado é (20 objetos: varie); é a tela desse dado em qualquer vídeo, antes da `numero` |
| faz uma conta em voz alta | `conta` |
| diz a frase que tem que ficar | `destaque` |
| diz o que muita gente acha e desmente, ou dá o veredito sobre uma coisa (um mito, "a galera fala que…", proibido, aprovado) | `carimbo` (a crença riscada, o carimbo na palavra que decide) |
| faz uma pergunta e responde | `pergunta` |
| fala do que as pessoas procuram, ou de um nome difícil | `busca` |
| conta uma troca de mensagens | `conversa`; uma mensagem só: `mensagem` |
| cita uma notícia que o cliente mandou | `manchete`; o que alguém disse: `citacao`; uma frase dita que tem que pesar, sem cartão, palavra por palavra: `citacao` com `grande: true` |
| dá uma condição ou garantia | `selo` |
| pede like, inscrição, comentário | `inscrever`, `comentar` |
| manda para o @, o site, um QR | `perfil`, `qr` (só quando o pedido manda) |
| faz o chamado no fim | `fechamento` |
| mostra algo que existe (um lugar, um produto, um gesto) | uma imagem de apoio: `projeto sobre por`; a palavra por cima dela: `titulo` |
| mostra a foto e, em seguida, os dados dela (o produto e o preço, o prato e os ingredientes) | a foto em tela cheia e depois uma `tela_sistema` com a mesma foto num bloco `imagem`, chegando em `--entra viagem` no segundo em que a imagem acaba, com `--leva <id da imagem>:imagem:blocos.<índice do bloco>`: a foto voa da tela cheia para a moldura da tela, em vez de sumir e reaparecer. Vale sempre que há uma foto do cliente e, logo depois dela, uma tela com a foto dentro. Os dados da tela são os que a fala dá ou os do print do sistema que o cliente anexou (a `tela_sistema` refaz o print com os textos dele); sem um nem outro, só a foto, e a resposta diz o que faltou |
| conta o que pediu a um programa (o texto do pedido, o arquivo que mandou) | `chat` |
| diz que o programa montou o vídeo ou a edição | `editor_video` |
| liga várias coisas a um programa, ou junta tudo numa coisa só | `cabos` |
| divide um trabalho em etapas, cada uma com os seus passos | `arvore` |
| conta um caminho de três passos: os arquivos, o programa que trabalha com eles, o resultado | `caminho` |
| arrasta, manda ou instala um arquivo num programa | `soltar` |
| mostra os vídeos, os posts ou os trabalhos dela (os anexos são vídeos) | `videos` (`forma` `fila`, `palco` ou `roda`; a tela `fila` é outra, de fotos) |
| apresenta um canal ou um perfil com um número | `canal` |
| anuncia uma lista com o total e passa por ela item a item | `placar` no canto, do primeiro item ao fim da lista (um número solto que prova é da `numero`) |
| compara duas coisas que se veem e diz qual é a boa | `comparar` (dois a quatro valores: `barras`) |
| fala de um vídeo dela que foi postado, de como ele aparece na rede | `celular` |
| diz dinheiro, um prêmio, uma novidade, um preço solto | `adesivo` num canto livre, na palavra (preço com data e botão: `oferta`) |
| pede "faça chover X", ou diz MUITO de uma coisa que se vê (dinheiro entrando, uma festa, um exagero de remédio) | `chuva` (uma por vídeo, 1,5 a 4 s; com `projeto pessoa por --frente` no mesmo tempo, cai atrás e na frente dela) |
| fala de filmar, ou de olhar de perto um detalhe de uma imagem | `visor` (o produto ou o lugar com os dados: `vitrine`) |
| fala de passar um vídeo para outro formato (deitado para em pé) | `enquadre` |
| fala de muitos quadros ou muitas fotos | `miniaturas`; o vídeo que trava porque perdeu quadros: `filme` |
| escolhe uma imagem entre muitas (a melhor, a capa) | `prancha` |
| explica um movimento de câmera ou de zoom | `camera` |
| fala de cor, de tom ou de paleta de uma imagem | `cores` |
| aponta uma coisa que já está na tela e dá um nome a ela, aprova ou recusa, pede o olho num pedaço | `traco` por cima do que já está lá |
| lista o que conferir ou preparar e depois dá tudo por feito | `nota` (sem o "tudo pronto": `lista`) |
| monta um documento em partes, uma depois da outra | `folha` |
| resume em 2 a 6 coisas, num tom de anotação | `rabisco` (escrita a limpo: `lista`) |
| passa da ideia para a coisa pronta | `esboco` com a imagem do resultado |
| diz a frase mais forte de uma ideia (a promessa, o número) | ela acesa e o fundo escuro, com um zoom no mesmo segundo: `referencias/enquadramento.md`, forma 4b |
| aponta UMA coisa dentro de uma foto do cliente | `isolar` |
| sai do assunto do cartão para falar dela mesma, e depois volta a ele | o cartão vai ao lado e volta: `referencias/enquadramento.md`, forma 5b |

Os cartões das seis primeiras linhas têm `casca` e movimento (`entrada`, `saida`): num vídeo a casca é uma só
("claro" ou "escuro"; outra só para um cartão se destacar), e dois seguidos não repetem o tipo com a mesma
entrada. Em qualquer linha, a tela sai do que a frase faz, nunca do hábito: dois cartões seguidos não são da
mesma tela, e uma tela em mais de um terço dos cartões do vídeo quer dizer que a frase de algum deles faz outra
coisa (um dado, um mito, um resumo). O cursor de um aperto já vem dentro do cartão.

O vídeo inteiro pode ir no **visual escuro com brilho** (`projeto peca mudar <peça> --visual brilho`): as folhas
e os cartões escuros, com um fio e um halo da cor da marca, e as telas cheias num chão escuro com pontos. É da
peça, nunca de um cartão. Use quando o pedido pede (escuro, brilho, neon, "tech") ou a memória da conta diz que
ela gosta; sem isso, o de sempre. A pele do produto da conta continua valendo nos cartões.

**O cartão que é o assunto da frase toma o quadro**, de qualquer linha da tabela: um número dito, um dado, a
lista do que se explica, o mito e a verdade, as funções do sistema, as mensagens chegando, a oferta.
`--escurece --lado centro` (em pé, `tamanho` 100 a 115; deitado, 150 a 185). A gravação escurece e desfoca
embaixo, e o cartão fica no meio, grande, enquanto a pessoa fala atrás dele. O rosto pode ficar atrás do
cartão: o `projeto conferir` não cobra a distância do rosto de um cartão que desfoca a pessoa, e o zoom fica
parado enquanto ele está na tela. A legenda desce para o pé ou sai nesses segundos (confira no quadro). Ao
lado da pessoa fica o cartão que só acompanha a fala (um nome, um selo, um lembrete). Num vídeo que apresenta
um produto ou um sistema, cada coisa dita que cabe numa dessas linhas ganha o cartão dela: não use um só no
vídeo inteiro.

**No vídeo curto em pé (Reels, até uns 90 s), a pessoa aparece mais que os cartões.** O rosto fica nítido e à vista
pelo menos metade do tempo. O cartão padrão entra embaixo do rosto, ou em cima da cabeça, com a pessoa nítida, e sai.
Tomar o quadro (`--escurece --lado centro`, uma tela cheia, uma imagem) é para o que precisa ser visto, e a
pessoa volta; quanto dura é do tipo do vídeo e do que a cena mostra. O cartão que toma o quadro fica sobre a gravação
desfocada (o `escurece` de sempre): nunca apague a gravação (`sob.luz` perto de 100) nem ponha um fundo liso no lugar
dela, a tela fica vazia e a volta da pessoa sai estranha. Nunca ponha imagem embaixo de um cartão que desfoca: ninguém a vê. Ou a imagem aparece nítida, ou não entra. O `projeto conferir` mede os dois.

As telas de computador, de vitrine e de foto que enchem o quadro (`chat`, `cabos`, `videos`, `canal`, `visor`,
`cores`…) são cenas: a pessoa sai do quadro enquanto elas ficam. Nelas, a imagem, o vídeo, o logo e o nome do programa
vêm sempre do pedido (um quadro do vídeo do cliente, uma foto, uma mídia do projeto), nunca desenhados de memória. Sem
eles a tela cai no degradê da marca ou nas iniciais: prefira outra tela, ou diga na resposta o que faltou. Os textos
são curtos e saem da fala; os números, os que o cliente disse. Duas seguidas podem continuar a ideia; depois, a pessoa.

**Num vídeo que explica, a tela mostra o que a fala diz.** Quando a pessoa ensina, conta ou dá dados num vídeo longo
(YouTube), ela fica sozinha no quadro menos da metade do tempo (no curto em pé é o contrário, acima); no resto, a tela ou o cartão do que ela está dizendo. Onde a fala fica
difícil de imaginar (um número, um processo, uma comparação, uma coisa que vira outra), ali entra uma tela. Escolha
pelo que a fala faz: compara, conta, liga uma coisa à outra, passa por etapas, troca, separa. Uma ideia por tela, no
máximo três coisas nela, e elas agem uma sobre a outra (uma enche e a outra apaga, uma puxa a outra). Mostre em vez de
escrever: na tela vai um nome ou um número, de 0 a 3 palavras, nunca a frase que a pessoa diz.

**Os momentos fortes são poucos.** Cada um vale uma vez por ideia, nunca um por frase: as passagens de luz, a pessoa
separada do fundo, o cartão que vai ao lado, o traço à mão, os empurrões do zoom. O resto é o corte seco, o zoom, as
telas e os cartões.

Uma fala que não explica (uma conversa, um depoimento, uma história) leva poucos cartões: a pessoa é o assunto. Num
vídeo curto (até uns 90 s), 8 s seguidos só com a pessoa no quadro são um buraco, e o
`projeto conferir` avisa ("só a pessoa na tela"). Um corte de uma gravação longa fica fora disso: é a
fala como foi dita, e só ganha cartão quando o pedido pede. E o primeiro cartão não espera a segunda frase: algo
entra já na primeira (a frase de abertura escrita na primeira palavra, `destaque` com `palavras: true`,
ou a palavra forte dela): `referencias/abertura-e-fechamento.md`.

## Muitos cortes

Um corte na mesma imagem dá um salto. O zoom no rosto esconde o salto e dá ritmo: `projeto zoom alternar
--jeito animado|seco`, um jeito por vídeo. Com 5 cortes ou mais e nenhum zoom pedido, use: o `projeto conferir`
lembra. Se o pedido dispensa o zoom, nenhum. Fora isso, zoom só com motivo: uma virada, uma frase forte, um ponto da tela.
- **`animado`**: a câmera parada; um empurrão animado antes de cada tela cheia (um cartão que enche o quadro, uma
  imagem por cima), o rosto que entra perto e abre na volta, a volta seca na pausa, o último empurrão até o fim.
  Para a fala que explica com telas cheias, ou uma referência que faz assim.
- **`seco`**: aberto e fechado trocados secos nos cortes e nas pausas. Para muitos cortes e poucas telas cheias, um
  pedido de cortes secos, ou uma referência que pula a cada corte.
- Rode depois das telas cheias e dos "por cima", e de novo quando eles mudam (refaz só os zooms do jeito; um `projeto
  zoom por` seu fica). O cliente troca o jeito no editor; na resposta, diga o que fez sem o nome do comando.

## Quando a biblioteca não tem a tela

- **Um dado da fala nunca vira desenho parado.** Um número, uma porcentagem, valores comparados, um estudo,
  uma decisão (aprovado, removido, proibido) são cartões do catálogo (`numero`, `anel`, `barras`, `objeto`,
  `carimbo`): contam, enchem, crescem e batem na palavra dita, e o cliente edita no próprio vídeo. Na tela
  dividida eles nascem no meio da parte livre (`referencias/enquadramento.md`, forma 6).
- **Um desenho parado que nenhuma tela faz** (fotos de antes e depois lado a lado, uma linha do tempo simples,
  um aviso com a cara da marca): uma peça de imagem, mostrada por cima do vídeo. O cliente edita a imagem e o
  vídeo muda junto.

```
projeto peca nova --tipo slides --formato quadrado --nome "Antes e depois" --unica --fundo "#101820"
projeto elemento por --peca antes-e-depois --texto "Antes" --x 8 --y 10 --largura 40 --tamanho 72 --cor "#ffffff"
projeto sobre por --slides antes-e-depois --em 'fala:"antes e depois"' --ate 'fim:"o resultado"+1' --entra esmaecer --sai esmaecer
```

- Uma logo que você precisou fazer para o vídeo entra do mesmo jeito, com `--papel logo` na peça.
- Um texto dessa peça com `--fonte marca` sai na fonte da conta.
- **Um desenho que se mexe com a fala**: `referencias/tela-nova.md`. É o caso raro.

## O que abrir para cada assunto

O que um editor sabe está em `referencias/`, um arquivo por assunto. Em todos, o pedido manda.

| Arquivo | Quando abrir |
| --- | --- |
| `referencias/ordem-do-trabalho.md` | ao começar um vídeo sobre a gravação do cliente: o caminho inteiro, passo a passo, com o que conferir em cada um |
| `referencias/ritmo.md` | sempre, para a lista dos trechos: os capítulos, o que monta, a cada quanto tempo |
| `referencias/abertura-e-fechamento.md` | sempre: os primeiros segundos e o fim |
| `referencias/corte-do-gancho.md` | o vídeo abre com uma frase que prende: o suspense, o silêncio e a pessoa inteira |
| `referencias/fala.md` | antes da primeira `voz`, quando é você que escreve a fala: a 1ª frase, os degraus, a virada, o fim |
| `referencias/texto-na-tela.md` | ao escrever o texto de uma tela: encurtar, o tempo de ler, o que a tela pode afirmar |
| `referencias/apoio.md` | as imagens de apoio: o que mostrar, onde não, achar no banco |
| `referencias/por-dentro-filmado.md` | a fala ou o pedido explica algo que acontece onde câmera não entra (um procedimento, um mecanismo) e pede ver acontecer, realista: o clipe que entra, mostra e volta, sem corte |
| `referencias/troca-de-cena.md` | a roupa e o lugar da pessoa trocam no meio da fala, no estalo de dedo: achar os cortes, pesquisar, mostrar o valor, escrever cada cena e conferir |
| `referencias/transicoes.md` | sempre que uma seção muda: o respiro (`voz --pausa`), os três tempos (imagem, voz, cartão), as passagens (corte, dissolver, viagem, queimado, luz, preto…) e quando um efeito quer dizer algo |
| `referencias/enquadramento.md` | uma tela disputa o quadro com a pessoa; aproximar, abrir espaço; o chão embaixo do cartão e o cartão que vai ao lado; a pessoa separada do fundo; numa gravação de tela, mirar o campo ou o botão |
| `referencias/explicacao-ao-vivo.md` | o jeito "Você explicando": a pessoa num cartão de canto arredondado e, em cima dela, o que ela diz se montando (o prédio, a planta, o mapa, o rosto); ela muda de roupa e vira um personagem |
| `referencias/reel-de-noticia.md` | o jeito "Notícia", ou a fala conta algo que aconteceu (alguém criou, lançou, descobriu): achar a notícia, confirmar com o cliente, as cenas de cada frase, o ritmo rápido, o sopro antes do corte |
| `referencias/chamadas.md` | o pedido pede o @, os botões, um QR |
| `referencias/pancada.md` | um vídeo com música marcada em que a energia é o assunto, ou sem fala: cortar pela batida, a tela `pancada`, o vídeo que roda sem fim |
| `referencias/som.md` | música (pedida ou não), os efeitos, o que não pode ser ouvido (o bipe), o silêncio |
| `referencias/legenda.md` | só quando o pedido pede legenda |
| `referencias/cor.md` | partes com cor diferente, um apoio que destoa, um pedido de cor |
| `referencias/fundo.md` | o pedido pede outro fundo atrás da pessoa, ou a referência tem outro fundo |
| `referencias/palavra-viva.md` | uma palavra da fala merece aparecer grande e o jeito de ela chegar pode dizer o que ela diz: trinta entradas (`palavra_viva`), escolhidas pelo sentido |
| `referencias/pessoa-viva.md` | alguém fala para a câmera e uma frase tem uma imagem dentro: a própria gravação vira o efeito por 1 a 2 s (`pessoa_viva`), trinta e cinco efeitos escolhidos pela frase |
| `referencias/pecas-soltas.md` | ao escolher como mostrar cada ideia: o que as telas de TODOS os estilos fazem, pelo verbo da ideia, e quais entram sozinhas no meio de outro vídeo |
| `referencias/direcao.md` | antes de escrever uma animação sua: o recuo, a ponta que chega depois, uma coisa acesa por vez, o som na batida, e as peças prontas |
| `referencias/tela-nova.md` | a fala precisa de algo que se mexe com ela e nenhuma tela do catálogo faz |
| `referencias/cartao-da-marca.md` | o `CONTEXTO.md` diz "Cartões da marca": os cartões saem com o desenho do produto da conta |
| `referencias/gravacao-de-tela.md` | a gravação é alguém usando um sistema, um site ou um app: os trechos pelos momentos do `tela`, o zoom na caixa, a câmera que segue a tela, as teclas |

## Exemplo

`exemplo/projeto.json`: um vídeo deitado sobre uma gravação, com uma lista que acende na fala, uma foto
pequena ao lado, o chamado no fim e música. `exemplo/LEIA.md` diz como foi montado.
