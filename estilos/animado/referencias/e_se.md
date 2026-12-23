# E se…?: a pergunta que a câmera responde por dentro

Abra quando a graça é ver o que acontece por dentro de alguém quando ele faz uma coisa: o café no cérebro, o sol na pele, o açúcar no
sangue, a noite sem dormir. Um personagem 3D aparece com a dúvida, a câmera mergulha nele, bolinhas com nome contam o mecanismo, e
ela volta: ele está de boca aberta. Um procedimento como se fosse filmado é de `imagem video --quadro`; um órgão que gira e se abre em
camadas é da skill Por dentro.

## A ordem

1. **Um mecanismo só, em uma frase**, antes de qualquer imagem: "a cafeína ocupa o lugar da adenosina, e o aviso de sono não chega".
   Quem sai, onde se encaixa, o que muda. Se precisa de dois mecanismos, são dois vídeos.
2. **Confira na fonte.** O que o filme afirma do corpo, da saúde ou da ciência sai do pedido, de um documento do cliente ou de uma
   `pesquisa` (universidade, órgão de saúde, sociedade médica, revista científica), e o nome de quem publicou vai em `fonte`. Não
   achou: mude a pergunta. Nunca invente.
3. **As imagens: três para um formato, quatro para dois** (em pé e deitado). Cada uma leva até 2 min e custa: escreva bem para acertar
   de primeira. Descreva em inglês, num arquivo cada:
   - **o curioso**: `imagem gerar --arquivo curioso.txt --tamanho retrato --fundo transparente --saida midias/curioso.png`. Comece por
     "Polished 3D animated feature-film character render, vertical, isolated on a fully transparent background". Diga idade, pele, cabelo,
     roupa lisa, a expressão (a dúvida, o sono, a dor leve), o que segura, "waist up, facing the camera, the whole head inside the frame
     with empty margin above, arms, elbows and props fully inside, nothing cut at the sides, the body cut only by the bottom edge", e "no text, no logo, no background". É sempre alguém INVENTADO e
     adulto: nunca o cliente, um famoso, um personagem que existe ou o nome de um estúdio;
   - **o surpreso**, depois de olhar o primeiro: o mesmo comando com `--ref midias/curioso.png` e "The very same character as in the
     reference image: same face, hair, clothes, framing, size and position. Only the expression changes: …". A expressão é a do fim da história: consequência ruim
     ("Acorda", "Queima"), o susto; consequência boa ("Calma", "Firme"), o encanto, "amazed and delighted, wide happy eyes, open smile";
   - **o de dentro** (`--tamanho retrato` em pé, `paisagem` deitado, `--fundo opaco`): "Polished 3D animated medical illustration,
     full-bleed macro view of …". Peça de 3 a 5 pontos de encaixe IGUAIS, numa fila só, da mesma altura, vazios, no meio para baixo do
     quadro, "all inside the central 70 percent of the width"; de onde as bolinhas saem, em cima; o vão entre os dois "completely empty"; "the bottom quarter calm and dark"; "no
     particles, no text, no labels". As bolinhas são da tela: nunca na imagem;
   - **o segundo formato**: `--ref` do primeiro e "the very same scene, recomposed for a wide horizontal frame": tudo à direita, "the left
     third calm and dark" (é onde ficam as letras).
   Olhe cada uma. Corpo cortado em cima ou dos lados, mão estranha, pontos de alturas diferentes: gere de novo, uma vez.
4. **Leia os pontos na imagem**: abra a `dentro` e dê em `alvos` o MEIO do buraco de cada encaixe (não a borda de cima; `fontes grade` põe a régua na imagem), em % da largura e da altura DELA, da esquerda para
   a direita; em `saida`, a beira de onde as bolinhas saem. São outros números em cada formato. O `mergulho` sai da imagem do curioso: o lugar
   do corpo de que o filme fala (a testa, a bochecha, a barriga).
5. `projeto midia por` de cada imagem, e `projeto tela nova e_se --de estilos/animado/recursos/telas/e_se --passo "<…>"`, com os SEUS
   dados. Nada do exemplo vai para o cliente.
6. **Os `grupos`, até três.** Cada um é uma substância, com nome de gente ("Cafeína", "Colágeno"), uma cor e uma `cara` que diz o que ela
   faz: `sono` dá sono, `brava` atrapalha, `feliz` ajuda. O que encaixa depois expulsa o que estava lá. Cores bem diferentes entre si e do
   fundo. Quem um `momento` nomeia aparece como bolinha: "depois, o carboidrato chega" é um segundo grupo que chega.
7. **As palavras.** O `titulo` é a pergunta, até 45 letras. Um `momento` por passo, até 45 letras, junto com o que acontece. O `fecho.forte`
   é UMA palavra, a consequência na vida da pessoa ("Acorda", "Queima", "Firme"), que combina com quem está na tela. Lida com o
   `fina`, fecha uma frase: "…e o açúcar" + "Calma"; "Salada antes do arroz" + "Menos" não diz nada.
8. **Confira os encaixes**: `frame --peca <id>` 2 s depois de cada grupo que encaixa. A bolinha está DENTRO da boca de cada ponto? Se não,
   acerte os `alvos`.

## Quanto dura

| Trecho | Segundos |
| --- | --- |
| a pergunta, até `mergulhaEm` | 2,5 a 3 |
| do mergulho ao primeiro grupo | 0,8 a 1 |
| cada grupo, com o seu momento | 3 a 4 |
| `voltaEm` até `assinaEm` | 3 a 3,6 |
| a marca assina | 2, nunca mais que 3 |

Pediram mais tempo do que isso soma? Estique os grupos e os momentos, nunca a marca parada no fim.

Com narração, `mergulhaEm` é a palavra que leva para dentro ("no seu cérebro…"), cada grupo sai no nome dele e `voltaEm` é a consequência.

## O que não muda

- **A `fonte` na tela** quando o filme afirma algo do corpo, da saúde ou da ciência.
- **Explica, não promete**: "o aviso de sono não chega", nunca "você nunca mais sente sono". Sem dose, sem remédio como conselho, sem
  diagnóstico.
- **Ninguém é humilhado**: o corpo, o peso, a idade e a doença do personagem nunca são a piada. Nada de sangue, ferida aberta ou susto feio.
- **O chão (`cor`) é diferente da roupa e do cabelo** do personagem, para ele saltar.

## Em pé e deitado

O personagem é o mesmo arquivo nos dois; a `dentro` e os `alvos`, não. Olhe nos dois a pergunta, um segundo antes da volta e a palavra do fim:
`frame --peca <id> --movimento 3-6`.
