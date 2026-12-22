# GIF

## Quando usar

Ajuda quando o pedido quer uma animação curta que repete sem parar (2 a 4 s), sem som e sem fala, do
mascote da conta ou de um personagem que o cliente mandou: respirando, piscando, acenando, pulando,
comemorando. Inclusive como figurinha do WhatsApp.

## Como um profissional faz

- **Sem personagem no pedido** (uma frase, um selo, um número, um aviso): o GIF é um laço. Abra
  `referencias/laco.md` antes de tudo; o resto desta lista é do personagem. Nunca invente um mascote para
  uma frase.
- **O personagem já existe**: o que o cliente mandou, o mascote da conta, o que foi feito neste pedido ou
  num pedido anterior (a Galeria traz a base e as poses dele: `referencias/personagem.md`). Nunca invente
  outro para uma conta que já tem um, e nunca peça ao cliente o mascote que a conta já tem.
- **O gesto é o que o pedido diz, nada a mais.** Um gesto por volta.
- **O corpo se mexe com o gesto.** Numa troca para uma pose inteira (agachado, no alto, uma pose de
  dança), um movimento leva até ela e outro assenta depois; no repouso, o personagem respira. Só trocar
  de desenho parece uma sequência de fotos. Movimento só sai por causa do tamanho quando `frame
  --figurinha` disser que não cabe (`GOSTO.md`, "Caber na figurinha"). O `projeto conferir` avisa quando
  o corpo fica parado; o pedido manda (um "parado, só piscando" fica parado).
- **Um gesto do corpo inteiro** (acenar, comemorar, pular, dançar) **é feito por vídeo**: o cartão com a
  base e `imagem gesto <gesto> --peca <id> --cartao <id> --personagem "<em inglês: como ele é>"`. A estação
  anima o desenho, confere e põe as poses no cartão (`referencias/gesto_em_video.md`). Piscar, um detalhe, ou
  quando ele disser que não saiu: as poses, abaixo.
- **Cada posição que a base não tem é uma pose** (o olho fechado, a pata para fora): faça só as que o
  gesto pede (`referencias/poses.md`: gerar, depois UM comando que alinha, mede e cola: `alinhar <base>
  <gerada> <alinhada> --muda auto --gesto --colar midias/poses/<nome>.png`).
- **As poses de um gesto são feitas SOBRE a base** (`imagem gerar --ref <a base>`, depois `alinhar` e
  `colar`): o mesmo tamanho de arquivo, o corpo no mesmo lugar, só a parte do gesto muda. **Uma pose do
  kit do mascote não serve de pose de um gesto que vai e volta** (acenar, piscar): cada pose do kit é um
  desenho separado, cortado rente e de outro tamanho (a `base` 550×992, a `acenando` 713×1024), e
  trocando entre duas delas o corpo inteiro muda de tamanho a cada troca (num pedido de 12/11 a capivara
  encolhia 5% a cada aceno). Do kit, use UMA pose como base (a calma, de braços para baixo: `base`) e gere
  as posições do gesto a partir dela. Uma pose do kit só entra inteira quando o personagem TROCA de pose e
  fica nela (comemorando no fim), com `olhos` medido nas duas (`referencias/poses.md`, "Uma pose inteira
  nova").
- **A volta fecha**: termina na pose e no lugar em que começa.
- **Nunca para uma pessoa real**: uma foto recortada não tem poses.
- **Conte antes**: um `avisar` de uma frase com o que o personagem vai fazer.
- **Monte na tela enquanto trabalha**: o cliente vê o projeto ao vivo. Assim que a base existe (a que o
  cliente mandou, a da conta, ou a primeira que você gerar), antes das poses do gesto: a peça, o trecho e o
  cartão só com a base (uma troca no 0). Num laço, a peça e o cartão logo depois desse `avisar`. Cada pose
  nova entra no cartão assim que fica pronta. A coreografia vai em partes, um `projeto mudar` para cada: as
  trocas, depois os movimentos, depois os efeitos. Nunca a dança inteira num `mudar` só no fim.
- **Quanto custa**: um gesto por vídeo é um vídeo cobrado (a tentativa que sai errada não é). Com poses, um
  gesto pede de 1 a 3 poses novas. No máximo 2 refações por pose. A estação para na
  30ª imagem do pedido. Nunca gere variações para escolher.
- **Olhe a folha pelo `GOSTO.md`**, de cima para baixo, uma vez por volta de ajuste (junte as mudanças da
  volta e olhe o conjunto, não uma por uma). No máximo 5 voltas de ajuste: depois disso, o gesto mais
  simples que cumpre o pedido.
- **No `HISTORICO.md`**: o personagem, o gesto, cada pose e de onde ela veio (gerada, colada, da conta).
- **Na resposta**: o que o personagem faz e onde usar cada arquivo (a figurinha no WhatsApp, o GIF, o
  vídeo no story). Pose que ficou de fora: diga qual e por quê.

## O que serve da biblioteca

```
projeto peca nova --formato quadrado --fundo transparente --saida gif --nome "Acenando"
projeto trecho por --peca acenando --vazio 3.2
projeto midia por midias/poses/base.png
projeto cartao por --peca acenando --tela personagem --em 0 --ate 3.2 --x 50 --y 50 --entra corte --sai corte --campos '<json>'
frame --peca acenando --laco
frame --peca acenando --figurinha
```

- Os campos do cartão (`poses`, `trocas`, `movimentos`, `efeitos`) e um exemplo inteiro: catálogo, tela
  `personagem`. Todo tempo em segundos; o cartão inteiro é UMA volta.
- `referencias/gestos.md`: abra ao escrever o cartão. Cada campo, os movimentos, os efeitos e as receitas
  com os tempos (piscar, acenar, pular, quicar, trocar de pose).
- `referencias/gesto_em_video.md`: abra antes de um gesto do corpo inteiro (`imagem gesto`): o caminho, o
  que ele põe no cartão, a figurinha, quando não sai e o que custa.
- `referencias/laco.md`: abra quando o GIF não tem personagem (uma frase, um selo, um número): o cartão que dá
  a volta, a ênfase de cada um, o tamanho na figurinha.
- `referencias/entrega.md`: abra antes de responder e numa edição. O que cada linha medida quer dizer, o
  teste da figurinha, o que o cliente baixa, vários gestos, as edições.
- Troque de pose em múltiplos de 0,0667 s (o GIF mostra 1 quadro a cada 2). Um tempo que cai em quadro ímpar
  muda o ritmo: uma pata que devia ficar 160 ms em cada posição ficou 130, 200 e 140 ms.
- `caixa` (a caixa do desenho, quando a imagem tem margem em volta) serve na pose `base` e numa pose
  inteira nova (junto com `olhos`). Uma pose colada, do tamanho da base, fica sempre sobre a base, com ou
  sem `caixa`.
- O GIF mostra 15 quadros por segundo; a figurinha, 12,5 (menos quadros cabem com mais qualidade em 500.000 bytes).
- **O primeiro quadro do arquivo** é onde o WhatsApp para a figurinha e é a capa: ele mostra o gesto no auge (a
  pata no alto, o pulo no ar), não o repouso. Diga o segundo do gesto: `projeto peca mudar <peça> --primeiro 1.6`
  (ou `--primeiro` no `peca nova`). O GIF, a figurinha e o vídeo abrem ali e dão a volta inteira; a volta
  continua fechando no mesmo lugar, e a peça continua começando em repouso no segundo 0.
- **O fundo do GIF é branco, a não ser que o pedido peça uma cor.** Não ponha `--fundo-do-gif` por conta
  própria: ninguém pediu um GIF roxo. Só quando o pedido diz a cor ("com fundo azul", "no fundo da marca"),
  ou quando o personagem é branco e some no branco (aí o tom mais CLARO da marca, quase branco): `projeto
  peca nova --formato quadrado --fundo transparente --saida gif --fundo-do-gif "#eaf7f6"`. Trocar depois:
  `projeto peca mudar <peça> --fundo-do-gif "#101820"`; tirar: `projeto peca mudar <peça> --fundo-do-gif
  ""`. A figurinha continua sem fundo. Só vale numa peça com `--saida gif`.
- **A sombra no chão** (`"sombra": true`, o padrão) aparece também na figurinha transparente. Numa
  figurinha, `"sombra": false`, a não ser que o pedido peça.
- `frame --laco` mede a emenda, o que encosta na borda e o quadro vazio, e desenha a folha.
- `frame --figurinha` diz "Cabe", "picotada" ou "NÃO CABE" em 500.000 bytes. Não disse "Cabe": `GOSTO.md`,
  "Caber na figurinha".
- O cliente baixa como GIF, como figurinha ou como vídeo. Para o Stories: `projeto peca copiar <id> --formato reels`.

## Numa edição

- **Outro ritmo** (mais rápido, mais devagar, mais vezes): só as `trocas` e a duração do cartão. Nenhuma
  imagem nova. Teste a figurinha de novo.
- **Sem sombra, sem confete, outro gesto com as poses que existem**: só o cartão.
- **Um gesto que pede uma pose nova, ou uma pose estranha**: só aquela pose (`referencias/poses.md`).
- **Outro personagem**: tudo de novo a partir da base.
- Uma pose que o pedido não tocou nunca é gerada de novo.

## Exemplo

`exemplo/projeto.json`: uma tartaruga que pisca e acena numa volta de 3,2 s. `exemplo/LEIA.md` diz como foi montado.
