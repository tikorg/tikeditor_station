# Luz e material

**Luz, nesta ordem.** 1. A principal, de lado ou de trás (45° a 150° da câmera), da cor da hora. 2. O mundo (céu), 5 a 20 vezes mais
fraco e de outra cor: quente contra frio separa as formas. 3. Um recorte por trás do assunto. 4. Luzes do lugar (fogo, janela, painel),
que se veem no quadro. Luz de frente, da câmera, achata tudo.

- Sol: `SUN` com `energy` 2 a 6 e `angle` 0,009 (sombra dura) a 0,1 (véu). Céu de verdade: `ShaderNodeTexSky`. Área: energia cresce com a
  distância ao quadrado; a 10 m, comece em 1000 W.
- **O ar.** Um cubo grande com `Principled Volume` (densidade 0,002 a 0,03) dá fundo, raio de luz e escala. É o que mais separa filme de
  maquete, e o que mais demora: teste com ele desligado. Névoa demais apaga o assunto.
- `view_settings.view_transform = 'AgX'`, `look = 'AgX - Medium High Contrast'`, `exposure` -0,5 a 1. Escuro na folha: suba a exposição
  antes de mexer em dez luzes. O preto é bem-vindo num canto, nunca no assunto.
- Noite não é ausência de luz: é luz azul fraca de trás e pontos quentes. O chão molhado dobra cada um deles.

**Material.** Um `Principled BSDF` com cor lisa é plástico. Todo material que se vê de perto leva três coisas:
- **cor que varia**: `TexNoise` (Detail 8) entre dois tons próximos, pela posição (`Geometry > Position`), nunca pela UV que não existe;
- **brilho que varia**: outro ruído na `Roughness`, de 0,25 a 0,6 num metal, de 0,6 a 0,95 em pedra e pano;
- **relevo**: `Bump` com ruído fino (Distance 0,002 a 0,03 m).
Beira gasta: `Geometry > Pointiness` ou nó `Bevel`, clareando metal e pedra na quina. Sujeira: escureça embaixo e nos cantos (`AmbientOcclusion`).
Metal: `Metallic` 1, cor clara, e algo no mundo para refletir; metal num mundo preto é preto.

**Forma.** Modificador `Bevel` (0,3 a 3 cm) em tudo que é feito por gente. `shade_smooth` em curva; `Weighted Normal` depois do Bevel.
Parafusos, juntas, cabos, painéis: três tamanhos de detalhe (grande, médio, miúdo), o miúdo só onde a câmera chega perto.
