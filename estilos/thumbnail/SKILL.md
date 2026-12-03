# Thumbnail

## Quando usar

Ajuda quando o pedido quer a capa de um vídeo do YouTube (a imagem 16:9 que faz a pessoa clicar): o rosto
do cliente, um texto curto e grande e um visual que se lê em tamanho pequeno.

## Como um profissional faz

- **A capa é vista pequena.** Tudo se decide no tamanho de um selo: um rosto, 2 a 4 palavras, uma ideia.
- **O texto não repete o título do vídeo**: completa, provoca ou promete.
- **O rosto é o do cliente, de frente e com expressão**: escolhido entre muitos quadros (`rostos`), nunca o
  primeiro que apareceu. Sem foto dele em lugar nenhum, faça a capa sem rosto e diga; nunca o rosto de outra
  pessoa, nunca um rosto gerado.
- **Quantas**: as que o pedido disser. "Uma capa", "a capa" ou "você decide" no `PEDIDO.md` não é um número:
  aí são 3 opções bem diferentes entre si (uma peça cada), para ele escolher (`referencias/direcoes.md`).
- **Com um rosto bom do cliente, as três capas têm a pessoa**: outro quadro, outro lado, outro tamanho, outra
  receita em cada uma. Capa sem pessoa só quando `rostos` não achou rosto ou o pedido pede.
- **O acabamento é o que separa uma capa de um slide**: contorno de figurinha na pessoa, luz atrás dela, uma
  palavra numa faixa, o fundo tratado (`referencias/acabamento.md`: abra antes de montar a primeira capa).
- Um estilo pedido ou capas de referência: `referencias/copiar.md`.

A ordem do trabalho:

1. **Do que é o vídeo.** O pedido diz, ou o vídeo anexado (`transcrever entrada/<vídeo> out/fala.json`),
   ou uma peça de vídeo deste projeto (`projeto falas`). Escreva numa frase o que a pessoa ganha
   assistindo. Sem assunto em lugar nenhum: faça com o que houver e diga na resposta o que supôs.
2. **Quem aparece.** De onde vem a imagem, nesta ordem:
   - **O pedido diz de onde** ("uma cena do vídeo", "do vídeo pronto", "da edição"): só dali, um quadro do vídeo
     editado deste projeto, com a pessoa como aparece nele (os clipes da gravação que os trechos mostram:
     `projeto ver`; os arquivos deles, na Galeria: `galeria pegar`). Nunca o rosto de outro vídeo colado na cena.
   - **Sem dizer**: as fotos e os vídeos dos anexos e os deste projeto ou deste assunto (a mesma viagem, a mesma
     aula). A pessoa com a roupa e a luz do assunto combina com o fundo dele.
   - **Só se ali não houver um rosto bom** (é `rostos` que diz) e o pedido não disse de onde: outro vídeo ou
     foto dela na Galeria (`galeria buscar frente`, `galeria buscar falando`, `galeria buscar <nome dela>`), e a
     resposta diz de onde veio o rosto.

   Traga TODOS os arquivos da fonte, não dois (`galeria pegar` de cada clipe), e rode UMA chamada: `rostos
   <todos os arquivos> --saida midias/rostos`. Ela olha dezenas de quadros de cada um, guarda os melhores
   inteiros em `midias/rostos/NN.jpg` e desenha a folha `quadros/rostos.jpg` com cada rosto de perto: "BOM", "de frente
   / de lado / de perfil", "o recorte sai inteiro / só com a cabeça / cabeça cortada pelo quadro". BOM quer dizer que ela já recortou
   aquele quadro e a cabeça saiu inteira, com os ombros: os BONS vêm primeiro. Abra a folha e escolha SÓ entre os
   marcados BOM, de olhos à vista (sem óculos escuros) e com a expressão mais viva, conferindo que é a pessoa do
   cliente; um BOM só serve às três capas. Recorte o arquivo que ela gravou (`recortar midias/rostos/NN.jpg`),
   nunca um quadro tirado por você com ffmpeg: esse ninguém conferiu, e se o `recortar` avisar que o quadro corta
   a cabeça, troque de quadro. Nenhum BOM: traga os
   clipes que faltam e rode de novo antes de aceitar outro. Sem foto de ninguém: a capa fica sem pessoa (`referencias/direcoes.md`,
   "Sem rosto"), e diga na resposta que com uma foto dele ela rende mais.
3. **As ideias.** Uma direção por capa (`referencias/direcoes.md`) e a frase de cada uma. Palavras que o
   cliente mandou pôr na capa (um nome, um lugar) entram como ele escreveu, com acento, em TODAS as opções: o
   que muda entre elas é a foto, o desenho e qual palavra é a enorme. Guarde o título
   que vai com a capa na nota do slide: `projeto mudar sl1 --peca <id> nota="<título sugerido>"` (o título
   do cliente, quando ele deu).
4. **As peças de cada capa.** `recortar midias/rostos/NN.jpg --saida midias/rosto-1.png`, abra a prévia e olhe
   as bordas. Se ele avisar que o recorte "termina estreito" (só cabeça e pescoço), troque de quadro; nunca
   esfume, apague nem escureça um pedaço do recorte por conta própria (com Pillow, ffmpeg ou uma forma por
   cima): vira uma mancha. O fundo é uma cena do assunto TRATADA (borrada, escurecida, com cor) ou uma cor
   forte, nunca um quadro do vídeo cru (`referencias/acabamento.md`). Fundo, objeto ou cena que não
   existe: `imagem gerar --arquivo <descrição.txt> --tamanho paisagem --fundo opaco --saida
   midias/fundo-1.png` (um objeto solto: `--fundo transparente`), sempre SEM texto dentro da imagem. Foto
   real de um assunto: `banco buscar` e `banco pegar`. De 1 a 4 imagens geradas por pedido: cada uma custa.
5. **Montar e olhar.** `frame --peca <id> --previa youtube` e `frame --peca <id>` em cada capa. Confira
   "Antes de entregar" do `GOSTO.md`, item por item. Um "não": refaça. No máximo 3 voltas por capa, e uma
   volta é: juntar TODAS as correções da capa e olhar uma vez (a prévia pequena, onde se julga). Empurrar
   um elemento 2% e olhar de novo não é volta, é custo: três capas se fecham em 6 a 9 `frame` no total
   (num pedido de 12/11 foram 29 `frame` e 17 empurrões de elemento, 23 minutos para três capas).
6. **A resposta**: uma linha por capa, com o título sugerido. Com várias capas, diga que ele pode subir
   todas no "Testar e comparar" do YouTube.

## O que serve da biblioteca

```
rostos entrada/video.mp4 entrada/galeria/*.mp4 --saida midias/rostos
recortar midias/rostos/03.jpg --saida midias/rosto.png
projeto midia por midias/rosto.png
projeto peca nova --tipo slides --formato youtube --nome "Capa 1" --unica --fundo fundo-1
projeto elemento por --peca capa-1 --midia rosto --x 50 --y 4 --largura 48 --contorno "#ffffff,10" --sombra "0,0,60,#000000aa"
projeto elemento por --peca capa-1 --partes '[{"texto":"PARE DE "},{"texto":"ERRAR","cor":"#111111","fundo":"#ffe500"}]' --fonte "Archivo Black" --peso 400 --tamanho 150 --cor "#ffffff" --sombra "0,8,0,#000000" --rotacao -3 --x 4 --y 20 --largura 46
frame --peca capa-1 --previa youtube
```

- Isto é só a forma dos comandos. As receitas de acabamento, uma por jeito de capa, estão em
  `referencias/acabamento.md`: cada capa do pedido usa uma receita diferente.

- `--previa youtube` mostra a capa pequena, como aparece na lista do YouTube. É ali que se julga.
- Nada no canto de baixo à direita: o YouTube põe a duração ali. O `projeto conferir` recusa.
- Fontes de capa: Anton, Archivo Black, Montserrat (use um peso que a família tem: Anton e Archivo Black
  só têm o 400).
- O tamanho da letra: `--tamanho` é em px de um slide de 1080 de largura, e a capa tem 1920. A palavra
  principal vai de `--tamanho 100` para cima (o exemplo usa 170). Nenhuma palavra abaixo de `--tamanho 62`.
  **A conta antes de escrever** (a palavra não quebra, ela sai do slide): a largura de uma linha, em % da
  capa, é perto de `letras × tamanho × 0,045` numa letra condensada (Anton, Bebas Neue) e `× 0,06` numa
  larga (Sora, Montserrat em 800). "PARE DE" (7 letras) em Anton 190: 7 × 190 × 0,045 = 60%. Uma linha de
  12 letras em Anton cabe em metade da capa (50%) até `--tamanho 92`; para a letra ficar enorme, quebre em
  linhas de 5 a 8 letras (uma linha por palavra). Uma faixa ou pílula atrás da palavra soma uns 6% à largura.
- Clarear ou dar cor à foto, com a mão leve: `--ajuste '{"brilho":110,"contraste":105,"saturacao":120}'`.
- A foto recortada encosta na base: `--y` e `--largura` de modo que o corpo saia pelo pé do quadro.

## Numa edição

`referencias/edicao.md`: "troca a frase da 2", "mais uma opção", "só a 2", foto nova. Mexa só na capa que
o pedido cita.

## Exemplo

`exemplo/projeto.json`: um projeto pronto, para ver que peças e que campos uma capa tem. `exemplo/LEIA.md` diz
como foi montado. Ele mostra a forma, não o gosto: o acabamento de cada capa vem de `referencias/acabamento.md`.
