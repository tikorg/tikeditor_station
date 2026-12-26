# Vlog

## Quando usar

Ajuda quando o cliente manda os vídeos de um dia, de uma viagem ou de um evento (vários clipes gravados na
ordem, com a câmera na mão ou presa no corpo, com fala e sem fala) e quer um vlog: o dia contado em poucos
minutos, com ritmo, para o YouTube ou para as redes.

## Primeiro: qual dos dois é o pedido

- **Os melhores momentos**: um vídeo curto, uma chamada, "no ritmo da música", "na batida", algo para dar vontade de
  ver o vlog. A peça INTEIRA é a abertura na batida, feita pelo comando dela. Rode já, antes de qualquer outra coisa:
  `cat estilos/vlog/referencias/abertura-na-batida.md` e siga: do trabalho daqui de baixo valem só ouvir as falas
  (passo 1) e o formato. Como a peça acaba ali, o plano leva `"fecha": true`. Pedaços de conversa em sequência com a música baixinha por baixo não são melhores momentos.
- **O dia contado**: o vlog. Todos os passos daqui de baixo, com uma abertura (passo 3).

## Como um editor de vlog trabalha

O material cru de um vlog é enorme e quase todo é sobra: trajeto, espera, a mesma conversa duas vezes. O
trabalho é escolher. Um vlog bom tem uma abertura que mostra o melhor do dia, conta o dia na ordem em que
aconteceu, e nunca fica parado.

**Num vlog, escolher as partes é o trabalho.** A regra de não cortar uma frase dita uma vez só
(`AGENTS.md`, "Cortar uma gravação") vale DENTRO de uma parte que fica: nela nada some no meio de uma ideia.
Mas o cliente mandou o dia inteiro e pediu poucos minutos: partes inteiras saem (um trajeto, uma espera,
uma conversa que repete outra). A duração pedida manda; sem duração, o vlog fica entre 1/4 e 1/6 do cru.

**Deitado ou em pé**: o formato que o `PEDIDO.md` diz. Quando ele deixa você decidir, a peça segue a gravação:
clipes deitados, vídeo deitado (`youtube`), também o curto dos melhores momentos; em pé só se eles foram gravados
em pé. Cortar um clipe deitado em pé cola no rosto e perde o lugar.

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
   - **Clipe de lado.** Na folha, as pessoas aparecem deitadas: o celular marcou a orientação errada. O `momentos.py` e o
     `dia_contado.py` acham esses clipes pelos rostos e dão a cópia em pé (`midias/<clipe>-em-pe.mp4`): use ela no lugar
     do clipe, em tudo. Nunca entregue um clipe de lado com as bordas borradas.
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
3. **A abertura** (`GOSTO.md`, "A abertura"): escolha uma das duas pelo material e monte ela primeiro, com a peça
   vazia. **Na batida** (20 a 25 s): leia `referencias/abertura-na-batida.md` e siga. **"No vídeo de hoje"**: de 8 a 15 s, de
   6 a 8 momentos de 1 a 2 s, tirados do vídeo inteiro, começando pelo que mais prende. Por cima, `NO VÍDEO DE HOJE` e a música. Cada momento sai de um
   quadro que você VIU na folha: o segundo dele é k × passo (o quadro k, contando do 0). Montada a abertura,
   `frame --peca <id> --segundos 1,3,5` (o meio de cada momento) e troque o momento que não for bonito ou que
   mostre só gente parada.
   A primeira parte depois da abertura é sempre o começo do dia: a primeira cena do primeiro clipe, com a primeira frase
   dela (`GOSTO.md`, "Da abertura para o vídeo").
4. **O dia, com o comando dele**: leia `referencias/o-dia.md` e siga. Você escreve em `out/dia.json` as partes, as
   falas e as imagens; `recursos/dia_contado.py` faz as contas (as pausas, o volume, a batida, a música, o nome do lugar
   com o som, o botão) e recusa o vlog parado e a cena mostrada antes da hora. Não monte o dia trecho por trecho à mão.
5. **Os rótulos** são o lugar e a etapa do dia (`GOSTO.md`, "Onde e quando"): entram sempre, mesmo sem o pedido pedir
   legenda.
6. **O botão** de se inscrever, uma vez: `inscrever` no mesmo arquivo (`GOSTO.md`, "O botão").
7. **O ritmo** (`GOSTO.md`, "O ritmo"): conversa curta e sem pausas, uma rajada de imagens entre uma conversa e outra, o
   trajeto acelerado. De 25 a 35 imagens por minuto (o comando diz quantas deu).
8. **O fim** é a pessoa se despedindo, se ela se despediu. Sem cartão de fim.
9. **Confira antes de entregar.** Releia cada história do plano: o meio dela (o mar, a loja, a comida) está no vídeo, e
   na hora certa? Cada trecho do `fala_dificil.py` que ficou tem a legenda dele? Depois a folha
   (`frame --peca <id> --folha`) e `projeto conferir`. Dele, num vlog, resolva os erros; os avisos de "sem tela", "sem
   imagem de apoio" e "zoom nos cortes" falam de vídeo que explica: aqui não peça tela nem zoom por causa deles.

Diga com `avisar`, logo no começo, numa linha: quantos clipes, quanto material e o tamanho do vlog que vai
sair ("São 9 clipes, 40 minutos de material: vou contar o dia em 8 minutos.").

## Referências

- `referencias/abertura-na-batida.md`: abra quando a abertura (ou o Reels inteiro) for na batida: como escolher a
  música e os momentos, o plano, o comando que faz as contas, o que conferir.
- `referencias/o-dia.md`: abra para montar o vlog depois da abertura: as partes, as falas, as rajadas, o que cobre a
  fala, a ordem do dia, o comando.

## O que serve da biblioteca

Cada clipe entra como mídia: `projeto midia por entrada/<clipe> --id c<n> --nome "Clipe <n>"`, e a fala
dele: `projeto falas --midia c<n> --de out/fala-<n>.json`.

| Para | Como |
| --- | --- |
| um pedaço de um clipe | `projeto trecho por --midia c4 --de 12.5 --ate 16` (segundos DO CLIPE) |
| um momento sem a fala, só a imagem (a abertura, a rajada) | o mesmo, com `--volume 0`: o som do lugar some e a música fica |
| um trajeto ou uma tarefa longa e repetida (nunca uma vista: `GOSTO.md`, "O ritmo") | `projeto trecho por --midia c5 --de 40 --ate 70 --velocidade 4 --volume 0` (30 s viram 7,5 s) |
| uma conversa sem as pausas e os recomeços | `cortar entrada/<clipe>` nas partes com fala que ficam, e `projeto trechos --de-cortes … --midia c<n>`; ou trechos `--de 'fala:"…"' --ate 'fim:"…"'` frase a frase |
| o zoom nos cortes de uma conversa (esconde o salto) | o `dia_contado.py` já põe em cada emenda; nunca `projeto zoom alternar` num vlog (ele mexe também na abertura e nas rajadas) |
| `NO VÍDEO DE HOJE` sobre a abertura | `projeto cartao por --tela titulo --em 0.3 --ate <t> --campos '{"texto":"No vídeo de hoje"}'` |
| a abertura na batida, inteira (cortes, música, silêncios, legenda, título) | `python3 estilos/vlog/recursos/abertura_na_batida.py out/abertura.json out/abertura-ops.json` e `projeto aplicar out/abertura-ops.json` |
| o dia depois da abertura, inteiro (falas, rajadas, trajeto, música, lugares, botão) | `python3 estilos/vlog/recursos/dia_contado.py out/dia.json out/dia-ops.json` e `projeto aplicar out/dia-ops.json` |
| a música sumir e voltar em corte seco | `projeto musica calar --em <t> --ate <t>` |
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
