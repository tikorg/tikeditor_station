# O corte do gancho: o suspense que para quando a pessoa aparece inteira

Abra quando a pessoa começa fazendo ou falando algo que chama atenção para o que vem no vídeo: uma promessa, uma
revelação, uma pergunta, um gesto, uma demonstração (um corte, uma notícia, um reel de opinião, um anúncio falado). Aí ele
entra sozinho. Um vídeo que já abre explicando, sem nada a prometer, fica sem.
**O pedido manda**: "sem efeitos", "só a fala", "sem som nenhum" valem mais que tudo aqui.

## O que acontece

1. A pessoa diz a frase que faz quem assiste ficar, num quadro **apertado ou dividido**: a tela dividida com a imagem
   do assunto e a faixa do título, ou o rosto de perto.
2. Embaixo do fim dessa frase, um som cresce por 3 s, quase sem se notar no começo.
3. Ele para **seco**. A música some junto. Um respiro de silêncio.
4. No mesmo quadro, corte seco para a **pessoa inteira**, limpa, sem cartão nem faixa. Ela começa a explicar.

A força está na diferença: antes cheio e apertado, depois aberto e em silêncio. Sem a troca de quadro, o som promete uma
coisa que não vem.

## Onde

- **No fim da frase que prende**, na pausa antes de "pra você entender", "é o seguinte", "olha só". Quase sempre entre
  4 e 10 s. O corte é na primeira palavra da explicação, nunca no meio de uma palavra.
- **O gancho vai até a revelação**, não só a primeira frase: "Você lava o rosto errado. E é isso que te dá espinha." é um
  gancho só, e a explicação começa em "O sabonete comum tira…".
- **O gancho é uma ação** (ela mostra um objeto, faz um gesto, algo acontece): o corte é quando a ação acaba e a
  explicação começa.
- **Nunca antes de 3 s**: o som precisa desse tempo para crescer. Gancho mais curto: `swell` no corte.
- **Uma vez por vídeo.** É o que separa o gancho da explicação; repetido, vira cacoete. Nas outras trocas, `swell`.
- **Não use** em depoimento, história triste, assunto delicado (uma doença grave, uma perda), vídeo calmo, nem quando
  a fala não abre com um gancho: aí o suspense soa falso.

## Como fazer aqui

Com o corte em 8,7 s:

| O quê | Como |
| --- | --- |
| o som | `projeto efeito por --nome hook-cut --em 8.7`: o `--em` é o CORTE, ele começa 2,9 s antes sozinho e deixa um eco baixinho depois |
| a música some | `projeto musica por --midia <id> --abaixo 20 --em inicio --ate 8.7 --sai-dur 0.7` |
| a música volta | `projeto musica por --midia <id> --abaixo 20 --em 8.8 --inicio 8.8 --entra-dur 0.6` (0,1 s de buraco; `--inicio` continua a faixa de onde ela estava) |
| antes do corte | a tela dividida (`quadro=embaixo`) com a faixa do título, ou o rosto de perto: `projeto zoom por --em 0 --ate 8.7 --pessoa meio --escala 1.25` (sem `--volta`: ele acaba seco no corte) |
| depois do corte | o trecho seguinte sem zoom, sem cartão e sem faixa por 0,7 a 2 s |

- **Nada mais soa** no segundo antes do corte: nem `swell`, nem `pop`, nem o som de um cartão.
- A legenda continua, se o vídeo tem legenda, mas abaixo do queixo também no quadro de perto: o rosto desce e cresce
  ali. Olhe um quadro antes do corte e baixe a legenda (`projeto mudar <legenda> y=…`) se ela encosta na boca ou no queixo.
- Vídeo sem música: o som funciona igual; não ponha música só por causa dele.
- Mais discreto a pedido: `projeto mudar <efeito> volume=70`.

## Confira

- O quadro antes do corte e o quadro depois são claramente diferentes, e o depois é a pessoa inteira.
- `projeto ver`: o efeito, o fim da música e a troca de quadro no mesmo segundo.
