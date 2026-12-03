# O que é cada coisa do mascote

Abra quando tiver dúvida de onde fica cada arquivo, do que a ferramenta `imagem` devolve ou do que o
cliente baixa.

```
out/mascote/ficha.json     o personagem descrito uma vez (ficha.md). Copie para o HISTORICO.md no fim:
                           `out/` não fica guardado para a edição
out/mascote/base.txt       o texto da base, escrito por `projeto mascote ficha` pelo molde (pedidos.md)
out/mascote/<pose>.txt     o texto de cada pose, idem: nunca uma descrição solta
midias/mascote/base.png    a base, como a ferramenta `imagem` entregou (recortada, fundo transparente)
midias/mascote/<pose>.png  uma imagem por pose
a peça "Mascote"           uma peça de imagem com `--papel mascote`, fundo transparente, 1080×1080:
                           um slide por imagem, a base primeiro, depois as poses na ordem da ficha
```

Em cada slide: `nome` = o nome do arquivo que o cliente baixa (`base`, `acenando`); `nota` = quando usar
aquela pose. O slide tem a imagem e mais nada: sem texto, sem moldura, sem o logo.

## A ferramenta `imagem`

`imagem gerar --arquivo <texto.txt> --ref <imagem> --saida <imagem.png>`. Até 5 referências. O fundo é
transparente e a imagem volta recortada no desenho, com uma folga de 3%. A resposta diz o tamanho.

- "O fundo NÃO veio transparente": gere de novo.
- Recusada pelo gerador ("descreva de outro jeito"): tire da ficha o que pode ser marca de outra empresa,
  pessoa real ou algo impróprio, reescreva o texto pelo molde e gere de novo.
- Cada chamada leva de 30 s a 2 min e custa. A estação para na 30ª imagem do pedido.

## O que conferir antes de responder

- Toda imagem da ficha existe e entrou no projeto (`projeto midia por` não avisou fundo cheio).
- Um slide por imagem, cada um com `nome` e `nota`.
- O nome de cada pose é curto: uma ou duas palavras.
- No máximo 4 cores da marca na ficha.
- `frame --peca mascote`: todas lado a lado, o mesmo personagem.

## O que o cliente baixa

Um zip da peça com três coisas:

- `folha.png`: a folha do kit (o slide que `projeto mascote folha` escreve): a base grande, cada pose com
  o nome, as cores;
- `<nome>.png` de cada pose: o arquivo como a ferramenta `imagem` entregou, rente ao desenho, no tamanho
  original e com fundo transparente (um slide com mais de um elemento sai como a imagem do slide). É este
  arquivo que entra em outra peça;
- `kit.json`: o título e as cores da folha, cada pose, o arquivo dela e o `uso` (a `nota` do slide).

Você não gera nem copia nenhum desses arquivos: o zip sai do editor.
