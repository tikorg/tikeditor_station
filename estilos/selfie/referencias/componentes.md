# As peças que mostram o que a fala diz

Abra antes de pôr os cartões e as imagens, nos dois casos (clone e gravação do cliente), e de novo na hora
de olhar a folha. O pedido manda em tudo.

A regra que mais pesa para o dono: **a tela MOSTRA o que a pessoa fala**, com uma peça concreta que reage
na palavra.

- Uma faixa ou pílula com um ícone e uma frase que só repete a fala vale pouco. Use só na abertura, uma vez.
- Cada frase que fala de algo concreto (uma coisa, um lugar, um número, um preço, os passos de um
  processo, uma mensagem) ganha a peça que mostra esse algo.
- **A foto da coisa vale mais que um cartão sobre ela.** O cartão diz só o que a foto não diz (o preço
  dito, o número, o nome).
- O que aparece vem do pedido: o assunto, os fatos, os preços e as fotos são os do cliente.
- Uma peça não entra porque existe na biblioteca. A conversa, a tela de um sistema e o botão do chamado só
  aparecem quando a fala fala deles.

Os campos de cada tela e um exemplo para copiar estão no catálogo (`/work/biblioteca/src/telas/CATALOGO.md`).

## O que a fala diz → o que mostra

| A fala diz | O que mostra | Como reage |
| --- | --- | --- |
| uma coisa, um produto, um lugar, o trabalho feito ("o bolo novo", "a cerveja que chegou", "o escritório novo", "o corte que eu fiz") | a foto ou o vídeo dela em tela cheia: `projeto sobre por --midia <id> --entra corte --sai corte` | o corte chega nela na palavra; a tela `titulo` nomeia em 1 a 3 palavras; o que a fala diz dela (o preço) num `numero` na palavra |
| um número solto (clientes, unidades, vendas) | `numero` (`valor`, `valorEm`, `rotulo`) | conta até o valor e pousa na palavra dele, antes da palavra seguinte |
| uma parte de um todo (uma porcentagem de um grupo, "73% dos pacientes", "9 em cada 10"; um aumento ou uma queda, "40% a menos", é da `numero`) | `anel` (`valor`, `valorEm`, `rotulo`; `total` na fração) | o anel enche contando e pousa na palavra do número |
| um dado que mora num objeto (uma hora ou um tanto de horas, um ano, uma data, um prazo em dias, um peso, uma dose, uma nota), antes da `numero` | `objeto` (`tipo`, `texto`, `dadoEm`) | o objeto entra no assunto e o movimento dele termina na palavra do dado |
| um preço que o cliente deu | `numero` com `prefixo: "R$"` e `casas: 2`, sobre a foto ou ao lado da pessoa; vários preços: `tela_sistema` com uma `linha` por item e o `valor` | pousa na palavra do valor; nunca um preço que o pedido não deu |
| uma conta feita em voz alta ("quatro por dia, a trezentos cada") | `conta` (`linhas`, `resultado`, `resultadoEm`) | cada parcela na palavra, o total conta e pousa |
| os passos de um processo ("primeiro…, depois…, no fim…"), só quando a fala lista passos | `lista` com `marca: "numero"`, ou `chips` com `icone: "numero"`; dentro de uma tela de sistema, o bloco `passos` | cada passo entra na palavra que o nomeia |
| uma lista de coisas ("pistache, frutas vermelhas e chocolate", "três documentos") | `lista` ou `chips` ao lado da pessoa; quando há foto de cada uma, uma imagem em tela cheia para cada | cada item entra na palavra dele |
| uma fonte, uma lei, uma pesquisa | `lista` com `fonte` (`rotulo`, `valor`), ou `numero` com `fonte` | a fonte pousa, cada ponto entra na sua palavra |
| o que outra pessoa disse | `citacao` (`texto`, `nome`, `cargo`) | as palavras dela como estão no documento, com o nome |
| uma pessoa, um cliente ("a Lúcia, que compra toda semana") | a foto dela (do cliente, com o pedido); sem foto, o bloco `pessoa` numa `tela_sistema` | entra na palavra do nome |
| UMA mensagem que chegou, só quando a fala fala de mensagens | `mensagem`, com o `app` que a fala diz | chega na palavra; `espera`, `perdidaEm`, `carimbo` e `carimboEm` só quando a fala conta a demora e a perda |
| algo que acabou de chegar (um pedido, um pagamento, uma avaliação) | `mensagem` com `forma: "notificacao"` (`titulo`, `texto`, `quando`) | cai na palavra; `agoraEm` na palavra "agora" |
| uma troca de mensagens | `conversa`, no celular | a mensagem chega na palavra; antes da resposta, `digitando` |
| a tela de um sistema, de um app, de um site, só quando o assunto é um sistema | `tela_sistema` ("Como montar uma tela de sistema", abaixo) | uma coisa muda a cada ~1 s, na palavra |
| uma ideia sem imagem real (um conceito, um antes e depois) | `cena`: peças desenhadas num palco | cada peça entra na palavra |
| um chamado dito ("clica no link") | `fechamento` com `forma: "sobre"`, `botao` e `acao` | o botão pousa na palavra (`botaoEm`); o texto do botão = a ação dita; `toqueEm` na palavra da ação |
| "comenta EU QUERO" | `comentar` (`rotulo`, `palavra`, `digitarEm`) | a palavra é digitada quando é dita; a seta aponta os comentários |

A biblioteca não tem a peça? `AGENTS.md`, "Uma tela que a biblioteca não tem". Sempre uma peça que mostra,
nunca uma frase solta.

Texto bom × ruim num cartão:

| Ruim | Bom | Por quê |
| --- | --- | --- |
| "Nosso bolo novo chegou e está uma delícia" (a fala inteira) | a foto do bolo + `titulo` "Pistache" | o cartão não repete a fala; a foto mostra |
| `numero` com `rotulo: "número"` | `rotulo: "fatias vendidas no sábado"` | o rótulo diz o que o número é |
| botão "Saiba mais" quando ela diz "me chama no direct" | botão "Chama no direct" | o botão é a ação dita |
| "Qualidade · Sabor · Tradição" em `chips` que ela não disse | os três sabores que ela enumera | só o que a fala dá |

## A foto e o vídeo do assunto

De onde vêm, nesta ordem:

1. **Do cliente**: os anexos do pedido (`entrada/ANEXOS.md`). A foto do produto dele, da loja dele, do
   trabalho dele vale mais que qualquer outra.
2. **Da conta**: a Galeria (`galeria buscar <palavras>`, `galeria pegar <id>`: o que o cliente subiu e as
   peças de antes) e a marca (`conta/marca.json`: o logo, o fundo, o mascote).
3. **Do banco**: `banco buscar "<termos em inglês>" --tipo foto` (ou `video`), `banco pegar <n>`. Abra a
   folha antes de escolher. Termos concretos. Dinheiro nunca em dólar. O banco mostra o genérico (o forno,
   o balcão, a rua, as mãos trabalhando). Nunca passa pelo produto do cliente. Nunca leva a marca de outro.
4. **Desenhada**: quando não há imagem real ou o pedido pede desenho, a tela `cena`.

Como entra: `apoio <arquivo> <nome> --formato reels` corta o arquivo para o formato e imprime as duas
linhas de `projeto` para colar. De um vídeo, corte o trecho que serve (`--de 3 --ate 9`, segundos do
arquivo), pelo menos tão longo quanto ele fica na tela. Mais curto, ele para no último quadro.

- **Onde está o assunto**: `apoio … --x 0.5 --y 0.6` diz o meio da janela (0 a 1, da esquerda e de cima).
  Cada formato corta a foto diferente: o deitado fica só com uma faixa de uma foto em pé.
- **A foto não anda sozinha.** `--aproxima 7` na linha do `projeto sobre por` (uma aproximação lenta) só
  quando chegar perto mostra o detalhe que a fala diz ("olha a crocância"). Nunca para mexer.
- **Um vídeo de apoio toca mudo**: a voz continua. `--inicio <s>`, também na linha do `projeto sobre por`,
  diz de onde ele começa (o `apoio` não tem essas duas: o corte dele é `--de` e `--ate`).
- **O título** vai na tela `titulo` (tinta solta em cima de foto não se lê). Entra com a foto e some antes
  de ela sair.
- **Um título e um dado no máximo** por foto. O resto do quadro é a foto.
- **Uma foto por coisa dita**, parada pelo menos ~1 s depois que entra.
- **Duas coisas na mesma frase**: duas imagens. A segunda entra na palavra dela, com `--entra viagem`.
- **A foto dentro de um quadro**, com a lista de tamanhos e preços embaixo: uma peça de imagem por cima
  (`projeto sobre por --slides <peça>`), não a tela cheia.

## Como montar uma tela de sistema (`tela_sistema`)

Só quando o assunto tem uma tela: um sistema, um app, um site, uma lista que o negócio guarda (os pedidos
do dia, o estoque, os processos), ou um quadro que diz mais que uma foto (a lista de tamanhos e preços que
a fala diz). Sem isso, o vídeo é de fotos e vídeos do assunto.

Cada coisa que a fala cita ganha a sua tela, feita para o assunto do pedido:

1. **O título grande** (`titulo`): as frases em cima, com as palavras da fala, cada parte na palavra dela.
2. **O cartão**: `cabecalho` (o nome daquela tela no app: "Pedidos de hoje") e `pilula` (o nome do negócio
   ou o período).
3. **Os blocos**, um embaixo do outro. O cartão cresce com o que tem dentro.
4. **O aviso** (`aviso`, `avisoEm`): a notificação que cai embaixo do cartão.

| Bloco | O que é | Como reage |
| --- | --- | --- |
| `linha` | uma linha de lista: `rotulo` (hora, nº), `texto`, `detalhe`, e à direita `valor` ou `etiqueta` | `em` = entra; `feitoEm` = fica verde com o `selo` ("Entregue"); `destaqueEm` = um anel |
| `pessoa` | quem é: `nome`, `detalhe` | fixo, no alto |
| `abas` | as abas daquela tela (`itens`) | troca de aba no `em` |
| `campo` | um campo que se escreve: `rotulo`, `valor` | escreve-se a partir do `em` |
| `onda` | uma gravação sendo ouvida: `rotulo`, `feito` | de `em` a `ate` |
| `numero` | um total: `valor`, `prefixo`, `rotulo` | conta de `em` a `ate` |
| `barras` | `valores` e `rotulos` | crescem no `em` |
| `selo` | o desfecho: `texto` | bate no `em` |
| `acao` | um botão: `texto` | aparece no `em` |
| `assinatura` | `nome` | desenha-se de `em` a `ate` |
| `passos` | `itens: [{ texto, em }]` | cada passo na palavra |

A forma, num assunto que não é o seu (os pedidos de um restaurante):

```
projeto cartao por --tela tela_sistema --em 'fala:"o pedido"' --ate 'fim:"na mesa"+0.6' --campos '{"titulo":[{"partes":[{"texto":"Pedido","em":"fala:\"o pedido\""},{"texto":"na cozinha","em":"fala:\"na cozinha\"","cor":"marca"}]}],"cabecalho":"Pedidos de hoje","pilula":"Cantina Bella","blocos":[{"tipo":"linha","rotulo":"#482","texto":"Mesa 7 · Lasanha bolonhesa","detalhe":"2 itens · R$ 96,00","feitoEm":"fala:\"na mesa\"","selo":"Entregue"},{"tipo":"linha","rotulo":"#483","texto":"Mesa 2 · Risoto de funghi","detalhe":"1 item · R$ 62,00"},{"tipo":"linha","rotulo":"#484","texto":"Balcão · 2 tiramisus","detalhe":"Retirada · R$ 44,00"},{"tipo":"linha","rotulo":"#485","texto":"Mesa 5 · Nhoque ao sugo","detalhe":"3 itens · R$ 118,00"}]}'
```

Nunca troque as telas por uma só que troca de cartão no mesmo lugar. Cada coisa ganha a sua tela, com o
título grande; a segunda entra com `--entra viagem` no segundo em que a primeira acaba. Sem a viagem e sem
o título grande, o vídeo vira uma fila de slides.

O que faz uma tela boa (o dono julga por isso):

- **Parece o app de verdade daquele assunto**: o que esse sistema mostraria? A loja online tem o produto,
  o estoque e o preço. Os pedidos de um restaurante têm número, mesa, item e valor. O processo de um
  escritório tem o número, a parte e o prazo. O treino de uma academia tem o exercício, as séries e a
  carga. Nunca um painel genérico com colunas e títulos soltos ("Painel de gestão", "Visão geral") sem os
  dados.
- **Cheia de conteúdo de verdade**: 3 a 5 linhas reais, cada campo preenchido com algo plausível. Nada
  vazio, nunca linha cinza no lugar de texto, nunca "exemplo" no título (`GOSTO.md`, "Só o que é verdade").
- **Cada campo mostra o que o app guarda** (o que foi pedido e quanto custa, o que foi combinado e para
  quando, o que foi anotado). Nunca o estado da própria tela ("Documento: Em edição", "Responsável:
  Fulano"). Nunca uma instrução vaga no lugar do dado ("conforme orientação", "a definir").
- **Enche a tela**: o cabeçalho e 4 linhas, ou um cartão menor e um `aviso` embaixo. Um cartão curto
  sozinho deixa metade da tela vazia. Até 5 blocos altos.
- **Uma tela por coisa.** Duas partes de um sistema nunca se espremem numa tela só.
- **Conversa é no celular**: quando o assunto tem mensagens, elas aparecem na tela `conversa`, com bolhas
  e horas, no app que a fala diz (`app: "whatsapp"` só quando ela diz WhatsApp). Nunca um cartão com
  bolhas dentro. Cada mensagem é um campo como os outros: diz o que a pessoa diria de verdade (o cliente
  pergunta "Ainda tem o de pistache hoje?", a loja responde "Tem sim, a fatia sai R$ 18,00"), nunca só
  "Posso ajudar?". A conversa chega ao desfecho que a tela seguinte mostra.
- **Uma história só**: a mesma pessoa ou a mesma coisa atravessa as telas (o pedido que entra, vira a
  linha "Pronto", sai no recibo), e cada tela continua a anterior. O desfecho é dito com todas as letras
  ("Entregue", "Pago", "Publicado").
- **Muda na palavra**: o título grande diz em 1 a 3 palavras o que a fala diz ali ("Pedido na cozinha",
  "Estoque baixo"). Dentro da tela, uma coisa acontece a cada ~1 s, no segundo em que a fala a cita (a
  linha que vira "Pronto", o campo que se escreve, o total que conta).
- **Tela curta já pousa cheia**: se a fala passa por ela em menos de ~2 s (como "Orçamento," numa lista),
  os blocos vão sem `em` e só a última coisa acontece (a assinatura, o selo). Quem assiste não pode ver
  uma tela pela metade.
- **Legível**: texto de 30 px ou mais, nada cortado pela metade (um texto longo encurta, não vaza).

Campo bom × ruim:

| Ruim | Bom |
| --- | --- |
| cabeçalho "Painel de gestão" | "Pedidos de hoje" |
| linha "Item 1 · Detalhe do item" | "Mesa 7 · Lasanha bolonhesa · R$ 96,00" |
| campo "Documento: Em edição" | campo "Prazo: entrega até sexta, 18h" |
| campo "Observação: conforme orientação" | "Observação: sem lactose, embalar separado" |
| mensagem "Posso ajudar?" | "Tem sim, a fatia sai R$ 18,00. Separo uma?" |
| selo "Concluído" em tudo | "Entregue", "Pago", "Publicado" |

## Levar uma coisa de uma tela para a próxima

Quando algo da tela que sai continua na próxima (o nome do produto que vira o título do preço, o item que
vira a linha do pedido, a foto que vira a miniatura da lista), ele aparece nas duas, com as mesmas
palavras, e a segunda entra com `--entra viagem`. É opcional: só quando a coisa continua de verdade. (O
voo da própria coisa de uma tela para a outra a biblioteca não tem.)

## O movimento conta a história

- O que se mexe é a peça nova: o preço que pousa, o contador que anda, o item que ganha o selo, o corte
  que chega à foto do que a fala nomeia. **Nunca zoom que entra e sai, cartão balançando ou crescendo,
  imagem indo e voltando sem nada novo na tela.** O dono reprovou exatamente isso: "mexe os cards só pra
  dizer que está mexendo".
- A imagem troca só para levar o olho até a próxima coisa, na palavra que leva a história para lá, e para.
  Uma foto fica parada.
- Um trecho mais parado em que cada coisa que entra significa algo é melhor que um cheio de movimento
  vazio. Se o `projeto conferir` avisar de um trecho longo sem tela, a resposta é mais uma peça que mostra
  a fala, não mais zoom.

## Onde as peças ficam

A interface do Reels cobre os ~14% de cima, os ~35% de baixo e ~6% de cada lado. Todo texto, botão e
cartão importante fica fora dessas faixas. O `--lado` já põe o cartão na área livre; quando você mexe em
`x` e `y` à mão, confira no quadro. Nunca o botão do fim colado embaixo.

## Olhe a folha: item por item

O `projeto conferir` mede tempo e lugar. O conteúdo é você que confere, na folha (`frame --peca <id> --folha`):

1. Cada frase que nomeia algo que se pode mostrar tem a sua imagem ou tela. Numa enumeração, item por
   item: nunca uma imagem genérica para três coisas.
2. Nenhuma frase com só a pessoa, um título com as palavras dela ou uma imagem de outra coisa, quando a
   fala conta algo que dá para ver. (O pedido pode pedir um trecho sem imagem: aí fica.)
3. Toda tela com registro tem os campos com dados. Nenhum painel genérico. Nenhuma tela com duas partes.
4. A conversa diz coisas de verdade e chega ao desfecho.
5. O fim: se o pedido ou a fala pede uma ação, o botão diz essa ação. Sem pedido, só a marca ou a frase
   que fecha a ideia. Nunca um chamado por reflexo.
6. O texto que o pedido manda destacar ("bem visível", "em destaque") é o MAIOR texto do quadro dele, e
   está no momento pedido. Sozinho, não dentro de uma frase do mesmo tamanho.
7. Todo texto que se digita fica inteiro pelo menos 1 s antes de sair.
8. O número pousa na palavra dele, antes da palavra seguinte.

Achou um problema que quem assiste vê? Corrija e olhe de novo só aquele bloco (`frame --peca <id> --bloco
c2`). Um detalhe que só você vê pausando (uns pixels, a hora do celular, um cartão uma palavra antes) não
é motivo para remontar.
