# Os mundos

Abra sempre. Um mundo é a metáfora que carrega os slides. Os três têm a mesma ordem (o gancho, a virada, os
slides, a marca) e os mesmos campos; muda o que acontece na tela. O pedido que nomeia um manda.

## Qual mundo

| Mundo | O que acontece | Serve mais para |
| --- | --- | --- |
| `elevador` | A pergunta fica na parede. O dedo aperta o botão, o indicador sobe um andar por slide, a porta abre com o slide dentro da cabine e fecha para o próximo. Na marca, a câmera atravessa a porta | um serviço com etapas ou níveis: clínica, escritório, imobiliária, consultoria, curso por módulos |
| `projetor` | Uma sala escura. A pergunta é projetada na parede; a cada troca o carrossel de slides gira um encaixe, a imagem velha sobe, a nova cai e entra em foco. Na marca, a câmera entra na projeção | quem ensina ou explica: aula, saúde explicada, dica técnica, dado com fonte, antes de um curso |
| `revelacao` | Uma câmera instantânea sobre a mesa. A pergunta some no clarão do disparo; cada slide é uma foto que sai, revela e vai para a pilha. Na marca, as fotos viram um leque | quem mostra: loja, comida, beleza, moda, evento, resultado em foto |

Dois servem? Fique com o que esta conta ainda não viu (`CONTEXTO.md`, os pedidos parecidos).

## Os tempos (segundos do vídeo)

Para um cartão que começa em 0:

| Momento | Campo | Quando |
| --- | --- | --- |
| O gancho | (o começo do cartão) | 0: a pergunta já está inteira no quadro 0 |
| A virada | `viradaEm` | 2,3: o gancho sai e a ação do mundo acontece (o dedo, o giro, o disparo) |
| O primeiro slide | `slides[0].em` | 3,9 (1,6 s depois da virada) |
| Cada slide seguinte | `slides[n].em` | 3,5 a 4,5 s depois do anterior (uma lista: 4,5 ou mais) |
| A marca | `marcaEm` | 3,5 a 4,5 s depois do último slide; o cartão acaba 3,6 s depois dela |

Sem `marcaEm` o mundo fica no último slide até o cartão acabar (dê a ele os mesmos 3,5 a 4,5 s). Num trecho
de outra peça, some o começo do cartão a todos os tempos.

Da troca, o slide leva cerca de 1 s para estar inteiro e parado (a porta abrir, o foco chegar, a foto
revelar): por isso nenhum slide com menos de 2,8 s.

## Os campos da tela `mundo`

- `mundo`: "elevador", "projetor" ou "revelacao".
- `peca`: o id da peça de slides (o carrossel) deste projeto.
- `gancho`: a pergunta. Até 6 palavras; o trecho entre *asteriscos* sai na cor da marca.
- `virada`: 2 a 4 palavras; aceita *asteriscos*.
- `viradaEm`, `slides` (`[{ "slide": "<id do slide>", "em": <segundo> }]`, na ordem em que passam), `marcaEm`.
- `assinatura`: o @ ou o site embaixo do nome no cartão da marca, só quando a conta ou o pedido dão.
- `tom`: "escuro" (padrão) ou "claro". Slides de fundo claro pedem "claro".
- `cor`, `cor2` (#rrggbb): a cor de destaque e a de fundo forte do mundo. Só quando o carrossel usa cores
  que não são as da marca (a `cores.cor1` da peça de slides e o fundo dos slides dela).

## O som

A tela traz os sons dela (o toque no botão, o aviso do andar, as portas; o giro do carrossel; o disparo e a
foto saindo). Não ponha outros por cima. A música: `banco buscar "upbeat modern" --tipo musica` (para saúde e
serviços, "bright", "hopeful"), sem voz cantada, volume 40 a 50, do primeiro ao último quadro.
