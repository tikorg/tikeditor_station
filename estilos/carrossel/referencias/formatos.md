# Carrossel: os formatos

Um carrossel pode ter muitos visuais. **Nenhum é o padrão.** O de costume (`referencias/formato.md`) é só
um deles.

Quem escolhe, nesta ordem:

1. **O pedido.** Ele pode dar o nome ("estilo tweet", "tipo revista") ou descrever o visual ("só texto",
   "foto grande com o título em cima", "duas fotos comparando").
2. **A arte do cliente**, quando ele manda uma para copiar, seguir ou continuar (`AGENTS.md`).
3. **O gosto da conta.** O que a `conta/MEMORIA.md` diz que ele gostou ou não quer.
4. **Você.** Escolha o formato que serve ao assunto e ao negócio, e varie de um pedido para outro: o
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
