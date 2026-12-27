# Quadro, movimento, voz e montagem

| Comando | Para |
| --- | --- |
| `plano foto "<o quadro, em inglês>" midias/q/1.png --visual <visual> --personagem <desenho.png>` | o quadro; até 3 desenhos |
| `… --como midias/q/1.png` | o mesmo elenco, roupa e lugar de um quadro aprovado |
| `plano viva midias/q/1.png "<o que acontece>" midias/c/1.mp4 --segundos 4` | o movimento, sem ninguém falar |
| `plano viva … --fala "<a frase>" --quem "<papel>" [--voz <id>]` | ele fala: a boca nasce com a frase e a voz é a do papel |

**O quadro**
- Em inglês: distância e altura da câmera, o que cada um FAZ, o lugar, a luz. Dentro da ação, nunca posando.
- Diga a regra do olho de cada um em TODO quadro ("the cat's eyes stay two closed upward arcs, never open"), e confira todos, também quem está ao fundo ou desfocado: é onde o olho abre.
- **Uma boca só.** A linha curva embaixo do focinho é a boca FECHADA do personagem. Sorrindo com dentes ou falando, ela some: vira a borda de cima da boca aberta. Linha por cima dos
  dentes parece bigode dentro da boca: refaça. Dentes, só uma faixa branca lisa: um por um ou com presas assusta. Na dúvida, peça sorriso de boca fechada no quadro parado, e deixe a boca abrir só na fala.
- **O que entra no quadro durante o movimento é inventado**: a manga vira de outra cor, um rosto novo aparece. Mostre no quadro parado tudo o que vai aparecer.
- Papel, tela e placa em branco: as letras saem erradas. Texto que importa vai na montagem.
- Mesmo elenco, mesma roupa: dê em `--como` o último quadro aprovado de cada personagem.
- **Uma ficha para cada um**, antes dos planos: o personagem de corpo inteiro com a roupa da época e do lugar da história, e cada objeto que volta em mais de um plano. A ficha entra em todo quadro em
  que ele aparece. Nunca dê como referência um quadro com outra versão do personagem: ela contamina.
- **Corpo inteiro que faça sentido**: quem senta, voa ou aparece atrás de algo tem tronco, braços e pernas no lugar. Confira cada um, também os do fundo.
- **O que ele sente está no rosto e no corpo**, já no quadro parado: o movimento não conserta um rosto neutro. Dormindo: cabeça caída, boca aberta, baba ou bolha no nariz. Com medo: corpo encolhido, orelhas para trás.
  Quem nunca abre o olho e o tem em arco para cima só pode ter o arco para baixo dormindo.
- **Cenário com profundidade**: algo perto, o assunto, algo longe; luz com direção; planos que mudam de tamanho, do rosto bem de perto ao lugar inteiro. Fundo liso e plano médio repetido parecem rascunho.
- Estátua, enfeite e objeto são de pedra, metal ou madeira: sem olho vivo e sem expressão.

**O movimento**
- Uma ação com começo e fim por plano, dita com o tempo ("in the first second…"). Repita a regra do olho.
- **Nenhuma cena parada**: quadro parado com zoom não substitui o movimento de um personagem. Todo plano tem algo acontecendo do começo ao fim.
- **Movimento tem causa, peso e chão**: ninguém pula nem flutua sem motivo; o que cai acelera, bate e para.
- **Todo acontecimento pede reação**: caiu, quebrou, chegou alguém, o personagem responde com o rosto e o corpo no mesmo plano ou no seguinte.
- **Estátua e objeto não se mexem**: diga em inglês que são de pedra, rígidos e imóveis. Se mesmo assim derreterem, use o quadro parado deles por baixo e só o personagem em movimento.
- **Objeto que cai, balança ou rola** sai errado do gerador (nasce outro, sobe, fica no ar). Faça o quadro sem ele e anime o objeto por cima na montagem, com aceleração, batida e poeira.
- **Nunca câmera lenta para preencher tempo**: faltou segundo, corte para outro plano.
- Emoção triste, sono e susto fazem o olho abrir ou virar: comece do quadro já com a emoção certa e use o trecho curto que ficou bom.
- Olhe o clipe quadro a quadro. Alguém duplicado, objeto que nasce, olho que abre: corte antes, ou refaça.

**A fala**
- Uma pessoa fala por plano, uma frase só. Conte 13 letras por segundo mais 0,6 s; a ferramenta recusa a que não cabe. Nunca acelere uma voz: encurte a frase ou alongue o plano.
- O mesmo papel, a mesma voz, do começo ao fim da série, sempre uma voz pronta: a de um clone é recusada. Escolha a voz pelo defeito dele, não pelo bicho.
- `transcrever` em cada clipe falado: a palavra errada pede outra frase, mais simples, não outra tentativa igual.
- O clipe falado traz só a voz: o som do lugar, os passos e o baque vêm do `banco`, no quadro em que acontecem.

**A montagem**
- Planos de 2 a 4 s. Corte logo depois da fala, antes da boca parar de vez; a reação de quem ouve ganha o próprio plano.
- O silêncio de meio segundo antes da virada vale mais que música. Ela baixa nas falas e para na virada.
- A frase do narrador é um trecho de som (`voz "<frase>" --trecho`), com o plano dela por cima no quadro inteiro (`projeto sobre por`).
- Narração e fala nunca se encostam: confira transcrevendo o vídeo MONTADO, não cada arquivo.
- Legenda como em todo vídeo, sem tapar a boca de quem fala nem o que a frase está contando (o objeto que cai, a mão, a porta). Tapou: mude a legenda de lugar ou reenquadre.
- **Um narrador só, com uma voz só**, do começo ao fim. Pausa sobrando se corta; voz não se acelera.
- **Antes de entregar, percorra o vídeo segundo a segundo**: algum trecho parou, travou ou repetiu quadro? Ele volta para o movimento.
