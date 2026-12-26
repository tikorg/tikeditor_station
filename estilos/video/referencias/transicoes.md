# Passar de uma coisa para outra

Abra quando for decidir como um apoio entra e sai, como uma seção ou um capítulo muda, como o vídeo começa e
acaba. **O pedido manda**: "sem efeitos", "transições suaves", "igual ao vídeo que mandei" valem mais que tudo
aqui. Se ele mandou seguir um vídeo, olhe como ali se passa de um plano para o outro (`ffmpeg -ss <s> -i
<referência> -vf fps=30,tile=6x2 -frames:v 1 out/passagem.jpg` em volta de uma troca) e faça igual.

## Corte seco dentro da ideia, passagem na troca

- **Dentro de uma ideia, corte seco.** Ninguém nota um corte bem posto. Todo mundo nota um efeito sem motivo.
- **Quando a ideia ou a seção muda, uma passagem.** Um vídeo inteiro só de corte seco fica chapado: imagem,
  cartão e voz trocam juntos e nada marca que o assunto virou (dono, 2026-11-18, de um Reels assim: "não tem
  efeito nenhum"). A troca de seção é onde a passagem diz algo: o swipe dá energia, o filme queimando dá
  estilo, a luz dá calor, o dissolver mostra o tempo passando. Um Reels de 30 a 60 s tem de 2 a 4.
- **Onde cortar:**
  - **Na frase.** A imagem muda quando a ideia muda, nunca no meio de uma palavra.
  - **No respiro.** Numa fala, é a pausa depois da frase.
  - **No movimento.** No meio de um gesto (uma mão que pega, uma porta que abre): o movimento atravessa o corte e
    o olho não vê a emenda.
- **Quando um efeito é pior que o corte:**
  - num assunto sério (diagnóstico, risco, doença);
  - dentro de uma mesma ideia;
  - em cima de uma palavra forte;
  - quando atrasa a voz;
  - quando as duas imagens já se ligam (o mesmo movimento, a mesma direção).

## A troca de seção: o respiro e os três tempos

Um vídeo de "3 riscos" tem três seções. A troca entre elas é onde o vídeo respira.

- **O respiro.** Cada frase da `voz` já termina com uma pausa curta (0,2 s). A última frase de uma seção leva
  uma maior: `voz "<frase>" --trecho --pausa 0.7` num Reels, `--pausa 1` no YouTube. Numa gravação, não deixe o
  `cortar` encurtar a pausa da troca de seção para menos de 0,6 s.
- **Os três tempos, nunca no mesmo quadro.** A imagem, a voz e o cartão têm cada um a sua hora:
  1. A imagem velha fica um pouco depois da última palavra. A ideia assenta.
  2. A imagem nova entra no respiro, uns 0,15 a 0,25 s (4 a 8 quadros) antes da 1ª palavra:
     `--em 'fala:"O segundo"-0.2'`.
  3. O cartão novo entra na 1ª palavra ou, melhor, na palavra-chave da seção (`--em 'fala:"cola"'`). O
     cartão velho sai antes da imagem velha (`--ate` uns 0,15 s antes). Só o cartão: a imagem nunca.
- **A imagem cobre o respiro inteiro.** A velha vai até a nova, sem buraco: o `--ate` da velha é o mesmo
  segundo do `--em` da nova (`--ate 'fala:"O segundo"-0.2'` na velha e `--em 'fala:"O segundo"-0.2'` na
  nova). Um vão de 0,15 s entre duas imagens é o fundo ou a pessoa parada piscando no meio da troca (o
  `projeto conferir` diz ERRO e dá o comando).

**Exemplo (Reels de riscos, do risco 1 ao risco 2):**

1. 12,40 s: acaba "…pela raiz." (a última palavra do risco 1, dita com `--pausa 0.7`).
2. 12,40 → 12,87 s: a imagem do risco 1 continua.
3. 12,87 s: **corte seco** para a imagem do risco 2 (outra pessoa, outro lugar).
4. 13,10 s: a voz diz "O segundo risco…" (a imagem chegou 0,23 s antes).
5. Na palavra "cola": o cartão "Segundo risco · Cola e queratina" entra.

## Dois apoios seguidos

- **Nunca a mesma pessoa, o mesmo lugar ou a mesma série do banco em dois apoios seguidos.** Duas tomadas
  quase iguais do mesmo assunto parecem um pulo (jump cut), não uma escolha. Mesmo autor no banco (o
  `.licenca.json`), a mesma moça, a mesma blusa, a mesma cozinha: troque um deles.
- Mesmo assunto, então outro tamanho de plano: aberto → fechado.
- O jump cut só funciona para encurtar quem fala para a câmera (os pedaços bons de uma tomada, colados), e fica
  de propósito com `projeto zoom alternar` ou coberto por um apoio.

## As passagens, e como fazer aqui

Cada uma é `--entra <passagem>` ou `--sai <passagem>` num `projeto sobre por` (ou num cartão). 30 quadros = 1 s.

| passagem | o que diz | combina com | dura | som | quanto |
| --- | --- | --- | --- | --- | --- |
| `corte` | nada: só a troca | tudo, sempre | 0 | nenhum | o padrão |
| `esmaecer` | calma, lembrança | depoimento, assunto delicado | 0,4 s | nenhum | à vontade num vídeo calmo |
| `dissolver` | uma coisa vira a outra, o tempo passou | antes e depois, tratamento ao longo do tempo, assunto sério | 0,4 s | nenhum | só entre duas imagens que enchem o quadro |
| `empurrar` | a próxima coisa | YouTube longo, em todos os apoios | 0,2 s | sopro baixo (vem sozinho) | um jeito só no vídeo |
| `viagem` / `descida` (o *swipe*) | energia, "e agora isto" | Reels animado, troca de seção | 0,35 s | sopro (vem sozinho) | no máximo 1 a cada 10–15 s |
| `soco` | ênfase, "olha isto" | a palavra forte, a virada | 0,3 s | sopro no corte | poucas no vídeo |
| `clarao` | virada, revelação, a boa notícia | a virada, um antes→depois | 0,33 s | sopro no corte | 1 ou 2 no vídeo |
| `preto` | fim de capítulo, o tempo passou | YouTube longo, assunto sério, o fim do vídeo | 0,47 s | nenhum | só nas trocas de capítulo |
| `queimado` (filme queimando) | analógico, memória, estilo | Reels de estilo de vida, academia, história pessoal | 0,5 s | sopro no corte | no máximo 1 a cada 15–20 s |
| `luz` (luz vazando) | calor, esperança | depoimento, resultado, a boa notícia | 0,8 s | nenhum | idem |
| `estouro` (estouro de luz) | um capítulo novo começa | a troca de capítulo de um vídeo falado, a virada da fala | 0,43 s | nenhum | nas trocas de capítulo, o mesmo em todas |
| `holofote` (luz do alto) | entra na coisa que vai mostrar | a fala anuncia o que vem e a próxima imagem é uma tela cheia; antes, um empurrão no rosto (abaixo) | 0,43 s | nenhum | um por ideia |
| `lampejo` | desfaz, volta, pula | sair de um estado (um preto e branco, um zoom num vídeo por cima), esconder a troca de uma tela para outra | 0,37 s | sopro antes do corte (vem sozinho) | poucas; nunca na troca de capítulo |
| `tunel` (a entrada esticada) | começou, energia, "presta atenção" | a abertura de um vídeo falado com energia (um YouTube que explica, um Reels animado): só no corte da gravação, `projeto mudar <1º trecho> entra=tunel`; a pessoa vem de longe, esticada, sobre riscos, e assenta | 0,5 s | um impacto que sobe e bate (vem sozinho) | uma no vídeo, a abertura; nunca num depoimento ou vídeo calmo |
| `varredura` (a linha de luz) | a mesma pessoa, agora outra: a roupa, os óculos ou o lugar mudam na frente de quem assiste | "se eu fosse…", um antes e depois da própria pessoa (`explicacao-ao-vivo.md`); só no corte da gravação, entre dois trechos na mesma caixa e com o rosto no mesmo lugar: `projeto mudar <trecho de depois> entra=varredura` | 0,53 s | sopro (vem sozinho) | de 1 a 3 no vídeo |
| `particulas` (vira partículas) | a ideia fechou, a próxima vem | uma ideia que se resume e sai de cena; só num cartão ou num "por cima", nunca no corte da gravação | sai no último 1 s do bloco, entra nos primeiros 0,6 s | nenhum | um por ideia |
| `vira` (vira a cena) | a coisa dita ganha a cena | a fala cita uma coisa que está na tela (um ícone, um chip, um título) e a cena seguinte é sobre ela: o bloco novo nasce da caixa dela e cresce até o lugar dele. Só entrada, num cartão ou num "por cima" | 0,5 s | nenhum | um por ideia |
| `forma` com `--entra-de` (a íris) | entrar numa coisa da tela | troca de seção que parte de um objeto da tela: o círculo nasce dele, cobre o quadro e abre na cena nova. No corte da gravação, no cartão e no "por cima" | cobre em 5 quadros, abre em 6 | sopro antes do corte (vem sozinho) | um por ideia |
| `quadradinhos` | monta ou desmonta, digital, carregando | um sistema, um dado, uma tela que se monta; na saída, algo que se apaga. Entrada e saída, num cartão ou num "por cima" | entra 1,2 s, sai 0,4 s | dois cliques na entrada (vêm sozinhos) | um por ideia |
| `amassar` | descartado, ficou para trás | a fala deixa uma ideia para trás (o caderno de papel que a clínica largou, o caminho errado): o bloco amassa numa bolinha e some, depois do `ate`. Só saída | 1 s | nenhum | um por ideia |

- **`dissolver`** é entre duas imagens que enchem o quadro: a segunda com `--entra dissolver` no segundo exato em
  que a primeira acaba (`--sai corte`). A segunda aparece por cima da primeira, sem a pessoa entre as duas. Sobre
  a pessoa (sem imagem antes), ele é um `esmaecer`; num cartão com `--escurece`, o desfoque embaixo cresce junto
  com ele (curto: `projeto mudar <cartão> entraDur=0.2`).
- **`preto`, `queimado`, `luz` e `clarao`** cobrem um corte seco: o bloco entra (ou sai) no corte e o véu, por
  cima de tudo, esconde a emenda. O mais forte do véu cai no quadro do corte. Ponha esse corte no respiro, nunca
  sob uma palavra (o `preto` cobre 0,47 s: o respiro da seção precisa caber nele).
- **`estouro`, `holofote` e `lampejo`** também cobrem um corte seco, e **desfocam o quadro inteiro**: a imagem de
  antes perde o foco uns 4 a 8 quadros antes do corte, a de depois entra desfocada e fica nítida, e a luz é das
  cores da marca. Valem no corte da gravação (`entra`/`sai` do trecho), no cartão e no "por cima". O desfoque
  começa antes do corte: ponha o corte no respiro.
- **O `holofote` vem depois de um empurrão no rosto**: a câmera entra, a imagem desfoca, a luz cobre e a tela
  cheia aparece. O `projeto zoom alternar --jeito animado` (`SKILL.md`, "Muitos cortes") já empurra antes de
  cada tela cheia. Sem ele: `projeto zoom por --em <uns 0,9 s antes do corte> --ate <o corte> --pessoa meio
  --escala 1.2 --chegada 0.9 --volta 0`.
- **As `particulas` acontecem dentro do bloco**: ele some inteiro no `ate`, como num corte. Dê ao bloco pelo
  menos 1 s a mais do que ele precisa ficar inteiro.
- **A luz apaga, sem corte** (`luzApagaEm` num cartão ou num "por cima"): nesse segundo, contado do começo do
  bloco, em 0,6 s o chão claro, o papel e o texto fino vão ao escuro da marca; o que tem cor (o ícone, o botão)
  fica aceso até o bloco acabar. O texto escuro some junto: use quando o recado já foi lido, ou num bloco em que
  ele está no que tem cor. Marca uma fase nova sem cortar (a explicação que vira a prática). `projeto mudar c2
  luzApagaEm=1.2`: o segundo da palavra menos o `em` do bloco.
- **De onde nasce** o `vira` e a íris (`--entra-de` no `projeto cartao por` e no `projeto sobre por`, ou
  `projeto mudar <id> entraDe=…`): `c1` (um cartão ou um "por cima" inteiro), `c1:titulo` (uma peça dele: as
  "Peças" de cada tela no catálogo) ou `30,60` (um ponto do quadro, em %: o rosto, um objeto da gravação).
  - Corte na palavra que cita a coisa: o bloco novo nasce dela no instante em que ela é dita.
  - A origem tem que estar no quadro antes do corte. Se não estiver, o bloco nasce do meio e o `projeto
    conferir` avisa.
  - No `vira`, a origem some no corte: acabe-a no `em` do bloco novo (o `ate` dela = o `em` dele).
  - Na íris, a peça de origem fica desenhada parada por cima até o corte. A cor do círculo: `--entra-cor
    marca2` (ou uma cor); sem ela, a da marca.
- **As saídas `quadradinhos` e `amassar` acontecem depois do `ate`**: o bloco para no último quadro e se desfaz
  (0,4 s) ou amassa (1 s) por cima do que vem. Ponha o `ate` na palavra em que a ideia acaba. Perto do fim do
  vídeo, a saída entra no bloco, para terminar antes do fim.
- **Nunca**: giro, glitch, cortina, cubo, página virando, estrela. É "transição de PowerPoint". A íris só
  nascendo de uma coisa da tela (`forma` com `--entra-de`), nunca do meio por enfeite. Se o
  pedido ou a referência pedir uma que não está na tabela, diga na resposta o que fez no lugar.

## As regras

- **Um efeito quer dizer alguma coisa.** Mudou a seção, passou o tempo, virou o assunto. Sem isso, corte.
- **Poucos jeitos.** Uma ou duas passagens com efeito no vídeo, repetidas nas trocas de seção (o swipe nas
  trocas e o `clarao` na virada, por exemplo). Um tipo diferente a cada corte é o erro clássico. Dentro da
  seção, corte seco.
- **Curta.** Num vídeo falado, nenhuma passagem passa de 0,6 s, a não ser o `preto` do fim, a `luz` e as que
  acontecem no próprio bloco (`quadradinhos`, `amassar`, `particulas`).
- **No máximo 3 ou 4 passagens com efeito em 60 s.** Num vídeo longo, só nas trocas de capítulo.
- **Pelo tom:** assunto sério (risco, doença) pede corte, `dissolver` ou `preto`. Explicação neutra pede corte
  ou `viagem`. Estilo de vida e energia pedem `queimado`, `luz` ou `viagem`. Um vídeo falado com capítulos
  pode ter o `estouro` em toda troca de capítulo; nos pulos dentro dele, o corte seco de sempre.
- **O som da passagem** tem o pico no quadro do corte e fica debaixo da voz. Num vídeo calmo, corte, esmaecer,
  dissolver, preto e luz não têm som. Num vídeo falado, corte na frase, não na batida da música; o corte na
  batida é de um trecho sem fala por cima, levado pela música (a abertura de um vlog, uma rajada).
- **Num corte da gravação** (`entra`/`sai` do trecho), o som da passagem é um efeito na faixa Som, com o
  `grupo` do corte (`entra:<trecho>` ou `sai:<trecho>`): a resposta do `projeto` diz qual entrou. Ele segue o
  corte quando os trechos mudam. Para outro som, menos volume ou nenhum: `projeto mudar <efeito> nome=… volume=…`
  ou tire o efeito; a passagem fica.

## Receitas

**Reels de saúde, 30 a 60 s, narração sobre imagens do banco:**

1. Cada seção = uma ou duas imagens de assuntos diferentes, com corte seco na palavra.
2. Troca de seção: `--pausa 0.7` na última frase e os três tempos acima. A passagem, pelo tom: `dissolver` ou
   `preto` num assunto sério, `viagem` (o swipe) numa explicação com energia, `queimado` ou `luz` em estilo de
   vida. A mesma em todas as trocas de seção; a virada ou a boa notícia pode ganhar um `clarao`.
3. Dois apoios seguidos: outra pessoa, outro lugar, outro autor no banco.
4. Música baixa, corte na frase.

**YouTube longo, a pessoa falando:**

1. Os cortes dos erros e das pausas são jump cuts: esconda com `projeto zoom alternar` ou com um apoio.
2. Apoios com `empurrar` em todos (o vídeo que o Cliente A publicou, 11-09).
3. Troca de capítulo: a tela `pergunta`, um respiro de 0,8 a 1,2 s (`--pausa 1` na voz, ou a pausa da
   gravação). Um `preto` só se o capítulo fecha um assunto pesado; o `estouro`, se o vídeo quer as trocas
   marcadas (o mesmo em todas).

## Olhe

`frame --peca <id> --bloco <id> --tira` de um apoio mostra a passagem no meio. Uma tela aberta continua por cima
do apoio: se ela atrapalha a passagem, feche a tela antes (o `--ate` dela um pouco antes do `--em` do apoio).
