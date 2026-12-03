# Exemplo

Uma tabela de planos no feed, copiada para stories e quadrado.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto peca nova --tipo slides --formato feed --nome Planos --unica --cores '{"cor1": "#0f766e", "texto": "#111111", "suave": "#6b7280"}'
projeto elemento por --peca planos --texto 'Planos de 2026' --tamanho 96 --peso 800 --cor cor:texto --x 8 --y 8 --largura 84
projeto bloco tabela --peca planos --slide sl1 --abaixo-de el1 --folga 5 --dados '{"colunas": [{"titulo": "Mensal", "preco": "R$ 129", "itens": ["Matrícula R$ 50", "Musculação"]}, {"titulo": "Trimestral", "preco": "R$ 109", "itens": ["Matrícula grátis", "Musculação"]}, {"titulo": "Anual", "preco": "R$ 89", "itens": ["Matrícula grátis", "Musculação e aulas"], "destaque": true}]}'
projeto peca copiar planos --formato stories
projeto peca copiar planos --formato quadrado
frame --peca planos
projeto conferir
```

O `projeto conferir` deste projeto termina sem erros.
