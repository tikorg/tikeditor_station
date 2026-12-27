# A palavra viva: vinte jeitos de um texto chegar

Abra quando uma palavra da fala merece aparecer grande e o jeito de ela chegar pode dizer o que ela diz. É a tela
`palavra_viva`, solta por cima da gravação, em qualquer estilo de vídeo. No filme só de letras (Animado,
`letras_na_batida`) os mesmos nomes servem de `jeito`, menos `troca`. **O pedido manda**: "sem efeito no texto", "igual ao do vídeo que mandei" valem mais que tudo aqui.

`projeto cartao por --tela palavra_viva --em 'fala:"dinheiro"-0.1' --ate 'fim:"dinheiro"+1.2' --campos '{"texto":"Dinheiro","jeito":"roleta"}'`

## Escolha pelo sentido, nunca pelo enfeite

| A palavra… | `jeito` | O que se vê |
| --- | --- | --- |
| é alegre, uma novidade, um brinde | `pula` | cada letra estoura, passa do tamanho e assenta |
| é uma informação calma, um nome, um lugar | `desliza` | a linha corre de dentro de uma fresta |
| vira, muda, dá a volta | `gira` | as letras giram e crescem, depois a cor passa |
| é um resultado, um acerto | `pinta` | a cor corre letra por letra, com um pulinho |
| é a resposta que estava escondida | `caixa` | uma caixa cobre e, ao sair, deixa a palavra |
| é dinheiro, sorte, preço, número | `roleta` | cada letra rola e trava em ordem |
| é um aviso, um título forte | `sombra` | uma sombra dura cresce atrás |
| é "aberto", noite, balada, promoção | `neon` | o letreiro falha e acende |
| cresce, estica, sobe | `cresce` | as letras se esticam do chão |
| se repete, é um ciclo, um convite | `roda` | a frase dá a volta; a *palavra forte* fica no meio |
| é projeto, plano, desenho | `traca` | o contorno se desenha e enche |
| tem pressa | `corre` | entra inclinada e freia |
| é segredo, descoberta | `holofote` | um facho passa e acende tudo |
| se repete até cansar, ou é uma chamada de promoção | `fileiras` | a palavra em fileiras que correm |
| confunde, bagunça | `embaralha` | as letras trocam de lugar |
| é digital, tecnologia, carregando | `quadradinhos` | a palavra se monta em quadradinhos |
| é mole, elástica, engraçada | `gelatina` | bate e balança |
| volta, insiste | `eco` | entra com os contornos atrasados |
| tem várias respostas ("mais tempo, mais saúde, mais clientes") | `troca` | uma parte fixa e a palavra que muda |
| junta gente, peças, um time | `junta` | as letras vêm de longe e se encaixam |

- **`troca`** leva `trocas`: `[{"texto":"tempo","em":"fala:\"tempo\""}, …]`, cada uma na palavra dita.
- Nenhuma linha serve? Então a palavra não precisa disto: use `destaque` ou só a legenda.

## O que não muda

- **Uma ou duas por vídeo de até 1 min**, cada uma de um jeito. Se toda palavra dança, nenhuma é forte. No filme só de
  letras a frase é o vídeo: lá cada frase tem o seu jeito.
- **De 1 a 4 palavras.** Mais que isso ninguém lê enquanto se mexe.
- **Ela chega na palavra dita** e fica parada pelo menos 0,7 s depois de pronta. Quase todas ficam prontas em 0,5 a 0,9 s.
- **Longe do rosto**: o lugar de sempre é abaixo do queixo (`--y 66`; `fileiras` e `roda`, que são altas, `--y 75`); num vídeo deitado, ao lado da pessoa. A legenda
  sai enquanto ela está no quadro, ou a palavra aparece duas vezes.
- **`fileiras` atravessa o quadro de lado a lado**: num vídeo deitado, só onde a pessoa não está. **`neon` pede fundo escuro**: numa
  parede clara o brilho vira borrão; ali use `sombra`, `caixa` ou `desliza`.
- **Assunto sério** (doença, risco, perda): `desliza`, `caixa` ou `holofote`. Nada de `gelatina`, `pula` ou `roleta`.
- A cor forte é a da conta e a letra também. Mude (`cor`, `letra`) só se o pedido disser.
- Isto é a entrada de uma palavra. A passagem de uma cena para outra continua em `transicoes.md`.
