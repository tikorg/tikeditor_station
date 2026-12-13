/*
 * A montagem (dynamic edit F36, 2026-12-08): `kit.montagem(cena, pecas, { ... })` monta uma cena peça por peça, como uma maquete
 * que se constrói na frente de quem vê: uma peça nova a cada `passo` (0,5 s, medido), cada uma crescendo do chão com um pop
 * (passa um pouco da altura e volta); com todas no lugar, o CONTORNO preto se desenha peça a peça. Com `branca: true` as
 * peças nascem brancas (uma maquete) e a COR de cada uma entra depois do contorno, também peça a peça. O contorno preto
 * pede um fundo claro (`kit.estudio(cena, { fundo: 'claro' })`): num fundo escuro ele some. A câmera recua e sobe para 3/4 de cima enquanto gira devagar, num ritmo
 * só, do começo ao fim (nunca freia). Serve para o consultório que se monta, a casa, a fábrica, a mesa de trabalho, o
 * bairro: qualquer lugar que a fala vai apresentar parte por parte.
 *
 * kit.montagem(cena, pecas, { de, passo, contorno, branca, cor, espessura, orbita })
 *   pecas      as peças NA ORDEM em que nascem: malhas ou grupos soltos (ou postos direto na cena), com o material final;
 *              cada uma cresce do chão dela (o ponto mais baixo). Do chão para cima: o piso primeiro, as paredes, os móveis
 *   de         o segundo (do plano) em que nasce a primeira peça (0)
 *   passo      os segundos entre uma peça e a próxima (0,5)
 *   contorno   o segundo em que o contorno começa a se desenhar (padrão: 0,4 s depois da última peça); false = sem contorno
 *   branca     true: as peças nascem brancas e ganham a cor depois (false: já nascem com a cor delas)
 *   cor        com `branca`: o segundo em que a cor começa a entrar (padrão: logo depois do último contorno); false = fica branca
 *   espessura  a grossura do contorno, em unidades da cena (padrão: 2 % do tamanho da montagem); `corDoContorno` troca o preto
 *   orbita     { alvo, distancia, altura, giro, recua }: onde a câmera olha ([x, y, z]; padrão o meio da montagem), quão
 *              longe e quão alto ela termina (padrão pelo tamanho), quantos graus por segundo ela gira (8) e quanto ela
 *              recua e sobe do começo ao fim (0 a 1; 0,25)
 * Devolve { grupo, animar(t), camera(cam, t), pops, fim }. `grupo` já está na cena. No `atualizar(t)` do plano chame
 * `animar(t)` e `camera(cam, t)` (no lugar de `kit.camera.orbitar`). `pops` são os segundos em que cada peça nasce: um
 * `pop` por peça nos `sons` da tela (`{ "som": "pop", "em": "entrada", "atraso": <segundo>, "ganho": 0.2 }`). `fim` é o
 * segundo em que a última cor entrou: o plano vai pelo menos até ele, com a câmera ainda girando.
 * Tudo sai do segundo `t`: o mesmo quadro desenha sempre igual.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp01 = x => Math.max(0, Math.min(1, x));
/** O pop: sobe passando um pouco do tamanho (~8 %) e assenta, em `dur` segundos. */
const pop = (t, em, dur = 0.42) => {
  if (t <= em) return 0;
  const p = (t - em) / dur;
  if (p >= 1.6) return 1;
  return 1 - Math.exp(-5.2 * p) * Math.cos(5.6 * p);
};
const suave = (t, em, dur) => { const p = clamp01((t - em) / dur); return p * p * (3 - 2 * p); };

const BRANCO = new THREE.Color(0xf2f0ec);

/** O contorno de uma malha: a mesma forma um pouco maior, só as costas, preta (o "casco invertido"). As normais são
    alisadas antes (um cubo de normais por face abriria fendas nos cantos). */
function casco(malha, cor) {
  const g = malha.geometry.clone();
  g.deleteAttribute('normal'); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
  const liso = mergeVertices(g, 1e-4); liso.computeVertexNormals(); g.dispose();
  const mat = new THREE.ShaderMaterial({
    uniforms: { espessura: { value: 0 }, cor: { value: new THREE.Color(cor) }, opacidade: { value: 0 } },
    vertexShader: 'uniform float espessura; void main() { vec4 m = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal); m.xyz += n * espessura; gl_Position = projectionMatrix * viewMatrix * m; }',
    fragmentShader: 'uniform vec3 cor; uniform float opacidade; void main() { gl_FragColor = vec4(cor, opacidade); }',
    side: THREE.BackSide, transparent: true, depthWrite: true
  });
  const c = new THREE.Mesh(liso, mat); c.renderOrder = -1; c.frustumCulled = false;
  return c;
}

export function montagem(cena, pecas, op = {}) {
  const lista = (Array.isArray(pecas) ? pecas : [pecas]).filter(p => p && p.isObject3D);
  const n = lista.length, de = op.de || 0, passo = op.passo || 0.5;
  const grupo = new THREE.Group(); cena.add(grupo);
  const caixaToda = new THREE.Box3();
  // cada peça num pivô no chão dela (o meio de baixo da caixa), para crescer do chão
  const itens = lista.map((obj, i) => {
    obj.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(obj); caixaToda.union(caixa);
    const pe = new THREE.Vector3((caixa.min.x + caixa.max.x) / 2, caixa.min.y, (caixa.min.z + caixa.max.z) / 2);
    const pivo = new THREE.Group(); pivo.position.copy(pe); grupo.add(pivo);
    if (obj.parent) obj.parent.remove(obj);
    obj.position.sub(pe); pivo.add(obj);
    // os materiais de cada malha, só desta peça (a cor entra peça a peça), com a cor final guardada
    const malhas = [];
    obj.traverse(o => {
      if (!o.isMesh) return;
      const mats = (Array.isArray(o.material) ? o.material : [o.material]).map(m => {
        const c = m.clone();
        return { m: c, cor: c.color ? c.color.clone() : null, mapa: c.map || null, emissiva: c.emissive ? c.emissive.clone() : null, branca: null };
      });
      o.material = Array.isArray(o.material) ? mats.map(x => x.m) : mats[0].m;
      malhas.push({ o, mats });
    });
    return { pivo, obj, malhas, nasce: de + i * passo, cascos: [] };
  });
  const tam = caixaToda.isEmpty() ? new THREE.Vector3(1, 1, 1) : caixaToda.getSize(new THREE.Vector3());
  const meio = caixaToda.isEmpty() ? new THREE.Vector3() : caixaToda.getCenter(new THREE.Vector3());
  const maior = Math.max(tam.x, tam.y, tam.z, 0.001);
  const ultima = de + (n - 1) * passo;
  const contornoEm = op.contorno === false ? null : (typeof op.contorno === 'number' ? op.contorno : ultima + 0.4);
  const passoDoContorno = Math.min(passo, 0.3);
  const branca = op.branca === true;
  const corEm = !branca || op.cor === false ? null : (typeof op.cor === 'number' ? op.cor : (contornoEm ?? ultima + 0.4) + (contornoEm !== null ? (n - 1) * passoDoContorno + 0.35 : 0));
  const passoDaCor = Math.min(passo, 0.3);
  const espessura = op.espessura || maior * 0.02;
  if (contornoEm !== null) for (const it of itens) for (const { o } of it.malhas) { const c = casco(o, op.corDoContorno || 0x0c0b10); o.add(c); it.cascos.push(c); }

  const giro = (op.orbita && op.orbita.giro != null ? op.orbita.giro : 8) * Math.PI / 180;
  const recua = op.orbita && op.orbita.recua != null ? clamp01(op.orbita.recua) : 0.25;
  const alvo = op.orbita && op.orbita.alvo ? new THREE.Vector3(...op.orbita.alvo) : new THREE.Vector3(meio.x, caixaToda.isEmpty() ? 0 : caixaToda.min.y + tam.y * 0.35, meio.z);
  const longe = op.orbita && op.orbita.distancia || maior * 1.6;
  const alto = op.orbita && op.orbita.altura || maior * 0.95;
  const a0 = op.orbita && op.orbita.angulo != null ? op.orbita.angulo * Math.PI / 180 : 0.55;
  const fim = corEm !== null ? corEm + (n - 1) * passoDaCor + 0.35 : (contornoEm !== null ? contornoEm + (n - 1) * passoDoContorno + 0.35 : ultima + 0.6);

  return {
    grupo,
    pops: itens.map(it => +it.nasce.toFixed(3)),
    fim: +fim.toFixed(3),
    animar(t) {
      itens.forEach((it, i) => {
        // nasce: cresce do chão com o pop; os lados abrem um pouco menos que a altura (a parede extruda para cima)
        const p = pop(t, it.nasce);
        it.pivo.visible = p > 0.001;
        it.pivo.scale.set(0.6 + 0.4 * Math.min(1.04, p), Math.max(0.001, p), 0.6 + 0.4 * Math.min(1.04, p));
        // o contorno
        const k = contornoEm === null ? 0 : suave(t, contornoEm + i * passoDoContorno, 0.25);
        for (const c of it.cascos) { c.material.uniforms.espessura.value = espessura * k; c.material.uniforms.opacidade.value = k; c.visible = k > 0.001; }
        // a cor: do branco à cor da peça; a textura volta no meio da troca
        const q = !branca ? 1 : corEm === null ? 0 : suave(t, corEm + i * passoDaCor, 0.3);
        for (const { mats } of it.malhas) for (const x of mats) {
          if (x.cor) x.m.color.copy(BRANCO).lerp(x.cor, q);
          if (x.emissiva) x.m.emissive.copy(x.emissiva).multiplyScalar(q);
          if (x.mapa) { const quer = q >= 0.5 ? x.mapa : null; if (x.m.map !== quer) { x.m.map = quer; x.m.needsUpdate = true; } }
        }
      });
    },
    camera(cam, t) {
      // recua e sobe num ritmo só do começo ao fim; o giro nunca freia
      const u = clamp01((t - de) / Math.max(0.5, fim - de));
      const d = longe * (1 - recua * 0.45 + recua * 0.45 * u);
      const h = alto * (1 - recua + recua * u);
      const a = a0 + giro * t;
      cam.position.set(alvo.x + Math.sin(a) * d, alvo.y + h, alvo.z + Math.cos(a) * d);
      cam.lookAt(alvo);
    }
  };
}
