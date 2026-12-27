# A viagem da ficha: um objeto que vira o outro, em 3D

Abra para um vídeo claro, com cara de lançamento de produto, em que coisas de verdade se mexem: uma ficha de metal com a marca
cunhada, um celular com a tela do cliente, um cartão, um globo. **Não é um filme pronto: são sete peças.** Você escolhe quais
entram, em que ordem e com que números. Se dois clientes recebessem a mesma sequência com as palavras trocadas, um dos dois
vídeos estaria errado.

Uma peça sozinha também serve: um cartão de 2 a 5 s no meio de um vídeo falado, de um documentário, de um anúncio.

## O que faz funcionar (vale em qualquer estilo)

- **Um objeto leva ao outro.** A ficha que sai da pilha é a que voa pelo globo; o cartão gira e volta como ficha. Quem vê segue uma
  coisa só, e por isso não sente o corte.
- **O título diz o verbo, o objeto faz.** "Junte." e as fichas caem; "Encoste." e o cartão toca. O fim do título ganha a cor.
- **Peso de verdade.** As fichas batem umas nas outras, o que chega assenta devagar, e nada fica parado: a câmera ainda anda um
  pouco quando a cena já acabou de contar.
- **Um fundo calmo.** Claro e quase vazio. A cor da marca fica nos objetos.

## O que é a ficha, para este cliente?

Decida isto antes de tudo, porque o filme inteiro anda em volta dela. Ela é a coisa que se junta, se gasta ou se manda:
um ponto do clube, uma aula, uma vaga, uma consulta, uma entrega, uma medalha, dinheiro. `selo` põe a logo, até 3 letras ou um ícone
nela, e `metal` muda a cor (prata, cobre, a cor da marca). Com ouro e sem dizer o que é, ela vira dinheiro: só deixe assim se for.

## A ordem do trabalho

1. **Que ideia fica?** Uma frase. Depois a história do pedido em 1 a 6 passos, sem pensar em peça.
2. **Uma peça por passo**, pela tabela: a que faz o verbo dele. Peça sem motivo não entra.
3. **Escreva a sequência em uma linha e olhe.** `chove`, `cresce`, `viaja`, `encosta`, `assina` é o caminho óbvio: só fique com ele
   se o pedido tiver as cinco ideias. Uma viagem pode abrir no globo; um resultado, nas colunas; um clube, no cartão.
4. **O tamanho sai da sequência:** cada cena dura do mínimo dela até mais uns 1,5 s. Um filme dá de 8 a 20 s. Mais longo pede mais
   ideias do pedido, nunca cena esticada.
5. `projeto trecho por --vazio <os segundos do seu filme>`, antes da tela.
   Depois `projeto tela nova viagem_3d --de estilos/animado/recursos/telas/viagem_3d --passo "<…>"` com os SEUS campos. O exemplo é
   de uma cafeteria inventada: nada dele vai para o cliente.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

Menos que o mínimo é recusado, com o número da cena. A mesma peça não vem duas vezes seguidas.

| `jeito` | O que faz | Serve para | Campos | Mínimo |
| --- | --- | --- | --- | --- |
| `ficha` | a ficha enorme gira e para de frente | abrir, um selo, um prêmio, uma novidade | título | 1,6 s |
| `chove` | as fichas caem no celular, e o número corre: até 30, caem exatamente as do `numero`; dinheiro ou mais que isso enche o pote | juntar, ganhar, receber | `rotulo`, `numero`, `selo`, `itens` (até 2 botões: `icone`, `texto`) | 2,4 s; vinda de fora do celular, 3,5 |
| `cresce` | o celular deita e as fichas viram colunas em 3D | crescer, comparar meses, dias ou lojas | `itens` (2 a 6: `texto`, `valor`), `rotulo`, `numero`, `selo` | 2,6 s |
| `lista` | as linhas entram uma a uma na tela | o que inclui, a agenda, os pedidos do dia | `itens` (1 a 5: `icone`, `texto`, `valor`), `rotulo`, `numero` | 2 s |
| `encosta` | o cartão sai da tela e encosta: uma linha nova e o número muda a cada toque | pagar, entrar, somar ponto, marcar presença | `itens` (1 a 5: `icone`, `texto`, `valor`), `numero`, `cartao`, `chip`, `aviso` | 2,9 s |
| `viaja` | a ficha voa de lugar em lugar num globo | de onde até onde, entrega, atender longe, filiais | `itens` (1 a 5: `texto`, `lat`, `lon`), `aviso` | 2,2 s; +0,8 por lugar depois do 2º |
| `assina` | a ficha para ao lado do nome | o fim | `palavra`, `linha` | 2 s; sempre a última |

- O título de cada cena: `palavra` (escura) e `destaque` (o fim, nas cores da marca), juntos até 34 letras. `linha` é a frase pequena.
- `numero`: como se lê (`"R$ 1.200,50"`, `"58 aulas"`). Só número do pedido ou da conta. Em `encosta` é o valor do FIM: os `valor`
  dos toques são somados até ele (`"+3"` soma, `"-R$ 12,00"` desconta).
- `selo`, numa cena, é a pílula colorida ao lado do número ("em dobro", "+12%"). O `selo` do cartão todo é o que vai cunhado.
- `aviso`: em `encosta` e `lista`, o recado curto na ilha do celular ("Pago"); em `viaja`, o que diz a etiqueta de quem chegou.
- `cartao`: o que está escrito no cartão. `chip: true` só se for um cartão de banco: sem ele é um cartão de sócio, de fidelidade, um crachá.
- `icone`: um da biblioteca. `lat` e `lon` em graus (sul e oeste negativos); confira os do lugar certo.
- No cartão todo: `selo`, `nome`, `letra`, `marca`, `acento`, `metal`, `papel`.
- Emendas que ganham algo a mais: `chove` e `cresce` (as mesmas fichas voam do pote para as colunas), `cresce` e `viaja` (a de cima
  da coluna mais alta sai voando), `encosta` e `assina` ou `ficha` (o cartão gira e vira a ficha).

## Pedidos diferentes, filmes diferentes

- **Um clube de café:** `chove` "Todo café conta.", `encosta` "Encoste e pronto.", `assina`. A ficha tem uma xícara, o metal é cobre.
- **Uma clínica que atende a distância:** `viaja` abre, com as três cidades de onde vêm os pacientes, `lista` com a consulta de
  amanhã, `assina`. A ficha é da cor da marca, com a logo.
- **Uma construtora:** só `cresce`, 4 s, as casas entregues por ano, no meio do vídeo em que o dono fala.
- **Uma corrida de rua:** `ficha` é a medalha, "Ela é sua.", `cresce` com os quilômetros de cada semana, `assina` com a data.

## O som

Cada peça já traz os seus, presos ao segundo dela. Não ponha outros por cima. **Um filme inteiro sem narração leva música sempre**,
mesmo que o pedido não fale dela: só sons soltos deixam buracos de silêncio. Fica sem só se ele disse que não quer. Leve e clara, a 40
ou 45 (`banco buscar --tipo musica`), com cada `em` num tempo forte dela (`batida` mede). Com narração, `fala:"…"` no `em` da cena põe a peça na palavra dita.

## Confira, em pé e deitado

- Alguém que nunca viu a marca diz o que a ficha é? Se parece dinheiro e não é, mude `selo` e `metal`.
- Leia a sequência: serviria para outra empresa trocando as palavras? Então refaça.
- Os nomes e os números da tela do celular se leem no celular de quem assiste?
- O título não passa por cima do objeto, e os lugares do globo estão onde deviam?
- Todo número na tela veio do pedido?
- `projeto ver` mostra a música? Sem ela, o filme não está pronto.
