# Cenas e ritmo

## Uma ideia, um objeto, uma cena

- Cada ideia da fala vira UM objeto que a mostra, tirado do que a fala diz: "chegou a cerveja da casa" =
  a caixa que cai e a etiqueta do lote; "a lei vale a partir de março" = o calendário virando até MAR e o
  carimbo "EM VIGOR"; "a massa descansa a noite inteira" = o relógio girando das 18h às 6h; "o app mostra
  os pedidos da cozinha" = o painel com uma linha em cada palavra. Nunca um texto na tela dizendo a frase:
  a voz já diz.
- Uma cena dura de 2 a 6 s (o `projeto conferir` avisa acima de 7 s). Uma frase longa com duas ideias = duas
  cenas.
- 3 a 5 peças por cena (2 só numa cena de menos de 2,5 s; 1, enorme, na cena de uma ideia só do `SKILL.md`). Uma peça principal (a maior, no meio) e as
  outras em volta, entrando depois, cada uma na sua palavra. As caixas, juntas, ocupam o palco de perto de
  y 150 até perto de y 850: `SKILL.md`, "Cena cheia", tem as escalas e dois exemplos medidos.
- A cena começa ~0,1 s antes da palavra da primeira peça: `--em 'fala:"primeiro"-0.12'`. Palco vazio por mais
  de 0,35 s no começo de uma cena = AVISO.
- A primeira cena é a capa: ela começa no `inicio` e leva `capa: true`. Aí a primeira peça dela já está
  assentada no quadro 0, seja qual for a palavra. Faça dela a peça principal do gancho.
- Duas cenas nunca com a mesma montagem (as mesmas peças nos mesmos lugares = AVISO "repete a montagem",
  mesmo com outra cena entre elas): ideias parecidas ganham objetos diferentes.
- Nunca 3 s sem nada novo dentro de uma cena (AVISO "sem nada novo"): uma peça, uma linha do painel, uma
  página do calendário, uma mensagem, um carimbo, cada um numa palavra.

## Escuro e claro

O tom segue a fala: o clima de cada parte e o contraste entre elas. Nenhuma peça e nenhum tipo de ideia
tem tom fixo (um painel vai bem no escuro, um número grande vai bem no claro).

- O fundo de cada tom é o do jeito de desenhar do vídeo (`SKILL.md`, "O jeito de desenhar"): os de baixo são
  os do `estudio`; no `recorte`, o céu de noite com lua e a cartolina com sol; no `traco`, o papel escuro e
  o claro; no `chapado`, a cor da marca escurecida e clareada; no `neon`, a parede à noite nos dois.
- **Escuro** (o palco à noite, um cone de luz quente, poeira na luz): a noite e a madrugada, o que está
  escondido ou ainda não se vê, o suspense, o que pesa, o fogo e o calor, o "antes" de uma virada.
- **Claro** (papel com uma grade suave): o dia, o que fica à vista, a explicação calma, o passo a passo,
  o "depois" de uma virada.
- Um contraste da fala (antes e depois, noite e dia, o de fora e o de dentro) vira a troca de tom, um
  corte seco. Uma fala sem contraste pode ficar quase toda num tom, com o outro marcando a troca de parte.
- O vermelho é alerta: uma cena clara com 2 ou mais peças vermelhas (etiqueta, carimbo, chip vermelho) =
  AVISO. Se ali a fala é um alerta, a cena vai para o escuro; se não é, as peças ganham outra cor (`marca`,
  `verde`).
- Alterne pela ideia, não por regra fixa. Três cenas seguidas no mesmo tom só quando são a mesma parte
  da fala. Um caminho do café, por exemplo: a torrefação de madrugada no escuro, a colheita e a secagem ao
  sol no claro, a torra (o fogo) no escuro, a embalagem e a conversa no claro.

## As passagens (automáticas)

| entre | o que acontece | por quê |
| --- | --- | --- |
| mesmo tom | as peças saem enquanto a próxima cena funde por cima (0,2 s) | o palco nunca fica vazio |
| escuro ↔ claro | as peças saem e o palco corta seco | um palco claro meio transparente sobre um escuro mostra as peças escuras através dele (o "fantasma") |
| `mergulho: {x, y}` | a câmera voa para dentro do ponto (uma etiqueta, um número) e a cena seguinte abre dele | a ideia seguinte está "dentro" da peça; só para o MESMO tom (AVISO se não for) |

## O palco e as margens

- O palco é o quadrado de 1000 × 1000 entre a legenda (em cima) e a marca (embaixo). Reels, Feed e
  YouTube mostram o mesmo quadrado: no YouTube ele fica no meio da tela, com o palco escuro ou o papel
  dos dois lados. Monte as cenas olhando o Reels; confira o Feed e o YouTube na folha final.
- Caixa de cada peça entre ~40 e ~960 na vertical: a peça flutua e, com `foco`, a câmera aproxima; a
  peça na borda chegaria no alto ou no pé do quadro (ERRO do `projeto conferir`). O que voa para fora (moedas, a
  queda da etiqueta) some suave antes da legenda e da marca.
- No Reels, na metade de baixo, texto até x 925 (os botões do Instagram).
- O chão de uma cena escura fica em y 860 (`chao` muda): é onde a poça de luz está; um objeto "em pé"
  (fachada, funil, caixa) tem a base perto dele.

## A legenda e a marca (só quando o pedido pede)

- A legenda, quando pedida, vai no alto: as palavras já ditas em cinza, a que está sendo dita forte
  (`estilo: "acompanha"`), as do assunto na cor da marca. Até 7 palavras por vez.
- O @ ou o nome da conta só no momento em que o pedido manda (tela `perfil`), nunca o vídeo todo. O
  aviso "valores ilustrativos" enquanto há número inventado na tela (`referencias/numeros.md`).

## O fim

- O vídeo segura 1,4 s depois da última palavra (com narração: `projeto trecho por --vazio 1.4` no fim, antes de pôr a última cena):
  a última cena continua viva (as peças flutuam, a
  medalha brilha). Um chamado falado ("link na bio") vira a peça `chamado`, cada linha na sua palavra;
  sem chamado na fala e sem pedido, a última cena é a última ideia.
