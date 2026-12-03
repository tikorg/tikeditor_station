# Edição de um vídeo de vendas que já existe

Abra quando o pedido muda um vídeo de vendas que já está no projeto. O projeto chega como o cliente
deixou, com o que ele mexeu à mão (`AGENTS.md`, "Numa edição"). Comece por `projeto ver` e `projeto falas`.
Mude só o que o pedido pede; o resto fica igual.

| O pedido | O que fazer |
| --- | --- |
| Trocar um texto da tela, o nome de um capítulo, o botão | `projeto mudar <cartão> campos.<campo>="…"`. Os outros campos ficam como estão. |
| Tirar um cartão | `projeto tirar <cartão>`. |
| Pôr um cartão | `projeto cartao por …`. Ele entra na palavra em que o assunto é dito. Os limites: `referencias/cartoes.md`. |
| "Tirou uma parte que eu falei" | O trecho volta: `projeto mudar <trecho> de='fala:"…"'` (ou `ate=`), até a frase que saiu. Os cartões continuam no lugar: os tempos vêm da fala. |
| "Ficou com pausas" / "ficou corrido" | `pausaMax` e `pausaFica` (`referencias/cortes.md`), `cortar --trechos` e `projeto trechos --de-cortes out/cortado/trechos.json`. Confira depois o que foi junto com os trechos. |
| Uma gravação nova (ele regravou) | É outra fala. A gravação nova entra como mídia e ganha os trechos dela. Os cartões antigos servem de guia, mas cada `fala:"…"` precisa existir na fala nova: a ferramenta recusa o que não é dito e diz onde a primeira palavra aparece. |
| Outra cor, outro logo | É a marca da conta: as telas já usam a de `conta/marca.json`. Um logo novo que veio no pedido está em `entrada/`: ele entra como mídia (`projeto midia por entrada/<logo>`) e vai por cima onde o pedido pediu (`projeto sobre por --midia <id> --solta`). |

Depois de qualquer mudança:

1. `projeto conferir`, sem erros.
2. Os quadros só do que mudou: `frame --peca <id> --bloco <id>`.
3. No `HISTORICO.md`: o que mudou e por quê.
4. Na resposta: só o que mudou agora.
