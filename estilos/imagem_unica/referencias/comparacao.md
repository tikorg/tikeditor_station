# Imagem: uma comparação (planos, pacotes, opções, antes e depois)

Abra quando o pedido compara coisas lado a lado: planos e preços, pacotes, duas ou três
opções, antes e depois. O pedido manda: se ele pede outra forma, siga a dele. Pronta na ferramenta:
`projeto bloco tabela` (várias linhas por opção) e `projeto bloco comparacao` (isto × aquilo). O
`exemplo/projeto.json` traz uma tabela de planos nos três tamanhos.

- **Uma coluna por opção, lado a lado.** Três cabem no feed, no stories e no quadrado. Quatro ou mais
  viram linhas, uma por opção.
- **As mesmas linhas na mesma altura em todas as colunas** (o bloco `tabela` já faz):
  quem lê compara na horizontal, linha por linha.
- **Só o preço de cada opção, sem mais nada a dizer?** A coluna vai sem `itens`; nunca invente uma linha ("Tipo",
  "Pagamento"). Melhor ainda que a tabela: os preços um embaixo do outro, enormes (o nome em 44 px, o preço de 150 a
  200), o que o pedido destaca maior que os outros.
- **Uma informação por célula, curta**: o rótulo pequeno em cima ("Matrícula"), o valor grande
  embaixo ("R$ 99"). No bloco `tabela`, cada item é `{"rotulo":"Matrícula","valor":"R$ 99"}`; um sim ou
  não leva `"tom":"sim"` ou `"tom":"nao"`; um nível, `"nivel":2` (de 3); "Grátis", `"tom":"gratis"`. Nunca uma frase que compara ("reduzida em relação ao plano de R$ 699"): mostre o
  valor dela. Um nível vira barras e uma palavra (Padrão, Alta, Máxima); sim ou não vira o ícone de
  certo ou de errado e a palavra (o bloco desenha com `"tom":"sim"` e `"tom":"nao"`; à mão, `--icone
  check` e `--icone x`: nunca a letra "✓" ou "✗" no texto, que a fonte não tem e derruba o SVG); um
  número fica número.
- **O que todas as opções têm sai das colunas** e vai uma vez só, embaixo ("Em todos os planos"), num
  cartão só: `projeto bloco lista --abaixo-de <o cartão da tabela> --folga 2 --tamanho 30 --dados
  '{"itens":[{"titulo":"Avaliação física a cada 3 meses","icone":"check"},{"titulo":"Treino montado no
  app","icone":"check"}]}'` (um rótulo pequeno por cima diz "Em todos os planos"). Etiquetas soltas ali
  parecem outra informação, não parte da tabela.
  Repetir a mesma linha em todas as colunas ocupa espaço sem ajudar a escolher.
- **Cores com sentido**: sim e "Grátis" em verde, não em vermelho, nunca na cor da marca. A cor da marca
  vai em volta da opção que o pedido destaca (sem destaque no pedido, a mais completa). Um selo nela só
  diz o que é verdade.
- **Preço**: o número grande, o "R$" e os centavos pequenos ao lado (o bloco faz com `"preco":"R$ 129,90"`
  e `"periodo":"por mês"`). O que muda o preço (plano anual, pagamento à vista) numa caixa logo abaixo,
  com o total: `"nota":{"rotulo":"No plano anual","valor":"R$ 108,90/mês","texto":"R$ 1.306,80 por ano"}`.
- **Confira as contas do pedido** (o desconto, o total do ano). Um número que não bate com a conta: use o
  que a conta dá e diga na resposta qual mudou e por quê. Nunca tire um número da imagem calado.
- **Junto e cheio**: as linhas de uma coluna ficam juntas, e o visual enche o espaço até o rodapé
  (`--altura <% do slide>` no bloco, ou `--ate <y>`: até esse y; números maiores). Espaço que sobra nunca vira faixa vazia nem itens espalhados:
  a revisão dos quadros mede os dois.
