# Gosto do GIF

As regras pelas quais a animação fica boa, cada uma conferível nos quadros (`frame --peca <id> --laco`). O
pedido do cliente vale mais que elas.

## O gesto

- **O personagem faz exatamente o que o pedido diz.** "Acenando" acena; "piscando" pisca; "pulando de
  alegria" agacha, pula e cai. Nada a mais que mude o sentido (um pulo num "dando oi") e nada a menos.
  As regras de marca da conta (`conta/MEMORIA.md`, o pedido) valem; a de outra marca, nunca.
- **O gesto vem de poses diferentes do personagem**: a parte que acena (a mão, a pata ou a asa; "a
  pata", daqui para baixo) em outro lugar, o olho fechado, o corpo agachado. A mesma imagem girando, encolhendo ou balançando NÃO é um gesto: o corpo inteiro se mexendo
  (`movimentos`) só acompanha o que as poses fazem. Um aceno sem uma pose de pata em outro lugar está
  errado, por mais que o corpo balance.
- **Antes, durante, depois.** Antes de pular, agacha; depois de cair, amassa e assenta; antes de um
  aceno, a pata está parada e depois volta a ficar. Um gesto que começa ou para de repente parece
  quebrado.
- **Tempos desiguais.** Cada posição fica o tempo de ser lida: a pata no ponto mais longe do aceno fica
  o dobro do tempo da do meio caminho (0,13 s contra 0,07 s); o personagem fica um tempo parado (respirando) entre um gesto
  e o próximo. Todas as posições com o mesmo tempo viram um tique de relógio.
- **Piscar** é rápido: o olho fechado fica 0,13 s. Uma ou duas piscadas por volta, longe uma
  da outra, nunca no ritmo da respiração.
- **O corpo pode seguir a pata** um pouco depois (`inclina` na pose: até 0,1 s de atraso), quando a
  figurinha cabe com ele: é a primeira coisa que sai para caber ("Caber na figurinha"). Os efeitos
  (confete, poeira) terminam depois do corpo.
- **Amassar e esticar** no máximo ~15%, e o volume se mantém: quando baixa, alarga; quando estica,
  afina. Nunca deforma o rosto de lado.
- **Parado não é congelado**: entre um gesto e outro o personagem respira (`respirar`, leve). Num gesto
  de uma parte (a pata, o olho), o corpo pode ficar parado: quem mexe é a pata.
- **Pose inteira, corpo junto.** Numa troca para uma pose do corpo todo (agachado, no alto, uma pose de
  dança), o corpo chega nela (agacha antes de descer, sobe antes de ficar no alto, pousa e assenta depois)
  e um efeito marca o impacto (poeira no chão, traços num freeze). O desenho que só troca de uma vez parece
  uma sequência de fotos, e numa dança é o que mais aparece.

## O loop

- **2 a 4 s**, um gesto por volta. O vídeo roda a 30 quadros por segundo: troque de pose em quadro par
  (múltiplos de 0,0667 s), porque o GIF mostra 1 quadro a cada 2.
- **A emenda não pula.** O último quadro leva ao primeiro como qualquer outro passo. `frame --peca <id>
  --laco` mede e diz; "A emenda pula" é para corrigir sempre (termine a volta em repouso, na pose e no
  lugar em que ela começa).
- **O 1º quadro do ARQUIVO diz tudo**: o WhatsApp para nele, e ele é a capa da peça. É o segundo do
  `--primeiro` da peça (o gesto no auge: a pata no alto, o pulo no ar); sem `--primeiro`, o segundo 0 do
  cartão. Ali o personagem está inteiro e de olho aberto (quando ele tem olhos abertos). Nunca no meio de
  uma piscada, agachado nem cortado. O segundo 0 do cartão continua sendo o repouso onde a volta fecha.
- **Toda troca de pose num quadro PAR**: a figurinha toca metade dos quadros (12,5 por segundo); uma
  pose que aparece só num quadro ímpar some dela.

## Caber na figurinha

A figurinha do WhatsApp tem no máximo 500.000 bytes e mostra 12,5 quadros por segundo (40 quadros numa
volta de 3,2 s) nesse limite. `frame --peca <id> --figurinha` faz o mesmo teste do arquivo que o cliente
baixa e responde "Cabe", "picotada" (coube, mas mostrando só 1 quadro a cada 3 ou 4: o gesto sai aos
trancos) ou "NÃO CABE".

**Meça antes de tirar.** A maioria das voltas cabe com folga (uma de 3,2 s com três poses inteiras ficou
em 58 mil dos 500 mil bytes): o corpo parado é o remédio de quando a figurinha NÃO coube, nunca uma
economia de antes.

Não disse "Cabe"? "picotada" conta como não coube. Mude o cartão `personagem` nesta ordem, um passo por
vez, e pare no primeiro "Cabe":

1. **O corpo parado durante o gesto.** Nenhum `movimentos` (`respirar`, `balancar`, `inclinar`) entre a
   primeira e a última troca do gesto, e nenhuma pose do gesto com `inclina`. Com o corpo parado, de um
   quadro para o outro só a pata (ou o olho) muda, e isso ocupa pouco. O corpo respirando OU pendendo
   redesenha o personagem inteiro em todo quadro: tirar só um dos dois não adianta. O `respirar` fica
   nos trechos parados; o `assentar` logo depois do gesto também (custa quase nada). Medido num piscar +
   acenar de 80 quadros, os dois na qualidade 75: de 613.032 para 427.748 bytes.
2. **A pausa parada mais curta**, nunca abaixo de 0,5 s. Na pausa o personagem respira, e cada quadro em
   que ele respira redesenha o corpo inteiro: menos pausa, menos bytes (medido: uma pausa respirando de
   1, 2 e 3 s deu 222, 337 e 494 mil bytes na mesma volta; totalmente congelada, os três iguais). Pausa
   mais longa nunca diminui o arquivo. O `frame --figurinha` diz o mesmo quando não cabe.
3. **Só então um gesto menor**: menos idas e voltas (3 → 2) ou uma volta mais curta.

Nunca, para caber: tirar a piscada que o pedido pede, tirar o último trecho parado, ou deixar "picotada"
(1 a cada 3).

Confira antes de responder (sim ou não):

- `frame --peca <id> --figurinha` diz "Cabe";
- o maior trecho sem troca de pose tem 0,5 s ou mais;
- a pose da piscada continua em `trocas`, quando o pedido pede piscar;
- depois do passo 1: nenhum `movimentos` cobre os quadros do gesto, e nenhuma pose do gesto tem `inclina`.

## As poses

- **O gesto se vê.** Uma pose de pata ou braço sai num lugar BEM diferente da base: o `alinhar
  --gesto` diz "mexeu X% do personagem" e pede pelo menos 3%. "MEXEU POUCO": gere de novo uma vez com
  o texto mais forte (`referencias/poses.md`, "O aceno").
- **A pata para dentro fica fora do rosto.** Ela termina ao lado da cabeça, fora do rosto, com o rosto
  inteiro à mostra. Em cima do rosto ela parece uma mão na testa, e o `--gesto` não vê isso (ele mede o
  quanto a pata andou, não onde ela parou).
- **O mesmo personagem.** O `alinhar` diz "fiel à base" (o contorno e a cor iguais fora da parte que
  muda) e você confirma olhando: a mesma espécie, o mesmo rosto, as mesmas cores, a mesma roupa e os
  mesmos acessórios. Errou: gere de novo (no máximo 2 refações por pose). Nunca cole uma pose que mudou
  o corpo.
- **O braço do mesmo tamanho.** O braço, a pata, a asa e a perna que mexeram têm o comprimento e a
  grossura da base, numa pose colada e numa pose inteira. Um braço que cresceu para chegar onde o texto
  mandou (os dois braços esticados acima de uma cabeça grande) está errado, por mais que o gesto se veja:
  gere de novo com a pata terminando ao alcance do braço (`referencias/poses.md`, "O braço não cresce").
- **Só a parte que muda é colada** (`colar`): fora dela, a pose é a base pixel por pixel e nada
  pisca entre um quadro e outro.
- **Nada da pose antiga sobrando**: nem um arco do olho fechado ao lado do olho aberto, nem uma pata
  fantasma. Olhe a pose colada ampliada perto da parte que mudou.
- **Pose inteira nova** (agachado, pulando): a cabeça do mesmo tamanho da base (os `olhos` que o
  `cabeca` mede, nunca a olho: `referencias/poses.md`) e os pés no mesmo chão. Na folha do `frame
  --laco`, o personagem não encolhe nem cresce quando troca de pose.
- **Nada desenhado na pose que seja efeito**: confete, brilho, coração e traços de movimento vêm dos
  `efeitos` do cartão. Desenhados na pose, eles dobram e aparecem de repente.

## O quadro

- **O personagem inteiro dentro do quadro em TODOS os quadros**, no alto do pulo e com os efeitos
  também. `frame --peca <id> --laco` diz quais quadros encostam na borda.
- **Ocupa o quadro**: a base com 380 a 430 px de altura no quadro de 512. Um gesto que abre para um lado
  (a asa ou o braço que acena) deixa o desenho mais largo desse lado: o personagem sai do meio para o lado
  oposto (`centro` menor que 256 quando o braço abre para a direita) e continua do mesmo tamanho. Diminuir
  a `altura` é o último remédio, nunca o primeiro.
- **A figurinha não tem fundo.** Atrás do GIF e do vídeo o fundo é branco; uma cor (`--fundo-do-gif` da
  peça) só quando o pedido pede, ou quando o personagem é claro e some no branco (aí o tom mais claro da
  marca). Nunca uma cor forte por conta própria.
- **Efeitos**: nas cores da marca (as da arte que o cliente mandou seguir, quando mandou), um de cada vez,
  e somem antes do fim do loop.

## Conferir em 240 px

A folha do `frame --peca <id> --laco` mostra os quadros pequenos, o tamanho de uma figurinha no celular. Ali o gesto se
entende? A piscada aparece? A pata se vê mexendo? O que não se lê em 240 px fica maior na pose (a pata
mais longe, o agachado mais baixo), nunca mais lento.

Num aceno, sim ou não: no quadro da pata para dentro, a pata está ao lado da cabeça, fora do rosto, e o
rosto inteiro se vê? Não: gere essa pose de novo uma vez (`referencias/poses.md`, "O aceno", passo 4).

## A resposta ao cliente

Duas a quatro frases: o que o personagem faz e onde usar cada arquivo (a figurinha para o WhatsApp, o
GIF, o vídeo para o story). Se uma pose ficou de fora, diga qual e por quê.
