# Exemplo

Um vídeo deitado: a gravação inteira, uma lista que acende na fala, uma foto pequena ao lado, o chamado no fim e música.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por entrada/gravacao.mp4 --id g --nome Gravação
projeto falas --midia g --de out-fala.json
projeto peca nova --formato youtube --nome Pimenta
projeto trecho por --midia g
projeto cartao por --tela lista --em 'fala:"O primeiro"' --ate 'fim:"antes de abrir"+1' --lado esquerda --campos '{"titulo": "Três cuidados", "itens": [{"texto": "Vidro esterilizado", "em": "fala:\"O primeiro\""}, {"texto": "Coberta pelo vinagre", "em": "fala:\"O segundo\""}, {"texto": "15 dias fechado", "em": "fala:\"O terceiro\""}]}' --passo 'Marcando os três cuidados'
projeto midia por midias/pimenta.png --nome 'Pimenta em conserva'
projeto sobre por --midia pimenta --em 'fala:"a pimenta toda"' --ate 'fim:"pelo vinagre"+0.3' --solta --x 72 --y 40 --tamanho 40 --entra esmaecer --sai esmaecer
projeto cartao por --tela fechamento --em 'fala:"Se gostou"' --ate fim --campos '{"forma": "sobre", "botao": "Salva e manda para um amigo", "botaoEm": "fala:\"salva esse\""}'
projeto midia por midias/trilha.mp3 --nome Trilha
projeto medir g
projeto musica por --midia trilha --abaixo 18
projeto conferir
frame --peca pimenta --folha
```

A gravação (`g`) ou a narração (`n`) deste exemplo é um arquivo de teste de cor lisa, com a fala escrita à mão: ele não vem na pasta (um exemplo não guarda vídeo). Num pedido, a gravação é a do cliente e a fala vem da transcrição.

As imagens estão em `midias/` (cores lisas ou desenhos de teste, no lugar das fotos de um pedido).

O `projeto conferir` deste projeto termina sem erros.
