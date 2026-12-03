# Exemplo

Três slides: a capa com o rótulo e o título em duas cores, uma lista com ícones e a marca no rodapé, e o fechamento com a marca grande. Os pontos de página ficam à esquerda, na margem. É pequeno de propósito; um carrossel de verdade tem 6 a 10 e ocupa mais o slide.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto peca nova --tipo slides --formato feed --nome 'Pão' --cores '{"cor1": "#b45309", "texto": "#1c1917", "suave": "#78716c"}' --pontos '#b45309,8,93.5,esquerda'
projeto elemento por --peca pao --texto 'PADARIA AURORA' --tamanho 30 --peso 700 --cor '#ffffff' --fundo-do-texto cor:cor1 --caixa-alta --espacamento 0.08 --x 8 --y 7
projeto elemento por --peca pao --partes '[{"texto": "Seu pão dura "}, {"texto": "o dobro", "cor": "cor:cor1"}, {"texto": " assim"}]' --tamanho 104 --peso 800 --cor cor:texto --x 8 --largura 84 --abaixo-de el1 --folga 4
projeto elemento por --peca pao --texto 'Arraste para o lado →' --tamanho 26 --cor cor:suave --alinhamento direita --x 8 --y 92.3 --largura 84 --fonte Manrope
projeto slide por --peca pao --fundo '#fffbeb'
projeto elemento por --peca pao --slide sl2 --texto '3 cuidados' --tamanho 88 --peso 800 --cor cor:texto --x 8 --y 8 --largura 84
projeto bloco lista --peca pao --slide sl2 --abaixo-de el1 --folga 5 --dados '{"itens": [{"titulo": "Saco de pano", "texto": "O plástico abafa e amolece a casca.", "icone": "check"}, {"titulo": "Fora da geladeira", "texto": "O frio resseca o miolo em um dia.", "icone": "check"}, {"titulo": "Congele fatiado", "texto": "Tire só o que vai comer.", "icone": "check"}]}' --destaque cor:cor1 --cor-suave cor:suave
projeto bloco marca --peca pao --slide sl2 --alinhamento direita --cor cor:texto
projeto slide por --peca pao --fundo '#fffbeb'
projeto elemento por --peca pao --slide sl3 --partes '[{"texto": "Pão fresco todo dia, "}, {"texto": "das 6h às 19h.", "cor": "cor:cor1"}]' --tamanho 84 --peso 800 --cor cor:texto --alinhamento centro --x 8 --y 24 --largura 84
projeto bloco marca --peca pao --slide sl3 --dados '{"empilhado":true}' --tamanho 54 --cor cor:texto --abaixo-de el1 --folga 8
frame --peca pao
projeto conferir
```

O `projeto conferir` deste projeto termina sem erros.
