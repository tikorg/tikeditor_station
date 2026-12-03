# O projeto de um Selfie: o que ele tem e onde cada coisa mora

Abra quando for montar, ou quando não achar onde algo mora.

Tudo mora no projeto do pedido (`projeto ver` mostra, com os ids). Só a ferramenta `projeto` escreve nele.

| O que o vídeo tem | Onde mora no projeto |
| --- | --- |
| a marca da conta (nome, cores, logo) | já está: `conta/marca.json`. As telas escrevem com as cores e a fonte dela |
| o formato e a área livre de cada um | a peça (`projeto peca nova --formato reels`); o `--lado` de cada cartão já respeita a área livre do formato |
| a pessoa falando | os trechos: a gravação do cliente (`projeto trecho por --midia <id>`), ou as frases do clone (`voz "<frase>" --trecho`, `rosto --audio voz-N --trecho tN`) |
| de onde vem o tempo | a fala: `projeto falas` imprime cada palavra com o segundo dela. Todo momento é `fala:"…"` |
| os cartões sobre a pessoa (o número que conta, a lista, a fonte, a mensagem, a notificação, o chamado) | cartões: `projeto cartao por --tela <id> --lado <lado>`. As telas: `destaque`, `numero`, `lista`, `chips`, `mensagem`, `conversa`, `tela_sistema`, `fechamento`, `comentar` |
| a conversa no celular (só quando o assunto tem conversa) | um cartão da tela `conversa`, no centro, sozinho na tela |
| o filme (o assunto em tela cheia) | imagens por cima (`projeto sobre por --midia <id> --entra corte --sai corte`) e telas cheias (`tela_sistema`); de uma para a outra, `--entra viagem` |
| as fotos e os vídeos do assunto (os anexos, a Galeria, o banco) | mídias do projeto, mostradas por cima: `apoio`, `projeto midia por`, `projeto sobre por` |
| os sons (um por coisa que acontece) | entram junto com cada cartão; um solto: `projeto efeito por --nome <som> --em <quando>` |
| a frase sem rosto | o trecho de voz daquela frase, sob um cartão ou uma imagem (nunca foto parada "falando") |
| a marca no fim | a tela `fechamento` |
| uma fonte que não é a da marca | `fontes usar "<família>"` diz como; a do cliente entra com `projeto midia por entrada/<fonte>.ttf` |

A ordem de montar:

1. A peça e os trechos (quem fala).
2. `projeto falas`: leia a fala com os segundos.
3. Os cortes para o filme: as imagens e as telas cheias, cada uma na palavra que nomeia a coisa.
4. Os cartões sobre a pessoa, um de cada vez, cada um na sua palavra.
5. O fechamento.
6. `projeto conferir` e a folha.

Os cartões sobre a pessoa e as telas cheias nunca ao mesmo tempo no mesmo lugar: o `projeto conferir`
recusa um em cima do outro.
