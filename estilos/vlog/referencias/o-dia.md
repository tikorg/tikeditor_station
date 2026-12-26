# O dia, depois da abertura

Você escolhe o que se ouve e o que se vê; o comando faz as contas. Ele só serve com a abertura já aplicada (ou com a
peça vazia, se o vlog não tem abertura).

## 1. As falas

Leia as transcrições inteiras e separe em `out/dia.md`, na ordem do dia:

- **De 15 a 25 falas** para cada 2 a 3 min de vlog, de 2 a 6 s cada: a que anuncia ("partiu praia"), a que reage ("tá meio
  forte"), a que informa ("sessenta reais a entrada"), a piada, a conclusão. Frases inteiras. Uma conversa de um minuto
  vira uma ou duas frases dela.
- **As histórias**: o que se quer, o meio, o desfecho ("quero uma bolsinha de até 20 reais" · as lojas · "cento e nove" ·
  "não tinha nada de 20").
- A primeira é a primeira do dia, no primeiro clipe. A última é a conclusão.

## 2. As imagens

`python3 estilos/vlog/recursos/momentos.py entrada/<clipe 1> …` (uma vez; se você já rodou para a abertura, as folhas
estão prontas): `quadros/momentos-<n>.jpg` traz o clipe e o segundo de cada quadro. Só use segundo que você viu.

- **Uma rajada entre uma conversa e outra**, de 3 a 6 imagens: chegar, andar, a comida, a loja, o mar. Outra distância e
  outra direção a cada uma; gente fazendo algo, não só o lugar vazio.
- **Na ordem do dia, sempre.** Depois da abertura não há prévia: a imagem do café só depois que ele chega no café. Dentro
  de um clipe também: a rajada usa os segundos entre a fala de antes e a de depois.
- **`cobre`**: numa fala mais longa, a imagem do que ele conta, por cima, com a voz seguindo. Só de algo que o vídeo já
  mostrou ou está mostrando naquele instante. Se ainda não aconteceu, encurte a fala.

## 3. A música

Outra que não a da abertura, do mesmo clima, de bumbo marcado: `banco buscar`, `banco pegar`, `projeto midia por <arquivo>
--id mus2`. O comando põe ela baixa debaixo da fala e presente nas rajadas, que entram num tempo forte.

## 4. O arquivo e o comando

Cada clipe usado já é mídia (`projeto midia por`). `out/dia.json`:

```json
{ "musica": { "midia": "mus2", "arquivo": "entrada/banco/y.mp3" },
  "falas": { "c1": "out/fala-1.json", "c2": "out/fala-2.json", "c5": "out/fala-5.json" },
  "duracao": 180,
  "inscrever": "Inscreva-se",
  "partes": [
    { "itens": [ { "fala": "c1", "de": 0, "ate": 3.2 }, { "fala": "c1", "de": 19.5, "ate": 21.5 } ] },
    { "rotulo": "Café da manhã", "itens": [
      { "rajada": [ { "midia": "c2", "de": 4.8 }, { "midia": "c2", "de": 23 }, { "midia": "c2", "de": 41, "batidas": 3 } ] },
      { "fala": "c2", "de": 61.7, "ate": 66 } ] },
    { "rotulo": "Partiu praia", "itens": [
      { "acelera": "c5", "de": 92, "ate": 122, "vezes": 8 },
      { "fala": "c5", "de": 186.8, "ate": 189.6, "legenda": true } ] } ] }
```

- `de` e `ate` são segundos DO CLIPE. Numa fala, o começo e o fim da frase na transcrição.
- `duracao`: os segundos que o pedido quer no vídeo inteiro, com a abertura (3 minutos = 180); `null` se ele não diz. Fora
  dela o comando recusa: faltou, entra mais do dia; sobrou, sai a parte que menos acrescenta.
- `rotulo`: o lugar ou a etapa do dia, de 1 a 4 palavras, na parte em que se chega nele (a 1ª, o começo do dia, fica sem). Sem número, preço nem frase.
- `batidas`: 2 se você não disser (perto de 1 s); 3 ou 4 numa vista que merece.
- `acelera`: o trajeto; `vezes` de 4 a 8, para durar de 3 a 5 s.
- `legenda`: quem fala longe do microfone (`fala_dificil.py`). Com as vozes separadas: `"vozes": {"C":"motorista"}`.
- `cobre`: `[{ "midia": "c2", "de": 23, "em": 64, "dura": 2.5 }]`; `em` é o segundo da FALA em que a imagem entra.

```
python3 estilos/vlog/recursos/dia_contado.py out/dia.json out/dia-ops.json
```

`FALTA` = ele não escreveu nada: corrija cada uma no `out/dia.json` e rode de novo. "Aparece antes" é cena fora da hora:
mude a ordem, não troque por outra do futuro. "A mesma câmera falando" é fala longa: encurte. "Falando para a
câmera sem som": na rajada entra o lugar, a comida, as coisas, as pessoas sem falar, nunca a boca mexendo muda.

O zoom das emendas e o volume já saem certos: depois de aplicar, não rode `projeto zoom alternar` nem cale a música.

**Abra `quadros/dia.jpg`**, cada imagem na ordem: troque a tremida, a só de roupa ou de chão, a cabeça cortada, a igual à
vizinha. Só então rode a linha do `agora:`. Para refazer depois de aplicar: `projeto peca tirar <id>`, a peça de novo, a
abertura (`out/abertura-ops.json`) e o dia.
