/*
 * Os lugares prontos do Desenho animado (nosso): um lugar inteiro, cheio e aceso, numa linha.
 *   const L = kit.desenho.lugarPronto(kit, cena, 'rua', { hora: 'noite' });
 * Põe na cena o chão, as paredes ou os prédios, os móveis, as luzes de verdade da hora (o poste, o neon, a janela
 * acesa, o abajur, a luminária do teto) e o mundo com a luz certa. Devolve:
 *   L.mundo     o mundo (chame `L.mundo.quadro(cam, t, { … })` no fim do `atualizar`, como sempre)
 *   L.marcas    onde as pessoas ficam: { nome: { x, z, rumo, modo?, assento? } } (copie para o `elenco.quadro`)
 *   L.camera(nome, cam)  um enquadramento que já mostra o lugar e as luzes ({ pos, alvo, fov }, para `camera.plano`),
 *               feito para o formato do quadro (em pé ou deitado: leia dentro do `atualizar`); os nomes em L.cameras
 *   L.pecas     as peças postas, por nome (um carro para andar, a TV para acender…)
 * O resto da cena (as pessoas, as coisas, o que a história pede a mais) entra por cima, como em qualquer cena.
 * Tudo vira para +z, o chão em y = 0. A hora: 'dia', 'dourado' (o fim da tarde) ou 'noite'.
 */
import * as THREE from 'three';
import { criarMundo, tinta, sombras, luz } from './mundo.js';
import { cobbleHD, rep } from './pintura.js';
import { cenario } from './cenario.js';
import { criarLuminarias } from './luminarias.js';

export const LUGARES_PRONTOS = ['rua', 'sala', 'consultorio', 'farmacia', 'laboratorio'];
export const HORAS = ['dia', 'dourado', 'noite'];
const CORES_CAIXAS = ['#e23b3b', '#f2c230', '#2f8fd8', '#3bbf7a', '#f08a2b', '#ffffff', '#8a5ad8', '#ff6fa8', '#27b3b3'];
const sorteio = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const caixa = (w, h, d, cor, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tinta(cor)); m.position.set(x, y + h / 2, z); return sombras(m); };
const cil = (r0, r1, h, cor, x, y, z, op) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 20), tinta(cor, op)); m.position.set(x, y + h / 2, z); return sombras(m); };
/* a placa de Petri (o vidro baixo e o ágar por cima dele); `mofo`: a mancha verde no meio, num grupo que cresce
   pelo pé (`placa.userData.mofo.scale.setScalar(k)`) */
function placaDePetri(mofo) {
  const g = new THREE.Group();
  g.add(cil(0.062, 0.062, 0.008, '#dceff2', 0, 0, 0), cil(0.056, 0.056, 0.006, '#ead27e', 0, 0.004, 0));
  if (mofo) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), tinta('#3f9e4a')); m.scale.y = 0.4;
    const mg = new THREE.Group(); mg.position.set(0.01, 0.01, -0.005); mg.add(m); g.add(mg); g.userData.mofo = mg;
  }
  return g;
}
/* o frasco de laboratório: o corpo cheio do líquido de cor e o gargalo de vidro; de noite o líquido brilha */
function frascoDeLab(cor, brilho) {
  const g = new THREE.Group();
  const corpo = cil(0.022, 0.07, 0.12, cor, 0, 0, 0, { brilho }), gargalo = cil(0.02, 0.022, 0.07, '#e6f3f5', 0, 0.12, 0), boca = cil(0.026, 0.026, 0.012, '#e6f3f5', 0, 0.19, 0);
  g.add(corpo, gargalo, boca); g.userData.corpo = corpo;
  return g;
}

const MONTAR = {
  /* A rua de prédios dos dois lados, com calçada, carros parados e gente no fundo (a gente é sua: `elenco.multidao`).
     op: lojas (os letreiros: ['FARMÁCIA', 'BAR']), antiga (true: a rua de antes de 1950: calçamento de pedra, prédios
     pintados de tijolo e reboco com venezianas e chaminés, postes de ferro; sem carros nem letreiros, a não ser `lojas`),
     semente. A rua corre em z: o meio em x = 0, as calçadas em x = ±3,7. */
  rua(kit, cena, hora, op) {
    const noite = hora === 'noite', D = kit.desenho;
    const mundo = criarMundo(cena, { ...doJeito(op), luz: hora, sombra: { centro: [0, 0, -8], raio: 20 }, neblina: noite ? [18, 90] : [40, 180] });
    const cidade = D.pecas(kit, 'cidade'), carros = D.pecas(kit, 'carros'), casa = D.pecas(kit, 'casa');
    if (op.antiga) return ruaAntiga(kit, cena, hora, op, mundo);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), tinta(noite ? '#7c8296' : '#646a78', { molhado: noite ? 0.6 : 0 }));
    chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 120), tinta(noite ? '#9a9cab' : '#c4c0b6', { molhado: noite ? 0.3 : 0 }));
      c.position.set(s * 3.7, 0.08, -40); c.receiveShadow = true; cena.add(c);
    }
    const PREDIOS = ['building-a', 'building-h', 'building-c', 'building-d', 'building-b', 'building-g'];
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) cena.add(cidade(PREDIOS[(i * 3 + (s > 0 ? 1 : 0) + (op.semente || 0)) % PREDIOS.length], { x: s * 9.6, z: 2 - i * 9.4, rumo: s > 0 ? -90 : 90 }));
    const pecas = { lixeira: cidade('dumpster', { x: 3.9, z: -8.5, rumo: -90 }), taxi: carros('taxi', { x: 1.6, z: -16, rumo: 180 }), carro: carros('sedan', { x: -1.7, z: -27 }) };
    for (const p of Object.values(pecas)) cena.add(p);
    for (const [x, z, k] of [[-3.9, -1.2, 0], [-3.7, -1.5, 1], [-3.9, -1.0, 2]]) { const b = casa('cardboardBoxClosed', { x, z, escala: 1.3 }); b.position.y = 0.16 + k * 0.69; cena.add(b); }
    const L = criarLuminarias(cena), lojas = op.lojas || ['FARMÁCIA', 'BAR'];
    const brilho = noite ? undefined : 0.25;
    if (lojas[0]) L.letreiro(lojas[0], { x: -3.9, z: -10, y: 3.5, rumo: 0, cor: '#3df29a', altura: 0.55, brilho, forca: noite ? undefined : 0 });
    if (lojas[1]) L.letreiro(lojas[1], { x: 4.1, z: -4.5, y: 3.0, rumo: 0, cor: '#ff4fa3', altura: 0.7, brilho, forca: noite ? undefined : 0 });
    if (noite) {
      L.poste({ x: -3.3, z: -4.6, rumo: 90 }); L.poste({ x: 3.3, z: -19, rumo: -90 });
      L.lanterna({ x: -4.3, z: -1.8, altura: 2.8 }); L.lanterna({ x: -4.3, z: -3.0, altura: 2.8 });
      L.janela({ x: -4.78, z: -4.6, y: 1.5, rumo: 90, largura: 1.7, altura: 1.5, cor: '#ffcf7a' });
      L.janela({ x: 4.78, z: -1.6, y: 1.5, rumo: -90, largura: 1.8, altura: 1.6, cor: '#bfe0ff' });
      L.janela({ x: 4.78, z: -12, y: 4.8, rumo: -90, largura: 1.2, altura: 1.3, cor: '#ffd890', luzFora: false });
      L.janela({ x: -4.78, z: -16, y: 5.2, rumo: 90, largura: 1.2, altura: 1.3, cor: '#ffd890', luzFora: false });
    } else for (const [x, z] of [[-3.0, -7], [3.0, -19], [-3.0, -31]]) cena.add(cidade('light-square', { x, z, rumo: x > 0 ? -90 : 90 }));
    return {
      mundo, pecas,
      marcas: { calcada: { x: -3.4, z: -3, rumo: 180 }, outraCalcada: { x: 3.4, z: -5, rumo: 0 }, meio: { x: -0.9, z: -3, rumo: 0 }, porta: { x: -4.2, z: -10.6, rumo: 90 } },
      cameras: {
        geral: { pos: [-1.2, 1.4, 6.5], alvo: [-2.6, 2.0, -14], fov: 44, largo: { pos: [0.9, 1.35, 7.2], alvo: [-0.4, 2.3, -14], fov: 44 } },  // a calçada, as luzes e o letreiro
        rente: { pos: [-0.6, 0.45, 2.2], alvo: [-3.4, 1.3, -3], fov: 40 },          // baixa: o chão molhado e quem está na calçada
        alto: { pos: [0, 10, 9], alvo: [0, 0, -12], fov: 46 },                    // de cima: a rua e a gente pequena
      },
    };
  },

  /* A sala de casa: sofá, mesinha, TV, estante, tapete, planta, janela. De noite: o abajur e a TV acesos.
     Ela fica em x ∈ [−3,2; 3,2], z ∈ [−2,7; 2,7]; o sofá olha para a TV (−z). */
  sala(kit, cena, hora, op) {
    const noite = hora === 'noite', D = kit.desenho, casa = D.pecas(kit, 'casa');
    const mundo = criarMundo(cena, { ...doJeito(op), luz: noite ? 'noite' : 'sala', ...(noite ? { sol: [-0.6, 0.9, -0.5] } : {}), sombra: { centro: [0, 0, -1], raio: 6 }, ceu: false, neblina: false, fundo: noite ? '#141826' : '#e8e4dc' });
    cena.add(cenario.sala({ largura: 6.5, fundo: 5.5, altura: 2.9, parede: op.parede || '#c9b79a', piso: 'madeira', janela: { x: 0.75, largura: 1.3, altura: 1.15, peitoril: 1.15, luz: noite ? 'noite' : undefined }, porta: false }));
    const pecas = {
      tapete: casa('rugRectangle', { x: 0, z: -1.1 }), sofa: casa('loungeSofa', { x: 0, z: -2.3 }),
      mesinha: casa('tableCoffee', { x: 0, z: -1.2 }), rack: casa('sideTableDrawers', { x: 3.0, z: -0.9, rumo: -90 }),
      estante: casa('bookcaseOpen', { x: -2.6, z: -2.5 }), planta: casa('pottedPlant', { x: 2.75, z: -2.35 }),
      tv: casa('televisionModern', { x: 3.0, z: -0.9, rumo: -90 }),
    };
    pecas.tv.position.y = 0.73;
    for (const p of Object.values(pecas)) cena.add(p);
    const L = criarLuminarias(cena);
    pecas.abajur = L.abajur({ x: -1.25, z: -2.35, forca: noite ? undefined : 0 });
    pecas.telaTv = L.tela({ x: 2.86, z: -0.9, y: 1.18, rumo: -90, largura: 1.15, altura: 0.68, cor: '#7fc4ff', forca: noite ? 4 : 0, alcance: 4.5 });
    return {
      mundo, pecas,
      marcas: { sofa: { x: -0.4, z: -2.15, rumo: 0, modo: 'sentado', assento: 0.42 }, sofaLado: { x: 0.4, z: -2.15, rumo: 0, modo: 'sentado', assento: 0.42 }, emPe: { x: -1.9, z: -0.9, rumo: 123 } },
      cameras: {
        geral: { pos: [-0.25, 1.5, 3.2], alvo: [-0.25, 1.0, -2.1], fov: 40, largo: { pos: [0.5, 1.5, 2.2], alvo: [-0.2, 1.0, -2.1], fov: 40 } },  // o sofá, o abajur, a janela
        lado: { pos: [2.3, 1.25, -0.7], alvo: [-0.3, 0.95, -2.15], fov: 40 },     // da TV para o sofá
        perto: { pos: [0.35, 1.3, -0.3], alvo: [-0.4, 1.25, -2.15], fov: 36 },   // o rosto de quem está no sofá (a cabeça inteira)
      },
    };
  },

  /* O consultório: a mesa com o computador, a cadeira do médico e a do paciente, a maca, o armário, a planta, o
     diploma e o relógio. De noite: a luminária do teto e a janela escura. */
  consultorio(kit, cena, hora, op) {
    const noite = hora === 'noite';
    const mundo = criarMundo(cena, { ...doJeito(op), luz: noite ? 'noite' : 'sala', ...(noite ? { sol: [0.75, 1.35, 1.0] } : {}), sombra: { centro: [-0.3, 0, -0.4], raio: 4.8 }, ceu: false, neblina: false, fundo: noite ? '#141826' : '#e8e4dc' });
    const C = cenario, por = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; cena.add(o); return o; };
    por(C.sala({ largura: 6.4, fundo: 5, altura: 2.8, parede: op.parede || '#e3edef', piso: 'madeira', janela: { x: -1.25, largura: 1.7, altura: 1.25, peitoril: 0.95, luz: noite ? 'noite' : undefined }, porta: { lado: 'esquerda', z: 1.0 } }), 0, 0);
    const pecas = {
      mesa: por(C.mesa({ computador: true }), 1.15, -1.45), cadeiraMedico: por(C.cadeiraGiratoria(), 1.15, -2.1),
      cadeira: por(C.cadeira(), 0.2, -0.62, 0.9), maca: por(C.maca(), -2.45, -1.2, Math.PI / 2), armario: por(C.armario(), 2.95, -1.0, -Math.PI / 2),
      planta: por(C.planta({ altura: 1.2 }), -2.75, -2.15), diploma: por(C.quadro({ tipo: 'diploma' }), 1.15, -2.48, 0, 1.8), relogio: por(C.relogio({ hora: op.relogio || (noite ? [21, 10] : [9, 40]) }), 0.05, -2.47, 0, 2.25),
    };
    const L = criarLuminarias(cena);
    pecas.luminaria = L.teto({ x: 0.4, z: -1.0, y: 2.8, forca: noite ? 1.6 : undefined });
    return {
      mundo, pecas,
      marcas: { medico: { x: 1.15, z: -0.55, rumo: -90 }, paciente: { x: 0.2, z: -0.55, rumo: 90, modo: 'sentado', assento: 0.46 }, maca: { x: -2.45, z: -1.2, rumo: 90, modo: 'deitado' }, porta: { x: -2.9, z: 1.0, rumo: 90 } },
      cameras: {
        geral: { pos: [0.68 + 2.9 * Math.sin(-1.0), 1.5, -0.55 + 2.9 * Math.cos(-1.0)], alvo: [0.68, 1.1, -0.55], fov: 40 },  // os dois na mesa
        paciente: { pos: [0.95, 0.72, 0.8], alvo: [0.2, 1.12, -0.55], fov: 36 },  // o rosto de quem ouve
        medico: { pos: [0.1, 1.3, 0.6], alvo: [1.15, 1.35, -0.55], fov: 36 },     // por cima do ombro do paciente
      },
    };
  },

  /* A farmácia por dentro: as prateleiras cheias de caixas coloridas, o balcão com o caixa, o letreiro, as
     luminárias do teto. op.letreiro: o nome na parede ('FARMÁCIA'). */
  farmacia(kit, cena, hora, op) {
    const noite = hora === 'noite', D = kit.desenho, casa = D.pecas(kit, 'casa');
    const mundo = criarMundo(cena, { ...doJeito(op), luz: noite ? 'noite' : 'sala', sombra: { centro: [0, 0, -1], raio: 6 }, ceu: false, neblina: false, fundo: '#2a2620' });
    cena.add(cenario.sala({ largura: 7.2, fundo: 6, altura: 3.1, parede: op.parede || '#e6dcc6', piso: 'placas', corPiso: '#cfd3cf', janela: false, porta: { lado: 'direita', z: 1.4, cor: '#4f6f8a' } }));
    const rnd = sorteio(op.semente || 7);
    for (let i = 0; i < 7; i++) {
      const x = -2.9 + i * 0.86; cena.add(casa('bookcaseOpen', { x, z: -2.72 }));
      for (const y of [0.1, 0.52, 0.94, 1.36]) {
        let px = x - 0.33;
        while (px < x + 0.3) { const w = 0.07 + rnd() * 0.07, h = 0.12 + rnd() * 0.16; cena.add(caixa(w, h, 0.2 + rnd() * 0.08, CORES_CAIXAS[Math.floor(rnd() * CORES_CAIXAS.length)], px + w / 2, y + 0.02, -2.7)); px += w + 0.012; }
      }
    }
    const balcao = new THREE.Group();
    balcao.add(caixa(3.2, 1.0, 0.7, '#6b8fa6', 0, 0, 0), caixa(3.35, 0.06, 0.82, '#f1ede4', 0, 1.0, 0), caixa(0.4, 0.22, 0.32, '#3b3f48', -1.1, 1.06, 0));
    for (let i = 0; i < 6; i++) balcao.add(caixa(0.12, 0.16, 0.08, CORES_CAIXAS[i], 0.4 + i * 0.16, 1.06, 0.2));
    balcao.position.set(-0.3, 0, -0.9); cena.add(balcao);
    const planta = casa('pottedPlant', { x: 2.9, z: -2.4 }); cena.add(planta);
    const L = criarLuminarias(cena);
    L.teto({ x: -1.4, z: -1.6, y: 3.1, forca: noite ? 0.7 : undefined }); L.teto({ x: 1.4, z: -1.6, y: 3.1, forca: noite ? 0.7 : undefined });
    L.letreiro(op.letreiro || 'FARMÁCIA', { x: 0, z: -2.96, y: 2.55, cor: '#20c070', fundo: '#f7f4ec', altura: 0.38, borda: false, brilho: noite ? 1.6 : 0.5, forca: 0.8, alcance: 3 });
    const caixaTela = L.tela({ x: -1.4, z: -0.75, y: 1.3, rumo: 180, largura: 0.4, altura: 0.28, forca: 0.8, alcance: 2 });
    return {
      mundo, pecas: { balcao, planta, caixaTela },
      marcas: { atendente: { x: -0.35, z: -1.5, rumo: 10 }, cliente: { x: 0.25, z: -0.3, rumo: 200 }, fila: { x: 1.7, z: 1.3, rumo: 205 } },
      cameras: {
        geral: { pos: [-1.9, 1.65, 3.0], alvo: [-0.05, 1.25, -0.9], fov: 42, largo: { pos: [-2.6, 1.6, 1.6], alvo: [0.1, 1.25, -1.0], fov: 40 } },  // o balcão, quem atende e quem compra
        atendente: { pos: [1.7, 1.6, 0.25], alvo: [-0.35, 1.4, -1.5], fov: 36 },  // de perto, do lado de quem compra
        prateleira: { pos: [-1.0, 1.2, -1.2], alvo: [-2.2, 1.0, -2.7], fov: 38 }, // as caixas de perto
      },
    };
  },
  /* O laboratório: a bancada comprida de madeira no meio, cheia (o microscópio, as placas de Petri soltas e em pilhas
     tortas, os frascos de cor, os livros, os papéis), a barra de azulejo nas paredes, o chão de tábuas, duas prateleiras
     de vidros na parede do fundo, a janela com os telhados da cidade, a pia com as placas sujas, a estante de vidros, o
     quadro, o relógio, duas luminárias pendentes em cima da bancada. De noite: as pendentes acesas, os frascos brilhando
     e as janelas da cidade acesas. Ela fica em x ∈ [−3,3; 3,3], z ∈ [−2,7; 2,7]; quem trabalha fica atrás da bancada,
     de frente para a câmera.
     op: parede (a cor), vista ('cidade' | 'arvores'), calendario: { ano, mes? } (a folha na parede, no lugar do cartaz:
     L.pecas.calendario), semente. */
  laboratorio(kit, cena, hora, op) {
    const noite = hora === 'noite', D = kit.desenho, casa = D.pecas(kit, 'casa'), C = cenario;
    const mundo = criarMundo(cena, { ...doJeito(op), luz: noite ? 'noite' : 'sala', sombra: { centro: [0, 0, -1], raio: 5.5 }, ceu: false, neblina: false, fundo: noite ? '#141826' : '#e8e4dc' });
    const por = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; cena.add(o); return o; };
    por(C.sala({ largura: 6.6, fundo: 5.4, altura: 3.0, parede: op.parede || '#eadcbc', reboco: 2.5, piso: 'madeira', azulejo: { altura: 1.3 },
      janela: { x: -1.4, largura: 1.6, altura: 1.25, peitoril: 1.4, luz: noite ? 'noite' : undefined, vista: op.vista || 'cidade' }, porta: { lado: 'direita', z: 1.2, cor: '#5d4a3a' } }), 0, 0);
    const T = 0.92, rnd = sorteio(op.semente || 5);
    const bancada = por(C.mesa({ largura: 2.9, fundo: 0.95, altura: T, madeira: true, papeis: false }), 0, -1.15);
    // as placas: soltas na frente, em pilhas tortas atrás; uma com o mofo
    const placas = [], pilhas = [];
    for (const [x, z] of [[-0.3, -0.8], [0.22, -0.84], [0.42, -1.0], [-0.62, -1.02], [0.8, -1.1], [-0.1, -0.98]]) { const p = placaDePetri(false); p.position.set(x, T, z); cena.add(p); placas.push(p); }
    const mofo = placaDePetri(true); mofo.position.set(0.08, T, -0.9); cena.add(mofo);
    for (const [n, x, z] of [[7, -1.15, -1.0], [5, -0.9, -0.8], [10, -1.05, -1.38], [6, 0.95, -0.86], [9, 1.15, -1.32], [8, -0.55, -1.46]]) {
      const g = new THREE.Group();
      for (let i = 0; i < n; i++) { const p = placaDePetri(false); p.position.set((rnd() - 0.5) * 0.025, i * 0.016, (rnd() - 0.5) * 0.025); p.rotation.y = rnd() * 3; g.add(p); }
      g.position.set(x, T, z); g.rotation.z = (rnd() - 0.5) * 0.18; cena.add(g); pilhas.push(g);
    }
    // o microscópio
    const microscopio = new THREE.Group(), preto = '#2a2d34';
    microscopio.add(caixa(0.2, 0.03, 0.24, preto, 0, 0, 0), caixa(0.05, 0.3, 0.05, preto, 0, 0.03, -0.08), caixa(0.14, 0.015, 0.12, '#3a3e48', 0, 0.14, 0.01));
    const ocular = cil(0.025, 0.03, 0.2, preto, 0, 0, 0); ocular.position.set(0, 0.32, -0.02); ocular.rotation.x = 0.35; microscopio.add(ocular);
    por(microscopio, -0.3, -1.42, 0.3, T);
    // os frascos de cor (o líquido acende um pouco; de noite brilha)
    const frascos = [];
    for (const [x, z, cor] of [[-1.28, -1.52, '#4fd1e6'], [1.3, -1.55, '#ff9a3c'], [-0.75, -1.56, '#8be04f'], [0.3, -1.5, '#ff5fa2'], [0.62, -1.58, '#b07cff']]) {
      const f = frascoDeLab(cor, noite ? 0.8 : 0.2); f.position.set(x, T, z); cena.add(f); frascos.push(f);
    }
    cena.add(casa('books', { x: 0.98, z: -1.48, y: T, rumo: 90 }), casa('books', { x: 1.0, z: -1.46, y: T + 0.2, rumo: 115 }));
    for (const [x, z, r] of [[-0.05, -1.28, 0.3], [0.62, -1.18, -0.5], [-0.8, -1.26, 1.1]]) { const p = caixa(0.21, 0.004, 0.29, '#fbfaf5', x, T, z); p.rotation.y = r; cena.add(p); }
    // a pia com as placas sujas, a estante de vidros, o armário, a lixeira, a planta, o quadro e o relógio
    const pia = por(casa('kitchenSink', {}), -2.85, -0.6, Math.PI / 2);
    // as placas sujas dentro da cuba (no meio da pia: a cuba fica no meio da peça, o fundo dela ~18 cm abaixo do tampo)
    const [, hPia] = casa.medidas('kitchenSink');
    for (const [n, dz, inc] of [[6, -0.08, 0.12], [4, 0.1, -0.25]]) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const p = placaDePetri(false); p.position.set(0, i * 0.016, 0); p.rotation.y = i; g.add(p); } g.position.set(-2.85, hPia - 0.17, -0.6 + dz); g.rotation.x = inc; cena.add(g); }
    const estante = por(casa('bookcaseOpen', {}), 2.25, -2.42);
    for (const y of [0.42, 0.84, 1.26]) for (let i = 0; i < 5; i++) { const x = 1.98 + i * 0.13, cor = ['#4fd1e6', '#ff9a3c', '#8be04f', '#ff5fa2', '#f2c230'][(i + Math.round(y * 5)) % 5]; cena.add(cil(0.03, 0.035, 0.14 + (i % 2) * 0.05, '#d9eef2', x, y, -2.42), cil(0.025, 0.03, 0.07, cor, x, y + 0.005, -2.42)); }
    por(C.armario({}), 3.05, -0.9, -Math.PI / 2);
    por(casa('trashcan', {}), 1.95, -0.4);
    por(C.planta({ altura: 1.1 }), -2.75, -2.2);
    // as duas prateleiras de vidros atrás da bancada (é o que fica atrás de quem trabalha nos planos de perto)
    const prateleiras = [por(C.prateleira({ largura: 2.0, semente: (op.semente || 5) + 1 }), 0.55, -2.7, 0, 1.62), por(C.prateleira({ largura: 2.0, semente: (op.semente || 5) + 2 }), 0.55, -2.7, 0, 2.02)];
    const calendario = op.calendario ? por(C.calendario({ mes: op.calendario.mes, ano: op.calendario.ano }), -2.75, -2.68, 0, 2.05) : null;
    if (!calendario) por(C.quadro({ tipo: 'cartaz', cor: '#3f9e4a' }), -2.75, -2.62, 0, 1.75);
    por(C.relogio({ hora: op.relogio || (noite ? [22, 15] : [9, 40]) }), -0.1, -2.62, 0, 2.55);
    for (const [x, z, r] of [[-1.9, -1.95, 0.3], [1.6, -2.1, -0.2]]) por(casa('cardboardBoxClosed', {}), x, z, r);
    const L = criarLuminarias(cena);
    const lampadas = [L.teto({ x: -0.75, z: -1.2, y: 3.0, tipo: 'pendente', forca: noite ? 1.6 : 1.2, alcance: noite ? 5 : 2.6 }), L.teto({ x: 0.75, z: -1.2, y: 3.0, tipo: 'pendente', forca: noite ? 1.6 : 1.2, alcance: noite ? 5 : 2.6 })];
    if (noite) luzDeFrasco(cena, [-0.95, T + 0.12, -1.5]);
    return {
      mundo, pecas: { bancada, microscopio, placas, mofo, pilhas, frascos, pia, estante, prateleiras, calendario, lampadas },
      marcas: { bancada: { x: 0, z: -1.95, rumo: 0 }, microscopio: { x: -0.3, z: -1.9, rumo: 0 }, frente: { x: 0.3, z: -0.25, rumo: 180 }, pia: { x: -2.2, z: -0.6, rumo: -90 }, porta: { x: 2.9, z: 1.2, rumo: -90 } },
      cameras: {
        geral: { pos: [0.3, 1.75, 3.4], alvo: [0, 1.05, -1.4], fov: 42, largo: { pos: [0.3, 1.7, 3.0], alvo: [0, 1.15, -1.4], fov: 40 } },  // a bancada inteira e quem trabalha atrás dela
        bancada: { pos: [0.35, 1.35, 0.3], alvo: [0, 1.3, -2.0], fov: 34 },     // quem está atrás da bancada, de perto, com as placas na frente
        lado: { pos: [2.6, 1.6, 1.0], alvo: [-0.3, 1.0, -1.4], fov: 40 },        // de lado: a bancada comprida e a janela
        alto: { pos: [0.1, 3.3, 0.25], alvo: [0, 0.9, -1.2], fov: 42 },          // de cima: a bagunça da bancada
        pia: { pos: [-0.75, 1.65, 1.35], alvo: [-2.55, 1.05, -0.65], fov: 44 },  // a pia com as placas sujas e quem lava, de lado e de costas
      },
    };
  },
};

/* a rua antiga (`rua` com `antiga: true`): as mesmas marcas e câmeras da rua, o chão de pedra, os prédios pintados. Ela
   segue para os dois lados (de z = +44 a −78), cada ponta fecha numa fileira de prédios e, atrás das fachadas, mais
   duas fileiras de telhados: a câmera de perto olha para qualquer lado e a grua lá do alto vê a cidade, não o chão */
function ruaAntiga(kit, cena, hora, op, mundo) {
  const noite = hora === 'noite', C = cenario, r = sorteio((op.semente || 3) * 7 + 1);
  // o chão de terra batida até depois da neblina (a borda nunca aparece) e o calçamento de pedra só na rua
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), tinta(noite ? '#4a4a5a' : '#9a8f80'));
  terra.rotation.x = -Math.PI / 2; terra.position.y = -0.01; terra.receiveShadow = true; cena.add(terra);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(6, 240), tinta(noite ? '#8a8ea6' : '#ffffff', { mapa: rep(cobbleHD(), 0.75, 30), molhado: noite ? 0.5 : 0 }));
  chao.rotation.x = -Math.PI / 2; chao.position.z = -30; chao.receiveShadow = true; cena.add(chao);
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 160), tinta(noite ? '#9a9cab' : '#d2c8b4', { molhado: noite ? 0.3 : 0 }));
    c.position.set(s * 3.7, 0.08, -30); c.receiveShadow = true; cena.add(c);
    const meio = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.17, 160), tinta('#8f857a')); meio.position.set(s * 2.62, 0.085, -30); cena.add(meio);
  }
  const REBOCO = ['#e8d6b4', '#d9b48a', '#c9d3c4', '#e4c6a6', '#d6c2a0'];
  const predios = [];
  const VENEZIANAS = ['#4f7a5a', '#3f5f8a', '#8a3f3a', '#2f6a6a'];
  // os prédios da rua; as fileiras de trás e as das pontas repetem esses mesmos (as mesmas pinturas: nenhuma textura a mais)
  const tipos = [];
  const predio = (tipo, x, z, rumo) => { const p = C.predio(tipo); p.position.set(x, 0, z); p.rotation.y = rumo; cena.add(p); predios.push(p); return p; };
  for (let i = -4; i < 9; i++) for (const s of [-1, 1]) {
    const k = (i + 4) * 2 + (s > 0 ? 1 : 0), tijolo = (k + (op.semente || 0)) % 3 !== 1;
    const tipo = { largura: 9.2, andares: 2 + Math.floor(r() * 2.6), fundo: 7, tijolo, cor: REBOCO[k % REBOCO.length], veneziana: VENEZIANAS[k % VENEZIANAS.length], semente: k + 1 };
    tipos.push(tipo); predio(tipo, s * (4.8 + 3.5), 2 - i * 9.4, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  // as duas pontas fechadas por fileiras de prédios de frente para a rua (a câmera nunca vê a rua acabar no vazio)
  let n = 7;
  for (const [z0, rumo, dz] of [[48.5, Math.PI, 8], [-82.5, 0, -8]]) for (let fila = 0; fila < 2; fila++) for (let i = -2 - fila; i <= 2 + fila; i++) predio(tipos[(n += 5) % tipos.length], i * 9.6, z0 + fila * dz, rumo);
  // atrás das fachadas, mais duas fileiras de cada lado: lá do alto, a cidade e não o chão
  for (let fila = 1; fila <= 2; fila++) for (let i = -4; i < 9; i++) for (const s of [-1, 1]) predio(tipos[(n += 7) % tipos.length], s * (4.8 + 3.5 + fila * 8), 2 - i * 9.4 + (fila === 1 ? 2 : -2), s > 0 ? -Math.PI / 2 : Math.PI / 2);
  // os postes rente ao meio-fio e quem anda no meio da calçada: a câmera que segue de perto (até ~0,7 m para o lado)
  // passa entre os dois sem um poste na frente (a prova de 12-10 tinha o poste a 0,55 m de quem andava e ele tapou o plano)
  const postes = [];
  for (let i = -3; i < 8; i++) for (const s of [-1, 1]) {
    const z = 1 - i * 12 - (s > 0 ? 6 : 0), p = C.poste({ acesa: noite }); p.position.set(s * 2.74, 0.16, z); cena.add(p); postes.push(p);
    if (noite && i > -2 && i < 3) luz(cena, { pos: [s * 2.74, 3.6, z], cor: '#ffcf7a', forca: 3.5, alcance: 9 });
  }
  const L = criarLuminarias(cena), lojas = op.lojas || [];
  if (lojas[0]) L.letreiro(lojas[0], { x: -4.7, z: -10, y: 3.4, rumo: 90, cor: '#f2e6c8', fundo: '#2f4a3a', altura: 0.45, borda: false, brilho: noite ? 1.2 : 0.2, forca: noite ? undefined : 0 });
  if (lojas[1]) L.letreiro(lojas[1], { x: 4.7, z: -4.5, y: 3.4, rumo: -90, cor: '#f2e6c8', fundo: '#6a2f2f', altura: 0.45, borda: false, brilho: noite ? 1.2 : 0.2, forca: noite ? undefined : 0 });
  return {
    mundo, pecas: { predios, postes },
    marcas: { calcada: { x: -3.8, z: -3, rumo: 180 }, outraCalcada: { x: 3.8, z: -5, rumo: 0 }, meio: { x: -0.9, z: -3, rumo: 0 }, porta: { x: -4.2, z: -8.55, rumo: 90 } },
    cameras: {
      geral: { pos: [-1.2, 1.4, 6.5], alvo: [-2.6, 2.4, -14], fov: 44, largo: { pos: [0.9, 1.35, 7.2], alvo: [-0.4, 2.6, -14], fov: 44 } },
      rente: { pos: [-0.6, 0.45, 2.2], alvo: [-3.8, 1.3, -3], fov: 40 },
      alto: { pos: [0, 10, 9], alvo: [0, 0, -12], fov: 46 },
    },
  };
}

/* de noite no laboratório: o brilho verde dos frascos na bancada */
function luzDeFrasco(cena, pos) { const l = new THREE.PointLight(new THREE.Color('#7dffb0'), 0.6, 1.5, 1.5); l.position.set(...pos); cena.add(l); cena.userData.lampadas = (cena.userData.lampadas || 0) + 1; }

/* o jeito do desenho passa do lugar para o mundo dele (`lugarPronto(kit, cena, nome, { hora, jeito, acentos })`) */
function doJeito(op) { return op.jeito ? { jeito: op.jeito, acentos: op.acentos } : {}; }

/** `lugarPronto(kit, cena, nome, { hora, … })`: monta um lugar pronto na cena (veja o começo deste arquivo). */
export function lugarPronto(kit, cena, nome, op = {}) {
  if (!kit || !kit.desenho || !cena || !cena.isScene) throw new Error('lugarPronto(kit, cena, nome, { hora }): primeiro o kit, depois a THREE.Scene, depois o nome do lugar.');
  if (!MONTAR[nome]) throw new Error('O lugar pronto "' + nome + '" não existe. Os que valem: ' + LUGARES_PRONTOS.join(', ') + '; os outros lugares se montam à mão.');
  const hora = op.hora || 'dia';
  if (!HORAS.includes(hora)) throw new Error('A hora "' + hora + '" não existe. As que valem: ' + HORAS.join(', ') + '.');
  const L = MONTAR[nome](kit, cena, hora, op);
  L.camera = (qual, cam) => {
    const c = L.cameras[qual];
    if (!c) throw new Error('A câmera "' + qual + '" não existe em ' + nome + '. As que valem: ' + Object.keys(L.cameras).join(', ') + '.');
    const f = cam && cam.aspect > 1 && c.largo ? c.largo : c;
    return { pos: f.pos, alvo: f.alvo, fov: f.fov };
  };
  return L;
}
