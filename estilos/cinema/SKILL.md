# Cinema

## Quando usar

Ajuda quando o pedido quer ver algo que não dá para filmar: um lugar, uma época, uma viagem, uma batalha, um objeto que faz o impossível,
a pessoa dentro de um filme. Serve ao vídeo inteiro ou a um trecho dentro de outro vídeo. Não há cena pronta: cada pedido é um
filme novo, e o assunto é o que a pessoa disse.

## De que o filme é feito: decida antes de tudo

Há dois jeitos de fazer um plano, e o olho percebe na hora quando os dois estão misturados.

| Jeito | Para | Como |
| --- | --- | --- |
| **filmado** | gente, rosto, multidão, bicho, floresta, castelo, rua, comida: o que todo mundo já viu de verdade | a cena INTEIRA nasce como foto de filme, com a pessoa já dentro dela, e ganha movimento: `referencias/filmado.md` |
| **construído** | máquina, nave, espaço, objeto, produto, logotipo, texto, lugar abstrato, o impossível com forma exata | cena em Python para o Blender, filmada por `cinema` (abaixo) |

- **Um filme, uma matéria.** Tem gente de verdade em algum plano? Então tudo em volta dela, e nos planos vizinhos, também tem que parecer
  de verdade. Pessoa real diante de cenário ou de figurante modelado é o pior resultado que existe: vira piada.
- Na dúvida, ponha lado a lado um quadro com a pessoa e um quadro do mundo: parecem tirados pela mesma câmera, no mesmo dia? Se não, refaça
  o mundo, não a pessoa.
- A placa pode não estar disponível (o comando diz). Sem ela, faça tudo filmado; se o pedido só funciona construído, diga isso ao cliente antes de começar.
- Escreva a escolha e o motivo no alto do `out/planos.md`.

## O trabalho, na ordem

0. **A história**, no alto do `out/planos.md`, antes dos planos: o que a pessoa quer · o que a impede · o que isso custa a ela · como ela vence · onde termina.
   Cada passo é VISTO em pelo menos um plano. Tape o som e as legendas e leia só os planos: entre um e o próximo, falta alguma coisa que quem assiste vai
   querer ver? É esse o plano que falta. O esforço é o coração: ganha mais tempo que a chegada, em tentativas que pioram ou quase falham antes de dar certo.
   Pular da queda para a vitória tira a graça da vitória. Se a duração não comporta a história, conte uma história menor ou peça mais tempo; não corte o meio.
   **A abertura é o plano mais trabalhado**: já dentro da ação, algo que a pessoa não esperava ver. **O que a fala diz, a imagem faz**, e com sobra: se ela diz "maior", a coisa cresce diante dos olhos;
   se nada muda na tela, a frase morreu. **O que começa termina à vista**: o que cai chega ao chão, o que é jogado bate, o que abre mostra o que há dentro.
   Ele mandou um vídeo de exemplo? Ponha os quadros dele em folha, plano por plano, e escreva o que cada um tem (o ângulo, a passagem, o que se move, a voz). No fim, o seu ao lado do dele, na mesma ordem.
1. **O filme em planos** (`out/planos.md`). Antes de qualquer código, uma linha por plano: o que se vê, o que ACONTECE, de onde
   a câmera olha e como anda, a luz, a duração, o som, e **como ele vira o próximo**. Um plano sem acontecimento sai. Num filme de
   20 a 30 s: 5 a 8 planos, de 2 a 5 s, um deles o momento que a pessoa vai lembrar (o maior, o mais perto, o mais inesperado).
2. **Olhe imagens reais do assunto antes de modelar** (`pesquisa imagem`): 2 ou 3 por assunto principal. Escreva no plano
   o que faz aquilo parecer de verdade: proporções, materiais, sujeira, a cor da luz. Quem desenha de memória erra a forma.
3. **Uma cena por vez**, da mais importante para a menos. No jeito construído, cada plano é uma pasta `midias/cinema/<plano>/cena.py`. O que dois planos
   mostram igual (o foguete, o castelo) fica num módulo em `midias/cinema/comum/`, copiado para a pasta de cada um.
4. **Prova, olha, conserta** (abaixo) até a cena passar no `GOSTO.md`. Só então o filme dela.
   No jeito filmado, o cliente vê o filme com as imagens paradas e aprova antes de qualquer movimento (`referencias/filmado.md`, 4).
5. **Junte no projeto** com som e legenda, olhe as EMENDAS, e só aí termine.

## A ferramenta

| Comando | Para |
| --- | --- |
| `cinema prova <cena.py> --segundos 0,1.5,3` | uma folha com esses instantes, rápida, em qualidade menor |
| `cinema prova <cena.py> --movimento 2.4` | 8 quadros seguidos: mostra se o que se mexe se mexe bem |
| `cinema filmar <cena.py> --saida midias/<plano>.mp4` | o filme do plano. Mudou a cena: ele refaz tudo |
| `cinema filmar … --so 2.0-3.5` | refaz só esses segundos e aproveita o resto. Só quando a mudança não aparece fora deles |
| `cinema conferir <x.mp4>` | quadro preto, parado, solto, e onde salta |

`--formato em-pe` (padrão), `deitado`, `quadrado`, `feed`. A prova diz os segundos por quadro e os minutos do filme.
O computador tem placa de vídeo boa: a cena sai nele, sem custo. Não tem, ou ela levaria mais de 25 minutos: sai numa placa na nuvem, que é cobrada
por hora inteira, e a resposta diz isso em `onde`. A hora aberta serve a todas as provas e filmes seguintes, então deixe as cenas escritas antes da
primeira prova e use a hora até o fim. Antes de abrir a primeira, avise o cliente (`avisar`) que a cena em 3D tem esse custo a mais.
Filmar demora: um comando filma por até 9 minutos (na nuvem, até uns 50) e guarda os quadros; se a resposta disser `continua`, rode o mesmo comando de novo. Faça a conta antes, filme um plano por vez, e nunca filme uma cena que você não olhou em prova.

## A cena construída

```python
import bpy, math, random
import cinema as C            # C.L, C.A (tamanho), C.FPS, C.arquivo('foto.png')

DURACAO = 4.0                 # segundos; obrigatório, um número escrito aqui
# OBTURADOR = 0.5             # o borrão do movimento; 0 desliga

def montar():                 # monta tudo e anima com chaves; roda uma vez
    cam, alvo = C.camera(lente=28, abertura=2.0)
    C.chaves(cam, 'location', [(0, (0, -14, 1.2)), (4, (1.5, -5, 2.2))])
    C.chaves(alvo, 'location', [(0, (0, 0, 3)), (4, (0, 0, 6))])
    C.treme(cam, .02)
    ...
```

Metros e segundos. `C.chaves(dono, prop, [(t, valor)…], jeito)`: `suave`, `corrido` (passa pelos pontos sem parar), `linear`, `seco`.
`C.camera`, `C.treme`, `C.visivel(ob, de, ate)`, `C.pessoa(png ou pasta)`. O resto é Blender puro (`bpy`, `bmesh`, nós de geometria).
Sorteio sempre com semente (`random.Random(7)`): sem ela, cada filme sai diferente. `def quadro(t)`, se existir, roda a cada quadro.

## Corrigir

É aqui que a cena fica boa. A primeira prova quase nunca está certa, e a primeira versão que a pessoa vê também não.

- **Descreva o que está NA FOLHA, não o que você quis fazer.** Olhe a folha como quem nunca leu o código: o que é isto? Está escuro?
  Parece brinquedo? O assunto se lê em meio segundo? Escreva em uma linha o pior defeito, conserte ELE, prove de novo.
- **O pior primeiro**: 1. não se entende o que é · 2. a luz · 3. o enquadramento · 4. o movimento · 5. o material · 6. o detalhe.
  Detalhe numa cena mal iluminada é tempo perdido.
- **Uma mudança que não melhorou volta atrás.** Guarde a versão boa (`cp cena.py cena_v2.py`) antes de uma mudança grande.
- **A mesma correção não deu certo duas vezes: mude o caminho**, não o número. O jeito de fazer aquilo está errado.
- **Quando a pessoa reclama**, siga `referencias/correcao.md` antes de tocar em qualquer coisa.

## Abra quando precisar

- `GOSTO.md`: a régua. Antes de filmar cada plano e antes de entregar.
- `referencias/filmado.md`: tem gente, bicho ou lugar de verdade no filme.
- `referencias/som.md`: sempre, antes de fazer o som.
- `referencias/correcao.md`: a pessoa pediu um ajuste.
- `referencias/luz-e-material.md`: está feio, escuro, de plástico ou de videogame.
- `referencias/camera-e-passagem.md`: o plano está parado, ou a troca de um para o outro é um corte seco.
- `referencias/tecnica.md`: fumaça, fogo, água, multidão, terreno, espaço, pessoa na cena; e o que mudou no Blender 5.
