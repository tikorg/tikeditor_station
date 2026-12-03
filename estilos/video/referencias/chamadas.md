# O @, curtir e se inscrever, o QR

Abra quando o pedido pede alguma chamada (o @, os botões, um QR, um site). É o
que um editor faz quando o pedido não diz como. **O pedido manda**: se ele escreveu "aos 2 segundos, tudo
junto" ou "o vídeo inteiro", faça assim.

- **Uma de cada vez.** O @, os botões e o QR no mesmo momento disputam a atenção e nenhum é lido. Espalhe
  pela fala, cada um no seu momento.
- **Cada uma presa a uma frase.** O @ quando a pessoa se apresenta ou diz o nome. Curtir e se inscrever
  depois que o vídeo já entregou alguma coisa (a primeira explicação, a primeira resposta), ou quando a
  pessoa pede ("se inscreve", "deixa o like"). O QR exatamente na frase em que ela fala do que ele abre
  (agendar, a comunidade), por 8 s ou mais. A imagem dele é uma mídia do projeto (`projeto midia por
  <qr.png> --id qr`), e o cartão: `projeto cartao por --tela qr --em … --ate … --campos
  '{"titulo":"…","imagem":"qr"}'`.
- **"No início do vídeo" é o primeiro minuto, não o primeiro segundo.** Num vídeo longo os primeiros 5 a
  10 s são da fala, o gancho (isto é das CHAMADAS: botões, QR, @; num vídeo curto a frase de abertura
  escrita entra na primeira palavra, `referencias/abertura-e-fechamento.md`). Foi assim no vídeo que o Cliente A publicou (11-09). O pedido era "coloque no início do vídeo
  os botões para se inscrever no canal e deixar o like e o meu instagram":
  - o @ de 0 a 8 s, com o nome dele;
  - curtir e se inscrever de 44 a 50 s, depois da primeira explicação;
  - o QR da consulta de 52 a 64 s, na fala de agendar.
- **Pequeno, no canto de baixo, de 3 a 6 s** (o QR, mais). Nada disso fica o vídeo inteiro, a não ser que
  o pedido peça.
- **A marca fixa no canto, o vídeo inteiro: só quando o pedido pede** ("deixa a logo no canto", "o selo da
  marca o tempo todo"). Aí é uma imagem solta por cima, pequena: a logo da conta (`projeto midia por
  conta/logo.png --id logo`), ou, sem logo, uma peça de imagem com o disco das iniciais e o nome
  (`projeto peca nova --tipo slides --formato livre --tamanho 520x120 --id marca-da-conta --fundo
  transparente` e `projeto bloco marca --peca marca-da-conta --slide sl1`), posta com `projeto sobre por
  (--midia logo | --slides marca-da-conta) --em inicio --ate fim --solta --x 80 --y 9 --tamanho 9 --entra
  esmaecer --sai esmaecer`. Ela fica por cima das fotos e das telas cheias. Sem o pedido pedir, nada fica
  fixo: a marca aparece na abertura (`destaque` com `marca: true`) e no `fechamento`.
- **No fim, quando a pessoa se despede**, repetir a chamada principal (se inscrever, o @) é o que se
  costuma fazer, se o pedido não disse o contrário.
- **O @ é o que o cliente escreveu**: no pedido, num anexo, no `conta/CONTEXTO.md` (o Instagram e o site da
  conta ficam em "## Redes"). O pedido diz "o meu instagram" e o @ está ali: use, sem perguntar. Não achou
  em lugar nenhum: não invente, e não ponha só o nome no lugar dele (ninguém lê um nome como o
  Instagram). Diga na resposta que faltou o @.
