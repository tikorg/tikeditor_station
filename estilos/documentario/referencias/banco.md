# O banco de imagens (`banco`)

Vídeos, fotos e músicas gratuitos, com licença para uso comercial em vídeo. A estação busca e baixa
(esta máquina não tem internet); você escolhe olhando.

## Buscar

```
banco buscar "barber chair"                          # vídeo (o padrão)
banco buscar "restaurant kitchen" --tipo foto
banco buscar "phone night" --orientacao vertical     # só vídeos em pé
banco buscar "barber chair" --pagina 2               # mais 12
banco buscar "inspiring piano" --tipo musica
banco buscar "protest crowd" --tipo foto --com-credito   # inclui fotos que exigem crédito na tela
banco buscar "card payment | pills | diary pen"      # até 4 assuntos: UMA lista e UMA folha
```

- **Vários assuntos numa busca só**, separados por `|` (até 4): a lista divide as 12 linhas entre eles
  (cada linha termina com `de "<o assunto>"`) e a folha é uma só. Liste primeiro as palavras-chave da
  fala que pedem imagem e busque de 3 a 4 por vez: um vídeo de 1 minuto são 2 ou 3 buscas e 2 ou 3
  folhas abertas, não uma busca e uma folha por palavra.
- `--orientacao vertical` com poucas em pé: a lista vem completada com as deitadas, e a linha diz "não é
  em pé" (uma deitada grande ainda serve cortada: veja `baixa`, abaixo).

- **Um assunto por palavra-chave da fala.** Numa enumeração, um assunto por item (até 4 assuntos na
  mesma busca). A imagem é literal:
  "pagamento" é a maquininha de cartão, não um cofrinho nem um celular qualquer.
- Nada serve? Outra busca, com outras palavras. Nunca uma imagem errada no lugar.
- **Em inglês, 1 ou 2 palavras concretas**: o que APARECE no quadro ("smartphone table", "clock",
  "phone call", "shop counter", "coins"), nunca a ideia ("produtividade", "sucesso"). O banco junta
  as palavras solto e não entende duplo sentido: "calculator bills" trouxe pássaros (bill = bico),
  "empty wallet" trouxe ruas vazias. Folha errada = troque as palavras, não aceite a imagem.
- Dinheiro: "money" e "cash" trazem dólar (nunca use). Busque "coins", "piggy bank", "calculator",
  "card payment"; ou mostre o dinheiro num cartão (`conta`, `numero` com R$).
- **O acervo vem primeiro**: o que outros pedidos já trouxeram ou geraram, guardado por nós (`do acervo` na
  linha, `DO ACERVO` na folha; `ac_…` = uma imagem ou cena gerada). Vem na hora, sem baixar e sem gerar:
  quando mostra a coisa dita, prefira.
- A resposta: até 12 linhas `n · id · tipo duração · tamanho deitado/em pé · palavras do banco`, e a
  folha `quadros/banco-<tipo>-<termos>.jpg` com o número de cada uma. **Abra a folha**: as palavras do
  banco mentem (um "chef" que é um ator de avental limpo num estúdio, um "phone" que é uma cabine).
- `baixa: só em painel ou cartão` = pequena demais para a tela cheia em pé (vídeo deitado abaixo de
  2560 px de largura, foto abaixo de ~2400). Use sob um cartão ou procure outra. Foto do banco quase
  sempre vem assim: para a imagem de apoio de uma fala, busque vídeo (vídeo se mexe sozinho). Foto
  baixa vai em tela cheia sob um cartão, por 2 a 6 s; nunca parada numa caixa sobre o fundo (o
  `projeto conferir` diz ERRO).
- `crédito na tela` = a licença exige o nome do autor no vídeo: o filme mostra sozinho, pequeno, no
  canto, enquanto o plano aparece. Prefira as sem crédito; use `--com-credito` só para notícia, lugar
  ou pessoa real que não existe sem crédito.
- Música: a folha desenha a onda de cada faixa. Escolha uma que **cresce ou se mantém**, sem buraco no
  meio e sem pancada no fim, pelo menos tão longa quanto o vídeo. Termos que funcionam: "inspiring",
  "corporate", "cinematic", "documentary", "piano", "ambient", "hopeful".

## Pegar

```
banco pegar 3                      # o 3º da ÚLTIMA busca
banco pegar 1 3 6 12               # vários de uma vez: vêm juntos, cada um com as suas linhas
banco pegar px_105686              # qualquer id já visto neste pedido
banco pegar 3 --saida /work/entrada/banco/balcao   # outro nome (a extensão é a do arquivo)
```

Ele traz o arquivo para `/work/entrada/banco/<id>.<ext>`, escreve ao lado `<id>.licenca.json` (banco,
página, autor, licença, crédito, o que a licença proíbe) e, num vídeo, `<id>-quadros.jpg` com 6
momentos do arquivo. **Abra os quadros** antes de cortar: escolha o trecho bom (`--de`/`--ate`) e onde
fica o assunto no quadro (`--x`). Só do vídeo cujo trecho você vai escolher: uma foto e um vídeo curto
que entra inteiro já foram vistos na folha da busca.

## Cortar e pôr no projeto

```
apoio entrada/banco/px_105686.mp4 massa --de 3 --ate 9 --x 0.4 --formato reels
apoio entrada/banco/wc_8812.jpg fachada --x 0.5 --zoom 1.2 --formato reels
```

- `apoio` corta leve, na janela do formato, grava em `midias/` e imprime as duas linhas de `projeto` que
  põem a imagem no vídeo (a mídia e ela por cima), com o crédito quando a licença pede.
- `<nome>`: minúsculas, números e hífen. Cada imagem do vídeo vem de um arquivo diferente: o mesmo arquivo em
  duas imagens se nota (o mesmo rosto, a mesma sala). A lista marca o que este pedido já trouxe ("já trazido
  neste pedido"); o que outro vídeo desta conta usou nem aparece.
- Corte ~1,5× o tempo que a imagem fica na tela.
- `--x` (0 = borda esquerda, 1 = direita): onde fica o assunto num vídeo deitado, para o quadro em pé
  não cortar o rosto ou a mão. `--zoom 1.2` aperta.
- Ele avisa `AMPLIADO ×1.8: vai sair mole`: troque de arquivo, ou use só sob cartão. Um vídeo deitado de
  1080p numa tela em pé sempre sai mole: procure um 4K ou um vídeo em pé (`--orientacao vertical`).
- Trocar uma imagem numa edição: busque, pegue, corte com outro nome, `projeto midia por` (a 1ª linha
  que o `apoio` imprime) e `projeto mudar <id> midia=<nova>`.
  O tempo e o filtro dela ficam.

## Nunca

- Rosto de banco numa frase em primeira pessoa de quem grava ("eu", "no meu trabalho"): mãos,
  objetos, lugares. A licença também proíbe sugerir que a pessoa filmada recomenda o negócio.
- Pessoa famosa: nunca a imagem dela (o que ela disse vai num cartão de citação).
- Nota de dólar ou euro para "dinheiro" (busque "brazilian real", "coins", "card payment", "calculator").
- Logo, placa ou marca de outra empresa que o pedido não pediu (a marca de que o vídeo fala pode
  aparecer: a cerveja que a barbearia revende; `GOSTO.md`, Imagem).
- Arquivo de fora do banco: só os do `banco`, os do cliente (`entrada/`), os da Galeria.

## Bancos e licenças (para o HISTORICO)

Cada `.licenca.json` diz o banco, a página e a licença (um arquivo do acervo traz a do banco de onde veio;
`ac_…` é uma imagem ou cena gerada por nós, sem crédito). Vídeo e foto: Magnific (`mg_…`, a assinatura do tikeditor, sem
crédito; só dentro da peça, nunca o arquivo solto), Pixabay (Pixabay Content License,
sem crédito), Wikimedia Commons (domínio público e CC0 sem crédito; CC BY com crédito), NASA (domínio
público; nunca o logo da NASA). Música: Mixkit (Stock Music Free License: redes sociais e anúncios
online; não TV, rádio ou jogos). Escreva no `HISTORICO.md` o id e o banco de cada arquivo usado. Na
resposta ao cliente não cite banco nem ferramenta.
