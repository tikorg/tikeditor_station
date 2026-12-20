# Uma tela nova, em código

Abra só quando a fala precisa de algo que **se mexe com ela** e nenhuma tela do catálogo faz: um contador
que sobe, uma linha do tempo que avança, uma barra que enche a cada item. **O pedido manda**: se ele
descreve o desenho, é aquele. É o caso raro.

## Antes de escrever

- Releia o catálogo: quase tudo é uma tela que já existe, com outros campos.
- Um desenho parado resolve? Então é uma peça de imagem por cima do vídeo. É mais simples e o cliente
  edita tudo nela. Nunca para um dado da fala (um número, valores comparados, um estudo, uma decisão): esse é
  um cartão do catálogo, que se mexe na palavra dita.
- Uma tela nova só quando ela faz diferença para quem assiste.

## O contrato da tela

A pasta: `biblioteca/src/telas/<id>/`. O id: letras minúsculas, números e `_`. Nunca o id de uma tela da
biblioteca. Leia antes `biblioteca/src/telas/base.tsx` e uma tela parecida.

`index.tsx`, o desenho:

- Recebe `em`, `ate`, `lado` e os campos dela.
- Desenha tudo dentro de `<Lugar em={em} ate={ate} lado={lado}>`. É o que põe a tela no lugar, faz entrar
  e sair, e deixa o cliente arrastar e mudar o tamanho.
- Toda medida passa por `useEscala()`: assim ela serve nos formatos todos.
- As cores só de `c` e as fontes só de `fonts` (a marca da conta). O logo, só com `LogoDaMarca`.
- Cada coisa que entra com a fala tem o seu `em` (`useItem`).
- Nenhum texto fixo: todo texto é um campo.
- Nada de internet, nada de pacote novo, nada fora dessa pasta.

`tela.json`, como os da biblioteca:

- `nome` (como o cliente lê a tela), `resumo`, `quando`.
- `campos`: cada campo e o que é.
- `textos`: os campos que são um texto que o cliente escreve à mão no editor, na ordem.
- `tempos`: os campos que são um segundo do vídeo (`["fraseEm", "itens[].em"]`).
- `sons`: um som por coisa que acontece, nunca por palavra. Nenhum: `[]`.
- `visuais`: os visuais que a pessoa pode dar ao cartão no editor: `tela`, `claro`, `cor`, `escuro`, `vidro`,
  `papel`, `palavras`. A tela pinta só com `c` e `fonts`, dentro de `<Folha>` ou `<Cartao>`: escreva os sete.
  É um desenho próprio, com cores fixas (uma cena, um mapa, um objeto): `[]`. Sem essa linha o cartão fica
  de fora quando a pessoa troca o visual de todos.
- `exemplo`: `em`, `ate`, `lado` e um valor de cada campo.

## Registrar e usar

1. `projeto tela nova <id> --passo "<o que você está desenhando>"`. A peça de vídeo já precisa ter os
   trechos. A recusa escreve as três linhas que faltam em `biblioteca/src/telas/index.ts`.
2. Não compilou, quebrou ao desenhar ou não desenhou nada: a frase diz o quê e nada mudou. Conserte e rode
   de novo.
3. Deu certo: abra o quadro que ele imprime. O texto cabe? Nada cortado? As cores são as da marca?
4. Use como qualquer tela (`projeto cartao por --tela <id> …`) e olhe o que se mexe:
   `frame --peca <id> --bloco <cartão> --tira`.
5. Mudou o código depois? Rode `projeto tela nova <id>` de novo. Sem isso o cliente continua vendo a tela
   antiga.
6. Escreva no `HISTORICO.md` qual tela você fez e para quê. Uma correção futura da biblioteca não chega
   nela sozinha.
