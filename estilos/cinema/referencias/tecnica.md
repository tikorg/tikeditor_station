# Técnica

**Antes de modelar tudo**: o que a câmera vê? Modele isso. O que está longe são caixas com material bom; o que está atrás não existe.

- **Muita coisa** (soldados, pedras, árvores, estrelas): um `mesh` e muitos objetos com o MESMO `ob.data`, ou nós de geometria
  (`Instance on Points`). Dez mil cópias assim custam quase o mesmo que uma. Três a cinco modelos diferentes já escondem a repetição.
- **Terreno**: grade subdividida com ruído em Python (`mathutils.noise.fractal`), fina perto da câmera e grossa longe. Montanha longe: outra
  grade, mais clara e azulada.
- **Fogo e fumaça**: cubos ou esferas com `Principled Volume`: densidade = ruído 4D menos um degradê; `Blackbody Intensity` para o fogo.
  Mexa o ruído pelo `W` e pela posição, com chaves. Várias nuvens pequenas são melhores que uma grande. Jato: cone de emissão com degradê, dentro
  de um cone de volume, e um clarão no chão.
- **Faísca, poeira, brasa**: centenas de esferas pequenas com o caminho calculado em Python (`p0 + v*t + g*t²/2`) e chaves lineares, ou partículas.
- **Água**: plano grande, `Roughness` 0,02 a 0,1, `Transmission` 0, ondas no `Bump`; o que a faz existir é o que ela reflete.
- **Espaço**: mundo preto, estrelas como pontos de emissão bem fracos, UM sol duro (`angle` 0,009), quase nada de luz de preenchimento. Planeta: esfera de
  verdade com atmosfera (casca com `Fresnel` azulado ou alaranjado), nunca um círculo.
- **Pano, bandeira, capa**: grade com ondas em Python por quadro (`shape key` ou chaves no deslocamento), mais fortes na ponta solta.
- **Corpo de gente em 3D feito à mão fica ruim de perto.** Só serve minúsculo, ao longe, num filme sem
  gente de verdade. Se gente importa no pedido, o filme é `filmado.md`.
- **A pessoa recortada na cena** (`C.pessoa`): só para quem APRESENTA algo falando com a câmera, num cenário claramente gráfico. Num filme com história, ela
  nasce dentro da cena (`filmado.md`). A sequência recortada em pé no lugar dela, com a luz da cena. Ponha algo na frente dos pés (grama, fumaça, a
  beira do quadro), a sombra dela no chão, e a mesma direção de luz da gravação. A câmera anda no máximo uns 15° para o lado: ela é plana.
  O rosto é o da pessoa: nunca redesenhe.
- **Texto na cena**: `bpy.data.curves.new(..., 'FONT')` com `extrude` e `bevel_depth`; a fonte vai ao lado da cena.

**Blender 5** (o que mudou e derruba código antigo): as curvas de animação não estão em `action.fcurves`: use `C.curvas(dono)`.
`mesh.use_auto_smooth` não existe. O nó de misturar é `ShaderNodeMix` (`data_type = 'RGBA'`, entradas 6 e 7, saída 2). No `Principled`:
`Specular IOR Level`, `Transmission Weight`, `Emission Color`, `Coat Weight`, `Subsurface Weight`. O ruído já normaliza (`normalize`).
Operador (`bpy.ops`) é lento: para muitas peças, `bpy.data.meshes.new` + `from_pydata`.

**Demora?** Volume, vidro e milhões de faces, nessa ordem. Tire um e prove. Uma prova acima de 15 s por quadro é sinal de cena errada, não de paciência.
