# Exemplo

Uma tartaruga de lenço laranja que pisca e acena, numa volta de 3,2 s, quadrada e sem fundo.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por midias/base.png --id base
projeto midia por midias/braco-fora.png --id braco-fora
projeto midia por midias/braco-dentro.png --id braco-dentro
projeto midia por midias/olhos-fechados.png --id olhos-fechados
projeto peca nova --formato quadrado --fundo transparente --saida gif --nome Acenando
projeto trecho por --vazio 3.2
projeto cartao por --tela personagem --em 0 --ate 3.2 --x 50 --y 50 --entra corte --sai corte --sem-som --campos '{"pe": 470, "altura": 380, "poses": {"base": {"midia": "base"}, "braco-fora": {"midia": "braco-fora"}, "braco-dentro": {"midia": "braco-dentro"}, "olhos-fechados": {"midia": "olhos-fechados"}}, "trocas": [{"em": 0, "pose": "base"}, {"em": 0.4, "pose": "olhos-fechados"}, {"em": 0.5333, "pose": "base"}, {"em": 1.0, "pose": "braco-fora"}, {"em": 1.2667, "pose": "braco-dentro"}, {"em": 1.5333, "pose": "braco-fora"}, {"em": 1.8, "pose": "braco-dentro"}, {"em": 2.0667, "pose": "base"}], "movimentos": [{"tipo": "respirar", "em": 0, "ate": 0.9}, {"tipo": "assentar", "em": 2.0667, "ate": 2.6}, {"tipo": "respirar", "em": 2.6, "ate": 3.2}]}'
projeto conferir
frame --peca acenando --laco
frame --peca acenando --figurinha
projeto conferir
```

As imagens estão em `midias/`: a base e as poses dela, no acabamento que o cliente recebe (volume, luz e contorno limpo).

O `projeto conferir` deste projeto termina sem erros.
