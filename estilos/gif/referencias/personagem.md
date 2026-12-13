# O personagem

A animação é sempre de um personagem que já existe: o que o cliente mandou, o que o Mascote fez neste
pedido ou o mascote da conta. Nunca invente outro para uma conta que já tem um.

## De onde vem, nesta ordem

1. **O que o cliente anexou neste pedido** (`entrada/ANEXOS.md` diz qual arquivo é qual): o desenho do
   personagem que ele quer animado. Vale mais que o resto. Cada imagem que o pedido diz ser uma pose ("a
   [Imagem #2] é ele comemorando") É essa pose: entra no cartão como veio, com o que o cliente desenhou
   nela (confete, sombra, um objeto), e a cabeça dela se mede com o `cabeca`. Nunca gere outra no lugar
   de um desenho do cliente.
2. **O mascote feito neste mesmo pedido**: as poses dele são mídias do projeto (`projeto ver`) e arquivos
   em `midias/`. A base é a base; as outras poses servem de pose inteira nova
   (`poses.md`, "Uma pose inteira nova"), isto é, quando o personagem troca de pose e FICA nela. Para um
   gesto que vai e volta (acenar, piscar, dar tchau), nunca alterne entre duas poses do kit: cada uma é um
   desenho de outro tamanho e o corpo encolhe e cresce a cada troca. Copie a `base` do kit para
   `midias/poses/base.png` e gere as posições do gesto sobre ela (`poses.md`, "Uma parte que muda").
3. **O mascote da conta**: `conta/marca.json`, campo `mascote` (as imagens que o cliente marcou "Usar
   como mascote"; `conta/CONTEXTO.md` lista os nomes).
4. **O mascote feito num pedido anterior desta conta**: a Galeria traz a base e cada pose dele. A
   linha "Mascote · base" abre a lista "Da Galeria" do `conta/CONTEXTO.md`, e a descrição dela diz o id
   de cada outra pose ("Mascote · acenando"…; `galeria buscar mascote` mostra todas). `galeria pegar
   <id>` da linha da **base** traz a imagem para `entrada/galeria/`; copie-a para
   `midias/poses/base.png` e siga como no item 2 (as poses do gesto sobre a base; as outras poses do
   kit só como pose inteira em que o personagem fica).
5. **A Galeria**: `galeria buscar mascote` (e o nome do bicho, se o pedido disser), `galeria pegar <id>`.

Abra e olhe cada imagem antes de escolher.

Usou o mascote da conta ou o de um pedido anterior (itens 3 a 5)? A resposta diz: "animei o mascote que
você já tinha". O pedido que manda CRIAR um mascote ("cria um mascote e faz ele acenando") quer um
personagem novo: o Mascote faz primeiro, e a animação sai dele (item 2).

**Um pedido de antes cita o mascote e você não achou a imagem?** Ela existe: procure antes de qualquer
outra coisa. O id de um pedido na lista "Pedidos parecidos" nem sempre é um id da Galeria (o
`CONTEXTO.md` diz quais são); as imagens do mascote têm os ids da lista "Da Galeria", e `galeria buscar
mascote` acha todas. Nunca peça ao cliente o mascote que a conta já tem, e nunca desenhe outro bicho no
lugar: só depois de procurar nos quatro lugares acima e não haver imagem nenhuma vale "Sem personagem
nenhum", no fim deste arquivo.

## A base

A base é a imagem de onde saem todas as poses e onde todas elas encaixam:

- o personagem inteiro (orelhas, pés e cauda sem corte), de frente ou quase, em pé, numa pose calma;
- PNG com fundo transparente;
- nítida, de pelo menos ~700 px de altura.

Serve: copie para `midias/poses/base.png`, como está. Ela vem cortada rente ao desenho, e uma pata que
abre para fora não cabe nesse quadro: não alargue a base você mesmo; o comando que cola a pose
(`alinhar … --muda auto --colar`, `poses.md`, passo 3) regrava a base com a margem que a pata precisa.

Ao abrir um PNG, o transparente aparece branco: um fundo branco que você vê pode não existir no arquivo.
Com fundo de verdade, `recortar <a imagem> --saida midias/poses/base.png --objeto` tira só o fundo, sem
redesenhar nada (e, se a imagem já vem sem fundo, diz isso e copia como veio).

Não serve (de lado, cortada, uma foto de um boneco, pequena, ou um fundo que o `recortar` não tirou):
gere uma base limpa a partir dela, com a imagem dela de referência:

```
imagem gerar --arquivo out/poses/base.txt --ref <a imagem do personagem> --saida midias/poses/base.png
```

`out/poses/base.txt`, em inglês, descrevendo o que você VÊ:

```
Image 1 shows a character: <species, body shape, colours of each part, eyes, clothes and accessories>.
Draw the SAME character, same proportions, same face, same colours, same outfit and accessories, same
rendering style. Full body, standing, facing the camera, arms relaxed at the sides, a calm friendly
expression. Transparent background, no ground, no shadow, no scenery, no text, no letters, no numbers.
```

Compare com a original (a lista "O mesmo personagem" do `GOSTO.md`); errou, gere de novo (no máximo 2).
Na resposta, diga que você seguiu o personagem que ele já tem.

## Os olhos da base

Um gesto de piscar precisa saber se a base está de olho aberto ou fechado. Base de olho aberto: a pose
nova é "olhos fechados". Base de olho fechado (um personagem desenhado assim): a pose nova é "olhos
abertos", e o que o pedido mandar decide quanto tempo cada uma aparece.

## A luz do personagem

- `luz: "sol"` faz do personagem uma cena de luz: o quadro todo ganha um fundo claro.
- A ordem: o fundo claro apaga para cinza (`apagaEm`), a sombra nasce deitada no chão (`sombraEm`) e o sol
  atravessa no alto (`solEm` → `solFimEm`), com a sombra girando para o lado contrário.
- Use quando o pedido ou a fala é de luz, de sol, de sombra ou da hora do dia. Os campos: catálogo, tela
  `personagem`.
- Sem `luz`, o personagem é o de sempre.

## Sem personagem nenhum

O pedido devia ter vindo com o Mascote antes. Se não veio e não há anexo, mascote da conta nem nada na
Galeria: faça a base você mesmo, uma imagem, a partir do pedido e da marca:

```
A friendly mascot for <a empresa e a área, de CONTEXTO.md>: <the animal or object with a face, from the
request or the brand>, soft rounded shapes, big calm eyes, a gentle smile, <one sign of the area> in the
brand colours <cores de marca.json>. Full body, standing, facing the camera, arms relaxed at the sides.
Transparent background, no ground, no shadow, no scenery, no text, no letters, no numbers.
```

e diga na resposta que o personagem foi criado para este pedido (um kit de poses completo é o estilo
Mascote).
