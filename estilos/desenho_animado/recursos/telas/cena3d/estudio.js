/*
 * O estúdio 3D do estilo "Por dentro": ferramentas para desenhar QUALQUER coisa com acabamento de estúdio (o corpo,
 * uma máquina, um processo, um produto). Não é uma biblioteca de objetos: são materiais, formas, grupos, efeitos e
 * câmeras com que se monta o que o pedido pedir. Os planos aprovados ficam em `exemplos/` como referência.
 *
 * Regras:
 * - O estúdio só DESCREVE a cena (fundo, ambiente, luzes, neblina, materiais, formas). Quem desenha (o renderizador,
 *   o tom, o brilho, a vinheta e o grão) é a tela `cena3d`. Nada aqui toca em DOM, canvas ou renderizador.
 * - Determinístico: nada de Math.random; use `tempo.rng(semente)` e `tempo.ruido`. O mesmo segundo dá o mesmo quadro
 *   em qualquer aba.
 * - three 0.160 (materiais físicos, gerência de cor). Origem: o estúdio aprovado pelo dono em 2026-11-20.
 */
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ------------------------------------------------------------------ tempo */
const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;
const frac = x => x - Math.floor(x);
const ease = {
  out: u => 1 - Math.pow(1 - clamp01(u), 3),
  in: u => Math.pow(clamp01(u), 3),
  inOut: u => { u = clamp01(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
};
function rng(seed = 1) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
/** Ruído suave de 0 a 1 (três oitavas): o mesmo ponto dá sempre o mesmo valor. */
const ruido = (x, y, z) => vnoise(x, y, z) * 0.6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.12;
/** 0 antes de `a`, 1 depois de `b`, suave no meio. */
const fase = (t, a, b) => clamp01((t - a) / (b - a));
const tempo = { clamp01, lerp, frac, ease, rng, ruido, fase };
const V = v => (v && v.isVector3 ? v.clone() : new THREE.Vector3(v[0], v[1], v[2]));

/* ---------------------------------------------------------------- estúdio */
const FUNDOS = {
  escuro: ['#1d2340', '#06070f'], azul: ['#14233f', '#03050b'], vinho: ['#4a0e1c', '#0c0306'],
  roxo: ['#2c1d4a', '#0a0612'], verde: ['#0f3a2e', '#03100c'], claro: ['#f4efe8', '#cfc6ba']
};
const LUZES = {
  estudio: [[0xffeedd, 2.2, -4, 5, 5], [0x8fb0ff, 1.5, 4, 2, -4], [0xffffff, 0.5, 0, -3, 3]],
  dramatica: [[0xfff0e0, 2.8, -5, 6, 3], [0x7f6bff, 2.2, 5, 1, -4]],
  suave: [[0xffffff, 1.4, -3, 5, 5], [0xffffff, 0.8, 4, 3, 2], [0xffffff, 0.6, 0, -2, 4]]
};
/**
 * Prepara a cena: o fundo em degradê, a luz de ambiente (reflexos), as luzes e a neblina. A tela lê
 * `cena.userData.estudio` para o fundo, o ambiente, a exposição e o brilho.
 */
function estudio(cena, op = {}) {
  const fundo = Array.isArray(op.fundo) ? op.fundo : (FUNDOS[op.fundo] || FUNDOS.escuro);
  cena.userData.estudio = {
    fundo, ambiente: op.ambiente != null ? op.ambiente : 0.6,
    exposicao: op.exposicao != null ? op.exposicao : 1.0,
    brilho: op.brilho != null ? op.brilho : 0.22, limiar: op.limiar != null ? op.limiar : 1.15,
    vinheta: op.vinheta != null ? op.vinheta : 0.55
  };
  for (const [cor, forca, x, y, z] of (LUZES[op.luz] || LUZES.estudio)) {
    const l = new THREE.DirectionalLight(cor, forca); l.position.set(x, y, z); cena.add(l);
  }
  if (op.neblina) cena.fog = new THREE.Fog(new THREE.Color(fundo[1]), op.neblina[0], op.neblina[1]);
  return cena;
}

/* -------------------------------------------------------------- materiais */
let estriasCache = {};
function texturaEstrias(direcao, densidade) {
  const k = direcao + densidade;
  if (estriasCache[k]) return estriasCache[k];
  const W = direcao === 'em_volta' ? 8 : 512, H = direcao === 'em_volta' ? 512 : 8, d = new Uint8Array(W * H * 4), r = rng(7);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const s = direcao === 'em_volta' ? j : i;
    const v = Math.round(128 + Math.sin(s * 1.3) * 45 + (r() - 0.5) * 60), o = (j * W + i) * 4;
    d[o] = d[o + 1] = d[o + 2] = Math.max(0, Math.min(255, v)); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(direcao === 'em_volta' ? 1 : densidade, direcao === 'em_volta' ? densidade : 1); t.needsUpdate = true;
  estriasCache[k] = t; return t;
}
const fisico = (cor, base, op) => new THREE.MeshPhysicalMaterial(Object.assign({ color: cor }, base, op || {}));
const material = {
  /** Orgânico molhado e brilhante (órgãos, tecido, comida molhada). */
  molhado: (cor, op) => fisico(cor, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0.5, sheenColor: new THREE.Color(0xffd0d8) }, op),
  /** Orgânico macio e fosco (pele, fruta, algodão). */
  organico: (cor, op) => fisico(cor, { roughness: 0.6, clearcoat: 0.2, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) }, op),
  /** Carne de verdade: relevo miúdo, cor que varia, luz que entra. `tec`: { escala, relevo, variar, luz, vasos, esticar } */
  carne: (cor, tec = {}, op) => { const m = fisico(cor, { roughness: 0.48, clearcoat: 0.55, clearcoatRoughness: 0.32, sheen: 0.15, sheenColor: new THREE.Color(0xff9a80) }, op); m.userData.carne = tec; return m; },
  metal: (cor = 0xc9ced6, op) => fisico(cor, { metalness: 1, roughness: 0.25, clearcoat: 0.4 }, op),
  /** Vidro de verdade (transmite o que está atrás). Pesa no render: use em uma ou duas peças por plano. */
  vidro: (cor = 0xd8ecff, op) => fisico(cor, { roughness: 0.06, transmission: 1, thickness: 0.2, ior: 1.45, side: THREE.DoubleSide }, op),
  plastico: (cor, op) => fisico(cor, { roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }, op),
  /** Algo que emite luz e brilha no render (uma faísca, uma molécula acesa, um LED). */
  luz: (cor, forca = 1.2) => fisico(cor, { emissive: new THREE.Color(cor), emissiveIntensity: forca, roughness: 0.3 }),
  /** Estrias em relevo: `ao_longo` (linhas na direção do comprimento) ou `em_volta` (anéis). */
  estrias: (cor, op = {}) => fisico(cor, { roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.35, bumpMap: texturaEstrias(op.direcao || 'ao_longo', op.densidade || 2), bumpScale: op.forca || 2.2, sheen: 0.4, sheenColor: new THREE.Color(0xfff2d8) }),
  /** O corpo de vidro do raio-X: só a borda acende (some contra o fundo, mostra o que está dentro). */
  raiox: (cor = 0x3fb8ff, op = {}) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCor: { value: new THREE.Color(cor) }, uForca: { value: op.forca || 1.4 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uCor; uniform float uForca; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.2); gl_FragColor = vec4(uCor * (0.08 + uForca * f), 1.0); }'
  })
};

/* ----------------------------------------------------------------- formas */
/**
 * O afundamento de uma dobra no ponto `v` (0 na crista, −forca no fundo do sulco). Sem `direcao`: um labirinto de
 * dobras da mesma largura que serpenteiam (córtex, noz, coral, intestino, miolo de pão), as linhas onde zera uma soma
 * de ondas do mesmo comprimento em direções sorteadas. Com `direcao`: dobras paralelas que ondulam (cerebelo, fole,
 * pneu, tecido franzido, casca de árvore). O sulco ocupa a fração `sulco` de cada dobra; a crista é arredondada.
 */
function ondasDe(d) {
  if (d._ondas) return d._ondas;
  const r = rng(d.semente || 5), K = Math.PI / d.tamanho, n = 18, ondas = [];
  for (let i = 0; i < n; i++) {
    const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    ondas.push([Math.cos(a) * s * K, Math.sin(a) * s * K, z * K, r() * Math.PI * 2]);
  }
  d._ondas = { ondas, norma: 1 / Math.sqrt(n / 2) };
  return d._ondas;
}
function dobra(v, d, dir) {
  let g;
  if (dir) {
    const s = (v.x * dir.x + v.y * dir.y + v.z * dir.z) / d.tamanho + (ruido(v.x * 1.3 + 4, v.y * 1.3 + 8, v.z * 1.3 + 2) - 0.5) * d.ondula;
    g = Math.abs(Math.sin(Math.PI * s)) / (d.sulco * 1.6);
  } else {
    const t = d.torcer, x = v.x + (ruido(v.x * 0.9 + 21, v.y * 0.9 + 5, v.z * 0.9 + 13) - 0.5) * t, y = v.y + (ruido(v.x * 0.9 + 3, v.y * 0.9 + 17, v.z * 0.9 + 29) - 0.5) * t, z = v.z + (ruido(v.x * 0.9 + 31, v.y * 0.9 + 11, v.z * 0.9 + 7) - 0.5) * t;
    const { ondas, norma } = ondasDe(d);
    let f = 0;
    for (const [kx, ky, kz, fase] of ondas) f += Math.cos(kx * x + ky * y + kz * z + fase);
    g = Math.abs(f * norma) / d.sulco;
  }
  return d.forca * (Math.pow(Math.min(1, g), d.nitidez) - 1);
}

const forma = {
  /**
   * Uma forma orgânica LISA a partir de uma esfera (ou da geometria dada): `deformar(v)` mexe cada ponto (esticar,
   * afinar, torcer) e o ruído suave dá a superfície viva. Sem costura e sem faces retas. `dobras` cava sulcos
   * ({@link dobra}): `{ forca, tamanho (a largura de uma dobra), sulco, nitidez, torcer, direcao, ondula, semente }`.
   */
  organica(base = 1, op = {}) {
    // com dobras, uma malha de triângulos iguais (a grade da esfera serrilha o sulco), mais fina quanto menor a dobra
    const tam = op.dobras && op.dobras.tamanho ? op.dobras.tamanho : 0.12, seg = op.segmentos || 96;
    let g = typeof base !== 'number' ? base.clone()
      : op.dobras ? new THREE.IcosahedronGeometry(base, op.segmentos ? Math.round(op.segmentos / 3) : Math.min(110, Math.max(30, Math.round(base * 8.4 / tam))))
        : new THREE.SphereGeometry(base, seg, Math.round(seg * 0.75));
    g.deleteAttribute('uv'); g = mergeVertices(g); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), amp = op.amplitude != null ? op.amplitude : 0.06, fr = op.frequencia || 1.8;
    const dob = op.dobras ? Object.assign({ forca: 0.08, tamanho: 0.12, nitidez: 0.6, sulco: 0.9, torcer: 0.25, ondula: 1.2 }, op.dobras === true ? {} : op.dobras) : null;
    const dir = dob && dob.direcao ? V(dob.direcao).normalize() : null;
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i));
      if (op.deformar) op.deformar(v);
      let d = (ruido(v.x * fr + 9, v.y * fr + 3, v.z * fr + 5) - 0.5) * 2 * amp;
      if (dob) d += dobra(v, dob, dir);
      p.setXYZ(i, v.x + n.getX(i) * d, v.y + n.getY(i) * d, v.z + n.getZ(i) * d);
    }
    g.computeVertexNormals();
    return g;
  },
  /** Um sólido de revolução a partir do perfil [[raio, altura], ...] (um gomo, um copo, uma garrafa, um pistão). */
  torno(perfil, op = {}) { return new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), op.segmentos || 96); },
  /** Um tubo por uma curva de pontos [[x,y,z], ...]; `afinar` = o raio no fim (um galho, um vaso que estreita). */
  tubo(pontos, raio = 0.2, op = {}) {
    const curva = new THREE.CatmullRomCurve3(pontos.map(V));
    let g = new THREE.TubeGeometry(curva, op.segmentos || Math.max(64, pontos.length * 24), raio, op.lados || 32, !!op.fechado);
    if (op.afinar != null) {
      const p = g.attributes.position, lados = (op.lados || 32) + 1, n = g.parameters.tubularSegments;
      for (let i = 0; i <= n; i++) {
        const c = curva.getPointAt(i / n), k = lerp(1, op.afinar / raio, i / n);
        for (let j = 0; j < lados; j++) { const o = i * lados + j; p.setXYZ(o, c.x + (p.getX(o) - c.x) * k, c.y + (p.getY(o) - c.y) * k, c.z + (p.getZ(o) - c.z) * k); }
      }
      g.computeVertexNormals();
    }
    return { geometria: g, curva };
  },
  /** Galhos que se dividem (brônquios, neurônio, raiz, raio, árvore, rio): uma geometria só. */
  galhos(op = {}) {
    const r = rng(op.semente || 3), geos = [], niveis = op.niveis || 3, abertura = op.abertura || 0.5;
    function ramo(de, dir, comp, raio, nivel) {
      const ate = de.clone().addScaledVector(dir, comp), meio = de.clone().lerp(ate, 0.5).add(new THREE.Vector3((r() - 0.5) * comp * 0.2, (r() - 0.5) * comp * 0.2, (r() - 0.5) * comp * 0.2));
      geos.push(forma.tubo([de, meio, ate], raio, { afinar: raio * 0.7, lados: 16, segmentos: 24 }).geometria);
      if (nivel >= niveis) return;
      const eixo = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(dir).normalize();
      for (const s of [-1, 1]) { const d = dir.clone().applyAxisAngle(eixo, s * abertura * (0.8 + r() * 0.4)).normalize(); ramo(ate, d, comp * 0.7, raio * 0.65, nivel + 1); }
    }
    ramo(V(op.inicio || [0, 0, 0]), V(op.direcao || [0, -1, 0]).normalize(), op.comprimento || 1, op.raio || 0.12, 1);
    return mergeGeometries(geos.map(g => { g.deleteAttribute('uv'); return g; }));
  },
  /** Uma silhueta [[x,y], ...] puxada em profundidade, com bisel (uma peça, um ícone, um logo, uma folha). */
  extrudar(silhueta, profundidade = 0.3, op = {}) {
    const s = new THREE.Shape(silhueta.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: profundidade, bevelEnabled: op.bisel !== false, bevelThickness: op.bisel || 0.04, bevelSize: op.bisel || 0.04, bevelSegments: 4, curveSegments: 24 });
    g.center(); return g;
  },
  /** Uma engrenagem com `dentes` (máquina, relógio, processo que gira). */
  engrenagem(op = {}) {
    const n = op.dentes || 14, R = op.raio || 1, h = op.altura || R * 0.14, pts = [];
    for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, fora = i % 4 === 1 || i % 4 === 2; pts.push([Math.cos(a) * (fora ? R + h : R), Math.sin(a) * (fora ? R + h : R)]); }
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), furo = new THREE.Path(); furo.absarc(0, 0, R * 0.3, 0, Math.PI * 2, true); s.holes.push(furo);
    const g = new THREE.ExtrudeGeometry(s, { depth: op.espessura || 0.3, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 8 });
    g.center(); return g;
  },
  /** O ponto da superfície de uma malha numa direção (lat, lon em radianos), um pouco para fora: para pôr algo em cima. */
  pontoNaSuperficie(malha, lat, lon, folga = 0.02) {
    malha.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(malha).getCenter(new THREE.Vector3());
    const dir = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)).normalize();
    const ray = new THREE.Raycaster(c.clone().addScaledVector(dir, 50), dir.clone().negate());
    const h = ray.intersectObject(malha, true)[0];
    return h ? h.point.addScaledVector(dir, folga) : c.addScaledVector(dir, 1);
  },
  /** Um fio que corre por cima de uma malha pelos pontos [[lat, lon], ...] (vasos, cabos, veias de folha). */
  fioNaSuperficie(malha, pontos, raio = 0.035) { return forma.tubo(pontos.map(([la, lo]) => forma.pontoNaSuperficie(malha, la, lo, raio)), raio, { lados: 12 }).geometria; }
};

/* ----------------------------------------------------------------- grupos */
const grupo = {
  /**
   * Partículas (gotas, poeira, moléculas, faíscas): `caixa` [x,y,z] é o tamanho da nuvem em volta de `centro`.
   * `animar(t, { subir, vento: [x,y,z] })` faz elas andarem e voltarem (laço).
   */
  particulas(op = {}) {
    const r = rng(op.semente || 11), n = op.n || 40, g = new THREE.Group(), [a, b] = op.tamanho || [0.02, 0.06];
    const geo = op.geometria || new THREE.SphereGeometry(1, 16, 12), mat = op.material || (op.brilho === false ? material.plastico(op.cor || 0xffffff) : material.luz(op.cor || 0xffc95a, op.forca || 1.2));
    const caixa = op.caixa || [4, 4, 2], centro = V(op.centro || [0, 0, 0]), itens = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(lerp(a, b, r())); g.add(m); itens.push({ m, p: new THREE.Vector3((r() - 0.5) * caixa[0], (r() - 0.5) * caixa[1], (r() - 0.5) * caixa[2]), f: r() * 6.28 }); }
    return {
      grupo: g, partes: { centro: g },
      animar(t, e = {}) {
        const sobe = e.subir != null ? e.subir : 0.15, vento = e.vento || [0, 0, 0];
        for (const it of itens) {
          const y = frac((it.p.y / caixa[1] + 0.5) + t * sobe / caixa[1]) - 0.5;
          it.m.position.set(centro.x + it.p.x + Math.sin(t * 0.5 + it.f) * 0.08 + vento[0] * t, centro.y + y * caixa[1] + vento[1] * t, centro.z + it.p.z + vento[2] * t);
        }
      }
    };
  },
  /** Muitas cópias da mesma peça (células, tijolos, pessoas, grãos): [[x, y, z, escala, giroY], ...]. */
  multidao(geometria, mat, posicoes) {
    const m = new THREE.InstancedMesh(geometria, mat, posicoes.length), o = new THREE.Object3D();
    posicoes.forEach(([x, y, z, s = 1, ry = 0], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    return m;
  },
  /** Anéis ao longo de uma curva (traqueia, mola, túnel, cabo enrolado). */
  aneisAoLongo(curva, n, raio, espessura, mat) {
    const m = new THREE.InstancedMesh(new THREE.TorusGeometry(raio, espessura, 24, 96), mat, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const u = i / n * 0.98; const p = curva.getPointAt(u); o.position.copy(p); o.lookAt(p.clone().add(curva.getTangentAt(u))); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    return m;
  }
};

/* ---------------------------------------------------------------- efeitos */
const efeito = {
  /** Uma onda que se espalha (um sinal chegando, um impacto). `animar(t, { progresso })` de 0 a 1. */
  onda(cor = 0x4ff0d2, raio = 0.5) {
    const g = new THREE.Group(), mats = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const aneis = mats.map(m => { const o = new THREE.Mesh(new THREE.RingGeometry(raio, raio * 1.15, 64), m); o.rotation.x = -Math.PI / 2; g.add(o); return o; });
    return { grupo: g, partes: { centro: g }, animar(t, e = {}) { const p = e.progresso || 0; aneis.forEach((o, k) => { const w = clamp01((p - k * 0.25) / 0.75); o.visible = w > 0 && w < 1; o.scale.setScalar(1 + 5 * ease.out(w)); mats[k].opacity = 0.8 * (1 - w); }); } };
  },
  /** Batida: 0 a 1, `porMinuto` vezes por minuto (coração, pistão, luz que pisca). */
  pulso: (t, porMinuto = 70) => Math.pow(Math.max(0, Math.sin(t * Math.PI * porMinuto / 60)), 6)
};

/* ----------------------------------------------------------------- câmera */
const camera = {
  nova: (fov = 38) => new THREE.PerspectiveCamera(fov, 9 / 16, 0.05, 300),
  /** Vem de `de` até `ate` olhando o alvo: distâncias (pela frente, um pouco acima) ou deslocamentos [x,y,z]. */
  aproximar(cam, alvo, de, ate, u) {
    const e = ease.inOut(u), d = v => (typeof v === 'number' ? [0, v * 0.18, v] : v), a = d(de), b = d(ate), A = V(alvo);
    cam.position.set(A.x + lerp(a[0], b[0], e), A.y + lerp(a[1], b[1], e), A.z + lerp(a[2], b[2], e)); cam.lookAt(A);
  },
  /** Gira em volta do alvo do ângulo a0 ao a1 (radianos). */
  orbitar(cam, alvo, distancia, altura, a0, a1, u) { const a = lerp(a0, a1, ease.inOut(u)), A = V(alvo); cam.position.set(A.x + Math.sin(a) * distancia, A.y + altura, A.z + Math.cos(a) * distancia); cam.lookAt(A); },
  /** Anda de lado com a peça passando na frente (de x0 a x1). */
  lado(cam, alvo, distancia, altura, x0, x1, u) { const x = lerp(x0, x1, ease.inOut(u)), A = V(alvo); cam.position.set(A.x + x, A.y + altura, A.z + distancia); cam.lookAt(A.x + x * 0.6, A.y, A.z); },
  /** Voa por dentro de uma curva (tubo, túnel, rio, estrada). */
  voar(cam, curva, u, aFrente = 0.03) { u = clamp01(u); cam.position.copy(curva.getPointAt(u)); cam.lookAt(curva.getPointAt(Math.min(1, u + aFrente))); },
  tremer(cam, forca, t) { if (!forca) return; cam.position.x += Math.sin(t * 61) * 0.04 * forca; cam.position.y += Math.sin(t * 47 + 1) * 0.04 * forca; }
};

export const estudioKit = { tempo, estudio, material, forma, grupo, efeito, camera, FUNDOS: Object.keys(FUNDOS), LUZES: Object.keys(LUZES) };
export default estudioKit;

/* O manual (o referencias/estudio.md é gerado daqui). */
export const MANUAL = {
  estudio: '`kit.estudio(cena, { fundo, luz, ambiente, brilho, limiar, exposicao, vinheta, neblina })`: fundo `escuro`, `azul`, `vinho`, `roxo`, `verde`, `claro` ou [cor do meio, cor da borda]; luz `estudio`, `dramatica` ou `suave`; `ambiente` 0 a 1,5 (reflexos; 0,6); `brilho` 0 a 1 (o quanto o que é luz brilha; 0,22); `limiar` (acima do quê brilha; 1,15: só o que emite luz); `neblina` [perto, longe] (profundidade num túnel). Chame uma vez por cena.',
  material: {
    molhado: 'orgânico molhado e brilhante: órgãos, tecido, comida molhada',
    organico: 'orgânico macio e fosco: pele, fruta, tecido seco',
    carne: 'tecido vivo de perto, com relevo miúdo, cor que varia e luz que entra: pele por dentro, gordura, músculo, mucosa (cor, `{ escala, relevo, variar, luz, vasos, esticar }`; `escala` 6 = o tamanho do relevo, maior é mais miúdo; `vasos` 0 a 1). Só em carne: num frasco ou num aparelho vira couro',
    metal: 'metal polido (cor, `{ roughness }`)',
    vidro: 'vidro que mostra o que está atrás; pesa no desenho: uma ou duas peças por plano',
    plastico: 'plástico liso e brilhante: aparelhos, brinquedos, embalagens',
    luz: 'algo que emite luz e brilha (cor, forca): faísca, LED, molécula acesa',
    estrias: 'estrias em relevo (cor, `{ direcao: "ao_longo"|"em_volta", densidade, forca }`): fibra, músculo, mielina, madeira',
    raiox: 'corpo de vidro do raio-X: só a borda acende e mostra o que está dentro'
  },
  forma: {
    organica: '`forma.organica(raio | geometria, { amplitude, frequencia, deformar(v), dobras })`: forma viva e lisa (órgão, pedra, nuvem, fruta, grão); `deformar` estica, afina, torce cada ponto `v`. `dobras: { forca, tamanho, nitidez, torcer }` cava sulcos que serpenteiam (córtex do cérebro, noz, coral, intestino, miolo de pão); com `direcao: [x,y,z]` as dobras correm paralelas (cerebelo, fole, pneu, tecido franzido). `tamanho` é a largura de uma dobra; `forca` a profundidade do sulco',
    torno: '`forma.torno([[raio, altura], ...])`: sólido de revolução (gomo, copo, garrafa, pistão, vaso de planta)',
    tubo: '`forma.tubo([[x,y,z], ...], raio, { afinar })` → `{ geometria, curva }`: cano, vaso, cabo, fio, intestino, estrada; a `curva` serve para `camera.voar`',
    galhos: '`forma.galhos({ inicio, direcao, comprimento, raio, niveis, abertura, semente })`: brônquios, neurônio, raiz, árvore, raio, rio',
    extrudar: '`forma.extrudar([[x,y], ...], profundidade, { bisel })`: peça plana com volume (ícone, logo, folha, chave, placa)',
    engrenagem: '`forma.engrenagem({ dentes, raio, altura, espessura })`: engrenagem',
    pontoNaSuperficie: '`forma.pontoNaSuperficie(malha, lat, lon)` → Vector3: pôr algo em cima de uma forma (gordura no coração, botão numa máquina) ou ancorar um rótulo',
    fioNaSuperficie: '`forma.fioNaSuperficie(malha, [[lat, lon], ...], raio)`: um fio correndo por cima (vasos, cabos, veias)'
  },
  grupo: {
    particulas: '`grupo.particulas({ n, cor, tamanho: [min, max], caixa: [x,y,z], centro, brilho, semente })` → `{ grupo, animar(t, { subir, vento }) }`: gotas, poeira, moléculas, faíscas, bolhas',
    multidao: '`grupo.multidao(geometria, material, [[x,y,z,escala,giroY], ...])`: muitas cópias (células, grãos, tijolos, carros)',
    aneisAoLongo: '`grupo.aneisAoLongo(curva, n, raio, espessura, material)`: anéis por uma curva (traqueia, mola, túnel)'
  },
  efeito: {
    onda: '`efeito.onda(cor, raio)` → `{ grupo, animar(t, { progresso }) }`: um sinal que se espalha',
    pulso: '`efeito.pulso(t, porMinuto)` → 0 a 1: batida (coração, pistão, luz piscando)'
  },
  camera: '`camera.nova(fov)`; `aproximar(cam, alvo, de, ate, u)` (`de`/`ate`: distâncias ou [x,y,z]); `orbitar(cam, alvo, distancia, altura, a0, a1, u)`; `lado(cam, alvo, distancia, altura, x0, x1, u)`; `voar(cam, curva, u)`; `tremer(cam, forca, t)`. `alvo` é [x,y,z] ou Vector3; `u` de 0 a 1 ao longo do plano.',
  tempo: '`tempo.ease.out/in/inOut(u)`, `lerp`, `clamp01`, `frac`, `fase(t, a, b)`, `rng(semente)` (aleatório que se repete), `ruido(x, y, z)` (0 a 1 suave). Nunca Math.random.'
};
