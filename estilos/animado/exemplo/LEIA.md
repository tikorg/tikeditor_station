# Exemplo

Um filme de lançamento de 30 s, em pé, sem ninguém na câmera: uma padaria inventada (Padaria Bom Grão) que
passa a receber encomendas pelo WhatsApp. Abre no uso (o pedido se digitando), o nome entra palavra por
palavra, o bloco mostra a ação, a reação e o resultado (a conversa até "Pago!"), o número prova, a frase do
fim acende uma parte, e a marca fecha sozinha. A música cresce no primeiro resultado.

`projeto.json` é um projeto pronto, para LER como referência: que peças, que blocos, que campos. Nunca copie para um pedido: o pedido de cada cliente é outro.

## Como foi montado

Só com a ferramenta, nesta ordem:

```
projeto midia por entrada/trilha.mp3 --id trilha --nome Trilha
projeto peca nova --formato reels --nome Encomendas --id lancamento --fundo '#14213d'
projeto trecho por --vazio 30
projeto cartao por --tela digitado --em 0 --ate 4 --lado centro --campos '{"texto":"Quero 20 pães de queijo pra sexta","digitar":2.2,"largura":80,"corpo":4.4,"fundo":"#ffffff"}'
projeto efeitos digitar c1
projeto cartao por --tela destaque --em 4 --ate 8 --lado centro --campos '{"rotulo":"Apresentando","frase":"Encomendas no *WhatsApp*","palavras":true,"fraseEm":4.4,"fraseFimEm":5.6}'
projeto cartao por --tela conversa --em 8 --ate 15 --lado centro --campos '{"app":"neutro","nome":"Padaria Bom Grão","status":"online","relogio":"07:42","forma":"cheia","mensagens":[{"dia":"Hoje","em":8.2},{"de":"eu","texto":"Quero 20 pães de queijo pra sexta","em":8.6,"hora":"07:42"},{"digitando":true,"em":9.6,"ate":10.6},{"de":"outro","texto":"Anotado! Fica R$ 48,00. Te mando o Pix?","em":10.8,"hora":"07:42"},{"de":"eu","texto":"Pode mandar","em":12,"hora":"07:43"},{"de":"outro","texto":"Pago! Retire sexta às 8h","em":13.4,"hora":"07:43","som":"success"}]}'
projeto cartao por --tela numero --em 15 --ate 21 --lado centro --campos '{"valor":48,"prefixo":"R$","valorEm":16.2,"rotulo":"recebidos antes de assar","sublinha":true}'
projeto cartao por --tela destaque --em 21 --ate 26 --lado centro --campos '{"frase":"Pedido feito. *Pão garantido.*","palavras":true,"fraseEm":21.3,"fraseFimEm":22.6}'
projeto cartao por --tela fechamento --em 26 --ate 30 --campos '{"linhas":[{"texto":"Encomende pelo WhatsApp","em":26.6}]}'
projeto musica por --midia trilha --em 0 --ate 13.4 --volume 40
projeto musica por --midia trilha --em 13.4 --ate 30 --volume 55
projeto conferir
frame --peca lancamento --folha
```

A trilha (`trilha`) deste exemplo não vem na pasta (um exemplo não guarda áudio). Num pedido, a música é a
do cliente ou uma do banco (`referencias/som.md`), e as telas e os nomes são os da conta.

O `projeto conferir` deste projeto termina sem erros e sem avisos.
