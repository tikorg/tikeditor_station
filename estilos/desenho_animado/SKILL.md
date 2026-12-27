# Desenho animado

## Quando usar

Ajuda quando o pedido quer uma história em desenho animado: um paciente que descobre o problema e resolve, um dia na
vida de alguém, um antes e depois contado por personagens, uma situação engraçada da clínica ou da loja, uma
história narrada que passa por vários lugares. Personagens de traço preto e cor chapada (cabeça grande, corpo de
feijão, pernas de palito) são bonecos 3D num mundo pintado: a casa, a rua, a cidade vista do céu, o consultório, o
parque, com carros e gente andando. A câmera anda como no cinema (desce do céu, segue quem anda, gira em volta de
quem fala), a boca mexe nas falas e as reações são exageradas (o susto, a risada, o estouro atrás da cabeça). A mesma
história também sai como filme 3D fofinho ou como desenho de caneta num quadro branco ("Os três jeitos"). Serve ao
vídeo todo ou a um trecho dentro de outro vídeo. Não é o Ilustrado (objetos 2D entrando na palavra, sem
história) nem o Por dentro (o mecanismo em 3D realista).

## Como um profissional faz

- **A história em lugares** (`referencias/historia.md`): uma história contada de 40 a 65 s passa por 4 a 12 lugares;
  cada ideia da fala ganha a sua imagem, literal.
- **A câmera nunca para**: no máximo 15 % do vídeo parado. Um plano a cada ~3 s (45 s: uns 15), a maioria de 2 a
  3,5 s, nenhum com menos de 1 s, e 3 ou 4 longos (5 a 8 s) com a câmera andando: o aéreo que desce até a pessoa e
  segue com ela, a volta em quem fala. Os curtos: a reação, o objeto, o susto de baixo.
- **O mundo vivo e grande**: os lugares prontos (`D.lugarPronto`: rua, sala, consultório, farmácia, laboratório,
  cheios e com a luz da hora) e as peças prontas (`referencias/pecas.md`); uma multidão andando, carros passando, algo
  perto da lente. O lugar onde a história mais fica é um lugar pronto quando existe um; montado à mão, só quando
  nenhum serve.
- **Nada liso, e as coisas contando junto**: toda parede, chão e tampo que aparece tem pintura que se lê de longe
  (azulejo, tábuas, tijolo, pedra); atrás de quem fala, algo cheio. A data que a fala diz aparece numa coisa (o
  calendário), a palavra que fica se escreve no mundo (a lousa), o tempo que passa é uma piada (a folhinha com os
  dias voando, a teia com a aranha, a mosca) e cada lugar tem uma piada pequena (`referencias/historia.md`, "Os
  objetos").
- **O rosto de frente nos momentos que contam**: na reação, na descoberta e na fala sobre quem age, ele olha para a
  câmera (`olhaPara: 'camera'`), grande no vertical, com a câmera na altura dos olhos; de costas ou de cima só de
  passagem.
- **Algo acontece a cada ~3 s**: alguém faz algo com um objeto que conta a história (o envelope do exame, o remédio,
  o cartão, o objeto passando de mão em mão) ou o objeto age sozinho (a pilha que balança e cai, o líquido que enche,
  a mancha que cresce: `D.anima`). Nenhum trecho com o lugar vazio e nada acontecendo.
- **Quem vive a história anda no lugar**: em cada lugar principal ela entra, anda até onde age, e a câmera vai junto
  num dos planos longos (`camera.segue`).
- **Coisas com rosto**: o que a fala diz e não se vê vira personagem (o germe, a pílula, o coração, a moeda), com
  entrada e saída de desenho (`D.anima`).
- **A luz conta a hora**: manhã, meio-dia, fim de tarde (`dourado`), noite com as luzes acesas no quadro (o poste, o
  neon, a janela, o abajur); a virada pede outra luz.
- **Quem fala está em foco** e com a boca mexendo (`falando`); as caras trocam na palavra certa, com uma piscada.
  O boneco vive sozinho (olha, respira, gesticula): peça só o braço que conta a história e deixe o outro livre.
- **Passagens**: corte seco dentro do lugar; para outro lugar quase sempre a fusão de 6 quadros (ou a câmera
  levando até lá); clarão e tranco na batida forte.
- **Personagens da conta**: o médico da conta veste o jaleco; o resto com a roupa do público do pedido. Cada um com a
  sua `semente` (o rosto não muda entre planos nem entre lugares).

## Os três jeitos

Os lugares, os personagens, a câmera e as falas são os mesmos; muda o desenho. Quem escolhe é a pessoa, e a escolha está no
`PEDIDO.md`: `fofinho` ou `quadro` ali vale para o vídeo inteiro, em todas as cenas. Sem escolha, é o traço preto.

| jeito | como é | na cena |
| --- | --- | --- |
| traço preto | contorno de tinta, cor chapada | sem `jeito` |
| 3D fofinho | filme 3D de criança: sem contorno, formas redondas, luz macia, pele e tricô com volume, olho grande que brilha | `jeito: 'fofinho'` |
| quadro branco | caneta preta no quadro branco, quase sem preenchimento, uma ou duas cores de caneta | `jeito: 'quadro'` |

O `jeito` vai escrito em CADA lugar do `cena.js`, antes do elenco:
`D.lugarPronto(kit, cena, 'sala', { hora: 'dia', jeito: 'fofinho' })` ou `D.mundo(cena, { jeito: 'quadro', … })`.
O que cada um pede de diferente: "Os outros jeitos" em `referencias/kit.md`.

- **A capa do quadro branco**: a capa é o primeiro quadro do vídeo. Se as linhas se desenham na entrada, ele é um quadro
  vazio. Abra com o desenho pronto e deixe as linhas se desenharem na entrada de um lugar seguinte. Se a pessoa quer a
  abertura desenhada, a capa sai do fim do primeiro plano, com o desenho inteiro: olhe com `frame --peca <id>
  --segundos <s>` e diga a ela esse segundo.

## A cena

A tela é a `cena3d` que esta skill traz (`recursos/telas/cena3d`): `montar(THREE, kit)` devolve `{ duracao, planos }`.
Cada LUGAR é uma `THREE.Scene` com o seu `kit.desenho.mundo(...)` (liga o acabamento: contorno de tinta, foco, a cor
do desenho), montada uma vez; cada plano aponta para um lugar (`cena`), anda a câmera e põe o elenco. No fim de cada
`atualizar`: `mundo.quadro(...)`, depois `elenco.quadro(...)`. Tudo depende só de `t`: o mesmo segundo dá o mesmo
quadro. O manual de cada peça: `referencias/kit.md`; o jeito inteiro: `exemplo/cenas/consultorio.js`.

## Na estação, passo a passo

1. A peça: `projeto peca nova --formato <o do pedido> --nome "<nome>" --fundo "#e8e4dc"`.
2. As vozes, uma frase por chamada (`voz "<frase>" --trecho`; `voz "<frase>" --quem "<papel>" --trecho` para os
   personagens), depois `projeto trecho por --vazio 0.6`. `projeto falas` dá o segundo de cada frase: são os
   lugares, os planos e os trechos de `falando`.
3. A tela: `projeto tela nova cena3d --de estilos/desenho_animado/recursos/telas/cena3d`. Ela chega com o exemplo no
   `cena.js` e as peças prontas em `public/telas/cena3d/pecas/`. Trazer de novo troca o `cena.js` pelo exemplo: num
   pedido que já tem a `cena3d` (o Por dentro junto, uma edição), copie o seu `cena.js` antes e ponha de volta depois.
   Numa edição sem `biblioteca/src/telas/cena3d/desenho/corpo.js`, o vídeo foi feito com o kit de antes: mexa só no
   que foi pedido, com o kit que está lá.
4. A cena: reescreva `biblioteca/src/telas/cena3d/cena.js` no jeito do exemplo: primeiro a lista dos lugares e dos
   planos pelos segundos das falas, depois cada lugar, depois os planos. Quem pula, empurra ou bate recua antes, e a ponta
   chega depois do corpo: `direcao.md` das referências da skill `video`.
5. Registre de novo: `projeto tela nova cena3d`. Ele compila, desenha um quadro e faz a conta dos planos (quantos,
   os longos com a câmera andando, o mais curto, a câmera parada, os trechos sem ninguém e sem nada agindo no
   quadro) e mede o que aparece (o rosto escondido, alguém pequeno, uma coisa tapando a câmera, um pedaço de gente
   na borda, um texto cortado, a câmera colada numa coisa ou dentro de uma parede, a piada pequena num plano sem
   ninguém) e, quadro a quadro, o que salta de um quadro para o outro (alguém que vira ou pula, um braço que troca de
   gesto, um objeto ou um chapéu que surge, a câmera que pula ou gira, o olhar dela que troca de alvo ou começa a virar de repente); cada `AVISO:` diz o plano, o segundo e o
   conserto (`D.anima.passa`, `D.anima.caminho`, `cresce`, `some`). Corrija no `cena.js` e registre de novo até não sobrar aviso (um que fica precisa de um motivo
   do pedido). Um erro volta com a linha. Toda mudança no `cena.js` pede este passo de novo.
6. O cartão: `projeto cartao por --tela cena3d --em 0 --ate <o fim> --campos '{"escala":0.5}'`.
7. Os sons nas batidas (o passo, o carro, o estouro, a risada) vão no `cena.js`, um por coisa que acontece:
   `export const sons = [{ em: 14.45, som: 'pop' }, …]` (`em` = o segundo da cena; `volume: 120` a 200 por cima de uma
   música alta), e entram sozinhos no cartão. A música como em todo vídeo. A legenda se pergunta
   no cartão, como em todo vídeo; marcada, é a do gênero, uma palavra por vez com o traço grosso:
   `projeto cartao legenda --campos '{"porVez":1,"contorno":5.4,"altura":0.7}'`.
8. A conferência, antes de responder: `frame --peca <id> --folha` e responda, com números, cada pergunta de
   "Conferir na folha" (`GOSTO.md`). Cada "não" é uma correção no `cena.js`, um registro de novo e outra folha. Só
   responda ao cliente quando a folha passar.
9. Um clipe, só depois da folha passar e só onde o boneco fica duro: uma reação, uma coisa que reage, um gesto curto
   (nunca uma caminhada longa nem alguém passando por uma porta). `imagem video "<em inglês: o que acontece>" --peca
   <id> --em <segundo> --saida midias/<nome>.mp4` refaz 4 s de um plano a partir dos quadros da cena e põe no lugar.
   O plano dele nasce no passo 4 com 4,5 s ou mais (`referencias/clipe.md`). No máximo 2 ou 3 por vídeo; é pago.

O desenho é feito sem placa de vídeo: ~0,8 s por quadro (medido com cidade, 120 pessoas e foco raso: ~0,9 s). Um vídeo
de 45 s leva uns 20 min para baixar. O 3D fofinho leva uns 40 % a mais; o quadro branco, menos da metade.

## Antes de responder, olhe

- O primeiro quadro já mostra a situação (é a capa). No quadro branco, o desenho já está inteiro nele.
- Todos os lugares estão no mesmo jeito, o que a pessoa escolheu.
- O último registro da tela sem `AVISO:` (ou só os que o pedido explica), e a folha passando em "Conferir na folha".
- Em cada plano: quem age está inteiro no quadro e em foco; a câmera não atravessa nada.
- A boca mexe só quando aquele personagem fala; a cara muda na palavra certa.
- Nenhum personagem atravessa a mesa, a cadeira, a parede ou outro personagem; os pés estão no chão.

## Numa edição

- "Troca a roupa", "muda o lugar", "outra expressão": só aquilo.
- "Mais curto": tire planos do meio; a situação, a virada e a reação ficam.
- "Em outro desenho": só o `jeito` de cada lugar muda; a história, a câmera e as falas ficam. Registre a tela de novo e olhe
  a folha inteira.
- "Mais um personagem": `elenco.pessoa(...)` com outra semente e o lugar dele no plano.

## O que abrir

| Arquivo | Quando abrir |
| --- | --- |
| `referencias/historia.md` | sempre: o tamanho, os números de um vídeo bom, os planos, as passagens, o tempo |
| `referencias/kit.md` | sempre: os lugares prontos, o mundo, o elenco 3D, as coisas com rosto, a câmera, as passagens, os efeitos e os outros jeitos |
| `referencias/pecas.md` | ao montar um lugar à mão: os nomes das peças prontas de cada pacote e o tamanho delas |
| `referencias/luz.md` | num lugar montado à mão que pede luz: a noite, um interior, dentro do corpo |
| `referencias/clipe.md` | antes de pedir um clipe: quando vale, o trecho, a frase, a emenda e como tirar |
