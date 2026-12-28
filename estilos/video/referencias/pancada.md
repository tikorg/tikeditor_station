# A pancada: o quadro inteiro bate com a música

Abra quando o vídeo tem música marcada e a energia é o assunto: melhores momentos, lançamento, retrospectiva, treino, evento,
anúncio sem fala. A tela `pancada` faz o quadro TODO (a gravação, as imagens, os cartões) reagir junto a cada batida: um instante
antes ele se borra para dentro, na batida acende, treme e a cor se abre. O corte que cai no mesmo instante parece feito pela música.

Não use com alguém explicando, num assunto sério, numa notícia triste nem num vídeo calmo.

## A ordem do trabalho

1. **A música vem antes do ritmo.** Escolha a música, rode `batida` nela e só então corte. Num vídeo sem fala, nenhum tempo sai da
   cabeça: tudo cai na grade. Batida rápida demais (mais de 140 por minuto)? Conte uma sim, uma não: o vídeo respira.
2. **Troque a imagem no golpe.** O corte, o cartão que entra, o número que cai: no segundo exato da batida. Pancada sem nada
   mudando na tela é tremor à toa.
3. **Escreva a lista** `batidas: [{ em, jeito, forca }]`:
   `projeto cartao por --tela pancada --em 0 --ate <fim> --campos '{"batidas":[{"em":1.07,"jeito":"completa","forca":3}, …]}'`
4. **Veja o golpe quadro a quadro**, num corte: o quadro da batida e os dois vizinhos.

## Qual jeito em qual batida

| `jeito` | O que faz | Onde |
| --- | --- | --- |
| `completa` | tudo de uma vez | a troca de cena, o número que aparece |
| `zoom` | borra para dentro e chega perto | alguém ou algo que avança |
| `luz` | só acende | uma imagem que estala na tela, um flash |
| `tranco` | treme | algo que pousa ou bate |
| `respiro` | leve | as batidas do meio, para o quadro não morrer |

- `forca` 1 é leve, 2 é a de sempre, 3 é a virada: escurece antes e um quadro fica em preto e branco. **De 2 a 4 viradas no vídeo**,
  nos pontos em que a música muda. Todas fortes é nenhuma forte.
- **Quadro claro** (fundo branco, telas de sistema, cartões claros): o clarão não acende, ele apaga tudo o que está na tela. Ali use
  `zoom`, `tranco` e `respiro`, sem `completa` nem `luz`; a virada é um `zoom` de `forca` 3. Se o vídeo começa numa gravação e passa
  para um fundo claro, a regra vale do instante em que o claro entra, a batida da troca também.
- Nem toda batida ganha golpe. Uma sequência boa: virada, respiro, zoom, respiro, tranco, completa.
- `cor` pinta as faíscas e a luz (sem ela, a cor da conta). `faiscas: false` num visual limpo.
- O clarão do quadro inteiro nunca pisca mais de três vezes por segundo, nem que a lista peça: piscar mais que isso pode causar
  convulsão. Isso vale para a `pancada`: não some a ela outras telas que piscam (`clarao`, cortes brancos) na mesma hora.

## Texto e pessoa

- Quem precisa ler, lê ENTRE dois golpes: um texto novo fica pelo menos duas batidas inteiro.
- Um número ou título grande que cruza o rosto da pessoa recortada vai **por cima** dela. Atrás do rosto, ele come a barba e o
  cabelo, e o contorno do recorte aparece. Atrás só o que cabe na parede livre.

## O vídeo que roda sem fim

O corte dura um número inteiro de batidas (8, 16, 24), e o último quadro é o vizinho do primeiro: a câmera termina entrando numa
tela que mostra o começo do vídeo (`mural_na_batida`, cena `entra`), ou a última cena volta ao enquadramento da primeira. A música
corta na mesma batida em que começou. Confira vendo o fim e o começo colados.

## O som

A música já bate. Some um grave só nas viradas e, no máximo, um sopro antes delas; efeito em toda batida vira barulho.
A música é do `banco` ou a que o cliente mandou: música de artista não é livre para anúncio nem para empresa, diga isso a ele.
