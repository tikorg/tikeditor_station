# Conferir a volta e o que o cliente baixa

Abra depois de montar o cartão, antes de responder, e numa edição.

## Medir: `frame --peca <id> --laco`

Leva segundos. Grava em `quadros/` uma folha: um quadro a cada poucos, em 240 px (o tamanho da figurinha
no celular), sobre um xadrez (o transparente aparece), e no fim o último quadro ao lado do primeiro.

Abra a folha e confira pelo `GOSTO.md`, de cima para baixo. Ele também imprime linhas medidas:

| A linha | O que fazer |
| --- | --- |
| `Emenda (…): … Não pula.` | Nada. |
| `A emenda pula: …` | O último quadro não volta ao primeiro. Termine a volta em repouso, na pose e no lugar do segundo 0. O último movimento é um que termina em repouso (`respirar`, `pousar`, `assentar`) e acaba no fim do cartão. A última troca volta à pose do segundo 0. |
| `O desenho encosta na borda (…)` | A figurinha corta ali. A frase diz quantos px há livres do outro lado: MOVA o personagem para lá (`campos.centro` para os lados, `campos.pe` para cima e para baixo) e meça de novo. Só se depois de mover ainda encostar, diminua `altura` (de 20 em 20) ou `pulo`, ou afaste o efeito. |
| `Não há nada desenhado em …` | Uma pose que não entrou no projeto (`projeto midia por`), ou um trecho da volta sem pose. |
| `O primeiro quadro está vazio` / `mostra N%` | A peça começa no desenho completo: o cartão entra no segundo 0 com `--entra corte`, e a volta começa e termina com tudo na tela. |

## A figurinha: `frame --peca <id> --figurinha`

Faz o mesmo teste do arquivo que o cliente baixa, sem gravar arquivo. O número que ele diz é o que o
cliente vai ter.

| A linha | O que fazer |
| --- | --- |
| `Figurinha (…): 291.670 de 500.000 bytes, … Cabe` | Nada. |
| `Figurinha (…): … (8,33 por segundo) …: picotada.` | Coube, mas com menos quadros por segundo o gesto sai aos trancos. Trate como não coube: os mesmos passos, até "Cabe" com 12,5 por segundo. |
| `Figurinha (…): NÃO CABE, …` | Faça caber pelo `GOSTO.md` ("Caber na figurinha"), um passo por vez, e teste de novo até "Cabe". O cliente não conseguiria baixar. |

Teste a figurinha de novo depois de QUALQUER mudança no cartão. Só responda com "Cabe".

## O que o cliente baixa

Da mesma peça, no editor:

| Arquivo | O que é |
| --- | --- |
| GIF | 480×480, sobre um fundo liso: a cor do `--fundo-do-gif` da peça (branco quando a peça não diz outro). O 1º quadro é a capa da peça. |
| Figurinha | A do WhatsApp: 512×512, sem fundo, até 500.000 bytes. Mostra 12,5 quadros por segundo e abre no quadro do `--primeiro` da peça. |
| Vídeo | 1080×1080, a volta, sem som. |

Para o Stories (1080×1920, o quadrado no meio): `projeto peca copiar <id> --formato reels`.
Na resposta diga onde usar cada um: a figurinha no WhatsApp, o GIF, o vídeo no story.

## Vários gestos pedidos

"Um pacote de figurinhas": uma peça por gesto, no mesmo projeto. As poses que servem a dois gestos são
feitas uma vez só. O gesto que o pedido põe primeiro vai primeiro.

## Edição

Leia o `HISTORICO.md` e o cartão como está (`projeto ver`). Mude só o que o pedido pede.

| Pedido | O que fazer |
| --- | --- |
| Mais rápido, mais devagar, mais vezes, outro ritmo | Só o cartão (`trocas`, a duração). Meça a volta, teste a figurinha. Nenhuma imagem nova. |
| Sem sombra, sem confete | Só o cartão (`sombra`, `efeitos`). |
| Outro gesto com as poses que já existem | Só o cartão. |
| Um gesto que pede uma pose nova | `poses.md` só para ela; as que existem ficam. |
| Uma pose ficou estranha | Refaça só ela (`poses.md`). |
| Outro personagem | Tudo de novo a partir da base (`personagem.md`). |

As poses que não mudaram ficam como estão: nunca gere de novo o que o cliente não pediu.
