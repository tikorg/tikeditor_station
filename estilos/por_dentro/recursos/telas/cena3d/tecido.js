/* A carne: relevo miúdo, cor que varia, vasinhos e luz que entra um pouco no tecido, por cima de um material físico.
   Tudo é conta no próprio desenho (nenhuma imagem): vale para qualquer forma, com ou sem UV. O relevo tem quatro
   tamanhos presos à forma e cada um some quando fica menor que uns pixels (longe não chuvisca, perto tem detalhe). */
import * as THREE from 'three';
const VERT = `
  vTP = position; mat3 tM = mat3(modelViewMatrix);
  #ifdef USE_INSTANCING
    tM = tM * mat3(instanceMatrix); vTP += instanceMatrix[3].xyz * 3.17;
  #endif
  vTM = mat3(normalize(tM[0]), normalize(tM[1]), normalize(tM[2]));
`;
const FRAG_PARS = `
varying vec3 vTP; varying mat3 vTM; uniform vec4 uTec; uniform vec4 uTecE;
float tH(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec4 tRuido(vec3 x){ vec3 i = floor(x), w = fract(x), u = w*w*w*(w*(w*6.-15.)+10.), du = 30.*w*w*(w*(w-2.)+1.);
  float a=tH(i), b=tH(i+vec3(1,0,0)), c=tH(i+vec3(0,1,0)), d=tH(i+vec3(1,1,0)), e=tH(i+vec3(0,0,1)), f=tH(i+vec3(1,0,1)), g=tH(i+vec3(0,1,1)), h=tH(i+vec3(1,1,1));
  float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
  return vec4(du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z, k2+k5*u.z+k4*u.x+k7*u.z*u.x, k3+k6*u.x+k5*u.y+k7*u.x*u.y), a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z); }
vec3 tGrad = vec3(0.); float tMancha = .5; float tVaso = 0.; float tFundo = 0.;
void tecido(){
  vec3 p = vTP * uTecE.xyz; float f = uTec.x, px = length(fwidth(p));
  vec4 w0 = tRuido(p * f * .37 + 7.); p += w0.xyz * .22 / f;
  vec4 n1 = tRuido(p * f), n2 = tRuido(p * f * 2.37 + 3.1);
  float a1 = smoothstep(.6, .15, px * f), a2 = smoothstep(.6, .15, px * f * 2.37), a3 = smoothstep(.6, .15, px * f * 5.6), a4 = smoothstep(.6, .15, px * f * 13.);
  tGrad = n1.xyz * .5 * a1 + n2.xyz * .5 * a2;
  tFundo = (1. - n1.w) * .6 * a1 + (1. - n2.w) * .4 * a2;
  if (a3 > 0.) tGrad += tRuido(p * f * 5.6 + 1.7).xyz * .42 * a3;
  if (a4 > 0.) tGrad += tRuido(p * f * 13. + 5.3).xyz * .3 * a4;
  tGrad *= uTec.y * uTecE.xyz; tMancha = w0.w * .55 + n1.w * .45;
  if (uTecE.w > 0.) { vec4 v = tRuido(vTP * f * .62 + w0.xyz * .35 + 11.); float l = .045 + px * f; tVaso = (1. - smoothstep(l * .3, l, abs(v.w - .5))) * smoothstep(.42, .62, n2.w * .4 + w0.w * .6) * uTecE.w; }
}
`;
const CHUNK_LUZ = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  { float wr = uTec.w; float en = saturate( ( dot( geometryNormal, directLight.direction ) + wr ) / ( 1. + wr ) ) - dotNL; float mx = max( material.diffuseColor.r, max( material.diffuseColor.g, material.diffuseColor.b ) ) + 1e-4;
    reflectedLight.directDiffuse += .7 * max( en, 0. ) * directLight.color * BRDF_Lambert( material.diffuseColor * material.diffuseColor / mx ); }`);
export function aplicarTecido(m, tec) {
  if (m.userData.comCarne) return; m.userData.comCarne = true;
  const c = Object.assign({ escala: 6, relevo: 0.16, variar: 0.3, luz: 0.4, vasos: 0, esticar: [1, 1, 1] }, tec || {});
  m.onBeforeCompile = sh => {
    sh.uniforms.uTec = { value: new THREE.Vector4(c.escala, c.relevo, c.variar, c.luz) }; sh.uniforms.uTecE = { value: new THREE.Vector4(...c.esticar, c.vasos) };
    sh.vertexShader = 'varying vec3 vTP; varying mat3 vTM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <color_fragment>', `#include <color_fragment>
        tecido();
        { vec3 cor = diffuseColor.rgb; float mx = max(cor.r, max(cor.g, cor.b)) + 1e-4; vec3 cheia = cor * cor / mx;
          cor = mix(cor, cheia, clamp(tFundo * 1.1 - .25 + (tMancha - .5) * .8, 0., 1.) * min(1., uTec.z * 2.2));
          cor *= 1. + (tMancha - .5) * 1.6 * uTec.z - (tFundo - .5) * uTec.z;
          cor = mix(cor, vec3(.34, .018, .02), tVaso * .75); diffuseColor.rgb = cor; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (.8 + tFundo * .45), .05, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 g = vTM * tGrad; normal = normalize(normal - (g - dot(g, normal) * normal)); }`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        #ifdef USE_CLEARCOAT
        { vec3 g = vTM * tGrad * .55; clearcoatNormal = normalize(clearcoatNormal - (g - dot(g, clearcoatNormal) * clearcoatNormal)); }
        #endif`)
      .replace('#include <lights_physical_pars_fragment>', CHUNK_LUZ);
  };
  m.customProgramCacheKey = () => 'carne'; m.needsUpdate = true;
}
