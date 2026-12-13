/*
 * As luzes que aparecem no quadro (nosso): o poste da rua, a lanterna de papel, o letreiro de neon, a janela acesa, a
 * luminária do teto, a tela acesa. Cada uma é a peça que se vê (acesa: passa do limiar do brilho de lente) e a luz de
 * perto que ela joga no lugar (uma poça macia na cor dela, em `mundo.luz`). É o que faz a noite e o interior parecerem
 * de cinema: a luz vem de algum lugar do quadro.
 *
 * `const L = kit.desenho.luminarias(cena)`, uma vez por lugar; cada peça pousa em `{ x, y, z, rumo }` (graus), a frente
 * para +z, e devolve o grupo com `.luz` (a PointLight: `forca` 0 apaga, um pisca é mudar a `intensity` por quadro).
 * Medidas em metros. Uma cena aguenta até ~8 luzes de perto sem pesar o desenho (cada uma custa em todo pixel).
 */
import * as THREE from 'three';
import { tinta, luz, sombras } from './mundo.js';

const caixa = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const cil = (r0, r1, h, mat, x = 0, y = 0, z = 0, lados = 14) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, lados), mat); m.position.set(x, y, z); return m; };

/* o letreiro: o texto desenhado em canvas, as letras na cor sobre o fundo (a cor da placa) e as letras sobre o preto
   (o brilho: só as letras e o tubo acendem, a placa clara de uma loja não vira um clarão) */
const letreiros = new Map();
function texturaDoLetreiro(texto, cor, fundo, borda, soBrilho = false) {
  const k = [texto, cor, fundo, borda, soBrilho].join('|');
  let t = letreiros.get(k);
  if (t) return t;
  const H = 256, fonte = `900 ${Math.round(H * 0.62)}px "Anton", "Bebas Neue", "Archivo Black", Impact, "DejaVu Sans", sans-serif`;
  const med = document.createElement('canvas').getContext('2d'); med.font = fonte;
  const W = Math.max(H, Math.ceil(med.measureText(texto).width + H * 0.7));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = soBrilho ? '#000000' : fundo; g.fillRect(0, 0, W, H);
  if (borda) { g.strokeStyle = cor; g.lineWidth = H * 0.05; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16); }
  g.font = fonte; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cor;
  g.fillText(texto, W / 2, H * 0.54);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData.proporcao = W / H;
  letreiros.set(k, t);
  return t;
}

export function criarLuminarias(cena) {
  const ferro = () => tinta('#2a2d36');
  const pousar = (g, op) => {
    g.position.set(op.x || 0, op.y || 0, op.z || 0); g.rotation.y = THREE.MathUtils.degToRad(op.rumo || 0);
    cena.add(g); g.updateMatrixWorld(true); return g;
  };
  // a luz num ponto da peça (no espaço dela), já no mundo
  const acender = (g, local, op, padrao) => {
    const p = new THREE.Vector3(...local).applyMatrix4(g.matrixWorld);
    g.luz = luz(cena, { pos: [p.x, p.y, p.z], cor: op.cor || padrao.cor, forca: op.forca != null ? op.forca : padrao.forca, alcance: op.alcance || padrao.alcance });
    return g;
  };
  return {
    /** O poste da rua: o braço para +z e a lâmpada acesa na ponta. `altura` (4,2), `cor` ('#ffcf8a'), `forca` (7), `alcance` (10). */
    poste(op = {}) {
      const h = op.altura || 4.2, cor = op.cor || '#ffcf8a', g = new THREE.Group();
      g.add(cil(0.07, 0.11, h, ferro(), 0, h / 2, 0, 10), caixa(0.07, 0.07, 0.95, ferro(), 0, h - 0.03, 0.42));
      const cupula = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 16, 1, true), tinta('#2a2d36', { lados: true })); cupula.position.set(0, h - 0.13, 0.85); g.add(cupula);
      g.add(cil(0.2, 0.2, 0.05, tinta(cor, { brilho: 3 }), 0, h - 0.26, 0.85, 16));
      sombras(g, true, false); pousar(g, op);
      return acender(g, [0, h - 0.7, 0.85], op, { cor, forca: 24, alcance: 14 });
    },
    /** A lanterna de papel pendurada (o boteco, a rua do Japão, a festa): `cor` ('#e8402e'), `altura` do chão (2,6). */
    lanterna(op = {}) {
      const cor = op.cor || '#e8402e', y = op.altura || 2.6, g = new THREE.Group();
      const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 12), tinta(cor, { brilho: 1.6 })); corpo.scale.y = 1.35; corpo.position.y = y; g.add(corpo);
      g.add(cil(0.15, 0.15, 0.06, ferro(), 0, y + 0.37, 0), cil(0.15, 0.15, 0.06, ferro(), 0, y - 0.37, 0), cil(0.012, 0.012, 0.5, ferro(), 0, y + 0.65, 0, 6));
      for (const k of [-0.16, 0, 0.16]) { const aro = new THREE.Mesh(new THREE.TorusGeometry(0.26 * Math.sqrt(1 - (k / 0.36) ** 2), 0.008, 6, 24), ferro()); aro.rotation.x = Math.PI / 2; aro.position.y = y + k; g.add(aro); }
      pousar(g, op);
      return acender(g, [0, y - 0.1, 0.35], op, { cor, forca: 7, alcance: 6 });
    },
    /** O letreiro de neon: `texto` (1 a 3 palavras), `cor` das letras ('#ff4fa3'), `fundo` ('#1a1420'), `altura` da letra
     *  (0,6 m), `borda` (true: o tubo em volta), `brilho` (2,4; a placa de loja de dia: 0,5). Na parede: `z` encostado, `y` a altura do meio. */
    letreiro(texto, op = {}) {
      const cor = op.cor || '#ff4fa3', fundo = op.fundo || '#1a1420', borda = op.borda !== false;
      const tex = texturaDoLetreiro(String(texto), cor, fundo, borda), acesas = texturaDoLetreiro(String(texto), cor, fundo, borda, true);
      const h = op.altura || 0.6, w = h * tex.userData.proporcao, g = new THREE.Group();
      g.add(caixa(w + 0.08, h + 0.08, 0.1, ferro(), 0, 0, -0.05));
      const placa = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tinta('#ffffff', { mapa: tex, brilho: op.brilho != null ? op.brilho : 2.4, corBrilho: '#ffffff', mapaBrilho: acesas }));
      placa.position.z = 0.002; placa.userData.texto = String(texto); g.add(placa); g.name = 'letreiro';  // a conta dos planos diz quando ele sai cortado na borda
      pousar(g, { y: 2.8, ...op });
      g.largura = w;
      return acender(g, [0, -h * 0.2, 0.6], op, { cor, forca: 9, alcance: 7 });
    },
    /** A janela acesa (a casa à noite, o prédio, a loja): `largura` (1,2), `altura` (1,4), `cor` da luz ('#ffd890'),
     *  `luzFora` (true: a luz sai pela janela e acende a calçada). Encoste na parede, a frente para fora. */
    janela(op = {}) {
      const w = op.largura || 1.2, h = op.altura || 1.4, cor = op.cor || '#ffd890', g = new THREE.Group();
      g.add(caixa(w, h, 0.04, tinta(cor, { brilho: 1.8 }), 0, 0, 0));
      const m = ferro();
      g.add(caixa(w + 0.12, 0.08, 0.1, m, 0, h / 2, 0.03), caixa(w + 0.12, 0.08, 0.1, m, 0, -h / 2, 0.03), caixa(0.08, h, 0.1, m, -w / 2, 0, 0.03), caixa(0.08, h, 0.1, m, w / 2, 0, 0.03));
      g.add(caixa(0.05, h, 0.06, m, 0, 0, 0.03), caixa(w, 0.05, 0.06, m, 0, 0, 0.03));
      pousar(g, { y: 1.7, ...op });
      if (op.luzFora === false) return g;
      return acender(g, [0, -h * 0.1, 0.9], op, { cor, forca: 7, alcance: 6 });
    },
    /** A luminária do teto (a sala, o escritório, a loja, o laboratório): `tipo` 'tubo' (a fluorescente, 1,2 m) ou
     *  'pendente' (a cúpula pendurada), `y` a altura (2,8), `cor` ('#fff4dc'). */
    teto(op = {}) {
      const y = op.y || 2.8, cor = op.cor || (op.tipo === 'pendente' ? '#ffd9a0' : '#f4f8ff'), g = new THREE.Group();
      if (op.tipo === 'pendente') {
        g.add(cil(0.01, 0.01, 0.6, ferro(), 0, y - 0.3, 0, 6));
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 18, 1, true), tinta(op.corCupula || '#2f4a3a', { lados: true })); c.position.y = y - 0.72; g.add(c);
        g.add(cil(0.12, 0.12, 0.04, tinta(cor, { brilho: 3 }), 0, y - 0.86, 0, 14));
      } else {
        const L = op.comprimento || 1.2;
        g.add(caixa(L + 0.1, 0.05, 0.22, tinta('#d9dde2'), 0, y - 0.03, 0), caixa(L, 0.06, 0.12, tinta(cor, { brilho: 0.8 }), 0, y - 0.08, 0));
      }
      g.position.y = 0; pousar(g, { ...op, y: 0 });
      return acender(g, [0, y - 0.35, 0], op, { cor, forca: op.tipo === 'pendente' ? 3 : 1.2, alcance: 5 });
    },
    /** O abajur de pé (a sala à noite, o quarto): `altura` (1,5), `cor` da luz ('#ffc978'), `cupula` ('#f3e2c0'). */
    abajur(op = {}) {
      const h = op.altura || 1.5, cor = op.cor || '#ffc978', g = new THREE.Group();
      g.add(cil(0.16, 0.18, 0.04, ferro(), 0, 0.02, 0, 16), cil(0.018, 0.018, h, ferro(), 0, h / 2, 0, 8));
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 0.3, 20, 1, true), tinta(op.cupula || '#f3e2c0', { lados: true, brilho: 1.2, corBrilho: cor })); c.position.y = h + 0.05; g.add(c);
      pousar(g, op);
      return acender(g, [0, h - 0.1, 0], op, { cor, forca: 5, alcance: 5 });
    },
    /** A tela acesa (o monitor, a TV, a máquina): `largura` (0,6), `altura` (0,4), `cor` da tela ('#8fd0ff'). */
    tela(op = {}) {
      const w = op.largura || 0.6, h = op.altura || 0.4, cor = op.cor || '#8fd0ff', g = new THREE.Group();
      g.add(caixa(w + 0.05, h + 0.05, 0.05, ferro(), 0, 0, -0.03), caixa(w, h, 0.01, tinta(cor, { brilho: 1.5, mapa: op.mapa || null }), 0, 0, 0.005));
      pousar(g, { y: 1.1, ...op });
      return acender(g, [0, 0, 0.5], op, { cor, forca: 2.5, alcance: 3.5 });
    },
  };
}
