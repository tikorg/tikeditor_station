# Edição de um mascote

Leia o `HISTORICO.md` (a ficha está lá) e a peça como ela está (`projeto ver`). Mude só o que o pedido pede.

| Pedido | O que fazer |
| --- | --- |
| Uma pose nova | Some a pose à ficha (`poses.md`). Escreva o texto dela pelo molde (`pedidos.md`). Gere só ela, com a base de antes como `--ref`. Confira "O mesmo personagem". `projeto midia por` e um slide novo com `--nome` e `--nota`. |
| Refazer uma pose ("o acenando ficou estranho") | Ajuste a frase da pose se o gesto foi o problema. Gere só ela, com a base como `--ref`. No slide dela, tire a imagem antiga (`projeto tirar`) e ponha a nova (`projeto elemento por`). |
| Tirar uma pose | `projeto tirar <slide> --peca mascote`. Nenhuma imagem nova. |
| Mudar o personagem (cor, olhos, roupa, acessório, o bicho) | Mude a ficha. Gere a base E todas as poses de novo: uma pose feita com a base antiga é outro personagem. |
| Mudar o nome de uma pose | `projeto mudar <slide> nome=<novo> --peca mascote`. Nenhuma imagem nova. |
| Dar um nome ao personagem | No `titulo` da ficha (`Pipo, a coruja da …`). Anote o nome na memória da conta. Nenhuma imagem nova. |

As imagens que não mudaram ficam como estão: nunca gere de novo o que o cliente não pediu.
Depois de qualquer imagem nova: `frame --peca mascote` e olhe todas lado a lado.
Guarde a ficha mudada no `HISTORICO.md`.
