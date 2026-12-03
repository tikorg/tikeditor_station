# As poses

Os comandos rodam em `/work`. Cada pose pronta entra no projeto com `projeto midia por midias/poses/<nome>.png`.

No cartão `personagem`, o campo `caixa` serve na `base` e numa pose inteira nova (com `olhos`). Uma pose
colada, do tamanho da base, fica sempre sobre a base, com ou sem `caixa`.

Cada posição do gesto que a base não tem é uma pose: o olho fechado de uma piscada, a pata para fora e a
pata para dentro de um aceno, o agachado de um pulo. Faça só as que o gesto pede (um aceno bom tem 2:
fora e dentro; uma piscada, 1). "A pata", aqui, é a parte que acena: a mão, a pata ou a asa do
personagem; nos textos em inglês, escreva a dele no lugar de `<the hand, paw or wing>`.

## Uma parte que muda (olho, pata, boca)

O jeito que não pisca: a pose nova sai da base pela ferramenta `imagem` (quase igual a ela fora da
parte pedida), é posta em cima da base e só a parte que mudou é colada.

1. **O texto** em `out/poses/<nome>.txt`, em inglês, uma mudança só e concreta:

   ```
   Image 1 is one frame of an animation of this character: <a frase que descreve o personagem>.
   Redraw Image 1 as the NEXT frame of the same animation. Keep EVERYTHING ELSE identical to Image 1:
   the same character, the same clothes and accessories, the same body, the same camera, the same size
   and framing, the same rendering style and lighting.
   The ONLY change: <a mudança, com lado e onde a parte termina>.
   Transparent background, no ground, no scenery, no text, no letters, no numbers.
   ```

   Mudanças que funcionam (diga de que lado da IMAGEM, não do personagem):
   - `the eyes are closed: two short curved lines, calm, in exactly the same place as the open eyes`
   - `the eyes are OPEN: two round glossy eyes, each with one small white sparkle, in exactly the place of
     the closed eyes`
   - a pata do aceno: o texto da seção "O aceno", abaixo (graus e "a mesma altura" seguram a pata no
     lugar: diga onde ela TERMINA)
   - os dois braços para cima (alongar, comemorar sem pular): `BOTH arms are raised straight up, one on
     each side of the head, outside the outline of the head, the open <hands> up in the air beside the
     head. Each arm keeps EXACTLY its length and thickness from Image 1 (<o braço como a ficha diz: short
     and chubby>): it only turns at the shoulder, it never gets longer. The <hands> end where the raised
     arms reach, even if that is below the top of the head. Only TWO <hands>, nothing left where the arms
     were.`
   - `the mouth is open in a big happy smile`

   **O braço não cresce** (a pata, a asa, a perna). O gerador põe a pata onde o texto manda ela terminar
   e, se o braço não chega lá, estica o braço. Um mascote em 3D tem a cabeça com ~40% da altura e o braço
   curto: levantado, a pata chega AO LADO da cabeça, não acima dela. Por isso:
   - olhe na base até onde o braço alcança (do ombro à ponta da pata) e mande a pata terminar dentro
     desse alcance;
   - nunca escreva o que pede comprimento: "long", "stretched long", "reaching high above the head",
     "far above"; um movimento grande é um ângulo maior, nunca um braço maior;
   - toda mudança de braço, pata ou asa termina com `The arm keeps EXACTLY its length and thickness from
     Image 1 (<o braço como a ficha diz>): it only turns at the shoulder and bends at the elbow, it never
     gets longer.`
   - o gesto pede um alcance que o braço não tem (esticar acima da cabeça, tocar o pé)? Ele se lê pelo
     ângulo dos braços e pelo corpo (`respirar` forte, `inclinar`), nunca por um braço maior.

   No pedido de 2026-11-22 (uma tartaruga "se alongando") o texto pediu "stretched long … the hands
   reaching well above the top of the headband … a BIG movement": os braços saíram com o dobro do
   tamanho, nas duas poses. A pose "comemorando" do kit, também com os dois braços para cima mas sem
   pedir alcance, saiu com o braço do tamanho certo. Medido (`evals/bracos.ts`, a tartaruga, um beagle e
   um abacate, todos de cabeça grande): o texto daquele pedido deu o braço comprido em 15 de 15; o dos
   dois braços para cima, acima, deu o braço do tamanho da base em 45 de 45. O aceno com a frase do
   comprimento mexeu ≥ 6% em 30 de 30 (sem ela, 6 a 19% em 10 de 10), com o braço do tamanho certo.

2. **Gere** com a base de referência (só ela: outra referência muda o personagem):

   ```
   imagem gerar --arquivo out/poses/<nome>.txt --ref midias/poses/base.png --saida out/poses/<nome>.png
   ```

   Abra `out/poses/<nome>.png` e olhe: a mudança pedida está lá? O resto é o mesmo personagem? O braço
   (a pata, a asa) que mexeu tem o comprimento e a grossura do braço da base? Um braço que cresceu: gere
   de novo com a pata terminando mais perto, dentro do alcance (acima, "O braço não cresce"). Nunca siga
   com ele, nem como pose inteira.

   **Nunca peça margem no texto** ("leave a margin", "away from the image edge") **e nunca alargue a base
   num programa seu** (`ffmpeg`, Python): a ferramenta `imagem` devolve toda pose cortada rente ao
   desenho, com ou sem o pedido, e gerar de novo por isso é imagem jogada fora. A pata que abre para fora
   passa do quadro da base, e quem dá o espaço é o comando do passo 3.

3. **Alinhe, meça e cole num comando só** (a ferramenta acha a caixa da parte que mudou):

   ```
   alinhar midias/poses/base.png out/poses/<nome>.png out/poses/<nome>-alinhada.png \
     --muda auto --gesto --colar midias/poses/<nome>.png
   ```

   (`--gesto` só em pata, braço ou asa; olho e boca sem ele.) Ele diz a caixa que achou (`parte que muda
   (achada aqui): x0,y0,x1,y1`), se a pose é "fiel à base", quanto o gesto mexeu, e escreve a pose colada.
   Deu certo: abra `midias/poses/<nome>.png` UMA vez (passo 6) e siga; os passos 3b, 4 e 5 são só para
   quando este não resolve. **`margem: a pose sai do quadro da base (… px à esquerda)`**: a base não
   tinha espaço para a pata; o comando regravou `midias/poses/base.png` com margem transparente desse
   lado (o mesmo desenho, o quadro maior), seguiu sozinho e a pose saiu no tamanho novo. Faça o que a
   linha diz: no cartão `personagem` a base ganha a `"caixa"` que a linha escreve (onde o quadro de antes
   está dentro do novo: sem ela o corpo encolhe e sai do centro); uma pose colada ANTES tem o tamanho
   antigo (rode de novo o comando dela, com a mesma imagem gerada, sem gerar outra); e a base que já é
   mídia do projeto entra de novo (`projeto midia por midias/poses/base.png --id <o id dela>`). Se a pose
   não passa, a base fica como estava. Se a caixa achada chegava na borda do que mudou, o próprio
   comando a aumenta e cola de novo ("caixa aumentada aqui"): nada a fazer. "NÃO é fiel" (a linha diz
   qual medida falhou e por quanto) ou "nada mudou forte": a pose não foi escrita; gere de novo (passo 2;
   no máximo 2 refações) e rode o mesmo comando. Numa pose de braço, pata ou asa recusada, olhe o braço
   antes de tudo: um braço que cresceu faz o gerador redesenhar o corpo em volta dele, e essa pose nunca é
   colada nem entra como pose inteira; gere de novo com o fim ao alcance do braço. Os dois braços mexendo
   (um de cada lado) dão "a mudança pega o corpo quase todo" mesmo com o braço do tamanho certo: a caixa
   achada junta os dois lados; vá ao passo 3b com uma `--parte` por braço. "a mudança pega o corpo quase
   todo": leia os números da linha; se a pose é o mesmo desenho com a pata em outro lugar, a caixa é que
   saiu grande: vá ao passo 3b com a caixa à mão, sem gerar outra imagem. `MEXEU POUCO`: a
   pose também não foi escrita; siga a seção "O aceno" (gere de novo uma vez com o texto mais forte) e,
   para ficar com a que mexeu mais mesmo assim, rode o mesmo comando SEM `--gesto` (ele cola sem medir
   o gesto). A caixa achada pegou outra coisa (a boca junto do olho) ou deixou um pedaço da parte
   antiga: aí sim os passos 3b a 5, com a caixa escrita à mão. Nunca escreva um programa seu para fazer a
   máscara ou a colagem: o `colar` já tira a máscara da diferença dentro da caixa (`--mascara <png>` só
   ESCREVE essa máscara para você conferir; não é entrada).

3b. **À mão: ponha em cima da base** e meça:

   ```
   alinhar midias/poses/base.png out/poses/<nome>.png out/poses/<nome>-alinhada.png \
     --diferenca out/poses/<nome>-diferenca.png
   ```

   Ele diz "fiel à base" (o contorno ≥ 0,95 e a cor ≤ 12 fora da parte que muda) ou "NÃO é fiel". Não é
   fiel: gere de novo (passo 2; no máximo 2 refações). Mudou de novo: reescreva a mudança mais concreta;
   não deu, tire o gesto que precisava dela e diga na resposta.

4. **A caixa da parte**: `fontes grade out/poses/<nome>-diferenca.png` (o escuro é o que mudou). Leia a
   caixa `x0,y0,x1,y1` que cobre a parte INTEIRA: a nova e a antiga (o arco do olho fechado E o olho
   aberto; a pata velha E a nova), com uma folga de ~20 px, sem pegar outra parte do corpo. Com a caixa,
   rode o `alinhar` de novo com `--muda x0,y0,x1,y1` (a medida fica justa). Pose de pata, braço ou
   asa: junte `--gesto` (seção "O aceno").

5. **Cole** só a parte, em cima da base:

   ```
   colar midias/poses/base.png midias/poses/<nome>.png \
     --parte out/poses/<nome>-alinhada.png:x0,y0,x1,y1
   ```

   Duas partes numa pose (o olho aberto E a pata para fora): duas `--parte`, cada uma com a sua caixa.
   "ATENÇÃO: o que mudou chega na borda da caixa" (só aqui, com a caixa à mão; no comando único do passo
   3 a ferramenta já aumenta a caixa sozinha): se é a parte que muda, aumente a caixa para aquele lado e
   cole de novo.

6. **Olhe a pose colada** ampliada perto da parte (nenhum pedaço da pose antiga sobrando, nenhuma
   emenda) e ao lado da base: só aquela parte mudou.

Uma pose colada tem o tamanho da base, e a tela `personagem` a põe exatamente onde está a base: no cartão
ela só precisa de `arquivo` (e `inclina`, quando o corpo segue a pata).

## O aceno: a pata abre de verdade

Um aceno lê em 240 px quando a pata vai BEM longe para fora e volta para perto da cabeça. O gerador
tende a mexer pouco: no pedido de 2026-10-29 o texto pediu 30 graus e a pata girou uns 15; o aceno
ficou fraco. Por isso o texto diz onde a pata TERMINA, perto de coisas que se veem no desenho, e o
`alinhar --gesto` mede.

1. **Olhe a base** e diga para onde o antebraço aponta, como num relógio (12 = para cima, 9 = para a
   esquerda da imagem, 3 = para a direita): numa pata levantada, em geral 11 ou 1.
2. **O texto** (o texto de cima, com esta mudança; o lado é o da IMAGEM). A pata para fora:

   ```
   The ONLY change: the raised arm (or wing) on the left side of the picture swings far OUT, away from the
   head. In Image 1 the forearm points to <o relógio da base: 11> o'clock; now it points to
   <2 horas para fora: 9> o'clock, leaning out almost level with the shoulder. The open
   <the hand, paw or wing> is level with the upper half of the head, well clear of the face: between it
   and the face there is empty space as wide as the <hand, paw or wing>. Only ONE <hand, paw or wing>,
   nothing left where it was. The arm keeps EXACTLY its length and thickness from Image 1: it only turns at
   the shoulder and bends at the elbow, it never gets longer.
   ```

   A pata para dentro (o outro lado do aceno) termina AO LADO DA CABEÇA, fora do rosto, com o rosto
   inteiro à mostra. No 2º pedido de 2026-10-29 (um gato) o texto "next to the cheek … not covering it"
   pôs a pata em cima dos bigodes, e ela parecia uma mão na testa:

   ```
   The ONLY change: the raised arm (or wing) on the left side of the picture swings IN and UP beside the
   head. In Image 1 the forearm points to <o relógio da base: 11> o'clock; now it points straight up, to
   12 o'clock. The open <the hand, paw or wing> ends beside the head on the left of the picture, level
   with the upper half of the head, OUTSIDE the outline of the head: between it and the head there is a
   thin strip of empty space. It is NOT on the face: the whole face stays fully visible, nothing in front
   of it. Only ONE <hand, paw or wing>, nothing left where it was. The arm keeps EXACTLY its length and
   thickness from Image 1: it only turns at the shoulder and bends at the elbow, it never gets longer.
   ```

   A caixa dessa pose (`--muda`, `--parte`) vai da pata antiga até a pata nova, ao lado da cabeça; o
   olho fica fora dela.

   Base com os braços para baixo (nenhuma pata levantada): `the arm (or wing) on the left side of the
   picture is raised to wave: the elbow out at shoulder height, the forearm pointing up to 11 o'clock, the
   open <the hand, paw or wing> above the shoulder and well clear of the head. The arm keeps EXACTLY its
   length and thickness from Image 1 (<o braço como a ficha diz>): it only turns at the shoulder and bends
   at the elbow, it never gets longer.`
3. **Meça** no passo 4 de cima, com a caixa: `alinhar … --muda x0,y0,x1,y1 --gesto`. Ele diz
   `gesto: mexeu X% do personagem` (o que mudou forte na caixa, contra o desenho inteiro da base):
   - 3% ou mais: o gesto se vê. Siga.
   - `MEXEU POUCO` (menos de 3%, sai com o código 4): gere de novo UMA vez, com o texto mais forte: troque
     o relógio por um ponto mais longe (8 em vez de 9 ou 10) e acrescente `This is a BIG movement: the
     arm turns far at the shoulder, keeping its length, and the <hand, paw or wing> ends far from where it
     is in Image 1; the old and the new one do not overlap.` (grande no ângulo, nunca no comprimento:
     "O braço não cresce", acima). Alinhe as duas e fique com a que mexeu mais, mesmo que a segunda
     também mexa pouco. Ela conta como uma das refações da pose.
   Medido no gato do pedido de 2026-10-29: a pata para fora que girou ~15 graus mexeu 1,9% e 2,1%; uma
   que girou bem, 4,0%; duas patas para dentro, 5,3% e 6,4% (as duas ainda na bochecha, do texto
   antigo). Olho e boca mexem pouco por natureza: nunca `--gesto` neles.
4. **Olhe onde a pata para dentro parou** (o `--gesto` mede o quanto ela andou, não onde ela parou): a
   pose colada inteira, pequena como na figurinha, ao lado da base. A pata termina ao lado da cabeça,
   fora do rosto, com o rosto inteiro à mostra? Sim: siga. Não (a pata em cima do rosto, da bochecha ou
   da testa): gere de novo UMA vez com o mesmo texto e acrescente `The <hand, paw or wing> is beside the
   head, in the empty space outside the head, never in front of the face.` Fique com a que deixar o rosto
   mais à mostra. Ela conta como uma das refações da pose.

Cada tentativa é uma imagem das 30 do pedido. Um aceno custa de 2 a 3 imagens; com a
refação de uma pata, 4. Com o comando único do passo 3, uma pose são 2 comandos (gerar; alinhar, medir e
colar) e 1 imagem aberta: um aceno inteiro, 4 a 6 comandos. Mais de 3 `alinhar` na mesma pose é sinal de
que você está procurando a caixa à mão sem precisar.

## Uma pose inteira nova (agachado, pulando, comemorando)

O corpo todo muda e não dá para colar: a pose entra inteira. Gere com a base de referência e a pose
pedida (o texto do Mascote: "Draw the SAME character as Image 1 … New pose: <a pose>"), ou use uma pose
do mascote da conta. Copie para `midias/poses/<nome>.png` como está.

**Só para uma pose em que o personagem fica** (pelo menos 0,5 s: o agachado, o pulo, a comemoração).
Nunca para as duas pontas de um aceno ou de uma piscada: duas poses inteiras que se alternam rápido
mostram o corpo mudando de tamanho, porque cada uma é um desenho separado (medido em 12/11: a pose de
braço abaixado 5% menor que a de braço erguido, a cabeça encolhendo a cada troca). Um aceno é sempre a
base e a pata colada sobre ela ("Uma parte que muda" e "O aceno"). A base de um aceno é a pose CALMA
(braços para baixo), e a pata levantada é a pose gerada; nunca a pose "acenando" do kit como base e a
base do kit como "braço abaixado". Se o `alinhar` disser "NÃO é fiel" duas vezes com a pose calma de
base, faça o gesto mais simples que as poses coladas permitem (piscar, respirar, um pulo) e diga na
resposta. Uma pose de braço com o braço que cresceu nunca vira pose inteira: foi assim que a tartaruga de
2026-11-22 entrou com os braços do dobro do tamanho (o `alinhar` recusou, e o `cabeca` mede só a cabeça).
Os dois braços para cima do tamanho certo que o `alinhar` não deixa colar, numa pose em que o personagem
fica (o alongamento parado no alto): pose inteira, como aqui.

Numa pose inteira, olhe também os braços e as pernas ao lado da base: o mesmo comprimento e a mesma
grossura ("O braço não cresce"). Cresceu: gere de novo (no máximo 2 refações).

Para a cabeça sair do tamanho da base, meça com o `cabeca`, nunca a olho (lida numa grade, a distância
entre os olhos erra fácil: um pedido real escreveu 367 onde o desenho dizia 264, e o gato dançou com 72%
do próprio tamanho):

```
cabeca midias/poses/base.png midias/poses/<nome>.png --rosto x0,y0,x1,y1
```

`--rosto` é a caixa do rosto NA BASE: os olhos, o nariz e a boca, sem as orelhas nem o fundo (leia com
`fontes grade midias/poses/base.png`). A mesma base não precisa mais dele. O `cabeca` acha esse rosto na
pose (maior, menor ou girado) e diz o `olhos` da base e o da pose: escreva os dois no cartão
`personagem` (com `--olhos-base <n>` ele parte do `olhos` que a base já tem). Olhe a folha que ele faz
(`quadros/cabeca-<nome>.png`): a caixa vermelha está sobre o rosto da pose? Se ele disser "NÃO achei"
(o rosto de lado, de costas, outra expressão), meça a distância entre os olhos à mão, com `fontes grade`
ampliada no rosto, e confira no `frame --laco` que a cabeça não muda de tamanho na troca. O `projeto
conferir` avisa quando o cartão dá à pose uma cabeça de outro tamanho que a medida.

A pose fica em pé nos mesmos pés da base; `dx`/`dy` acertam o lugar, se precisar. `escala` muda o tamanho
de propósito (a cabeça já sai certa com os `olhos` do `cabeca`).

Uma pose inteira que VOCÊ gera também não leva confete, brilho ou objeto que a pose não pede (a que o
cliente desenhou entra como veio, confete e tudo: `personagem.md`, item 1): escreva `no confetti,
no sparkles, hands empty` no texto (os efeitos vêm do cartão `personagem`).

## Quanto custa

Cada `imagem gerar` conta como uma imagem e leva de 30 s a 2 min. Gere só as poses que o gesto usa, uma
por vez, olhando cada uma. A mesma pose já feita (numa edição, no projeto) não se gera de novo.
