# O kit do desenho (`kit.desenho`)

Tudo dentro de `export function montar(THREE, kit)` em `biblioteca/src/telas/cena3d/cena.js`. Medidas em metros; o
chão é y = 0; a câmera olha para −z. O exemplo inteiro: `exemplo/cenas/consultorio.js`.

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

Uma `cena` (um lugar) serve a vários planos: monte o lugar uma vez e mude só a câmera e o elenco em cada plano.

## O mundo

`const mundo = D.mundo(cena, op)`, uma vez por cena. Liga o acabamento do desenho (contorno de tinta, sombra em dois
tons, foco de lente, a cor final do desenho).

| op | o que é |
| --- | --- |
| `luz` | `'dia'`, `'dourado'` (fim de tarde, sombras longas), `'sala'` (interior claro), `'noite'` |
| `sol` | `[x, y, z]`: de onde vem o sol (`[0.6, 1.1, 0.8]`: do alto, da frente, da direita) |
| `sombra` | `{ centro: [x, y, z], raio }`: a área onde a sombra é desenhada; do tamanho do lugar |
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
| `luz` | troca a luz neste quadro; `corPara` + `corT` (0 a 1): a cor indo para a de outra luz |

`mundo.direcaoDoSol([x, y, z])` muda o sol no meio da cena (o dia virando tarde).

## Os materiais

`D.tinta(cor, { mapa, lados })`: o material pintado do desenho (dois tons, contorno). Use em toda peça que você
montar. `D.sombras(obj, projeta, recebe)` liga a sombra num grupo; `D.semTinta(obj)` tira o contorno (um vidro, uma
luz). Pinturas prontas para `mapa`: `D.pinturas.parede(cor)`, `placas(cor)`, `madeira()`, `janela(luz)`,
`diploma()`, `arte(semente)`, `cartaz(cor)`, `relogio(h, m)`, `tela(cor)`.

## O lugar

Cada peça nasce na origem, com o pé no chão e a frente para +z: `peca.position.set(x, 0, z)`,
`peca.rotation.y = …`, `cena.add(peca)`.

| peça | opções |
| --- | --- |
| `D.cenario.sala(op)` | `largura` (6), `fundo` (5), `altura` (2,8), `parede` (cor), `piso` (`'madeira'`, `'placas'` ou cor), `teto`, `janela: { x, largura, altura, peitoril, luz }`, `porta: { lado: 'esquerda'\|'direita', z, cor }`. A frente fica aberta para a câmera |
| `mesa(op)` | `largura`, `fundo`, `altura`, `cor`, `corpo`, `computador: true`, `corDaTela`, `papeis: false` |
| `cadeira(op)`, `cadeiraGiratoria(op)` | `cor`; assento a 0,46 m |
| `maca(op)` | `comprimento`, `largura`, `altura`, `cor` |
| `armario(op)` | `largura`, `altura`, `fundo`, `cor`, `porta` |
| `planta(op)` | `altura`, `semente`, `cor`, `vaso` |
| `quadro(op)` | `tipo: 'diploma'\|'arte'\|'cartaz'`, `semente`, `cor`, `largura`, `altura`, `moldura`; pendure com `position.set(x, y, z)` |
| `relogio(op)` | `hora: [h, m]`, `raio`, `cor` |

O que não tem peça pronta (um balcão, uma bancada, uma árvore): `new THREE.Mesh(new THREE.BoxGeometry(…),
D.tinta('#cor'))`, com `D.sombras(...)`.

## Os personagens

`const elenco = D.elenco(cena)`; `elenco.pessoa({ roupa, semente, pele, cabelo })`. Roupas prontas
(`D.ROUPAS`): `medica` (jaleco, estetoscópio, coque), `medico`, `paciente`, `paciente2` (boné), `senhora`
(vestido), `crianca`, `atleta`; ou um objeto com `jacket`, `pants`, `boots`, `hair`, `skin`, `jaleco`,
`estetoscopio`, `oculos`, `coque`, `dress`, `build: 'kid'|'stout'`. A `semente` fixa o rosto.

A cada quadro, depois do `mundo.quadro`: `elenco.quadro(cam, t, itens, efeitos)`. Cada item:

| campo | o que é |
| --- | --- |
| `quem`, `x`, `z`, `y`, `escala` | o personagem e onde está (1 = 1,7 m de adulto) |
| `modo` | `'parado'`, `'andando'`, `'sentado'`, `'caindo'` |
| `andou`, `direcao`, `passo` | andando: os metros andados até `t` (o passo acompanha o chão), para onde anda `[dx, dz]` (de lado vira perfil) |
| `assento` | sentado numa cadeira: a altura do assento (0,46) |
| `expressao` | `neutral`, `smile`, `smile_closed`, `grin`, `laugh`, `shock`, `nervous`, `stern`, `relief`, `relief_open`, `dazed`, `pained`, `whistle` |
| `trocas` | os segundos em que a expressão troca (uma piscada esconde a troca) |
| `falando` | `[[de, ate], …]`: a boca mexe nesses segundos (os da fala dele em `projeto falas`) |
| `boca` | uma boca fixa: `dash`, `smile`, `smileWide`, `grin`, `laugh`, `o`, `O`, `frown`, `smirk`, `wave`, `teeth` |
| `olhar`, `virado` | os olhos (−1 a 1) e a cabeça (−1, 0, 1) |
| `bracos` | `{ esq, dir }`: `solto`, `acena`, `aponta`, `alto`, `mostra`, `cintura`, `queixo`, `segura`, `peito`, `cruzado`. Virado de lado, o braço do lado de trás quase não aparece: o gesto vai no braço da frente |
| `aceno`, `segura` | o vai-e-vem do aceno (0 a 1); o que a mão segura: `prancheta`, `celular`, `frasco`, `caneta`, `copo` |
| `inclina`, `cabeca`, `balanco`, `pulo` | o corpo e a cabeça em graus, o cartão inteiro em graus, o pulo em metros |
| `vida`, `sombraContato`, `projeta` | `false` = sem respirar; `false` = sem a sombra de contato; `true` = sombra de verdade (ao ar livre) |

Efeitos (o 4º argumento): `[{ tipo, x, y, z, w, h, u, cor }]`, `tipo` = `estrelas`, `estouro`, `fumaca`, `nota`,
`anel`, `rangido`; `u` vai de 0 a 1 ao longo do efeito (calcule com o `t`). O `estouro` é uma estrela amarela de
pontas largas com o miolo branco: atrás da cabeça, `w` e `h` de 1,2 a 1,6 m num close.

## A câmera

| função | o que é |
| --- | --- |
| `D.camera.nova(fov)` | a câmera (fov 30 a 46) |
| `D.camera.plano(cam, de, ate, u, curva)` | vai de `{ pos, alvo, fov }` a `{ pos, alvo, fov }` com `u` de 0 a 1; `curva` `'suave'`, `'lenta'`, `'linear'` |
| `D.camera.tranco(cam, t, em, forca)` | um tranco curto no segundo `em` (a batida forte) |
| `D.camera.respira(cam, t, forca)` | a câmera na mão, bem de leve |

Chame `plano`, depois `tranco` e `respira`, depois `mundo.quadro`.
