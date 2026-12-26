# Gosto para imagens

Regras de gosto para posts de imagem (carrossel e imagem única), com o porquê. Valem mais que
qualquer padrão seu. O pedido do cliente vale mais que elas.

## Quando há uma arte para copiar

- A arte do cliente vale mais que o visual da casa descrito aqui (fundo claro, pílula, título de 3
  linhas com destaque, pontinhos e marca no rodapé): siga a arte, como diz o `AGENTS.md` ("Quando o
  cliente manda uma arte para copiar"). Este gosto decide só o que a arte não decide.
- O texto é o dela, palavra por palavra. Não reescreva o que a arte já diz.
- Arte pronta de ponta a ponta: ela é o fundo do slide e cobre o slide inteiro. Sem margem, sem rodapé,
  sem faixas dos lados. Escolha o corte com o foco e nunca corte um texto dela.
- Redesenhada a partir da arte: texto de verdade, nas fontes e nas cores dela. O título tem as linhas que
  a arte tem. Uma foto que encosta na borda na arte encosta na borda aqui também.
- Continuando a arte dele: a 1ª imagem é a arte como veio, e as outras vestem ela, a logo dela
  inclusive, recortada da arte (`AGENTS.md`, "Continuar a arte dele").

## Fonte

- Sem referência, a da casa: Manrope. Com referência, as da arte (`fontes comparar`, `fontes usar`).
- Espaçamento negativo entre as letras (`--espacamento`) só em título de 40 px para cima. Abaixo disso,
  0 ou positivo: senão as palavras colam.
- Título em caixa alta com acento precisa de entrelinha (`--entrelinha`) que deixe o acento longe da linha
  de cima. O título de costume usa 1,08. Condensada pesada em caixa alta pede 0,95 a 1,0, nunca menos.
  Olhe no quadro: nenhum acento toca a linha de cima, nenhuma cedilha toca a de baixo.
- Nunca esprema uma letra para caber: use uma família condensada de verdade (`fontes lista condensada`)
  ou diminua o texto. Use só pesos que a família tem.
- **A fonte da marca é a de todo texto** que você não manda em outra (`--fonte`). Nunca sai negrito
  falso: um peso que a família não tem cai no mais próximo que ela tem. Uma fonte de um peso só (Anton,
  Bebas Neue, Archivo Black) é de título: ela escreve os títulos e os números grandes (56 px para
  cima) e o texto corrido sai na fonte da casa. A Bebas Neue só tem maiúsculas.

## Texto

- Português simples, uma ideia por frase, palavras curtas. Leia em voz alta: se soar como agência de
  propaganda, reescreva.
- Pouco texto: o título e os rótulos do visual. Uma linha embaixo do visual só quando o visual não
  diz sozinho.
- Título com no máximo 3 linhas (numa cópia, as que a arte tem), e UMA expressão em destaque (2 a 5
  palavras na cor da marca; em vermelho num slide de problema). Quebre a linha onde a frase vira.
- Sem cara de texto gerado: nada de "Não é X, é Y", "Sem X, sem Y", pergunta que rotula a própria
  resposta ("O resultado?"), travessão, três adjetivos por reflexo.
- Vocabulário do negócio da conta: o paciente de uma clínica, o cliente de uma barbearia, o aluno de
  uma academia. Sem saber qual, "o cliente".

## Um visual por imagem

- Isto vale para a imagem que informa. A que diz uma ideia só (a capa, uma frase de impacto, o fechamento) não
  tem visual: a frase enorme e o espaço vazio em volta são o desenho (`AGENTS.md`, "Cheia ou com espaço").
- Cada formato tem o seu jeito (`referencias/formatos.md` do Carrossel). No de costume: abaixo do título,
  um visual que enche o espaço até o rodapé, escolhido pelo assunto: a foto do que
  se mostra (o bolo, a cerveja, a página de um documento), um cartão de fatos, uma conversa, uma lista,
  passos, uma comparação, números grandes. Sobrou vazio nela: aumente o visual, não ponha texto.
- Uma conversa sempre parece uma conversa de verdade (balões, hora, cabeçalho com a marca).
- Fotos e logos que o cliente anexou entram como estão; nunca edite a foto de uma pessoa.

## Só o que é verdade

- Números, preços, horários, endereços e promessas vêm do pedido, dos anexos ou da marca da conta.
  Se faltar, use um exemplo claramente fictício, nunca um dado inventado apresentado como fato.
- Pessoas fictícias têm nome plausível (Ana Souza), nunca o nome de uma pessoa real.
- Dinheiro em R$, escrito como no Brasil (R$ 350,00). Nunca nota de dólar ou de euro.
- A marca é só a da conta: as cores, o nome e o logo de `marca.json`. Nunca a marca de outro. A arte
  que o cliente mandou para continuar já traz a marca dela, e ela fica (`AGENTS.md`, "Continuar a arte
  dele"). A que ele mandou seguir ou copiar dá as cores, tiradas do pixel; as da conta só quando ele pede
  a identidade dele (`AGENTS.md`, "As cores são as da arte").
- O nome e o logo da conta entram como elementos da marca (`projeto bloco marca`: a logo e o nome
  juntos; ou `--marca nome`, `--marca logo`), nunca digitados nem redesenhados à mão. A conta sem logo
  ganha um disco com as iniciais no lugar dela. Uma logo feita neste mesmo pedido vale no lugar da logo
  da conta.
- **A marca assina a peça**: a logo e o nome juntos, pequenos, no rodapé; grandes no fechamento. A logo
  tem a ALTURA que você dá (`--altura`): uma logo larga cresce para o lado e continua legível.

## Carrossel

- 6 a 10 imagens, na ordem que o pedido e o assunto pedem.
- A 1ª imagem é o gancho: tem de funcionar sozinha no feed.
- A última fecha o assunto, com a marca. Uma chamada (o botão com o que fazer) só quando o pedido
  pede; aí o botão diz a ação que o pedido pediu.
- Um formato do primeiro ao último slide. Nenhum formato é o padrão: o pedido, a arte do cliente e o
  gosto da conta escolhem; sem nada disso, o que serve ao assunto, variando de um pedido para outro.
- No formato de costume, o rodapé: os pontinhos à esquerda; à direita "Arraste para o lado" nos primeiros
  slides (no 1º, sempre) e a marca (a logo e o nome) nos outros. Os outros formatos têm o rodapé deles.
