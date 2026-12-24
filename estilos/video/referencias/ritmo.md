# O ritmo e a estrutura

Abra sempre, quando for fazer a lista dos trechos, antes de pôr qualquer coisa. É como um editor decide o que entra, a
cada quanto tempo e em que ordem. **O pedido manda**: "bem calmo, só eu falando", "bem dinâmico", "igual ao
vídeo que mandei", "sem imagem de banco" valem mais que tudo aqui. Sem pedido, o ritmo sai da fala e do
lugar onde o vídeo vai passar.

## O que um editor faz com uma fala que explica

Ele acha a estrutura da fala e mostra essa estrutura na tela. Quem assiste sabe onde está, o que veio e o
que vem.

1. **Os capítulos.** Quase toda explicação tem perguntas que ela responde, ditas ou não ("por que cai?",
   "como corrigir?", "quanto tempo usar?"). Cada capítulo pode abrir com a tela `pergunta`, com as
   palavras da pessoa. É o que segura quem assiste de um assunto para o outro.
2. **O que se enumera, monta.** Causas, sintomas, passos, quem pode e quem não pode: a tela pelo que os itens
   são (a tabela do `SKILL.md`: `cartas`, `chips`, `lista`, `rabisco`). Cada item acende na palavra em que é
   dito. Um dado no meio deles (a dose, o prazo) e um mito que a pessoa desmente ganham a tela deles.
3. **A frase que tem que ficar**, a conclusão do capítulo: `destaque`. Poucas no vídeo, uma por capítulo
   no máximo.
4. **O que dá para ver**: uma imagem de apoio (`referencias/apoio.md`).
5. **O trecho em que nada disso cabe** (uma história, uma opinião, um "olha, o que eu vejo no
   consultório…"): a pessoa sozinha, e uma troca de enquadramento para o quadro não ficar parado
   (aproximar na frase forte, `referencias/enquadramento.md`, forma 3).

Nem toda fala tem tudo. Uma fala sem perguntas não ganha `pergunta` inventada; uma história não ganha lista.

## O vídeo que o Cliente A publicou (11-09), medido

10 min 40 s, gravação deitada para o YouTube. É um exemplo de um vídeo que explica, não a regra:

- 6 capítulos, cada um aberto por uma `pergunta` ("Por que a testosterona cai?", "Como corrigir a
  testosterona baixa?", "E onde entra o clomifeno?", "Em quais casos pode funcionar?", "O que esperar do
  clomifeno?", "Quanto tempo usar?"), de 4 a 6 s cada, saindo quando a resposta ganha tela.
- Uns 30 cartões no total: listas e pílulas montando item a item, 5 destaques com a conclusão ("se a
  fábrica funciona", "mas pode devolver qualidade de vida"), um QR da consulta no primeiro minuto e o QR
  da comunidade nos últimos 25 s.
- Uns 15 apoios de 4 a 8 s, um a cada 30 a 50 s, cada um mostrando a coisa do cartão ao lado: comprimidos
  na abertura, um homem dormindo depois da lista de sintomas com "cansaço", uma barriga antes de
  "obesidade", um casal de mãos dadas depois de "quer preservar a fertilidade", uma academia depois de
  "após esteroides".
- A pessoa sozinha, sem cartão nem apoio, só 5 ou 6 vezes, de 6 a 14 s cada, sempre com uma aproximação.
- Uns 45 cartões e apoios em 640 s: um novo a cada 14 s, em média, fora os itens que acendem dentro dos
  cartões.

## A cada quanto tempo

- **YouTube, vídeo que explica (5 a 15 min):** a pessoa sozinha no quadro menos da metade do tempo; uma coisa
  nova a cada 6 a 12 s (uma tela cheia, um cartão no meio com ela desfocada atrás, um item que acende, uma troca
  de enquadramento). Um cartão pode ficar enquanto os itens dele acendem; o que cansa é o quadro igual por mais
  de 20 s. O rosto volta depois de uma ou duas telas cheias: rosto, tela, rosto; nunca o vídeo inteiro coberto.
- **Reels e Feed (15 a 90 s):** uma coisa nova a cada 2 a 4 s: um corte de enquadramento, um apoio curto,
  um cartão de uma linha. A primeira já no primeiro segundo. **O rosto fica nítido e à vista pelo menos metade do
  tempo**: a coisa nova quase sempre entra COM a pessoa no quadro (embaixo do rosto, em cima da cabeça, um corte de
  enquadramento), e depois do que a tira do quadro ela volta.
- **Uma conversa, um depoimento, uma história:** menos. A pessoa é o assunto: aproximações nas frases
  fortes, um apoio quando ela cita uma coisa que dá para ver, quase nenhum cartão.
- **A fala, num vídeo curto (Reels, Feed, Shorts):** um pouco mais rápida, de 1,1 a 1,2×, sem pedido de outro jeito. Um
  editor de reels de autoridade, medido palavra a palavra contra a gravação crua, tocou a fala a 1,16×: com os
  mesmos cortes e as mesmas pausas, o vídeo dele tinha 1:24 e o nosso 1:37. Depois dos cortes, na lista inteira:
  `projeto trechos --de-cortes out/cortado/trechos.json --velocidade 1.15` (o som vai junto, o tom da voz fica o
  mesmo). Fica em 1 quando o pedido quer calma ou "natural", numa conversa ou depoimento, num vídeo longo do
  YouTube, quando a pessoa já fala rápido, e **quando o `ANEXOS.md` diz que o vídeo já saiu de um editor de vídeo**
  (CapCut, InShot…): ele pode já vir acelerado, e acelerar de novo deixa a fala corrida (o reel do Cliente A,
  11-27). Só acelera esse vídeo se o pedido pedir. Diga na resposta: "acelerei um pouco a fala".
- **Um vídeo de venda:** a estrutura dele é outra (problema, causa, solução, prova, oferta, chamada); a skill de vídeo de vendas, se o pedido a tiver, conta mais.

## Como fazer a lista dos trechos

1. Leia a fala inteira e marque as perguntas (ditas ou implícitas): são os capítulos.
2. Dentro de cada capítulo, marque o que se enumera, a conclusão, o que dá para ver, o que é história.
3. Escreva a lista na ordem da fala: "0:00–0:12 abertura: o @, um apoio do assunto · 0:28–0:44 o que é o
   remédio: chips com 4 itens · …". Cada linha com o motivo.
4. Olhe os buracos: um trecho de explicação de mais de 20 s sem nada novo (o `projeto conferir` avisa os de 25 s).
   Ali cabe um item, um apoio ou uma aproximação. Se nada ali tem motivo, deixe: enfeite é pior que nada.
5. O código fica, a tela muda: as perguntas sempre na `pergunta`, os cartões sempre no mesmo lugar, os apoios
   sempre entrando do mesmo jeito; quem assiste aprende o código e lê mais rápido. Mas a tela de cada cartão
   sai do que a frase faz, e a mesma caixa voltando cansa como o quadro parado: releia a lista, e duas
   seguidas da mesma tela, ou uma tela em mais de um terço dos cartões, pedem outra olhada na frase.

## Nunca

- Tela sem motivo na fala, para encher.
- Duas coisas novas no mesmo quadro (um cartão entrando junto com um apoio): uma de cada vez. Na troca de
  seção, a imagem no respiro e o cartão na palavra-chave (`referencias/transicoes.md`, "Os três tempos").
- Mudar a ordem da fala ou cortar uma frase dita uma vez só para o ritmo ficar melhor.
