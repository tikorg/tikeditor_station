# Acabamento: o que faz parecer capa de canal grande

Abra antes de montar a primeira capa. As capas que param o dedo têm quase sempre as mesmas cinco coisas: a
pessoa de frente e grande, destacada do fundo; um fundo que não disputa com ela; uma palavra enorme e uma em
destaque; cor forte; um apoio só. Cada capa do pedido usa UMA receita daqui, e duas capas nunca a mesma.

Os valores são pontos de partida (px de um slide de 1080 de largura; x, y e largura em %). Olhe a prévia e
acerte.

## A pessoa

- **O quadro certo**: só um que `rostos` marcou BOM (ela já recortou o quadro e a cabeça saiu inteira, com os
  ombros), o arquivo `midias/rostos/NN.jpg` dela. Se o `recortar` avisa que o quadro corta a cabeça, o recorte
  sai com a borda reta em cima ou de lado: nenhum acabamento conserta, troque de quadro.
- **Grande e apoiada**: `--largura` de 42 a 55, o corpo saindo pelo pé do quadro (o pé do elemento passa de y
  100: a resposta do comando diz "vai de y … a …"; se termina antes de 100, desça ou aumente, e o `projeto
  conferir` avisa). Nunca corte o recorte por conta própria para caber. A cabeça com um terço da altura da capa ou mais. Pode sair um pouco pela lateral.
- **Figurinha**: `--contorno "#ffffff,10"` (8 a 14) e `--sombra "0,0,50,#000000aa"`. É o contorno branco que
  solta a pessoa de qualquer fundo.
- **Luz em vez de contorno** (mais sóbrio): sem contorno, `--sombra "0,0,70,#ffd54a"` (a cor da luz do fundo).
- **Cor de capa**: `--ajuste '{"brilho":106,"contraste":110,"saturacao":122}'`. Pele apagada some no selo.
- A ordem dos elementos é a profundidade: o que entra depois fica na frente.

## O fundo (nunca um quadro cru do vídeo)

Um quadro de vídeo como veio tem coisa demais (um carro, uma placa, gente) e a mesma nitidez da pessoa. Trate
antes de usar, num arquivo novo:

```
ffmpeg -v error -y -i midias/cena.jpg -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,gblur=sigma=7,eq=brightness=-0.10:saturation=1.35:contrast=1.08" midias/fundo-1.jpg
projeto midia por midias/fundo-1.jpg --id fundo-1
```

- **Cena borrada**: a receita acima (`sigma` de 5 a 9: com mais que isso o mar vira uma mancha e o lugar
  some). O lugar ainda se reconhece (o mar, a areia, o verde) e a pessoa e o texto ficam nítidos na frente. Escolha o quadro pelo que diz o assunto: para uma praia, o mar e o céu, não o
  estacionamento.
- **Cena nítida, um lado escurecido**: sem `gblur`, e por cima uma forma do tamanho do quadro com um degradê
  de `#000000d9` (do lado do texto) a transparente (do lado da pessoa).
- **Cor forte**: `--fundo "linear-gradient(135deg, #ffb300, #ff6f00)"` (amarelo, laranja, azul vivo, roxo),
  e atrás da cabeça uma elipse de luz: `--forma elipse` com `--fundo '{"tipo":"radial","paradas":[{"cor":"#ffffffcc","em":0},{"cor":"#ffffff00","em":70}]}'`
  (o transparente em 70, nunca em 100: em 100 a borda da elipse aparece como um disco), uns 70% de largura e
  110 de altura, posta ANTES da pessoa.
- **Escuro com luz**: fundo `#0b1220` e a mesma elipse numa cor (`#2f7bffaa`) atrás da pessoa. Pede texto branco e uma palavra em amarelo.

## O texto

Fontes: Archivo Black, Anton, Montserrat 800/900. Duas a quatro palavras, uma linha por palavra ou par.

- **Uma palavra na faixa**: `--partes '[{"texto":"FAÇA "},{"texto":"TODOS","cor":"#111111","fundo":"#ffe500"}]'`
  com `--raio 6`. A faixa é para a palavra que carrega a ideia. Só uma por capa.
- **A linha inteira numa faixa**: `--texto "PRAIA DO FRANCÊS" --cor "#ffffff" --fundo-do-texto "#111111" --raio 8`
  (num texto a faixa é `--fundo-do-texto`; `--fundo` é de uma forma).
- **Duas cores**: a linha principal numa cor que grita (`#ffe500`, `#ff3b30`, `#22c55e`) e a outra branca.
  Num fundo com detalhe: `--contorno "#000000,10"` e `--sombra "0,8,0,#000000"` (sombra dura, sem borrão).
- **Inclinado**: `--rotacao -3` (de -5 a 5) no bloco do texto. Dá energia; numa capa sóbria, reto.
- **A faixa cabe no quadro**: a resposta do comando diz em quantas linhas o texto ficou e até onde vai. Uma
  palavra que quebrou no meio ("MACEI" e "Ó" embaixo) ou uma faixa que sai pela lateral: diminua o `--tamanho`
  ou aumente a `--largura` antes de olhar o quadro.
- **Tamanhos com hierarquia**: a palavra principal 1,6 a 2,2 vezes maior que a outra linha ("MACEIÓ" em 190,
  "PRAIA DO FRANCÊS" em 96 numa faixa embaixo). Duas linhas do mesmo tamanho leem como um título de slide.
- **Texto atrás da cabeça**: a palavra enorme (`--tamanho 250` ou mais, `--x 4 --largura 92 --alinhamento
  centro`) posta ANTES da pessoa: a cabeça cobre o meio dela e ela ainda se lê. A segunda linha entra DEPOIS da
  pessoa, no pé, por cima do peito, terminando antes de x 84 (o canto de baixo à direita é da duração do vídeo).
  É a capa com mais profundidade; pede palavra curta (até 8 letras). O `projeto conferir` diz quanto da palavra
  a pessoa cobre: olhe a prévia. Só a palavra enorme pode ir atrás; um texto menor coberto pela pessoa é erro.
- **Cartão**: o texto preto dentro de um retângulo branco (`--forma retangulo --raio 28 --sombra
  "0,18,40,#00000066"`), levemente girado, com a pessoa do outro lado. Bom para uma frase de 3 a 5 palavras.

## O apoio (um só)

- Uma seta (`--icone arrow`, grande, `--traco 3`, girada para apontar o assunto) na cor que grita.
- Um número grande num disco (`--forma elipse` + o texto por cima).
- Um objeto do assunto recortado (`recortar --objeto`), com o mesmo contorno de figurinha da pessoa.
- Nunca: botão de play, logo de rede social, notificação ou tela falsa de aplicativo (`GOSTO.md`).

## Três receitas inteiras

1. **Figurinha na cena**: fundo "cena borrada"; a pessoa à direita com contorno branco; à esquerda a palavra
   principal em amarelo com contorno preto e, embaixo dela, a segunda linha branca numa faixa escura, tudo
   girado -3.
2. **Palavra atrás**: fundo "cor forte" com a luz; a palavra principal branca enorme atrás da cabeça; a pessoa
   no centro, grande, sem contorno e com sombra; a segunda linha no pé, na frente, numa faixa preta.
3. **Cartão**: fundo "escuro com luz"; a pessoa à esquerda com a luz da cor do fundo; à direita o cartão branco
   girado 3 com o texto preto e uma palavra na faixa amarela; uma seta do cartão para a pessoa.

## O que estraga

- Rosto de perfil, neutro ou de óculos escuros (troque o quadro: `rostos`).
- Cabeça solta com o pescoço esfumado ou escurecido, ou cortada reta em cima (troque o quadro; nunca mexa no recorte).
- Quadro cru do vídeo de fundo, com objetos que não são do assunto.
- Duas linhas do mesmo tamanho, as duas só com contorno preto: é a capa que todo iniciante faz.
- Degradê escuro nas bordas para "dar leitura": escurece a capa inteira e não separa nada.
