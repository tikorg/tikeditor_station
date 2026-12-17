/* Exemplo: uma forma que só se reconhece pelos detalhes certos (o cérebro). Dois hemisférios com a fenda no meio,
   o lobo temporal embaixo do lado, dobras que serpenteiam no córtex, o cerebelo atrás com dobras paralelas e o
   tronco descendo. A mesma receita serve a qualquer coisa que tem um "jeito" próprio: uma noz, um coral, um pulmão,
   um motor: as partes que a fazem ser ela, nas proporções dela, olhadas numa foto de verdade antes de montar. */
function montar(THREE, kit) {
  const { estudio, material, forma, grupo, camera } = kit;
  const cena = estudio(new THREE.Scene(), { fundo: 'azul', ambiente: 0.55, brilho: 0.3 });
  const cerebro = new THREE.Group(); cena.add(cerebro);
  const massa = material.molhado(0xe8b0b6, { roughness: 0.45, clearcoat: 0.55, clearcoatRoughness: 0.32, sheenColor: new THREE.Color(0xffe2e8) });
  const dobras = { forca: 0.09, tamanho: 0.12 };
  // um hemisfério: um ovo deitado, mais alto na frente, achatado embaixo e no lado do meio (a fenda)
  const hemisferio = lado => forma.organica(1, {
    amplitude: 0.015, dobras, deformar: v => {
      if (v.x * lado < 0) v.x *= 0.2;
      v.x *= 0.66; v.z *= 1.28; v.y *= v.y < 0 ? 0.55 : 0.92;
      v.y += 0.1 * Math.cos(v.z * 1.1) - 0.04 * v.z;
    }
  });
  for (const lado of [-1, 1]) {
    const h = new THREE.Mesh(hemisferio(lado), massa); h.position.x = lado * 0.05; cerebro.add(h);
    // o lobo temporal: embaixo, do lado, apontando para a frente (o sulco entre ele e o resto é o que faz o cérebro)
    const t = new THREE.Mesh(forma.organica(1, { amplitude: 0.015, dobras, segmentos: 150, deformar: v => { v.z *= 0.72; v.y *= 0.34; v.x *= 0.34; v.y -= v.z * 0.12; } }), massa);
    t.position.set(lado * 0.42, -0.38, 0.12); cerebro.add(t);
  }
  // o cerebelo: dois lobos embaixo da parte de trás, com dobras finas e paralelas que ondulam
  const folhas = material.molhado(0xd99aa4, { roughness: 0.5, clearcoat: 0.5 });
  for (const lado of [-1, 1]) {
    const c = new THREE.Mesh(forma.organica(1, { amplitude: 0.01, segmentos: 180, dobras: { forca: 0.016, tamanho: 0.035, direcao: [0, 1, 0.6], ondula: 4.5, sulco: 0.7 }, deformar: v => { v.x *= 0.4; v.y *= 0.24; v.z *= 0.34; } }), folhas);
    c.position.set(lado * 0.3, -0.5, -0.72); c.rotation.z = -lado * 0.18; cerebro.add(c);
  }
  const tronco = forma.tubo([[0, -0.3, -0.25], [0, -0.8, -0.48], [0, -1.55, -0.52]], 0.17, { afinar: 0.1 });
  cerebro.add(new THREE.Mesh(tronco.geometria, material.molhado(0xd497a0, { roughness: 0.4 })));
  const sinais = grupo.particulas({ n: 50, cor: 0x7fd8ff, tamanho: [0.012, 0.03], caixa: [3.2, 2.4, 3.4], centro: [0, 0.1, 0] }); cena.add(sinais.grupo);
  const cam = camera.nova(32);
  const plano = (de, ate, mover) => ({ de, ate, cena, camera: cam, atualizar(t, local) { sinais.animar(t, { subir: 0.05 }); mover(local / (ate - de)); } });
  return {
    duracao: 10,
    falas: [{ em: 0.3, palavra: 'O' }, { em: 0.5, palavra: 'cérebro', destaque: true }, { em: 1.2, palavra: 'por' }, { em: 1.4, palavra: 'fora' }],
    planos: [
      Object.assign(plano(0, 2, u => camera.orbitar(cam, [0, -0.05, 0], 5.6, 0.6, Math.PI / 2 - 0.15, Math.PI / 2 + 0.15, u)), { rotulos: [{ titulo: 'CÉREBRO', sub: 'o córtex dobrado', cor: '#7fd8ff', de: 0.4, ate: 2, ancora: cerebro }] }),
      plano(2, 4, u => camera.orbitar(cam, [0, -0.05, 0], 5.4, 1.2, 0.55, 0.85, u)),
      plano(4, 6, u => camera.orbitar(cam, [0, 0, 0], 5.2, 4.4, -0.1, 0.1, u)),
      plano(6, 8, u => camera.orbitar(cam, [0, -0.35, -0.4], 4.6, 0.3, Math.PI + 0.5, Math.PI + 0.2, u)),
      plano(8, 10, u => camera.aproximar(cam, [0.7, 0.35, 0.3], [2.2, 0.7, 0.9], [1.4, 0.45, 0.6], u))
    ]
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 0.4, som: 'blip-2' }, // o rótulo
  { em: 2, som: 'air-short' }, // muda de plano
  { em: 4, som: 'air-short' },
  { em: 6, som: 'air-short' },
  { em: 8, som: 'air-short' },
];
