# A luz de um lugar montado à mão

Os lugares prontos (`D.lugarPronto`, em `referencias/kit.md`) já vêm com as luzes da hora. Este arquivo é para um
lugar que você monta à mão e que pede luz de verdade: a noite, um interior, um lugar que brilha (um bar, um
laboratório, dentro do corpo).

## Como funciona

- Uma luz de verdade acende o que está perto dela numa poça macia da cor dela; o resto fica com a luz do mundo.
- **À noite com luzes, o resto escurece sozinho**: um lugar com `luz: 'noite'` e ao menos uma luz de perto fica mais
  escuro em volta e ganha brilho de lente nas luzes. Assim a luz parece vir do quadro. Sem nenhuma luz de perto, a
  noite fica como sempre foi, azul e clara.
- De dia, as luzes de perto quase não aparecem: elas servem para a noite e para os interiores.
- Os personagens e as coisas com rosto nunca ficam pretos: a cara continua legível no escuro.
- Uma cena aguenta umas 8 luzes de perto sem pesar o desenho. Use as que a câmera vê, ou as que acendem o que ela vê.

## As peças que acendem

`const L = D.luminarias(cena)`, uma vez por lugar. Cada peça pousa em `{ x, y, z, rumo }` (graus) com a frente para
+z, e aceita `cor`, `forca` (0 apaga) e `alcance` (metros). Ela devolve o grupo, com `.luz`: para piscar, mude
`.luz.intensity` a cada quadro.

| peça | o que é | opções próprias |
| --- | --- | --- |
| `L.poste(op)` | o poste da rua com a lâmpada acesa | `altura`, `cor` |
| `L.lanterna(op)` | a lanterna de papel pendurada (bar, beco, festa) | `altura`, `cor` |
| `L.letreiro(texto, op)` | o neon de uma loja: só as letras acendem | `cor`, `fundo`, `borda`, `altura` (das letras), `brilho` |
| `L.janela(op)` | uma janela acesa por dentro, vista de fora | `largura`, `altura`, `cor`, `luzFora: false` (sem a poça na rua) |
| `L.teto(op)` | a luminária do teto: tubo ou pendente | `tipo: 'pendente'`, `comprimento`, `cor`, `y` (o teto) |
| `L.abajur(op)` | o abajur de pé, com a cúpula acesa | `altura`, `cor`, `cupula`, `corCupula` |
| `L.tela(op)` | uma tela acesa (TV, monitor, caixa) | `largura`, `altura`, `cor`, `mapa` (uma imagem) |

`D.luz(cena, { pos, cor, forca, alcance })` é uma luz sem peça: um brilho que vem de fora do quadro, ou a luz de um
lugar sem lâmpada (dentro do corpo, um laboratório). Ela conta como luz: a noite escurece em volta.

## A luz por lugar

| lugar | a luz |
| --- | --- |
| a rua de noite | postes dos dois lados, um ou dois letreiros (cores que brigam: verde e rosa), janelas acesas no alto, o chão molhado (`D.tinta(cor, { molhado: 0.6 })`) |
| a casa de noite | o abajur ao lado do sofá, a tela da TV, a janela escura ao fundo (`janela: { luz: 'noite' }` na sala) |
| a farmácia, a clínica | as luminárias de tubo no teto, o letreiro na parede, a tela do caixa |
| dentro do corpo | o chão e a névoa da cor da carne, duas `D.luz` (uma rosa, uma laranja) |
| de dia, ao ar livre | o sol do mundo (`sol`), sem luzes de perto |
| de dia, num interior | `luz: 'sala'` SEM `sol`: o sol entra baixo e quente de lado (do lado da janela da sala), metade de cada coisa acesa e a sombra comprida no chão; a luminária acesa em cima do que importa (a bancada, a mesa). Nunca o branco chapado: um interior sem de onde a luz vem fica sem graça |

Um letreiro claro demais vira um clarão: baixe o `brilho` (0,5) num interior de dia.
