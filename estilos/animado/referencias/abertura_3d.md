# Abertura em 3D: o objeto do negócio, a logo, a luz e o celular, em peças soltas

Abra quando o começo do vídeo tem que parar quem está rolando a tela: um lançamento, uma marca nova, um anúncio. A cena é em
3D e num plano só. **Não é uma vinheta pronta: são seis cenas**, e você escolhe quais entram e em que ordem. Uma só já serve:
a `logo` sozinha, 2 s, abre ou assina qualquer vídeo.

## A ordem do trabalho

1. **O que faz ESTE público parar?** O nome (se já é conhecido ou é bonito), uma pergunta que cabe numa tela, um convite. A
   abertura começa por aí. Se o assunto já tem uma primeira cena mais forte (um preço, um antes e depois), não use abertura.
2. **Que objeto é a cara deste negócio?** Aquele que quem passa reconhece em meio segundo: o pão da padaria, o dente da
   dentista, a tesoura do salão, a chave da imobiliária. É a cena `objeto`, e você monta a peça ("O objeto", abaixo). `tela` e
   `costas` só quando o assunto vive no celular (um app, pedir, marcar, pagar ou falar por ele); `pecas` só quando existe um
   "por dentro" (uma óptica, um conserto). Um celular numa padaria não diz nada: se a sua lista ficou assim, volte ao passo 1.
3. **As falas**: 1 a 3 palavras em cada linha. Leia só elas, em sequência: uma puxa a outra.
4. **A logo.** A da conta entra sozinha. Precisa de fundo transparente; escura, use `logoBranca: true`. Comprida, prefira só o
   símbolo. Sem logo nenhuma, a cena `logo` funciona
   igual: o nome, na fala dela, se forma no vidro (até 12 letras em cada linha).
5. `projeto tela nova abertura_3d --de estilos/animado/recursos/telas/abertura_3d --passo "<…>"`, com as SUAS `cenas`.
6. **O resto do filme** é outra tela, com `--entra corte --sai corte`: `filme_continuo`, `ponto` ou a que o assunto pedir. Se a
   última cena daqui é `luz`, a seguinte começa no MESMO chão claro (`papel`, #f5f5f6; em `filme_continuo`, o campo `chao`).
7. **A música** cresce na cena mais forte, e é ali que bate o tempo (`batida <a música>`).

| `jeito` | O que se vê | Serve para | Mínimo |
| --- | --- | --- | --- |
| `objeto` | a coisa do negócio chega girando e segue virando devagar, com a frase embaixo | mostrar do que se trata, sem explicar | 1,2 s |
| `tela` | a frase na tela do celular; a abrir o vídeo, ela enche o quadro e a câmera recua | uma pergunta, um app, um recado | 1,5 s |
| `costas` | o celular gira e fica de costas, com a frase perto | a resposta, uma virada | 1,5 |
| `pecas` | a lente se abre em peças no ar | "por dentro", detalhe, capricho | 0,7 |
| `logo` | a lente se fecha com a logo dentro, e o nome | apresentar, assinar | 1,7 |
| `luz` | a luz sai do objeto e vira o chão claro da frase | o convite, a passagem para o filme | 1,2 |

A emenda é da tela: do celular para a lente, a câmera entra no vidro; da lente para o celular, sai dele; o objeto cresce do ponto onde a coisa
de antes sumiu girando. Duas cenas iguais seguidas são recusadas, menos dois `objeto` diferentes: um vira o outro.

## O objeto

Monte em `objeto` as partes da coisa, de 2 a 10 quase sempre. A medida é livre: a tela põe a coisa inteira no centro e no
tamanho certo, então só a proporção entre as partes conta. x é a direita, y é para cima, z vem para quem olha.

| `forma` | Campos | Faz |
| --- | --- | --- |
| `torno` | `perfil`: [[raio, altura], …], de baixo para cima; para um pote oco, sobe por fora e desce por dentro | xícara, garrafa, vaso, prato, lâmpada, peso |
| `bola` | `tamanho`: [largura, altura, fundo] | fruta, grão, pétala, cabeça de martelo macia |
| `bloco` | `tamanho`, `canto` (o raio) | livro, caixa, sabonete, tijolo |
| `cano` | `caminho`: [[x, y, z], …], `grosso`, `fino` (a grossura no fim) | alça, haste, pão, mola, cabo, chifre |
| `recorte` | `contorno`: [[x, y], …], a silhueta de frente, `fundo` (a espessura) | dente, folha, chave, coração, estrela |
| `anel` | `raio`, `grosso` | argola, pneu, aliança |

Em qualquer uma: `cor` "#rrggbb"; `acabamento` louca (brilha), fosco, macio, metal, vidro; `em` [x, y, z]; `gira` [x, y, z] em graus;
`emVolta: 8` repete a parte em volta do eixo (`eixo: "z"` de frente, como pétalas; "y" em pé, como dentes de engrenagem). As curvas
já saem lisas: `liso: false` deixa os cantos vivos.

```json
{ "em": 0, "jeito": "objeto", "fina": "Feito", "forte": "à mão", "objeto": [
  { "forma": "bola", "cor": "#e8557a", "acabamento": "fosco", "tamanho": [0.5, 0.85, 0.14], "em": [0, 0.6, 0], "emVolta": 8, "eixo": "z" },
  { "forma": "bola", "cor": "#f6c445", "acabamento": "macio", "tamanho": [0.55, 0.55, 0.3], "em": [0, 0, 0.05] },
  { "forma": "cano", "cor": "#3e8a4a", "acabamento": "fosco", "grosso": 0.05, "caminho": [[0, 0, -0.05], [0.05, -1, -0.1], [-0.08, -2, 0]] }] }
```

Olhe um quadro 1 s depois do começo da cena: quem não leu a frase diz o nome da coisa? Se não diz, falta a parte que a faz ser ela
(a alça da xícara, os cortes do pão, a coroa do dente). Cor escura some neste chão: clareie, ou troque `noite`. Um produto do cliente
que já tem foto pede a foto dele (`produto_em_destaque`), nunca uma imitação aqui.

## Aberturas diferentes

Para ver o tamanho da diferença, não para copiar:

- **Uma feira de orgânicos** (5 s): `objeto` um tomate, `objeto` uma cenoura, `luz` com o convite, e o filme entra nas bancas.
- **Uma dentista** (4 s): `objeto` um dente, `logo` com o nome.
- **Um banco no celular** (4 s): `costas` "sem fila", `tela` com a pergunta de quem vai abrir a conta.
- **Uma marca de óculos** (4 s): `pecas` "cada peça", `logo`. A lente é o assunto.
- **Um estúdio que fecha o vídeo** (2 s, no fim): só `logo`.

## O que não muda

- **A abertura vai até 9 s, cada cena até 4, e a `logo` até 2,8** quando há outra depois: a seguinte começa antes disso, e a última
  até o segundo 7; senão a tela recusa. O resto do vídeo é outra tela.
- **Vídeo de menos de 12 s**: uma ou duas cenas, no máximo.
- **Os sons já vêm**, presos ao segundo de cada cena. Não ponha outros por cima.
- Em pé, a fala fica em cima do celular e embaixo da lente; deitado, ao lado. Olhe os dois: `frame --peca <id> --movimento 0-6`
  e um quadro 1,3 s depois do começo da `logo`, onde ela está inteira.
