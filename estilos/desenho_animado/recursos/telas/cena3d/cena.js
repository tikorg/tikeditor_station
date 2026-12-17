/* Exemplo do Desenho animado (20,5 s, 7 planos, 4 lugares): de noite, no sofá, a paciente passa mal olhando o celular;
   dentro dela, o exército de germes avança; de manhã a câmera desce do céu sobre a cidade até ela e segue com ela
   andando (o plano longo, 5,5 s); no consultório a médica entrega o remédio; ela entende e comemora; dentro dela, a
   pílula chega pulando e os germes somem; ao meio-dia ela vem leve no meio do povo e a câmera desce até ela. Leia para
   copiar o jeito (os lugares prontos com a luz da hora, as coisas com rosto, o mundo grande com gente e carros
   andando, a câmera que nunca para, o plano longo que leva de um lugar a outro, a fusão entre lugares, o objeto
   passando de mão em mão, a reação com clarão, tranco e efeito), nunca a história. */
export function montar(THREE, kit) {
  const D = kit.desenho, A = D.anima;
  const ANA = { roupa: 'paciente', semente: 5, cabelo: '#3a2618' };     // a mesma roupa e semente: a mesma Ana em todo lugar

  // ---------- o lugar 1: a sala de casa, à noite (um lugar pronto: os móveis, o abajur e a TV acesos) ----------
  const casa = new THREE.Scene(), Lcasa = D.lugarPronto(kit, casa, 'sala', { hora: 'noite' });
  const elencoCasa = D.elenco(casa), anaCasa = elencoCasa.pessoa(ANA), SOFA = Lcasa.marcas.sofa;

  // ---------- o lugar 2: dentro do corpo (montado à mão: um chão, a névoa, duas luzes e as coisas com rosto) ----------
  const dentro = new THREE.Scene();
  const dentroMundo = D.mundo(dentro, { luz: 'noite', ceu: false, neblina: [5, 26], fundo: '#3a0f22', sombra: { centro: [0, 0, -2], raio: 8 } });
  const carne = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), D.tinta('#b8506e', { molhado: 0.5 }));
  carne.rotation.x = -Math.PI / 2; carne.receiveShadow = true; dentro.add(carne);
  D.luz(dentro, { pos: [0, 3, -1], cor: '#ff9ab8', forca: 6, alcance: 12 });
  D.luz(dentro, { pos: [-3, 2, -7], cor: '#ffb36b', forca: 4, alcance: 10 });
  const elencoDentro = D.elenco(dentro);
  const germes = elencoDentro.coisas(16, { tipo: 'germe', tamanho: 0.5, semente: 4 }).map((quem, k) =>
    ({ quem, x: -2.4 + (k % 6) * 0.95 + (Math.floor(k / 6) % 2) * 0.45, z: -1.4 - Math.floor(k / 6) * 1.5, y: 0.3 + (k % 3) * 0.12 }));
  const chefe = elencoDentro.coisa({ tipo: 'germe', tamanho: 0.95 }), pilula = elencoDentro.coisa({ tipo: 'pilula', tamanho: 0.8 });
  const celulas = elencoDentro.coisas(5, { tipo: 'celula', tamanho: 1.1, semente: 2 }).map((quem, k) => ({ quem, x: -4 + k * 2, z: -10 - (k % 2) * 2, y: 1.2 + (k % 3) * 0.6 }));
  // tudo de dentro em todo plano de dentro (quem não está no plano vai com escala 0)
  const dentroVivo = (t, chega, foge) => [
    ...celulas.map(c => ({ ...c, expressao: foge ? 'smile' : 'nervous', rumo: 0 })),
    ...germes.map((g, k) => ({ quem: g.quem, x: g.x, y: g.y, z: g.z + chega, rumo: 0, expressao: foge ? 'shock' : 'angry', bracos: foge ? 'treme' : 'alto',
      escala: foge ? A.some(t, 16.6 + k * 0.07) : A.cresce(t, 3.05 + k * 0.05), treme: foge ? A.treme(t, 16.1, 17.8) : 0 })),
  ];

  // ---------- o lugar 3: a cidade (uma cena só, usada em dois planos) ----------
  const rua = new THREE.Scene();
  const cidadeMundo = D.mundo(rua, { luz: 'dourado', sombra: { centro: [0, 0, 0], raio: 30 }, neblina: [60, 230] });
  const cidade = D.pecas(kit, 'cidade'), carros = D.pecas(kit, 'carros'), natureza = D.pecas(kit, 'natureza');
  const grama = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), D.tinta('#8fb86a'));
  grama.rotation.x = -Math.PI / 2; grama.receiveShadow = true; rua.add(grama);
  for (let z = -150; z <= 60; z += 10) {                       // a avenida em z; uma rua transversal a cada 30 m
    const cruza = Math.round(z / 10) % 3 === 0;
    rua.add(cidade(cruza ? 'road-crossroad' : 'road-straight', { x: 0, z }));
    if (cruza) for (let x = -150; x <= 150; x += 10) if (x) rua.add(cidade('road-straight', { x, z, rumo: 90 }));
  }
  const PREDIOS = ['building-a', 'building-b', 'building-c', 'building-d', 'building-e', 'building-f', 'building-g', 'building-h', 'building-i', 'building-j', 'building-k', 'building-l'];
  const TORRES = ['building-skyscraper-a', 'building-skyscraper-b', 'building-skyscraper-c', 'building-skyscraper-d'];
  let n = 0;
  for (let bz = -140; bz <= 50; bz += 30) for (const lado of [-1, 1]) for (let bx = 1; bx <= 4; bx++) for (const dz of [-8, 4]) {
    const longe = bx > 2 || bz < -60;                            // as torres no fundo: a cidade cresce no horizonte
    rua.add(cidade(longe && n % 3 === 0 ? TORRES[n % TORRES.length] : PREDIOS[(n * 7) % PREDIOS.length], { x: lado * (bx * 13 - 1), z: bz + dz, rumo: lado > 0 ? -90 : 90 }));
    n++;
  }
  for (let z = -100; z <= 40; z += 9) for (const s of [-1, 1]) {
    rua.add(natureza(z % 2 ? 'tree_default' : 'tree_oak', { x: s * 6.6, z: z + 2, escala: 0.8 }));
    rua.add(cidade('light-square', { x: s * 5.6, z: z - 2, rumo: s > 0 ? -90 : 90 }));
  }
  const frota = ['sedan', 'taxi', 'suv', 'van', 'truck', 'hatchback-sports', 'delivery', 'sedan-sports', 'ambulance', 'police'].map((nome, i) => {
    const c = carros(nome); rua.add(c);
    return { c, faixa: i % 2 ? 1.8 : -1.8, v: (i % 2 ? -1 : 1) * (7 + (i % 3) * 2.5), z0: -95 + i * 19 };  // a hora de cada carro: nenhum passa embaixo da grua nem rente à câmera (conferido quadro a quadro)
  });
  const elencoRua = D.elenco(rua);
  const povo = elencoRua.multidao(40, { semente: 4 }).map((quem, i) => ({ quem, x: i % 2 ? 4.6 + (i % 3) * 0.5 : -5.4, z0: -70 + i * 3.4, v: (i % 4 < 2 ? 1 : -1) * (0.9 + (i % 5) * 0.12) }));
  const ana = elencoRua.pessoa(ANA);
  const travessia = elencoRua.multidao(7, { semente: 9 }).map((quem, i) => ({ quem, x: -4.3 + [-0.7, 0.7, -0.4, 0.9, -0.9, -1.3, -1.6][i], z0: [5.4, 5, 7.0, 7.6, 6.2, -0.2, -1.2][i], v: i < 5 ? -1.3 : 1.2 }));
  // o mundo vivo: os carros e a multidão andam em todo plano da rua (tudo pelo segundo t)
  const cidadeViva = (t, mais) => {
    for (const f of frota) { const z = ((f.z0 + f.v * t + 140) % 210 + 210) % 210 - 140; f.c.position.set(f.faixa, 0, z); f.c.rotation.y = f.v > 0 ? 0 : Math.PI; }
    return povo.map(p => ({ quem: p.quem, x: p.x, z: p.z0 + p.v * t, modo: 'andando', direcao: [0, Math.sign(p.v)], andou: Math.abs(p.v * t) })).concat(mais);
  };
  const X = -4.3, Z0 = 9, ANDA = 8.3, anaEm = t => Z0 - Math.max(0, t - ANDA) * 1.2;  // a calçada dela; anda para −z a 1,2 m/s
  const NASCER = [0.35, 0.42, -0.85];                                    // o sol nasce no fim da avenida, na frente dela

  // ---------- o lugar 4: o consultório (um lugar pronto, de dia) ----------
  const sala = new THREE.Scene(), Lcons = D.lugarPronto(kit, sala, 'consultorio', { hora: 'dia' }), salaMundo = Lcons.mundo;
  const elencoSala = D.elenco(sala);
  const medica = elencoSala.pessoa({ roupa: 'medica', semente: 3 });
  const anaSala = elencoSala.pessoa(ANA);
  const M = Lcons.marcas, MED = [M.medico.x, M.medico.z], SENTA = [M.paciente.x, M.paciente.z];

  const cam = D.camera.nova(40);
  // a grua: começa no céu, a cidade inteira contra o sol nascendo, e desce girando em volta dela pelo lado da rua
  // (do fim da avenida, para o lado, para ela) até a frente dela. Nunca por cima da cabeça: virar no ar em cima de
  // alguém mostra só o chão. Para exatamente onde o `segue` do resto do plano começa (sem corte: um plano só de 5,5 s)
  const DESCE = [{ pos: [X + 7, 30, Z0 + 28], alvo: [0, 16, -110] }, { pos: [X + 8, 14, Z0 + 6], alvo: [X, 1, Z0 - 6] },
    { pos: [X + 5, 5, Z0 - 3], alvo: [X, 1.1, Z0 - 0.5] }, { pos: [X + 0.7, 1.45, Z0 - 2.6], alvo: [X, 1.25, Z0 + 1] }];
  // do alto, na frente dela, por cima da calçada (longe da faixa dos carros): desce até o sorriso dela com o remédio
  const ALTO = [{ pos: [-3.6, 4.8, -3.2], alvo: [X, 0.9, 3.8] }, { pos: [-3.9, 3.2, -1.6], alvo: [X, 1.05, 1.7] }];

  return {
    duracao: 20.5,
    planos: [
      { // 1. a situação no primeiro quadro (ela passa mal no sofá, de noite, o celular na mão); a câmera chega perto
        de: 0, ate: 3, cena: casa, camera: cam,
        atualizar(t) {
          D.camera.plano(cam, Lcasa.camera('geral', cam), Lcasa.camera('perto', cam), t / 3, 'lenta');
          Lcasa.mundo.quadro(cam, t, { foco: [SOFA.x, 1.0, SOFA.z], desfoque: 4 });
          elencoCasa.quadro(cam, t, [{ ...SOFA, quem: anaCasa, expressao: t < 1.6 ? 'nervous' : 'pained', trocas: [1.6], segura: 'celular', bracos: { esq: 'cabeca' } }]);
        },
      },
      { // 2. dentro dela: os germes nascem um a um ("pop") e avançam para a câmera, que recua rente ao chão
        de: 3, ate: 5.5, cena: dentro, camera: cam, passagem: 'fusao',
        atualizar(t) {
          const l = (t - 3) / 2.5;
          D.camera.plano(cam, { pos: [0, 0.55, 3.4], alvo: [0, 0.65, -3], fov: 42 }, { pos: [0.5, 0.42, 4.2], alvo: [0, 0.8, -3] }, l, 'lenta');
          dentroMundo.quadro(cam, t, { foco: [0, 0.6, -0.4], desfoque: 5 });
          elencoDentro.quadro(cam, t, [...dentroVivo(t, l * 1.4, false),
            { quem: chefe, x: 0.2, y: 0.35, z: -0.4 + l * 1.4, rumo: 0, expressao: 'angry', bracos: { dir: 'aponta', esq: 'alto' }, escala: A.cresce(t, 3.0), falando: [[4.1, 5.2]] },
            { quem: pilula, escala: 0 }]);
        },
      },
      { // 3. o plano longo (5,5 s): de manhã, a grua desce do céu girando em volta dela e segue com ela andando
        de: 5.5, ate: 11, cena: rua, camera: cam, passagem: 'fusao',
        atualizar(t) {
          const z = anaEm(t), anda = t >= ANDA, k = (t - ANDA) / (11 - ANDA);
          if (!anda) D.camera.trajeto(cam, DESCE, (t - 5.5) / (ANDA - 5.5));
          else D.camera.segue(cam, [X, 0, z], { rumo: 180, atras: -2.6 - 0.5 * k, alto: 1.45 - 0.25 * k, lado: -0.7 + 1.4 * k, adiante: -1, olhaAlto: 1.25 });
          cidadeMundo.quadro(cam, t, { foco: [X, 1.2, z], desfoque: anda ? 7 : Math.max(0, (t - 7) * 4), sol: NASCER });
          elencoRua.quadro(cam, t, cidadeViva(t, [anda
            ? { quem: ana, x: X, z, modo: 'andando', direcao: [0, -1], andou: (t - ANDA) * 1.2, expressao: 'nervous', segura: 'celular', acenaCabeca: 16 }
            : { quem: ana, x: X, z, rumo: 180, expressao: 'nervous', segura: 'celular', acenaCabeca: 16 }]));
        },
      },
      { // 4. o consultório, por cima do ombro da Ana: a médica explica e entrega o remédio; a câmera gira devagar
        de: 11, ate: 14, cena: sala, camera: cam, passagem: 'fusao',
        atualizar(t) {
          D.camera.orbita(cam, [0.68, 1.1, -0.55], 2.9, 0.4, -72, -42, (t - 11) / 3);
          salaMundo.quadro(cam, t, { foco: [MED[0], 1.3, MED[1]], desfoque: 5 });
          const entregou = t >= 12.6;                                  // o objeto troca de mão no segundo certo
          const MAOS = [(MED[0] + SENTA[0]) / 2, 0.98, (MED[1] + SENTA[1]) / 2]; // onde as duas mãos se encontram
          elencoSala.quadro(cam, t, [
            { quem: medica, x: MED[0], z: MED[1], olhaPara: SENTA, expressao: 'smile', falando: [[11.2, 12.3], [12.9, 13.8]],
              // cada troca de gesto com `A.passa` (a mão vai em 0,3 s; nunca de um quadro para o outro)
              bracos: { dir: entregou ? A.passa(t, 12.7, MAOS, 'solto') : A.passa(t, 11.75, 'segura', MAOS, 0.5), esq: A.passa(t, 12.7, 'solto', 'mostra') },
              segura: entregou ? null : 'remedio', trocas: [12.6] },
            { quem: anaSala, x: SENTA[0], z: SENTA[1], olhaPara: MED, modo: 'sentado', assento: 0.46, expressao: t < 13.2 ? 'nervous' : 'neutral', trocas: [13.2],
              bracos: { dir: entregou ? A.passa(t, 12.7, MAOS, 'segura') : A.passa(t, 11.95, 'queixo', MAOS, 0.5) }, segura: entregou ? 'remedio' : null },
          ]);
        },
      },
      { // 5. a reação, de baixo: o susto vira riso, os braços sobem, estouro, tranco (o clarão é a passagem)
        de: 14, ate: 16, cena: sala, camera: cam, passagem: 'clarao',
        atualizar(t) {
          const viva = t >= 14.45, l = t - 14;
          D.camera.plano(cam, { pos: [SENTA[0] + 0.75, 0.72, SENTA[1] + 1.35], alvo: [SENTA[0], 1.12, SENTA[1]], fov: 36 }, { pos: [SENTA[0] + 0.6, 0.78, SENTA[1] + 1.1] }, l / 2, 'lenta');
          D.camera.tranco(cam, t, 14.45, 0.7);
          salaMundo.quadro(cam, t, { foco: [SENTA[0], 1.15, SENTA[1]], desfoque: 9 });
          const pulo = viva ? Math.max(0, Math.sin((t - 14.45) * 7)) * 0.07 * Math.exp(-(t - 14.45) * 1.5) : 0;
          elencoSala.quadro(cam, t, [
            { quem: anaSala, x: SENTA[0], z: SENTA[1], rumo: 45, modo: 'sentado', assento: 0.46, expressao: viva ? 'laugh' : 'shock', trocas: [14.45],
              bracos: { esq: A.passa(t, 14.45, 'solto', 'comemora', 0.2), dir: 'segura' }, segura: 'remedio', pulo },
            { quem: medica, x: MED[0], z: MED[1], olhaPara: SENTA, expressao: 'grin', bracos: { esq: 'mostra' } },
          ], viva && t < 15.2 ? [{ tipo: 'estouro', x: SENTA[0] + 0.1, y: 1.3, z: SENTA[1] - 0.15, w: 1.4, h: 1.4, u: (t - 14.45) / 0.75, cor: '#fff3b0' }] : []);
        },
      },
      { // 6. dentro dela de novo: a pílula chega com um "pop" e quica; os germes tremem e somem; o chefe foge voando
        de: 16, ate: 18.5, cena: dentro, camera: cam, passagem: 'fusao',
        atualizar(t) {
          D.camera.orbita(cam, [0, 0.55, 0.4], 3.2, 0.35, -25, 15, (t - 16) / 2.5);
          dentroMundo.quadro(cam, t, { foco: [0, 0.6, 0.4], desfoque: 5 });
          const [cx, cy, cz] = A.voa(t, 16.7, 0.9, [0.9, 0.4, -1.0], [4.5, 3.2, -8], 1.2);
          elencoDentro.quadro(cam, t, [...dentroVivo(t, 1.4, true),
            { quem: chefe, x: cx, y: cy, z: cz, rumo: 0, gira: Math.max(0, t - 16.7) * 400, expressao: 'shock', bracos: 'alto', escala: A.some(t, 17.5, 0.2) },
            { quem: pilula, x: 0, z: 0.4, rumo: 0, expressao: 'grin', bracos: A.passa(t, 16.4, 'aberto', 'comemora', 0.2), escala: A.cresce(t, 16.05), ...A.quica(t, 16.1) }]);
        },
      },
      { // 7. ao meio-dia (a luz conta a hora), do alto: ela vem leve no meio do povo e a câmera desce até o sorriso dela
        de: 18.5, ate: 20.5, cena: rua, camera: cam, passagem: 'fusao',
        atualizar(t) {
          const z = 4.2 - (t - 18.5) * 1.4;
          D.camera.trajeto(cam, ALTO, (t - 18.5) / 2);
          cidadeMundo.quadro(cam, t, { luz: 'dia', sol: [0.5, 1.4, 0.3], foco: [X, 1, z], desfoque: 3 });
          const junto = travessia.map(p => ({ quem: p.quem, x: p.x, z: p.z0 + p.v * (t - 18.5), modo: 'andando', direcao: [0, Math.sign(p.v)], andou: Math.abs(p.v) * (t - 18.5) }));
          elencoRua.quadro(cam, t, cidadeViva(t, [{ quem: ana, x: X, z, modo: 'andando', direcao: [0, -1], andou: (t - 18.5) * 1.4, expressao: 'grin', segura: 'remedio' }, ...junto]));
        },
      },
    ],
  };
}

/* Os sons da cena: um por coisa que acontece, no segundo em que ela acontece. */
export const sons = [
  { em: 3, som: 'pop' }, // os germes nascem
  { em: 12.65, som: 'tap' }, // o remédio chega na mão dela
  { em: 14.45, som: 'sparkle-click' }, // a reação, com o estouro
  { em: 16.05, som: 'pop' }, // a pílula chega
  { em: 16.6, som: 'bubble' }, // os germes somem
  { em: 17, som: 'bubble' },
];
