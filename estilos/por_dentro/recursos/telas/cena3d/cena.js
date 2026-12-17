/* A cena padrão desta tela (o coração dos exemplos): troque pela cena do vídeo, com `export function montar`.
 Exemplo: um órgão vivo e brilhante (o coração) com vasos por cima, gordura e partículas. A mesma receita faz
   qualquer forma orgânica: um rim, uma semente, uma fruta, uma pedra. */
export function montar(THREE, kit) {
  const { estudio, material, forma, grupo, efeito, camera } = kit;
  const cena = estudio(new THREE.Scene(), { fundo: 'vinho', ambiente: 0.45, brilho: 0.35, limiar: 1.0 });
  const coracao = new THREE.Group(); cena.add(coracao);
  const pele = material.molhado(0x4a0912, { sheenColor: new THREE.Color(0xff6070) });
  const corpo = new THREE.Mesh(forma.organica(1, { amplitude: 0.05, deformar: v => { v.y *= 1.2; if (v.y < 0) { const k = 1 + v.y * 0.42; v.x *= k; v.z *= k; } v.z *= 0.9; v.x += v.y * v.y * 0.08; } }), pele);
  corpo.rotation.z = 0.3; coracao.add(corpo);
  const atrio = new THREE.Mesh(forma.organica(0.5, { amplitude: 0.04, frequencia: 2.4, segmentos: 64 }), pele); atrio.position.set(-0.55, 0.95, -0.15); coracao.add(atrio);
  const vaso = (pts, r, cor) => coracao.add(new THREE.Mesh(forma.tubo(pts, r).geometria, material.molhado(cor, { roughness: 0.25 })));
  vaso([[0.1, 0.8, 0], [0.2, 1.6, 0.05], [-0.1, 2.25, 0], [-0.75, 2.2, -0.15], [-1.05, 1.5, -0.3], [-1.0, 0.4, -0.5]], 0.3, 0xb3192e);
  vaso([[0.25, 0.7, 0.45], [0.15, 1.5, 0.55], [0.6, 2.0, 0.45], [1.25, 1.85, 0.2]], 0.24, 0x5a3fd0);
  [[0.6, -0.3, 0xc4243a], [0.4, 0.2, 0x6a48e0], [0.75, 0.9, 0x6a48e0]].forEach(([la, lo, cor], k) => {
    const pts = []; for (let i = 0; i < 7; i++) pts.push([la - i * 0.11, lo + Math.sin(i * 0.7 + k) * 0.18 + i * 0.04]);
    coracao.add(new THREE.Mesh(forma.fioNaSuperficie(corpo, pts, 0.035), material.molhado(cor)));
  });
  const gordura = material.organico(0xe9c27a, { roughness: 0.45, clearcoat: 0.5 });
  for (let i = 0; i < 9; i++) { const p = forma.pontoNaSuperficie(corpo, 0.5 + (i % 3) * 0.06, -0.9 + i * 0.22); const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), gordura); f.position.copy(p); f.scale.set(1.3, 0.35, 0.8); f.lookAt(p.clone().multiplyScalar(2)); coracao.add(f); }
  const ouro = grupo.particulas({ n: 40, cor: 0xffc95a, tamanho: [0.02, 0.05], caixa: [4, 5, 2], centro: [0, 0.5, 0.8] }); cena.add(ouro.grupo);
  const cam = camera.nova(34);
  return {
    duracao: 5,
    falas: [{ em: 0.4, palavra: 'A' }, { em: 0.6, palavra: 'adrenalina', destaque: true }, { em: 1.4, palavra: 'acelera' }, { em: 2.0, palavra: 'o' }, { em: 2.2, palavra: 'coração', destaque: true }],
    planos: [{
      de: 0, ate: 5, cena, camera: cam,
      atualizar(t) { coracao.scale.setScalar(1 + 0.04 * efeito.pulso(t, 96)); coracao.rotation.y = Math.sin(t * 0.3) * 0.25; ouro.animar(t, { subir: 0.15 }); camera.aproximar(cam, [-0.1, 0.75, 0], 10.5, 9.2, t / 5); },
      rotulos: [{ titulo: 'ADRENALINA', sub: 'o coração fica sensível', cor: '#ffb347', de: 0.6, ate: 5, ancora: atrio }],
      painel: [{ tipo: 'barra', nome: 'BATIMENTOS', de: 0.3, ate: 5, valor: t => 0.45 + 0.4 * Math.min(1, t / 3), cor: '#3ef08f' }]
    }]
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 0.3, som: 'blip-1' }, // a barra aparece
  { em: 0.6, som: 'heartbeat' }, // o rótulo chega com uma batida
  { em: 2.5, som: 'heartbeat' },
];
