# O kit da logo (o que o `projeto logo montar` escreve e o que o cliente recebe)

Abra depois de montar, para saber o que há em cada peça, qual versão vai onde, e o que fazer com cada
recusa do comando. O pedido manda: se ele pede só o ícone, ou outra composição, siga o dele.

## As peças

Um `projeto logo montar` escreve 4 peças de imagem do mesmo grupo (`logo-<nome>`), com 13 slides. Cada
slide é um arquivo que o cliente baixa, com o nome dele. Fundo transparente em todos, menos no avatar.

| Peça (id) | Tamanho | Slides (o nome do arquivo) | Para quê |
| --- | --- | --- | --- |
| `logo-<nome>-horizontal` | ≈ 2000 × 700 | `horizontal`, `horizontal-fundo-escuro`, `horizontal-preto`, `horizontal-branco` | a logo deitada: cabeçalho, rodapé, assinatura, fachada |
| `logo-<nome>-vertical` | ≈ 1650 × 2000 | `vertical`, `vertical-fundo-escuro`, `vertical-preto`, `vertical-branco` | a logo em pé: capa, Reels, Stories, cartão |
| `logo-<nome>-icone` | 1024 × 1024 | `icone`, `icone-fundo-escuro`, `icone-preto`, `icone-branco` | só o símbolo: aba do navegador, canto, carimbo pequeno |
| `logo-<nome>-avatar` | 1080 × 1080, com fundo | `avatar` | a foto de perfil (WhatsApp, Instagram) |

As 4 versões de cor de cada peça são o MESMO desenho com outra paleta:

| Versão | O que muda | Onde vai |
| --- | --- | --- |
| (sem sufixo) | as cores da marca, o nome em `texto` | fundo claro |
| `-fundo-escuro` | o nome em branco; cada cor do símbolo clareada até ter contraste 4 com o `escuro` (o complemento colorido, 4,5) | fundo escuro, foto escura, vídeo |
| `-preto` | tudo `#000000` | carimbo, gravação, bordado, nota fiscal |
| `-branco` | tudo `#ffffff` | sobre foto ou vídeo cheio de detalhe |

O cliente baixa cada slide em PNG transparente ou em SVG, ou tudo num arquivo só. O SVG que ele baixa é
só desenho: o nome vira contorno, sem fonte, sem imagem. Abre igual em qualquer programa e na gráfica.

## Qual versão vai onde (quando o pedido usa a logo em outra peça)

| Onde vai a logo | Use |
| --- | --- |
| vídeo: abertura ou fechamento sobre fundo escuro, foto ou vídeo | `horizontal-fundo-escuro` (em pé, no Reels: `vertical-fundo-escuro`) |
| vídeo ou imagem de fundo claro | `horizontal` (em pé: `vertical`) |
| um canto pequeno, quando o pedido pede a marca ali | `icone-branco` sobre vídeo ou foto; `icone` no claro |
| carrossel ou post: rodapé, chamada | `horizontal` (fundo escuro: `horizontal-fundo-escuro`); o redondo da marca: `icone` |
| foto de perfil | `avatar` |
| o fim de um vídeo, quando o pedido teve logo animada | o cartão `logo_animado` com `modo: "assinatura"`, inteiro (`referencias/animacao.md`) |

- Num vídeo: `projeto sobre por --slides <peça> --slide <nome da versão> --em <t> --ate <t>`.
- As cores e a fonte da marca nova são as que você passou ao `projeto logo montar`: use as mesmas nas
  outras peças deste pedido.
- Nunca redesenhe a logo em outra peça. Nunca estique, incline nem troque a cor de uma versão.
- Nada fica num canto o vídeo inteiro se o pedido não pedir.

## O que olhar em cada peça (`frame --peca <id>`: uma folha com as versões)

| Peça | Olhe |
| --- | --- |
| horizontal | o símbolo tem o peso do nome (nem selo enorme, nem pontinho); o complemento se lê |
| vertical | o símbolo é a peça principal; o nome embaixo, centrado; o acento do nome não toca o símbolo |
| ícone | pequeno (32 px, a aba do navegador; 64 px, a foto do WhatsApp) a figura se reconhece; tem tinta, não é um risco |
| avatar | o círculo do perfil corta só o fundo, nunca o símbolo |
| `-fundo-escuro` | a figura continua lá; nenhuma cor some no escuro |
| `-preto`, `-branco` | a mesma figura numa cor só. Virou uma mancha: as formas encostam, separe com um vão |

## Respiro e tamanho mínimo

- Cada peça já sai com uma margem pequena e igual nos quatro lados: 0,22 da altura da maiúscula do nome.
  O ícone, 6% do lado. Ao usar a logo, deixe em volta pelo menos a altura de uma letra do nome, sem nada
  encostado.
- No avatar o símbolo cabe em 56% do lado: o círculo corta só o fundo.
- Tamanho mínimo: o ícone se lê a 32 px. Onde o complemento da horizontal já não se lê, use o ícone.
- Traço do símbolo de 8 a 14 na caixa de 100 (o comando recusa abaixo de 6: some a 64 px). Vão entre
  formas de 5 ou mais.

## As proporções (o comando fixa; servem para você julgar o que vê)

Em unidades da altura da maiúscula do nome = 100:

- **Complemento**: maiúscula de 36; o topo dele fica 30 abaixo do pé do nome. Sempre com espaço entre as
  letras (0,18 em).
- **Horizontal**: o símbolo tem 1,12 × a altura do bloco de texto (do topo da maiúscula do nome ao pé do
  complemento), ou 1,45 × 100 sem complemento. Fica centrado na altura do bloco. O vão até o texto é de
  0,34 × a altura do símbolo. `--tamanho-do-simbolo` multiplica a altura (0,7 a 1,4).
- **Vertical**: símbolo de 260 de altura (× o tamanho), centrado. O nome fica 42 abaixo dele. O
  complemento, centrado embaixo.
- **Avatar**: símbolo branco sobre `cor1` ou `cor2`; se a cor é clara demais para o branco (contraste
  abaixo de 2,5), o comando usa o `escuro`. Com `--avatar branco`, o símbolo nas cores sobre o branco.
- Se o que você vê foge disso (símbolo largo que parece enorme ao lado do nome, símbolo estreito que
  parece pequeno), acerte com `--tamanho-do-simbolo`: 0,8–0,9 no largo, 1,1–1,2 no estreito e alto.

## As recusas do `projeto logo montar` e o que fazer

Recusou, nada mudou. Corrija e rode de novo.

| A recusa diz | Faça |
| --- | --- |
| "falta --nome", "falta --simbolo", "falta --cores" | copie o exemplo que a recusa traz |
| "o nome tem N letras" | o nome grande é só a palavra que distingue (até 24); o resto vai em `--complemento` |
| "o complemento passa de 40 letras" | só a área, sem slogan |
| "a raiz tem que ser um `<svg>`", "precisa de viewBox" | um desenho por arquivo, `viewBox="0 0 100 100"` |
| "só formas: path, circle, ellipse, rect…" | desenhe só com as formas e os atributos de `simbolo.md`: sem texto, imagem, degradê, sombra, máscara nem estilo |
| "as cores são só cor1, cor2 ou none" | troque o hex do SVG pelo papel (`fill="cor1"`) e ponha o hex em `--cores` |
| "stroke-width … é fino demais" | 8 ou mais |
| "o símbolo sai da caixa 0–100" | traga para dentro (diminua com `scale` ou mova com `translate`) |
| "o símbolo ocupa só N da caixa" | aumente o desenho até o lado maior ter 80 a 100 |
| "o símbolo é comprido demais" | uma forma mais compacta: no ícone ela viraria um risco |
| "texto … fica fraco no branco" (contraste abaixo de 4,5) | escureça o hex de `texto` |
| "escuro … não é escuro o bastante" (abaixo de 7) | escureça o hex de `escuro` |
| "cor1 … quase some no branco" (abaixo de 1,6) | um tom mais forte da mesma cor |
| "`complemento` é cor1, cor2 ou texto" | diga quem pinta o complemento por um desses três papéis |
| uma família que não existe, um peso que ela não tem | `fontes lista <palavra>` e copie o nome exato; `fontes usar "<família>"` diz os pesos |
| "--espacamento negativo cola as letras" | 0 ou mais |
| "--caixa": normal ou alta | minúsculas: escreva o `--nome` em minúsculas |
| "--tamanho-do-simbolo vai de 0.7 a 1.4" | fique na faixa; fora dela o problema é o desenho |
| "--avatar": cor1, cor2 ou branco | um dos três |
| "já há uma peça … que não é desta logo" | outro `--grupo` |
| "A largura do nome foi ESTIMADA" | não é recusa: a estação mede e monta de novo sozinha. Olhe a folha depois |

E as do `projeto conferir` numa peça de logo:

| A linha diz | Faça |
| --- | --- |
| "sem o nome do arquivo" | `projeto mudar <slide> --peca <peça> nome=horizontal` (cada slide de uma logo sai num arquivo) |
| "o nome da logo tem N letras" | até 24; o resto no complemento |
| "o símbolo tem um traço fino demais" | engrosse (8 ou mais na caixa de 100) e monte de novo |
