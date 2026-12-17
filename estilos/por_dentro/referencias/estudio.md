# O estúdio 3D (recursos/telas/cena3d/estudio.js)

Gerado do `MANUAL` do `estudio.js`. Não edite à mão: mude o estúdio e gere de novo.

O estúdio não é uma biblioteca de objetos: são ferramentas para desenhar qualquer coisa com acabamento de estúdio. Você recebe `kit` em `montar(THREE, kit)`.

## Preparar a cena

`kit.estudio(cena, { fundo, luz, ambiente, brilho, limiar, exposicao, vinheta, neblina })`: fundo `escuro`, `azul`, `vinho`, `roxo`, `verde`, `claro` ou [cor do meio, cor da borda]; luz `estudio`, `dramatica` ou `suave`; `ambiente` 0 a 1,5 (reflexos; 0,6); `brilho` 0 a 1 (o quanto o que é luz brilha; 0,22); `limiar` (acima do quê brilha; 1,15: só o que emite luz); `neblina` [perto, longe] (profundidade num túnel). Chame uma vez por cena.

## Materiais (`kit.material.<nome>(cor, op)`)

- `molhado`: orgânico molhado e brilhante: órgãos, tecido, comida molhada
- `organico`: orgânico macio e fosco: pele, fruta, tecido seco
- `carne`: tecido vivo de perto, com relevo miúdo, cor que varia e luz que entra: pele por dentro, gordura, músculo, mucosa (cor, `{ escala, relevo, variar, luz, vasos, esticar }`; `escala` 6 = o tamanho do relevo, maior é mais miúdo; `vasos` 0 a 1). Só em carne: num frasco ou num aparelho vira couro
- `metal`: metal polido (cor, `{ roughness }`)
- `vidro`: vidro que mostra o que está atrás; pesa no desenho: uma ou duas peças por plano
- `plastico`: plástico liso e brilhante: aparelhos, brinquedos, embalagens
- `luz`: algo que emite luz e brilha (cor, forca): faísca, LED, molécula acesa
- `estrias`: estrias em relevo (cor, `{ direcao: "ao_longo"|"em_volta", densidade, forca }`): fibra, músculo, mielina, madeira
- `raiox`: corpo de vidro do raio-X: só a borda acende e mostra o que está dentro

## Formas (`kit.forma`)

- `organica`: `forma.organica(raio | geometria, { amplitude, frequencia, deformar(v), dobras })`: forma viva e lisa (órgão, pedra, nuvem, fruta, grão); `deformar` estica, afina, torce cada ponto `v`. `dobras: { forca, tamanho, nitidez, torcer }` cava sulcos que serpenteiam (córtex do cérebro, noz, coral, intestino, miolo de pão); com `direcao: [x,y,z]` as dobras correm paralelas (cerebelo, fole, pneu, tecido franzido). `tamanho` é a largura de uma dobra; `forca` a profundidade do sulco
- `torno`: `forma.torno([[raio, altura], ...])`: sólido de revolução (gomo, copo, garrafa, pistão, vaso de planta)
- `tubo`: `forma.tubo([[x,y,z], ...], raio, { afinar })` → `{ geometria, curva }`: cano, vaso, cabo, fio, intestino, estrada; a `curva` serve para `camera.voar`
- `galhos`: `forma.galhos({ inicio, direcao, comprimento, raio, niveis, abertura, semente })`: brônquios, neurônio, raiz, árvore, raio, rio
- `extrudar`: `forma.extrudar([[x,y], ...], profundidade, { bisel })`: peça plana com volume (ícone, logo, folha, chave, placa)
- `engrenagem`: `forma.engrenagem({ dentes, raio, altura, espessura })`: engrenagem
- `pontoNaSuperficie`: `forma.pontoNaSuperficie(malha, lat, lon)` → Vector3: pôr algo em cima de uma forma (gordura no coração, botão numa máquina) ou ancorar um rótulo
- `fioNaSuperficie`: `forma.fioNaSuperficie(malha, [[lat, lon], ...], raio)`: um fio correndo por cima (vasos, cabos, veias)

## Grupos (`kit.grupo`)

- `particulas`: `grupo.particulas({ n, cor, tamanho: [min, max], caixa: [x,y,z], centro, brilho, semente })` → `{ grupo, animar(t, { subir, vento }) }`: gotas, poeira, moléculas, faíscas, bolhas
- `multidao`: `grupo.multidao(geometria, material, [[x,y,z,escala,giroY], ...])`: muitas cópias (células, grãos, tijolos, carros)
- `aneisAoLongo`: `grupo.aneisAoLongo(curva, n, raio, espessura, material)`: anéis por uma curva (traqueia, mola, túnel)

## Efeitos (`kit.efeito`)

- `onda`: `efeito.onda(cor, raio)` → `{ grupo, animar(t, { progresso }) }`: um sinal que se espalha
- `pulso`: `efeito.pulso(t, porMinuto)` → 0 a 1: batida (coração, pistão, luz piscando)

## Câmera (`kit.camera`)

`camera.nova(fov)`; `aproximar(cam, alvo, de, ate, u)` (`de`/`ate`: distâncias ou [x,y,z]); `orbitar(cam, alvo, distancia, altura, a0, a1, u)`; `lado(cam, alvo, distancia, altura, x0, x1, u)`; `voar(cam, curva, u)`; `tremer(cam, forca, t)`. `alvo` é [x,y,z] ou Vector3; `u` de 0 a 1 ao longo do plano.

## Tempo (`kit.tempo`)

`tempo.ease.out/in/inOut(u)`, `lerp`, `clamp01`, `frac`, `fase(t, a, b)`, `rng(semente)` (aleatório que se repete), `ruido(x, y, z)` (0 a 1 suave). Nunca Math.random.

## Os exemplos (`exemplo/cenas/`)

Cenas inteiras no formato que você escreve. Abra a que se parece com o seu plano e copie o jeito (material, luz, câmera, detalhe), nunca os objetos:

- `cerebro.js`: uma forma que só se reconhece pelos detalhes certos (o cérebro). Dois hemisférios com a fenda no meio, o lobo temporal embaixo do lado, dobras que serpenteiam no córtex, o cerebelo atrás com dobras paralelas e o tronco descendo. A mesma receita serve a qualquer coisa que tem um "jeito" próprio: uma noz, um coral, um pulmão, um motor: as partes que a fazem ser ela, nas proporções dela, olhadas numa foto de verdade antes de montar.
- `coracao.js`: um órgão vivo e brilhante (o coração) com vasos por cima, gordura e partículas. A mesma receita faz qualquer forma orgânica: um rim, uma semente, uma fruta, uma pedra.
- `mielina.js`: peças repetidas com estrias em relevo e a câmera andando de lado (a mielina num neurônio). A mesma receita faz um cabo com isolamento, um bambu, uma coluna de vértebras.
- `motor.js`: o pistão de um motor num cilindro de vidro, com a faísca e a explosão. Mostra metal, vidro, luz que brilha e um movimento mecânico calculado a partir do segundo.
- `raiox.js`: o corpo de vidro do raio-X com o que está dentro e um anel de leitura passando. Serve para mostrar o interior de qualquer coisa: uma máquina, um aparelho, uma casa.
- `traqueia.js`: voo dentro de um tubo (a traqueia). Serve para qualquer túnel: um vaso, um cano, um intestino, uma estrada.

## Uma coisa que nenhum exemplo tem

Monte com as formas e os materiais acima: uma forma orgânica deformada, um sólido de torno, tubos e galhos, uma silhueta extrudada. Dê detalhe que faça acreditar (vasos, estrias, parafusos, gotas) e ponha um `THREE.Object3D` vazio onde o rótulo deve ancorar.
