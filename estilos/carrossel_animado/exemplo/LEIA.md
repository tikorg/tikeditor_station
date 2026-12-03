# Exemplo

Um reel de 15 s, em pé, sem ninguém na câmera e sem narração: o carrossel de uma padaria inventada (Padaria
Aurora, 3 slides) passando na revelação. A pergunta abre, o disparo traz a virada, cada slide é uma foto que
sai da câmera e revela, e o vídeo acaba no último slide, que já é o fechamento da marca (por isso não há
`marcaEm`).

`projeto.json` é um projeto pronto, para LER como referência: que peças, que cartão, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

O carrossel (`pao`) é o do exemplo da skill `carrossel`, montado como o `LEIA.md` dela diz. Depois, só com a
ferramenta, nesta ordem:

```
projeto peca nova --formato reels --nome 'Pão em reel' --id pao-reel
projeto trecho por --vazio 15
projeto tela nova mundo --de estilos/carrossel_animado/recursos/telas/mundo
projeto cartao por --tela mundo --em 0 --ate 15 --lado centro --campos '{"mundo":"revelacao","peca":"pao","gancho":"Seu pão endurece *no dia seguinte?*","virada":"3 cuidados *simples.*","viradaEm":2.3,"slides":[{"slide":"sl1","em":3.9},{"slide":"sl2","em":7.6},{"slide":"sl3","em":11.3}],"tom":"claro"}'
projeto conferir
frame --peca pao-reel --folha
```

Este exemplo não tem música (um exemplo não guarda áudio). Num pedido ela entra sempre, do cliente ou do banco
(`referencias/mundos.md`, "O som"), com `projeto musica por --midia <id> --em 0 --ate 15 --volume 45`.

Num trecho de outra peça (alguém falando e, dos 20 aos 32 s, as dicas no projetor), a peça já existe: só
`projeto tela nova mundo --de …` e o cartão com `--em 20 --ate 32`, e todos os tempos dos campos somados de 20.
