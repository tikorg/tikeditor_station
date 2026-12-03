# A conta no vídeo: o @, o nome, o logo, a cor

O pedido manda. **Nada da conta fica na tela o vídeo inteiro.** A conta aparece quando o pedido pede, no
momento que ele diz, e no fecho quando a fala faz um chamado.

## O @: só quando foi dado

- O @ entra SÓ quando o pedido ou o `conta/CONTEXTO.md` trazem o @ da conta escrito. Copie exatamente
  como veio.
- Como: a tela `perfil`, no momento em que o pedido manda (ou quando a fala cita a rede):
  `projeto cartao por --tela perfil --em 'fala:"me segue"' --ate 'fim:"me segue"+2.5' --lado embaixo --campos '{"texto":"@academiaipe","rede":"instagram"}'`
- Sem @ dado: não há @. Nunca invente um @ a partir do nome, nem tire de uma imagem: um @ errado manda
  o cliente para outra pessoa.
- Precisa mostrar a conta e não há @ (o aviso de valores ilustrativos, por exemplo): `texto` = o nome da
  conta como está na marca ("Academia Ipê"), `rede: "site"`.
- O nome falado errado na transcrição ("Academia Ipe", "academia e pé") vai em `--trocas` da legenda,
  quando há legenda. Nas peças, o nome é sempre o da marca da conta.

## O logo

- O logo é o da marca da conta (`conta/marca.json`). As telas que mostram a conta (`perfil`, a peça
  `chamado`, a tela `fechamento`) pegam sozinhas.
- Sem logo: um disco com as iniciais do nome, na cor da marca (`monograma: true` na tela `perfil`; a
  peça `chamado` já faz).
- Uma logo feita neste pedido é outra peça do mesmo projeto. Para ela aparecer no vídeo:
  `projeto sobre por --slides <peça da logo> --em <t> --ate <t>`, fora das cenas (a cena cobre o que
  está por baixo).

## A cor da marca

- A cor da marca é a primeira da marca da conta: os números grandes, o funil, a porta da fachada, os
  botões, os destaques. Uma cor muito escura é clareada sozinha no palco escuro.
- Sem cor na marca: a cor neutra da biblioteca. Nunca a cor de outra empresa.
- O resto (o palco, o papel, o vermelho de "erro", o verde de "feito", o dourado das moedas) é do jeito
  de desenhar e não muda com a marca.
