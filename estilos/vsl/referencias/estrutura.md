# A estrutura de um vídeo de vendas

Um vídeo de vendas leva quem assiste de "isso é comigo" até "vou chamar". A ordem clássica
de uma venda. A fala do cliente decide quais capítulos existem: você só marca onde cada um começa.

| # | Capítulo | O que a fala faz | O que vai na tela |
| --- | --- | --- | --- |
| 1 | **Gancho** (o tema) | Chama quem tem o problema: "Dono de loja, esses são os 3 erros…", "Se você mora de aluguel, a lei mudou…", "Se a dor nas costas te acorda…" | Frase-chave (`destaque` com `palavras`) no 1º segundo. Sem pílula de capítulo; o título do capítulo 1 é o TEMA do vídeo ("Os 3 erros da loja"). |
| 2 | **O problema** | A dor de quem assiste, no dia a dia. | `lista` com `umPorVez` quando ele lista ("primeiro… segundo…"), senão uma frase-chave. |
| 3 | **Por que acontece** | A causa: o que ninguém explicou. | Frase-chave com o destaque na causa. |
| 4 | **A solução** | O produto, o serviço, o curso, o app: o que é e para quem. | `chips` com o que ele cita, ou frase-chave. Se ele explica as etapas: lâmina `metodo`. |
| 5 | **A prova** | Fatos: números com fonte, como funciona, tempo de experiência, dado do próprio negócio. Depoimento só se o cliente mandou. | `numero` (sobre a pessoa) ou lâmina `prova`, sempre com a fonte. |
| 6 | **A oferta** | O que a pessoa recebe: o produto (o bolo de 2 kg, a caixa com 6 garrafas), o acesso ao curso, o serviço (o corte, a revisão do contrato, a consulta), o que vem junto (a entrega, o suporte). | Lâmina `oferta`: um item por coisa dita, cada um na palavra. |
| 7 | **Condição ou garantia** | Só se o cliente deu (no pedido, nos anexos, no CONTEXTO): "entrega no mesmo dia", "acesso por 1 ano", "7 dias para pedir o dinheiro de volta", "atende pelo convênio X". | `selo`. Sem isso, o capítulo não existe. |
| 8 | **A chamada** | O que fazer agora: comprar, encomendar, se inscrever, chamar no WhatsApp, clicar no link, agendar. | `fechamento` com `forma: "sobre"` (o botão sobre a pessoa) e a tela final (`fechamento` cheia). |

## Como encaixar a fala

1. Leia a fala inteira (`projeto falas`), uma vez, antes de decidir.
2. Para cada capítulo que a fala tem, ache a PRIMEIRA frase dele e copie 2 a 4 palavras do começo
   dela, exatamente como estão na transcrição: `{ "titulo": "O problema", "em": "fala:\"primeiro não saber\"" }`.
3. A fala nem sempre segue a ordem da tabela. Siga a ordem da FALA: um capítulo de prova antes da
   solução é um capítulo de prova antes da solução. Dois trechos do mesmo assunto separados viram dois
   capítulos com nomes diferentes ("A prova", "Como funciona").
4. De 4 a 8 capítulos num vídeo de 2 a 4 min. Capítulo de menos de 8 s não vale um capítulo: junte com
   o vizinho.
5. A chamada é a última frase em que ele diz o que fazer ("é só clicar…", "encomende pelo WhatsApp…",
   "garanta a sua no link…"). Uma chamada no meio da gravação (ele gravou partes de vídeos diferentes)
   fica sem cartão.

## O ritmo na tela

- Um cartão em cada ideia que vende; nunca mais de 14 s só com a pessoa.
- Cada capítulo novo: a pílula do capítulo (1,7 s, da tela `capitulos`), depois o cartão do assunto.
- Lâminas nos momentos de prova, de método e de oferta; o resto sobre a pessoa.
- O vídeo inteiro fica entre 50% e 85% do tempo com algo na tela (some você: nada mede isso).
