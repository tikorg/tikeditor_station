# Miniatura: o lugar do cliente, montado peça por peça

Abra quando o assunto é um LUGAR e o que tem dentro dele: o consultório novo, o salão que abriu, a cafeteria, o que cabe num
quarto, o que vem incluído. É uma maquete isométrica: as peças caem no lugar com a fala, o contador anda, a noite cai, as luzes
acendem. A planta de um imóvel com as medidas é de `planta`; um produto só, girando, é de
`produto_3d`.

**Não precisa de foto.** Tudo já vem desenhado em 3D: o cliente dizer o que tem no lugar basta. Não peça foto, não gere imagem, não
pare o pedido por falta delas. O que ele citou e não existe na lista (uma cadeira de um modelo certo), vira a peça mais parecida.

## A ordem

1. **O lugar é o do cliente.** Leia o que ele disse que tem lá e monte isso. Se veio foto do lugar, abra: a cadeira, a maca e o balcão
   da maquete são os que aparecem nela. Nunca ponha um aparelho ou um serviço que ele não tem: tire com `sem`.
2. **Comece de um cômodo pronto** (`sala`), já arrumado: `consultorio`, `dentista`, `estudio`, `salao`, `cafeteria`,
   `floricultura`, `academia`, `casa`. Mude pouco: `sem` tira, `mais` põe. A janela, a luminária, as plantas e o quadro ficam em
   qualquer lugar: sem eles o cômodo parece vazio. O que saiu dá lugar a outra coisa do cliente: cheio, ele tem de 16 a 24 peças.
   Nenhum serve (escola, loja, oficina): `sala: "vazia"` e tudo em `mais`.
3. **De 4 a 6 momentos** (`grupos`). Cada um é uma ideia da fala, com 2 a 6 peças, na ordem em que a pessoa conta. O principal vem
   primeiro (a cadeira do dentista, o balcão do café), a decoração depois, a `placa` com o nome por último.
4. **O `nome` do momento** é o que ele quer dizer, não o inventário: "Lugar para quem vem junto", nunca "Duas cadeiras". Até 28
   letras.
5. `projeto tela nova miniatura --de estilos/animado/recursos/telas/miniatura --passo "<…>"`, com os SEUS dados. Nada do exemplo vai
   para o cliente.
6. **As palavras.** O `titulo`, até 40 letras. O `fecho`, até 40, diz o que muda para quem vem: "Aberto também *à noite*". Só
   escureça com `anoiteceEm` quando a noite diz algo (o horário, o fim do dia, a luz do lugar) ou quando o filme pede uma virada
   antes do fecho.

## Quanto dura

| Trecho | Segundos |
| --- | --- |
| o título, com o cômodo vazio, até o primeiro grupo | 2 a 2,6 |
| cada grupo | 1,6 a 2,2; com narração, o `em` é a palavra dele |
| do último grupo a `anoiteceEm` | 1,6 a 2 |
| de `anoiteceEm` ao `fecho` | 1,8 |
| o `fecho` | 2,5 |
| `assinaEm` até o fim: a marca assina | 2 |

## Os cômodos prontos

Uma peça repetida ganha número: `cadeira`, `cadeira_2`. É assim que `grupos` e `sem` a chamam.

| `sala` | O que tem |
| --- | --- |
| `consultorio` | janela, tapete, mesa, cadeira_giratoria, computador, abajur, cadeira, cadeira_2, maca, biombo, balanca, estante, pia, diploma, diploma_2, placa, quadro, planta_grande, luminaria_de_pe, planta |
| `dentista` | janela, cadeira_odontologica, equipo, banqueta, bancada, bancada_2, frascos, computador, vaso, prateleira, placa, armario, planta_grande, poltrona, mesa_de_centro, vaso_2, luminaria_de_pe, quadro, relogio |
| `estudio` | janela, tapete_redondo, sofa, mesa, cadeira_giratoria, computador, microfone, abajur, estante, ring_light, camera, planta_grande, luminaria_de_pe, prateleira, quadro, placa, caixa_de_som, banqueta, gaveteiro |
| `salao` | espelho, espelho_2, espelho_3, bancada, bancada_2, cadeira_de_barbeiro, cadeira_de_barbeiro_2, cadeira_de_barbeiro_3, frascos, frascos_2, vaso, lavatorio, lavatorio_2, placa, sofa, mesa_de_centro, livros, planta_grande, luminaria_de_pe, planta |
| `cafeteria` | balcao, cafeteira, registradora, bolos, bancada, frascos, geladeira, prateleira, placa, vitrine, vaso, mesa_redonda, cadeira, cadeira_2, mesa_redonda_2, cadeira_3, cadeira_4, xicara, xicara_2, janela, planta_grande, luminaria_de_pe, planta |
| `floricultura` | balcao, registradora, flores, expositor_de_flores, geladeira, expositor_de_flores_2, prateleira, placa, mesa_redonda, cadeira, cadeira_2, xicara, flores_2, janela, planta_grande, balde_de_flores, balde_de_flores_2, balde_de_flores_3, luminaria_de_pe, planta |
| `academia` | janela, esteira, esteira_2, bicicleta, bicicleta_2, televisao, halteres, colchonete, colchonete_2, bola, bola_2, placa, banqueta, planta_grande, caixa_de_som, luminaria_de_pe, planta |
| `casa` | janela, tapete, sofa, poltrona, mesa_de_centro, vaso, bancada, televisao, livros, estante, planta_grande, luminaria_de_pe, mesa_redonda, cadeira, cadeira_2, xicara, quadro, planta, gaveteiro, abajur |

**Só em `mais`** (nenhum cômodo as traz): cama, suporte_de_soro, porta, notebook, televisao_de_mesa.

## Pôr uma peça (`mais`)

O chão tem 4,8 m por 4,8 m. `x: 0` é a parede da esquerda, `z: 0` a da direita, e os dois crescem para a frente. `giro: 0` olha para a
frente com as costas na parede da direita; `90`, com as costas na da esquerda; `180`, de costas para quem vê.

- No chão: `{ "peca": "cama", "x": 1, "z": 3.4, "giro": 90 }`. Caindo em cima de outra, ela anda sozinha até o vão livre mais perto; sem
  vão, fica de fora.
- Em cima de um móvel: `{ "peca": "notebook", "sobre": "mesa", "x": 0.3, "z": 0 }`, contados do meio dele.
- Na parede: `{ "peca": "quadro", "giro": 0, "x": 3.2, "y": 1.7 }` na da direita; na da esquerda, `giro: 90` e `z` no lugar de `x`.
- `cor` pinta uma peça só (`"#rrggbb"`). Sem ela, os estofados e a base são da cor da marca.

Peças altas (estante, armario, geladeira) vão encostadas nas paredes do fundo: na frente, elas tapam o cômodo.

## O que não muda

- **A maquete não promete medida**: não diga "12 m²" se o cliente não disse. `fonte` é só de um número
  pesquisado: o que o cliente contou do lugar dele (o horário, o preço, a data) vai sem ela.
- **Nenhum paciente nem pessoa** no cômodo: a graça é o lugar.
- **O som é um por grupo**, já posto; uma música leve embaixo (`referencias/som.md`).

## Em pé e deitado

Os mesmos dados servem aos dois: em pé, o nome em cima e o contador embaixo; deitado, os dois ao lado. Olhe nos dois o título, um grupo
caindo, o cômodo cheio e a noite: `frame --peca <id> --movimento 4-6`.
