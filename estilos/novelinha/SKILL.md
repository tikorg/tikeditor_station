# Novelinha

## Quando usar

Ajuda quando o pedido quer o mascote ou os personagens da marca vivendo uma história: um episódio, uma série, uma novelinha para
Reels e Shorts. É cena filmada com narrador e falas, não boneco desenhado por código (isso é o Desenho animado) nem pessoa de verdade
(isso é o Cinema). Não há história pronta: cada episódio nasce do dia a dia de quem pediu.

## Os quatro visuais

A pessoa escolhe vendo o exemplo; a escolha está no `PEDIDO.md`. Um episódio, e a série inteira, tem um visual só.

| No pedido | `--visual` | Como é |
| --- | --- | --- |
| `novela_filme` | `filme3d` | 3D escuro e realista, luz de suspense: a graça é o contraste do drama com o motivo bobo |
| `novela_bicho` | `bicho` | bicho de verdade, pequeno no mundo humano: gente só de costas ou desfocada |
| `novela_desenho` | `desenho3d` | filme de família, cor viva, expressão grande |
| `novela_massinha` | `massinha` | boneco e cenário feitos à mão, quadro a quadro |

## O trabalho, na ordem

1. **A história escrita, antes de qualquer imagem** (`referencias/historia.md`). A novelinha é ENGRAÇADA em qualquer visual. Escreva em `out/historia.md`.
   Primeiro o ARGUMENTO: a história contada corrida, em dois a quatro parágrafos simples ("o vídeo é sobre um gato que..."), com o começo, o que piora, a virada e o fim, sem falas nem planos.
   Mande com `avisar`, pergunte num cartão se é essa a história e termine o turno. As falas e os planos só nascem do argumento aprovado; se ele já trouxe a história pronta, siga dela.
   História contada por um narrador (um caso, uma curiosidade, um vídeo que ele mandou como modelo): siga a parte dela em `referencias/historia.md`. Entender vem antes de rir.
2. **O elenco** em `out/elenco.md`, uma linha por personagem: corpo, roupa que o identifica, voz (o papel do `--quem`) e a regra do OLHO:
   `sempre fechado` ou `abre`. Se o desenho do mascote tem os olhos em arco, fechados, pergunte no cartão se eles ficam assim; os outros abrem, a menos que ele diga.
   Quem nunca abre o olho mostra o que sente com sobrancelha, boca, orelha, corpo e objetos.
   O personagem da conta entra pelo desenho dele (`--personagem`), feito pela ferramenta `imagem`. Arquivo que ele mandou: redesenhe antes com
   `imagem gerar --ref` e confira que é o mesmo personagem. Gente de verdade nunca vira personagem aqui, nem a voz do clone.
3. **O preço e o sim dele.** `plano preco --quadros <n> --rostos 0 --segundos <n> --fala 0` (conte um quadro refeito a cada três). Mande com `avisar` a história inteira, com as falas, e
   pergunte num cartão se pode, com o valor em créditos. Termine o turno. Nada é pago antes da resposta. Caro demais: menos planos, não planos piores.
4. **Todos os quadros, antes de qualquer movimento** (`referencias/cena.md`), em folha, na ordem. Refaça os fracos: o quadro é barato, o movimento é caro.
   Monte o episódio no projeto com as imagens paradas, na ordem e no tempo certos, com a narração e cada fala escrita na legenda do plano dela. Pergunte num cartão se pode dar
   movimento e termine o turno: ele vê a história inteira antes da parte cara. `plano viva` recusa um quadro que ele ainda não viu.
5. **O movimento e as falas**, só dos quadros que ele aprovou, no lugar das imagens paradas.
6. **A montagem final** (a narração é a `voz` do passo 4, uma frase por chamada). Passe o `GOSTO.md` no vídeo montado.

Tetos: 60 quadros e 90 s de movimento por pedido. Um episódio vai de 20 a 60 s (perto de 130 palavras faladas em um minuto, com as pausas). História maior vira dois episódios.

## Exemplo

`exemplo/projeto.json`: um mascote de oficina que não sabe dizer não, em cinco planos. `exemplo/LEIA.md` diz como foi montado.
