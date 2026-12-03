# Exemplo

Três cenas desenhadas coladas, as três no mesmo jeito de desenhar (aqui `chapado`; o de cada vídeo sai do assunto e da marca dele): a fachada (capa), o celular com a conversa, o calendário e a etiqueta.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por entrada/gravacao.mp4 --id g --nome Gravação
projeto falas --midia g --de out-fala.json
projeto peca nova --formato reels --nome Lote --fundo '#14110f'
projeto trecho por --midia g
projeto cartao por --tela cena --em inicio --ate 'fala:"O pedido"' --campos '{"jeito": "chapado", "tom": "escuro", "capa": true, "pecas": [{"tipo": "fachada", "x": 500, "y": 500, "escala": 0.9, "em": "inicio", "placa": "PADARIA", "acendeEm": "fala:\"abre cedo\""}]}'
projeto cartao por --tela cena --em 'fala:"O pedido"' --ate 'fala:"E até"' --campos '{"jeito": "chapado", "tom": "escuro", "pecas": [{"tipo": "celular", "x": 500, "y": 500, "escala": 0.85, "em": "fala:\"O pedido\"", "contato": "Padaria", "mensagens": [{"de": "outro", "texto": "Bom dia!", "em": "fala:\"O pedido\""}, {"de": "outro", "texto": "Quero 20 pães para sexta", "em": "fala:\"chega\""}, {"de": "eu", "texto": "Anotado!", "em": "fala:\"celular\""}]}]}'
projeto cartao por --tela cena --em 'fala:"E até"' --ate fim --campos '{"jeito": "chapado", "tom": "claro", "pecas": [{"tipo": "calendario", "x": 330, "y": 500, "escala": 2.4, "em": "fala:\"E até\"", "paginas": [{"texto": "SEG"}, {"texto": "SEX", "em": "fala:\"sexta\""}]}, {"tipo": "etiqueta", "x": 790, "y": 500, "escala": 1.8, "em": "fala:\"o lote\"", "topo": "LOTE", "texto": "01", "cor": "marca"}]}'
projeto conferir
frame --peca lote --folha
```

A gravação (`g`) ou a narração (`n`) deste exemplo é um arquivo de teste de cor lisa, com a fala escrita à mão: ele não vem na pasta (um exemplo não guarda vídeo). Num pedido, a gravação é a do cliente e a fala vem da transcrição.

O `projeto conferir` deste projeto termina sem erros.
