# A abertura na batida

Os cortes caem na batida, a música some para uma frase ser ouvida e volta no corte. O que faz ela boa é a sua
escolha dos momentos; as contas são do comando.

## 1. Os momentos

Primeiro, a folha dos melhores instantes, com os clipes na ordem do dia (de 1 a 5 min; rode uma vez):

```
python3 estilos/vlog/recursos/momentos.py entrada/<clipe 1> entrada/<clipe 2> …
```

Abra todas as `quadros/momentos-<n>.jpg`. Cada quadro traz o clipe e o segundo dele: é daí que saem o `de` e o `mostra` de cada
plano mudo, nunca de um segundo que você não viu. Das folhas e das falas, separe em `out/abertura.md`:

- **De 15 a 30 momentos mudos** (uns 12 para cada 10 s de música tocando) que se movem: alguém andando, a onda, a porta abrindo, a comida chegando, um
  gesto, um olhar. Do dia inteiro, de quase todos os clipes: o quarto, o café, o
  carro, a chegada, e só então a praia. De cada um, o segundo em que o movimento já está
  acontecendo. Um plano parado de meio segundo não diz nada.
- **Plano aberto, com alguém fazendo algo**: entra no carro, experimenta o chapéu, paga, ri, se vira. Vê-se a
  pessoa e o lugar. O lugar sozinho (o mar, a comida, a placa da entrada) entra entre um momento de gente e outro,
  nunca dois parecidos. Um rosto colado, uma camisa, um teto ou uma areia vazia não contam nada.
- **De 1 a 5 momentos com som**: uma frase curta e inteira (1 a 4 s) ou uma reação, que se entende sem o
  contexto e dá vontade de ver o resto. Leia a frase sozinha, em voz alta: se precisa de explicação, não serve.
  Ouça se está audível.
- **As frases juntas contam uma historinha**, com começo e fim: procure nas falas um assunto que volta (o preço, o
  medo, a fome, uma aposta). "Se for até 20 reais eu compro" · "Cento e nove" · "Não tinha nada de 20 reais" ·
  "Na volta a gente compra". Frases boas soltas valem menos que três ligadas.
- **A última delas é a melhor**, a piada ou a virada. É ali que a música para por mais tempo.

Ordem: a do dia (acordar, sair, chegar, aproveitar), e as frases nos lugares delas. O comando põe os mudos nessa ordem
pelos números dos clipes, menos os do título. 6 a 12 mudos, 1 com som, 6 a
12 mudos, 1 com som, 2 a 5 mudos para fechar. Não é uma fôrma: siga o que o material tem. Vizinhos mudam de
lugar, de distância e de direção.

## 2. A música

`banco buscar "<clima> upbeat drums" --tipo musica` (num vídeo do YouTube, `--sem-direito`), `banco pegar <n>`,
`projeto midia por <arquivo> --id mus1` e `batida <arquivo>`:

- **Disco ou house alegre, com groove e bumbo marcado**, é a que melhor puxa um dia de passeio (`banco buscar "disco
  house summer groove"`). Trilha de vídeo institucional, com palminha e ukulele, deixa tudo com cara de banco.
- **De 95 a 130 batidas por minuto** é o melhor: cada batida dura perto de meio segundo.
- "ATENÇÃO: a batida desta música é pouco clara", ou o comando dizer que ela é ambígua: pegue outra. Duas ou três tentativas, e se nenhuma serve, faça a
  abertura "No vídeo de hoje"; num Reels de melhores momentos também, e diga na resposta por quê.
- Ela entra onde já está cheia ("cresce em"), nunca na introdução.

## 3. O plano e o comando

Com a peça criada e ainda vazia, e cada clipe usado já como mídia (`projeto midia por`; dos clipes com som,
também `projeto falas`), escreva `out/abertura.json`:

```json
{ "musica": { "midia": "mus1", "arquivo": "entrada/banco/x.mp3" },
  "falas": { "c5": "out/fala-5.json" },
  "titulo": { "texto": "dia", "italico": "de praia", "apoio": "Maceió, dia 2", "planos": 3, "cresce": 2, "pessoa": [1] },
  "planos": [
    { "midia": "c3", "de": 104.2, "mostra": "ela põe o chapéu e ri" },
    { "midia": "c1", "de": 12, "batidas": 2, "mostra": "eles entram na praia" },
    { "midia": "c5", "de": 40.2, "ate": 42.6, "som": true } ] }
```

- `mostra`: quem faz o quê naquele quadro, em poucas palavras. "Areia", "a rua", "ele de lado" não contam nada: troque.
- `de` é o segundo DO CLIPE. Sem `batidas`, uma: quase todos com 1, alguns com 2, nunca todos iguais e longos.
  Num momento com `som`, `de` e `ate` são o começo e o fim da frase na transcrição: ele completa a batida sem
  cortar palavra.
- `mira`, `[x, y]` em % do clipe: o ponto que vai para o meio do quadro (um terceiro número aproxima: `[30, 45,
  1.3]`). Num vídeo em pé com clipe deitado só um terço da largura aparece: diga a mira de todo plano em que o
  que importa não está no meio. Leia o ponto na folha.
- `rotulo`, num plano mudo de 2 batidas: o nome do lugar, pequeno, na chegada ("praia do francês"). Um ou dois na
  abertura, só com o nome que se ouve ou se lê no material. Ele e o título entram com o clique de uma câmera: o comando
  põe, não ponha outro som neles.
- `"fecha": true`, no plano inteiro, só quando a peça acaba ali: o fim escurece e a música some junto.
- `titulo`: `planos` = em quantos planos ele fica; `cresce` = em que plano ele passa de pequeno a grande;
  `pessoa` = os planos em que há UMA pessoa, com espaço em volta da cabeça: ele passa atrás dela ali. Nos outros
  planos, sem ela.

```
python3 estilos/vlog/recursos/abertura_na_batida.py out/abertura.json out/abertura-ops.json
```

Ele acerta o volume das frases entre si e o da música por elas, e diz onde cada corte caiu e onde a música cala.
Um `ATENÇÃO` é para resolver no plano: mude o plano e rode de novo.

**Abra `quadros/abertura.jpg`, a folha que ele faz: cada plano como vai aparecer, já cortado no formato.** É aqui
que a abertura fica boa ou ruim. Troque o segundo ou a `mira` de todo plano com o rosto cortado ao meio, só roupa,
só parede ou banco, tremido, escuro ou igual ao vizinho. Nos planos do título, nenhum rosto na altura dele: o
rosto fica do meio do quadro para baixo, ou é uma vista sem ninguém. Rode de novo e olhe de novo.

Só então rode a linha do `agora:` que ele escreveu (`projeto aplicar …`, com o que faltar antes dela). Para refazer depois de aplicar: `projeto peca tirar <id>`, crie a peça de novo e aplique.

Nunca mude depois o tamanho de um plano da abertura à mão: todos os cortes seguintes saem da batida. Trocar o
momento, sim: `projeto mudar <trecho> midia=… de=… ate=…`, com a mesma duração.

## 4. Confira

- `projeto conferir` sem erros. Nunca `zoom alternar` na abertura: cada plano já é outra imagem.
- O quadro 0 é a capa: o título se lê inteiro? A cabeça na frente dele pode comer uma ponta de letra, nunca uma
  palavra. Comeu? Outro primeiro plano (a pessoa mais longe ou mais baixa), ou sem `pessoa` ali.
- A legenda de cada frase diz o que foi dito? Uma palavra errada: `--trocas`.

## 5. Depois da abertura

Num vlog, a abertura tem de 20 a 25 s, escurece no fim (o comando faz) e o vídeo começa do começo: o próximo trecho é a
primeira cena do primeiro clipe do dia (acordar, o quarto, sair de casa), da primeira frase dela, nunca o clipe mais
bonito. Essa frase é ouvida sem música; a do resto entra depois dela, com `projeto musica por --midia <id> --em <o fim
dessa frase> --abaixa-na-fala`. O lugar e o botão de se inscrever vêm depois dessa primeira frase. Num Reels que é só a abertura, o último momento com som é o fim da
história, os planos depois dele fecham, e o plano leva `"fecha": true`.
