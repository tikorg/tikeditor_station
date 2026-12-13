# As peças prontas

Quatro pacotes de peças 3D já em metros, pintadas como o resto do desenho (contorno de tinta, sombra em dois tons):
a cidade, os carros, a natureza e a casa. Abra o que o lugar pede, uma vez por cena:

```js
const cidade = D.pecas(kit, 'cidade');            // 'cidade', 'carros', 'natureza' ou 'casa' (D.PACOTES)
cena.add(cidade('building-c', { x: 12, z: -8, rumo: -90 }));
const sofa = D.pecas(kit, 'casa')('loungeSofa', { x: 0, z: -1.5 });   // a peça também é um objeto: mexa nela por quadro
```

- Cada peça pousa no chão no ponto `x`, `z` pedido (o meio dela; um poste ou uma placa, o pé), com a frente para +z; `rumo` gira (graus, em volta do eixo de
  pé: −90 vira a frente para −x), `escala` aumenta ou diminui, `y` sobe (uma luminária no teto, um livro na estante).
- `D.pecas(kit, 'cidade').nomes` lista as peças; `.medidas(nome)` dá [largura, altura, fundo] em metros.
- Um nome que não existe dá erro com a lista certa.
- As medidas abaixo são largura × altura × fundo, em metros. Uma pessoa adulta tem 1,7 m de altura.
- Um carro anda mudando a posição dele a cada quadro (`c.position.set(x, 0, z)`, `c.rotation.y`); uma árvore
  balança com `rotation.z` pequeno.
- O que não tem peça pronta: `new THREE.Mesh(new THREE.BoxGeometry(…), D.tinta('#cor'))`, ou as peças da sala
  (`D.cenario`, em `referencias/kit.md`).
- **Os prédios da `cidade` são modernos** (concreto, vidro, cores claras). Uma história de antes de 1950, uma vila ou
  uma rua de casas antigas usa a rua pronta com `antiga: true` (tijolo, reboco, venezianas, telhado de ardósia,
  chaminé, calçamento de pedra, postes de ferro) ou, à mão, `D.cenario.predio` e `D.cenario.poste`
  (`referencias/kit.md`). Misturar os dois na mesma rua parece errado.

## Montar um lugar grande

- **A rua**: `road-straight` e `road-crossroad` são placas de 10 × 10 m; enfileire de 10 em 10 (um cruzamento a cada
  3 placas). Calçada, postes (`light-square`) e árvores a ~5 a 7 m do meio da rua; prédios a partir de ~11 m,
  virados para a rua.
- **O horizonte**: torres (`building-skyscraper-*`) ao fundo e prédios baixos (`low-detail-*`, mais leves) longe;
  `neblina: [60, 230]` no mundo apaga a borda. Um chão grande (`PlaneGeometry(600, 600)` com `D.tinta`) embaixo de
  tudo, para o plano do céu não mostrar o vazio.
- **O bairro**: as casas `building-type-*`, `fence`, `tree-large`, `driveway-long`.
- **O parque, o campo**: `natureza` (árvores, pedras, flores, cerca, fogueira, ponte, canoa).
- **A casa, o escritório**: `casa` (cama, sofá, cozinha inteira, banheiro, mesa, computador, TV, estante), dentro de
  `D.cenario.sala` ou de paredes `wall` / `wallWindow` / `wallDoorway`.
- **O custo**: o desenho de um quadro com a cidade inteira, 40 pessoas e 10 carros fica em ~0,85 s. Monte o mundo
  que a câmera vê; o que nunca entra no quadro não precisa existir.

## A lista

### cidade (prédios, bairro, ruas, postes, placas)

`building-a` 8,8×12,9×9,4, `building-b` 9,7×12,9×9,4, `building-c` 8,8×8,9×10,9, `building-d` 8,4×12,9×9,0, `building-e` 16,4×8,9×10,1, `building-f` 8,4×16,9×10,3, `building-g` 9,7×16,9×9,2, `building-h` 8,8×12,9×10,1, `building-i` 12,4×16,8×13,0, `building-j` 20,8×16,9×13,4, `building-k` 20,8×14,7×9,4, `building-l` 13,7×22,7×14,0, `building-m` 12,4×31,5×12,4, `building-n` 23,2×24,8×18,2, `building-skyscraper-a` 13,6×28,8×13,6, `building-skyscraper-b` 13,6×44,8×13,6, `building-skyscraper-c` 12,8×40,8×13,9, `building-skyscraper-d` 12,8×54,7×13,9, `building-skyscraper-e` 12,9×40,8×12,4, `low-detail-building-a` 5,0×20,0×5,0, `low-detail-building-b` 5,0×22,2×5,0, `low-detail-building-c` 5,0×22,5×5,0, `low-detail-building-d` 5,0×17,5×5,0, `low-detail-building-e` 5,0×18,0×5,0, `low-detail-building-f` 5,0×20,0×5,0, `low-detail-building-wide-a` 10,0×11,0×5,0, `low-detail-building-wide-b` 10,0×11,5×5,0, `detail-awning` 4,0×4,0×1,5, `detail-awning-wide` 8,0×4,0×1,5, `detail-parasol-a` 3,5×4,5×4,0, `building-type-a` 8,4×5,4×6,7, `building-type-b` 11,9×7,4×7,4, `building-type-c` 8,4×6,7×6,7, `building-type-d` 11,4×8,0×6,7, `building-type-e` 8,4×7,4×6,7, `building-type-f` 9,3×7,4×9,1, `building-type-g` 9,4×5,0×7,7, `building-type-h` 8,4×4,8×6,0, `building-type-i` 8,4×4,8×6,7, `building-type-j` 8,9×6,7×6,0, `building-type-k` 6,0×7,5×6,6, `building-type-l` 6,7×6,8×6,6, `fence` 3,1×1,8×0,49, `fence-low` 8,3×1,1×5,4, `planter` 2,6×1,1×1,9, `tree-large` 1,4×5,0×1,6, `tree-small` 1,4×3,7×1,6, `path-long` 1,3×0,06×2,6, `path-short` 1,3×0,06×1,3, `driveway-long` 2,3×0,06×2,6, `road-straight` 10,0×0,20×10,0, `road-crossroad` 10,0×0,20×10,0, `road-crossroad-line` 10,0×0,20×10,0, `road-intersection` 10,0×0,20×10,0, `road-bend` 10,0×0,20×10,0, `road-curve` 20,0×0,20×20,0, `road-end` 10,0×0,20×10,0, `road-end-round` 10,0×0,20×10,0, `road-side` 10,0×0,20×13,1, `road-roundabout` 30,0×0,20×30,0, `road-crossing` 10,0×0,20×10,0, `light-square` 0,50×6,0×2,4, `light-curved` 0,50×6,8×2,2, `light-square-double` 0,50×6,0×4,2, `traffic-light` 1,2×5,2×0,90, `construction-cone` 0,75×0,94×0,75, `construction-barrier` 1,4×1,3×2,2, `dumpster` 2,8×2,1×3,7, `road-sign-stop` 0,78×4,9×1,4, `road-sign-street` 2,0×4,8×2,0, `sign-highway` 1,3×7,1×10,0, `electricity-pole` 5,8×5,2×2,1, `tile-low` 10,0×0,20×10,0

### carros (carros, caminhões, cones, destroços)

`sedan` 2,6×2,3×4,5, `sedan-sports` 2,3×1,9×4,5, `suv` 2,6×2,3×4,7, `suv-luxury` 2,6×2,3×5,0, `taxi` 2,6×2,6×4,8, `police` 2,6×2,3×5,4, `ambulance` 2,6×3,1×5,7, `van` 2,6×2,4×4,8, `delivery` 2,6×2,9×5,7, `truck` 2,6×2,3×5,2, `truck-flat` 2,6×2,3×4,8, `firetruck` 2,6×3,0×6,0, `garbage-truck` 2,8×2,8×6,0, `hatchback-sports` 2,3×1,9×5,0, `race` 2,3×1,3×4,5, `tractor` 2,4×2,8×3,9, `cone` 0,83×1,0×0,83, `box` 1,2×1,2×1,2, `debris-tire` 0,61×1,1×1,1, `debris-door` 0,33×1,6×1,4, `debris-bumper` 2,3×0,70×0,79, `debris-plate-a` 1,6×0,18×1,6, `debris-nut` 0,30×0,18×0,35

### natureza (árvores, pedras, plantas, campo)

`tree_default` 2,3×5,1×2,0, `tree_oak` 1,9×3,7×2,2, `tree_fat` 2,3×3,5×2,0, `tree_detailed` 2,5×4,0×2,3, `tree_cone` 1,6×4,3×1,6, `tree_blocks` 1,8×3,6×1,8, `tree_default_fall` 2,3×5,1×2,0, `tree_oak_fall` 1,9×3,7×2,2, `tree_palm` 2,8×4,5×3,0, `tree_palmTall` 3,1×4,1×3,1, `tree_palmBend` 2,8×4,1×3,0, `tree_pineDefaultA` 1,6×4,6×1,6, `tree_pineRoundA` 1,9×4,1×2,1, `tree_pineTallA` 1,2×4,6×1,2, `tree_pineSmallA` 1,5×2,9×1,5, `rock_largeA` 2,4×0,78×3,0, `rock_largeB` 2,3×1,3×3,0, `rock_largeC` 3,2×0,96×3,0, `rock_smallA` 1,1×0,57×1,1, `rock_smallB` 1,1×0,53×1,1, `rock_tallA` 3,0×3,0×2,0, `rock_tallB` 2,3×2,6×2,3, `stone_largeA` 2,4×0,78×3,0, `stone_smallA` 1,1×0,57×1,1, `plant_bush` 1,2×0,73×1,2, `plant_bushLarge` 1,1×0,73×1,0, `plant_bushDetailed` 1,8×1,1×1,8, `plant_bushSmall` 1,1×0,62×1,0, `plant_flatTall` 0,81×0,85×0,81, `flower_redA` 0,48×0,88×0,54, `flower_yellowA` 0,48×0,58×0,54, `flower_purpleA` 0,48×0,73×0,54, `grass` 1,1×0,76×1,2, `grass_large` 1,2×0,76×1,2, `grass_leafs` 0,70×0,43×0,77, `log` 0,70×0,52×2,1, `log_large` 3,0×1,2×1,6, `log_stack` 1,3×1,0×2,1, `stump_round` 0,96×0,62×1,1, `stump_old` 1,1×0,80×1,1, `mushroom_red` 0,52×0,61×0,60, `mushroom_tan` 0,57×0,46×0,66, `campfire_logs` 0,88×0,19×0,88, `campfire_stones` 1,6×0,23×1,6, `fence_simple` 3,0×1,0×0,21, `fence_planks` 3,0×1,0×0,29, `fence_gate` 3,0×1,0×0,21, `sign` 0,90×1,2×0,21, `canoe` 0,90×0,55×3,5, `bridge_wood` 3,1×1,2×3,1, `cactus_tall` 1,2×2,2×1,0, `cactus_short` 1,0×1,6×0,89, `crops_cornStageD` 1,3×3,8×1,3, `crops_wheatStageB` 1,6×1,6×1,3, `crop_pumpkin` 1,3×1,0×1,4, `pot_large` 1,7×0,60×1,5, `lily_large` 0,82×0,29×0,94, `statue_column` 0,90×3,0×0,90, `statue_head` 2,2×3,0×1,7, `ground_pathStraight` 3,0×0,15×3,0, `ground_riverStraight` 3,0×0,15×3,0, `platform_beach` 2,7×0,25×2,2, `cliff_large_rock` 3,0×3,0×1,3, `cliff_block_rock` 3,0×3,0×3,0

### casa (móveis, cozinha, banheiro, quarto, escritório)

`bathroomSink` 0,65×1,1×0,55, `bathtub` 2,3×0,80×1,1, `toilet` 0,59×0,86×0,91, `shower` 1,1×2,1×1,1, `bedDouble` 1,8×0,71×2,1, `bedSingle` 1,1×0,71×2,1, `bedBunk` 1,1×1,6×2,1, `bench` 0,76×0,89×0,38, `bookcaseOpen` 0,76×1,7×0,47, `bookcaseClosedWide` 1,5×1,5×0,47, `books` 0,29×0,20×0,18, `cardboardBoxClosed` 0,40×0,53×0,40, `cardboardBoxOpen` 0,71×0,53×0,40, `ceilingFan` 0,86×0,25×1,0, `chair` 0,38×0,89×0,38, `chairCushion` 0,38×0,87×0,38, `chairDesk` 0,64×1,1×0,60, `chairModernCushion` 0,38×0,87×0,38, `chairRounded` 0,38×0,86×0,38, `coatRackStanding` 0,52×1,5×0,52, `computerKeyboard` 0,54×0,05×0,22, `computerMouse` 0,09×0,04×0,16, `computerScreen` 0,75×0,56×0,20, `desk` 1,4×0,73×0,75, `deskCorner` 1,9×0,73×1,9, `doorway` 0,92×1,9×0,22, `doorwayOpen` 0,92×1,9×0,17, `kitchenBar` 0,82×0,80×0,40, `kitchenBlender` 0,26×0,43×0,21, `kitchenCabinet` 0,82×0,85×0,85, `kitchenCabinetUpper` 0,82×0,74×0,42, `kitchenCoffeeMachine` 0,36×0,34×0,46, `kitchenFridge` 0,82×1,8×0,55, `kitchenFridgeLarge` 0,99×1,8×0,77, `kitchenMicrowave` 0,55×0,34×0,44, `kitchenSink` 0,82×0,93×0,85, `kitchenStove` 0,82×0,85×0,85, `lampRoundFloor` 0,29×1,6×0,33, `lampRoundTable` 0,29×0,60×0,33, `lampSquareCeiling` 0,23×0,44×0,23, `lampWall` 0,43×0,18×0,29, `laptop` 0,50×0,31×0,46, `loungeChair` 0,93×0,87×0,78, `loungeDesignSofa` 2,1×0,76×0,78, `loungeSofa` 1,9×0,87×0,78, `loungeSofaLong` 1,9×0,87×1,6, `pillow` 0,44×0,42×0,17, `plantSmall1` 0,18×0,27×0,18, `plantSmall2` 0,18×0,27×0,18, `pottedPlant` 0,40×1,2×0,46, `radio` 0,60×0,43×0,19, `rugRectangle` 3,0×0,02×1,8, `rugRound` 1,8×0,02×1,8, `sideTable` 1,0×0,73×0,42, `sideTableDrawers` 1,0×0,73×0,42, `speaker` 0,28×1,2×0,28, `stairs` 3,5×2,5×1,5, `stoolBar` 0,50×0,83×0,44, `table` 1,6×0,62×0,85, `tableCloth` 1,6×0,62×0,85, `tableCoffee` 1,3×0,44×0,76, `tableRound` 1,3×0,70×1,5, `televisionModern` 1,3×0,86×0,24, `televisionVintage` 0,78×0,51×0,51, `toaster` 0,36×0,25×0,19, `trashcan` 0,39×0,81×0,44, `wall` 1,9×2,5×0,10, `wallWindow` 1,9×2,5×0,17, `wallDoorway` 1,9×2,5×0,17, `washer` 0,74×0,89×0,74
