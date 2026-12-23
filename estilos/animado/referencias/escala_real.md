# Escala real: o tamanho de verdade, lado a lado

Abra quando a graça é o TAMANHO: uma coisa que todo mundo conhece e outra muito maior, no mesmo chão. A câmera recua, a que
enchia o quadro vira uma miniatura, e quem assiste sente a diferença antes de ler o número. Uma construção só, subindo andar
por andar, é da tela `predio`; valores que mudam com o tempo são de `corrida_de_barras`.

## A ordem

1. **As alturas primeiro, com a fonte.** As do pedido ou de um documento do cliente entram como vieram. As outras, por uma
   `pesquisa` com tudo de uma vez: cada nome, "altura em metros, com a antena ou o pedestal, e quem publica". Nunca de
   memória. Quando a altura tem duas contas (com e sem a antena, com e sem o pedestal), escolha uma e diga qual na `fonte`.
2. **A escada.** De duas a cinco coisas, da menor para a maior, e a última é a do assunto (a obra do cliente, a máquina dele, o
   recorde). A primeira é algo que a pessoa já sentiu no corpo: ela mesma, um carro, um ônibus, uma casa. Cada degrau tem de
   2 a 25 vezes a altura do anterior: abaixo disso não impressiona, acima a anterior some e entra um
   degrau no meio. **Em 15 a 18 s cabem quatro**; com três, faça 12 a 14 s: parada longa demais mata o recuo.
3. **O desenho de cada uma**, nesta ordem:
   - um dos que existem, quando É aquela coisa: `pessoa`, `casa`, `arvore`, `onibus`, `predio`, `cristo`, `piramide`,
     `torre_eiffel`, `torre_de_vidro`, `burj_khalifa`;
   - uma foto de corpo inteiro, de frente, recortada: `recortar entrada/<foto> --saida entrada/<nome>.png --objeto`, em `imagem`,
     com `proporcao` = largura ÷ altura do recorte (o `recortar` diz o tamanho). É o caminho para a obra ou o produto do cliente.
     O topo da foto tem de ser o topo da coisa, e a base, o chão;
   - um desenho novo em `objetos.tsx`, do mesmo jeito dos outros: 100 de altura, o pé em 0, a luz da esquerda.
   Nunca o desenho de uma coisa com o nome de outra: a Torre Eiffel não serve de "torre de transmissão". O `bloco` é só para o
   que não tem forma conhecida.
4. `projeto tela nova escala_real --de estilos/animado/recursos/telas/escala_real --passo "<…>"`, com os SEUS dados. Nada do
   exemplo vai para o cliente.
5. **As palavras.** O número ("9×") a tela calcula; `compara` completa a frase: "a altura do Cristo". Nunca "mais alto", que é
   outra conta. O `fecho` traduz o último número em algo que se imagina ("São 487 pessoas, uma em cima da outra"), e a conta
   dele você faz com as mesmas alturas: `valor` da última ÷ `valor` da outra.
6. **Confira os números contra a fonte, um por um**, já na tela.

## Quanto dura

| Trecho | Segundos |
| --- | --- |
| a primeira coisa, com o `titulo` | 2,5 a 3,2 |
| cada recuo, com o tempo de ler | 3 a 3,6 |
| o `fecho` | 2,5 a 3 |
| `assinaEm` até o fim: o chão sobe e a marca assina | 2 |

Com narração, o `em` de cada coisa é a palavra que diz o nome dela.

## O que não muda

- **A `fonte` sempre na tela, curta**: só quem publicou, até 80 letras ("IBGE, Santuário Cristo Redentor e Aurora
  Construções"). Altura do próprio cliente: o nome da empresa.
- **Uma unidade só.** Coisa pequena também: um celular é 0,15 m; se tudo é pequeno, `unidade: "cm"` para todas.
- **Tudo em pé, medido na altura.** O que se mede deitado (um navio, um avião) entra pela altura, ou não entra.
- **Nomes curtos**, até 16 letras.
- **O `ceu` vem do assunto e da marca:** `entardecer` para o que impressiona, `dia` para obra, família e escola, `noite` para
  tecnologia.
- **Música que cresce a cada recuo** (`referencias/som.md`); o som da última coisa é outro (`"som": "success"`).

## Em pé e deitado

A mesma lista serve aos dois. Em pé, a coisa larga fica embaixo do número e a fina ao lado: a tela escolhe. Olhe cada parada
nos dois antes do final (o segundo logo antes do próximo `em`) e um recuo no meio: `frame --peca <id> --movimento 3-5`.
