# O filme contínuo: cada cena nasce da anterior

Abra para um filme animado por você (sem gravação) em que uma coisa vira a outra. É o que separa motion design de slides:
**não há corte de cartão para cartão**. Uma forma que já está na tela cresce, se parte ou se junta, e é ela que vira a próxima
cena. **Não é um filme pronto: são quatorze peças.** Você escolhe quais entram, em que ordem e quantas vezes. Se dois clientes
recebessem a mesma sequência com as palavras trocadas, um dos dois vídeos estaria errado.

Uma peça sozinha também serve: um cartão de 2 a 4 s no meio de um Selfie, de um Ilustrado, de um documentário.

## A ordem do trabalho

1. **O que muda na vida de quem vê?** Uma frase. Depois a história do pedido em 4 a 7 passos, sem pensar em peça ainda.
2. **Uma peça por passo**, pela tabela: a que faz o verbo dele (escolhe, responde, enche, cresce, compara, custa, caminha).
   Peça sem motivo não entra, por mais bonita que seja.
3. **Escreva a sequência numa linha e olhe para ela.** Trocando só as palavras, ela serviria para outra empresa? Então mude as
   peças, não as palavras. A abertura é a parte mais forte do pedido: pode ser o preço, um número, um desenho, uma pergunta.
4. `projeto tela nova filme_continuo --de estilos/animado/recursos/telas/filme_continuo --passo "<…>"`, e o cartão com as SUAS
   `cenas`. As do exemplo são de um café inventado: nada dele vai para o cliente.
5. Uma tela para o filme todo até uns 18 s. Mais longo: duas, com `--entra corte --sai corte`.
6. Olhe o movimento em pé e deitado: `frame --peca <id> --movimento 3-6`.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

`fina` é a linha pequena e `forte` a palavra que manda: 2 a 5 palavras por cena. A cena dura até o `em` da seguinte; menos que
o mínimo é recusado, com o número da cena, e texto comprido pede mais tempo.

| `jeito` | No que a forma vira | Serve para | Campos além das falas | Mínimo |
| --- | --- | --- | --- | --- |
| `palavra` | um ponto ao lado da frase | abrir quieto, respirar | | 1,3 s |
| `roleta` | a janela em que respostas giram e param na última | dúvida, escolha, "quem?" | `itens` (2 a 8) | 2,4 |
| `conversa` | a bolha de quem está digitando | atendimento, resposta, recado | | 1,7 |
| `cobre` | o chão inteiro, na cor da marca | a virada, uma palavra só | | 1,3 |
| `grade` | casas que se enchem uma a uma | agenda, meses, vagas, produtos | `itens` (2 a 12, textos curtos) | 1,5 + 0,08 por item |
| `lista` | linhas que descem uma da outra | o que inclui, regras, erros | `itens` (2 a 5) | 1,1 + 0,35 por item |
| `barras` | barras do tamanho de cada número | crescer, cair, comparar valores | `itens` com `texto` e `valor` (2 a 5) | 1,5 + 0,15 por item |
| `enche` | uma barra que corre até a parte dela | porcentagem, meta, quanto falta | `valor` (1 a 100), `numero` | 2 |
| `lados` | duas metades, a segunda na cor da marca | antes e depois, com e sem | `itens` (2) | 2 |
| `cartao` | um cartão com uma coisa grande dentro | preço, data, prazo, vaga | `numero` | 1,6 |
| `desenha` | o fundo de um desenho que se risca | a COISA do negócio | `desenho` (um ícone da biblioteca) | 1,6 |
| `passos` | quem anda de parada em parada | processo, caminho, etapas | `itens` (2 a 5) | 1 + 0,45 por item |
| `sublinha` | o traço debaixo da palavra | a conclusão | | 1,4 |
| `assina` | o ponto ao lado do nome, com um risco | quem é | | 1,4 |

- Número, preço, data e nome: só os do pedido ou da conta.
- Duas cenas iguais seguidas não contam nada novo. `cobre` uma ou duas vezes por filme: é a virada, não um enfeite.
- **Falta a peça que o seu pedido precisa?** Escreva: um jeito novo é uma função em `POE`, no `conta.ts` da tela, que diz no
  que a forma vira e o que nasce dela. A padaria merece uma bolinha de massa que vira pão; a academia, uma barra com anilhas.
  As peças de base estão em `biblioteca/src/telas/transforma.tsx`.

## Pedidos diferentes, filmes diferentes

Para ver o tamanho da diferença, não para copiar:

- **Uma escola de música abre turmas** (12 s): `grade` com os instrumentos, `lados` "ouvir" e "tocar", `cartao` com a data da
  primeira aula, `assina`. Abre no que se pode aprender.
- **Uma oficina explica por que revisar** (16 s): `barras` com o custo de revisar e o de consertar, `cobre` "sai caro",
  `lista` do que ela olha, `conversa` "a gente avisa", `assina`. Abre na conta.
- **Um médico fala da consulta, num Selfie**: só `passos`, 3 s, quando ele diz como funciona.

## O que não muda

- **Duas cores e a da letra**: o chão é a noite da marca, a forma é a cor dela. A tela já faz.
- **O descanso é curto:** de 0,6 a 1 s com a frase inteira na tela.
- **Com narração**, o `em` da cena é a palavra que a voz diz (`fala:"…"`): o texto não entrega o que ela ainda vai dizer.
- **Os sons já vêm**, um por acontecimento da forma, presos ao segundo de cada cena. Não ponha outros por cima.
- Vindo da `abertura_3d`, `chao` é o `papel` dela: a forma nasce daquele chão.
