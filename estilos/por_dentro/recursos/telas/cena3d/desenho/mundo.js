/*
 * O mundo de uma cena do Desenho animado: a luz em dois tons (o lado do sol e o da sombra, com a sombra de verdade
 * no chão), o céu, a neblina, os materiais pintados e a câmera. Quem desenha é o palco (palco.js), com o acabamento
 * do desenho (acabamento.js): o mundo só descreve. Feito para a tela cena3d a partir do world.ts e do lights.ts do kit
 * MIT de mromidev (LICENCA-MIT.txt nesta pasta), sem a história da ponte.
 *
 * Tudo é função do segundo: nada aqui guarda o quadro anterior.
 */
import * as THREE from 'three';
import { TONE, CHAR, untone, twoTone } from './tom.js';
import { LIGHTS, LOOK } from './luzes.js';
import { SEM_TINTA } from './acabamento.js';
import { cloudHD, CLOUD_DAY, CLOUD_GOLD } from './pintura.js';

/* ---------------- as luzes ----------------
 * dia e dourado: as do kit. sala: o interior de dia (nossa): o sol quente, baixo e de lado (do lado da janela da sala),
 * metade de cada coisa acesa e a sombra fria e comprida no chão; a luz branca e chapada de antes deixava o lugar sem
 * de onde a luz vem (a prova às cegas de 12-10).
 * noite: a nossa (lua fria, sombra azul funda). Os números são multiplicadores lineares da cor do material.
 * Um lugar com lâmpadas (`luz`, `luminarias`) tem a noite mais escura (`NOITE_ACESA`): a lua desce, as poças de luz
 * aparecem, e os bonecos ganham um piso de luz (o rosto sempre se lê). Sem lâmpada, a noite de sempre. */
const SALA = { ...LIGHTS.day, lit: [1.5, 1.28, 0.96], shade: [0.4, 0.41, 0.58], lift: [0.04, 0.05, 0.1], lambert: 0.45, sideK: 0.9, term: 0.25,
  charTint: [1.0, 0.96, 0.92], charShade: 0.88, charGrad: 0.07, bodyGrad: 0.2, pontos: 0.3 };
const NOITE = { ...LIGHTS.day, lit: [0.66, 0.78, 1.12], shade: [0.13, 0.14, 0.27], lift: [0.03, 0.04, 0.11], lambert: 0.4, sideK: 0.82, term: 0.16,
  charTint: [0.8, 0.87, 1.0], charShade: 0.8, charGrad: 0.12, bodyGrad: 0.26, sideTint: [0.8, 0.82, 1.0], actorShadow: true,
  fog: '#33406a', fogNear: 20, fogFar: 200, sunCol: '#c8d6ff', sunI: 1.6, sky: '#4a5a8a', ground: '#202434', hemiI: 0.35,
  bias: -0.0004, normalBias: 0.02 };
const NOITE_ACESA = { ...NOITE, pontos: 1, boneco: [0.62, 0.7, 1.0], lit: [0.4, 0.47, 0.78], shade: [0.1, 0.11, 0.22], lift: [0.02, 0.03, 0.09] };
const LUZES = {
  dia: { L: LIGHTS.day, K: LOOK.day, nuvem: CLOUD_DAY, cor: 'dia' },
  dourado: { L: LIGHTS.golden, K: LOOK.golden, nuvem: CLOUD_GOLD, cor: 'dourado' },
  sala: { L: SALA, K: { ...LOOK.day, sat: 1.06 }, nuvem: CLOUD_DAY, cor: 'sala' },
  noite: { L: NOITE, K: { sky: { c: ['#3c4872', '#2e3962', '#202b50', '#172041', '#0e1531'], e: [0, 4, 10, 20, 40] }, bounce: [0, 0, 0], sat: 0.95 },
    nuvem: { lit: '#66749f', mid: '#4b5986', shade: '#313c64' }, cor: 'noite' },
};
export const NOMES_DE_LUZ = Object.keys(LUZES);
/** Os outros jeitos do desenho (`criarMundo(cena, { jeito })`); sem o campo, o desenho de sempre (o contorno de tinta). */
export const JEITOS = ['fofinho', 'quadro'];

/* ---------------- os materiais ---------------- */
const mats = new Map();
/** Um material pintado em dois tons: `cor` (hex) e, se quiser, `mapa` (uma textura de pintura.js / cenario.js). O mesmo
 *  pedido devolve o mesmo material (um programa de shader para o mundo todo). `boneco`: o piso da noite dos
 *  personagens; `plano`: chapado (a cabeça dos bonecos: pele, cabelo, coque). */
export function tinta(cor = '#ffffff', op = {}) {
  const brilho = op.brilho || 0, molhado = op.molhado || 0, boneco = !!op.boneco, plano = !!op.plano;
  const chave = [cor, op.mapa ? op.mapa.uuid : '', op.lados ? 2 : 1, brilho, molhado, op.mapaBrilho ? op.mapaBrilho.uuid : '', boneco, plano].join('|');
  let m = mats.get(chave);
  if (!m) {
    const base = { color: new THREE.Color(cor), map: op.mapa || null, side: op.lados ? THREE.DoubleSide : THREE.FrontSide };
    // brilho: a cor acende sozinha (a lâmpada, o neon, a janela de noite) e passa do limiar do brilho de lente
    if (brilho > 0) Object.assign(base, { emissive: new THREE.Color(op.corBrilho || cor), emissiveIntensity: brilho, emissiveMap: op.mapaBrilho || null });
    // molhado: o chão da noite de chuva, o piso encerado: as luzes de perto riscam um reflexo nele
    const mat = molhado > 0 ? new THREE.MeshPhongMaterial({ ...base, specular: new THREE.Color(molhado, molhado, molhado), shininess: 70 }) : new THREE.MeshLambertMaterial(base);
    m = twoTone(mat, 1, boneco, plano); m.userData.tinta = true;
    mats.set(chave, m);
  }
  return m;
}

/** Uma luz de perto (o poste, a janela, o neon, a lanterna, a luminária): `pos` [x, y, z], `cor`, `forca` (1 a 8),
 *  `alcance` em metros (onde ela some). Acende uma poça macia no chão, nas paredes e nos personagens. Sem sombra. */
export function luz(cena, op = {}) {
  const l = new THREE.PointLight(new THREE.Color(op.cor || '#ffd9a0'), op.forca != null ? op.forca : 3, op.alcance || 6, 1.5);
  l.position.set(...(op.pos || [0, 2.5, 0])); l.castShadow = false;
  cena.add(l); cena.userData.lampadas = (cena.userData.lampadas || 0) + 1;
  return l;
}
/** Sombra de verdade: `projeta` (o objeto joga sombra), `recebe` (a sombra cai nele). */
export function sombras(obj, projeta = true, recebe = true) { obj.traverse(o => { if (o.isMesh) { o.castShadow = projeta; o.receiveShadow = recebe; } }); return obj; }
/** Sem o contorno de tinta (o céu, um brilho, uma imagem chapada). */
export function semTinta(obj) { obj.traverse(o => o.layers.set(SEM_TINTA)); return obj; }

/* ---------------- o mundo ---------------- */
const V = a => (a && a.isVector3 ? a.clone() : new THREE.Vector3(...(a || [0, 0, 0])));

/**
 * `criarMundo(cena, op)`: arma a cena para o acabamento do desenho e devolve o mundo. `op`:
 *   luz: 'dia' | 'dourado' | 'sala' | 'noite' (de onde vem a cor das luzes, do céu e da cor final),
 *   sol: [x, y, z] (para onde fica o sol, no mundo; [0.6, 1.1, 0.8] por padrão: do alto, da frente, da direita),
 *   sombra: { centro: [x, y, z], raio } (a área em que a sombra é desenhada: do tamanho do lugar; 8 m por padrão),
 *   ceu: true (o céu em degradê e as nuvens; num interior fechado, false), neblina: true | false | [perto, longe],
 *   jeito: 'fofinho' (filme 3D de criança: fofinho.js) | 'quadro' (traço de caneta no quadro branco: quadro.js); sem o
 *     campo, o desenho de sempre. No quadro: `acentos` (uma ou duas cores de caneta) e, no `quadro()`, `desenha` (0 a 1: o
 *     quanto já foi desenhado). Chame o mundo antes de criar as pessoas: o jeito escolhe o corpo delas.
 */
export function criarMundo(cena, op = {}) {
  cena.userData.estudio = { ...(cena.userData.estudio || {}), acabamento: 'desenho' };
  if (op.jeito) {
    if (!JEITOS.includes(op.jeito)) throw new Error('O jeito "' + op.jeito + '" não existe. Os que valem: ' + JEITOS.join(', ') + ' (sem o campo, o desenho de sempre).');
    if (cena.userData.temGente) throw new Error('Chame o mundo (com o jeito) antes de criar as pessoas da cena: o jeito escolhe o corpo delas.');
    Object.assign(cena.userData.estudio, { jeito: op.jeito, acentos: op.acentos || null });
  }
  const raiz = new THREE.Group(); raiz.name = 'mundo do desenho'; cena.add(raiz);
  const sol = new THREE.DirectionalLight('#fff0d6', 2.6); sol.castShadow = true;
  const sombra = { centro: V(op.sombra && op.sombra.centro), raio: (op.sombra && op.sombra.raio) || 8 };
  sol.shadow.mapSize.set(sombra.raio > 14 ? 4096 : 2048, sombra.raio > 14 ? 4096 : 2048);
  const ceuLuz = new THREE.HemisphereLight('#cfe6ff', '#6c5c8c', 0.5);
  raiz.add(sol, sol.target, ceuLuz);
  let dirSol = V(op.sol || [0.6, 1.1, 0.8]).normalize(), solDado = !!op.sol;
  // a luz dourada sem um sol escolhido: baixo, da frente e da direita (a cara acesa, a sombra comprida)
  const SOL_DOURADO = V([0.55, 0.24, 0.8]).normalize();
  // o interior de dia sem um sol escolhido: baixo e de lado, do lado da janela da sala (a esquerda sem janela), um
  // pouco da frente: metade de cada coisa acesa e as sombras compridas atravessando o chão
  let salaDaCena;
  const solDaSala = () => {
    if (salaDaCena === undefined) { salaDaCena = null; cena.traverse(o => { if (!salaDaCena && o.userData && o.userData.sala) salaDaCena = o; }); }
    const lado = salaDaCena && salaDaCena.userData.sala.janelaX > 0.2 ? 1 : -1, d = V(op.jeito === 'fofinho' ? [lado * 0.62, 0.58, 0.6] : [lado * 0.8, 0.42, 0.3]); // no fofinho, mais da frente: o rosto aceso
    if (salaDaCena) { salaDaCena.updateWorldMatrix(true, false); d.applyQuaternion(salaDaCena.getWorldQuaternion(new THREE.Quaternion())); }
    return d.normalize();
  };
  let nome = LUZES[op.luz] ? op.luz : 'dia';
  const fog = new THREE.Fog('#b8d0ec', 25, 300);

  // o céu: 5 cores pela altura, escritas já "desfeitas" do tom final (untone), para a tela mostrar a cor pedida
  const ceuMat = new THREE.ShaderMaterial({
    uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
      void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
        c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), ceuMat);
  ceu.renderOrder = -1; ceu.frustumCulled = false; ceu.layers.set(SEM_TINTA); ceu.userData.ambiente = true;
  const nuvens = [];
  if (op.ceu !== false) {
    raiz.add(ceu);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3, d = 300 + (i % 3) * 40, w = 90 + (i % 4) * 22;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 70 + (i % 4) * 24, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(SEM_TINTA); m.renderOrder = -0.5; m.userData.ambiente = true;
      nuvens.push(m); raiz.add(m);
    }
  }
  const mapasDeNuvem = {};
  const nuvemDe = (n, i) => { const k = LUZES[n].nuvem.lit + i; return (mapasDeNuvem[k] = mapasDeNuvem[k] || cloudHD(i, LUZES[n].nuvem)); };

  function aplicarLuz(n) {
    const { K } = LUZES[n], L = n === 'noite' && cena.userData.lampadas ? NOITE_ACESA : LUZES[n].L;
    ceuLuz.color.set(L.sky); ceuLuz.groundColor.set(L.ground); ceuLuz.intensity = L.hemiI;
    sol.color.set(L.sunCol); sol.intensity = L.sunI;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...(K.bounce || [0, 0, 0])); TONE.uSat.value = K.sat || 1; TONE.uBoneco.value.set(...(L.boneco || [0, 0, 0])); TONE.uPontos.value = L.pontos != null ? L.pontos : (n === 'dourado' ? 0.45 : 0.2);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = ceuMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su['c' + i].value));
    const e = K.sky.e.map(g => THREE.MathUtils.degToRad(g)); su.e.value.set(e[1], e[2], e[3], e[4]);
    if (op.neblina === false) cena.fog = null;
    else {
      untone(L.fog, fog.color);
      fog.near = Array.isArray(op.neblina) ? op.neblina[0] : L.fogNear; fog.far = Array.isArray(op.neblina) ? op.neblina[1] : L.fogFar;
      cena.fog = fog;
    }
    nuvens.forEach((m, i) => { m.material.map = nuvemDe(n, i % 4); m.material.needsUpdate = true; });
  }

  return {
    raiz, sol,
    /** troca a luz ('dia' | 'dourado' | 'sala' | 'noite'); vale a partir do próximo quadro */
    luz(n) { if (LUZES[n]) nome = n; return nome; },
    /** muda para onde fica o sol ([x, y, z] no mundo) */
    direcaoDoSol(d) { dirSol = V(d).normalize(); solDado = true; },
    /**
     * Chame no fim do `atualizar` do plano, com a câmera já no lugar. `op` (o acabamento deste quadro):
     *   foco: um objeto, [x, y, z] ou a distância em metros (o que fica nítido), desfoque: o quanto o resto borra
     *   (em px de um Reels; 0 = tudo nítido; 6 a 14 num close), clarao: 0..1 (o quadro clareia: um estouro, uma
     *   ideia), exposicao (1), tinta: 0..1 (o contorno; 1 por padrão), brilho (0,2 por padrão), luz: troca a luz neste
     *   quadro, corPara + corT: a cor final indo para a de outra luz (0..1). sol: [x, y, z] para onde fica o sol neste quadro
     *   (sem ele, a luz dourada põe o sol baixo, da frente e da direita).
     */
    quadro(cam, t, q = {}) {
      // o que fica nítido neste quadro, no mundo: a conta dos planos mede o que passa na frente dele (conferir.js)
      try {
        const f = q.foco, P = Array.isArray(f) ? f : f && typeof f.getWorldPosition === 'function' ? f.getWorldPosition(new THREE.Vector3()).toArray()
          : typeof f === 'number' && cam.getWorldDirection ? cam.position.clone().addScaledVector(cam.getWorldDirection(new THREE.Vector3()), f).toArray() : null;
        cena.userData.foco = P ? { t, p: P } : null;
      } catch (e) { cena.userData.foco = null; }
      const n = q.luz && LUZES[q.luz] ? q.luz : nome;
      aplicarLuz(n);
      const L = LUZES[n].L;
      const d = q.sol ? V(q.sol).normalize() : !solDado && n === 'dourado' ? SOL_DOURADO : !solDado && n === 'sala' ? solDaSala() : dirSol;
      sol.position.copy(sombra.centro).addScaledVector(d, 60); sol.target.position.copy(sombra.centro);
      const sc = sol.shadow.camera, R = sombra.raio;
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
      sol.shadow.bias = L.bias; sol.shadow.normalBias = L.normalBias * (R / 12);
      cam.updateMatrixWorld();
      ceu.position.copy(cam.position);
      for (const m of nuvens) m.lookAt(cam.position.x, m.position.y, cam.position.z);
      cena.background = null;
      cena.userData.desenho = {
        cor: LUZES[n].cor, corPara: q.corPara ? (LUZES[q.corPara] || {}).cor : undefined, corT: q.corT || 0,
        foco: q.foco, desfoque: q.desfoque || 0, clarao: q.clarao || 0, exposicao: q.exposicao || 1,
        tinta: q.tinta == null ? 1 : q.tinta, brilho: q.brilho == null ? (n === 'noite' && cena.userData.lampadas ? 0.5 : 0.2) : q.brilho,
        fundo: op.ceu === false ? (op.fundo || '#e8e4dc') : undefined,
        ...(op.jeito ? { t, desenha: q.desenha == null ? 1 : q.desenha } : {}),
      };
      return n;
    },
  };
}

/* ---------------- a câmera ---------------- */
const clamp01 = x => Math.max(0, Math.min(1, x));
// o resultado também fica em 0..1: perto do fim a conta em ponto flutuante passa de 1 (suave2(0,9999999999999991) dá
// 1,0000000000000009) e a curva do `trajeto` quebra fora de 0..1 (a prova paga de 12-10 saiu com a faixa de erro aos 36 s)
const suave = u => { u = clamp01(u); return clamp01(u * u * (3 - 2 * u)); };
const suave2 = u => { u = clamp01(u); return clamp01(u * u * u * (u * (u * 6 - 15) + 10)); };
const curvas = new WeakMap();
/** O alvo do `trajeto` na fração `k` do caminho: passa por `alvos[j]` em `nos[j]`, numa curva de Hermite monótona por
 *  coordenada (Fritsch–Carlson: a velocidade é contínua nos pontos e o alvo nunca passa do ponto e volta). */
function alvoNoCaminho(nos, alvos, k) {
  const n = nos.length - 1;
  let i = 0;
  while (i < n - 1 && k > nos[i + 1]) i++;
  const h = nos[i + 1] - nos[i];
  if (!(h > 1e-9)) return alvos[k < nos[i] ? i : i + 1];
  const inc = (j, q) => { const d = nos[j + 1] - nos[j]; return d > 1e-9 ? (alvos[j + 1][q] - alvos[j][q]) / d : 0; };
  const tangente = (j, q) => {
    if (j === 0) return inc(0, q);
    if (j === n) return inc(n - 1, q);
    const a = inc(j - 1, q), b = inc(j, q);
    if (a * b <= 0) return 0;
    const ha = nos[j] - nos[j - 1], hb = nos[j + 1] - nos[j], w1 = 2 * hb + ha, w2 = hb + 2 * ha;
    return (w1 + w2) / (w1 / a + w2 / b);
  };
  const s = clamp01((k - nos[i]) / h), s2 = s * s, s3 = s2 * s;
  return [0, 1, 2].map(q => {
    const y0 = alvos[i][q], y1 = alvos[i + 1][q], m0 = tangente(i, q), m1 = tangente(i + 1, q);
    return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * h * m1;
  });
}
export const camera = {
  /** Uma câmera de cinema para o 9:16 (fov vertical em graus; 32 a 40 nos planos normais, 22 a 28 num close). */
  nova: (fov = 36) => new THREE.PerspectiveCamera(fov, 9 / 16, 0.1, 900),
  /**
   * O plano: a câmera vai de `de` a `ate` ({ pos: [x,y,z], alvo: [x,y,z], fov? }) com `u` de 0 a 1 ao longo do plano,
   * em curva suave (`curva`: 'suave' | 'lenta' | 'linear'). Um plano parado também anda um pouco (de 2 a 6 % da
   * distância): é o que deixa o desenho vivo.
   */
  plano(cam, de, ate, u, curva = 'suave') {
    const k = curva === 'linear' ? clamp01(u) : curva === 'lenta' ? suave2(u) : suave(u);
    const p0 = V(de.pos), p1 = V(ate.pos || de.pos), a0 = V(de.alvo), a1 = V(ate.alvo || de.alvo);
    cam.position.copy(p0.lerp(p1, k)); cam.up.set(0, 1, 0); cam.lookAt(a0.lerp(a1, k));
    const f0 = de.fov || cam.fov, f1 = ate.fov || f0;
    if (f0 !== f1 || de.fov) { cam.fov = f0 + (f1 - f0) * k; cam.updateProjectionMatrix(); }
    if (de.giro || ate.giro) cam.rotateZ(THREE.MathUtils.degToRad((de.giro || 0) + ((ate.giro || 0) - (de.giro || 0)) * k));
  },
  /** Um tranco: a câmera treme `forca` (0..1) por `dura` segundos a partir de `em` (um estouro, uma batida). */
  tranco(cam, t, em, forca = 0.5, dura = 0.35) {
    const d = t - em; if (d < 0 || d > dura) return;
    const k = forca * (1 - d / dura) ** 2, s = 0.035 * k;
    cam.position.x += Math.sin(d * 71) * s; cam.position.y += Math.sin(d * 53 + 1.3) * s;
    cam.rotateZ(Math.sin(d * 61 + 0.7) * 0.012 * k);
  },
  /**
   * O trajeto: a câmera passa por VÁRIOS pontos numa curva só (`pontos`: [{ pos, alvo, fov?, giro? }, …], 2 ou mais),
   * com `u` de 0 a 1 ao longo do plano, em velocidade igual pelo caminho e saída e chegada suaves (`curva` como no
   * `plano`). Ao passar por um ponto, a câmera olha para o `alvo` daquele ponto. A câmera que viaja: desce do céu até a
   * rua, passa pela janela, contorna a mesa, sobe na grua.
   */
  trajeto(cam, pontos, u, curva = 'lenta') {
    const k = curva === 'linear' ? clamp01(u) : curva === 'suave' ? suave(u) : suave2(u);
    let c = curvas.get(pontos);
    if (!c) {
      c = { pos: new THREE.CatmullRomCurve3(pontos.map(p => V(p.pos)), false, 'centripetal', 0.5) };
      // onde a câmera passa por cada ponto (a fração do comprimento do caminho)
      const n = pontos.length - 1, L = c.pos.getLengths(64 * n), tot = L[64 * n] || 1;
      c.nos = pontos.map((_, j) => L[64 * j] / tot); c.alvos = pontos.map(p => p.alvo || p.pos);
      curvas.set(pontos, c);
    }
    // a posição anda em velocidade igual pelo caminho (`k` = a fração do comprimento); o alvo passa pelo alvo de cada
    // ponto no MESMO momento em que a câmera passa pelo ponto. Cada curva pelo seu próprio comprimento separava os dois:
    // um alvo que começa longe (o fim da avenida) ainda estava lá quando a câmera chegava perto de quem devia olhar, e
    // ela virava de uma vez no fim. E o alvo vai numa curva de velocidade contínua por esses momentos (`alvoNoCaminho`):
    // pela curva dos alvos, ele mudava de velocidade de uma vez em cada ponto e o quadro dava um tranco (a régua, em
    // 2026-12-10: o exemplo aos 7,1 s, 3,2°)
    const tt = c.pos.getUtoTmapping(k);
    cam.position.copy(c.pos.getPoint(tt)); cam.up.set(0, 1, 0); cam.lookAt(...alvoNoCaminho(c.nos, c.alvos, k));
    const n = pontos.length - 1, f = tt * n, i = Math.min(n - 1, Math.floor(f)), w = suave(f - i), A = pontos[i], B = pontos[i + 1];
    if (A.fov || B.fov) { const fa = A.fov || cam.fov, fb = B.fov || fa; cam.fov = fa + (fb - fa) * w; cam.updateProjectionMatrix(); }
    if (A.giro || B.giro) cam.rotateZ(THREE.MathUtils.degToRad((A.giro || 0) + ((B.giro || 0) - (A.giro || 0)) * w));
  },
  /**
   * Segue alguém (ou algo) que anda: a câmera fica `atras` metros atrás dele, `alto` acima do chão e `lado` para o
   * lado, girada pelo `rumo` dele (graus, o mesmo do elenco), e olha um pouco à frente (`adiante`). `alvo` = [x, y, z]
   * de quem anda. Com `rumo` + 180 a câmera vai na frente, de costas para o caminho (o personagem vem na direção dela).
   */
  segue(cam, alvo, op = {}) {
    const { rumo = 0, atras = 3, alto = 1.6, lado = 0, adiante = 1, olhaAlto = 1.1 } = op, r = THREE.MathUtils.degToRad(rumo);
    const fx = Math.sin(r), fz = Math.cos(r), rx = Math.cos(r), rz = -Math.sin(r);
    cam.position.set(alvo[0] - fx * atras + rx * lado, alto, alvo[2] - fz * atras + rz * lado);
    cam.up.set(0, 1, 0); cam.lookAt(alvo[0] + fx * adiante, (alvo[1] || 0) + olhaAlto, alvo[2] + fz * adiante);
  },
  /** Gira em volta de um ponto: `centro` [x, y, z], `raio` m, `alto` m acima do centro, de `de` a `ate` graus (0 =
   *  na frente, no +z), com `u` de 0 a 1. A volta em quem fala, a revelação de um lugar. */
  orbita(cam, centro, raio, alto, de, ate, u, curva = 'lenta') {
    const k = curva === 'linear' ? clamp01(u) : curva === 'suave' ? suave(u) : suave2(u), a = THREE.MathUtils.degToRad(de + (ate - de) * k);
    cam.position.set(centro[0] + Math.sin(a) * raio, centro[1] + alto, centro[2] + Math.cos(a) * raio);
    cam.up.set(0, 1, 0); cam.lookAt(centro[0], centro[1], centro[2]);
  },
  /** Respira: um balanço quase parado de câmera na mão (0,3 a 1). Use em todo plano parado. */
  respira(cam, t, forca = 0.5) {
    cam.position.x += Math.sin(t * 0.9) * 0.012 * forca; cam.position.y += Math.sin(t * 0.7 + 1) * 0.008 * forca;
  },
};
