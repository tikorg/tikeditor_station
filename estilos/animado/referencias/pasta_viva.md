# A pasta que se enche: muita coisa num lugar só

Abra quando o pedido fala de MUITA coisa junta: um acervo, um curso, um material que se entrega, uma biblioteca de modelos, os
documentos de um caso, tudo o que já vem incluído. Uma pasta engole o que a fala cita, uma coisa por palavra, estufa e brilha.
**Não é um filme pronto: são sete peças.** Você escolhe quais entram, em que ordem e com o quê. Se dois clientes recebessem a mesma
sequência com as palavras trocadas, um dos dois vídeos estaria errado.

Uma peça sozinha também serve: um cartão de 2 a 5 s no meio de um vídeo falado, de um documentário, de um anúncio.

## O que faz funcionar (vale em qualquer estilo)

- **A quantidade se vê antes de se ler.** Primeiro as coisas caem, uma a uma, depois vem o número. O número sozinho não convence.
- **Cada coisa entra na palavra dela.** A pessoa diz "certidões" e a certidão cai. O olho confirma o que o ouvido acabou de ouvir.
- **De longe para perto.** Muitas, muitas, muitas, e então UMA enche o quadro. O mergulho vale mais que qualquer seta.
- **Gordo e com peso.** A pasta dá um tranco a cada coisa que engole, e a última a faz pular. É isso que dá graça a um ícone.
- **Quem fala fica por perto.** Com uma pessoa, a tela mora na metade de cima e ela na de baixo; o quadro todo é só para a virada.

## O que é a pasta, para este cliente?

Decida isto antes de tudo. Ela é o lugar onde as coisas dele moram: o caderno de receitas, o prontuário, o portfólio, a mala, o
plano. `texto` é o nome que ELE usa, e `simbolo` um ícone do assunto, gravado na frente. O que cai dentro são coisas que existem e que
o pedido cita, nunca "Arquivo 1".

## A ordem do trabalho

1. **Que ideia fica?** Uma frase. Depois a história do pedido em 1 a 7 passos, sem pensar em peça.
2. **Uma peça por passo**, pela tabela: a que faz o verbo dele. Peça sem motivo não entra.
3. **Escreva a sequência em uma linha e olhe.** `enche`, `pastas`, `confere`, `folhas`, `assina` é o caminho óbvio: só fique com ele se o
   pedido tiver as cinco ideias. Quem escolhe entre muitas abre no `mural`; quem promete um método abre no `confere`; quem mostra
   diferença abre no `compara`.
4. **Há imagem do cliente?** Ela vai em `midia` (o id dela no projeto) e vale mais que ícone. Sem imagem, `icone` e `texto` nas
   cores da marca já ficam prontos: não gere imagem só para encher.
5. Sem narração, `projeto trecho por --vazio <os segundos do seu filme>` antes da tela. Com ela, os trechos primeiro.
   Depois `projeto tela nova pasta_viva --de estilos/animado/recursos/telas/pasta_viva --passo "<…>"` com os SEUS campos. O exemplo é
   de uma escola de pão inventada: nada dele vai para o cliente.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

Menos que o mínimo é recusado, com o número da cena. Uma cena acaba o que faz e espera: até uns 1,5 s além do mínimo está bom.

| `jeito` | O que faz | Serve para | Campos | Mínimo |
| --- | --- | --- | --- | --- |
| `enche` | cada coisa aparece na palavra dela e a pasta engole; no fim ela pula e brilha | juntar, incluir, guardar, receber | `texto` (o nome da pasta), `itens` (2 a 10, com `em`), `numero`, `linha` (só com `numero`) | 1,7 s + 0,45 por item |
| `pastas` | um clique, e ela vira uma grade de pastas; com `forte`, a câmera mergulha na escolhida | as partes de um curso, os setores, os assuntos | `texto`, `itens` (4 a 24, com `texto`), `forte`, `forteEm` | 2,3 s; com `forte`, 3 |
| `confere` | o certo pousa, o título chega, e cada linha escondida se revela marcada na palavra dela | um método, o que levar, o que foi feito | `texto`, `linha`, `itens` (2 a 9, com `em` e `texto`) | 1,6 s + 0,35 por item |
| `mural` | a câmera se afasta de uma imagem e mostra muitas; as recusadas levam ✕, e ela mergulha na que fica | escolher, testar muito, um padrão alto | `itens` (3 a 16), `forte` (a que fica), `forteEm`, `texto` (o nome embaixo dela; sem `forte`, uma frase sobre o mural) | 2,6 s; com `forte`, 4 |
| `folhas` | uma folha no meio, e dela saem muitas para os dois lados, com o número correndo | quantas aulas, páginas, modelos, casos | `numero`, `texto` (a palavra embaixo), `itens` (2 a 10: `texto`, `linha`, `icone` ou `midia`) | 2,8 s |
| `compara` | dois cartões do mesmo tamanho; o que vence acende e o outro perde a cor | antes e depois, rascunho e pronto, sem e com | `itens` (2: `texto` é a etiqueta, `midia` ou `icone`), `forte`, `forteEm` | 2 s |
| `assina` | as coisas voam para dentro, a pasta fecha, brilha e o nome chega | o fim | `texto` (o nome), `linha`, `itens` (até 8) | 2,6 s |

- `em` de um item (em `enche` e `confere`): a palavra dele, `fala:"certidões"`. Em `enche`, a partir de 0,4 s do começo da cena, com 0,4 s
  ou mais entre dois, e o último 1,2 s antes de ela acabar. Em `confere`, a partir de 1 s.
- `forte` é o `texto` de um item, igualzinho. `forteEm`: o segundo do clique ou do mergulho (`fala:"essa aqui"`), e o
  som dele. Obrigatório em `pastas` e `mural`: em `pastas`, de 2 s depois do começo até 0,5 s antes do fim; em `mural`, de 2 s até 1,2 s antes.
- `numero`: como se lê (`"140"`, `"320+"`, `"R$ 40 mil"`). Só número do pedido ou da conta.
- `icone`: um da biblioteca. `midia`: imagem ou vídeo do projeto; no mural só a do meio toca, as outras ficam paradas.
- `chao`, em cada cena: `escuro` (o padrão), `claro` ou `marca`. Sem ele, fica o da cena anterior. Muda quando muda o assunto.
- No cartão todo: `lugar`, `simbolo`, `marca`, `pasta`, `noite`, `papel`, `letra`, `logo`.
- A emenda que ganha algo a mais: `enche` e `pastas` (é a mesma pasta, cheia, que recebe o clique).

## Com a pessoa falando

`lugar: "metade"`: a tela fica na metade de cima (em pé) ou na da esquerda (deitado). A pessoa vai na outra: em pé
`projeto mudar <trecho> quadro=embaixo`, deitado `quadro=75,50,50,100`, com `foco` no rosto. A legenda mora na emenda, que a tela já deixa livre.
A frase que vira o vídeo pede a pessoa no quadro todo: acabe o cartão antes dela e comece outro depois. Num corte ou reel, alterne:
metade, pessoa inteira, cena no quadro todo, metade.

## Pedidos diferentes, filmes diferentes

- **Um curso de confeitaria:** `folhas` abre com as 60 aulas, `pastas` com os módulos e mergulho em "Recheios", `assina`.
- **Um escritório de advocacia:** com a dona falando, na metade: `confere` "5 documentos" na lista que ela dita, `enche` com o nome do processo.
- **Uma imobiliária:** `mural` com as fotos dos imóveis e mergulho na casa que combina, `compara` vazia e mobiliada, `assina`.
- **Um dentista:** só `compara`, 3 s, com o encaixe antigo e o novo, no meio do vídeo dele.

## O som

Cada peça já traz os seus, presos ao segundo dela. Não ponha outros por cima. Num filme inteiro a música entra sempre, a 40 ou 45 (com
voz, baixa): `banco buscar "<…>" --tipo musica`. Escolha pelo assunto, com o grave marcado, para o tranco da pasta cair nele.

## Confira, em pé e deitado

- O que cai na pasta é deste cliente, ou serviria para qualquer um? Troque "Vídeos" por "Vídeo da sova".
- Cada coisa cai quando é dita, e não antes?
- Leia a sequência: serviria para outra empresa trocando as palavras? Então refaça.
- O nome das pastas e das linhas se lê no celular?
- Todo número na tela veio do pedido?
- Na metade, o rosto está inteiro e nada passa da emenda?
