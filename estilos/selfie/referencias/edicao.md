# Edição de um Selfie que já existe

Abra quando o pedido é uma mudança num vídeo pronto.

O projeto chega como o cliente deixou e o `HISTORICO.md` diz o que foi feito (`projeto ver` mostra os ids).
Mude só o que o pedido pede (`AGENTS.md`, "Numa edição").

- Trocar uma frase (clone): `voz "<frase nova>"` só dela e `projeto mudar <trecho> midia=voz-N de=0
  ate=<a duração que a voz respondeu>`. Se era na câmera, `rosto --audio voz-N --trecho <trecho>` de novo.
  As outras frases não mudaram: não chame as ferramentas para elas.
- Depois de trocar uma frase, confira o que dependia dela: os cartões presos em `fala:"…"` daquela frase
  (a ferramenta recusa a palavra que sumiu e diz as vizinhas) e os que vêm depois (a frase ficou mais
  longa ou mais curta).
- Trocar um texto da tela: `projeto mudar <cartão> campos.<campo>="…"`. Os outros campos ficam.
- Trocar o lugar ou o tamanho de um cartão: `projeto mudar <cartão> x=30 y=40 tamanho=120`.
- Trocar uma cor: as telas usam as cores da marca da conta. Uma cor só de um cartão vai no campo de cor
  que a tela dele tem no catálogo (`cor`, `fundo`).
- Trocar uma foto ou um vídeo do assunto: `projeto midia por <arquivo novo>` e `projeto mudar <id do por cima> midia=<id>`. O tempo e o lugar ficam.
- Uma logo nova feita neste pedido (outra peça do mesmo projeto): ela entra onde a logo aparece, no
  fechamento ou por cima (`projeto sobre por --slides <peça da logo>`).
- Tirar uma coisa: `projeto tirar <id>`.
- Depois: `projeto conferir` e os quadros só do que mudou (`frame --peca <id> --bloco <id>`).
