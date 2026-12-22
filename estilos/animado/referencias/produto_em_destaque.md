# Produto em destaque: a foto dele, enorme, o filme inteiro

Abra quando há UMA coisa que se vende e uma foto boa dela: comida, bebida, roupa, calçado, cosmético, peça. O produto
não sai de cena: é a palavra atrás dele e o chão que mudam, e cada mudança cai na batida.

## A ordem

1. **A foto do cliente, sem fundo:** `recortar entrada/<foto> --saida entrada/recorte.png --objeto`. Abra a prévia que ele
   diz: um pedaço do produto que sumiu com o fundo não passa. Prefira a foto de frente, inteira, bem iluminada e com mais
   de 1.200 px. Sem foto do produto, peça uma: nunca use a de outro, nem invente o produto dele.
2. **As cores saem da foto.** A `marca` é a da conta. O chão que faz o produto saltar é o oposto da cor dele: um lanche
   dourado some no amarelo e salta no vermelho e no escuro. Olhe cada cena.
3. **As cenas**, 6 a 9 para 15 s, uma ideia por cena. A palavra é curta porque é enorme; o detalhe vai na `linha`.
4. **A batida:** `node estilos/animado/recursos/batida.mjs <a música>`; cada `em` num tempo forte.
5. `projeto tela nova produto_em_destaque --de estilos/animado/recursos/telas/produto_em_destaque --passo "<…>"`, com o seu
   `produto` e as suas `cenas`. As palavras e a ordem do exemplo são de uma lanchonete inventada.

| `gesto` | Quando | Quanto dura |
| --- | --- | --- |
| `cai` | a abertura: ele chega e pesa | 1,5 a 2 s |
| `pula` | uma qualidade, uma novidade | 1,5 a 2 s |
| `gira` | a virada: outra cor, outro assunto, outro produto (`produto` na cena) | 1,5 a 2 s |
| `perto` | a textura, o acabamento, o detalhe que se vê | 1,5 a 2 s |
| `escolhas` | o que dá para escolher: tamanho, sabor, cor, adicional | 2,5 a 3 s |
| `estampa` | fartura, coleção, "um só não dá" | 1 a 1,5 s |
| `preco` | o preço ou a condição, como está no pedido | 1,5 a 2 s |
| `logo` | o fim: a marca e o que fazer agora | 2 a 2,5 s |

## Quando a escolha muda o produto

Quem vê o cursor ligar "em dobro" espera ver o lanche dobrar. Cada escolha que se VÊ (em dobro, sem cebola, outra cor,
outro sabor, outro tamanho) leva a foto dela, e a troca acontece no aperto: `{ "texto": "em dobro", "produto": "<id>" }`.
O que não se vê ("pra viagem", "bem quente") continua só texto.

1. **A foto da versão, se ele mandou.** Senão, faça da foto DELE: `imagem editar "<só o que muda>" --foto entrada/<foto>
   --cenario mesmo --saida midias/<versão>.png` e depois `recortar … --objeto`, como a primeira. Uma por escolha, 2 ou 3 no filme.
2. **Se a versão deixa o produto maior** (mais uma camada, um tamanho acima), a foto precisa de espaço em volta antes: a
   edição não passa da borda, e um produto rente a ela volta igual. `ffmpeg -i entrada/<foto> -vf
   "pad=iw*1.25:ih*1.75:(ow-iw)/2:(oh-ih)*0.85:white@0" midias/folga.png` (a cor do fundo da foto no lugar de `white`), e diga na
   edição para onde ele cresce ("the bottom stays where it is, the top moves up").
3. **A próxima parte da anterior:** se "em dobro" veio antes de "sem alface", a segunda se edita da primeira. A última
   segue nas cenas seguintes, e o `preco` volta sozinho ao produto do filme. Deixe assim:
   o preço do pedido é o do produto que ele mandou, e o triplo em cima de "R$ 29" promete o triplo por R$ 29. O `produto`
   de uma versão só entra nessa cena quando o pedido diz o preço dela; combinar com a última escolha não é motivo.
4. **Lado a lado antes de usar:** mesmo ângulo, mesma luz, mesma escala. Só a escolha mudou? Se não, edite de novo.
5. **Conte na resposta** quais versões você fez a partir da foto dele, para ele conferir se o produto é assim mesmo.

## O que não muda

- **Nunca o mesmo gesto duas vezes seguidas**, e `perto` só com foto grande (olhe se não ficou borrada).
- **A palavra se lê com o produto na frente.** Ele cobre o pé dela, nunca o meio. Olhe o quadro parado de cada cena.
- **O que está escrito é do pedido:** preço, condição, ingrediente, tamanho. Nada de "100% natural" que ele não disse.
- **As etiquetas são as opções de verdade** dele; duas ou três com "+" e o cursor já conta a história.
- **Um som por cena, abaixo da música.**

## Em pé e deitado

A mesma lista serve aos dois: a tela muda o lugar da palavra e das etiquetas. Olhe as duas peças antes do final.
