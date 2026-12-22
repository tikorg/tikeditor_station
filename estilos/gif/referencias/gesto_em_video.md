# O gesto feito por vídeo: `imagem gesto`

Abra quando o gesto mexe o corpo inteiro: acenar, comemorar, pular, dançar, girar. A estação anima o
desenho por 3 s a partir dele mesmo, confere e põe o resultado no cartão como poses (uma a cada 1/12 s). O
corpo se mexe de verdade: braço, cabeça e pés juntos, com antecipação e assentamento. Trocar 3 ou 4 poses
fica duro perto disso.

Não é para: piscar, um detalhe (o olho, a boca, uma pata parada), um GIF sem personagem (`laco.md`), uma
pessoa de verdade (nunca). Esses ficam com as poses (`poses.md`).

## O caminho

1. A base existe e está no projeto (`projeto midia por`): a que o cliente mandou, a da conta ou a que você
   gerou (`personagem.md`). Um desenho de fundo transparente, o personagem inteiro, em pé, calmo.
2. A peça, o trecho e o cartão só com a base, como sempre (`SKILL.md`). O cartão tem 3 s ou mais: 3 s é só
   o gesto; de 3,2 a 4 s ele descansa na base no fim, o que ajuda a figurinha a caber.
3. `avisar` com o que o personagem vai fazer, em uma frase.
4. O gesto:

   ```
   imagem gesto acenar --peca <peça> --cartao <cartão> --personagem "<em inglês: como ele é>"
   ```

   - O gesto: `acenar`, `comemorar` (os dois testados), ou uma frase sua, em inglês, do começo até voltar
     à pose de partida ("It jumps up twice with both arms raised, then lands back in its standing pose.").
     Um gesto só por cartão.
   - `--personagem`: o que ele é, o corpo, as cores, a roupa e o estilo do desenho, em uma ou duas frases
     ("a small chubby baby turtle standing on two short legs, light green skin, a dark green shell, an
     orange scarf; soft 3D clay render").
   - `--asas` quando ele tem asas no lugar dos braços.
5. A estação: confere que é um desenho, anima, mede e recorta. Saiu errado (mudou de tamanho, saiu do
   quadro, um pedaço solto, um quadro borrado, não voltou para a pose do começo), ela tenta de novo uma vez,
   sozinha, com a correção. O que passa entra no cartão: as poses `base`, `g01` … `g35`, as `trocas` a cada
   0,083 s, os `movimentos` vazios (o movimento está nas poses), os `efeitos` como estavam e o campo
   `gesto`. Não mexa nessas poses nem nessas trocas à mão.
6. Olhe: `frame --peca <peça> --laco` e `frame --peca <peça> --figurinha`. A figurinha de um gesto assim
   fica perto do limite. Não coube: primeiro `"sombra": false` (numa figurinha ela não vai mesmo), depois a
   `altura` 20 a 30 menor, e meça de novo.
7. A capa no auge: `projeto peca mudar <peça> --primeiro <s>` (o braço no alto do aceno, perto de 1 s; os
   braços para cima da comemoração, perto de 1,3 s). Olhe com `frame` antes de escolher.
8. Um efeito que o pedido pede (confete na comemoração): `projeto mudar` nos `efeitos`, como sempre.

## Quando não sai

- **"saiu errado"** (nas 2 tentativas, ou na única que coube no tempo): o cartão ficou como estava. Faça o gesto com as poses (`poses.md`) e
  diga ao cliente, em uma frase, que o movimento ficou mais simples desta vez. Não peça de novo com as mesmas
  palavras: volta o mesmo vídeo.
- **"não parece um desenho"**: é uma foto. Nunca anime uma pessoa de verdade.
- **"ainda não funciona quando o pedido roda no seu agente"**: o pedido roda no computador do cliente. Poses.
- **"estique o cartão"**: o cartão tem menos de 3 s. Estique e peça de novo.
- **"as poses do gesto não entraram no projeto"**: um arquivo não subiu. Peça de novo com as mesmas palavras:
  o vídeo volta guardado, sem gastar.

## Quanto custa

Um gesto que deu certo é um vídeo cobrado do cliente. Uma tentativa que saiu errada não é cobrada. Cada
tentativa conta nos 8 vídeos gerados do pedido. Nunca faça variações para escolher. As mesmas palavras com o
mesmo desenho voltam do que já foi feito, sem cobrar: para um resultado diferente, mude as palavras.

## Numa edição

- **Outro gesto**: `imagem gesto` de novo no mesmo cartão. Ele parte do desenho original (o `gesto.de` do
  cartão), não da pose 0 do gesto de antes.
- **Dois gestos em sequência** (acena, depois comemora): dois cartões, um depois do outro, cada um com o seu
  `imagem gesto`.
- **Voltar às poses**: escreva as `poses` e as `trocas` do cartão de novo e tire o campo `gesto`.
