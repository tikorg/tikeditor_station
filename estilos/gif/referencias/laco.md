# Um GIF sem personagem: o laço

Abra quando o GIF não tem personagem: uma frase ("Bom dia!", "Agendado!"), um selo ("Garantia de 30 dias"), um
número ("+500 pacientes"), um aviso. O que o `SKILL.md` diz da volta, da figurinha, do primeiro quadro e dos
quadros pares vale igual aqui. A logo que se mexe é do estilo Logo, não daqui.

## Como um profissional faz

- **Um laço não entra nem sai: ele dá a volta.** O cartão vai do segundo 0 ao fim da volta, `--entra corte
  --sai corte`. Ele fica inteiro na tela o tempo todo, e uma ênfase chama a atenção uma vez por volta. Uma
  entrada ou uma saída deixa quadros sem nada (a figurinha pisca vazia a cada volta) e a emenda pula.
- **Uma ideia por volta.** Uma frase, um selo, um número. Duas ideias são duas peças.
- **O repouso é a peça inteira e legível.** É a capa e onde o WhatsApp para: a frase completa, o selo inteiro.
- **A volta: repouso, a batida, repouso.** O repouso é o maior pedaço (o tempo de ler). Numa volta de 2,4 a
  3,2 s a ênfase começa entre 0,8 e 1,4 s: dá para ler antes, e ela termina antes do fim.
- **Lê-se pequeno.** A figurinha aparece com uns 240 px no celular: até 3 ou 4 palavras.
- **Grande no quadro.** Uma tela nasce do tamanho de um cartão sobre um vídeo: num GIF ela fica pequena (o
  selo ocupa metade da largura; uma frase curta no `cartao`, um quinto, e não se lê em 240 px). Aumente
  `tamanho` até a peça ocupar quase toda a largura: o selo perto de 140, uma frase curta no `cartao` perto de
  350. Deixe folga para a ênfase crescer (`bater` cresce 20%, `pulsar` 10%): o selo em 160 com `bater`
  encosta na borda, e o `frame --laco` avisa.
- **Sem som, sem câmera.** Quem se mexe é a peça.

## A ênfase: qual para quê

Cada uma sai do repouso e volta exatamente a ele, então a volta fecha sozinha. Uma por cartão.

| `enfase` | O que faz | Dura | Serve para |
| --- | --- | --- | --- |
| `bater` | cresce, passa do tamanho e assenta | 0,6 s | "Agendado!", um selo que carimba, uma conquista |
| `pulsar` | cresce 10% e volta | 0,6 s | um aviso, um preço, um botão |
| `balancar` | pende para um lado e para o outro | 0,8 s | um "oi", um convite, algo leve |
| `tremer` | treme no lugar | 0,6 s | urgência: "Últimas vagas", "Só hoje" |
| `girar` | dá uma volta inteira | 0,8 s | um selo redondo, um ícone, uma moeda |
| `piscar` | apaga e acende duas vezes | 0,6 s | um alerta, "Ao vivo", "Novo" |
| `quicar` | dois pulinhos | 0,8 s | alegria, um "Bom dia!", um "Obrigado" |
| `brilho` | uma faixa de luz atravessa a peça parada | 0,8 s | um selo de garantia, um prêmio, algo que vale |

Sem pedido de um jeito: `bater` num selo ou numa conquista, `pulsar` num aviso, `quicar` num cumprimento.

## O que serve da biblioteca

```
projeto peca nova --formato quadrado --fundo transparente --saida gif --nome "Garantia"
projeto trecho por --peca garantia --vazio 3.2
projeto cartao por --peca garantia --tela selo --em 0 --ate 3.2 --entra corte --sai corte --tamanho 140 --campos '{"texto":"Garantia de 30 dias","icone":"clock"}'
projeto mudar <cartão> enfase=brilho@1.2
frame --peca garantia --laco
frame --peca garantia --figurinha
```

- As telas: `selo` (uma garantia, uma condição) e `cartao` (uma frase curta, um número escrito: "+500
  pacientes"). Os campos de cada uma: catálogo. Uma tela que conta ou escreve com o tempo (`numero`, `destaque`,
  `lista`, `digitado`) não volta ao segundo 0: no fim da volta ela está pronta e no começo ainda não, e a emenda
  pula.
- `enfase=<tipo>@<segundo do vídeo>`; `enfase=<tipo>` sozinho põe no meio do cartão; `enfase=null` tira. A
  ferramenta recusa uma ênfase que sai do cartão.
- Uma tela que enche o quadro não leva ênfase.

## Antes de responder

- `frame --laco` diz "Não pula", nada encosta na borda e o primeiro quadro está completo.
- `frame --figurinha` diz "Cabe" (um selo com ênfase fica entre 30.000 e 70.000 bytes).
- Na folha, a frase se lê em 240 px e ocupa quase toda a largura.

## Numa edição

| Pedido | O que fazer |
| --- | --- |
| "Mais chamativo", "outro movimento" | Outra ênfase (`projeto mudar <cartão> enfase=…`). O mesmo repouso. |
| "Mais rápido", "mais devagar" | A duração da volta e onde a ênfase cai. |
| "Outra frase" | Só o texto. Confira se ainda se lê pequeno e se ainda cabe. |
| "Que entre", "que suma no fim" | Pode, porque o cliente pediu: `--entra`, `--sai` (e `entraDur=0.2` a `0.8`, `saiDur=…`). Ponha a capa (`--primeiro`) num segundo com a peça inteira. |
