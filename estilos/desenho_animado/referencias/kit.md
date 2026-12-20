# O kit do desenho (`kit.desenho`)

Tudo dentro de `export function montar(THREE, kit)` em `biblioteca/src/telas/cena3d/cena.js`. Medidas em metros; o
chão é y = 0. O exemplo inteiro (4 lugares, 7 planos, a cidade viva, a noite acesa, as coisas com rosto): `exemplo/cenas/consultorio.js`. O menor
possível:

```js
export function montar(THREE, kit) {
  const D = kit.desenho, cena = new THREE.Scene();
  const mundo = D.mundo(cena, { luz: 'sala', ceu: false, neblina: false, sombra: { centro: [0, 0, -0.5], raio: 5 } });
  cena.add(D.cenario.sala({ largura: 6, fundo: 5, janela: { x: -1.2 }, porta: { lado: 'esquerda', z: 1 } }));
  const elenco = D.elenco(cena), medica = elenco.pessoa({ roupa: 'medica', semente: 3 });
  const cam = D.camera.nova(40);
  return { duracao: 4, planos: [{ de: 0, ate: 4, cena, camera: cam, atualizar(t) {
    D.camera.plano(cam, { pos: [0, 1.5, 3.6], alvo: [0, 1, 0] }, { pos: [0.3, 1.4, 3] }, t / 4, 'lenta');
    mundo.quadro(cam, t, { foco: [0, 1.1, 0], desfoque: 4 });
    elenco.quadro(cam, t, [{ quem: medica, x: 0, z: 0, expressao: 'smile', falando: [[0.5, 2.2]], bracos: { dir: 'acena' }, aceno: 0.5 + 0.5 * Math.sin(t * 12) }]);
  } }] };
}
```

Uma `cena` (um lugar) serve a vários planos: monte o lugar uma vez e mude só a câmera e o elenco em cada plano. Um
vídeo inteiro passa por vários lugares ("Muitos lugares", no fim).

## O mundo

`const mundo = D.mundo(cena, op)`, uma vez por cena. Liga o acabamento do desenho (contorno de tinta, sombra em dois
tons, foco de lente, a cor final do desenho).

| op | o que é |
| --- | --- |
| `luz` | `'dia'`, `'dourado'` (fim de tarde, sombras longas), `'sala'` (o interior de dia: o sol quente, baixo e de lado, do lado da janela, com sombras compridas no chão), `'noite'` (com luzes de perto na cena, o resto escurece e as luzes brilham: `referencias/luz.md`) |
| `sol` | `[x, y, z]`: de onde vem o sol (`[0.6, 1.1, 0.8]`: do alto, da frente, da direita). Num interior de dia (`'sala'`), deixe sem: o sol já vem baixo pela janela; um sol do alto e da frente achata o lugar |
| `sombra` | `{ centro: [x, y, z], raio }`: a área onde a sombra é desenhada; do tamanho do lugar |
| `jeito`, `acentos` | `'fofinho'` ou `'quadro'`: o mesmo lugar em outro desenho ("Os outros jeitos", no fim) |
| `ceu` | `true` ao ar livre (céu em degradê e nuvens); `false` num interior |
| `neblina` | `true`, `false` ou `[perto, longe]` |

No fim de cada `atualizar`, com a câmera no lugar: `mundo.quadro(cam, t, q)`.

| q | o que é |
| --- | --- |
| `foco` | o que fica nítido: `[x, y, z]`, um objeto, ou a distância em metros |
| `desfoque` | quanto o resto borra: 0 (tudo nítido), 3 a 5 num plano médio, 6 a 12 num close |
| `clarao` | 0 a 1: o quadro clareia (um estouro, uma ideia); some em ~0,3 s |
| `tinta` | 0 a 1: o contorno (1) |
| `exposicao`, `brilho` | 1 e 0,2 |
| `luz` | troca a luz neste quadro (o mesmo lugar ao meio-dia e à noite); `corPara` + `corT` (0 a 1): a cor indo para a de outra luz |
| `sol` | `[x, y, z]`: o sol deste quadro (o nascer no fim da avenida, na frente de quem anda) |

`mundo.direcaoDoSol([x, y, z])` muda o sol no meio da cena (o dia virando tarde).

## Os materiais

`D.tinta(cor, { mapa, lados, molhado, brilho })`: o material pintado do desenho (dois tons, contorno; `molhado` de 0 a 1 = o chão ou o vidro que reflete a luz; `brilho` = a peça acende sozinha). Use em toda peça que você
montar. `D.sombras(obj, projeta, recebe)` liga a sombra num grupo; `D.semTinta(obj)` tira o contorno (um vidro, uma
luz). Pinturas prontas para `mapa`: `D.pinturas.parede(cor, forca)` (o reboco; `forca` 2 a 3 = as manchas se leem
de longe), `azulejo(cor, junta)`, `placas(cor)`, `madeira()`, `janela(luz, vista)` (`vista` `'arvores'` ou `'cidade'`),
`calendario(mes, ano)` (mês vazio = só o ano), `diploma()`, `arte(semente)`, `cartaz(cor)`, `relogio(h, m)`, `tela(cor)`.

**Nada liso no quadro.** No celular, uma parede de uma cor só, um chão liso ou um tampo liso parecem vazios, e o
vídeo parece de plástico. Toda superfície grande que aparece leva uma pintura que se lê de longe: o rejunte do azulejo,
as tábuas do chão e da bancada, o tijolo, as pedras da rua, o reboco com manchas (`forca` 2,5). E atrás de quem fala
fica algo cheio (a prateleira de vidros, a janela com a cidade, a estante), nunca a parede vazia.

## O lugar

**Os lugares prontos** (o caminho mais curto para um lugar cheio e bem aceso): `const L = D.lugarPronto(kit, cena,
nome, { hora })`, logo depois de criar a `cena`. Ele põe o chão, as paredes ou os prédios, os móveis, as luzes da hora
e o mundo (não chame `D.mundo` nessa cena).

| nome | o que vem | marcas (`L.marcas`) | câmeras (`L.cameras`) |
| --- | --- | --- | --- |
| `rua` | prédios dos dois lados, calçadas, carros parados, caixas, uma lixeira; de noite, postes, lanternas, janelas acesas e 2 letreiros (`lojas: ['FARMÁCIA', 'BAR']`); o chão molhado. **`antiga: true`**: a rua de antes de 1950 (calçamento de pedra, prédios pintados de tijolo e reboco com venezianas, telhado de ardósia e chaminé, postes de ferro; sem carros; os dois lados da rua fechados por prédios, a câmera pode olhar para qualquer ponta); `L.pecas.predios`, `L.pecas.postes` | `calcada`, `outraCalcada`, `meio`, `porta` | `geral`, `rente`, `alto` |
| `sala` | sofá contra a parede, mesinha, tapete, estante, planta, janela, a TV na parede da direita; de noite, o abajur e a TV acesos | `sofa`, `sofaLado` (sentados), `emPe` | `geral`, `lado`, `perto` |
| `consultorio` | mesa com computador, as duas cadeiras, maca, armário, planta, diploma, relógio; a luminária do teto | `medico`, `paciente` (sentado), `maca` (deitado), `porta` | `geral`, `paciente`, `medico` |
| `farmacia` | prateleiras cheias de caixas, o balcão com o caixa, o letreiro (`letreiro: 'NOME'`), as luminárias do teto | `atendente`, `cliente`, `fila` | `geral`, `atendente`, `prateleira` |
| `laboratorio` | a bancada comprida de madeira, cheia (microscópio, placas de Petri soltas e em pilhas tortas, uma com mofo, frascos de cor, livros, papéis), a barra de azulejo, o chão de tábuas, duas prateleiras de vidros atrás da bancada, a janela com os telhados da cidade (`vista: 'arvores'` troca), a pia com placas sujas, a estante de vidros, quadro, relógio, duas luminárias pendentes; de noite, as pendentes acesas, os frascos brilhando, as janelas da cidade acesas. `calendario: { ano, mes }` põe a folha do calendário na parede (`L.pecas.calendario`), só quando a fala diz uma data (o mês só se ela disser) | `bancada` (atrás dela, de frente), `microscopio`, `frente`, `pia`, `porta` | `geral`, `bancada`, `lado`, `alto`, `pia` |

- A hora: `'dia'`, `'dourado'` (o fim da tarde) ou `'noite'`. Cada hora já tem a luz dela.
- As peças de cada lugar vêm em `L.pecas` para agir: no laboratório, `L.pecas.pilhas` (as pilhas tortas: balançam e
  caem), `L.pecas.mofo` (a placa com mofo; `L.pecas.mofo.userData.mofo` é a mancha, para crescer), `L.pecas.frascos`
  (o líquido, para encher), `L.pecas.placas`, `L.pecas.microscopio`, `L.pecas.lampadas`.
- `L.mundo.quadro(cam, t, { … })` no fim do `atualizar`, como sempre.
- Uma marca vai inteira no item do elenco: `{ ...L.marcas.sofa, quem: ana, expressao: 'smile' }`.
- `L.camera('geral', cam)` dá `{ pos, alvo, fov }` no formato do quadro (em pé ou deitado). Chame dentro do
  `atualizar` e passe ao `D.camera.plano(cam, de, ate, u)`; para andar, vá de uma câmera a outra ou mude o `pos`.
- `L.pecas`: as peças postas, por nome (o táxi para andar, o abajur para apagar: `L.pecas.abajur.luz.intensity = 0`).
- Só esses cinco são prontos. Os outros lugares (o hospital, o parque, a fábrica, a cidade de cima) se montam à mão,
  com as peças abaixo e as luzes de `referencias/luz.md`: uma cidade antiga com `D.cenario.predio` e `poste`, uma
  sala com `D.cenario.sala` e as peças dela, sempre com as pinturas (nada liso). Por cima de um lugar pronto entra o que a história
  pede a mais (`cena.add(...)`).

**As peças prontas** (prédios, ruas, carros, árvores, móveis da casa inteira): `D.pecas(kit, 'cidade')('building-c',
{ x, z, rumo })`. Os nomes e os tamanhos: `referencias/pecas.md`.

**As peças de montar** (`D.cenario`): cada peça nasce na origem, com o pé no chão e a frente para +z:
`peca.position.set(x, 0, z)`, `peca.rotation.y = …`, `cena.add(peca)`.

| peça | opções |
| --- | --- |
| `D.cenario.sala(op)` | `largura` (6), `fundo` (5), `altura` (2,8), `parede` (cor), `reboco` (2,5: as manchas da parede se leem), `piso` (`'madeira'`, `'placas'` ou cor), `teto`, `janela: { x, largura, altura, peitoril, luz, vista: 'arvores'\|'cidade' }`, `porta: { lado: 'esquerda'\|'direita', z, cor }`, `azulejo: true \| { altura, cor, junta, faixa }` (a barra de azulejo nas paredes, até o peitoril). A frente fica aberta para a câmera |
| `mesa(op)` | `largura`, `fundo`, `altura`, `cor`, `corpo`, `computador: true`, `corDaTela`, `papeis: false`, `madeira: true` (a mesa antiga: tampo de tábuas, corpo escuro, gavetas dos dois lados) |
| `prateleira(op)` | a tábua de parede cheia de garrafas, frascos redondos e potes de cores: `largura` (1,6), `cor`, `cheia: false`, `cores`, `semente`. As costas em z = 0: encoste na parede e suba com `position.y` |
| `calendario(op)` | a folha de parede com a data da fala: `ano` (obrigatório) e `mes` só se a fala disser (`{ ano: '1928' }` mostra o ano grande; `{ mes: 'MAR', ano: '2019' }`), `largura`. Nunca invente o mês. O tempo que passa: troque por outro calendário no segundo em que a fala diz |
| `folhinha(op)` | a folhinha de arrancar (o tempo passando): `dia` (o primeiro, 1), `topo` (o mês ou o ano em cima, só se a fala disser), `largura` (0,3). `folhinha.userData.dias(d)` a cada quadro, `d` de 0 em diante: mostra o dia + d e a folha de antes voa e cai (um dia por segundo: `dias(t - 12)`; dez numa passagem: `dias((t - 12) * 6)`). Pendurada pelo prego em y = 0 |
| `teia(op)` | a teia de canto com a aranha (o lugar esquecido): `tamanho` (0,5), `fio` (o quanto a aranha desce, 0,45). Chapada na parede, o canto de cima à esquerda na origem (o canto da direita: `teia.scale.x = -1`). `teia.userData.aranha(k, t)`: `k` de 0 (na teia) a 1 (no fim do fio) |
| `mosca(op)` | a mosca grande de propósito (o cheiro, a coisa velha, o tédio): `tamanho` (0,09). `mosca.userData.voar(t, { centro, raio, pousada })` a cada quadro: dá voltas em oito em torno de onde foi posta; `pousada: true`, parada com as asas tremendo (no nariz de alguém: `centro` = a ponta do rosto) |
| `lousa(op)` | a lousa de giz na moldura: `largura` (1,6), `altura` (0,9). `lousa.userData.escrever(texto, k)` a cada quadro, `k` de 0 a 1: a palavra se escreve sozinha e, inteira, ganha o sublinhado |
| `predio(op)` | o prédio de cidade antiga, pintado: `largura` (6), `andares` (3), `fundo` (6), `tijolo` (true; false = reboco na `cor`), `veneziana`, `telhado`, `porta`, `semente`. A fachada para +z |
| `poste(op)` | o poste de ferro com a lanterna: `altura` (3,4), `acesa` (de noite; a luz da rua é um `D.luz` em cima dele) |
| `cadeira(op)`, `cadeiraGiratoria(op)` | `cor`; assento a 0,46 m |
| `maca(op)` | `comprimento`, `largura`, `altura`, `cor` |
| `armario(op)` | `largura`, `altura`, `fundo`, `cor`, `porta` |
| `planta(op)` | `altura`, `semente`, `cor`, `vaso` |
| `quadro(op)` | `tipo: 'diploma'\|'arte'\|'cartaz'`, `semente`, `cor`, `largura`, `altura`, `moldura`; pendure com `position.set(x, y, z)` |
| `relogio(op)` | `hora: [h, m]`, `raio`, `cor` |

O que não tem peça pronta (um balcão, uma bancada): `new THREE.Mesh(new THREE.BoxGeometry(…), D.tinta('#cor'))`, com
`D.sombras(...)`.

## Os personagens

`const elenco = D.elenco(cena)`, um por lugar. São bonecos 3D: a câmera pode ficar em qualquer lado (de frente, de
lado, de costas, de cima); o corpo fica para onde o `rumo` manda, nunca virado para a lente sozinho.

- `elenco.pessoa({ roupa, semente, pele, cabelo })`: um personagem. Roupas prontas (`D.ROUPAS`): `medica` (jaleco,
  estetoscópio, coque), `medico`, `paciente`, `paciente2` (boné), `senhora` (vestido), `crianca`, `atleta`; ou um
  objeto com `jacket`, `pants`, `boots`, `hair`, `skin`, `jaleco`, `estetoscopio`, `oculos`, `coque`, `dress`,
  `build: 'kid'|'stout'`, `chapeu: 'palha'|'coco'|'cartola'` (com `corChapeu`, `fita`). A troca de figurino no segundo
  da história (as férias, a festa) vai no `quadro`: `chapeu: D.anima.cresce(t, 12)` (o chapéu entra com um "pop"),
  `chapeu: false` (sem ele); nunca `pessoa.chapeu.visible` (ele aparece de um quadro para o outro).
  Quem vive a história tem uma marca que se lê pequena: o cabelo de uma cor que se destaca da pele e da parede, um
  acessório (os óculos, o chapéu, a maleta). A `semente` fixa o rosto: a mesma pessoa em outro lugar = a mesma roupa e a mesma semente
  no elenco daquele lugar.
- `elenco.multidao(n, { roupas, semente })`: `n` pessoas de uma vez (a rua, a plateia, a fila), com roupas e cores
  sorteadas. Devolve a lista; cada uma entra no `quadro` como qualquer personagem. Longe da câmera ficam mais
  simples sozinhas (a multidão de 120 pessoas desenha em ~0,9 s por quadro).
- `elenco.mao(quem, 'dir')` e `elenco.cabeca(quem)`, depois do `quadro`: onde está a mão ou a cabeça no mundo (para
  pôr um objeto montado por você na mão, ou um efeito na cabeça).

A cada quadro, depois do `mundo.quadro`: `elenco.quadro(cam, t, itens, efeitos)`. Quem não está nos itens do quadro
some. Cada item:

| campo | o que é |
| --- | --- |
| `quem`, `x`, `z`, `y`, `escala` | o personagem e onde está (1 = 1,7 m de adulto; `y` sobe: um palco, uma maca) |
| `rumo` | para onde o corpo olha, em graus: 0 = +z (para a câmera de frente), 90 = +x, 180 = de costas |
| `olhaPara`, `olhaCabeca` | `[x, z]`: o corpo inteiro vira para esse ponto; ou só a cabeça (quem conversa olha o outro). `'camera'`: para a câmera deste quadro (o rosto para quem assiste; a cabeça sozinha vira até ~60°). Trocar de alvo: `olhaCabeca: D.anima.passa(t, 32.2, [-3, 1], 'camera')` (vira de um ao outro em 0,3 s) |
| `modo` | `'parado'`, `'andando'`, `'correndo'`, `'sentado'`, `'deitado'`, `'caindo'` |
| `andou`, `direcao`, `passo` | andando ou correndo: os metros andados até `t` (o pé acompanha o chão), para onde anda `[dx, dz]` (vira o corpo, se não houver `rumo`), o tamanho do passo. Por mais de um ponto: `D.anima.caminho` (abaixo), nunca um caminho com cantos feito à mão (o corpo vira 90° num quadro) |
| `assento` | sentado: a altura do assento (cadeira 0,46; sofá ~0,4) |
| `queda` | caindo: 0 (de pé) a 1 (no chão) |
| deitado | de costas, olhando para cima; a cabeça vai para trás do `rumo` (rumo 0: a cabeça para −z, os pés para +z); `y` = a altura da cama (0,5) |
| `expressao` | `neutral`, `smile`, `smile_closed`, `grin`, `laugh`, `shock`, `nervous`, `stern`, `angry`, `relief`, `relief_open`, `dazed`, `pained`, `whistle`, `lick` |
| `trocas` | os segundos em que a expressão troca (uma piscada esconde a troca) |
| `falando` | `[[de, ate], …]`: a boca mexe nesses segundos (os da fala dele em `projeto falas`), a cabeça acena e o braço livre gesticula no ritmo |
| `boca` | uma boca fixa: `dash`, `smile`, `smileWide`, `grin`, `laugh`, `o`, `O`, `frown`, `smirk`, `wave`, `teeth` |
| `olhar`, `virado` | os olhos (−1 a 1) e a cabeça para os lados (−1 a 1) |
| `cabeca`, `acenaCabeca` | a cabeça inclinada de lado e para baixo/cima, em graus (16 = olhando o celular) |
| `bracos` | `{ esq, dir }`, os braços DELE (o esquerdo dele): `solto`, `acena`, `aponta`, `alto`, `mostra`, `cintura`, `queixo`, `segura`, `peito`, `cruzado`, `empurra`, `cabeca` (a mão na cabeça), `comemora`, `boca` (a mão na boca), `frente` (estendido, entregando ou pegando); ou `[x, y, z]` em metros, a mão nesse ponto do mundo (longe demais, o braço estica até onde alcança, apontando para lá). Trocar de gesto: `D.anima.passa(t, em, 'mostra', 'cabeca')` (a mão vai de um ao outro em 0,3 s; trocado num quadro, o braço salta) |
| `chapeu` | o chapéu da roupa: `D.anima.cresce(t, em)` põe com um "pop" (a mão na cabeça junto: `bracos: { dir: D.anima.passa(t, em - 0.3, 'solto', 'cabeca') }`), `false` tira |
| `aceno` | 0 a 1: o vai-e-vem do `acena` (sem ele, acena sozinho) |
| `segura`, `seguraCom`, `seguraEsq` | o que a mão segura (25 objetos): `prancheta`, `celular`, `frasco`, `caneta`, `copo`, `envelope`, `papel`, `livro`, `chave`, `sacola`, `maleta`, `xicara`, `garrafa`, `remedio`, `seringa`, `lupa`, `dinheiro`, `cartao`, `guardachuva`, `flor`, `microfone`, `petri`, `termometro`, `escova`, `maca`; com que mão (`'dir'` ou `'esq'`); um segundo objeto na outra mão |
| `inclina`, `balanco`, `pulo` | o corpo para frente (graus), o corpo de lado (graus), o pulo em metros |
| `gestos`, `vida`, `piscar` | `false` = quieto (sem olhar em volta nem gesticular): só quem dorme ou posa para uma foto. Um close de reação (o susto, o riso) fica vivo: parado, o rosto de perto parece congelado; `false` = nem respirar; `false` = sem piscar |
| `projeta`, `sombraContato` | `false` = sem sombra no chão; `false` = sem a mancha embaixo dos pés |

Um gesto, um objeto ou um modo que não existe dá erro com a lista certa.

**O boneco vive sozinho.** Sem pedir nada, ele respira, balança, troca o peso de uma perna para a outra, olha em
volta, e cada braço livre (sem `bracos` nem `segura` daquele lado) troca de gesto com calma (com `falando`, a cada
~1 s). De longe, tudo isso fica maior, para se ver num plano aberto. O braço que você pede fica no gesto, com uma
ênfase pequena. Por isso, peça só o braço que conta a história (o que segura, aponta, entrega) e deixe o outro livre.
Prender os dois braços sem motivo deixa o boneco duro. Quem segura uma coisa ou olha para ela (`olhaCabeca`,
`virado`) mexe menos a cabeça e não mexe os olhos.

- **O objeto troca de mão** no mesmo segundo nas duas pessoas: até ali, um tem `segura` e o braço em `frente`; dali
  em diante, o outro.
- **O objeto conta a história**: o envelope do exame, o remédio, o cartão, o dinheiro, a seringa. A cada 4 a 6 s
  alguém faz algo com um. Um objeto que não está na lista: monte com `THREE.Mesh` e `D.tinta` e ponha na mão a cada
  quadro (`elenco.mao`), ou use as peças da `casa` (`laptop`, `books`, `cardboardBoxClosed`…).

Efeitos (o 4º argumento): `[{ tipo, x, y, z, w, h, u, cor }]`, `tipo` = `estrelas`, `estouro`, `fumaca`, `nota`,
`anel`, `rangido`, `ideia`; `u` vai de 0 a 1 ao longo do efeito (calcule com o `t`). O `estouro` é uma estrela amarela de
pontas largas com o miolo branco: atrás da cabeça, `w` e `h` de 1,2 a 1,6 m num close. A `ideia` é a lâmpada que pula,
acende com os raios e some: em cima da cabeça, um pouco para o lado, `w` e `h` de 0,4 a 0,6 m, em 1 a 1,5 s.

## As coisas com rosto

Quando a fala fala do que não se vê (o germe, o remédio agindo, o dinheiro indo embora, o coração cansado), a coisa
vira personagem: tem rosto, braços e reage como gente.

- `elenco.coisa({ tipo, tamanho, cor })`: uma coisa. Os tipos (`D.COISAS`): `germe`, `bacilo`, `pilula`, `celula`,
  `gota`, `coracao`, `dente`, `moeda`. O `tamanho` é a altura em metros (cada tipo tem o seu: o germe 0,5).
- `elenco.coisas(n, { tipo, tamanho, semente })`: um bando (o exército de germes), cada um de um tamanho e um tom.
- No `elenco.quadro`, junto com as pessoas: `{ quem, x, y, z, rumo, olhaPara, escala, expressao, trocas, falando,
  boca, olhar, bracos, pulo, estica, gira, inclina, balanco, treme, vida }`. `bracos`: `solto`, `acena`, `alto`,
  `comemora`, `aberto`, `aponta`, `treme` (ou `{ dir, esq }`); `escala: 0` esconde; `estica` achata (−) ou estica
  (+); `treme` de 0 a 1; o germe, o bacilo e a célula flutuam sozinhos.

**O jeito de entrar, sair e agir** (`D.anima`, números do segundo `t` para pôr nos campos ou na peça):

| função | dá | para |
| --- | --- | --- |
| `cresce(t, em, dur)` | 0 → passa do tamanho → 1 | `escala`: entra com um "pop" |
| `some(t, em, dur)` | 1 → incha → 0 | `escala`: sai com um "pop" |
| `quica(t, em, { altura, vezes })` | `{ pulo, estica }` | `...D.anima.quica(t, 4)`: pulos que vão baixando |
| `treme(t, de, ate)` | 0 a 1 | `treme`: o medo, o frio, a raiva |
| `pisca(t, em, vezes)` | sim/não | `escala: D.anima.pisca(t, 7) ? 1 : 0` |
| `voa(t, em, dur, de, para, arco)` | `[x, y, z]` | a coisa (ou o objeto) que voa num arco |
| `cai(t, em, { altura, quiques, voltas })` | `{ y, giro }` | a placa, o livro, a pilha que cai e quica: `p.position.y = base + c.y; p.rotation.z = c.giro` |
| `enche(t, em, dur)` | 0 a 1 | o líquido subindo (`scale.y`), a mancha crescendo (`scale`), a barra enchendo |
| `balanca(t, de, ate, forca)` | radianos | a pilha torta que balança e para, a placa da loja no vento (`rotation.z`) |
| `gira(t, em, dur, voltas)` | radianos | o ponteiro, a tampa, a moeda girando (`rotation.y`) |

Um bando que nasce um a um: `escala: D.anima.cresce(t, 3 + k * 0.05)` para o `k`-ésimo.

**Nada muda de um quadro para o outro.** Dentro de um plano, quem assiste vê um erro quando alguém vira de uma vez, um
braço salta de um gesto ao outro, um objeto ou um chapéu surge, ou a câmera pula. Troque aos poucos, ou troque num corte:

| função | dá | para |
| --- | --- | --- |
| `passa(t, em, de, para, dur)` | de → para em `dur` (0,3 s) | um número (`rumo: D.anima.passa(t, 12, 0, 90)`), um ponto `[x, y, z]`, ou dois gestos (`bracos: { dir: D.anima.passa(t, 11, 'mostra', 'cabeca') }`); `{ graus: true }` no fim vira pelo lado curto |
| (as trocas de alvo) | `olhaPara` e `olhaCabeca` aceitam o `passa` de um alvo para outro | quem chega andando e para vira do caminho para o novo `rumo` com `passa`, nunca num quadro |
| `caminho(pontos, metros, { rumo })` | `{ x, z, direcao, rumo, andou }` | andar por `[[x, z], …]` virando aos poucos em cada canto: `const p = D.anima.caminho(PONTOS, (t - 12.7) * 1.3, { rumo: 0 })`, depois `{ x: p.x, z: p.z, modo: 'andando', direcao: p.direcao, andou: p.andou }`; `{ rumo }` = para onde ela olhava parada (vira dele no primeiro meio metro); a câmera que segue usa o mesmo `p.rumo` |

Um objeto que passa de uma mão para outra: os dois braços vão até o mesmo ponto (`passa` até `[x, y, z]` entre os dois)
e o objeto troca de mão ali, no mesmo lugar da tela. O `CONFERIR` mede cada plano quadro a quadro e diz o segundo de
cada salto.

## A câmera

| função | o que é |
| --- | --- |
| `D.camera.nova(fov)` | a câmera (fov 30 a 46; 22 a 28 num close) |
| `D.camera.trajeto(cam, pontos, u, curva)` | a câmera passa por vários pontos numa curva só: `pontos` = `[{ pos, alvo, fov?, giro? }, …]`, `u` de 0 a 1 ao longo do plano. Ao passar por um ponto, a câmera olha para o `alvo` daquele ponto (um alvo longe no 1º ponto e perto no último: ela vira aos poucos, no caminho). Do céu até a rua, pela janela, em volta da mesa, a grua que sobe |
| `D.camera.segue(cam, alvo, op)` | vai junto com quem anda: `alvo` = `[x, y, z]` dele; `op` = `{ rumo, atras, alto, lado, adiante, olhaAlto }`. `rumo` igual ao dele e `atras` positivo: atrás dele; `atras` negativo (ou `rumo` + 180): na frente, de costas para o caminho |
| `D.camera.orbita(cam, centro, raio, alto, de, ate, u)` | gira em volta de um ponto, de `de` a `ate` graus (0 = no +z): a volta em quem conversa, a revelação de um lugar |
| `D.camera.plano(cam, de, ate, u, curva)` | de `{ pos, alvo, fov, giro }` a outro, em linha: o empurrão num close, a reação. O alvo que troca no meio do plano (a câmera que passa a seguir quem sai andando) vai de um ao outro com `D.anima.passa(t, em, [x, y, z], [x, y, z])`, nunca num quadro |
| `D.camera.tranco(cam, t, em, forca)` | um tranco curto no segundo `em` (a batida forte) |
| `D.camera.respira(cam, t, forca)` | a câmera na mão, bem de leve (num plano que quase não anda) |

`curva`: `'lenta'` (sai e chega devagar; o padrão do trajeto e da órbita), `'suave'`, `'linear'` (velocidade
constante: emende um plano no outro sem frear). Chame a câmera, depois `tranco` e `respira`, depois `mundo.quadro`.

- A câmera nunca atravessa um prédio, um carro ou um personagem: confira os pontos do trajeto na folha.
- **De baixo**: `pos` com y de 0,4 a 0,8 olhando para cima. **De cima**: `pos` alto, `alvo` embaixo. **Pelo ombro**:
  `segue` com `lado` 0,4 e `atras` 1,2 atrás de quem escuta, olhando quem fala.

## As passagens entre planos

No plano que ENTRA: `passagem: 'fusao'` (o plano de antes some devagar por cima do novo, 6 quadros) ou `'clarao'`
(o quadro clareia no corte e volta, ~8 quadros); `{ tipo: 'fusao', dura: 0.3 }` muda o tempo (até 1 s). Sem
`passagem`: o corte seco. Na fusão, o `atualizar` do plano que sai continua rodando além do `ate` dele: deixe a
câmera e o elenco dele seguirem andando pelo `t` (nunca presos no `ate`).

## Muitos lugares

Um vídeo bom passa por vários lugares: cada lugar é uma `new THREE.Scene()` com o seu `D.mundo(...)` e o seu
`D.elenco(...)`, montada uma vez no começo do `montar`; cada plano diz qual (`cena`). A mesma câmera serve a todos.
Gente e carros que andam em vários planos do mesmo lugar: uma função do `t` chamada em cada plano (o exemplo:
`cidadeViva`).

## Os outros jeitos

`jeito: 'fofinho'` (filme 3D de criança) ou `jeito: 'quadro'` (caneta no quadro branco), em cada `D.lugarPronto(…)` ou
`D.mundo(…)`; sem o campo, o traço preto. Um nome errado dá erro com a lista certa. O mundo vem ANTES do elenco: o jeito
escolhe o corpo das pessoas. Tudo deste arquivo vale nos três. O que muda:

| | 3D fofinho | quadro branco |
| --- | --- | --- |
| as peças | `D.tinta` vira material com volume sozinho, e a caixa ganha canto redondo; `tinta` (o contorno) não faz nada | só o contorno; o que tem pintura sai em preto, e a cor viva dela vira cor de caneta |
| a cor | a da peça, um pouco mais quente | `acentos: ['#f0641a', '#1f74dc']`: uma ou duas cores de caneta; a blusa de cada pessoa usa uma delas |
| a luz e o foco | `luz`, `hora`, `foco` e `desfoque` valem | não mudam nada: tudo nítido e sem noite. Quem age se destaca pelo tamanho e pela cor |
| a entrada | | `mundo.quadro(cam, t, { desenha })`, de 0 a 1: as linhas se desenham. `desenha: Math.min(1, (t - 12) / 1.5)` num lugar que entra aos 12 s |
| a cara | `expressao: D.anima.passa(t, 6.3, 'smile', 'shock', 0.2)`: uma vira a outra. `olharY`: −1 para baixo, 1 para cima | igual |

- **A câmera no lugar primeiro**: em cada `atualizar`, a câmera vem antes do `elenco.quadro`, como sempre. Nos dois
  jeitos novos a pose olha para ela.
- **Uma fumaça, um monte macio** montado por você: ponha `userData.nuvem = true` em cada bola. No quadro branco, sai só o
  contorno do monte.
- **As coisas com rosto** (o germe, a pílula) e **os efeitos** (o estouro, as estrelas) ainda não têm desenho próprio nos
  jeitos novos: guardam a forma e a cara do traço preto. Se a história precisa de um, olhe um quadro grande dele antes
  de seguir. Hoje saem assim:
  - no 3D fofinho: a coisa ganha volume e luz macia, com a cara desenhada chapada; o efeito fica com o contorno preto.
  - no quadro branco: a coisa é só contorno, sem cor; `estrelas`, `estouro`, `nota` e `rangido` saem em caneta;
    `fumaca` e `anel` são brancos e só apagam o que está atrás (use o monte macio do item acima).
