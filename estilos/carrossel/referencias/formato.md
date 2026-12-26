# Carrossel: o formato de costume

Vale quando o formato escolhido é o de costume (`formatos.md` diz como escolher). O pedido e a arte do
cliente mandam.

- Slide `feed`, 1080×1350. Margem: 8% dos lados, 7% em cima; o rodapé fica nos últimos 6%.
- **Rótulo do slide**: uma pílula pequena no alto, em poucas palavras do assunto ("O problema", "Como
  funciona"), na cor da marca (`--fundo-do-texto marca --cor "#ffffff" --caixa-alta --tamanho 30`). Na
  segunda cor da marca para separar uma parte do carrossel. Vermelha só num slide que é mesmo negativo (um
  erro, um risco, o que não fazer).
- **Slide de problema**: fundo cinza claro, sem enfeite, e o destaque do título em vermelho. Só nele.
- **Título**: 80 a 100 px, peso 800, até 3 linhas, com a expressão que importa de outra cor (`--partes`).
- **Texto corrido**: 36 a 44 px, numa cor que se lê (o `texto` da peça, não um cinza claro). A fonte da
  marca vai nos títulos; um texto corrido pequeno numa fonte de título com serifa fina (Playfair, Abril,
  DM Serif) fica miúdo e fraco: mande-o na fonte de leitura (`--fonte Manrope`).
- **Símbolos** (certo, errado, estrela, seta): sempre `--icone <nome>` ou o `"icone"` do item, nunca a
  letra no texto. E não repita o mesmo ícone na capa e num slide de dentro.
- **Um visual por slide que informa**, abaixo do título (`--abaixo-de`): `referencias/componentes.md`.
- **Slide de uma ideia só** (a capa, a virada, o fechamento): sem visual. O título tem até 6 palavras e cresce para 130 a
  200 px, em 2 ou 3 linhas; uma linha de apoio de 40 px, se precisar; o resto do slide fica vazio, de um lado só. Exemplo:
  `projeto elemento por --peca <id> --slide <sl> --partes '[{"texto":"Seu cliente decide em "},{"texto":"2 segundos","cor":"marca"}]'
  --x 8 --y 9 --largura 84 --tamanho 160 --peso 800 --entrelinha 1.04` e a linha de apoio no pé, em `--y 80`.
- **Rodapé**: os pontos de página à esquerda, na margem (`--pontos "<cor>,8,93.5,esquerda"` ao criar a
  peça). À direita, no primeiro slide, sempre, uma linha pequena "Arraste para o lado →"
  (`--alinhamento direita --x 8 --largura 84 --y 92.3 --tamanho 26 --fonte Manrope`); ela pode ficar nos
  primeiros slides. O `--fonte Manrope` é pela seta: a Manrope tem "→", e a fonte da marca de muitas
  contas não tem (Poppins, Barlow, Roboto, Lora, Open Sans, Bebas Neue…), e aí o SVG do slide não sai.
  Nos outros, a marca: `projeto bloco marca --peca <id> --slide <id> --alinhamento direita` põe a logo da
  conta (ou o disco com as iniciais) e o nome ao lado, na linha do rodapé (em todos de uma vez: `--slide
  sl2,sl3,sl4,sl5`). A logo que já traz o nome
  escrito vai sozinha (`--dados '{"nome":false}'`): o nome duas vezes no rodapé de todo slide é ruído.
- **Entrelinha do título**: 1,08. Menos que isso, o acento de uma linha toca a de cima.
- **Última imagem**: fecha o assunto com a marca grande, no centro: `projeto bloco marca --peca <id>
  --slide <id> --dados '{"empilhado":true}' --tamanho 54 --abaixo-de <título> --folga 8` (a logo e o nome
  embaixo); o título dela centrado (`--alinhamento centro`). Um botão com a ação só quando o pedido pede
  uma chamada. Num slide pintado com a cor da marca o disco das iniciais some (ele é dessa cor): feche
  num fundo claro, ou só com o nome (`--dados '{"empilhado":true,"logo":false}' --cor "#ffffff"`).

## O acabamento da casa (opcional)

Nada disto é obrigatório: entra quando o slide está chapado e o pedido não diz outra coisa.

- **Brilho do fundo**: duas manchas grandes e fracas da cor da marca, uma saindo do canto de cima à
  direita e outra do canto de baixo à esquerda, ATRÁS de tudo (ponha antes dos outros elementos, ou com
  `--atras-de <primeiro elemento>`): `projeto elemento por --peca <id> --slide <id> --forma elipse --x 50
  --y -33 --largura 100 --altura 80 --opacidade 14 --fundo '{"tipo":"radial","paradas":[{"cor":"marca","em":0},{"cor":"transparente","em":70}]}'`
  e a outra com `--x -42 --y 56 --opacidade 11` e `"cor":"marca2"`.
- **Ladrilho atrás do ícone**: um quadrado de cantos redondos da cor do ícone, bem claro, e o ícone no
  meio dele (`--forma retangulo --largura 5.6 --altura 4.4 --raio 17 --fundo marca --opacidade 12`, o
  ícone com `--largura 2.8`). O `bloco lista` já faz.
- **Fios entre as linhas de um cartão**: `--forma linha --borda "#f1f0f6,2"` entre uma linha e a outra.
- **Sombra curta, só embaixo do cartão**: `--sombra "0,30,60,-34,#17131f4d"`.
