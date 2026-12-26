# Carrossel animado

## Quando usar

Ajuda quando o pedido quer um vídeo curto feito de uma lista, sem ninguém na câmera e sem narração: "vira
reel" de um carrossel que já existe, "um reel desse carrossel", "um vídeo com essas 3 dicas", "reel sem
aparecer", "vídeo animado do meu post", de 15 a 60 s. A ordem é sempre a mesma: uma pergunta grande que
abre, uma virada curta, os slides do carrossel passando um por um DENTRO de um mundo (o elevador, o
projetor, a revelação), e a marca. O mundo é a metáfora; o conteúdo é o carrossel. Serve também a um
trecho de outro vídeo (alguém falando e, por 12 s, as 3 dicas passando no projetor): a tela `mundo` entra
como um cartão na peça que já existe. Não é o Carrossel (as páginas do
feed, em imagem ou em vídeo: "carrossel em vídeo" é ele), nem o
Animado (o produto do cliente funcionando na tela), nem o Ilustrado (uma narração desenhada).

## Como um profissional faz

- **O conteúdo é o carrossel.** Os slides que passam são os de uma peça de slides deste pedido, desenhados
  como ela é: o cliente muda o carrossel e o vídeo muda junto. Já existe o carrossel (o pedido aponta um, ou
  é uma edição dele)? Use esse, sem refazer. Não existe? Faça primeiro, pela skill `carrossel`, com o
  assunto do pedido.
- **Poucos slides, lidos.** Quantos passam depende do tempo pedido (a tabela abaixo), nunca do tamanho do
  carrossel. Sobrou slide? Escolha: a capa, os que carregam o assunto, o último. Um slide que só repete
  outro fica de fora. Diga na resposta quantos entraram e por quê.
- **O gancho é uma pergunta de até 6 palavras**, tirada da capa do carrossel, que quem tem o problema
  responde "sim": "Seu pão endurece *no dia seguinte?*". A parte entre asteriscos sai na cor da marca.
- **A virada tem 2 a 4 palavras** e promete o que os slides entregam: "3 cuidados *simples.*". Nunca o nome
  da ferramenta, nunca uma frase de venda que o pedido não deu.
- **O mundo pelo assunto e pelo negócio** (`referencias/mundos.md`): o elevador para um serviço com
  etapas, o projetor para quem ensina, a revelação para quem mostra. O pedido que nomeia um mundo manda.
  Sem nada disso, varie: um que esta conta ainda não viu.
- **O mundo causa cada slide.** O dedo chama o elevador, a porta abre; o carrossel de slides gira, a imagem
  cai na parede; a câmera dispara, a foto sai. Você não anima nada à mão: dá os tempos, a tela faz.
- **A marca fecha, uma vez só.** O último slide do carrossel já é o fechamento da marca (o nome, o logo,
  o chamado)? O vídeo acaba nele, sem `marcaEm`. Não é? O cartão da marca entra depois dele.
- **Só o que o pedido e o carrossel dão**: nenhum número, preço ou promessa novos no gancho e na virada.
- **O som é metade do vídeo.** A tela já traz um som por ação. A música é sua: sempre, do começo ao fim,
  a não ser que o pedido diga outra coisa.

## Quantos slides cabem

O gancho e a virada levam 3,9 s; o cartão da marca, 3,6 s; cada slide fica de 3,5 a 4,5 s (uma lista ou um
texto mais longo, 4,5 s ou mais; nunca menos de 2,8 s).

| O pedido pede | Com o cartão da marca | Acabando no último slide |
| --- | --- | --- |
| 15 s | 2 slides | 3 slides |
| 30 s | 5 slides | 6 slides |
| 45 s | 8 slides | 9 slides |
| 60 s | 10 slides | 10 slides |

Sem tempo no pedido: 15 s para um carrossel de até 4 slides, 30 s para os outros. "Todos os slides" de um
carrossel de 8 em 15 s não cabe: faça em 30 s com os 5 ou 6 mais fortes, ou em 45 s com todos, e diga
qual dos dois fez.

## Na estação, passo a passo

1. O carrossel: a peça de slides deste pedido (`projeto ver`), ou a que você monta agora pela `carrossel`.
   Anote o id da peça e o de cada slide.
2. A peça de vídeo: `projeto peca nova --formato <o do pedido; sem ele, reels> --nome "<nome>"` e
   `projeto trecho por --vazio <a duração>`. Num trecho de uma peça que já existe, pule este passo.
3. A tela: `projeto tela nova mundo --de estilos/carrossel_animado/recursos/telas/mundo`.
4. O cartão, um só, do gancho à marca (30 s, 5 slides, com a marca):
   ```
   projeto cartao por --tela mundo --em 0 --ate 30 --lado centro --campos '{"mundo":"projetor","peca":"<id da peça>","gancho":"Horário vazio *custa quanto?*","virada":"Faça *a conta.*","viradaEm":2.3,"slides":[{"slide":"sl1","em":3.9},{"slide":"sl3","em":8.4},{"slide":"sl4","em":12.9},{"slide":"sl6","em":17.4},{"slide":"sl7","em":21.9}],"marcaEm":26.4,"tom":"escuro"}'
   ```
   Os tempos são segundos do vídeo. `viradaEm` fica 2,3 s depois do começo do cartão; o primeiro slide,
   1,6 s depois da virada; a marca, quando o último slide já foi lido. `tom`: "claro" para slides de fundo
   claro, "escuro" para os de fundo escuro. `cor` e `cor2` só quando o carrossel não usa as cores da marca.
5. A música (`banco buscar "<clima, em inglês>" --tipo musica`, a do cliente antes de qualquer banco):
   `projeto musica por --midia <id> --em 0 --ate <o fim> --volume 45`. Animada e sem voz cantada.
6. `projeto conferir` e `frame --peca <id> --folha`: olhe pelo `GOSTO.md`.

## Antes de responder, olhe

- O quadro 0 já tem a pergunta inteira legível (ele é a capa).
- Cada slide aparece inteiro e parado por pelo menos 2 s: dá para ler duas vezes?
- O mundo combina com o assunto, e o chão dele (`tom`, as cores) combina com os slides.
- A marca aparece uma vez só no fim.
- A música cobre o vídeo inteiro (`projeto ver`).

## Numa edição

- "Outro mundo": só o campo `mundo`. "Outra pergunta", "troca a virada": só aquele campo.
- "Mais curto", "em 15 s": refaça a conta dos slides pela tabela e os tempos; diga quais saíram.
- "Mais devagar": menos slides no mesmo tempo, nunca o vídeo mais longo sem o pedido pedir.
- "Muda o texto do slide": é no carrossel (a peça de slides); o vídeo já mostra o novo.
- "Sem música", "sem esses barulhinhos": o pedido manda (`projeto cartao por … --sem-som`).

## Exemplo

`exemplo/projeto.json`: o carrossel de uma padaria fictícia (3 slides) e o reel de 15 s dele na revelação,
acabando no último slide. `exemplo/LEIA.md` diz como foi montado.

## O que abrir

| Arquivo | Quando abrir |
| --- | --- |
| `referencias/mundos.md` | sempre: cada mundo, para que negócio serve, o que acontece em cada tempo e os campos da tela |
