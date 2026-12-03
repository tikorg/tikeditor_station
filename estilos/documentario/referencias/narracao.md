# A montagem, parte por parte: tempos, imagens, cartões, fim

O pedido manda. Aqui está cada parte de um vídeo de imagens com o comando de hoje e um exemplo. As
partes e a ordem delas: `referencias/gramatica.md`. Um vídeo inteiro de outro negócio:
`exemplo/projeto.json`.

## O tempo: a palavra dita

- `fala:"erros"`: o segundo em que "erros" é dito (a 1ª vez). `fala:"erro"#2`: a 2ª vez.
- `fala:"link da bio"`: o começo da sequência. `fim:"todo mês"`: o fim dela.
- Ajuste fino: `fala:"erros"-0.1` (a troca um pouco antes da palavra lê melhor).
- Palavra que não foi dita: a ferramenta recusa e diz onde a primeira é dita. Copie a palavra como
  `projeto falas` mostra (acentos iguais; pontuação não importa).

## As imagens, uma colada na outra

Cada imagem é uma mídia posta por cima, do começo dela até a palavra da seguinte:

```
projeto sobre por --midia massa --em 'fala:"fermento"-0.1' --ate 'fala:"primeiro"' --entra soco --aproxima 7
projeto sobre por --midia pao-de-pacote --em 'fala:"primeiro"' --ate 'fala:"horas"' --filtro pb --entra soco
projeto sobre por --midia balcao --em 'fala:"horas"' --ate 'fala:"mas"-0.1' --filtro pb
projeto sobre por --midia forno --em 'fala:"mas"-0.1' --ate 'fala:"quer"-0.1' --entra clarao
```

| você quer | como |
| --- | --- |
| a imagem começar numa palavra e durar até a próxima | `--em` na palavra dela, `--ate` na palavra da seguinte (a última, até o fechamento) |
| quem fala, só no gancho | nenhuma imagem por cima até a 1ª palavra-chave: a gravação aparece |
| o "antes" | `--filtro pb`; escuro e frio: `--filtro noite` |
| a 1ª imagem de uma parte nova (entra mais perto e assenta) | `--entra soco` |
| a cor voltando na virada | `--entra clarao` na 1ª imagem depois da palavra da virada |
| pular o começo de um vídeo de apoio | `--inicio <segundo do arquivo>` |
| a aproximação lenta | `--aproxima 7` (0 = parada, só sob um cartão) |
| no feed 4:5, mostrar o alto ou a base da imagem | corte de novo com `apoio … --formato feed --y 0.3` (0 = o alto, 1 = a base) |
| o crédito que a licença pede | `--credito "…"`, como o `apoio` imprimiu |

O nome de cada mídia é o que você deu no `apoio`. Guarde a palavra da virada: a mesma palavra fecha a
última imagem em preto e branco e abre a primeira em cor.

## Os cartões

Todo cartão tem `--em` e `--ate` (na tela de… até…). Um por vez no meio; a `lista` fica no alto e pode
ficar junto. O que a fala oferece (um produto, um serviço, um preço) aparece como a fala e o pedido o
mostram: não há forma fixa (`GOSTO.md`). Sobre uma imagem, o cartão leva `--escurece`. Os exemplos são de
negócios diferentes, só para mostrar os campos.

A lista, um item por palavra (uma floricultura: "3 cuidados com a orquídea"). `marcarEm`: os checks
entram ali, só quando a fala diz que esses itens se resolvem.

```
projeto cartao por --tela lista --em 'fala:"primeiro"' --ate 'fala:"pronto"-0.2' --lado centro --escurece --campos '{"titulo":"3 cuidados","antecipar":false,"itens":[{"texto":"Água 1 vez por semana","em":"fala:\"primeiro\""},{"texto":"Luz sem sol direto","em":"fala:\"segundo\""},{"texto":"Vaso com furo","em":"fala:\"terceiro\""}]}'
```

Valores em sequência, os que a fala disse; cada barra na proporção da maior (um aplicativo de entregas):

```
projeto cartao por --tela barras --em 'fala:"janeiro"' --ate 'fim:"março"+0.6' --lado centro --escurece --campos '{"titulo":"Pedidos pelo app","itens":[{"texto":"Janeiro","valor":120,"em":"fala:\"cento\""},{"texto":"Março","valor":480,"em":"fala:\"quatrocentos\""}]}'
```

Duas barras que se comparam, em %, com a fonte dita (uma academia):

```
projeto cartao por --tela barras --em 'fala:"oitenta"-0.4' --ate 'fim:"vinte"+1' --lado centro --escurece --campos '{"titulo":"Seguiram treinando","orientacao":"colunas","fonte":"segundo o estudo citado","itens":[{"texto":"Com professor","valor":85,"em":"fala:\"oitenta\"","destaque":true},{"texto":"Sem professor","valor":20,"em":"fala:\"vinte\""}]}'
```

Uma conversa ("outro": o outro lado, à esquerda; "eu": o dono do celular, quase sempre quem fala, à
direita). Uma oficina de bicicleta:

```
projeto cartao por --tela conversa --em 'fala:"mensagem"' --ate 'fala:"buscou"-0.2' --lado centro --campos '{"nome":"Cliente","relogio":"16:02","mensagens":[{"de":"outro","texto":"Vocês trocam a corrente hoje ainda?","em":"fala:\"perguntou\"","hora":"16:02"},{"de":"eu","texto":"Trocamos sim! Traz até as 17h.","em":"fala:\"respondi\"","hora":"16:04"}],"rodape":"lida às 16:03","rodapeEm":"fala:\"leu\""}'
```

Um número que conta e pousa na palavra (a fonte: só a que foi dita). Uma escola de idiomas:

```
projeto cartao por --tela numero --em 'fala:"pesquisas"' --ate 'fala:"então"-0.2' --lado centro --escurece --campos '{"valor":2,"sufixo":"×","valorEm":"fala:\"dobro\"","rotulo":"mais palavras lembradas quando você lê em voz alta","fonte":"segundo pesquisas"}'
```

Uma frase que pousa, sem contar (uma pizzaria):

```
projeto cartao por --tela numero --em 'fala:"entrega"' --ate 'fala:"depois"' --lado centro --escurece --campos '{"texto":"R$ 0","valorEm":"fala:\"nada\"","rotulo":"de entrega no bairro"}'
```

Uma conta com os valores que o cliente deu: sem etiqueta (um pet shop). Valores inventados para
ilustrar: `"etiqueta":"Exemplo"`. `prefixo`: a moeda da fala; sem ele, uma contagem.

```
projeto cartao por --tela conta --em 'fala:"quatro"' --ate 'fala:"terceiro"-0.2' --lado centro --escurece --campos '{"linhas":[{"texto":"4 banhos no mês","em":"fala:\"quatro\""},{"texto":"× R$ 60","em":"fala:\"sessenta\""}],"resultado":240,"resultadoEm":"fala:\"duzentos\"","prefixo":"R$","unidade":"por mês"}'
```

Manchete: só de uma matéria que o cliente mandou (veículo, data e palavras como estão nela):

```
projeto cartao por --tela manchete --em 'fala:"notícia"' --ate 'fim:"cresceram"+1.5' --lado centro --escurece --campos '{"veiculo":"Diário da Cidade","data":"12 mar. 2025","chapeu":"Economia","antes":"Pedidos de entrega","marcado":"crescem 40%","depois":"no país","marcadoEm":"fala:\"cresceram\""}'
```

Citação: as palavras de alguém, nunca a foto:

```
projeto cartao por --tela citacao --em 'fala:"disse"' --ate 'fim:"conserto"+1.5' --lado centro --escurece --campos '{"texto":"A manutenção","marcado":"custa menos","depois":"que o conserto","marcadoEm":"fala:\"custa\"","nome":"Nome Sobrenome","cargo":"Cargo","fonte":"Evento, 2024"}'
```

Texto de cartão: curto (o cartão é lido em 2 s), em português, sem cara de texto pronto (nada de "Não é
X, é Y", travessão, três adjetivos). O cartão diz o que a fala diz, com outras palavras ou mais curto.

## A virada e o fechamento

- A virada ("Mas o pão de fermentação natural…"): a 1ª imagem depois de `fala:"mas"-0.1` vem sem filtro
  e com `--entra clarao`. Sem virada na fala: nenhum filtro pb, nenhum clarão.
- O fechamento começa 0,1 s antes da frase que chama ("Quer saber mais?") e vai até o fim:

```
projeto cartao por --tela fechamento --em 'fala:"quer"-0.1' --ate fim --campos '{"linhas":[{"texto":"Link aqui abaixo","em":"fala:\"link\""},{"texto":"ou no link da bio","em":"fala:\"bio\"","botao":true}]}'
```

- Sem chamado na fala e sem pedido: sem `linhas`, só a marca.

## A legenda (só se o pedido pediu)

```
projeto cartao legenda --campos '{"quebra":"pontuacao","porVez":4,"destaques":["fermento","massa","horas","forno","casca"]}' --trocas '{"três":"3","glan":"Glam"}'
```

- `destaques`: palavras (minúsculas, como faladas) na cor da marca; 2 a 4 por frase, nunca a frase inteira.
- `--trocas`: a palavra como foi dita → como a legenda escreve. A chave é uma palavra ou várias palavras
  seguidas, como a transcrição as escreveu. Números em algarismos; o nome da conta como está na marca.
  A fala não muda; só a legenda.
- Um nome de duas palavras: uma chave só (`"estúdio glan":"Studio Glam"`). Um número dito em várias
  palavras também (`"quarenta e oito horas":"48 horas"`): as palavras viram uma só na legenda, do começo
  da primeira ao fim da última.
- Sobre o fechamento claro, um segundo cartão de legenda com `tom: "escuro"`.

## A ordem de montar

1. A peça e a fala: a gravação (`projeto trecho por --midia <id>`) ou a narração (`referencias/clone.md`).
2. `projeto falas`, e o mapa frase por frase (`referencias/gramatica.md`).
3. As imagens: buscar, pegar, cortar (`referencias/banco.md`), e pôr coladas.
4. A música (`banco buscar "<clima>" --tipo musica`, olhe a onda): `projeto musica por --midia <id> --abaixo 12`.
5. Os cartões, a virada, o fechamento.
6. `projeto conferir` e a folha (`frame --peca <id> --folha`); `frame --peca <id> --segundos …` com um
   segundo dentro de cada cartão, da virada e do fechamento.
7. Confira com o `GOSTO.md`: cartão inteiro, rosto de banco nunca no "eu", nome da marca certo, chamado
   escrito na palavra.
8. No HISTORICO.md, as fontes de cada imagem (os `.licenca.json`). Imagem com crédito obrigatório: diga
   na resposta que o crédito está na tela.
