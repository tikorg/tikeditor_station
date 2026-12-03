# Vlog

## Quando usar

Ajuda quando o cliente manda os vídeos de um dia, de uma viagem ou de um evento (vários clipes gravados na
ordem, com a câmera na mão ou presa no corpo, com fala e sem fala) e quer um vlog: o dia contado em poucos
minutos, com ritmo, para o YouTube ou para as redes.

## Como um editor de vlog trabalha

O material cru de um vlog é enorme e quase todo é sobra: trajeto, espera, a mesma conversa duas vezes. O
trabalho é escolher. Um vlog bom tem uma abertura que mostra o melhor do dia, conta o dia na ordem em que
aconteceu, e nunca fica parado.

**Num vlog, escolher as partes é o trabalho.** A regra de não cortar uma frase dita uma vez só
(`AGENTS.md`, "Cortar uma gravação") vale DENTRO de uma parte que fica: nela nada some no meio de uma ideia.
Mas o cliente mandou o dia inteiro e pediu poucos minutos: partes inteiras saem (um trajeto, uma espera,
uma conversa que repete outra). A duração pedida manda; sem duração, o vlog fica entre 1/4 e 1/6 do cru.

1. **Veja e ouça tudo antes de cortar.** Para cada clipe de `entrada/ANEXOS.md`:
   - a fala: `transcrever entrada/<clipe> out/fala-<n>.json`, um clipe depois do outro, nunca em segundo
     plano (`&`, `nohup`) nem esperando com `sleep`: um clipe que veio da Galeria já foi ouvido quando
     subiu e a fala dele volta na hora; os outros levam alguns segundos cada;
   - os quadros: `ffmpeg -v error -y -skip_frame nokey -i entrada/<clipe> -vf
     "fps=1/<passo>,scale=320:-2,tile=8x5" -frames:v 1 -update 1 out/folha-<n>.jpg`, com `<passo>` = a
     duração do clipe ÷ 40 (no mínimo 2). O `-skip_frame nokey` lê só os quadros-chave: um clipe 4K de
     celular ou de câmera de ação, lido quadro a quadro, leva mais tempo que a própria duração dele, e o
     pedido para. A
     folha lê da esquerda para a direita, linha por linha: o quadro k é o segundo k × passo. Abra cada
     folha.
   - **Clipe de lado.** Na folha, as pessoas aparecem deitadas (a cabeça encostada na borda do quadro): o
     celular marcou a orientação errada e todo player mostra assim. Faça uma cópia em pé antes de usar:
     `ffmpeg -v error -i entrada/<clipe> -vf "transpose=2" -c:a copy midias/<clipe>-em-pe.mp4` (gira 90° para
     a esquerda; `transpose=1` para a direita), confira um quadro da cópia e use ela no lugar do clipe.
     Nunca entregue um clipe de lado com as bordas borradas.
   - **A fala difícil:** `python3 estilos/vlog/recursos/fala_dificil.py entrada/<clipe> out/fala-<n>.json` em
     cada clipe com conversa. Ele separa as vozes da transcrição (A, B…): quem grava é a voz mais alta, e as
     vozes bem mais baixas que ela são de quem está longe (o motorista, o vendedor, quem anda atrás). Ele
     lista os TRECHOS com essas vozes, com os segundos DO CLIPE e as letras delas. Leia as frases e dê um
     nome a cada voz, o mesmo nome para a mesma pessoa em todos os clipes; anote em `out/clipes.md` ("05: C =
     motorista, B = esposa"). Nos trechos que ficarem no vlog, essas vozes ganham legenda (`GOSTO.md`, "A
     legenda da fala difícil"). Se ele disser que a transcrição não separou quem fala (o `transcrever` caiu
     na transcrição da máquina), tente o `transcrever` desse clipe uma vez de novo; se continuar sem as vozes,
     esse clipe fica sem a legenda da fala difícil (legendar todo mundo põe na tela quem grava).
   - Escreva `out/clipes.md`: uma linha por clipe (onde, o que acontece, a fala que conta algo com os
     segundos, o melhor momento visual com os segundos, o que é sobra).
2. **Monte o plano do dia** em `out/plano.md` antes de pôr qualquer trecho. As partes na ordem do dia
   (acordar, café, sair, chegar, o lugar, a volta). Para cada uma: o que ela acrescenta (um lugar novo, um
   resultado, uma reação, uma informação), de onde vem (clipe e segundos) e quantos segundos fica. A soma
   tem que bater com a duração pedida. Parte que não acrescenta nada sai.
3. **A abertura** (`GOSTO.md`, "A abertura"): de 8 a 15 s, de 6 a 8 momentos de 1 a 2 s, tirados do vídeo
   inteiro, começando pelo que mais prende. Por cima, `NO VÍDEO DE HOJE` e a música. Cada momento sai de um
   quadro que você VIU na folha: o segundo dele é k × passo (o quadro k, contando do 0). Montada a abertura,
   `frame --peca <id> --segundos 1,3,5` (o meio de cada momento) e troque o momento que não for bonito ou que
   mostre só gente parada.
4. **O contexto na tela** (`GOSTO.md`, "Onde e quando"): o lugar e o dia logo depois da abertura, e o lugar
   novo quando ele muda. É contexto, não legenda: entra sempre, mesmo sem o pedido pedir legenda.
5. **O botão** de se inscrever, uma vez, logo depois da abertura (`GOSTO.md`, "O botão").
6. **Cada parte com o ritmo dela** (`GOSTO.md`, "O ritmo"): a conversa sem pausas, a ação em rajada de
   cortes curtos, o trajeto acelerado e curto com música. Em números: um vlog tem de 7 a 10 trechos por
   minuto (6 min = 40 a 60 trechos), e nenhum trecho com fala passa de 15 s. Uma fala mais longa que vale
   ficar é quebrada nas pausas dela, frase a frase (`--de 'fala:"…"' --ate 'fim:"…"'`), tirando o que
   repete; o zoom alternado esconde cada emenda.
7. **A música** por baixo do vídeo todo, cheia onde ninguém fala e baixa na fala.
8. **O fim** é a pessoa se despedindo, se ela se despediu. Sem cartão de fim.
9. **Confira antes de entregar.** `projeto ver`: conte os trechos (7 a 10 por minuto) e procure trecho com
   fala de mais de 15 s; quebre os que passarem. Releia cada história do plano: o meio dela (o mar, a loja,
   a comida) está no vídeo? Cada trecho do `fala_dificil.py` que ficou no vlog tem a legenda dele, só com as
   vozes difíceis? Leia os rótulos: um que tenha número, preço ou frase sai
   (`projeto tirar <cartão>`). Depois a folha (`frame --peca <id> --folha`) e `projeto conferir`.

Diga com `avisar`, logo no começo, numa linha: quantos clipes, quanto material e o tamanho do vlog que vai
sair ("São 9 clipes, 40 minutos de material: vou contar o dia em 8 minutos.").

## O que serve da biblioteca

Cada clipe entra como mídia: `projeto midia por entrada/<clipe> --id c<n> --nome "Clipe <n>"`, e a fala
dele: `projeto falas --midia c<n> --de out/fala-<n>.json`.

| Para | Como |
| --- | --- |
| um pedaço de um clipe | `projeto trecho por --midia c4 --de 12.5 --ate 16` (segundos DO CLIPE) |
| um momento sem a fala, só a imagem (a abertura, a rajada) | o mesmo, com `--volume 0`: o som do lugar some e a música fica |
| um trajeto ou uma tarefa longa e repetida (nunca uma vista: `GOSTO.md`, "O ritmo") | `projeto trecho por --midia c5 --de 40 --ate 70 --velocidade 4 --volume 0` (30 s viram 7,5 s) |
| uma conversa sem as pausas e os recomeços | `cortar entrada/<clipe>` nas partes com fala que ficam, e `projeto trechos --de-cortes … --midia c<n>`; ou trechos `--de 'fala:"…"' --ate 'fim:"…"'` frase a frase |
| o zoom nos cortes de uma conversa (esconde o salto) | `projeto zoom alternar --escalas 1,1.18` |
| `NO VÍDEO DE HOJE` sobre a abertura | `projeto cartao por --tela titulo --em 0.3 --ate <t> --campos '{"texto":"No vídeo de hoje"}'` |
| o lugar, o dia | `projeto cartao por --tela titulo --em <t> --ate <t+2.5> --campos '{"texto":"<o lugar>"}'` (uma palavra ou duas; sobre alguém na câmera, `--x 50 --y 78`: `GOSTO.md`, "Onde e quando") |
| o botão de se inscrever | `projeto cartao por --tela inscrever --em <t> --ate <t+6> --lado embaixo --campos '{"inscrever":"Inscreva-se"}'` (3 a 6 s; fora do YouTube: `{"inscrever":"Seguir","inscrito":"Seguindo"}`) |
| a música | `banco buscar "<clima>" --tipo musica`, `banco pegar <n>`, `projeto midia por <arquivo>`, `projeto medir <clipe>` (um clipe com fala, uma vez) e `projeto musica por --midia <id> --abaixa-na-fala` |
| trocar de música numa virada do dia | outra `projeto musica por --midia <outra> --em <t> --ate <t>`, com a primeira terminando em `--ate <t>` |
| a legenda de quem está difícil de ouvir (só aquele trecho, só aquelas vozes) | `projeto cartao legenda --em <t> --ate <t> --vozes '{"C":"motorista","B":"esposa"}'`: os segundos DA PEÇA do começo ao fim da conversa (`projeto ver` mostra onde cada trecho caiu), uma legenda por clipe, com as letras daquele clipe e o nome de cada pessoa (a cor vem do nome). Quem grava fica de fora |
| a passagem entre partes do dia | corte seco quase sempre; `--entra esmaecer` num cartão de lugar quando o dia vira (manhã → tarde → noite) |

A hora em que cada clipe foi gravado está no arquivo: `ffprobe -v error -show_entries
format_tags=creation_time -of csv=p=0 entrada/<clipe>`. De celular (`.mov`, `iPhone`) ela vem em UTC
(Brasil: 3 horas a menos). De câmera de ação (DJI, GoPro) costuma vir já na hora local, marcada como UTC:
confira com a luz do quadro antes de escrever a hora na tela. Na dúvida, escreva só o lugar.

## Olhar o vlog

- `frame --peca <id> --folha`: a abertura muda de momento a cada 1 a 2 s? Algum trecho de mais de 8 s em
  que nada acontece na imagem e ninguém fala? O cartão de lugar cobre o rosto?
- `frame --peca <id> --segundos 40,95,180` (alguns pontos de cada parte) nas emendas que você não tem certeza.
- `projeto conferir`.

Na resposta: o que ficou de cada parte do dia e o que saiu ("Do trajeto até a praia ficaram 6 s
acelerados; a conversa no carro saiu."). O cliente puxa a ponta de um trecho no editor para trazer de volta
o que quiser.
