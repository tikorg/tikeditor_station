# As peças da cena

O pedido manda. Aqui está o ofício: que peça mostra que ideia, quanto texto cabe, que tamanho ela tem.
Os campos exatos de cada tipo, com um exemplo: `/work/biblioteca/src/telas/cena/tela.json`, em `pecas`.

Você nunca desenha. Escolhe a peça, diz onde ela fica e em que palavra ela entra. A luz, a sombra, a
entrada, a vida depois de entrar, a saída e o som já vêm prontos.

## O que toda peça aceita

| campo | o que é |
| --- | --- |
| `x`, `y` | o CENTRO da peça no palco de 1000 × 1000 (a `seta` e a `lanterna` dizem o ponto em que começam e, em `para`, onde acabam) |
| `em` | a palavra em que ela entra: `fala:"…"`. Duas peças da mesma palavra: a segunda com `+0.13` |
| `escala` | 1 = o tamanho da tabela. Abaixo da "escala mínima" o texto dela fica menor que 28 e não se lê no celular |
| `saiEm` | a palavra em que ela sai antes do fim da cena (sem ele, fica até a cena acabar) |
| `parado` | true: não flutua (raro: só quando ela precisa ficar alinhada com outra) |
| `mudo` | true: sem o som dela |
| `doCliente` | true: o número dela é do cliente (`referencias/numeros.md`) |

- **Cena cheia = menos peças, nunca peças menores.** E cena rala = peça maior e mais uma peça: a principal
  com `escala` 1,3 ou mais quando é pequena (`mensagem`, `calendario`, `relogio`, `pessoa`, `etiqueta`;
  `cartao` em linha 1,25 a 1,3), ou a escala que enche o palco quando é grande (`celular` 0,88 a 0,93;
  `fachada` 0,95 a 1,05; `painel` 1,0; `receita` 1,1 a 1,2; `barras` 1,0 a 1,1; `funil` 0,85 a 0,95;
  `contadores` 1,1 a 1,2). Acima desses tetos a peça sai do palco ou entra na coluna dos botões do Reels.
- **Base e cima.** Uma peça "base" é uma coisa da cena: duas bases não se cobrem. Uma peça "cima" foi
  feita para ficar por cima de outra: carimbo, moedas, seta, medalha, etiqueta. A lanterna toma o quadro
  inteiro.
- **O carimbo nunca cobre um título**: nem o título do `cartao`, nem o cabeçalho da `receita`, nem a barra
  do `painel`. Ponha na metade de baixo da peça.
- **O texto de uma peça vale para a cena inteira.** O que acontece depois entra depois: um `chip` na
  palavra dele, `destaqueEm`, `apagaEm`, `checkEm`. Nunca escreva no cartão o fim da história antes de a
  fala chegar lá.
- **Texto que não cabe** diminui até o limite e depois sai cortado com "…". Encurte o texto.

## Qual peça para qual ideia

Tamanho = a caixa na escala 1, em unidades do palco. "Mín." = a escala mínima para o texto se ler.

| tipo | serve para | tamanho | quanto cabe · cuidado |
| --- | --- | --- | --- |
| `fachada` | o negócio, o lugar: prédio com letreiro de neon que acende na palavra | 640 × 760 | `placa` até ~12 letras. Boa capa. Em pé: a base perto do chão |
| `caixa` | um produto, um lote, uma entrega: um sólido que cai e pousa | ~356 × 286 | `rotulo` de uma palavra, ou um `icone` |
| `cartao` | uma tarefa, um item, um aviso, um status | linha 720 de largura; coluna 400 | `titulo` de uma linha. `texto` de uma linha: ~31 letras na linha com ícone, ~20 na coluna. Mín. 1 com `texto`, `nota` ou `chip` |
| `celular` | uma conversa | 540 × 940 | 3 a 5 mensagens curtas, cada uma na sua palavra. Mensageiro neutro, nunca a cara de um app de verdade. `muda` com `apaga: true` só quando a fala diz que a conversa acabou. Mín. 0,83 |
| `mensagem` | UMA mensagem que chega: voa em arco até o lugar | 460 de largura | uma frase curta. Mín. 0,88 |
| `painel` | a tela desenhada de um sistema, um quadro de pedidos, o visor de uma máquina | 860 × (134 + 84 com título + 136 por linha + 64 com rodapé) | 2 ou 3 linhas, cada uma na sua palavra. Toda linha escreve o seu `valor`: não há valor padrão. Nunca o print de um sistema real |
| `contadores` | 2 ou 3 quantidades lado a lado, que rolam e pousam juntas | (218 por item + 34) × 306 | cada item com o seu `valor` |
| `numero` | UM número grande, ou um passo ("01") | largura ≈ algarismos × `tamanho` × 0,64 + 60; altura ≈ `tamanho` × 1,08 (+ 64 com rótulo) | `valor` número (83) conta como valor na tela; texto ("01") é rótulo. O prefixo e o sufixo contam na largura: se passar de ~900, diminua o `tamanho` |
| `barras` | 2 a 4 valores da mesma coisa, cada barra crescendo na sua palavra | 760 × 694 | rótulos de uma palavra. Sempre conta como número na tela |
| `funil` | uma escolha, uma triagem, um processo que afunila | 700 × 900 | 2 a 4 níveis; rótulo de até ~8 letras, o de baixo ~6. `entram` e `vazam` (moedas) só quando a fala é sobre dinheiro. Use escala 0,85 |
| `moedas` | dinheiro entrando ou saindo, lançado de um ponto | o ponto; voam para fora de propósito | `simbolo` só o que a fala dá ("R$") |
| `calendario` | um prazo, um dia, o tempo passando em dias ou meses | 220 × 250 | cada página: até 3 letras no tamanho cheio (OUT, SEX, 14), até 6 diminuindo (MAIO, PRAZO). `rotulo`: duas linhas de ~10 letras. Mín. 1 com `rotulo` |
| `etiqueta` | um passo, um lote, um número de ordem pendurado em outra peça | 150 × 256 | `texto` de 2 algarismos, `topo` de uma palavra. Sem `cor` ela é vermelha (alerta): um passo ou um lote pede `cor: "marca"` |
| `carimbo` | um veredito batido por cima: PAGO, APROVADO, EM VIGOR | (letras × 40 + 110) × 150 | 1 ou 2 palavras. Sem `cor` é vermelho; o que é bom pede `verde` |
| `medalha` | o melhor, o primeiro | 170 × 210 | "1º", "TOP" |
| `seta` | uma coisa leva a outra, sobe, vai de um lugar a outro | de (x, y) até `para` | `curva` para não cruzar uma peça |
| `relogio` | o tempo passando em horas | 280 × 340 com rótulo | `hora`, `para`, `giraEm`. Mín. 1 com `rotulo` |
| `receita` | um documento: orçamento, pedido, plano, receita, contrato | 560 × 720 | `titulo` de uma linha: até 19 letras cheio, ~26 diminuindo. Até 7 linhas de ~26 letras (~32 diminuindo). Mín. 0,83 |
| `pessoa` | alguém da história, nunca uma pessoa real | cartão 520 × 186 | nome e uma linha. O `selo` ("!", "3") salta na palavra |
| `chip` | um detalhe curto ao lado de outra peça: "entrega hoje" | (letras × 18,4 + 88) × 62 | 2 ou 3 palavras. Mín. 0,94: deixe na escala 1. Nunca é a peça principal |
| `texto` | UMA palavra grande, um rótulo solto | largura ≈ letras × `tamanho` × 0,5 + 20 (padrão 72) | `tamanho` nunca abaixo de 28. Nunca a frase da fala |
| `lanterna` | o que estava escondido aparece: o palco apaga e uma luz varre | o quadro inteiro | `ligaEm`, `varreEm`, `abreEm`, cada um numa palavra |
| `chamado` | o fecho, SÓ quando a fala faz um chamado ou o pedido pede | 820 × (300 + 104 por linha) | uma linha por chamado dito, na palavra em que é dito |

Ícones (`icone`): chat, agenda, ok, x, predio, pessoa, dinheiro, alerta, relogio, documento, estrela,
telefone, grafico, coracao, pacote, sacola, xicara, garrafa, talheres, tesoura, balanca, livro, presente,
local, fogo.

## Os campos de cada peça, com o que cada um faz

Os nomes são os de hoje (`tela.json`, em `pecas`). Todo campo que termina em `Em` é uma palavra dita:
`fala:"…"`.

| tipo | o que ela é | campos (além dos de toda peça) |
| --- | --- | --- |
| `fachada` | a frente de um negócio (loja, barbearia, padaria, escritório): prédio iluminado, letreiro de neon que acende, janelas que acendem uma a uma, porta na cor da marca | `placa`, `acendeEm`, `piscaEm` (pisca de novo) |
| `caixa` | um sólido de 3 faces (cima clara, frente na cor, lado escuro) que cai e assenta | `largura` 300, `altura` 220, `fundo` 80, `cor`, `rotulo`, `icone` |
| `cartao` | um cartão: tarefa, status, um negócio, nota | `forma` linha ou coluna, `largura`, `selo` ("ENCOMENDA"), `etiqueta` (chip da marca), `icone`, `corIcone`, `titulo`, `texto`, `nota {texto, cor}` (marca, verde ou vermelho), `check` e `checkEm`, `chip {texto, em, cor}`, `destaqueEm` (a palavra em que ele ganha), `apagaEm` (em que perde) |
| `celular` | um celular com uma conversa: as mensagens nas palavras, "digitando…" antes de cada mensagem da outra pessoa | `contato`, `status`, `digitando`, `hora`, `mensagens [{de, texto, em, hora}]` (`de: "outro"` à esquerda; `de: "eu"` = quem fala no vídeo, à direita, na cor clara da marca), `muda {texto, em, apaga}`, `rodape {texto, em, nota}` |
| `mensagem` | um balão que voa em arco até o lugar dele, na palavra | `texto`, `lado` eu ou outro, `vem {x, y}` (de onde voa), `voo` (segundos), `largura` |
| `painel` | a tela desenhada de um sistema inventado: barra da janela, título, linhas que deslizam nas palavras, cada uma com o seu valor (um texto, ou um número que rola até pousar), rodapé | `titulo`, `barra`, `chip {texto, em}`, `linhas [{rotulo, sub, icone, cor, valor, em, pousaEm}]`, `rodape {texto, em, cor}`, `largura` |
| `contadores` | uma fila de contadores que rolam e param juntos, cada um no seu valor | `titulo`, `itens [{rotulo, valor}]`, `pousaEm` |
| `numero` | um número grande: rótulo em cima, algarismos que rolam até a palavra em que pousa, com um tranco e um brilho | `valor`, `rotulo`, `prefixo`, `sufixo`, `casas`, `pousaEm`, `rola`, `tamanho` 300, `cor` marca, tinta, vermelho ou verde |
| `barras` | colunas sólidas que crescem cada uma na sua palavra, o valor contando em cima | `barras [{rotulo, valor, em, destaque}]`, `titulo`, `unidade`, `max`, `largura`, `altura` |
| `funil` | um funil de 2 a 4 andares na cor da marca, um rótulo por andar: o que entra em cima, o que sai embaixo | `niveis` (de cima para baixo), `entram` (moedas caindo dentro), `vazam` (moedas vazando entre os andares), `simbolo` |
| `moedas` | moedas jogadas com gravidade de um ponto, girando | `n` 16, `direcao` cima, esquerda, direita ou chuva, `forca` 1, `cadencia` 4 (quadros), `chao` 980, `simbolo` |
| `calendario` | calendário de mesa que vira a página em cada palavra | `paginas [{texto}, {texto, em}]` (a primeira já à mostra; cada outra vira na palavra dela), `rotulo`, `angulo` |
| `etiqueta` | uma etiqueta pendurada num fio: cai, balança e fica num pêndulo lento | `texto` ("01", "14"), `topo` ("ETAPA", "LOTE"), `cor` vermelho, marca ou verde, `corda` 60 |
| `carimbo` | um carimbo batido por cima de algo | `texto` ("PAGO", "EM VIGOR"), `cor`, `angulo` −8 |
| `medalha` | uma medalha com fita, que entra girando e brilha de tempos em tempos | `texto` ("1º"), `cor` marca ou ouro |
| `seta` | uma seta (ou linha) que se desenha de (x, y) até `para` | `para {x, y}`, `curva`, `duracao` 0,5, `ponta`, `cor`, `tracejada`, `espessura` 10 |
| `relogio` | um relógio de parede; os ponteiros correm até `para` na palavra `giraEm`; o dos segundos anda sempre | `hora` "09:00", `para`, `giraEm`, `rotulo` |
| `receita` | uma folha (orçamento, pedido, plano, receita): cabeçalho da conta, linhas escritas nas palavras, assinatura | `titulo`, `cabecalho` (padrão: o nome da conta), `linhas [{texto, em}]`, `assinaEm` |
| `pessoa` | uma pessoa que nunca é real: cartão com avatar (a inicial) ou um busto simples | `nome`, `texto`, `forma` cartao ou figura, `cor`, `selo {texto, em, saiEm}` ("!" que pula), `apagaEm` |
| `chip` | uma pílula com um ponto | `texto`, `cor` neutro, vermelho, verde ou marca, `ponto`, `icone`, `tamanho` 30 |
| `texto` | um texto solto no palco | `texto`, `tamanho` 72, `fonte` titulo, texto ou mono, `cor`, `largura`, `linhas` |
| `lanterna` | tudo escuro; uma lanterna acende, varre de (x, y) até `para` e a luz abre | `ligaEm`, `para {x, y}`, `varreEm`, `abreEm`, `raio` 190 |
| `chamado` | o fecho: o logo (ou as iniciais) e o nome da conta, e o chamado da fala, cada linha na sua palavra | `linhas [{texto, em, botao}]`, `nome` |

## Um exemplo de cada (uma peça por linha)

Cada linha é de um negócio e de uma fala diferentes (a barbearia que lançou a cerveja da casa, a padaria
e a encomenda do sábado, o escritório explicando uma lei, a cozinha com o aplicativo de pedidos, a
sorveteria no verão, a cooperativa que separa o lixo…). Só mostram os campos. O objeto, os textos e os
números de cada cena vêm da fala e do pedido do cliente. Cada linha vai dentro de `pecas` de uma cena.

```json
{"tipo":"fachada","x":440,"y":450,"escala":0.85,"em":"inicio","placa":"BARBEARIA","acendeEm":"fala:\"barbearia\""}
{"tipo":"caixa","x":500,"y":600,"em":"fala:\"engradado\"","rotulo":"DA CASA","icone":"garrafa"}
{"tipo":"cartao","x":500,"y":760,"em":"fala:\"encomenda\"","selo":"ENCOMENDA","titulo":"Bolo de pistache","texto":"retirada no sábado","check":true,"checkEm":"fala:\"pronto\""}
{"tipo":"celular","x":500,"y":500,"em":"fala:\"cliente\"","contato":"Rui","mensagens":[{"de":"outro","texto":"A lei nova vale pro meu contrato?","em":"fala:\"vale\""},{"de":"eu","texto":"Vale, se ele for assinado depois de março","em":"fala:\"março\""},{"de":"outro","texto":"Então eu mudo a cláusula?","em":"fala:\"cláusula\""}]}
{"tipo":"mensagem","x":585,"y":362,"em":"fala:\"aviso\"","vem":{"x":725,"y":560},"texto":"Seu pedido saiu para entrega"}
{"tipo":"painel","x":500,"y":480,"em":"fala:\"aplicativo\"","titulo":"Pedidos de hoje","barra":"app · cozinha","linhas":[{"rotulo":"Na fila","icone":"talheres","valor":12,"em":"fala:\"fila\""},{"rotulo":"Saindo","icone":"sacola","valor":4,"em":"fala:\"saindo\""}]}
{"tipo":"contadores","x":500,"y":760,"em":"fala:\"fornada\"","pousaEm":"fala:\"hoje\"","titulo":"FORNADA DE HOJE","itens":[{"rotulo":"pães","valor":240},{"rotulo":"bolos","valor":12}]}
{"tipo":"numero","x":500,"y":300,"em":"fala:\"primeiro\"","valor":"01","rotulo":"PASSO"}
{"tipo":"barras","x":500,"y":520,"em":"fala:\"julho\"","barras":[{"rotulo":"julho","valor":120,"em":"fala:\"julho\""},{"rotulo":"dezembro","valor":480,"em":"fala:\"dezembro\"","destaque":true}],"unidade":" L"}
{"tipo":"funil","x":500,"y":470,"escala":0.85,"em":"fala:\"separa\"","niveis":["LIXO","RECICLÁVEL","PET"]}
{"tipo":"moedas","x":500,"y":620,"em":"fala:\"cashback\"","direcao":"cima","n":14}
{"tipo":"calendario","x":812,"y":700,"em":"fala:\"prazo\"","paginas":[{"texto":"MAR"},{"texto":"ABR","em":"fala:\"começa\""},{"texto":"MAI","em":"fala:\"vale\""}],"rotulo":"a lei vale"}
{"tipo":"etiqueta","x":291,"y":366,"em":"fala:\"lote\"","topo":"LOTE","texto":"14","cor":"marca"}
{"tipo":"carimbo","x":540,"y":832,"em":"fala:\"vigor\"","texto":"EM VIGOR","cor":"verde"}
{"tipo":"medalha","x":900,"y":470,"em":"fala:\"melhor\"","texto":"1º","cor":"ouro"}
{"tipo":"seta","x":250,"y":700,"para":{"x":720,"y":420},"curva":120,"em":"fala:\"sobe\""}
{"tipo":"relogio","x":500,"y":420,"em":"fala:\"descansa\"","hora":"18:00","para":"06:00","giraEm":"fala:\"manhã\"","rotulo":"a noite inteira"}
{"tipo":"receita","x":500,"y":500,"em":"fala:\"orçamento\"","titulo":"Orçamento","linhas":[{"texto":"Troca de óleo","em":"fala:\"óleo\""}],"assinaEm":"fala:\"assino\""}
{"tipo":"pessoa","x":500,"y":170,"em":"fala:\"marta\"","nome":"Marta","texto":"confeiteira","selo":{"texto":"!","em":"fala:\"segredo\""}}
{"tipo":"chip","x":240,"y":920,"em":"fala:\"gelada\"","texto":"sai gelada","cor":"marca","icone":"garrafa"}
{"tipo":"texto","x":500,"y":200,"em":"fala:\"agora\"","texto":"AGORA","tamanho":110,"cor":"marca"}
{"tipo":"lanterna","x":250,"y":330,"em":"fala:\"contrato\"","ligaEm":"fala:\"letra\"","para":{"x":760,"y":560},"varreEm":"fala:\"miúda\"","abreEm":"fala:\"aparece\""}
{"tipo":"chamado","x":500,"y":520,"em":"fala:\"link\"","linhas":[{"texto":"Link na bio","em":"fala:\"link\"","botao":true}]}
```

- O carimbo do exemplo fica na metade de baixo do cartão, nunca no título.
- O `chamado` só quando a fala (ou o pedido) faz o chamado.
- Um exemplo inteiro de três cenas coladas: `exemplo/projeto.json`.

## Duas peças que não existem mais

- **A pessoa numa janela dentro da cena** (a gravação num retângulo ou num círculo ao lado das peças):
  a cena toma o quadro inteiro. A pessoa aparece num trecho SEM cena por cima (`SKILL.md`, "A pessoa
  aparece").
- **Um desenho livre** que a biblioteca não tem: tente as peças antes. Se o pedido depende dele, é uma
  tela nova (`AGENTS.md`, "Uma tela que a biblioteca não tem").

## O que a peça já faz sozinha (não repita)

- **A entrada e a saída.** Sobe, cai, salta, ou a dela: o número rola, o carimbo bate, a etiqueta cai e
  balança.
- **A vida.** Flutua devagar, cada uma no seu ritmo. O neon zumbe, o ponteiro dos segundos anda, a medalha
  brilha, a etiqueta pendula, um valor "?" pulsa.
- O palco também vive: a luz do cone balança, a poeira sobe. As moedas do funil, quando ligadas,
  continuam caindo.
- **O som.** Cada peça toca o dela na palavra (pop, bolha, carimbo, moeda, virada de página…).
  `mudo: true` tira. Um som a mais, raro: `projeto efeito por --nome <som> --em <quando>`.

## Confira antes de pôr a cena

- [ ] Cada peça tem a caixa entre y 40 e 960? (y ± metade da altura × escala)
- [ ] A cena tem 3 peças ou mais (ou é a de uma ideia só, com uma peça enorme), a principal com a escala de "Cena cheia", e alguma peça abaixo de y 600?
- [ ] Nenhuma base cobre outra base?
- [ ] Texto na metade de baixo fica até x 925? (no Reels os botões ficam à direita)
- [ ] Nenhuma escala abaixo da mínima?
- [ ] O celular tem 3 mensagens ou mais?
- [ ] O carimbo está fora do título?
- [ ] Menos de 2 peças vermelhas se a cena é clara?
- [ ] Cada `em` de dentro (`linhas`, `mensagens`, `paginas`, `barras`) é uma palavra dita DENTRO da cena?

O `projeto conferir` mede tudo isso depois. Acertar antes poupa uma volta.
