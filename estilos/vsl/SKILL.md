# Vídeo de vendas (VSL)

## Quando usar

Ajuda quando o vídeo precisa VENDER um serviço, um produto, um curso ou um programa (costuma ter de 2 a 4
minutos): fala sem pausas, capítulos, frases-chave grandes, prova, oferta e chamada no fim. Serve também a
um trecho de venda dentro de outro vídeo.

## Como um profissional faz

- **Na gravação, a fala é do cliente.** Você não escreve a venda: organiza e mostra a que ele gravou.
  Quem fala é o clone ou uma voz pronta: `referencias/clone.md`.
- **Sem pausas**: tire silêncios e recomeços (`AGENTS.md`, "Cortar uma gravação"). As pausas de um vídeo de
  vendas são mais curtas que as de costume: os números em `referencias/cortes.md` valem aqui.
  Muitos cortes dão saltos: `projeto zoom alternar`.
- **Nunca corte uma frase dita uma vez só, nem para caber num tempo.** Ele pediu 3 minutos e a fala tem 4:
  o vídeo fica com 4 e a resposta diz isso.
- **Capítulos** pela ordem da FALA (o problema, a causa, a solução, a prova, a oferta): `referencias/estrutura.md`.
- **Um cartão em cada ideia que vende**, e a pessoa sozinha entre um assunto e outro.
- **A prova e a oferta** tomam a tela inteira por alguns segundos; o resto é sobre a pessoa.
- **Só fatos, números e fontes que a fala ou um documento do cliente dá.**
- O nome e a barra de capítulos NÃO ficam na tela por conta própria: o trilho dos capítulos só quando o
  vídeo é longo e tem partes claras.

## O que serve da biblioteca

| Para | Como |
| --- | --- |
| o nível dos efeitos sonoros do VSL | `--efeitos 110` na peça (`projeto peca nova … --efeitos 110`) |
| o número conta calado; o selo entra com um toque leve | `--cala rise` no `numero`; `--cala stamp` no `selo` e `projeto efeito por --nome pop --em <o em do selo>+0.03` |
| a tela final: corte suave e o som da marca | `fechamento` "cheia" com `--cala whoosh,pop`, mais `projeto efeito por --nome whoosh-soft --em <o em dela>` e `projeto efeito por --nome success --em <o em dela>+0.5 --volume 80` |
| os capítulos | `capitulos`: UM cartão do começo ao fim do vídeo. A pílula de um capítulo fica 1,7 s, ou até 0,1 s antes do primeiro cartão do capítulo (que entra 1 s ou mais depois dela) |
| a frase-chave, as palavras entrando quando são ditas | `destaque` com `palavras: true` e o destaque entre *asteriscos* (1 a 3 palavras) |
| o mesmo cartão branco em tudo | `tom: "claro"` nos campos de `destaque`, `lista` e `chips` (os outros cartões já são claros) |
| um número com a fonte | `numero` com `fonteEmbaixo: true` (escreva a fonte inteira: "Fonte: caixa da loja") |
| uma lista dita devagar ("primeiro… segundo…") | `lista` com `umPorVez: true` e `marca`: "erro", "certo" ou "numero" |
| uma garantia ou condição | `selo` |
| a prova, a oferta, o método em tela cheia | `lamina` (`tipo`: "prova", "oferta", "metodo"), com `--sai corte` |
| a chamada sobre a pessoa | `fechamento` com `forma: "sobre"` |
| a tela final com a marca | `fechamento` (cheia), com as linhas que a fala diz |

## Os limites de cada cartão

O catálogo dá os campos. Nada confere estes números por você. O detalhe e um exemplo de cada:
`referencias/cartoes.md`.

- **Frase-chave** (`destaque`): até 54 letras. O destaque entre asteriscos tem 1 a 3 palavras e até 22
  letras (ele não quebra linha). Fica de 1,6 a 9 s. Uma palavra que a fala não diz entra logo depois da
  anterior.
- **Número** (`numero`): fica 2,5 s ou mais. Sem fonte não há número: a ideia vira frase-chave.
- **Lista um por vez** (`lista`): 2 a 5 itens, até 38 letras, cada um na tela por 1,2 s ou mais. `marca` "erro" para
  problemas, "certo" para o que fazer.
- **Pílulas** (`chips`): 2 a 6, até 22 letras cada.
- **Lâmina**: de 3 a 8 s cada (o limite é 15 s, só quando a fala não deixa dividir). **A pessoa nunca
  some por mais de 8 s seguidos**: quem vende é ela. Uma lista que leva 13 s para ser dita não é uma
  lâmina de 13 s: ou a lâmina fica nos primeiros itens e sai (`--ate 'fim:"<o 2º item>"+0.4'`) e o resto
  vai numa `lista` com `umPorVez` sobre a pessoa, ou tudo vai na `lista` sobre a pessoa. Na oferta, um
  item por coisa DITA. No método, 2 a 4 etapas.
- **O preço é a coisa grande, nunca um item da lista.** A oferta lista o que a pessoa recebe; o valor
  dito ("trezentos e cinquenta reais") ganha a tela dele na palavra: `numero` com `"prefixo":"R$ "`
  (`projeto cartao por --tela numero --em 'fala:"trezentos e cinquenta"' --ate 'fim:"reais"+1.5' --campos
  '{"valor":350,"prefixo":"R$ ","rotulo":"a consulta","valorEm":"fala:\"trezentos e cinquenta\""}' --cala
  rise`), logo depois que a lâmina sai. O preço que ele mesmo diz não precisa de fonte. "R$ 350" como
  quarta linha miúda de uma lista não vende.
- **O botão da chamada**: o que ele disse, curto (até 28 letras). `acao`: "whatsapp", "link", "agenda" ou
  "comprar" (comprar, encomendar, pedir). `linha` só com o que o cliente deu: o @, o telefone, o endereço,
  o nome com o registro.
- **Capítulos**: o 1º é o tema do vídeo e não ganha pílula.

## Emendar um cartão no outro

- O `--ate` de um cartão é o começo do próximo menos 0,15 s: `--ate 'fala:"começo do próximo"-0.15'`.
  Nunca `fim:"…"+0.5` quando o próximo começa logo depois: os dois ficam juntos na tela.
- O 1º cartão de um capítulo entra depois da pílula (1,7 s depois do começo do capítulo).
- Uma palavra que se repete muito ("cliente", "você") sozinha erra o lugar: junte com a vizinha.
- O vídeo não acaba na última sílaba: a tela final segura 2,5 s depois dela (`referencias/cartoes.md`,
  "A tela final").
- Uma chamada dita no meio da fala fica sem cartão. O botão aparece uma vez, na chamada final.

## Antes de responder, confira

- Um quadro de cada capítulo, de cada lâmina e da chamada (`frame --peca <id> --folha`).
- Nada cobre o rosto. Nada cortado. Nenhum cartão vazio.
- Os nomes certos: a marca, o produto e as empresas citadas vêm da marca da conta, do `CONTEXTO.md` ou do
  pedido, nunca da transcrição.
- Some os tempos (`projeto ver`): algo na tela em até 85% do vídeo; as lâminas até 35%; nunca mais de
  14 s seguidos só com a pessoa. O `projeto conferir` só avisa os buracos de 25 s.
- Gravação deitada num vídeo em pé: `enquadrar --peca <id>` e olhe se o rosto ficou no quadro e fora dos
  cartões.
- Na resposta: quanto o vídeo ficou e o que saiu (pausas, recomeços). Nunca diga que mudou o que ele falou.
- No `HISTORICO.md`: os capítulos e o que saiu.

## O que abrir

| Arquivo | Quando abrir |
| --- | --- |
| `referencias/estrutura.md` | sempre: as partes de uma venda e como achar cada uma na fala |
| `referencias/conselhos.md` | sempre: o que a tela pode afirmar, de onde vem cada número e onde vai o registro da profissão |
| `referencias/cartoes.md` | ao pôr os cartões e as lâminas: qual tela faz cada papel, os limites, um exemplo de cada |
| `referencias/cortes.md` | há recomeços, várias partes, uma gravação deitada, ou o cliente pede para cortar algo |
| `referencias/edicao.md` | o pedido muda um vídeo de vendas que já existe |
| `referencias/clone.md` | quem fala é o clone ou uma voz pronta: escrever a fala e onde o rosto aparece |

## Exemplo

`exemplo/projeto.json`: um trecho de venda sobre uma gravação: os capítulos (um cartão do começo ao fim), a
frase-chave, a prova em tela cheia, os passos um por vez, a oferta, a garantia e a chamada.
`exemplo/LEIA.md` diz como foi montado.
