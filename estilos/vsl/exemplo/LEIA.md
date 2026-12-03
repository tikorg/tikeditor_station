# Exemplo

Um trecho de venda: os capítulos (UM cartão do começo ao fim: o trilho no alto e a pílula de cada capítulo), a frase-chave, a prova em tela cheia, os passos um por vez, a oferta, a garantia e a chamada. O capítulo "A prova" abre com a lâmina (uma tela cheia abre o capítulo sozinha, sem pílula); no capítulo "A solução" a lista entra depois da pílula (`+1.7`: a pílula fica 1,7 s). O exemplo é curto de propósito (35 s, 3 capítulos de poucos segundos) só para mostrar os blocos: num pedido, capítulos são para um vídeo de 2 minutos ou mais, e um capítulo de menos de 8 s não é um capítulo.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por entrada/gravacao.mp4 --id g --nome 'Gravação'
projeto falas --midia g --de out-fala.json
projeto peca nova --formato reels --nome Venda
projeto trecho por --midia g
projeto cartao por --tela capitulos --em inicio --ate fim --campos '{"itens": [{"titulo": "O problema", "em": "inicio"}, {"titulo": "A prova", "em": "fala:\"Oito em cada\""}, {"titulo": "A solução", "em": "fala:\"Funciona assim\""}]}'
projeto cartao por --tela destaque --em 'fala:"Você perde"' --ate 'fim:"fica sabendo"+0.3' --campos '{"frase": "Você perde cliente *toda semana*", "palavras": true, "fraseEm": "fala:\"Você perde\"", "fraseFimEm": "fim:\"toda semana\""}'
projeto cartao por --tela lamina --em 'fala:"Oito em cada"-0.2' --ate 'fim:"responde primeiro"+0.6' --sai corte --campos '{"tipo": "prova", "titulo": "Quem responde primeiro vende", "numero": 8, "sufixo": " em 10", "numeroEm": "fala:\"compram\"", "detalhe": "clientes compram de quem responde primeiro", "fonte": "Fonte: dito pelo cliente no vídeo"}'
projeto cartao por --tela lista --em 'fala:"Funciona assim"+1.7' --ate 'fim:"os resultados"+0.5' --campos '{"umPorVez": true, "marca": "numero", "itens": [{"texto": "Organiza o atendimento", "em": "fala:\"organiza\""}, {"texto": "Treina a equipe", "em": "fala:\"depois treina\""}, {"texto": "Acompanha os resultados", "em": "fala:\"por último\""}]}'
projeto cartao por --tela lamina --em 'fala:"o plano"-0.3' --ate 'fim:"de acompanhamento"+0.5' --sai corte --campos '{"tipo": "oferta", "titulo": "O que você recebe", "itens": [{"texto": "O plano de atendimento", "em": "fala:\"o plano\""}, {"texto": "O treinamento da equipe", "em": "fala:\"o treinamento\""}, {"texto": "30 dias de acompanhamento", "em": "fala:\"trinta dias\""}]}'
projeto cartao por --tela selo --em 'fala:"São sete dias"' --ate 'fala:"Clica no botão"-0.2' --campos '{"texto": "7 dias de garantia", "icone": "check"}'
projeto cartao por --tela fechamento --em 'fala:"Clica no botão"' --ate fim --campos '{"forma": "sobre", "botao": "Fala com a gente", "botaoEm": "fala:\"Clica no botão\"", "toqueEm": "fala:\"fala com a gente\""}'
projeto conferir
frame --peca venda --folha
frame --peca venda --segundos 8.3,9.2,13.6
```

A gravação (`g`) ou a narração (`n`) deste exemplo é um arquivo de teste de cor lisa, com a fala escrita à mão: ele não vem na pasta (um exemplo não guarda vídeo). Num pedido, a gravação é a do cliente e a fala vem da transcrição.

O `projeto conferir` deste projeto termina sem erros.
