# O texto de cada imagem (o molde)

O texto que vai ao `imagem gerar` é sempre este molde, preenchido com a ficha (`referencias/ficha.md`).
`projeto mascote ficha --dados-de out/mascote/ficha.json` preenche e grava os textos por você; o molde está
aqui para você saber o que cada linha faz e para conferir.
**Copie o molde INTEIRO, linha por linha, sem resumir e sem traduzir.** O que você preenche (`descricao`,
`roupa`, `paleta`, `tom` e a frase da pose) também vai em inglês: o gerador segue melhor. Medido: a mesma
raposa pedida com uma frase solta ganhou uma logo com letras na camisa, a base fazendo joinha e confete
fora das cores da marca; com o molde saiu certa. Grave cada texto num arquivo (`out/mascote/base.txt`,
`out/mascote/<pose>.txt`) e rode `imagem gerar --arquivo <texto> --saida midias/mascote/<nome>.png`.

## A base (a primeira imagem)

```
Create the brand mascot of <EMPRESA>, a business in Brazil.
Character: <descricao>.
Outfit: <roupa>.
Character colors: <paleta>.
Brand colors, for the outfit details and any prop: <as cores da marca>.
Style: <ESTILO>. <JEITO>
Pose: the reference pose of a character sheet: standing, facing the viewer, <EXPRESSAO>, arms (or wings, or paws) relaxed at the sides, feet together.
Full body, centered, square canvas, transparent background, no ground, no floor shadow, no scenery, no frame. No text, no letters, no numbers, no logos anywhere.
```

`<JEITO>` e `<EXPRESSAO>`:

- a ficha tem `tom`: `Personality: <tom>.` e `a calm closed-mouth expression that shows its personality`;
- a ficha não tem `tom`: `Friendly and kind, made for the brand's customers.` e `a warm closed-mouth smile`.

`<ESTILO>` é um destes, inteiro:

- 3D: `soft 3D clay / plush render, like a premium brand mascot: chunky rounded shapes, a head big for the body (about 40% of its height), smooth matte surfaces, soft studio lighting from the front-left, soft shading on the body only, a crisp clean silhouette`
- chapado: `flat 2D vector sticker: solid color fills, one thick dark outline of even width around every shape, at most one flat shade per color, no gradients, no textures, a crisp clean silhouette`
- massinha: `a real handmade plasticine figure photographed for a stop-motion film: hand-rolled modeling clay, visible fingerprints, small tool marks and slightly uneven edges, each part a separate piece of clay pressed onto the body, thick chunky shapes, matte surface, soft studio light from the front-left, a crisp clean silhouette`
- pixel: `retro 16-bit pixel art game sprite: large clearly visible square pixels on one strict grid, about 72 pixels tall in all, a small flat palette, a one-pixel dark outline, two flat shades per color at most, hard pixel edges, no anti-aliasing, no gradients, no blur`

Com um desenho que o cliente já tem (`--ref <imagem>`), a primeira linha passa a ser: `Image 1 is this
character as the customer already has it: keep its design (species, shape, face, colors, clothing) and
redraw it cleanly in the style below.`

## Cada pose (sempre com `--ref midias/mascote/base.png`)

```
Image 1 is our mascot, the brand character of <EMPRESA>. Character: <descricao>. Outfit: <roupa>.
Draw the SAME character as Image 1: same species, same body shape and proportions, same face and eyes, same colors, the same outfit with every detail and accessory in the same colors, the same <ESTILO CURTO> style and lighting. Do not add, remove or change any clothing or accessory.
New pose: <a frase da pose>.
Hold nothing and add no object unless the pose names one. An object the pose names is in the brand colors (<cores>) and white; any writing on it is abstract grey lines, never letters.
Full body, centered, square canvas, transparent background, no ground, no floor shadow, no scenery, no frame. No text, no letters, no numbers, no logos anywhere.
```

`<ESTILO CURTO>`, palavra por palavra: `soft 3D clay render` (3D), `flat 2D vector sticker with a thick even outline`
(chapado), `handmade plasticine stop-motion figure with visible fingerprints` (massinha) ou
`16-bit pixel art sprite with large visible square pixels on the same grid` (pixel).

A resposta do `imagem gerar` diz o tamanho. "O fundo NÃO veio transparente": gere de novo. Recusada
("descreva de outro jeito"): tire da ficha o que pode ser marca de outra empresa, pessoa real ou algo
impróprio.
