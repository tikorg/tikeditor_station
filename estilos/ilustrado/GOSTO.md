# Gosto: Ilustrado

O vídeo é julgado por estas regras. Cada uma se confere num quadro, na folha ou na saída do `projeto conferir`. Muitas a biblioteca já cumpre sozinha (marcadas "automático"): não as desfaça.

## A fala manda

- A gravação toca inteira: nenhuma palavra cortada, trocada ou acrescentada. Cortes só quando o
  cliente pede, com a ferramenta `cortar` (`AGENTS.md`, "Cortar uma gravação"). O vídeo segura 1,4 s depois
  da última palavra: com narração, um trecho vazio de 1,4 s no fim.
- Toda peça entra na palavra que a diz. O `em` de cada peça é `fala:"…"`, nunca um segundo digitado. Nada entra "no relógio".
- Peças da mesma palavra entram escalonadas, 4 quadros uma da outra (`fala:"três"+0.13`), nunca todas
  juntas; no máximo 3 coisas começando a se mexer ao mesmo tempo.
- Legenda só quando o pedido pede com palavras. Quando pede: todas as frases, palavra por palavra, 2 a 4
  `destaques` por frase (nunca a frase inteira), número falado em algarismo, o nome da marca como na conta.

## Um jeito de desenhar só

- O vídeo inteiro é desenhado num jeito (`jeito`, o mesmo em todas as cenas; ERRO do `projeto conferir` se
  não for): `recorte`, `traco`, `neon`, `chapado` ou `estudio`. O jeito combina com o assunto e com a
  marca; a escolha por costume, igual à do vídeo anterior sem motivo, é erro de gosto.
- O material é o do jeito, em tudo (automático nas peças): no `recorte`, papel sem brilho, borda branca e
  sombra curta; no `traco`, contorno de tinta e cor chapada; no `neon`, peça escura e tubo aceso; no
  `chapado`, bloco de cor e sombra reta; no `estudio`, uma luz só, de cima e da esquerda (a face de cima
  de um sólido é a mais clara, a da direita a mais escura, a sombra cai para baixo e para a direita).
- O fundo é o do jeito, para a noite e para o dia (automático). Nunca um fundo liso preto ou branco posto
  por cima dele.
- Objeto "em pé" (fachada, funil, caixa, celular) tem a base perto do chão da cena e a sombra embaixo.

## Movimento

- Toda entrada desacelera no fim (chega rápido e assenta); toda saída acelera e é mais curta que a
  entrada (automático).
- Antecipação: a cena começa ~0,1 s antes da primeira palavra; o número rola antes de pousar; o carimbo
  vem de cima; a lanterna procura antes da luz abrir.
- Continuação: o que bate assenta com um tranco pequeno (carimbo, caixa, número), a etiqueta balança e
  fica num pêndulo, a medalha gira e assenta. Nunca um tranco maior que ~12% do tamanho.
- Nada para e nada anda junto: depois de entrar, cada peça flutua no seu ritmo; o palco vive (a luz
  balança, a poeira sobe). A câmera só anda quando a cena tem `foco` ou `mergulho`, em velocidade constante.
- Uma peça viaja no máximo ~1/3 do palco em linha reta; mais longe, em arco (`mensagem` voa em arco).
- Nunca mais de 3 s sem nada novo numa cena (AVISO do `projeto conferir`). Não há meta de % parado; um
  trecho longo sem nada novo o `projeto conferir` avisa.

## Composição

- Uma ideia por cena, uma peça principal (a maior, no meio) e 1 a 4 em volta. Nenhuma peça cobre outra
  sem querer (AVISO "se cobrem"); só as de cima (carimbo, moedas, seta, medalha, etiqueta, lanterna)
  ficam por cima de propósito.
- O carimbo fica na metade de baixo da peça (sobre o texto cinza, a nota, a borda de baixo), nunca no
  título: em cima de um título o filme desce o carimbo e o `projeto conferir` avisa o y certo.
- Cada cena com a sua montagem: duas cenas com as mesmas peças nos mesmos lugares são a mesma cena duas
  vezes (AVISO "repete a montagem"), mesmo com outra cena entre elas. Partes que se repetem na fala
  ("passo 1, passo 2", "primeiro, depois, por último") mudam o objeto principal (o calendário, o
  painel, a caixa, a conversa) ou o lado em que ele fica.
- A capa é o quadro 0: com `capa: true` a primeira peça da primeira cena já está nele, assentada. Faça
  dela a peça principal do gancho, grande e no meio, nunca um chip ou um texto pequeno.
- Nada encosta na legenda nem na marca, em nenhum formato: a caixa de cada peça entre ~40 e ~960 na
  vertical (ERRO do `projeto conferir`).
- No Reels, texto fora da coluna dos botões do Instagram (x até 925 na metade de baixo).
- Texto na tela curto: um rótulo, um nome, uma mensagem de conversa. A frase inteira é da voz (e da legenda, quando pedida).
- Todo texto que se lê tem no mínimo 28 unidades na tela (≈ 27 px no Reels): a biblioteca já desenha
  assim na escala 1 (chip 30, mensagem do celular 34, rótulos 28). Uma escala menor encolhe o texto
  (AVISO "o menor texto dela fica com…"): menos peças na cena, nunca peças menores.
- O texto cabe na peça: a palavra do calendário e o título da folha diminuem para caber, e o que nem
  assim cabe sai cortado com "…" (AVISO "não cabe"). Encurte o texto; nunca deixe o AVISO.
- Um celular mostra uma conversa: 3 a 5 mensagens, cada uma na sua palavra (AVISO com menos). Uma
  mensagem só é a peça `mensagem`.
- A pessoa não aparece sem o pedido pedir. Quando aparece, é no gancho ou no fechamento, sem cena por
  cima; nunca em todas as cenas.
- O texto de uma peça vale para a cena inteira: nenhum status conta o fim antes de a fala chegar lá.

## Números e marca

- Número inventado na tela = o aviso "valores ilustrativos" enquanto ele aparece (`referencias/numeros.md`;
  `doCliente` só para o número que o cliente disse ou mandou). Dinheiro em R$, nunca dólar. Nenhuma estatística que pareça
  pesquisa sem a fonte do cliente ou de uma `pesquisa` (a que veio de uma é `doCliente`: não é ilustrativa).
- A cor da marca é a primeira cor da marca da conta (destaques, números grandes, o objeto principal). O resto
  é do estilo: o vermelho é alerta, o verde é feito, o dourado é dinheiro.
- O @ só quando o pedido ou o `CONTEXTO.md` deu, escrito como veio. Nunca invente um @ a partir do nome
  nem tire de uma imagem: um @ errado manda o cliente para outra pessoa. Sem ele, o nome da conta.
- O nome, o produto ou a tela de outra empresa só entram quando o pedido é sobre eles (a cerveja que a
  barbearia revende, o app que a pessoa explica): o nome escrito numa peça, o logo só se veio no
  pedido. O celular é sempre um mensageiro neutro (sem as cores, o logo ou o fundo de um app de
  verdade); o painel é uma tela desenhada, nunca o print de um sistema.

## Passagens

- Escuro ↔ claro: corte seco (automático). Mesmo tom: fusão curta com as peças saindo (automático).
  `mergulho` só para uma cena do mesmo tom.
- Alterne o tom pela ideia; três cenas seguidas no mesmo tom só dentro da mesma parte da fala.
- O tom segue a fala: o escuro para a noite, o que está escondido, o suspense, o que pesa; o claro para
  o dia, o que fica à vista, a explicação calma; um contraste da fala (antes e depois, noite e dia, o de
  fora e o de dentro) vira a troca de tom. Nenhum tom é de antemão "o problema" ou "a solução", e
  qualquer peça vai bem nos dois (um painel no escuro, um número no claro).
- O vermelho é alerta: uma cena clara com 2 ou mais peças vermelhas (etiqueta, carimbo, chip vermelho)
  grita no papel (AVISO): se a fala ali é um alerta, a cena vai para o escuro; se não é, as peças ganham
  outra cor.

## Som

- Cada peça toca o seu som na palavra em que age (automático): pop, bolha, carimbo, moeda, página, neon.
  Dois sons a menos de 60 ms: fica o primeiro (automático).
- Música, quando houver, 12 dB abaixo da voz, o mesmo clima do começo ao fim, some no
  último segundo.
