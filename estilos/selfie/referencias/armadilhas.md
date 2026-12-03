# Coisas que já morderam no Selfie

Abra quando algo sair estranho nos quadros.

- Um efeito solto marcado depois do fim do vídeo não toca. Dois efeitos a menos de 40 ms um do outro
  viram um estalo só: o `projeto conferir` avisa; mantenha o da coisa que o olho está vendo.
- Emoji seguido de espaço pode colar na palavra seguinte: use um espaço que não quebra.
- Uma mensagem de uma linha mais a hora precisa de largura no balão; se o texto é longo demais para uma
  linha e curto demais para duas, a hora cai para a linha de baixo. Encurte o texto.
- Passagens rápidas (`--entra viagem`) borram o que está escrito enquanto duram: nada precisa ser lido
  durante a passagem.
- Um vídeo de apoio mais curto que o tempo em que fica na tela para no último quadro: corte um trecho que cubra (`apoio <arquivo> <nome> --de 3 --ate 9`).
- Um vídeo 4K do banco pesa à toa: o `apoio` já corta e reduz para o formato da peça. Use sempre ele, nunca o arquivo cru.
- Num formato deitado uma foto em pé perde o alto e o baixo: diga onde está o assunto (`apoio … --x 0.5 --y 0.4`).
- Em deitado (16:9) o quadro é mais largo: um cartão posto para o Reels pode sobrar ou cair em cima da
  pessoa. Olhe a folha da cópia (`projeto peca copiar <id> --formato youtube`) antes de dar por feito.
- Um cartão preso numa palavra que é dita duas vezes cai na 1ª: use `fala:"palavra"#2`.
- O clipe do rosto pode durar um pouco mais que a voz da frase: confira em `projeto falas` os segundos das
  frases seguintes depois de cada `rosto`, e a folha.
