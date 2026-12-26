# Exemplo

`projeto.json` é um projeto pronto, para LER como referência: cinco planos, a fala de dentro de cada um, a do narrador e os sons.
Nunca copie para um pedido: a história, o personagem e as piadas são de quem pediu.

- **A verdade**: quem promete "já te respondo" para todo mundo.
- **O personagem**: o mascote de uma oficina, que não sabe dizer não. Olho: `abre`.
- **A escada**: ele promete a um cliente · promete o mesmo horário a três · os três chegam juntos, e ele se esconde no carro que ia entregar.
- **A virada**: o carro anda. Era o carro certo, entregue na hora. "Falei que dava."

| Plano | O que se vê | Fala | s |
| --- | --- | --- | --- |
| 1 | perto: telefone no ombro, outro na mão, ele sorri para os dois | ele: "Dá sim! Às dez!" | 3 |
| 2 | de longe: três clientes na porta, o relógio atrás | narrador: "Eram dez." | 3 |
| 3 | rente ao chão: ele entra no porta-malas e puxa a tampa | | 3 |
| 4 | de lado: o carro sai com o rabo dele preso para fora | | 3 |
| 5 | perto: a tampa abre, o dono do carro olha | ele: "Falei que dava." | 3 |

Os quadros dos cinco vieram antes de qualquer movimento. O 3 foi refeito: a porta aberta não aparecia no quadro parado.

No projeto, só o pedaço bom de cada vídeo:

```
projeto peca nova --formato reels --nome 'Dá sim' --id filme --fundo '#101014'
projeto midia por midias/c/1.mp4 --id p1 --nome 'Dá sim, às dez'
projeto trecho por --midia p1 --de 0.2 --ate 2.8
projeto conferir
frame --peca filme --folha
```

O narrador é um trecho de som (`voz "<frase>" --trecho`) e o plano 2 vai por cima dele, no quadro inteiro (`projeto sobre por`).
Os planos em que alguém fala entram com o som deles; os outros, mudos. O corte vem logo depois da última palavra.
