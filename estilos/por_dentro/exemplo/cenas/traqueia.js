/* Exemplo: voo dentro de um tubo (a traqueia). Serve para qualquer túnel: um vaso, um cano, um intestino, uma estrada. */
function montar(THREE, kit) {
  const { estudio, material, forma, grupo, camera, tempo } = kit;
  const cena = estudio(new THREE.Scene(), { fundo: ['#3a0812', '#120206'], ambiente: 0.5, brilho: 0.3, neblina: [1.5, 15] });
  const pts = []; for (let i = 0; i <= 12; i++) pts.push([Math.sin(i * 0.5) * 1.2, Math.cos(i * 0.4) * 0.8, -i * 6]);
  const tubo = forma.tubo(pts, 2.4, { segmentos: 400, lados: 48 });
  cena.add(new THREE.Mesh(tubo.geometria, material.molhado(0x9c1d30, { side: THREE.BackSide, roughness: 0.28, clearcoatRoughness: 0.12, sheen: 0.6, sheenColor: new THREE.Color(0xff8090) })));
  cena.add(grupo.aneisAoLongo(tubo.curva, 46, 2.36, 0.13, material.molhado(0xc4566a, { sheenColor: new THREE.Color(0xffb0b8) })));
  const gotas = grupo.particulas({ n: 70, cor: 0xfff3c4, tamanho: [0.03, 0.12], caixa: [3.2, 3.2, 40], centro: [0, 0, -18], semente: 4 });
  cena.add(gotas.grupo);
  const farol = new THREE.PointLight(0xffd8d0, 40, 18, 2); cena.add(farol);
  const cam = camera.nova(70);
  const gota = new THREE.Object3D(); cena.add(gota);
  return {
    duracao: 5,
    falas: [{ em: 0.4, palavra: 'O' }, { em: 0.7, palavra: 'vapor', destaque: true }, { em: 1.3, palavra: 'desce' }, { em: 1.8, palavra: 'pela' }, { em: 2.1, palavra: 'traqueia', destaque: true }],
    planos: [{
      de: 0, ate: 5, cena, camera: cam,
      atualizar(t) {
        const u = 0.02 + t * 0.035; camera.voar(cam, tubo.curva, u); farol.position.copy(cam.position);
        gotas.animar(t, { subir: 0, vento: [0, 0, 1.2] });
        gota.position.copy(tubo.curva.getPointAt(Math.min(0.99, u + 0.06)));
      },
      rotulos: [{ titulo: 'TRAQUEIA', sub: 'anéis de cartilagem', cor: '#ffffff', de: 1.8, ate: 5, ancora: gota }],
      painel: [{ tipo: 'velocidade', de: 0, ate: 1.2 }]
    }]
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 0.1, som: 'air' }, // a câmera entra voando
  { em: 1.8, som: 'blip-2' }, // o rótulo
];
