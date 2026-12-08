# O objeto de verdade em 3D

Quando o vídeo é sobre UMA coisa que existe (aquele carro, aquela cafeteira, a cadeira do salão, o tênis da loja), o
objeto exato entra na cena como um arquivo 3D, e o estúdio desenha só o que vai dentro e em volta dele. Só vale quando
há um arquivo `.glb` do objeto em `public/telas/cena3d/modelos/` do projeto: você o cria com `imagem 3d` ("Como conseguir o
arquivo do objeto"). Nunca chame `kit.modelo` com um arquivo que não está lá: a cena para com o erro.

**O cliente que nomeia um objeto quer reconhecer ESSE objeto.** Um carro, uma câmera ou um tênis feitos de caixas e
cilindros não são ele. O arquivo 3D é o lado de FORA; o que o vídeo mostra por dentro (o motor, as lentes, a
caldeira) você desenha com as formas do estúdio DENTRO dele, com o corpo de vidro (`kit.modelo.vidro`): um não
substitui o outro. Então, com um objeto nomeado, sempre procure as fotos e crie o arquivo primeiro. Desenhar o objeto
inteiro com formas só quando não há fotos de todos os lados do mesmo objeto (depois de procurar), e a resposta diz
isso. Economizar não é motivo.

A exceção é o produto redondo do cliente com uma foto só (um frasco, um pote, uma bisnaga, uma lata): a forma dele é
um torno e o que faz ele ser ele é o rótulo. Esse você desenha, com o rótulo copiado da foto ("O produto redondo de uma
foto só", abaixo), sem pedir mais fotos.

## O produto redondo de uma foto só

Um frasco de sérum sem o rótulo é um frasco qualquer: o cliente não reconhece o produto dele (medido em 2026-12-07:
o frasco liso, com o nome escrito solto no ar, foi o defeito do vídeo). Com uma foto da frente:

1. **Meça a foto.** `fontes grade entrada/<foto>` dá a régua: a largura e a altura do corpo, onde começa o ombro, o
   colar, a tampa ou o bulbo, e onde o rótulo começa e acaba. Escreva as medidas com a largura do corpo = 1.
2. **Desenhe o rótulo inteiro, copiando a foto**, numa imagem: a largura é a volta (π × a largura do corpo), a altura
   é a do rótulo, na mesma escala (o rótulo de 1,16 num corpo de 1: 2708 × 1000 px). A frente no meio da imagem.
   Copie cada texto com as palavras, a ordem, o tamanho, a cor e o lugar da foto, as linhas e os ícones; a fonte mais
   parecida com `fontes comparar`. Python com Pillow (`/opt/venv/bin/python`; o arquivo de uma família:
   `fc-match -f '%{file}' 'Montserrat'`, ou `fontes usar Montserrat`, que copia o arquivo e diz onde; numa fonte variável `fonte.set_variation_by_axes([700])` dá o peso).
   Salve em `biblioteca/public/telas/cena3d/texturas/rotulo.png`. Atrás (o que a foto não mostra), texto pequeno ou
   nada. Abra a imagem ao lado da foto: as mesmas palavras, na mesma ordem, legíveis.
   Não recorte o rótulo da foto: ele sai torto (a foto é inclinada e o rótulo curva), com o vidro nos cantos e a luz
   da foto (medido em 2026-12-07).
3. **Monte o frasco** com as medidas (`kit.forma.torno`), e o rótulo num cilindro um fio maior que o corpo, com a
   imagem por `kit.textura` (a largura da imagem dá a volta a partir de `thetaStart`; `Math.PI` põe o meio da imagem
   de frente para a câmera em +z):

```js
const corpo = new THREE.Mesh(kit.forma.torno([[0, 0], [0.49, 0], [0.5, 0.03], [0.5, 1.38], [0.45, 1.47], [0.2, 1.5], [0, 1.5]]), kit.material.plastico(0x1f5fae));
const rotulo = new THREE.Mesh(new THREE.CylinderGeometry(0.504, 0.504, 1.16, 96, 1, true, Math.PI),
  kit.material.plastico(0xdedad4, { map: kit.textura('telas/cena3d/texturas/rotulo.png'), roughness: 0.6, clearcoat: 0.1 }));
rotulo.position.y = 0.62; // o meio do rótulo, na altura medida
```

   A cor do material multiplica a imagem: branco puro estoura na luz do estúdio, `0xdedad4` deixa o papel com luz.
   A caixa do produto é igual: `THREE.BoxGeometry` nas medidas da foto, uma imagem por face (a frente copiada; um lado
   que a foto não mostra, liso na cor da caixa), cada uma por `kit.textura`.
4. **Confira**: um quadro do produto de frente (`frame --peca <id> --segundos 2`, no segundo em que ele aparece) ao lado da foto do cliente. Dá para ler a marca e o nome? A
   tampa, o colar e o vidro têm a cor da foto? Se não, ajuste a imagem ou a luz, nunca escreva o nome solto por cima.


## Como conseguir o arquivo do objeto

O arquivo nasce de FOTOS do objeto, e de todos os lados dele: o lado que nenhuma foto mostra sai inventado (um carro
sem lanternas, a traseira de outra versão). Nunca gere com uma foto só.

1. **Ache as fotos, todas de UMA fonte só.** Fotos de fontes diferentes quase nunca são o mesmo objeto (a frente de
   um carro branco e a traseira de um carro de polícia viram um carro com a traseira preta e uma barra no teto), e o
   comando recusa a mistura antes de criar. Nesta ordem:
   - o que o cliente mandou (`entrada/ANEXOS.md`) e a Galeria. O objeto do próprio cliente (o produto dele, a cadeira
     do salão dele) só das fotos dele: se mandou uma só, peça as dos outros lados ("Quando falta material do cliente"),
     menos o produto redondo, que nasce de uma foto ("O produto redondo de uma foto só");
   - `banco buscar "<o objeto em inglês, com marca e nome>" --tipo foto --para-3d`: as linhas marcadas com a mesma
     **série** (mesmo autor, mesmo dia) costumam ser o mesmo objeto fotografado em volta. Pegue a frente e a traseira
     da MESMA série. Essas fotos só servem para criar o objeto: nunca entram no vídeo;
   - a página de UM anúncio ou do fabricante, que mostra o mesmo produto de vários lados:
     `pesquisa imagem "<marca e nome>" --link <a página>` e use só as fotos dessa página.
   Abra as folhas e confira: a mesma cor, a mesma versão, os mesmos adesivos e peças, o objeto inteiro no quadro, sem
   gente na frente. Não achou a frente e a traseira do MESMO objeto numa fonte só: não gere. Desenhe com as formas do
   estúdio e diga na resposta que faltaram fotos de todos os lados.
2. **Escolha os lados.** `--frente` e pelo menos mais um. O que deu certo num carro: duas fotos de cantos OPOSTOS (a
   frente com o lado esquerdo, a traseira com o lado direito) mostram os quatro lados. Dois cantos do mesmo lado
   deixaram a traseira errada. Com fotos retas, passe as que tiver em `--tras`, `--esquerda`, `--direita`.
3. **Gere**: `imagem 3d --frente <foto> --tras <foto> --nome carro`. Leva de 2 a 4 minutos e é pago; as mesmas fotos
   de novo não pagam. O comando responde a linha da cena: `kit.modelo('telas/cena3d/modelos/carro.glb')`.
4. **Confira o objeto** (abaixo) antes de escrever a cena de verdade.

## Conferir o objeto

Escreva o `cena.js` só com a vistoria, registre e olhe os cinco lados numa folha:

```js
export function montar(THREE, kit) { return kit.modelo.vistoria('telas/cena3d/modelos/carro.glb'); }
```

`projeto tela nova cena3d`, um cartão `cena3d` de 0 a 5 s e `frame --peca <id> --segundos 0.5,1.5,2.5,3.5,4.5`
(frente, traseira, lado direito, lado esquerdo, de cima). Abra a folha ao lado das fotos que você usou:

- Cada lado é o do objeto das fotos? A traseira, os faróis e as lanternas são desse objeto, não de outro?
- Nada inventado, derretido ou faltando (uma roda, um espelho, uma alça)? Nada sobrando (um caroço no teto)?
- A "FRENTE" mostra a frente? Se mostra a traseira, a cena usa `{ girar: Math.PI }`.

Um lado errado: gere de novo trocando a foto DESSE lado por outra da mesma fonte (até 3 objetos por pedido). Nunca
remende por cima na cena, nem recorte fora o que veio a mais
(lanternas desenhadas ficam para fora do carro). Não deu certo depois disso: desenhe com as formas do estúdio e diga
na resposta. Passou: reescreva o `cena.js` com a cena de verdade.

## A história em escada

O que prende é a escada, uma frase por degrau, cada uma com a sua imagem:

| Degrau | A fala (carro) | A fala (cafeteira) | A imagem |
| --- | --- | --- | --- |
| Você tem | "Você tem um carro de tração traseira." | "Você tem uma cafeteira de casa." | o objeto pintado, no lugar dele |
| Pronto | "Pronto, ele já sai de lado." | "Pronto, já sai café." | o objeto fazendo a coisa |
| Só que | "Só que só uma roda gira." | "Só que a água passa fria." | a pílula vermelha com o problema |
| Então você põe | "Então você põe um diferencial soldado." | "Então você troca a caldeira." | corte seco: o objeto de vidro, a peça colorida caindo no lugar, o contador sobe |

Repita "só que / então você põe" para cada peça (3 a 7 no vídeo). O último degrau é o objeto pintado de novo, pronto.

## Como montar

```js
export function montar(THREE, kit) {
  const estudio = () => { const c = kit.estudio(new THREE.Scene(), { fundo: ['#2a2d33', '#050506'], luz: 'estudio', ambiente: 0.8, brilho: 0.22, limiar: 1.25, vinheta: 0.7 }); kit.lugar(c, { parede: 'ripas' }); return c; };
  // plano 1: o objeto pintado, no lugar, fazendo a coisa
  const c1 = estudio(), carro = kit.modelo('telas/cena3d/modelos/carro.glb'); c1.add(carro);
  const r1 = kit.modelo.rodas(carro);
  // plano 2: o mesmo objeto de vidro, com a peça nova sólida dentro (a peça entra na cena ANTES do vidro)
  const c2 = estudio(), peca = new THREE.Mesh(kit.forma.engrenagem({ dentes: 14, raio: 0.3, altura: 0.14 }), kit.material.plastico(0xe3262e)); c2.add(peca);
  const vidro = kit.modelo('telas/cena3d/modelos/carro.glb'); c2.add(vidro);
  const r2 = kit.modelo.rodas(vidro); kit.modelo.vidro(r2.resto);
  const cam = kit.camera.nova(30);
  const andar = (r, t) => r.rodas.forEach(w => { w.gira.rotation.x = t * 6; if (w.frente > 0) w.eixo.rotation.y = 0.4; });
  return { duracao: 6, planos: [
    { de: 0, ate: 3, cena: c1, camera: cam, atualizar(t) { andar(r1, t); kit.camera.orbitar(cam, [0, 0.6, 0], 11, 3, 0.7, 1.0, t / 3); },
      painel: [{ tipo: 'contador', nome: 'PEÇAS', valor: 1, total: 7, de: 0, ate: 3 }, { tipo: 'pilula', lugar: 'centro', cor: 'vermelha', texto: 'Só uma roda gira', de: 1.2, ate: 3 }] },
    { de: 3, ate: 6, cena: c2, camera: cam, atualizar(t) { andar(r2, t); peca.position.set(0, 0.45 + Math.max(0, 1.4 - (t - 3) * 2), -1.3); kit.camera.orbitar(cam, [0, 0.6, 0], 11, 3, 1.0, 1.2, (t - 3) / 3); },
      painel: [{ tipo: 'contador', nome: 'PEÇAS', valor: t => (t > 3.7 ? 2 : 1), total: 7, de: 3, ate: 6 }, { tipo: 'pilula', lugar: 'centro', texto: 'Diferencial soldado', de: 3.7, ate: 6 }] }
  ] };
}
```

O que não tem rodas usa `recortar` com as medidas do objeto (a tampa de uma cafeteira que levanta e mostra a caldeira):

```js
const maq = kit.modelo('telas/cena3d/modelos/cafeteira.glb', { tamanho: 3 }), d = maq.userData.modelo.dim;
const caldeira = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 32), kit.material.metal(0xd9a441)); caldeira.position.y = d.altura * 0.4; cena.add(caldeira);
cena.add(maq);
const corte = kit.modelo.recortar(maq, [{ nome: 'tampa', tipo: 'caixa', min: [-9, d.altura * 0.72, -9], max: [9, 9, 9] }]);
kit.modelo.vidro(corte.resto);
const y0 = corte.partes.tampa.position.y;            // onde a tampa está no objeto
// no atualizar(t): corte.partes.tampa.position.y = y0 + 0.8 * kit.tempo.ease.inOut(kit.tempo.clamp01((t - 1) / 0.6));
```

## As ferramentas

- `kit.modelo(arquivo, { tamanho, girar, verniz })` (`verniz: 1` = brilho de pintura: carro, eletrodoméstico, celular): o objeto pousado no chão (y = 0), centrado, o lado comprido ao longo de
  z, o maior lado medindo `tamanho` (4). `userData.modelo.dim` traz `largura`, `altura`, `comprimento`. Cada chamada é
  uma cópia: uma pintada num plano, outra de vidro no plano seguinte.
- `kit.modelo.vidro(alvo)`: vidro leitoso com a borda acesa; o que está dentro aparece sólido.
- `kit.modelo.recortar(objeto, regioes)`: o objeto vem numa peça só; o recorte tira a parte que a cena precisa mexer,
  acender ou deixar sólida (a alça, a tampa, o bico, o assento). Regiões `cilindro`, `caixa` ou `esfera`, nas medidas
  de `dim`. Devolve `{ resto, partes }`; passe `resto` ao `vidro`.
- `kit.modelo.rodas(objeto)`: para o que anda sobre rodas. Acha as 4 e devolve `{ resto, rodas }`; cada roda tem
  `gira.rotation.x` (rodar) e `eixo.rotation.y` (esterçar), `frente` 1 ou -1.
- `kit.lugar(cena, { parede: 'ripas' | 'lisa', chao, facho, piso, marcas, postes, cones })`: o chão, a parede atrás e o
  refletor de cima. Na rua ou no pátio: `piso: 'asfalto'`, `marcas: 'faixas' | 'vagas'`, `postes: [[x, z]]`,
  `cones: [[x, z]]`. O objeto parado num lugar vazio parece maquete: ponha o que o lugar de verdade teria.
- `kit.fumaca({ cor, tamanho, alcance, subir, vento, vida, opaco })` → `{ grupo, animar(t, { forca }) }`: fumaça, vapor
  ou poeira saindo de um ponto (o pé do pneu, o bico da cafeteira). Leve `grupo.position` ao ponto e chame `animar(t)`
  no `atualizar`; `forca: 0` desliga. `vento` leva a fumaça para o lado, para ela não tapar o objeto.
- Painel: `{ tipo: 'contador', nome, valor: t => n, total }` (a pílula do alto, pula quando o número muda) e
  `{ tipo: 'pilula', lugar: 'centro', cor: 'vermelha', texto }` (o nome da peça em branco, o problema em vermelho).

## O que conferir no quadro

- O objeto se reconhece e está pintado (um objeto todo branco é a textura que não veio: a cena já para sozinha).
- No vidro, a peça nova se lê sólida e colorida; uma peça por vez, nunca três acesas.
- A frente do objeto tem que apontar para z positivo. Um objeto gerado pode vir ao contrário: olhe um quadro e, se
  estiver, `kit.modelo(arquivo, { girar: Math.PI })`. Só com a frente em z positivo `frente: 1` é a roda da frente e
  `gira.rotation.x` crescendo é a roda andando para a frente. Fumaça de pneu sai da roda que traciona (`frente: -1`
  num carro de tração traseira), nunca escolhida no olho.
- Placa, emblema e letreiro de um objeto gerado saem com letras inventadas: não aproxime a câmera deles.
- A legenda da fala é de 1 a 3 palavras; a pílula diz o nome da peça, nunca uma frase.
