# O palco: quando o cliente mandou prints das telas

Abra para o plano curto (até 2 s, no máximo um por filme) em que o print do cliente aparece como é: a tela
do produto numa JANELA inclinada sobre um fundo vivo, a câmera perto de UMA peça dela, e o recuo.

As funções do produto NÃO são mostradas assim: cada uma é uma tomada redesenhada (`referencias/tomada.md`),
e o print é só de onde você lê os textos e o desenho. Um filme feito de print em cima de print sai parado.

O print nunca é a gravação do vídeo e nunca fica parado enchendo o quadro com uma legenda por cima.

## O print é a fonte; a peça grande é redesenhada

- De longe, o print inteiro numa janela (lê-se o que o produto é).
- De perto, um print ampliado fica mole. Por isso a peça que fica grande é um CARTÃO da biblioteca posto em
  cima do print, no lugar exato da peça de verdade, com o TEXTO que está escrito no print.
- Leia o print antes (abra a imagem): o que está escrito no botão, no campo, no número. É esse
  texto que vai no cartão. Um valor que não está no print nem no pedido não é inventado.
- Um print com uma gaveta ou um aviso aberto escurece o resto da tela: prefira o print limpo; se só houver
  esse, aproxime da parte clara.

## Os comandos, na ordem

```
projeto peca nova --formato youtube --fundo vivo            (vivo:escuro numa abertura escura)
projeto trecho por --midia <print> --ate 3.5                (um trecho por print, 2,5 a 4 s cada)
projeto mudar <trecho> janela=sim                           (a janela inclinada; janela=6,14 inclina para o outro lado)
fontes grade entrada/<print>                                (a grade: leia a caixa da PEÇA, x,y,largura,altura em pixels)
projeto zoom por --em <começo do trecho> --ate <+1,8 s> --caixa 2180,1040,640,120 --chegada 0 --volta 1
projeto cartao por --tela controle --segue imagem --caixa 2180,1040,640,120 --em <começo> --ate <fim do trecho> --campos '{…, "apertoEm": <começo + 1,2>}'
```

- A `--caixa` do zoom e a do cartão são a MESMA: a caixa da peça no print, em pixels dele. A ferramenta põe a
  câmera e o cartão no meio dela e escolhe a escala (a peça enche uns 60% do quadro). A peça é pequena: um
  botão, uma linha curta, um campo; nunca a faixa inteira da tela.
- Os tempos de dentro do cartão (`apertoEm`, `itens[].em`) são segundos DO VÍDEO, não contados do cartão.
- `--chegada 0 --volta 1`: o trecho abre JÁ em cima da peça e a câmera recua em 1 s até a janela inteira.
  O contrário (abrir na janela e mergulhar na peça): `--chegada 0.8`, sem `--volta`.
- A escala: 3 a 4 para uma linha ou um botão; 2 a 2,5 para um bloco maior. De 2 para cima a janela fica de
  frente; de longe ela inclina e balança devagar sozinha.
- O cartão preso nasce com `--tamanho` 55 e entra e sai no corte (ele já está lá quando a câmera chega): não
  mande `entrada`. Se ele cobrir mais ou menos que a peça, ajuste o tamanho de 45 a 70. Um cartão sozinho no
  meio do quadro, sem janela, pede 170 a 200 no deitado.

## O tempo de um bloco com print (3 a 4 s)

| Segundo do bloco | O que acontece |
| --- | --- |
| 0 | a peça enche o quadro (o cartão sobre o print), já se mexendo: o relógio corre, as ondas andam |
| 0,8 a 1,2 | o cursor aperta (`apertoEm`), a peça muda de estado |
| 1,5 a 2,5 | a câmera recua; o título do bloco entra enquanto ela anda |
| 2,5 a 3,5 | a janela inteira, inclinada; o bloco seguinte começa antes de ela parar |

Nunca mais de 1 s sem nada novo. Se sobrou tempo parado, o bloco está comprido: corte.

## Antes de responder, olhe

- Em cada bloco, o quadro de perto (`frame --peca <id>` no segundo do aperto): a peça enche o quadro, o
  texto dela é o do print, e ela está em cima da peça de verdade (não ao lado).
- O quadro de longe: a janela inteira cabe, inclinada, com o cartão ainda colado no lugar.
- Nenhum print enchendo o quadro com uma legenda por cima. Nenhum bloco com mais de 4 s.
