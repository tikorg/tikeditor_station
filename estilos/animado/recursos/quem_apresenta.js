// Quem apresenta no Palco (`palco_de_luz`): um boneco 3D da cintura para cima, na camada de baixo, no mesmo escuro do palco.
// Copie por cima do `cena.js` da tela `cena3d` e troque SÓ esta parte de cima.

/** As janelas, as mesmas de `quem` (segundos do vídeo). `falas`: quando a boca mexe. `gesto`: "mostra" | "peito" | "queixo" | "aponta";
    com `gestoEm`, o segundo em que ele muda para `depois`. A primeira já está em cena; as outras sobem de baixo do quadro. */
const VEZES = [
  { em: 0, ate: 2.7, falas: [[0.35, 2.4]], gesto: 'mostra', gestoEm: 1.3, depois: 'aponta', rosto: 'smile' },
  { em: 24.75, ate: 26.95, falas: [[25.05, 25.75], [25.8, 26.5]], gesto: 'queixo', rosto: 'neutral' },
  { em: 30.75, ate: 35.2, falas: [[31.05, 32.7], [33.1, 34.85]], gesto: 'peito', gestoEm: 32.65, depois: 'aponta', rosto: 'smile' },
];
/** O fim do vídeo. */
const FIM = 35.2;
/** A roupa e o cabelo (as peças em `estilos/desenho_animado/referencias/pecas.md`), e a semente do rosto. */
const ROUPA = { jacket: '#f3f1ee', pants: '#3b4a6b', boots: '#2a2a33', hat: 'hair', hair: '#3a2620', coque: true, jaleco: true, estetoscopio: true };
const SEMENTE = 3;

// ---- daqui para baixo não precisa mudar
const pessoa = (THREE, kit, vez, primeira, ultima) => {
  const D = kit.desenho, cena = new THREE.Scene();
  const mundo = D.mundo(cena, { jeito: 'fofinho', luz: 'dia', ceu: false, fundo: '#07080a', neblina: false, sol: [-0.5, 0.9, 1], sombra: { centro: [0, 1.2, 0], raio: 2 } });
  // o fundo vai num plano: a cor de limpeza do jeito fofinho é esquentada, e o preto virava vinho
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: '#15181c' }));
  D.semTinta(fundo); fundo.position.set(0, 1.35, -1.6); cena.add(fundo);
  const elenco = D.elenco(cena), ela = elenco.pessoa({ roupa: ROUPA, semente: SEMENTE });
  const cam = D.camera.nova(24), dura = vez.ate - vez.em, falando = (vez.falas ?? []).map(([a, b]) => [a - vez.em, b - vez.em]);
  // deitado a parte dele é estreita: a mão aberta para o lado sairia do quadro
  const mao = deitado => (deitado && vez.gesto === 'mostra' ? 'peito' : vez.gesto);
  const bracos = (t, deitado) => {
    if (vez.gesto === 'queixo') return { esq: 'queixo' };
    const dir = vez.depois ? D.anima.passa(t, vez.gestoEm - vez.em, mao(deitado), vez.depois) : mao(deitado);
    // deitado, o braço que sobra vai na cintura: solto ou aberto, ele sai pelo lado do quadro
    return deitado ? { dir, esq: 'cintura' } : ultima ? { dir, esq: 'mostra' } : { dir };
  };
  return { de: vez.em, ate: vez.ate, cena, camera: cam, atualizar(T) {
    const t = T - vez.em, deitado = cam.aspect > 1, alto = deitado ? 1.14 : 1.95, dist = alto / 2 / Math.tan((Math.PI * 12) / 180), x = deitado ? -0.47 : 0, y = deitado ? 1.37 : 1.86;
    // sobe de baixo do quadro, passa um pouco e assenta; no fim da vez dele, desce
    const entra = primeira ? 1 : 1 - Math.exp(-7 * t) * Math.cos(7 * t), sai = ultima ? 0 : Math.min(1, Math.max(0, (t - (dura - 0.42)) / 0.42)) ** 2.4;
    cam.position.set(x, y, dist); cam.lookAt(x, y, 0); cam.fov = 24; cam.updateProjectionMatrix();
    mundo.quadro(cam, t, { foco: [0, 1.4, 0], desfoque: 0, exposicao: 1.02, brilho: 0.1 });
    elenco.quadro(cam, t, [{ quem: ela, x: 0, z: 0, y: -1.5 * (1 - entra) - 1.6 * sai, rumo: 0, olhaCabeca: 'camera', expressao: vez.rosto ?? 'smile', falando, bracos: bracos(t, deitado), sombraContato: false }]);
  } };
};
export const montar = (THREE, kit) => {
  const nada = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
  nada.background = new THREE.Color('#050506');
  const planos = [];
  let ate = 0;
  VEZES.forEach((vez, i) => {
    if (vez.em > ate) planos.push({ de: ate, ate: vez.em, cena: nada, camera: cam, atualizar() {} });
    planos.push(pessoa(THREE, kit, { ...vez, ate: Math.min(FIM, vez.ate) }, vez.em === 0, i === VEZES.length - 1 && vez.ate >= FIM));
    ate = Math.min(FIM, vez.ate);
  });
  if (ate < FIM) planos.push({ de: ate, ate: FIM, cena: nada, camera: cam, atualizar() {} });
  return { duracao: FIM, planos };
};
export const sons = [];
