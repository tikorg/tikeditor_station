# Exemplo

Um Reels com a pessoa falando: a frase de abertura palavra por palavra, a foto do assunto em tela cheia, uma conversa no celular e o chamado.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, pela estação de verdade, nesta ordem:

```
projeto midia por entrada/gravacao.mp4 --id g --nome Gravação
projeto falas --midia g --de out-fala.json
projeto peca nova --formato reels --nome Bolo
projeto trecho por --midia g
projeto cartao por --tela destaque --em 'fala:"Seu bolo"' --ate 'fim:"todo mundo"+0.4' --campos '{"frase": "Seu bolo *do seu jeito*", "palavras": true, "fraseEm": "fala:\"Seu bolo\"", "fraseFimEm": "fim:\"todo mundo\"", "tom": "claro", "marca": true}'
projeto midia por midias/bolo.png --nome 'Bolo desenhado'
projeto sobre por --midia bolo --em 'fala:"cada bolo"' --ate 'fim:"com você"+0.3' --entra corte --sai corte
projeto cartao por --tela conversa --em 'fala:"Você manda"' --ate 'fala:"Me chama"-0.2' --lado centro --campos '{"app": "whatsapp", "nome": "Confeitaria", "status": "online", "relogio": "10:12", "mensagens": [{"de": "eu", "texto": "Oi! Quero um bolo de dinossauro para sábado.", "em": "fala:\"Você manda\"", "hora": "10:12"}, {"digitando": true, "em": "fala:\"a gente responde\"", "ate": "fala:\"mesmo dia\""}, {"de": "outro", "texto": "Fazemos sim! Te mando o desenho hoje.", "em": "fala:\"mesmo dia\"", "hora": "10:14"}]}'
projeto cartao por --tela fechamento --em 'fala:"Me chama"' --ate fim --campos '{"forma": "sobre", "botao": "Chama no link da bio", "acao": "whatsapp", "botaoEm": "fala:\"Me chama\"", "toqueEm": "fala:\"link da bio\""}'
projeto conferir
frame --peca bolo --folha
```

A gravação (`g`) ou a narração (`n`) deste exemplo é um arquivo de teste de cor lisa, com a fala escrita à mão: ele não vem na pasta (um exemplo não guarda vídeo). Num pedido, a gravação é a do cliente e a fala vem da transcrição.

As imagens estão em `midias/` (cores lisas ou desenhos de teste, no lugar das fotos de um pedido).

O `projeto conferir` deste projeto termina sem erros.
