# A explicação ao vivo

Abra quando o pedido ou a escolha dele for "Você explicando": a pessoa fala num cartão e, em cima dela, o que ela
diz se monta na hora (o prédio sobe, a planta se mobilia, o rosto acende a região). Serve para explicar um
trabalho, um serviço, um antes e depois de jeito de fazer. Funciona com uma gravação ou com o clone.

**O pedido manda.** A referência que ele mandou vale mais que os números daqui. Copie dela o jeito (o ritmo, os
lugares, o que nasce em que palavra), nunca a pessoa, o cenário, a marca nem uma frase inteira.

## O que faz este jeito ser este jeito

1. **A pessoa nunca some.** Ela está no quadro do primeiro ao último segundo, num cartão de canto arredondado que
   muda de tamanho conforme o que precisa aparecer.
2. **A coisa nasce na palavra.** Nunca antes, nunca pronta: a fala diz "dezoito andares" e o prédio sobe até 18.
3. **Cena nova a cada 2 a 4 s.** Uma ideia por cena, um desenho por ideia.
4. **Uma ação só no fim.** Comentar uma palavra OU tocar num botão, nunca os dois.

## Os lugares da pessoa

Cada frase é um trecho (a `voz --trecho` já faz um por frase; numa gravação, `projeto trecho partir`). O lugar é o
`quadro` do trecho, e o `canto` arredonda a caixa:

| lugar | quando | comando (Reels) | legenda, `y` |
| --- | --- | --- | --- |
| cheio | o gancho, a virada, a troca de roupa, o fecho | `quadro=null` | 69 |
| título | o nome do personagem ou do assunto, grande em cima | `quadro=50,60.8,92,71.7 canto=4.5` | 61 |
| explica | quase sempre: o desenho em cima, ela embaixo | `quadro=50,66.7,88,60 canto=5` | 71 |
| aula | um desenho que precisa de detalhe (o rosto, a planta) | `quadro=50,70.2,88,52.9 canto=5` | 48 |
| tela | uma tela de sistema, um app, um vídeo: metade do quadro | `quadro=50,74,86,45.3 canto=5` | 50 |

- Os números são de um Reels (9:16). No Feed e no quadrado há menos altura: `explica` vira `quadro=50,70,88,52
  canto=5`. No YouTube, deitado, a pessoa vai para um lado e o desenho para o outro (`enquadramento.md`, forma 5b ou
  2): este jeito é de vídeo em pé.
- Um cartão posto num trecho com a pessoa no cartão nasce sozinho no meio da parte livre, em cima dela. O `projeto
  conferir` diz o tamanho que cabe sem chegar nela.
- A caixa fica parada enquanto a ideia é a mesma. Ela muda de lugar junto com a ideia, no começo da frase.
- O rosto inteiro dentro da caixa, com folga acima do cabelo. Sem `foco`, a estação acha o rosto. Olhe o quadro.
- A legenda tem de 1 a 3 palavras, no peito ou na emenda entre o desenho e a pessoa. Nunca na boca nem no desenho.

## O que nasce em cima

Escolha pelo que a frase diz. Os campos e os segundos de cada tela estão no `CATALOGO.md`.

| a frase fala de | tela |
| --- | --- |
| um prédio, uma clínica, quantos andares | `predio` |
| os cômodos, a metragem, a planta que ganha paredes e móveis | `planta` |
| o que tem em cada andar de um lugar | `andares` |
| do papel ao projeto, a planta do cliente, um cômodo dentro dela | `planta_azul` |
| onde fica, quantos minutos até algum lugar | `mapa` |
| várias cidades: de onde vêm, para onde foi, quantos em cada uma | `conexoes` |
| duas escolhas comparadas em números | `duelo` |
| uma coisa guardada que se entrega depois, com foto | `revelacao` |
| uma região do rosto, um músculo | `regioes_rosto` |
| o nome do personagem, o título de uma parte | `titulo_cena` |
| "o que eu falo aparece" | `fala_vira` |
| todo mundo igual e um que se destaca | `multidao` |
| um arquivo, um cadastro, algo guardado | `disco` |
| "X não é Y" | `nao_e` |
| duas coisas que são do mesmo trabalho, o resumo | `elo` |
| um preço, um prazo, "uma semana" | `objeto` (`"tipo":"preco"`, `"tipo":"semana"`) |
| quanto custava, a conta que riscam | `conta` (`"visual":"orcamento"`) |
| um programa de edição, a máquina por trás | `editor_video` (`"visual":"trilhas"`) |
| o tema, numa etiqueta presa no alto | `faixa` (`"forma":"etiqueta"`) |
| coisas soltas em volta da pessoa, no gancho | `adesivo` (`"cartao":"barras"`, `mapa`, `lista`…) |
| "toque em Saiba mais" | `fechamento` (`"forma":"toque"`) |

- Cada momento de dentro da tela (`sobeEm`, `mobiliaEm`, `riscaEm`, o `em` de cada item) é a palavra em que aquilo é
  dito: segundos contados do começo do cartão.
- Um visual por vídeo (a mesma `casca` em todas). Uma cor de destaque por personagem ajuda: a do 1º, a do 2º, e no
  resumo as duas juntas.
- A escolha que ele já fez (o visual, os cartões, a legenda) vale em todas as telas.

## Virar o personagem

"Se eu fosse um corretor…", "agora como médico": a roupa muda na frente de quem assiste, numa linha de luz que desce.

- Só com o clone: a roupa nova é outra foto dele ("Outro visual", no `AGENTS.md`). Numa gravação, a roupa é a que a
  pessoa vestiu: se ela gravou com as duas, a mesma passagem une as duas gravações.
- A troca acontece no lugar `cheio`, ou entre dois trechos com a **mesma caixa**, no começo da frase do personagem:

  ```
  projeto mudar t5 entra=varredura
  ```

- Um trecho inteiro por roupa, de uma troca até a outra. A linha leva meio segundo e já vem com o som dela.
- O nome do personagem entra logo depois da linha (`titulo_cena`, com o `nomeEm` na palavra).
- De uma a três trocas num vídeo. Mais que isso vira truque.

## A ordem

1. **O gancho (0 a 4 s).** Ela já falando, cheia, com 2 ou 3 coisas soltas em volta ou a etiqueta com o tema. A
   pergunta ou a promessa cabe em uma frase.
2. **Como era.** O jeito antigo, com o que custava: o tempo, o dinheiro.
3. **Como é.** A virada: a fala que vira a coisa pronta.
4. **O 1º personagem.** A troca de roupa, o nome, e 4 a 5 cenas de explicação de verdade, cada uma com um desenho.
5. **O 2º personagem.** O mesmo com outro trabalho, para provar que serve a todos.
6. **O resumo.** Os dois lado a lado, uma frase.
7. **Uma ação.** Cheio, o botão ou a palavra.

De 45 a 75 s. Com 30 s, um personagem só.

**Exemplo (um dentista que explica dois serviços, Reels, 40 s):**

| segundos | a fala | a pessoa | em cima |
| --- | --- | --- | --- |
| 0,0 a 2,6 | "Todo mundo acha que clarear é tudo igual." | cheia | `multidao`, acende em "igual" |
| 2,6 a 5,8 | "Clarear em casa não é clarear no consultório." | explica | `nao_e`, risca em "não é" |
| 5,8 a 9,4 | "No consultório são duas sessões…" | explica | `objeto` semana |
| 9,4 a 11,0 | "E se eu fosse o seu dentista?" | cheia, `entra=varredura` (o jaleco) | nada: a troca é a cena |
| 11,0 a 13,2 | "Eu ia começar pela avaliação." | título | `titulo_cena`, "Avaliação" em "avaliação" |
| … | uma ideia por frase | explica ou aula | um desenho por frase |
| 36,0 a 40,0 | "Comenta SORRISO que eu te explico." | cheia | a palavra, uma vez |

## O som

- Um som por acontecimento, no quadro em que ele aparece: já vem com as telas e com a `varredura`. Não ponha outro
  por cima.
- A voz manda: música baixa o vídeo todo (`referencias/som.md`), o arquivo final em −14 LUFS.

## Antes de entregar

- Uma folha (`frame --folha`): a pessoa está em todos os quadros? Cada desenho está com a palavra dele?
- Um quadro de cada cena: o desenho não encosta na pessoa, a legenda não cobre nem um nem outro.
- Um quadro no meio de cada troca de roupa: o mesmo rosto, no mesmo lugar, dos dois lados da linha.
- Nome, preço, metragem ou lugar inventado para explicar leva "ilustrativo" na tela. Em saúde, nada de promessa, de
  dose nem de resultado garantido.
- A fala não diz que a pessoa é o que ela não é: "se eu fosse um corretor", nunca "eu sou corretor".
- O vídeo com o clone de alguém só é publicado depois que essa pessoa o viu pronto. Diga isso na resposta.
