# Exemplo

A logo de um consultório fictício: um comando escreve as 4 peças (horizontal, vertical, ícone, avatar).

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto logo montar --simbolo out-simbolo.svg --nome Prado --complemento Odontologia --fonte Outfit --peso 600 --cores '{"cor1": "#2f5d9e", "cor2": "#e88a3c", "texto": "#1a2433", "escuro": "#111a27"}'
frame --peca logo-prado-horizontal
frame --peca logo-prado-vertical
frame --peca logo-prado-icone
frame --peca logo-prado-avatar
projeto conferir
```

O `projeto conferir` deste projeto termina sem erros.
