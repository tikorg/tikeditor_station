# Números na tela

O pedido manda. O que vale sem ele:

- **Todo número, preço ou nome numa peça vem da fala ou de um documento do cliente.** Esse leva
  `doCliente: true` na peça. Escreva como ele disse. Nunca arredonde para cima.
- **Um número que NÃO é do cliente é ilustrativo.** Enquanto ele aparece, o vídeo mostra o aviso
  "valores ilustrativos": a tela `perfil` com o campo `nota`, no canto de baixo, só durante as cenas que
  têm esse número. O `projeto conferir` avisa quando falta.
- Prefira não inventar: troque o número por uma coisa que a fala diz (um objeto, uma palavra).
- Dinheiro: o símbolo é campo da peça (`simbolo: "R$"`), nunca suposto. Em reais quando nada diz outra
  moeda. Nunca dólar.
- Um número por cena. Grande. Ele entra na palavra em que é dito.

## O que conta como número inventado

- Conta: um `numero` com `valor` número (83), uma linha de `painel` ou um item de `contadores` com valor
  número, as `barras` (sempre), e qualquer texto com dinheiro ou porcentagem ("R$ 350", "30%") no
  `celular`, na `mensagem`, no `cartao`, no `chip`, no `texto`, na `receita`.
- Não conta: um rótulo ("ETAPA 01", "1º"), uma contagem dita ("3 passos"), uma hora ("14:02"), um mês.

## Como escrever o número ilustrativo

- Plausível e redondo: "o rodízio é R$ 89" numa conversa inventada.
- **Nunca uma estatística que pareça pesquisa** ("83% dos clientes…"). Estatística na tela só se o cliente
  disse ou mandou a fonte, ou se uma `pesquisa` a trouxe (então marque `doCliente: true`: o número é real).
- **O valor é sempre escrito.** Cada linha do `painel` e cada item dos `contadores` diz o seu `valor`: um
  número que rola até pousar, ou um texto ("R$ 18", "pronto", "3 dias").
- **Um "?"** só quando a fala diz que aquele valor não se sabe: `valor: "?"` (ele espera pulsando).
- O aviso sem @ dado: a tela `perfil` com `texto` = o nome da conta, `rede: "site"` e a `nota`
  (`monograma: true` só quando a conta não tem logo).

## Pôr e tirar o aviso

- O aviso é um cartão: a tela `perfil` com `nota: "valores ilustrativos"`, do começo da primeira cena com
  número inventado até o fim da última.
- O vídeo fala de um número inventado que a tela mostra de outro jeito (um objeto, uma barra sem valor)?
  Ponha o aviso assim mesmo: o `projeto conferir` não vai lembrar.
- TODOS os números da tela são do cliente: marque `doCliente: true` peça a peça e não ponha o aviso.
- Número falado vira algarismo na legenda, quando há legenda: `--trocas '{"sete":"7"}'`.
