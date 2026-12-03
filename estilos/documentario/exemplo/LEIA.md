# Exemplo

Quatro imagens trocando nas palavras: o "antes" em preto e branco, a virada com clarão, um número, três itens e o fechamento com a marca.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por entrada/gravacao.mp4 --id g --nome Gravação
projeto falas --midia g --de out-fala.json
projeto peca nova --formato reels --nome Pão --fundo '#111111'
projeto trecho por --midia g
projeto midia por midias/fabrica.png
projeto midia por midias/massa.png
projeto midia por midias/forno.png
projeto midia por midias/farinha.png
projeto sobre por --midia fabrica --em inicio --ate 'fala:"Hoje"' --filtro pb --aproxima 7
projeto sobre por --midia massa --em 'fala:"Hoje"' --ate 'fala:"antes de ir"' --entra clarao
projeto sobre por --midia forno --em 'fala:"antes de ir"' --ate 'fala:"São três"'
projeto sobre por --midia farinha --em 'fala:"São três"' --ate 'fala:"Passa na"' --entra soco
projeto cartao por --tela numero --em 'fala:"dezoito horas"-0.6' --ate 'fala:"São três"-0.2' --lado centro --escurece --campos '{"valor": 18, "valorEm": "fala:\"dezoito\"", "rotulo": "horas de descanso da massa"}'
projeto cartao por --tela chips --em 'fala:"farinha"-0.3' --ate 'fala:"Passa na"-0.2' --lado embaixo --campos '{"itens": [{"texto": "Farinha", "em": "fala:\"farinha\""}, {"texto": "Água", "em": "fala:\"água\""}, {"texto": "Sal", "em": "fala:\"sal\""}]}'
projeto cartao por --tela fechamento --em 'fala:"Passa na"' --ate fim --campos '{"linhas": [{"texto": "Passa na padaria e prova", "em": "fala:\"Passa na\""}]}'
projeto conferir
frame --peca pao --folha
```

A gravação (`g`) ou a narração (`n`) deste exemplo é um arquivo de teste de cor lisa, com a fala escrita à mão: ele não vem na pasta (um exemplo não guarda vídeo). Num pedido, a gravação é a do cliente e a fala vem da transcrição.

As imagens estão em `midias/` (cores lisas ou desenhos de teste, no lugar das fotos de um pedido).

O `projeto conferir` deste projeto termina sem erros.
