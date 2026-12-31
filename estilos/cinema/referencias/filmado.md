# O plano filmado

A cena inteira nasce como um quadro de filme, com a pessoa já dentro dela, e depois ganha movimento. Nada é recortado nem colado.

| Comando | Para |
| --- | --- |
| `plano preco --quadros <n> --rostos <n> --segundos <n> --fala <n>` | quanto o filme custa. Sem custo, e vem antes de tudo |
| `plano foto "<o quadro>" <x.png> [--pessoa] [--como <quadro.png>]…` | o quadro inteiro; `--pessoa`: quem está nele é a pessoa do clone; `--como`: a roupa, o lugar e a luz de outro quadro |
| `plano rosto <x.png> --saida <pasta> "<olhar, expressão>" [--como <rosto aprovado>]` | o rosto real no quadro pronto (3, abaixo) |
| `plano viva <x.png> "<o que acontece>" <y.mp4> --segundos 3` | o movimento, a parte cara: só de quadro que o cliente já viu e aprovou |
| `plano viva <x.png> "<o caminho da câmera>" <y.mp4> --segundos 5 --ate <z.png>` | uma tomada só, de um quadro até o outro: a câmera dá a volta na pessoa sem corte. O próximo plano começa em `<z.png>` e emenda. Os dois quadros são do mesmo lugar, vistos de ângulos vizinhos (até uns 90°), e os dois já vistos pelo cliente. Diga na descrição para que lado a câmera anda |
| `plano boca <y.mp4> <fala.mp3> <z.mp4>` | a boca diz uma frase feita com `voz`. Só no trecho em que ela fala. O clipe volta cortado no fim da fala: se a cena precisa continuar depois dela, siga com outro plano |

**0. O preço vem antes.** Escreva os planos, faça a conta com `plano preco` (cada quadro, os rostos de perto, os segundos de movimento com meio de
sobra em cada um, os segundos de fala na boca) e mande a ele: o filme em uma linha por cena (`avisar`) e um cartão perguntando se pode, com o valor em créditos. Diga que primeiro saem só as imagens, quanto elas custam, e que o movimento só é gasto depois que ele aprovar.
Termine o turno. Os outros comandos só funcionam depois da resposta dele. Se ele achar caro, corte planos, não qualidade.
A pessoa em cena é só a do clone do pedido. Outra pessoa de verdade, por foto ou vídeo, não entra. O mesmo comando repetido devolve o mesmo resultado sem cobrar; `--nova` faz outro e cobra.

**1. O quadro.** Uma foto por plano, escrita como instrução a um diretor de fotografia, em inglês, nesta ordem: distância e altura da câmera · de que
lado se vê a pessoa · o que ela está FAZENDO · quem está em volta, na frente dela e atrás · o lugar · o tempo e a luz · a sujeira.
Feche com a mesma frase em todos os planos (o mesmo filme, a mesma película, a mesma cor, o mesmo clima): é ela que costura o filme.

**2. A pessoa é um personagem, não um apresentador.** Ela não sabe que há câmera. Ao longo do filme, varie:

| De onde | Serve para |
| --- | --- |
| por cima do ombro, de costas | o que ela enfrenta; o tamanho do mundo |
| de lado, andando, gente passando na frente | ela pertence ao lugar |
| de longe, pequena no meio de muitos | a escala |
| rente ao chão, ela passa correndo | a força |
| de cima | o desenho da multidão, a solidão |
| detalhe: mão, bota, olho, objeto | respirar entre dois planos grandes |
| sem ela | o inimigo, o lugar, a consequência |
| perto, olhar fora da lente | o que ela sente. Uma vez, no momento certo |

Algo sempre passa na frente dela (um ombro, uma lança, fumaça): quem está dentro da cena é coberto por ela.

**3. O rosto é o dela.** `--pessoa` leva a foto real a todo plano em que se vê o rosto. Compare o quadro com a foto antes de seguir: outra pessoa, mais
nova, mais bonita ou mais magra é refazer.
**A careta e o perfil fechado são onde ele se perde**: a foto é de frente e séria, e o resto é inventado. Evite a careta que deforma (grito, dentes cerrados), não a emoção: em três quartos, boca aberta
buscando ar, olhos arregalados e testa franzida não mudam os traços. Grande o bastante para se reconhecer; ou mostre a força pelas mãos, pelas costas, pelo golpe. Dê como referência a
foto real (`--pessoa`) E o quadro do filme em que ele saiu mais parecido (`--como`). Roupa e objeto que continuam de um plano para o outro: dê também o quadro anterior como referência.

**O rosto responde ao que acabou de acontecer.** Quem quase morreu não fica sério: arfa de boca aberta, olhos arregalados, testa franzida, o corpo treme. Antes de cada quadro em que se vê o rosto, escreva no `out/planos.md`: o que ela
viveu nos segundos antes · o que sente AGORA · como isso aparece nos olhos, na boca, no peito e nas mãos. Ponha isso no quadro, no `plano rosto` e no movimento, com palavras fortes: o gerador sempre entrega menos do que se pede.
- Tape o resto do quadro e olhe só o rosto: alguém que não viu o filme diz o que ela está sentindo? "Sério", "concentrado" ou "nada" depois de um perigo é ator frio: refaça.
- O susto não some no corte: no plano seguinte ela ainda respira forte, e vai se acalmando à vista. Leve isso em `out/continuidade.md`, ao lado da sujeira.
- Rosto parecido e frio não serve, rosto emocionado de outra pessoa também não: das tentativas, só entra a que tem os dois.

**Ela continua de um plano para o outro.** O filme é uma história só: o que aconteceu com ela fica nela. Antes do primeiro quadro, escreva em `out/continuidade.md` uma linha por plano:
rosto (sujeira, ferida, suor, gelo: onde e quanto) · barba e cabelo · o que tem na cabeça · roupa · corda, arma, mochila: em que mão, de que lado · o tempo e a luz.
- Uma linha só muda por algo que se VÊ no filme, e o desgaste só cresce: quem se sujou não fica limpo, quem caiu sai com mais neve, mais marca, mais cansaço.
- Ponha a mesma frase do rosto, palavra por palavra, em todo quadro em que ele aparece, e dê em `--como` o último quadro aprovado, também no `plano rosto`: ele cobre o rosto inteiro, e a sujeira some se ninguém disser que ela continua.
- Refez um plano? Confira com o de antes E com o de depois. Um plano novo que não combina com os vizinhos não está pronto, por melhor que seja sozinho.

**A cabeça tem o tamanho certo para o corpo.** É a primeira coisa que se nota em alguém conhecido, e o defeito nasce no QUADRO: câmera perto e de cima, ou lente aberta, aumenta a cabeça e encolhe o corpo; capacete, capuz e óculos em cima aumentam mais.
- Perto, a câmera fica na altura do peito ou dos olhos, de lado ou em três quartos, com os dois ombros e o tronco à vista. De cima, só de longe, com a pessoa pequena.
- Escreva no pedido: "natural proportions, head in true size for the shoulders", e o capacete justo na cabeça.
- `plano` mede a cabeça contra o corpo em cada quadro com a pessoa e em cada clipe. "Cabeça grande": o rosto e o movimento são recusados. Refaça o quadro com outra câmera; trocar só o rosto mantém o tamanho errado. `--assim-mesmo` é só para corpo coberto que enganou a medida, depois de comparar com a foto de corpo dela.
- A medida olha o ROSTO, não o capacete, o capuz nem o cabelo. Com "certa" e capacete largo, a cabeça ainda parece grande: compare o contorno inteiro (capacete e tudo) com os ombros, e refaça se sobrar.
- "Não deu para medir" não é "certo", e o movimento fica parado até você comparar: ponha o quadro ao lado de uma foto dela de corpo e compare a largura da cabeça com a dos ombros. Na dúvida, refaça. Está certo? Repita com `--comparei`.

**Quando o rosto está perto, refaça só o rosto em cima do quadro pronto.** O quadro nasce com um rosto parecido, não com o dela. Primeiro acerte a cena: luz, sujeira na pele, pescoço à vista, cabeça proporcional aos ombros, a cabeça num ângulo que existe no material dela. Depois:

`plano rosto <quadro.png> --saida midias/rosto-<plano> "<para onde olha, a expressão>"`

- Ele usa todas as fotos do clone: acha as nítidas no ângulo do quadro, leva para a luz da cena e cobre só o rosto e o cabelo.
- Faz 3 tentativas porque uma sai igual e outra sai outra pessoa. Abra a `folha.jpg` e julgue nesta ordem: a cabeça tem o tamanho dela no corpo? O pescoço existe? A pele tem a mesma luz e a mesma sujeira do resto? Só depois: é a pessoa das fotos de baixo? Rosto idêntico que não pertence à cena é pior que rosto parecido que pertence.
- **O que cobre os traços apaga a pessoa.** Barba branca de gelo ou de pó, rosto todo sujo, sombra nos olhos, rugas de frio: cada um envelhece e a troca por outra. Decida um grau que deixe os traços à vista, a barba na cor da foto, e mantenha ESSE grau em todos os planos (`out/continuidade.md`): nem mais, nem menos. Escreva-o na expressão.
- **Compare com a foto, não com as outras tentativas.** A melhor de três ainda pode ser outra pessoa. Ponha o rosto ao lado da foto real, do mesmo tamanho, e olhe a largura do rosto, a barba, o nariz, os olhos e a idade: quem a conhece diria o nome dela na hora? Se nenhuma passa, nenhuma entra: mude a expressão, o ângulo ou a distância.
- As medidas pegam cabeça grande para o corpo ou maior que a do quadro, fora do lugar e clara demais. Elas não dizem se é a pessoa: isso é o seu olho.
- Aviso de ângulo: mude o ângulo da cena ou vire o quadro no espelho (se não houver letra nem objeto com lado certo). Insistir inventa outro rosto. Se o clone só tem foto de frente, faça as cenas de perto quase de frente, e diga ao cliente que fotos dele de lado melhoram o próximo filme.
- Aprovado o primeiro, ele vira a referência dos outros planos (`--como`): leva junto o rosto, a roupa e a luz.

Num golpe, diga onde ficam as mãos e o objeto do começo ao fim ("as duas mãos fechadas no cabo o tempo todo, a espada volta para cima"): sem isso o objeto fica solto no ar depois da batida.
**O corpo conta o que o som conta.** Se vai se ouvir fôlego, esforço, frio ou medo, isso tem que ser VISTO no mesmo segundo: boca entreaberta, peito e ombros subindo e descendo, vapor saindo da boca, a mão que treme. Escreva no pedido do quadro (a boca já entreaberta) e no do movimento, com o ritmo. Rosto calmo com som ofegante parece dublagem errada.
No movimento, a cabeça fica no mesmo ângulo do começo ao fim; quem se mexe são os braços, o corpo, a câmera e o mundo.

**4. Todos os quadros antes de qualquer movimento.** O quadro é barato, o movimento é caro. Monte a folha com todos na ordem do filme e passe o `GOSTO.md` nela:
a mesma matéria, ângulos diferentes, a roupa igual, o rosto dela. Refaça os quadros fracos.

**O cliente vê as imagens antes do movimento.** É a hora barata de corrigir, e `plano viva` recusa um quadro que ele ainda não viu.
- Monte o filme inteiro no projeto com os quadros PARADOS, cada um pelo tempo que a cena vai durar, já com a voz, a legenda e a música: ele assiste à história, não a uma lista de fotos.
- Confira tudo antes: o que você não aprovaria não se mostra. Diga em `avisar` que as imagens ainda estão paradas e que é assim mesmo.
- Pergunte com `perguntar` se pode dar movimento ("Pode dar movimento" · "Quero mudar uma cena"), com os créditos que faltam gastar, e termine o turno.
- Ele pediu mudança: refaça só essas imagens (e as vizinhas que deixarem de combinar), troque no projeto e mostre de novo. As que ele já aprovou ficam como estão.
- Ele aprovou: dê movimento a cada quadro e ponha o clipe no lugar da imagem, no mesmo tempo. Nenhuma imagem parada fica por esquecimento.
- Ele disse que não quer ver antes: `--sem-mostrar "<as palavras dele>"`. Pressa sua ou pedido curto não é isso.

O movimento só sai do quadro como a ferramenta gravou: retocado, convertido ou redimensionado, ele é recusado. Defeito no quadro se conserta com outro `plano foto` (`--como` o próprio quadro, dizendo o que muda); cor, grão e retoque ficam para a montagem, em cima do clipe.

**5. O movimento.** Diga o que cada um faz, com peso e reação (escorrega, empurra, respira, olha para trás), e o que a câmera faz: acompanha, treme, é ultrapassada.
Comece no meio da ação. Peça só os segundos que vão ao ar e mais meio. Gente demais fazendo coisas complicadas se deforma: olhe mãos, pernas e rostos quadro a quadro, ponha os rostos ao lado da foto real (o clipe perde a pessoa mesmo quando o quadro estava certo)
e use o trecho bom. De um clipe saem dois planos, se houver corte no meio.

**6. A montagem é de filme.** Planos de 1 a 3 s na ação, um longo para respirar. Corta-se NO movimento. Grão e cor iguais em todos no fim.

**7. Ação é uma sequência, não um gesto.** Um golpe e a pessoa parada depois é pose. Numa luta, perseguição ou fuga:
- Escreva a coreografia antes: quem ataca, como ela responde, o que isso causa, o próximo problema. Cada golpe tem um alvo à vista e uma consequência à vista (o escudo quebra, o homem cai).
- Dois ou três ângulos: perto, para a força no rosto; médio de lado, com o adversário inteiro no quadro; de baixo, avançando. O quadro novo parte do quadro aprovado, que leva junto o rosto, a roupa e a luz.
- Em cada plano, peça a cadeia inteira com os segundos ("empurra, gira, acerta em 1 s, sem parar ergue e acerta de novo em 2 s, já se vira para o próximo"), em velocidade real, sem ninguém parar nem posar.
- Corte no meio do movimento: sai com a espada subindo, entra com ela descendo. O último plano termina com a pessoa ainda em ação.
- Do clipe, use só os trechos bons. Fora: olhar para a lente, golpe em homem caído (ele deixa de ser herói).
- Cada pancada tem o próprio som, no quadro do contato; madeira, corpo e metal soam diferente. A música segue até a última pancada, e só ali se cala.

