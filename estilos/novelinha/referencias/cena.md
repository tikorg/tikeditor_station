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

**O movimento**
- Uma ação com começo e fim por plano, dita com o tempo ("in the first second…"). Repita a regra do olho.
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
- Legenda como em todo vídeo, sem tapar a boca de quem fala.
