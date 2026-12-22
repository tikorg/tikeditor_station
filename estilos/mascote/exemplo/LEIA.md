# Exemplo

Uma peça com um slide por pose (base, acenando, comemorando), sem fundo, cada slide com o nome do arquivo.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por midias/base.png --id base --nome Base
projeto midia por midias/comemorando.png --id comemorando
projeto midia por midias/acenando.png --id acenando
projeto peca nova --tipo slides --formato quadrado --nome Mascote --papel mascote --fundo transparente
projeto mudar sl1 nome=base --peca mascote
projeto elemento por --peca mascote --slide sl1 --midia base --x 10 --y 5 --largura 80 --altura 90 --encaixe conter
projeto slide por --peca mascote --fundo transparente --nome acenando
projeto elemento por --peca mascote --slide sl2 --midia acenando --x 10 --y 5 --largura 80 --altura 90 --encaixe conter
projeto slide por --peca mascote --fundo transparente --nome comemorando
projeto elemento por --peca mascote --slide sl3 --midia comemorando --x 10 --y 5 --largura 80 --altura 90 --encaixe conter
frame --peca mascote
projeto conferir
```

As imagens estão em `midias/`: uma tartaruga de lenço laranja, a mesma nas três poses, no acabamento que o cliente recebe.

O `projeto conferir` deste projeto termina sem erros.
