# O gesto: o cartão `personagem`

A volta inteira está nos campos de UM cartão da tela `personagem`. Abra este arquivo ao decidir o gesto e
ao escrever `trocas`, `movimentos` e `efeitos`. O pedido manda: os tempos daqui são o ponto de partida.

Tempos em segundos do vídeo. O cartão começa no segundo 0 e dura a volta inteira. Posições e tamanhos em
unidades do palco: um quadrado de 512 (x da esquerda, y de cima). Depois de cada mudança:
`frame --peca <id> --laco` (ele diz o que está errado).

```json
{
  "pe": 470, "altura": 400, "pulo": 60,
  "poses": {
    "base": { "midia": "base" },
    "fechado": { "midia": "olhos-fechados" },
    "fora": { "midia": "aceno-fora", "inclina": -2 },
    "dentro": { "midia": "aceno-dentro", "inclina": 1.5 }
  },
  "trocas": [
    { "em": 0, "pose": "base" }, { "em": 0.467, "pose": "fechado" },
    { "em": 0.6, "pose": "base" }, { "em": 1.067, "pose": "fora" }
  ],
  "movimentos": [{ "tipo": "respirar", "em": 0, "ate": 3.2 }],
  "efeitos": []
}
```

Vai em `--campos` do `projeto cartao por --tela personagem --em 0 --ate 3.2 --entra corte --sai corte`.
Para mudar um campo depois: `projeto mudar <cartão> campos.pulo=64`.

| Campo | O que é |
| --- | --- |
| a duração do cartão | O tamanho de UMA volta: 2 a 4 s. É o `--vazio` do trecho e o `--ate` do cartão. |
| o segundo 0 | Onde a volta começa e fecha: o repouso, o personagem inteiro, de olho aberto. Sem `--primeiro` na peça é também o 1º quadro dos arquivos (a capa, onde o WhatsApp para); com `--primeiro <s>` os arquivos abrem naquele segundo, o do gesto no auge (`SKILL.md`). |
| o fundo | A figurinha não tem fundo. Atrás do GIF e do vídeo: branco (não escreva nada). Uma cor só quando o pedido pede, ou quando o personagem é claro e some no branco: aí o tom mais claro da marca, com o `--fundo-do-gif "#eaf7f6"` da peça (`projeto peca nova … --saida gif --fundo-do-gif …`, ou `projeto peca mudar <peça> --fundo-do-gif …`). |
| `centro`, `pe`, `altura` | Onde a base fica: `centro` = o meio dela (256), `pe` = onde os pés pisam (470), `altura` = a altura do desenho (380 a 430). Num gesto que abre para um lado (o aceno) o desenho fica mais largo desse lado e, com o `centro` no meio, a asa encosta na borda: comece com o `centro` 60 a 70 px para o lado oposto (185 a 195 quando o braço abre para a direita da imagem, com `altura` 400) e meça com `frame --laco`. Se ele ainda disser "encosta na borda", ele diz também quantos px há livres do outro lado e quanto mover: mova primeiro, só diminua a `altura` se depois de mover ainda encostar. `"sombra": false` tira a sombra no chão. |
| `pulo` | A altura do pulo (40 a 80). |
| `poses` | Cada pose: `midia` (o id da mídia no projeto), `inclina` (graus que o corpo pende enquanto ela aparece; negativo = para a esquerda da imagem). Numa pose inteira nova: `olhos`, `escala`, `dx`, `dy` (`poses.md`). `base` é obrigatória. |
| `trocas` | `{ "em", "pose" }`: daquele segundo em diante, aquela pose. Comece com `em: 0`. A última troca volta à pose do segundo 0. Sempre em múltiplos de 0,0667 s. |
| `movimentos` | O corpo inteiro: `{ "tipo", "em", "ate" }` e `forca` (1 = normal), `vezes`, `graus`. Vários ao mesmo tempo se somam. |
| `efeitos` | `{ "tipo", "em", "ate" }` e `x`, `y`, `cores`, `quantos`, `tamanho`, `frente`. |

## Os movimentos

Todos giram e amassam a partir dos pés. `em` incluído, `ate` não.

| `tipo` | O que faz | Termina |
| --- | --- | --- |
| `respirar` | Fica um pouco mais alto e fino e volta (`vezes` respirações no trecho). | em repouso |
| `balancar` | Balança de um lado para o outro (`graus`, 1,5). | em repouso |
| `inclinar` | Pende para um lado e volta (`graus`, 4; negativo = esquerda). | em repouso |
| `agachar` | Amassa para baixo antes de pular. | amassado: um `subir` ou uma troca vem depois |
| `subir` | Sobe rápido, esticado, até `pulo`. | no alto |
| `no_ar` | Flutua no alto, um giro pequeno. | no alto |
| `descer` | Cai acelerando, um pouco esticado. | no chão |
| `pousar` | Amassa ao tocar o chão e balança até parar. | em repouso |
| `assentar` | Só o balanço que para (depois de uma troca de pose). | em repouso |
| `quicar` | Pulinhos no lugar, `vezes` pulinhos (a 60% do `pulo`). | em repouso |
| `tremer` | Treme no lugar, mais forte no meio (um susto, o freeze de uma dança). 0,4 a 0,8 s. | em repouso |
| `girar` | Dá a volta em torno dos próprios pés (`vezes` voltas; de costas aparece espelhado). 0,5 a 1 s por volta. | em repouso |

Os do pulo vêm colados, um depois do outro: `agachar` → `subir` → `no_ar` → `descer` → `pousar`.
O último movimento da volta termina em repouso: senão a emenda pula.

## Os efeitos

| `tipo` | O que é | Padrão |
| --- | --- | --- |
| `confete` | Explode de trás do peito, para em volta do personagem, flutua e cai sumindo. | 14 peças, as cores da marca, 1,9 s |
| `tracos` | Três traços sob os pés na hora do pulo. | 0,3 s |
| `poeira` | Uma nuvenzinha nos pés (pulo, pouso). | 0,35 s, `tamanho` 24 |
| `coracao` | Um coração que aparece, sobe e some. | 1,1 s, na frente |
| `brilhos` | Brilhos de quatro pontas que acendem e apagam em volta. | 3 brilhos, 1,6 s, na frente |

Confete, traços e poeira ficam atrás do personagem; coração e brilhos, na frente (`frente` muda).
Um efeito de cada vez. Cada um some antes do fim da volta.

## Receitas (ajuste ao pedido)

Todos os tempos abaixo já são múltiplos de 0,0667 s.

**Parado, vivo** (o personagem só "estar ali"): `respirar` na volta toda e `balancar` com 1 a 1,5 grau.
Sozinho não é gesto: quando o personagem tem olhos, o pedido de "se mexendo" pede pelo menos uma
piscada.

**Piscar** (pose: olhos fechados): `base` em 0, `fechado` em 0,8, `base` em 0,933 (o olho fecha por
0,13 s). Duas piscadas: a segunda uns 1,6 s depois. Nunca as duas coladas, nunca no ritmo da respiração.

**Acenar** (poses: `fora` com `inclina` -2, `dentro` com `inclina` 1,5, e a base com a parte que acena,
a mão, a pata ou a asa, no meio): parado ~1 s, depois 3 idas e voltas, a parte no ponto mais longe
0,13 s e no meio 0,07 s, e parado de novo:

```
base 0 · fora 1,067 · base 1,2 · dentro 1,267 · base 1,4 · fora 1,467 · base 1,6 · dentro 1,667 ·
base 1,8 · fora 1,867 · base 2,0
```

com `respirar` de 0 a 3,2 e `assentar` de 2,067 a 2,8 (`forca` 0,6). Piscar + acenar: a piscada antes do
aceno e outra depois. O segundo 0: olho aberto, a parte parada.
A figurinha não coube: o corpo parado no aceno. `respirar` só de 0 a 1,067 e de 2,067 a 3,2, e as poses
sem `inclina` (`GOSTO.md`, "Caber na figurinha"). Medido num pedido real (uma gata que acena e pisca,
volta de 3,2 s): a figurinha ficou com 291.670 dos 500.000 bytes.

**Pular de alegria / comemorar** (poses: `agachado` e `comemorando`, inteiras, com `olhos`). Volta de
3,6 s, `pulo` 64:

```
trocas:     base 0 · agachado 1,2 · comemorando 1,467 · agachado 2,733 · base 2,867
movimentos: respirar 0–1,067 · balancar 0–1,067 · agachar 1,067–1,2 · agachar 1,2–1,467 (forca 0,7)
            subir 1,467–1,733 · no_ar 1,733–2,4 · descer 2,4–2,733
            pousar 2,733–2,867 (forca 0,8) · pousar 2,867–3,6 (forca 0,5)
efeitos:    tracos 1,467 · poeira 1,467 · confete 1,467–3,467 · poeira 2,733 (tamanho 18)
```

O exemplo do catálogo (tela `personagem`) é este gesto inteiro, em JSON.

**Quicar** (sem pose nova, "pulando" simples): `quicar` de 0,8 a 2,8 com `vezes` 2, `respirar` no resto.

**Trocar de pose** (de uma pose para outra e de volta: "dando joinha"): `assentar` logo depois de cada
troca (0,5 a 0,7 s), cada pose parada pelo menos 1 s.

**Uma sequência de poses inteiras** (dançar, uma coreografia, golpes, exercícios: cada posição é o
corpo todo). Poses inteiras com `olhos` nelas e na base (`poses.md`, "Uma pose inteira nova"). Cada
pose fica pelo menos 0,5 s, e o corpo nunca só troca de desenho: um movimento leva até cada pose e outro
assenta depois dela. Volta de 3,2 s com três poses (`a` no chão, `b` no alto, `c` parada no ar), `pulo`
60:

```
trocas:     base 0 · a 0,6 · b 1,333 · c 1,867 · base 2,533
movimentos: quicar 0–0,533 (vezes 2) · agachar 0,533–0,667 · balancar 0,667–1,133 (graus 3)
            agachar 1,133–1,2 · subir 1,2–1,333 · no_ar 1,333–1,733 · descer 1,733–1,867
            pousar 1,867–2,0 · assentar 2,0–2,533 (forca 0,8) · assentar 2,533–2,933 (forca 0,6)
            respirar 2,933–3,2
efeitos:    poeira 0,6 · tracos 1,867 · poeira 2,533 (tamanho 18)
```

Troque os nomes pelas poses do pedido; mantenha o par "movimento que leva + movimento que assenta" em
toda troca. A figurinha costuma caber com folga: meça (`frame --figurinha`) antes de tirar qualquer
movimento.

**Coração / brilho** ("mandando um beijo", "brilhando"): o efeito junto da pose que pede (`coracao` na
hora do beijo, ao lado da boca: `x`, `y`).
