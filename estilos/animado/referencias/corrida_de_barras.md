# Corrida de barras: quem passa quem, com o tempo

Abra quando a história é uma DISPUTA que muda com o tempo: cinco ou mais nomes, uma medida só, vários pontos no tempo.
Quem assiste escolhe para quem torcer e fica até o fim para ver quem ganha. Sem ultrapassagem não há corrida: se a
ordem nunca muda, conte de outro jeito.

## A ordem

1. **Os dados primeiro, com a fonte.** Os do pedido ou de um documento do cliente entram como vieram. Sem eles, uma
   `pesquisa` com tudo de uma vez: os nomes, a medida, os anos e "de uma fonte só" (órgão oficial, instituto, relatório).
   Nunca complete de memória: um ano que a fonte não dá é um marco a menos, e um nome sem dado naquele ponto é `null`.
   Fontes diferentes só quando medem a mesma coisa do mesmo jeito, e as duas aparecem em `fonte`.
2. **A virada.** Ache nos números o instante em que alguém passa alguém e que ninguém espera. O filme existe por causa
   dele. Vale a que FICA: se quem passou perde o lugar no marco seguinte, procure outra. É o `aviso`, a barra dele leva `destaque: true`, e o `fecho` diz o que ele significa.
3. **Os marcos.** De 6 a 12. O tempo não precisa ser igual: 1 a 1,4 s por marco no caminho, 1,2 a 1,8 s em volta da
   virada. O primeiro fica em 0,6 a 1 s, com as barras já no quadro (é a capa).
4. `projeto tela nova corrida_de_barras --de estilos/animado/recursos/telas/corrida_de_barras --passo "<…>"`, com os
   SEUS dados. Os do exemplo são da população dos países: nada dele vai para o cliente.
5. **Um selo em cada nome.** É o que faz a barra ser reconhecida antes de ser lida:
   - Países e marcas conhecidas: escreva o `nome` normal ("Brasil", "TikTok") e a bandeira ou a logo aparece sozinha. Se o
     nome escrito for outro, diga em `selo` ("br", "tiktok").
   - Coisas (pães, frutas, esportes, profissões): um emoji de OBJETO em `selo` ("🥖", "⚽", "🩺"), diferente em cada barra. Emoji de
     rosto ou de pessoa não tem desenho. Apareceu uma LETRA no lugar do desenho? Esse não existe: troque por outro.
   - A foto do produto do cliente, ou a logo de uma marca que ficou com as iniciais (a do site dela, por `pesquisa`): em
     `imagem`. Nunca uma logo inventada nem feita com IA.
   - Logo de outra empresa só quando a corrida é SOBRE ela, com o dado e a fonte na tela; nunca como se apoiasse o cliente.
   - No primeiro quadro, confira um por um: a bandeira errada pesa tanto quanto o número errado.
6. **Confira os números contra a fonte, um por um**, depois de escritos na tela. O número errado é o único defeito que
   este filme não perdoa.

## Quanto dura

| Trecho | Segundos |
| --- | --- |
| a corrida | 10 a 16 |
| o `fecho`, com as outras apagadas | 2 a 2,5 |
| `assinaEm` até o fim: a barra principal enche o quadro e a marca assina | 2 |

Com narração, cada `em` é o segundo em que a voz diz aquele ano, e a virada cai na palavra que a conta.

## O que não muda

- **A fonte sempre na tela** (`fonte`): quem publicou e o ano. Com anos entre um dado e outro a tela avisa sozinha que
  são estimados; em outra língua, escreva o aviso em `nota`, e a `lingua` dos números.
- **Uma medida, uma unidade**, dita em `medida`. Encurte pela unidade ("em milhões"), nunca por zeros na barra.
- **O `titulo` diz o que a barra mede**: quem TEM mais em cada ano. "Quem mais cresceu" é outra conta (a diferença), e só
  vale com os valores dela.
- **Nomes curtos**, até 12 letras: o nome comprido encolhe todos.
- **Uma barra acesa**, a da história, com a faixa clara na linha dela; o "1º" segue quem lidera. Cor em todas só quando a cor É a marca de cada um, e aí nenhuma leva `destaque`.
- **Um aviso, no máximo dois.** O som do marco da virada é outro (`"som": "success"`); os outros só marcam o passo.
- **Música que cresce até a virada** (`referencias/som.md`).
- **O filme do cliente seguinte não é igual:** a letra, o `fundo`, a cor e o ritmo vêm da marca e do assunto dele.

## Em pé e deitado

A mesma lista serve aos dois: em pé o relógio fica embaixo das barras, deitado numa coluna à direita. Oito barras cabem
nos dois; num quadrado, `mostra: 6`. Olhe os dois antes do final, na virada: `frame --peca <id> --movimento 9-12`.
