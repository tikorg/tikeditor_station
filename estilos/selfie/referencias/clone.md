# Clone de uma parte só: só a voz ou só o rosto

Abra quando o `PEDIDO.md` ("O clone deste pedido") disser que o clone não tem voz ou não tem rosto, ou
quando você decidir usar só uma parte dele. No começo, diga o que vai usar com `avisar` ("Vou usar só o
seu rosto, falando o áudio que você mandou."); na resposta, de novo.

Com as duas partes, o caminho é o do `AGENTS.md`, "O clone e a voz": a peça, uma `voz "<frase>" --trecho`
por frase, e `rosto --audio voz-N --trecho tN` só nas frases na câmera (a abertura, o fechamento, as que falam da própria pessoa). O rosto leva de 1 a 2
minutos por frase. Se falhar, NÃO tente fingir: a frase fica só com a voz, sob um cartão ou uma imagem, e
você diz isso na resposta ("a frase 3 saiu sem o rosto"). Nunca a foto de `/work/clone` como se estivesse
falando.

## Só a voz (ninguém aparece falando)

A voz narra; a imagem é o filme (as fotos e os vídeos do assunto, as telas quando há), os cartões ou a gravação do cliente. Nunca a foto parada da
pessoa. Uma voz pronta (`PEDIDO.md`, "Narrador: <nome>, voz pronta") é este caso; ela não é a pessoa da
conta.

1. A fala e a voz como no `SKILL.md` ("Quando é você que escreve a fala"): `projeto peca nova`, depois uma
   `voz "<frase>" --trecho` por frase, na ordem. Nenhuma frase é "na câmera": não chame `rosto`.
2. Sem gravação: todas as frases vão sob o filme. O que seria a pessoa na abertura e no fechamento vira
   um cartão grande com a frase (`destaque` com `palavras: true`) e a tela `fechamento`. Dê à peça um
   `--fundo` da marca: é o que aparece onde não há imagem.
3. Com uma gravação sem fala (a tela de um sistema, imagens de apoio): ela é material do filme e toca
   muda, por cima (`projeto midia por`, `projeto sobre por --midia <id>`), e a voz narra por baixo.
   Gravação em que o cliente fala é outro caso (`referencias/gravado.md`), sem a voz.
4. Daí em diante, os cartões e as telas (`referencias/componentes.md`), `projeto conferir` e a folha.

## Só o rosto (dublagem: o clone fala um áudio do cliente)

A fala é a do áudio (ou do vídeo) que o cliente mandou, inteira e na ordem dele: você não escreve fala e
não chama `voz`. O tamanho do vídeo é o do áudio.

1. `transcrever entrada/<áudio> out/<áudio>.json`: as frases com os segundos de cada uma.
2. Decida as frases na câmera (a abertura, o fechamento, as que falam da própria pessoa).
3. Uma frase por chamada, na ordem do áudio, com os segundos da transcrição (até 30 s cada):
   `rosto --de entrada/<áudio> --inicio 0.25 --fim 1.95 --trecho`. O rosto fala só aquele trecho.
4. As frases que não são na câmera entram só com o som do áudio (um trecho do próprio áudio, `projeto
   trecho por --midia <id> --de <s> --ate <s>`), sob uma tela ou uma imagem. Se um `rosto` falhar, a frase
   dele entra assim também, e você diz na resposta.
5. Confira em `projeto falas` que nenhuma frase do áudio ficou de fora nem trocou de ordem.
6. Daí em diante, os cartões e as telas como em qualquer vídeo, com `fala:"…"` nas palavras do áudio.
