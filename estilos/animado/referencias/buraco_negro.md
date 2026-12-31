# O buraco negro: tudo puxa para um centro, e o centro é a marca

Abra para um vídeo com cara de cinema e música com peso, em que a ideia é **puxar, juntar, engolir ou atravessar**: os problemas que
consomem o dia, tudo o que uma empresa faz em volta de uma coisa só, uma virada, uma revelação. A luz faz a curva de verdade em volta
da sombra, e a cor dela é a da marca. **Não é um filme pronto: são sete peças.** Você escolhe quais entram, em que ordem, e o que cai
nele. Se dois clientes recebessem a mesma sequência com as palavras trocadas, um dos dois vídeos estaria errado.

Uma peça sozinha também serve: um cartão de 2 a 5 s que abre ou fecha um vídeo falado, um documentário, um anúncio.
Não use num assunto delicado (doença, luto, dívida de alguém), nem numa explicação calma.

## O que é o buraco, para este cliente?

Decida isto antes de tudo, numa frase, porque o filme inteiro anda em volta dela:

- **O problema que engole** ("o seu tempo vai para cá"): as coisas do dia caem nele, e a marca é quem sai do outro lado.
- **A marca que junta** ("tudo num lugar só"): os produtos, os serviços ou as datas giram em volta dela.
- **A passagem** ("o ano virou"): o que ficou para trás cai, a câmera atravessa, e o novo aparece.

## A ordem do trabalho

1. **A música e a grade dela.** Rode `batida`. `passo` é uma batida em segundos, e o cartão COMEÇA numa batida: a luz pulsa contando
   dali. Cada `em`, de cena e de item, cai numa batida; a troca grande (`mergulha`, `assina`), num tempo forte ou na virada.
2. **Uma peça por ideia do pedido**, pela tabela. Peça sem motivo não entra.
3. **Escreva a sequência em uma linha e olhe.** `chega`, `engole`, `orbita`, `mergulha`, `assina`, `chama` é o caminho óbvio, e só vale
   quando o pedido tem todas essas ideias. Um lançamento abre no `solta`, sem `chega`; um aviso, ser só `engole` e `assina`.
4. `projeto trecho por --vazio <os segundos do seu filme>`, antes da tela. Depois
   `projeto tela nova buraco_negro --de estilos/animado/recursos/telas/buraco_negro --passo "<…>"` com os SEUS campos. O exemplo é de
   uma loja de velas inventada: nada dele vai para o cliente.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

Menos que o mínimo é recusado, com o número da cena. A mesma peça não vem duas vezes seguidas.

| `jeito` | O que faz | Serve para | Campos | Mínimo |
| --- | --- | --- | --- | --- |
| `chega` | a câmera se aproxima do buraco, e a frase se escreve embaixo | abrir, dizer a ideia | frase | 1,8 s |
| `engole` | cada coisa entra no seu segundo, fica para ser lida, e no fim todas caem em espiral | os problemas, as tarefas, o que fica para trás | `itens` (2 a 8: `em`, `texto`, `icone`, `cor`), frase | o último item + 2 s |
| `solta` | cada cartão sai da sombra numa volta e pousa no lugar dele; **no fim estão todos juntos na tela**, com o buraco no meio | uma coleção, os produtos, a equipe: poucas coisas que ficam bem lado a lado, com foto | `itens` (2 a 6: `em`, `texto`, `linha`, `icone` ou `imagem`, `cor`) | o último item + 2,2 s |
| `orbita` | os cartões giram em volta e param de frente, um a um, cada um no seu `em`; no fim são engolidos | uma lista em que cada nome merece a tela inteira: módulos, serviços, datas | `itens` (3 a 8: `em`, `texto`, `linha`, `icone` ou `imagem`, `cor`) | o último item + 1,7 s |
| `mergulha` | a câmera cai no buraco e sai do outro lado | a virada para outra parte do vídeo | nenhum | 1 s |
| `assina` | o anel de luz se fecha e vira a marca | a revelação, o fim | `linha` | 2,2 s |
| `chama` | a palavra é digitada numa caixa, o botão é apertado, e os comentários sobem | pedir um comentário | `palavra` ("Comente"), `destaque` (o que se digita, até 14 letras), `linha` (o que a pessoa ganha), `itens` (até 10 comentários: `em`, `texto`, `icone`) | o último item + 1 s; sempre a última |

- A frase: `palavra` (clara) e `destaque` (o fim, na cor da marca), juntos até 34 letras. `linha` é a frase pequena, até 60.
- **Cada item diz o segundo dele (`em`), no relógio do vídeo**, e ele faz o som. Em `engole`, o primeiro entra 0,3 s depois da cena e
  os outros a cada 0,2 s ou mais; em `solta`, 0,5 s depois e a cada 0,4 s ou mais; em `orbita`, 0,7 s depois e a cada 0,7 s ou mais (com `linha`, dê 1 s para ler). Em `chama`, o `em`
  do primeiro comentário é o aperto do botão: ele espera a palavra ser digitada (0,9 s da cena mais 0,11 por letra).
- `texto`: curto, do jeito que a pessoa fala ("Prazo de hoje", não "Gestão de prazos"). Até 24 letras em `engole`, 16 em `solta` e `orbita`.
- `imagem`: um arquivo do pedido, foto ou tela. **Com fotos do cliente, os cartões são elas**: ícone é para quem não tem imagem.
- `cor`: "#rrggbb" num item. Sem ela, os cartões alternam as duas cores da marca, um escuro e um claro.
- No cartão todo: `olhar`, `frase`, `passo`, `nome`, `nomeEmCor`, `selo`, `logo`, `letra`, `marca`, `acento`. Cor de marca escura demais é clareada
  sozinha até brilhar. `logo` precisa ser sem fundo: ela aparece no preto, e a letra escura dela é clareada sozinha.
- `assina` e `chama` que vêm depois do buraco já são atravessadas: a câmera mergulha sozinha no fim da cena anterior. `mergulha` é
  para dar mais tempo a essa queda, ou para sair do buraco no próximo cartão do vídeo.

## O olhar: de onde se vê o buraco

Sem `olhar`, ele sai do nome da marca, e é por isso que dois clientes não abrem igual. Troque quando a ideia pedir:

| `olhar` | O que se vê | Combina com |
| --- | --- | --- |
| `lado` | o disco inclinado, com o arco de luz por cima | uma ameaça que chega |
| `frente` | uma linha de luz cortando a sombra, muito longe | silêncio, começo, algo raro |
| `cima` | o redemoinho aberto | tudo sendo puxado, muita coisa ao mesmo tempo |
| `baixo` | o arco por baixo da sombra | grandeza, um produto que se impõe |
| `perto` | a sombra não cabe no quadro | tensão, intimidade |

O mesmo cliente pediu outro vídeo destes? Use outro `olhar` e outra sequência. `frase` põe a frase `"em cima"` ou `"embaixo"`.

## Um filme maior: o buraco com outras telas

De 20 s em diante, o buraco abre e fecha, e o MEIO mostra as coisas de verdade. Só buraco por um minuto cansa. O `mergulha` cai no
corte: a tela seguinte começa no segundo em que ele acaba, e um segundo cartão `buraco_negro` volta no fim.

| No meio, para mostrar | Use |
| --- | --- |
| o site ou o sistema do cliente num notebook | `site_no_notebook` |
| cada tela ou função do sistema, com cliques e números andando | `tomada` |
| muitos vídeos ou fotos na batida | `mural_na_batida` |
| o golpe do quadro inteiro, na virada da música | `pancada`, por cima, em 2 a 4 batidas |

O que está nos cartões de `orbita` é a promessa do meio: se lá diz "Agenda", o meio mostra a agenda, na mesma ordem. A mesma marca, as
mesmas duas cores e a mesma música costuram tudo.

## Pedidos diferentes, filmes diferentes

- **"Quero mostrar que o nosso sistema resolve a bagunça da clínica":** `engole` com a bagunça dita por quem vive ela, `mergulha`, o
  sistema em `tomada`, `orbita` com o que ele faz, `chama`.
- **Uma loja que lança uma coleção:** `solta` abre, com as fotos das peças, e `assina` com a data. Sem problema nenhum: não há dor ali.
- **Uma festa de fim de ano:** `chega` "2026 foi grande.", `engole` com o que ficou para trás, `assina`.
- **Um professor falando do tempo de tela dos alunos:** só `engole`, 4 s, por cima da frase em que ele cita os aplicativos.

## O som

Cada peça já traz os seus, presos ao segundo dela. Não ponha outros por cima. **Sem narração, leva música sempre**, mesmo que o pedido
não fale dela: grave, com uma virada clara (`banco buscar --tipo musica`), a 60 ou 70. A virada da música é a troca do filme: ponha nela o
`mergulha` que acaba ou o primeiro cartão do `orbita`. Com narração, `fala:"…"` no `em` do item põe a coisa na palavra dita.

## Confira, em pé e deitado

- Tire o som e diga em uma frase o que o buraco é. Não dá? Volte ao começo.
- Leia a sequência: serviria para outra empresa trocando as palavras? Então refaça.
- Cada item fica tempo de ler antes de cair ou de dar a vez?
- A marca que aparece no fim é a dele, na cor dele, inteira?
- `projeto ver` mostra a música, e as trocas caem nas batidas dela?
