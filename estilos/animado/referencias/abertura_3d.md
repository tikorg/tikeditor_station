# Abertura em 3D: o celular, a lente, a logo e a luz, em peças soltas

Abra quando o começo do vídeo tem que parar quem está rolando a tela: um lançamento, uma marca nova, um anúncio. A cena é em
3D e num plano só. **Não é uma vinheta pronta: são cinco cenas**, e você escolhe quais entram e em que ordem. Uma só já serve:
a `logo` sozinha, 2 s, abre ou assina qualquer vídeo.

## A ordem do trabalho

1. **O que faz ESTE público parar?** O nome (se já é conhecido ou é bonito), uma pergunta que cabe numa tela, um convite. A
   abertura começa por aí. Se o assunto já tem uma primeira cena mais forte (um preço, um antes e depois), não use abertura.
2. **O celular e a lente têm motivo aqui?** `tela` e `costas` só quando o assunto vive no celular (um app, pedir, marcar, pagar
   ou falar por ele); `pecas` só quando existe um "por dentro" (uma óptica, um conserto, uma receita guardada). Uma padaria,
   uma escola, uma loja de rua: `logo` e `luz`. A ordem celular, costas, peças é a que todo mundo faz: se a sua lista ficou
   assim, volte ao passo 1.
3. **As falas**: 1 a 3 palavras em cada linha. Leia só elas, em sequência: uma puxa a outra.
4. **A logo.** A da conta entra sozinha. Precisa de fundo transparente; escura, use `logoBranca: true`. Comprida, prefira só o
   símbolo. Sem logo nenhuma, a cena `logo` funciona
   igual: o nome, na fala dela, se forma no vidro (até 12 letras em cada linha).
5. `projeto tela nova abertura_3d --de estilos/animado/recursos/telas/abertura_3d --passo "<…>"`, com as SUAS `cenas`.
6. **O resto do filme** é outra tela, com `--entra corte --sai corte`: `filme_continuo`, `ponto` ou a que o assunto pedir. Se a
   última cena daqui é `luz`, a seguinte começa no MESMO chão claro (`papel`, #f5f5f6; em `filme_continuo`, o campo `chao`).
7. **A música** cresce na cena mais forte, e é ali que bate o tempo (`batida <a música>`).

| `jeito` | O que se vê | Serve para | Mínimo |
| --- | --- | --- | --- |
| `tela` | a frase na tela do celular; a abrir o vídeo, ela enche o quadro e a câmera recua | uma pergunta, um app, um recado | 1,5 s |
| `costas` | o celular gira e fica de costas, com a frase perto | a resposta, uma virada | 1,5 |
| `pecas` | a lente se abre em peças no ar | "por dentro", detalhe, capricho | 0,7 |
| `logo` | a lente se fecha com a logo dentro, e o nome | apresentar, assinar | 1,7 |
| `luz` | a luz sai do objeto e vira o chão claro da frase | o convite, a passagem para o filme | 1,2 |

A emenda é da tela: do celular para a lente, a câmera entra no vidro; da lente para o celular, sai dele. Duas cenas iguais
seguidas são recusadas.

## Aberturas diferentes

Para ver o tamanho da diferença, não para copiar:

- **Uma feira de orgânicos** (3,5 s): `luz` com o convite, `logo` com o nome, e o filme entra nas bancas.
- **Um banco no celular** (4 s): `costas` "sem fila", `tela` com a pergunta de quem vai abrir a conta.
- **Uma marca de óculos** (4 s): `pecas` "cada peça", `logo`. A lente é o assunto.
- **Um estúdio que fecha o vídeo** (2 s, no fim): só `logo`.

## O que não muda

- **A abertura vai até 9 s, e cada cena até 4**: a cena seguinte começa até 4 s depois da anterior, e a última
  até o segundo 7; senão a tela recusa. O resto do vídeo é outra tela.
- **Vídeo de menos de 12 s**: uma ou duas cenas, no máximo.
- **Os sons já vêm**, presos ao segundo de cada cena. Não ponha outros por cima.
- Em pé, a fala fica em cima do celular e embaixo da lente; deitado, ao lado. Olhe os dois: `frame --peca <id> --movimento 0-6`
  e um quadro 1,3 s depois do começo da `logo`, onde ela está inteira.
