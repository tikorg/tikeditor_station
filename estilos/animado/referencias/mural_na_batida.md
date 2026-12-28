# Mural na batida: os trabalhos do cliente estouram com a música

Abra para uma retrospectiva, um agradecimento, um marco (anos, clientes, entregas), os melhores momentos, uma virada de ano, **ou uma
tela que vai enchendo até o auge** (um dia corrido, tudo o que um serviço faz): quando há **três ou mais vídeos ou fotos**, do cliente
ou do banco, e o vídeo anda pela música. **Não é um filme pronto: são cinco peças.** Você escolhe
quais entram, em que ordem, com que material. Uma peça sozinha, de 2 a 4 s, também serve no meio de outro vídeo.

## A ordem do trabalho

1. **Que ideia fica?** Uma frase ("três anos cuidando de vocês"). O número e as linhas saem dela.
2. **O material é o conteúdo.** Os melhores vídeos do cliente, os mais recentes, um diferente do outro. Olhe cada um: rosto bem
   enquadrado, nada de tela preta no começo, nenhum texto que não possa aparecer. Ele não mandou? Procure na conta antes de pedir.
3. **A música, e a grade dela:** rode `batida`. `passo` é a duração de uma batida, e cada `em` cai numa batida.
4. **Escreva a sequência em uma linha e olhe.** `estoura`, `numero`, `suga`, `entra` é o caminho óbvio: só fique com ele se o pedido
   tiver as quatro ideias. Um aniversário pode abrir no `numero`; um convite, terminar no `assina` sem tela nenhuma.
5. `projeto trecho por --vazio <os segundos do seu filme>`, antes da tela. Depois
   `projeto tela nova mural_na_batida --de estilos/animado/recursos/telas/mural_na_batida --passo "<…>"` com os SEUS campos.
6. **O golpe é da tela `pancada`**, por cima, nas mesmas batidas (`referencias/pancada.md`, na skill de vídeo). O mural sem ela fica
   macio; com ela, bate.

## As peças (`cenas`: uma lista de `{ em, jeito, … }`)

Menos que o mínimo é recusado, com o número da cena.

| `jeito` | O que faz | Serve para | Campos | Mínimo |
| --- | --- | --- | --- | --- |
| `estoura` | os cartões estouram em volta, um grupo por batida, com os de perto fora de foco; o meio fica livre | mostrar muito trabalho de uma vez | `itens` (3 a 15: `midia` ou `texto`) | 1 s; +1 `passo` a cada 3 depois do 4º |
| `numero` | a `linha` se lê ANTES do número ("Obrigado," 2026; "Já são" 90). Cada sinal cai em meia batida e depois vira janela para os vídeos, que trocam na batida | anos, clientes, uma data | `texto` (1 a 6 sinais), `linha` (até 24 letras), `itens` | 1,2 s + meio `passo` por sinal, +1 `passo` com `itens` |
| `suga` | uma tela de edição sobe e puxa tudo para dentro dela | juntar, resumir, virar a página | nenhum | 0,9 s |
| `entra` | a câmera entra na tela até ela ser o quadro | o que vem agora, e o vídeo que roda sem fim | `texto`, `linha`, `midia` (só se o vídeo abre com ela) | 1,6 s; sempre depois de `suga` |
| `assina` | a logo e o nome | o fim | `texto`, `linha` | 1,4 s |

- No cartão todo: `letra`, `marca`, `noite` e `fundo`.
- `fundo: "gravacao"` põe o mural sobre a gravação. Com a pessoa recortada (`projeto pessoa por --frente`), a parede fica atrás dela e
  **o número passa por cima**: atrás do rosto ele come a barba e o contorno do recorte aparece. Deixe a pessoa de um lado.
- `texto` num item vira um cartão de cor com a palavra: para quem tem poucas imagens, misture dois ou três, nunca todos.
- Só número do pedido ou da conta. "+3000 clientes" sem ninguém ter dito é mentira.

## O vídeo que roda sem fim

`estoura` ou `numero` no segundo 0 e `entra` por último, sem `assina`, até o último segundo do vídeo. Não precisa de `midia`: dentro da
tela mora o mesmo chão com que o mural começa, então o fim cai no começo. O texto some sozinho antes do último quadro. A duração é um
número inteiro de batidas, e a `pancada` ganha um golpe no segundo final além do segundo 0: é ele que prepara a volta. Veja o fim e o
começo colados. `midia` em `entra` é para outro caso: a câmera entra num vídeo que CONTINUA depois do mural.

## Confira

- Cada vídeo do mural é reconhecível em meio segundo? Troque os escuros e os parecidos.
- O número fica inteiro e parado por duas batidas, no mínimo.
- No em pé e no deitado: nada importante atrás dos cartões de perto.
