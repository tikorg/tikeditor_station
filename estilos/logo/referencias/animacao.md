# A logo animada

Abra quando o pedido quer a logo se mexendo: "logo animado", "animação do logo", "logo em gif",
"figurinha da logo", "vinheta", "anima a minha logo". O pedido manda: se ele descreve o movimento, siga o
dele.

## De onde vem a logo

| A conta | O pedido | O que animar |
| --- | --- | --- |
| não tem logo | qualquer um | a logo primeiro (`projeto logo montar`), a animação por último, com `--logo <peça>` |
| tem logo | pede uma logo nova, ou mudar a logo | a logo nova, com `--logo <peça>` |
| tem logo | "anima a minha logo", "vinheta com a minha logo" | a logo da conta como ela é: `projeto logo animar` sem `--logo` |

Nunca redesenhe a marca para animar. Nem vetorizar a logo da conta, nem mudar cor ou fonte.

## Qual peça animar

- `--logo <a peça vertical>`: enche o quadrado. É a de costume para GIF e figurinha.
- A horizontal fica fina e larga no quadrado: só quando o pedido pede a logo deitada.
- O ícone: só o símbolo, quando o pedido pede "só o símbolo".
- O desenho encosta na borda (`frame --peca <id> --laco` diz)? Troque a horizontal pela vertical ou pelo
  ícone, ou diminua: `projeto mudar <cartão> tamanho=85`.

## Os dois movimentos

- **`pulo`**: parada → o símbolo agacha (aperta até 8%) → pula → cai e aperta → assenta → o brilho passa →
  parada. O nome fica parado. Da logo da conta: ela pula inteira, sem apertar, com um quique pequeno no fim.
- **`entrada`**: a logo inteira → o nome some na direção do símbolo e o símbolo encolhe até um ponto
  (nunca some de todo: nenhum quadro vazio) → o símbolo volta, passa um pouco do tamanho e assenta → o
  nome aparece do lado do símbolo (à direita na horizontal, embaixo na vertical) → parada até o fim. Da
  logo da conta: ela encolhe e volta inteira.

O achatamento é só do símbolo. O nome nunca é esticado num eixo. O brilho passa só por cima do desenho.

## Os campos

O laço de um GIF ou figurinha, do zero:

```
projeto peca nova --formato quadrado --fundo transparente --saida gif --nome "Logo animada"
projeto trecho por --vazio 2.4
projeto logo animar --movimento pulo --logo <a peça vertical da logo> --em 0 --ate 2.4 --x 50 --y 50
frame --peca logo-animada --laco
frame --peca logo-animada --figurinha
```

| O que decidir | Onde | De costume |
| --- | --- | --- |
| de onde vem a logo | `--logo <peça>`; sem ele, a logo da conta | a peça vertical deste projeto |
| o movimento | `--movimento pulo` ou `entrada` | `pulo` para "logo animado", "gif da logo"; `entrada` para "vinheta", "a logo aparecendo" |
| a duração | o trecho vazio e o `--ate` do cartão, iguais | 2,4 s no pulo, 2,8 s na entrada; sempre de 2 a 3 s |
| o fundo | `--fundo` da peça | `transparente` (figurinha); branco ou o tom mais claro da marca (GIF, vídeo) |
| o brilho | `projeto mudar <cartão> campos.brilho=false` | ligado no pulo, desligado na entrada; desligado numa logo de fundo cheio |
| a versão de cor | `projeto mudar <cartão> campos.slide=<nome do slide>` | a primeira (fundo claro); `…-fundo-escuro` sobre fundo escuro |
| o lugar e o tamanho | `--x 50 --y 50`, `--tamanho` | no meio; o desenho e o pulo cabem com folga, sem tocar a borda |

O cartão vai do segundo 0 ao fim da peça e entra de corte (o comando já põe): o primeiro quadro é a capa.

O pedido pede várias animações (um pulo e uma entrada)? Uma peça para cada.

## Laço ou assinatura

| | GIF e figurinha (laço) | Assinatura no fim de um vídeo |
| --- | --- | --- |
| Como | `projeto logo animar … --em 0 --ate <a volta>` numa peça `--saida gif` | o cartão `logo_animado` com `modo: "assinatura"` |
| Quantas vezes | repete | toca UMA vez |
| Começa | na logo inteira, parada (o WhatsApp para no 1º quadro; ele é a capa) | no `pulo`, na logo parada; na `entrada`, do ponto: a logo se forma na frente de quem assiste |
| Termina | na logo inteira, parada, igual ao 1º quadro (a emenda não pula) | na logo inteira, parada por cerca de 1 s |
| Duração | a volta: 2 a 3 s (2,4 no `pulo`, 2,8 na `entrada`) | a volta mais 1 s parada (uns 3,5 s) |

A assinatura num vídeo: `projeto cartao por --tela logo_animado --em <t> --ate fim --lado centro --campos
'{"movimento":"entrada","modo":"assinatura","peca":"<a peça da logo>"}'`. O cartão dura a volta mais 1 s.

A assinatura fica inteira no fim do vídeo. Nunca corte o fim dela: o que vale é a logo parada.

## O fundo

- Figurinha: `--fundo transparente`.
- GIF e vídeo: branco ou o tom mais claro da marca.
- Fundo escuro só quando o pedido pede. Aí use a versão de letra clara: `projeto mudar <cartão>
  campos.slide=vertical-fundo-escuro`.
- A figurinha é a mesma animação sem fundo. O nome branco da versão escura some numa conversa clara do
  WhatsApp. Se o pedido pediu fundo escuro e figurinha, diga isso na resposta.

## Conferir

`frame --peca <id> --laco` e depois `frame --peca <id> --figurinha`. Abra a folha e confira pela lista do
`GOSTO.md` ("O logo animado"). Errado: mude o cartão. No máximo 3 voltas.

| A linha | O que fazer |
| --- | --- |
| "Não pula." | Nada. |
| "A emenda pula" | O cartão vai do segundo 0 ao fim da peça, com a duração de UMA volta. |
| "O desenho encosta na borda" | "Qual peça animar", acima. |
| "Cabe" | Nada. |
| "picotada" ou "NÃO CABE" | `GOSTO.md`, "Caber na figurinha". Um passo por vez. |

## Numa edição

| O pedido | Faça |
| --- | --- |
| "anima o logo" numa logo já pronta | uma peça nova de GIF com `projeto logo animar --logo <peça>` |
| outro movimento | `projeto mudar <cartão> campos.movimento=entrada` |
| sem brilho | `projeto mudar <cartão> campos.brilho=false` |
| mais rápido, mais devagar | a duração do trecho e do cartão (de 2 a 3 s) |
| outro fundo | `projeto peca mudar <id> --fundo "<cor>"` |
| mudou a logo (cor, fonte, símbolo) e há animação | nada a mais: a animação usa a peça da logo e muda junto. Olhe o laço de novo |
| "tira a animação" | `projeto peca tirar <a peça do GIF>` (ou `projeto tirar <cartão>` na assinatura) |
