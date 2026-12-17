/* Exemplo fora do corpo: o pistão de um motor num cilindro de vidro, com a faísca e a explosão. Mostra metal, vidro,
   luz que brilha e um movimento mecânico calculado a partir do segundo. */
function montar(THREE, kit) {
  const { estudio, material, camera, tempo } = kit;
  const cena = estudio(new THREE.Scene(), { fundo: 'azul', ambiente: 0.9, brilho: 0.6, limiar: 1.1 });
  const g = new THREE.Group(); cena.add(g);
  const cil = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.8, 96, 1, true), material.vidro(0xd8ecff, { thickness: 0.15 })); cil.position.y = 1.1; g.add(cil);
  const metal = material.metal(), escuro = material.metal(0x3a3f48, { roughness: 0.35 });
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.3, 96), escuro); tampa.position.y = 2.65; g.add(tampa);
  const vela = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 32), material.plastico(0xf2f2f2)); vela.position.y = 3.05; g.add(vela);
  const faisca = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), material.luz(0xbfe8ff, 3)); faisca.position.y = 2.45; g.add(faisca);
  const pistao = new THREE.Group(); g.add(pistao); pistao.add(new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.75, 96), metal));
  [0.2, 0.08, -0.04].forEach(y => { const a = new THREE.Mesh(new THREE.TorusGeometry(0.885, 0.02, 12, 96), escuro); a.rotation.x = Math.PI / 2; a.position.y = y; pistao.add(a); });
  const biela = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.7, 0.18), metal); g.add(biela);
  const vira = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 96), escuro); vira.rotation.x = Math.PI / 2; vira.position.y = -1.6; g.add(vira);
  const fogoM = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const fogo = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 1, 64), fogoM); g.add(fogo);
  const luzFogo = new THREE.PointLight(0xff8a2a, 0, 8, 2); luzFogo.position.y = 2.1; g.add(luzFogo);
  const cam = camera.nova(34);
  return {
    duracao: 5,
    falas: [{ em: 0.4, palavra: 'A' }, { em: 0.6, palavra: 'faísca', destaque: true }, { em: 1.2, palavra: 'explode' }, { em: 1.8, palavra: 'o' }, { em: 2.0, palavra: 'combustível', destaque: true }],
    planos: [{ de: 0, ate: 5, cena, camera: cam,
      atualizar(t) {
        const a = t * 2.6, R = 0.55, L = 1.7, yP0 = -1.6 + Math.cos(a) * R, xP0 = Math.sin(a) * R, yP = yP0 + Math.sqrt(L * L - xP0 * xP0);
        pistao.position.y = yP; biela.position.set(xP0 / 2, (yP + yP0) / 2, 0.2); biela.rotation.z = Math.atan2(xP0, yP - yP0); vira.rotation.z = -a;
        const topo = Math.pow(Math.max(0, Math.cos(a)), 40), queima = tempo.clamp01(Math.sin(a) * 1.2) * Math.max(0, Math.cos(a - 0.6)), alto = 2.45 - (yP + 0.375);
        fogo.scale.y = Math.max(0.01, alto); fogo.position.y = yP + 0.375 + alto / 2; fogoM.opacity = 0.75 * Math.max(topo, queima); luzFogo.intensity = 60 * Math.max(topo, queima);
        faisca.scale.setScalar(1 + 6 * topo); g.rotation.y = Math.sin(t * 0.25) * 0.3; camera.aproximar(cam, [0, 0.6, 0], [3.2, 1.3, 8.6], [2.6, 1.0, 7.6], t / 5);
      },
      rotulos: [{ titulo: 'PISTÃO', sub: 'desce com a explosão', cor: '#ffb347', de: 1.2, ate: 5, ancora: pistao }], painel: [] }]
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 1.2, som: 'blip-2' }, // o rótulo
  { em: 2.42, som: 'knock', volume: 140 }, // a explosão empurra o pistão (a conta do `atualizar`: uma volta a cada 2,42 s)
  { em: 4.83, som: 'knock', volume: 140 },
];
