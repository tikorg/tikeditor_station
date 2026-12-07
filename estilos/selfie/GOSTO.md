# Gosto para vídeos

Regras de gosto que valem para todo vídeo deste estilo, com o porquê. Elas vieram de quem assiste
vídeo no Instagram pausando, quadro a quadro. Valem mais que qualquer padrão seu. O pedido
do cliente vale mais que elas.

## Corte seco

A pessoa fica em tela cheia. Quando a fala nomeia o que se pode mostrar (o produto, o lugar, o trabalho
feito, a tela do sistema quando o assunto é um sistema), corte seco para o filme em tela cheia, com a voz
continuando por baixo. No fechamento, corte seco de volta para a pessoa.

- Nunca a pessoa encolhida num cartão em cima do filme (a versão "mista" foi reprovada).
- Entre duas telas cheias não há fade: uma viaja para a outra (`--entra viagem`) na palavra que leva a
  história para lá. Quando algo da tela que sai continua na próxima, ele aparece nas duas (o tênis da
  foto é a miniatura do carrinho, o item da lista é a linha do pedido).
- A foto da coisa vale mais que um cartão sobre ela: falou da cerveja que chegou, a foto da cerveja; o
  cartão diz o que só ele diz (o preço dito, o número, o nome).

## Cartões sólidos sobre a pessoa

- Brancos, borda fina, sombra suave, na parte de baixo da área segura (acima dos ~35% de baixo, que a
  interface do Reels cobre). Têm de ler por cima de camisa e mão.
- Nunca cobrem o rosto. Mão e antebraço podem ser cobertos.
- Um de cada vez. Cada um entra na palavra que o nomeia, com mola, e sai antes do próximo precisar do
  lugar.
- Uma coisa que muda se conta com UM cartão que muda de estado (o preço antigo riscado e o novo que
  pousa, o contador que sobe até o número dito, o item que ganha o selo), não com três cartões diferentes.

## Som é obrigatório

- Cada cartão que pousa, cada corte para uma imagem, cada número que pousa, cada toque tem o seu som
  (os sons da biblioteca entram junto com cada cartão). Vídeo sem efeito sonoro parece inacabado.
- Um som por coisa que acontece, não um por quadro. Nada de som enquanto um texto corre na tela.
  Descanso também é parte da trilha. Uns 30 a 40 eventos por minuto num vídeo cheio.
- Música só se o pedido trouxer uma (ou o estilo tiver a dele). O som só sai embutido no vídeo: nunca um arquivo de som solto.

## Conversa de chat dentro de um iPhone grande

- Quando o assunto tem uma conversa (mensagens que alguém manda e recebe, no app que a fala diz), ela
  vai dentro do celular da tela `conversa`, com ~860 px de largura: o aparelho fica mais alto que o quadro e
  a base sai da tela. Nunca encolha o celular até caber inteiro; nunca a conversa num cartão pequeno.
- Isso vale só para conversa: a tela de um sistema (a lista, o painel, o cadastro) fica como cartão no
  plano, e a foto ou o vídeo do assunto, no quadro inteiro.

## Tempo para ler

- Cada estação (a foto, a tela) fica parada pelo menos ~1 s depois que entra. Abrir uma coisa e sair
  dela na mesma frase não pode. Se a fala não dá tempo, quebre a frase em duas e ponha uma pausa; não acelere
  a tela.
- O contexto (a jornada antes do ponto principal) pode ser rápido, numa estação só.
- Contador termina no número antes da próxima palavra começar.
- Texto na tela: ≥ 32 px no quadro de 1080 de largura. Tela cortada pela borda pode; letra miúda não.

## Personagem falando = burburinho

Quando alguém fala dentro de uma cena (uma pessoa numa chamada, um cliente no balcão), o som é um burburinho rápido e
ininteligível, baixo, por baixo da narração (`babble <uma fala do projeto> midias/burburinho.mp3` faz
um; ele entra com `projeto midia por` e toca só na janela da cena: `projeto musica por --midia <id> --em <t>
--ate <t>`). Nunca uma voz de verdade dizendo a frase:
ela compete com a narração. E uma cena em que alguém fala nunca fica muda.

## A fala nunca é cortada

- Vídeo gravado pelo cliente: toda palavra dita fica no vídeo, até a última. Acelerar pode; cortar
  palavra não. Se o vídeo precisar ficar mais curto, diga isso ao cliente na resposta em vez de cortar.
- A exceção é o cliente pedir os cortes: sai o que ele errou e refez, e os silêncios longos, com a
  ferramenta `cortar` (`AGENTS.md`, "Cortar uma gravação"). Fica toda palavra da tentativa que valeu.
- O vídeo acaba com a pessoa ainda se mexendo. O respiro depois da última palavra é a própria gravação
  (o que sobrou dela, até uns 0,6 s). Se a gravação acaba junto com a última palavra, o vídeo acaba ali.
- Nunca pare a imagem para esticar o fim: nem o último quadro congelado, nem uma foto dele.
  Parado fica feio. Só quando o pedido pede.
- O cartão final entra cedo o bastante para ser lido antes do fim. O vídeo não cresce para caber nele.
- Com a voz do clone, o respiro do fim (até uns 0,6 s) fica em algo que ainda se mexe: o cartão final
  animando, a tela andando. Nunca o rosto parado.
- Antes de entregar, confira o rabo do áudio: a última frase termina inteira.

## Dinheiro na tela

Quando o assunto fala de dinheiro, mostre R$ na tela (o preço dito, o total, a conta de exemplo marcada
"Exemplo"). Nunca nota de dólar ou de euro. Nunca número inventado apresentado como estatística.

## A identidade do cliente

- Quando ele manda uma referência (um vídeo ou uma arte dele) para seguir, ela vale mais que o visual
  da casa: as fontes, as cores e o jeito dos cartões dela (`AGENTS.md`, "Quando o cliente manda uma
  arte para copiar"). A fonte sai de `fontes comparar` e entra com `fontes usar`, nunca no olho.
- Nunca letter-spacing negativo em legenda, rótulo ou qualquer texto abaixo de 40 px, nem uma fonte
  espremida para parecer condensada: as palavras colam. Para estreitar, uma família condensada.
- Título em caixa alta com acento: line-height que deixe o acento longe da linha de cima.

## Só o que é verdade

- Números, nomes, preços e promessas do cliente (o preço dele, quantas pessoas ele atende, um resultado
  que ele promete) vêm do pedido, dos anexos ou da marca da conta. Se faltar, use um exemplo claramente
  fictício, nunca um dado inventado como fato sobre ele.
- Pessoas fictícias têm nome plausível (Ana Souza), nunca o nome de uma pessoa real.
- Fictício não quer dizer anunciado nem vazio: quando há uma tela ou um cartão com dados, ele tem
  conteúdo de verdade (nomes, itens, datas, valores plausíveis) e parece a coisa de verdade daquele
  assunto. O registro inventado tem o que aquela tela guardaria de verdade, plausível para o assunto do
  vídeo: o que foi pedido, quanto e quanto custa; o que foi combinado e para quando; o que foi anotado e
  o que foi decidido. Nunca o nome do documento ou da ação no lugar do conteúdo ("Registro concluído"),
  nem uma instrução vaga no lugar do dado ("conforme o combinado", "conforme orientação", "a definir"):
  cada campo tem o seu dado inventado, plausível, escrito por inteiro (a quantidade, a frequência, o
  prazo, o valor). O único aviso é uma etiqueta pequena "Exemplo" no cabeçalho do cartão de dinheiro (o
  total, o faturamento, o recibo) cujo valor não é do cliente: uma por cartão, nunca em cada linha. As
  outras telas (a conversa, a lista, o cadastro, o pedido) são de uma pessoa inventada e não levam aviso
  nenhum; cada "Exemplo" a mais faz a tela parecer demonstração. Nunca um cabeçalho "Demonstração
  ilustrativa" / "Tela ilustrativa", nunca "Cliente de exemplo" ou "Itens de exemplo" no lugar de um
  nome: o dono reprovou ("nunca vi cards tão mal feitos").
- A foto que aparece como o produto, a loja ou o trabalho do cliente é dele (os anexos, a Galeria). Uma
  imagem de banco mostra o que é genérico (um copo gelado, uma cozinha, uma rua), nunca passa pelo
  produto dele nem leva a marca de outro.
- A marca na tela é só a da conta (`/work/conta`): o logo dela, ou o monograma do nome.

## Os primeiros 3 segundos

Em 3 s quem assiste decide se fica, e muita gente assiste sem som. O título carrega a frase falada em
menos palavras; a imagem já mostra o assunto (ou o resultado) enquanto a voz fala. Logo depois, a
resposta ao que a abertura prometeu, nunca um desvio.

## Movimento

O que se mexe conta a história: o preço que pousa na palavra, o contador que anda até o número dito, a
linha que ganha o selo, a câmera que chega à foto do que a fala nomeia. Nunca zoom que entra e sai (numa
foto, nada de aproximar sozinho: chegar perto só quando mostra o detalhe que a fala diz), cartão
balançando ou câmera indo e voltando sem nada novo na tela (o dono reprovou: "mexe os cards só pra dizer
que está mexendo"). Não há meta de % parado (o dono tirou
em 2026-11-03: ela premiava esse movimento à toa). Quando o `projeto conferir` avisa um trecho longo
sem nada novo, a resposta é mais uma peça que mostra a fala (uma tela do catálogo), nunca mais
zoom.
