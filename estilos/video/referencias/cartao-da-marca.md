# O cartão da marca

Abra quando o `CONTEXTO.md` diz "Cartões da marca": a conta tem o estilo do produto dela. Os cartões do
vídeo saem com a cara do produto. A ficha da conta já troca a pele (a cor, a linha, a sombra, o canto). O
cartão da marca troca também o desenho de dentro: o jeito que o produto arruma as coisas e as peças que só
ele tem.

**O pedido manda.** Se o cliente pediu outro visual neste vídeo, os cartões da marca ficam de fora, e os
cartões da biblioteca levam `"identidade": "livre"`.

Exemplo, num produto de investimento com um app azul:
- O nosso cartão `escolha` mostra as opções em linhas com uma bolinha de seleção. Na versão da marca, as
  opções viram os blocos de "Ações rápidas" do app, e o bloco escolhido fica cheio de azul.
- O selo vira a pílula cheia do site, e o botão ganha o canto e a sombra do botão do site.
- A confirmação de compra do app (o ícone da moeda, as linhas "Operação / Ativo / Valor", os botões
  "Cancelar" e "Confirmar") vira um cartão novo: uma peça do próprio produto.

## Antes: olhe o produto

- Rode `projeto estilo` e leia a ficha.
- Abra as imagens do produto, a do computador e a do celular, e leia as medidas que o `pesquisa site`
  imprimiu: os cartões, os botões, os títulos e as cores. A pasta do pedido ainda não tem essas imagens? Rode
  `pesquisa site <o site da marca>` antes (o `CONTEXTO.md` diz qual). A ficha pode ter vindo pronta do
  painel, sem nenhuma imagem: sem olhar o produto, o cartão sai só com as cores.
- Abra também os prints, os posts ou as telas que o cliente mandou: valem mais que o site.
- Anote o que é do produto. Por exemplo: como ele arruma uma lista, como marca o que está escolhido, a
  forma do botão, a pílula, os passos, o campo de digitar, o ícone num círculo, o verde de "feito".

## Os dois jeitos

### A versão da marca de um cartão nosso

Use este jeito para cada cartão com casca que o vídeo usa: andamento, avisos, controle, escolha, ficha, fila,
grade, medidor, oferta, orbita, pilha, tarefa e vitrine. E sempre para os quatro cartões de texto (a seção de
baixo). As outras telas da biblioteca não têm versão da marca: para uma peça do produto no lugar de uma delas, use
o jeito de baixo.

1. Copie a pasta do cartão. O id novo é um nome curto da marca mais o tipo:
   `cp -r biblioteca/src/telas/escolha biblioteca/src/telas/wedofi_escolha`
2. No `tela.json`:
   - troque `"id"`;
   - troque `"nome"` (ex.: "Opções · Wedofi") e `"resumo"`;
   - ponha `"marca": true` e `"veste": "escolha"`.
   - Os `campos`, `tipos`, `exemplo`, `sons`, `tempos` e `pedacos` ficam iguais: o cartão recebe os mesmos
     campos do nosso.
3. No `index.tsx`, troque os imports da biblioteca por dois:
   - o que liga o cartão ao vídeo, do kit:
     `import { Caixa, Moldura, Pedaco, useMovimento, usePeca, c, fonts, F, spr, type CascaPedida, type TelaBase } from "../kit_do_cartao";`
     (`biblioteca/src/telas/kit_do_cartao.ts`; o campo `casca` é `CascaPedida`, como no nosso cartão);
   - o que só desenha (curvas, molas, rampas, cores), do `desenho` da pasta do cartão:
     `import { ramp, ease, bump, SPRINGS, fadeIn, mix, alpha } from "./desenho";`
     (`biblioteca/src/telas/desenho_do_cartao.ts`; a estação põe a cópia `desenho.ts` na pasta quando você
     registra, e ela fica congelada com o cartão).
   "react" e "remotion" também podem. O cartão fica guardado na marca e é desenhado de novo nos próximos
   vídeos: o kit nunca muda, e o desenho vai junto com ele. Um cartão da marca que importa outra coisa é
   recusado.
4. Troque o nome do componente (`export const WedofiEscolha`) e troque o DESENHO.
   - Ficam como estão: `Moldura`, `useMovimento`, `Caixa`, `usePeca`, os `<Pedaco id="…">` e o tempo de
     cada coisa (`escolhaEm`, `apertoEm`…).
   - Muda o arranjo e as peças: linhas viram blocos, a barra de progresso vira os passos em pílula, o selo
     vira a pílula cheia, um par de botões no lugar de um.

### Os cartões de texto

Todo vídeo usa a ideia-chave (`destaque`), a `lista`, o `numero` e o `fechamento`. A marca tem a versão dela dos
quatro, feita no passo dos cartões, mesmo que o vídeo de agora não use: os próximos vão usar. Sem ela sai o nosso,
com a nossa caixa e a nossa letra.

1. Como no jeito de cima: a pasta copiada (`wedofi_destaque`), `"marca": true`, `"veste": "destaque"`, e os
   `campos`, `tipos`, `exemplo`, `sons`, `tempos`, `pedacos` (e `ditas`, quando tem) iguais aos do nosso.
2. Os imports: o kit e o `./desenho`, como no jeito de cima. O cartão vai dentro da `Moldura`, com o movimento do
   `useMovimento(em, ate)`; o `fechamento` cheio desenha a tela inteira dentro da `TelaCheia` (ela tem a caixa que o
   editor mede: com um `AbsoluteFill` solto o cliente não escolhe o cartão no quadro). A pílula de uma linha (a
   ideia-chave com a marca na frente, sem rótulo nem apoio) vai na `Moldura` com `abraca`: a caixa que o cliente vê
   e arrasta no editor é a da pílula, não a coluna inteira.
3. O desenho é o do produto, como o site escreve: o peso dos títulos e do texto (`useIdentidade()?.titulo?.peso`,
   `texto.peso`), caixa alta só se o site usa, o jeito que ele destaca uma palavra (uma pílula, a cor, um sublinhado),
   o cartão dele (`Caixa` com a casca "conta") ou o texto solto no chão. Nunca a nossa caixa escura, o nosso
   contorno nas letras nem a nossa letra grossa.
   Texto solto no chão: a letra pelo tom do chão em que o cartão entra, `useTomDoChao(em)` ("claro" = letra escura,
   "escuro" = letra clara; um `tom` dito no cartão vence): letra branca num chão claro some.
4. O que cada um faz continua igual:
   - a ideia-chave: com `palavras`, cada palavra entra no segundo em que é dita (`palavrasEm`; sem ele, de
     `fraseEm` até `fraseFimEm`); o trecho entre *asteriscos* é o que a marca destaca; `tom: "claro"` põe a frase no
     cartão da marca (sobre uma pessoa, a frase solta pode sumir);
   - a lista: cada item entra no `em` dele; com `marcarEm`, cada um ganha o check;
   - o número: conta até o `valor` e pousa no `valorEm`;
   - o fechamento: o chão da marca (`useIdentidade()?.chao`), o logo INTEIRO (`LogoInteiro`, nunca o disco: um logo
     que é uma palavra some num disco; `branco` num chão escuro em que ele some), as `linhas` no segundo delas e o
     `botao` da ficha (a cor, a letra e o canto de `useIdentidade()?.botao`), tocado no `toqueEm`. Sem logo na conta o
     `LogoInteiro` não desenha nada: ponha no `semLogo` só o nome da marca (`<NomeDaMarca corpo={…} />`), nunca a
     inicial num disco.
5. Os `<Pedaco id="…">` do nosso ficam com os mesmos ids (o cliente edita cada peça no editor).

### Uma peça do produto vira um cartão

Use este jeito quando o site ou os prints mostram uma peça que só aquele produto tem e que conta a fala
melhor que um cartão nosso. Por exemplo: o campo de mensagem do app, uma confirmação de compra, um cartão
de saldo.

1. Copie, dos 13 cartões com casca, o mais parecido na estrutura, ou escreva do zero com o kit e o
   `./desenho`. As outras telas da biblioteca usam peças que o kit não tem, e o registro recusa a cópia delas.
   O id novo é a marca mais a peça: `wedofi_confirmacao`.
   - Uma conversa do produto (o chat dentro do app, o campo de mensagem com a resposta embaixo) é escrita
     assim, com o desenho do app. Nunca a nossa `conversa`: ela é o WhatsApp.
2. No `tela.json`, ponha `"marca": true`, sem `"veste"`. Os `campos` são os dessa peça. Todo texto é um
   campo, e o `exemplo` traz os textos de verdade, lidos do print.
3. `"quando"` diz em que fala a peça entra, numa frase.
4. Os imports, como no jeito de cima: o kit e o `./desenho`.

## As telas do app

Toda tela do app que o vídeo mostra é um cartão da marca: o chat, a confirmação, o comprovante, o saldo. As telas da
biblioteca que desenham um app (`tela_sistema`, `tomada`, `conversa`, `busca`, `mensagem` e `lamina`) têm a letra e o
fundo delas, não os da marca: numa marca com cartões, a estação recusa essas telas.

## As cores, a letra e o canto

- As cores vêm da ficha, nunca de um número copiado à mão: `useCoresDaCasca(useCasca(casca))` dá `fundo`,
  `texto`, `suave`, `linha`, `botao` e `noBotao`. A cor de ação é `c.accent`.
- O canto vem de `cantoDa(useIdentidade(), <o seu canto>)`, e o peso do título de
  `useIdentidade()?.titulo?.peso`.
- Assim, se o cliente mudar a ficha, o cartão muda junto. E `"identidade": "livre"` continua soltando o cartão.
- O que é só daquele produto fica no código do cartão, tirado das medidas: o degradê do campo, o verde de
  "feito", a sombra azul do botão. Nunca invente uma cor.
- As fontes vêm só de `fonts`: quando a marca tem fonte (`conta/marca.json`, `fonte`), `fonts.display` e
  `fonts.text` já são ela. Nunca escreva uma família à mão. A marca não tem fonte e o site mostra outra? Diga ao
  cliente na resposta qual é, para ele pôr na marca.
- A logo vem só de `LogoDaMarca` (num disco) ou de `LogoInteiro` (o logo inteiro, para um logo que é uma palavra e
  no fechamento). Sem logo na conta, o fechamento mostra só o nome (`NomeDaMarca`, no `semLogo`): nunca invente uma
  logo. E peça o logo na resposta: a marca ainda não tem logo, e ele pode pôr o arquivo em Configurações › Marca
  para os próximos vídeos.

## O cursor

O cursor aperta no botão pelo nome, nunca por um número chutado: o botão muda de lugar com o tamanho do texto.
Ponha `data-alvo="confirmar"` no botão e `{ em: apertoEm, alvo: "confirmar" }` no toque do `CursorDoCartao`.
Na prova da Wedofi, um toque em `x: 70` caiu do lado do botão "Confirmar Pix".

## Registrar, olhar e usar

1. Escreva as três linhas do cartão em `biblioteca/src/telas/index.ts`. A recusa do passo 2 escreve essas
   linhas se faltarem.
2. Rode `projeto tela nova <id> --passo "Desenhando os cartões da marca"`.
3. Abra o quadro que ele imprime e, ao lado, o print do site. Pergunte:
   - Parece uma peça do mesmo produto?
   - O texto cabe?
   - Nada saiu cortado?
   - A letra é a da marca?
   Se algo estiver errado, conserte e rode o passo 2 de novo.
4. Use como qualquer cartão: `projeto cartao por --tela <id> …`. Na versão da marca, os campos são os mesmos
   do nosso cartão.
5. Olhe o movimento: `frame --peca <peça> --bloco <cartão> --tira`.

Regras:
- Cada tipo tem uma versão da marca só. Neste vídeo, a versão da marca entra no lugar do nosso cartão daquele
  tipo.
- Faça só os cartões que o vídeo usa.
- Escreva no `HISTORICO.md` quais cartões da marca você fez e de qual print ou medida tirou cada coisa.
