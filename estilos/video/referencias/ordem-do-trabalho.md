# A ordem do trabalho num vídeo sobre uma gravação

Abra ao começar um vídeo sobre a gravação do cliente: é o caminho inteiro, passo a passo, com o que
conferir em cada um. **O pedido manda**: "só os cortes", "sem zoom", "sem imagem de banco", "igual ao vídeo
que mandei" tiram ou mudam passos daqui. O que entra por cima é só o que você puser, cada coisa no seu
momento: nada fica fixo na tela.

1. **A gravação.** `projeto ver`: cada vídeo do pedido já é uma mídia, com o id dela.
   - Uma gravação de tela (alguém usando um sistema, um site, um app): `referencias/gravacao-de-tela.md`.
   - Uma pessoa falando: ache as partes e a ordem delas (pelos nomes dos arquivos e pela fala).
   - `projeto falas --midia <id>` imprime a fala de uma mídia nos segundos do arquivo. Uma parte sem fala:
     `transcrever entrada/<parte> out/<parte>.json` e `projeto falas --midia <id> --de out/<parte>.json`.
   - Crie a peça: `projeto peca nova --formato <o formato principal>`.
   - O pedido pede os cortes (os erros, as repetições, os silêncios), ou só diz "edita esse vídeo":
     `cortar <parte 1> <parte 2>`, as suas decisões, `cortar --trechos` e `projeto trechos --de-cortes
     out/cortado/trechos.json`. Recomeços ("sempre a última é a certa") saem aí.
   - Sem cortes: `projeto trecho por --midia <id>` (a gravação inteira), um por parte, na ordem.
   - Depois `projeto falas`: a fala do vídeo, frase por frase, com o segundo de cada uma no vídeo.
   - **A cor das partes** (`referencias/cor.md`): uma parte gravada em HDR, ou com a cor diferente das
     outras, vira um arquivo tratado antes de entrar. Abra um quadro de cada parte: a pele e a parede
     iguais.
   - **Trocar o fundo**, quando o pedido pede ou a referência tem outro: `referencias/fundo.md`.
2. **Leia a fala inteira antes de pôr qualquer coisa** e faça a lista dos trechos de assunto
   (`referencias/ritmo.md`, `referencias/abertura-e-fechamento.md`). Para cada um: as frases que mostram
   algo e a tela de cada uma (um trecho de 20 s que explica costuma ter duas ou três); um trecho sem
   nenhuma diz por quê. Olhe como um editor: onde a pessoa enumera, compara, cita um número
   ou um estudo, faz uma pergunta, explica como algo funciona, fala de algo que dá para mostrar. Num vídeo
   que explica, quase todo trecho tem alguma coisa.
3. **As telas.** Abra o catálogo: o que cada tela mostra, quando usar, os campos e a prévia.
   - Cada uma é um cartão: `projeto cartao por --tela <id> --em 'fala:"…"' --ate 'fim:"…"+1.5' --lado
     <lado> --campos '<json>'`.
   - Ela entra quando a fala chega nela e sai quando o assunto acaba.
   - Cada item acende na palavra em que é dito (o `em` do item: `fala:"palavras do item"`).
   - O texto: `referencias/texto-na-tela.md`.
   - O que o pedido pede (o @, um QR, os botões de curtir e se inscrever) entra onde e quando ele pediu.
     Ele não diz como: `referencias/chamadas.md` (uma de cada vez, cada uma presa a uma frase). A imagem
     de um QR é uma mídia do projeto; no campo `imagem`, o id dela.
   - O pedido pede legenda, com palavras: `projeto cartao legenda`, do começo ao fim da fala
     (`referencias/legenda.md`). Se ele mandou seguir um vídeo que tem legenda, no estilo dela: as cores
     tiradas do pixel, caixa alta se ela usa, quantas palavras por vez. Mandar seguir um vídeo que tem
     legenda não é pedir legenda.
   - O vídeo que ele mandou seguir tem uma barra de busca: a tela `busca`, como a dele.
   - A biblioteca não tem o que a fala precisa: uma peça de imagem por cima do vídeo, ou, quando a coisa
     se mexe com a fala, uma tela sua (`referencias/tela-nova.md`). Um número, valores comparados, um estudo
     ou uma decisão da fala a biblioteca tem: são cartões (`numero`, `anel`, `barras`, `objeto`, `carimbo`),
     nunca uma peça de imagem.
   - **O logo e a fonte da conta** já estão no vídeo: toda tela escreve com a fonte da marca (quando a
     conta tem uma) e nas cores dela, e as telas `perfil` e `inscrever` mostram o logo sozinhas. O pedido
     pede o logo na tela (num canto, no fim): `projeto logo por --em <t> --ate <t>`. Ele sai solto,
     pequeno, no canto de cima à direita; `--x --y --tamanho` mudam. Olhe o quadro. Sem pedido, sem logo
     fixo.
4. **As imagens de apoio** (`referencias/apoio.md`; como entram e saem: `referencias/transicoes.md`).
   - O que a pessoa diz e dá para ver (um exame, uma academia, um remédio, um lugar). Uma a cada 15 a
     30 s.
   - Um assunto para cada coisa, de 3 a 4 assuntos na mesma busca: `banco buscar "<o que aparece, em
     inglês> | <outra coisa> | <outra>"` (uma lista e uma folha para todos). Abra a folha, escolha,
     `banco pegar <número>`.
   - Abra os quadros do arquivo e corte no melhor trecho e enquadramento: `apoio entrada/banco/<id>.mp4
     <nome> --de 2 --ate 7 --formato <o do vídeo>` (`--x`, `--zoom`). Ele imprime as duas linhas que põem
     a imagem no projeto, com `--credito` quando a licença pede.
   - Ela cobre a pessoa em tela cheia por 2 a 5 s e a voz continua. Uma tela que está aberta continua por
     cima. A tela `titulo` nomeia o que o apoio mostra, com a palavra grande.
   - Nunca a própria pessoa falando outra coisa.
   - **A música**, quando o pedido pede ou o vídeo pede uma (`referencias/som.md`): `banco buscar
     "<clima>" --tipo musica`, `banco pegar <n>`, `projeto midia por entrada/banco/<id>.mp3 --nome
     "<clima>"`, `projeto medir <a mídia da gravação>` e `projeto musica por --midia <id> --abaixo 18`. O
     vídeo todo; só num trecho: `--em`, `--ate`.
5. **O enquadramento** (`referencias/enquadramento.md`): as formas de dar lugar a um cartão sem cobrir o
   rosto (no YouTube primeiro a tela sozinha no meio, com a pessoa desfocada atrás; a pessoa vai para o
   lado, o lado livre, aproximar) e quando cada uma serve.
   - Onde a pessoa está: `recortar entrada/<gravação> --onde --saida out/pessoa.json` e `projeto pessoa
     --midia <id> --de out/pessoa.json`. Com isso o `projeto conferir` diz qual cartão cobre o rosto.
   - Muitos cortes: `projeto zoom alternar` (`SKILL.md`, "Muitos cortes").
   - O pedido diz como quer (a imagem parada, sem zoom): é assim.
6. **Conferir.** `projeto conferir` até não ter erros: dois cartões um em cima do outro, um item que
   acende fora do cartão, um título que sobra depois da imagem, um cartão fora do quadro. Leia os avisos:
   eles dizem onde o vídeo fica fraco. Quem decide é você, pelo pedido.
7. **Olhe.** `frame --peca <id> --folha` e abra a folha: um quadro de cada cartão, cada imagem e cada zoom
   já parado.
   - Nada cobre o rosto. Nada cortado na borda. O texto certo. Cada tela no momento dela.
   - O que se mexe (um cartão entrando, um zoom chegando, uma imagem empurrando): `frame --peca <id>
     --bloco <id> --tira`.
   - As linhas que o `frame` imprime dizem o que ele mediu (texto coberto, texto cortado, cartão fora do
     quadro).
   - Corrija com `projeto mudar <id> …` e olhe de novo o que mudou.
8. **Os outros formatos e os cortes.**
   - Uma peça para cada formato pedido: `projeto peca copiar <id> --formato <formato>`. Os cartões vão
     para os lugares daquele formato. Abra a folha dela e ajuste: no celular as telas vão para a faixa de
     baixo e o rosto fica no meio.
   - Cortes pedidos (vídeos curtos tirados do longo): uma peça nova para cada um (`projeto peca nova
     --nome "Corte 1 · <assunto>" --formato reels`), com os trechos dele (`projeto trecho por --peca <id>
     --midia <gravação> --de 'fala:"…"' --ate 'fim:"…"'`) e o que for por cima.
9. **Feche.** `projeto conferir` sem erros. No `HISTORICO.md`: o que entrou por cima e onde (os ids). Na
   resposta: o que você montou, e que está aberto no editor para ele ajustar e baixar.
