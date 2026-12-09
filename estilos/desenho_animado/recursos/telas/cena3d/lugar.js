/*
 * O lugar onde o objeto está: `kit.lugar(cena, { ... })` põe na cena um chão, uma parede atrás e um facho de luz de
 * cima, para o objeto (um modelo de `kit.modelo`, ou qualquer peça do estúdio) parecer pousado num lugar de verdade:
 * uma garagem, um balcão, um estúdio de foto, um palco. Sem lugar, o objeto flutua no fundo do estúdio.
 *
 * kit.lugar(cena, { chao, parede, corParede, distancia, largura, altura, facho, forca })
 *   chao       a cor do chão (0x24262b); false = sem chão
 *   parede     'ripas' (tábuas deitadas com vão, garagem ou loja), 'lisa' (fundo de estúdio) ou false (false)
 *   corParede  a cor da parede (0x15171b)
 *   distancia  a que distância a parede fica atrás do centro, em z negativo (3,2)
 *   largura, altura  o tamanho da parede (40 por 9)
 *   facho      true = um refletor de cima apontado para o centro; [x, y, z] = apontado para esse ponto (true)
 *   forca      a força do refletor (70)
 *   piso       'liso' (o de sempre) ou 'asfalto' (grão e manchas: rua, pátio, garagem, oficina, quadra)
 *   marcas     'faixas' (linhas ao longo de z, de estrada ou pista) ou 'vagas' (linhas de estacionamento dos dois lados)
 *   postes     [[x, z], ...]: postes de luz com a lâmpada acesa (rua, pátio, estacionamento)
 *   cones      [[x, z], ...]: cones de sinalização (pista, obra, treino)
 * Devolve { chao, parede, facho } (o que não foi posto vem null). O chão fica em y = 0, onde `kit.modelo` pousa.
 */
import * as THREE from 'three';

let graoT = null;
// o grão do asfalto: pontos claros e escuros e manchas largas, sorteados com semente (o mesmo sempre)
function grao() {
  if (graoT) return graoT;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  let s = 4711; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1), px = r() * 512, py = r() * 512, rr = 40 + r() * 110, esc = r() < 0.5; g.addColorStop(0, esc ? 'rgba(40,40,40,0.28)' : 'rgba(220,220,220,0.16)'); g.addColorStop(1, 'rgba(128,128,128,0)'); x.save(); x.translate(px, py); x.scale(rr, rr * (0.5 + r())); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 6.3); x.fill(); x.restore(); }
  for (let i = 0; i < 9000; i++) { const v = 60 + Math.floor(r() * 170); x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.5)'; x.fillRect(r() * 512, r() * 512, 1 + r() * 1.6, 1 + r() * 1.6); }
  graoT = new THREE.CanvasTexture(c); graoT.wrapS = graoT.wrapT = THREE.RepeatWrapping; graoT.repeat.set(14, 14); graoT.colorSpace = THREE.SRGBColorSpace; graoT.anisotropy = 8; return graoT;
}

export function lugar(cena, op = {}) {
  const r = { chao: null, parede: null, facho: null };
  if (op.chao !== false) {
    const asfalto = op.piso === 'asfalto';
    const mat = new THREE.MeshStandardMaterial({ color: op.chao != null ? op.chao : (asfalto ? 0x5a5d62 : 0x24262b), roughness: asfalto ? 0.95 : 0.6, metalness: asfalto ? 0 : 0.1 });
    if (asfalto) { mat.map = grao(); mat.bumpMap = mat.map; mat.bumpScale = 0.6; mat.envMapIntensity = 0.25; }
    r.chao = new THREE.Mesh(new THREE.PlaneGeometry(asfalto ? 80 : 40, asfalto ? 80 : 40), mat);
    r.chao.rotation.x = -Math.PI / 2; cena.add(r.chao);
  }
  if (op.marcas) {
    const tinta = new THREE.MeshStandardMaterial({ color: 0xd9d9d4, roughness: 0.8 }), linha = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), tinta); m.position.set(x, 0.006, z); cena.add(m); };
    if (op.marcas === 'faixas') [-7.2, -2.4, 2.4, 7.2].forEach(x => linha(0.12, 80, x, 0));
    else for (let z = -18; z <= 18; z += 3) { linha(5, 0.1, 5.8, z); linha(5, 0.1, -5.8, z); }
  }
  for (const [x, z] of op.postes || []) {
    const ferro = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.5, metalness: 0.6 }), p = new THREE.Group();
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6, 12), ferro); haste.position.y = 3;
    const braco = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.07), ferro); braco.position.set(0.6, 6, 0);
    const lampada = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.22), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d6, emissiveIntensity: 3 })); lampada.position.set(1.1, 5.94, 0);
    const luz = new THREE.SpotLight(0xfff2d6, 60, 22, 0.75, 0.8, 1.5); luz.position.set(1.1, 5.9, 0); luz.target.position.set(1.1, 0, 0);
    p.add(haste, braco, lampada, luz, luz.target); p.position.set(x, 0, z); if (x > 0) p.rotation.y = Math.PI; cena.add(p);
  }
  for (const [x, z] of op.cones || []) {
    const c = new THREE.Group(), laranja = new THREE.MeshStandardMaterial({ color: 0xf2611d, roughness: 0.55 });
    const corpo = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.55, 20), laranja); corpo.position.y = 0.3;
    const cinta = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 })); cinta.position.y = 0.33;
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), laranja); pe.position.y = 0.02;
    c.add(corpo, cinta, pe); c.position.set(x, 0, z); cena.add(c);
  }
  if (op.parede) {
    const L = op.largura || 40, A = op.altura || 9, z = -(op.distancia != null ? op.distancia : 3.2);
    const mat = new THREE.MeshStandardMaterial({ color: op.corParede != null ? op.corParede : 0x15171b, roughness: 0.5, metalness: op.parede === 'ripas' ? 0.4 : 0.05 });
    r.parede = new THREE.Group();
    if (op.parede === 'ripas') { const n = Math.max(1, Math.round(A / 0.6)); for (let i = 0; i < n; i++) { const ripa = new THREE.Mesh(new THREE.BoxGeometry(L, 0.52, 0.12), mat); ripa.position.set(0, 0.3 + i * 0.6, z); r.parede.add(ripa); } }
    else { const lisa = new THREE.Mesh(new THREE.PlaneGeometry(L, A), mat); lisa.position.set(0, A / 2, z); r.parede.add(lisa); }
    cena.add(r.parede);
  }
  if (op.facho !== false) {
    const alvo = Array.isArray(op.facho) ? op.facho : [0, 0, 0];
    r.facho = new THREE.SpotLight(0xffffff, op.forca != null ? op.forca : 70, 30, 0.5, 0.7, 1.6);
    r.facho.position.set(alvo[0], 9, alvo[2] + 2); r.facho.target.position.set(alvo[0], alvo[1], alvo[2]); cena.add(r.facho, r.facho.target);
  }
  return r;
}
