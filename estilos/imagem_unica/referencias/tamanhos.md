# Imagem: um conteúdo, três tamanhos

Abra quando o pedido quer a mesma imagem em mais de um tamanho. O pedido manda.

- Monte UMA peça primeiro, no tamanho principal (o `feed`), até ficar boa.
- Os outros tamanhos saem dela: `projeto peca copiar <id> --formato stories` e `--formato quadrado`. A
  cópia mantém a largura útil, muda a letra (× 1,08 no `stories`, × 0,84 no `quadrado`) e recoloca as
  alturas entre as margens do formato; as três ficam no mesmo grupo.
- **A cópia NÃO rearruma.** Ela centra o conjunto do feed no quadro novo: num `stories` o desenho sai
  encolhido no meio, com um terço do quadro vazio em cima e embaixo. Abra o quadro da cópia e
  redistribua, sempre: **no `stories` o conteúdo vai de 14% a 82% da altura** (acima e abaixo disso a
  rede cobre), com a coisa grande e o bloco principal MAIORES que no feed (× 1,2 a 1,4, não só os 8% da
  cópia) e os vãos entre os blocos abertos. Exemplo, um aviso de feriado copiado do feed (`el2` a data,
  `el3` o mês, `el4` a faixa, `el5`/`el6` o texto dela, `el7` a logo):

  ```
  projeto mudar el1 --peca <cópia> y=15
  projeto mudar el2 --peca <cópia> y=19 tamanho=400
  projeto mudar el3 --peca <cópia> y=44 tamanho=88
  projeto mudar el4 --peca <cópia> y=54 altura=22
  projeto mudar el5 --peca <cópia> y=58 tamanho=80
  projeto mudar el6 --peca <cópia> y=66 tamanho=64
  projeto mudar el7 --peca <cópia> y=78
  frame --peca <cópia>
  ```

  Um `frame` depois de rearrumar, não um por elemento.
- Olhe cada cópia (`frame --peca <id>`) e ajuste só o que o tamanho pede: no `stories` o texto pode
  crescer um pouco e nada fica nos 14% de cima nem nos 18% de baixo (a rede cobre); no `quadrado` o texto
  encolhe um pouco e uma linha de apoio pode sair.
- A medida de costume: o texto do `stories` uns 8% maior que o do `feed`; o do `quadrado`, uns 16% menor.
- O `quadrado` é o mais apertado. Se não couber, diminua o visual nele. Nunca corte texto.
- O conteúdo é o mesmo nos três: as mesmas palavras, os mesmos números.
- Abra as três e compare: o título com o mesmo peso nas três, o visual enchendo o espaço (na imagem de uma
  ideia só, o vazio inteiro do mesmo lado), nada colado na
  borda, nada importante sob a moldura do `stories` (o `projeto conferir` avisa).
