# Documentário

## Quando usar

Ajuda quando uma voz (gravada ou do clone) defende uma ideia sobre imagens reais de banco, cortadas nas
palavras: um número ou uma manchete como prova na tela, preto e branco para o "antes", fechamento com a
marca.

## Como um profissional faz

1. **A fala é o filme.** Leia inteira (`projeto falas`) e marque as partes: o gancho, o "antes", a virada,
   a prova, o fechamento (`referencias/gramatica.md`).
2. **Faça o mapa antes de buscar**: para cada frase, a imagem (o que ela MOSTRA), o cartão (se ela traz
   um número, uma notícia, itens) e se é "antes" (`referencias/gramatica.md`, "O mapa").
3. **Uma imagem para cada coisa dita**, trocando na palavra, a cada 1,5 a 4 s. Imagem literal: se a fala
   diz "pagamento", é a maquininha, não um celular qualquer. Numa enumeração, uma imagem por item.
4. **Busque olhando** (`referencias/banco.md`): `banco buscar`, abra a folha, `banco pegar`, `apoio`.
5. **A prova na tela**: só número, manchete ou citação que a fala ou um documento do cliente dá. Nunca
   invente uma notícia, um veículo, uma data, uma fonte.
6. **Costuma ser em pé, de 30 a 90 s.** Quem decide é o pedido.

Quem fala: a gravação do cliente (se ele não aparece, o trecho dela é só o som sob as imagens), ou a
narração (`voz "<frase>" --trecho`, uma por frase).

## Se você escreve a narração

- A ordem é a da gramática: gancho (uma crença de quem assiste), problema, prova, virada, fechamento.
- **Sem fonte, sem número.** Nenhum número que o pedido ou um documento do cliente não traga.
- Cada frase com uma coisa que dá para MOSTRAR numa imagem real. Uma coisa por frase.
- O chamado do fim é o que o pedido pede. Sem pedido, o texto não chama: o fim é só a marca.
- No Documentário o clone é só a voz: ninguém aparece falando, mesmo quando o clone tem rosto. Só se o
  pedido pedir.

## O que serve da biblioteca

| Para | Como |
| --- | --- |
| cada imagem de banco, em tela cheia | `projeto sobre por --midia <id> --em 'fala:"…"' --ate 'fala:"…"'`, uma colada na outra |
| o "antes" em preto e branco | `--filtro pb` na imagem (`noite`: escuro e frio) |
| a primeira imagem de uma parte nova | `--entra soco` (já soa: um whoosh suave no corte) |
| a virada, quando a cor volta | `--entra clarao` |
| a imagem aproximando devagar | `--aproxima 7` (0 = parada) |
| um número que prova | `numero` (com `fonte`); uma parte de um todo: `anel`; um ano, uma hora, um preço, um peso: `objeto` |
| dois a quatro valores da mesma coisa | `barras` ("linhas": uma evolução; "colunas": uma comparação em %) |
| uma conta feita em voz alta | `conta` (valores inventados: `etiqueta: "Exemplo"`) |
| uma notícia do cliente | `manchete`; o que alguém disse: `citacao` |
| itens que a fala enumera e dá por resolvidos | `lista` com `forma: "etiqueta"` e `marcarEm`: a etiqueta compacta no alto à esquerda, que cresce item a item e não cobre a imagem nem o cartão que vier junto |
| uma ou duas mensagens sobre a imagem | `conversa` com `celular: false` |
| um cartão sobre a imagem | `--escurece` no cartão |
| o fim com a marca e o chamado dito | `fechamento` com `linhas` |
| música | `projeto musica por --midia <id> --abaixo 12 --abaixa-na-fala` (12 dB abaixo da voz) |
| a música que sobe na virada e no fechamento | a MESMA música em blocos seguidos: `--em inicio --ate <a virada> --abaixo 12`, `--em <a virada> --ate <o fechamento> --abaixo 10`, `--em <o fechamento> --abaixo 9.4`. Blocos seguidos da mesma mídia não têm silêncio na emenda: o volume desliza de um para o outro |
| os efeitos mais presentes, como num documentário | `--efeitos 122` na peça (`projeto peca nova … --efeitos 122`) |
| o número conta calado; a lista entra sob o som da seção | `--cala rise` no `numero`; `--cala pop` na `lista` que entra junto com uma imagem de seção (`--cala` tira só os sons nomeados do cartão) |
| o som do número e o do primeiro item no instante certo | `numero` com `"popTarde": true` (o pop quando o cartão assenta, 0,18 s depois de entrar, e não em cima do som da seção); `lista` com `"chipNoPrimeiro": true` (o primeiro item toca o chip dele mesmo entrando junto com a etiqueta) |
| legenda, SÓ se o pedido pediu | `projeto cartao legenda --campos '{"quebra":"pontuacao","porVez":4,"sombra":true}'` (a faixa escura atrás dela: lê-se sobre qualquer imagem); sobre o fechamento claro, `tom: "escuro"` |

## Olhe antes de responder

O `projeto conferir` quase não mede isto. Confira na folha (`frame --peca <id> --folha`) e em `projeto ver`:

- [ ] Cada palavra-chave tem a SUA imagem? Numa enumeração, uma por item?
- [ ] Cada imagem mostra o que a frase diz? Nenhuma "parecida", nenhuma genérica.
- [ ] Nenhuma imagem passa de 5 s sem um cartão em cima? Nenhuma fica menos de 1,5 s?
- [ ] As imagens estão coladas? Nenhum buraco de fundo liso entre duas.
- [ ] Tudo do "antes" está em preto e branco, e a cor volta na palavra da virada?
- [ ] Todo número, manchete e citação veio da fala ou de um documento do cliente? A fonte é a dita?
- [ ] Nenhum rosto de banco numa frase em primeira pessoa? Nenhuma nota de dólar? Nenhuma marca alheia?
- [ ] Nenhuma imagem mole (a que o `apoio` chamou de AMPLIADO) em tela cheia sem cartão?
- [ ] O chamado do fechamento é o que a fala diz, na palavra em que é dito?
- [ ] No HISTORICO.md: o id e o banco de cada imagem e da música.

## Numa edição

- "Troca a imagem de quando eu falo X": só aquela imagem (`referencias/banco.md`, "Cortar e pôr").
- "Tira o cartão", "muda o número": só aquele cartão. "Música mais calma": só a música.
- A fala nunca muda.

## Referências (abra quando precisar)

| arquivo | quando abrir |
| --- | --- |
| `referencias/gramatica.md` | sempre, antes do mapa: as partes, o ritmo, o preto e branco, a virada, a prova, o texto dos cartões, o fechamento |
| `referencias/banco.md` | ao buscar a primeira imagem ou a música: como buscar, ler a folha, licenças e crédito, cortar, o que nunca usar |
| `referencias/narracao.md` | ao montar: o comando e um exemplo de cada parte (as imagens coladas, cada tipo de cartão, a virada, o fechamento, a legenda) e a ordem de montar |
| `referencias/clone.md` | quando não há gravação e a voz da conta (ou uma voz pronta) narra: o texto, a voz frase a frase, mudar uma frase |
| `referencias/edicao.md` | numa edição de um vídeo que já existe, e antes de responder: as coisas que já morderam |

## Exemplo

`exemplo/projeto.json`: quatro imagens trocando nas palavras, com o "antes" em preto e branco, a virada, um
número, três itens e o fechamento. `exemplo/LEIA.md` diz como foi montado.
