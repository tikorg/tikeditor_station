# Edição e logo do cliente

O pedido manda. Mude só o que ele pede.

## Numa edição

Rode `projeto ver` e leia o `HISTORICO.md`: o conceito, as cores, a fonte e o comando de antes.

**Uma mudança na logo vale para todas as versões.** As 4 peças e as versões de cor são o MESMO desenho.
Nunca mude uma versão só e deixe as outras como estavam.

**Montar de novo apaga o que foi feito à mão.** `projeto logo montar` de novo troca as 4 peças inteiras:
um ajuste que o cliente fez no editor (um elemento arrastado, um tamanho) some. Por isso:

- **Edição pequena** (uma cor, um texto do complemento, o fundo do perfil): mude no lugar, sem montar.
  - Uma cor da marca: `projeto peca mudar <peça> --cores '{"cor1":"#b8924a"}'` em cada uma das 4 peças.
    As versões `-preto` e `-branco` não mudam. A `-fundo-escuro` tem a cor clareada dela: `projeto mudar
    sl2 --peca <peça> cores='{"cor1":"#d9b877"}'` (um tom mais claro da cor nova, que se leia no escuro).
  - Um texto: `projeto mudar <elemento> --peca <peça> --slide <slide> texto="…"`, em cada slide que o tem.
  - O fundo do perfil: `projeto mudar sl1 --peca <avatar> fundo="#ffffff"`.
    O avatar guarda a cor do fundo dele: se a cor da marca mudou, mude esse fundo também.
  - Depois, `frame --peca <id>` nas 4 peças: todas as versões têm que estar iguais entre si.
- **O símbolo ou o nome mudam** (outro desenho, outro nome, outra fonte, outro tamanho do símbolo): aí monte
  de novo, com os mesmos campos de antes e só aquela mudança. As 4 peças saem de novo, iguais entre si.
  Diga na resposta que a logo foi montada de novo e que um ajuste feito à mão nas peças precisa ser refeito.

| O cliente pede | Mude |
| --- | --- |
| outra cor, "mais escuro", "sem o verde", "põe dourado" | a paleta das peças, no lugar (acima); a tabela de cores pelo nome está em `nome-cores-fontes.md` |
| outra fonte, "letra mais grossa", "mais fina" | montar de novo com `--fonte`, `--peso` |
| "tudo maiúsculo" | montar de novo com `--caixa alta` |
| "letras mais separadas / juntas" | montar de novo com `--espacamento` (nunca negativo) |
| "símbolo maior / menor" | montar de novo com `--tamanho-do-simbolo` (0,7 a 1,4) |
| "tira 'restaurante'", "põe 'Dra.'" | só o complemento: o texto, no lugar. O nome grande: montar de novo com `--nome` |
| outro desenho, "mais simples", "sem a folha", "outra ideia" | o SVG do símbolo e montar de novo (outro conceito: escreva a linha nova no `HISTORICO.md`) |
| "o fundo do perfil em branco" | o fundo do slide do avatar, no lugar (acima) |
| "anima o logo", outro movimento, "sem brilho" | `referencias/animacao.md`, "Numa edição" |
| "faz mais uma", "outra opção" | uma logo a MAIS: `projeto logo montar … --grupo <outro nome>`. A primeira fica como está |

- **"Não gostei", sem dizer do quê**: troque o conceito do símbolo (outro objeto da área, o monograma ou
  uma forma geométrica). Mantenha o nome, a fonte e as cores.
- Depois de montar, olhe de novo as folhas (`frame --peca <id>`) pela lista do `SKILL.md`.
- Na resposta, diga o que mudou e que todas as versões mudaram junto.
- Guarde no `HISTORICO.md` o comando inteiro do `projeto logo montar`: a próxima edição parte dele.

## O cliente manda uma logo

"Melhora a minha logo", "vetoriza", "deixa igual a esta", "moderniza": a imagem que ele mandou (ou a logo
da conta) manda.

- **Vetorizar ou deixar igual**: redesenhe o símbolo com as MESMAS formas. Simplifique só o que as regras
  de `simbolo.md` pedem: traço fino engrossado, detalhe minúsculo tirado. As cores saem do pixel da imagem,
  não do palpite. A fonte é a mais parecida da biblioteca, escolhida com `fontes comparar`. O texto, letra
  por letra.
- **Modernizar**: mantenha a ideia (o mesmo objeto, as mesmas cores). Refaça com formas mais simples e uma
  fonte da tabela de `nome-cores-fontes.md`. Diga na resposta o que manteve.
- Para ver os detalhes de uma imagem pequena: `fontes grade entrada/logo.png --caixa x,y,largura,altura`.
