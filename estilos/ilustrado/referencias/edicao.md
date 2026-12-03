# Edição e coisas que já morderam

O pedido manda. Isto é o que vale sem ele.

## Edição (um pedido sobre um vídeo que já existe)

O projeto chega como o cliente deixou. `projeto ver` mostra as cenas com os ids. Mude só o que o pedido
pede (`AGENTS.md`, "Numa edição"):

| o pedido diz | o que muda |
| --- | --- |
| "Troca o desenho de quando eu falo X" | as peças daquela cena: outra peça do catálogo, outro texto. `projeto mudar <cartão> campos='{"pecas":[…]}'` com TODAS as peças da cena (a lista troca inteira; `tom`, `capa` e `foco` ficam) |
| "Muda o número", "tira o carimbo" | só aquela peça, ou o campo dela, na mesma lista |
| "Mais claro", "menos escuro" | o `tom` das cenas que o pedido aponta: `projeto mudar <cartão> campos='{"tom":"claro"}'` |
| "Põe meu @" | um cartão da tela `perfil`, só com o @ que ele escreveu (`referencias/conta.md`) |
| "Quero aparecer" | um trecho sem cena por cima, no gancho ou no fim (`SKILL.md`, "A pessoa aparece") |
| uma palavra mal transcrita na legenda | `--trocas` na legenda. A fala nunca muda |
| "Troca essa frase" (narração) | `referencias/clone.md`, "Mudar uma frase" |

Depois: `projeto conferir` e os quadros só da cena que mudou (`frame --peca <id> --bloco <cartão>`).

## Coisas que já morderam (quando este jeito de desenhar foi criado)

- **O fantasma**: uma cena clara entrando por fusão sobre uma escura mostrava o celular escuro através
  do papel. Por isso escuro ↔ claro é corte seco (sozinho). Não tente "suavizar" com uma peça que fica
  nas duas cenas.
- **O furo da etiqueta sobre o texto**: o ilhós caía em cima de "ERRO". A peça `etiqueta` já deixa o furo
  numa faixa lisa acima do texto. Não imite uma etiqueta com outras peças.
- **Peça encostando no pé do quadro**: um chip perto do chão chegava na borda com a aproximação. A caixa
  entre ~40 e ~960 (ERRO do `projeto conferir`) resolve.
- **"R$ / 350" quebrado em duas linhas**: as peças já seguram o valor junto do número. Escreva
  "R$ 350" inteiro no mesmo campo.
- **Um status que conta o fim antes da hora**: "chamou primeiro" escrito no cartão antes de a mensagem
  voar. O texto de uma peça vale para a cena inteira: o que acontece depois entra depois (um `chip` na
  palavra, `destaqueEm`, `apagaEm`).
- **Palco parado**: uma cena de 4 s com uma peça só fica parada (o `projeto conferir` avisa). Uma peça
  ou um tempo numa palavra a cada 2 a 3 s.
- **Uma palavra que não foi dita**: `fala:"numeros"` sem acento não acha "números". Maiúscula não
  importa; acento importa. A ferramenta recusa e diz onde a primeira palavra é dita. Copie como está em
  `projeto falas`.
- Fonte: as peças escrevem com as letras da biblioteca. Não há fonte da web aqui.

## Coisas que já morderam (no primeiro pedido real)

- **Capa vazia**: a narração começa em 0,15 s e o quadro 0 era o papel sem nada. A primeira cena leva
  `capa: true`: a primeira peça dela já está no quadro 0. Faça dela a peça principal.
- **"HORA" e "VAGAS" fora da folha do calendário; título da folha em duas linhas por cima da primeira
  linha**: o texto diminui para caber, e o que nem assim cabe sai cortado com AVISO. Encurte.
- **Chips e mensagens que ninguém lê no celular** (chip na escala 0,8, celular com o texto de 24): escala
  pequena dá AVISO. Menos peças, nunca peças menores.
- **O celular com uma mensagem só** numa tela vazia: 3 a 5 mensagens, ou a peça `mensagem`.
- **Duas partes parecidas da fala com a mesma montagem** (etiqueta, celular, relógio, chip nos mesmos
  lugares): AVISO "repete a montagem". Mude o objeto principal. Um par espelhado passa no aviso e é a
  mesma cena do mesmo jeito: olhe a folha.
- **O carimbo em cima do título do cartão**: a cena desce o carimbo e o aviso diz o y. Ponha na metade
  de baixo.
- **Três etiquetas vermelhas no papel claro**: o vermelho grita no claro (AVISO com 2 ou mais peças
  vermelhas). O tom segue a fala: um alerta vai para o escuro; uma lista calma fica no claro, com as
  etiquetas na cor da marca.
- **Folhas com 2 linhas só e 5 de 6 cenas no papel claro**: o vídeo sai pobre. Uma folha pede 3 linhas ou
  mais; alterne o tom pela fala.
