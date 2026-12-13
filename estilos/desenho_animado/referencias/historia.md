# A história e o jeito de filmar

Os desenhos que prendem no celular têm um padrão medido, quadro a quadro, em dezenas de vídeos do gênero. É ele que
vale aqui, não "uma cena num lugar": um mundo grande, a câmera que nunca para, a coisa acontecendo na mão de alguém e
uma imagem nova para cada ideia da fala.

## O tamanho

- **Uma história contada** (um narrador, ou a voz de quem vive a história): 40 a 65 s. É o formato que mais segura.
- **Uma cena rápida** (uma situação e a reação, sem narração): 15 a 30 s.
- O pedido manda no tempo; sem tempo no pedido, a história contada.

## Os números de um vídeo bom

| o quê | quanto |
| --- | --- |
| lugares diferentes | 4 a 12 num vídeo de 45 s (um por ideia da fala: a casa, a rua, a cidade de cima, o consultório…) |
| câmera parada | no máximo 15 % do tempo; em todo o resto ela anda, gira, sobe ou segue alguém |
| quantos planos | ~1 a cada 3 s: num vídeo de 45 s, uns 15 |
| o tamanho dos planos | a maioria de 2 a 3,5 s; nenhum com menos de 1 s; e 3 ou 4 planos longos (5 a 8 s) num vídeo de 45 s, com a câmera andando o tempo todo |
| alguém fazendo algo com um objeto | a cada 4 a 6 s (abre o envelope do exame, entrega o remédio, paga com o cartão, digita) |
| algo agindo no quadro | a cada ~3 s: alguém com um objeto, ou o objeto sozinho (a pilha cai, o líquido enche, a mancha cresce, o ponteiro gira: `D.anima`); nenhum trecho do lugar vazio sem nada acontecendo |
| quem vive a história andando | pelo menos uma vez em cada lugar principal, num plano longo com a câmera indo junto |
| coisas com rosto | quando a fala fala do que não se vê: o germe, a pílula agindo, a moeda indo embora, o coração cansado |
| coisas se mexendo sozinhas | sempre: carros passando, gente andando no fundo, fumaça, poeira, folhas, chuva |
| camadas de profundidade | 3 ou 4: algo bem perto da lente que passa rápido pela borda (um carro, alguém passando; menos de meio segundo e nunca na frente de quem age), quem age, o fundo vivo |
| a luz | muda com a história: manhã, meio-dia, fim de tarde (`dourado`), noite; a virada pede outra luz. De noite, luzes acesas no quadro (o poste, o neon, a janela, o abajur) e o resto escuro |

Conte na sua lista de planos antes de montar: quantos são, quantos longos, o mais curto. O registro da tela
(`projeto tela nova cena3d`) refaz essa conta no código que você escreveu e diz em `AVISO:` o que falta, com o
plano e o segundo: os longos com a câmera andando, o mais curto, a câmera parada, os trechos sem ninguém em cena e
sem nada se mexendo no quadro (uma coisa agindo sozinha conta: o mofo que cresce, a placa que cai). Ele também mede o que
aparece no quadro, pela câmera de cada meio segundo: o rosto de quem está maior que não aparece (de costas, de lado demais
ou com a câmera vendo o alto da cabeça), quem está maior pequeno no plano todo, uma coisa inteira mais perto da câmera
que quem age cobrindo o quadro (o poste do plano que segue), um pedaço de alguém entrando pela borda sem o rosto, o
texto do mundo (o letreiro, a lousa, o calendário) cortado na borda, e a câmera colada numa coisa ou passando por dentro
de uma parede (o quadro de uma cor só: o caminho da câmera que segue ou que sai de uma sala precisa de meio metro de
folga das paredes e dos móveis). Os planos longos são os
que dão o tamanho do mundo: a câmera desce do céu até a pessoa e segue com ela andando, gira devagar em volta de uma
conversa, atravessa o lugar mostrando tudo, leva de um lugar a outro. Os curtos são a reação, o objeto, a batida.

## A fala manda nas imagens

Cada frase da fala ganha a sua imagem, literal. "A cidade inteira" é a cidade vista do céu, com gente e carros.
"Três dias depois" é a luz passando de dia para noite três vezes. "Ela abriu o exame" é a mão abrindo o envelope,
de perto. Quando a fala muda de ideia, o plano muda (e quase sempre o lugar).

## Os objetos contam a história

O que mais separa um desenho que prende de um que só ilustra a fala são as coisas do quadro contando junto:

- **Quando a fala diz uma data ou um tempo passando, ele se vê numa coisa**: a folha do calendário com a data
  que ela diz (`D.cenario.calendario`; só o ano, se ela só disser o ano), o relógio na parede, o pó no que ficou
  esquecido, a janela que escurece. "Em março do ano passado" é a folha do calendário, de perto, antes de qualquer
  pessoa. Sem data na fala, sem calendário; e nunca um mês que a fala não disse.
- **A palavra que a fala quer deixar na memória se escreve dentro do mundo** (o nome da descoberta, do remédio, do
  problema): a lousa que se escreve sozinha (`D.cenario.lousa`), o rótulo do frasco, a placa da porta. Uma ou duas
  no vídeo, não uma por lugar; uma legenda por cima não é a mesma coisa.
- **O figurino conta o momento**: o chapéu e a maleta das férias, o avental sujo, a roupa da festa
  (`chapeu: D.anima.cresce(t, em)`, `segura`), trocados no segundo em que a fala muda: com a mão indo à cabeça e o
  chapéu entrando com um "pop", ou num corte. Nunca surgindo de um quadro para o outro no meio do plano.
- **O tempo que passa é uma piada, não um corte**: os dias voando da folhinha (`D.cenario.folhinha`, um dia por
  segundo ou dez numa passagem), a teia no canto com a aranha descendo no fio (`teia`), a mosca rondando o que ficou
  esquecido (`mosca`), a luz da janela virando noite e dia, o pó. Nenhuma delas precisa de uma data: a folhinha mostra
  só o dia, e o mês ou o ano em cima só se a fala disser.
- **Cada lugar principal tem 2 ou 3 piadas pequenas**: a pilha que balança e cai, os papéis que voam quando a porta
  abre, a lâmpada que acende em cima da cabeça na ideia (o efeito `ideia`) ou o estouro atrás dela, a mosca que pousa
  no nariz, a coisa com cara reagindo. São elas que fazem o lugar parecer vivo, não a quantidade de móveis.
- **Cada piada com o plano dela, grande**: no celular, uma piada no fundo de um plano aberto não existe (a prova de
  2026-12-10: a teia, a mosca e a folhinha juntas num plano aberto, cada uma com 5 % da altura do vídeo, e ninguém viu
  nenhuma). A câmera perto dela, a coisa com 1/3 da altura do quadro ou mais, um plano curto (1 a 2 s) para cada uma;
  ou a piada perto de quem fala, no plano dele.

Escreva na sua lista de planos onde a data da fala aparece, onde a palavra que fica se escreve e, em cada lugar,
que piada acontece. Um lugar sem piada nenhuma é um lugar só de passagem.

## Os planos

- **Do céu** (aéreo): a cidade, o bairro, a multidão. Abre o vídeo ou muda de lugar. Desça com a câmera até quem
  age (`camera.trajeto`, a grua): o mundo inteiro e depois a pessoa, num plano só.
- **Aberto**: o lugar e quem está nele, de corpo inteiro, com o fundo andando.
- **Médio e de lado**: a conversa; gire devagar em volta de quem fala (`camera.orbita`).
- **Seguindo**: alguém anda e a câmera vai junto, na frente ou atrás (`camera.segue`).
- **De baixo**: o susto, a coragem, o poder (a câmera na altura do joelho, olhando para cima).
- **De cima**: um mapa, uma multidão, a pessoa caída, a mesa vista do alto.
- **Close**: a cara na reação; o objeto na mão quando ele importa.

Os personagens são bonecos 3D de verdade: dá para filmar de costas, de cima, por cima do ombro, girando em volta.
Use: um vídeo só de frente é um vídeo fraco. Mas no celular o que se lê é o rosto: na reação, na descoberta e quando a
fala é sobre quem age, ele está de frente para a câmera (`olhaPara: 'camera'` vira o corpo, `olhaCabeca: 'camera'` só a
cabeça), grande (1/3 da altura do vídeo ou mais) e com a câmera na altura dos olhos ou pouco acima. De costas, de cima
ou de longe é o caminho até o rosto, nunca o plano inteiro. Quem segue alguém andando vai do lado da calçada, nunca
entre a pessoa e os postes.

Dentro de um plano, nada muda de um quadro para o outro: ninguém vira de uma vez, nenhum braço salta de gesto, nenhum
objeto surge na mão, a câmera não pula nem gira num quadro, e o ponto para onde ela olha não troca de uma vez (um
`lookAt` num ponto e, no quadro seguinte, em outro, mesmo 10 cm abaixo, pula o quadro inteiro). Quem assiste vê isso como um erro do vídeo (a prova de
2026-12-10: "pessoas mudando do nada", "o braço super esticado"). Toda troca vai aos poucos (`D.anima.passa`,
`D.anima.caminho`, `cresce`, `some`) ou num corte. O `CONFERIR` mede cada plano quadro a quadro e diz o segundo.

## As passagens

- Dentro do mesmo lugar: o corte seco, na batida da fala.
- Para outro lugar: a fusão curta (`passagem: 'fusao'`, 6 quadros), a passagem mais comum do gênero (quase toda
  troca de lugar), ou a câmera leva até lá (atravessa a janela, segue o carro, sobe ao céu e desce em outro canto).
- A batida forte (o susto, a ideia, o tapa): o clarão (`passagem: 'clarao'`) com um tranco de câmera.

## O tempo

- A cara troca na palavra que muda o sentimento (`trocas`), com uma piscada escondendo a troca.
- A reação chega ~0,2 s depois do que a causa; o efeito, o som, o tranco e o clarão no mesmo quadro.
- Andar: ~1,2 m/s; correr: ~3 m/s. Os pés no chão: `andou` em metros.
- O objeto troca de mão no mesmo segundo nas duas pessoas (uma solta, a outra pega).
- A virada da história no meio; a reação grande no fim; o fecho com a marca fora do 3D, num cartão do vídeo.

## A fala

Frases curtas, uma ideia cada. Um narrador quando o pedido conta uma história; vozes de personagens quando eles
conversam (`voz "<frase>" --quem "<papel>" --trecho`). A boca de quem fala mexe nos segundos da frase dele
(`falando`); quem ouve reage com a cara.
