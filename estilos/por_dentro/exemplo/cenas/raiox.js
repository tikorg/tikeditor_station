/* Exemplo: o corpo de vidro do raio-X com o que está dentro e um anel de leitura passando. Serve para mostrar o
   interior de qualquer coisa: uma máquina, um aparelho, uma casa. */
function montar(THREE, kit) {
  const { estudio, material, forma, camera } = kit;
  const cena = estudio(new THREE.Scene(), { fundo: ['#0b2440', '#02060c'], ambiente: 0.4, brilho: 0.55, limiar: 0.55 });
  const vidro = material.raiox(0x3fb8ff), corpo = new THREE.Group(); cena.add(corpo);
  const parte = (geo, x, y, rz = 0) => { const m = new THREE.Mesh(geo, vidro); m.position.set(x, y, 0); m.rotation.z = rz; corpo.add(m); };
  parte(new THREE.SphereGeometry(0.62, 64, 48), 0, 2.55); parte(new THREE.CapsuleGeometry(0.62, 1.1, 16, 48), 0, 1.15);
  parte(new THREE.CapsuleGeometry(0.17, 1.0, 12, 24), -0.85, 1.25, 0.18); parte(new THREE.CapsuleGeometry(0.17, 1.0, 12, 24), 0.85, 1.25, -0.18);
  parte(new THREE.CapsuleGeometry(0.2, 1.1, 12, 24), -0.3, -0.45); parte(new THREE.CapsuleGeometry(0.2, 1.1, 12, 24), 0.3, -0.45);
  const cerebro = new THREE.Mesh(forma.organica(0.38, { amplitude: 0.05, frequencia: 5, segmentos: 64 }), material.molhado(0xffa8c4, { emissive: new THREE.Color(0x401020), emissiveIntensity: 0.4 }));
  cerebro.position.set(0, 2.6, 0); cerebro.scale.set(1.1, 0.9, 1.15); corpo.add(cerebro);
  const coracao = new THREE.Mesh(forma.organica(0.2, { amplitude: 0.03, frequencia: 3, segmentos: 48 }), material.molhado(0xff3b4e, { emissive: new THREE.Color(0x801020), emissiveIntensity: 0.6 })); coracao.position.set(0.12, 1.35, 0.15); corpo.add(coracao);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 12, 96), material.luz(0x9fe8ff, 2)); anel.rotation.x = Math.PI / 2; anel.scale.z = 0.4; corpo.add(anel);
  const cam = camera.nova(36);
  return {
    duracao: 5,
    falas: [{ em: 0.4, palavra: 'Ela' }, { em: 0.7, palavra: 'chega' }, { em: 1.1, palavra: 'no' }, { em: 1.3, palavra: 'cérebro', destaque: true }],
    planos: [{ de: 0, ate: 5, cena, camera: cam, atualizar(t) { anel.position.y = 1.9 + Math.sin(t * 1.2) * 0.9; corpo.rotation.y = Math.sin(t * 0.4) * 0.35; camera.aproximar(cam, [0, 2.25, 0], [0, 0, 4.6], [0, 0, 4.0], t / 5); },
      rotulos: [{ titulo: 'CÉREBRO', sub: 'onde ela age', cor: '#ffd43b', de: 1.3, ate: 5, ancora: cerebro }], painel: [] }]
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 1.3, som: 'blip-2' }, // o rótulo
];
