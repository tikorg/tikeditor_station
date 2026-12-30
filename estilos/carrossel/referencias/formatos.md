# Carrossel: os formatos

Um carrossel pode ter muitos visuais. **Nenhum é o padrão.** O de costume (`referencias/formato.md`) é só
um deles.

Quem escolhe, nesta ordem:

1. **O cliente, no cartão.** O `PEDIDO.md` traz "O estilo que o cliente escolheu": é esse, e a receita dele
   está aqui embaixo com o nome que o `PEDIDO.md` diz. Sem essa seção, siga a lista.
2. **O pedido.** Ele pode dar o nome ("estilo tweet", "tipo revista") ou descrever o visual ("só texto",
   "foto grande com o título em cima", "duas fotos comparando").
3. **A arte do cliente**, quando ele manda uma para copiar, seguir ou continuar (`AGENTS.md`).
4. **O gosto da conta.** O que a `conta/MEMORIA.md` diz que ele gostou ou não quer.
5. **Você.** Escolha o formato que serve ao assunto e ao negócio, e varie de um pedido para outro: o
   mesmo assunto pode sair em formatos diferentes. Quando a `MEMORIA.md` ou os pedidos de antes no
   `CONTEXTO.md` mostram o que a conta já recebeu, prefira um formato que ela ainda não viu, desde que sirva
   ao assunto.

Um carrossel tem UM formato do primeiro ao último slide. Escreva no `HISTORICO.md` qual foi e por quê.

| Formato | Serve quando | Fotos |
| --- | --- | --- |
| De costume | o assunto se explica com um visual por slide: lista, passos, números, conversa, comparação | só as que o assunto pede |
| Tweet | opinião, dica ou história contada em texto, como um post do X | 0 a 1 por slide |
| Cinematográfico | o assunto tem foto forte: o produto, o lugar, alguém trabalhando | 1 por slide, de ponta a ponta |
| Revista | uma "matéria": como é feito, bastidor, novidade, receita | 1 por slide, no alto |
| Tipográfico | uma ideia forte, um número, um alerta, um prazo; ou quando não há foto boa | nenhuma |
| Dual | comparar duas coisas: isto × aquilo, dois tipos, dois jeitos | 2 por slide |
| One Shot | um fato só, numa imagem só (a explicação vai na legenda do post) | 2, lado a lado |
| Pessoa e palavra | chamada forte: campanha, anúncio, marca pessoal, curso, academia, evento | 1 pessoa recortada por slide |
| Duas letras | uma ideia, uma opinião, uma frase que marca | nenhuma |
| Bilhete | o que levar, um lembrete, uma lista para guardar | nenhuma |
| WhatsApp | a pergunta que o cliente faz e a resposta | nenhuma |
| Faixa | um produto, um app ou um serviço com várias partes; também sai em vídeo | as que o desenho pede |
| Resumo | o ano, o mês ou a semana em números; retrospectiva, conquistas, um marco; também sai em vídeo | as do cliente, quando há |
| Com desenho | figuras desenhadas: papel recortado, caneta, neon, cartaz ou luz de estúdio | nenhuma |

## As fotos

Primeiro os anexos. Depois a Galeria (`galeria buscar`, `galeria pegar <id>`). Depois o banco:
`banco buscar "<termos em inglês>" --tipo foto` desenha uma folha, e `banco pegar <n>` traz a foto
escolhida. Planeje antes: busque as fotos de todos os slides numa vez só, separadas por `|`. Só quando nada
serve, `imagem gerar`, que custa e demora. Toda foto entra com `projeto midia por <arquivo>`.

- A foto mostra o que o slide diz. Um slide sobre o corte degradê mostra um corte degradê, não uma tesoura
  qualquer.
- Nunca uma foto com o nome ou a logo de outra empresa à vista, nem com dinheiro estrangeiro, nem com
  texto em outra língua que se leia (uma tela em inglês, um calendário escrito "January").
- Uma foto em pé (retrato) vai numa caixa em pé. Uma deitada vai numa caixa deitada. Se o `conferir`
  disser que a foto mostra pouco dela, troque a foto ou o foco (`--foco x,y`).

## Tweet

Parece um post do X, em todos os slides.

- **Fundo branco**, a letra quase preta (`#0f1419`) e o @ cinza (`#536471`). Todos os textos na fonte
  Inter: é a cara do aplicativo, não a da marca.
- **O cabeçalho**, igual em todo slide, no alto:

```
projeto elemento por --peca <id> --slide <sl> --marca logo --x 8 --y 7.6 --largura 10.2 --altura 8.15
projeto elemento por --peca <id> --slide <sl> --texto "<nome da conta>" --x 20.4 --y 8.3 --largura 62 --tamanho 36 --peso 800 --cor "#0f1419" --fonte Inter --espacamento 0
projeto elemento por --peca <id> --slide <sl> --forma elipse --x <X> --y 8.75 --largura 3.15 --altura 2.52 --fundo "#1d9bf0"
projeto elemento por --peca <id> --slide <sl> --icone check --x <X + 0.62> --y 9.25 --largura 1.9 --cor "#ffffff" --traco 3.4
projeto elemento por --peca <id> --slide <sl> --texto "@<arroba>" --x 20.4 --y 11.9 --largura 62 --tamanho 30 --peso 500 --cor "#536471" --fonte Inter --espacamento 0
```

  - A logo da conta fica no lugar da foto do perfil. A conta sem logo ganha o disco com as iniciais.
  - O selo azul vai logo depois do nome, com 1% de folga. A ferramenta não diz a largura do nome, então
    estime: `X = 20.4 + 1.8 × (letras do nome)`. Olhe o quadro e acerte com `projeto mudar` (o selo e o
    check, os dois). Ele não pode encostar no nome nem ficar longe dele.
  - O @ é o Instagram da conta, quando o `CONTEXTO.md` diz qual é. Sem ele, um @ simples com o nome da
    conta, em minúsculas e sem espaço.
  - Faça o cabeçalho no primeiro slide e repita nos outros com `--slide sl2,sl3,…`.
- **O texto.** Um título em negrito (Inter 800, 60 a 66 px, entrelinha 1.14), logo abaixo do cabeçalho
  (`--y 19.5`). Depois, 1 ou 2 parágrafos curtos em texto corrido (Inter 400, 40 a 44 px, entrelinha
  1.34), empilhados com `--abaixo-de` e `--folga 3`.
- **A foto**, quando entra: embaixo do texto, com canto redondo (`--raio 30`), 84% de largura, até o y
  91. Nem todo slide precisa de foto: um slide só de texto também é tweet, mas aí o texto cresce (título 76 a
  84 px, parágrafo 48 a 52 px) e o bloco inteiro (título e parágrafos) desce para o meio do slide, entre o
  cabeçalho e o y 90. Metade do slide vazia embaixo de um texto pequeno não é tweet: é slide inacabado.
- **Sem pontinhos e sem rodapé**: um tweet não tem.

## Cinematográfico

Foto de ponta a ponta, escura embaixo, título grande em caixa alta.

```
projeto slide por --peca <id> --fundo <foto> --foco 60,40
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 0 --y 34 --largura 100 --altura 66 --fundo '{"tipo":"linear","angulo":180,"paradas":[{"cor":"#00000000","em":0},{"cor":"#000000f2","em":72}]}'
projeto elemento por --peca <id> --slide <sl> --texto "<título>" --x 7 --y 63.5 --largura 86 --tamanho 132 --peso 400 --cor "#ffffff" --fonte "Bebas Neue" --entrelinha 0.93 --espacamento 0.01 --caixa-alta
projeto elemento por --peca <id> --slide <sl> --texto "<uma frase>" --x 7 --abaixo-de <título> --folga 2 --largura 86 --tamanho 36 --peso 500 --cor "#e7e5e4" --fonte Inter --espacamento 0
```

- O degradê vai ANTES do título (atrás dele). O título fica na metade de baixo, nunca no rosto de quem
  está na foto: escolha o `--foco` para a pessoa ou o produto ficar no alto.
- Título de 2 linhas, no máximo 3. Uma frase só embaixo.
- Um fio curto da cor da marca acima do título (`--forma retangulo --x 7 --y 60.6 --largura 11 --altura 0.5`)
  ou, num slide de passo, o número do passo grande na cor da marca no lugar dele ("01", Bebas Neue, 120 px).
- Rodapé pequeno em branco a 70% (`#ffffffb3`): o @ à esquerda e "Arraste →" à direita (`--fonte Manrope`,
  por causa da seta), no y 93.2. No último, a marca no lugar deles (`--marca nome` na cor da marca, Bebas
  Neue, caixa alta).
- A fonte do título pode ser a da marca, se ela for condensada e pesada. Sem marca assim, Bebas Neue, Anton
  ou Oswald.

## Revista

Foto no alto, título de capa embaixo, como a página de uma revista.

```
projeto elemento por --peca <id> --slide <sl> --midia <foto> --x 0 --y 0 --largura 100 --altura 47 --encaixe cobrir --foco 50,45
projeto elemento por --peca <id> --slide <sl> --texto "<chapéu>" --x 8 --y 50.6 --largura 84 --tamanho 24 --peso 700 --cor marca --fonte Inter --caixa-alta --espacamento 0.16
projeto elemento por --peca <id> --slide <sl> --texto "<título>" --x 8 --abaixo-de <chapéu> --folga 1.5 --largura 84 --tamanho 100 --peso 800 --cor "#1c1917" --fonte "Playfair Display" --entrelinha 1.02 --caixa-alta --espacamento 0
projeto elemento por --peca <id> --slide <sl> --texto "<subtítulo>" --x 8 --abaixo-de <título> --folga 2.5 --largura 84 --tamanho 34 --peso 400 --cor "#44403c" --fonte Inter --entrelinha 1.36 --espacamento 0
```

- **O chapéu** é a linha pequena em cima do título: a seção da matéria ("O segredo", "Bastidor") ou, na
  capa, o nome da marca e a "edição".
- O fundo do slide é claro (papel, `#fbf6ee`) ou escuro (`#1c1917`, com o título claro). O último pode
  fechar no escuro.
- Título de 2 linhas, no máximo 3. Subtítulo de 1 ou 2 linhas.
- **Rodapé**: um fio fino na cor do título (`--forma retangulo --x 8 --y 90.9 --largura 84 --altura 0.16`),
  o @ à esquerda e o número do slide à direita ("1 / 6"), Inter 700, 24 px, no y 92.4.
- A fonte do título pode ser a da marca, quando ela tem serifa. Sem marca assim, Playfair Display, DM Serif
  Display ou Abril Fatface.

## Tipográfico

Só letra. O título é o desenho.

```
projeto slide por --peca <id> --fundo "<cor sólida>"
projeto elemento por --peca <id> --slide <sl> --partes '[{"texto":"Seu contrato tem "},{"texto":"prazo","cor":"<cor de destaque>"},{"texto":" pra reclamar."}]' --x 8 --y 14 --largura 84 --tamanho 150 --peso 400 --cor "<cor do texto>" --fonte Anton --entrelinha 1.0 --caixa-alta --espacamento 0.005
projeto elemento por --peca <id> --slide <sl> --texto "<uma frase>" --x 8 --abaixo-de <título> --folga 6 --largura 80 --tamanho 38 --peso 400 --cor "<cor suave>" --fonte Inter --entrelinha 1.34 --espacamento 0
```

- O fundo é uma cor sólida: a da marca, o preto (`#111111`) ou a segunda cor da marca. Cada slide pode
  trocar de cor, mas o texto tem de ler bem sobre cada uma.
- O título enche a largura: 3 a 5 linhas curtas, em caixa alta, numa fonte condensada e pesada (a da marca,
  se for assim; senão Anton, Bebas Neue ou League Gothic). Uma palavra em destaque na outra cor.
- Um número sozinho pode ser o título inteiro ("3 anos", 300 px ou mais), com a frase que explica embaixo.
- Rodapé: o @ à esquerda e "Arraste →" à direita, pequenos, numa cor suave. No último, a marca
  (`--marca nome`).
- Nada de ícone, foto ou cartão. O ar em volta do título faz parte do formato.

## Dual

Duas fotos empilhadas, uma linha da cor da marca no meio. Bom para comparar.

```
projeto elemento por --peca <id> --slide <sl> --midia <foto A> --x 0 --y 0 --largura 100 --altura 49.6 --encaixe cobrir --foco 50,50
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 0 --y 20 --largura 100 --altura 29.6 --fundo '{"tipo":"linear","angulo":180,"paradas":[{"cor":"#00000000","em":0},{"cor":"#000000e6","em":90}]}'
projeto elemento por --peca <id> --slide <sl> --texto "<título A>" --x 7 --y 32.2 --largura 86 --tamanho 124 --peso 400 --cor "#ffffff" --fonte "Bebas Neue" --entrelinha 0.93 --caixa-alta
projeto elemento por --peca <id> --slide <sl> --texto "<frase A>" --x 7 --y 42 --largura 86 --tamanho 32 --peso 500 --cor "#e7e5e4" --fonte Inter --espacamento 0
(a metade de baixo: a foto B em --y 50.4 --altura 49.6, o degradê em --y 70 --altura 30, o título em --y 79, a frase em --y 88.8)
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 0 --y 49.6 --largura 100 --altura 0.8 --fundo marca
```

- Cada metade diz UMA coisa: um título de uma linha (2 a 3 palavras) e uma frase curta.
- As duas fotos são parecidas no jeito (a mesma luz, o mesmo enquadramento), para a comparação ser justa.
- "Deslize →" pequeno na cor da marca, embaixo à direita (`--fonte Manrope`), e o @ pequeno no alto à
  esquerda.
- O último slide pode fechar com uma foto só, como no Cinematográfico, e a marca.

## One Shot

Uma imagem só (`peca nova … --unica`). O post inteiro cabe nela; a explicação vai na legenda.

- O cabeçalho do Tweet no alto (o mesmo, com o selo).
- Uma manchete forte, Inter 800, 56 a 64 px, 2 ou 3 linhas (`--y 19.5`).
- Duas fotos lado a lado, do mesmo tamanho, com canto redondo: `--x 8` e `--x 50.8`, `--largura 41.2`,
  `--altura 40`, `--raio 28`. Fotos em pé.
- Embaixo, pequeno e cinza: "Contexto completo na legenda" (Inter 500, 30 px, `#536471`).

## Pessoa e palavra

Um pôster: a pessoa recortada na frente de UMA palavra enorme, uma cor só mandando em tudo, e uma moldura. O que
está aqui são técnicas: a palavra, o jeito dela e a cena nascem do assunto deste cliente, e dois pedidos nunca saem
com a mesma montagem.

**1. A pessoa.** `<pessoa>` é ela recortada, em preto e branco, com a roupa na cor da marca:

```sh
recortar entrada/foto.jpg --saida midias/corte.png
recortar midias/corte.png --saida midias/pessoa.png --pb --roupa 45,70 --cor "<marca>"
projeto midia por midias/pessoa.png --id pessoa
```

- `--roupa x,y` é um ponto em cima da roupa, em % do recorte. A cor se espalha pelo tecido e para na pele. Repita
  `--roupa` em cada pedaço separado por um braço ou pelo cabelo (cada ombro, cada lado do casaco) e na dobra escura que
  ficou cinza. Abra a prévia: cor no rosto, na mão ou no cabelo = o ponto caiu fora da roupa, tire-o.
- Sobrou parede clara entre os cachos: `--cabelo`. Sobrou um pedaço de placa ou de quadro: `--apaga x,y,largura,altura`.
- A foto é a do cliente, nunca o rosto dele refeito. Escolha a que tem atitude: gesto, careta, movimento, corpo
  inteiro. Sem foto dele, uma do banco com fundo liso. Parada e de frente também serve, mas aí a palavra trabalha mais.
- Roupa branca, estampada ou pouca roupa: só `--pb`, e a cor fica no fundo.

**2. A palavra.** De 4 a 9 letras, a que a pessoa leva embora: HOJE, MAIS UMA, PLANILHA. Escolha UM jeito:

*Atrás da cabeça* (uma palavra curta e uma pessoa de frente):

```
projeto mudar <sl> --peca <id> fundo="linear-gradient(170deg, #1f86f2 0%, #0a5cc2 60%, #063f8f 100%)"
projeto elemento por --peca <id> --slide <sl> --id chamada --texto "Pare de adiar" --x 10 --y 8 --largura 80 --tamanho 46 --peso 700 --cor "#ffffff" --fonte Manrope --alinhamento centro
projeto elemento por --peca <id> --slide <sl> --id palavra --texto "HOJE" --x 0 --y 12.5 --largura 100 --tamanho 510 --peso 400 --fonte Anton --alinhamento centro --entrelinha 1.1 --cor "#ffffff" --degrade '{"tipo":"linear","angulo":180,"paradas":[{"cor":"#ffffff","em":20},{"cor":"#bfe0ff","em":58},{"cor":"#4fa9fb","em":90}]}'
projeto elemento por --peca <id> --slide <sl> --id pessoa --midia <pessoa> --x 15 --y 30 --largura 70 --altura 70 --encaixe conter --sombra "0,18,40,#04285fcc"
projeto elemento por --peca <id> --slide <sl> --id base --forma retangulo --x 0 --y 80 --largura 100 --altura 20 --fundo "#052d69"
projeto elemento por --peca <id> --slide <sl> --id frase --texto "O melhor dia para começar." --x 8.5 --y 83.4 --largura 44 --tamanho 54 --peso 800 --cor "#ffffff" --fonte Manrope --espacamento -0.03 --entrelinha 1.12
projeto elemento por --peca <id> --slide <sl> --id botao --texto "Agende sua consulta" --x 54 --y 85.4 --largura 37 --tamanho 31 --peso 800 --cor "#0a4aa3" --fundo-do-texto "#ffffff" --raio 18 --fonte Manrope --alinhamento centro
projeto elemento por --peca <id> --slide <sl> --id moldura --tipo vetor --de estilos/carrossel/recursos/moldura-selo-feed.svg --x 0 --y 0 --largura 100
```

*Repetida* (corpo inteiro, em movimento): a mesma palavra em 4 linhas que enchem o slide, a mesma letra e o mesmo
tamanho, uma embaixo da outra. As quatro vão antes da pessoa. Depois da pessoa, UMA delas de novo, no mesmo x e y, em
branco e com `--sombra "0,10,34,#00000099"`: ela passa na frente do corpo, na altura da coxa ou do peito, nunca no
rosto. A repetição tem um motivo do assunto (as repetições do treino, os dias da semana), com um número pequeno em
cima de cada linha quando ele existe.

*Em degraus* (palavra comprida, pessoa do peito para cima): a palavra quebrada na sílaba, "plani" em cima à esquerda e
"lha" mais embaixo à direita, encostando na cabeça sem cobrir o rosto (este pedaço entra depois da pessoa). O fundo em duas cores na diagonal
(`linear-gradient(137deg, #f3efff 0%, #f3efff 47%, #5a22e6 47.1%, #3a10b0 100%)`): a parte de cima escura no claro, a de baixo
branca no escuro, cada uma inteira dentro da sua cor. Letra redonda e pesada (Bricolage Grotesque 800, perto de 300 px).

**3. A moldura**, por último, por cima de tudo. Uma por pedido:

- selo: `moldura-selo-<formato>.svg`; papel rasgado: `moldura-rasgada-<formato>.svg` (`feed`, `quadrado`, `stories`).
  A cor do papel é a do arquivo: para outra, copie o SVG para a pasta do pedido e troque o `fill`.
- uma do assunto, desenhada por você: a célula marcada de uma planilha (`--forma retangulo --x 2 --y 1.6 --largura 96
  --altura 96.8 --fundo transparent --borda "marca,7"` e o quadradinho no canto), o visor da câmera, a ficha, o ingresso.

**O que não pode faltar:**

- **Uma cor só**, a da marca, do claro ao escuro, com branco e quase preto. Marca clara (amarelo, limão): o fundo é a
  marca e as letras são pretas.
- A palavra se lê mesmo com a pessoa na frente: a cabeça cobre no máximo uma letra e meia, e sempre dá para adivinhar
  qual é. Não deu: outra palavra, a pessoa mais embaixo, ou uma linha repetida na frente.
- O fim do recorte (a cintura, a mesa) fica escondido atrás da base ou da moldura. Corpo inteiro pisa numa sombra
  macia, antes da pessoa: `--forma elipse --largura 46 --altura 0.8 --fundo "#00000040" --sombra "0,0,34,#000000aa"`.
- Embaixo, uma frase curta e um botão, nada mais. Nenhum texto abaixo de 24 px.
- Nada de estrelas, nota, selo de "melhor" ou número que o pedido não deu: parece avaliação inventada.
- Num carrossel, a mesma moldura e a mesma cor em todos; o jeito da palavra muda, e um slide do meio pode ir sem
  pessoa, só com a palavra.

## Duas letras

Só texto. Uma letra reta e pesada conta a frase, e a palavra que importa sai enorme, inclinada e na cor da marca.

```
projeto mudar <sl> --peca <id> fundo="linear-gradient(160deg, #0b1322 0%, #0d2b33 100%)"
projeto elemento por --peca <id> --slide <sl> --texto "levar" --x -8 --y 38 --largura 150 --tamanho 760 --peso 400 --cor "#ffffff" --opacidade 6 --fonte "DM Serif Display" --italico --entrelinha 1
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 8 --y 25 --largura 1.9 --altura 1.5 --raio 5 --fundo "<marca clara>"
projeto elemento por --peca <id> --slide <sl> --texto "Primeira consulta" --x 11.5 --y 24 --largura 80 --tamanho 36 --peso 700 --cor "#ffffffb0" --fonte Inter
projeto elemento por --peca <id> --slide <sl> --texto "O que" --x 8 --abaixo-de el3 --folga 2 --largura 84 --tamanho 104 --peso 800 --cor "#ffffffb0" --fonte Manrope --espacamento -0.05 --entrelinha 1
projeto elemento por --peca <id> --slide <sl> --texto "levar" --x 8 --abaixo-de el4 --folga 0 --largura 90 --tamanho 300 --peso 400 --cor "<marca clara>" --fonte "DM Serif Display" --italico --espacamento -0.02 --entrelinha 1
projeto elemento por --peca <id> --slide <sl> --texto "na consulta" --x 8 --abaixo-de el5 --folga 1 --largura 90 --tamanho 160 --peso 800 --cor "#ffffff" --fonte Manrope --espacamento -0.05 --entrelinha 1
projeto bloco marca --peca <id> --slide <sl> --x 8 --y 5.5 --largura 60 --cor "#ffffff" --dados '{"logo":false}'
```

- `<marca clara>` é a cor da marca misturada com branco até saltar do fundo escuro (`#0f766e` vira `#4ba79c`).
  Escreva o código da cor. Marca que já é clara: use `marca`.
- Cada linha é um texto. 3 ou 4 linhas por slide, de 1 a 3 palavras cada. Uma só inclinada: a que a pessoa
  leva embora. O bloco inteiro fica no meio do slide.
- A inclinada é a maior: 240 a 300 px quando tem até 7 letras, 180 a 220 com 8 a 10. Se quebrar em duas linhas,
  diminua.
- Atrás de tudo, a mesma palavra, gigante e quase apagada (`--opacidade 6`). Só ela pode sair pela beira do slide.
- O fundo é um degradê escuro puxado para a cor da marca, ou a própria cor da marca (aí a inclinada é branca).
  Alterne os dois ao longo do carrossel.
- "Não é isto, é aquilo": a palavra que cai fica apagada (`--opacidade 50`), com um risco por cima
  (`--forma retangulo --altura 1.1 --raio 99 --fundo "#ffffff" --rotacao -3`), e a que fica é a inclinada. O
  risco passa no meio das letras baixas: `--y` = o topo da caixa medida da palavra + metade da altura − 0,5, e
  a largura um pouco menor que a da palavra.
- Nada de foto nem cartão branco. O nome da marca, pequeno, no alto.
- Um slide do meio pode fechar, embaixo do bloco, com o que a frase promete, nas cores do slide: três degraus que
  sobem (`--forma retangulo --raio 4`, alturas 12, 20 e 28 terminando no y 94, o primeiro em `<marca clara>`, os
  outros `#ffffff1a`, o nome de cada um em cima dele, em 32 px: dentro, o degrau vira um cartão vazio), ou até
  três linhas numeradas (`--forma
  retangulo --altura 7 --raio 3`, a primeira branca com o texto na cor do fundo, as outras `#ffffff14` com o
  texto em `--opacidade 45`: o que vem depois). Nunca no primeiro slide.

## Bilhete

Um papel rasgado, preso com um clipe, com a lista marcada. Uma lista por slide.

```
projeto mudar <sl> --peca <id> fundo=marca
projeto elemento por --peca <id> --slide <sl> --tipo vetor --de estilos/carrossel/recursos/papel.svg --x 8 --y 14 --largura 84
projeto elemento por --peca <id> --slide <sl> --tipo vetor --de estilos/carrossel/recursos/clipe.svg --x 13 --y 10.5 --largura 5.6 --rotacao 9
projeto elemento por --peca <id> --slide <sl> --texto "Primeira consulta" --x 14 --y 20.5 --largura 72 --tamanho 74 --peso 800 --cor "#16130f" --fonte Sora --espacamento -0.02
projeto elemento por --peca <id> --slide <sl> --texto "o que levar" --x 14 --abaixo-de el3 --folga 0.8 --largura 72 --tamanho 40 --peso 500 --cor "#6b7280" --fonte Inter
projeto bloco lista --peca <id> --slide <sl> --x 14 --abaixo-de el4 --folga 3 --largura 72 --tamanho 40 --borda "#d6cfbf" --cor "#1c1917" --dados '{"cartao":false,"fonte":"Space Mono","iconeADireita":true,"itens":[{"titulo":"Exames do último ano","icone":"check"},{"titulo":"Lista de remédios","icone":"check"},{"titulo":"Dúvidas escritas","icone":"check"},{"titulo":"Documento com foto","icone":"check"}]}'
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 60 --y 70.4 --largura 26 --altura 6 --borda "marca,6" --raio 10 --rotacao -6
projeto elemento por --peca <id> --slide <sl> --texto "PRONTO" --x 60 --y 71.4 --largura 26 --tamanho 50 --peso 900 --cor marca --fonte Archivo --alinhamento centro --rotacao -6
```

- A lista vai direto no papel (`"cartao":false`): um cartão dentro do papel esconde o bilhete.
- O papel vai antes de tudo. O que está escrito nele fica entre x 14 e x 86 e entre y 20 e y 76.
- 3 a 5 itens, cada um numa linha. Mais do que isso vira outro slide, com outro bilhete.
- O carimbo (a moldura e a palavra, com a mesma `--rotacao`) entra só num slide, inteiro dentro do papel (na
  cor da marca, fora dele some no fundo). Com 5 itens não cabe: fique sem. Uma palavra curta que o pedido
  sustente (PRONTO, FEITO, ANOTE).
- No primeiro slide o bilhete pode ter só o título, grande (120 px), e uma frase.
- O fundo é a cor da marca. Marca muito clara: escureça, para o papel aparecer.
- O rodapé fica fora do papel, embaixo, em branco.
- Para o carrossel não repetir a lista, outros bilhetes no mesmo papel: quatro ícones em 2 × 2 (`--icone`,
  `--largura 12`), cada um com o nome embaixo escrito à mão (`--fonte Caveat`, 54 px, centrado), um deles dentro
  de um círculo na cor da marca (`--forma elipse --largura 20 --altura 16 --fundo marca`, o ícone em branco, o
  nome embaixo do círculo), e o
  título também à mão (Caveat, 100 px); ou uma frase só, centrada (Sora 800, 78 px), com uma linha pequena em
  cima e o carimbo embaixo.

## WhatsApp

Uma conversa no celular, um pedaço dela em cada slide. O bloco desenha o celular inteiro, com a barra dele.

```
projeto mudar <sl> --peca <id> fundo="#d9ebe8"
projeto bloco conversa --peca <id> --slide <sl> --x 8 --y 3 --largura 84 --dados '{"celular":true,"dia":"Hoje","titulo":"Vida Plena","cores":{"fundo":"#f1f2f5","eu":"#d9ebe8"},"mensagens":[{"de":"pessoa","texto":"Oi! Amanhã é minha primeira consulta. O que eu levo?","hora":"18:02"},{"de":"marca","texto":"Oi, Ana! Três coisas: exames, remédios e dúvidas.","hora":"18:02"},{"de":"pessoa","texto":"Exame de quanto tempo?","hora":"18:03"},{"de":"marca","texto":"Do último ano. Se for de imagem, traga o laudo também.","hora":"18:03"}]}'
```

- 3 a 5 mensagens por slide, curtas, como se escreve no celular. O slide seguinte continua a conversa: a hora
  anda, o nome é o mesmo.
- O primeiro slide começa com a pergunta que a pessoa faria, do jeito dela. O último termina com a resposta que
  resolve.
- Quem pergunta tem um nome inventado comum. Nunca o nome, a foto ou a mensagem de um cliente de verdade.
- O fundo do slide e o balão da direita são a mesma cor: a da marca bem clara. O celular sai pelo pé do slide:
  nada de rodapé. O último slide pode ser só a marca, sem o celular.
- Outro formato: na cópia, tire o bloco (`projeto tirar b1`) e ponha de novo. Ele se arruma na altura nova.

## Faixa

Chão escuro de pontos, um título levemente torto com uma faixa na cor da marca, e um desenho por slide: o fundo
é uma tela do vídeo (`projeto cena --tela`), e os textos vão por cima, como elementos. **Todo slide tem o desenho
dele**, que também faz o chão de pontos. O mesmo carrossel sai em imagem ou, com `--em-video`, com slides que se mexem.

As cores são da marca da conta, na peça: `fundo` é a cor da marca quase preta, `destaque` a cor viva dela (clara o
bastante para letra escura em cima), `janela` a do meio, `tinta` a letra escura da faixa.

```
projeto peca mudar <id> --cores '{"fundo":"#0c0911","destaque":"#ff8126","janela":"#2b1640","tinta":"#160a02","texto":"#fff7ec","suave":"#d8cfe0"}' --pontos "cor:destaque,7.4,94.6,esquerda"
```

**A capa** (`leque`): de 3 a 6 cartões, um por parte do assunto. Quando o assunto se VÊ (estilos, pratos, modelos,
ambientes), a capa é a `esteira`, no fim desta seção.

```
projeto cena --peca <id> --slide <sl> --tela leque --dados '{"letra":"Bricolage Grotesque","itens":[{"nome":"Agenda","cor":"#ffb27a","icone":"agenda"},{"nome":"Prontuário","cor":"#cdb6ff","icone":"documento"},{"nome":"Receita","cor":"#fff7ec","icone":"livro"},{"nome":"Financeiro","cor":"#8ee0b4","icone":"grafico"},{"nome":"Mensagens","cor":"#ff8a8a","icone":"chat"}],"campo":{"vazio":"Solte aqui","cheio":"Tudo junto","um":"item","varios":"itens"},"dica":"Arraste e veja"}'
projeto elemento por --peca <id> --slide <sl> --texto "Sua clínica cabe" --x 2 --y 14.5 --largura 96 --tamanho 116 --peso 800 --cor cor:texto --fonte "Bricolage Grotesque" --espacamento -0.03 --entrelinha 1 --alinhamento centro --rotacao -1.6
projeto elemento por --peca <id> --slide <sl> --partes '[{"texto":"Num lugar só","cor":"cor:tinta","fundo":"cor:destaque"}]' --x 2 --y 24.6 --largura 96 --tamanho 112 --peso 800 --raio 12 --fonte "Bricolage Grotesque" --espacamento -0.015 --entrelinha 1 --alinhamento centro --rotacao -1.6
projeto elemento por --peca <id> --slide <sl> --forma retangulo --x 38.5 --y 36 --largura 23 --altura 4.6 --borda "cor:destaque,2" --raio 99 --rotacao -1.6
projeto elemento por --peca <id> --slide <sl> --texto "@vidaplena" --x 38.5 --y 37 --largura 23 --tamanho 29 --peso 600 --cor cor:destaque --fonte "Instrument Sans" --alinhamento centro --rotacao -1.6
```

**Uma página de dentro** (`janela`): UMA coisa dentro da janela: `mensagens`, `linhas`, `agenda`, `numeros` ou `midia`.

```
projeto cena --peca <id> --slide <sl> --tela janela --dados '{"letra":"Bricolage Grotesque","barra":"Conversa","mensagens":[{"texto":"Oi! Tem horário essa semana?","hora":"22:41"},{"texto":"Tem sim! Quinta às 14h ou sexta às 9h30.","eu":true,"hora":"22:41"},{"texto":"Quinta às 14h","hora":"22:42"},{"texto":"Marcado. Te lembro na quarta.","eu":true,"hora":"22:42"}]}'
projeto elemento por --peca <id> --slide <sl> --partes '[{"texto":"Mensagens","cor":"cor:tinta","fundo":"cor:destaque"}]' --x 5 --y 12.4 --largura 90 --tamanho 58 --peso 800 --raio 12 --fonte "Bricolage Grotesque" --espacamento -0.015 --entrelinha 1 --alinhamento centro --rotacao -1.6
projeto elemento por --peca <id> --slide <sl> --texto "Quem chama de noite não espera até amanhã." --x 22 --y 20 --largura 56 --tamanho 37 --peso 400 --cor cor:suave --fonte "Instrument Sans" --entrelinha 1.3 --alinhamento centro
```

**O fim** (`convite`): a palavra dentro da seleção é uma informação que a pessoa leva (o @, o horário, o nome). Só peça
um comentário ("Comente AGENDA") quando o pedido pede.

```
projeto cena --peca <id> --slide <sl> --tela convite --dados '{"letra":"Bricolage Grotesque","palavra":"Agenda","dica":"A gente te mostra"}'
projeto elemento por --peca <id> --slide <sl> --texto "Quer ver na sua?" --x 2 --y 26.7 --largura 96 --tamanho 116 --peso 800 --cor cor:texto --fonte "Bricolage Grotesque" --espacamento -0.03 --entrelinha 1 --alinhamento centro --rotacao -1.6
projeto elemento por --peca <id> --slide <sl> --partes '[{"texto":"Chame a gente","cor":"cor:tinta","fundo":"cor:destaque"}]' --x 2 --y 36.8 --largura 96 --tamanho 112 --peso 800 --raio 12 --fonte "Bricolage Grotesque" --espacamento -0.015 --entrelinha 1 --alinhamento centro --rotacao -1.6
```

**O cabeçalho**, igual em todos (`--slide sl1,sl2,…`): o nome da conta à esquerda, a área à direita.

```
projeto elemento por --peca <id> --slide <sl> --texto "<nome da conta>" --x 7.4 --y 4.3 --largura 42 --tamanho 25 --peso 600 --cor cor:texto --fonte "Instrument Sans"
projeto elemento por --peca <id> --slide <sl> --texto "<a área>" --x 50.6 --y 4.3 --largura 42 --tamanho 25 --peso 500 --cor cor:texto --fonte "Instrument Sans" --alinhamento direita
```

- O título e a faixa são duas frases curtas, uma linha cada: até 17 letras no título, até 14 na faixa. Passou, diminua
  as duas letras juntas.
- **Uma página de dentro** leva a faixa pequena e a frase, como ali em cima. Se ela ficar com o título grande da capa, suba
  os dois (`--y 8` e `--y 18`) e deixe a janela no lugar dela: sem `altura`. Mais baixa, ela encosta nos pontinhos.
- **Um rodapé** ("Comente AGENDA") vai na linha dos pontinhos, à direita: `--x 30 --y 93.8 --largura 62.6 --tamanho 25
  --alinhamento direita`. Nenhum desenho passa de 92% da altura.
- A etiqueta do @ (a moldura e o texto, na mesma caixa) tem largura 7 + 1.6 × (letras), centrada: `x = 50 − largura / 2`. A
  conta sem @ conhecido fica sem ela.
- Os nomes dos cartões são uma palavra (até 11 letras; com 6 cartões, até 10), do assunto do cliente. A figura de um cartão pode ser uma imagem
  recortada do projeto (`midia`) no lugar do `icone`.
- O que a janela mostra é um exemplo com nome inventado: nunca o nome, a conversa ou os dados de um cliente de verdade.
- O último slide pode levar o mascote ou o produto recortado da conta (`figura`, no canto de baixo).
- **Em vídeo** (só quando o cliente pediu ou escolheu): junte `--em-video` ao `projeto cena` da capa e das páginas em que o
  movimento mostra alguma coisa (a conversa que chega, o horário que cai na agenda). Uma ficha que se lê fica parada. De 1
  a 4 slides em vídeo; cada um demora a ser desenhado, então acerte os textos antes. `--parado` devolve a imagem.
- **Vídeo continua vídeo, imagem continua imagem.** Num ajuste ("mais um cartão", "troca a cor"), desenhe o slide de novo com
  `projeto cena`: ele segue como estava. Nunca troque o fundo nem refaça com elementos soltos um slide que se mexe. Se a
  tela não faz o que foi pedido (um 7º cartão), faça o mais perto que ela dá e conte ao cliente. Só o pedido dele muda um no outro.
- **O som** vem com a tela (os cartões que entram, o clique): nada a pôr. No editor o slide toca mudo até a pessoa ligar o som.
- Mudar o que está dentro do desenho é `projeto cena` de novo no slide. Título, faixa e frase são elementos: `projeto mudar`.
- Outro formato (feed, quadrado, stories): copie a peça e rode `projeto cena --peca <cópia>`, que desenha tudo de novo.

**A capa com imagens** (`esteira`): de 3 a 8 imagens do cliente ou do assunto numa fila; o cursor aperta o botão e a fila anda.
As imagens são em pé (5:6), uma coisa só em cada, sem letra miúda. `foco` (0 o alto, 100 o pé) diz a altura que fica à vista:
o rosto ou o título inteiros. O título, a faixa e o cabeçalho são os da capa de cima, sem a etiqueta do @: a `dica` fica no lugar dela.

```
projeto cena --peca <id> --slide <sl> --tela esteira --dados '{"letra":"Bricolage Grotesque","itens":[{"midia":"<imagem 1>"},{"midia":"<imagem 2>","foco":10},{"midia":"<imagem 3>"},{"midia":"<imagem 4>"},{"midia":"<imagem 5>"},{"midia":"<imagem 6>"}],"antes":"Quero esse","depois":"Pedido","dica":"6 pratos da casa"}'
```

## Resumo

**Um número por página, maior que tudo**, num fundo de cor que respira, com objetos de cromo do assunto em volta. É o post de "nosso
ano em números", "um mês de forno", "30 dias de treino", "chegamos a mil". O pedido costuma vir assim: "tipo a retrospectiva do
Spotify", "resumo do ano", "recap", "um wrapped da clínica".

Cada slide é uma tela só (`projeto cena --tela resumo`): o texto, o número, as fotos e os objetos são campos dela. **Não ponha
elementos por cima.** Preencha só os blocos daquela página; o resto se arruma sozinho em feed, quadrado, stories e deitado.

**Antes de desenhar, os números.** São os que o cliente deu, escritos como ele escreve. Faltou, pergunte uma vez, com exemplos do
negócio dele ("quantas consultas no ano? qual o serviço mais pedido? desde quando?"). Sem números, use o que é verdade e se conta
(anos de casa, dias da semana aberta, itens do cardápio) ou outro formato. Nunca invente, arredonde nem estime.

**Escreva o roteiro em uma linha por página antes de abrir a primeira.** De 4 a 8, cada uma com UMA informação e um jeito diferente:

| A página conta | Campos |
| --- | --- |
| a abertura | `titulo` + `palavra` (o nome, o tema), 4 a 6 `objetos` |
| uma quantidade | `numero` + `rotulo`, um objeto ao lado, ou `fotos` |
| um número com história | `numero` + `texto` que muda o jeito de ler ("57 por hora, sem parar") |
| os mais pedidos, os primeiros lugares | `titulo` + `itens` com `numero` (e `midia`) |
| o que foi conquistado | `titulo` + `itens` com `objeto` |
| quem fez | `palavra` + `pessoa` (recortada) + `texto` |
| o convite | `campo` (a palavra que se comenta) ou `palavra` + `botao` |

```
projeto cena --peca <id> --slide <sl> --tela resumo --dados '{"letra":"Unbounded","titulo":"Um mês de","palavra":"Forno","objetos":[{"nome":"wheat"},{"nome":"fogo"},{"nome":"xicara"},{"nome":"sun"}],"assina":"@paodavila"}'
```

```
projeto cena --peca <id> --slide <sl> --tela resumo --dados '{"letra":"Unbounded","numero":"4h15","rotulo":"a primeira fornada","detalhe":"todo dia, faça sol ou faça chuva","objetos":[{"nome":"sun"},{"nome":"relogio"},{"nome":"snow"},{"nome":"xicara"}],"assina":"@paodavila"}'
```

```
projeto cena --peca <id> --slide <sl> --tela resumo --dados '{"letra":"Unbounded","titulo":"Os queridinhos","itens":[{"texto":"Pão na chapa","numero":"9.310"},{"texto":"Broa de milho","numero":"6.044"},{"texto":"Café coado","numero":"5.872"}],"assina":"@paodavila"}'
```

- **Os objetos são do assunto**, nunca enfeite: a padaria leva trigo e fogo; a clínica, agenda e coração. Todo ícone da lista vira
  objeto de cromo. `robo`, `cerebro` e `chip` só para quem fala de tecnologia.
- **A cor vem da marca**: a dela e a oposta. Só mexa em `cores` se o cliente pedir. `Unbounded` é a letra deste visual; a conta que
  tem letra própria e faz questão dela fica sem `letra`.
- **Duas páginas seguidas nunca são iguais**: mude o bloco principal e o `fundo` (`lentes`, `mancha`, `manchas`, `faixas`, `cantos`,
  `onda`, `aneis`). Se o carrossel servisse a outro negócio só trocando o nome, refaça o roteiro.
- `palavra` até 9 letras, `numero` até 10, `rotulo` e `texto` uma linha curta. O texto encolhe para caber: se ficou pequeno, corte palavras.
- **Em vídeo** (só quando o cliente pediu ou escolheu): `--em-video`. O número rola, os objetos giram e a volta repete sem emenda, em 5 s.
  Aqui todas as páginas podem ir em vídeo, até 8; cada uma leva cerca de um minuto para sair, então acerte os textos parados antes.
- **Num vídeo** (Reels ou deitado): a mesma tela é um cartão, com `"comeca":"vazio"`: monta no `--em` e fica até o `--ate`.

## Com desenho

Os cinco estilos desenhados: Papel recortado (`post_papel`), Caneta (`post_caneta`), Neon (`post_neon`), Cartaz
(`post_cartaz`) e Luz de estúdio (`post_estudio`). A estação desenha o fundo do slide no estilo da peça, com as
figuras que você diz. O título e a frase vão por cima, como texto, e o cliente mexe neles.

```
projeto cena --peca <id> --slide <sl> --dados '{"pecas":[{"tipo":"fachada","x":330,"y":600,"escala":0.9,"placa":"CLÍNICA"},{"tipo":"calendario","x":790,"y":640,"escala":1.7,"paginas":[{"texto":"SEG"}],"rotulo":"às 9h"}]}'
projeto elemento por --peca <id> --slide <sl> --texto "Primeira consulta" --x 6 --y 5 --largura 88 --alinhamento centro --entrelinha 1.04 <letra do título>
projeto elemento por --peca <id> --slide <sl> --texto "o que levar" --x 6 --abaixo-de el1 --folga 1 --largura 88 --alinhamento centro --tamanho 50 --peso 700 --fonte Inter <cor da frase>
```

| Estilo | Letra do título | Cor da frase |
| --- | --- | --- |
| `post_papel` | `--fonte Montserrat --peso 800 --tamanho 92 --cor "#2a2118" --contorno "#fffaf0,8" --sombra "5,9,9,#1a120861"` | `--cor marca` |
| `post_caneta` | `--fonte "Archivo Black" --peso 400 --tamanho 90 --cor "#fffaf0" --contorno "#16130f,4" --sombra "8,9,0,marca"` | `--cor "#fffaf0"` |
| `post_neon` | `--fonte "Bebas Neue" --peso 400 --tamanho 132 --caixa-alta --cor "#ffffff" --sombra "0,0,26,marca"` | `--cor "#e6edff"` |
| `post_cartaz` | `--fonte Anton --peso 400 --tamanho 132 --cor "#111118" --sombra "8,8,0,#00000033"` | `--cor "#111118"` |
| `post_estudio` | `--fonte Sora --peso 800 --tamanho 104 --espacamento -0.02 --cor "#1c1917"` | `--cor marca` |

- **Todos os slides numa chamada só.** Escreva `cenas.json`, `{"sl1":{"pecas":[…]},"sl2":{"pecas":[…]}}`, e rode
  `projeto cena --peca <id> --dados-de cenas.json`. Um de cada vez demora muito mais. Só depois ponha os textos.
- **As figuras**: `fachada`, `calendario`, `receita` (um documento), `celular`, `mensagem`, `painel`, `relogio`,
  `numero`, `barras`, `funil`, `caixa`, `cartao` (`"check":true` sai marcado), `pessoa`, `carimbo`, `chip`, `seta`,
  `medalha`, `etiqueta`. Os campos de cada uma, com um exemplo: `/work/biblioteca/src/telas/cena/tela.json`, em `pecas`. Lá também
  estão o nome de cada uma (o que ela mostra) e o tamanho dela. Aqui não há tempo: nada de `em`. O que a figura
  faz num momento vai com 0, já feito: `"assinaEm":0` assina a receita, `"destaqueEm":0` acende o cartão.
- **O lugar**: `x` e `y` são o meio da figura num palco de 1000 × 1000. As figuras ficam entre y 200 e y 950,
  embaixo do título. 1 a 3 por slide: uma grande no meio, as outras em volta, sem cobrir o texto dela.
- **A ideia de cada slide é o objeto.** "O que levar" = o documento com a lista; "chegue antes" = o relógio;
  "tire a dúvida" = o celular. Nunca a mesma montagem em dois slides seguidos.
- Título de 1 ou 2 linhas. A resposta do `projeto cena` diz de que altura a que altura as figuras vão: o título e a
  frase terminam antes. Não coube: letra menor, ou as figuras mais embaixo.
- Outro formato: `projeto peca copiar`, depois `projeto cena --peca <a cópia>` sem dados: desenha todas de novo.
  Confira o quadro: num formato mais alto sobra espaço, e a letra pode crescer.
- **Um slide escuro**, só no Cartaz e na Luz de estúdio: `"tom":"escuro"` na cena dele
  (`{"sl3":{"tom":"escuro","pecas":[…]}}`) põe o fundo da noite no mesmo jeito, e o título vai em `--cor "#fffaf0"`.
  Bom no slide do meio que muda de assunto; nunca dois seguidos. Papel recortado não tem (o contorno claro do título
  some), e Caneta e Neon já são escuros.
- Rodapé só com o @ ou a marca, pequeno, no y 94.
