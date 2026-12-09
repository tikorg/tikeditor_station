/* Exemplo do Desenho animado (10 s, 3 planos): a paciente entra no consultório, a médica explica, a paciente
   entende e comemora. Leia para copiar o jeito (o lugar montado uma vez, os planos nos segundos, o foco em quem
   fala, a reação com tranco, clarão e efeito), nunca a história. */
export function montar(THREE, kit) {
  const D = kit.desenho, cena = new THREE.Scene();
  const mundo = D.mundo(cena, { luz: 'sala', sol: [0.75, 1.35, 1.0], sombra: { centro: [-0.3, 0, -0.4], raio: 4.8 }, ceu: false, neblina: false });
  const C = D.cenario;
  const pos = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; cena.add(o); return o; };
  pos(C.sala({ largura: 6.4, fundo: 5, altura: 2.8, parede: '#e3edef', piso: 'madeira', janela: { x: -1.25, largura: 1.7, altura: 1.25, peitoril: 0.95 }, porta: { lado: 'esquerda', z: 1.0 } }), 0, 0);
  pos(C.mesa({ computador: true }), 1.15, -1.45);
  pos(C.cadeiraGiratoria(), 1.15, -2.1);
  pos(C.cadeira(), 0.2, -0.62, 0.25);              // a cadeira da paciente, de frente para a câmera
  pos(C.maca(), -2.45, -1.2, Math.PI / 2);
  pos(C.armario(), 2.95, -1.0, -Math.PI / 2);
  pos(C.planta({ altura: 1.2 }), -2.75, -2.15);
  pos(C.planta({ altura: 0.8, semente: 7, vaso: '#3f7fd2' }), 2.45, -2.2);
  pos(C.quadro({ tipo: 'diploma' }), 1.15, -2.48, 0, 1.8);
  pos(C.quadro({ tipo: 'cartaz' }), 2.25, -2.48, 0, 1.6);
  pos(C.quadro({ tipo: 'arte', semente: 2, largura: 0.7, altura: 0.5 }), -3.13, -1.2, Math.PI / 2, 1.65);
  pos(C.relogio({ hora: [9, 40] }), 0.05, -2.47, 0, 2.25);

  const elenco = D.elenco(cena);
  const medica = elenco.pessoa({ roupa: 'medica', semente: 3 });
  const paciente = elenco.pessoa({ roupa: 'paciente', semente: 5, cabelo: '#3a2618' });
  const cam = D.camera.nova(44);
  const lerp = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
  const P0 = [-2.6, 0.95], P1 = [-0.35, -0.2];                    // da porta até ao lado da cadeira
  const CAMINHO = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
  const andar = t => { const u = Math.max(0, Math.min(1, (t - 0.2) / 2.6)); return [lerp(P0[0], P1[0], u), lerp(P0[1], P1[1], u), u]; };
  const MED = [1.2, -0.72], SENTADA = [0.24, -0.4];               // a médica na frente da mesa; a paciente na beira do assento

  return {
    duracao: 10,
    planos: [
      { // 1. o lugar: a câmera acompanha a paciente da porta até a médica, que acena
        de: 0, ate: 3.6, cena, camera: cam,
        atualizar(t) {
          const [x, z, u] = andar(t), anda = u > 0 && u < 1, k = Math.min(1, t / 3.2);
          D.camera.plano(cam, { pos: [-1.9, 1.6, 3.6], alvo: [-2.35, 1.0, 0.3], fov: 46 }, { pos: [0.15, 1.65, 4.0], alvo: [0.35, 0.95, -0.6] }, k, 'lenta');
          mundo.quadro(cam, t, { foco: [x, 1, z], desfoque: 0 });
          elenco.quadro(cam, t, [
            { quem: paciente, x, z, modo: anda ? 'andando' : 'parado', direcao: [P1[0] - P0[0], P1[1] - P0[1]], andou: u * CAMINHO, expressao: 'nervous', olhar: 0.6, virado: 1, projeta: true },
            { quem: medica, x: MED[0], z: MED[1], expressao: t < 2.4 ? 'smile' : 'grin', bracos: t < 2.4 ? { dir: 'segura' } : { esq: 'acena', dir: 'segura' }, aceno: 0.5 + 0.5 * Math.sin(t * 13), segura: 'prancheta', olhar: -0.7, virado: -1, trocas: [2.4], projeta: true },
          ]);
        },
      },
      { // 2. as duas: a médica explica (a boca no ritmo da fala), a paciente escuta
        de: 3.6, ate: 7.0, cena, camera: cam,
        atualizar(t, l) {
          D.camera.plano(cam, { pos: [-0.85, 1.32, 2.4], alvo: [0.75, 1.02, -0.6], fov: 34 }, { pos: [-0.62, 1.28, 2.05], alvo: [0.75, 1.02, -0.6] }, l / 3.4, 'lenta');
          D.camera.respira(cam, t, 0.6);
          mundo.quadro(cam, t, { foco: [MED[0], 1.3, MED[1]], desfoque: 5 });
          elenco.quadro(cam, t, [
            { quem: paciente, x: SENTADA[0], z: SENTADA[1], modo: 'sentado', assento: 0.46, expressao: t < 5.6 ? 'nervous' : 'neutral', olhar: 0.8, virado: 1, trocas: [5.6], bracos: { dir: 'queixo' }, projeta: true },
            { quem: medica, x: MED[0], z: MED[1], expressao: 'smile', falando: [[3.8, 4.7], [4.9, 6.0], [6.2, 6.9]], bracos: { esq: 'mostra', dir: 'segura' }, segura: 'prancheta', olhar: -0.8, virado: -1, projeta: true },
          ]);
        },
      },
      { // 3. o close: a paciente entende e comemora (estouro, clarão e um tranco na câmera)
        de: 7.0, ate: 10, cena, camera: cam,
        atualizar(t, l) {
          D.camera.plano(cam, { pos: [-0.5, 1.22, 2.05], alvo: [0.3, 1.1, -0.4], fov: 30 }, { pos: [-0.38, 1.2, 1.75], alvo: [0.3, 1.1, -0.4] }, l / 3.0, 'lenta');
          D.camera.tranco(cam, t, 8.2, 0.7);
          const clarao = t >= 8.2 ? Math.max(0, 0.35 * (1 - (t - 8.2) / 0.3)) : 0;
          mundo.quadro(cam, t, { foco: [SENTADA[0], 1.15, SENTADA[1]], desfoque: 9, clarao });
          const viva = t >= 8.2;
          const pulo = viva ? Math.max(0, Math.sin((t - 8.2) * 7)) * 0.06 * Math.exp(-(t - 8.2) * 1.5) : 0;
          elenco.quadro(cam, t, [
            { quem: paciente, x: SENTADA[0], z: SENTADA[1], modo: 'sentado', assento: 0.46, expressao: t < 7.7 ? 'neutral' : t < 8.2 ? 'shock' : 'laugh', trocas: [7.7, 8.2], olhar: 0.6, bracos: viva ? { esq: 'alto', dir: 'alto' } : { dir: 'peito' }, pulo, projeta: true },
            { quem: medica, x: MED[0], z: MED[1], expressao: t < 8.2 ? 'smile' : 'grin', bracos: { dir: 'segura' }, segura: 'prancheta', olhar: -0.8, virado: -1, trocas: [8.2], projeta: true },
          ], viva && t < 8.9 ? [{ tipo: 'estouro', x: SENTADA[0], y: 1.2, z: SENTADA[1] - 0.12, w: 1.4, h: 1.4, u: (t - 8.2) / 0.7, cor: '#fff3b0' }] : []);
        },
      },
    ],
  };
}
