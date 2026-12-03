# A legenda, quando pedida

Abra só quando o pedido pede legenda com palavras ("coloca legenda", "com as legendas", "legenda
dinâmica"). Sem isso, o vídeo não tem legenda, nem quando o vídeo que ele mandou seguir tem. **O pedido
manda**: "legenda amarela", "uma palavra por vez", "frase inteira", "igual à do vídeo que mandei" valem
mais que tudo aqui.

**A legenda não é a edição.** Um vídeo com legenda pedida leva os mesmos cartões, as mesmas imagens de
apoio e o mesmo chamado que levaria sem ela: monte tudo como se não houvesse legenda e ponha a legenda por
último (`altura` fora do lugar dos cartões). Um vídeo que só tem legenda nos primeiros 15 s está sem
montagem.

## Os jeitos de legendar

1. **Palavra por palavra, em grupos de 2 a 4** (o padrão da tela `legenda`, `porVez: 3`): cada palavra
   entra quando é dita. É a legenda dos Reels de hoje: prende o olho e se lê no mudo.
2. **Uma palavra por vez, grande** (`porVez: 1`, `tamanho` maior, `caixaAlta: true`): mais energia, para
   vídeo curto e rápido. Cansa em vídeo longo.
3. **A palavra dita acesa** (`acende: true`): a palavra do momento na cor de destaque, as outras brancas,
   como karaokê.
4. **As palavras do assunto em destaque** (`destaques: ["testosterona", "clomifeno"]`): só elas na cor,
   o resto branco. Poucas: se tudo é destaque, nada é.
   **A frase forte, grande** (`fortes: ["não resolvem", "lipedema"]`, até 3 palavras cada, como a legenda
   as escreve): na hora em que a fala diz uma, ela toma a legenda sozinha, com quase o dobro da letra
   (`corForte` muda a cor dela; sem dizer, a do texto). É a palavra gigante dos reels: o nome de cada
   coisa de que o vídeo fala e a conclusão, uma a cada 8 a 15 s.
   **A de impacto, vermelha** (`impacto: ["inflamada"]`): a dor, o problema ou o alerta da fala, grande como
   as fortes e em vermelho (`corImpacto` muda a cor). 1 a 3 no vídeo: vermelho em tudo não alerta nada.
5. **A frase inteira embaixo, como legenda de filme**: discreta, para um vídeo longo do YouTube, uma aula,
   uma entrevista. A tela `legenda` não faz assim, e um componente novo não entra num projeto
   editável. Diga na resposta o que fez no lugar.

Como: `projeto cartao legenda [--em … --ate …] --campos '{"porVez":3,"destaques":["palavra"],
"corDestaque":"#…","caixaAlta":true,"altura":0.62}'`.

**Sobre uma imagem clara embaixo** (uma parede branca, uma foto de fundo claro), a legenda se lê melhor com
a imagem escurecendo ali: `projeto mudar <trecho> escuro=baixo` (ou `--escuro baixo` no trecho ou na imagem
por cima). Só onde a imagem atrapalha a leitura; uma imagem que já é escura embaixo fica como está. Depois de
pôr a legenda, olhe um quadro (`frame`): se a imagem atrás dela é clara, é a imagem que escurece, em cada
trecho em que isso acontece, e a letra continua clara, com os destaques na cor (o `tom` da legenda é para o chão
de uma tela cheia; letra escura sobre a gravação perde o destaque e o jeito de reel).

**No Reels, no Feed e nos Shorts**, sem outro jeito pedido, a legenda dos reels que viralizam: `caixaAlta: true`,
`fonte: "Anton"` (letra condensada e grossa), `porVez: 3`, `tamanho: 80` (a do reel de autoridade medido tem
essa altura; a de 54 some no celular), `contorno: 3`, a cor pedida (sem cor pedida, branca com `destaques` na
cor da marca). Numa tela dividida, a `altura` da emenda, em fração da altura (o `projeto ver` diz a faixa:
"embaixo 50%" = 0,5, "embaixo 62%" = 0,38): ela acompanha a emenda de cada trecho dividido e, nos trechos em tela
cheia, desce sozinha para o peito.

## Copiar a de um vídeo

Quando o pedido pede legenda e manda seguir um vídeo que tem: um quadro com a legenda (`ffmpeg -ss <s> -i
<referência> -frames:v 1 out/legenda-ref.png`), a cor do texto e a do destaque tiradas do pixel (nunca o
palpite), caixa alta se ela usa, quantas palavras por vez, onde ela fica, se tem contorno ou fundo.
`fontes comparar` diz qual fonte da biblioteca é a mais parecida.

## Onde ela fica

- A tela `legenda` fica embaixo no YouTube (acima dos botões quando eles estão lá) e a 0,62 da altura no
  celular (acima dos cartões quando há um aberto). Ela nunca disputa lado com as outras telas.
- **Nunca em cima da boca, do rosto ou do logo da camisa.** Abra um quadro em cada formato
  (`frame --peca <id> --segundos …` num trecho com legenda) e olhe: caiu em cima de alguma dessas, mude a altura
  (`altura`: 0 = no alto, 1 = embaixo; o meio da legenda fica ali) ou o tamanho.
- No Reels, `altura` até 0,8: abaixo disso ficam os botões e a legenda do próprio Instagram.
- **Legenda e cartão nunca se encostam.** No vídeo em pé os cartões ficam na faixa de baixo (o topo de uma
  `lista` chega a 60% da altura). Uma legenda em `altura` 0.62 a 0.66 encosta nela ou tem uma palavra
  cortada pelo cartão (visto num pedido de 12/11, de 27 a 31 s). Com cartões embaixo, a legenda vai para
  `altura` 0.5 a 0.55, ou para o alto (`altura` 0.2) se ali não cobre o rosto. Olhe um quadro em que a
  lista está cheia e a legenda tem 3 palavras: `frame --peca <id> --bloco <id>` (o id da lista). Tem que sobrar um
  vão de uns 4% do quadro entre as duas.

## O texto

- A legenda é o que a pessoa disse, palavra por palavra (a transcrição). Um nome técnico que a
  transcrição escreveu errado ("clomifeno" como "clomifênio") vai certo na tela: tire a legenda (`projeto
  tirar <id>`) e rode `projeto cartao legenda` de novo com a troca: `--trocas '{"clomifênio":"clomifeno"}'`
  (a palavra como foi ouvida → como se escreve). Conte no `HISTORICO.md`.
- Nome de remédio, peptídeo, suplemento, exame ou marca que você não reconhece com certeza (um número com
  uma palavra comum na frente, uma sigla que soa como palavra): uma `pesquisa` com os nomes como saíram e o
  assunto, todos juntos ("<o assunto> <nome 1 como saiu> <nome 2 como saiu>"), antes de escrever. Nunca escreva na tela o nome como soou, nem em
  maiúsculas para parecer sigla: um nome errado em destaque é o primeiro erro que o cliente vê.
- A tela tira sozinha a pontuação do fim das palavras; os acentos ficam.
