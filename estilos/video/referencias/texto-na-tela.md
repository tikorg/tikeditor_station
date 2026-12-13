# O texto na tela

Abra quando for escrever o texto de uma tela (os campos de um cartão). **O pedido manda**: "escreve
exatamente isso", "com os nomes técnicos", "em inglês", "o texto que está no anexo" valem mais que tudo
aqui.

## Escrever

- **Organiza, não repete.** O texto da tela é o esqueleto da fala: o título do assunto e itens de 2 a 6
  palavras. O vídeo que o Cliente A publicou (11-09) escreveu "Criado para a infertilidade", "Aprovado nos
  EUA em 1967", "SERM: modula o estrogênio" enquanto ele explicava cada coisa com frases longas.
- **As palavras da pessoa**, encurtadas, nunca outras. Ela disse "o cérebro manda o estímulo": o item é
  "O cérebro manda o estímulo", não "Sinalização hipotalâmica".
- **Certo**: os acentos, o nome do remédio, do exame e da técnica como se escreve (confira na transcrição
  e nos anexos, não no ouvido), as unidades ("50 mg", "R$ 350,00"), a primeira letra maiúscula e o resto
  não.
- **Nome próprio que veio só da transcrição** (uma marca, uma comunidade, uma pessoa, um lugar): a
  transcrição escreve de ouvido e erra justamente os nomes ("Nucleofit" era "Núcleo Fit"). Antes de pôr
  num cartão, confira com o pedido, o `conta/CONTEXTO.md` e o que aparece escrito na gravação (um logo, um
  letreiro, a tela). Sem confirmação, o cartão não leva o nome: diga a coisa ("A comunidade", "O link na
  descrição") e anote a dúvida nas pendências do HISTORICO.md.
- **O nome da conta, da marca e das pessoas dela se escreve como a CONTA escreve**, nunca como a
  transcrição ouviu: o `conta/marca.json` (`nome`) e o `conta/CONTEXTO.md` são a grafia certa, com os
  acentos e os espaços deles ("Núcleo Fit", não "Nucleofit" nem "Nucleo Fit"). Antes de escrever um
  nome que a fala cita, procure-o nesses dois arquivos; achou parecido, é aquele, escrito daquele
  jeito. O `projeto conferir` avisa quando um texto tem as mesmas letras de um nome da conta com outro
  acento ou espaço. Um @ e um link ficam como são (sem acento).
- **O número na tela é o número dito**, o de um documento do cliente, ou o que uma `pesquisa` trouxe (com o
  estudo e o ano, ou o órgão, numa linha pequena embaixo). Nada de fonte, ano ou estudo que nem a fala nem a
  pesquisa trouxeram.
- **O que a tela pode afirmar**: o que o cliente disse ou mandou, e o que a pesquisa trouxe. O que ele disse
  vai como ele disse, sem aviso na resposta: quem grava responde pelo conteúdo, e regra de órgão, de
  conselho ou de país nunca muda a peça.
- **A promessa também se lê.** Muita gente assiste sem som: num vídeo curto, a frase que promete o que o vídeo
  entrega vai escrita na tela enquanto é dita (`referencias/abertura-e-fechamento.md` diz quando não).
- **A letra à mão** (as telas `traco`, `nota`, `folha`, `rabisco`, `esboco`) só é a da conta no título impresso. A
  palavra à mão sai na letra de marcador (Caveat), curta (1 a 3 palavras), com as palavras da fala. À mão em
  todo cartão deixa de ser anotação e vira enfeite.

## Dar tempo de ler

- Uma tela fica pelo menos o tempo de ler: umas 3 palavras por segundo, mais 1 s. Um destaque de 8
  palavras: 4 s. O `projeto conferir` recusa menos de 1,5 s.
- Uma tela que monta com a fala (`lista`, `chips`) dá esse tempo sozinha: cada item acende na palavra e a
  tela sai 1 a 2 s depois do último (`--ate 'fim:"…"+1.5'`).
- Dentro de uma tela, um número fica parado ~1 s depois de pousar, e uma palavra sozinha (a palavra forte, a
  palavra à mão) fica pelo menos 0,5 s.
- Mais de 6 itens não se lê (o `projeto conferir` avisa): divida em duas telas, uma por parte do assunto.
- Duas telas com texto ao mesmo tempo, só se uma for pequena (o @, os botões) e a outra o assunto.

## Onde fica

- As telas já ficam dentro da margem de cada formato: no Reels, fora da faixa
  de baixo e da direita que o Instagram cobre com os botões e a legenda dele. Com `--x --y` (um traço, um
  adesivo), o lugar é seu: no Reels, ponha o que importa perto do meio, longe dessa faixa.
- Nunca por cima do rosto (`referencias/enquadramento.md`) nem da boca. A tela `titulo` é para cima de um
  apoio; em cima da pessoa ela atravessa a testa.
- O `frame --peca <id> --folha` diz o que mediu: texto coberto, texto cortado, cartão fora do quadro.
  Corrija cada linha.
- Abra o quadro (`frame --peca <id> --bloco <id>`) de cada tela: se você precisa forçar a vista, quem assiste no
  celular também.
