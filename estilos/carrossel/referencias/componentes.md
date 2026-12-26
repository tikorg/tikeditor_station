# Carrossel: o visual de cada slide

Abra para escolher como mostrar cada ideia. O pedido manda: se ele pede outra forma, siga a dele.

| Precisa de | Como montar |
| --- | --- |
| Uma lista de itens com ícone | `projeto bloco lista` |
| Uma conversa | `projeto bloco conversa` |
| Uma comparação (antes × agora, isto × aquilo) | `projeto bloco comparacao` |
| Passos numerados | `projeto bloco passos` |
| Três números grandes | `projeto bloco numeros` |
| Etiquetas | `projeto bloco chips` |
| Uma tabela (planos, preços) | `projeto bloco tabela` |
| Cartões espalhados (pessoas, itens, recados soltos) | 3 a 5 cartões pequenos (`--forma retangulo` com `--raio` e `--sombra "0,18,40,-24,#17131f4d"`, a sombra curta só embaixo; o texto por cima), cada um com os elementos no mesmo grupo (`--id cartao1-fundo`, `--id cartao1-texto`) e girado inteiro de uma vez: `projeto mudar cartao1 rotacao=-4`; sem um cobrir o texto do outro |
| O rótulo do slide com ícone | `projeto bloco chips` com um item só e `"caixaAlta":true` (`--dados '{"itens":[{"texto":"Sob medida","icone":"sparkles"}],"caixaAlta":true}' --y 7`): a pílula cheia na cor de destaque abraça o ícone e o texto branco em caixa alta (`"cheia":false` = a pílula clara) |
| Um cartão de fatos (um preço, os ingredientes, o artigo de uma lei) | `projeto bloco lista`: o cartão branco com a sombra curta, o ícone de cada linha num ladrilho, um fio entre as linhas e o `"valor"` à direita (`{"titulo":"Dura até","valor":"3 dias","icone":"clock"}`); a 1ª linha com `"texto"` embaixo do título serve de cabeçalho. À mão (uma `--forma retangulo` e textos soltos) o cartão sai sem fio nem ladrilho e com sobra no pé |
| A foto do cliente (o produto, o lugar, a página de um documento) | `projeto elemento por --midia <imagem>` num bloco próprio, com `--raio` |
| A marca no rodapé | `projeto bloco marca --alinhamento direita` (a logo, ou o disco com as iniciais, e o nome) |
| Fechamento com a marca | `projeto bloco marca --dados '{"empilhado":true}' --tamanho 54` (a logo grande e o nome embaixo, centrados); a chamada só quando o pedido pede |

Cada bloco leva `--peca <id> --slide <id> --dados '<json>'` e responde com a caixa medida de cada linha.
- **Encha o slide que informa** (o de uma ideia só não leva bloco: `SKILL.md`): `--altura <% do slide>` faz o bloco ocupar essa altura: a letra e as linhas crescem
  juntas (até 1,3×, e só até onde cada linha continua numa linha) e o que ainda sobra vai para o vão
  entre as linhas. Mais simples: `--ate 88` leva o bloco até esse y (o rodapé começa em 90), com o título
  de 2 ou de 3 linhas. Um bloco baixo por natureza (três números, etiquetas) NÃO enche meio slide: o
  cartão de um número para em 1,3× a altura dele e o bloco responde quanto sobrou; não peça `--altura`
  nele, ponha outra coisa embaixo (uma frase, etiquetas, a foto).
- Uma conversa parece uma conversa de verdade: o bloco já desenha o chão, a barra com as iniciais de quem
  atende e "online" (`"subtitulo"` troca; `"avatar": "marca"` põe o logo da conta), balões dos dois lados
  rentes ao texto, a hora no canto. **Quem fala de que lado**: a barra de cima é a marca (`"titulo"`);
  quem escreve para ela é `"de":"pessoa"` (balão à direita, verde) e a resposta da marca é
  `"de":"marca"` (balão à esquerda, branco). A pergunta do cliente nunca sai do lado da marca.
- Na comparação, o lado ruim sai apagado com o ícone `x` vermelho e o bom com o ícone `check` verde e a
  cor da marca em volta (`"destaque": true` na coluna boa), uma linha por item. O bloco desenha os dois
  como ÍCONE. À mão é igual: `--icone check`, `--icone x`, ou `"icone":"check"` no item; nunca a letra
  "✓" ou "✗" dentro de um texto (nenhuma fonte da casa tem: o slide sai em PNG, mas o SVG dele falha).
- Nos passos, uma nota curta (`"texto"` de até 24 letras: "fresco", "dura 3 meses") vai à direita do
  passo; uma frase vai embaixo dele.
- Os números saem cada um no seu cartão, todos do mesmo tamanho (o do mais comprido, que encolhe até
  caber), o rótulo logo abaixo.
- Uma etiqueta leva ícone: `{"texto":"Integral","icone":"check"}`. O chão dela é a cor de destaque bem
  clara (`--fundo` troca): aparece num slide branco.

Os ícones são os da biblioteca (`--icone <nome>`); um nome que não existe é recusado com os que existem.
