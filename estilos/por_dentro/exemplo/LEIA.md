# Exemplo

Cinco segundos em 3D, sem ninguém na câmera: o coração batendo mais rápido com a adrenalina, a câmera chegando
perto, o rótulo preso ao átrio e a barra dos batimentos subindo. A cena é a `cena.js` que a tela `cena3d` traz.

`projeto.json` é um projeto pronto, para LER como referência: que peça, que cartão, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

`cenas/` guarda cenas inteiras no formato que você escreve (`function montar(THREE, kit)`): a traqueia, o coração,
o cérebro, a mielina, o raio-X e um motor. Leia a que se parece com o seu plano e copie o jeito (o material, a luz,
a câmera, as partes que dão a forma), nunca os objetos.

## Como foi montado

Só com a ferramenta, nesta ordem:

```
projeto peca nova --formato reels --nome 'Adrenalina por dentro' --id por-dentro --fundo '#06070f'
projeto trecho por --vazio 5
projeto tela nova cena3d --de estilos/por_dentro/recursos/telas/cena3d
projeto cartao por --tela cena3d --em 0 --ate 5 --lado centro --campos '{"falas":true,"escala":0.5}'
projeto conferir
frame --peca por-dentro --folha
```

Num trecho de outra peça (alguém falando e, dos 12 aos 16 s, o coração por dentro), a peça e a voz já existem: só
`projeto tela nova cena3d --de …`, a cena em `biblioteca/src/telas/cena3d/cena.js` com o segundo 0 no começo do
cartão, e `projeto cartao por --tela cena3d --em 12 --ate 16 --lado centro --campos '{"escala":0.5}'`.
