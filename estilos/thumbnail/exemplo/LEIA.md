# Exemplo

Uma capa: o rosto recortado à direita, duas palavras grandes com contorno e uma linha de apoio.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por midias/rosto.png --id rosto --nome Rosto
projeto peca nova --tipo slides --formato youtube --nome 'Capa 1' --unica --fundo 'linear-gradient(120deg, #111827, #1e3a8a)'
projeto elemento por --peca capa-1 --midia rosto --x 54 --y 8 --largura 40
projeto elemento por --peca capa-1 --texto 'PARE DE ERRAR' --fonte Anton --peso 400 --tamanho 170 --cor '#ffe500' --contorno '#000000,10' --x 5 --y 18 --largura 48
projeto elemento por --peca capa-1 --texto 'no protetor solar' --tamanho 64 --peso 800 --cor '#ffffff' --x 5 --largura 48 --abaixo-de el2 --folga 3
frame --peca capa-1 --previa youtube
frame --peca capa-1
projeto conferir
```

As imagens estão em `midias/` (cores lisas ou desenhos de teste, no lugar das fotos de um pedido).

O `projeto conferir` deste projeto termina sem erros.
