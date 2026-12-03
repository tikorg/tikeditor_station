# Os cortes da gravação num vídeo de vendas

Abra quando há recomeços, várias partes, uma gravação deitada, ou o cliente pede para cortar algo. O
pedido do cliente vale mais que tudo aqui. O passo a passo da ferramenta está no `AGENTS.md`, "Cortar uma
gravação". Aqui fica o que um vídeo de vendas pede.

## O que a ferramenta faz sozinha

- **Pausa**: um silêncio maior que `pausaMax`, confirmado no próprio som, fica com `pausaFica`. Ela nunca
  corta dentro de uma palavra: se não ouve silêncio, não corta.
- O começo antes da 1ª palavra e o fim depois da última saem. Fica um respiro.
- No fim (`cortar --trechos`) ela confere que nenhuma palavra sumiu sem estar marcada. Se algo não bate,
  ela para e não grava nada.
- Depois: `projeto trechos --de-cortes out/cortado/trechos.json`. Cada corte vira um trecho do projeto. O
  cliente desfaz um corte no editor, arrastando a ponta do trecho.

Um vídeo de vendas é falado sem pausas. Em `cortes-gravacao.json`:

| O pedido | `pausaMax` | `pausaFica` |
| --- | --- | --- |
| nada sobre pausas (o costume do vídeo de vendas) | 0,45 | 0,3 |
| "deixa mais corrido" | 0,35 | 0,2 |
| "deixa mais natural" | 0,7 | 0,45 |

## O salto em cada corte

Cada corte na mesma imagem dá um salto. Num vídeo de vendas são muitos.

- `projeto zoom alternar`: dois enquadramentos (1 e 1,1), um de cada lado de cada corte. O salto parece de
  propósito.
- Não use quando o pedido quer a imagem parada.
- Entre uma parte da gravação e outra o enquadramento também troca.

## Recomeços (você decide)

A busca lista em `recomecos` as mesmas palavras ditas duas vezes seguidas. Leia cada uma na fala impressa:

- **É recomeço** ("na sua loja… na sua loja, quem chama no WhatsApp"): `"cortar": true`. Sai a 1ª
  tentativa; fica a última.
- **É ênfase** ("muito, muito importante"), ou você não tem certeza: deixe `false`.

Um recomeço que ela não achou (a 1ª tentativa ficou pela metade, com outras palavras): acrescente em
`remover` `{ "parte": 1, "de": 12.30, "ate": 13.10, "motivo": "recomeço" }`, com os segundos DA PARTE (os
da fala impressa dela, não os do vídeo editado). Um trecho de mais de 14 palavras quase nunca é recomeço:
é fala, e fica. Depois rode `cortar --trechos` de novo e leia a fala que ficou.

## Várias partes

O cliente gravou em pedaços (`[Vídeo #1]`, `[Vídeo #2]`…).

- Passe todas, na ordem certa: `cortar entrada/<parte 1> entrada/<parte 2>`.
- A ordem é a do pedido, ou a dos números dos arquivos, ou a da fala (quem abre se apresenta, quem fecha
  faz a chamada). Nunca a ordem em que ele anexou.
- Uma parte com eco ou ruído: `som entrada/<parte>` faz a cópia limpa. Leva 1 a 2 minutos a mais.

## Gravação deitada (1920×1080)

- Num vídeo deitado (YouTube) a pessoa fica em tela cheia e os cartões vão para o lado livre ou para
  baixo.
- Num vídeo em pé (Reels, Feed) a imagem é recortada: `enquadrar --peca <id>` acha a pessoa e imprime as
  linhas do enquadramento.
- Confira nos quadros (`frame --peca <id> --folha`): o rosto não ficou cortado nem coberto pelos cartões.

## Nunca

- Nunca corte uma frase dita uma vez só, nem para o vídeo caber num tempo. O cliente pediu "3 minutos" e a
  fala tem 4: o vídeo fica com 4 e a resposta diz isso.
- Nunca mude a ordem das frases.
- Na resposta, diga o que saiu (pausas, recomeços) e quanto o vídeo ficou. Nunca diga que mudou o que ele
  falou.
