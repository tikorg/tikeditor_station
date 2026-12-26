# Imagem

## Quando usar

Ajuda quando o pedido quer uma imagem só para post ou story (um aviso, uma data, uma dica, uma oferta,
uma frase), às vezes a mesma em mais de um tamanho: feed, stories e quadrado. E quando quer Stories do
Instagram: uma sequência de 3 a 8 stories que conta um assunto, uma dica rápida, uma lista, uma caixinha de
perguntas, um story só de letra.

## Como um profissional faz

- **O formato primeiro.** O estilo que o cliente escolheu está no `PEDIDO.md`, com o nome da receita. Um post
  de uma imagem pode sair em qualquer formato do Carrossel (`/work/estilos/carrossel/`, `formatos.md` das
  referências), e o One Shot é feito para uma imagem só. Sem escolha dele, o pedido decide; sem pedido,
  escolha pelo assunto e varie. O visual de costume, abaixo, é um deles, nunca o padrão.
- **Stories têm os formatos deles** (`referencias/formatos.md`): Narrativa (3 a 8 frames numa peça só),
  Dica rápida, Lista, Caixinha de perguntas e Tipográfico. Abra antes de montar qualquer pedido de Stories.
  O que este arquivo diz do feed (y 7 a 86, a marca abaixo de 88, os tamanhos de costume) NÃO vale num
  Stories: lá o conteúdo vai de y 14 a 82 e a letra é maior. Com um estilo escolhido, o story tem a cara
  dele (as letras, as cores, o fundo) dentro dessas medidas.
- **Uma mensagem só.** Quem passa o dedo lê em 2 segundos: o que é, quando, o que fazer.
- **Hierarquia**: uma coisa grande (a data, o preço, a frase), uma média (o que é), uma pequena (o detalhe).
- **Os fatos são os do pedido**: data, horário, preço e nome exatamente como ele escreveu.
- **A marca da conta** (cores, fonte, logo) dá a cara. A arte que ele mandou vale mais.
- O tamanho: o que o pedido diz. Sem dizer, o `feed`.
- **Cheia ou com espaço?** Decida antes de montar (`AGENTS.md`, "Cheia ou com espaço"). A imagem que informa
  (preços, lista, passos, agenda) é cheia. A que diz uma ideia só (uma frase, um aviso de uma linha, uma data)
  é uma coisa enorme, uma linha pequena e um vazio inteiro: sem cartão, sem lista, sem ícone para encher.
- **Na que informa, título e um visual.** O visual de costume, abaixo do título: uma lista em cartão, números grandes, uma
  foto do que se mostra, uma tabela (`projeto bloco lista|numeros|tabela`). Lista e tabela enchem o
  espaço até o pé (`--ate 86`). Três números NÃO: o cartão de um número não estica (um cartão alto com o
  número no meio é um buraco; o bloco para e responde quanto sobrou). Com números, encha com o que o
  pedido tem a dizer: o título maior, uma frase embaixo, etiquetas, a foto; ou centre o conjunto.
- **A que informa ocupa o quadro inteiro**: o primeiro elemento perto de y 7, o último termina perto de y 86 (a
  marca assina embaixo). A caixa medida de cada elemento diz onde ele termina; se o último parou em y 55,
  40% da arte está vazia: aumente a coisa grande, ou leve a lista ou a tabela até o pé (`--ate 86`). Nunca um
  conjunto pequeno no alto com o resto em branco.
- **Tamanhos de costume no feed** (px de um slide de 1080 de largura): a coisa grande 200 a 320 (uma data
  "15", um preço "R$ 350"); o título 96 a 120; a linha média 44 a 56; o detalhe 36 a 44; rótulo e rodapé
  26 a 32. O preço e a data nunca saem como item miúdo de lista. Numa ideia só, a frase vai de 130 a 220, com até 6 palavras (a que
  o cliente ditou fica como ele escreveu).
- **"O contato"** é o WhatsApp ou telefone E o @ da conta (quando ela tem: `CONTEXTO.md`), cada um na sua
  linha com o ícone dele. Não só o telefone.
- **Símbolo é ícone** (`--icone check`, `--icone x`, `--icone arrow`, ou `"icone"` no item do bloco),
  nunca uma letra ✓ ✗ → no texto: a fonte não tem e o SVG da imagem não sai.
- **A chamada** (um botão com o que fazer) só quando o pedido pede. Aí ela diz a ação que o pedido pediu.
- **As imagens**: as do cliente (anexos) e as de outra peça deste pedido (a logo nova, o mascote) antes da
  Galeria. Nunca edite a foto de uma pessoa.

Olhe o quadro (`frame --peca <id>`) e confira, sim ou não:

- o título tem até 3 linhas (a caixa medida diz "em N linhas")?
- a imagem informa? Então o visual enche o espaço, sem faixa vazia embaixo, e o conteúdo vai de perto de y 7 até
  perto de y 86.
- ela diz uma ideia só? Então a frase é enorme e o vazio é um só, inteiro, sem nada posto para encher.
- uma coisa é muito maior que as outras? Dá para tirar um elemento sem fazer falta?
- nada colado na borda (uns 8% de margem dos lados)?
- nenhum acento toca a linha de cima?
- data, horário, preço e nome iguais aos do pedido, letra por letra?

As medidas não pegam feiura: olhe.

## O que serve da biblioteca

```
projeto peca nova --tipo slides --formato feed --nome "Sábado" --unica
projeto elemento por --peca sabado --texto "Sábado abrimos às 8h" --tamanho 110 --peso 800 --x 8 --y 12 --largura 84
projeto elemento por --peca sabado --texto "Café fresco e pão quentinho até o meio-dia." --tamanho 44 --abaixo-de el1 --folga 4
projeto bloco marca --peca sabado --slide sl1 --alinhamento centro
frame --peca sabado
```

- A marca assina no pé: `projeto bloco marca` põe a logo da conta (ou o disco com as iniciais) e o nome
  ao lado, na linha do rodapé de cada formato (`--alinhamento esquerda|centro|direita`). A logo que já
  traz o nome escrito vai sozinha, sem o nome repetido ao lado: `--dados '{"nome":false}'`.
- A marca do pé mora abaixo do y 88: o bloco que enche a imagem (uma tabela, uma comparação, os números)
  vai com `--ate <y>`, não com `--altura`, e para ANTES do que ainda vem embaixo dele: nada embaixo,
  `--ate 86`; uma linha embaixo (uma nota, uma etiqueta), `--ate 80`; um rótulo e as etiquetas, `--ate 74`.
  Assim a marca não cai em cima da última etiqueta, nem na cópia para o quadrado.
- O acabamento da casa, quando o slide está chapado e o pedido não diz outra coisa (opcional): o rótulo
  do assunto numa pílula no alto (`projeto bloco chips --dados '{"itens":[{"texto":"Planos","icone":"sparkles"}],"caixaAlta":true}' --cor marca --y 7`)
  e o brilho do fundo, duas manchas fracas da cor da marca atrás de tudo (`projeto elemento por … --forma
  elipse --x 50 --y -33 --largura 100 --altura 80 --opacidade 14 --fundo '{"tipo":"radial","paradas":[{"cor":"marca","em":0},{"cor":"transparente","em":70}]}'`
  no canto de cima à direita; outra com `--x -42 --y 56 --opacidade 11` e `"cor":"marca2"` embaixo à esquerda).
- `referencias/formatos.md`: os formatos de Stories, quando cada um serve e os comandos dele.
- `referencias/tamanhos.md`: a mesma imagem em feed, stories e quadrado (`projeto peca copiar`).
- `referencias/comparacao.md`: planos e preços lado a lado (`projeto bloco tabela`).
- Uma foto de fundo: `--fundo <imagem>` no slide, com `--foco x,y`; o texto por cima precisa de contraste
  (uma forma escura com `--opacidade` atrás dele).
- A arte pronta do cliente, de ponta a ponta: ela é o fundo (`projeto mudar sl1 --peca <id> fundo=<id da
  imagem> foco=50,30`). Cobre o slide, sem faixas. Escolha o foco sem cortar texto. Arte pequena e com
  texto: redesenhe o texto (`AGENTS.md`, "Quando o cliente manda uma arte para copiar").

## Exemplo

`exemplo/projeto.json`: uma tabela de planos em feed, stories e quadrado. `exemplo/LEIA.md` diz como foi
montado.
