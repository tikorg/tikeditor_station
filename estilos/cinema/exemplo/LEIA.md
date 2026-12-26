# Exemplo

Dezoito segundos numa montanha, com a pessoa do clone dentro: ela sobe, a neve cede, a mão segura, ela chega ao alto e diz uma frase.
Sete planos filmados, nenhum com mais de 3 s até a fala, e cada um olha de um lugar diferente.

`projeto.json` é um projeto pronto, para LER como referência: como os planos viram trechos e onde o som entra. Nunca copie para um pedido:
o assunto, os planos e o que acontece em cada um são de quem pediu.

## Como foi montado

O filme em planos (`out/planos.md`), o preço e a resposta dele. Depois, com `plano`: os sete quadros, o rosto refeito nos três em que ele
aparece de perto, uma folha com todos lado a lado, e só então o movimento de cada um. A frase veio de `voz`, e `plano boca` a pôs no último plano.

No projeto, só o pedaço bom de cada vídeo:

```
projeto peca nova --formato reels --nome 'A subida' --id filme --fundo '#05070c'
projeto midia por midias/clipe/1.mp4 --id p1 --nome 'Longe, na crista'
projeto trecho por --midia p1 --de 0.6 --ate 3
projeto conferir
frame --peca filme --folha
```

O vídeo de cada plano entra mudo, menos o da fala. Um som de lugar corre por baixo do filme inteiro, e cada batida tem o som dela no quadro
em que acontece (`banco buscar "<o som>" --tipo efeito`).
