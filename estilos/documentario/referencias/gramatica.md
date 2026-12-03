# A gramática do Documentário

O pedido manda. Leia antes de dividir a fala. É a estrutura dos vídeos "de autoridade": uma voz
defendendo uma ideia sobre imagens reais, trocadas nas palavras.

## As partes (na ordem da fala)

| parte | o que é | imagem | cor | cartão típico |
| --- | --- | --- | --- | --- |
| gancho | a 1ª frase: a crença, a dúvida ou a novidade de quem assiste ("Você lava o carro com detergente de louça?") | quem fala (a gravação) até a 1ª palavra-chave, depois o assunto | normal | nenhum |
| problema(s) | o que dá errado, ou a crença que a fala desmonta, item por item | o que a frase diz, acontecendo | **preto e branco** (`--filtro pb`) | a `lista` quando a fala conta itens; `conversa`, `numero`, ou nenhum |
| prova | um número, uma pesquisa, uma manchete | uma imagem calma do assunto (o lugar, o objeto, gente de costas), com `--escurece` no cartão | pb ou normal | `numero`, `anel`, `objeto`, `barras`, `manchete`, `citacao`, `conta` |
| virada | a frase em que a fala muda de lado ("Mas…", "A boa notícia…", "Só que…") | o que a fala diz dali em diante, em cor, com `--entra clarao` | normal | a `lista` ganha os checks (`marcarEm`) só se a fala diz que aqueles itens se resolvem |
| fechamento | a marca e o que fazer | o fundo claro da marca (tela `fechamento`) | — | as `linhas` do chamado dito |

Nem toda fala tem todas: use as que ela tem, na ordem dela. Uma fala de notícia ("o que a ciência diz")
pode ser gancho → fato → explicação → o que fazer → fechamento.

## O mapa, frase por frase

Antes de buscar qualquer imagem, escreva para cada frase:

1. **A imagem**: o que a frase MOSTRA, já em inglês, para a busca.
2. **O cartão**, se ela traz algo para a tela: um número dito, uma manchete, os itens que ela conta.
3. **Se é "antes"** (preto e branco).

Uma palavra-chave = uma imagem. Numa enumeração ("agenda, recebe pagamento, emite receita"), uma imagem
para CADA item, trocando na palavra do item: a agenda, a maquininha, a receita. Nunca uma imagem
genérica sob os três.

## Ritmo e imagens

- **Uma imagem por ideia**, trocada na 1ª palavra do que ela mostra. 1,5 a 4 s cada; ~15 imagens para 60 s.
- A troca um pouco antes da palavra lê melhor: `--em 'fala:"erros"-0.1'`.
- Uma colada na outra: a seguinte começa onde a anterior acaba. Nenhum buraco mostrando o fundo.
- **Nenhuma imagem passa de 5 s** sem um cartão em cima.
- **Quem fala** pode abrir o vídeo, no máximo até a 1ª palavra-chave do gancho (2 a 3 s): dá rosto à voz.
  Depois, só imagens. No fim, nunca: o fim é a marca. Com narração, ninguém aparece.
- **Parte nova** (cada item do problema, a virada): a 1ª imagem dela entra com `--entra soco`. Dentro da
  parte, cortes secos.
- **Toda imagem aproxima devagar** (`--aproxima 7`). Parada, só sob um cartão.
- **Imagem sob cartão**: calma (lugar, textura, gente de costas), e o cartão com `--escurece`.
- **Várias coisas numa frase** ("no café da manhã, no almoço, no lanche da tarde"): uma imagem para cada,
  ou um cartão com uma linha para cada. Nunca uma imagem só que junte as três num momento impossível.

## Preto e branco e a virada

- Tudo do problema com `--filtro pb` (o "antes"). A prova pode ficar em pb também.
- A virada é a palavra em que a fala muda de lado (do problema para a saída, do mito para o fato). A 1ª
  imagem dela vem em cor, com `--entra clarao`. A `lista` ganha os checks (`marcarEm`) só quando a fala
  diz que aqueles itens se resolvem ali; se não, ela só sai.
- Sem virada na fala (só informação): nada em pb, nenhum clarão.

## A prova sem inventar

- Número na tela = número dito, num documento que o cliente mandou, ou trazido por uma `pesquisa` (a fonte
  escrita é a que ela trouxe: o estudo e o ano). Sem pesquisa, a fonte escrita é a dita: "Algumas
  pesquisas mostraram…" → `fonte: "segundo pesquisas"`. Nunca nome de revista, universidade ou ano que
  nem a fala nem a pesquisa trouxeram.
- **Manchete** (`manchete`): só de uma matéria que o cliente mandou. Veículo, data e palavras como estão
  nela. Sem a matéria, não há manchete: use `numero` com a fonte dita, ou nenhum cartão.
- **Citação** (`citacao`): as palavras de alguém, com nome e cargo. Nunca a foto da pessoa.
- **Dois a quatro valores** da mesma coisa: `barras`. Uma evolução = `orientacao: "linhas"`; uma
  comparação em % = `"colunas"`, com a `fonte` dita.
- Dinheiro dito ("perde 300 reais", "custa 18"): no cartão, na moeda da fala (R$ quando nada diz outra).
  Uma conta (`conta`) com valores inventados para ilustrar leva `etiqueta: "Exemplo"`; com os valores que
  o cliente deu, vai sem.
- Uma frase que pousa, sem contar: `numero` com `texto` no lugar de `valor` ("R$ 0").

## O texto dos cartões

- Curto: o cartão é lido em 2 s.
- Diz o que a fala diz, com outras palavras ou mais curto. Nunca a frase inteira.
- Sem cara de texto pronto: nada de "Não é X, é Y", travessão, três adjetivos.
- Um cartão por vez no meio da tela. A `lista` pode ficar no alto junto com outro.
- Cada item, cada linha, cada valor entra na palavra em que é dito.

## O fechamento

- Começa na frase que chama para a ação ("Quer saber mais?", "Comenta…", "Clica no link…"), 0,1 s antes
  dela. Sem ela, na última frase. A marca entra sozinha (logo e nome da conta).
- O chamado (tela `fechamento`, campo `linhas`): uma linha por chamado DITO, na palavra em que é dito:
  "Link aqui abaixo" em `fala:"link"`, "ou no link da bio" em `fala:"bio"`. O cliente pediu um chamado no
  pedido: use o dele. Nenhum chamado: sem `linhas`, só a marca.
- A fala da marca antes do chamado ("aqui no ateliê a gente ajusta a roupa no mesmo dia…") fica sobre
  imagens em cor, não no fundo da marca: o fundo da marca é só para os últimos 3 a 8 s.
- Nenhuma imagem de banco depois que o fechamento começa.

## Formatos

Uma peça por formato pedido (`projeto peca copiar <id> --formato feed`). Numa peça deitada a imagem de
banco é cortada de novo para ela (`apoio … --formato youtube`). No feed, `--y` move a janela para o
assunto não sair do quadro. Cartões e fechamento vão para o lugar de cada formato sozinhos; confira a
folha de cada peça.
