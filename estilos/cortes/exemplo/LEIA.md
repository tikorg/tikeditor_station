# Exemplo

Dois cortes em pé da mesma gravação deitada, cada um com nota, motivo e a faixa do título nos 3 primeiros segundos.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por entrada/gravacao.mp4 --id g --nome Gravação
projeto falas --midia g --de out-fala.json
projeto peca nova --formato reels --nome 'Corte 1 · A dieta que funciona' --nota 9 --motivo 'abre com uma pergunta e fecha a ideia em 15 s'
projeto trecho por --peca corte-1-a-dieta-que-funciona --midia g --de 'fala:"Muita gente"' --ate 'fim:"consegue manter"' --encaixe inteiro
projeto cartao por --peca corte-1-a-dieta-que-funciona --tela faixa --em inicio --ate 3 --campos '{"texto": "Dieta sem carboidrato funciona?"}'
projeto peca nova --formato reels --nome 'Corte 2 · O horário do treino' --nota 7.5 --motivo 'curto e direto, fecha com uma frase que se repete'
projeto trecho por --peca corte-2-o-horario-do-treino --midia g --de 'fala:"Outra dúvida"' --ate 'fim:"não falta"' --encaixe inteiro
projeto cartao por --peca corte-2-o-horario-do-treino --tela faixa --em inicio --ate 3 --campos '{"texto": "Qual o melhor horário para treinar?"}'
projeto conferir
frame --peca corte-1-a-dieta-que-funciona --folha
```

A gravação (`g`) ou a narração (`n`) deste exemplo é um arquivo de teste de cor lisa, com a fala escrita à mão: ele não vem na pasta (um exemplo não guarda vídeo). Num pedido, a gravação é a do cliente e a fala vem da transcrição.

O `projeto conferir` deste projeto termina sem erros.
