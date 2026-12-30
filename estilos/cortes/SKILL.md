# Cortes

## Quando usar

Ajuda quando um vídeo longo que o cliente gravou (podcast, live, aula, palestra, entrevista, de 10 minutos
a várias horas) deve virar vários vídeos curtos, cada um com um momento que se sustenta sozinho.

## Como um profissional faz

- **Sem a gravação não há cortes.** Não achou nos anexos nem na Galeria: `AGENTS.md`, "Quando falta
  material do cliente". Um link de vídeo não é a gravação: o cliente baixa o vídeo e manda o arquivo.
- **Gravação sem fala nenhuma**: diga isso ao cliente em vez de escolher às cegas.
- **"Cortes" nem sempre é isto.** "Faça cortes nas pausas", "corta onde eu repito", "tira os silêncios":
  é limpar UM vídeo (`AGENTS.md`, "Cortar uma gravação"), mesmo que a gravação seja longa.
- **Leia a fala inteira.** Uma gravação longa chega com `entrada/fala.txt`: uma linha por frase, com os
  segundos, quem fala, os sons que não são palavras ("(risos)") e uma marca a cada 5 minutos. Sem ele:
  `projeto falas --midia <id>`. Marque os momentos que funcionam SOZINHOS: abrem com uma pergunta, uma
  afirmação forte ou uma história, e fecham a ideia. Quem nunca viu o vídeo longo tem que entender.
- **Cada corte tem de 20 a 90 s**, começa numa frase inteira e termina numa frase inteira.
- **Mais de um trecho num corte** serve para duas coisas: tirar um desvio do meio, ou pôr a frase mais
  forte antes do contexto. Nunca para mudar o sentido do que a pessoa disse.
- **Dê uma nota de 0 a 10 e o motivo** a cada corte (`GOSTO.md`, "A nota"). O cliente vê os dois ao lado
  do corte: o motivo é uma frase sobre o momento, sem jargão. O melhor primeiro: o Corte 1 é o de nota
  maior, e a lista segue do melhor para o pior.
- **Quantos**: os que o pedido disser. Sem dizer, o costume é 10. Uma gravação curta rende menos: nunca
  invente um momento para fechar a conta.
- **Só os cortes.** "3 cortes verticais para Reels e TikTok" são 3 peças em pé e nada mais: Reels,
  TikTok e Shorts são a MESMA peça em pé (não uma por rede), e ninguém pediu o vídeo inteiro nem uma
  versão deitada. O vídeo longo editado só entra quando o pedido pede também ("edita o vídeo e faz 2
  cortes"). Um corte que é só o convite ou a despedida não se sustenta sozinho: escolha outro momento.
- **Costumam ser em pé.** "Pro YouTube" num pedido de cortes é Shorts; "pro Instagram" é Reels: é a mesma
  peça em pé. Quem decide é o pedido.
- **Avise no começo** (`avisar`), numa linha: do que a gravação trata e quantos cortes você vai fazer.
- Dentro do corte, tire silêncios longos e recomeços.
- **Um corte é a fala como foi dita.** Ninguém pediu cartão, imagem nem tela: num pedido de "só os
  cortes" nada entra na tela além do título do começo (e da legenda, quando o pedido pede). Um corte
  inteiro só com a pessoa está certo, e o `projeto conferir` não reclama dele.
- **O corte do gancho: decida em todo corte, ponha só onde faz sentido.** Faz sentido quando a pessoa COMEÇA fazendo ou
  falando algo que chama atenção para o que vem: uma promessa, uma revelação, uma pergunta, um gesto, uma demonstração.
  Aí ele entra sozinho, o pedido não precisa pedir. Um corte que já abre explicando ou contando fica sem.
  - **Onde**: na primeira frase que já EXPLICA, desde que comece depois dos 3 s (quase sempre entre 3 e 10 s). O gancho costuma ter
    duas frases, a que prende e a revelação: "Você lava o rosto errado. E é isso que te dá espinha. | O sabonete comum
    tira…". A primeira acabar antes dos 3 s não é motivo para pular: siga até a próxima.
  - **Como**: até ali o rosto de perto; nessa palavra o som `hook-cut` para seco e a pessoa aparece inteira. Os comandos
    estão na tabela abaixo; o porquê, em `corte-do-gancho.md`, das referências da skill `video`. Uma vez por corte, sem pôr
    música por causa dele.
  - **Nunca** num depoimento, numa história triste, num assunto delicado, nem quando o pedido quer a fala pura ("sem
    efeitos").
  - Diga na resposta onde entrou, ou por que não.

## O que serve da biblioteca

Cada corte é uma peça de vídeo do mesmo projeto, sobre a mesma gravação.

```
projeto peca nova --formato reels --nome "Corte 1 · O erro da dieta" --nota 9 --motivo "abre com uma pergunta e fecha a ideia em 40 s"
projeto trecho por --peca corte-1-o-erro-da-dieta --midia <gravação> --de 'fala:"muita gente me pergunta"' --ate 'fim:"é isso que funciona"'
```

| Para | Como |
| --- | --- |
| a gravação deitada num corte em pé | `enquadrar --peca <id>` acha a pessoa em cada plano, desenha uma folha e imprime as linhas `projeto zoom por … --na-gravacao x,y`; abra a folha ANTES de rodar as linhas ("O enquadramento, plano a plano") |
| um plano sem ninguém (um slide, uma tela) | `projeto mudar <trecho> encaixe=inteiro` (a imagem inteira sobre o próprio desfoque) |
| o título do corte, nos primeiros 3 s | tela `faixa` (`--em inicio --ate 3`), abaixo do rosto. Caiu no rosto: `projeto mudar <cartão> y=<altura em %>` |
| o corte do gancho (a regra acima); a explicação começa em "O sabonete comum" | `projeto zoom por --peca <id> --em 0 --ate 'fala:"O sabonete comum"' --pessoa meio --escala 1.25` e `projeto efeito por --peca <id> --nome hook-cut --em 'fala:"O sabonete comum"'`: a mesma palavra nos dois. O corte já tem zoom de enquadrar: só a escala muda até ali |
| legenda, SÓ se o pedido pediu | `projeto cartao legenda --em 3 --campos '{"quebra":"pausa","grupo":"inteiro","pintar":"maior","contorno":5.4,"tamanho":45,"fonte":"Montserrat","caixaAlta":true,"porVez":3,"corDestaque":"#FFE600"}'`: começa quando a faixa sai. `grupo: "inteiro"`: as 3 palavras entram juntas e ficam paradas (sem ele o texto pula a cada palavra); `contorno: 5.4`: o traço preto grosso, que se lê sobre qualquer fundo; o amarelo é o destaque de costume |
| as palavras que a legenda pinta | `"destaques":["fermento","murcho"]` nos campos; sem isso, `pintar: "maior"` pinta a mais longa de cada grupo |
| uma palavra que a transcrição ouviu errado | `--trocas '{"nucleofit":"Núcleo Fit"}'` na legenda |
| um cartão dentro do corte, SÓ em dois casos: o pedido pede elementos no corte ("com os números na tela", "com cartões"), ou o corte é a cópia de um vídeo do pedido que já tem cartões | o corte é um vídeo em pé: `--lado embaixo` e de 60% a 86% da largura do quadro. Na cópia de um vídeo que já tem cartões, o `tamanho` é o do original (`projeto ver` mostra): o MESMO, não o padrão. Sem original, no tamanho padrão (`tamanho` 100) uma frase curta sai pequena sobre o peito: `projeto mudar <cartão> tamanho=130` (120 a 140) |

Depois de montar o primeiro corte e olhar a folha dele, os outros seguem o mesmo jeito. Olhe a folha de
cada um: o rosto está no quadro em todos os planos?

## O enquadramento, plano a plano

Na folha do `enquadrar` (`quadros/enquadrar-<peça>.jpg`), cada quadro traz a janela que fica no vídeo.
Confira antes de rodar cada linha:

- **Duas pessoas no plano** (a linha diz "mais de uma pessoa: confira quem fala"): a janela fica em quem
  fala. Mude o `x` para a cabeça dele.
- **Trocou quem fala** e a fala dele dura mais que alguns segundos: mais um `projeto zoom por --em <o
  segundo da troca> --na-gravacao x,y`. Nunca a cada frase curta.
- **Cabeça cortada ou fora da janela**: mude o `x` (e o `y`).
- **Slide, tela, ou duas pessoas que precisam aparecer juntas**: `projeto mudar <trecho> encaixe=inteiro`.
- **Pessoa pequena no quadro**: um terceiro número aproxima (`--na-gravacao 42,31,1.5`).
- **Gravação pequena** (ele avisa: menos de 720 linhas): sem zoom. Cada zoom estica uma imagem que já
  está no limite. Diga na resposta que, com o arquivo original do vídeo, os cortes ficam mais nítidos.
- **A faixa do título nunca fica na frente da pessoa.** Abaixo do queixo; acima da cabeça quando não cabe
  embaixo.

## Olhar cada corte

`frame --peca <id> --segundos 1,10,30` (o segundo 1 é o da faixa):

- O título se lê? A faixa está fora do rosto?
- A cabeça está inteira no quadro, em todos os planos?
- O corte do gancho entrou, ou você sabe dizer por que não? O quadro de antes está de perto, e o de depois, inteiro?
- Uma palavra que a transcrição errou (nome, marca, termo técnico) está certa na tela?

Saiu errado: corrija só aquela peça e siga.

## Numa edição

"Troca o título do 3", "faz mais 5", "tira o 7", "troca a cor de todos": `referencias/edicao.md`. Nunca
renumere um corte que já existe.

## A resposta e o histórico

- Na resposta: quantos cortes, qual é o melhor e por quê. O que ficou de fora de propósito, se importa.
- No `HISTORICO.md`: cada corte (o número, de onde veio na gravação, o título).

## Exemplo

`exemplo/projeto.json`: dois cortes em pé de uma gravação deitada, com título, nota e motivo.
`exemplo/LEIA.md` diz como foi montado.
