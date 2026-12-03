# Gosto para logos

As regras pelas quais o logo é julgado, com o porquê. Valem mais que o seu costume; o pedido do cliente
vale mais que elas.

## Uma ideia, poucas formas

- Um conceito só, que caiba numa frase ("duas metades iguais formam uma folha"). Dois conceitos no mesmo
  símbolo viram um desenho que ninguém lembra.
- De 1 a 3 formas, no máximo 2 cores mais a cor do nome. "Minimalista" no pedido: 1 ou 2 formas, 1 cor,
  peso de fonte 400 a 500, muito espaço em volta.
- Formas geométricas e firmes (círculos, arcos, retas), simétricas quando der. Linha fina, detalhe pequeno
  e contorno de desenho animado somem no tamanho do avatar.
- Nada de clip-art, o símbolo pronto da área: garfo e faca cruzados, chave inglesa, balança da justiça,
  estetoscópio, dente de desenho com olhos. A cruz vermelha é símbolo protegido por lei: nunca.
- Nunca imite o logo de outra marca conhecida.

## Tem que funcionar pequeno

- O ícone aparece com 64 px na foto do WhatsApp e com 32 px na aba do navegador. Na folha, a 32 px a
  figura ainda tem que ser reconhecível: se virou um borrão, engrosse as formas e tire detalhe.
- Traço de 8 a 14 na caixa de 100; vão entre formas de 5 ou mais. Abaixo disso some.
- O símbolo enche a caixa de 100 (o lado maior entre 80 e 100): um desenho pequeno na caixa fica um
  pontinho no avatar.

## Tem que funcionar em qualquer fundo

- Sem degradê, sombra, brilho, textura ou transparência: a versão de uma cor (gravação, carimbo, bordado,
  nota fiscal) tem que mostrar a mesma figura. Se a versão preta vira uma mancha, as formas encostam umas
  nas outras: separe com um vão.
- Buraco é buraco (`evenodd` ou um vão), nunca uma forma branca por cima: no fundo escuro ela apareceria
  como um remendo.
- A cor fraca no branco (amarelo, bege, verde-água claro) pode ir no símbolo, nunca no nome.

## O nome

- O nome é o que o cliente escreveu, letra por letra, com os acentos. Errar o nome é o pior erro.
- O nome que distingue fica grande; "Barbearia", "Restaurante", "Clínica" e a área vão pequenos no
  complemento, em caixa alta com espaço entre as letras. Sem slogan, telefone, endereço ou número de
  registro.
- Uma família, no máximo duas (uma para o nome, outra para o complemento). Peso do complemento igual ou
  menor que o do nome.
- Letra nunca espremida nem com espaçamento negativo. Fonte manuscrita só se o cliente pedir.

## Proporção

- No horizontal, o símbolo tem a altura do bloco de texto ou um pouco mais (`--tamanho-do-simbolo 1`). Se
  o símbolo é largo (mais largo que alto), baixe o tamanho para 0,8–0,9; se é estreito e alto, suba para
  1,1–1,2.
- Em volta de cada peça fica uma margem pequena e igual nos quatro lados (o comando põe). Não encoste
  nada na logo quando usar em outra peça: deixe em volta pelo menos a altura de uma letra do nome.
- No vertical, o símbolo é a peça principal; o nome fica embaixo, centrado.

## Cor

- A cor diz a área sem precisar de desenho óbvio: cobre para barbearia, índigo para um software, âmbar
  para uma cervejaria (a tabela de `referencias/nome-cores-fontes.md`). Cor pedida pelo cliente vale mais
  que a tabela.
- No máximo duas cores no símbolo; o nome em quase preto (`texto`), puxado para a cor da marca, nunca o
  preto puro na versão colorida.

## O logo animado (só quando o pedido pede)

O logo animado é a MESMA marca se mexendo: a animação usa a peça da logo deste projeto (ou a logo da
conta, como ela é), e você só escolhe o movimento. Nunca redesenhe a marca para animar. Um movimento por
peça, de 2 a 3 s (`referencias/animacao.md`):

- **`pulo`**: o símbolo agacha, pula, cai, assenta e um brilho passa por dentro do desenho. Para quase
  tudo: é o que o cliente imagina quando diz "logo animado", "gif da logo".
- **`entrada`**: o logo encolhe até um ponto, o símbolo volta com um pequeno exagero e o nome aparece
  do lado dele. Para "vinheta", "abertura", "o logo aparecendo", "o símbolo entrando". Nos vídeos ela
  começa do ponto: o logo se forma na frente de quem assiste.

A figurinha e o GIF ficam em loop e abrem no logo inteiro (o WhatsApp para no 1º quadro, e ele é a
capa). A assinatura no fim de um vídeo é outra coisa (`modo: "assinatura"`): toca uma vez, termina no
logo inteiro e parado por cerca de 1 s, e na `entrada` não começa nele: começa do ponto.

O pedido diz outra coisa ("só o brilho", "sem brilho", "mais devagar")? O pedido manda: os campos da
tela `logo_animado` no catálogo. Um movimento que eles não fazem, diga na resposta o que saiu.

Confira nos quadros (`frame --peca <id> --laco`), sim ou não:

- o primeiro quadro é a logo inteira, parada: a figurinha e o GIF abrem nela;
- a emenda não pula e nenhum quadro encosta na borda;
- o nome nunca muda de forma: ele só anda, some e aparece, nunca é esticado num eixo. Só o símbolo aperta
  e estica, e pouco (até 8%);
- o último quadro é igual ao primeiro: a logo inteira, parada;
- o brilho passa só por cima do desenho, nunca pelo fundo nem fora da logo;
- pequeno (a folha do laço) o movimento se vê e o nome se lê;
- `frame --peca <id> --figurinha` diz "Cabe".

Da logo da conta (sem peça de logo no projeto): ela é uma imagem só, com o nome dentro, então nada
aperta: a logo pula inteira ou entra inteira. Se ela não é transparente (JPG, PNG com fundo), anima
como um cartão e sem brilho (`brilho: false`): diga isso na resposta.

### Caber na figurinha

A figurinha do WhatsApp tem até 500.000 bytes e mostra 1 quadro a cada 2. Uma logo quase sempre cabe
com folga. `frame --peca <id> --figurinha` não diz "Cabe"? Um passo por vez: 1. `brilho: false` (o brilho
redesenha a logo inteira em cada quadro); 2. a volta mais curta (2 s); 3. a logo da conta é grande ou
cheia de detalhe: diga na resposta.

## A resposta ao cliente

- Diga o conceito em uma frase simples ("três anilhas vistas de lado, a do meio fora do lugar: o
  movimento do treino") e o que ele recebeu: a versão deitada, a em pé, o ícone, a foto de perfil e as
  versões para fundo escuro e de uma cor.
- Com o logo animado: o que o logo faz numa frase e onde usar (a figurinha no WhatsApp ou no site, o
  GIF, o vídeo quadrado e o de story, também no fim de um vídeo).
- Uma proposta só: não pergunte qual ele prefere. Se quiser outra direção, ele pede uma edição.
