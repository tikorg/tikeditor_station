# O reel de notícia: a pessoa conta um fato e cada parte dele vira uma cena

Abra quando o jeito escolhido é "Notícia", e quando a fala conta algo que aconteceu: alguém criou, lançou,
descobriu, uma empresa anunciou, um lugar mudou. Vale para qualquer assunto e qualquer negócio.
**O pedido manda**: o que ele diz do ritmo, da legenda, da música ou das imagens vale mais que tudo aqui.

## 1. Descubra de que notícia ela fala

Antes de montar, com a transcrição lida:

1. **Procure a notícia** com os nomes, o lugar e a coisa que a fala diz (quem, onde, o quê, a idade). Os nomes
   saem errados na transcrição: procure também pela coisa ("óculos para cegos feito na Nigéria").
2. **Confira que é a mesma**: o nome, o lugar e a coisa batem com a fala. Duas fontes, quando há.
3. **Diga ao cliente qual achou**, com a fonte, e pergunte se é essa quando ainda dá para perguntar (`perguntar`,
   no mesmo cartão das outras dúvidas): "É a do ônibus elétrico feito em Recife?" (curta: quem ou o quê, e onde). Não dá mais para
   perguntar, ou a dúvida não muda o vídeo: siga e diga na resposta qual notícia usou e de onde veio.
4. **Traga o vídeo de quem fez, antes de montar.** Procure o vídeo oficial da notícia (o canal da empresa no
   YouTube, o post de quem criou, a página que o pedido deu): `pesquisa video "<título> <quem fez>"` acha,
   `pesquisa video <link>` baixa. Veja o que cada trecho mostra e ponha cada um na frase que fala
   dele, em movimento, com o crédito "Vídeo: <quem publicou>".
   Um reel de notícia só de fotos paradas só sai quando a busca não achou vídeo nenhum ou ele não baixou, e a
   resposta diz qual dos dois foi, com o endereço.
5. **E o resto que ela tem de verdade**: a foto da pessoa, a da coisa, o lugar, os números. Uma foto real da
   notícia vale mais que qualquer imagem do banco. O que não tem foto
   (como funciona, onde fica, quanto custa) é cena da biblioteca.
6. **A fala manda no fato.** A fonte diz outra coisa (a idade, o ano)? Na tela vai o que a fala diz, e a
   resposta conta a diferença. Um número que só a fonte tem só entra com a fonte pequena na tela.
   Fonte fraca ou manchete exagerada fica de fora.

## 2. O ritmo

- **Corte a cada 2 a 5 s.** Num reel de 100 s são de 20 a 30 cortes. Nada parado: cada cena tem algo chegando,
  crescendo ou andando na palavra dita.
- **Abre dividido, por 5 a 9 s**: em cima, 3 ou 4 imagens reais da notícia, uma a cada 2 a 3 s; embaixo, a
  pessoa (`quadro=embaixo`), a cabeça inteira à vista. Na emenda, a faixa do título.
- **Depois, revezam**: uma cena em tela cheia (3 a 6 s, a voz continua) e a pessoa em tela cheia (2 a 4 s), com
  um zoom leve diferente a cada volta. Nunca duas cenas do mesmo tipo seguidas.
- **Deitado (YouTube)**: a divisão é de lado, a imagem na metade esquerda e a pessoa na direita
  (`quadro` x 75, l 50, a 100), a faixa no alto (`y=16 tamanho=85`), nunca sobre a
  cabeça, e a legenda embaixo (`y=88`). As cenas claras já se arrumam.
- **Volta a dividir** quando a frase mostra algo por imagem real e a pessoa precisa continuar à vista.
- **Acaba na pessoa**, com o nome dela numa pílula se o vídeo não disse quem ela é, e o chamado que ela fala.

## 3. Qual cena para qual frase

| A fala diz | Tela |
| --- | --- |
| empresas, marcas, produtos ("as gigantes da tecnologia") | `cartoes_foto`, cada cartão na palavra, o `logo` verdadeiro |
| dinheiro ("bilhões", "caro", "barato") | `cartoes_foto` com `dinheiroEm`: `macos` para muito, `notas` para pouco |
| é caro, é para poucos, ninguém alcança | `pedestal`, `cresceEm` nessa palavra |
| quem é a pessoa da notícia | `quem`, com a foto verdadeira dela |
| onde fica | `pais`, o pino na palavra do lugar |
| as partes de uma coisa | `cartoes_foto`, um cartão por parte |
| algo que enxerga, detecta, reconhece | `deteccao`, sobre o vídeo do que é visto |
| GPS, direção, rastreio, alguém avisado | `rota` |
| escala, milhares, no mundo todo | `mosaico` |
| isto contra aquilo, antes e depois | `dois_lados` |
| um número sozinho | `numero` |
| uma conversa, uma mensagem | `conversa` |

**As trocas são corte seco** (`--entra corte --sai corte`): com `esmaecer`, a cena some por cima do rosto da pessoa.
A cena começa já com a 1ª coisa na tela, nunca com o fundo vazio à espera da palavra: se a palavra demora, a pessoa
fica até ela.

As que faltam: as telas da biblioteca (`/work/biblioteca/src/telas/CATALOGO.md`), pela frase. Uma cena por ideia; a mesma tela no máximo
duas vezes, com o conteúdo diferente. Um logo ou uma foto que não veio nunca se inventa.

## 4. A faixa do título e a legenda

- **A faixa**: `projeto cartao por --tela faixa --campos '{"forma":"recorte","texto":"Criou óculos *para quem não
  enxerga*"}'` na emenda, do começo ao fim do trecho dividido. Até 8 palavras que dizem a notícia; as mais fortes
  entre *asteriscos*. Ela fica abaixo da imagem e ACIMA do cabelo: olhe o quadro.
- **A legenda deste jeito**: `estilo: "marcada"`, `porVez: 3`, em `destaques` a palavra que carrega cada
  frase (o nome, o número, o lugar), `y=70` (o peito de quem fala). Na tela dividida ela vai sozinha para
  cima da faixa do título, e nas cenas claras desce e escurece: confira que nunca passa pelo rosto. O pedido diz sem legenda: não ponha.

## 5. O sopro antes do corte

É o som que faz a troca parecer inevitável: um ar que cresce por meio segundo e bate no quadro do corte.

**O primeiro corte, o do gancho, é outro** quando a abertura chama atenção para o que vem: a abertura dividida acaba num suspense que para seco, e a pessoa aparece inteira
(`hook-cut`, uma vez só). Como: `corte-do-gancho.md`. O sopro é das outras trocas.

- `projeto efeito por --nome swell --em <o segundo do corte>`: o `--em` é o CORTE, o som começa antes sozinho.
  `swell-short` nas trocas mais leves.
- As cenas do item 3 já trazem o delas. Ponha à mão nos outros cortes que mudam de assunto: a volta
  para a pessoa numa frase forte, a virada ("mas ainda é um protótipo"), o chamado.
- De 8 a 14 num reel de 100 s, nunca em todos os cortes nem dois a menos de 2 s um do outro.
- Embaixo, uma música só de pulso, baixa (`--abaixo 24`), sem melodia que dispute com a voz.

## 6. Confira

- A folha inteira: a cabeça da pessoa inteira em TODO trecho dividido, sem imagem, faixa ou legenda por cima.
- O quadro logo depois de cada cena: só a pessoa, sem resto do cartão no rosto.
- Cada cena entra na palavra dela, e o que ela mostra é o que a frase diz.
- As fotos são da notícia certa. Nenhuma pessoa do banco no lugar de quem a notícia cita.
- O pedestal, a rota e a detecção são desenhos: nada neles se passa por dado de verdade.
