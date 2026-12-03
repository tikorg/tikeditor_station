# O catálogo do vídeo de vendas: o que pôr na tela, em que momento, com que texto

Abra ao pôr os cartões e as lâminas. O pedido do cliente vale mais que tudo aqui. Os campos de cada tela
estão no catálogo da biblioteca (`/work/biblioteca/src/telas/CATALOGO.md`). Esta página diz qual tela faz
cada papel num vídeo de vendas, os limites que deram certo e um exemplo de cada.

Todo tempo vem da fala:

| Você escreve | Dá | Exemplo |
| --- | --- | --- |
| `fala:"palavras"` | o segundo em que elas começam (a 1ª vez) | `fala:"três erros"` |
| `fala:"palavras"#2` | a 2ª vez que são ditas | `fala:"no whatsapp"#2` |
| `fim:"palavras"` | o segundo em que elas terminam | `fim:"todo mês"+0.5` |
| mais palavras seguidas | a vez certa, quando a palavra se repete depois de outro assunto | `fala:"você recebe acesso"` |

Use 2 a 4 palavras seguidas, copiadas da fala impressa (`projeto falas`), com acento e tudo. Vírgula e
ponto não contam. Palavra que se repete muito ("cliente", "você") sozinha erra o lugar: junte com a
vizinha. Se as palavras não são ditas, a ferramenta diz onde a primeira é dita.

Três regras que evitam quase todo erro:

1. **Emende pelo começo do próximo**: o `--ate` de um cartão é `fala:"<o começo do próximo>"-0.15`. Nunca
   `fim:"…"+0.5` quando o próximo começa logo depois: os dois ficam juntos na tela.
2. **O 1º cartão de um capítulo** entra depois da pílula do capítulo: `fala:"<começo do capítulo>"+1.7`
   ou depois. A pílula vem antes, nunca junto.
3. **Respiro**: deixe a pessoa sozinha alguns segundos entre um assunto e outro. No máximo 85% do tempo
   com algo na tela. Nada mede isso por você: some os tempos no `projeto ver`.

Os exemplos abaixo são de negócios diferentes (uma advogada, uma barbearia, um curso, uma confeitaria, um
app). O texto de cada cartão sai sempre da fala do cliente do pedido.

## Sobre a pessoa (um de cada vez)

**A frase-chave** (tela `destaque` com `palavras: true`). A ideia em poucas palavras, não legenda.

- Até 54 letras.
- Um destaque entre asteriscos, de 1 a 3 palavras e até 22 letras: ele não quebra linha.
- As palavras entram quando a pessoa as diz: a ferramenta acha o segundo de cada uma na fala sozinha
  (a 1ª entra com o cartão, as que não são ditas logo depois da anterior, a frase inteira em até 2 s).
  Não escreva `fraseFimEm` nem `palavrasEm`. Com `--lado centro` a frase fica centrada no cartão.
- Fica de 1,6 a 9 s.
- Nos momentos que vendem: o gancho, a dor, a virada, o que a pessoa recebe.

```
projeto cartao por --tela destaque --em 'fala:"se você mora"' --ate 'fim:"seu contrato"+0.4' --lado centro --campos '{"frase":"A lei nova *mexe no seu aluguel*","palavras":true,"fraseEm":"fala:\"se você mora\""}'
```

**O número** (tela `numero`). Um número que conta e pousa quando é dito, com a fonte embaixo.

- Fica 2,5 s ou mais.
- A fonte é obrigatória, escrita inteira ("Fonte: caixa da barbearia"). Sem fonte, use uma frase-chave.
- `valorEm` sempre: é a palavra em que o número é dito.

```
projeto cartao por --tela numero --em 'fala:"só em outubro"' --ate 'fim:"trezentas garrafas"+2' --lado centro --campos '{"valor":300,"prefixo":"+","valorEm":"fala:\"trezentas garrafas\"","rotulo":"garrafas vendidas em outubro","fonte":"Fonte: caixa da barbearia","fonteEmbaixo":true}'
```

**Os passos** (tela `lista` com `umPorVez: true`). Uma lista que ele diz em voz alta ("primeiro… segundo…
terceiro…"). UM cartão que troca de item na palavra.

- `marca`: "erro" (x vermelho, para problemas), "certo" (check verde), "numero".
- 2 a 5 itens. Cada um fica 1,2 s ou mais. Até 38 letras por item.

```
projeto cartao por --tela lista --em 'fala:"primeiro fotografar contra"' --ate 'fim:"lente suja"+0.5' --campos '{"umPorVez":true,"marca":"erro","titulo":"3 erros na foto do celular","itens":[{"texto":"Fotografar contra a luz","em":"fala:\"primeiro fotografar contra\""},{"texto":"Usar o zoom em vez de chegar perto","em":"fala:\"segundo usar o zoom\""},{"texto":"Esquecer a lente suja","em":"fala:\"terceiro esquecer a\""}]}'
```

**As pílulas** (tela `chips`). Um título e etiquetas curtas, cada uma na palavra.

- 2 a 6 etiquetas. Até 22 letras cada.

```
projeto cartao por --tela chips --em 'fala:"o bolo novo"+1.7' --ate 'fala:"cada fatia"-0.15' --campos '{"titulo":"Bolo de pistache","itens":[{"texto":"Massa de baunilha","em":"fala:\"massa de baunilha\""},{"texto":"Recheio de pistache","em":"fala:\"recheio de pistache\""},{"texto":"Serve 20 pessoas","em":"fala:\"serve vinte pessoas\""}]}'
```

**O selo** (tela `selo`). Uma condição ou garantia QUE O CLIENTE DEU. Nunca uma que você supôs.

- Até 34 letras.
- `icone`: "check", "relogio", "calendar", "pacote", "dinheiro", "presente".

```
projeto cartao por --tela selo --em 'fala:"cancela quando quiser"' --ate 'fim:"quando quiser"+1' --lado centro --campos '{"texto":"Cancele quando quiser","icone":"check"}'
```

## Lâminas (tela `lamina`: tela inteira, corte seco, a voz continua)

- De 3 a 8 s cada; 15 s é o teto, raro. A pessoa não some por mais de 8 s seguidos: uma lista longa na
  fala continua numa `lista` com `umPorVez` sobre a pessoa depois que a lâmina sai.
- O preço dito não entra como item da oferta: ele ganha um `numero` com `"prefixo":"R$ "` na palavra em
  que é dito, depois da lâmina (`SKILL.md`, "Os limites de cada cartão").
- Somadas, no máximo 35% do vídeo.
- Sempre com `--sai corte`.
- Nada mais na tela enquanto a lâmina está.

**A prova** (`tipo: "prova"`). Um fato com fonte. O `numero` é opcional: conta e pousa quando é dito. O
`detalhe` é opcional.

```
projeto cartao por --tela lamina --em 'fala:"no ano passado"' --ate 'fim:"menos de um minuto"+0.6' --sai corte --campos '{"tipo":"prova","titulo":"Nota fiscal em menos de 1 minuto","numero":48,"sufixo":" s","numeroEm":"fala:\"quarenta e oito\"","detalhe":"o tempo médio para emitir uma nota no app","fonte":"Fonte: dados do app em 2025"}'
```

**A oferta** (`tipo: "oferta"`). O que a pessoa recebe. Um item por coisa DITA, cada um na palavra.

- 2 a 4 itens, até 40 letras cada (o que a tela aceita). Título até 28 letras.

```
projeto cartao por --tela lamina --em 'fala:"no curso você"' --ate 'fala:"as inscrições"-0.1' --sai corte --campos '{"tipo":"oferta","titulo":"O que você recebe","itens":[{"texto":"12 aulas gravadas","em":"fala:\"doze aulas\""},{"texto":"Acesso por 1 ano","em":"fala:\"acesso por um\""},{"texto":"Correção de 3 fotos suas","em":"fala:\"três fotos suas\""}]}'
```

**O método** (`tipo: "metodo"`). Como funciona: 2 a 4 etapas numeradas, ligadas por uma linha.

```
projeto cartao por --tela lamina --em 'fala:"funciona assim"' --ate 'fim:"trinta minutos"+1' --sai corte --campos '{"tipo":"metodo","titulo":"Como funciona","itens":[{"texto":"Você manda o contrato","em":"fala:\"você me manda\""},{"texto":"Eu leio e marco os riscos","em":"fala:\"eu leio e\""},{"texto":"Conversa de 30 min","em":"fala:\"depois a gente\""}]}'
```

## Capítulos e chamada

**Os capítulos** (tela `capitulos`): UM cartão, do começo ao fim do vídeo. Só quando o vídeo é longo e tem
partes claras.

```
projeto cartao por --tela capitulos --em inicio --ate fim --lado centro --campos '{"itens":[{"titulo":"A cerveja da casa","em":0},{"titulo":"Como ela é feita","em":"fala:\"ela é feita\""},{"titulo":"O que vem na caixa","em":"fala:\"na caixa vem\""}]}'
```

- O 1º capítulo é o tema do vídeo. Ele começa junto com o cartão (`"em": 0`) e não ganha pílula.
- A pílula de cada capítulo seguinte fica 1,7 s.
- Um capítulo que abre com uma lâmina (ela entra junto com o capítulo, ou enquanto a pílula dele ficaria
  na tela): a lâmina abre o capítulo sozinha, sem a pílula por cima dela. O trilho no alto continua. Uma
  lâmina que entra depois da pílula (`+1.7`) é um cartão como outro: a pílula vem antes.
- Títulos de 1 a 3 palavras, até 20 letras.
- O 1º cartão de um capítulo entra depois da pílula (`+1.7` ou depois).
- O cartão dos capítulos convive com todos os outros: o `projeto conferir` só acusa quando a PÍLULA de um
  capítulo cai no lugar de um cartão que já está na tela, e diz o conserto (`projeto mudar <cartão> em=…`,
  ou as pílulas em outro lugar: `projeto mudar <capítulos> x=50 y=22`).

**A chamada sobre a pessoa** (tela `fechamento` com `forma: "sobre"`): o botão entra quando ele diz o que
fazer.

```
projeto cartao por --tela fechamento --em 'fala:"passa aqui e"' --ate 'fim:"no balcão"' --campos '{"forma":"sobre","botao":"Peça a sua no balcão","acao":"comprar","botaoEm":"fala:\"passa aqui e\"","toqueEm":"fala:\"peça a sua\""}'
```

- `acao`: "whatsapp" (botão verde com o ícone), "link", "agenda" (calendário) ou "comprar" (sacola:
  comprar, encomendar, pedir).
- `botao`: o que ele disse, curto (até 28 letras).
- `linha`: só se o cliente deu (o @, o telefone, o endereço, o nome com o registro).
- Com a tela final depois dele, este cartão acaba onde ela começa (os dois juntos, um fica em cima do
  outro). Sem tela final, ele vai até `fim`.
- Uma chamada dita no meio da fala fica sem cartão. O botão aparece uma vez só, na chamada final.

**A tela final** (tela `fechamento` cheia): a marca grande e o chamado, em corte seco.

- O fim nunca cola na última sílaba: a tela final segura 2,5 s depois da última palavra. Um jeito: um
  trecho vazio de 2,5 s no fim (`projeto trecho por --vazio 2.5`) e a tela final de `fim:"<últimas
  palavras>"` até `fim`. Olhe o último quadro na folha.
- `semNome: true` quando o logo da conta já traz o nome escrito.

**Um som a mais**, fora os que entram com cada cartão: `projeto efeito por --nome <som> --em 'fala:"…"'`,
com o tempo tirado da fala. Poucos: a voz manda.
