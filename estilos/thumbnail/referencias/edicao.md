# Numa edição

O pedido manda. Rode `projeto ver`: cada capa é uma peça, com os elementos como o cliente deixou.

- Mexa só no que foi pedido. "Troca a frase da 2" = só o texto da peça da capa 2: `projeto mudar <elemento>
  --peca <capa 2> texto="…"`. As outras capas e o que ele ajustou à mão ficam como estão.
- "Mais uma opção": uma peça a mais (`projeto peca nova --tipo slides --formato youtube --unica`), com uma
  IDEIA nova: outra direção de `direcoes.md`, outra frase, outra foto. Guarde o título sugerido na nota
  do slide.
- "Só a 2": tire as outras peças (`projeto peca tirar <id>`). A que fica é a capa do pedido.
- Foto nova: `recortar` de novo, `projeto midia por` e `projeto mudar <elemento> --peca <id> midia=<id>`.
  Uma imagem gerada que ficou boa fica: só refaça a que foi criticada.
- Depois: `frame --peca <id> --previa youtube` e `frame --peca <id>` na capa que mudou, `projeto conferir`,
  e a lista "Antes de entregar" do `GOSTO.md` de novo só nela.
- Na resposta, diga o que mudou em cada capa, numa linha.
