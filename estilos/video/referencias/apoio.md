# A imagem de apoio

Abra quando for pôr imagens de apoio. É o que um editor faz com o b-roll: o plano que cobre a pessoa por uns
segundos enquanto a voz continua. **O pedido manda**: "sem imagem de banco", "só as minhas fotos", "use os
vídeos que mandei", "mais imagens" valem mais que tudo aqui.

## O que ela faz

- **Mostra a coisa dita, literal.** A pessoa diz "exame de sangue": tubos de sangue numa bancada. Diz
  "cansaço": alguém dormindo, ou bocejando na mesa. Diz "obesidade": uma barriga, uma balança. Quem
  assiste vê o que ouve, no segundo em que ouve.
- **Dá um respiro** num trecho longo de explicação, e esconde um corte que salta.
- **Nunca é genérica.** Um médico sorrindo para a câmera, um laboratório qualquer, uma pessoa feliz no
  parque, para qualquer frase: isso é enfeite. Se a frase não tem nada que se veja, ela não ganha apoio.

- **O banco devolveu outra coisa, não use.** Pedras no mar para "retenção", uma mão no peito para "apalpa a
  perna", um lago para "as pernas não condizem com o corpo": quem assiste vê que não é aquilo. Busque com
  outra palavra (a coisa, não o assunto), gere o vídeo da cena (`imagem video "<a cena>" --saida
  midias/<nome>.mp4`: 4 s feitos para aquela frase, `AGENTS.md`), ou deixe a pessoa.
- **A frase explica uma ação por dentro** (a agulha entra, o líquido desce, a peça encaixa): um vídeo de uma cena só
  não conta isso. Veja `referencias/por-dentro-filmado.md`.
- **Na tela dividida** (`referencias/enquadramento.md`, forma 6) cada apoio enche a parte livre do quadro
  (`--largura 100`), um depois do outro, sem buraco: a parte de cima nunca fica vazia enquanto a gravação
  está embaixo. De 2 a 4 s cada, um por frase ou termo: num reel de 1:30, de 20 a 30 imagens.
  **Ali o "não é genérica" continua valendo, e a saída nunca é preencher.** A frase que dá um dado (um número,
  valores comparados, um estudo, uma decisão) ganha um cartão na parte livre, com um apoio por baixo
  (`referencias/enquadramento.md`, forma 6). Para cada outra frase, nesta ordem:
  (1) a imagem do banco que mostra a coisa dita; (2) o banco não tem: o vídeo gerado da cena (`imagem video`),
  descrita com a coisa, o lugar e o gesto ("pernas de mulher inchadas, de perto, a mão apertando a
  panturrilha"); (3) a frase não tem o que se veja (uma opinião, um "eu", o chamado): tela cheia nela
  (`quadro=null`). Um desenho, um boneco, uma gota, uma folha em branco, uma consulta qualquer em cima de
  "lipedema" ou "está doendo" é pior que a pessoa sozinha (reel do nutricionista, 11-22: o dono apontou as três).
- **A folha confere cada apoio com a frase** (`frame --peca <id> --folha`): a revisão vê cada imagem ao lado
  do que é dito enquanto ela aparece e nomeia, pelo id, as que atrapalham e as genéricas. Troque as que ela
  nomear, na ordem acima; até 8 vídeos gerados por pedido, então gaste-os nas que atrapalham primeiro.
- **O banco não traz desenho** (cartum, animação, vetor, ícone saem da busca sozinhos): se a ideia pede um
  desenho, é `imagem video` ou uma tela, não o banco.

## Onde ela entra, onde não

- Na palavra que ela mostra (`--em 'fala:"exame"'`), de 2 a 6 s, nunca no meio de uma palavra.
- **Um vídeo do cliente ou da Galeria com cenas** (`entrada/ANEXOS.md`, "As cenas dos vídeos", ou o que o
  `galeria pegar` escreve): escolha a cena que mostra a coisa dita e corte dentro dela, entre o começo e o fim
  dela. Um corte que passa da troca de cena mostra meio segundo de outra coisa.
- Quando a pessoa cita algo que se vê: um objeto, um lugar, um exame, um alimento, um gesto, um sintoma.
- **Nunca** numa frase de emoção da pessoa, num "eu", num "no meu consultório", numa história dela: ali o
  rosto é o assunto.
- **Nunca** a própria pessoa falando outra coisa (de outra parte ou de outra tomada): a boca não bate.
- **Nunca** rosto de banco olhando para a câmera numa frase em primeira pessoa (parece que aquela pessoa é
  quem fala ou quem recomenda), pessoa famosa, logo ou marca de outra empresa, nota de dólar para "dinheiro".
- Uma tela aberta continua por cima do apoio. A tela `titulo` dá a palavra grande ao que ele mostra: ela
  entra na palavra que nomeia o assunto (o apoio chega uns 0,2 s antes, no respiro: nunca os dois no mesmo
  quadro, `referencias/transicoes.md`, "Os três tempos") e termina pelo menos 0,4 s antes dele sair, ou some
  por cima da testa (o `projeto conferir` recusa).
- **Dois apoios seguidos nunca da mesma pessoa, do mesmo lugar ou da mesma série do banco** (o mesmo autor no
  `.licenca.json`): parece um pulo. Troque um, ou mude o tamanho do plano (aberto → fechado).

## As formas

1. **Um plano, de 3 a 5 s, na palavra.** O normal. O vídeo que o Cliente A publicou (11-09) fez assim
   umas 15 vezes em 10 min 40 s, de 4 a 8 s cada, um a cada 30 a 50 s.
2. **Dois ou três planos seguidos** quando a frase cita várias coisas ("no café, no almoço, no jantar"):
   um plano para cada, cada um na sua palavra. O publicado abriu assim: comprimidos, duas pessoas na cama, um
   microscópio, uns 20 s seguidos na abertura enquanto ele apresentava o assunto.
3. **A tela sozinha** (`referencias/enquadramento.md`, forma 5): um apoio calmo por baixo de uma lista
   longa ou de um número, a pessoa volta quando o assunto volta.
4. **Uma foto ou um vídeo do cliente** (a Galeria, os anexos): a clínica dele, o produto dele, a equipe.
   Vem antes do banco: é dele e é verdade. `galeria buscar <palavras>`, `galeria pegar <id>`.
5. **Nenhum.** Uma conversa, um depoimento, um vídeo curto em que a pessoa é o assunto.

**Uma foto se mexe.** Parada por 4 s ela parece congelada (os juízes, 11-09, numa balança). Uma foto
que enche o quadro se aproxima devagar sozinha; um vídeo fica como está: ele já se mexe. Ainda assim,
prefira vídeo, e uma foto por 2 a 4 s.

**Um vídeo do cliente dentro de uma tela** (`videos`, `canal`, `comparar`, `celular`) toca sem som, do começo, e
volta ao começo quando acaba: não precisa cortar antes. Um vídeo dele por cima, no meio do quadro, quando é o
assunto da frase: `projeto mudar <por cima> escurece=true` desfoca e escurece a gravação embaixo, como num cartão.
Nunca num apoio de passagem: esse por cima desenha mais devagar.

## Achar no banco

- `banco buscar "<o que aparece no quadro, em inglês>"`: 1 a 3 palavras concretas, a coisa e a ação
  ("man sleeping bed", "blood test tubes", "salad meal prep"), nunca a ideia ("fatigue", "health",
  "success"). Folha errada: troque as palavras, não aceite a imagem.
- **Vários assuntos numa busca só**, separados por `|` (até 4): `banco buscar "man sleeping bed | blood
  test tubes | salad meal prep"` devolve UMA lista (cada linha diz o assunto) e UMA folha. Liste as
  imagens do vídeo inteiro e busque de 3 a 4 por vez: 2 ou 3 buscas e 2 ou 3 folhas num vídeo de 1
  minuto, não uma busca e uma folha por imagem.
- **O acervo vem primeiro** na lista (`do acervo`, `DO ACERVO` na folha): o que outros pedidos já trouxeram
  ou geraram, guardado por nós, que vem na hora, sem baixar e sem gerar. Quando mostra a coisa dita, prefira.
- **Abra a folha** (`quadros/banco-…jpg`): o que o banco diz e o que aparece nem sempre batem.
  `banco pegar <n>` (os escolhidos de uma vez: `banco pegar 1 3 6 12` traz todos juntos, mais rápido
  que um por um), e **abra os quadros do arquivo** (`<id>-quadros.jpg`) para achar o trecho, só no
  vídeo cujo trecho você vai escolher (uma foto já foi vista na folha).
- Prefira um plano que se mexe (uma mão que pega, uma câmera que anda) a um plano parado, e um sem
  crédito na tela (`--com-credito` só quando não há outro).
- `--orientacao vertical` quando o formato principal é o Reels.
- A licença de cada arquivo vem ao lado dele (`.licenca.json`): quando ela pede crédito, o crédito vai na tela (`--credito`).

## Cortar e pôr no projeto

- `apoio entrada/banco/<id>.mp4 <nome> --de 2 --ate 8 --x 0.4
  --formato <o do vídeo>`: corte cerca de 1,5× o tempo que ele fica na tela; `--x` (0 = borda esquerda, 1 =
  direita) põe o assunto no meio do quadro em pé; `--zoom 1.2` aperta. "AMPLIADO … vai sair mole": troque
  de arquivo. Ele grava `midia/<nome>.mp4` e imprime as duas linhas para rodar.
- No projeto: `projeto midia por …` e `projeto sobre por --midia <nome> --em 'fala:"exame"' --ate
  'fala:"exame"+4'` (com `--credito "…"` quando a licença pede), e como ele entra e sai (`--entra`,
  `--sai`: `referencias/transicoes.md`). Ele enche o quadro sozinho.
- `frame --peca <id> --bloco <id>` de cada apoio: o assunto está no quadro, não está mole, não tem marca.
- No `HISTORICO.md`, o id e o banco de cada arquivo. Na resposta ao cliente, nunca o banco nem a ferramenta.
