# Globo: a cidade do cliente no mundo

Abra quando a graça é o ALCANCE: de onde vêm os pacientes, para onde a marca entrega, em que cidades há alunos, de onde vem o
que ela vende. O globo gira até a cidade, as linhas correm de lugar em lugar, cada país se acende e o número soma. O caminho até
a clínica é de `rota`, e também as cidades de uma região só (a menos de uns 150 km uma da outra: no globo elas viram um
ponto). Um país só, com um dado dele, é de `pais`; valores mudando com os anos são de `corrida_de_barras`.

## A ordem

1. **Os lugares são do cliente.** Eles vêm do pedido, de uma planilha dele ou, quando o assunto é do mundo (de onde vem o café),
   de uma `pesquisa` com quem publicou. Nunca invente uma cidade nem um número: se o pedido só diz "vários países", pergunte
   quais.
2. **Quem sai e quem chega.** `sentido: "chega"` quando as pessoas ou os pedidos vêm até o cliente; `"sai"` quando ele vai,
   entrega ou ensina.
3. **De 3 a 6 lugares.** Até 8. Com mais, junte ("Europa" vira Lisboa, a maior) ou escolha os maiores e diga na `fonte`: "os seis
   maiores". A soma do alto é só do que está na tela, então o `rotulo` não pode prometer mais do que ela.
4. **A ordem dos lugares é a da viagem**: do mais perto para o mais longe, ou dando a volta sempre para o mesmo lado. Nunca Tóquio,
   depois Lisboa, depois Sydney: o globo vai e volta e ninguém lê.
5. **`lat` e `lon` em graus decimais**, da cidade, com duas casas. Sul e oeste são negativos: São Paulo é -23.55, -46.63. Ponha
   sempre o `pais`: é ele que acende o mapa e traz a bandeira, e um ponto fora dele é corrigido para o meio do país. Olhe no quadro
   se cada ponto caiu onde devia.
6. **`valor` em todos ou em nenhum.** Sem ele, o alto conta os lugares, e o `rotulo` diz isso: "países", "cidades com entrega".
7. `projeto tela nova globo --de estilos/animado/recursos/telas/globo --passo "<…>"`, com os SEUS dados. Nada do exemplo vai para o
   cliente.
8. **As palavras.** O `titulo`, até 45 letras, é a pergunta ou a promessa ("De onde vêm os pacientes *desta clínica*?"). O `nome`
   de cada lugar, até 18, é o que se diz em voz alta: "Nova York", nunca "Nova York, NY, EUA". O `rotulo`, até 28. O `fecho`, até 50, diz o que
   aquilo quer dizer, com a conta certa: a origem não entra em "seis países" se ela não é um dos destinos.

## Quanto dura

| Trecho | Segundos |
| --- | --- |
| o título, com o globo girando, até `saiEm` | 2,8 a 3,2 |
| as viagens, de `saiEm` a `chegaEm` | 1,2 por lugar; nunca menos de 0,9 |
| o número parado, antes do `fecho` | 1,4 a 1,8 |
| o `fecho` | 2,5 a 3 |
| `assinaEm` até o fim: a marca assina | 2 |

As viagens se repartem sozinhas entre `saiEm` e `chegaEm`. Com narração, `saiEm` é a primeira palavra que fala de um lugar, e
`chegaEm`, a última.

## O que não muda

- **A `fonte` sempre na tela, curta**, até 80 letras: "Fonte: matrículas da escola em 2026".
- **Paciente não é ponto no mapa**: só cidade e quantidade, nunca o nome nem o caso de alguém. Uma cidade pequena com um paciente
  só vira o estado.
- **O mapa é o do mundo como ele é**: não apague nem discuta fronteira.
- **O `fundo` vem da marca**: `noite` para quase tudo, `papel` para marca quente e artesanal, `branco` para clínica.
- **Uma música que viaja junto** e abre no `fecho` (`referencias/som.md`).

## Em pé e deitado

A mesma lista serve aos dois: em pé, o número em cima do globo; deitado, ao lado. A câmera abre sozinha até caber tudo, e chega bem perto
quando são cidades vizinhas do mesmo país; o que fica
do outro lado do mundo aparece quando o globo gira até lá. Olhe nos dois o título, um pouso no meio, o segundo antes do `fecho` e o
`fecho`: `frame --peca <id> --movimento 3-5`. Etiqueta que não coube vira só a bandeira: se era importante, tire um lugar vizinho.
