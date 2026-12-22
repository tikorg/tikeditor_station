# Abertura em 3D: a frase, o celular, a lente e a marca

Abra quando o começo do vídeo tem que parar quem está rolando a tela: um lançamento, uma marca nova, um anúncio. São 7
segundos num plano só. A frase enche o quadro; a câmera recua e ela estava na tela de um celular; ele vira de costas; a
câmera entra na lente dele, que se abre em peças e se fecha com a logo dentro; a luz sai do vidro e vira o chão claro da
cena seguinte. Daí em diante é o filme contínuo (`filme_continuo.md`).

## A ordem

1. **As quatro falas**, 1 a 3 palavras em cada linha. Leia só elas, em sequência: são uma provocação e a resposta.
   A primeira é uma pergunta ou uma afirmação que cabe NUMA tela, porque é lá que ela está; a segunda responde; a terceira
   é o nome; a quarta puxa o resto do filme.
2. **A logo.** A da conta entra sozinha. Precisa ter o fundo transparente; escura, use `logoBranca: true`. Uma logo comprida
   fica pequena no vidro: prefira só o símbolo dela. Sem logo nenhuma, a lente fica vazia e o nome embaixo faz o trabalho.
3. `projeto tela nova abertura_3d --de estilos/animado/recursos/telas/abertura_3d --passo "<…>"`, com as SUAS falas. As do
   exemplo são de outra marca. O cartão vai de 0 a 7,6 s; a última fala fica até o fim dele.
4. **O resto do filme** é outra tela, feita como `filme_continuo.md` diz, com `--entra corte --sai corte`. Ela começa no
   segundo em que a abertura acaba, no MESMO chão claro (`papel`, #f5f5f6), e a primeira forma nasce no meio do quadro.
5. **A música** entra no segundo 0 e cresce quando a luz sai do vidro, aos 6,2 s: é ali que bate o tempo mais forte
   (`node estilos/animado/recursos/batida.mjs <a música>`).

## O que não muda

- **A ordem e os segundos da abertura são os da tela.** O que muda é o texto, a logo e as cores (`corpo`, `noite`, `papel`).
- **O vídeo pedido tem menos de 12 s?** A abertura toma quase tudo: a última fala é o convite, e não há segunda tela.
- **Os sons dela já vêm no `tela.json`**, no segundo certo. Não ponha outros por cima.

## Em pé e deitado

A mesma tela serve aos dois: em pé, a fala fica em cima do celular e embaixo da lente; deitado, ao lado. Olhe os dois:
`frame --peca <id> --movimento 0-6` e o quadro de 5,4 s, onde a logo está inteira.
