# Por dentro

## Quando usar

Ajuda quando o pedido quer explicar como uma coisa funciona por dentro, em animação 3D: o que acontece no corpo (um
remédio, um suplemento, um treino, uma doença), dentro de uma máquina (um motor, uma cafeteira, um celular), num
processo (a fermentação, a energia de uma célula, a fotossíntese, o caminho de um pedido) ou num produto. A câmera
entra, mostra o mecanismo e o resultado, com uma voz explicando. Serve ao vídeo todo ou a um trecho 3D dentro de
qualquer outro vídeo (alguém falando e, por 4 s, o coração por dentro; um tutorial que mostra a peça girando): a
tela `cena3d` entra como um cartão na peça que já existe. Serve também no lugar de uma imagem de banco quando o
banco não filma a coisa dita (o corpo por dentro, uma máquina aberta, um mecanismo): um plano 3D em vez de uma
imagem genérica. E quando o pedido quer um produto ou um objeto desenhado em 3D, sozinho, para ver de todos os
lados, a entrega é a peça 3D: o objeto girando, que o cliente gira no editor e baixa em imagem e em vídeo
(`referencias/objeto.md`). Gente, lugar e produto de verdade seguem do cliente ou do banco. Não é o Ilustrado
(desenho 2D de objetos do dia a dia) nem o Animado (o produto do cliente funcionando na tela).

## Como um profissional faz

- **Um caminho, contado em ordem** (`referencias/caminho.md`): o gancho, onde começa, o caminho, o mecanismo, o
  resultado, o fecho. Cada parte da fala vira dois ou três planos.
- **Planos curtos, câmera sempre andando.** ~2 s por plano, corte seco entre eles; dentro do plano a câmera voa,
  se aproxima, anda de lado ou gira devagar. Nenhum plano parado, nenhum plano vazio. O recuo antes de agir, a ponta que
  chega depois e uma coisa acesa por vez: `direcao.md` das referências da skill `video`.
- **Tudo desenhado do zero com o estúdio** (`referencias/estudio.md`): materiais (molhado, metal, vidro, raio-X,
  plástico, luz, estrias), formas (orgânica lisa, com dobras, torno, tubo, galhos, extrusão, engrenagem),
  partículas, anéis, multidão e câmeras. Não existe uma peça pronta para cada assunto: você monta o que o pedido
  pedir.
- **Olhe a coisa de verdade antes de montar.** O que tem forma própria (um órgão, um motor, um animal, um aparelho):
  `pesquisa imagem "<a coisa> vista de lado"`, abra a folha e anote as partes que fazem ela ser ela e as proporções
  (o cérebro: dois hemisférios com a fenda no meio, o lobo de baixo do lado, dobras em toda a superfície, o
  cerebelo atrás com dobras finas, o tronco descendo). Uma bola com relevo e o rótulo "CÉREBRO" é erro. Depois do
  primeiro `frame`, a folha dos quadros ao lado da foto: se só o rótulo diz o que é, refaça a forma.
- **Os exemplos mostram o acabamento** (`exemplo/cenas/`): a traqueia, o coração, o cérebro, a
  mielina, o raio-X e o motor. Copie o jeito (o material, a luz, a câmera, a densidade de detalhe, as partes que
  dão a forma), não os objetos.
- **Uma coisa principal por plano**, grande no meio, inteira ou num detalhe que ainda se reconhece. Perto demais a
  ponto de perder a forma é erro; longe demais a ponto de virar ponto também.
- **O mecanismo com uma imagem de casa**: a chave na fechadura, a bombinha, a esteira, a mola, a algema. Dita na
  fala e vista na cena no mesmo segundo.
- **Cada coisa entra na palavra que a diz.** O rótulo com fio aparece preso à parte certa quando a fala chega nela;
  o painel (uma barra, um relógio, uma pílula) muda quando a fala diz que mudou.
- **Cada movimento tem o seu som.** O que pousa, encaixa, pinga, acende ou some toca no mesmo segundo em que a tela
  mostra: sem isso o 3D passa mudo. A cena diz os dela (`export const sons`, logo abaixo). Um som por coisa que
  acontece, curto (um toque, uma bolha, um blip); um som comprido por baixo da fala atrapalha quem ouve.
- **O mecanismo, os números e os nomes vêm do pedido**, de um documento do cliente ou do que é sabido e aceito. Um
  número de exemplo é dito como exemplo. Um remédio fecha no cuidado (só com prescrição); outros assuntos fecham
  no resultado e na marca.
- **A fala em primeira pessoa** de quem é da conta (o clone ou a voz da conta), frases curtas, ~2,5 palavras por
  segundo. O gancho fala com quem assiste: "Quando você…", "O que acontece quando…", "Por que…".
- **Personagem só quando o pedido pede** (ou o mascote da conta). O assunto é o mecanismo.

## A cena

Uma função só, `montar(THREE, kit)`, que devolve `{ duracao, planos: [...] }`. Cada plano: `{ de, ate, cena,
camera, atualizar(t, local), rotulos, painel }`. `kit` é o estúdio (`referencias/estudio.md`); `kit.estudio(cena,
{...})` prepara cada cena. Tudo que se mexe depende só de `t` (o segundo do vídeo): o mesmo `t` dá o mesmo quadro.
Nunca `Math.random` (use `kit.tempo.rng`), nunca texto dentro do 3D (o texto é dos rótulos e do painel). O desenho
(luz, sombra, brilho, vinheta, grão) é da tela `cena3d`: você descreve, ela desenha.

Os sons vão no mesmo arquivo, ao lado dos movimentos:

```js
export const sons = [
  { em: 1.2, som: 'tap' },                   // a peça pousa
  { em: 2.0, som: 'bubble', volume: 120 },   // a gota cai
];
```

`em` é o segundo da cena; `som`, um nome do kit de efeitos; `volume`, quanto do nível normal dele (100 se não disser;
120 a 200 por cima de uma gravação que já tem música). Com várias cenas, um grupo por nome: `export const sons = {
motor: [ … ] }`. O registro da tela lê, e o cartão nasce com eles na faixa Som, onde o cliente muda ou tira cada um. O
pedido não quer efeitos: `export const sons = []`.

## Na estação, passo a passo

O vídeo todo em 3D começa no passo 1. Um trecho 3D numa peça que já existe (a pessoa falando, um tutorial) pula os
passos 1 e 2: a voz e os segundos já são os da peça.

1. A peça: `projeto peca nova --formato <o do pedido> --nome "<nome>" --fundo "#06070f"`.
2. A voz, uma frase por chamada, como no Ilustrado (o `clone.md` das referências dele): `voz "<frase>"
   --trecho`, depois `projeto trecho por --vazio 1.0`. `projeto falas` mostra o segundo de cada palavra: é com ele
   que você marca os planos. Sem voz nenhuma na conta: `projeto trecho por --vazio <duração>` e as falas do montar
   viram a legenda (o campo `falas: true` do cartão).
3. A tela: `projeto tela nova cena3d --de estilos/por_dentro/recursos/telas/cena3d`. Ela chega com uma cena de
   exemplo (o coração) e desenha um quadro de teste.
4. A cena: reescreva `biblioteca/src/telas/cena3d/cena.js` com `export function montar(THREE, kit)` (o formato dos
   exemplos), os planos nos segundos das palavras. O segundo 0 da cena é o começo do cartão: num trecho que começa
   aos 12 s, a palavra dita aos 13,4 s está no 1,4 da cena. Dois trechos 3D diferentes (ou duas peças): `export const
   cenas = { coracao: montarCoracao, motor: montarMotor }` no mesmo arquivo, e o campo `cena` de cada cartão.
5. Registre de novo: `projeto tela nova cena3d`. Ele compila e desenha um quadro; um erro volta com a linha do
   código. Toda mudança no `cena.js` pede este passo de novo.
6. O cartão: no vídeo todo, um só do começo ao fim, `projeto cartao por --tela cena3d --em 0 --ate <o fim do vídeo>
   --campos '{}'`; num trecho, `--em <começo> --ate <fim>` na peça que já existe (com `"cena": "<nome>"` nos campos
   quando há várias).
7. A legenda só quando o pedido pede (a tela `legenda`, como em todo vídeo); a música como em todo vídeo.
8. `frame --peca <id> --folha`: olhe cada plano pelo GOSTO, corrija o `cena.js` e registre de novo (passo 5).

O 3D quase sempre desenha sem placa de vídeo: um plano com muito vidro ou muitas partículas deixa o vídeo lento para baixar. Prefira o vidro em
uma ou duas peças por plano.

**Realista, como se fosse filmado?** Quando o pedido quer ver a coisa de verdade acontecendo (um procedimento na pele,
uma referência com cara de filmagem), uns segundos disso saem de um clipe gerado que passa por imagens suas, sozinho ou
no meio do 3D (o `por-dentro-filmado.md` das referências da skill Vídeo). Ele é pago; o 3D desenhado não.

## Antes de responder, olhe

- Um quadro do meio de cada plano: dá para dizer o que é a coisa principal sem ler o rótulo? Ao lado da foto de
  verdade, as partes e as proporções batem?
- Nenhum plano vazio, nenhum passa de 4 s, a câmera anda em todos.
- O rótulo está preso à parte certa e chega na palavra; a fala daquele segundo e a imagem dizem a mesma coisa.
- O primeiro quadro já mostra a coisa (é a capa).

## Numa edição

- "Troca a cor", "muda o rótulo", "outro número": só aquilo.
- "Mais curto": tire planos do meio do caminho; o gancho, o mecanismo e o fecho ficam.
- "Mais um passo": mais uma parte, com a sua cena e o seu painel.

## O que abrir

| Arquivo | Quando abrir |
| --- | --- |
| `referencias/caminho.md` | sempre: as partes do caminho, o ritmo, o painel, a metáfora |
| `referencias/estudio.md` | sempre: cada ferramenta do estúdio e os exemplos |
| `referencias/objeto.md` | SEMPRE que o pedido nomeia UM objeto que existe (aquele carro, aquela câmera, aquela cafeteira, o produto da loja), antes de desenhar qualquer coisa: o objeto de verdade é o lado de fora e nasce de fotos (`imagem 3d`): procure os outros lados antes; não achou, gere com a foto que tem e o lado que ela não mostra sai adivinhado; as letras do rótulo saem trocadas: o rótulo da foto vai por cima (`kit.modelo.rotulo`); o produto redondo do cliente com uma foto só (frasco, pote, bisnaga) é um torno com o rótulo copiado da foto (`kit.textura`); o que vai dentro você desenha dentro dele, de vidro, com as peças e o contador; o produto sozinho girando, para o cliente girar e baixar, é a peça 3D (a tela `objeto3d`, um cartão só) |
