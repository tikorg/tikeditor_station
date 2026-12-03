# Narração (a voz da conta, sem gravação)

O pedido manda. Quando o pedido traz um clone ou uma voz pronta e não há gravação: você escreve o texto
e a voz fala. No Ilustrado é **só a voz**: a pessoa não aparece (a não ser que o pedido peça, no fim
desta página). O resto é igual ao `SKILL.md`: as partes, as cenas, olhar. Diga com `avisar` no começo e
na resposta que usou a voz da conta. Uma voz pronta ("Narrador: <nome>, voz pronta") faz o mesmo, sem
rosto nenhum; ela não é a pessoa da conta.

Clone sem voz (só o rosto) e um áudio do cliente: o áudio é a narração, como uma gravação.
`projeto midia por entrada/<áudio>`, `transcrever entrada/<áudio> out/narracao.json`, `projeto falas
--midia <id> --de out/narracao.json` e `projeto trecho por --midia <id>`. Diga que usou o áudio dele.

## Passo a passo

1. **O texto.** Primeira pessoa: quem fala é a pessoa da conta falando com os clientes (ou colegas)
   dela, sobre o que o pedido pede.
   - Uma ideia por frase. Cada ideia com um objeto que dá para desenhar, tirado do assunto: o produto,
     o lugar, o documento, a conversa, o tempo passando.
   - ~2,4 palavras por segundo: 30 s ≈ 70 palavras, 60 s ≈ 140.
   - Números por extenso na fala ("sete vezes"). Algarismos na legenda, quando há (`--trocas`).
   - Nenhum número que o pedido ou um documento do cliente não traga, a não ser como exemplo claro
     ("valores ilustrativos", `referencias/numeros.md`).
   - Sem cara de texto pronto: nada de "Não é X, é Y", "Sem X, sem Y", pergunta que rotula a resposta
     ("O resultado?"), travessão, três adjetivos.
2. **A peça primeiro**: `projeto peca nova --formato reels --nome "<nome>" --fundo "<a cor do palco>"`.
   O fundo aparece nas pausas: use a cor do palco da primeira cena.
3. **A voz, uma frase por chamada**, na ordem do vídeo:
   `voz "A cerveja da casa chegou nesta sexta." --trecho`
   A ferramenta põe a pausa curta entre as frases. Leia o id do trecho na resposta. Frase repetida
   volta igual, sem custo.
4. Daí em diante `fala:"palavra"` vale como numa gravação. `projeto falas` mostra cada palavra com o seu
   segundo.
5. Depois da última frase, `projeto trecho por --vazio 1.4`. Só então as cenas.

## Mudar uma frase (numa edição)

- `voz "<frase nova>"` e `projeto mudar <trecho> midia=voz-N de=0 ate=<a duração que a voz respondeu>`.
- Os tempos depois dela mudam. As cenas e as peças presas a `fala:"…"` andam junto; confira as cenas
  seguintes com `projeto conferir` e a folha.
- Uma peça presa a uma palavra que saiu da frase: troque a palavra dela.

## A pessoa aparece (só se o pedido pedir e o clone tiver rosto)

- Escolha UMA frase curta (a abertura ou o fechamento) e faça o rosto dela:
  `rosto --audio voz-1 --trecho t1`.
- Esse trecho fica SEM cena por cima: a primeira cena começa na frase seguinte (ou a última acaba antes
  dele). A cena toma o quadro inteiro; não há a pessoa numa janela dentro dela.
- Se o `rosto` falhar, o vídeo fica sem a pessoa e você diz na resposta.
