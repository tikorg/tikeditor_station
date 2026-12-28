# A palavra viva: trinta jeitos de um texto chegar

Abra quando uma palavra da fala merece aparecer grande e o jeito de ela chegar pode dizer o que ela diz. É a tela
`palavra_viva`, solta por cima da gravação, em qualquer estilo de vídeo. No filme só de letras (Animado,
`letras_na_batida`) os mesmos nomes servem de `jeito`, menos `troca` e `empilha`. **O pedido manda**: "sem efeito no texto", "igual ao do vídeo que mandei" valem mais que tudo aqui.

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
| é escrita agora: uma busca, uma mensagem, um comando | `digita` | as letras são digitadas, com o cursor |
| é uma sentença, um "não", um preço que choca | `carimba` | cai de perto e bate na tela |
| é uma sequência que soma ("rápido, simples, seu") | `empilha` | cada palavra bate embaixo e as de antes sobem e se apagam |
| é o ponto da frase, o que se deve guardar | `sublinha` | as letras chegam uma a uma e uma linha abre embaixo |
| são dois lados: antes e depois, eles e nós | `cruza` | uma linha vem da esquerda, a outra da direita |
| dá errado: erro, falha, fora do ar | `falha` | rasga como sinal ruim, gagueja e firma |
| foi conferido, aprovado, feito à mão | `rabisca` | um pincel risca embaixo e fecha com um visto |
| é uma história, uma carta, um tempo antigo | `maquina` | sai de uma máquina de escrever |
| é o título, a virada que a frase preparou | `impacto` | as letras são puxadas de longe e batem no meio |
| é o nome da marca, a assinatura | `floresce` | o nome acende e um anel se abre |

- **`troca`** leva `trocas`: `[{"texto":"tempo","em":"fala:\"tempo\""}, …]`, cada uma na palavra dita.
- **`empilha`** também leva `trocas`: `texto` é a primeira palavra, e cada uma das outras bate no segundo em que é dita.
- **Quanto tempo pedem.** `carimba` e `floresce` ficam prontas em 0,5 s; `digita` e `cruza`, em 1 s; `sublinha`, 1,4 s; `falha`, 1,8 s;
  `rabisca`, 2,1 s; `maquina`, 2,7 s; mais 0,4 s parada, no mínimo. O `projeto conferir` avisa quando o cartão sai antes.
- **`impacto` começa ANTES da palavra**: são 2 s de tensão e a batida. O `--em` é a palavra menos 1,95 (`fala:"virada"-1.95`).
- **`cruza`** pede duas linhas (`antes|depois`); com uma só, quem vem da direita é um traço.
- **`saida`**: `varre` (o vento leva), `sobe`, `apaga` (fecha num ponto), nos últimos décimos antes do `ate`. Sem ela, esmaece.
- Nenhuma linha serve? Então a palavra não precisa disto: use `destaque` ou só a legenda.

## O som de cada uma

- **Com alguém falando, um som só**, o da chegada, e baixo: ele já vem com o jeito. Nada de som em toda palavra da fala: a voz é o vídeo.
- **Num vídeo sem fala, cada gesto pode soar.** Em `letras_na_batida` já é assim (a linha, o visto, as faíscas, a tensão). Num filme mudo montado
  com `palavra_viva`, acrescente o que falta com `projeto efeito por`, com `em` contado da entrada: `sublinha` `letter-ticks` em 0; `cruza`
  `swish-swipe` em 0,87; `falha` `glitch-stutter` em 1,24; `rabisca` `write-tick` em 1,95; `impacto` `riser-noise` em 1,89 (ele termina ali, logo antes do golpe). Na saída,
  `swish-1` em `varre`, `swish-silk` em `sobe`, `glitch-zap` em `apaga`.

## O que não muda

- **Uma ou duas por vídeo de até 1 min**, cada uma de um jeito. Se toda palavra dança, nenhuma é forte. No filme só de
  letras a frase é o vídeo: lá cada frase tem o seu jeito.
- **De 1 a 4 palavras.** Mais que isso ninguém lê enquanto se mexe.
- **Ela chega na palavra dita** e fica parada pelo menos 0,7 s depois de pronta. As vinte primeiras ficam prontas em 0,5 a 0,9 s.
- **Longe do rosto**: o lugar de sempre é abaixo do queixo (`--y 66`; `fileiras`, `roda` e `empilha`, que são altas, `--y 75`); num vídeo deitado, ao lado da pessoa. A legenda
  sai enquanto ela está no quadro, ou a palavra aparece duas vezes.
- **`fileiras` atravessa o quadro de lado a lado**: num vídeo deitado, só onde a pessoa não está. **`neon` pede fundo escuro**: numa
  parede clara o brilho vira borrão; ali use `sombra`, `caixa` ou `desliza`.
- **Assunto sério** (doença, risco, perda): `desliza`, `caixa` ou `holofote`. Nada de `gelatina`, `pula`, `roleta`, `falha` ou `impacto`.
- A cor forte é a da conta e a letra também. Mude (`cor`, `letra`) só se o pedido disser.
- Isto é a entrada de uma palavra. A passagem de uma cena para outra continua em `transicoes.md`.
