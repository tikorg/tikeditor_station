# O símbolo

## O conceito, antes de desenhar

Uma linha no `HISTORICO.md`: "<forma do nome> + <o ponto de partida> = <a figura>". Um conceito só.

Três pontos de partida. O estilo que o cliente escolheu (`PEDIDO.md`) já diz qual: Um símbolo = o objeto, A
inicial = a inicial, Uma forma = a forma geométrica. Sem escolha dele, escolha UM:

- **um objeto da área** (a tabela abaixo);
- **a inicial**: um monograma (`<letra>`) com um detalhe ao lado;
- **uma forma geométrica**: hexágono, losango, barras, blocos, uma seta (as receitas abaixo). É o caminho
  de quem não tem um objeto que o represente (um software, uma consultoria, uma marca de várias coisas)
  e de um nome que já diz uma forma.

| Área | Objetos que funcionam pequenos |
| --- | --- |
| tecnologia, aplicativo, software | colchetes `< >`, um cursor (uma barra de pé), blocos que se encaixam, um raio, uma seta |
| loja, varejo, moda | sacola, etiqueta de preço, cabide, botão de roupa, um arco de vitrine |
| restaurante, café, padaria, confeitaria | xícara de lado, grão de café, ramo de trigo, vapor em três ondas, fatia de bolo |
| bar, cervejaria, bebidas | copo com espuma, garrafa de perfil, lúpulo (uma pinha de escamas), gota |
| empório, alimentação natural | folha, broto de duas folhas, maçã, prato visto de cima |
| advocacia, contabilidade, finanças | escudo, pilar, livro aberto, barras que sobem, duas formas que se encaixam |
| imobiliária, construção | telhado de duas águas, um arco de porta, uma janela de quatro vidros, tijolos em degrau |
| serviços (limpeza, reforma, oficina, pet shop) | gota com um brilho, pincel, engrenagem de poucos dentes, pegada |
| educação, escola, curso | livro aberto, lápis, balão de fala, estrela |
| academia, esporte | anilhas vistas de lado, uma curva de movimento, raio, seta para cima |
| barbearia | navalha, tesoura, bigode, poste listrado, pente |
| salão de beleza, estética | gota, pétala, meio sol, um círculo com um brilho |
| saúde (clínica, odontologia, fisioterapia, nutrição, psicologia) | coração, mão que acolhe, folha, dente de duas raízes, coluna de blocos empilhados, dois círculos que se tocam (nunca a cruz vermelha: é protegida por lei) |

A palavra do nome dá a forma: "Equilíbrio" = simetria, duas metades iguais, um eixo no meio; "Aurora" =
meio sol; "Raiz" = uma forma que se apoia embaixo; "Fluxo" = formas que andam numa direção; "Ponte" =
um arco entre dois apoios; "Jota" = a inicial J.

Exemplos, um de cada ponto de partida:

- forma geométrica: "Fluxo" + software de gestão = três barras arredondadas que sobem em degrau, a
  última na cor2 (o trabalho andando);
- objeto da área: "Prado" + academia = três anilhas vistas de lado, a do meio deslocada (o `exemplo/`);
- a inicial: "Jota" + barbearia = um J grande com uma navalha pequena ao lado.

## As regras (o `projeto logo montar` recusa o que quebrar)

- `viewBox="0 0 100 100"`; o lado maior do desenho entre 80 e 100 (o comando encaixa pela tinta, mas um
  desenho de 40 na caixa é recusado).
- Só `path`, `circle`, `ellipse`, `rect`, `polygon`, `polyline`, `line`, `g` e `<letra>`. Sem texto,
  imagem, degradê, sombra, opacidade, `style`, `class` com cor.
- Cor só pelos papéis: `fill="cor1"`, `fill="cor2"`, `fill="none"` (e `stroke="cor1"` etc.). O comando pinta
  cada versão (cores, fundo escuro, preto, branco).
- Buraco é buraco: `fill-rule="evenodd"` num path com dois contornos, ou duas formas com um vão. Nunca uma
  forma branca por cima.
- `stroke-width` de 8 a 14 (o comando recusa abaixo de 6). Vão entre duas formas: 5 ou mais.
- De 1 a 3 formas. Simetria quando der. Números inteiros ou de meio em meio.
- Mover, girar, encolher: `transform="translate(dx dy)"`, `rotate(graus cx cy)`, `scale(s)`.

## Receitas (caixa 0 0 100 100)

| Forma | SVG |
| --- | --- |
| Broto de duas folhas | `<path d="M50 70 A 41 41 0 0 1 50 14 A 41 41 0 0 1 50 70 Z" fill="cor1" transform="rotate(-42 50 70)"/>` + o mesmo com `rotate(42 50 70)` + `<rect x="46" y="66" width="8" height="30" rx="4" fill="cor1"/>` |
| Folha de pé | `<path d="M50 5 A 50 50 0 0 1 50 95 A 50 50 0 0 1 50 5 Z" fill="cor1"/>` |
| Folha deitada 45° | `<path d="M50 2 A 76 76 0 0 1 50 98 A 76 76 0 0 1 50 2 Z" fill="cor1" transform="rotate(45 50 50)"/>` |
| Folha com nervura | `<path fill-rule="evenodd" d="M50 6 A 56 56 0 0 1 50 94 A 56 56 0 0 1 50 6 Z M50 24 A 172 172 0 0 1 50 86 A 172 172 0 0 1 50 24 Z" fill="cor1" transform="rotate(40 50 50) scale(0.9) translate(5.5 5.5)"/>` |
| Círculo | `<circle cx="50" cy="50" r="46" fill="cor1"/>` |
| Anel | `<circle cx="50" cy="50" r="42" fill="none" stroke="cor1" stroke-width="10"/>` |
| Anel (evenodd) | `<path fill-rule="evenodd" d="M50 4 A 46 46 0 1 1 49.99 4 Z M50 20 A 30 30 0 1 0 50.01 20 Z" fill="cor1"/>` |
| Gota | `<path d="M50 4 C 50 4 86 44 86 64 A 36 36 0 0 1 14 64 C 14 44 50 4 50 4 Z" fill="cor1"/>` |
| Coração | `<path d="M50 89 C 50 89 6 61 6 33 C 6 18 18 8 31 8 C 40 8 47 13 50 21 C 53 13 60 8 69 8 C 82 8 94 18 94 33 C 94 61 50 89 50 89 Z" fill="cor1"/>` |
| Meio círculo (sol nascendo) | `<path d="M4 70 A 46 46 0 0 1 96 70 Z" fill="cor1"/>` |
| Quadrado arredondado | `<rect x="6" y="6" width="88" height="88" rx="22" fill="cor1"/>` |
| Hexágono de pé | `<polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="cor1"/>` |
| Hexágono vazado | `<path fill-rule="evenodd" d="M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z M50 24 L73 37 L73 63 L50 76 L27 63 L27 37 Z" fill="cor1"/>` |
| Losango | `<polygon points="50,4 94,50 50,96 6,50" fill="cor1"/>` |
| Triângulo | `<polygon points="50,8 94,88 6,88" fill="cor1"/>` |
| Colchetes `< >` (código, app) | `<polygon points="32,18 6,50 32,82 46,82 20,50 46,18" fill="cor1"/>` + `<polygon points="68,18 94,50 68,82 54,82 80,50 54,18" fill="cor1"/>` |
| Barras que sobem (crescimento, fluxo) | `<rect x="6" y="58" width="24" height="36" rx="6" fill="cor1"/>` + `<rect x="38" y="34" width="24" height="60" rx="6" fill="cor1"/>` + `<rect x="70" y="8" width="24" height="86" rx="6" fill="cor2"/>` |
| Blocos que se encaixam (três quadrados e o vão do quarto) | `<rect x="6" y="6" width="40" height="40" rx="10" fill="cor1"/>` + `<rect x="54" y="6" width="40" height="40" rx="10" fill="cor2"/>` + `<rect x="54" y="54" width="40" height="40" rx="10" fill="cor1"/>` |
| Seta para cima | `<path d="M50 6 L92 50 H66 V94 H34 V50 H8 Z" fill="cor1"/>` |
| Raio | `<path d="M58 4 L16 56 H46 L38 96 L84 40 H54 Z" fill="cor1"/>` |
| Arco (sorriso, abraço) | `<path d="M18 52 A 32 32 0 0 0 82 52" fill="none" stroke="cor1" stroke-width="12" stroke-linecap="round"/>` |
| Barra arredondada (só junto de outra forma: sozinha é um risco) | `<rect x="10" y="44" width="80" height="12" rx="6" fill="cor1"/>` |
| Bigode | `<path d="M50 49 C 45 41 35 39 28 44 C 22 48 15 48 10 41 C 9 53 17 63 30 63 C 40 63 46 59 50 55 C 54 59 60 63 70 63 C 83 63 91 53 90 41 C 85 48 78 48 72 44 C 65 39 55 41 50 49 Z" fill="cor1"/>` (sozinho é comprido: use dentro de um círculo, abaixo) |
| Forma vazada num círculo (selo) | um path só, `fill-rule="evenodd"`: o círculo e a forma, um contorno depois do outro: `<path fill-rule="evenodd" d="M50 4 A 46 46 0 1 1 49.99 4 Z M50 49 C 45 41 … 50 49 Z" fill="cor1"/>` (o `d` inteiro do bigode no lugar de `M50 49 C 45 41 … 50 49 Z`). Deixe 5 entre a forma e a borda |
| Monograma (a letra grande + um detalhe) | `<letra texto="J" cx="44" cy="54" altura="72" fill="cor1"/>` + `<circle cx="80" cy="18" r="11" fill="cor2"/>` (o detalhe pode ser um ponto, um raio, uma barra, uma folha) |

- `<letra texto="J" cx="50" cy="50" altura="52" fill="cor1"/>` vira o desenho da letra na fonte do nome
  (ou `familia="…" peso="…"`), centrada em `cx`,`cy`, com a maiúscula de `altura` unidades.
- Folha = dois arcos iguais entre as duas pontas: `M x1 y1 A r r 0 0 1 x2 y2 A r r 0 0 1 x1 y1 Z`. Raio
  maior = folha mais fina. O raio tem que ser maior que metade da distância entre as pontas.

## Erros que já aconteceram

- **Folha larga partida por uma fenda reta de ponta a ponta** (duas metades de lente com um vão): a 32 px
  vira um grão de café. Folha tem ponta fina; nervura não chega às pontas (use a "folha com nervura").
- **Uma letra sozinha num anel ou num quadrado azul** (P, E, H): vira placa de trânsito ou de hospital.
  Monograma pede a letra numa forma que não seja placa, ou a letra com outra figura.
- Desenho pequeno dentro da caixa (uma folha de 40 no meio da caixa de 100): no avatar vira um ponto.
- Traço de 4: some a 64 px. Detalhe de 3 (um furinho, uma ponta): some.
- Duas formas de cores diferentes encostadas: na versão de uma cor viram uma mancha. Deixe um vão de 5.
