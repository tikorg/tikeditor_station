# A direção: o que faz um movimento parecer filmado

Vale para tudo que se mexe: uma tela sua, um cartão, um desenho 2D ou 3D, uma peça sobre a pessoa. Abra antes de escrever uma
animação sua. As telas prontas já têm o movimento delas: não mude o que está pronto por causa deste arquivo.

## As cinco regras

1. **Nada anda em velocidade constante.** Sai devagar, corre no meio, chega devagar. Só fica constante o que na vida é
   constante: um ponteiro, uma esteira, o cursor de uma linha do tempo.
2. **Antes de agir, recua.** O corpo aperta por uns 0,3 s para o lado contrário e só então dispara. A BATIDA cai na palavra;
   o recuo começa antes dela. Serve para o que pula, empurra, lança, bate, abre com força. Um texto que entra não recua.
3. **Quando o corpo para, a ponta continua.** O fio, a fita, a folha, o cabelo, a sombra, a etiqueta: chegam depois, passam do
   lugar e assentam em 0,3 a 0,5 s. Um objeto que para inteiro no mesmo quadro parece de papel.
4. **Uma coisa acesa por vez.** O olho vai para o ponto mais claro. A cada frase, só o assunto dela está claro e na cor da
   conta; o resto está escuro, cinza ou parado. Se duas coisas brilham, escolha uma.
5. **Movimento sem som não tem peso.** Cada batida tem um som no mesmo quadro (`referencias/som.md`). Um por ação, não um por
   peça: dez coisas que entram juntas são um som.

## O que já está pronto

Numa tela sua (`.tsx`), de `../direcao`:

| Para | Use |
|---|---|
| pular, empurrar, bater | `const g = pulo(t, em, forca)`: `g.y` em partes do tamanho (negativo = para cima), `g.sx` e `g.sy` a escala. Vários: `pulos(t, [[em, forca], …])`. `forca` 1 é um salto, 0,3 um aceno |
| a ponta que chega depois | `atrasa(s => ondeEstaOCorpo(s), t, solta)`; `solta` 0,3 numa etiqueta, 1 num fio comprido |
| um palco com uma luz só | `<Foco W H cor marca x y raio aceso />` |
| a batida que se espalha | `<Onda t em x y de ate cor />`: uma por batida forte, no máximo 1 a cada 3 s |
| o ar em volta do que está aceso | `<Poeira t x y raio aceso />` |
| os cantos de onde a cena acontece | `<Mira x y l a />` |

Num desenho 3D (`cena.js`) as contas são as mesmas: escala 0,87 na altura e 1,09 na largura no fundo do recuo, em 0,3 s;
a altura 1,2 no disparo; assentado em 0,9 s; as pontas com 0,1 a 0,2 s de atraso.

## Confira

Na folha e no movimento, por cena: qual é o ponto mais claro, e ele é o assunto da frase? A batida cai na palavra? Há um
quadro de recuo antes dela? O que ainda se mexe 0,2 s depois de o corpo parar? Que som toca naquele quadro?
