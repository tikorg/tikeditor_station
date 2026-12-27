# E se…?: a pergunta que a câmera responde por dentro

Abra quando a graça é ver o que acontece por dentro de alguém quando ele faz uma coisa: o café no cérebro, o sol na pele, o açúcar no
sangue, a noite sem dormir. A câmera entra num personagem 3D e bolinhas com nome contam o mecanismo. Um procedimento como se fosse
filmado é de `imagem video --quadro`; um órgão que gira e se abre em camadas é da skill Por dentro.

**Não é um filme pronto: são duas partes, `pessoa` e `dentro`, que você põe na ordem e na quantidade que a história pede.** Pergunta,
mergulho e espanto é só UMA das histórias, e a mais batida. Outras: começar já lá dentro, sem ninguém saber onde está, e sair para a
pessoa; duas pessoas, a que dormiu e a que não, e o dentro de cada uma; o mesmo lugar antes e depois; ficar lá dentro até o fim. Só uma
parte `dentro`, de 3 a 5 s, é um cartão no meio da fala de um médico.

## A ordem do trabalho

1. **Um mecanismo só, em uma frase**, antes de qualquer imagem: "a cafeína ocupa o lugar da adenosina, e o aviso de sono não chega".
   Quem sai, onde se encaixa, o que muda. Se precisa de dois mecanismos, são dois vídeos.
2. **Confira na fonte.** O que o filme afirma do corpo, da saúde ou da ciência sai do pedido, de um documento do cliente ou de uma
   `pesquisa` (universidade, órgão de saúde, sociedade médica, revista científica), e o nome de quem publicou vai em `fonte`. Não
   achou: mude a pergunta. Nunca invente.
3. **As partes, numa linha, antes das imagens**: cada `pessoa` e cada `dentro` diferente é uma imagem paga. O normal são três para um
   formato e quatro para dois (o `dentro` é outro em pé e deitado); a mesma imagem serve a duas partes. Cada uma leva até 2 min e custa: escreva bem para acertar
   de primeira. Descreva em inglês, num arquivo cada:
   - **o curioso**: `imagem gerar --arquivo curioso.txt --tamanho retrato --fundo transparente --saida midias/curioso.png`. Comece por
     "Polished 3D animated feature-film character render, vertical, isolated on a fully transparent background". Diga idade, pele, cabelo,
     roupa lisa, a expressão que a parte pede (a dúvida, o sono, a dor leve), o que segura, "waist up, facing the camera, the whole head inside the frame
     with empty margin above, arms, elbows and props fully inside, nothing cut at the sides, the body cut only by the bottom edge", e "no text, no logo, no background". É sempre alguém INVENTADO e
     adulto: nunca o cliente, um famoso, um personagem que existe ou o nome de um estúdio;
   - **a mesma pessoa em outra parte**, se ela volta mudada, depois de olhar a primeira: o mesmo comando com `--ref midias/curioso.png` e "The very same character as in the
     reference image: same face, hair, clothes, framing, size and position. Only the expression changes: …". A expressão é a do fim da história: consequência ruim
     ("Acorda", "Queima"), o susto; consequência boa ("Calma", "Firme"), o encanto, "amazed and delighted, wide happy eyes, open smile";
   - **o de dentro** (`--tamanho retrato` em pé, `paisagem` deitado, `--fundo opaco`): "Polished 3D animated medical illustration,
     full-bleed macro view of …". Peça de 3 a 5 pontos de encaixe IGUAIS, numa fila só, da mesma altura, vazios, no meio para baixo do
     quadro, "all inside the central 70 percent of the width"; de onde as bolinhas saem, em cima; o vão entre os dois "completely empty"; "the bottom quarter calm and dark"; "no
     particles, no text, no labels". As bolinhas são da tela: nunca na imagem;
   - **o segundo formato**: `--ref` do primeiro e "the very same scene, recomposed for a wide horizontal frame": tudo à direita, "the left
     third calm and dark" (é onde ficam as letras).
   Olhe cada uma. Corpo cortado em cima ou dos lados, mão estranha, pontos de alturas diferentes: gere de novo, uma vez.
4. **Leia os pontos na imagem**: abra a de dentro e dê, na parte `dentro`, em `alvos` o MEIO do buraco de cada encaixe (não a borda de cima; `fontes grade` põe a régua na imagem), em % da largura e da altura DELA, da esquerda para
   a direita; em `saida`, a beira de onde as bolinhas saem. São outros números em cada formato. O `entra` da parte `pessoa` sai da imagem dela: o lugar
   do corpo de que o filme fala (a testa, a bochecha, a barriga).
5. `projeto midia por` de cada imagem, e `projeto tela nova e_se --de estilos/animado/recursos/telas/e_se --passo "<…>"`, com os SEUS
   dados. Nada do exemplo vai para o cliente.
6. **Os `grupos`, até quatro.** O `em` de cada um cai numa parte `dentro`, e ele só existe nela. Cada um é uma substância, com nome de gente ("Cafeína", "Colágeno"), uma cor e uma `cara` que diz o que ela
   faz: `sono` dá sono, `brava` atrapalha, `feliz` ajuda. O que encaixa depois expulsa o que estava lá. Cores bem diferentes entre si e do
   fundo. Quem um `momento` nomeia aparece como bolinha: "depois, o carboidrato chega" é um segundo grupo que chega.
7. **As palavras.** Uma parte `pessoa` leva o `titulo` (a pergunta, ou o que se vê nela, até 45 letras) ou `fina` e `forte`. Um `momento` por passo, até 45 letras, junto com o que acontece. O `forte`
   é UMA palavra, a consequência na vida da pessoa ("Acorda", "Queima", "Firme"), que combina com quem está na tela. Lida com o
   `fina`, fecha uma frase: "…e o açúcar" + "Calma"; "Salada antes do arroz" + "Menos" não diz nada.
8. **Confira os encaixes**: `frame --peca <id>` 2 s depois de cada grupo que encaixa. A bolinha está DENTRO da boca de cada ponto? Se não,
   acerte os `alvos`.

## Quanto dura

| Parte | Segundos |
| --- | --- |
| `pessoa` com uma frase | 2,5 a 3 |
| `dentro`, até o primeiro grupo | 0,8 a 1 |
| cada grupo, com o seu momento | 3 a 4 |
| `pessoa` com `forte` | 3 a 3,6 |
| a marca assina (`assinaEm`) | 2, nunca mais que 3 |

Nenhuma parte tem menos de 1,5 s. `espanto: true` é para uma parte só: a da consequência. Pediram mais tempo do que isso soma? Estique
os grupos e os momentos, nunca a marca parada no fim. Com narração, cada parte começa na palavra que leva a ela ("no seu cérebro…") e
cada grupo sai no nome dele.

## O que não muda

- **A `fonte` na tela** quando o filme afirma algo do corpo, da saúde ou da ciência.
- **Explica, não promete**: "o aviso de sono não chega", nunca "você nunca mais sente sono". Sem dose, sem remédio como conselho, sem
  diagnóstico.
- **Ninguém é humilhado**: o corpo, o peso, a idade e a doença do personagem nunca são a piada. Nada de sangue, ferida aberta ou susto feio.
- **O chão (`cor`) é diferente da roupa e do cabelo** do personagem, para ele saltar.

## Em pé e deitado

O personagem é o mesmo arquivo nos dois; a imagem de dentro e os `alvos`, não. Olhe nos dois cada passagem e a palavra do fim:
`frame --peca <id> --movimento 3-6`.
