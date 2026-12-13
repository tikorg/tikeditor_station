# Exemplo

Vinte segundos e meio em desenho animado, em sete planos e quatro lugares (a sala de casa à noite, dentro do corpo, a
cidade e o consultório): de noite, no sofá, a paciente passa mal olhando o celular, com o abajur e a TV acesos; dentro
dela, o exército de germes nasce um a um e avança; de manhã a câmera desce do céu sobre a cidade girando em volta
dela até a frente dela e segue com ela andando (o plano longo, 5,5 s); no consultório a médica entrega o remédio, com
a câmera girando por cima do ombro da paciente; ela entende e comemora (clarão, tranco, estouro); dentro dela, a
pílula chega pulando e os germes somem; ao meio-dia ela vem leve na frente do povo e a câmera desce do alto até o
sorriso dela. A sala e o consultório são lugares prontos
(`D.lugarPronto`); dentro do corpo é montado à mão com duas luzes. A cena é a `cena.js` que a tela `cena3d`
desta skill traz; `cenas/consultorio.js` é a mesma, para ler aqui.

`projeto.json` é um projeto pronto, para LER como referência: que peça, que cartão, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

Da cena, copie o jeito: cada lugar montado uma vez e usado em vários planos, o mundo vivo (gente e carros andando em
todo plano da rua), a câmera que nunca para (a grua, o `segue`, a `orbita`, o plano do alto), a fusão entre lugares, o
objeto passando de mão em mão, a luz contando a hora, o foco em quem fala, a reação maior que a vida. Nunca copie a
história.

## Como foi montado

Só com a ferramenta, nesta ordem:

```
projeto peca nova --formato reels --nome 'O dia da consulta' --id desenho-animado --fundo '#e8e4dc'
projeto trecho por --vazio 12
projeto tela nova cena3d --de estilos/desenho_animado/recursos/telas/cena3d
projeto cartao por --tela cena3d --em 0 --ate 12 --lado centro --campos '{"escala":0.5}'
projeto conferir
frame --peca desenho-animado --folha
```

Num pedido de verdade as falas vêm antes (`voz … --trecho`, uma frase por chamada), e os planos da cena caem nos
segundos delas (`projeto falas`).
