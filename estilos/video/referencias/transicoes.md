# Passar de uma coisa para outra

Abra quando for decidir como um apoio entra e sai, como uma seção ou um capítulo muda, como o vídeo começa e
acaba. **O pedido manda**: "sem efeitos", "transições suaves", "igual ao vídeo que mandei" valem mais que tudo
aqui. Se ele mandou seguir um vídeo, olhe como ali se passa de um plano para o outro (`ffmpeg -ss <s> -i
<referência> -vf fps=30,tile=6x2 -frames:v 1 out/passagem.jpg` em volta de uma troca) e faça igual.

## Corte seco dentro da ideia, passagem na troca

- **Dentro de uma ideia, corte seco.** Ninguém nota um corte bem posto. Todo mundo nota um efeito sem motivo.
- **Quando a ideia ou a seção muda, uma passagem.** Um vídeo inteiro só de corte seco fica chapado: imagem,
  cartão e voz trocam juntos e nada marca que o assunto virou (dono, 2026-11-18, de um Reels assim: "não tem
  efeito nenhum"). A troca de seção é onde a passagem diz algo: o swipe dá energia, o filme queimando dá
  estilo, a luz dá calor, o dissolver mostra o tempo passando. Um Reels de 30 a 60 s tem de 2 a 4.
- **Onde cortar:**
  - **Na frase.** A imagem muda quando a ideia muda, nunca no meio de uma palavra.
  - **No respiro.** Numa fala, é a pausa depois da frase.
  - **No movimento.** No meio de um gesto (uma mão que pega, uma porta que abre): o movimento atravessa o corte e
    o olho não vê a emenda.
- **Quando um efeito é pior que o corte:**
  - num assunto sério (diagnóstico, risco, doença);
  - dentro de uma mesma ideia;
  - em cima de uma palavra forte;
  - quando atrasa a voz;
  - quando as duas imagens já se ligam (o mesmo movimento, a mesma direção).

## A troca de seção: o respiro e os três tempos

Um vídeo de "3 riscos" tem três seções. A troca entre elas é onde o vídeo respira.

- **O respiro.** Cada frase da `voz` já termina com uma pausa curta (0,2 s). A última frase de uma seção leva
  uma maior: `voz "<frase>" --trecho --pausa 0.7` num Reels, `--pausa 1` no YouTube. Numa gravação, não deixe o
  `cortar` encurtar a pausa da troca de seção para menos de 0,6 s.
- **Os três tempos, nunca no mesmo quadro.** A imagem, a voz e o cartão têm cada um a sua hora:
  1. A imagem velha fica um pouco depois da última palavra. A ideia assenta.
  2. A imagem nova entra no respiro, uns 0,15 a 0,25 s (4 a 8 quadros) antes da 1ª palavra:
     `--em 'fala:"O segundo"-0.2'`.
  3. O cartão novo entra na 1ª palavra ou, melhor, na palavra-chave da seção (`--em 'fala:"cola"'`). O
     cartão velho sai antes da imagem velha (`--ate` uns 0,15 s antes). Só o cartão: a imagem nunca.
- **A imagem cobre o respiro inteiro.** A velha vai até a nova, sem buraco: o `--ate` da velha é o mesmo
  segundo do `--em` da nova (`--ate 'fala:"O segundo"-0.2'` na velha e `--em 'fala:"O segundo"-0.2'` na
  nova). Um vão de 0,15 s entre duas imagens é o fundo ou a pessoa parada piscando no meio da troca (o
  `projeto conferir` diz ERRO e dá o comando).

**Exemplo (Reels de riscos, do risco 1 ao risco 2):**

1. 12,40 s: acaba "…pela raiz." (a última palavra do risco 1, dita com `--pausa 0.7`).
2. 12,40 → 12,87 s: a imagem do risco 1 continua.
3. 12,87 s: **corte seco** para a imagem do risco 2 (outra pessoa, outro lugar).
4. 13,10 s: a voz diz "O segundo risco…" (a imagem chegou 0,23 s antes).
5. Na palavra "cola": o cartão "Segundo risco · Cola e queratina" entra.

## Dois apoios seguidos

- **Nunca a mesma pessoa, o mesmo lugar ou a mesma série do banco em dois apoios seguidos.** Duas tomadas
  quase iguais do mesmo assunto parecem um pulo (jump cut), não uma escolha. Mesmo autor no banco (o
  `.licenca.json`), a mesma moça, a mesma blusa, a mesma cozinha: troque um deles.
- Mesmo assunto, então outro tamanho de plano: aberto → fechado.
- O jump cut só funciona para encurtar quem fala para a câmera (os pedaços bons de uma tomada, colados), e fica
  de propósito com `projeto zoom alternar` ou coberto por um apoio.

## As passagens, e como fazer aqui

Cada uma é `--entra <passagem>` ou `--sai <passagem>` num `projeto sobre por` (ou num cartão). 30 quadros = 1 s.

| passagem | o que diz | combina com | dura | som | quanto |
| --- | --- | --- | --- | --- | --- |
| `corte` | nada: só a troca | tudo, sempre | 0 | nenhum | o padrão |
| `esmaecer` | calma, lembrança | depoimento, assunto delicado | 0,4 s | nenhum | à vontade num vídeo calmo |
| `dissolver` | uma coisa vira a outra, o tempo passou | antes e depois, tratamento ao longo do tempo, assunto sério | 0,4 s | nenhum | só entre duas imagens que enchem o quadro |
| `empurrar` | a próxima coisa | YouTube longo, em todos os apoios | 0,2 s | sopro baixo (vem sozinho) | um jeito só no vídeo |
| `viagem` / `descida` (o *swipe*) | energia, "e agora isto" | Reels animado, troca de seção | 0,35 s | sopro (vem sozinho) | no máximo 1 a cada 10–15 s |
| `soco` | ênfase, "olha isto" | a palavra forte, a virada | 0,3 s | sopro no corte | poucas no vídeo |
| `clarao` | virada, revelação, a boa notícia | a virada, um antes→depois | 0,33 s | sopro no corte | 1 ou 2 no vídeo |
| `preto` | fim de capítulo, o tempo passou | YouTube longo, assunto sério, o fim do vídeo | 0,47 s | nenhum | só nas trocas de capítulo |
| `queimado` (filme queimando) | analógico, memória, estilo | Reels de estilo de vida, academia, história pessoal | 0,5 s | sopro no corte | no máximo 1 a cada 15–20 s |
| `luz` (luz vazando) | calor, esperança | depoimento, resultado, a boa notícia | 0,8 s | nenhum | idem |

- **`dissolver`** é entre duas imagens que enchem o quadro: a segunda com `--entra dissolver` no segundo exato em
  que a primeira acaba (`--sai corte`). A segunda aparece por cima da primeira, sem a pessoa entre as duas. Sobre
  a pessoa (sem imagem antes), ele é um `esmaecer`.
- **`preto`, `queimado`, `luz` e `clarao`** cobrem um corte seco: o bloco entra (ou sai) no corte e o véu, por
  cima de tudo, esconde a emenda. O mais forte do véu cai no quadro do corte. Ponha esse corte no respiro, nunca
  sob uma palavra (o `preto` cobre 0,47 s: o respiro da seção precisa caber nele).
- **Nunca**: giro, glitch, cortina, íris, cubo, página virando, estrela. É "transição de PowerPoint". Se o
  pedido ou a referência pedir uma que não está na tabela, diga na resposta o que fez no lugar.

## As regras

- **Um efeito quer dizer alguma coisa.** Mudou a seção, passou o tempo, virou o assunto. Sem isso, corte.
- **Poucos jeitos.** Uma ou duas passagens com efeito no vídeo, repetidas nas trocas de seção (o swipe nas
  trocas e o `clarao` na virada, por exemplo). Um tipo diferente a cada corte é o erro clássico. Dentro da
  seção, corte seco.
- **Curta.** Num vídeo falado, nenhuma passagem passa de 0,6 s, a não ser o `preto` do fim e a `luz`.
- **No máximo 3 ou 4 passagens com efeito em 60 s.** Num vídeo longo, só nas trocas de capítulo.
- **Pelo tom:** assunto sério (risco, doença) pede corte, `dissolver` ou `preto`. Explicação neutra pede corte
  ou `viagem`. Estilo de vida e energia pedem `queimado`, `luz` ou `viagem`.
- **O som da passagem** tem o pico no quadro do corte e fica debaixo da voz. Num vídeo calmo, corte, esmaecer,
  dissolver, preto e luz não têm som. Corte na frase, não na batida da música.
- **Num corte da gravação** (`entra`/`sai` do trecho), o som da passagem é um efeito na faixa Som, com o
  `grupo` do corte (`entra:<trecho>` ou `sai:<trecho>`): a resposta do `projeto` diz qual entrou. Ele segue o
  corte quando os trechos mudam. Para outro som, menos volume ou nenhum: `projeto mudar <efeito> nome=… volume=…`
  ou tire o efeito; a passagem fica.

## Receitas

**Reels de saúde, 30 a 60 s, narração sobre imagens do banco:**

1. Cada seção = uma ou duas imagens de assuntos diferentes, com corte seco na palavra.
2. Troca de seção: `--pausa 0.7` na última frase e os três tempos acima. A passagem, pelo tom: `dissolver` ou
   `preto` num assunto sério, `viagem` (o swipe) numa explicação com energia, `queimado` ou `luz` em estilo de
   vida. A mesma em todas as trocas de seção; a virada ou a boa notícia pode ganhar um `clarao`.
3. Dois apoios seguidos: outra pessoa, outro lugar, outro autor no banco.
4. Música baixa, corte na frase.

**YouTube longo, a pessoa falando:**

1. Os cortes dos erros e das pausas são jump cuts: esconda com `projeto zoom alternar` ou com um apoio.
2. Apoios com `empurrar` em todos (o vídeo que o Cliente A publicou, 11-09).
3. Troca de capítulo: a tela `pergunta`, um respiro de 0,8 a 1,2 s (`--pausa 1` na voz, ou a pausa da
   gravação). Um `preto` só se o capítulo fecha um assunto pesado.

## Olhe

`frame --peca <id> --bloco <id> --tira` de um apoio mostra a passagem no meio. Uma tela aberta continua por cima
do apoio: se ela atrapalha a passagem, feche a tela antes (o `--ate` dela um pouco antes do `--em` do apoio).
