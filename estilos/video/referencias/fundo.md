# Trocar o fundo da gravação

Abra só quando o pedido pede outro fundo atrás da pessoa, ou quando o vídeo que ele mandou seguir tem
outro fundo. **O pedido manda**: "fundo de estúdio", "igual ao do vídeo que mandei", "deixa a minha parede"
valem mais que tudo aqui. Sem pedido, o fundo é o da gravação.

O resultado tem que parecer gravado ali. O cliente não pode ver que foi trocado.

## O fundo novo

Uma imagem do tamanho da gravação, sem ninguém nela. Antes de fazer, abra um quadro da gravação
(`ffmpeg -v error -ss 3 -i entrada/<gravação> -frames:v 1 out/quadro.png`) e veja quatro coisas:

- **A distância.** A pessoa ocupa quanto do quadro? Num vídeo de celular ela está a um braço ou a um
  metro da câmera, e a parede fica logo atrás. O fundo novo é o pedaço de sala que caberia atrás dela
  nessa distância: uma parede, uma estante, um canto. Nunca a sala inteira vista de longe, com chão,
  teto e móveis pequenos: a pessoa vira um gigante colado numa foto.
- **A altura da câmera.** A câmera está na altura do rosto. A linha dos olhos da pessoa é a linha do
  horizonte do fundo: prateleiras e tampos de mesa perto dessa altura aparecem de lado, sem mostrar
  a parte de cima.
- **A luz.** De que lado vem a luz no rosto, e se ela é quente ou fria. O fundo tem a luz do mesmo
  lado e da mesma cor. Rosto com luz suave de frente não combina com janela estourada atrás.
- **O que está atrás da cabeça.** Nada de luminária, quadro, linha de teto ou quina saindo de trás da
  cabeça ou dos ombros. Atrás da cabeça fica parede lisa ou algo bem desfocado.

Como fazer a imagem:

- **O cliente descreveu um lugar** ("consultório claro", "escritório", "estúdio"): gere com
  `imagem gerar --arquivo out/fundo.txt --ref out/quadro.png --fundo opaco --tamanho retrato --saida
  out/fundo.png` (`paisagem` para gravação deitada). Na descrição, diga: o lugar; que é o fundo de um
  vídeo gravado com a câmera na altura do rosto, a um metro da pessoa; a parede a uns dois metros,
  levemente desfocada; a luz do mesmo lado e da mesma cor do quadro de referência; sem ninguém, sem
  texto, sem nada atrás de onde fica a cabeça.
- **O cliente mandou um vídeo ou uma foto para seguir**: abra um quadro e copie o que ela tem (as
  linhas, os painéis, a luz). As cores saem do pixel de 3 ou 4 pontos da parede, nunca do palpite.
- **Um fundo liso ou um degradê**: desenhe com Python e Pillow, nas cores da marca ou do pedido.

## Trocar

1. A prévia primeiro: `recortar entrada/<gravação> --fundo out/fundo.png --saida out/fundo.mp4 --previa`.
   Ela mostra 6 quadros em segundos.
2. Abra a prévia e confira duas coisas:
   - **A borda**: as mãos, o cabelo, os ombros, o que ele segura.
   - **Se parece gravado ali**: o tamanho da pessoa contra os móveis, a altura da câmera, a luz, e o
     que ficou atrás da cabeça. Não parece: refaça o fundo e a prévia. É a prévia que custa pouco.
3. Ficou bom: rode de novo sem `--previa`. Leva uns 15 s por segundo de vídeo (1 min de vídeo, uns 15 min). Rode em segundo plano
   (`nohup … > out/recortar.log 2>&1 &`), monte o resto do projeto enquanto isso e olhe o fim com
   `tail -2 out/recortar.log`.
4. Acabou: `projeto midia por out/fundo.mp4 --nome "com o fundo novo"` e `projeto mudar <trecho> midia=<id>`
   em cada trecho. Os quadros e o som são os mesmos: a fala, os cortes e os cartões continuam no lugar.
5. Olhe a folha de novo (`frame --peca <id> --folha`): a borda da pessoa em cada trecho.

## O que a ferramenta faz e o que não faz

- Ela acha a pessoa em qualquer sala: parede lisa, estante, janela, sala cheia.
- Só o fundo sai. O rosto, a roupa e o que a pessoa segura continuam os da gravação.
- O fundo novo entra um pouco desfocado, como fica atrás de quem está em foco.
- Um vídeo sem ninguém, ou que levaria mais de 40 minutos: ela diz e não faz nada.
- Uma gravação em 4K sai em 1440p. O relógio e o som são os mesmos.
- A borda não ficou boa em algum trecho (um objeto que sumiu, um pedaço da sala que ficou): o fundo
  fica o original. Diga na resposta, numa frase, que o fundo ficou o da gravação e por quê. Nunca
  diga que trocou.
