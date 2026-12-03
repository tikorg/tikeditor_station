# Gosto: Documentário

O vídeo é julgado por estas regras. Cada uma é verificável num quadro ou em `projeto falas`.

## A fala manda

- A gravação toca inteira: nenhuma palavra cortada, nenhuma trocada, nenhuma fala acrescentada. Cortes só quando o
  cliente pede, com a ferramenta `cortar` (`AGENTS.md`, "Cortar uma gravação"). O vídeo
  segura pelo menos 1,4 s depois da última palavra (com narração: um trecho vazio de 1,4 s no fim, posto antes do fechamento).
- Cada plano começa numa palavra e mostra o que ela diz ("chuva" → chuva na janela, "fila" → gente esperando).
  Nunca uma imagem "parecida" que contradiz a frase.
- Uma imagem por palavra-chave. Numa enumeração, uma por item, na palavra do item. Nunca uma imagem
  genérica sob três coisas ditas.
- Legenda só quando o pedido pede com palavras. Quando pede: todas as frases, no máximo 4 palavras por vez,
  cada palavra no seu tempo, as palavras-chave na cor da marca (2 a 4 por frase, nunca a frase inteira).
  Número falado vira algarismo ("sete vezes" → 7×). O nome da marca escrito como na marca da conta.

## Ritmo

- Um plano a cada 1,5 a 4 s. Nenhum plano passa de 5 s sem um cartão em cima. Nada de tela preta.
- Nada fica parado: toda imagem aproxima devagar (`--aproxima`); a parte nova abre com `--entra soco`.
  Um trecho longo sem nada novo = faltam imagens. O `projeto conferir` só avisa de uma imagem acima de
  9 s: os 5 s você confere.
- No máximo um cartão por vez no meio da tela. Cartão entra na palavra e sai antes da ideia seguinte.

## A prova

- Número na tela só se foi dito ou veio num documento do cliente. A fonte escrita é a que foi dita
  ("segundo pesquisas"); veículo e data só quando o cliente mandou a matéria. Nunca estatística inventada.
- Uma conta com valores inventados para ilustrar diz isso ("Exemplo"); o preço ou o valor que o cliente
  deu (na fala, no pedido, num documento) é dele e vai sem o selo. A moeda é a da fala ou do pedido (R$
  quando nada diz outra), nunca uma nota de dólar de banco de imagens.
- Essas duas são da prova. Um exemplo inventado que o vídeo mostra (uma mensagem, um documento, um
  dado) é de alguém inventado, com nome plausível, e está completo como o de verdade estaria, plausível
  para o assunto do vídeo: os itens, as quantidades e os valores dele são do exemplo, não prova. Nunca
  barra cinza, campo vazio ou só o título no lugar do conteúdo; nunca um selo "Demonstração" ou "Tela
  ilustrativa". Um valor inventado nele leva o "Exemplo" da conta, acima.
- Pessoa pública: as palavras dela num cartão de citação (nome, cargo, onde, quando), nunca a foto dela.

## Imagem

- O "antes" (o problema, o erro, a dúvida) em preto e branco; a cor volta na virada com um clarão.
- Rosto de banco nunca fala por quem grava: frase em primeira pessoa ("eu", "no meu trabalho")
  vai em mãos, objetos, lugares. Pessoa reconhecível nunca parece recomendar o negócio.
- Nada mole: imagem ampliada mais de 1,35× (o `apoio` avisa "AMPLIADO" ao cortar) só com cartão em cima.
- Logo, placa ou marca de outra empresa só quando o pedido é sobre ela (a cerveja que a barbearia
  revende, o aparelho que a loja conserta); fora disso, nenhuma visível no quadro.
- Imagem com crédito obrigatório mostra o crédito enquanto aparece: o `--credito` vem na linha que o
  `apoio` imprime. Não tire. Na resposta, diga que o crédito está na tela.

## Fechamento

- Só a marca da conta: logo, nome, e o chamado que a fala faz, escrito na palavra em que
  é dito ("Link aqui abaixo", "ou no link da bio"). Sem chamado na fala e sem pedido: só a marca.
- Até o fechamento, a tela mostra o que a fala diz: um preço, uma oferta ou uma lista do que se vende
  aparecem quando a fala ou o pedido os trazem, do jeito que eles pedem; a tela nunca acrescenta uma
  oferta que ninguém fez.

## Som

- A voz sempre por cima: a música 12 dB abaixo (`--abaixo 12`), sobe um pouco na virada e no fim, e
  some no último segundo. Música sem "drop" no meio, com o mesmo clima do começo ao fim.
- Efeitos só nas mudanças (seção, cartão, número que pousa, virada, marca): entram junto com cada cartão.
