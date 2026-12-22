# O filme contínuo: cada cena nasce da anterior

Abra sempre que o filme é animado por você (sem gravação). É o que separa motion design de slides: **não há
corte de cartão para cartão**. Uma forma que já está na tela cresce, encolhe, se parte ou se junta, e é ela que
vira a próxima cena. Quem assiste nunca vê uma coisa sumir e outra aparecer do nada.

## Antes de escrever: a corrente

Na lista de cenas, cada linha tem uma coluna a mais: **que forma desta cena vira a próxima**. Escreva a
corrente inteira numa frase e só depois abra o código. Ela sai do ASSUNTO do pedido, nunca do exemplo:

- padaria: a bolinha de massa → o pão → o botão "Pedir" → o chão da cor da marca → a etiqueta do preço;
- academia: a linha do batimento → a barra → as anilhas → o cronômetro → o anel da meta;
- aplicativo de tarefas: o cursor → o campo → a linha da lista → o visto → a barra que enche.

Um elo é bom quando as duas formas já se parecem (um ponto e um botão, uma linha e uma barra) e quando ele diz
algo: a mensagem que vira o horário marcado explica o produto; uma estrela que vira um quadrado, não.

## Como fazer

1. `projeto tela nova filme_continuo --de estilos/animado/recursos/telas/filme_continuo --passo "<…>"` traz um
   filme inteiro que funciona. Leia o `index.tsx` dele e `biblioteca/src/telas/transforma.tsx` (as peças).
2. Escreva o SEU: troque a lista `cenas`, os textos, os campos e os `sons` do `tela.json`. O que fica do exemplo é a
   estrutura; se a sequência dele aparecer no filme do cliente, está errado.
3. Uma tela para o filme todo até uns 15 s. Mais longo: duas ou três telas, com `--entra corte --sai corte`, e o
   último quadro de uma é IGUAL ao primeiro da outra (a mesma forma, no mesmo lugar, da mesma cor).
4. Registre de novo a cada mudança e olhe o movimento: `frame --peca <id> --movimento 3-6`.

| Peça | O que faz |
| --- | --- |
| `Plano` | o chão com uma luz no meio, o zero no centro, o quadro inteiro balançando de leve: nada fica parado |
| `Formas` | a lista de cenas: cada uma diz só o que MUDA (`x`, `y`, `l`, `a`, `raio`, `cor`, `vidro`, `luz`). Forma nova diz de quem `nasce`; a que acaba, em quem se `funde`. Sem isso a tela é recusada |
| `dentro` (de `Formas`) | o que vai dentro de uma forma e anda com ela: um ícone, um dado, a interface redesenhada |
| `mexe` (de `Formas`) | a vida de quem espera: um pulo, um tremor |
| `useMeio().cobre` | a pose da forma que cobre o quadro e vira o chão da próxima cena |
| `Letras` | uma linha fina e uma `forte`; entra letra por letra, sai junta |
| `Roleta`, `Risco` | a lista que gira e freia numa resposta; o traço que sublinha |
| `segue` | um número que muda de alvo várias vezes, para o que não é forma |

A interface do produto entra assim também: a forma cresce até ser a janela, e o que ela mostra vai em `dentro`. Para
uma câmera que anda por uma tela grande, a tomada (`tomada.md`) começa da pose em que a forma parou.

## O que não muda

- **Duas cores e a da letra.** O chão (a noite ou o papel da marca), a forma (a cor da marca), a letra branca ou
  preta. O chão só troca quando uma forma o cobre.
- **Uma família de letra, dois pesos.** 2 a 5 palavras por cena. A `forte` é a palavra que muda o sentido ("**Sobrou**
  100 mil"), não a mais bonita.
- **Um sai, o outro entra.** O texto velho vai embora 0,1 a 0,2 s antes de a forma se mexer, e o novo entra quando ela
  está chegando. Duas frases nunca se cruzam.
- **O descanso é curto:** de 0,6 a 1 s com a frase inteira na tela, e mesmo aí algo respira.
- **Com narração**, o `em` de cada texto é o segundo em que a voz diz aquela palavra, nunca antes: o texto não
  entrega o que ela ainda vai dizer.
- **O fim lembra o começo:** a forma da abertura volta, agora resolvida.
- Um som por acontecimento das FORMAS (abriu, cobriu, encheu), quase nenhum por texto. O `atraso` é quando o som COMEÇA,
  e ele bate depois: `impact` 0,45 s, `air-long` 0,43, `sparkle` 0,33, `whoosh` 0,26, `air-short` 0,21, `whoosh-soft` 0,16.
  Desconte isso, para a batida cair no instante da imagem.
