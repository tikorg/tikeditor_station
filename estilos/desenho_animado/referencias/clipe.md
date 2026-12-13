# O clipe da cena

Um trecho da cena feito de novo como desenho animado de verdade, a partir dos quadros da própria cena, e posto no
lugar dele. O kit 3D anda, segue e corta bem; numa reação ou num gesto curto o boneco do kit pode ficar duro. Ali, o
clipe deixa o momento vivo.

## Quando usar

- **Uma reação**: o susto, a risada, a cara que cai, o alívio.
- **Uma coisa que reage**: o mofo que cresce na parede, a planta que murcha, o remédio que borbulha, a pilha que
  desaba.
- **Um gesto curto**: pôr o chapéu, pegar o envelope, acenar, abrir o frasco.

Nunca para uma caminhada longa, alguém passando por uma porta, a câmera indo de um lugar para outro ou um texto que
precisa ficar escrito: o vídeo gerado inventa pernas, portas e letras, e o kit faz isso melhor. No máximo 2 ou 3 por
vídeo, nos momentos que contam. Cada clipe é pago. Peça os clipes só depois que a folha da peça passou: uma mudança no
`cena.js` depois deixa o clipe fora da cena, e pedir de novo sobre quadros novos é pago de novo.

## O plano do clipe, no `cena.js`

O clipe tem 4 s (121 quadros) e fica inteiro dentro de UM plano, fora das passagens. Os planos curtos da história (2 a
3,5 s) não cabem um: o momento que vai ganhar clipe nasce, já no passo 4 do SKILL, num plano de 4,5 s ou mais, com a
câmera andando devagar (um empurrão lento: parada, ela entra na conta da câmera parada) e com a pose do começo do gesto
no começo do trecho e a do fim no fim (o clipe parte de um quadro da cena e chega no outro). Assim a conta dos planos
não o acusa de longo demais nem de câmera parada.

## Como pedir

1. **O trecho**: comece uns 0,3 s depois do corte e termine antes da próxima passagem. Com o plano curto demais, a
   resposta diz que nenhum `--em` serve: alongue o plano no `cena.js`, registre a tela de novo e peça outra vez.
2. **O pedido**, com a peça e o segundo da peça em que o trecho começa:

   ```
   imagem video "<em inglês: o que acontece entre os dois quadros>" --peca <id> --em <segundo> --saida midias/<nome>.mp4
   ```

   Com mais de um cartão de cena 3D na peça: `--cartao <id>`. A frase diz só o movimento (quem faz o quê, como
   reage); os personagens, o lugar e o traço vêm dos quadros. Exemplo: `"the man puts the hat on and smiles, the
   mould on the wall grows and pulses"`.
3. **A estação faz o resto**: desenha a cena sozinha nos dois quadros (sem os rótulos, o painel e a legenda), confere
   que é desenho, anima o trecho e põe o clipe no cartão no lugar exato: cada quadro do clipe é um quadro da peça. Os
   rótulos, o painel e a legenda da cena continuam por cima do clipe.
4. **Olhe a emenda**: `frame --peca <id> --segundos 12.4,16.2` (num clipe de 12,3 s a 16,3 s): um segundo logo
   depois do começo do clipe e um logo antes do fim (a resposta do `imagem video` traz a linha pronta). O começo e o
   fim do clipe devem ser os quadros da cena ali, sem pulo; o rosto de cada personagem, o mesmo.

A resposta da ferramenta diz quando o trecho não serve (cruza um corte, cai numa passagem, passa do cartão) e o que
mudar no `--em`.

## Depois

- **Mudou o `cena.js` naquele plano?** `projeto conferir` avisa que o clipe pode não bater mais com a cena. Olhe a
  emenda com o `frame` que ele sugere; se pular, peça o clipe de novo no mesmo `--em`.
- **Pedir de novo** no mesmo trecho troca o clipe. As mesmas palavras sobre os mesmos quadros não são cobradas de novo.
- **Tirar os clipes**: `projeto mudar <cartão> campos.clipes=[]` tira todos do cartão. Para ficar só com alguns,
  tire todos e peça de novo os que ficam, com as mesmas palavras e o mesmo `--em`: não são cobrados de novo.
