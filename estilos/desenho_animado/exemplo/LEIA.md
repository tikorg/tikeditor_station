# Exemplo

Dez segundos em desenho animado, em três planos: a paciente entra pela porta e anda até a cadeira; a médica, de
jaleco, acena e explica com a mão; a paciente se assusta e depois comemora, com um estouro atrás da cabeça, um
tranco de câmera e um clarão. A cena é a `cena.js` que a tela `cena3d` desta skill traz; `cenas/consultorio.js` é a
mesma, para ler aqui.

`projeto.json` é um projeto pronto, para LER como referência: que peça, que cartão, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

Da cena, copie o jeito: o lugar montado uma vez e usado nos três planos, a câmera andando em cada plano, o foco em
quem fala, as expressões trocadas no segundo certo, a reação maior que a vida. Nunca copie a história.

## Como foi montado

Só com a ferramenta, nesta ordem:

```
projeto peca nova --formato reels --nome 'Na consulta' --id desenho-animado --fundo '#e8e4dc'
projeto trecho por --vazio 10
projeto tela nova cena3d --de estilos/desenho_animado/recursos/telas/cena3d
projeto cartao por --tela cena3d --em 0 --ate 10 --lado centro --campos '{"escala":0.5}'
projeto conferir
frame --peca desenho-animado --folha
```

Num pedido de verdade as falas vêm antes (`voz … --trecho`, uma frase por chamada), e os planos da cena caem nos
segundos delas (`projeto falas`).
