# Linha viva: uma coisa de cada vez, em linha fina

Abra quando a fala explica uma ideia e a força está em mostrar UMA coisa por vez, com muito espaço em volta. O desenho é
linha fina, o fundo é quieto e uma cor só, a da marca, aponta o que importa. Um palco cheio de objetos com volume é da tela
`cena`, com um dos jeitos dela. As regras de "Cena cheia" do SKILL.md são daquela tela e NÃO valem aqui: aqui o vazio trabalha.

O filme inteiro é UM cartão, do primeiro ao último segundo, com uma lista de peças. É por isso que uma coisa vira a outra:

`projeto tela nova linha_viva --de estilos/ilustrado/recursos/telas/linha_viva --passo "<…>"`

## Como se pensa o filme

1. **Marque a fala.** Para cada frase: a palavra que manda e a ÚNICA coisa que a tela mostra ali.
2. **O desenho prova a frase.** Fale "sobra coisa" e as coisas voam, ficando só uma. Fale "aumenta a margem" e a margem
   cresce. Se o desenho só enfeita a palavra, troque.
3. **Faça quem assiste participar cedo**: uma pergunta com duas opções lado a lado, a resposta marcada (`certo`) e a outra
   apagando (`opaca` 0.25). Só depois explique por que ela acertou.
4. **Uma coisa nasce da outra.** O mesmo objeto cresce, anda, ganha companhia ou perde. Antes de fazer uma peça nova, veja se a
   que está na tela pode virar ela. Quando a ideia muda mesmo, a velha sai em 0,35 s e a nova já começa a se riscar.
5. **Algo novo a cada 1 a 2 s**, sempre na palavra. Uma parada de até 1 s depois da frase forte é de propósito.
6. **O primeiro quadro já mostra algo grande e se mexe.** Gente parada esperando a fala não segura ninguém: comece pelo
   objeto da história, grande, já virando outra coisa.
7. **O fim continua vivo até o último quadro**: a frase final fica na tela até acabar (sem `saiEm`) e algo em volta dela
   segue andando devagar. Tela parada parece vídeo travado; frase que some antes do fim parece defeito.
8. **A cor da marca em uma coisa por vez**: a palavra da virada, a medida, o certo. Duas coisas coloridas ao mesmo tempo é
   nenhuma.

## O palco

O zero é o MEIO. Em x vai de -540 a 540; em y, de -590 (alto) a 590. O principal mora entre y -480 e 480. Abaixo de
y 500 só mora a legenda. O mesmo filme serve em pé e deitado; `deitado: { x, y, k }` muda só o lugar de uma peça no
vídeo deitado, onde sobra largura. Deitado, o quadro acaba em y -525: um título
acima de -460 sai cortado, então desça-o ou ponha-o ao lado do desenho. E o quadro deitado é largo: o que espera fora da beira em pé
aparece parado no canto. Faça a peça nascer (`em`) só na hora em que entra andando.

## As peças

Toda peça: `tipo`, `em`, `x`, `y`; e, quando precisa, `id`, `dentro` (o id de quem a segura: anda, cresce e some junto), `k`
(tamanho), `giro`, `opaca`, `cor` (`"marca"` ou nada), `saiEm`, `saida`, `passos`.

| tipo | o que é | campos dela |
| --- | --- | --- |
| `traco` | qualquer objeto, desenhado por você | `formas`: [{ d, fino, cheio, cor }], `quadro`: [largura, altura] do desenho, `l`: a largura na tela |
| `icone` | um ícone da biblioteca | `nome`, `l` |
| `caixa` | um cartão, uma janela, um celular | `l`, `a`, `raio`, `tracejada`, `tapa` (esconde o que está atrás), `recorta` (o que mora dentro não passa da beira) |
| `texto` | letra: fina, `*grossa*`, `_grossa na cor da marca_`, `\|` quebra | `corpo`, `alinha`, `peso` |
| `cota` | uma medida com as duas pontas | `l`, `giro`; `nome: "seta"` põe setas |
| `certo` | a bolinha do acerto | `l` |
| `onda` | um anel que abre e some: um toque, uma batida | `l` |
| `ponto` | uma bolinha cheia | `l` |
| `varios` | muitas cópias: pessoas, moedas, produtos | `n`, `forma` (um ícone) ou `formas`, `tam`, `arruma`, `cai` |
| `luz` | um cone de luz de cima | `l`, `a` |
| `grupo` | não desenha: segura as outras | |

`arruma`: `{ "tipo": "grade", "colunas", "dx", "dy" }`, `{ "tipo": "roda", "raio" }` ou `{ "tipo": "pilha", "dy" }`.

**Entra** (`entra`, em `dura` segundos): `desenha` (traço e caixa; já é o normal), `foca` (letra; já é o normal), `embaralha` (a letra
se decifra: para a pergunta do começo), `digita`, `cresce`, `surge`.
**Sai** (`saida`): nada (apaga), `foca` (sobe e desfoca), `perto` (cresce e desfoca), `voa` (sai girando para longe do meio), `corte` (some na hora: uma frase que dá lugar a outra).
**Passos**: `{ em, dura, curva, … }` com o que muda: `x y l a k ky giro opaca grosso cor`, e em `varios` também `arruma` e `forma`.
Curvas: `meio`, `saida`, `entrada`, `mola`, `reta`. `ky` 0 achata o desenho até virar uma linha: é um olho que fecha, uma tampa.
`empurra: 0.008` num grupo é a câmera que chega perto sem parar.

## A legenda (sempre, menos se o pedido disser "sem legenda")

A frase inteira aparece apagada e cada palavra acende quando é dita. Ponha por último, uma só no vídeo todo:
`projeto cartao legenda --campos '{"estilo":"frase","quebra":"pontuacao","porVez":4,"tamanho":44,"altura":0.72}'` (em pé). Deitado, ponha a
legenda de novo sem `altura` (e sem copiar o `y` da outra): ela fica no pé. Nunca escreva a legenda como peça de texto. O texto grande do desenho diz só a palavra da virada: a
legenda já traz a frase.

## O som

`batidas` põe um som em cada coisa que acontece, na mesma palavra: um risco leve quando algo se desenha (`write`), um sopro quando algo
voa ou a cena troca (`whoosh-soft`), um toque quando algo pousa (`pop`), um brilho no certo (`sparkle`). Um por acontecimento, nunca dois juntos.

## Desenhar um objeto

- 3 a 6 formas, na ordem em que a mão faria: o contorno que diz o que é, depois o que o confirma, por último o detalhe (`fino`).
- Em até 100 × 100, com curvas de verdade (`C`, `A`). Feche com `Z` o que é fechado. A linha tem a mesma grossura em qualquer tamanho.
- Olhe o quadro: quem nunca leu o roteiro diz o que é aquilo? Se não, refaça a silhueta; não ponha mais detalhe.
- Um objeto que volta usa as mesmas `formas`.

## Confira na folha, em pé e deitado

- Em cada quadro há UMA coisa que o olho pega primeiro?
- Dá para tirar uma peça sem a frase perder o sentido? Tire.
- As passagens, quadro a quadro (`frame --peca <id> --movimento <de>-<ate>`): alguma coisa pula, ou some sem motivo?
- O que cai ou voa passa por cima da legenda ou de um rosto? Mande para o lado, ou apague antes de chegar lá.
- As duas opções da pergunta se leem num celular? Texto que importa: `corpo` 40 ou mais.
