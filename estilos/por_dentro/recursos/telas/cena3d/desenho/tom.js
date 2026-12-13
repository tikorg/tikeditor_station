// Adaptado do kit MIT de mromidev (templates/bridge/shade.ts; LICENCA-MIT.txt nesta pasta), para a tela cena3d (three 0.160):
// só os tipos do TypeScript tirados. Os comentários são os do original.
// Stylised two-tone lighting for every world material (lighting.md 9.2, world part): albedo x mix(shadeCol, litCol,
// sunTerm), sunTerm = real shadow-map visibility x a soft N.L terminator. The sun visibility is captured inside three's
// own light loop (LFB), so nothing is computed twice. Character cards (cardShade) live in the CHAR agent's file and
// can import LFB / CHAR from here; world.ts sets every uniform below once per frame from LIGHTS.
import * as THREE from 'three';

export const TONE = {
  uLitCol: { value: new THREE.Vector3(1.5, 1.44, 1.32) }, uShadeCol: { value: new THREE.Vector3(0.6, 0.58, 0.86) },
  uShadeLift: { value: new THREE.Vector3() }, uLambert: { value: 0.35 }, uSideK: { value: 0.84 }, uTerm: { value: 0.2 },
  uBounce: { value: new THREE.Vector3() }, // warm bounce on shaded faces turned to the camera (golden only; day = 0)
  uSat: { value: 1 }, // world albedo saturation around its luminance (characters are not twoTone, so unaffected)
  uPontos: { value: 1 }, // (nosso) quanto as luzes de perto acendem: a noite inteira, de dia quase nada (o sol já acende tudo)
  uBoneco: { value: new THREE.Vector3() }, // (nosso) o piso da luz dos bonecos: à noite o rosto e a roupa ainda se leem
};
/** character-card uniforms (lighting.md 9.2 cardShade); world.ts keeps them in sync with LIGHTS for cardshade.ts */
export const CHAR = {
  uCharTint: { value: new THREE.Vector3(1, 0.94, 0.92) }, uCharShade: { value: 0.86 }, uGrad: { value: 0.07 },
  uBodyGrad: { value: 0.2 }, uSideTint: { value: new THREE.Vector3(0.92, 0.9, 0.96) },
};

// directional light 0 = the sun = the only shadow caster (three sorts shadow-casting lights first). Only the
// UNROLLED index 0 compiles the shadow block, so sunVis is written once.
export const LFB = THREE.ShaderChunk.lights_fragment_begin
  .replace("directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]")
  .replace("vDirectionalShadowCoord[ i ] ) : 1.0;", "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;");
if (!LFB.includes("directLight.color *= sunVis")) throw new Error("shade.ts: three lights_fragment_begin changed");

const TWO_TONE = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;                               // view space, towards the sun
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, sunV ), 0.0 );
  float sunTerm = sunVis * smoothstep( 0.0, uTerm, ndl );                     // 0 = cast/form shadow, 1 = lit
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( geometryNormal, upV ) );    // up-facing a bit brighter
  vec3 lit = uLitCol * mix( 1.0, ndl, uLambert );                             // keep some cosine modelling
  float facing = max( dot( geometryNormal, geometryViewDir ), 0.0 );        // 1 = faces the lens
  vec3 alb = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  reflectedLight.directDiffuse = alb * ( mix( uShadeCol, lit, sunTerm ) * skyK + uBounce * facing * clamp( 1.0 - dot( geometryNormal, upV ), 0.0, 1.0 ) * ( 1.0 - sunTerm ) )
    + uShadeLift * LIFT_K * ( 1.0 - sunTerm );
  reflectedLight.indirectDiffuse = vec3( 0.0 );                               // hemisphere/fill no longer used here
}
#endif
`;

/* (nosso) As luzes de perto: o poste, a janela acesa, o neon, a lanterna, a luminária do teto. Cada PointLight da cena
 * acende uma poça macia na cor dela, em cima dos dois tons do sol (o kit original jogava fora toda luz que não fosse o
 * sol). O terminador é largo e macio: a poça se espalha como tinta, sem o degrau duro da sombra. */
const PONTOS = /* glsl */ `
#if NUM_POINT_LIGHTS > 0
{
  vec3 pontos = vec3( 0.0 );
  PointLight pl; IncidentLight il;
  #pragma unroll_loop_start
  for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
    pl = pointLights[ i ];
    getPointLightInfo( pl, geometryPosition, il );
    pontos += il.color * smoothstep( -0.15, 0.45, dot( geometryNormal, il.direction ) );
  }
  #pragma unroll_loop_end
  pontos *= uPontos;
  pontos *= 1.0 / ( 1.0 + 0.3 * max( pontos.r, max( pontos.g, pontos.b ) ) );   // a poça satura macia, sem estourar perto da lâmpada
  vec3 albP = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  reflectedLight.directDiffuse += albP * pontos;
}
#endif
`;

const DECL = "#include <common>\nuniform vec3 uLitCol; uniform vec3 uShadeCol; uniform vec3 uShadeLift; uniform float uLambert; uniform float uSideK; uniform float uTerm; uniform vec3 uBounce; uniform float uSat; uniform vec3 uBoneco; uniform float uPontos;";

/* (nosso) o boneco nunca some no escuro: a luz dele não desce do piso da noite (o desenho sempre deixa o personagem legível) */
const BONECO = `
{
  vec3 albB = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  reflectedLight.directDiffuse = max( reflectedLight.directDiffuse, albB * uBoneco );
}
`;
/* (nosso) a cabeça chapada: a pele, o cabelo e o coque numa cor só, como no desenho feito à mão, sem o degrau dos dois
 * tons passando pelo meio do rosto. A cor só segue a luz como o corpo: o lado que a câmera vê (a direção até a câmera,
 * quase a mesma em toda a cabeça, contra a do sol) diz se é o tom do sol ou o da sombra, e a sombra de outra coisa
 * (sunVis) escurece como no corpo. As luzes de perto (`PONTOS`) entram depois, inteiras, como no corpo. Os dois tons
 * de antes ficam só um resto (20 %), para a cabeça não virar um recorte.
 * Por quê: a cabeça redonda em dois tons, com o cabelo grisalho caindo na testa, foi lida pelos jurados como uma
 * sombra suja (2026-12-10). */
const PLANO = `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunF = directionalLights[ 0 ].direction;
  float lado = sunVis * smoothstep( -0.25, 0.25, dot( geometryViewDir, sunF ) );   // 1 = a câmera vê o lado do sol
  vec3 albF = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  // o tom do sol na pele: o brilho da luz da cena com a cor dos personagens dela (charTint): o dourado é laranja forte
  // ([1,5; 0,68; 0,24]) e pintava o rosto de laranja (uma cabeça sem luz sai cor de pele no mesmo quadro)
  vec3 solF = uCharTint * ( dot( uLitCol, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( dot( uCharTint, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-3 ) );
  vec3 chapado = albF * mix( uShadeCol, solF, lado ) * mix( uSideK, 1.0, 0.75 ) + uShadeLift * LIFT_K * ( 1.0 - lado );
  reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, chapado, 0.8 );
}
#endif
`;
/** Lambert (or Phong: its specular term is kept, masked by the shadow) -> two-tone. Call once per material.
 *  (nosso) as luzes de perto (`PONTOS`) valem sempre; `boneco`: o piso da noite (`BONECO`); `plano`: a cabeça chapada
 *  (`PLANO`), antes das luzes de perto e do piso da noite. */
export function twoTone(m, liftK = 1, boneco = false, plano = false) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TONE);
    if (plano) sh.uniforms.uCharTint = CHAR.uCharTint;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", DECL + (plano ? "\nuniform vec3 uCharTint;" : "") + `\n#define LIFT_K ${liftK.toFixed(3)}`)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TWO_TONE + (plano ? PLANO : '') + PONTOS + (boneco ? BONECO : ''));
  };
  m.customProgramCacheKey = () => "twoTone7_" + liftK.toFixed(3) + (boneco ? "_b" : "") + (plano ? "_p" : "");
  return m;
}

// ---------------- tone-map inversion ----------------
// The composer ends in PBR-Neutral tone mapping, so a colour written to the scene buffer is NOT what lands on screen
// (toe: -0.04 linear offset, shoulder above 0.76). Self-lit things whose on-screen colour is a measured target (sky,
// fog, river) are written as untone(target): the linear value that the Neutral curve maps onto the target.
const neutral = (c) => {
  const x = Math.min(c[0], c[1], c[2]), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const v = c.map((k) => k - off), peak = Math.max(v[0], v[1], v[2]), S = 0.76;
  if (peak < S) return v;
  const d = 1 - S, np = 1 - (d * d) / (peak + d - S), g = 1 - 1 / (0.15 * (peak - np) + 1);
  return v.map((k) => (k * np) / peak * (1 - g) + np * g);
};
/** linear input that the Neutral tone map turns into the given on-screen colour (hex or THREE.Color, sRGB target) */
export const untone = (target, out = new THREE.Color()) => {
  const t = new THREE.Color(target); // linear working space
  const tt = [t.r, t.g, t.b].map((k) => Math.min(k, 0.985));
  let c = tt.slice();
  for (let i = 0; i < 60; i++) { const y = neutral(c); c = c.map((k, j) => Math.max(0, k + (tt[j] - y[j]))); }
  return out.setRGB(c[0], c[1], c[2]);
};
