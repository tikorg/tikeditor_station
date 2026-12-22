# O mascote que já existe

A conta tem mascote (na Galeria, numa peça de antes) ou o cliente mandou um desenho ou foto do
personagem, E o pedido fala dele: uma pose nova, "o nosso mascote fazendo tal coisa", "com o mascote", um
desenho anexado para seguir. Aí a imagem dele manda: nunca troque o personagem por outro.

O pedido que manda CRIAR ("cria um mascote", "faz um mascote pra clínica", "quero um personagem novo")
quer um personagem NOVO, mesmo com um na conta: volte ao `SKILL.md` e faça a ficha e a base do zero. O
de antes não é a resposta, e só vira `--ref` se o pedido disser para seguir o traço dele.

1. Ache: primeiro `conta/marca.json` (`mascote`: as imagens que o cliente marcou "Usar como mascote",
   com o caminho em `conta/CONTEXTO.md`); depois a lista "Da Galeria" do `conta/CONTEXTO.md` (o mascote
   feito num pedido anterior abre a lista: a linha "Mascote · base", com o id de cada outra pose na
   descrição dela) e `galeria buscar mascote` (e o nome do bicho, se o pedido disser), com `galeria pegar
   <id>` de cada imagem que você for usar; ou o anexo (`entrada/ANEXOS.md`). O id de um pedido de antes
   nem sempre é um id da Galeria: os ids das imagens são os da lista. Abra e olhe. Com o mascote da conta, cada imagem dele pode ser uma `--ref`
   (até 5): a pose nova sai do MESMO personagem.
2. Na ficha, `referencia` = o caminho a partir de `/work` (`entrada/galeria/mascote.png`,
   `entrada/desenho.png`). Descreva em `descricao`, `roupa` e `paleta` EXATAMENTE o que você vê na
   imagem (espécie, formato, cores de cada parte, roupa): a descrição e a imagem têm de dizer o mesmo.
3. `estilo`: o da imagem (desenho plano com contorno = `chapado`; volume e luz = `3d`; massa de
   modelar = `massinha`; quadradinhos = `pixel`).
4. A imagem já serve de base? Serve quando é o personagem inteiro, de frente, sem fundo e nítido.
   - Serve: copie para `midias/mascote/base.png` e pule a geração da base.
   - Não serve (de lado, cortado, com fundo, foto de um boneco): gere a base com a imagem dele como
     `--ref`, e a base sai como o personagem redesenhado limpo.
5. Uma pose nova de um kit feito aqui antes (a Galeria tem as poses): use a base de antes como
   `base.png` e gere só a pose pedida.
6. Na resposta: diga que você seguiu o personagem que ele já tem, e o que aproveitou de um pedido
   anterior (a base, uma pose). Nunca entregue o que já existia como se fosse feito agora.
