# Logo

## Quando usar

Ajuda quando o pedido quer criar ou refazer a marca de um pequeno negócio ou de um profissional: um
símbolo simples e o nome, nas composições horizontal, vertical, ícone e foto de perfil, com as versões
para fundo escuro e de uma cor. E quando quer a logo animada (a logo se mexendo, uma vinheta ou abertura
com a logo, o GIF da logo).

## Como um profissional faz

1. **O conceito antes do desenho**: uma linha, "<forma do nome> + <o ponto de partida> = <a figura>"
   (`referencias/simbolo.md`). Um conceito só. O ponto de partida é o estilo que o cliente escolheu
   (`PEDIDO.md`): um símbolo, a inicial, uma forma ou só o nome.
2. **O nome, as cores e a fonte** (`referencias/nome-cores-fontes.md`). O nome como o cliente escreve. As
   cores da conta, quando ela tem.
3. **O símbolo** é um SVG simples que você escreve (`out/logo/simbolo.svg`): poucas formas, lê em 32 px.
   Só o nome: sem símbolo, a letra faz a marca (`--so-nome`).
4. **Montar**: um comando escreve as 4 peças (horizontal, vertical, ícone, avatar) com as versões de cor.
5. **Olhar** cada peça e a logo pequena. Corrija o símbolo e monte de novo.

Conte o conceito ao cliente antes de desenhar: `avisar "<o conceito numa frase>"`.

Depois de montar, abra a folha de cada peça (`frame --peca <id>`) e responda sim ou não:

- pequeno (o ícone a 32 px, o tamanho da aba do navegador) a figura ainda se reconhece?
- o ícone tem tinta: formas grossas, sem virar um risco ou um pontinho?
- o símbolo ao lado do nome tem o peso dele (nem selo enorme, nem pontinho)?
- o nome está certo, letra por letra, com acento?
- no fundo escuro e na versão de uma cor a figura continua lá?
- parece de uma empresa da área do cliente?

Um "não": mude o símbolo ou os campos e monte de novo. No máximo 3 voltas.

Nunca copie a marca de outra empresa. Nunca gere a logo como imagem: ela é vetor.

## Qual versão vai onde

Quando o mesmo pedido usa a logo em outra peça (um vídeo, um post), a logo nova vale no lugar da logo da
conta. Nunca redesenhe a logo lá: mostre a peça dela.

| Onde vai | Peça e versão |
| --- | --- |
| fundo claro | horizontal (em pé, no Reels e no Stories: vertical) |
| fundo escuro, foto ou vídeo | a versão `-fundo-escuro` da mesma peça |
| sobre uma foto cheia de detalhe | a versão `-branco` |
| carimbo, gravação, nota, uma cor só | a versão `-preto` |
| canto pequeno, aba do navegador | o ícone |
| foto de perfil | o avatar (o círculo corta só o fundo) |

Num vídeo: `projeto sobre por --slides <peça da logo> --slide <versão> --em <t> --ate <t>`.
Num post, as cores e a fonte da marca nova são as do `projeto logo montar` deste pedido.

## O que serve da biblioteca

```
projeto logo montar --simbolo out/logo/simbolo.svg --nome "Prado" --complemento "Odontologia" --fonte "Outfit" --cores '{"cor1":"#2f5d9e","cor2":"#e88a3c","texto":"#1a2433","escuro":"#111a27"}'
frame --peca <id>
```

- Só o nome: `--so-nome` no lugar de `--simbolo out/logo/simbolo.svg`. No ícone e no avatar entra a 1ª letra.
- O comando recusa um SVG que não é simples (texto dentro, imagem embutida, script) e diz o que mudar.
- O cliente baixa cada peça em PNG ou SVG, ou tudo num arquivo só.
- **A logo animada** (o pedido pede, ou pede um GIF ou figurinha da logo):
  `projeto peca nova --formato quadrado --fundo transparente --saida gif`, `projeto trecho por --vazio 2.4` e
  `projeto logo animar --movimento pulo --logo <peça da logo> --em 0 --ate 2.4 --x 50 --y 50` (`entrada` é o
  outro movimento). Depois `frame --peca <id> --laco` e `--figurinha`.
- **A assinatura no fim de um vídeo**: o cartão `logo_animado` nos últimos ~3,5 s da peça, com
  `modo: "assinatura"`.
- Uma logo dentro de um vídeo: `projeto sobre por --slides <peça da logo>`.

## Referências

- `referencias/simbolo.md`: ao criar o símbolo. Ideias por área, regras do desenho, formas prontas, erros
  que já aconteceram.
- `referencias/nome-cores-fontes.md`: ao decidir nome, complemento, cores e fonte, e cada campo do comando.
- `referencias/kit.md`: depois de montar. As 4 peças e os 13 arquivos, qual versão vai onde, o que olhar em
  cada peça, respiro e tamanho mínimo, as proporções, e o que fazer em cada recusa do comando.
- `referencias/animacao.md`: quando o pedido quer a logo animada (GIF, figurinha, assinatura de um vídeo).
- `referencias/edicao.md`: numa edição ("muda a cor", "símbolo maior", "não gostei") e quando o cliente
  manda uma logo para vetorizar, copiar ou modernizar.

## Exemplo

`exemplo/projeto.json`: a logo de um consultório fictício, as 4 peças. `exemplo/simbolo.svg` é o símbolo.
`exemplo/LEIA.md` diz como foi montado.
