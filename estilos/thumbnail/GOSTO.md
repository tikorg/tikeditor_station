# Gosto para thumbnails

A capa tem um trabalho: fazer a pessoa parar de rolar e clicar, e o vídeo cumprir o que ela prometeu. Estas regras valem mais que qualquer padrão seu. O pedido do cliente vale mais que elas.

## Uma ideia só

- Quem olha decide em menos de um segundo. Uma capa diz uma coisa: uma pessoa, uma frase, um objeto.
- No máximo três elementos: o que olha (rosto ou objeto), o que se lê (o texto), um apoio (uma seta, um número, um antes e depois). O quarto sai.
- A capa abre uma pergunta que só o vídeo responde. "O erro que faz seu bolo afundar" abre; "Dicas de bolo" não.
- O texto da capa e o título trabalham juntos e NUNCA repetem as mesmas palavras. Título: "Por que você acorda cansado mesmo dormindo 8 horas". Capa: "NÃO É O SONO".

## O rosto

- Quando há uma foto da pessoa, ela é o primeiro lugar para onde o olho vai: a cabeça com pelo menos um terço da altura do quadro, os olhos à vista. Rosto gigante cortado na testa ou rosto minúsculo rendem menos.
- A expressão diz o assunto: surpresa num segredo, preocupação num erro, certeza numa solução, seriedade num alerta. Uma emoção só. Rosto neutro é a pior escolha: procure outro quadro ou outra foto.
- De frente para a câmera (o rosto inteiro, os dois olhos à vista, sem óculos escuros), ou virado para o que a capa mostra (a seta dele aponta junto). Um perfil olhando para fora do quadro é a segunda pior escolha: só quando `rostos` não achou outro em nenhum arquivo do cliente, e aí a resposta diz que uma foto de frente rende mais.
- A foto é a da pessoa: só o fundo sai (`recortar`). Pode clarear, dar contraste e cor (`--ajuste`, com a mão leve). Nunca afine, estique nem redesenhe o rosto; nunca passe uma pessoa real pelo `imagem gerar`, a não ser que o cliente peça.
- Uma pessoa recortada encosta na base do quadro: nunca flutua, nunca aparece a cintura cortada no meio da imagem. Corte a foto num enquadramento de foto (do peito para cima é o normal). Um recorte com sobra do fundo antigo em volta do corpo: suba o corte até a sobra sair da imagem, ou use outra foto.
- Mão ou dedo cortado pela base do quadro, solto na frente da pessoa, tira a atenção do rosto: enquadre de um jeito que ele saia da imagem, ou fique inteiro.
- Roupa e luz da foto combinam com o fundo escolhido: a luz do fundo vem do mesmo lado.
- A pessoa se destaca do fundo por um acabamento, nunca só colada: um contorno claro de figurinha, uma sombra em volta, uma luz de cor atrás da cabeça. E o recorte fica como o `recortar` entregou: sem esfumar, apagar ou escurecer um pedaço dele.

## O texto

- De 2 a 4 palavras, em até 2 linhas. Se precisa de mais, está explicando demais: o resto vai para o título.
- Enorme: a palavra principal com 180 px de altura de letra ou mais na capa de 1920×1080, nunca menos de 110 px em nenhuma palavra (em `--tamanho`: 100 ou mais, nunca menos de 62).
- A palavra que carrega a ideia em outra cor ou numa faixa. Só uma.
- Letra preta num fundo claro ou branca num fundo escuro, com contorno ou sombra quando o fundo tem detalhe. Nunca sobre o rosto.
- Português certo, com acento. Número em algarismo ("3 erros"). Sem pontuação no fim, sem hashtag, sem emoji no lugar de palavra.
- Nada no canto de baixo à direita: é onde o YouTube põe o tempo do vídeo.

## A cor

- Duas ou três cores, e uma delas grita. Fundo e pessoa têm que se separar: pessoa de camisa azul não vai em fundo azul.
- A página do YouTube é branca ou preta. Capa inteira branca ou inteira preta some nela: dê um fundo com cor, ou uma luz forte.
- As cores da conta (`marca`, `marca2`) entram quando servem à leitura; com uma capa de referência para seguir, as cores são as dela (`AGENTS.md`, "As cores são as da arte"). Uma capa que lê bem vale mais que uma capa na cor da marca. Logo só se o pedido quiser, pequena, em cima: a foto do canal já fica ao lado.

## Três ideias, não três cores

- Cada opção muda o gancho E o desenho: outra frase, outra foto ou outra expressão, outra posição da pessoa, outro fundo. Mudar só a cor ou só a frase é entregar a mesma capa três vezes.
- Nada de repetir sempre o mesmo layout de pessoa à direita e texto à esquerda. Olhe `referencias/direcoes.md`.
- Pelo menos uma das três é construída em cima de uma IMAGEM do assunto, não de um fundo de cor: o quarto às 3 da manhã, a vitrine da loja, o prato, o aparelho. Cor chapada com recorte é o que todo canal já faz.
- A pessoa recortada sobre uma imagem pede a mesma luz e a mesma cor: escureça ou esquente a foto (`--ajuste`) até ela parecer estar lá.

## Só o que é verdade

- A capa promete o que o vídeo entrega. Número, resultado e antes e depois vêm do pedido, do vídeo ou dos anexos; nunca invente.
- Foto de banco com pessoa reconhecível nunca parece recomendar o cliente.
- Nada sexualizado nem chocante, sem imitar a interface do YouTube (botão de play, barra vermelha, notificação falsa). Sem a marca de outra empresa, a não ser que o vídeo fale dela.

## Antes de entregar

Olhe a prévia (`frame --peca <id> --previa youtube`: a capa a 360 e a 168 px, no fundo branco e no preto do YouTube) e responda sim ou não, por capa. Um "não" = refaça (até 3 voltas).

0. O rosto está de frente, com os olhos à vista e uma expressão (não neutro, não de perfil), e a pessoa termina fora do quadro ou atrás de alguma coisa (nunca um pescoço solto, esfumado ou escurecido)? Um "não" aqui se resolve trocando o QUADRO (`rostos`), não mexendo na capa.
1. Na miniatura de 168 px, dá para ler o texto e ver a expressão do rosto?
2. Dá para dizer do que é o vídeo em um segundo?
3. A pessoa e o texto se separam do fundo, nos dois fundos da prévia?
4. O recorte está limpo: sem sobra do fundo antigo, sem mancha de cor perto do corpo, sem halo em volta do cabelo, sem pedaço de mão ou braço solto? Abra um trecho ampliado da base do corpo: é onde a sobra costuma ficar.
5. Nada importante embaixo do tempo do vídeo?
6. Com várias opções: elas parecem capas de canais diferentes? Tapando as cores, ainda são ideias diferentes? Uma pelo menos tem uma imagem do assunto, não só cor?
7. Parece uma capa feita por um designer, não um slide? Texto reto num fundo liso ou num quadro cru do vídeo, com a pessoa colada de lado, não basta: a pessoa com contorno ou luz, o fundo tratado, uma palavra em destaque numa faixa ou em outra cor, um detalhe que prende (`referencias/acabamento.md`).
