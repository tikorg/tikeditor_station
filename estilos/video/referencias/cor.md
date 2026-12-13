# A cor

Abra quando a gravação tem várias partes, quando um apoio destoa da pessoa, ou quando o pedido fala de
cor. **O pedido manda**: "mais vivo", "mais quente", "em preto e branco", "igual ao vídeo que mandei" valem
mais que tudo aqui. Sem pedido, a cor boa é a que ninguém nota: a pele com cor de pele, as partes iguais.

## O que já é feito

- Na gravação, nada: uma parte gravada em HDR (o iPhone grava assim) ou com a cor diferente das outras não
  é acertada sozinha. Faça o arquivo tratado com ffmpeg (o mesmo tamanho e o mesmo relógio da original),
  `projeto midia por <arquivo> --nome "…"` e `projeto mudar <trecho> midia=<id>` em cada trecho, e diga na
  resposta o que fez. Abra um quadro de cada parte: a pele e a parede iguais.
- As telas usam as cores da marca da conta (`marca.json`): não troque por outras. Com uma arte ou um vídeo
  para seguir, o fundo, a legenda e cada peça de um cartão (`projeto peca cor`) saem na cor dele, tirada do
  pixel (`AGENTS.md`, "As cores são as da arte").

## As formas

1. **Deixar como foi gravado.** Quase sempre. A câmera e a luz são do cliente.
2. **Igualar as partes** (o arquivo tratado, acima), à cor da parte mais longa. Uma parte com a pele
   vermelha ou a parede verde, que você não acertou: confira nos quadros e diga na resposta.
3. **Igualar um apoio à pessoa.** Um plano do banco muito mais frio (azul) ou mais quente (laranja) que a
   gravação salta no corte. Antes do `apoio`: `ffmpeg -i /work/entrada/banco/<id>.mp4 -vf
   "colortemperature=temperature=5500,eq=saturation=0.9" -an out/<id>-cor.mp4` (temperatura mais baixa =
   mais quente; `eq=brightness=0.03` clareia), e corte o arquivo novo. Ou troque de plano.
4. **Um momento com outra cor**: o "antes", o problema, uma lembrança em preto e branco (`-vf hue=s=0` no
   apoio), e a cor voltando na virada da fala. É a gramática do Documentário
   (o "antes" de um vídeo de voz sobre imagens); num vídeo de uma pessoa falando, só nos apoios, e só
   com motivo. Numa gravação com um vídeo por cima (o celular, o círculo da câmera), o trecho em que
   ele é o que se vê fica em preto e branco só no vídeo por cima. Com zoom, o `--conjunto` já parte o por cima
   (`gravacao-de-tela.md`, "A tela e a câmera juntas"); sem zoom, `projeto sobre partir <id> --em 'fala:"…"'`
   no começo e no fim do momento. Nos dois, `projeto mudar <o do meio> filtro=pb`; o vídeo dele continua de
   onde estava. A cor liga e desliga seca: esconda a emenda com um `lampejo` (`transicoes.md`).
5. **A gravação inteira com outra cor**: só pedido ("mais vivo", "mais quente"). Os mesmos quadros e o
   mesmo som: `ffmpeg -i /work/entrada/<gravação> -vf "eq=saturation=1.12:contrast=1.04" -c:a copy
   out/gravacao-cor.mp4`, abra um quadro de cada parte, e então `projeto midia por out/gravacao-cor.mp4
   --nome "com a cor nova"` e `projeto mudar <trecho> midia=<id>` em cada trecho. Pouco: 5 a 15% de
   saturação, 2 a 5% de contraste.

## Olhar

- A pele primeiro: nem laranja, nem cinza, nem vermelha. Depois o branco da parede ou da roupa: branco, não
  azul nem amarelo.
- Abra um quadro em cada parte e em cada apoio (`frame --peca <id> --segundos …`), lado a lado (`frame
  --peca <id> --folha`).
- Você não vê a tela do cliente: na dúvida entre mexer e não mexer, não mexa.
