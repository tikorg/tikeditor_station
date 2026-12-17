/* Exemplo: peças repetidas com estrias em relevo e a câmera andando de lado (a mielina num neurônio). A mesma
   receita faz um cabo com isolamento, um bambu, uma coluna de vértebras. */
function montar(THREE, kit) {
  const { estudio, material, forma, camera } = kit;
  const cena = estudio(new THREE.Scene(), { fundo: 'escuro', ambiente: 0.75, brilho: 0.15, limiar: 1.4 });
  const perfil = []; for (let i = 0; i <= 40; i++) { const s = i / 40; perfil.push([0.62 + 0.43 * Math.pow(Math.sin(Math.PI * s), 0.35), (s - 0.5) * 3.1]); }
  const gomo = forma.torno(perfil), capa = material.estrias(0xead3a2, { direcao: 'ao_longo', densidade: 2 });
  const fibra = new THREE.Group(); fibra.rotation.z = Math.PI / 2; cena.add(fibra);
  for (let i = -4; i <= 4; i++) { const m = new THREE.Mesh(gomo, capa); m.position.y = i * 3.55; fibra.add(m); }
  fibra.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 40, 48), material.molhado(0xc8875a)));
  const ancora = new THREE.Object3D(); ancora.position.set(0.4, 1.0, 0.6); cena.add(ancora);
  const cam = camera.nova(34);
  return {
    duracao: 5,
    falas: [{ em: 0.4, palavra: 'A' }, { em: 0.6, palavra: 'mielina', destaque: true }, { em: 1.3, palavra: 'é' }, { em: 1.5, palavra: 'a' }, { em: 1.7, palavra: 'capa' }, { em: 2.1, palavra: 'do' }, { em: 2.3, palavra: 'fio' }],
    planos: [{ de: 0, ate: 5, cena, camera: cam, atualizar(t) { camera.lado(cam, [0, 0, 0], 8.4, 1.3, -0.4, 1.6, t / 5); },
      rotulos: [{ titulo: 'MIELINA', sub: 'a capa de gordura do neurônio', cor: '#ffffff', de: 0.6, ate: 5, ancora }], painel: [] }]
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 0.6, som: 'blip-2' }, // o rótulo
];
