# Mascote

## Quando usar

Ajuda quando o pedido fala em mascote, personagem ou bonequinho da marca: criar o personagem (um bicho,
um objeto com rosto, um bonequinho) e as poses do MESMO personagem sem fundo.

## Como um profissional faz

A qualidade mora em três coisas: a ficha inteira, o molde do texto copiado inteiro, e conferir cada imagem.

1. **Um mascote NOVO, ou o que a conta já tem?** "Cria um mascote", "faz um mascote pra clínica", "quero
   um personagem" pedem um NOVO: siga daqui (ficha, base, poses) mesmo que a conta já tenha um, e nunca
   devolva o de antes no lugar. O da conta entra quando o pedido fala DELE ("uma pose nova do mascote",
   "o nosso mascote acenando", "com o mascote"): `referencias/existente.md`, e as poses novas saem dele.
2. **A ficha inteira ANTES da primeira imagem** (`referencias/ficha.md`). Escreva-a em
   `out/mascote/ficha.json` e rode `projeto mascote ficha --dados-de out/mascote/ficha.json`: ele recusa a
   ficha incompleta, escreve o texto de cada imagem pelo molde (`out/mascote/<nome>.txt`) e diz os comandos
   `imagem gerar`, na ordem. Sem ficha inteira, não gere nada:
   - o corpo do personagem em 40 a 80 palavras; a roupa; a paleta;
   - de 1 a 4 cores da marca, escritas `#RRGGBB` (a conta não tem cores: escolha e anote);
   - o estilo (o que o cliente escolheu no `PEDIDO.md`: `3d`, `chapado`, `massinha` ou `pixel`) e o jeito dele;
   - no máximo 8 poses; o nome de cada pose em minúsculas, sem acento (`acenando`); `base` e `folha`
     são nomes reservados.
3. **A base primeiro**, pelo molde de `referencias/pedidos.md`, copiado INTEIRO. Abra a imagem e confira
   item por item a lista **"A base"** do `GOSTO.md`. Não passou: gere de novo. No máximo 3 bases.
4. **Avise**: com a base aprovada, um `avisar` de uma frase (quem é o personagem; as poses vêm agora).
5. **Cada pose a partir da base** (`--ref` a base), pelo molde da pose, copiado INTEIRO. Abra cada pose AO
   LADO da base e confira item por item os 8 itens de **"O mesmo personagem"** do `GOSTO.md`. Um item
   falhou: gere só aquela pose de novo. No máximo 2 refações por pose; errou de novo, ela fica de fora e
   você diz qual (`referencias/poses.md`: as poses de sempre, para que serve cada uma, o que fazer
   quando uma sai errada).
6. **Todas lado a lado antes de responder**: `frame --peca mascote` desenha a folha com todos os slides.
   Olhe a folha: é o mesmo personagem em todas? Alguma destoa (a cor, a roupa, o tamanho da cabeça)?
7. **Guarde a ficha.** Copie a ficha inteira no `HISTORICO.md` (o corpo, a roupa, a paleta, as cores, o
   estilo, o jeito e a frase de cada pose): uma edição precisa dela para o molde. Uma correção do cliente
   sobre o personagem vai para a memória da conta (`- A coruja tem olhos verdes.`).
8. **Na resposta**: quem é o personagem, as poses e onde usar cada uma. Pose que ficou de fora: diga qual.
   Usou o mascote ou uma pose de um pedido anterior: diga que aproveitou o que ele já tinha.

Cada imagem gerada custa e leva de 30 s a 2 min. A conta normal: 1 base + 4 poses = 5 imagens; com
refações, até umas 10; a estação para na 30ª. Nunca gere variações para escolher. Nunca escreva uma descrição solta no
`imagem gerar`: sem o molde o personagem ganha logo inventada, mãos de outra cor e enfeites fora da marca.

## O que serve da biblioteca

```
imagem gerar --arquivo out/mascote/base.txt --saida midias/mascote/base.png
imagem gerar --arquivo out/mascote/acenando.txt --ref midias/mascote/base.png --saida midias/mascote/acenando.png
projeto midia por midias/mascote/base.png --id base --nome "Base"
projeto peca nova --tipo slides --formato quadrado --nome "Mascote" --papel mascote --fundo transparente
projeto mudar sl1 nome=base nota="perfil e assinatura" --peca mascote
projeto elemento por --peca mascote --slide sl1 --midia base --x 10 --y 5 --largura 80 --altura 90 --encaixe conter
projeto slide por --peca mascote --fundo transparente --nome acenando --nota "abertura de um vídeo ou de um post"
projeto elemento por --peca mascote --slide sl2 --midia acenando --x 10 --y 5 --largura 80 --altura 90 --encaixe conter
projeto mascote folha --peca mascote --titulo "A coruja da Clínica Pequenos Passos" --destaque "Clínica Pequenos Passos" --cores "#14a3a0,#ffb648"
frame --peca mascote
```

- Um slide por pose. `--nome` é o nome do arquivo que o cliente baixa; `--nota` diz quando usar a pose.
- A pose entra com `--altura 90 --encaixe conter`: cabe inteira no slide, alta ou larga. Só com `--largura`,
  uma pose mais alta que larga passa do pé e o arquivo sai sem os pés (o `projeto conferir` acusa).
- **A folha do kit** é o último passo, com todas as poses postas: `projeto mascote folha` escreve o slide
  `folha` (o 1º da peça): a base grande, cada pose com o nome, as cores da ficha (`--cores`). O cliente
  recebe como `folha.png`. É um slide comum: dá para mudar o título. Pose nova ou tirada: rode de novo.
- `projeto midia por` avisa quando uma pose veio sem transparência: gere de novo. Ao abrir uma imagem, o
  transparente pode aparecer branco: quem decide é esse aviso, não o seu olho.
- O arquivo da pose entra como veio: nunca redesenhe, recolora nem corte o personagem.
- **O mascote dentro de outra peça** (um post, um vídeo): use a pose pronta pelo "para quê" dela
  (`referencias/poses.md`). Nunca gere outro personagem para a peça.
- O mascote se mexendo é outra coisa: a tela `personagem` numa peça de vídeo. Falando com a voz do pedido:
  `rosto --imagem <a pose> --trecho` (AGENTS.md, "Um personagem desenhado que fala").

## Numa edição

Caso por caso: `referencias/edicao.md`. Em resumo:

- **Mudou o personagem** (a cor, os olhos, a roupa, o bicho): a base E todas as poses de novo.
- **Uma pose nova ou refeita**: só ela, com a base de antes como `--ref`.
- **Tirar uma pose**: `projeto tirar <slide> --peca mascote`. Nenhuma imagem nova.
- **Mudar o nome de uma pose**: `projeto mudar <slide> nome=<novo> --peca mascote`. Nenhuma imagem nova.
- **O cliente deu um nome ao personagem**: anote na memória da conta.
- Uma imagem que o pedido não tocou nunca é gerada de novo.

## Onde fica cada coisa

`referencias/projeto.md`: abra na dúvida de onde fica cada arquivo, do que a ferramenta `imagem` devolve
e do que vem no zip que o cliente baixa.

## Exemplo

`exemplo/folha.png` mostra o nível esperado: a mesma coruja em todas as poses. `exemplo/projeto.json` é
um projeto pequeno com três poses. `exemplo/LEIA.md` diz como foi montado.
