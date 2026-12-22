# A troca de cena: uma fala só, e a cada estalo outra roupa e outro lugar

Abra quando o pedido quer a pessoa mudando de roupa ou de lugar sem parar de falar, no estalo de dedo ou na virada
de uma frase. **O pedido manda**: o que ele diz das cenas vale mais que tudo aqui.

## 1. A gravação

- Uma tomada só, câmera parada, a pessoa sentada ou em pé no mesmo lugar, as mãos à vista. A cada troca ela estala
  os dedos e a mão desce. Falta isso e dá para gravar de novo: diga o que gravar antes de gastar.
- A velocidade é a da gravação. Acelerar, só se ele pedir: a mão e o estalo ficam apressados.
- Tire os silêncios antes (`cortar`). As trocas vêm depois, em cima da peça já cortada.

## 2. Os cortes

`trocar cortes --peca <id>` escreve `dados/cenas/<peça>.json`. Leia a fala de cada cena:

- Um estalo que não é troca (ela só gesticulou): junte as duas cenas numa, com o `ate` da segunda.
- Uma cena vai até 14,2 s. Maior que isso, divida numa virada de frase.
- A que fica como foi gravada tem `cena` vazia e não custa. Um bom vídeo volta para ela pelo menos uma vez: é o que
  mostra que era tudo a mesma gravação.

## 3. A cena sai da fala

A troca só tem graça quando a imagem cumpre o que a pessoa diz. Antes de escrever qualquer cena, faça a lista: a frase
antes do estalo, a frase depois, e o que tem que aparecer.

- **Reclamação e solução**: ela reclama, estala os dedos e diz que está resolvido. A cena que ENTRA no estalo é a
  solução da frase de ANTES dele. "Não tenho roupa" → outra roupa. "Meu escritório é feio" → um escritório bonito.
  "Queria estar num filme" → um personagem de verdade, com figurino e cenário que se reconhecem num segundo (uma época,
  um gênero, um vilão): luz dramática sozinha não é um filme. "Está calor" → praia.
- A solução muda só o que a frase pede: a da roupa muda a roupa; a do escritório muda o lugar. O resto pode ficar da
  cena anterior.
- A mesma cena segue até o próximo estalo, com a próxima reclamação dentro dela. Que a reclamação ainda faça sentido
  ali: quem diz que o escritório é feio não pode já estar num lugar lindo.
- **Fala de câmera ou de ângulo**: a solução é a câmera, não a roupa. Use a do passo 6.
- **Fala de edição** ("meu vídeo é muito amador"): a solução é a edição. A cena fica como foi gravada (`cena` vazia, sem
  custo) e vira a tela dividida da seção 8.
- Nenhuma cena bonita que a fala não pediu.

## 4. Pesquise antes de criar

O que a cena mostra existe (um filme, uma época, um uniforme, um tipo de lugar)? Descubra como é antes de escrever:

1. `pesquisa "<o que é e como é: a roupa, as peças, as cores, o lugar, a luz>"`.
2. `pesquisa imagem "<o que>" --link <a página que tem a foto>` e abra as fotos.
3. Escreva a cena pelo que você viu, peça por peça. O nome sozinho não basta: o que sai é uma ideia parecida.
4. A foto que mostra a roupa, o objeto ou o lugar pode ir em `referencias` (até 3). Nunca a foto do rosto de outra
   pessoa: quem aparece no vídeo é sempre quem gravou.

## 5. Mostre e diga o valor

1. Escreva as cenas em `dados/cenas/<peça>.json` (passo 6), sem rodar nada pago.
2. Mande a lista a ele com `avisar`: a desculpa e o que entra no lugar, curtinho. No cartão ela não cabe, e o que você
   escreve fora do `avisar` ele não vê. Passou de 300 letras, mande em dois. `avisar "Roupa → blazer azul. Uma câmera →
   a câmera anda em volta de você. Escritório feio → escritório de madeira, com plantas."`
3. Só então o cartão (`perguntar`), com o valor em créditos das cenas que mudam: "Faço essas trocas? (uns 9.000 créditos)".
   Mais de um caminho para uma cena, com foto? Ela vira uma pergunta do mesmo cartão.

Termine o turno aí. A troca só roda depois que ele responder; antes disso a ferramenta recusa, sem cobrar.

## 6. Escreva cada cena

Em inglês, uma a três frases, nesta ordem: a roupa inteira (peça, cor, tecido), onde ela senta, o lugar atrás, a luz.
"He wears a dark green zip bomber jacket, zipped up, and black trousers. He sits in a brown leather armchair in a cozy
studio: dark wood slat wall on the left, large plants, a warm floor lamp on the right, warm light."

- **Não escreva nada do microfone nem das mãos** (nem onde ele está): a ferramenta já mantém o que a pessoa segura, na
  mesma mão, como foi gravado. Descrito errado, a mão sai errada em todas as cenas.
- Duas cenas seguidas mudam muito: a cor da roupa e a do fundo. Trocas parecidas não se leem.
- Um capacete fechado pode sair com os olhos à mostra. Se o pedido quer o rosto todo coberto, diga "no eyes or skin
  visible, solid faceplate".
- `camera: "anda"` quando a fala é de câmera ou de ângulo. Um ângulo novo parado não se lê: a câmera tem que andar a cena
  inteira, com algo desfocado perto dela que sai do quadro. "Filmed by a second professional camera on a slider: ONE
  continuous smooth sideways camera move to the right during the whole clip, no cuts and no zoom. At the start a large
  dark round out-of-focus object fills the bottom of the picture in the near foreground; as the camera slides it drifts
  out to the left, the background shifts slowly behind him with real parallax. Shallow depth of field."
- `personagem: true` quando ela vira alguém (um herói, um vilão, uma máscara, uma armadura). Sem isso só a roupa e o
  lugar mudam, e o rosto dela tem que aparecer.
- Ele pediu um personagem famoso: faça o que ele pediu, com a versão que ele quer (qual filme, qual época). Pesquise,
  escreva peça por peça e ponha a foto da fantasia em `referencias`. Se a cena for recusada, tire o nome e deixe a
  descrição.
- Uma silhueta: "completely black studio, one round orange light behind the head". Sem isso a parede aparece.

## 7. Confira

Depois do `trocar --peca <id>`, abra os quadros que ele diz e olhe: a mão continua o gesto de um lado para o outro do
corte? A boca fala? Apareceu letreiro ou marca na cadeira, na roupa ou na parede? O rosto é o dela? Uma cena errada:
mude o texto dela e rode de novo, só ela é paga. Escura: `luz` de 1.2 a 1.5, sem custo.

E leia a fala de novo com os quadros do lado: cada cena mostra o que a frase pediu? A da câmera anda mesmo (olhe o
começo, o meio e o fim dela)?

Só depois ponha a legenda e o resto. A legenda não troca no corte: a frase segue até a próxima palavra. O corte é seco,
sem passagem nenhuma: o estalo é a passagem. Um cartão no fim ("Comenta X") e a legenda
nunca se encostam: termine a legenda onde o cartão entra, ele já traz a palavra, e olhe um quadro do último segundo.

## 8. "Meu vídeo é muito amador": a tela dividida

Quando ele pede tela dividida numa cena, ou quando a frase é de EDIÇÃO ("meu vídeo é muito amador", "não sei editar"): a
solução é a própria edição acontecendo, e se entende em um segundo, sem som. São três coisas, e só elas:

- **em cima**, a pessoa como foi gravada, a cabeça inteira com folga até o alto do quadro (cabelo rente à borda:
  `projeto mudar <trecho> foco=50,42`, menor desce a pessoa), nada por cima do rosto;
- **embaixo**, um trecho de FILME com OUTRAS pessoas, em movimento (homens de sobretudo andando na névoa, uma
  perseguição, um herói na chuva). Nunca ela mesma: a cena trocada dela embaixo mostra o mesmo rosto duas vezes. Nunca um
  escritório, uma cor lisa ou uma câmera parada;
- **na emenda**, no meio e grande, a palavra da reclamação dele riscada e a certa.

Copie, trocando os segundos (E = o estalo que abre a cena, F = o seguinte) e as palavras pelas dele:

```
projeto trecho partir <t> --em E          (a estação acerta o quadro; o segundo novo é o que ela diz)
projeto trecho partir <t novo> --em F
projeto mudar <t do meio> midia=<a gravação original, sem "-cenas"> quadro=emcima
banco buscar "men in long coats walking fog cinematic | film noir street night | movie hero rain"
projeto sobre por --midia <o filme> --em E --ate F --largura 100 --sai corte
projeto cartao por --tela riscada --em E+0.1 --ate F --x 50 --y 50 --campos '{"cor":"marca","riscaEm":E+0.6,"linhas":[
  {"texto":"vídeo","jeito":"apoio","em":E+0.1},{"texto":"Amador","jeito":"riscada","em":E+0.15},
  {"texto":"agora é","jeito":"apoio","em":E+0.75},{"texto":"profissional","jeito":"forte","em":E+1}]}'
projeto mudar <cartão> aparencia.visual=palavras sai=corte
```

- Nada no banco parece filme? Gere: `imagem video "<a cena de cinema, com pessoas inventadas, sem marca nem letreiro>"
  --movimento "<o que anda>" --saida midias/filme.mp4`.
- "Com animações e cards" é isto: a palavra que chega, o risco e a palavra certa. Nenhum outro cartão nem pílula ("Luz de
  cinema", "Fundo desfocado"): eles explicam o que o filme já mostra.
- A legenda, a velocidade, as outras cenas e os outros cartões ficam como estão. Se a cena trocada dessa parte ainda não
  foi feita, deixe a `cena` dela vazia e não gaste.
- Abra os quadros (`frame --peca <id> --segundos …`): logo depois de E, com tudo na tela, o último antes de F e o primeiro
  depois. A cabeça inteira e clara? O filme é de outras pessoas e se mexe? As palavras estão na emenda, grandes? Sobrou
  algo na cena seguinte?
