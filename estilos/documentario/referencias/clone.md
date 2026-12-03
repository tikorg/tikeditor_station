# Narração (a voz da conta, sem gravação)

O pedido manda. Quando o pedido traz um clone ou uma voz pronta e não há gravação: você escreve o texto
e a voz fala. No Documentário é **só a voz**: ninguém aparece falando (nada de `rosto`), mesmo quando o
clone tem rosto, a não ser que o pedido peça. O resto é igual ao `SKILL.md`: o mapa, o banco, as imagens,
os cartões, olhar. Diga com `avisar` no começo e na resposta que usou só a voz. Uma voz pronta
("Narrador: <nome>, voz pronta") faz o mesmo; ela não é a pessoa da conta.

Clone sem voz (só o rosto) e um áudio do cliente: o áudio é a narração, como uma gravação.
`projeto midia por entrada/<áudio>`, `transcrever entrada/<áudio> out/narracao.json`, `projeto falas
--midia <id> --de out/narracao.json` e `projeto trecho por --midia <id>`. Diga que usou o áudio dele.

## Passo a passo

1. **O texto.** Primeira pessoa: quem fala é a pessoa da conta falando com os clientes (ou colegas) dela.
   - A estrutura de `referencias/gramatica.md`: gancho (uma crença de quem assiste), problema, prova,
     virada, fechamento.
   - ~2,4 palavras por segundo: 30 s ≈ 70 palavras, 60 s ≈ 140.
   - Frases curtas, uma ideia por frase. Cada frase com uma coisa que uma imagem real mostra.
   - Números por extenso na fala ("sete vezes"). Algarismos na legenda, quando há (`--trocas`).
   - Nenhum número que o pedido ou um documento do cliente não traga: **sem fonte, sem número**.
   - Sem cara de texto pronto: nada de "Não é X, é Y", "Sem X, sem Y", pergunta que rotula a resposta
     ("O resultado?"), travessão, três adjetivos.
   - Bom: "Muita gente acha que alongar antes de correr evita lesão." Ruim: "Alongar não é aquecer, é
     relaxar. O resultado? Lesão." (duas fórmulas prontas e uma afirmação sem fonte).
2. **A peça primeiro**: `projeto peca nova --formato reels --nome "<nome>" --fundo "#111111"`.
3. **A voz, uma frase por chamada**, na ordem do vídeo:
   `voz "Muita gente acha que alongar antes de correr evita lesão." --trecho`
   A ferramenta põe a pausa curta entre as frases. Leia o id do trecho na resposta. Frase repetida volta
   igual, sem custo.
4. Daí em diante `fala:"palavra"` vale como numa gravação (`projeto falas`).
5. Depois da última frase, `projeto trecho por --vazio 1.4`, antes de pôr o fechamento.
6. **Fechamento**: o chamado é o que o pedido pede (sem pedido: só a marca, sem `linhas`). Se o texto diz
   o chamado, escreva-o na palavra.
7. Numa narração ninguém abre o vídeo: a 1ª imagem começa no `inicio`. O aviso de "o vídeo abre na
   imagem" do `projeto conferir` não vale aqui.

## Mudar uma frase (numa edição)

- `voz "<frase nova>"` e `projeto mudar <trecho> midia=voz-N de=0 ate=<a duração que a voz respondeu>`.
- Os tempos depois dela mudam. O que está preso a `fala:"…"` anda junto; confira os cartões e as imagens
  seguintes na folha.
