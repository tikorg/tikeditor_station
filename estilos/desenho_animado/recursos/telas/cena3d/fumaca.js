/*
 * Fumaça, vapor, poeira: `kit.fumaca({ ... })` devolve nuvens macias que nascem num ponto, sobem, abrem e somem. Serve
 * para o pneu que canta, o vapor da cafeteira, a poeira de uma freada, a chaminé, o gelo seco de um palco.
 *
 * kit.fumaca({ n, cor, tamanho, alcance, subir, vento, vida, opaco, semente })
 *   n        quantas nuvens vivem ao mesmo tempo (28)
 *   cor      a cor (0xe8eaee: fumaça clara; 0x3a3a3a: fumaça escura; 0xc9b08a: poeira)
 *   tamanho  [ao nascer, ao sumir], em unidades da cena ([0.25, 1.3])
 *   alcance  o quanto ela se espalha para os lados até sumir (0.9)
 *   subir    o quanto ela sobe até sumir (1.4)
 *   vento    [x, y, z]: para onde ela é levada até sumir ([0, 0, 0]); atrás de um carro, o contrário do rumo dele
 *   vida     segundos de cada nuvem (1.6)
 *   opaco    0 a 1, o quanto ela tapa no auge (0.5)
 * Devolve { grupo, animar(t, { forca }) }. Ponha `grupo` na cena e leve `grupo.position` ao ponto de onde ela sai (o pé
 * do pneu, o bico da cafeteira). Chame `animar(t)` no `atualizar`; `forca` de 0 a 1 liga, desliga e dosa (0 = some).
 * Tudo sai do segundo `t`: o mesmo quadro desenha sempre igual.
 */
import * as THREE from 'three';

let mancha = null;
function textura() {
  if (mancha) return mancha;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(0.7, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  mancha = new THREE.CanvasTexture(c); mancha.colorSpace = THREE.SRGBColorSpace; return mancha;
}

export function fumaca(op = {}) {
  let s = (op.semente || 7) * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const n = op.n || 28, [t0, t1] = op.tamanho || [0.25, 1.3], alcance = op.alcance != null ? op.alcance : 0.9, subir = op.subir != null ? op.subir : 1.4;
  const vento = op.vento || [0, 0, 0], vida = op.vida || 1.6, opaco = op.opaco != null ? op.opaco : 0.5;
  const grupo = new THREE.Group(), itens = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: textura(), color: op.cor != null ? op.cor : 0xe8eaee, transparent: true, opacity: 0, depthWrite: false, rotation: r() * 6.28 });
    const sp = new THREE.Sprite(mat); sp.renderOrder = 5; grupo.add(sp);
    const a = r() * 6.28; itens.push({ sp, fase: i / n + r() / n, dx: Math.cos(a) * (0.35 + r() * 0.65), dz: Math.sin(a) * (0.35 + r() * 0.65), alto: 0.6 + r() * 0.4, gordo: 0.75 + r() * 0.5, gira: (r() - 0.5) * 1.2 });
  }
  return {
    grupo,
    animar(t, e = {}) {
      const forca = e.forca != null ? Math.max(0, Math.min(1, e.forca)) : 1;
      for (const it of itens) {
        const u = ((t / vida + it.fase) % 1 + 1) % 1, sai = 1 - Math.pow(1 - u, 2);
        it.sp.position.set(it.dx * alcance * sai + vento[0] * u, it.alto * subir * sai + vento[1] * u, it.dz * alcance * sai + vento[2] * u);
        it.sp.scale.setScalar((t0 + (t1 - t0) * sai) * it.gordo);
        it.sp.material.rotation += 0; it.sp.material.opacity = forca * opaco * Math.min(1, u / 0.12) * Math.pow(1 - u, 1.4);
      }
      grupo.visible = forca > 0;
    }
  };
}
