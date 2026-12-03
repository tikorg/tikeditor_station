# Exemplo

Um vlog do YouTube de 2:40 feito com os 5 clipes de um dia de praia, gravados na ordem. Abre com 6 momentos
do dia inteiro e `NO VÍDEO DE HOJE` por cima, segue com o lugar na tela, o botão de se inscrever, a música por
baixo, legenda só na voz de quem está longe (o motorista no carro, o pintor na praia), cada um na sua cor, e
acaba numa fala que fecha o dia.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido:
o pedido de cada cliente é outro. As palavras das legendas foram trocadas por palavras
genéricas.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem (os segundos de cada trecho são DO CLIPE):

```
transcrever entrada/05.mp4 out/fala-1.json
python3 estilos/vlog/recursos/fala_dificil.py entrada/05.mp4 out/fala-1.json
projeto peca nova --formato youtube --nome 'Vlog do dia' --id vlog
projeto midia por entrada/05.mp4 --id c1 --nome 'Clipe 1'
projeto falas --midia c1 --de out/fala-1.json
projeto trecho por --midia c3 --de 104 --ate 105.7 --volume 0
projeto cartao por --tela titulo --em 0.3 --ate 10 --campos '{"texto":"No vídeo de hoje"}'
projeto trecho por --midia c1 --de 32.6 --ate 39.2
projeto cartao legenda --em 13.2 --ate 34.5 --vozes '{"C":"motorista","B":"esposa"}'
projeto cartao legenda --em 53.2 --ate 83.5 --vozes '{"A":"pintor"}'
projeto cartao por --tela inscrever --em 10.6 --ate 14.6 --lado embaixo --campos '{"inscrever":"Inscreva-se"}'
projeto cartao por --tela titulo --em 34.8 --ate 37.3 --x 50 --y 78 --campos '{"texto":"Na praia"}'
banco buscar "summer beach travel" --tipo musica
banco pegar 7
projeto midia por entrada/banco/mixkit-1072.mp3 --id mus1 --nome 'Música do banco'
projeto medir c1
projeto musica por --midia mus1 --abaixa-na-fala
projeto zoom alternar --escalas 1,1.18
projeto conferir
```
