# As telas da biblioteca

Cada tela entra no vídeo como um cartão do projeto: `projeto cartao por --tela <id> --em <quando> --ate <quando> --lado <lado> --campos '<json>'`. Os tempos vêm da fala: `fala:"palavras ditas"` (quando começam), `fim:"palavras"` (quando terminam), com `+1.5` ou `-0.3` no fim. Dentro dos campos, o `em` de cada item e todo campo `…Em` do mesmo jeito: são segundos DO VÍDEO, nunca contados a partir de o cartão entrar (um número fora do cartão é recusado). `--lado`: "esquerda", "direita", "centro" ou "embaixo" (no celular tudo vai para a faixa de baixo). Abra a prévia antes de usar; depois de pôr, olhe o quadro (`frame --peca <id> --bloco <cartão>`).

**Peças** (2026-11-15): cada coisa que uma tela desenha dentro do cartão (o logo, o nome, o botão, o ícone do botão, a frase, um item de lista) é uma peça, com um caminho (`@logo`, `botao.@icone`, `itens.<n>`). O cliente troca, tira, move e muda o tamanho de cada uma no editor; você também, com `projeto peca trocar|remover|mover|tamanho|voltar <cartão>:<peça>` (o texto de uma peça que é campo vai para o campo). **Cor e fonte** (2026-11-18): a peça que diz "cor" muda de cor (o traço do ícone, as letras do texto), a que diz "fundo" muda o disco atrás do ícone, a que diz "fonte" muda de fonte: `projeto peca cor <cartão>:<peça> <cor> [--fundo <cor>]`, `projeto peca fonte <cartão>:<peça> <fonte>`. **Sombra** (2026-11-20): a peça que diz "sombra" ganha ou perde a sombra das letras: `projeto peca sombra <cartão>:<peça> <nenhuma|suave|forte|em-volta|dura|x,y,borrão,cor>`. **Forma** (2026-12-02): a peça que diz "forma" (e toda peça trocada por uma imagem ou pelo logo) tem a imagem cortada em círculo: `projeto peca forma <cartão>:<peça> circulo` (`padrao` volta). `projeto ver` mostra o que já foi mudado em cada cartão. Uma tela sem peças: o cartão inteiro é uma coisa só.

Os sons de cada tela entram junto (um por coisa que acontece; `--sem-som` não põe). Um dado da fala (um número, valores comparados, um estudo, uma decisão) é sempre uma tela daqui, nunca uma imagem parada. O que a biblioteca não tem: uma peça de imagem (`projeto peca nova --tipo slides`) por cima do vídeo (`projeto sobre por --slides <peça>`), ou uma tela sua em código, registrada com `projeto tela nova <id>` (AGENTS.md, "Uma tela que a biblioteca não tem"). As telas escrevem com a fonte e as cores da marca da conta; `perfil` e `inscrever` mostram o logo dela quando ela tem um.

## `adesivo`: Adesivo

Uma figurinha com volume, sem texto (dinheiro, estrela, brilho, câmera, coração, foguete, raio, troféu, ou uma imagem do cliente sem fundo), solta por cima do vídeo; ou a etiqueta de preço amarela e inclinada; ou um cartãozinho escuro inclinado com um desenho que se faz sozinho (barras, linha, lista, mapa, prédio, pulso). Ela VOA de fora do quadro girando e assenta numa mola, ou ESTOURA pequena e passa um pouco do tamanho. Depois flutua, devagar, até sair.

**Quando:** Na palavra que diz a coisa: o dinheiro em "ganhar", "faturar"; o troféu em "o melhor"; o brilho numa novidade; a câmera em "gravar"; a etiqueta no preço dito ("R$ 250 por vídeo"). Um adesivo por cartão, no x e y que ficam livres da pessoa (um canto de cima); dois juntos entram um depois do outro (~0,3 s). O cartãozinho (`cartao`) é o assunto passando ao lado de um título: dois deles, um de cada lado da cabeça, cada um na palavra dele ("gráfico", "mapa"), 1 a 3 s; não mede nada, um dado dito é `barras` ou `numero`. Nunca em cima do rosto.

**Campos:**

- `desenho`: "brilho", "estrela", "coracao", "camera", "dinheiro", "foguete", "raio" ou "trofeu" (padrão "brilho")
- `imagem`: uma imagem do cliente sem fundo (PNG) no lugar do desenho (opcional)
- `etiqueta`: o texto da etiqueta de preço ("R$ 250"): com ela o cartão é a etiqueta amarela inclinada, não um adesivo
- `cartao`: o cartãozinho escuro no lugar do adesivo, pelo desenho: "barras", "linha", "lista", "mapa", "predio" ou "pulso" (opcional)
- `entrada`: "voa" (padrão do adesivo: vem de fora do quadro girando) ou "estoura" (padrão da etiqueta e do cartãozinho: nasce pequena e passa um pouco do tamanho)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/adesivo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela adesivo --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"desenho":"dinheiro","entrada":"voa"}'
```

## `andamento`: Andamento com barra e botão

Um cartão de algo que está em andamento: uma pílula, o título, uma linha de apoio, dois dados com ícone, a barra que enche com a porcentagem contando e, no rodapé, a etapa e um botão. O cursor aperta o botão e a cor da marca toma o cartão com um check e a frase do resultado.

**Quando:** A fala mostra uma coisa do cliente no meio do caminho e o passo que a conclui: um pedido sendo preparado, um cadastro quase completo, um plano na semana 4 de 8, um documento que a IA preencheu em parte. Os textos e a porcentagem vêm da fala, do documento ou da tela do cliente: nunca invente o número. Uma quantidade solta é a `numero`; aqui há um todo e um passo seguinte. Com o `cursor` no segundo do `apertoEm`. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como sai: "recolher" (padrão), "cair", "levado"
- `selo`: a pílula de cima ("Pedido 218") (opcional)
- `titulo`: o que está em andamento
- `texto`: uma linha de apoio (opcional)
- `dados`: até 2 dados curtos ("3 itens", "Entrega 10:00") (opcional)
- `rotulo`: o nome da barra ("Progresso")
- `valor`: quanto a barra enche, de 0 a 100
- `valorEm`: o segundo em que a barra enche e o número conta (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rodape`: o nome do dado do rodapé ("Etapa") (opcional)
- `rodapeValor`: o valor dele ("No forno") (opcional)
- `botao`: o botão ("Avisar cliente") (opcional)
- `apertoEm`: o segundo em que o cursor aperta o botão. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase do resultado, que toma o cartão na cor da marca depois do aperto ("Cliente avisado") (opcional)
- `logo`: true: o logo da conta no canto de cima (opcional)

**Peças:** `selo` (Selo, campo `selo`, cor, fonte e sombra), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `texto` (Texto, campo `texto`, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fundo, fonte e sombra)

**Prévia:** `src/telas/andamento/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela andamento --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"cor","entrada":"desdobrar","selo":"Pedido 218","titulo":"Bolo de cenoura inteiro","texto":"Entrega na Rua das Flores, 120.","dados":["3 itens","Entrega 10:00"],"rotulo":"Progresso","valor":60,"valorEm":"fala:\"...\"","rodape":"Etapa","rodapeValor":"No forno","botao":"Avisar cliente","apertoEm":"fala:\"...\"","feito":"Cliente avisado"}'
```

## `andares`: Andares que se abrem

Um imóvel de dois ou três andares em volume, um em cima do outro; na palavra eles se separam e mostram o que tem dentro, e uma linha fina leva ao nome de cada um. Num painel ou no quadro inteiro.

**Quando:** A fala diz o que fica em cada ANDAR de um lugar: um duplex ("embaixo a sala, em cima os quartos"), uma clínica ("recepção e consultórios no primeiro, escritório no segundo"), uma loja com garagem. `abreEm` na palavra que divide ("dois andares"), e o `em` de cada andar quando ele é dito. Só o que a fala ou o cliente diz. Os desenhos são os da biblioteca: não cite um cômodo que eles não mostram, e deixe o `aviso`. Um andar só, cômodo por cômodo, é a `planta`; quantos andares o prédio tem é o `predio`.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto ("Dois andares") (opcional)
- `nome`: a frase grande, até duas linhas; `|` quebra a linha e *asteriscos* dão a cor da conta ("O duplex,|*por dentro*") (opcional)
- `abreEm`: o segundo em que os andares se separam. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `itens`: [{ tipo, andar, nome, em }]: 2 ou 3 andares, DE CIMA PARA BAIXO. `tipo` é o desenho: "quartos", "sala" (com varanda), "consultorios", "escritorio", "garagem"; `andar` a linha pequena ("2º andar"); `nome` o que tem nele, 1 a 4 palavras. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `aviso`: o aviso do pé (padrão "imagem ilustrativa"; "" tira)
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Frase grande, campo `nome`, cor, fonte e sombra), `itens.<n>` (Andar, campo `itens[].nome`, sai da lista), `aviso` (Aviso, campo `aviso`, cor, fonte e sombra)

**Prévia:** `src/telas/andares/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela andares --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"rotulo":"Dois andares","nome":"O duplex,|*por dentro*","abreEm":"fala:\"...\"","itens":[{"tipo":"quartos","andar":"2º andar","nome":"Duas suítes","em":"fala:\"...\""},{"tipo":"sala","andar":"1º andar","nome":"Sala e varanda","em":"fala:\"...\""}]}'
```

## `anel`: Anel de porcentagem

Um anel que enche enquanto o número conta: os dois pousam juntos na palavra em que o número é dito, com o que ele é uma parte escrito junto.

**Quando:** A fala dá uma PARTE DE UM TODO: uma porcentagem DE um grupo ("73% dos pacientes", "2% das visitas") ou uma fração ("9 em cada 10": `valor` 9, `total` 10). Uma porcentagem de MUDANÇA (um aumento, uma queda, um desconto: "cresceu 12%", "40% a menos", "15% de desconto") não é parte de um todo, e o anel a desenharia como se fosse: vai na tela `numero`. Uma quantidade solta ("4.800 vendidos") também vai na `numero`; um dado que mora num objeto (uma hora, um ano, um prazo) vai na `objeto`. Um por vez. Só um número que a fala ou um documento do cliente dá; nunca invente o número nem a fonte. Há três visuais e a tela cheia: varie de um anel para o outro no mesmo vídeo e de um vídeo para o outro. Sobre a pessoa, "medidor" é o que menos cobre. `forma: "cheia"` quando o número é a ideia da frase inteira e nada mais precisa aparecer.

**Campos:**

- `valor`: a parte: uma porcentagem de 0 a 100 (o anel enche até ela); com `total`, a parte desse total (9, com `total` 10)
- `total`: o todo, quando o número não é porcentagem ("9 em cada 10": `valor` 9, `total` 10); o anel enche valor ÷ total (opcional)
- `valorEm`: o segundo em que o número é dito: o anel e a contagem pousam aí, com o som do pouso (fala:"setenta e três"). Sempre: sem ele pousam 1 s depois de entrar, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `casas`: casas depois da vírgula (opcional, padrão 0)
- `sufixo`: o que vem colado depois do número (padrão "%"; com `total`, nada: escreva " em 10") (opcional)
- `rotulo`: do que o número é uma parte, numa frase curta ("dos pacientes voltam")
- `detalhe`: uma segunda linha curta na cor da marca, que entra depois do pouso: quanto essa parte dá em unidades, com as palavras da fala ("200 vendas") (opcional)
- `fonte`: de onde vem, com as palavras do cliente (opcional; escreva inteiro: "Fonte: pesquisa de 2025")
- `visual`: "folha" (padrão): o cartão branco das telas de dados, o anel na cor da marca. "solto": sem cartão, um disco escuro com o anel, direto sobre a imagem. "medidor": meia-lua num cartão branco baixo, que cobre menos a pessoa (opcional)
- `forma`: "sobre" (padrão): um cartão sobre a imagem; "cheia": o anel grande toma o quadro, sobre o chão claro da marca, com o rótulo em letra grande embaixo (x, y e lado não a movem). Num vídeo sem gravação nem imagem por baixo (só o fundo da peça), use "cheia": um cartão pequeno num quadro vazio fica perdido (opcional)

**Peças:** `@numero` (Número, cor, fonte e sombra), `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `detalhe` (Detalhe, campo `detalhe`, cor, fonte e sombra), `fonte` (Fonte, campo `fonte`, cor, fonte e sombra)

**Prévia:** `src/telas/anel/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela anel --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"valor":73,"valorEm":"fala:\"...\"","rotulo":"dos pacientes voltam no retorno","detalhe":"quase 3 em cada 4"}'
```

## `arvore`: Árvore de passos

Um trabalho dividido em etapas e passos, com o check um por um: começa de perto no cartão da raiz (o ícone do programa e o nome do trabalho), a câmera recua e da raiz descem as linhas que abrem nos ramos; as colunas descem do desfoque em cascata, cada uma com o título, o ícone e os passos numerados; as linhas acendem na cor da marca e cada passo ganha o check na cor da sua coluna, no segundo em que a fala o diz. Deitado as colunas ficam lado a lado; em pé, uma embaixo da outra, com a câmera descendo atrás do check.

**Quando:** A fala conta como um trabalho se divide em partes e passos ("primeiro ele analisa o vídeo, depois corta, depois…", "a skill tem três etapas"): uma coluna por etapa (2 a 4), os passos na ordem da fala, cada um com a coluna dele e o segundo em que é dito (`em`). A raiz é o nome do trabalho e o programa que o faz (o logo é uma imagem do projeto, nunca desenhado de memória). De 4 a 8 s; com mais de 9 passos, divida em duas.

**Campos:**

- `programa`: { nome, logo, cor }: o programa do trabalho, o ícone no cartão da raiz. `logo` é o id de uma imagem do projeto; sem ele, o logo da conta; sem os dois, as iniciais do nome. `cor`: o fundo do ícone (#rrggbb)
- `chao`: "escuro" (padrão: a cor da marca quase preta) ou "claro" (papel)
- `raiz`: { titulo, rotulo }: o cartão do alto. `titulo`: o nome do trabalho (sem ele, o nome do programa); `rotulo`: a palavra pequena no canto ("SKILL", "v2") (opcional)
- `numero`: o número grande ao lado das colunas ("1", quando o vídeo mostra várias árvores) (opcional)
- `total`: a contagem embaixo do número, só deitado ("9 passos") (opcional)
- `colunas`: [{ titulo, cor, icone }]: as etapas, da esquerda para a direita (em pé, de cima para baixo), 2 a 4. `cor` "amarelo", "cinza", "roxo", "marrom", "vermelho", "verde", "azul" ou "marca" (sem ela: azul, verde, roxo, amarelo); `icone` um ícone da biblioteca
- `passos`: [{ texto, icone, coluna, em }]: os passos, na ordem da fala. `coluna`: o número da etapa, a partir de 1; `icone` (opcional) no fim da linha; `em`: o segundo do check (fala:"..."). Sem `em`, os checks seguem um ao outro a partir de `confereEm` (0,2 s na mesma coluna, 0,4 s ao mudar de coluna) e saem sem som: dê o `em` de cada passo. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `abreEm`: o segundo em que a câmera recua da raiz e a árvore abre (fala:"..."); sem ele, 0,2 s depois de a tela entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `confereEm`: o segundo do 1º check dos passos sem `em`; sem ele, 1,6 s depois de abrir. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `raiz` (Nome do trabalho, campo `raiz.titulo`, cor, fonte e sombra), `colunas.<n>` (Etapa, campo `colunas[].titulo`), `passos.<n>` (Passo, campo `passos[].texto`, sai da lista)

**Prévia:** `src/telas/arvore/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela arvore --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"programa":{"nome":"Atende"},"chao":"escuro","raiz":{"titulo":"Primeira consulta","rotulo":"ROTEIRO"},"numero":"1","total":"7 passos","colunas":[{"titulo":"Antes","cor":"azul","icone":"calendar"},{"titulo":"Na consulta","cor":"verde","icone":"pessoa"},{"titulo":"Depois","cor":"roxo","icone":"chat"}],"passos":[{"texto":"Confirma o horário","coluna":1,"icone":"clock","em":"fala:\"...\""},{"texto":"Manda o endereço","coluna":1,"icone":"local","em":"fala:\"...\""},{"texto":"Recebe o paciente","coluna":2,"em":"fala:\"...\""},{"texto":"Registra a anamnese","coluna":2,"icone":"documento","em":"fala:\"...\""},{"texto":"Faz a receita","coluna":2,"icone":"pill","em":"fala:\"...\""},{"texto":"Envia o resumo","coluna":3,"icone":"message","em":"fala:\"...\""},{"texto":"Marca o retorno","coluna":3,"icone":"repeat","em":"fala:\"...\""}],"abreEm":"fala:\"...\""}'
```

## `avisos`: Avisos que caem e empilham

Notificações soltas, sem cartão em volta: cada uma cai no seu segundo e empurra as outras para baixo. O cursor aperta a de cima, todas ganham o check em fila e a pilha vira um anel com o check e uma frase ("Tudo em dia").

**Quando:** A fala conta várias coisas que chegam ou cobram ao mesmo tempo (a dor: mensagens sem resposta, pedidos, cobranças) ou várias coisas que o produto resolveu sozinho (o resultado: pagamento recebido, consulta confirmada). De 2 a 5 avisos curtos, com os textos que a fala ou a tela do cliente dá. Para UMA mensagem com história, a `mensagem`. `lidoEm` e `resumo` só quando a fala diz que foi resolvido. Varie a `casca` entre os cartões do vídeo. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `saida`: como a pilha sai: "recolher" (padrão), "cair", "levado"
- `itens`: [{ titulo, texto, icone, em }]: do primeiro que chega ao último; `em` = o segundo em que cai (fala:"..."); `icone` da biblioteca (padrão: bell). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `lidoEm`: o segundo em que o cursor aperta o de cima: os avisos ganham o check, um depois do outro (opcional). O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `resumo`: a frase que fica no lugar da pilha quando tudo foi resolvido (opcional, com `resumoEm`)
- `resumoEm`: o segundo em que a pilha vira o anel com o check e a frase. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `itens.<n>` (Aviso, campo `itens[].titulo`, sai da lista)

**Prévia:** `src/telas/avisos/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela avisos --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","itens":[{"titulo":"Encomenda nova","texto":"2 tortas de limão","icone":"sacola","em":"fala:\"...\""},{"titulo":"Saiu para entrega","texto":"Rua das Flores, 120","icone":"pacote","em":"fala:\"...\""},{"titulo":"Pix recebido","texto":"R$ 96,00 da Carla","icone":"dinheiro","em":"fala:\"...\""},{"titulo":"Avaliação nova","texto":"5 estrelas do Paulo","icone":"estrela","em":"fala:\"...\""}],"lidoEm":"fala:\"...\"","resumo":"Manhã resolvida","resumoEm":"fala:\"...\""}'
```

## `barras`: Barras que crescem com a fala

Um cartão branco com um título e uma barra por valor: cada uma cresce quando a pessoa diz o valor dela. Em "linhas" as barras se medem pela maior; em "colunas" todas numa escala de 0 a 100, com a que importa na cor da marca.

**Quando:** A fala dá dois a quatro valores da mesma coisa: uma evolução (120 em janeiro, 480 em março) ou uma comparação (85% contra 20%). Só valores que a fala ou um documento do cliente dá, todos na mesma unidade.

**Campos:**

- `titulo`: o que as barras medem, curto (sai em caixa alta)
- `itens`: [{ texto, valor, em, destaque? }]: o nome curto da barra, o valor dela e quando é dito (fala:"palavras"); `destaque: true` (só em "colunas") põe a barra na cor da marca. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `orientacao`: "linhas" (padrão): uma sequência, cada barra em proporção ao maior valor, o número salta na palavra. "colunas": uma comparação de 0 a 100 (porcentagens), a barra cresce contando até o valor
- `prefixo`: o que vem antes de cada valor ("R$ ") (opcional)
- `sufixo`: o que vem depois de cada valor (" mil"; em "colunas" o padrão é "%") (opcional)
- `casas`: casas depois da vírgula, as mesmas em todos os valores: 1 escreve 7,0 e 7,3 (opcional; sem ele cada valor sai como é, 7 e 7,3)
- `fonte`: de onde os valores vêm, com as palavras do cliente (opcional)

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `itens.<n>` (Barra, campo `itens[].texto`, sai da lista), `fonte` (Fonte, campo `fonte`, cor, fonte e sombra)

**Prévia:** `src/telas/barras/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela barras --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"titulo":"Pedidos pelo aplicativo","itens":[{"texto":"Janeiro","valor":120,"em":"fala:\"...\""},{"texto":"Fevereiro","valor":260,"em":"fala:\"...\""},{"texto":"Março","valor":480,"em":"fala:\"...\""}]}'
```

## `busca`: Barra de busca

Uma barra de busca branca que digita o termo, letra por letra, e mostra as sugestões caindo embaixo.

**Quando:** Quando a pessoa fala do que se procura ou do nome de algo ("muita gente pesquisa…", o nome de um remédio, de um exame, de uma técnica): o termo é digitado no momento em que é dito. Ao lado da pessoa ou sobre um apoio, nunca por cima do rosto. Uma vez ou duas no vídeo, não mais.

**Campos:**

- `texto`: o que é digitado, como a pessoa diz ("citrato de clomifeno")
- `sugestoes`: 2 a 4 sugestões que começam pelo termo, do que a pessoa fala depois (opcional)
- `digitar`: quanto tempo leva para digitar, em segundos (opcional, padrão 1,2)

**Peças:** `texto` (Busca, campo `texto`, cor, fonte e sombra), `sugestoes.<n>` (Sugestão, campo `sugestoes[]`, sai da lista)

**Prévia:** `src/telas/busca/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela busca --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado esquerda --campos '{"texto":"citrato de clomifeno","sugestoes":["citrato de clomifeno para homens","citrato de clomifeno efeitos","citrato de clomifeno quanto tempo usar"]}'
```

## `cabos`: Cabos até o programa

As coisas que se juntam num programa, como chips coloridos com ícone, cada um com uma porta: de cada porta sai um cabo com o plugue na ponta, os cabos se curvam e convergem num nó que pulsa, um cabo só vai do nó ao ícone do programa e encaixa; a corrente na cor da marca corre dos chips ao ícone e a pílula de pronto ("Conectado") nasce embaixo dele.

**Quando:** A fala conta que várias coisas se ligam a um programa ou viram uma coisa só ("junto a iluminação, as sombras e os cortes numa skill", "conecto a agenda, o WhatsApp e o pagamento"): um chip por coisa, na ordem em que a fala diz. O programa e o logo são os do pedido (o logo é uma imagem do projeto, nunca desenhado de memória). `ligaEm` quando a fala diz o verbo (junta, liga, conecta), `pronto` quando ela diz que ficou pronto. Depois da `chat` com os mesmos chips, continua a ideia. De 3 a 5 s.

**Campos:**

- `programa`: { nome, logo, cor }: o programa que recebe os cabos. `logo` é o id de uma imagem do projeto (o logo oficial); sem ele, o logo da conta; sem os dois, as iniciais do nome. `cor`: o fundo do ícone (#rrggbb)
- `chao`: "escuro" (padrão: a cor da marca quase preta) ou "claro" (papel)
- `chips`: [{ texto, cor, icone }]: 2 a 6 coisas ligadas, em fila. `cor` "amarelo", "cinza", "roxo", "marrom", "vermelho", "verde", "azul" ou "marca"; `icone` um ícone da biblioteca, depois do texto
- `ligaEm`: o segundo em que os cabos começam a sair das portas (fala:"..."); chegam ao nó em ~1 s e ao ícone em ~1,8 s. Sem ele, 0,8 s depois de a tela entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `correnteEm`: o segundo em que a corrente corre dos chips ao ícone (fala:"..."); sem ele, 2 s depois de os cabos começarem. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `pronto`: a pílula de pronto embaixo do ícone, com o ponto verde ("Conectado", "Pronto") (opcional)
- `prontoEm`: o segundo em que a pílula nasce (fala:"..."); sem ele, 1 s depois da corrente. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/cabos/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cabos --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"programa":{"nome":"Atende"},"chao":"escuro","chips":[{"texto":"agenda","cor":"amarelo","icone":"calendar"},{"texto":"WhatsApp","cor":"verde","icone":"chat"},{"texto":"pagamento","cor":"roxo","icone":"wallet"},{"texto":"lembretes","cor":"cinza","icone":"bell"}],"ligaEm":"fala:\"...\"","pronto":"Conectado"}'
```

## `camera`: Painel de câmera

O painel de uma câmera numa cena escura: a prévia com a imagem do pedido, a escada de enquadramento (do aberto ao fechado, o degrau de agora aceso), o número do zoom que rola e o gráfico do zoom desenhado ao vivo. Cada momento da fala mexe em tudo junto: aproxima salta numa mola, afasta desce em meio segundo, corte é um degrau seco, com um balão no gráfico.

**Quando:** A fala explica um movimento de câmera ou de zoom na edição: "aqui a gente aproxima", "afasta pra mostrar o todo", "e corta seco", "o zoom acompanha a fala", "plano aberto, médio e fechado". A imagem é um quadro do vídeo do cliente (`ffmpeg -ss <s> -i <vídeo> -frames:v 1 projetos/<peça>/public/<nome>.jpg`), `foco` no rosto ou no que importa. Cada momento no segundo da palavra que o nomeia. Uma tela cheia de 3 a 6 s, sem a pessoa.

**Campos:**

- `imagem`: a imagem da prévia: o id de uma mídia do projeto (um quadro do vídeo do cliente)
- `foco`: { x, y }: para onde o zoom aproxima, em % da imagem (padrão o meio)
- `degraus`: [{ texto }]: os degraus da escada, 3 (no máximo 4), do mais aberto ao mais fechado ("Corpo", "Busto", "Rosto"); o aceso segue o zoom (padrão "Longe", "Meio", "Perto")
- `momentos`: [{ tipo, zoom, em, rotulo }]: o que a câmera faz, em ordem: `tipo` "aproxima" (mola), "afasta" (desce em 0,5 s) ou "corte" (degrau seco), `zoom` até quanto (1 a 3), `em` o segundo (fala:"..."), `rotulo` o balão no gráfico (padrão o tipo). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: o nome do número (padrão "Zoom")

**Peças:** `rotulo` (Nome do número, campo `rotulo`, cor, fonte e sombra), `degraus.<n>` (Degrau, campo `degraus[].texto`, sai da lista), `momentos.<n>` (Balão, campo `momentos[].rotulo`, sai da lista)

**Prévia:** `src/telas/camera/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela camera --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagem":"telas/foto/paisagem.jpg","foco":{"x":41,"y":50},"degraus":[{"texto":"Paisagem"},{"texto":"Céu"},{"texto":"Balão"}],"momentos":[{"tipo":"aproxima","zoom":1.7,"em":"fala:\"...\"","rotulo":"aproxima"},{"tipo":"afasta","zoom":1.2,"em":"fala:\"...\"","rotulo":"afasta"},{"tipo":"corte","zoom":2.3,"em":"fala:\"...\"","rotulo":"corte seco"}]}'
```

## `caminho`: Pasta, programa e resultado

De onde vem, quem trabalha e o que sai, numa linha: a pasta de onde saem os arquivos, a janela do programa que os lê e o cartão 9:16 do resultado. As três peças nascem apagadas e acendem; o ponteiro clica a pasta, ela estufa e abre e as folhas saltam; o conector tracejado acende na cor da marca; os documentos voam um a um em arco e somem dentro da janela, que se enche de linhas com o spinner no canto; o conector até o cartão acende com uma seta correndo, o cartão se monta em quadradinhos mostrando o resultado e a janela ganha o check verde. Deitado da esquerda para a direita; em pé de cima para baixo.

**Quando:** A fala conta um caminho de três passos: os arquivos de algum lugar, um programa que trabalha com eles, um resultado ("peguei a pasta de prompts, o programa leu tudo e saiu o vídeo"). A pasta leva o nome que a fala diz; o programa e o logo são os do pedido (o logo é uma imagem do projeto, nunca desenhado de memória); o resultado é uma imagem do projeto (um quadro do vídeo pronto, a arte) e/ou um título curto. `abreEm` quando a fala chega à pasta, `mostraEm` quando ela diz o resultado. De 3 a 5 s.

**Campos:**

- `chao`: "escuro" (padrão: a cor da marca quase preta) ou "claro" (papel)
- `pasta`: { nome }: o nome embaixo da pasta ("prompts", "exames") (opcional)
- `programa`: { nome, logo, cor }: o programa da janela, o nome e o ícone no alto dela. `logo` é o id de uma imagem do projeto; sem ele, o logo da conta; sem os dois, as iniciais do nome. `cor`: o fundo do ícone (#rrggbb)
- `documentos`: quantos documentos voam da pasta para a janela, de 2 a 6 (padrão 4)
- `resultado`: { imagem, titulo }: o que o cartão 9:16 mostra quando se monta. `imagem`: o id de uma imagem do projeto (cobre o cartão); `titulo`: até 4 palavras embaixo, por cima da imagem (sem imagem, sobre a cor da marca)
- `abreEm`: o segundo em que o ponteiro clica a pasta e ela abre (fala:"..."); os documentos voam 0,6 s depois. Sem ele, 0,8 s depois de a tela entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `mostraEm`: o segundo em que o cartão se monta com o resultado (fala:"..."); o check da janela vem 0,7 s depois. Sem ele, 2,2 s depois de a pasta abrir. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `pasta` (Nome da pasta, campo `pasta.nome`, cor, fonte e sombra), `resultado` (Título do resultado, campo `resultado.titulo`, cor, fonte e sombra)

**Prévia:** `src/telas/caminho/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela caminho --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"chao":"escuro","pasta":{"nome":"exames"},"programa":{"nome":"Atende"},"documentos":4,"resultado":{"titulo":"Resumo pronto"},"abreEm":"fala:\"...\"","mostraEm":"fala:\"...\""}'
```

## `canal`: Canal que abre

Um chip pequeno no canto de cima com o disco do canal, o nome e a conta subindo; no segundo pedido ele VIRA o painel do canal: o disco voa pro alto e vira o cabeçalho, o chão escuro sobe por cima da gravação, entram o player com um vídeo do cliente tocando, a tira com os outros vídeos e o cartão com a conta, que corre rápido e freia no fim. Até abrir, a pessoa continua no quadro.

**Quando:** Quando a fala apresenta o canal ou o perfil de alguém com um número ("um canal de 12 mil seguidores", "meu perfil tem 35 vídeos"): o cartão entra no nome, `abreEm` na palavra do número. Os vídeos do canal são vídeos que o cliente mandou; sem eles o player mostra o degradê da marca. Os números são os que o cliente disse ou escreveu, nunca inventados.

**Campos:**

- `nome`: o nome do canal ou do perfil; sem ele, o nome da marca
- `numero`: a conta (12 em "12 mil seguidores"): sobe no chip e corre de novo no cartão
- `unidade`: a casa da conta: "mil", "mi" (opcional)
- `rotulo`: o que se conta: "seguidores", "inscritos" (opcional)
- `videos`: quantos vídeos o canal tem, na segunda linha do cartão (opcional)
- `itens`: os vídeos do canal [{ midia }]: o primeiro toca no player, os outros (até 5) ficam na tira embaixo dele
- `foto`: a foto do perfil no disco (opcional; sem ela, a primeira letra do nome na cor da marca)
- `abreEm`: o segundo em que o chip vira o painel; sem ele, 0,85 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/canal/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela canal --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"nome":"Clínica Prado","numero":12,"unidade":"mil","rotulo":"seguidores","videos":35,"abreEm":"fala:\"...\""}'
```

## `capitulos`: Capítulos do vídeo

Para um vídeo longo: um trilho fino no alto com um segmento por capítulo (o atual enche com o tempo) e, quando um capítulo começa, uma pílula branca com o número e o título dele por um instante.

**Quando:** Um vídeo de 2 minutos ou mais com partes claras (o problema, a causa, a solução, a prova, a oferta). UM cartão só, do começo ao fim do vídeo, com 3 a 8 capítulos de título curto (até 20 letras). A pílula de um capítulo fica 1,7 s no lugar do cartão: ponha o primeiro cartão do capítulo depois dela. O capítulo que começa junto com o cartão não ganha pílula (ali está a abertura). O capítulo que abre com uma tela cheia (uma `lamina`, uma `cena`: ela entra junto com o capítulo ou enquanto a pílula ficaria) também não: a tela cheia abre o capítulo sozinha.

**Campos:**

- `itens`: os capítulos em ordem: [{ titulo, em }]; `em` = quando a fala entra nele (fala:"aqui vem o problema"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `trilho`: false: sem o trilho no alto, só a pílula de cada capítulo (opcional)
- `segura`: quantos segundos a pílula de um capítulo fica (opcional, padrão 1,7)
- `marca`: true: o selo da conta no canto do painel, o vídeo todo (opcional, padrão sem: nada fica fixo na tela sem o pedido pedir; só existe no YouTube com gravação em pé, onde o capítulo atual fica no alto do painel e a pílula dele descansa no meio do painel quando não há cartão)

**Peças:** `itens.<n>` (Capítulo, campo `itens[].titulo`, sai da lista), `marca` (Selo da marca, campo `marca`)

**Prévia:** `src/telas/capitulos/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela capitulos --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"itens":[{"titulo":"A pimenta","em":"fala:\"...\""},{"titulo":"O problema","em":"fala:\"...\""},{"titulo":"Como é feito","em":"fala:\"...\""},{"titulo":"O que vem na caixa","em":"fala:\"...\""}]}'
```

## `carimbo`: Carimbo num papel

Um papel branco com um rótulo pequeno e um texto; na palavra dita, um risco passa pelo texto (quando pedido) e um carimbo cai e bate nele, com o som do carimbo: REMOVIDO, APROVADO, PROIBIDO, MITO, VERDADE.

**Quando:** A fala diz que uma coisa MUDOU DE ESTADO por uma decisão ou um veredito: um órgão tirou um aviso da bula, uma lei proibiu, um produto foi aprovado, um mito caiu, um estoque esgotou ("o FDA tirou da bula", "foi aprovado pela Anvisa", "isso é mito"). Não é a garantia do negócio (essa é a `selo`) nem uma ideia-chave da fala (a `destaque`). Só o que a fala ou um documento do cliente dá: nunca invente o órgão nem a decisão. O texto até 40 letras, o carimbo até 12.

**Campos:**

- `rotulo`: a linha pequena em cima, o que o papel é ("Bula da testosterona · FDA") (opcional)
- `texto`: o que recebe o carimbo, com as palavras da fala ("Risco de infarto")
- `carimbo`: a palavra do carimbo, curta ("Removido", "Aprovado", "Mito"; sai em caixa alta)
- `cor`: "vermelho" (padrão: o que caiu, foi proibido ou removido), "verde" (aprovado, verdade), "marca" ou "cinza" (opcional)
- `riscar`: true: um risco passa pelo texto antes de o carimbo bater (o que deixou de valer) (opcional)
- `carimboEm`: o segundo em que a pessoa diz a mudança: o carimbo bate aí, com o som (fala:"tirou"). Sempre: sem ele bate 1 s depois de o papel entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `texto` (Texto, campo `texto`, cor, fonte e sombra), `carimbo` (Carimbo, campo `carimbo`, cor, fonte e sombra)

**Prévia:** `src/telas/carimbo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela carimbo --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"Bula do produto · Anvisa","texto":"Uso proibido em crianças","carimbo":"Removido","cor":"vermelho","riscar":true,"carimboEm":"fala:\"...\""}'
```

## `cartao`: Cartão simples

Uma frase curta num cartão escuro com um ponto na cor da marca. É o cartão que a pessoa põe à mão no editor (ela arrasta, muda o tamanho, escreve por cima).

**Quando:** um aviso curto, um nome, um lembrete: uma frase só, que não pede lista nem destaque

**Campos:**

- `texto`: a frase (uma quebra de linha no texto vira uma linha nova)
- `lado`: onde fica sem o editor dizer (padrão "embaixo")

**Peças:** `@ponto` (Ponto), `texto` (Texto, campo `texto`, cor, fonte e sombra)

**Prévia:** `src/telas/cartao/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cartao --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado embaixo --campos '{"texto":"Agende pelo link da bio"}'
```

## `cartas`: Cartas que viram

De 2 a 6 cartas de verso para cima numa cena escura, que viram uma a uma com a fala (0,3 s, a carta sobe e assenta). A frente é creme, com o número num selo escuro no alto, um ícone grande no meio e a etiqueta escura embaixo; ou uma imagem (foto ou vídeo) de ponta a ponta com o rótulo branco embaixo. A que acabou de virar fica em foco e as outras escurecem. No visual com brilho, toda carta tem um fio grosso e um halo na cor do brilho. Com a pessoa recortada na frente no mesmo tempo, as cartas sobem, nenhuma escurece e todas ficam um pouco desfocadas, atrás dela.

**Quando:** A fala ENUMERA de 2 a 6 coisas, uma por vez, e cada uma é uma ideia curta com um ícone ou uma imagem: "três coisas: luz, som e enquadramento", "primeiro…, segundo…, terceiro…", os passos de um método, as formas de um produto. Cada `viraEm` na palavra da coisa. Uma tela cheia que fica até a última virar + 1 s. Sozinha, sem a pessoa. Com ela na frente (`projeto pessoa por --frente` no mesmo tempo, enquadramento.md 6b): a pessoa continua falando e as cartas acendem atrás dela; dê a cada carta uma imagem (`midia`: uma foto da coisa dita, do banco ou do cliente) e a câmera perto do rosto. Para itens com texto longo ou números, a `lista` ou os `chips`.

**Campos:**

- `itens`: [{ icone, rotulo, viraEm, midia }]: as cartas, de 2 a 6, na ordem da fala: o ícone (um nome da lista), o rótulo curto (1 a 3 palavras), o segundo em que vira (fala:"..."; sem ele, uma a cada 0,6 s) e, se quiser, a imagem da carta (`midia`: o id de uma foto ou de um vídeo em midias; ela enche a carta no lugar do ícone e do selo). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `numero`: o número no selo de cada carta (padrão sim; não = só o ícone e o rótulo)

**Peças:** `itens.<n>` (Carta, campo `itens[].rotulo`, sai da lista)

**Prévia:** `src/telas/cartas/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cartas --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"itens":[{"icone":"sun","rotulo":"A luz","viraEm":"fala:\"...\""},{"icone":"mic","rotulo":"O som","viraEm":"fala:\"...\""},{"icone":"video","rotulo":"O quadro","viraEm":"fala:\"...\""}]}'
```

## `cartoes_foto`: Cartões de foto

Numa mesa branca, cada coisa que a fala cita chega num cartão branco com foto ou vídeo, e as que já estavam se rearrumam para dar lugar (1 grande, 2 empilhados, 2 em cima e 1 embaixo, 4 em grade). O nome ou o logo da empresa abre no pé do cartão. Com `dinheiroEm`, os cartões sobem e maços de dinheiro caem e empilham embaixo (ou poucas notas soltas, para um preço baixo).

**Quando:** A fala CITA coisas do mundo: empresas ("as gigantes da tecnologia": o cartão com a foto do produto e o logo de cada uma), as partes de um aparelho ("câmera, sensores e GPS"), um componente, lugares. Cada cartão entra na palavra dele. `dinheiroEm` na palavra do dinheiro ("bilhões", "caro": maços; "barato", "simples": `dinheiro: "notas"`). As fotos são de verdade e do assunto (`banco`, `acervo`, a internet), nunca o degradê. Tela cheia de 3 a 6 s. Um logo que não veio não se inventa: vai o nome em `texto`.

**Campos:**

- `itens`: de 1 a 4 cartões, na ordem da fala: { midia, texto, logo, em, nomeEm, inicio, troca, trocaEm }. `midia`: a foto ou o vídeo; `texto`: o nome no pé (até umas 24 letras); `logo`: o logo da empresa no lugar do nome (uma imagem do projeto); `em`: quando chega; `nomeEm`: quando o pé abre; `inicio`: o segundo do arquivo em que o vídeo começa; `troca` e `trocaEm`: outra foto no mesmo cartão. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `dinheiro`: "macos" (padrão: maços empilham até virar um bloco) ou "notas" (três notas soltas: um preço baixo)
- `dinheiroEm`: o segundo em que o dinheiro cai (fala:"bilhões"); sem ele, não há dinheiro (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `itens.<n>` (Nome, campo `itens[].texto`, sai da lista)

**Prévia:** `src/telas/cartoes_foto/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cartoes_foto --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"itens":[{"midia":"telas/foto/paisagem.jpg","texto":"Turismo","em":"fala:\"...\"","nomeEm":"fala:\"...\""},{"midia":"telas/isolar/foto.jpg","texto":"Tecnologia","em":"fala:\"...\"","nomeEm":"fala:\"...\""}],"dinheiroEm":"fala:\"...\""}'
```

## `celular`: Celular com vídeo

Um celular em pé com o vídeo do cliente enchendo a tela e a interface de uma rede por cima (o @ embaixo, curtir, comentar e enviar na coluna da direita, sem a marca de nenhuma rede). No segundo de cada item o clipe troca num corte seco e faíscas na cor da marca estouram em volta do aparelho.

**Quando:** Quando a fala fala do que se posta ("esse vídeo bombou", "posta assim", "o Reels que trouxe 30 pacientes"): o aparelho mostra o vídeo do cliente como ele aparece na rede. Um item por vídeo, cada um entrando na palavra que o apresenta. Fica no meio; põe `--escurece` quando ele é o assunto do quadro.

**Campos:**

- `itens`: os vídeos (ou imagens) do cliente que passam na tela [{ midia, em }]: cada um entra no seu `em` com uma leva de faíscas. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `perfil`: o @ da interface; sem ele, o nome da marca

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/celular/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela celular --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"itens":[{"em":"fala:\"...\""},{"em":"fala:\"...\""}],"perfil":"@clinicaprado"}'
```

## `cena`: Cena desenhada

Um palco de tela cheia e, nele, peças desenhadas em código, num de cinco jeitos de desenhar (objetos com volume e luz, papel recortado, traço de caneta, letreiros de neon, cartaz de blocos de cor): uma fachada, um celular com conversa, um painel, um número, um funil, moedas… Cada peça entra na palavra que a diz e continua viva (flutua, pisca, gira). Um vídeo inteiro de cenas desenhadas é uma fila destes cartões, um por ideia.

**Quando:** A fala explica uma ideia que não tem imagem real (um processo, um antes e depois, uma conta, uma conversa) ou o pedido pede desenho. Uma ideia por cena, de 3 a 7 s; o tom segue a fala (um alerta, um peso, a noite: "escuro"; o dia, a solução: "claro"). Duas cenas coladas (uma acaba onde a outra começa) passam sozinhas: o mesmo tom funde, tom diferente corta, `mergulho` voa para dentro de um ponto. Todo número, preço ou nome nas peças vem da fala ou do pedido; um valor que não é do cliente pede o aviso de valores ilustrativos (tela `perfil`, campo `nota`). O `jeito` é do VÍDEO, não da cena: escolha um antes da primeira cena, pelo assunto e pela marca, e escreva o mesmo em todas (cenas com jeitos diferentes são ERRO do `projeto conferir`; o vídeo sai inteiro no da primeira). Antes de desenhar, `node src/telas/cena/cenas.mjs <projeto.json>` lista cada peça com a caixa dela e avisa do que não cabe.

**Campos:**

- `jeito`: o jeito de desenhar do vídeo inteiro, o mesmo em todas as cenas. As peças, os campos e os lugares são os mesmos em todos; muda o material, o traço, o fundo, a letra e como cada peça entra. "estudio": objetos com volume, luz e sombra, num estúdio (a noite com um cone de luz e poeira, ou o papel com uma grade); sóbrio, de produto. "recorte": papel recortado; cada peça é um recorte com a borda branca do papel, sobre morros de cartolina nas cores da marca, com sol ou lua; as peças caem e assentam em poses, como animação de mesa; acolhedor, artesanal. "traco": desenho de caneta; contorno preto grosso que treme, cores chapadas, sombra dura na cor da marca, papel com retícula; as peças saltam com um tranco; direto, bem-humorado. "neon": a noite de uma rua; parede de tijolo, peças escuras com um tubo de luz em volta nas duas cores da marca, letras que são letreiros; as peças acendem piscando; noturno, de bar, de show, de tecnologia. "chapado": um cartaz; o fundo é a cor da marca com formas geométricas grandes, as peças são blocos de cor sem degradê com uma sombra reta e longa; entram deslizando de lado; forte, gráfico, de campanha. Sem o campo, "estudio"
- `tom`: "escuro" (a noite) ou "claro" (o dia), o padrão é "escuro". Cada jeito tem o seu fundo para cada um: no "estudio", o cone de luz quente com poeira ou o papel com uma grade clara; no "recorte", o céu de noite com lua ou a cartolina clara com sol; no "traco", o papel escuro ou o claro; no "chapado", a cor da marca escurecida ou clareada; no "neon" os dois são a parede à noite
- `pecas`: as peças, cada uma { tipo, x, y, em, … }: x e y são o centro dela no palco de 1000 × 1000 unidades (0,0 = alto à esquerda; deixe a caixa entre y 40 e 960); `em` é a palavra que a diz. Toda peça aceita ainda `escala` (1 = o tamanho dela), `saiEm` (sai antes do fim da cena), `parado` (true: não flutua), `mudo` (true: sem o som dela) e `doCliente` (true: o número que ela mostra é do cliente). Os tipos e os campos de cada um estão em `pecas` deste tela.json. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `chao`: onde fica o chão no palco escuro (a poça de luz), em unidades (opcional, padrão 860)
- `foco`: para onde a câmera aproxima devagar durante a cena: { x, y } (opcional, padrão o meio do palco)
- `mergulho`: no fim a câmera mergulha neste ponto ({ x, y }: uma etiqueta, um número) e a cena seguinte, colada e do mesmo tom, abre dele (opcional)
- `capa`: true: a primeira peça já está pousada no primeiro quadro da cena. Na primeira cena de um vídeo, para o quadro 0 (a capa) nunca ser um palco vazio (opcional)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/cena/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cena --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"tom":"escuro","capa":true,"pecas":[{"tipo":"fachada","x":400,"y":470,"escala":0.8,"em":"fala:\"...\"","placa":"PADARIA","acendeEm":"fala:\"...\""},{"tipo":"calendario","x":790,"y":690,"em":"fala:\"...\"","paginas":[{"texto":"SEG"},{"texto":"SEX","em":"fala:\"...\""}],"rotulo":"até sexta"},{"tipo":"etiqueta","x":300,"y":392,"escala":0.9,"em":"fala:\"...\"","topo":"LOTE","texto":"01","cor":"marca"}]}'
```

## `chat`: Pedido num chat

A janela de chat de um programa, redesenhada (nunca um print): o logo do programa no alto e o compositor embaixo. O arquivo pode chegar arrastado pela mão (a barra ganha o contorno tracejado de soltar e vira o compositor com o anexo); o pedido é digitado no tempo da fala, com marca-texto atrás das palavras pedidas e as palavras-chave virando chips coloridos com ícone no meio da linha; a câmera chega perto e segue o cursor de texto; ao enviar, o texto sobe e some, o balão aparece e, se quiser, a resposta do programa com o spinner.

**Quando:** A fala conta o que se pede a um programa ("eu mando o vídeo e peço…", "escrevo pra IA…"): `texto` é o pedido dito, com *asteriscos* no trecho que a fala destaca; cada palavra-chave que a fala enumera vira um chip (`chips`, cada um no segundo em que é dita). O programa, o logo e o arquivo são os do pedido (o logo é uma imagem do projeto, nunca desenhado de memória). `enviaEm` quando a fala diz "enviei", "mando", e `resposta` quando ela diz o que o programa faz em seguida. De 3 a 6 s.

**Campos:**

- `programa`: { nome, logo, cor }: o programa do chat. `logo` é o id de uma imagem do projeto (o logo oficial que veio no pedido ou que você trouxe), mostrado no alto da janela; sem ele, o logo da conta; sem os dois, as iniciais do nome. `cor`: o fundo do ícone pequeno da resposta (#rrggbb)
- `chao`: "escuro" (padrão: a cor da marca quase preta) ou "claro" (papel)
- `anexo`: { nome, tipo, rotulo, detalhe, cor }: o arquivo anexado ao pedido (opcional). `tipo`: "video", "imagem", "documento" (padrão), "audio", "planilha" ou "pdf"; `rotulo`: até 8 letras no pé da folha ("MP4"); `detalhe`: a linha de baixo ("MP4 · 0:58"); `cor`: a da folha (#rrggbb)
- `anexoEm`: o segundo em que a mão SOLTA o arquivo na barra (fala:"..."); ela o traz do alto em 1,2 s. Sem ele, o anexo já está no compositor desde o começo. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `texto`: o pedido digitado, como foi dito; *entre asteriscos* o trecho com o marca-texto atrás (opcional)
- `chips`: [{ palavra, cor, icone, em }]: as palavras do `texto` que viram chips, na ordem em que aparecem nele. `palavra` como está no texto (pode ser mais de uma), `cor` "amarelo", "cinza", "roxo", "marrom", "vermelho", "verde", "azul" ou "marca", `icone` um ícone da biblioteca, `em` o segundo em que a fala diz a palavra (a digitação anda até ela nesse segundo). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `digitaEm`: o segundo em que começa a digitar (fala:"..."); sem ele, 0,4 s depois de a tela entrar (ou de o anexo chegar). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `digitar`: quantos segundos a digitação leva (sem ele, ~26 letras por segundo); os chips com `em` mandam no meio do caminho
- `enviaEm`: o segundo em que o pedido é enviado: o botão afunda, a mensagem sai da caixa e vira o balão da conversa (fala:"..."). Sem ele, o pedido fica no compositor. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `resposta`: a linha do programa depois de enviar, ao lado do spinner ("Criando…", "Analisando o vídeo…") (opcional)
- `dica`: o texto apagado do compositor vazio ("Pergunte qualquer coisa") (opcional)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/chat/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela chat --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"programa":{"nome":"Atende"},"chao":"escuro","anexo":{"nome":"consulta-gravada.mp4","tipo":"video","rotulo":"MP4","detalhe":"MP4 · 0:58"},"anexoEm":"fala:\"...\"","texto":"Resuma *os pontos principais* desta consulta em um vídeo curto","chips":[{"palavra":"vídeo curto","cor":"roxo","icone":"video","em":"fala:\"...\""}],"digitaEm":"fala:\"...\"","enviaEm":"fala:\"...\"","resposta":"Criando…","dica":"Pergunte qualquer coisa"}'
```

## `chips`: Pílulas que entram com a fala

Pílulas empilhadas, sem cartão em volta, cada uma entrando quando é dita.

**Quando:** Dados soltos que vão se somando: os números de um estudo, as características de algo, o passo a passo de como algo age. Mais leve que a lista.

**Campos:**

- `titulo`: a etiqueta pequena em cima (opcional)
- `itens`: [{ texto, em, icone? }]: o texto curto e o segundo em que é dito. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `icone`: "ponto" (padrão), "numero", "check", "x", "alerta"
- `tom`: sem dizer, segue o CHÃO: sobre a gravação as pílulas soltas, empilhadas, escuras ("escuro"); sobre uma tela clara e no painel claro do YouTube em pé, o cartão branco ("claro"). "claro": UM cartão branco com o `titulo` grande no meio e as pílulas lado a lado, cada uma com um check na cor da marca (o cartão dos vídeos de vendas: o nome do produto e o que ele tem) (opcional)

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `itens.<n>` (Item, campo `itens[].texto`, sai da lista)

**Prévia:** `src/telas/chips/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela chips --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado esquerda --campos '{"titulo":"O estudo","itens":[{"texto":"400 participantes","em":"fala:\"...\""},{"texto":"6 meses de acompanhamento","em":"fala:\"...\""},{"texto":"Resultado: -15%","em":"fala:\"...\"","icone":"check"}]}'
```

## `chuva`: Chuva

Muitas coisas iguais caindo pelo quadro inteiro, em profundidade: as de longe pequenas e desfocadas, as de perto grandes, rápidas e fora de foco, todas girando em 3D (a nota vira e plana; a moeda e o comprimido caem pesados). Chove uma nota de dinheiro, moeda, comprimido, cápsula, confete, um desenho dos adesivos, ou qualquer imagem sem fundo. Com a pessoa recortada na frente no mesmo tempo (projeto pessoa por --frente), parte cai atrás dela e parte na frente.

**Quando:** Quando o cliente pede ("faça chover X": X é o que chove; sem desenho pronto, uma imagem sem fundo de X) ou quando a fala diz MUITO de uma coisa que se vê: dinheiro entrando ("faturei 100 mil", "chovendo cliente"), uma comemoração (confete), um exagero de remédio (comprimidos). Uma chuva por vídeo, de 1,5 a 4 s, a partir da palavra; nunca de enfeite. Ela é uma das poucas coisas que passam pelo rosto (as outras: o cartão no meio com a pessoa desfocada e o título com brilho da abertura). Para cair atrás e na frente dela: projeto pessoa por --em <o mesmo em> --ate <o mesmo ate> --frente --entra 0 --sai 0 (~17 s de máquina por segundo); sozinha no tempo dela (outro cartão ali ficaria atrás da pessoa).

**Campos:**

- `coisa`: "nota" (padrão: uma nota de dinheiro verde, de nenhum país), "moeda", "comprimido", "capsula" (na cor da marca), "confete" (nas cores da marca), ou um desenho dos adesivos: "brilho", "estrela", "coracao", "camera", "foguete", "raio", "trofeu"
- `imagem`: uma imagem sem fundo (PNG) que chove no lugar do desenho: o que o pedido trouxe, do banco, ou feita com a ferramenta imagem (opcional)
- `quantidade`: "pouca" (~10 no quadro), "media" (padrão, ~18) ou "muita" (~30)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/chuva/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela chuva --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"coisa":"nota","quantidade":"media"}'
```

## `citacao`: Citação entre aspas

Um cartão branco com as aspas na cor da marca, o que a pessoa disse em letra serifada (um trecho pode ser pintado pelo marca-texto), e embaixo quem disse, o que é e onde disse.

**Quando:** A fala cita o que outra pessoa disse (um especialista, um cliente, uma autoridade). As palavras dela como estão no documento ou na fala do cliente, com o nome; nunca a foto, nunca uma frase inventada.

**Campos:**

- `texto`: o que a pessoa disse (até o trecho marcado, quando há um)
- `marcado`: o trecho que o marca-texto pinta (opcional)
- `depois`: o resto da frase depois do trecho marcado (opcional)
- `marcadoEm`: o segundo em que o trecho é citado: o marca-texto passa aí (opcional; sem ele o trecho não é pintado). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `nome`: quem disse
- `cargo`: o que a pessoa é ("Presidente da associação") (opcional)
- `fonte`: onde ou quando disse ("em entrevista, 2025") (opcional)
- `grande`: true: sem cartão, a frase em letra grande e grossa, as aspas na cor da marca; cada palavra entra (de cinza para acesa) quando é DITA (a ferramenta acha os segundos na fala e guarda em `palavrasEm`), e quando outra citação grande entra esta esmaece para cinza. A frase inteira vai em `texto`, com o trecho do marca-texto entre *asteriscos* ("*A agenda cheia* começa numa boa conversa."); `nome` é opcional; ponha o cartão ao lado do que a frase cita (`--x --y`: o centro do texto). Duas ou três citações grandes uma embaixo da outra mostram um padrão ("todas começam assim") (opcional)
- `palavrasEm`: com `grande`: o segundo em que CADA palavra de `texto` entra, na ordem ([{ "em": fala:"…" }, …], uma por palavra). Sem ele a ferramenta preenche pela fala; só escreva para mudar isso (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `acendeEm`: com `grande`: o segundo em que esta citação, esmaecida pela seguinte, volta a acender (a fala junta as duas: "você percebe o padrão") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `corpo`: com `grande`: o tamanho da letra, em % do lado menor do quadro (opcional, padrão 5,2)

**Peças:** `@aspas` (Aspas, cor, fonte e sombra), `@citacao` (Citação, cor, fonte e sombra), `nome` (Nome, campo `nome`, cor, fonte e sombra), `@quem` (Cargo e fonte, cor, fonte e sombra)

**Prévia:** `src/telas/citacao/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela citacao --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"Quem responde no mesmo dia","marcado":"vende o dobro","depois":"de quem deixa para depois.","marcadoEm":"fala:\"...\"","nome":"Marina Duarte","cargo":"Presidente da associação","fonte":"em entrevista, 2025"}'
```

## `colunas`: Colunas que enchem com a fala

Duas ou três colunas com o título numa pílula colorida no alto, que ficam do começo ao fim; cada item é uma imagem (o produto sem fundo) que aparece grande perto da pessoa quando é dito e, na resposta, voa para a coluna dele e fica pequeno lá. No fim as colunas mostram todos.

**Quando:** Quase nunca: a série julgada uma por uma ("compro / não compro", "pode / não pode", "mito / verdade") vai em blocos separados, uma tela `pilula` por coluna e um por cima por item com o movimento dele (`sobre por --vai … --grupo …`), para o cliente trocar, mover e apagar cada um. Este cartão desenha tudo junto e o cliente não mexe item por item: só quando o pedido quer o quadro pronto de uma vez. Os itens são IMAGENS do projeto (o produto de verdade, recortado sem fundo), nunca um quadro cortado de outro vídeo. De 2 a 12 itens; um cartão só do primeiro item até o fim.

**Campos:**

- `colunas`: [{ titulo, cor? }]: de 2 a 3 colunas, da esquerda para a direita. `titulo` curto, em maiúsculas na tela ("NÃO COMPRO"); `cor`: "laranja", "verde", "vermelho", "azul", "marca" ou "cinza" (padrão: laranja, verde, azul)
- `itens`: [{ midia, coluna, em, vaiEm }]: cada item, na ordem da fala. `midia`: o id de uma imagem do projeto (de fundo transparente); `coluna`: o número dela, a partir de 1 (1 = a da esquerda); `em`: quando o item é dito e aparece grande (fala:"Parmalat"); `vaiEm`: quando ele voa para a coluna, na resposta (fala:"compro"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `lado`: de que lado da pessoa o item aparece grande: "direita" (padrão), "esquerda", "centro", "embaixo"; o rosto fica livre
- `altura`: até onde as imagens das colunas cabem sem diminuir, em % da altura do quadro (padrão 30 no celular, 42 no YouTube): acima do rosto da pessoa; com muitos itens elas encolhem para caber (opcional)
- `tamanhoDosItens`: o tamanho das imagens nas colunas, em % do que cabe (padrão 100, de 40 a 300), todas juntas: maiores, as colunas descem (opcional). O x e o y do cartão são o meio do alto das colunas: mova o cartão para tirá-las de cima do rosto

**Peças:** `colunas.<n>` (Coluna, campo `colunas[].titulo`), `itens.<n>` (Item, campo `itens[].midia`, sai da lista)

**Prévia:** `src/telas/colunas/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela colunas --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado direita --campos '{"colunas":[{"titulo":"Evite","cor":"laranja"},{"titulo":"Pode","cor":"verde"}],"itens":[{"midia":"telas/colunas/refrigerante.png","coluna":1,"em":"fala:\"...\"","vaiEm":"fala:\"...\""},{"midia":"telas/colunas/maca.png","coluna":2,"em":"fala:\"...\"","vaiEm":"fala:\"...\""},{"midia":"telas/colunas/rosquinha.png","coluna":1,"em":"fala:\"...\"","vaiEm":"fala:\"...\""},{"midia":"telas/colunas/agua.png","coluna":2,"em":"fala:\"...\"","vaiEm":"fala:\"...\""},{"midia":"telas/colunas/brocolis.png","coluna":2,"em":"fala:\"...\"","vaiEm":"fala:\"...\""}]}'
```

## `comentar`: Comenta a palavra

Um cartão branco com "Comenta" e um campo na cor da marca onde a palavra pedida se digita, letra por letra, quando é dita; com ela inteira, uma seta desce apontando os comentários.

**Quando:** A fala pede um comentário com uma palavra ("comenta AGENDA que eu te mando o link"). No fim do vídeo, uma vez. A palavra é a que a fala diz, em maiúsculas, até 12 letras. Só num vídeo que vai para uma rede com comentários (Reels, Feed, YouTube).

**Campos:**

- `rotulo`: o que vem antes da palavra, como a fala diz ("Comenta", "Escreve aqui embaixo")
- `palavra`: a palavra pedida ("AGENDA")
- `digitarEm`: o segundo em que a palavra é dita: ela começa a se digitar aí (fala:"agenda"). Sem ele, 0,4 s depois de o cartão entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `nota`: a linha embaixo, o que a pessoa ganha ("que eu te mando o link") (opcional)
- `notaEm`: quando a linha de baixo entra (opcional; sem ele, entra com o cartão). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Chamada, campo `rotulo`, cor, fonte e sombra), `palavra` (Palavra, campo `palavra`, cor, fonte e sombra), `nota` (Nota, campo `nota`, cor, fonte e sombra), `@seta` (Seta, cor e fundo)

**Prévia:** `src/telas/comentar/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela comentar --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"Comenta","palavra":"AGENDA","digitarEm":"fala:\"...\"","nota":"que eu te mando o link","notaEm":"fala:\"...\""}'
```

## `comparar`: Comparar e julgar

Dois cartões em pé lado a lado, com um vídeo ou uma imagem cada. Os dois aproximam no assunto; no segundo do julgamento o vencedor ganha um halo dourado e brilhinhos que piscam em volta, e o outro perde a cor até o cinza. A cor diz quem ganhou, sem texto.

**Quando:** Quando a fala compara duas coisas e diz qual é a boa: o original e a cópia, o antes e o depois, o certo e o errado. `julgaEm` na palavra do veredito ("esse é o original", "esse funciona"). Ponha o cartão com `--escurece`: a pessoa atrás escurece e desfoca.

**Campos:**

- `itens`: os dois cartões, da esquerda para a direita [{ midia, palavra }]: o vídeo (ou a imagem) e uma palavra curta opcional
- `vencedor`: "esquerda" (padrão) ou "direita": quem fica dourado
- `julgaEm`: o segundo do veredito; sem ele, 0,4 s depois de o cartão entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/comparar/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela comparar --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"itens":[{"palavra":"original"},{"palavra":"cópia"}],"vencedor":"esquerda","julgaEm":"fala:\"...\""}'
```

## `conexoes`: Cidades ligadas no mapa

O contorno de verdade de um país e um arco que sai da cidade de origem para cada cidade dita; no alto, a soma cresce a cada chegada. Com as cidades todas numa região só, o mapa já nasce perto dela. Num painel ou no quadro inteiro.

**Quando:** A fala diz que uma coisa saiu de um lugar e chegou a VÁRIOS: pacientes que vêm de outras cidades, vendas por estado, unidades, entregas ("vem gente de Londrina, de Curitiba, de Santos"). Uma cidade por item, cada `em` na palavra dela. `valor` só com o número que a fala, um documento ou o cliente dá: a soma é feita dos `valor`, e sem nenhum o mapa fica sem número. `lat` e `lon` são as da cidade de verdade (confira; sem certeza, deixe a cidade fora). Um país ou uma cidade só é a `pais`; o caminho pelas ruas é o `mapa`.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `pais`: o código do país em duas letras (ISO: "BR", "PT", "US")
- `rotulo`: a linha pequena do alto ("Em 2026") (opcional)
- `unidade`: o que a soma conta ("pacientes") (opcional)
- `embaixo`: a linha embaixo da soma (padrão: o nome do país)
- `origem`: { cidade, lat, lon, valor?, em? }: de onde os arcos saem; sem ela, só os pontos
- `itens`: [{ cidade, lat, lon, valor, em }]: até 8 cidades, na ordem da fala; o arco CHEGA no `em`. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `@numero` (Soma, cor, fonte e sombra), `embaixo` (Linha de baixo, campo `embaixo`, cor, fonte e sombra), `origem.cidade` (Cidade de origem, campo `origem.cidade`, cor, fonte e sombra), `itens.<n>` (Cidade, campo `itens[].cidade`, sai da lista)

**Prévia:** `src/telas/conexoes/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela conexoes --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"pais":"BR","rotulo":"Neste ano","unidade":"pacientes","origem":{"cidade":"São Paulo","lat":-23.55,"lon":-46.63,"valor":120},"itens":[{"cidade":"Recife","lat":-8.05,"lon":-34.9,"valor":36,"em":"fala:\"...\""},{"cidade":"Brasília","lat":-15.79,"lon":-47.88,"valor":52,"em":"fala:\"...\""},{"cidade":"Porto Alegre","lat":-30.03,"lon":-51.23,"valor":41,"em":"fala:\"...\""},{"cidade":"Manaus","lat":-3.1,"lon":-60.02,"valor":18,"em":"fala:\"...\""}]}'
```

## `conta`: Conta com resultado

Um cartão branco com uma soma: cada parcela entra quando é dita, um traço, e o total conta e pousa em verde, com o que ele é embaixo. "orcamento": uma folha com cada item à esquerda e o valor ou a medida dele à direita, e o total, que conta ou fica escondido em bolinhas.

**Quando:** A fala faz uma conta em voz alta ("quatro por dia, a trezentos cada, dá mil e duzentos"). Os valores do cliente vão sem etiqueta; valores inventados para ilustrar levam a `etiqueta` ("Exemplo"). O visual "orcamento" é para a fala que diz quanto uma coisa custava ou custa, item a item ("uma animação de um minuto custava milhares de reais"); quando ela não diz o número, `escondido: true`: nunca invente o valor.

**Campos:**

- `visual`: "soma" (padrão: as parcelas no meio e o total grande) ou "orcamento" (a folha, item à esquerda e valor à direita)
- `linhas`: [{ texto, valor, em }]: cada parcela como se escreve ("4 caixas × R$ 300") e quando é dita (fala:"palavras"); até 4, curtas. `valor`: só no orçamento, o que vai à direita do item ("1 minuto", "R$ 300") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `resultado`: o total, um número
- `resultadoEm`: o segundo em que o total é dito (fala:"mil e duzentos"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `prefixo`: a moeda antes do total ("R$", "US$"); sem ele, uma contagem (opcional)
- `casas`: casas depois da vírgula (opcional, padrão 0)
- `unidade`: o que o total é, embaixo ("por dia", "por ano"); no orçamento, à esquerda dele ("Total") (opcional)
- `escondido`: true, só no orçamento: o total sai em bolinhas, uma por algarismo do `resultado` (a fala diz "milhares de reais" e não diz quanto) (opcional)
- `etiqueta`: uma etiqueta pequena em cima quando os valores não são do cliente ("Exemplo"); no orçamento, o cabeçalho da folha ("Orçamento") (opcional)

**Peças:** `etiqueta` (Etiqueta, campo `etiqueta`, cor, fonte e sombra), `linhas.<n>` (Parcela, campo `linhas[].texto`, sai da lista), `@total` (Total, cor, fonte e sombra), `unidade` (Unidade, campo `unidade`, cor, fonte e sombra)

**Prévia:** `src/telas/conta/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela conta --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"etiqueta":"Exemplo","linhas":[{"texto":"4 encomendas por dia","em":"fala:\"...\""},{"texto":"× R$ 300 cada","em":"fala:\"...\""}],"resultado":1200,"resultadoEm":"fala:\"...\"","prefixo":"R$","unidade":"por dia"}'
```

## `controle`: Controle da interface, sozinho e grande

Uma linha só de um sistema, tirada da tela e posta grande: um ponto de estado, o que está rodando, o relógio que corre e um botão. O cursor aperta o botão e o estado muda ("Gravando" vira "Resumo pronto").

**Quando:** A fala (ou a cena de um filme de lançamento) mostra UMA ação do produto: gravar, enviar, publicar, aprovar. O texto é o da tela de verdade do cliente (o print, o documento): nunca invente o estado nem o botão. Com o `cursor` no mesmo segundo do `apertoEm`. Varie a `casca` e a `entrada` entre os cartões do mesmo vídeo e entre os vídeos da conta. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor" (tom claro da marca), "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como sai: "recolher" (padrão), "cair", "levado"
- `rotulo`: a linha pequena de cima: o que este controle é ("Gravação") (opcional)
- `estado`: o estado enquanto roda ("Gravando")
- `estadoDepois`: o estado depois do aperto ("Resumo pronto") (opcional)
- `relogio`: o relógio que corre enquanto roda, de onde parte: "mm:ss" (opcional)
- `ondas`: true: ondas de atividade enquanto roda; param no aperto (opcional)
- `botao`: o botão ("Parar") (opcional)
- `botaoDepois`: o botão depois do aperto ("Abrir") (opcional)
- `apertoEm`: o segundo em que o cursor aperta: o botão afunda e o estado muda (fala:"..."). O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `estado` (Estado, campo `estado`, cor, fonte e sombra), `relogio` (Relógio, campo `relogio`, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fundo, fonte e sombra)

**Prévia:** `src/telas/controle/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela controle --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","entrada":"desdobrar","rotulo":"Gravação","estado":"Gravando","estadoDepois":"Resumo pronto","relogio":"36:13","ondas":true,"botao":"Parar","botaoDepois":"Abrir","apertoEm":"fala:\"...\""}'
```

## `conversa`: Conversa no celular

Uma conversa de mensagens dentro de um celular grande: cada mensagem entra quando é dita, o fio rola sozinho, a pílula do dia e um aviso colorido que troca de texto, os três pontos de quem digita, o relógio que anda. Com `celular: false`, só as bolhas grandes sobre a imagem.

**Quando:** A fala conta uma troca de mensagens: o cliente que perguntou e ficou sem resposta, o pedido que chegou, a resposta que resolveu. As mensagens com palavras plausíveis de quem escreve, curtas. `app: "whatsapp"` só quando a fala diz WhatsApp. O celular é alto: ponha o cartão no meio do quadro (y perto de 50) e nada mais na tela enquanto ele está. Num vídeo que mostra um sistema (a conversa é uma estação, entre outras telas cheias), `forma: "cheia"`: ela toma o quadro com o chão claro da marca; outra tela cheia pode entrar NO MEIO dela (com `--entra viagem` e `--sai viagem` a câmera vai e volta) e a conversa continua de onde estava: um cartão só para a conversa inteira, nunca dois. Uma mensagem pode ser LEVADA para a tela que chega (a bolha "Agendado!" que voa e pousa na vaga da agenda): é o `--leva <este cartão>:mensagens.<índice>:<alvo>` do cartão que chega em viagem, numa tela que tenha o campo `leva`; a mensagem precisa ter entrado uns 0,6 s antes da viagem.

**Campos:**

- `app`: "neutro" (padrão): um aplicativo de mensagens qualquer, com a cor da marca; "whatsapp": o papel de parede e o verde dele, só quando a fala diz WhatsApp
- `nome`: o contato no alto da conversa (com quem o dono do celular fala)
- `status`: a linha pequena embaixo do nome ("online") (opcional)
- `relogio`: a hora no alto do celular: "09:41", ou [{ em, hora }] quando o tempo passa na conversa (a hora troca em cada `em`)
- `mensagens`: em ordem, cada uma com o `em` dela (fala:"palavras"): { de: "eu" | "outro", texto, em, hora? } ("eu" = o dono do celular, à direita; "outro" à esquerda) · { dia: "Hoje", em } (a pílula do dia) · { aviso: "Sem resposta", em, cor?, trocas?: [{ em, texto, cor? }] } (uma pílula colorida que troca de texto; cor: "ruim", "marca" ou "bom") · { digitando: true, em, ate } (os três pontos do outro lado). Cada item pode levar `som`: o som dele no lugar do balão ("notify" na mensagem que chega, "success" no "Agendado!", "tick" ou "chip" num aviso; qualquer som do kit) ou "nenhum" (os três pontos em silêncio). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rodape`: uma linha embaixo da conversa ("lida às 18:06", "dentro do prazo") (opcional)
- `rodapeEm`: o segundo em que o rodapé entra (com `rodape`). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `titulo`: as frases grandes em cima do celular, uma depois da outra (opcional): [{ partes: [{ texto, em, cor? }], checkEm? }]: cada parte (uma a três palavras) cai no seu `em`, na cor "ruim", "marca" ou "bom"; `checkEm`: um check verde pousa no fim
- `celular`: false: sem o aparelho, só as bolhas grandes sobre a imagem (uma ou duas mensagens); padrão true
- `forma`: "sobre" (padrão): o aparelho sobre a imagem; "cheia": a conversa é a tela inteira, sobre o chão claro da marca, o aparelho grande saindo pelo pé do quadro (x, y e lado não a movem; `y` menor que 50 sobe a coluna sem encolher, para um anúncio)
- `passos`: só na forma cheia: [{ texto, em }], as etapas numa fila de pílulas acima do aparelho, cada uma cinza até a palavra dela e verde com o check depois (até 4, uma ou duas palavras cada) (opcional)
- `marca`: só na forma cheia: true põe o selo da conta no alto (o logo, ou um disco com as iniciais, e o nome) (opcional)
- `chamadas`: true: os ícones de vídeo e de ligação no cabeçalho da conversa, como num aplicativo de verdade (opcional; padrão sem eles, o cabeçalho limpo)

**Peças:** `marca` (Selo da marca, campo `marca`), `nome` (Contato, campo `nome`, cor, fonte e sombra), `mensagens.<n>` (Mensagem, campo `mensagens[].texto`, sai da lista), `rodape` (Rodapé, campo `rodape`, cor, fonte e sombra)

**Prévia:** `src/telas/conversa/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela conversa --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"app":"neutro","nome":"Loja do Bairro","status":"online","relogio":"21:47","mensagens":[{"dia":"Hoje","em":"fala:\"...\""},{"de":"eu","texto":"Oi! Vocês entregam ainda hoje?","em":"fala:\"...\"","hora":"21:47"},{"digitando":true,"em":"fala:\"...\"","ate":"fala:\"...\""},{"de":"outro","texto":"Entregamos sim! Chega em 40 minutos.","em":"fala:\"...\"","hora":"21:48"}]}'
```

## `convite`: Palavra na seleção

Uma palavra grande dentro de uma seleção tracejada com quatro alças, que o cursor abre arrastando; ao lado, a etiqueta diz o que a pessoa ganha, e uma figura recortada pode pular no canto. O fim é igual ao começo.

**Quando:** O fim que pede uma palavra ("comenta AGENDA"), ou que deixa uma informação curta (o horário, o @, o endereço). Só peça comentário quando o pedido do cliente pede. A palavra tem até 12 letras. É também a última página que se mexe de um carrossel do estilo Faixa. De 3 a 5 s. Para digitar a palavra num campo, a `comentar`.

**Campos:**

- `palavra`: a palavra ou a informação dentro da seleção, até 12 letras
- `dica`: a etiqueta ao lado do cursor: o que a pessoa ganha ("A gente te mostra") (opcional)
- `figura`: o id de uma imagem recortada (fundo transparente) do projeto: o mascote, o produto, a pessoa; ganha um contorno claro e pula (opcional)
- `chao`: "pontos" (padrão): enche o quadro com o chão escuro de pontos, na cor da marca; "nenhum": só o desenho, como um cartão sobre o vídeo
- `altura`: a altura do meio do desenho, em % do quadro, com o chão de pontos (opcional): suba ou desça para caber com um título
- `dura`: quanto leva a volta inteira, em segundos (opcional). Acabou a volta, o desenho fica parado e inteiro até sair
- `letra`: a família dos títulos: "Bricolage Grotesque" (a do estilo Faixa) ou outra da lista; sem ela, a da conta
- `cores`: { fundo, destaque, janela } em #rrggbb, só quando a cor da marca da conta não serve (opcional)

**Peças:** `palavra` (Palavra, campo `palavra`, fonte)

**Prévia:** `src/telas/convite/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela convite --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"altura":50,"letra":"Bricolage Grotesque","palavra":"7h e 16h","dica":"Sai quentinho"}'
```

## `cores`: Painel de cores

O painel de cores numa cena escura: a prévia com a imagem do pedido; uma linha de varredura atravessa a prévia e cada cor lida acende num anel quando a linha passa; as pílulas de cor entram em fila com o nome; as barras enchem com o número contando, na ordem da fala.

**Quando:** A fala fala de COR, de tom, de paleta ou de proporção de cores numa imagem: "as cores do seu vídeo", "a pele fica mais quente", "70% do quadro é o fundo", "a paleta da marca". A imagem é um quadro do vídeo do cliente ou uma foto dele; cada `amostra` é uma cor LIDA dessa imagem no ponto (o agente lê o pixel: `ffmpeg -i <img> -vf "crop=1:1:<x>:<y>" -f rawvideo -pix_fmt rgb24 - | xxd -p`), nunca inventada. `varreEm` na palavra que olha as cores; cada barra no segundo em que a fala diz o número. Uma tela cheia de 3 a 6 s, sem a pessoa.

**Campos:**

- `imagem`: a imagem: o id de uma mídia do projeto (um quadro do vídeo do cliente, uma foto)
- `amostras`: [{ x, y, cor, nome }]: as cores lidas na imagem (até 6): onde, em % da imagem, a cor em #rrggbb e um nome curto opcional ("pele", "fundo"; sem nome, o código da cor)
- `barras`: [{ rotulo, valor, em }]: as barras (até 5): o rótulo, o valor de 0 a 100 (%) e o segundo em que enche (fala:"..."; sem ele, uma a cada 0,5 s depois das pílulas). A cor de cada barra é a da amostra de mesma ordem. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `varreEm`: o segundo em que a linha atravessa a prévia (fala:"..."); sem ele, 0,5 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `amostras.<n>` (Cor, campo `amostras[].nome`, sai da lista), `barras.<n>` (Barra, campo `barras[].rotulo`, sai da lista)

**Prévia:** `src/telas/cores/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cores --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagem":"telas/foto/paisagem.jpg","amostras":[{"x":55,"y":30,"cor":"#a0bfc2","nome":"céu"},{"x":41,"y":46,"cor":"#e24b40","nome":"balão"},{"x":75,"y":72,"cor":"#4f8a74","nome":"morro"}],"barras":[{"rotulo":"Céu","valor":48,"em":"fala:\"...\""},{"rotulo":"Balão","valor":6,"em":"fala:\"...\""},{"rotulo":"Morro","valor":46,"em":"fala:\"...\""}],"varreEm":"fala:\"...\""}'
```

## `cursor`: Ponteiro do mouse com cliques

O ponteiro do mouse sobre a gravação de uma tela ou um print: vai de clique em clique num arco curto, afunda e abre um anel em cada clique, e vira cursor de texto ao clicar num campo.

**Quando:** Num vídeo que mostra uma tela parada (um print) ou uma gravação sem o ponteiro, para a pessoa ver ONDE se clica: nada muda na tela sozinho, é o ponteiro que clica. UM cartão por trecho de tela, do começo ao fim dele, com `--segue imagem` (os pontos são da imagem e acompanham o zoom). Cada ponto é um clique, no segundo em que a fala o diz; junto do clique vão o `realce` (forma "aperto") no botão ou a `digitado` no campo.

**Campos:**

- `pontos`: os cliques em ordem: [{ x, y, em, tipo, some }]. `x`, `y`: o ponto, em % da imagem (com --segue imagem) ou do quadro; `em`: o segundo do clique (o ponteiro sai 0,55 s antes para chegar nele); `tipo`: "texto" = vira o cursor de texto (um campo), padrão "seta"; `some`: true = o ponteiro some depois desse clique (enquanto se digita) e volta a caminho do próximo; `som`: o som DESSE clique no lugar do toque ("success" no clique que salva ou conclui; "nenhum" = calado). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `de`: de onde o ponteiro vem antes do primeiro clique: { x, y } (opcional; sem ele, de baixo e da direita do primeiro ponto)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/cursor/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela cursor --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"pontos":[{"x":42,"y":46,"em":"fala:\"...\""},{"x":64,"y":62,"em":"fala:\"...\""}]}'
```

## `degraus`: Degraus

Uma escada: cada passo é um degrau mais alto, o primeiro na cor da marca com a etiqueta "Você está aqui", e um caminho pontilhado sobe até o último. Nasce em tela cheia, com a marca da conta em volta.

**Quando:** A fala conta uma sequência que sobe: passos até um resultado, fases de um tratamento, níveis ("responder, explicar, marcar"). De 3 a 5 passos, cada um com 1 a 3 palavras. Sem subida, é a `lista`; uma escolha entre caminhos, a `arvore`.

**Campos:**

- `rotulo`: a linha pequena no alto, 1 a 3 palavras: onde ou quando isso acontece ("No WhatsApp", "23:04") (opcional)
- `linhas`: [{ texto, jeito, em }]: as linhas da frase, de cima para baixo, até 5. Cada uma fica numa linha só e encolhe até caber: curtas, de 1 a 4 palavras. `jeito`: "grande" (a letra da marca, pesada; o padrão), "apoio" (menor e apagada: as palavras que só ligam), "forte" (a palavra que fica, na letra que se destaca: uma por cartão). `em`: quando a linha é dita (fala:"…"); as palavras dela entram uma a uma. Aqui, 1 ou 2 linhas em cima da escada. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `itens`: [{ texto, em }]: os degraus, do primeiro ao mais alto, de 2 a 5. `em`: quando cada um é dito (opcional: sem ele sobem um depois do outro com o cartão)
- `aqui`: a etiqueta em cima do primeiro degrau ("Você está aqui") (opcional)
- `aquiEm`: o segundo em que a etiqueta chega e o caminho começa a subir (fala:"…") (opcional: sem ele, com a última palavra, sem som). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `linhas.<n>` (Linha, campo `linhas[].texto`, sai da lista), `itens.<n>` (Degrau, campo `itens[].texto`, sai da lista), `aqui` (Etiqueta, campo `aqui`, cor, fonte e sombra)

**Prévia:** `src/telas/degraus/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela degraus --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"A subida","linhas":[{"texto":"Um degrau","jeito":"grande","em":"fala:\"...\""},{"texto":"por vez.","jeito":"forte","em":"fala:\"...\""}],"itens":[{"texto":"Responder"},{"texto":"Explicar"},{"texto":"Marcar"}],"aqui":"Você está aqui","aquiEm":"fala:\"...\""}'
```

## `destaque`: Ideia-chave marcada

Um cartão com a ideia principal marcada na cor da marca, uma linha pequena antes e uma frase de apoio depois.

**Quando:** A frase que a pessoa quer que fique: um conceito, uma regra, uma conclusão ("Existe um limite", "Dobrar a dose não dobra o resultado"). Uma por vez, poucas no vídeo.

**Campos:**

- `rotulo`: a linha pequena antes (opcional)
- `frase`: a ideia, curta (2 a 5 palavras)
- `texto`: a frase de apoio embaixo (opcional)
- `fraseEm`: o segundo em que a ideia é dita: a marca passa por ela nesse momento (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `palavras`: true: as palavras da frase entram uma a uma, cada uma quando é DITA (a ferramenta acha os segundos na fala e guarda em `palavrasEm`); um trecho entre asteriscos ("só arde e *não tem gosto*") é o que a marca pinta, o resto fica em branco (opcional)
- `fraseFimEm`: com `palavras` e SEM fala que diga a frase: o segundo em que a última palavra entra; as palavras se espalham por igual de `fraseEm` até ele. Sem ele, entram a cada 0,17 s (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `tom`: sem dizer, o cartão segue o CHÃO: claro sobre uma tela clara (conversa, lâmina, tela de sistema) e no painel claro do YouTube em pé; sobre a gravação, o da casa (escuro, letra branca). "claro": o cartão branco com letra escura também sobre a pessoa, que pesa menos (num vídeo de vendas e num vídeo em que a pessoa fala para a câmera, todos os cartões no mesmo tom); "escuro": o da casa sempre (opcional)
- `marca`: true: a marca da conta (o logo dela, ou um disco na cor da marca com as iniciais) na frente da frase, dentro do cartão: a pílula de abertura de um vídeo em que a pessoa fala para a câmera. Com `palavras` (e sem `rotulo` nem `texto`), no vídeo em pé, a frase sai numa pílula de UMA linha: a letra encolhe até caber na largura segura (opcional)
- `palavrasEm`: com `palavras`: o segundo em que CADA palavra da frase entra, na ordem ([{ "em": fala:"…" }, …], uma por palavra). Sem ele a ferramenta preenche sozinha pelas palavras da fala (cada palavra escrita entra quando é dita; a 1ª com o cartão; a frase inteira em até 2 s); só escreva para mudar isso (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `marca` (Marca, campo `marca`), `frase` (Frase, campo `frase`, cor, fonte e sombra), `texto` (Apoio, campo `texto`, cor, fonte e sombra)

**Prévia:** `src/telas/destaque/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela destaque --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado esquerda --campos '{"rotulo":"Existe um","frase":"limite do corpo","texto":"Mais não é sempre melhor.","fraseEm":"fala:\"...\""}'
```

## `deteccao`: Câmera que detecta

Um vídeo ou uma foto enche o quadro como o que um aparelho vê: os cantos do visor entram com a pílula de quem está vendo, uma varredura desce e cada coisa é achada na palavra dela, com cantos amarelos, um véu e o nome. No alerta, os contornos pulsam.

**Quando:** A fala explica algo que ENXERGA ou reconhece: um óculos, um sensor, um exame por imagem, um aplicativo que lê ("os sensores detectam carros, buracos, paredes"). A mídia é a cena vista (a rua do ponto de vista de quem anda, `banco`), e cada alvo fica em cima da coisa: OLHE o quadro no segundo dele e dê o canto e o tamanho em % da tela. `alertaEm` na palavra do aviso. Tela cheia de 3 a 7 s. Para só aproximar de um ponto de uma foto, a `visor`.

**Campos:**

- `midia`: o vídeo ou a foto que enche o quadro
- `inicio`: o segundo do arquivo em que o vídeo começa (opcional)
- `rotulo`: a pílula do alto: quem está vendo ("câmera") (opcional)
- `varreEm`: o segundo em que a varredura desce (sem ele, logo na entrada). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `alvos`: de 1 a 4 coisas achadas: { texto, x, y, w, h, em }: o nome (até umas 18 letras), o canto de cima à esquerda (x, y) e o tamanho (w, h), em % da TELA, e quando é achada. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `alertaEm`: o segundo em que os contornos pulsam (fala:"alertas") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `alvos.<n>` (Alvo, campo `alvos[].texto`, sai da lista)

**Prévia:** `src/telas/deteccao/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela deteccao --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"midia":"telas/foto/paisagem.jpg","rotulo":"câmera","varreEm":"fala:\"...\"","alvos":[{"texto":"balão","x":35,"y":39,"w":11,"h":30,"em":"fala:\"...\""},{"texto":"montanha","x":66,"y":54,"w":30,"h":16,"em":"fala:\"...\""}],"alertaEm":"fala:\"...\""}'
```

## `digitado`: Texto digitado num campo

Um texto que se digita, letra por letra, com o cursor de texto piscando, dentro de um campo da gravação de uma tela ou de um print: fica preso ao campo e acompanha o zoom.

**Quando:** Num vídeo que mostra uma tela, quando a fala diz o que se escreve num campo ("você anota aqui a preferência do cliente"). Ponha o cartão sobre o campo com `--segue imagem --x --y` (o centro do campo, em % da imagem) e dê a `largura` do campo; o cartão entra 0,3 s antes da palavra em que a digitação começa. Depois rode `projeto efeitos digitar <cartão>`: uma tecla por letra. Dê um zoom no campo antes (no celular o texto de uma tela inteira não se lê) e deixe o texto inteiro pelo menos 1 s. Com `fundo`, a caixa cobre o que estava escrito no campo.

**Campos:**

- `texto`: o que é digitado, como apareceria na tela
- `digitar`: quantos segundos a digitação leva (opcional, padrão 1,2; perto de 12 letras por segundo)
- `largura`: a largura do campo, em % da largura da imagem (com --segue imagem) ou do quadro: o texto quebra nela
- `altura`: a altura do campo, em % da altura da imagem (opcional: sem ela, a do texto)
- `corpo`: a altura da letra, em % da altura da imagem (opcional, padrão 2,4: a letra de um campo num print de 900 px de altura)
- `cor`: a cor da letra, "#rrggbb" (opcional, padrão a tinta escura)
- `fundo`: a cor do fundo do campo, "#rrggbb": cobre o que estava escrito ali (opcional; sem ele, só as letras)
- `fonte`: uma família da biblioteca de fontes (opcional; padrão a fonte de texto da marca)
- `autor`: quem digita, numa etiqueta pequena colada no cursor de texto enquanto ele escreve: "IA", "Você" (opcional)
- `marcado`: um trecho do `texto` (as mesmas palavras) que ganha o marca-texto na cor da marca: o fundo cresce atrás das letras dele enquanto são digitadas, e fica. Só a palavra-chave do que se pede ("horário de amanhã"), nunca o texto inteiro (opcional)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/digitado/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela digitado --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"texto":"Prefere retirar na loja às terças","digitar":2.2,"largura":46,"altura":16,"corpo":4.4,"fundo":"#ffffff"}'
```

## `disco`: Disco

Um botão redondo grande que pousa sobre a gravação com uma sigla, uma palavra curta ou um ícone, com um anel que se fecha em volta; na palavra certa ele vira um certo verde. Uma linha embaixo, se pedida.

**Quando:** A fala cita uma coisa só, por uma sigla ou palavra curta ("a IA", "em PDF", "pelo SUS"), ou diz que algo está feito: `okEm` na palavra ("pronto", "aprovado"). Um selo de garantia ou de qualidade é o `selo`; várias coisas com certo, `lista`; um botão que a pessoa deve tocar, `fechamento` ou `comentar`.

**Campos:**

- `texto`: a sigla ou a palavra curta de dentro, até 7 letras; sem ela, o ícone
- `icone`: o ícone de dentro quando não há texto, da biblioteca (padrão: sparkles)
- `okEm`: o segundo em que vira um certo (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: a linha embaixo do disco (opcional)
- `cor`: a cor do disco (padrão: a da conta)
- `entrada`: como o disco entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o disco sai: "recolher" (padrão), "cair", "levado"

**Peças:** `texto` (Sigla, campo `texto`, cor, fonte e sombra), `icone` (Ícone, campo `icone`, cor), `rotulo` (Linha de baixo, campo `rotulo`, cor, fonte e sombra)

**Prévia:** `src/telas/disco/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela disco --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"PDF","okEm":"fala:\"...\"","rotulo":"Receita enviada"}'
```

## `dois_lados`: Dois lados

Duas cenas na mesma moldura com uma divisória no meio: ela corre, mostra uma, mostra a outra e para onde a fala pede. Cada lado tem a sua etiqueta. No lugar das cenas, a mesma conversa respondida e sem resposta. Nasce em tela cheia, com a marca da conta em volta.

**Quando:** A fala põe duas coisas lado a lado: o antes e o depois, no papel e pronto, coado e espresso, com e sem resposta. As duas mídias com o mesmo enquadramento ficam melhores. Nunca um antes e depois de paciente sem o pedido do cliente. Dois vídeos em pé com um vencedor é a `comparar`; muitos critérios, a `conta` ou a `lista`.

**Campos:**

- `rotulo`: a linha pequena no alto, 1 a 3 palavras: onde ou quando isso acontece ("No WhatsApp", "23:04") (opcional)
- `linhas`: [{ texto, jeito, em }]: as linhas da frase, de cima para baixo, até 5. Cada uma fica numa linha só e encolhe até caber: curtas, de 1 a 4 palavras. `jeito`: "grande" (a letra da marca, pesada; o padrão), "apoio" (menor e apagada: as palavras que só ligam), "forte" (a palavra que fica, na letra que se destaca: uma por cartão). `em`: quando a linha é dita (fala:"…"); as palavras dela entram uma a uma. Aqui, 2 ou 3 linhas em cima da moldura. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `itens`: [{ midia, etiqueta }]: os dois lados, o da esquerda e o da direita. `midia`: o id de um vídeo ou de uma imagem do projeto; `etiqueta`: 1 ou 2 palavras ("No papel", "Pronto")
- `conversa`: no lugar das mídias, a mesma conversa nos dois lados: { mensagem, hora, resposta, feito, silencio }. Só com o que a fala ou o cliente diz (opcional)
- `para`: onde a divisória para, em % da largura: menos de 50 mostra mais o lado direito (padrão 50)
- `correEm`: o segundo em que a divisória corre (fala:"…"). Sempre: sem ele ela corre com a última palavra, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `linhas.<n>` (Linha, campo `linhas[].texto`, sai da lista), `itens.<n>` (Etiqueta, campo `itens[].etiqueta`)

**Prévia:** `src/telas/dois_lados/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela dois_lados --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"23:04","linhas":[{"texto":"Às onze da noite,","jeito":"apoio","em":"fala:\"...\""},{"texto":"silêncio ou","jeito":"grande","em":"fala:\"...\""},{"texto":"resposta?","jeito":"forte","em":"fala:\"...\""}],"itens":[{"etiqueta":"Ninguém"},{"etiqueta":"Alguém responde"}],"conversa":{"mensagem":"Oi! Atendem sábado?","hora":"23:04","resposta":"Oi, Ana! Sim, tenho 9h ou 10h30. Qual prefere?","feito":"Sábado, 9h, marcado","silencio":"Sem resposta"},"para":31,"correEm":"fala:\"...\""}'
```

## `duas_letras`: Título de duas letras

Uma frase curta que enche a tela em duas letras: a da marca, pesada, e a itálica na palavra que fica. Cada linha chega quando é dita, uma luz acende atrás da palavra forte e ela passa gigante e quase apagada no fundo. Nasce em tela cheia, com a marca da conta em volta.

**Quando:** A virada ou a pergunta do vídeo, com 3 a 8 palavras ("Cadê o paciente de ontem à noite?"). De 1 a 2 por vídeo, entre trechos da pessoa falando. Uma frase que só precisa de destaque por cima da pessoa é a `destaque`; quando a frase nega uma coisa e afirma outra, a `riscada`.

**Campos:**

- `rotulo`: a linha pequena no alto, 1 a 3 palavras: onde ou quando isso acontece ("No WhatsApp", "23:04") (opcional)
- `linhas`: [{ texto, jeito, em }]: as linhas da frase, de cima para baixo, até 5. Cada uma fica numa linha só e encolhe até caber: curtas, de 1 a 4 palavras. `jeito`: "grande" (a letra da marca, pesada; o padrão), "apoio" (menor e apagada: as palavras que só ligam), "forte" (a palavra que fica, na letra que se destaca: uma por cartão). `em`: quando a linha é dita (fala:"…"); as palavras dela entram uma a uma. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `linhas.<n>` (Linha, campo `linhas[].texto`, sai da lista)

**Prévia:** `src/telas/duas_letras/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela duas_letras --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"No WhatsApp","linhas":[{"texto":"Cadê","jeito":"forte","em":"fala:\"...\""},{"texto":"o paciente","jeito":"grande","em":"fala:\"...\""},{"texto":"de ontem à noite?","jeito":"apoio","em":"fala:\"...\""}]}'
```

## `duelo`: Duelo de números

Duas escolhas frente a frente, critério por critério: os dois números contam juntos e as barras saem do meio, na proporção de verdade entre eles. O critério que decide fica numa caixa, e uma pergunta pode fechar. Num painel ou no quadro inteiro.

**Quando:** A fala compara DUAS opções com NÚMEROS dos dois lados: comprar ou alugar, à vista ou parcelado, plano mensal ou anual, antes e depois da reforma. Um item por critério, o `em` na palavra dele, os números exatos da fala, de um documento ou do cliente (falta um dos dois, o critério fica fora). `destaque` só no que decide. Diga em `base` a condição da conta ("mesmo imóvel, em 5 anos"). Um número só é o `numero`; dois vídeos ou duas fotos, a `comparar` ou a `dois_lados`; nunca o preço de um concorrente sem o cliente pedir.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `esquerda`: o nome da primeira escolha, 1 ou 2 palavras ("COMPRAR")
- `direita`: o nome da segunda ("ALUGAR")
- `base`: em que condição a comparação vale, uma linha (opcional)
- `itens`: [{ criterio, a, b, prefixo, sufixo, casas, destaque, em }]: de 1 a 5 critérios. `a` é o número da esquerda e `b` o da direita, só o número; `prefixo` ("R$") e `sufixo` ("%", " h") valem para os dois; `casas` depois da vírgula (0 a 2). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `pergunta`: a pergunta do pé ("Quanto tempo você quer ficar?") (opcional)
- `perguntaEm`: o segundo da pergunta. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `corDaDireita`: a cor do segundo lado (padrão: a segunda da conta)
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `esquerda` (Esquerda, campo `esquerda`, cor, fonte e sombra), `direita` (Direita, campo `direita`, cor, fonte e sombra), `base` (Condição, campo `base`, cor, fonte e sombra), `itens.<n>` (Critério, campo `itens[].criterio`, sai da lista), `pergunta` (Pergunta, campo `pergunta`, cor, fonte e sombra)

**Prévia:** `src/telas/duelo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela duelo --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"esquerda":"COMPRAR","direita":"ALUGAR","base":"Mesmo aparelho, em 3 anos","itens":[{"criterio":"Para começar","a":48000,"b":2900,"prefixo":"R$","em":"fala:\"...\""},{"criterio":"Por mês","a":650,"b":2900,"prefixo":"R$","em":"fala:\"...\""},{"criterio":"No fim dos 3 anos","a":71400,"b":104400,"prefixo":"R$","destaque":true,"em":"fala:\"...\""}],"pergunta":"Quanto você vai usar?","perguntaEm":"fala:\"...\""}'
```

## `editor_video`: Pedido virando vídeo

O pedido virando vídeo, com duas janelas: o chat do programa (o pedido no balão e a resposta "Criando…" com o spinner) e um editor de vídeo (a prévia 9:16, a trilha dos clipes, a da onda do som e a agulha). Os clipes saem do chat um a um, voam em arco e encaixam na trilha com um tranco; a onda cresce com eles; o spinner vira check; depois a agulha anda e a prévia mostra o clipe que está debaixo dela. Deitado as janelas ficam lado a lado; em pé, o chat em cima e o editor embaixo. Isso é o visual "janelas". "trilhas": um cartão sobre a gravação, com os programas em pílulas no alto, a linha que desce deles e um editor que se monta, o título se escrevendo e três trilhas se enchendo atrás da agulha.

**Quando:** A fala conta que o programa montou o vídeo a partir do pedido ("ele pegou os cortes e montou o vídeo sozinho", "em minutos saiu a edição"). O programa e o logo são os do pedido (o logo é uma imagem do projeto, nunca desenhado de memória); `pedido` é o que foi pedido, em uma ou duas linhas; os clipes são imagens do projeto (quadros do vídeo, as fotos do pedido), na ordem da edição. `montaEm` quando a fala diz que montou, `tocaEm` quando ela diz o vídeo pronto. De 3 a 6 s. O visual "trilhas" quando a fala diz que um programa faz a edição e a pessoa continua aparecendo ("transforma o ChatGPT numa máquina de edição"): `programas` são os que a fala diz, cada um na palavra dele, e `montaEm` quando ela diz que edita.

**Campos:**

- `visual`: "janelas" (padrão: a tela inteira, o chat e o editor) ou "trilhas" (um cartão sobre a gravação)
- `casca`: só nas trilhas, a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `programas`: [{ nome, em }] só nas trilhas: os programas do alto, de 1 a 3, com "ou" entre eles, cada um quando é dito (opcional)
- `titulo`: só nas trilhas: o que o editor é, escrito letra a letra ("Máquina de edição") (opcional)
- `tituloEm`: só nas trilhas: o segundo em que o título se escreve (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `chao`: "escuro" (padrão: a cor da marca quase preta) ou "claro" (papel)
- `programa`: { nome, logo, cor }: o programa do chat, o nome e o ícone no alto e na resposta. `logo` é o id de uma imagem do projeto; sem ele, o logo da conta; sem os dois, as iniciais do nome. `cor`: o fundo do ícone (#rrggbb)
- `pedido`: o pedido no balão do chat, em uma ou duas linhas (opcional)
- `resposta`: a linha do programa ao lado do spinner (padrão "Criando…")
- `projeto`: o nome do projeto no alto do editor ("consulta.mp4") (opcional)
- `clipes`: [{ imagem }]: os clipes, na ordem da trilha, de 3 a 6. `imagem`: o id de uma imagem do projeto (um quadro do vídeo, uma foto do pedido); sem ela, o clipe sai na cor da marca. Com menos de 3, os que faltam saem na cor da marca
- `montaEm`: o segundo em que o 1º clipe sai do chat (fala:"..."); um a cada 0,25 s, cada um encaixa 0,45 s depois de sair. Sem ele, 0,9 s depois de a tela entrar. Nas trilhas, quando os blocos começam a encher. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `tocaEm`: o segundo em que a agulha começa a andar e a prévia toca (fala:"..."); nunca antes de 0,3 s depois de o último clipe encaixar. Sem ele, esse momento. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `programas.<n>` (Programa, campo `programas[].nome`, sai da lista), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `pedido` (Pedido, campo `pedido`, cor, fonte e sombra), `projeto` (Nome do projeto, campo `projeto`, cor, fonte e sombra)

**Prévia:** `src/telas/editor_video/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela editor_video --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"chao":"escuro","programa":{"nome":"Atende"},"pedido":"Monta um vídeo curto com os melhores momentos da consulta","resposta":"Criando…","projeto":"consulta.mp4","clipes":[{},{},{},{},{}],"montaEm":"fala:\"...\""}'
```

## `elo`: O que liga os dois

Duas fotos lado a lado com o nome de cada uma, que acendem com um certo quando são ditas; no meio, um círculo com um ícone que se abre e vira a palavra que liga as duas.

**Quando:** A fala mostra o que duas pessoas, lugares ou produtos têm em comum: "os dois com a mesma voz", "o mesmo médico nos dois endereços", "a mesma equipe de dia e de noite". `eloEm` na palavra que liga. Quando um dos dois ganha, é o `comparar`; o antes e o depois, também. As duas fotos são do cliente (o pedido, a Galeria, o clone dele): sem elas, não use.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `itens`: as duas fotos, da esquerda para a direita: [{ midia, foco, nome, em }] (o id da mídia do projeto; `foco` { x, y } em 0 a 100, o que fica no meio; `nome` curto; `em` quando é dita). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `icone`: o ícone do círculo, da biblioteca (padrão: link)
- `palavra`: a palavra em que o círculo vira, 1 a 2 palavras ("mesma voz") (opcional)
- `eloEm`: o segundo em que ele vira (a palavra dita). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `entrada`: como o cartão entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o cartão sai: "recolher" (padrão), "cair", "levado"

**Peças:** `itens.<n>` (Nome, campo `itens[].nome`), `icone` (Ícone, campo `icone`, cor), `palavra` (Palavra, campo `palavra`, cor, fonte e sombra)

**Prévia:** `src/telas/elo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela elo --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"itens":[{"nome":"Centro","em":"fala:\"...\""},{"nome":"Praia","em":"fala:\"...\""}],"icone":"pessoa","palavra":"mesma médica","eloEm":"fala:\"...\""}'
```

## `enquadre`: Enquadre (16:9 → 9:16)

Uma imagem deitada (16:9) numa cena escura, apagada, com a janela de outro formato dentro dela (9:16, 4:5 ou 1:1) entre colchetes e as duas etiquetas. A janela acende; quando a fala diz que corta, as laterais apagam e o cartão no formato novo vai para o meio e cresce. Mostra o mesmo vídeo virando Reels, Feed ou quadrado.

**Quando:** A fala explica que um vídeo deitado vira em pé (ou quadrado), que o enquadramento muda de formato, que se corta as laterais, que se escolhe o que fica no quadro: "o mesmo vídeo vira Reels", "cortamos para 9:16", "o que importa fica no meio". A imagem é um quadro do vídeo deitado do cliente (`ffmpeg -ss <s> -i <vídeo> -frames:v 1 projetos/<peça>/public/<nome>.jpg`) ou uma foto deitada; `foco` no que tem que ficar (o rosto, o produto). `acendeEm` na palavra do formato novo, `cortaEm` na palavra que corta. Uma tela cheia de 2,5 a 4 s, sem a pessoa.

**Campos:**

- `imagem`: a imagem deitada: o id de uma mídia do projeto (um quadro do vídeo do cliente, uma foto)
- `foco`: { x, y }: onde fica o que importa, em % da imagem (x da esquerda, y do alto): a janela se centra nele (padrão o meio)
- `para`: o formato novo: "9:16" (padrão), "4:5" ou "1:1"
- `rotuloDe`: a etiqueta da imagem inteira (padrão "16:9"; "YouTube", "Original") (opcional)
- `rotuloPara`: a etiqueta da janela (padrão o formato novo; "Reels", "Feed") (opcional)
- `acendeEm`: o segundo em que a janela acende (fala:"..."); sem ele, 0,35 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cortaEm`: o segundo em que as laterais apagam e o cartão vai pro meio (fala:"corta"); sem ele, 1,2 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotuloDe` (Etiqueta da imagem, campo `rotuloDe`, cor, fonte e sombra), `rotuloPara` (Etiqueta da janela, campo `rotuloPara`, cor, fonte e sombra)

**Prévia:** `src/telas/enquadre/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela enquadre --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagem":"telas/foto/paisagem.jpg","foco":{"x":41,"y":50},"para":"9:16","rotuloPara":"Reels","acendeEm":"fala:\"...\"","cortaEm":"fala:\"...\""}'
```

## `esboco`: Esboço a lápis que vira a peça

Uma folha branca entra; um lápis desenha o contorno do quadro (o 9:16 de um reel, o 16:9 de um vídeo) e rabisca, de cima para baixo, um esboço em grafite de uma imagem do projeto; na palavra dita o lápis sai, a folha se endireita e o esboço ganha a cor da imagem: a ideia virou a peça.

**Quando:** A fala passa da ideia para a coisa pronta ("tudo começa num rascunho", "você imagina o vídeo… e ele fica assim", "do papel para a tela"). `midia`: a imagem que fica pronta (um quadro do vídeo, uma foto, um print do resultado); `proporcao` a do que se mostra; `colorirEm` na palavra da virada ("assim", "pronto"). O desenho leva ~2 s: entre ao menos 2 s antes da virada. Uma vez no vídeo.

**Campos:**

- `midia`: a imagem que o lápis esboça e que aparece colorida no fim: o id de uma imagem do projeto
- `proporcao`: a proporção do quadro que o lápis desenha: "9:16" (padrão), "16:9", "4:5" ou "1:1"
- `colorirEm`: o segundo em que o esboço ganha a cor (opcional: sem ele, logo depois de o lápis terminar, ~2 s depois de a folha entrar). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `imagem` (Imagem, campo `midia`)

**Prévia:** `src/telas/esboco/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela esboco --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"midia":"telas/esboco/cena.png","proporcao":"9:16","colorirEm":"fala:\"...\""}'
```

## `escolha`: Opções com seleção e total

Um cartão alto: o título sobre um degradê na cor da marca, de 2 a 4 opções em linhas (ícone, nome, apoio, bolinha de seleção), o total grande e um botão na cor da marca. O cursor escolhe outra opção, a seleção muda de linha e o total conta até o valor novo; apertado o botão, a cor da marca toma o cartão com o check e a frase.

**Quando:** A fala mostra uma escolha que o cliente do negócio faz e o que ela muda: a forma de pagar, o plano, o tamanho, o dia. Os nomes e os valores vêm da fala, do documento ou da tela do cliente: nunca invente preço. Sem valores, o total não aparece e fica só a escolha. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 130 a 150.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como sai: "recolher" (padrão), "cair", "levado"
- `titulo`: o que se escolhe ("Encomenda", "Plano")
- `selo`: a pílula embaixo do título ("SÁBADO 8:00") (opcional)
- `opcoes`: [{ nome, texto, icone, valor }]: de 2 a 4; `valor` = o total que essa opção dá (opcional)
- `marcada`: a opção que já vem marcada, contando de 1 (padrão 1)
- `escolhida`: a opção que o cursor escolhe, contando de 1 (opcional, com `escolhaEm`)
- `escolhaEm`: o segundo em que o cursor escolhe a outra opção. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `total`: o nome do total ("TOTAL") (opcional)
- `prefixo`: o que vem antes do número ("R$ ") (opcional)
- `casas`: casas depois da vírgula do total (padrão 2)
- `botao`: o botão ("Pagar"); com valores, o total vai junto (opcional)
- `apertoEm`: o segundo em que o cursor aperta o botão. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase do resultado, que toma o cartão depois do aperto ("Pago!") (opcional)

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `selo` (Selo, campo `selo`, cor, fonte e sombra), `@total` (Total, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fundo, fonte e sombra), `opcoes.<n>` (Opção, campo `opcoes[].nome`, sai da lista)

**Prévia:** `src/telas/escolha/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela escolha --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","entrada":"pousar","titulo":"Encomenda","selo":"SÁBADO 8:00","opcoes":[{"nome":"Pix","texto":"na hora","icone":"zap","valor":96},{"nome":"Cartão","texto":"na retirada","icone":"wallet","valor":99},{"nome":"Fiado","texto":"só clientes da casa","icone":"file"}],"marcada":1,"escolhida":2,"escolhaEm":"fala:\"...\"","total":"TOTAL","prefixo":"R$ ","botao":"Pagar","apertoEm":"fala:\"...\"","feito":"Pago!"}'
```

## `esteira`: Fila de imagens com um botão

De 3 a 8 imagens numa fila, a do meio acesa. O cursor aperta o botão, ele vira 'feito', a fila anda duas imagens e o botão volta. O começo e o fim são o mesmo desenho: repete sem emenda.

**Quando:** A pessoa escolhe entre várias coisas que se VEEM: estilos, pratos, modelos, ambientes, trabalhos feitos. É também a capa que se mexe de um carrossel do estilo Faixa. As imagens são do cliente ou do assunto, cada uma com uma coisa só, em pé, sem letra miúda; nunca a foto de um paciente ou de um cliente dele sem o pedido dizer. De 4 a 6 s, uma vez no vídeo.

**Campos:**

- `itens`: [{ midia, foco }]: de 3 a 8; `midia` é o id de uma imagem do projeto (o cartão é em pé, 5:6, e corta as sobras); `foco`: a altura da imagem que fica à vista, de 0 (o alto) a 100 (o pé), 50 sem dizer
- `antes`: o que o botão diz ("Quero esse"), até 13 letras
- `depois`: o que ele diz apertado, com um ✓ ao lado ("Pedido"), até 11 letras
- `dica`: a etiqueta torta no alto, à esquerda ("6 estilos da Galeria"), até 21 letras (opcional)
- `chao`: "pontos" (padrão): enche o quadro com o chão escuro de pontos, na cor da marca; "nenhum": só o desenho, como um cartão sobre o vídeo
- `altura`: a altura do meio do desenho, em % do quadro, com o chão de pontos (opcional): suba ou desça para caber com um título
- `dura`: quanto leva a volta inteira, em segundos (opcional). Acabou a volta, o desenho fica parado e inteiro até sair
- `letra`: a família dos títulos: "Bricolage Grotesque" (a do estilo Faixa) ou outra da lista; sem ela, a da conta
- `cores`: { fundo, destaque, janela } em #rrggbb, só quando a cor da marca da conta não serve (opcional)

**Peças:** `antes` (Botão, campo `antes`), `depois` (Botão apertado, campo `depois`)

**Prévia:** `src/telas/esteira/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela esteira --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"altura":50,"letra":"Bricolage Grotesque","itens":[{"midia":"telas/esteira/1.jpg"},{"midia":"telas/esteira/2.jpg"},{"midia":"telas/esteira/3.jpg","foco":6},{"midia":"telas/esteira/4.jpg"},{"midia":"telas/esteira/5.jpg"},{"midia":"telas/esteira/6.jpg"}],"antes":"Quero esse","depois":"Pedido","dica":"6 estilos prontos"}'
```

## `faixa`: Faixa do título

O assunto do vídeo, de cara. "faixa": uma faixa de cor de lado a lado do quadro com o título em caixa alta, na letra mais pesada. "etiqueta": um cartãozinho branco de cantos redondos com o título em até duas linhas, que salta torto e endireita. "recorte": um papel da cor da marca cortado à mão, com as palavras fortes em amarelo.

**Quando:** Os primeiros segundos de um corte ou de um vídeo curto (uns 3 s): o título que faz a pessoa ficar. Nunca em cima do rosto: a altura é a do cartão (`y`), abaixo do rosto e acima dos botões da rede. Enquanto ela está na tela, a legenda não está no mesmo lugar. A "etiqueta" é o nome do assunto em duas a quatro palavras ("Botox em 1 minuto"), acima da cabeça de quem fala (`y` perto de 14). O "recorte" é o título do reel de notícia: nos primeiros segundos de uma tela dividida, com o `y` na emenda (perto de 50), nunca em cima da cabeça.

**Campos:**

- `forma`: "faixa" (padrão: de lado a lado, em caixa alta) ou "etiqueta" (um cartãozinho no meio, como a fala diz) ou "recorte" (um papel da cor da marca cortado à mão, com o título inclinado e as palavras entre *asteriscos* em amarelo: o título na emenda de uma tela dividida)
- `texto`: o título, curto (na faixa até umas 45 letras, em caixa alta; na etiqueta até umas 28)
- `cor`: a cor da faixa (opcional, padrão vermelho #E8130F) ou da etiqueta (padrão branca); no recorte, padrão a cor da marca
- `corTexto`: a cor do texto (opcional, padrão branco na faixa; na etiqueta, preto ou branco pela cor dela)
- `corForte`: no "recorte": a cor das palavras entre *asteriscos* (opcional, padrão amarelo)

**Peças:** `texto` (Título, campo `texto`, cor, fonte e sombra)

**Prévia:** `src/telas/faixa/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela faixa --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"texto":"O erro que deixa todo degradê torto"}'
```

## `fala_vira`: A fala vira

À esquerda, um microfone com a onda da voz andando; a linha leva até a direita, onde o resultado se escreve letra por letra com o desenho dele (gráfico, texto, vídeo ou imagem). Embaixo, se pedido, uma trilha que se monta sozinha.

**Quando:** A fala diz que falar (ou gravar) vira outra coisa: "eu falo e a explicação vai sendo montada", "o áudio vira a receita", "do que você fala sai o post". `viraEm` na palavra do resultado. Para um processo com mais passos, `fluxo`; para um áudio de mensagem, `conversa`; para uma tarefa que roda sozinha, `tarefa`.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `fala`: o que está escrito embaixo do microfone (padrão "você fala")
- `vira`: no que vira, 1 a 3 palavras ("explicação")
- `viraEm`: o segundo em que o resultado se escreve (a palavra dita). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `desenho`: o desenho do resultado: "grafico" (padrão), "texto", "video", "imagem"
- `trilha`: o nome da trilha que se monta embaixo ("trilha"); sem ele, sem trilha
- `entrada`: como o cartão entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o cartão sai: "recolher" (padrão), "cair", "levado"

**Peças:** `fala` (Fala, campo `fala`, cor, fonte e sombra), `vira` (Resultado, campo `vira`, cor, fonte e sombra), `trilha` (Nome da trilha, campo `trilha`, cor, fonte e sombra)

**Prévia:** `src/telas/fala_vira/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela fala_vira --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"vira":"explicação","viraEm":"fala:\"...\"","desenho":"grafico","trilha":"trilha"}'
```

## `fechamento`: Fechamento com a marca

O fim do vídeo. "cheia": corte seco para um fundo claro com as cores da marca, o logo salta com um anel (sem logo, um disco com as iniciais), o nome cai letra a letra, e embaixo o chamado: as linhas que a fala diz, cada uma na palavra, ou um botão com ícone que é tocado. "sobre": um cartão com a marca e o botão sobre a imagem. "toque": só o chamado solto sobre a imagem: a linha, o botão grande com brilho, o dedo que chega e aperta, e as setas para baixo.

**Quando:** Os últimos segundos, quando a fala faz o chamado ("link na bio", "manda para um amigo", "chama no WhatsApp"). Só a marca da conta. Sem chamado na fala e sem pedido: só a marca. As linhas são as palavras que a pessoa diz; nunca um chamado que ela não fez. Se a legenda continua por cima do fundo claro, ela vai com `tom: "escuro"`. A "toque" é o fim de um ANÚNCIO, que tem o botão da rede embaixo do vídeo ("toque em saiba mais", "clique no botão aqui embaixo"): o `botao` é o nome do botão como a fala diz, `toqueEm` na última palavra, e o cartão vai com `--escurece` (a pessoa atrás escurece e desfoca).

**Campos:**

- `forma`: "cheia" (padrão): a tela inteira, corte seco; "sobre": um cartão sobre a imagem (a pessoa continua aparecendo); "toque": a linha, o botão grande e o dedo, soltos sobre a imagem, sem a marca
- `chao`: (só na "cheia") "claro" ou "escuro": o chão do fecho. Sem dizer, é o da peça (escuro numa peça de fundo vivo:escuro)
- `linhas`: [{ texto, em, botao?, digitado? }] (só na "cheia"): as linhas do chamado, cada uma quando é dita; a primeira vai cheia na cor da marca, as outras com contorno; `botao: true` afunda como um toque; `digitado: true`: a linha é escrita letra a letra no meio da tela, sai, e só então a marca chega (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `botao`: o texto de um botão com ícone embaixo da marca ("Peça a sua caixa") (opcional); na "toque", o nome do botão da rede ("Saiba mais")
- `acao`: o ícone e a cor do botão: "link" (padrão), "whatsapp", "agenda", "comprar"
- `botaoEm`: o segundo em que o botão entra (fala:"palavras"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `toqueEm`: o segundo em que o botão é tocado (a palavra da ação) (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `linha`: uma linha pequena embaixo do botão: o endereço, o horário, a condição que o cliente deu (opcional); na "toque", a linha grande acima do botão ("Toque em")
- `semNome`: true quando o logo da conta já traz o nome escrito: o nome não é escrito de novo (opcional)
- `nomeEm`: só na "sobre": o segundo em que o nome da marca cai, letra a letra (a palavra em que a pessoa diz o nome); sem ele, logo depois de o cartão entrar (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `linhaEm`: o segundo em que a `linha` entra, quando ela é dita (a oferta: "Primeira consulta"); na "sobre", com ele a linha vira o TÍTULO do cartão, grande, acima do botão (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `linhaFimEm`: só na "sobre", com `linhaEm`: o segundo em que a ÚLTIMA palavra da linha pousa, quando é dita (a oferta em dois tempos: "Primeira" e depois "consulta"; fala:"palavra"). Sem ele a linha entra inteira (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `@logo` (Logo, forma), `@nome` (Nome da marca, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fonte e sombra), `botao.@icone` (Ícone do botão, cor), `linha` (Linha, campo `linha`, cor, fonte e sombra), `linhas.<n>` (Linha do chamado, campo `linhas[].texto`, sai da lista)

**Prévia:** `src/telas/fechamento/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela fechamento --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"linhas":[{"texto":"Salva esse vídeo","em":"fala:\"...\""},{"texto":"Manda para quem compra online","em":"fala:\"...\""}]}'
```

## `ficha`: Ficha de uma pessoa

Um cartão alto com uma pessoa: a foto (ou as iniciais) num disco, o nome com o selo verde, duas abas, um número grande que conta dentro de uma caixa e linhas de nome e valor. O cursor troca de aba (o marcador desliza e as linhas mudam), aperta o botão e o cartão vira para o verso, na cor da marca, com o check e a frase.

**Quando:** A fala fala de UMA pessoa atendida pelo negócio ou de quem atende: o paciente, a cliente, o guia, o aluno. Nome, números e linhas vêm da fala, do documento ou da tela do cliente; para ilustrar sem dado dele, use nome fictício e diga que é exemplo. A foto é do cliente: sem ela, pergunte se manda ou se fica sem; sem foto saem as iniciais. Para os dados da própria conta, o `perfil`. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 130 a 150.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão "montar")
- `saida`: como sai: "recolher", "cair", "levado" (padrão "recolher")
- `nome`: o nome da pessoa
- `papel`: a linha de baixo do nome ("Paciente desde 2024") (opcional)
- `foto`: a foto dela: o id de uma mídia do projeto (opcional; sem ela, as iniciais)
- `conferido`: true: o selo verde ao lado do nome
- `aba`: a aba que abre marcada ("Resumo") (opcional, com `abaDepois`)
- `abaDepois`: a aba que o cursor escolhe ("Histórico")
- `trocaEm`: o segundo em que o cursor troca de aba. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: o que é o número em destaque ("Objetivo") (opcional)
- `valor`: o número em destaque, que conta do zero (opcional)
- `casas`: casas depois da vírgula do número (padrão 0)
- `unidade`: o que vem depois do número (" kg") (opcional)
- `nota`: a linha verde embaixo do número ("faltam 3,2 kg") (opcional)
- `linhas`: [{ nome, valor }]: até 4 linhas da primeira aba
- `linhasDepois`: [{ nome, valor }]: as linhas da segunda aba (opcional)
- `apoio`: o botão secundário ("Mensagem") (opcional)
- `botao`: o botão principal ("Agendar") (opcional)
- `apertoEm`: o segundo em que o cursor aperta o botão principal. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase do verso, depois do aperto ("Retorno agendado") (opcional)

**Peças:** `nome` (Nome, campo `nome`, cor, fonte e sombra), `@valor` (Número, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fundo, fonte e sombra)

**Prévia:** `src/telas/ficha/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela ficha --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","nome":"Marina Alves","papel":"Paciente desde 2024","conferido":true,"aba":"Resumo","abaDepois":"Histórico","trocaEm":"fala:\"...\"","rotulo":"Objetivo","valor":8,"unidade":" kg","nota":"faltam 3,2 kg","linhas":[{"nome":"Última consulta","valor":"27/10"},{"nome":"Retorno","valor":"em 30 dias"},{"nome":"Plano","valor":"Trimestral"}],"linhasDepois":[{"nome":"Outubro","valor":"-1,4 kg"},{"nome":"Setembro","valor":"-1,8 kg"},{"nome":"Agosto","valor":"-1,6 kg"}],"apoio":"Mensagem","botao":"Agendar","apertoEm":"fala:\"...\"","feito":"Retorno agendado"}'
```

## `fila`: Fila de fotos com foco

De 3 a 5 cartões de foto lado a lado, sem cartão em volta: o do meio inteiro, os vizinhos menores e apagados. A fila é trazida de fora do quadro, cada cartão preenche o painel dele (título e até dois números), o cursor arrasta e a fila anda um cartão, e o do meio cresce enquanto os outros somem.

**Quando:** A fala passa por várias coisas do mesmo tipo e para em UMA: os serviços, os produtos da vitrine, as rotas, os horários do dia. As fotos são do cliente (sem foto, cada cartão sai num tom da cor da marca). Os números e as unidades vêm da fala, do documento ou da tela do cliente. Para uma coisa só, a `vitrine`; para uma lista que se lê, a `lista`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 130 a 150.

**Campos:**

- `casca`: a pele do painel de cada cartão: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `saida`: como sai: "recolher", "cair", "levado" (padrão "levado")
- `itens`: [{ titulo, selo, foto, valor, unidade, valor2, unidade2 }]: de 3 a 5; `foto` = o id de uma mídia do projeto (opcional); os dois números com a unidade embaixo (opcionais)
- `foco`: o cartão que começa no meio, contando de 1 (padrão 2)
- `passaEm`: o segundo em que o cursor arrasta: a fila anda um cartão (opcional). O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `abreEm`: o segundo em que o cartão do meio cresce e os outros somem (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `anda`: como a fila anda no `passaEm`: "desliza" (padrão: o cursor arrasta e ela desliza) ou "seco" (num corte seco, uma casa adiante, o foco já no cartão novo, sem cursor)

**Peças:** `itens.<n>` (Cartão, campo `itens[].titulo`, sai da lista)

**Prévia:** `src/telas/fila/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela fila --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"escuro","itens":[{"selo":"Fácil","titulo":"Morro do Anhangava","valor":"4,1","unidade":"km","valor2":"2h","unidade2":"tempo"},{"selo":"Médio","titulo":"Pico do Marumbi","valor":"8,4","unidade":"km","valor2":"5h","unidade2":"tempo"},{"selo":"Difícil","titulo":"Itaguaré","valor":"12","unidade":"km","valor2":"9h","unidade2":"tempo"}],"foco":2,"passaEm":"fala:\"...\"","abreEm":"fala:\"...\""}'
```

## `filme`: Tira de filme que pula

Uma tira de filme com os quadros do pedido e, em cima, o cartão que toca o vídeo, numa cena escura. A tira enche da esquerda para a direita e o cartão toca liso; os quadros do meio ficam na cor de alerta; depois eles apagam (só 1 a cada poucos fica) e o vídeo passa a pular: um anel salta de quadro aceso em quadro aceso e o cartão troca seco. O chip conta os quadros que sobraram.

**Quando:** A fala explica que um vídeo é feito de quadros e o que acontece quando faltam quadros: "o vídeo trava", "fica picotado", "perde quadros", "pula", a diferença entre liso e travado. Os quadros são seguidos do vídeo do cliente (o agente corta uns 12: `ffmpeg -ss <s> -i <vídeo> -vf fps=8,scale=480:-2 -frames:v 12 projetos/<peça>/public/f%02d.jpg`). `marcaEm` na palavra do problema, `pulaEm` na que diz o efeito ("trava"). Uma tela cheia de 3 a 5 s, sem a pessoa.

**Campos:**

- `imagens`: [{ midia }]: os quadros em ordem (8 a 16; seguidos do vídeo do cliente). Sem nenhum, quadros na cor da marca
- `marcaEm`: o segundo em que os quadros do meio ficam na cor de alerta (fala:"..."); sem ele, 2,2 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `pulaEm`: o segundo em que os marcados apagam e o vídeo passa a pular (fala:"trava"); sem ele, 0,4 s depois de marcar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `passo`: dos quadros marcados, 1 a cada quantos fica aceso (padrão 4)
- `rotulo`: o chip embaixo da tira, com {n} no lugar dos quadros acesos ("{n} quadros": conta para baixo quando pula) (opcional)

**Peças:** `rotulo` (Chip, campo `rotulo`, cor, fonte e sombra)

**Prévia:** `src/telas/filme/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela filme --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagens":[{"midia":"telas/foto/balao-01.jpg"},{"midia":"telas/foto/balao-02.jpg"},{"midia":"telas/foto/balao-03.jpg"},{"midia":"telas/foto/balao-04.jpg"},{"midia":"telas/foto/balao-05.jpg"},{"midia":"telas/foto/balao-06.jpg"},{"midia":"telas/foto/balao-07.jpg"},{"midia":"telas/foto/balao-08.jpg"},{"midia":"telas/foto/balao-09.jpg"},{"midia":"telas/foto/balao-10.jpg"},{"midia":"telas/foto/balao-11.jpg"},{"midia":"telas/foto/balao-12.jpg"}],"marcaEm":"fala:\"...\"","pulaEm":"fala:\"...\"","passo":3,"rotulo":"quadros"}'
```

## `folha`: Folha que se preenche

Uma folha creme no meio, balançando devagar, que vai sendo escrita seção por seção enquanto a pessoa fala: um cabeçalho pequeno na cor da marca, um título e as seções (um rótulo em versalete na cor da marca e o texto, que aparece palavra por palavra). Em cima, se quiser, uma palavra escrita à mão e uma seta ondulada que desce até a folha.

**Quando:** A fala monta um documento em partes, uma depois da outra: um roteiro ("o gancho… o problema… a virada… o convite"), um plano, um briefing, uma receita, um passo a passo escrito. Cada seção com as palavras da fala, curtas (1 a 2 linhas), entrando na palavra em que a fala chega nela; o rótulo é o nome da parte ("Gancho", "Dia 1"). A `palavra` à mão nomeia a folha quando ela entra ("roteiro", "seu plano"). Para itens soltos de uma lista, a `lista`; para conferir e marcar, a `nota`.

**Campos:**

- `palavra`: uma palavra escrita à mão em cima da folha, com a seta ondulada que desce até ela ("anotações") (opcional)
- `cabecalho`: o cabeçalho pequeno da folha, na cor da marca ("Vídeo 3 · Reels de 30 s") (opcional)
- `titulo`: o título da folha (opcional)
- `secoes`: [{ rotulo?, texto, em }]: até 6 seções, na ordem. `rotulo`: o nome da parte, curto ("Gancho"); `texto`: 1 a 2 linhas, com as palavras da fala; `em`: quando a fala chega nela (fala:"palavras"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `cabecalho` (Cabeçalho, campo `cabecalho`, cor, fonte e sombra), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `secoes.<n>` (Seção, campo `secoes[].texto`, sai da lista)

**Prévia:** `src/telas/folha/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela folha --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"palavra":"anotações","cabecalho":"Reels de 30 s","titulo":"Por que a agenda esvazia em janeiro","secoes":[{"rotulo":"Gancho","texto":"Janeiro chega e metade dos horários fica vazia.","em":"fala:\"...\""},{"rotulo":"O problema","texto":"Ninguém lembrou o paciente do retorno.","em":"fala:\"...\""},{"rotulo":"A virada","texto":"Um lembrete no WhatsApp uma semana antes.","em":"fala:\"...\""},{"rotulo":"O convite","texto":"Comenta AGENDA que eu te mando o modelo.","em":"fala:\"...\""}]}'
```

## `grade`: Grade de funções

Um cartão dividido em casas (4 colunas deitado, 2 em pé): cada casa tem um ícone num quadrado, o nome e uma ação pequena. As casas entram em cascata, algumas acendem um ponto verde, o cursor aperta uma e ela cresce do lugar dela até tomar o cartão, na cor da marca, com o ícone grande e a frase.

**Quando:** A fala lista as partes do produto, as funções, os aplicativos com que ele se liga ou os lugares onde ele funciona, e depois fala de UMA delas. De 4 a 8 itens com nome curto, do que a fala, o documento ou a tela do cliente dá. Nunca o logo de outra empresa: só ícones da biblioteca. Para itens que se leem com texto, a `lista`. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como sai: "recolher" (padrão), "cair", "levado"
- `itens`: [{ nome, icone, ligadoEm }]: de 4 a 8; `icone` da biblioteca; `ligadoEm` = o segundo em que o ponto verde acende (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `acao`: a ação pequena embaixo de cada nome ("Abrir", "Ligar") (opcional)
- `colunas`: quantas colunas, de 2 a 4 (padrão: 4 deitado, 2 em pé)
- `aberto`: o item que o cursor aperta, contando de 1 (opcional, com `abertoEm`)
- `abertoEm`: o segundo em que o cursor aperta o item: ele toma o cartão. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase que aparece quando o item toma o cartão ("Clientes ligado"); sem ela, o nome do item

**Peças:** `itens.<n>` (Item, campo `itens[].nome`, sai da lista)

**Prévia:** `src/telas/grade/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela grade --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"escuro","itens":[{"nome":"WhatsApp","icone":"message","ligadoEm":"fala:\"...\""},{"nome":"Pix","icone":"wallet","ligadoEm":"fala:\"...\""},{"nome":"Encomendas","icone":"calendar","ligadoEm":"fala:\"...\""},{"nome":"Cardápio","icone":"utensils"},{"nome":"Vendas","icone":"grafico"},{"nome":"Clientes","icone":"pessoa"},{"nome":"Notas","icone":"file"},{"nome":"Entregas","icone":"pacote"}],"acao":"Abrir","aberto":6,"abertoEm":"fala:\"...\"","feito":"Clientes ligado"}'
```

## `inscrever`: Curtir e se inscrever, com cursor

Os botões de curtir e se inscrever, pequenos no canto de baixo, com um cursor que clica nos dois.

**Quando:** O pedido manda pedir like e inscrição, ou a pessoa pede ("se inscreve no canal"): entra quando ela fala disso, ou nos primeiros segundos se o pedido mandar no início. 3 a 5 segundos.

**Campos:**

- `curtir`: o texto do botão de curtir (padrão "Gostei")
- `inscrever`: o texto do botão de inscrição (padrão "Inscreva-se")
- `inscrito`: o texto depois do clique (padrão "Inscrito")
- `clique`: quantos segundos depois de entrar o cursor clica em curtir (padrão 0,9)

**Peças:** `@logo` (Logo), `curtir` (Gostei, campo `curtir`, cor, fonte e sombra), `inscrever` (Inscrever, campo `inscrever`, cor, fonte e sombra)

**Prévia:** `src/telas/inscrever/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela inscrever --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado embaixo --campos '{}'
```

## `isolar`: Isolar o que está na foto

Uma foto do cliente toma o quadro numa moldura, e na palavra da coisa ela se separa da foto: um contorno macio na cor da marca nasce colado na silhueta, o resto da foto perde a cor e clareia até sumir no chão, a moldura some e a coisa fica sozinha no branco, ainda andando.

**Quando:** A fala aponta UMA coisa dentro de uma foto do cliente (o produto na prateleira, o prato na mesa, o aparelho na sala, a pessoa no grupo): "é ESTE aqui". A foto entra quando a coisa começa a ser dita e se separa na palavra dela (`isolaEm`). Precisa do recorte da mesma foto no mesmo tamanho: `recortar <foto> --saida midias/<nome>.png --inteiro` (`--objeto` quando a coisa não é uma pessoa), e as duas no projeto com `projeto midia por`. Um por ideia; nunca numa foto em que a coisa já ocupa quase o quadro todo (não sobra nada para desbotar).

**Campos:**

- `imagem`: a foto do cliente (uma mídia do projeto)
- `recorte`: a mesma foto sem o fundo, no mesmo tamanho: o PNG do `recortar <foto> --inteiro` (uma mídia do projeto)
- `isolaEm`: o segundo em que a coisa se separa: a palavra que a nomeia. Sem ele, 0,8 s depois de a foto entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cor`: a cor do contorno (opcional; padrão: a da marca)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/isolar/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela isolar --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagem":"telas/isolar/foto.jpg","recorte":"telas/isolar/recorte.png","isolaEm":"fala:\"...\""}'
```

## `janela`: Janela com uma coisa dentro

Uma janela de computador com uma coisa só dentro: a foto ou o vídeo do cliente, uma conversa, uma lista, a semana da agenda (um recado vira horário marcado) ou números grandes. O que está dentro entra pedaço por pedaço, e o fim é igual ao começo.

**Quando:** A fala mostra UMA coisa que se vê numa tela: a conversa que chega de noite, o horário que cai na agenda, a ficha, os passos, o resultado. É também a página de dentro que se mexe de um carrossel do estilo Faixa. O conteúdo é do assunto do cliente, com nomes inventados e plausíveis, nunca um paciente ou cliente de verdade. Para várias coisas na mesma tela, a `tela_sistema`. De 4 a 6 s.

**Campos:**

- `barra`: o que a barra de cima diz: o nome da tela, do passo, do dia ("Quinta-feira")
- `bolinhas`: false tira as três bolinhas (quando não é uma tela de computador: uma receita, um passo) (padrão: true)
- `midia`: DENTRO, uma imagem ou um vídeo: o id da mídia do projeto. Preencha UM dos de dentro: `midia`, `mensagens`, `linhas`, `agenda` ou `numeros`
- `mensagens`: DENTRO, uma conversa: [{ texto, eu, hora }], até 5; `eu`: true = o negócio, sem ele = o cliente
- `linhas`: DENTRO, uma lista: [{ rotulo, texto, selo }], até 5
- `titulo`: o alto da lista (o nome da pessoa, do pedido) (opcional)
- `detalhe`: a linha embaixo do título da lista (opcional)
- `agenda`: DENTRO, a semana: { dias:[…5], horas:[…5], marcados:[{dia, hora, altura, nome}], novo:{dia, hora, nome, quando}, recado:{nome, texto} }: `dia` e `hora` são a posição na lista, a partir de 0 (`hora` aceita 1.5); o `recado` aparece e vira o horário `novo`
- `numeros`: DENTRO, números grandes: [{ valor, rotulo }], até 4 ("500 g", "farinha")
- `chao`: "pontos" (padrão): enche o quadro com o chão escuro de pontos, na cor da marca; "nenhum": só o desenho, como um cartão sobre o vídeo
- `altura`: a altura do meio do desenho, em % do quadro, com o chão de pontos (opcional): suba ou desça para caber com um título
- `dura`: quanto leva a volta inteira, em segundos (opcional). Acabou a volta, o desenho fica parado e inteiro até sair
- `letra`: a família dos títulos: "Bricolage Grotesque" (a do estilo Faixa) ou outra da lista; sem ela, a da conta
- `cores`: { fundo, destaque, janela } em #rrggbb, só quando a cor da marca da conta não serve (opcional)

**Peças:** `barra` (Barra, campo `barra`), `mensagens.<n>` (Mensagem, campo `mensagens[].texto`, sai da lista), `titulo` (Título, campo `titulo`), `linhas.<n>` (Linha, campo `linhas[].rotulo`, sai da lista), `numeros.<n>` (Número, campo `numeros[].valor`, sai da lista)

**Prévia:** `src/telas/janela/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela janela --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"altura":50,"letra":"Bricolage Grotesque","barra":"Quinta-feira","agenda":{"dias":["Seg","Ter","Qua","Qui","Sex"],"horas":["9h","10h","11h","14h","15h"],"marcados":[{"dia":0,"hora":0,"altura":1.5,"nome":"Caio M."},{"dia":1,"hora":0.6,"altura":1.2,"nome":"Teresa N."},{"dia":2,"hora":1.6,"altura":1.6,"nome":"Bento A."},{"dia":4,"hora":0.8,"altura":1.4,"nome":"Davi L."}],"novo":{"dia":3,"hora":3,"nome":"Rute S.","quando":"14h"},"recado":{"nome":"Rute","texto":"Quinta às 14h está ótimo!"}}}'
```

## `lamina`: Lâmina de tela cheia

A tela inteira com o fundo claro da marca, em corte seco a partir da pessoa e de volta (a voz continua): a prova (um fato, com um número grande que conta e pousa, o detalhe e a fonte), a oferta (o que a pessoa recebe, um item com check por linha) ou o método (etapas numeradas ligadas por uma linha que se desenha).

**Quando:** Num vídeo de vendas, quando a fala para de ser conversa e vira lista ou prova: "funciona assim: primeiro… depois…" (metodo), "você recebe…" (oferta), "oito em cada dez…" (prova). Toma o quadro inteiro: nada mais na tela enquanto ela está (o lugar e o tamanho do cartão não mudam nada). Poucas no vídeo: no máximo um terço do tempo. Só fatos, números e fontes que a fala ou um documento do cliente dá. Até 4 itens (5 no metodo), cada um com até 40 letras.

**Campos:**

- `tipo`: "prova", "oferta" ou "metodo"
- `titulo`: o título da lâmina, curto (até 28 letras)
- `itens`: oferta e metodo: [{ texto, em }], cada item entra na palavra em que é dito. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `numero`: prova: o número, que conta de 0 (opcional: uma prova pode ser só o título, o detalhe e a fonte)
- `numeroEm`: prova: o segundo em que o número é dito: ele pousa aí, com o som do pouso. Sem ele, pousa 1,2 s depois de a lâmina entrar, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `casas`: prova: casas depois da vírgula (opcional, padrão 0)
- `prefixo`: prova: o que vem colado antes do número ("R$ ", "+") (opcional)
- `sufixo`: prova: o que vem colado depois ("%", " mil") (opcional)
- `detalhe`: prova: a frase que diz o que o fato é (opcional)
- `fonte`: prova: de onde vem, escrito inteiro ("Fonte: pesquisa com 212 clientes")

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `@numero` (Número, cor, fonte e sombra), `detalhe` (Detalhe, campo `detalhe`, cor, fonte e sombra), `fonte` (Fonte, campo `fonte`, cor, fonte e sombra), `itens.<n>` (Item, campo `itens[].texto`, sai da lista)

**Prévia:** `src/telas/lamina/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela lamina --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"tipo":"oferta","titulo":"O que vem na caixa","itens":[{"texto":"3 vidros: suave, médio e forte","em":"fala:\"...\""},{"texto":"Cartão com 5 receitas","em":"fala:\"...\""},{"texto":"Frete para todo o Brasil","em":"fala:\"...\""}]}'
```

## `legenda`: Legenda palavra por palavra

A fala em grupos de poucas palavras, cada palavra entrando quando é dita, com as palavras do assunto na cor de destaque. Embaixo no YouTube (acima dos botões quando eles estão lá), no meio de baixo no celular. Fica sempre por cima dos cartões, e sai inteira de baixo de um cartão que esteja no lugar dela (desce, ou sobe quando embaixo não cabe).

**Quando:** Só quando o pedido pede legenda com palavras (mandar seguir um vídeo que tem legenda não é pedir): aí ela vai do começo ao fim da fala; se o cliente mandou seguir um vídeo com legenda, no estilo dela (a cor do texto e a do destaque tiradas do pixel dela, caixa alta se ela usa, quantas palavras por vez). Sem pedido, nenhum vídeo tem legenda, a não ser no trecho que a skill do estilo manda legendar (no vlog, a fala de quem está difícil de ouvir, com `--vozes`, e as frases ouvidas na abertura na batida): aí só ali (`--em`/`--ate`).

**Campos:**

- `destaques`: as palavras do assunto que saem na cor de destaque (opcional)
- `fortes`: as frases fortes, como são ditas, até 3 palavras cada ("não resolvem", "lipedema", o nome de cada coisa de que o vídeo fala): na hora em que a fala diz uma, ela toma a legenda sozinha, GRANDE (a palavra gigante de um reel; opcional)
- `corForte`: a cor da frase forte (opcional, padrão a cor do texto)
- `impacto`: as frases fortes de IMPACTO, como são ditas, até 3 palavras cada: a dor, o problema ou o alerta da fala ("inflamada", "não é normal"). Saem grandes como as fortes e VERMELHAS. Poucas: 1 a 3 no vídeo (opcional)
- `corImpacto`: a cor da frase de impacto (opcional, padrão vermelho #EC1018)
- `cor`: a cor do texto, do pixel da referência (opcional, padrão branco)
- `corDestaque`: a cor das palavras em destaque, do pixel da referência (opcional, padrão a cor da marca)
- `porVez`: quantas palavras ficam juntas na tela (opcional, padrão 3)
- `acende`: true: a palavra que está sendo dita também na cor de destaque (opcional)
- `caixaAlta`: true: tudo em caixa alta (opcional)
- `tamanho`: o tamanho da letra no YouTube, em px (opcional, padrão 54)
- `altura`: onde fica o meio da legenda, de 0 (no alto) a 1 (embaixo) (opcional; padrão embaixo no YouTube, 0,62 no celular): para tirá-la de cima da boca ou do logo da camisa
- `fixa`: true: a legenda fica onde o x e o y dela dizem, mesmo com um cartão na faixa ou numa tela dividida (sem ele, sai de baixo do cartão e acompanha a emenda sozinha). O editor liga quando a pessoa arrasta a legenda: foi ela que a pôs ali, então mude o lugar só quando o pedido mandar (opcional)
- `quebra`: como a fala vira grupos (o ponto final fecha sempre o grupo): "pontuacao" fecha também na vírgula (com 2 palavras ou mais) e em 24 letras; "pausa" fecha numa pausa de 0,5 s ou no fim da frase; sem ele, numa pausa ou numa pontuação qualquer (opcional)
- `tom`: "escuro": letras escuras sem contorno; "claro": letras claras. Sem ele a legenda escolhe sozinha: letra escura sobre uma tela cheia de chão claro (o papel de uma `cena`, o `fechamento`), clara sobre a gravação e sobre a noite (opcional)
- `contorno`: a grossura do traço preto em volta de cada letra, em px (opcional, padrão 1.25: um fio); 5.4 é o traço grosso da legenda dos cortes, que se lê sobre qualquer fundo
- `grupo`: como o grupo de palavras aparece: "inteiro" = o grupo todo de uma vez, parado, só a cor muda (a legenda dos cortes); "fixo" = cada palavra aparece quando é dita, já no lugar final (a linha não anda); sem ele o grupo cresce palavra a palavra e se recentra (opcional)
- `estilo`: "acompanha": a letra de texto, as palavras já ditas em cinza e a que está sendo dita forte; para uma legenda no alto que se lê como uma frase; "frase": a frase inteira na tela, cada palavra acendendo quando é dita; "degrau": duas palavras por vez, a segunda um degrau abaixo e a forte grande em itálica; "tarja": o grupo inteiro apagado, cada palavra acende quando é dita e uma tarja da cor da marca varre as de `destaques` (para um chão escuro e liso, com `porVez` 3); "marcada": pesada e inclinada, o anel na cor da marca e as palavras de `destaques` em amarelo; sobre uma tela de chão claro sai escura, sem anel, com o destaque na cor da marca (a do reel de notícia, com `porVez` 3). Uma linha por vez, e o lugar segue a cena: em cima da faixa do título numa tela dividida, abaixo dos cartões numa tela cheia, e onde o `y` diz com a pessoa inteira (opcional)
- `pintar`: "maior": a palavra mais comprida de cada grupo sai na cor de destaque (opcional)
- `fonte`: a família da letra, uma da biblioteca ("Montserrat", "Anton", "Bebas Neue"…); padrão a dos títulos (opcional)
- `sombra`: uma sombra escura e macia em volta de cada letra clara (nunca uma faixa de lado a lado), para ela se ler sobre uma imagem clara ou agitada. Sem dizer, a legenda a põe sozinha sobre uma foto ou um vídeo de apoio (a imagem que enche o quadro, o print sob a narração) e não põe sobre a gravação de quem fala; true: sempre; false: nunca (opcional)
- `texto`: um texto no lugar da fala, espalhado entre o começo e o fim do cartão: só para um trecho sem fala (opcional)
- `vozes`: quem é cada voz e a cor dela, {"C":{"quem":"motorista","cor":"#FFD84D"}}; cada palavra diz a voz dela em `f` (opcional: `projeto cartao legenda --vozes` põe as duas coisas)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/legenda/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela legenda --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"texto":"um novo suplemento para a sua saúde","destaques":["suplemento"],"corDestaque":"#4aa8ff"}'
```

## `leque`: Cartões que entram num campo

De 3 a 6 cartões coloridos em leque. A mão pega um por um e solta num campo embaixo, que conta quantos já entraram; no fim ela aperta o botão e os cartões voltam ao leque. O começo e o fim são o mesmo desenho: repete sem emenda.

**Quando:** A fala junta coisas numa só ("agenda, prontuário e receita no mesmo lugar", "cinco ingredientes", "tudo numa mala"). É também a capa que se mexe de um carrossel do estilo Faixa. Os nomes são curtos (uma palavra) e do assunto do cliente; cada cartão tem uma figura: uma imagem de fundo transparente do projeto, ou um ícone. De 4 a 6 s, uma vez no vídeo.

**Campos:**

- `itens`: [{ nome, cor, midia, icone }]: de 3 a 6; `nome` até 11 letras (com 6 cartões, até 10); `cor` do papel (#rrggbb, clara; opcional); a figura é `midia` (o id de uma imagem do projeto, de fundo transparente) ou `icone` (um nome da lista de ícones)
- `campo`: { vazio, cheio, um, varios }: o que o campo diz antes e depois ("Solte aqui", "Tudo junto") e como se conta ("item", "itens")
- `dica`: a etiqueta torta embaixo do campo ("Arraste e veja") (opcional)
- `chao`: "pontos" (padrão): enche o quadro com o chão escuro de pontos, na cor da marca; "nenhum": só o desenho, como um cartão sobre o vídeo
- `altura`: a altura do meio do desenho, em % do quadro, com o chão de pontos (opcional): suba ou desça para caber com um título
- `dura`: quanto leva a volta inteira, em segundos (opcional). Acabou a volta, o desenho fica parado e inteiro até sair
- `letra`: a família dos títulos: "Bricolage Grotesque" (a do estilo Faixa) ou outra da lista; sem ela, a da conta
- `cores`: { fundo, destaque, janela } em #rrggbb, só quando a cor da marca da conta não serve (opcional)

**Peças:** `itens.<n>` (Cartão, campo `itens[].nome`, sai da lista)

**Prévia:** `src/telas/leque/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela leque --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"altura":50,"letra":"Bricolage Grotesque","itens":[{"nome":"Farinha","icone":"pacote"},{"nome":"Água","icone":"garrafa"},{"nome":"Tempo","icone":"relogio"},{"nome":"Fogo","icone":"fogo"},{"nome":"Carinho","icone":"coracao"}],"campo":{"vazio":"Ponha na tigela","cheio":"Na tigela","um":"coisa","varios":"coisas"},"dica":"Guarde a receita"}'
```

## `lista`: Lista que acende com a fala

Um cartão com título e itens; todos aparecem apagados e cada um acende quando a pessoa diz.

**Quando:** A pessoa enumera: os tópicos do vídeo, passos, prós e contras, quem pode e quem não pode, sintomas, efeitos colaterais. De 2 a 6 itens curtos.

**Campos:**

- `titulo`: o assunto da lista, curto (opcional)
- `itens`: [{ texto, em, icone? }]: o texto curto do item e quando a pessoa diz (fala:"palavras do item"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `icone`: "numero" (padrão), "check", "x", "ponto", "alerta": o selo dos itens
- `antecipar`: true (padrão): os itens aparecem apagados e acendem um a um; false: cada item só entra quando é dito
- `marca`: o mesmo que `icone`, com as palavras de quem conta passos: "numero", "certo" (check verde), "erro" (x vermelho) (opcional)
- `umPorVez`: true: UM item por vez, grande: o cartão troca de item na palavra, com a conta ("2/3") e os pontos embaixo; para uma lista dita devagar (3 erros, 4 passos) (opcional)
- `marcarEm`: o segundo em que a fala dá os itens por resolvidos: todos ganham o check verde, um depois do outro; só quando a fala diz isso (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `fonte`: { rotulo?, valor }: de onde a lista vem, numa linha em cima do cartão ("Segundo a" · "pesquisa de 2025"), com as palavras do cliente (opcional)
- `tom`: sem dizer, o cartão segue o CHÃO: claro sobre uma tela clara e no painel claro do YouTube em pé; sobre a gravação, o da casa (escuro, letra branca). "claro": o cartão branco com letra escura também sobre a pessoa (num vídeo de vendas, todos os cartões no mesmo tom); "escuro": o da casa sempre (opcional)
- `forma`: "etiqueta": a lista compacta no alto à esquerda da área segura, que cresce item a item com o da vez aceso e clareia com os checks em `marcarEm` (deixa o meio do quadro para a imagem e para outro cartão; x, y e lado não a movem; `icone`, `fonte`, `umPorVez` e `tom` não valem nela). Padrão: o cartão (opcional)
- `chipNoPrimeiro`: true: o item que entra junto com o cartão (menos de 0,15 s depois) também toca o chip dele; padrão: esse fica calado, porque o cartão já soou

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `fonte` (Fonte, campo `fonte.valor`, cor, fonte e sombra), `itens.<n>` (Item, campo `itens[].texto`, sai da lista)

**Prévia:** `src/telas/lista/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela lista --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado esquerda --campos '{"titulo":"Neste vídeo","itens":[{"texto":"Como funciona","em":"fala:\"...\""},{"texto":"Para quem serve","em":"fala:\"...\""},{"texto":"Os cuidados","em":"fala:\"...\""}]}'
```

## `lista_trancada`: Lista trancada

Uma lista inteira à vista, com os itens fora de foco e um cadeado em cada um; na palavra certa o cadeado do primeiro treme, abre e a cor da marca acende a linha. Nasce em tela cheia, com a marca da conta em volta.

**Quando:** A fala promete uma lista e entrega um item agora ("são três ajustes; o primeiro já dá pra fazer hoje"): segura quem assiste até o fim, ou leva para a legenda do post. Os itens são os da fala ou do cliente: quem pausar lê quantos são. Todos os itens ditos um a um é a `lista`.

**Campos:**

- `rotulo`: a linha pequena no alto, 1 a 3 palavras: onde ou quando isso acontece ("No WhatsApp", "23:04") (opcional)
- `linhas`: [{ texto, jeito, em }]: as linhas da frase, de cima para baixo, até 5. Cada uma fica numa linha só e encolhe até caber: curtas, de 1 a 4 palavras. `jeito`: "grande" (a letra da marca, pesada; o padrão), "apoio" (menor e apagada: as palavras que só ligam), "forte" (a palavra que fica, na letra que se destaca: uma por cartão). `em`: quando a linha é dita (fala:"…"); as palavras dela entram uma a uma. Aqui, 2 ou 3 linhas em cima da lista. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `itens`: [{ texto }]: de 3 a 6 itens, 1 a 4 palavras cada, na ordem
- `abreEm`: o segundo em que o primeiro destranca (fala:"…"). Sempre: sem ele abre 0,5 s depois da última palavra, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `abertos`: quantos destrancam, do primeiro em diante (padrão 1)

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `linhas.<n>` (Linha, campo `linhas[].texto`, sai da lista), `itens.<n>` (Item, campo `itens[].texto`, sai da lista)

**Prévia:** `src/telas/lista_trancada/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela lista_trancada --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"Sem mudar nada","linhas":[{"texto":"O primeiro","jeito":"forte","em":"fala:\"...\""},{"texto":"já dá pra","jeito":"grande","em":"fala:\"...\""},{"texto":"fazer hoje.","jeito":"grande","em":"fala:\"...\""}],"itens":[{"texto":"Responder na hora"},{"texto":"Explicar sem pressa"},{"texto":"Oferecer dois horários"}],"abreEm":"fala:\"...\""}'
```

## `logo_animado`: Logo que se mexe

A logo, no meio, fazendo um movimento curto: `pulo` (agacha, pula, pousa, assenta e um brilho passa por ela) ou `entrada` (some num ponto, o símbolo volta passando do tamanho e o nome aparece do lado dele). A marca nunca é redesenhada: é a peça de logo do projeto (símbolo e nome se movem separados), uma imagem da logo, ou a logo da conta. O cartão inteiro é UMA volta: começa e termina na logo inteira parada.

**Quando:** O pedido é a logo animada: um GIF ou uma figurinha da logo (uma peça `quadrado`, `--saida gif`, com este cartão do segundo 0 ao fim: `projeto logo animar`), ou a assinatura no fim de um vídeo (`modo: "assinatura"` nos últimos 3 s: toca uma vez e segura a logo inteira). Um movimento só, curto (2 a 3 s); nunca no meio de uma fala, nunca para enfeitar um cartão.

**Campos:**

- `movimento`: "pulo" (padrão) ou "entrada"
- `peca`: o id de uma peça de logo deste projeto (`projeto logo montar`); sem `peca` nem `imagem`: a logo da conta (opcional)
- `slide`: qual versão de cor da peça: o id ou o nome do slide (opcional, padrão a primeira; use a de letra clara sobre um fundo escuro)
- `imagem`: no lugar da peça, uma imagem da logo: o id de uma mídia do projeto, de fundo transparente (opcional)
- `brilho`: o brilho que passa no fim: true ou false (opcional; padrão: só no pulo; false para uma logo com fundo cheio)
- `modo`: "assinatura": toca uma vez e segura a logo inteira até o cartão sair (o fim de um vídeo). Sem ele é um laço: o cartão é uma volta (opcional)
- `volta`: só na assinatura: quantos segundos a entrada leva (opcional; padrão 2,4 no pulo e 2,8 na entrada; o cartão dura isso mais 1 s parado)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/logo_animado/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela logo_animado --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"movimento":"pulo","imagem":"telas/logo_animado/logo.png"}'
```

## `manchete`: Manchete de jornal

Um cartão branco como um recorte de jornal: o veículo e a data em cima, o chapéu em vermelho, o título em letra serifada com um trecho que o marca-texto pinta na cor da marca.

**Quando:** A fala cita uma notícia. Só de um documento que o cliente mandou (o veículo, a data e as palavras como estão impressos): nunca invente veículo, data nem título.

**Campos:**

- `veiculo`: o nome do veículo, como está impresso
- `data`: a data da publicação, como está impressa (opcional)
- `chapeu`: a linha pequena em cima do título ("Economia") (opcional)
- `antes`: o título até o trecho marcado (opcional)
- `marcado`: o trecho do título que o marca-texto pinta
- `depois`: o resto do título (opcional)
- `marcadoEm`: o segundo em que a pessoa cita o trecho: o marca-texto passa aí (opcional; sem ele, quando o cartão entra). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `veiculo` (Veículo, campo `veiculo`, cor, fonte e sombra), `data` (Data, campo `data`, cor, fonte e sombra), `chapeu` (Chapéu, campo `chapeu`, cor, fonte e sombra), `@titulo` (Título, cor, fonte e sombra)

**Prévia:** `src/telas/manchete/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela manchete --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"veiculo":"Diário da Cidade","data":"12 de março de 2026","chapeu":"Economia","antes":"Vendas pela internet","marcado":"crescem pelo terceiro ano","depois":"no comércio local","marcadoEm":"fala:\"...\""}'
```

## `mapa`: Mapa com o caminho

Um mapa de ruas inclinado à noite: o pino finca no lugar, o caminho se desenha pelas ruas e chega ao destino, com os minutos contando junto e a placa do destino saltando no fim. Num painel (sobre a gravação ou na metade livre da tela dividida) ou no quadro inteiro.

**Quando:** A fala diz onde um lugar fica ou a que distância está de outro ("a quatro minutos do metrô", "pertinho do shopping"): a clínica, a loja, o imóvel. Só o tempo e os nomes que a fala, um documento ou a tela do cliente dá. É um mapa desenhado, de lugar nenhum: deixe o `aviso`, e não escreva uma rua que ninguém disse. Com o mapa ou a foto do lugar no pedido, use a do cliente. O prédio é o `predio`; o apartamento por dentro, a `planta`.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto ("Residencial") (opcional)
- `nome`: o nome do lugar, como a fala diz (opcional)
- `tempo`: o número que conta enquanto o caminho se desenha (os minutos); sem ele, só o caminho (opcional)
- `unidade`: a unidade do número (padrão "min")
- `pinoEm`: o segundo em que o pino finca (o nome do lugar). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotaEm`: o segundo em que o caminho começa a se desenhar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `chegaEm`: o segundo em que ele chega: o destino dito. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `destino`: a placa do destino ("Metrô") (opcional)
- `icone`: o ícone da placa, da biblioteca (padrão: local)
- `rua`: o nome da rua do caminho, só se a fala disser (opcional)
- `travessa`: o nome da rua que cruza, só se a fala disser (opcional)
- `aviso`: o aviso do canto (padrão "mapa ilustrativo")
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Nome, campo `nome`, cor, fonte e sombra), `@numero` (Tempo, cor, fonte e sombra), `destino` (Destino, campo `destino`, cor, fonte e sombra), `aviso` (Aviso, campo `aviso`, cor, fonte e sombra)

**Prévia:** `src/telas/mapa/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela mapa --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"Residencial","nome":"Vista Clara","tempo":4,"letra":"serifa","pinoEm":"fala:\"...\"","rotaEm":"fala:\"...\"","chegaEm":"fala:\"...\"","destino":"Metrô","icone":"local","rua":"Rua das Flores"}'
```

## `medidor`: Número com o período em barras

Um cartão com o nome do que se mede, um número grande que conta até o valor e, ao lado, as barras do período (os dias da semana, os meses) crescendo uma a uma. O cursor aponta uma barra: as outras se apagam e uma pílula diz o valor dela.

**Quando:** A fala dá um número E como ele se distribui num período (a semana, os últimos meses): consultas da semana com o dia mais cheio, vendas do mês, treinos. Só números que a fala, um documento ou a tela do cliente dá: nunca invente as barras. Um número solto é a `numero`; uma comparação entre coisas é a `barras`; parte de um todo é o `anel`. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como sai: "recolher" (padrão), "cair", "levado"
- `icone`: um ícone da biblioteca para o que se mede (padrão: activity) (opcional)
- `titulo`: o que se mede ("Encomendas da semana")
- `quando`: o que vai no canto ("Hoje") (opcional)
- `valor`: o número grande (conta de 0 até ele)
- `casas`: casas depois da vírgula (opcional, padrão 0)
- `unidade`: a unidade, pequena, depois do número ("pedidos", "km") (opcional)
- `valorEm`: o segundo em que o número é dito (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: a linha de baixo do número (opcional)
- `barras`: [{ rotulo, valor }]: de 2 a 7 barras do período; `rotulo` curto ("S", "Jan")
- `destaque`: a barra que o cursor aponta, contando de 1 (opcional, com `destaqueEm`)
- `destaqueEm`: o segundo em que o cursor aponta a barra. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `dica`: o que a pílula diz sobre a barra apontada ("31 no sábado") (opcional)

**Peças:** `icone` (Ícone, campo `icone`, cor), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `@numero` (Número, cor, fonte e sombra), `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra)

**Prévia:** `src/telas/medidor/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela medidor --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"escuro","entrada":"pousar","icone":"grafico","titulo":"Encomendas da semana","quando":"Hoje","valor":126,"unidade":"pedidos","valorEm":"fala:\"...\"","rotulo":"Sábado é o dia mais cheio","barras":[{"rotulo":"S","valor":11},{"rotulo":"T","valor":13},{"rotulo":"Q","valor":15},{"rotulo":"Q","valor":19},{"rotulo":"S","valor":24},{"rotulo":"S","valor":31},{"rotulo":"D","valor":13}],"destaque":6,"destaqueEm":"fala:\"...\"","dica":"31 no sábado"}'
```

## `mensagem`: Mensagem recebida ou notificação

Um cartão branco com a mensagem que alguém mandou: por onde chegou, a hora e o texto numa bolha. Pode ganhar um contador embaixo que sobe ("Sem resposta há 2 h… 6 h"), ficar cinza e levar um carimbo vermelho ("Foi para o concorrente"). Na forma "notificacao" é o aviso que cai no celular, vibra e pulsa.

**Quando:** A fala conta de uma mensagem que chegou (um cliente que escreveu e ficou sem resposta, um pedido que entrou, um Pix, uma avaliação). A forma "mensagem" para a história de UMA mensagem; "notificacao" para algo que acabou de chegar. Uma conversa de vai e volta é a tela `conversa`. Os textos são os que a fala dá; o contador e o carimbo só quando a fala conta isso.

**Campos:**

- `forma`: "mensagem" (padrão) ou "notificacao" (opcional)
- `app`: por onde chegou, como a fala diz ("WhatsApp", "Instagram", "E-mail", "Site"); "WhatsApp" pinta a bolha e o ícone de verde
- `icone`: um ícone da biblioteca no lugar do padrão: chat, bell, dinheiro, estrela, pacote, telefone… (opcional)
- `de`: mensagem: quem mandou (opcional)
- `hora`: mensagem: a hora no canto ("21:47") (opcional)
- `texto`: o que a mensagem diz (na notificação, a linha de baixo)
- `esperaRotulo`: mensagem: o que o contador conta ("Sem resposta há") (opcional, com `espera`)
- `espera`: mensagem: os valores do contador, cada um no seu segundo: [{ texto: "2 h", em }, { texto: "6 h", em }] (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `perdidaEm`: mensagem: o segundo em que o cartão fica cinza (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `carimbo`: mensagem: o texto do carimbo vermelho ("Foi para outra loja") (opcional, com `carimboEm`)
- `carimboEm`: mensagem: o segundo em que o carimbo bate. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `titulo`: notificacao: a linha de cima ("Pedido novo")
- `quando`: notificacao: o que vai no canto ("agora", "há 2 min") (opcional)
- `agoraEm`: notificacao: o segundo em que ela pulsa (a palavra em que a fala diz "na hora") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `icone` (Ícone, campo `icone`, cor), `app` (Aplicativo, campo `app`, cor, fonte e sombra), `de` (De, campo `de`, cor, fonte e sombra), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `texto` (Mensagem, campo `texto`, cor, fonte e sombra), `carimbo` (Carimbo, campo `carimbo`, cor, fonte e sombra)

**Prévia:** `src/telas/mensagem/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela mensagem --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"app":"WhatsApp","hora":"21:47","texto":"Oi! Vocês entregam ainda hoje?","esperaRotulo":"Sem resposta há","espera":[{"texto":"2 h","em":"fala:\"...\""},{"texto":"4 h","em":"fala:\"...\""},{"texto":"6 h","em":"fala:\"...\""}],"perdidaEm":"fala:\"...\"","carimbo":"Comprou em outra loja","carimboEm":"fala:\"...\""}'
```

## `miniaturas`: Miniaturas que contam

Uma grade de quadros pequenos (as imagens do pedido, repetidas até encher) numa cena escura, que nasce e conta: uma a uma em fila, ou do meio para fora com o chip contando até o total. Opcionais: a chave em cima ("um segundo de vídeo"), a lupa que salta de casa em casa acendendo as que visita, as outras que apagam, e o recolher até um cartão.

**Quando:** A fala fala de QUANTIDADE de imagens ou de quadros: "um vídeo são 30 fotos por segundo", "900 imagens em 30 segundos", "escolhemos as melhores entre centenas", "olhamos quadro a quadro". As imagens são quadros do vídeo do cliente (o agente corta uns 8 a 12 com ffmpeg: `ffmpeg -i <vídeo> -vf fps=2,scale=480:-2 projetos/<peça>/public/q%02d.jpg`) ou fotos dele. `contaEm` na palavra do número, `lupaEm` na que procura ("olhamos", "escolhemos"), `apagaEm` na que descarta, `recolheEm` quando a fala fica com uma. Uma tela cheia de 2 a 6 s, sem a pessoa.

**Campos:**

- `imagens`: [{ midia }]: as imagens (quadros do vídeo do cliente, fotos), na ordem; se repetem até encher a grade (sem nenhuma, casas na cor da marca)
- `total`: o número que o chip mostra no fim (30, 900); padrão: quantas casas a grade tem
- `colunas`: quantas colunas (padrão: 10 no YouTube e 5 em pé; com "meio", 16 e 8) (opcional)
- `linhas`: quantas linhas (padrão: 3 no YouTube e 6 em pé; com "meio", 9 e 14) (opcional)
- `enche`: "fila" (uma a uma na ordem de leitura, calado; padrão) ou "meio" (do meio para fora em 1 s, contando, com um sopro)
- `rotulo`: o texto do chip embaixo, com {n} no lugar do número (padrão "{n} quadros")
- `chave`: o rótulo da chave que abraça a grade por cima depois que ela enche ("um segundo de vídeo") (opcional)
- `contaEm`: o segundo em que a grade começa a encher (fala:"..."); sem ele, ao entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `lupaEm`: o segundo em que a lupa começa a passar de casa em casa (fala:"olhamos") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `visitas`: quantas casas a lupa visita e acende (padrão 8; uma a cada 0,28 s)
- `apagaEm`: o segundo em que as casas não visitadas apagam e a lupa sai (fala:"descartamos") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `recolheEm`: o segundo em que a grade recolhe e fica só um cartão no meio (a primeira visitada) (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Chip, campo `rotulo`, cor, fonte e sombra), `chave` (Chave, campo `chave`, cor, fonte e sombra)

**Prévia:** `src/telas/miniaturas/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela miniaturas --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagens":[{"midia":"telas/foto/balao-01.jpg"},{"midia":"telas/foto/balao-02.jpg"},{"midia":"telas/foto/balao-03.jpg"},{"midia":"telas/foto/balao-04.jpg"},{"midia":"telas/foto/balao-05.jpg"},{"midia":"telas/foto/balao-06.jpg"},{"midia":"telas/foto/balao-07.jpg"},{"midia":"telas/foto/balao-08.jpg"},{"midia":"telas/foto/balao-09.jpg"},{"midia":"telas/foto/balao-10.jpg"},{"midia":"telas/foto/balao-11.jpg"},{"midia":"telas/foto/balao-12.jpg"}],"total":30,"rotulo":"fotos","chave":"um segundo de vídeo","contaEm":"fala:\"...\"","lupaEm":"fala:\"...\"","visitas":8,"apagaEm":"fala:\"...\"","recolheEm":"fala:\"...\""}'
```

## `mosaico`: Mosaico que se multiplica

Seis cartões brancos com as fotos do pedido; na palavra, a câmera se afasta e eles viram dezenas, até encher a tela. Uma frase curta pode pousar no meio.

**Quando:** A fala fala de ESCALA: "em escala", "milhares de pessoas", "no mundo todo", "todo dia". `abreEm` nessa palavra. Fotos diferentes do mesmo assunto (de 3 a 6; menos se repetem). Tela cheia de 2 a 4 s, uma por vídeo.

**Campos:**

- `itens`: de 1 a 6 fotos ou vídeos: { midia }
- `abreEm`: o segundo em que a câmera se afasta (fala:"escala"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `texto`: uma frase curta que pousa no meio depois que abre, até umas 18 letras (opcional)
- `textoEm`: o segundo da frase (sem ele, 0,5 s depois de abrir). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `texto` (Frase, campo `texto`, cor, fonte e sombra)

**Prévia:** `src/telas/mosaico/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela mosaico --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"itens":[{"midia":"telas/foto/paisagem.jpg"},{"midia":"telas/foto/balao-06.jpg"},{"midia":"telas/isolar/foto.jpg"},{"midia":"telas/isolar/foto.jpg"},{"midia":"telas/foto/balao-06.jpg"},{"midia":"telas/isolar/foto.jpg"}],"abreEm":"fala:\"...\"","texto":"em escala"}'
```

## `multidao`: Um na multidão

Uma grade de pessoas apagadas num cartão; na palavra certa uma (ou poucas) acende na cor da conta, com um ícone em cima, e as outras recuam.

**Quando:** A fala separa um de muitos SEM dizer um número: "quase ninguém está usando isso", "só você aparece", "poucos médicos oferecem". `acesoEm` na palavra. Com uma porcentagem ou uma conta dita ("três em cada dez"), é o `anel` ou o `numero`: a grade desenha gente, não mede nada, e por isso não escreva um número nela.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `titulo`: o título do alto, curto (opcional)
- `total`: quantas pessoas na grade, de 4 a 30 (padrão 12)
- `acesos`: quantas acendem (padrão 1)
- `acesoEm`: o segundo em que acendem (a palavra dita). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: a linha de baixo, que chega com quem acende ("quem já faz assim") (opcional)
- `icone`: o ícone em cima de quem acende, da biblioteca (padrão: ok)
- `entrada`: como o cartão entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o cartão sai: "recolher" (padrão), "cair", "levado"

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `rotulo` (Linha de baixo, campo `rotulo`, cor, fonte e sombra)

**Prévia:** `src/telas/multidao/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela multidao --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"titulo":"Todo mundo posta igual","total":12,"acesos":1,"acesoEm":"fala:\"...\"","rotulo":"quem se destaca","icone":"estrela"}'
```

## `nao_e`: Não é a mesma coisa

Uma palavra, o sinal de diferente em vermelho e a outra palavra, que leva um risco vermelho à mão na hora certa. Solto sobre a gravação ou num cartão. Palavras compridas descem para duas linhas.

**Quando:** A fala desfaz uma confusão entre duas coisas: "botox não é preenchimento", "exame não é consulta", "barato não é econômico". `naoEm` no "não é", `riscaEm` na segunda palavra. Duas imagens julgadas, `comparar`; um mito respondido com a verdade em frase, `destaque`; itens certos e errados, `lista`.

**Campos:**

- `forma`: "solto" (padrão: as palavras sobre a gravação) ou "cartao" (na pele do cartão)
- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo) (só no `cartao`)
- `a`: o que é, 1 a 2 palavras ("Botox")
- `b`: com o que se confunde, 1 a 2 palavras ("preenchimento")
- `icone`: o ícone ao lado da segunda, da biblioteca (opcional)
- `naoEm`: o segundo em que o sinal de diferente e a segunda palavra entram. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `riscaEm`: o segundo em que o risco passa pela segunda. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `entrada`: como ele entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como ele sai: "recolher" (padrão), "cair", "levado"

**Peças:** `a` (É, campo `a`, cor, fonte e sombra), `b` (Não é, campo `b`, cor, fonte e sombra), `icone` (Ícone, campo `icone`, cor)

**Prévia:** `src/telas/nao_e/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela nao_e --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"a":"Exame","b":"consulta","naoEm":"fala:\"...\"","riscaEm":"fala:\"...\""}'
```

## `nota`: Nota de papel com checklist

Uma folha arrancada de um bloco (a borda de cima rasgada), presa por um clipe e levemente torta: o título, um subtítulo e os itens separados por linhas tracejadas, cada um com uma caixinha e, se quiser, uma miniatura redonda. Cada item entra na palavra dele; depois uma caneta marca as caixinhas uma a uma com um ✓ à mão, e um carimbo bate no canto.

**Quando:** A fala dá uma lista de coisas a conferir, preparar ou cumprir ("o que você precisa ter antes de gravar", "os 4 documentos", "o checklist do pós-operatório") e depois diz que está tudo certo ("pronto", "com isso você está liberado"). Cada item com as palavras da fala, curto (até ~6 palavras), entrando na palavra dele; `checkEm` na palavra em que a fala dá tudo por feito; o carimbo ("PRONTO", "APROVADO", "OK") no fim, com `carimboEm` na palavra dele. Sem checklist, uma lista simples é a `lista`.

**Campos:**

- `titulo`: o título da nota, curto ("Antes de gravar")
- `subtitulo`: uma linha pequena embaixo do título ("o que deixar pronto") (opcional)
- `itens`: [{ texto, em, midia? }]: até 7 itens, na ordem da fala. `texto` curto; `em` quando a pessoa diz o item (fala:"palavras do item"); `midia`: o id de uma imagem do projeto, que vira a miniatura redonda do item (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `checkEm`: o segundo em que a caneta começa a marcar as caixinhas, uma a cada 0,2 s, de cima para baixo (opcional: sem ele, nenhuma é marcada). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `carimbo`: a palavra do carimbo, curta ("PRONTO") (opcional)
- `carimboEm`: o segundo em que o carimbo bate (opcional: sem ele, 0,5 s depois do último ✓, sem som). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cor`: a cor do carimbo: "marca" (padrão), "vermelho", "verde" ou "cinza"

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `subtitulo` (Subtítulo, campo `subtitulo`, cor, fonte e sombra), `itens.<n>` (Item, campo `itens[].texto`, sai da lista), `carimbo` (Carimbo, campo `carimbo`, cor, fonte e sombra)

**Prévia:** `src/telas/nota/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela nota --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"titulo":"Antes de gravar","subtitulo":"o que deixar pronto","itens":[{"texto":"Luz de frente","em":"fala:\"...\""},{"texto":"Celular na horizontal","em":"fala:\"...\""},{"texto":"Roteiro em tópicos","em":"fala:\"...\""},{"texto":"Água por perto","em":"fala:\"...\""}],"checkEm":"fala:\"...\"","carimbo":"Pronto","carimboEm":"fala:\"...\""}'
```

## `numero`: Número que conta e pousa

Um cartão branco no meio com um número grande na cor da marca: ele conta de zero e pousa na palavra em que é dito, com o que ele é embaixo e de onde vem.

**Quando:** A fala dá uma quantidade SOLTA que prova ou que impressiona: um total, uma contagem, um aumento ou uma queda ("4.800 vendidos", "três unidades", "cresceu 12%"). Uma parte de um todo (uma porcentagem DE um grupo, "73% dos pacientes", "9 em cada 10") vai na tela `anel`; um dado que mora num objeto (uma hora ou um tanto de horas, um ano, uma data, um prazo em dias, um peso, uma dose, uma nota: "às 19h", "12 horas de jejum", "desde 2008", "em 10 dias") vai na tela `objeto`, que o desenha, e não aqui. Na dúvida entre as duas, olhe a lista do campo `tipo` da `objeto`: havendo um objeto para o dado, é ela. Um por vez. Só um número que a fala ou um documento do cliente dá; nunca invente o número nem a fonte. O preço de uma coisa que se vende, com a data e o botão, é a `oferta`; o total de um período com os dias dele (a semana, o mês, "o dia mais cheio"), o `medidor`.

**Campos:**

- `valor`: o número (conta de 0 até ele)
- `texto`: no lugar de `valor`, um texto curto que pousa inteiro, sem contar ("R$ 0", "Zero")
- `valorEm`: o segundo em que o número é dito: ele pousa aí, com o som do pouso (fala:"sete"). Sempre: sem ele o número pousa 1 s depois de entrar, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `casas`: casas depois da vírgula (opcional, padrão 0)
- `prefixo`: o que vem antes, pequeno ("R$", "+") (opcional)
- `sufixo`: o que vem colado depois ("%", "×", " mil") (opcional)
- `rotulo`: o que o número é, numa frase curta
- `fonte`: de onde vem, com as palavras do cliente (opcional; escreva inteiro: "Fonte: pesquisa de 2025")
- `fonteEmbaixo`: true: a fonte numa pílula embaixo do cartão, que entra depois do pouso (opcional)
- `sublinha`: true: um traço na cor da marca se desenha embaixo quando o número pousa (opcional)
- `popTarde`: true: o pop do cartão toca quando ele assenta (0,18 s depois de entrar), e não na entrada: para o número que entra junto com outro som (o da seção, o do corte)

**Peças:** `@numero` (Número, cor, fonte e sombra), `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `fonte` (Fonte, campo `fonte`, cor, fonte e sombra)

**Prévia:** `src/telas/numero/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela numero --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"valor":7,"valorEm":"fala:\"...\"","rotulo":"dias para desistir de uma compra feita fora da loja","fonte":"Código de Defesa do Consumidor, art. 49"}'
```

## `numero_video`: Vídeo dentro do número

Um número enorme com um vídeo passando dentro dele, a palavra ao lado e a frase embaixo. Nasce em tela cheia, com a marca da conta em volta.

**Quando:** O número é o assunto e há uma cena que o mostra ("3 passos" com o celular na mão, "92 graus" com a água caindo, "40 metros" com a sala). A mídia é da gravação, da Galeria ou do banco, com movimento e sem texto nela. O número é dito na fala, com 1 a 4 sinais. Sem uma cena que sirva, o número que conta é a `numero`.

**Campos:**

- `rotulo`: a linha pequena no alto, 1 a 3 palavras: onde ou quando isso acontece ("No WhatsApp", "23:04") (opcional)
- `numero`: o número, como se escreve: "3", "92°", "40", "10x" (até 4 sinais: quanto menos, maior)
- `palavra`: a palavra ao lado, uma só ("passos") (opcional)
- `midia`: o id de um vídeo (ou de uma imagem) do projeto: passa dentro do número
- `numeroEm`: o segundo em que o número é dito (fala:"…"): ele cai aí, com o som. Sempre. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `linhas`: [{ texto, jeito, em }]: as linhas da frase, de cima para baixo, até 5. Cada uma fica numa linha só e encolhe até caber: curtas, de 1 a 4 palavras. `jeito`: "grande" (a letra da marca, pesada; o padrão), "apoio" (menor e apagada: as palavras que só ligam), "forte" (a palavra que fica, na letra que se destaca: uma por cartão). `em`: quando a linha é dita (fala:"…"); as palavras dela entram uma a uma. Aqui, uma ou duas linhas embaixo do número. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `@numero` (Número, campo `numero`), `palavra` (Palavra, campo `palavra`, cor, fonte e sombra), `linhas.<n>` (Linha, campo `linhas[].texto`, sai da lista)

**Prévia:** `src/telas/numero_video/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela numero_video --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"O conserto","numero":"3","palavra":"passos","numeroEm":"fala:\"...\"","linhas":[{"texto":"da primeira mensagem","jeito":"apoio","em":"fala:\"...\""},{"texto":"até a consulta.","jeito":"forte","em":"fala:\"...\""}]}'
```

## `objeto`: Objeto com o dado da fala

Um objeto desenhado que carrega o dado da fala: um calendário com o ano, um relógio com a hora, uma etiqueta com o preço, uma balança com o peso, um frasco com a dose, um troféu com a posição… (22 objetos). Ele entra na palavra do assunto e o movimento dele termina na palavra do dado.

**Quando:** A fala dá um dado que MORA num objeto do mundo: uma data, uma hora ou um tanto de horas, um prazo, um preço, um peso, uma medida, uma dose, uma nota, uma posição, uma distância. Vale em qualquer vídeo, mesmo quando o pedido não fala em dados: é a tela desse dado, antes da `numero`. Escolha o objeto pelo que o dado É (a lista está no campo `tipo`), nunca pelo assunto do vídeo. Um dado que não mora em nenhum deles vai na tela `numero` (uma quantidade solta) ou `anel` (uma parte de um todo). Um por vez. Só um dado que a fala ou um documento do cliente dá. Há 22 objetos, dois visuais e a tela cheia: num vídeo com vários dados, varie o objeto e o visual de um para o outro.

**Campos:**

- `tipo`: o objeto, pelo que o dado é. TEMPO: "calendario" (um ano, um mês, um dia: a folha vira), "relogio" (uma hora do dia ou um tanto de horas, "às 19h", "12 h", "o dia todo": os ponteiros param nela), "ampulheta" (um prazo que corre ou acaba: a areia desce), "cronometro" (uma duração curta, segundos ou minutos: o ponteiro varre e para), "semana" (dias que se perdem ou passam: os dias são riscados um a um; "3 dias" risca três, "1 semana" os sete). DINHEIRO: "etiqueta" (o preço de uma coisa: balança no barbante), "preco" (um preço grande, de imóvel, carro ou cirurgia, "R$ 1.100.000": a etiqueta deitada, o número corre e para; até umas 13 letras), "moeda" (um valor pequeno ou por unidade: gira e para), "cofrinho" (uma economia, um valor guardado: a moeda cai), "carrinho" (itens ou o total de uma compra: chega e freia), "recibo" (o total de uma conta: imprime linha a linha). CORPO E SAÚDE: "balanca" (um peso: a agulha para), "fita" (uma medida em cm ou m: a fita corre), "termometro" (uma temperatura: a coluna sobe), "seringa" (uma dose em ml ou UI: enche até a dose), "frasco" (uma dose em mg ou comprimidos: no rótulo), "coracao" (batimentos ou pressão: bate), "gota" (uma medida do sangue ou de líquido, glicemia, ml: cai e assenta). RESULTADO: "trofeu" (uma posição, um lugar: "1º"), "estrela" (uma nota ou avaliação: "4,9"), "celular" (quantas mensagens, ligações ou avisos chegaram: vibra e mostra a conta), "alfinete" (um lugar ou uma distância: cai no mapa)
- `texto`: o dado como vai escrito no objeto, curto (até umas 6 letras): "1997", "14", "7h30", "R$ 89", "72 kg", "38,5°"
- `dadoEm`: o segundo em que o dado é dito: o movimento do objeto termina aí e o dado aparece, com o som (fala:"mil novecentos"). Sempre: sem ele o dado aparece 0,8 s depois de entrar, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `topo`: uma palavra curta na cabeça do objeto: o mês do calendário ("março"), o "por" ou "de" da etiqueta, o "a partir de" do preço, o nome curto no rótulo do frasco (opcional; os outros objetos não mostram)
- `rotulo`: o que o dado é, numa linha curta embaixo do objeto (opcional)
- `nivel`: só nos objetos que enchem ou apontam (termômetro, balança, seringa, cronômetro): até onde vai, de 0 a 100 (padrão 70) (opcional)
- `ponteiros`: só no relógio: onde os ponteiros param, "HH:MM" ("07:30"); para uma duração ("24h", "15 min") deixe sem (opcional, padrão 10:10)
- `visual`: "solto" (padrão): o objeto sozinho sobre a imagem, com o rótulo numa pílula embaixo. "folha": dentro do cartão branco das telas de dados, sobre um disco no tom claro da marca (opcional)
- `forma`: "sobre" (padrão): sobre a imagem; "cheia": o objeto grande toma o quadro, sobre o chão claro da marca, com o rótulo em letra grande embaixo (x, y e lado não a movem). Num vídeo sem gravação nem imagem por baixo (só o fundo da peça), use "cheia": um cartão pequeno num quadro vazio fica perdido (opcional)

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra)

**Prévia:** `src/telas/objeto/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela objeto --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"tipo":"calendario","texto":"2019","topo":"desde","dadoEm":"fala:\"...\"","rotulo":"o ano em que a clínica abriu"}'
```

## `oferta`: Oferta com preço

Um cartão com a marca da conta num disco, um botão de guardar no canto, o que se oferece, uma linha grande (a data, o plano), etiquetas, o preço e um botão. O cursor guarda (o botão do canto enche na cor da marca), aperta o botão principal e o cartão encolhe numa pílula com o anel que se fecha, o check e a frase.

**Quando:** A fala faz a oferta: o serviço com dia e hora, o plano com o preço, o produto com a condição. Preço, data e condição só os que o cliente deu, escritos como ele escreve: nunca invente valor. Para escolher entre opções, a `escolha`. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão "virar")
- `saida`: como sai: "recolher", "cair", "levado" (padrão "cair")
- `oque`: o que se oferece ("Consulta nutricional")
- `apoio`: de quem ou para quem, ao lado ("com a Dra. Ana") (opcional)
- `titulo`: a linha grande: a data, o plano, o tamanho ("Quinta, 14:00")
- `etiquetas`: até 3 etiquetas curtas (["Presencial", "1 hora"]) (opcional)
- `preco`: o preço como o cliente escreve ("R$ 350") (opcional)
- `nota`: a linha pequena embaixo do preço ("Pix ou cartão") (opcional)
- `salvar`: o botão de guardar no canto ("Salvar") (opcional)
- `salvo`: o que ele diz depois de marcado ("Salvo") (opcional)
- `salvoEm`: o segundo em que o cursor marca o botão do canto. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `botao`: o botão principal ("Reservar horário") (opcional)
- `apertoEm`: o segundo em que o cursor aperta o botão principal. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase em que o cartão se resolve ("Horário reservado") (opcional)

**Peças:** `oque` (Oferta, campo `oque`, cor, fonte e sombra), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `preco` (Preço, campo `preco`, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fundo, fonte e sombra)

**Prévia:** `src/telas/oferta/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela oferta --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"cor","oque":"Cesta de café da manhã","apoio":"para 4 pessoas","titulo":"Sábado, 8:00","etiquetas":["Retirada","Sem lactose"],"preco":"R$ 96","nota":"Pague na retirada","salvar":"Salvar","salvo":"Salvo","salvoEm":"fala:\"...\"","botao":"Encomendar","apertoEm":"fala:\"...\"","feito":"Cesta reservada"}'
```

## `orbita`: Marca no centro e ligações

Sem cartão em volta: a marca da conta num disco no centro, com um brilho na cor dela, dois anéis que se traçam e de 3 a 6 discos com ícone em volta. Cada um se liga ao centro por um fio que se desenha no segundo dele. O cursor aperta um, ele acende e uma frase aparece no alto; no fim todos voltam para o centro, a marca vira um check e a frase fica embaixo.

**Quando:** A fala diz que o produto junta, liga ou centraliza várias coisas ("tudo num lugar só", "conversa com o WhatsApp, a agenda e o pagamento"). Cada item entra na palavra dele. Só ícones da biblioteca: nunca o logo de outra empresa. Para as partes do produto lado a lado, a `grade`. Varie a `casca`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele dos discos e das pílulas: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `saida`: como sai: "recolher", "cair", "levado" (padrão "recolher")
- `itens`: [{ icone, nome, em }]: de 3 a 6; `icone` da biblioteca; `nome` curto embaixo do disco (opcional); `em` = o segundo em que ele se liga (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `apertado`: o item que o cursor aperta, contando de 1 (opcional, com `apertoEm`)
- `apertoEm`: o segundo em que o cursor aperta o item. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: a frase que aparece no alto quando o item acende ("Confirma pelo WhatsApp") (opcional)
- `feito`: a frase do fim ("Tudo num lugar") (opcional, com `feitoEm`)
- `feitoEm`: o segundo em que todos voltam para o centro. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `itens.<n>` (Ligação, campo `itens[].nome`, sai da lista)

**Prévia:** `src/telas/orbita/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela orbita --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","itens":[{"icone":"message","nome":"WhatsApp","em":"fala:\"...\""},{"icone":"calendar","nome":"Agenda","em":"fala:\"...\""},{"icone":"wallet","nome":"Pix","em":"fala:\"...\""},{"icone":"file","nome":"Receita","em":"fala:\"...\""}],"apertado":2,"apertoEm":"fala:\"...\"","rotulo":"Confirma pelo WhatsApp","feito":"Tudo num lugar","feitoEm":"fala:\"...\""}'
```

## `pais`: País no mapa

O mapa que mostra de onde é a notícia: começa no continente, a câmera voa até o país, que acende na cor da marca, o pino cai na cidade e a etiqueta diz o lugar. Os contornos são os de verdade, de qualquer país do mundo.

**Quando:** A fala diz um PAÍS ou uma cidade de um país ("na Nigéria", "um hospital de Lyon"): de onde é a pessoa, a pesquisa, a empresa. `pinoEm` na palavra do lugar. `lat` e `lon` são as da cidade de verdade (confira; sem certeza, deixe sem: o pino fica no meio do país). Tela cheia de 2,5 a 4 s. Para uma rua ou o tempo até um endereço, a `mapa`; para alguém sendo guiado, a `rota`.

**Campos:**

- `pais`: o código do país em duas letras (ISO: "NG" Nigéria, "BR" Brasil, "US" Estados Unidos, "FR" França)
- `nome`: o nome que aparece (sem ele, o nome do país em português) (opcional)
- `cidade`: a cidade, na etiqueta de cima (opcional)
- `lat`: a latitude da cidade em graus (sul negativo) (opcional, com `lon`)
- `lon`: a longitude da cidade em graus (oeste negativo) (opcional, com `lat`)
- `zoomEm`: o segundo em que a câmera voa até o país (sem ele, logo na entrada). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `pinoEm`: o segundo em que o pino cai (fala:"Nigéria"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `cidade` (Cidade, campo `cidade`, cor, fonte e sombra), `nome` (País, campo `nome`, cor, fonte e sombra)

**Prévia:** `src/telas/pais/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pais --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"pais":"FR","cidade":"Lyon","lat":45.76,"lon":4.84,"zoomEm":"fala:\"...\"","pinoEm":"fala:\"...\""}'
```

## `palavra_viva`: Palavra viva

Uma palavra ou uma frase curta, solta sobre a gravação, que chega de um de trinta jeitos: estoura letra por letra, sai de uma fresta, gira, rola como caça-níquel, pisca como neon, se desenha, se embaralha, treme como gelatina, vem com eco, troca de palavra, é digitada, carimba a tela, empilha, é sublinhada, falha como sinal ruim, sai de uma máquina de escrever, bate depois de uma tensão.

**Quando:** Na palavra que carrega a frase, quando o jeito de ela chegar DIZ o que ela diz: "dinheiro" rola como caça-níquel, "aberto" acende como neon, "cresceu" se estica, "confuso" se embaralha, "rápido" corre, "projeto" se desenha, "o segredo" aparece num facho de luz. A tabela inteira está em `referencias/palavra-viva.md`. Uma ou duas por vídeo curto, cada uma de um jeito. Nunca em toda frase (a legenda já faz isso), nunca por cima do rosto, nunca numa frase de mais de 5 palavras (aí é `destaque`).

**Campos:**

- `texto`: 1 a 5 palavras; o que está entre *asteriscos* sai na cor forte, `|` quebra a linha
- `jeito`: como chega: "pula", "desliza", "gira", "pinta", "caixa", "roleta", "sombra", "neon", "cresce", "roda", "traca", "corre", "holofote", "fileiras", "embaralha", "quadradinhos", "gelatina", "eco", "troca", "junta", "digita", "carimba", "empilha", "sublinha", "cruza", "falha", "rabisca", "maquina", "impacto", "floresce" (padrão "pula")
- `trocas`: nos jeitos "troca" e "empilha": [{ texto, em }], as palavras que vêm depois do texto ("Mais" + tempo, saúde, clientes), cada uma na palavra em que é dita
- `saida`: como vai embora: "varre" (o vento leva), "sobe", "apaga" (fecha num ponto, como uma tela antiga) ou "esmaece" (o padrão)
- `cor`: a cor forte ("#rrggbb"; opcional, padrão a da conta)
- `letra`: uma letra do catálogo ("Anton", "Sora", "Montserrat"…; opcional, padrão a da conta)

**Peças:** `texto` (Palavra, campo `texto`, fonte)

**Prévia:** `src/telas/palavra_viva/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela palavra_viva --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"Agenda cheia","jeito":"pula"}'
```

## `pancada`: Pancada na batida

O quadro inteiro reage às batidas da música: um instante antes ele se borra para dentro, na batida acende, dá um tranco e a cor se abre, e faíscas voam. Vale sobre a gravação, as imagens e os outros cartões, de uma vez.

**Quando:** Um vídeo com música marcada em que a energia é o assunto: melhores momentos, lançamento, retrospectiva, treino, evento, abertura, anúncio sem fala. Os segundos saem do comando `batida`, e a imagem troca no mesmo instante do golpe. Nunca com alguém explicando, num assunto sério ou num vídeo calmo. O guia é `referencias/pancada.md`.

**Campos:**

- `batidas`: [{ em, jeito, forca }], até 60: `em` é o segundo da batida (do comando `batida`). `jeito`: "completa" (tudo; o padrão), "zoom" (só o borrão e a aproximação), "luz" (só acende), "tranco" (treme), "respiro" (leve, para as batidas do meio). `forca`: 1 leve, 2 de sempre, 3 a virada (escurece antes e um quadro fica em preto e branco): de 2 a 4 no vídeo. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cor`: "#rrggbb": a cor das faíscas e da luz (opcional; sem ela, a da conta)
- `faiscas`: false: sem faíscas

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/pancada/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pancada --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"cor":"#ffb347","batidas":[{"em":"fala:\"...\"","jeito":"respiro","forca":1},{"em":"fala:\"...\"","jeito":"completa","forca":3},{"em":"fala:\"...\"","jeito":"tranco","forca":2},{"em":"fala:\"...\"","jeito":"zoom","forca":2}]}'
```

## `pedestal`: Pedestal

Uma coisa em cima de um pedestal branco, com o preço numa placa da cor da marca. Na palavra que diz que ela é cara ou para poucos, o pedestal cresce, a câmera se afasta, uma escada curta chega do lado e uma seta pontilhada sobe até onde a escada não alcança.

**Quando:** A fala diz que algo é CARO, inacessível, distante, para poucos: `cresceEm` nessa palavra ("inacessíveis"). Sem `cresceEm` é a vitrine de um objeto com o preço. `imagem` é o objeto SEM fundo (PNG recortado: `imagem` com fundo transparente, ou o recorte de uma foto). O preço só com fonte ou dito na fala; sem ele, `placa` leva o nome curto. Tela cheia de 3 a 6 s, uma por vídeo.

**Campos:**

- `imagem`: o objeto em cima do pedestal: o id de uma imagem do projeto SEM fundo (PNG recortado rente ao objeto: sobra transparente embaixo o faz flutuar)
- `placa`: a placa do pedestal: o preço ("R$ 799") ou o nome curto (opcional)
- `detalhe`: a linha pequena da placa: o modelo ou de onde vem o preço (opcional)
- `placaEm`: o segundo em que a placa aparece (sem ele, logo na entrada). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cresceEm`: o segundo em que o pedestal cresce e a escada chega (fala:"inacessível") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `setaEm`: o segundo em que a seta pontilhada sobe (sem ele, 0,9 s depois de crescer). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `@imagem` (Objeto), `placa` (Placa, campo `placa`, cor, fonte e sombra), `detalhe` (Linha pequena, campo `detalhe`, cor, fonte e sombra)

**Prévia:** `src/telas/pedestal/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pedestal --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagem":"telas/colunas/maca.png","placa":"R$ 4.900","detalhe":"por unidade","placaEm":"fala:\"...\"","cresceEm":"fala:\"...\""}'
```

## `perfil`: @ numa pílula

O @ ou o site do cliente numa pílula pequena com o ícone da rede, no canto de baixo.

**Quando:** Só quando o pedido manda mostrar o @, o canal ou o site, no momento em que ele pediu (no começo, quando a pessoa cita). Nunca o vídeo inteiro.

**Campos:**

- `texto`: o @ ou o endereço como o cliente escreveu, no pedido, num anexo ou em conta/CONTEXTO.md (## Redes); sem ele em nenhum desses, não invente
- `rede`: "instagram" (padrão), "youtube", "tiktok", "whatsapp", "site"
- `nota`: uma linha pequena embaixo da pílula, quando o vídeo precisa de um aviso ("valores ilustrativos") (opcional)
- `monograma`: true: sem logo na marca da conta, um disco na cor da marca com as iniciais do nome dela vem na frente (opcional)

**Peças:** `@logo` (Logo), `@rede` (Rede, cor), `texto` (Perfil, campo `texto`, cor, fonte e sombra), `nota` (Nota, campo `nota`, cor, fonte e sombra)

**Prévia:** `src/telas/perfil/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela perfil --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado embaixo --campos '{"texto":"@seuperfil","rede":"instagram"}'
```

## `pergunta`: Pergunta que abre um trecho

Um cartão com o selo de interrogação e a pergunta que a pessoa vai responder.

**Quando:** A pessoa faz uma pergunta e responde em seguida ("E qual a vantagem disso?"): marca a virada de assunto. Sai quando a resposta começa a ter tela própria.

**Campos:**

- `pergunta`: a pergunta, com as palavras dela, curta

**Peças:** `@selo` (Selo, cor e fundo), `pergunta` (Pergunta, campo `pergunta`, cor, fonte e sombra)

**Prévia:** `src/telas/pergunta/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pergunta --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado esquerda --campos '{"pergunta":"E qual a vantagem disso?"}'
```

## `personagem`: Personagem que faz um gesto

Um personagem (o mascote da conta, um personagem do cliente) parado no lugar fazendo um gesto: pisca, acena, agacha, pula, comemora. As poses são imagens de fundo transparente do projeto; o corpo respira, balança e pula com o pivô nos pés, com sombra, e pode soltar confete, poeira, traços, um coração ou brilhos. O cartão inteiro é UMA volta: termina como começou, então repete sem emenda.

**Quando:** O pedido é o personagem se mexendo: um GIF, uma figurinha (uma peça `quadrado`, `--saida gif`, `--fundo transparente`, com este cartão do segundo 0 ao fim, `--entra corte --sai corte`), ou o mascote que aparece num vídeo e reage ao que é dito (calado; para falar com a voz do pedido, `rosto --imagem <a pose> --trecho`: ele fala no lugar deste cartão). O gesto é o que o pedido diz, nada a mais; movimento que não diz nada sai. Nunca para uma pessoa real (uma foto recortada não tem poses).

**Campos:**

- `poses`: as imagens: `{ "base": { "midia": "<id da mídia>" }, "<nome>": { "midia": … } }`. `base` é obrigatória. Uma pose com o tamanho de arquivo da base (feita com `colar`) fica pixel por pixel sobre ela, com ou sem `caixa`. Uma pose inteira nova (agachada, pulando) fica sobre os mesmos pés: dê `olhos` nela e na base para a cabeça sair do mesmo tamanho: os dois que `cabeca <base.png> <pose.png> --rosto x0,y0,x1,y1` mede (ele acha o rosto da base na pose; a distância entre os olhos lida a olho erra fácil); `dx`, `dy` ajustam o lugar, `escala` o tamanho de propósito; `inclina` (graus) inclina o corpo enquanto ela aparece; `caixa` [x0,y0,x1,y1] em px quando a imagem tem margem em volta do desenho: vale na base e na pose inteira nova (a que tem `olhos` ou outro tamanho de arquivo)
- `trocas`: `[{ "em": …, "pose": "<nome>" }]`: a partir desse segundo, essa pose. A primeira é a do segundo em que o cartão entra, com a pose em que a volta termina. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `movimentos`: `[{ "tipo", "em", "ate", "forca"?, "vezes"?, "graus"? }]`, somados: respirar, balancar, inclinar (ficam no lugar); agachar → subir → no_ar → descer → pousar (um pulo, nessa ordem, um colado no outro); assentar (um balanço depois de uma troca de pose); quicar (pulinhos, `vezes`); tremer (treme no lugar: um susto, um freeze); girar (dá a volta em torno dos próprios pés, `vezes` voltas). O último termina em repouso para a volta fechar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `efeitos`: `[{ "tipo", "em", "ate"?, "x"?, "y"?, "cores"?, "quantos"?, "tamanho"?, "frente"? }]`: confete, tracos e poeira (na saída e no pouso de um pulo), coracao, brilhos. Nas cores da marca. Cada um some antes do `ate` dele. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `centro`: onde ficam os pés, na horizontal: 0 a 512, o palco é um quadrado de 512 (opcional, padrão 256)
- `pe`: onde o pé pisa, na vertical, 0 a 512 (opcional, padrão 470)
- `altura`: a altura do desenho da base, em unidades do palco (opcional, padrão 400). Deixe folga em cima para o pulo e dos lados para a pata: nada pode encostar na borda
- `pulo`: a altura de um pulo, em unidades do palco (opcional, padrão 60)
- `sombra`: false tira a sombra sob os pés (opcional)
- `luz`: "sol": o personagem vira uma cena de luz: o quadro todo ganha um fundo claro, que apaga para cinza (`apagaEm`), a sombra dele nasce deitada no chão (`sombraEm`) e o sol atravessa no alto (`solEm` → `solFimEm`) com a sombra girando para o lado oposto. Para falar de luz, de sol, de sombra, de hora do dia (opcional; sem ele, o personagem de sempre)
- `apagaEm`: com `luz`: o segundo em que o fundo claro apaga para cinza, 0,5 s (fala:"...") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `sombraEm`: com `luz`: o segundo em que o fundo clareia um pouco e a sombra nasce (sem ele: 0,7 s depois de apagar, ou 0,6 s depois de entrar). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `solEm`: com `luz`: o segundo em que o sol entra no alto e começa a atravessar (opcional; sem ele, nenhum sol e a sombra fica parada). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `solFimEm`: com `luz`: o segundo em que o sol chega do outro lado (sem ele: 2 s depois de entrar). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/personagem/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela personagem --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"pe":470,"altura":380,"pulo":64,"poses":{"base":{"midia":"telas/personagem/base.png","caixa":[284,197,741,962],"olhos":247},"agachada":{"midia":"telas/personagem/agachada.png","caixa":[274,308,760,970],"olhos":262},"comemorando":{"midia":"telas/personagem/comemorando.png","caixa":[228,225,812,965],"olhos":245}},"trocas":[{"em":"fala:\"...\"","pose":"base"},{"em":"fala:\"...\"","pose":"agachada"},{"em":"fala:\"...\"","pose":"comemorando"},{"em":"fala:\"...\"","pose":"agachada"},{"em":"fala:\"...\"","pose":"base"}],"movimentos":[{"tipo":"respirar","em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"balancar","graus":1.2,"em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"agachar","em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"agachar","forca":0.7,"em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"subir","em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"no_ar","em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"descer","em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"pousar","forca":0.8,"em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"pousar","forca":0.5,"em":"fala:\"...\"","ate":"fala:\"...\""}],"efeitos":[{"tipo":"tracos","em":"fala:\"...\""},{"tipo":"poeira","em":"fala:\"...\""},{"tipo":"confete","em":"fala:\"...\"","ate":"fala:\"...\""},{"tipo":"poeira","tamanho":18,"em":"fala:\"...\""}]}'
```

## `pessoa_viva`: Pessoa viva

Por um ou dois segundos a própria gravação vira o efeito: a pessoa que fala é recortada e a cena muda em volta dela (a sala vira papel, ela se multiplica, o quadro se abre em camadas, vira jornal, vira mangá, vira capa de revista, as imagens do cliente giram em volta dela, a parede vira uma tela ou um gráfico, ela se desfaz em pontinhos), e volta para a gravação sozinha.

**Quando:** Na frase que tem uma imagem dentro, com UMA pessoa falando para a câmera: "eu queria ser dez" → fila; "das nove às seis" → relogio; "saiu até no jornal" → jornal; "cem posts em trinta dias" → parede; "me manda um áudio" → audio; "olha tudo que eu já postei" → mural; "de vinte para noventa" → grafico; "entra no meu site" → tela. A tabela de cada efeito está em `referencias/pessoa-viva.md`: escolha pelo que a frase diz, nunca pelo enfeite. De 1 a 2 s cada, um a cada 8 a 10 s no máximo, cada um uma vez só no vídeo. A estação recorta a pessoa nesse trecho (uns 17 s de máquina por segundo). Nunca com duas pessoas no quadro, com a pessoa pequena ou de costas, nem em cima de um cartão que ocupa o rosto.

**Campos:**

- `efeito`: qual: "selecao", "fila", "relogio", "teclado", "anel", "codigo", "parede", "mergulho", "comentario", "camadas", "rabisco", "corte", "etiquetas", "foco", "cedula", "audio", "manga", "aproxima", "jornal", "sopro", "orbita", "mural", "solta", "moldura", "recortes", "grafico", "recuo", "tela", "colagem", "giz", "capa", "vidro", "aparelho", "quadro", "atravessa"
- `texto`: a palavra do efeito, com as palavras da fala: o nome na etiqueta (selecao), a palavra digitada (teclado), a do anel, a que vira letra (codigo), o rótulo do número (parede), a que a câmera atravessa (mergulho), o comentário, a palavra enorme (rabisco, manga, camadas), a manchete (jornal), o que vai escrito na cédula, a frase digitada (solta), o @ (moldura), a etiqueta da virada (grafico), o nome do arquivo (recuo), o título da página sem imagem (tela), a palavra em letras recortadas (colagem, até 8 letras), o nome da revista (capa) e a palavra de vidro (vidro), o botão tocado (aparelho), o título do quadro (quadro)
- `apoio`: a segunda linha, quando há: o começo da frase (teclado), a linha à mão (rabisco), o nome do jornal, a resposta (comentario), "Entregue" (audio), o valor escrito na cédula ("R$ 100"), o título da página (solta), a frase do vídeo (moldura), o título do painel (recuo), o endereço da janela (tela), a linha do pé (capa), o nome de quem conversa (aparelho)
- `itens`: [{ texto, imagem, valor, desenho }]. `texto`: as etiquetas (etiquetas), as palavras nos raios (relogio), as quatro camadas (camadas), os recortes de papel (recortes, 4 a 10, o último é o que importa), os passos (recuo e quadro, até 5), as mensagens (aparelho, até 4: a 1ª é do outro, a 2ª é da pessoa), as linhas da página (tela), as chamadas (capa, até 3), o nome de cada ponto (grafico). `imagem`: uma imagem do cliente (orbita e mural, 4 a 8; solta, 3 a 6; tela, 1). `valor`: o número de cada ponto (grafico, 3 a 8). `desenho` (giz, até 4): "coracao", "estrela", "lampada", "raio", "relogio", "dinheiro", "seta", "certo", "errado", "casa", "balao", "camera"
- `numero`: o número que conta: parede, curtidas do comentario, valor da cedula
- `cor`: a cor forte ("#rrggbb"; opcional, padrão a da conta)
- `vazio`: só no sopro, foco e aproxima: uma foto do mesmo enquadramento sem a pessoa (opcional; sem ela, a parede é completada)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/pessoa_viva/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pessoa_viva --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"efeito":"selecao","texto":"Você"}'
```

## `pilha`: Pílulas em profundidade

De 2 a 4 pílulas largas empilhadas em profundidade, sem cartão em volta: a de frente inteira, as de trás menores e mais apagadas. Elas sobem uma a uma de trás da de frente. O cursor aperta a segunda: a da frente vai para o fundo e a segunda vem para a frente. No fim todas se juntam numa pílula só, com um check e a frase.

**Quando:** A fala enumera coisas do mesmo tipo que o produto junta ou gera (documentos prontos, pedidos do dia, rotas salvas, modelos) e não precisa ler todas ao mesmo tempo: a de frente é a que se lê. Para uma lista que se lê inteira, a `lista`; para avisos que chegam, a `avisos`. Os nomes e os valores vêm da fala ou da tela do cliente. Varie a `casca`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `saida`: como a pilha sai: "recolher" (padrão), "cair", "levado"
- `itens`: [{ nome, valor, em }]: de 2 a 4, da frente para trás; `valor` curto à direita (opcional); `em` = o segundo em que a pílula sobe (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `passaEm`: o segundo em que o cursor aperta a segunda pílula: ela vem para a frente (opcional). O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `resumo`: a frase em que a pilha se junta ("4 encomendas hoje") (opcional, com `resumoEm`)
- `resumoEm`: o segundo em que todas viram uma pílula só. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `itens.<n>` (Pílula, campo `itens[].nome`, sai da lista)

**Prévia:** `src/telas/pilha/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pilha --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","itens":[{"nome":"20 pães de queijo","valor":"08:30","em":"fala:\"...\""},{"nome":"Bolo de cenoura","valor":"10:00","em":"fala:\"...\""},{"nome":"2 tortas de limão","valor":"11:30","em":"fala:\"...\""},{"nome":"Cesta de café","valor":"14:00","em":"fala:\"...\""}],"passaEm":"fala:\"...\"","resumo":"4 encomendas hoje","resumoEm":"fala:\"...\""}'
```

## `pilula`: Pílula de título

Uma pílula de cor com um título curto em caixa alta, que pula quando entra: o rótulo de um lado ("NÃO COMPRO", "COMPRO", "MITO", "VERDADE").

**Quando:** Rótulos curtos que ficam na tela enquanto a fala julga coisas uma por uma: uma pílula por rótulo, cada uma um cartão com a hora dela (o "COMPRO" pode entrar só no primeiro "compro"). As coisas julgadas são imagens POR CIMA (projeto sobre por), uma por coisa, que aparecem grandes e vão pequenas para baixo da pílula com o movimento delas. O x e o y são o meio da pílula.

**Campos:**

- `texto`: o título, curto (até umas 16 letras); sai em caixa alta, numa linha
- `cor`: a cor da pílula: "laranja" (padrão), "verde", "vermelho", "azul", "marca" ou "cinza"

**Peças:** `texto` (Título, campo `texto`, cor, fundo, fonte e sombra)

**Prévia:** `src/telas/pilula/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela pilula --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"texto":"Não compro","cor":"laranja"}'
```

## `placar`: Placar no canto

Um placar pequeno no canto, "3/10", que fica na tela enquanto a fala conta uma lista. No segundo de cada item a conta sobe uma casa: o número novo vem de baixo numa mola e a pílula pulsa na cor da marca. Não toma o lugar dos cartões.

**Quando:** Quando a fala anuncia uma lista com o total ("os 10 vídeos que…", "5 erros") e passa por ela item a item: um cartão só, do primeiro item até o fim da lista, com o `em` de cada item na palavra que o abre ("o primeiro", "o segundo", "número três"). `total` é o total dito. Fica no canto de cima; os outros cartões entram e saem por baixo dele.

**Campos:**

- `total`: o total da lista (o "10" de "3/10"); sem ele, só o número
- `itens`: um por item da lista [{ em }]: no `em` dele a conta sobe uma casa. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rotulo`: uma palavra depois da conta ("vídeos", "passos"; opcional)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/placar/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela placar --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"total":10,"itens":[{"em":"fala:\"...\""},{"em":"fala:\"...\""},{"em":"fala:\"...\""}],"rotulo":"vídeos"}'
```

## `planta`: Planta que ganha vida

A planta de um apartamento que nasce como desenho técnico, levanta as paredes, ganha o piso de madeira e recebe os móveis, um ambiente por vez. A metragem conta junto, e uma etiqueta marca cada cômodo na hora em que ele é dito. Num painel (sobre a gravação ou na metade livre da tela dividida) ou no quadro inteiro.

**Quando:** A fala descreve um imóvel por dentro: a metragem ("setenta e dois metros quadrados"), os cômodos ("duas suítes, varanda gourmet"). Só a metragem e os cômodos que a fala, um documento ou a tela do cliente dá, cada um no segundo em que é dito. O desenho é sempre o mesmo apartamento da biblioteca (duas suítes, dois banheiros, cozinha, sala e varanda): não cite um cômodo que ele não mostra, e deixe o `aviso`. Com a planta ou a foto do imóvel do cliente, use a dele. O prédio por fora é o `predio`; o caminho até lá, o `mapa`.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto ("Residencial") (opcional)
- `nome`: o nome do lugar, como a fala diz (opcional)
- `area`: a metragem que conta, só o número (opcional)
- `unidade`: a unidade da metragem (padrão "m²")
- `ergueEm`: o segundo em que as paredes sobem: a palavra da metragem. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `mobiliaEm`: o segundo em que os móveis caem no lugar (o primeiro cômodo dito). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `itens`: [{ comodo, nome, area, em }]: até 7 etiquetas; `comodo` é onde ela fica ("cozinha", "sala", "varanda", "quarto1", "quarto2", "banheiro1", "banheiro2"), `nome` o que se lê ("Suíte"), `area` só o número (opcional), `em` quando é dito. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `aviso`: o aviso do canto (padrão "imagem ilustrativa")
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Nome, campo `nome`, cor, fonte e sombra), `@numero` (Metragem, cor, fonte e sombra), `itens.<n>` (Etiqueta, campo `itens[].nome`, sai da lista), `aviso` (Aviso, campo `aviso`, cor, fonte e sombra)

**Prévia:** `src/telas/planta/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela planta --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"Residencial","nome":"Vista Clara","area":72,"letra":"serifa","ergueEm":"fala:\"...\"","mobiliaEm":"fala:\"...\"","itens":[{"comodo":"quarto1","nome":"Suíte","area":14,"em":"fala:\"...\""},{"comodo":"quarto2","nome":"Suíte","area":12,"em":"fala:\"...\""},{"comodo":"varanda","nome":"Varanda","area":9,"em":"fala:\"...\""}]}'
```

## `planta_azul`: Planta que vira projeto

A planta se risca a nanquim no papel; na palavra uma mancha da cor da conta nasce no cômodo do assunto, toma o quadro, e o traço vira branco como numa cópia de projeto. Depois acendem o cômodo e a medida. Com os cômodos do cliente em metros, desenha a planta dele. Num painel ou no quadro inteiro.

**Quando:** A fala vai do papel ao PROJETO: a planta de um imóvel, a reforma, a clínica que está sendo montada, ou um cômodo específico dentro da planta ("olha o tamanho dessa sala"). `inundaEm` na palavra da virada ("o projeto"). Tendo a planta ou as medidas do cliente, passe os cômodos em `itens` (metros; vizinhos dividem a parede). Sem isso fica a planta da biblioteca, com o aviso, e sem medida inventada. A planta que ganha paredes e móveis em volume é a `planta`.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto ("Térreo") (opcional)
- `nome`: a frase grande ("A sala integrada"); `|` quebra a linha (opcional)
- `itens`: [{ nome, tipo, x, y, largura, fundo, porta }]: até 14 cômodos, em metros, `x` e `y` do canto de cima à esquerda. `tipo` é o que se risca dentro: "sala", "quarto", "cozinha", "banheiro", "varanda", "escada", "mesa" (escritório, consultório), "vazio"; `porta`: "cima", "baixo", "esquerda", "direita", "nenhuma". Sem `itens`: Escada, Entrada, Cozinha, Sala, Lavabo e Varanda
- `inundaEm`: o segundo em que a cor toma o quadro. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `destaque`: o nome do cômodo que acende (igual ao da planta) (opcional)
- `destaqueEm`: o segundo em que ele acende. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `medida`: a medida embaixo ("7,80 m"); com `itens`, a largura deles; sem nenhum dos dois, nada
- `medidaEm`: o segundo da medida. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `aviso`: o aviso do pé (padrão "planta ilustrativa" na da biblioteca, nenhum na do cliente)
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Frase grande, campo `nome`, cor, fonte e sombra), `itens.<n>` (Cômodo, campo `itens[].nome`, sai da lista), `medida` (Medida, campo `medida`, cor, fonte e sombra), `aviso` (Aviso, campo `aviso`, cor, fonte e sombra)

**Prévia:** `src/telas/planta_azul/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela planta_azul --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"rotulo":"Térreo","nome":"A sala integrada","inundaEm":"fala:\"...\"","destaque":"Sala","destaqueEm":"fala:\"...\"","medida":"7,80 m","medidaEm":"fala:\"...\""}'
```

## `prancha`: Prancha de quadros (muitos → 1)

A folha de contato numa janela, numa cena escura: a janela entra vazia, os quadros fazem pop um a um com o chip contando, a grade apaga um pouco e um destaque passa de quadro em quadro (claro, com a borda na cor da marca e um selo no canto) até parar no escolhido, com os outros mais apagados.

**Quando:** A fala diz que de muitas imagens sai UMA: "de 30 quadros, escolhemos 1", "a melhor foto do vídeo", "a capa sai daqui", "tiramos a foto do próprio vídeo". Os quadros são do vídeo do cliente (o agente corta uns 9: `ffmpeg -i <vídeo> -vf fps=1,scale=480:-2 -frames:v 9 projetos/<peça>/public/p%02d.jpg`), e o escolhido é o melhor deles (ou o que vira a capa). `passaEm` na palavra que procura, `escolheEm` na que escolhe. Uma tela cheia de 3 a 5 s, sem a pessoa.

**Campos:**

- `imagens`: [{ midia }]: os quadros (6 a 12, do vídeo do cliente), na ordem
- `rotulo`: o chip da janela, com {n} no lugar dos quadros que já entraram (padrão "{n} quadros"; "{n} quadros → 1 capa")
- `cheiaEm`: o segundo em que os quadros começam a entrar, um a cada 0,08 s (fala:"..."); sem ele, 0,35 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `passaEm`: o segundo em que o destaque começa a passar de quadro em quadro, 0,25 s cada (fala:"procuramos"); sem ele, 0,4 s depois do último quadro. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `escolheEm`: o segundo em que o destaque para no escolhido e os outros apagam (fala:"escolhemos") (opcional: sem ele, o destaque segue passando). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `escolhida`: qual quadro é o escolhido, contando de 1 (padrão: o do meio)
- `selos`: o selo redondo no canto do quadro em destaque (padrão sim)

**Peças:** `rotulo` (Chip, campo `rotulo`, cor, fonte e sombra)

**Prévia:** `src/telas/prancha/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela prancha --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagens":[{"midia":"telas/foto/balao-01.jpg"},{"midia":"telas/foto/balao-02.jpg"},{"midia":"telas/foto/balao-03.jpg"},{"midia":"telas/foto/balao-04.jpg"},{"midia":"telas/foto/balao-05.jpg"},{"midia":"telas/foto/balao-06.jpg"},{"midia":"telas/foto/balao-07.jpg"},{"midia":"telas/foto/balao-08.jpg"},{"midia":"telas/foto/balao-09.jpg"}],"rotulo":"quadros → 1 capa","cheiaEm":"fala:\"...\"","passaEm":"fala:\"...\"","escolheEm":"fala:\"...\"","escolhida":5}'
```

## `predio`: Prédio que sobe

Um prédio com volume que sobe andar por andar numa cidade à noite, com as janelas acendendo e o número de andares contando junto; no alto, o nome do lugar. O que ainda não subiu aparece em linha fina. Num painel (sobre a gravação ou na metade livre da tela dividida) ou no quadro inteiro.

**Quando:** A fala diz quantos andares um prédio tem, ou apresenta um empreendimento, uma torre, uma clínica num edifício ("são dezoito andares"). Só o número que a fala, um documento ou a tela do cliente dá. É um desenho, nunca o prédio de verdade: com a foto ou o projeto do cliente, use a foto. Deixe o `aviso`. Para o caminho até lá, o `mapa`; para o apartamento por dentro, a `planta`; as três juntas contam o empreendimento. Um número sem prédio é a `numero`.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto ("Residencial") (opcional)
- `nome`: o nome do lugar, como a fala diz (opcional)
- `andares`: quantos andares: o número que conta (o desenho mostra de 4 a 30)
- `unidade`: a palavra embaixo do número (padrão "andares")
- `sobeEm`: o segundo em que o prédio começa a subir. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `prontoEm`: o segundo em que o último andar chega: a palavra do número. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `aviso`: o aviso do canto (padrão "imagem ilustrativa"; "" tira, só se for mesmo o prédio do cliente)
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Nome, campo `nome`, cor, fonte e sombra), `@numero` (Número, cor, fonte e sombra), `embaixo` (Unidade, campo `unidade`, cor, fonte e sombra), `aviso` (Aviso, campo `aviso`, cor, fonte e sombra)

**Prévia:** `src/telas/predio/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela predio --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"Residencial","nome":"Vista Clara","andares":18,"letra":"serifa","sobeEm":"fala:\"...\"","prontoEm":"fala:\"...\""}'
```

## `qr`: QR code com título

O QR code do cliente num cartão, com o que ele faz em cima e uma linha pequena embaixo.

**Quando:** O pedido manda pôr um QR code quando a pessoa fala de algo (agendar, entrar num grupo, comprar). Entra quando ela fala disso e fica 8 s ou mais, até dar tempo de apontar a câmera.

**Campos:**

- `titulo`: o que o QR faz, curto ("Agende sua consulta")
- `imagem`: a imagem do QR do cliente copiada para public/ ("anexos/qr-consulta.png")
- `rodape`: a linha pequena embaixo (opcional)

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `imagem` (QR, campo `imagem`), `rodape` (Rodapé, campo `rodape`, cor, fonte e sombra)

**Prévia:** `src/telas/qr/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela qr --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado esquerda --campos '{"titulo":"Agende pelo WhatsApp","imagem":"telas-previa/qr.png","rodape":"Aponte a câmera do celular"}'
```

## `quem`: Quem é a pessoa

A pessoa de quem a fala fala: a foto dela num cartão branco, o nome numa faixa da cor da marca com alças de seleção, e até três fatos curtos que pousam em volta na palavra de cada um.

**Quando:** A fala apresenta ALGUÉM que não é quem está falando: um inventor, um pesquisador, um paciente que autorizou ("um jovem de 20 anos criou"). A foto é a dela, de verdade, de uma fonte que se possa dizer; sem a foto da pessoa certa, não use esta tela (nunca o rosto de um banco no lugar). O nome e os fatos são os da fala ou de uma fonte conferida. Tela cheia de 2,5 a 5 s.

**Campos:**

- `midia`: a foto ou o vídeo da pessoa
- `inicio`: o segundo do arquivo em que o vídeo começa (opcional)
- `nome`: o nome da pessoa
- `nomeEm`: o segundo em que o nome entra (fala:"o nome"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `fatos`: até 3 fatos curtos: { texto, em } ("20 anos", "autodidata"), cada um na palavra dele (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `nome` (Nome, campo `nome`, cor, fonte e sombra), `fatos.<n>` (Fato, campo `fatos[].texto`, sai da lista)

**Prévia:** `src/telas/quem/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela quem --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"midia":"telas/isolar/foto.jpg","nome":"Maçã Gala","nomeEm":"fala:\"...\"","fatos":[{"texto":"crocante","em":"fala:\"...\""},{"texto":"colhida hoje","em":"fala:\"...\""}]}'
```

## `rabisco`: Folha-resumo desenhada à mão

Uma folha clara onde a caneta escreve o título à mão e o sublinha, e depois desenha cada item traço a traço: um ícone, uma seta curva até um segundo ícone quando o item é uma troca ("foto → vídeo"), e o rótulo à mão embaixo. Tudo em tinta escura; só UM item sai na cor da marca, para o olho ir nele.

**Quando:** A fala resume em poucas coisas o que foi dito, ou lista os ingredientes de uma ideia ("a consulta tem três partes: o horário, a conversa, o retorno", "você só precisa de três coisas"), num tom de quadro branco, de anotação. 2 a 6 itens, cada um com o ícone mais perto da palavra (veja os ids em `tipos`) e um rótulo de 1 a 2 palavras da fala, entrando na palavra dele; `para` quando o item é uma troca ("texto vira vídeo": `icone` documento, `para` video); `colorido` no item que a fala põe acima dos outros. Para uma lista escrita a limpo, a `lista`.

**Campos:**

- `titulo`: o título, escrito à mão e sublinhado, curto ("a consulta")
- `itens`: [{ icone, rotulo, para?, em }]: de 2 a 6 itens, na ordem da fala. `icone`: o id de um ícone da biblioteca; `rotulo`: 1 a 2 palavras à mão embaixo; `para`: um segundo ícone, para onde a seta curva vai (opcional); `em`: quando a fala diz o item (fala:"palavra"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `colorido`: o número do item (a partir de 1) que sai na cor da marca, com uma mancha clara atrás; os outros ficam só na tinta. Um só (opcional)

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `itens.<n>` (Item, campo `itens[].rotulo`, sai da lista)

**Prévia:** `src/telas/rabisco/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela rabisco --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"titulo":"a consulta","itens":[{"icone":"calendar","rotulo":"o horário","em":"fala:\"...\""},{"icone":"chat","rotulo":"a conversa","em":"fala:\"...\""},{"icone":"bell","rotulo":"o lembrete vira retorno","para":"repeat","em":"fala:\"...\""},{"icone":"wallet","rotulo":"o pagamento","em":"fala:\"...\""}],"colorido":3}'
```

## `realce`: Realce sobre uma tela gravada

Uma marca presa num ponto da gravação de uma tela ou de um print: um anel na cor da marca em volta do que a fala aponta, uma caixa lisa que cobre um pedaço (um dado que não pode aparecer, o texto antigo de um campo), o botão que afunda no instante do clique, ou um contorno fino que acende com brilho em volta do que é novo.

**Quando:** Num vídeo que mostra uma tela (um tutorial, a demonstração de um sistema), sobre o trecho da gravação ou do print: ponha o cartão com `--segue imagem --x --y` (o centro, em % da imagem) e ele acompanha o zoom. "anel": a fala diz "clique aqui", "este campo"; "caixa": cobrir um pedaço (com a `digitado` por cima, para escrever outro texto num campo); "aperto": junto com o clique do `cursor` num botão, no mesmo segundo; "brilho": a fala apresenta uma coisa NOVA da tela (um conector que apareceu, a linha que acabou de entrar, o cartão da página seguinte): acende em 2 quadros, sem crescer, e fica até a cena sair, de preferência com um zoom no trecho chegando nela. Aparece no lugar, sem deslizar.

**Campos:**

- `forma`: "anel" (padrão), "caixa", "aperto" ou "brilho"
- `largura`: a largura, em % da largura da imagem (com --segue imagem) ou do quadro
- `altura`: a altura, em % da altura da imagem (ou do quadro)
- `cor`: "#rrggbb" (opcional; padrão: a cor da marca no anel, ela clareada no brilho, branco na caixa, escuro no aperto). Na caixa, a cor do fundo da tela gravada naquele ponto
- `canto`: o arredondado do canto, em % da altura do realce (opcional, padrão 18; 50 = pílula)

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/realce/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela realce --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"forma":"anel","largura":24,"altura":12}'
```

## `regioes_rosto`: Regiões do rosto

Um rosto de frente que se desenha em linha num painel claro e mostra, uma por vez, as regiões que a fala cita: a mira chega, a câmera se aproxima, o músculo debaixo aparece (se pedido) e o nome sai pelo fio. Num painel (sobre a gravação ou na metade livre da tela dividida) ou no quadro inteiro.

**Quando:** Para dar nome a uma região do rosto que a fala cita ("a testa", "a glabela, entre as sobrancelhas", "o bigode chinês"): cada uma no segundo em que é dita, com o nome que a pessoa usou. Para ver acontecer por dentro (a pele em camadas, o produto agindo), é o clipe de `referencias/por-dentro-filmado.md`, que é pago. Não escreva dose, ponto de aplicação nem resultado que a fala não disse, e não use para o antes e depois de um paciente (`comparar`, com as fotos dele). A `nota` é só o que a fala explica.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto (opcional)
- `nome`: o título do alto, curto (opcional)
- `itens`: [{ regiao, nome, nota, em }]: até 6, na ordem da fala; `regiao` é onde a mira vai ("testa", "glabela", "olhos", "olheiras", "macas", "nariz", "bigode", "labios", "mandibula", "queixo", "papada"; `macas` são as maçãs do rosto, `olhos` o canto de fora), `nome` o que se lê, `nota` uma linha curta (opcional), `em` quando é dito. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `musculos`: true: o músculo debaixo de cada região aparece com ela (a fala fala do músculo)
- `aproxima`: a câmera chega perto da região da vez (padrão true)
- `pele`: o tom da pele do desenho: "clara" (padrão), "media", "escura"
- `aviso`: o aviso do canto (padrão "ilustração")
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa"
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Título, campo `nome`, cor, fonte e sombra), `itens.<n>` (Região, campo `itens[].nome`, sai da lista), `aviso` (Aviso, campo `aviso`, cor, fonte e sombra)

**Prévia:** `src/telas/regioes_rosto/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela regioes_rosto --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"musculos":true,"itens":[{"regiao":"testa","nome":"Testa","nota":"as linhas de expressão","em":"fala:\"...\""},{"regiao":"glabela","nome":"Glabela","nota":"entre as sobrancelhas","em":"fala:\"...\""}]}'
```

## `resumo`: Resumo em números

Uma informação por página, com o número maior que tudo, rolando casa a casa, num fundo de cor que respira. Em volta, objetos de cromo do assunto, fotos, uma lista ou a pessoa. A volta leva 5 s e termina como começou: repete sem emenda.

**Quando:** A pessoa conta o que fez num período ("o ano da clínica", "30 dias de treino", "nosso mês em números"), ou um número é a notícia. Uma página para cada informação: abertura, um número por página, lista, a pessoa, convite. Preencha só os blocos daquela página: o que fica vazio não aparece. Os números são os que a pessoa deu: faltou um, pergunte; nunca invente nem arredonde.

**Campos:**

- `titulo`: a linha pequena de cima ("Meu ano na", "Os favoritos") (opcional)
- `palavra`: uma palavra enorme (o nome da marca, "Obrigado") (opcional)
- `numero`: o número que rola, escrito como aparece ("1.284", "98%", "+37"), até 10 letras (opcional)
- `rotulo`: o que o número conta ("consultas") (opcional)
- `texto`: uma frase curta que dá sentido ao número (opcional)
- `detalhe`: a linha fina de apoio ("de janeiro a dezembro") (opcional)
- `fotos`: [{ midia }]: uma vira um cartão grande; de 2 a 4, uma fila; de 5 a 8, uma esteira que anda (opcional)
- `itens`: [{ texto, detalhe, numero, midia, objeto }]: de 1 a 5 linhas, na ordem de cima para baixo; com `objeto` a linha ganha um objeto de cromo no lugar da posição (opcional)
- `pessoa`: a foto da pessoa, da cabeça à cintura, numa cápsula (melhor recortada, de fundo transparente) (opcional)
- `campo`: a palavra que se escreve sozinha num campo de comentário, até 9 letras ("AGENDA") (opcional)
- `convite`: o que o campo diz vazio ("Comente aqui...") (opcional)
- `botao`: o texto de um botão claro ("Marque a sua") (opcional)
- `assina`: a linha pequena do pé: o perfil ou o site (opcional)
- `objetos`: [{ nome }]: até 8 objetos de cromo do ASSUNTO: um só fica ao lado do número; vários, em volta. Qualquer ícone da lista vira objeto; prontos com volume: chip, cubo, robo, zap (o raio), cerebro, varinha, camera, trofeu (opcional)
- `fundo`: "lentes", "mancha", "manchas", "faixas", "cantos", "onda" ou "aneis": o desenho da cor do fundo; sem ele, a tela escolhe pelo que a página tem. Troque de uma página para outra
- `ordem`: a ordem dos blocos, de cima para baixo, pelos nomes dos campos ("numero rotulo fotos") (opcional)
- `comeca`: "pronto" (padrão): começa e termina com tudo na tela, para um slide que repete; "vazio": começa vazia, monta e fica, para um cartão dentro de um vídeo
- `dura`: quanto dura a página de um slide em vídeo, em segundos: 5 (sem ele) ou mais; o que passa de 5 é a página parada para ler
- `letra`: a família das letras: "Unbounded" (larga, a deste visual) ou outra da lista; sem ela, a da conta
- `cores`: { fundo, destaque, segunda } em #rrggbb, só quando a cor da marca não serve (opcional)

**Peças:** `titulo` (Abertura, campo `titulo`), `palavra` (Palavra grande, campo `palavra`), `numero` (Número, campo `numero`), `rotulo` (Rótulo, campo `rotulo`), `texto` (Frase, campo `texto`), `detalhe` (Apoio, campo `detalhe`), `campo` (Comentário, campo `campo`), `botao` (Botão, campo `botao`), `assina` (Pé, campo `assina`), `itens.<n>` (Linha, campo `itens[].texto`, sai da lista)

**Prévia:** `src/telas/resumo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela resumo --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"comeca":"vazio","titulo":"Nosso ano","numero":"1.284","rotulo":"consultas","texto":"107 pessoas por mês","detalhe":"de janeiro a dezembro","objetos":[{"nome":"agenda"},{"nome":"coracao"},{"nome":"trofeu"},{"nome":"chat"}],"letra":"Unbounded"}'
```

## `revelacao`: Foto trancada que se revela

Um mosaico inclinado de fotos em que a maior está trancada, com o nome em código. Na palavra o cadeado abre, as letras se decifram e a foto sai do desfoque enquanto o mosaico se endireita. Num painel ou no quadro inteiro.

**Quando:** A fala GUARDA uma coisa e entrega depois: o ambiente que faltava, o produto novo, o resultado, o convidado, o lugar ("e aqui está a melhor parte"). `abreEm` na palavra da entrega. O cartão entra ANTES dela, com o segredo à vista por pelo menos 1 s. A primeira foto é a trancada; as outras já aparecem e são do mesmo assunto. Só fotos do cliente ou do pedido. Uma vez por vídeo. Uma lista escondida é a `lista_trancada`. Nunca o resultado de um paciente sem o pedido do cliente.

**Campos:**

- `forma`: "cartao" (padrão: um painel) ou "cheia" (o quadro inteiro)
- `rotulo`: a linha pequena do alto (opcional)
- `nome`: a frase grande, até duas linhas; `|` quebra a linha e *asteriscos* dão a cor da conta ("A casa em|*cinco fotos*") (opcional)
- `itens`: [{ midia, nome, detalhe }]: de 1 a 5 fotos ou vídeos; a PRIMEIRA é a trancada. `nome` de 1 a 3 palavras; `detalhe` uma coisa curta ("27 m²") (opcional)
- `abreEm`: o segundo em que o cadeado abre. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cor`: a cor da cena (padrão: a da conta)
- `letra`: "marca" (padrão: a letra da conta) ou "serifa" (a letra de um empreendimento de alto padrão)
- `entrada`: como o painel entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o painel sai: "recolher" (padrão), "cair", "levado"

**Peças:** `rotulo` (Linha pequena, campo `rotulo`, cor, fonte e sombra), `nome` (Frase grande, campo `nome`, cor, fonte e sombra), `itens.<n>` (Foto, campo `itens[].nome`, sai da lista)

**Prévia:** `src/telas/revelacao/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela revelacao --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"rotulo":"Capadócia","nome":"A viagem em|*cinco fotos*","abreEm":"fala:\"...\"","itens":[{"midia":"telas/foto/paisagem.jpg","nome":"O amanhecer","detalhe":"6h12"},{"midia":"telas/foto/balao-03.jpg","nome":"A subida"},{"midia":"telas/foto/balao-06.jpg","nome":"Lá em cima"},{"midia":"telas/foto/balao-09.jpg","nome":"O vale"},{"midia":"telas/foto/balao-12.jpg","nome":"A volta"}]}'
```

## `riscada`: Palavra riscada

"O problema não é o preço, é o silêncio." A palavra errada chega grande, um risco passa por cima dela e ela apaga; a certa é escrita embaixo. Em tela cheia, o chão é a cor da marca.

**Quando:** A fala nega uma coisa e afirma outra ("não é falta de tempo, é falta de ordem"). As duas palavras são as da fala, nunca inventadas. Uma por vídeo: é o cartão mais forte da família.

**Campos:**

- `rotulo`: a linha pequena no alto, 1 a 3 palavras: onde ou quando isso acontece ("No WhatsApp", "23:04") (opcional)
- `linhas`: [{ texto, jeito, em }]: as linhas da frase, de cima para baixo, até 5. Cada uma fica numa linha só e encolhe até caber: curtas, de 1 a 4 palavras. `jeito`: "grande" (a letra da marca, pesada; o padrão), "apoio" (menor e apagada: as palavras que só ligam), "forte" (a palavra que fica, na letra que se destaca: uma por cartão), "riscada" (a palavra errada, por onde o risco passa: uma por cartão). `em`: quando a linha é dita (fala:"…"); as palavras dela entram uma a uma. Na ordem: o que abre ("apoio"), a errada ("riscada"), o que liga ("apoio"), a certa ("forte"). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `riscaEm`: o segundo em que o risco passa (fala:"…"): logo depois de a palavra errada ser dita. Sempre: sem ele o risco passa 0,5 s depois de ela chegar, sem som. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cor`: a cor da palavra errada e da certa ("marca" ou "#rrggbb"; opcional): as duas acesas e o risco branco por cima, para uma tela dividida; sem ela, a cor do visual

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `linhas.<n>` (Linha, campo `linhas[].texto`, sai da lista)

**Prévia:** `src/telas/riscada/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela riscada --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"rotulo":"O motivo","linhas":[{"texto":"O problema não é o","jeito":"apoio","em":"fala:\"...\""},{"texto":"preço,","jeito":"riscada","em":"fala:\"...\""},{"texto":"é o","jeito":"apoio","em":"fala:\"...\""},{"texto":"silêncio.","jeito":"forte","em":"fala:\"...\""}],"riscaEm":"fala:\"...\""}'
```

## `rota`: Rota e localização

Um mapa de ruas com o caminho se traçando e o ponto que anda nele até o destino; um desvio em pontilhado vermelho quando alguém se perde; e o celular de quem acompanha, que sobe com a localização ao vivo e o nome de quem recebe.

**Quando:** A fala explica GPS, direção, rastreio ou alguém sendo acompanhado ("o GPS indica direções", "se ela se perder, envia a localização para um cuidador"): `rotaEm` em "direções", `desvioEm` em "se perder", `celularEm` em "celular", `contatoEm` em "cuidador". O mapa é só um desenho: nenhum nome de rua, nenhum endereço de verdade. Tela cheia de 3 a 7 s. Para um lugar e o tempo até ele, a `mapa`; para um país, a `pais`.

**Campos:**

- `rotulo`: a etiqueta do ponto que anda ("GPS") (opcional)
- `destino`: o nome do destino ("Casa") (opcional)
- `rotaEm`: o segundo em que o caminho se traça (sem ele, logo na entrada). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `desvioEm`: o segundo em que o desvio vermelho aparece (fala:"se perder") (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `celularEm`: o segundo em que o celular sobe (fala:"celular"); sem ele, não há celular (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `titulo`: a linha na tela do celular (padrão "Localização ao vivo") (opcional)
- `contato`: quem recebe ("Cuidador") (opcional, com `celularEm`)
- `contatoEm`: o segundo em que o nome de quem recebe aparece. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `rotulo` (Rótulo, campo `rotulo`, cor, fonte e sombra), `destino` (Destino, campo `destino`, cor, fonte e sombra), `titulo` (Linha pequena, campo `titulo`, cor, fonte e sombra), `contato` (Quem recebe, campo `contato`, cor, fonte e sombra)

**Prévia:** `src/telas/rota/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela rota --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"rotulo":"GPS","destino":"Casa","rotaEm":"fala:\"...\"","desvioEm":"fala:\"...\"","celularEm":"fala:\"...\"","titulo":"Localização ao vivo","contato":"Família","contatoEm":"fala:\"...\""}'
```

## `selo`: Selo de garantia

Uma pílula branca com um ícone num disco na cor da marca e uma frase curta: uma condição ou uma garantia, que bate quando pousa.

**Quando:** A fala dá uma condição ou uma garantia do negócio ("envio em até 3 dias úteis", "7 dias para devolver", "sem fidelidade"). Só o que a fala ou um documento do cliente dá: nunca invente a garantia. Uma por vez, até 34 letras.

**Campos:**

- `texto`: a condição ou a garantia, numa linha curta
- `icone`: um ícone da biblioteca que diz o que ela é: check (padrão), clock, calendar, pacote, dinheiro, estrela, coracao, presente… (opcional)

**Peças:** `icone` (Ícone, campo `icone`, cor e fundo), `texto` (Texto, campo `texto`, cor, fonte e sombra)

**Prévia:** `src/telas/selo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela selo --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"Envio em até 3 dias úteis","icone":"clock"}'
```

## `soltar`: Arquivo solto no programa

Um arquivo é arrastado pela mão até o ícone do programa, num quadro tracejado: a mão freia na chegada, solta, o ícone engole o arquivo e pulsa num anel de luz. Pode nascer um selo no canto do ícone e, depois, o cartão de instalação: o ícone vai para o canto dele, a barra enche numa curva em S com o número, e o texto de andamento vira o de pronto com o ponto verde.

**Quando:** A fala diz que um arquivo vai para um programa ("é só arrastar o arquivo pra dentro", "jogue a planilha no sistema", "instale o modelo"): o arquivo e o programa são os do pedido (o logo do programa é uma imagem do projeto, nunca desenhado de memória). `soltaEm` no segundo em que a fala diz o verbo (soltar, jogar, colocar). Com "instala" ou "pronto pra usar" na fala, `instalar` com os dois textos, no chão "escuro". De 2 a 4,5 s.

**Campos:**

- `programa`: { nome, logo, cor }: o programa que recebe o arquivo. `logo` é o id de uma imagem do projeto (o logo oficial que veio no pedido ou que você trouxe); sem ele, o logo da conta; sem os dois, as iniciais do nome. `cor`: o fundo do ícone (#rrggbb); sem ela, branco com um logo, a cor da marca sem logo
- `arquivo`: { nome, tipo, rotulo, detalhe, cor }: o arquivo arrastado. `tipo`: "video", "imagem", "documento" (padrão), "audio", "planilha" ou "pdf" (o desenho da folha); `rotulo`: até 8 letras no pé da folha ("MP4"); `detalhe`: a linha de baixo no cartão de instalação ("MP4 · 48 MB"); `cor`: a da folha (#rrggbb). Sem arquivo, só o ícone (e o cartão)
- `chao`: "claro" (padrão: papel) ou "escuro" (a cor da marca quase preta; o melhor com `instalar`, o arco de luz acende atrás do cartão)
- `soltaEm`: o segundo em que o arquivo CHEGA no ícone (fala:"..."); a mão começa a arrastar 0,45 s antes. Sem ele, 0,9 s depois de a tela entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `selo`: um selo curto que nasce no canto do ícone logo depois da chegada ("GRÁTIS", "NOVO") (opcional)
- `instalar`: { texto, feito }: o cartão de instalação depois que o ícone engole o arquivo. `texto` enquanto a barra enche ("Instalando…"), `feito` quando acaba ("Instalado"). Sem ele, a tela acaba no anel de luz
- `instalaEm`: o segundo em que o cartão de instalação aparece (fala:"..."); a barra leva 1,3 s e o `feito` aparece 2,05 s depois. Sem ele, 0,55 s depois da chegada. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/soltar/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela soltar --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"programa":{"nome":"Atende"},"arquivo":{"nome":"modelo-de-atendimento.pdf","tipo":"pdf","rotulo":"PDF","detalhe":"PDF · 2,4 MB"},"chao":"escuro","soltaEm":"fala:\"...\"","selo":"GRÁTIS","instalar":{"texto":"Instalando…","feito":"Instalado"}}'
```

## `tarefa`: Tarefa com pessoas

Um cartão de tarefa: o título com a pílula do estado, um botão de marcar, as linhas do prazo, das pessoas (discos com as iniciais, sobrepostos) e das etiquetas coloridas, e um comentário que se digita letra por letra. O cursor marca: o botão e o estado ficam verdes e o cartão encolhe numa pílula com o anel, o check e a frase.

**Quando:** A fala mostra um trabalho que o produto organiza e que termina: o retorno de um paciente, a encomenda que fica pronta, a lista antes da viagem, o pedido de um cliente. Título, prazo, nomes e comentário vêm da fala ou da tela do cliente; para ilustrar, nomes fictícios. Os nomes das linhas ("Prazo", "Pessoas") são campos: escreva na língua do vídeo. Varie a `casca` e a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 170 a 200.

**Campos:**

- `casca`: a pele: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão "desdobrar")
- `saida`: como sai: "recolher", "cair", "levado" (padrão "cair")
- `titulo`: a tarefa ("Retorno da Marina")
- `estado`: o estado antes de marcar ("Em andamento") (opcional)
- `estadoDepois`: o estado depois de marcar ("Feito") (opcional)
- `marcar`: o botão de marcar ("Concluir") (opcional)
- `apertoEm`: o segundo em que o cursor marca. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `prazoNome`: o nome da linha do prazo ("Prazo")
- `prazo`: o prazo ("28 de novembro") (opcional)
- `pessoasNome`: o nome da linha das pessoas ("Pessoas")
- `pessoas`: até 4 nomes: viram discos com as iniciais (opcional)
- `etiquetasNome`: o nome da linha das etiquetas ("Etiquetas")
- `etiquetas`: até 3 etiquetas curtas (opcional)
- `autor`: quem escreve o comentário (opcional, com `comentario`)
- `comentario`: o comentário, que se digita letra por letra
- `comentarioEm`: o segundo em que o comentário começa a ser digitado (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase em que o cartão se resolve depois de marcado ("Retorno concluído") (opcional)

**Peças:** `titulo` (Título, campo `titulo`, cor, fonte e sombra), `marcar` (Botão, campo `marcar`, cor, fundo, fonte e sombra), `prazo` (Prazo, campo `prazo`, cor, fonte e sombra), `comentario` (Comentário, campo `comentario`, cor, fonte e sombra)

**Prévia:** `src/telas/tarefa/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela tarefa --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"claro","titulo":"Bolo da festa de sábado","estado":"No forno","estadoDepois":"Pronto","marcar":"Marcar pronto","apertoEm":"fala:\"...\"","prazoNome":"Prazo","prazo":"Sábado, 10:00","pessoasNome":"Pessoas","pessoas":["Paula Aurora","Carla Dias","João Lima"],"etiquetasNome":"Etiquetas","etiquetas":["Sem glúten","Entrega","Vela"],"autor":"Carla Dias","comentario":"Pode escrever Parabéns, Léo?","comentarioEm":"fala:\"...\"","feito":"Bolo pronto"}'
```

## `tela_sistema`: Tela de sistema montada com blocos

A tela inteira com o fundo claro da marca: frases grandes em cima e UM cartão branco com cabeçalho e blocos em fila, que mudam na fala (uma linha que fica verde com o selo "Pronto", um campo que se escreve, um número que conta, barras, uma assinatura). É a tela do sistema ou do aplicativo de que a fala trata, reconstruída em vez de filmada.

**Quando:** A fala mostra como algo funciona num sistema, num aplicativo ou numa lista que o negócio mantém (os pedidos do dia, a ficha de um cliente, as vendas do mês, um contrato) e não há gravação da tela, ou a gravação não se lê num celular. Toma o quadro inteiro; o `y` do cartão diz a altura do meio dela dentro da área livre (padrão: o meio) e o `tamanho` a encolhe (um anúncio, em que a plataforma cobre mais: `--y 40 --tamanho 85`). Duas seguidas, a segunda com `--entra viagem` no segundo em que a primeira acaba, viajam de uma para a outra. O conteúdo é sempre real e plausível (nomes, itens, valores do assunto do cliente): nunca linha cinza, nunca "exemplo". Até 5 blocos altos: a coluna encolhe para caber.

**Campos:**

- `titulo`: as frases grandes em cima, uma depois da outra: [{ partes: [{ texto, em, cor }], checkEm }]. Cada parte tem 1 a 3 palavras e cai na palavra dita; `cor`: "ruim" (vermelho), "marca", "bom" (verde); `checkEm`: um check verde pousa (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `cabecalho`: o título do cartão ("Pedidos de hoje", "Quinta, 15 de outubro") (opcional)
- `pilula`: a pílula cinza à direita do cabeçalho ("Outubro", o nome da loja) (opcional)
- `blocos`: os blocos do cartão, em ordem. Cada um tem `tipo`: linha { rotulo, texto, detalhe, valor, valorEm, etiqueta, cor, icone, em, feitoEm, selo, livre, destaqueEm } · imagem { midia, altura, em, som } · pessoa { nome, detalhe } · abas { itens, em, icone } · campo { rotulo, valor, em, destaque } · onda { rotulo, feito, em, ate } · numero { valor, prefixo, sufixo, casas, rotulo, em, ate } · barras { valores, rotulos, em } · selo { texto, em } · acao { texto, em } · assinatura { nome, em, ate } · passos { itens: [{ texto, em }] }. Na linha: `em` = entra deslizando; `feitoEm` = fica verde com o `selo`; `livre` = o texto de uma vaga tracejada até `feitoEm`; `destaqueEm` = um anel na cor da marca; `valorEm` = o `valor` (um preço, um total) só aparece e bate quando é DITO (fala:"dezoito reais"): nunca mostre um valor antes de a fala dizer. `imagem` = a foto do assunto DENTRO da tela (`midia`: o id de uma imagem do projeto; `altura` em px do desenho, padrão 300): como primeiro bloco ela fica acima do cartão, do tamanho da coluna (a foto do produto sobre a tabela de preços dele); com `em` ela pousa naquele segundo, e `som` diz o som de ela pousar ("pop"; sem ele, o dos outros blocos; "nenhum" = calada). Quando a foto já está na tela cheia logo antes (uma imagem por cima) ela VOA para cá: o campo `leva`. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `leva`: { cartao, item, alvo }: a FOTO que voa. A imagem em tela cheia que está no quadro quando este cartão chega em viagem (`--entra viagem` ou `descida`) sai de lá e pousa no bloco `imagem` deste cartão, durante a viagem: `--leva <id da imagem por cima>:imagem:blocos.<índice do bloco, do zero>`. O bloco mostra a mesma mídia e não leva `em` (a foto pousa 0,47 s depois de o cartão chegar). A imagem por cima acaba no segundo em que o cartão chega (o `ate` dela = o `em` dele) (opcional)
- `aviso`: um aviso que cai embaixo do cartão: { icone, rotulo, valor, detalhe } ("Pagamento recebido", "R$ 350,00") (opcional, com `avisoEm`)
- `avisoEm`: o segundo em que o aviso cai. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `marca`: true: o selo da conta no alto da tela (o logo, ou um disco com as iniciais, e o nome) (opcional)

**Peças:** `marca` (Selo da marca, campo `marca`), `cabecalho` (Cabeçalho, campo `cabecalho`, cor, fonte e sombra), `pilula` (Pílula, campo `pilula`, cor, fonte e sombra), `blocos.<n>` (Bloco, sai da lista), `aviso` (Aviso, campo `aviso.valor`, cor, fonte e sombra)

**Prévia:** `src/telas/tela_sistema/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela tela_sistema --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"titulo":[{"partes":[{"texto":"Pedido","em":"fala:\"...\""},{"texto":"pronto","em":"fala:\"...\"","cor":"bom"}],"checkEm":"fala:\"...\""}],"cabecalho":"Pedidos de hoje","pilula":"Padaria Aurora","blocos":[{"tipo":"linha","rotulo":"08:30","texto":"20 pães de queijo","detalhe":"Retirada · Carla Dias","feitoEm":"fala:\"...\"","selo":"Pronto"},{"tipo":"linha","rotulo":"10:00","texto":"Bolo de cenoura inteiro","detalhe":"Entrega · Rua das Flores, 120","feitoEm":"fala:\"...\"","selo":"Pronto"},{"tipo":"linha","rotulo":"11:30","texto":"2 tortas de limão","detalhe":"Retirada · Paulo Lima"},{"tipo":"linha","rotulo":"14:00","livre":"Horário livre"}]}'
```

## `titulo`: Palavra-chave grande sobre o apoio

A palavra-chave em caixa alta, grande, no alto da tela, com um traço na cor da marca embaixo.

**Quando:** Por cima de uma imagem de apoio em tela cheia, para nomear o que ela mostra na palavra em que é dita ("NOVO SUPLEMENTO"). Entra com o apoio e some antes de ele sair (o conferir recusa o que passa: some por cima da testa). Nunca por cima do rosto. Também é a palavra gigante de um reel de autoridade: na tela cheia da frase forte, abaixo do rosto (`--y 80 --tamanho 150`), na palavra dita; a legenda sai enquanto ela está no quadro.

**Campos:**

- `texto`: a palavra-chave, curta (1 a 4 palavras)
- `partes`: no lugar de `texto`: [{ texto, em, cor? }], o título em partes (uma a três palavras cada), cada uma caindo na palavra em que é dita (fala:"…"); `cor`: "ruim", "marca" ou "bom" pinta a parte (opcional); uma parte por linha: comece o texto dela com uma quebra ("\nKLOW")
- `cor`: a cor da palavra inteira, sem `forma` ("#FFD400", ou "ruim", "marca", "bom"; opcional, padrão branca)
- `traco`: false tira o traço da marca embaixo da palavra (opcional): a palavra gigante sozinha
- `forma`: "pilula": o título numa placa branca à esquerda, no alto, com a letra escura e sem caixa alta (lê-se sobre qualquer foto ou vídeo; o corpo encolhe para caber numa linha). Sem `forma`: a caixa alta branca com o traço
- `entrada`: "letra": cada palavra (ou parte) entra letra por letra, cada letra caindo no lugar dela, como num título animado; sem dizer, a palavra inteira sobe de uma vez (opcional)

**Peças:** `texto` (Título, campo `texto`, cor, fonte e sombra), `partes.<n>` (Parte, campo `partes[].texto`, sai da lista), `@traco` (Traço)

**Prévia:** `src/telas/titulo/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela titulo --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"Novo suplemento"}'
```

## `titulo_brilho`: Título com brilho

O título grande de abertura em serifada itálica branca, na altura da cabeça: entra letra por letra da esquerda para a direita, com brilho em volta e riscos de luz correndo dos dois lados até a borda. Entra na frente do rosto e depois passa para trás da pessoa.

**Quando:** Na abertura de um vídeo em pé (Reels, Shorts, Stories) em que a pessoa fala para a câmera com a cabeça no alto do quadro: o assunto do vídeo em 1 a 3 palavras, numa linha ("Resposta rápida"), do começo até uns 6 s. Ponha com projeto cartao por --tela titulo_brilho --em <t> --ate <t> --campos '{"texto":"…"}' --atras auto: ele entra NA FRENTE do rosto (lê-se inteiro) e passa para TRÁS da pessoa quando ela sai da frente dele, ou, se ela não sai, na primeira pausa da fala depois de ele ser lido, num zoom seco no rosto que esconde a troca. Um título que já está no vídeo (o cliente pôs no editor e pede para passar para trás dele) troca com projeto mudar <id> atras=auto; atras=nao volta para a frente. É a única tela, além da chuva e do cartão no meio com a pessoa desfocada, que passa pelo rosto. Nunca: no meio do vídeo (é de abertura), com o título comprido (mais de uma linha), com mais de uma pessoa no quadro, com a pessoa pequena ou longe (a cabeça abaixo do título), num vídeo deitado (YouTube) ou sem ninguém falando para a câmera; aí use a `titulo`.

**Campos:**

- `texto`: o título, curto (1 a 3 palavras, numa linha)
- `cor`: a cor do brilho e dos riscos ("#rrggbb" ou "marca"; opcional, padrão branca); as letras ficam brancas
- `riscos`: false tira os riscos de luz dos lados (opcional)

**Peças:** `texto` (Título, campo `texto`, cor, fonte e sombra)

**Prévia:** `src/telas/titulo_brilho/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela titulo_brilho --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"Resposta rápida"}'
```

## `titulo_capa`: Título de capa

O título enorme da abertura em duas letras: uma palavra na letra da marca, pesada, e outra na itálica com serifa, com uma linha pequena embaixo. Já está inteiro no primeiro quadro, fica atrás da pessoa e pode crescer de uma vez num corte.

**Quando:** Nos primeiros 1 a 3 s de uma abertura cortada na batida (vlog, bastidor, um dia, uma viagem), em pé ou deitado: do que é o vídeo, em 2 a 4 palavras divididas entre `texto` e `italico` ("dia" + "de praia"). Sobre uma pessoa, ele fica ATRÁS dela desde o começo: projeto pessoa por --em <o em dele> --ate <o ate dele> --frente --entra 0 --sai 0. Sobre uma paisagem, basta ele. `cresceEm` no segundo de um corte. Uma vez por vídeo. O título que entra letra por letra com brilho, na frente do rosto de quem fala para a câmera, é o `titulo_brilho`; o cartão de tela cheia no meio do vídeo, a `duas_letras`; o nome de um lugar, a `titulo`.

**Campos:**

- `texto`: a parte na letra da marca, 1 ou 2 palavras
- `italico`: a parte na itálica, 1 ou 2 palavras: a que dá o tom (opcional)
- `apoio`: a linha pequena embaixo, até 4 palavras: a série, o lugar, o dia ("Maceió, dia 2") (opcional)
- `cor`: a cor da parte em itálico ("#rrggbb" ou "marca"; opcional, padrão branca)
- `cresceEm`: o segundo do corte em que ele passa de pequeno a grande (opcional; sem ele, nasce grande). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `texto` (Título, campo `texto`, cor, fonte e sombra), `italico` (Itálica, campo `italico`, cor, fonte e sombra), `apoio` (Linha pequena, campo `apoio`, cor, fonte e sombra)

**Prévia:** `src/telas/titulo_capa/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela titulo_capa --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"texto":"dia","italico":"de praia","apoio":"Maceió, dia 2","cresceEm":"fala:\"...\""}'
```

## `titulo_cena`: Título da cena

O nome grande que abre uma parte do vídeo, solto sobre a gravação: uma linha pequena em cima e o nome embaixo, que bate na palavra dele. Em letra de metal com a beira na cor da conta, na cor da conta com brilho, ou como a placa de um lugar (ícone, linha espaçada e o nome letra por letra).

**Quando:** A fala muda de assunto, de personagem ou de produto e diz o nome do que vem: "se eu fosse um corretor", "conteúdo dois ponto zero", "o Residencial Vista Clara". `nomeEm` na palavra. Uma vez por parte, 1 a 2 s. No começo de um vídeo em pé, passando atrás da cabeça da pessoa, é o `titulo_brilho`; a palavra-chave sobre uma imagem, `titulo`; a lista das partes, `capitulos`. Ponha no alto, longe do rosto.

**Campos:**

- `antes`: a linha pequena de cima ("Se eu fosse") (opcional)
- `nome`: o nome grande, como a fala diz: até 12 letras numa linha, mais que isso em duas
- `nomeEm`: o segundo em que o nome bate (a palavra dita). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `visual`: "brilho" (padrão: na cor da conta, com a luz dela), "metal" (letra de aço com a beira na cor da conta) ou "emblema" (ícone, linha espaçada e o nome letra por letra)
- `icone`: o ícone do `emblema`, da biblioteca (padrão: estrela)
- `cor`: a cor do brilho, da beira ou do ícone (padrão: a da conta)
- `letra`: "marca" (a letra da conta) ou "serifa"; sem ela, marca, e serifa no `emblema`
- `entrada`: como o título entra: "pousar", "virar", "desdobrar", "montar" (padrão)
- `saida`: como o título sai: "recolher" (padrão), "cair", "levado"

**Peças:** `antes` (Linha pequena, campo `antes`, cor, fonte e sombra), `nome` (Nome, campo `nome`, cor, fonte e sombra), `@icone` (Ícone, campo `icone`, cor)

**Prévia:** `src/telas/titulo_cena/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela titulo_cena --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"antes":"Se eu fosse","nome":"Arquiteta","nomeEm":"fala:\"...\""}'
```

## `tomada`: Tomada de produto

Um movimento inteiro de um filme de lançamento, com a interface do produto redesenhada (nunca um print): uma peça da tela enche o quadro, o cursor aperta, a peça muda de estado, e a câmera recua até a janela inteira, inclinada sobre a luz da marca, enquanto o título entra e o resto da tela se monta.

**Quando:** Num vídeo de lançamento de um sistema, app ou site, para mostrar UMA função: a ação (o aperto), a reação (a peça muda) e onde ela mora (a tela inteira). Uma tomada por função, de 3 a 4 s. Os textos são os da tela de verdade (lidos do print ou do pedido).

**Campos:**

- `tipo`: "recuo" (a peça de perto, o aperto, a câmera recua até a janela)
- `tema`: a interface: "claro" (padrão) ou "escuro"
- `chao`: o chão por baixo da janela: "escuro" (padrão: a cor da marca bem escura, o papel claro salta dele) ou "claro" quando o pedido pede
- `titulo`: o título da tomada, 2 a 5 palavras com verbo: entra enquanto a câmera recua (opcional)
- `realce`: a palavra (ou as palavras) do título na cor da marca (opcional)
- `janela`: { nome, menu, pagina, linhas }: o nome do produto, os itens do menu do lado (até 8), o título da página e as linhas dela [{ titulo, sub, cor }] (até 6; cor "marca", "apoio" ou "neutra"). Sem um texto, fica um traço cinza no lugar
- `peca`: { rotulo, estado, valor, botao, estadoDepois, botaoDepois, ondas }: o controle que enche o quadro. `valor` "mm:ss" é um relógio que corre até o aperto; `ondas` false tira as ondas
- `apertoEm`: o segundo em que o cursor aperta o botão (fala:"..."); sem ele, 1,1 s depois de a tomada começar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `recuoEm`: o segundo em que a câmera começa a recuar; sem ele, 0,45 s depois do aperto. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/tomada/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela tomada --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"tipo":"recuo","titulo":"Grave a consulta","realce":"consulta","janela":{"nome":"Clínica Ipê","menu":["Assistente","Agendamentos","Clientes","Conversas","Serviços"],"pagina":"Terça, 27 de outubro","linhas":[{"titulo":"Consulta · Marina Alves","sub":"14:00 – 15:00"},{"titulo":"Retorno · Pedro Henrique","sub":"15:30 – 16:00"},{"titulo":"Consulta · Beatriz Lima","sub":"16:30 – 17:30"},{"titulo":"Retorno · Lucas Ferreira","sub":"18:00 – 18:30"}]},"peca":{"rotulo":"Gravação","estado":"Gravando","valor":"36:13","botao":"Parar","estadoDepois":"Resumo pronto","botaoDepois":"Abrir"},"apertoEm":"fala:\"...\""}'
```

## `traco`: Traço à mão por cima

Uma palavra escrita à mão letra a letra, uma seta que se desenha saindo dela e/ou uma marca à mão (✓, ✗, um círculo em volta, um sublinhado), por cima do que já está no quadro: um cartão, uma foto, a gravação de uma tela, a pessoa. Sem cartão em volta, preso ao ponto do cartão.

**Quando:** A fala aponta uma coisa que já está na tela e dá um nome a ela ("esse é o antes", "presta atenção aqui", "30 segundos"), aprova ou recusa uma coisa (✓, ✗) ou pede o olho num pedaço (círculo, sublinhado). A palavra é a da fala, curta (1 a 3 palavras); a seta sai dela e aponta o que ela nomeia. Ponha o cartão perto do que aponta (`--x --y`: o centro da palavra, em % do quadro; sobre a gravação de uma tela, `--segue imagem`), com `seta` virada para a coisa, e entrando na palavra dita. Fica por cima do outro cartão de propósito. Tinta: sem dizer, segue o chão (branca sobre a pessoa e sobre fundo escuro, escura sobre o claro); sobre um cartão branco, `cor` escura. Uma ou duas vezes no vídeo, não em todo cartão.

**Campos:**

- `texto`: a palavra escrita à mão, curta, com as palavras da fala (opcional: sem ela, só a seta ou só a marca, saindo do ponto)
- `seta`: para onde a seta aponta, saindo da palavra: "baixo", "cima", "esquerda", "direita", "baixo-direita", "baixo-esquerda", "cima-direita", "cima-esquerda" ou "nenhuma" (padrão)
- `forma`: o desenho da seta: "curva" (o gancho, padrão), "onda" (a linha ondulada) ou "reta"
- `comprimento`: o comprimento da seta, em % do lado menor do quadro (opcional, padrão 11)
- `marca`: a marca à mão: "check" (✓), "x" (✗), "circulo" (em volta da palavra, ou sem palavra de uma caixa de `largura` × `altura`), "sublinhado" (embaixo da palavra) ou "nenhuma" (padrão)
- `largura`: só o círculo sem palavra: a largura da caixa em volta da qual ele passa, em % do quadro (ou da imagem, com --segue imagem) (opcional, padrão 20)
- `altura`: só o círculo sem palavra: a altura dessa caixa, em % (opcional, padrão 10)
- `cor`: a tinta: "#rrggbb" (opcional; sem dizer, segue o chão: branca sobre vídeo e fundo escuro, escura sobre o claro)
- `corpo`: o tamanho da letra, em % do lado menor do quadro (opcional, padrão 7)
- `grossura`: "marcador" (padrão, o traço grosso) ou "caneta" (o fino)
- `escrever`: quanto a palavra leva para ser escrita, em segundos (opcional; sem ele ~1 letra por quadro, no máximo 0,8 s)
- `setaEm`: o segundo em que a seta começa a se desenhar (opcional; sem ele, logo depois da palavra). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `marcaEm`: o segundo em que a marca se faz (opcional; sem ele, logo depois da seta ou da palavra). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/traco/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela traco --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"texto":"ATENÇÃO","seta":"baixo-direita","forma":"curva","cor":"#16161a","corpo":8}'
```

## `videos`: Vitrine de vídeos

Uma cena escura com cartões em pé (9:16), cada um com um vídeo do cliente tocando. Três formas. "fila": os cartões lado a lado, UMA palavra em cada; no segundo de um item a câmera corta seco para ele, que ganha o contorno e o brilho da marca enquanto os outros escurecem, e um adesivo pousa em cima dele com um salto; um cartão pode ter vários vídeos que trocam num corte; em `tom: "claro"` os mesmos cartões viram rascunho, traço preto no papel branco. "palco": UM cartão grande entre luzes desfocadas; a cada item o vídeo e a palavra trocam e o contorno que brilha muda de cor (uma cor por assunto), e o adesivo do item pousa em volta. "roda": um carrossel 3D de cartões que gira devagar e sem parar, o da frente grande e reto, as pontas giradas e escuras, o chão refletindo; escurece pela metade no `escureceEm`.

**Quando:** Quando a fala mostra os vídeos, os posts ou os trabalhos do cliente. "fila" quando ela passa por eles um por um ("o primeiro…, o segundo…"): de 2 a 6 cartões, uma palavra por cartão (a da fala), o `em` de cada item na palavra que fala dele; vários vídeos num cartão (`clipes`) quando a fala diz "vários", "todo dia", "um atrás do outro"; o rascunho é um segundo cartão com os mesmos itens e `tom: "claro"`, em corte na palavra que fala de rascunho, roteiro ou ideia. "palco" quando a fala passa por assuntos de UM trabalho ("a luz, o som, a edição"): um item por assunto. "roda" quando a fala fala de muitos vídeos de uma vez ("centenas de vídeos", "todo o conteúdo"): de 4 a 12 itens, sem palavras; `escureceEm` na palavra em que um adesivo ou outro cartão entra por cima.

**Campos:**

- `forma`: "fila" (padrão): os cartões lado a lado, o destaque que anda; "palco": um cartão grande que troca de vídeo e de cor a cada item; "roda": o carrossel 3D que gira
- `itens`: os cartões (fila e palco: de 2 a 6; roda: de 4 a 12) [{ midia, palavra, em, clipes, adesivo }]: `midia` o vídeo (ou a imagem) do cliente; `palavra` UMA palavra curta da fala; `em` o segundo em que o cartão vira o destaque (opcional: sem `em` em nenhum, a fila fica inteira à vista); `clipes` mais vídeos que trocam no cartão; `adesivo` o desenho que pousa em cima dele no destaque: "brilho", "estrela", "coracao", "camera", "dinheiro", "foguete", "raio" ou "trofeu". É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `tom`: "escuro" (padrão) ou "claro": o rascunho, os mesmos cartões em traço preto no papel branco
- `troca`: segundos entre uma troca de clipe e a próxima, um cartão por vez (padrão 0,3; com um cartão só, 0,5)
- `escureceEm`: só na roda: o segundo em que ela escurece pela metade (opcional). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** nenhuma (o cartão inteiro é uma coisa só)

**Prévia:** `src/telas/videos/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela videos --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"forma":"fila","itens":[{"palavra":"receita","em":"fala:\"...\"","adesivo":"camera"},{"palavra":"bastidor","em":"fala:\"...\"","adesivo":"brilho"},{"palavra":"resultado","em":"fala:\"...\"","adesivo":"estrela"}]}'
```

## `visor`: Visor de câmera

Uma imagem do pedido vira o quadro de uma câmera, numa cena escura: o quadro pousa, os quatro cantos do visor entram de fora para dentro com o REC piscando e o relógio correndo, e a câmera de dentro aproxima do foco devagar no começo e cada vez mais depressa até o fim. Com `alvo`, colchetes pequenos pousam no ponto que a fala nomeia, com uma pílula do que é.

**Quando:** A fala fala de FILMAR, de uma câmera, de aproximar, de um enquadramento ou de olhar de perto algo de uma imagem: "a câmera se aproxima", "olha de perto", "o detalhe aqui". A imagem é do pedido: uma foto do cliente ou um quadro do vídeo dele (`ffmpeg -ss <s> -i <vídeo> -frames:v 1 projetos/<peça>/public/<nome>.jpg` e `midia` com esse caminho). `foco` é onde está o que importa, em % da imagem; `zoomEm` na palavra que pede o movimento. Uma tela cheia de 2 a 4 s, sem a pessoa. Para uma imagem que só aparece, um por cima; para a mesma imagem em outro formato (16:9 → 9:16), a `enquadre`.

**Campos:**

- `imagem`: a imagem: o id de uma mídia do projeto (a foto do cliente, um quadro do vídeo dele)
- `proporcao`: a forma do quadro: "16:9", "9:16", "4:5" ou "1:1" (a imagem é cortada como capa; sem ela, 16:9 no YouTube e 4:5 em pé e no Feed)
- `foco`: { x, y }: para onde a câmera aproxima, em % da imagem (x da esquerda, y do alto; padrão o meio)
- `zoom`: até quantas vezes a câmera chega no fim do cartão, de 1,2 a 3 (padrão 1,8)
- `zoomEm`: o segundo em que a câmera começa a aproximar (fala:"se aproximando"); sem ele, 1 s depois de entrar. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `rec`: o texto ao lado do ponto que pisca (padrão "REC"; "" tira o REC e o relógio) (opcional)
- `rotulo`: um nome antes do número do zoom no chip do alto ("Zoom") (opcional)
- `alvo`: { texto, x, y }: o que a fala nomeia na imagem e onde (em % da imagem): colchetes em volta e a pílula com o texto ("o balão") (opcional, com `alvoEm`)
- `alvoEm`: o segundo em que o alvo é marcado (fala:"..."). É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.

**Peças:** `alvo` (Alvo, campo `alvo.texto`, cor, fonte e sombra), `rec` (REC, campo `rec`, cor, fonte e sombra)

**Prévia:** `src/telas/visor/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela visor --em 'fala:"..."' --ate 'fim:"..."+1.5' --campos '{"imagem":"telas/foto/paisagem.jpg","foco":{"x":41,"y":48},"zoom":1.9,"zoomEm":"fala:\"...\"","alvo":{"texto":"o balão","x":41,"y":52},"alvoEm":"fala:\"...\""}'
```

## `vitrine`: Foto com painel

Um cartão alto de foto: a foto do cliente abre de cima para baixo como uma cortina, uma pílula pousa no alto e um painel embaixo se preenche em cascata (título, apoio, a nota com a estrela, um detalhe, o botão). O cursor aperta o botão e a cor da marca toma o cartão com o check e a frase.

**Quando:** A fala apresenta UMA coisa que se vê: um produto, um prato, um lugar, uma função nova com a imagem dela. A foto é do cliente (do projeto ou da Galeria): sem foto dele, pergunte se ele manda uma ou se fica sem; sem foto, o cartão sai na cor da marca. Nunca invente a nota: só a que o cliente dá. A `casca` é a pele do painel: "vidro" fica bem aqui, sobre a foto. Varie a `entrada`. Tamanho de partida (`--tamanho`): em pé 100 a 115; deitado 130 a 150.

**Campos:**

- `casca`: a pele do painel: "claro" (padrão), "cor", "escuro", "vidro" (só sobre imagem ou fundo vivo)
- `entrada`: como entra: "pousar", "virar", "desdobrar", "montar" (padrão "virar")
- `saida`: como sai: "recolher", "cair", "levado" (padrão "recolher")
- `foto`: a foto do cliente: o id de uma mídia do projeto (opcional; sem ela, a cor da marca)
- `selo`: a pílula no alto da foto ("Novo") (opcional)
- `titulo`: o nome do que se mostra
- `texto`: uma linha de apoio (opcional)
- `nota`: a nota com a estrela ("4,9"), só a que o cliente dá (opcional)
- `detalhe`: um detalhe curto ao lado da nota ("Retira em 2h") (opcional)
- `botao`: o botão ("Encomendar") (opcional)
- `apertoEm`: o segundo em que o cursor aperta o botão. O cursor já vem com este cartão e chega no ponto certo: não ponha um cartão `cursor` para isso. É um segundo DO VÍDEO (não contado do cartão): escreva `fala:"palavras ditas"`.
- `feito`: a frase do resultado, que toma o cartão depois do aperto ("Encomenda feita") (opcional)

**Peças:** `selo` (Selo, campo `selo`, cor, fonte e sombra), `titulo` (Título, campo `titulo`, cor, fonte e sombra), `texto` (Apoio, campo `texto`, cor, fonte e sombra), `botao` (Botão, campo `botao`, cor, fundo, fonte e sombra)

**Prévia:** `src/telas/vitrine/previa.jpg`

**No projeto** (todo tempo vem da fala):

```
projeto cartao por --tela vitrine --em 'fala:"..."' --ate 'fim:"..."+1.5' --lado centro --campos '{"casca":"vidro","selo":"Fornada das 7h","titulo":"Pão de fermentação natural","texto":"Feito toda manhã. Encomende até as 18h.","nota":"4,8","detalhe":"Retira em 2h","botao":"Encomendar","apertoEm":"fala:\"...\"","feito":"Encomenda feita"}'
```
