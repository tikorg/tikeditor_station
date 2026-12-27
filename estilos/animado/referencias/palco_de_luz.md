# O palco: uma luz, um objeto, e uma ideia nova a cada frase

Abra para uma explicação escura, de cinema, em volta de UMA coisa que se desenha. O fundo é quase preto, há uma luz só, e o objeto do
pedido atravessa o vídeo virando outra coisa a cada frase. Alguém pode apresentar: abre, volta no meio e fecha. **Não é um filme
pronto: são nove peças e um objeto que é seu.** Se dois clientes recebessem a mesma sequência com as palavras trocadas, um dos dois
vídeos estaria errado.

Uma peça sozinha também serve: um cartão de 2 a 5 s no meio de um vídeo falado.

## O que faz funcionar (vale em qualquer estilo)

- **Um objeto do começo ao fim.** Quem vê já conhece a coisa, então cada mudança dela é a notícia. Nunca troque de objeto no meio.
- **Uma ideia visual por frase.** A frase nova pede uma cena nova; nenhuma passa de 5 s sem algo acontecer.
- **Só uma coisa acesa.** O assunto da frase tem a cor da marca; o resto é cinza ou escuro.
- **A batida cai na palavra.** `aEm`, `bEm` e o `em` dos itens são o segundo em que a palavra forte é dita, nunca o começo da frase.
- **Quem apresenta não fala por cima da imagem o tempo todo.** Ele aparece em uns 30% do vídeo; nas explicações, o palco é inteiro.

## A ordem do trabalho

1. **Qual é a coisa?** Uma só, e que se reconhece pelo contorno: o dente, a xícara, o joelho, a casa, a bateria, o pão. Um serviço
   sem coisa ("consultoria") não é deste estilo: diga isso e ofereça outro.
2. **Quem apresenta?** É a pessoa que escolhe. Se o `PEDIDO.md` não diz, a pergunta vai no cartão, com estas quatro respostas: a
   gravação dela, o clone dela (só se a conta tem um), um boneco 3D, ninguém (só a voz).
3. **Desenhe o objeto** (abaixo) e olhe para ele num quadro antes de escrever as cenas. O contorno ruim estraga o vídeo inteiro.
4. **A narração em frases**, e para cada frase o verbo dela. O verbo escolhe a peça. Peça sem motivo não entra.
5. **Escreva a sequência em uma linha e olhe.** `acende`, `mil`, `medida`, `camadas`, `cartoes`, `corte`, `enche`, `grafico`, `assina`
   é a ordem da tabela, não a de um vídeo: quase nenhum pedido tem as nove ideias. De 4 a 7 cenas bastam.
6. `projeto tela nova palco_de_luz --de estilos/animado/recursos/telas/palco_de_luz --passo "<…>"`, com os SEUS campos. O exemplo é um
   coração: nada dele vai para o cliente, nem quando o pedido é sobre o coração.

## O objeto (`objeto`)

Você o escreve em SVG, na caixa que quiser: ele é medido e posto no lugar. Todos os campos usam a MESMA caixa.

| Campo | O que é | Precisa? |
| --- | --- | --- |
| `corpo` | o contorno fechado (termina em `Z`), com curvas `C` e não cantos. Um furo (a asa da xícara) é outro trecho fechado | sempre |
| `partes` | de 2 a 4 pedaços fechados por dentro, com um respiro entre eles e a borda | para `corte`, e para `cartoes` sem desenho próprio |
| `linhas` | de 1 a 3 traços finos por dentro, os que dão a forma; o primeiro sai mais grosso | ajuda muito |
| `tubos` | `[{ d, grosso }]`: o que sai de trás por CIMA e some no escuro (o vapor, um cabo, um galho, uma veia) | só se a coisa tem |
| `fios` | `true`: fios soltos que nascem embaixo e balançam | só no que é vivo ou tem raiz |
| `nucleo` | `[x, y]`: onde mora o ponto branco. Sem ele, no meio | se o meio é um furo |

- Trabalhe numa caixa de uns 120 de altura e escreva de 6 a 14 curvas no corpo. Simetria se confere fazendo a conta, não no olho.
- **O teste do contorno:** todo pintado de uma cor só, alguém diz o que é? Se não, exagere o que só essa coisa tem.
- `bate`: só para o que pulsa de verdade (o coração, 0.86; um motor). O resto respira sozinho. Só nesse caso ponha também um
  `heartbeat` na abertura e nas voltas ao objeto.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

Os segundos são os do vídeo (`fala:"…"` vale). Menos que o mínimo é recusado, com o número da cena.

| `jeito` | O que faz | Serve para | Campos | Mínimo |
| --- | --- | --- | --- | --- |
| `acende` | metade apagada e metade viva; em `aEm` a luz toma tudo | antes e depois, sem e com, o que quase ninguém nota | `textos` (as duas etiquetas), `aEm` | 1,4 s |
| `mil` | ele se desfaz em mil pontos, e o número corre até o valor em `aEm`; em `bEm`, uma onda | uma quantidade grande, "todo dia", "por ano" | `numero`, `aEm`, `bEm` | 1,8 s |
| `medida` | ele ao lado de outra coisa, na escala certa, com a régua | tamanho, comparação | `desenho` (a outra coisa), `vezes` (quantas vezes ela é mais alta; 1 = igual), `texto`, `aEm` | 1,6 s |
| `camadas` | de perto, a luz sobe por ele e as fibras acendem em `aEm` | do que é feito, força, material | `aEm` | 1,4 s |
| `cartoes` | as partes, uma por cartão, cada uma na palavra | os tipos, as etapas, os ingredientes | `itens` (2 a 4: `em`, `texto`, e `desenho` quando não é uma parte do objeto) | 1,2 s |
| `corte` | aberto: umas partes acendem e algo corre pelos caminhos | como funciona, por onde passa | `itens` (1 a 4: `em`, `partes`, `caminhos`, `forte`) | 1,6 s |
| `enche` | um copo até a marca em `aEm`; em `bEm`, as garrafas | quanto cabe, quanto se gasta, pouco contra muito | `textos` (as duas quantidades), `nivel` (0 a 1), `quantos` (2 a 8), `aEm`, `bEm` | 1,8 s |
| `grafico` | uma linha se risca até `aEm`; em `bEm` um trecho acende | o que sobe, cai ou descansa | `valores` (3 a 24 números), `faixa` ([de, até], de 0 a 1), `texto`, `aEm`, `bEm` | 1,8 s |
| `assina` | ele fica pequeno e a palavra (ou o número) enche o palco em `aEm` | o fim, sempre a última | `numero` ou `palavra` (até 14 letras), `texto`, `aEm` | 1,8 s |

- `partes`, em `corte`, são os números delas no objeto, a primeira é 0. `caminhos`: o `d` de cada percurso, na caixa do objeto, do começo
  ao fim. `forte: true` é o que sai de uma vez só (um jato, um empurrão), com o objeto pulando junto.
- `desenho`: o nome de um ícone da biblioteca, ou o `d` que você escreve (uma lista deles, se tem vários traços).
- Um número, um tamanho ou uma quantidade só entra se está no pedido, na narração ou numa fonte. `valores` são os de verdade.
- `topicos`: as faixas pequenas embaixo, de 2 a 5 assuntos, que contam onde a explicação está. Num vídeo de menos de 15 s, sem elas.

## Quem apresenta (`quem`: `[{ em, ate }]`)

Nessas janelas o palco encolhe para cima e abre a metade de baixo do quadro (deitado, a direita), onde está a camada de BAIXO. Três
janelas: a abertura (2 a 3 s), uma volta no meio, o fecho. Sem ninguém, não mande `quem`.

- **A gravação ou o clone:** ela é o trecho do vídeo, o tempo todo, com a voz. Em pé, `projeto mudar <trecho> quadro=embaixo`; deitado,
  `quadro=75,50,50,100`. Fora das janelas o palco cobre a imagem e a voz segue.
- **O boneco 3D:** a tela `cena3d` do Desenho animado num cartão só, do começo ao fim, posto ANTES do palco. A cena já está escrita em
  `estilos/animado/recursos/quem_apresenta.js`: copie por cima do `cena.js` da `cena3d` e troque só o que está no alto do arquivo (as
  janelas, as mesmas de `quem`; quando ele fala; a roupa; o gesto). O fundo dele já é o do palco: não troque por outro.
- Confira o quadro em que ele entra e o em que sai: a mão inteira dentro do quadro, o rosto livre da legenda, nenhuma emenda no fundo.

## A legenda e o som

- Só quando o pedido pede legenda: `estilo` "tarja", `porVez` 3, `fonte` "Inter", no alto (`y` 23 em pé, 12,5 deitado), com as palavras
  fortes em `destaques`.
- Deitado, com alguém na direita, a legenda vai para o meio do palco (`x` 33) e volta (`x` 50): um cartão de legenda por janela.
  Troque de cartão onde uma palavra começa, não no segundo exato da janela: cada palavra em um cartão só, e o `ate` de um 0,25 s antes
  do `em` do seguinte (a última frase ainda fica 0,2 s na tela). Vale para todas as trocas; confira cada uma quadro a quadro.
- Cada peça já traz os seus sons, presos às batidas. Não ponha outros por cima, fora o que só este objeto faz (o café caindo).
- A voz manda: música baixa e escura (20 a 25), sem letra.

## Pedidos diferentes, vídeos diferentes

- **Uma dentista, "por que limpar a cada 6 meses":** o dente. `camadas`, `cartoes` (esmalte, dentina, raiz), `corte` (por onde a dor entra),
  `assina` "6 meses". Ela mesma apresenta, gravada.
- **Uma cafeteria, o preço do coado:** a xícara com o vapor. `mil` (xícaras por mês), `acende` (de ontem, de agora), `assina` "R$ 9,90".
  Ninguém apresenta.
- **Um arquiteto, a casa que não esquenta:** a casa em corte. `corte` (o ar entra por baixo e sai por cima), `grafico` (a temperatura do dia),
  `medida` (o beiral ao lado de uma pessoa), `assina`.

## Confira, em pé e deitado

- Tape as palavras: o objeto ainda se reconhece em cada cena?
- Leia a sequência: serviria para outro cliente trocando as palavras? Então refaça.
- Cada batida cai na palavra dela? Veja o movimento, não só quadros parados.
- Todo número da tela está no pedido ou tem fonte?
- As etiquetas e os cartões se leem no celular, e nada encosta na legenda?
