/* A conta dos planos de uma cena do Desenho animado, pelos números de `referencias/historia.md`: quantos planos, o
   tamanho de cada um, quantos longos (5 a 8 s) com a câmera andando, quanto do tempo a câmera fica parada, quantos
   lugares, e os trechos em que nada age: ninguém do elenco no quadro e nenhuma coisa do quadro se mexendo (o mofo que
   cresce, a placa que cai: `D.anima`). Só o que se mede sem olhar o quadro: o `de`/`ate` de cada plano, a câmera e as
   coisas da cena a cada meio segundo. Se a ação se lê no quadro fica para a folha (`frame --folha`).

   Por quê (a prova paga de 2026-12-10): a regra "3 ou 4 planos longos de 5 a 8 s" já estava escrita e a cena saiu
   com nenhum, e um trecho de sala vazia com a câmera quase parada. Uma frase lida não pesa como uma conta que volta
   no registro da tela, com o plano e o segundo.

   `conferirPlanos(obra)` amostra cada plano chamando o `atualizar` dele (a cena depende só de `t`: o quadro desenhado
   depois chama o `atualizar` do segundo dele e volta tudo ao lugar). Uma cena sem o mundo do desenho (`D.mundo` ou
   `D.lugarPronto`: `cena.userData.desenho`), como as do Por dentro: null, nada a dizer. */

/** Uma amostra a cada meio segundo de cada plano (no mínimo 5), da beira do começo à beira do fim. */
const PASSO_S = 0.5, BEIRA_S = 0.02;
/** Um trecho sem ninguém em cena (o elenco chamado com a lista vazia) e sem nada se mexendo no quadro, a partir deste
    tamanho, é dito. */
const VAZIO_S = 1.5;
/** Algo age: a cena olhada de novo este tanto depois da amostra (nem divisor nem múltiplo de um balanço comum de
    0,5 s ou 1 s) e uma coisa do quadro andou mais que MEXEU_M, mudou de tamanho mais que 2 %, girou mais que
    GIRO_GRAUS, apareceu ou sumiu. O céu e as nuvens (que seguem a câmera) não contam: `userData.ambiente`. */
const PROVA_S = 0.13, MEXEU_M = 0.005, GIRO_GRAUS = 1.5;
const COS_GIRO = Math.cos((GIRO_GRAUS * Math.PI) / 180);
/** A câmera andou: a posição mudou mais que isto (metros, entre o começo e o fim ou entre duas amostras)… */
const ANDOU_M = 0.12;
/** …ou o olhar girou mais que isto (graus), ou o campo de visão mudou mais que isto (graus). */
const GIROU_GRAUS = 2.5, ZOOM_GRAUS = 2;
export const LONGO = [5, 8.5];
/** A fusão sem `dura`: o mesmo tempo do motor (`PASSAGEM.fusao`). */
const FUSAO_S = 0.2;

/** O que se vê de quem está no quadro (o estudo do 3D, 12-10: medir só o que aparece na tela). O maior personagem com
    menos que PEQUENO da altura do quadro em todo o plano: pequeno demais no vertical. O rosto de quem está maior que
    ROSTO_ALTURA, virado mais que ROSTO_GRAUS de quem assiste (de costas, de lado demais ou visto de cima) por
    ROSTO_S ou mais, sem ninguém de frente com pelo menos metade da altura dele: o rosto escondido (por cima do ombro
    de quem está de costas, o rosto de quem fala com ele aparece: não é dito). */
const PEQUENO = 0.3, ROSTO_ALTURA = 0.2, ROSTO_GRAUS = 100, CIMA_GRAUS = 35, ROSTO_S = 1;
/** Um pedaço de alguém na borda: o rosto fora do quadro, o meio do corpo fora também e mais que PEDACO do quadro
    coberto pelo corpo, por CORTE_S ou mais (o ombro, o jaleco de quem está fora entrando na cena). */
const PEDACO = 0.04;
/** Uma coisa inteira mais perto da câmera que o que o quadro mostra (o foco, ou quem está maior), na frente dele na
    tela e cobrindo mais que TAPA do quadro (ou mais que TAPA_MUITO, na frente de quem for), por TAPA_S ou mais: um poste, uma parede, um ombro na frente (o prédio na
    borda da grua, que não passa na frente de ninguém, não é dito). */
const TAPA = 0.1, TAPA_MUITO = 0.25, TAPA_S = 0.5;
/** A câmera colada numa coisa (ou dentro dela): raios numa grade de COLADO_GRADE pelo quadro, cada um até COLADO m da
    câmera, contra os triângulos das coisas perto: a face que o material desenha, e as duas faces quando a câmera está
    dentro da caixa da própria coisa (dentro de uma parede o quadro sai de uma cor só, ou mostra o fundo vazio; o teto,
    um plano sem espessura, visto de cima não aparece no vídeo e a câmera alta passa por ele sem mancha); a mesma coisa tomando COLADO_PARTE dos raios numa
    amostra é dita. Por quê (a prova paga de 2026-12-10, à noite): a câmera que andava na frente do Fleming atravessou
    uma parede e o quadro ficou todo lilás por meio segundo; a caixa de uma coisa com um canto atrás da câmera não
    entra na conta do que tapa, e a parede comprida na frente da lente tem cantos mais longe que o foco. */
const COLADO = 0.3, COLADO_PARTE = 0.6, COLADO_GRADE = [5, 9];
/** Um texto do mundo (o letreiro, a lousa, o calendário: `userData.texto`) com mais que CORTE dele fora do quadro e o
    resto grande o bastante para ler (LER da altura do quadro), por CORTE_S ou mais: sai cortado na borda. */
const CORTE = 0.08, LER = 0.015, CORTE_S = 0.5;
/** Os saltos de um quadro (a prova paga de 2026-12-10, à noite; o o dono: "pessoas mudando do nada, uma parede
    aparecendo do nada, braço super esticado"; os jurados olham folhas de meio em meio segundo e não viram nenhum):
    cada plano olhado quadro a quadro, como o vídeo (QUADROS por segundo). De um quadro para o seguinte, muito mais do
    que nos quadros em volta (SALTO_X vezes) e mais que o mínimo de cada um, é um salto: a câmera anda mais que
    SALTO.camera m ou gira mais que SALTO.giro graus; alguém pula mais que SALTO.corpo m, o corpo ou a cabeça viram mais
    que SALTO.rumo graus, a mão anda mais que SALTO.mao da altura da pessoa (no espaço dela: andar e virar não contam);
    e uma coisa aparece ou some com mais que APARECE da altura do quadro (o chapéu que surge na cabeça). Um movimento
    rápido e contínuo (a grua que desce, o tremor, o aceno) muda todos os quadros por igual: não é salto. A câmera
    colada ou dentro de uma parede é olhada aqui também, a cada COLADO_CADA quadros (a de 0,4 s, entre duas amostras
    de meio segundo, passava). */
const QUADROS = 30, SALTO = { camera: 0.35, giro: 12, corpo: 0.25, rumo: 30, mao: 0.25, maoCoisa: 0.1 }, SALTO_X = 4, APARECE = 0.04, COLADO_CADA = 3;
/** O olhar da câmera que pula: muda de ritmo de um quadro para o outro mais que OLHAR_PULA do campo de visão (o fov
    em pé). Por quê (a prova pela assinatura de 2026-12-10, aos 11,3 s): o alvo do `lookAt` desceu 10 cm num quadro e
    a panorâmica começou no seguinte; o giro foi de ~1,5° (o SALTO.giro é 12°) e os quadros depois giravam ~0,7° cada,
    então nenhum salto foi dito, mas o quadro pulou 4 % da altura e pareceu um corte. Medido como a diferença entre o
    passo do olhar deste quadro e o do anterior (a panorâmica que anda igual dá zero; a que começa "suave", pouco). */
const OLHAR_PULA = 0.025;
/** Uma piada sem gente no quadro: num plano em que ninguém do elenco aparece e coisas agem sozinhas, a maior delas,
    no melhor momento, com menos que PIADA da altura do quadro: no celular ninguém vê (a prova paga de 2026-12-10, à
    noite: nenhum jurado viu a teia, a folhinha virou um "1" parado; no vídeo que ganhou, cada piada tem um plano dela
    e ocupa de 1/3 a 3/4 do quadro). */
const PIADA = 0.15;
/** No máximo tantos trechos de cada tipo no registro (o pior primeiro). */
const POR_TIPO = 3, porTipo = () => (globalThis.CONFERIR_DEPURA ? 99 : POR_TIPO);

const fmt = s => (Math.round(s * 10) / 10).toFixed(1).replace('.', ',');
const trecho = p => `${fmt(p.de)}–${fmt(p.ate)} s`;

/** Quantos planos longos um vídeo deste tamanho pede: 1 até 25 s, depois ~1 a cada 15 s, de 2 a 4. */
export const longosPedidos = dur => (dur < 25 ? 1 : Math.max(2, Math.min(4, Math.round(dur / 15))));

/** A câmera de um plano em cada amostra ({ t, pos, olhar, fov }), quantos o elenco pôs no quadro (`gente`: null quando
    a cena não chamou elenco nenhum naquele segundo) e, sem ninguém, se alguma coisa do quadro se mexe (`age`). */
function amostrar(p, cam) {
  const pontos = [], dur = p.ate - p.de, n = Math.max(5, Math.ceil(dur / PASSO_S) + 1), beira = Math.min(BEIRA_S, dur / 4);
  for (let i = 0; i < n; i++) {
    const t = p.de + beira + (dur - 2 * beira) * (i / (n - 1));
    p.atualizar(t, t - p.de);
    cam.updateMatrixWorld();
    const pos = cam.position.clone(), olhar = cam.getWorldDirection(cam.position.clone()).normalize();
    const eq = p.cena && p.cena.userData && p.cena.userData.elencoQuadro;
    const gente = eq && eq.t === t ? eq.n : null;
    // o que se vê (cada medida por si: uma que quebra não leva as outras nem a conta dos planos)
    let visto = null;
    try { visto = verQuadro(p.cena, cam, eq && eq.t === t ? eq.quem : null, t); } catch (e) { visto = null; }
    let age = false, piada = null;
    if (gente === 0) {
      const antes = vistas(p.cena), t2 = t + PROVA_S <= p.ate - beira ? t + PROVA_S : t - PROVA_S;
      p.atualizar(t2, t2 - p.de);
      cam.updateMatrixWorld();
      const depois = vistas(p.cena);
      age = algoAge(antes, depois, cam);
      try { if (age) piada = oQueAge(antes, depois, cam); } catch (e) { piada = null; }
    }
    pontos.push({ t, fim: p.ate, pos, olhar, fov: cam.fov || 0, gente, age, piada, visto });
  }
  return pontos;
}

const ambiente = o => { for (let x = o; x; x = x.parent) if (x.userData && x.userData.ambiente) return true; return false; };

/** As coisas desenhadas da cena (visíveis, fora o céu e as nuvens) e a matriz de cada uma no mundo. */
function vistas(cena) {
  const m = new Map();
  if (!cena || typeof cena.traverseVisible !== 'function') return m;
  if (typeof cena.updateMatrixWorld === 'function') cena.updateMatrixWorld(true);
  cena.traverseVisible(o => {
    if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o.matrixWorld && !ambiente(o)) m.set(o, Array.from(o.matrixWorld.elements));
  });
  return m;
}

function mexeu(a, b) {
  if (Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) > MEXEU_M) return true;
  for (let c = 0; c < 12; c += 4) {
    const la = Math.hypot(a[c], a[c + 1], a[c + 2]), lb = Math.hypot(b[c], b[c + 1], b[c + 2]);
    if (Math.abs(la - lb) > 0.02 * Math.max(la, lb, 0.5)) return true;
    if (la > 1e-6 && lb > 1e-6 && (a[c] * b[c] + a[c + 1] * b[c + 1] + a[c + 2] * b[c + 2]) / (la * lb) < COS_GIRO) return true;
  }
  return false;
}

/** O ponto `e` (a matriz de uma coisa) dentro do quadro da câmera: pela projeção dela, ou (sem matrizes) num cone do fov. */
function noQuadro(e, cam) {
  const x = e[12], y = e[13], z = e[14];
  const vi = cam.matrixWorldInverse && cam.matrixWorldInverse.elements, pr = cam.projectionMatrix && cam.projectionMatrix.elements;
  if (vi && pr) {
    const vx = vi[0] * x + vi[4] * y + vi[8] * z + vi[12], vy = vi[1] * x + vi[5] * y + vi[9] * z + vi[13], vz = vi[2] * x + vi[6] * y + vi[10] * z + vi[14];
    const cx = pr[0] * vx + pr[4] * vy + pr[8] * vz + pr[12], cy = pr[1] * vx + pr[5] * vy + pr[9] * vz + pr[13], cw = pr[3] * vx + pr[7] * vy + pr[11] * vz + pr[15];
    return cw > 0.05 && Math.abs(cx / cw) <= 1.05 && Math.abs(cy / cw) <= 1.05;
  }
  const o = cam.getWorldDirection(cam.position.clone()).normalize(), dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  return (dx * o.x + dy * o.y + dz * o.z) / d >= Math.cos((((cam.fov || 40) / 2) * Math.PI) / 180);
}

/** O ponto [x, y, z] do mundo na tela: x e y de -1 a 1 dentro do quadro, w a distância à frente da câmera; null sem
    as matrizes da câmera (uma cena de teste sem three). */
function naTela(P, cam) {
  const vi = cam.matrixWorldInverse && cam.matrixWorldInverse.elements, pr = cam.projectionMatrix && cam.projectionMatrix.elements;
  if (!vi || !pr) return null;
  const [x, y, z] = P;
  const vx = vi[0] * x + vi[4] * y + vi[8] * z + vi[12], vy = vi[1] * x + vi[5] * y + vi[9] * z + vi[13], vz = vi[2] * x + vi[6] * y + vi[10] * z + vi[14];
  const cx = pr[0] * vx + pr[4] * vy + pr[8] * vz + pr[12], cy = pr[1] * vx + pr[5] * vy + pr[9] * vz + pr[13], cw = pr[3] * vx + pr[7] * vy + pr[11] * vz + pr[15];
  return { x: cx / cw, y: cy / cw, w: cw };
}

/** A caixa de uma coisa na tela (a geometria dela no mundo, os 8 cantos projetados): { x0, x1, y0, y1 } de -1 a 1,
    ou null (sem geometria, ou algum canto atrás da câmera). `parte` [fx, fy]: só o miolo da caixa (o texto de uma lousa). */
function caixaNaTela(o, cam, parte) {
  const g = o.geometry; if (!g) return null;
  if (!g.boundingBox && typeof g.computeBoundingBox === 'function') g.computeBoundingBox();
  const b = g.boundingBox; if (!b) return null;
  const e = o.matrixWorld.elements, fx = parte ? parte[0] : 1, fy = parte ? parte[1] : 1;
  const mx = (b.min.x + b.max.x) / 2, my = (b.min.y + b.max.y) / 2, hx = ((b.max.x - b.min.x) / 2) * fx, hy = ((b.max.y - b.min.y) / 2) * fy;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, longe = 0;
  for (const lx of [mx - hx, mx + hx]) for (const ly of [my - hy, my + hy]) for (const lz of [b.min.z, b.max.z]) {
    const q = naTela([e[0] * lx + e[4] * ly + e[8] * lz + e[12], e[1] * lx + e[5] * ly + e[9] * lz + e[13], e[2] * lx + e[6] * ly + e[10] * lz + e[14]], cam);
    if (!q || q.w <= 0.05) return null;
    x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); longe = Math.max(longe, q.w);
  }
  return { x0, x1, y0, y1, longe };
}
/** A parte de uma caixa da tela dentro do quadro (0 a 1 do quadro) e a parte dela que fica dentro (0 a 1 dela). */
function dentro(c) {
  const w = Math.max(0, Math.min(1, c.x1) - Math.max(-1, c.x0)), h = Math.max(0, Math.min(1, c.y1) - Math.max(-1, c.y0));
  const toda = (c.x1 - c.x0) * (c.y1 - c.y0);
  return { area: (w * h) / 4, fica: toda > 1e-9 ? (w * h) / toda : 0, altura: h / 2 };
}
/** Onde fica na tela o meio de uma caixa: "à esquerda, embaixo"… */
const ondeNaTela = c => {
  const x = (Math.max(-1, c.x0) + Math.min(1, c.x1)) / 2, y = (Math.max(-1, c.y0) + Math.min(1, c.y1)) / 2;
  return [x < -0.33 ? 'à esquerda' : x > 0.33 ? 'à direita' : 'no meio', y > 0.33 ? 'em cima' : y < -0.33 ? 'embaixo' : ''].filter(Boolean).join(', ');
};
const nomeDe = o => { for (let x = o; x; x = x.parent) if (x.name && !x.isScene) return x.name; return 'uma coisa'; };
/** A peça de uma coisa: o pai mais perto com nome (a folhinha, a teia, o chapéu), senão ela mesma. */
const pecaDe = o => { for (let x = o; x; x = x.parent) if (x.name && !x.isScene) return x; return o; };
/** Cada coisa visível da cena (fora o céu e as nuvens: `userData.ambiente`). */
const andaVisivel = (o, fn) => { if (!o.visible || (o.userData && o.userData.ambiente)) return; fn(o); for (const f of o.children || []) andaVisivel(f, fn); };
const distancia = (a, b) => Math.hypot(a[0] - b.x, a[1] - b.y, a[2] - b.z);

/** A matriz de uma coisa no mundo ao contrário (só a parte afim): o ponto e a direção do mundo no espaço dela. */
function paraDentro(e) {
  const a = e[0], b = e[4], c = e[8], d = e[1], f = e[5], g = e[9], h = e[2], i = e[6], j = e[10];
  const A = f * j - g * i, B = -(d * j - g * h), K = d * i - f * h, det = a * A + b * B + c * K;
  if (!(Math.abs(det) > 1e-12)) return null;
  const espelho = det < 0;
  const m = [A, -(b * j - c * i), b * g - c * f, B, a * j - c * h, -(a * g - c * d), K, -(a * i - b * h), a * f - b * d].map(v => v / det);
  const dir = (x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
  return { dir, espelho, ponto: P => dir(P[0] - e[12], P[1] - e[13], P[2] - e[14]) };
}
/** Onde o raio o + t·d (t em metros do mundo) entra na caixa [min, max] da coisa até `ate`; null se não entra. */
function naCaixa(o, d, b, ate) {
  let t0 = 0, t1 = ate;
  for (const [k, lo, hi] of [[0, b.min.x, b.max.x], [1, b.min.y, b.max.y], [2, b.min.z, b.max.z]]) {
    if (Math.abs(d[k]) < 1e-12) { if (o[k] < lo || o[k] > hi) return null; continue; }
    const u = (lo - o[k]) / d[k], v = (hi - o[k]) / d[k];
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    if (t0 > t1) return null;
  }
  return t0;
}
/** O primeiro triângulo da geometria que o raio toca até `ate`, pela face que se desenha (`frente`: a da frente, a de
    trás, ou as duas com null): o t, ou null. Na conta de Möller–Trumbore o raio bate na frente quando det > 0. */
function noTriangulo(o, d, g, ate, frente) {
  const pos = g.attributes && g.attributes.position; if (!pos || !pos.array) return null;
  const P = pos.array, st = pos.itemSize || 3, idx = g.index && g.index.array, n = idx ? idx.length : P.length / st;
  let melhor = null;
  for (let k = 0; k + 2 < n; k += 3) {
    const i0 = (idx ? idx[k] : k) * st, i1 = (idx ? idx[k + 1] : k + 1) * st, i2 = (idx ? idx[k + 2] : k + 2) * st;
    const e1x = P[i1] - P[i0], e1y = P[i1 + 1] - P[i0 + 1], e1z = P[i1 + 2] - P[i0 + 2];
    const e2x = P[i2] - P[i0], e2y = P[i2 + 1] - P[i0 + 1], e2z = P[i2 + 2] - P[i0 + 2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12 || (frente !== null && det > 0 !== frente)) continue;
    const sx = o[0] - P[i0], sy = o[1] - P[i0 + 1], sz = o[2] - P[i0 + 2], u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (t >= 0 && t <= ate && (melhor === null || t < melhor)) melhor = t;
  }
  return melhor;
}
/** A coisa colada na lente: a que mais raios da grade tocam até COLADO m; { parte, nome } ou null. */
function coladoNaLente(cena, cam, corpos, anda, pecaDe) {
  const vi = cam.matrixWorldInverse.elements, pr = cam.projectionMatrix.elements, C = [cam.position.x, cam.position.y, cam.position.z];
  const perto = [];
  anda(cena, o => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
    for (let x = o; x; x = x.parent) if (corpos.has(x)) return;
    const g = o.geometry;
    if (!g.boundingSphere && typeof g.computeBoundingSphere === 'function') g.computeBoundingSphere();
    if (!g.boundingBox && typeof g.computeBoundingBox === 'function') g.computeBoundingBox();
    const s = g.boundingSphere, b = g.boundingBox; if (!s || !b) return;
    const e = o.matrixWorld.elements, k = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
    const cx = e[0] * s.center.x + e[4] * s.center.y + e[8] * s.center.z + e[12], cy = e[1] * s.center.x + e[5] * s.center.y + e[9] * s.center.z + e[13], cz = e[2] * s.center.x + e[6] * s.center.y + e[10] * s.center.z + e[14];
    if (Math.hypot(cx - C[0], cy - C[1], cz - C[2]) - s.radius * k > COLADO) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || mat.visible === false || (mat.transparent && mat.opacity < 0.3)) return;
    const inv = paraDentro(e); if (!inv) return;
    // o lado que se desenha (0 a frente, 1 o de trás, 2 os dois); num espelho (escala negativa) a frente vira
    const o0 = inv.ponto(C), em = (k, lo, hi) => hi - lo > 1e-4 && o0[k] > lo && o0[k] < hi;
    const dentroDela = em(0, b.min.x, b.max.x) && em(1, b.min.y, b.max.y) && em(2, b.min.z, b.max.z);
    const lado = dentroDela || mat.side === 2 ? null : (mat.side === 1) !== inv.espelho ? false : true;
    perto.push({ o, g, b, inv, lado, o0, P: pecaDe(o) });
  });
  if (!perto.length) return null;
  const [nx, ny] = COLADO_GRADE, conta = new Map();
  for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) {
    const u = -0.9 + (1.8 * ix) / (nx - 1), v = -0.9 + (1.8 * iy) / (ny - 1);
    const dc = [u / pr[0], v / pr[5], -1], dw = [vi[0] * dc[0] + vi[1] * dc[1] + vi[2] * dc[2], vi[4] * dc[0] + vi[5] * dc[1] + vi[6] * dc[2], vi[8] * dc[0] + vi[9] * dc[1] + vi[10] * dc[2]];
    const n = Math.hypot(...dw) || 1, D = dw.map(x => x / n);
    let melhor = null, dono = null;
    for (const c of perto) {
      const dl = c.inv.dir(D[0], D[1], D[2]), ate = melhor === null ? COLADO : melhor;
      if (naCaixa(c.o0, dl, c.b, ate) === null) continue;
      const t = noTriangulo(c.o0, dl, c.g, ate, c.lado);
      if (t !== null) { melhor = t; dono = c.P; }
    }
    if (dono) conta.set(dono, (conta.get(dono) || 0) + 1);
  }
  let pior = null;
  for (const [P, q] of conta) if (!pior || q > pior.q) pior = { q, P };
  return pior ? { parte: pior.q / (nx * ny), nome: pior.P.name ? `"${pior.P.name}"` : 'uma coisa' } : null;
}

/** O que se vê neste quadro: o maior personagem (a altura dele na tela, o rosto virado de quem assiste), a coisa mais
    perto da câmera que cobre mais o quadro e os textos do mundo cortados na borda. Só com as matrizes da câmera. */
function verQuadro(cena, cam, quem, t) {
  if (!cena || !cam || !cam.matrixWorldInverse || !cam.projectionMatrix) return null;
  if (typeof cena.updateMatrixWorld === 'function') cena.updateMatrixWorld(true);
  const C = cam.position, pr = cam.projectionMatrix.elements, visto = { maior: null, comRosto: 0, cabeca: null, tapa: null, cortados: [] };
  // quem está no quadro: a altura na tela (só o que aparece) e o rosto
  const corpos = new Set();
  for (const q of quem || []) {
    if (!q || typeof q.medida !== 'function' || !q.raiz || !q.raiz.visible) continue;
    corpos.add(q.raiz);
    const m = q.medida(), a = naTela(m.pe, cam), b = naTela(m.topo, cam), r = naTela(m.rosto, cam);
    if (!a || !b || !r || a.w <= 0.05 || b.w <= 0.05 || r.w <= 0.05) continue;
    const rostoNoQuadro = Math.abs(r.x) <= 1 && Math.abs(r.y) <= 1;
    // um pedaço de gente na borda: o rosto e o meio do corpo fora do quadro, o corpo cobrindo uma parte dele
    if (m.pessoa && !rostoNoQuadro) {
      const meia = (m.largura / 2) * Math.abs(pr[0]), c = { x0: Math.min(a.x - meia / a.w, b.x - meia / b.w), x1: Math.max(a.x + meia / a.w, b.x + meia / b.w), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
      const d = dentro(c), mx = (c.x0 + c.x1) / 2, my = (c.y0 + c.y1) / 2;
      if ((Math.abs(mx) > 1 || Math.abs(my) > 1) && d.area >= PEDACO && (!visto.cabeca || d.area > visto.cabeca.h)) visto.cabeca = { h: d.area, onde: [m.pe[0], m.pe[2]] };
    }
    const lx = Math.abs(r.x) <= 1.02, h = lx ? Math.max(0, Math.min(1, Math.max(a.y, b.y)) - Math.max(-1, Math.min(a.y, b.y))) / 2 : 0;
    if (h <= 0) continue;
    const v = [C.x - m.rosto[0], C.y - m.rosto[1], C.z - m.rosto[2]], n = Math.hypot(...v) || 1;
    const graus = (Math.acos(Math.max(-1, Math.min(1, (m.frente[0] * v[0] + m.frente[1] * v[1] + m.frente[2] * v[2]) / n))) * 180) / Math.PI;
    // visto de cima: o quanto a câmera está acima do rosto, descontado o rosto que já olha para cima ou para baixo
    const cima = ((Math.asin(Math.max(-1, Math.min(1, v[1] / n))) - Math.asin(Math.max(-1, Math.min(1, m.frente[1])))) * 180) / Math.PI;
    const aMostra = rostoNoQuadro && graus <= ROSTO_GRAUS && cima <= CIMA_GRAUS;
    if (aMostra) visto.comRosto = Math.max(visto.comRosto, h);
    const meia = (m.largura / 2) * Math.abs(pr[0] / r.w), caixa = { x0: r.x - meia, x1: r.x + meia, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
    if (!visto.maior || h > visto.maior.h) visto.maior = { h, graus, cima, rostoNoQuadro, onde: [m.pe[0], m.pe[2]], d: distancia(m.rosto, C), quem: q, caixa };
  }
  // o que o quadro mostra: o foco deste quadro, senão quem está maior
  const foco = cena.userData && cena.userData.foco, ref = foco && foco.t === t && foco.p ? distancia(foco.p, C) : visto.maior ? visto.maior.d : null;
  // onde fica na tela o que o plano mostra: em volta do foco, senão a caixa de quem está maior
  const f = foco && foco.t === t && foco.p ? naTela(foco.p, cam) : null;
  const alvo = f && f.w > 0.05 ? { x0: f.x - 0.2, x1: f.x + 0.2, y0: f.y - 0.2, y1: f.y + 0.2 } : visto.maior ? visto.maior.caixa : null;
  const naFrente = (c, area) => area >= TAPA_MUITO || !alvo || (c.x0 < alvo.x1 && c.x1 > alvo.x0 && c.y0 < alvo.y1 && c.y1 > alvo.y0);
  const pecas = new Map();
  andaVisivel(cena, o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.userData && o.userData.texto) {
      const c = caixaNaTela(o, cam, o.userData.textoParte);
      if (c) { const d = dentro(c); if (d.fica > 0.05 && d.fica < 1 - CORTE && d.altura >= LER) visto.cortados.push({ texto: String(o.userData.texto), fora: 1 - d.fica }); }
    }
    if (ref == null) return;
    for (let x = o; x; x = x.parent) if (corpos.has(x)) return;
    const g = o.geometry; if (!g) return;
    if (!g.boundingSphere && typeof g.computeBoundingSphere === 'function') g.computeBoundingSphere();
    const s = g.boundingSphere; if (!s) return;
    const e = o.matrixWorld.elements, k = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
    const cx = e[0] * s.center.x + e[4] * s.center.y + e[8] * s.center.z + e[12], cy = e[1] * s.center.x + e[5] * s.center.y + e[9] * s.center.z + e[13], cz = e[2] * s.center.x + e[6] * s.center.y + e[10] * s.center.z + e[14];
    if (distancia([cx, cy, cz], C) - s.radius * k >= ref * 0.85) return;
    const c = caixaNaTela(o, cam); if (!c || c.longe >= ref * 0.85) return;
    const P = pecaDe(o), u = pecas.get(P);
    pecas.set(P, u ? { x0: Math.min(u.x0, c.x0), x1: Math.max(u.x1, c.x1), y0: Math.min(u.y0, c.y0), y1: Math.max(u.y1, c.y1) } : c);
  });
  for (const [P, c] of pecas) { const d = dentro(c); if (naFrente(c, d.area) && d.area > TAPA * 0.5 && (!visto.tapa || d.area > visto.tapa.area)) visto.tapa = { area: d.area, nome: (P.name ? `"${P.name}"` : 'uma coisa') + ` (${ondeNaTela(c)} na tela)` }; }
  // gente também tapa: alguém inteiro mais perto que o foco, grande no quadro (o ombro na frente)
  if (ref != null) for (const q of quem || []) {
    if (!q || typeof q.medida !== 'function' || !q.raiz || !q.raiz.visible || (visto.maior && q === visto.maior.quem && !(foco && foco.t === t))) continue;
    const m = q.medida(); if (distancia(m.rosto, C) + 0.5 >= ref * 0.85) continue;
    const a = naTela(m.pe, cam), b = naTela(m.topo, cam), r = naTela(m.rosto, cam);
    if (!a || !b || !r || a.w <= 0.05 || b.w <= 0.05) continue;
    const meia = (m.largura / 2) * Math.abs((cam.projectionMatrix.elements[0] || 1) / (r.w || 1)), cx = { x0: r.x - meia, x1: r.x + meia, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
    const d = dentro(cx);
    if (naFrente(cx, d.area) && d.area > TAPA * 0.5 && (!visto.tapa || d.area > visto.tapa.area)) visto.tapa = { area: d.area, nome: `alguém do elenco (a pessoa em x ${fmt(m.pe[0])}, z ${fmt(m.pe[2])}; ${ondeNaTela({ x0: r.x - meia, x1: r.x + meia, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) })} na tela)` };
  }
  return visto;
}

/** O plano quadro a quadro: os saltos de um quadro e a câmera colada. { saltos: [{ t, tipo, quanto, nome }], colados:
    [{ t, parte, nome }] } (veja QUADROS). */
function quadroAQuadro(p) {
  const cam = p.camera, saltos = [], colados = [];
  const j0 = Math.ceil(p.de * QUADROS - 1e-6), j1 = Math.ceil(p.ate * QUADROS - 1e-6) - 1;
  if (j1 - j0 < 2) return { saltos, colados };
  const serie = [], pessoas = new Map();
  let vistos = null;
  const ang = (a, b) => (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180) / Math.PI;
  const giroY = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return ((d > Math.PI ? 2 * Math.PI - d : d) * 180) / Math.PI; };
  // quem é: o nome que a cena deu, e onde está (uma coisa com rosto pelo tipo dela: "a coisa mofo")
  const daPessoa = (q, m) => `${q.nome && !/^p\d+$/.test(q.nome) ? q.nome + ', ' : ''}${!m.pessoa ? `a coisa ${q.tipo || 'com rosto'}` : 'a pessoa'} em x ${fmt(m.pe[0])}, z ${fmt(m.pe[2])}`;
  for (let j = j0; j <= j1; j++) {
    const t = j / QUADROS;
    p.atualizar(t, t - p.de);
    cam.updateMatrixWorld();
    const olha = cam.getWorldDirection(cam.position.clone()).normalize();
    serie.push({ t, pos: [cam.position.x, cam.position.y, cam.position.z], olha: [olha.x, olha.y, olha.z] });
    // quem está no quadro: o pé, para onde o corpo e a cabeça olham, as mãos no espaço dele
    const eq = p.cena && p.cena.userData && p.cena.userData.elencoQuadro, quem = eq && eq.t === t ? eq.quem || [] : [];
    for (const q of quem) {
      if (!q || typeof q.medida !== 'function' || !q.raiz || !q.raiz.visible) continue;
      const m = q.medida(), R = q.raiz.matrixWorld && q.raiz.matrixWorld.elements;
      const rumo = R ? Math.atan2(R[8], R[10]) : null;
      let maos = null;
      if (typeof q.mao === 'function') {
        // a mão no espaço da pessoa (andar e virar não contam), em metros
        maos = ['dir', 'esq'].map(l => {
          const h = q.mao(l), dx = h.x - m.pe[0], dy = h.y - m.pe[1], dz = h.z - m.pe[2], c = Math.cos(rumo || 0), sn = Math.sin(rumo || 0);
          return [c * dx - sn * dz, dy, sn * dx + c * dz];
        });
      }
      const alto = Math.max(0.05, m.topo[1] - m.pe[1]);
      if (maos) maos = maos.map(h => h.map(x => x / alto));
      // dentro do quadro (o rosto ou o meio do corpo): quem pula fora do quadro (a multidão que dá a volta) não conta
      const meio = [m.pe[0], (m.pe[1] + m.topo[1]) / 2, m.pe[2]], vista = [naTela(m.rosto, cam), naTela(meio, cam)];
      const pe2 = naTela(m.pe, cam), topo2 = naTela(m.topo, cam), alturaNaTela = pe2 && topo2 && pe2.w > 0.05 && topo2.w > 0.05 ? Math.abs(topo2.y - pe2.y) / 2 : null;
      const noQuadroAgora = (vista.every(v => v === null) || vista.some(v => v && v.w > 0.05 && Math.abs(v.x) <= 1.05 && Math.abs(v.y) <= 1.05)) && (alturaNaTela === null || alturaNaTela >= APARECE);
      const lista = pessoas.get(q) || (pessoas.set(q, []), pessoas.get(q));
      lista.push({ j, t, pe: m.pe, frente: m.frente, rumo, maos, alto, ve: noQuadroAgora, pessoa: !!m.pessoa, nome: daPessoa(q, m) });
    }
    // o que se vê: uma coisa que aparece ou some num quadro, grande e dentro do quadro (fora os detalhes que o kit troca
    // pela distância e os efeitos: `userData.lod`)
    const agora = new Set();
    if (p.cena) andaVisivel(p.cena, o => { if ((o.isMesh || o.isSprite) && !(o.userData && o.userData.lod)) agora.add(o); });
    const lodAcima = o => { for (let x = o; x; x = x.parent) if (x.userData && x.userData.lod) return true; return false; };
    const tamanhos = (lista) => {
      if (typeof cam.updateMatrixWorld === 'function') cam.updateMatrixWorld();
      const pecas = new Map();
      for (const o of lista) {
        if (lodAcima(o) || !o.geometry || !o.matrixWorld) continue;
        if (typeof o.updateWorldMatrix === 'function') o.updateWorldMatrix(true, false);
        const c = caixaNaTela(o, cam); if (!c) continue;
        const P = pecaDe(o), u = pecas.get(P);
        pecas.set(P, u ? { x0: Math.min(u.x0, c.x0), x1: Math.max(u.x1, c.x1), y0: Math.min(u.y0, c.y0), y1: Math.max(u.y1, c.y1) } : c);
      }
      return pecas;
    };
    const grande = (lista, tquadro) => {
      const pecas = tamanhos(lista), ditos = [];
      // o nome de quem aparece: alguém do elenco, uma coisa com rosto, ou a peça
      const nomeDaPeca = n => (!n ? 'uma coisa' : /^personagem \d+$/.test(n) ? 'alguém do elenco' : /^coisa \S+ \d+$/.test(n) ? `a coisa ${n.split(' ')[1]}` : n);
      for (const [P, c] of pecas) { const d = dentro(c); if (d.altura >= APARECE && d.fica >= 0.3) ditos.push({ P, t: tquadro, nome: nomeDaPeca(P.name), quanto: d.altura, x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }); }
      return ditos;
    };
    // a altura da peça P (das coisas da lista) no segundo tq; null fora do plano
    const alturaEm = (lista, P, tq) => {
      if (tq < p.de || tq >= p.ate) return null;
      p.atualizar(tq, tq - p.de); cam.updateMatrixWorld();
      const c = tamanhos(lista.filter(o => o.parent)).get(P);
      return c ? dentro(c).altura : 0;
    };
    if (vistos) {
      const novos = [...agora].filter(o => !vistos.has(o)), foram = [...vistos].filter(o => !agora.has(o));
      // o que sumiu é medido no quadro de antes (onde ainda aparecia), e 3 quadros antes dele: saía encolhendo (`some`)?
      const sairam = [];
      if (foram.length) {
        p.atualizar(t - 1 / QUADROS, t - 1 / QUADROS - p.de); cam.updateMatrixWorld();
        for (const d of grande(foram.filter(o => o.parent), t)) {
          const antes = alturaEm(foram, d.P, t - 4 / QUADROS);
          if (antes == null || antes <= d.quanto * 1.25) sairam.push(d);
        }
        p.atualizar(t, t - p.de); cam.updateMatrixWorld();
      }
      // o que apareceu: entra crescendo (`cresce`: 2 quadros depois está bem maior)? ou passou de uma mão para outra
      // (uma igual sumiu no mesmo lugar da tela)? senão, surgiu do nada
      if (novos.length) {
        for (const d of grande(novos, t)) {
          const trocou = sairam.find(x => !x.trocou && x.nome === d.nome && Math.hypot(x.x - d.x, x.y - d.y) < 0.15);
          if (trocou) { trocou.trocou = true; continue; }
          const depois = alturaEm(novos, d.P, t + 2 / QUADROS);
          if (depois == null || depois <= d.quanto * 1.25) saltos.push({ ...d, tipo: 'aparece' });
        }
        p.atualizar(t, t - p.de); cam.updateMatrixWorld();
      }
      for (const d of sairam) if (!d.trocou) saltos.push({ ...d, tipo: 'some' });
    }
    vistos = agora;
    // a câmera colada numa coisa (ou dentro dela), a cada COLADO_CADA quadros
    if ((j - j0) % COLADO_CADA === 0 && p.cena && cam.matrixWorldInverse && cam.projectionMatrix) {
      try {
        if (typeof p.cena.updateMatrixWorld === 'function') p.cena.updateMatrixWorld(true);
        const corpos = new Set(quem.filter(q => q && q.raiz).map(q => q.raiz));
        const c = coladoNaLente(p.cena, cam, corpos, andaVisivel, pecaDe);
        if (c && c.parte >= COLADO_PARTE) colados.push({ t, parte: c.parte, nome: c.nome });
      } catch (e) { /* a medida falhou: o resto segue */ }
    }
  }
  // um salto: o passo deste quadro muito maior que os passos em volta (a mediana de 3 de cada lado) e que o mínimo
  const picos = (passos, min, tipo, nome) => {
    for (let i = 0; i < passos.length; i++) {
      const v = passos[i].v; if (v <= min) continue;
      const viz = passos.slice(Math.max(0, i - 3), i).concat(passos.slice(i + 1, i + 4)).map(x => x.v).sort((a, b) => a - b);
      const med = viz.length ? viz[Math.floor(viz.length / 2)] : 0;
      if (v > SALTO_X * Math.max(med, min / SALTO_X / 2)) saltos.push({ t: passos[i].t, tipo, quanto: v, nome: typeof nome === 'function' ? nome(passos[i]) : nome });
    }
  };
  const passosCam = serie.slice(1).map((a, i) => ({ t: a.t, v: Math.hypot(a.pos[0] - serie[i].pos[0], a.pos[1] - serie[i].pos[1], a.pos[2] - serie[i].pos[2]) }));
  const girosCam = serie.slice(1).map((a, i) => ({ t: a.t, v: ang(a.olha, serie[i].olha) }));
  picos(passosCam, SALTO.camera, 'camera', 'a câmera');
  picos(girosCam, SALTO.giro, 'giro', 'a câmera');
  // o olhar que pula: a diferença entre o passo do olhar de um quadro e o do anterior, em graus (veja OLHAR_PULA)
  const passosOlhar = serie.slice(1).map((a, i) => a.olha.map((x, k) => x - serie[i].olha[k]));
  const pulos = passosOlhar.slice(1).map((d, i) => ({ t: serie[i + 2].t, v: (Math.hypot(d[0] - passosOlhar[i][0], d[1] - passosOlhar[i][1], d[2] - passosOlhar[i][2]) * 180) / Math.PI }));
  picos(pulos, OLHAR_PULA * (typeof cam.fov === 'number' ? cam.fov : 40), 'olhar', 'a câmera');
  for (const [, lista] of pessoas) {
    // só quadros seguidos (quem sai da lista e volta começa de novo)
    const pares = [];
    for (let i = 1; i < lista.length; i++) if (lista[i].j === lista[i - 1].j + 1 && (lista[i].ve || lista[i - 1].ve)) pares.push([lista[i - 1], lista[i]]);
    const passo = f => pares.map(([a, b]) => ({ t: b.t, v: f(a, b), nome: b.nome, b }));
    picos(passo((a, b) => Math.hypot(b.pe[0] - a.pe[0], b.pe[1] - a.pe[1], b.pe[2] - a.pe[2])), SALTO.corpo, 'corpo', x => x.nome);
    if (lista[0].rumo != null) picos(passo((a, b) => giroY(a.rumo, b.rumo)), SALTO.rumo, 'rumo', x => x.nome);
    if (lista[0].pessoa) picos(passo((a, b) => ang(a.frente, b.frente)), SALTO.rumo, 'cabeca', x => x.nome);
    if (lista[0].maos) for (const [k, lado] of [[0, 'direita'], [1, 'esquerda']])
      // a coisa com rosto tem o braço curto para o corpo (o mofo de 2 m, braços de 40 cm): o limite dela é menor
      picos(passo((a, b) => (a.maos && b.maos ? Math.hypot(b.maos[k][0] - a.maos[k][0], b.maos[k][1] - a.maos[k][1], b.maos[k][2] - a.maos[k][2]) : 0)), lista[0].pessoa ? SALTO.mao : SALTO.maoCoisa, 'mao', x => `${x.nome}; a mão ${lado}`);
  }
  return { saltos, colados };
}

/** Os trechos (≥ `min` s) em que `cond(ponto)` vale, de amostras seguidas do mesmo plano: [{ m, de, ate, pior }]. */
function trechosDe(medidos, cond, valor, min) {
  const ditos = [];
  for (const m of medidos) {
    let de = null, ate = null, pior = null, onde = null;
    const fecha = () => { if (de !== null && ate - de >= min - 1e-6) ditos.push({ m, de, ate, pior, onde }); de = null; pior = null; onde = null; };
    m.pontos.forEach((a, i) => {
      const v = a.visto && cond(a.visto) ? valor(a.visto) : null;
      if (v == null) { fecha(); return; }
      if (de === null) de = a.t;
      ate = i + 1 < m.pontos.length ? m.pontos[i + 1].t : a.fim;
      if (pior === null || v.n > pior) { pior = v.n; onde = v; }
    });
    fecha();
  }
  return ditos.sort((a, b) => b.pior - a.pior);
}

/** Alguma coisa do quadro andou, mudou de tamanho, girou, apareceu ou sumiu entre as duas olhadas. */
function algoAge(antes, depois, cam) {
  for (const [o, e] of depois) { const a = antes.get(o); if ((!a || mexeu(a, e)) && noQuadro(e, cam)) return true; }
  for (const [o, a] of antes) if (!depois.has(o) && noQuadro(a, cam)) return true;
  return false;
}

/** O que age entre as duas olhadas (andou, cresceu, girou, apareceu), por peça (o nome mais perto: "folhinha", "teia"),
    com a altura dela no quadro: { nomes: [...], altura } da maior. */
function oQueAge(antes, depois, cam) {
  const pecas = new Map();
  for (const [o, e] of depois) {
    const a = antes.get(o);
    if (a && !mexeu(a, e)) continue;
    if (!noQuadro(e, cam)) continue;
    const c = o.geometry ? caixaNaTela(o, cam) : null; if (!c) continue;
    const P = pecaDe(o), u = pecas.get(P);
    pecas.set(P, u ? { x0: Math.min(u.x0, c.x0), x1: Math.max(u.x1, c.x1), y0: Math.min(u.y0, c.y0), y1: Math.max(u.y1, c.y1) } : c);
  }
  let altura = 0; const nomes = [];
  for (const [P, c] of pecas) { const d = dentro(c); altura = Math.max(altura, d.altura); if (P.name && !nomes.includes(P.name)) nomes.push(P.name); }
  return pecas.size ? { altura, nomes } : null;
}

/** Os trechos (≥ VAZIO_S) em que a cena chamou o elenco sem ninguém e nada do quadro se mexe: o lugar vazio parado. */
function trechosVazios(medidos) {
  const todos = medidos.flatMap(m => m.pontos), trechos = [];
  let de = null, ate = null;
  for (let i = 0; i < todos.length; i++) {
    const a = todos[i];
    if (a.gente === 0 && !a.age) { if (de === null) de = a.t; ate = i + 1 < todos.length ? Math.min(todos[i + 1].t, a.fim) : a.fim; }
    else if (de !== null) { trechos.push([de, ate]); de = null; }
  }
  if (de !== null) trechos.push([de, ate]);
  return trechos.filter(([a, b]) => b - a >= VAZIO_S);
}

function andou(pontos) {
  let maxPos = 0, maxGiro = 0, maxZoom = 0;
  for (let i = 0; i < pontos.length; i++) for (let j = i + 1; j < pontos.length; j++) {
    maxPos = Math.max(maxPos, pontos[i].pos.distanceTo(pontos[j].pos));
    const c = Math.max(-1, Math.min(1, pontos[i].olhar.dot(pontos[j].olhar)));
    maxGiro = Math.max(maxGiro, (Math.acos(c) * 180) / Math.PI);
    maxZoom = Math.max(maxZoom, Math.abs(pontos[i].fov - pontos[j].fov));
  }
  return maxPos > ANDOU_M || maxGiro > GIROU_GRAUS || maxZoom > ZOOM_GRAUS;
}

/** Os segundos que o vídeo desenha e a amostra de meio em meio segundo não toca: o começo exato de cada plano, o fim
    dele e, numa fusão, o plano que sai, desenhado DEPOIS do fim dele (até `dura` adiante, por cima do que entra). Um
    `atualizar` que quebra num deles quebra aquele quadro do vídeo: dito com o plano e o segundo. Por quê (a prova paga
    de 2026-12-10, à noite): a câmera do plano da fábrica quebrava só no quadro da fusão (35,9 s), a conta não passava
    por ele, e o vídeo saiu com a faixa de erro de 36 a 40,7 s. */
function quebras(planos) {
  const ditos = [];
  const tenta = (p, i, t, onde) => {
    try { p.atualizar(t, t - p.de); return true; }
    catch (e) {
      ditos.push(`o plano ${i + 1} (${trecho(p)}) quebra no segundo ${fmt(t)}${onde}: ${String((e && e.message) || e).slice(0, 200)}. ` +
        'Esse quadro do vídeo sai com a faixa de erro: o `atualizar` tem que valer em todo segundo que desenha o plano.');
      return false;
    }
  };
  planos.forEach((p, i) => {
    if (!tenta(p, i, p.de, ', o primeiro quadro dele')) return;
    const q = planos[i + 1], pg = q && q.passagem, tipo = typeof pg === 'string' ? pg : pg && pg.tipo;
    if (tipo !== 'fusao') { tenta(p, i, p.ate - 1e-3, ', o último quadro dele'); return; }
    const dura = Math.min(1, (typeof pg === 'object' && pg.dura) || FUSAO_S);
    for (const t of [q.de, q.de + dura / 2, q.de + dura * 0.99])
      if (!tenta(p, i, t, `, na fusão com o plano ${i + 2} (o plano que sai é desenhado até ${fmt(q.de + dura)} s)`)) return;
  });
  return ditos;
}

/** Os avisos do que se vê: o maior personagem pequeno no plano todo, o rosto escondido, algo tapando a câmera, um
    texto cortado na borda. Cada um com o plano, os segundos, o que quem assiste vê e o conserto; no máximo POR_TIPO. */
function oQueSeVe(medidos) {
  const avisos = [];
  try {
    const pequenos = [];
    for (const m of medidos) {
      const hs = m.pontos.map(a => (a.visto && a.visto.maior ? a.visto.maior.h : null)).filter(h => h != null);
      if (!hs.length) continue;
      const max = Math.max(...hs);
      if (max < PEQUENO) pequenos.push({ m, max });
    }
    pequenos.sort((a, b) => a.max - b.max).slice(0, porTipo()).forEach(({ m, max }) =>
      avisos.push(`o plano ${m.i} (${trecho(m)}): quem está maior no quadro ocupa no máximo ${Math.round(max * 100)} % da altura do vídeo (no vertical, alguém com 1/3 da altura ou mais em algum momento do plano). Aproxime a câmera, ou deixe ela descer até a pessoa e terminar perto dela, de frente.`));
  } catch (e) { /* a medida falhou: as outras seguem */ }
  try {
    const escondido = v => v.maior && v.maior.h >= ROSTO_ALTURA && (v.maior.graus > ROSTO_GRAUS || v.maior.cima > CIMA_GRAUS) && v.comRosto < Math.max(ROSTO_ALTURA, v.maior.h / 2);
    for (const d of trechosDe(medidos, escondido, v => ({ n: Math.max(v.maior.graus, v.maior.cima * 2), costas: v.maior.graus > ROSTO_GRAUS, x: v.maior.onde }), ROSTO_S).slice(0, porTipo()))
      avisos.push(`de ${fmt(d.de)} a ${fmt(d.ate)} s (plano ${d.m.i}) o rosto de quem está maior no quadro não aparece (${d.onde.costas ? 'de costas ou de lado para quem assiste' : 'a câmera vê o alto da cabeça, de cima'}; a pessoa em x ${fmt(d.onde.x[0])}, z ${fmt(d.onde.x[1])}). O rosto conta a história: ${d.onde.costas ? "vire a pessoa para a câmera (\`olhaPara: 'camera'\` ou \`olhaCabeca: 'camera'\`) ou ponha a câmera na frente dela" : 'baixe a câmera até a altura do rosto, ou de frente um pouco acima'}.`);
  } catch (e) { /* idem */ }
  try {
    for (const d of trechosDe(medidos, v => v.cabeca, v => ({ n: v.cabeca.h, x: v.cabeca.onde }), CORTE_S).slice(0, porTipo()))
      avisos.push(`de ${fmt(d.de)} a ${fmt(d.ate)} s (plano ${d.m.i}) um pedaço de alguém (a pessoa em x ${fmt(d.onde.x[0])}, z ${fmt(d.onde.x[1])}) entra pela borda do quadro sem o rosto e cobre ${Math.round(d.pior * 100)} % dele: parece um erro. Tire a pessoa do quadro, ou enquadre o rosto dela.`);
  } catch (e) { /* idem */ }
  try {
    for (const d of trechosDe(medidos, v => v.tapa && v.tapa.area >= TAPA, v => ({ n: v.tapa.area, nome: v.tapa.nome }), TAPA_S).slice(0, porTipo()))
      avisos.push(`de ${fmt(d.de)} a ${fmt(d.ate)} s (plano ${d.m.i}) ${d.onde.nome} passa entre a câmera e o que o plano mostra e cobre ${Math.round(d.pior * 100)} % do quadro. Tire do caminho da câmera (afaste a câmera para o outro lado, suba ela, ou mude a coisa de lugar).`);
  } catch (e) { /* idem */ }
  try {
    // a câmera colada: os quadros seguidos (a cada COLADO_CADA) com a mesma coisa
    const trechos = [];
    for (const m of medidos) for (const c of (m.quadros && m.quadros.colados) || []) {
      const u = trechos[trechos.length - 1];
      if (u && u.m === m && u.nome === c.nome && c.t - u.ate <= (COLADO_CADA + 0.5) / QUADROS) { u.ate = c.t; u.pior = Math.max(u.pior, c.parte); }
      else trechos.push({ m, de: c.t, ate: c.t, pior: c.parte, nome: c.nome });
    }
    trechos.sort((a, b) => b.pior - a.pior).slice(0, porTipo()).forEach(d =>
      avisos.push(`${d.ate - d.de > 0.6 ? `de ${fmt(d.de)} a ${fmt(d.ate)} s` : `perto de ${fmt(d.de)} s`} (plano ${d.m.i}) a câmera fica colada em ${d.nome} (ou passa por dentro dela): ela toma ${Math.round(d.pior * 100)} % do quadro e quem assiste vê só uma mancha. Mude o caminho da câmera para ela não chegar a menos de meio metro dessa coisa (no \`segue\`, outro \`lado\` ou \`atras\`), ou corte antes.`));
  } catch (e) { /* idem */ }
  try {
    // os saltos de um quadro: os de cada tipo juntos num quadro só (a mão que pula leva o cotovelo junto), o maior primeiro
    const CONSERTO = {
      camera: 'quem assiste vê um corte que não é corte. Se ela segue alguém por um caminho com cantos, ande pelo `D.anima.caminho` e use o `rumo` dele no `segue` (ele vira aos poucos); se a câmera troca de movimento (a grua que vira `segue`), o fim de um é o começo do outro; senão, faça o caminho da câmera sem quebra',
      giro: 'quem assiste vê um corte que não é corte. Se ela segue alguém por um caminho com cantos, ande pelo `D.anima.caminho` e use o `rumo` dele no `segue` (ele vira aos poucos); se a câmera troca de movimento (a grua que vira `segue`), o último ponto e o último alvo de um são os primeiros do outro; senão, faça o olhar da câmera sem quebra',
      olhar: 'quem assiste vê o quadro pular, como um corte que não é corte. O alvo para onde ela olha trocou de um ponto para outro num quadro (`cam.lookAt` num ponto e, no quadro seguinte, em outro), ou ela começou a virar de repente: passe de um alvo ao outro aos poucos (`D.anima.passa(t, em, [x, y, z] de antes, [x, y, z] de depois)`, 0,3 s) e comece a virada devagar (`suave`)',
      corpo: 'parece um erro. Leve a pessoa andando até lá, ou troque de lugar num corte (gente da rua que passa perto de alguém: mude o caminho dela, nunca a pessoa de lugar)',
      rumo: "parece um erro. Vire aos poucos (`rumo: D.anima.passa(t, em, de, para)`, ou `olhaPara: D.anima.passa(t, em, de, para)`), ou, se ela sai andando, ande pelo `D.anima.caminho` com `{ rumo }` de onde ela olhava; quem chega andando e para vira do rumo do caminho para o novo aos poucos",
      cabeca: "parece um erro. Troque o olhar aos poucos (`olhaCabeca: D.anima.passa(t, em, 'camera', [x, z])`: o alvo de antes e o de depois, a cabeça vira em 0,3 s), ou troque num corte",
      mao: "parece um erro. Passe de um gesto ao outro com `D.anima.passa(t, em, 'gesto de antes', 'gesto de depois')` no `bracos` (a mão vai em 0,3 s), e um objeto que entra na mão chega com o braço indo buscar",
      aparece: 'aparece do nada no quadro. Faça entrar (`escala: D.anima.cresce(t, em)`; o chapéu de quem aparece: `chapeu: D.anima.cresce(t, em)`), traga pela mão ou pela porta, ou troque num corte',
      some: 'some do nada do quadro. Faça sair (`escala: D.anima.some(t, em)`), leve embora, ou troque num corte',
    };
    const O_QUE = { camera: q => `${q.nome} salta ${fmt(q.quanto)} m`, giro: q => `${q.nome} gira ${Math.round(q.quanto)}°`, olhar: q => `o olhar d${q.nome} pula (muda de ritmo ${fmt(q.quanto)}°)`, corpo: q => `alguém do elenco (${q.nome}) pula ${fmt(q.quanto)} m`, rumo: q => `o corpo de alguém do elenco (${q.nome}) vira ${Math.round(q.quanto)}°`, cabeca: q => `a cabeça de alguém do elenco (${q.nome}) vira ${Math.round(q.quanto)}°`, mao: q => `o braço de alguém do elenco (${q.nome}) pula de lugar (a mão anda ${Math.round(q.quanto * 100)} % da altura dele)`, aparece: q => `"${q.nome}" (${Math.round(q.quanto * 100)} % da altura do vídeo)`, some: q => `"${q.nome}" (${Math.round(q.quanto * 100)} % da altura do vídeo)` };
    const todos = [];
    for (const m of medidos) for (const q of (m.quadros && m.quadros.saltos) || []) {
      const u = todos.find(x => x.m === m && x.tipo === q.tipo && x.nome === q.nome && Math.abs(x.t - q.t) < 0.05);
      if (!u) todos.push({ ...q, m });
    }
    const vistos = new Set();
    todos.sort((a, b) => (b.tipo === 'aparece' || b.tipo === 'some' ? 1 : 0) - (a.tipo === 'aparece' || a.tipo === 'some' ? 1 : 0) || b.quanto - a.quanto);
    for (const q of todos) {
      const chave = q.tipo === 'camera' || q.tipo === 'giro' || q.tipo === 'olhar' ? 'camera' : q.tipo;
      const n = [...vistos].filter(k => k.startsWith(chave + '|')).length;
      if (n >= porTipo() || vistos.has(`${chave}|${q.m.i}|${fmt(q.t)}`)) continue;
      vistos.add(`${chave}|${q.m.i}|${fmt(q.t)}`);
      avisos.push(`aos ${fmt(q.t)} s (plano ${q.m.i}) ${O_QUE[q.tipo](q)} de um quadro para o outro: ${CONSERTO[q.tipo]}.`);
    }
  } catch (e) { /* idem */ }
  try {
    // a piada sem gente: o maior que age, no melhor momento do plano, pequeno demais
    for (const m of medidos) {
      const comPiada = m.pontos.filter(a => a.gente === 0 && a.piada);
      if (!comPiada.length) continue;
      const melhor = comPiada.reduce((a, b) => (b.piada.altura > a.piada.altura ? b : a));
      if (melhor.piada.altura >= PIADA) continue;
      const nomes = [...new Set(comPiada.flatMap(a => a.piada.nomes))].slice(0, 4);
      avisos.push(`o plano ${m.i} (${trecho(m)}) não tem ninguém e o que age nele (${nomes.length ? nomes.map(n => `"${n}"`).join(', ') : 'as coisas do lugar'}) ocupa no máximo ${Math.round(melhor.piada.altura * 100)} % da altura do vídeo: no celular ninguém vê a piada. Dê a cada uma um plano dela, com a câmera perto (a coisa com 1/3 da altura do quadro ou mais), em vez de um plano aberto com todas pequenas.`);
    }
  } catch (e) { /* idem */ }
  try {
    const cortes = [];
    for (const m of medidos) {
      const abertos = new Map(), fecha = (texto, r) => { if (r.ate - r.de >= CORTE_S - 1e-6) cortes.push({ m, texto, ...r }); };
      m.pontos.forEach((a, i) => {
        const ate = i + 1 < m.pontos.length ? m.pontos[i + 1].t : a.fim, aqui = new Set();
        for (const c of (a.visto && a.visto.cortados) || []) {
          aqui.add(c.texto);
          const r = abertos.get(c.texto);
          if (r) { r.ate = ate; r.fora = Math.max(r.fora, c.fora); } else abertos.set(c.texto, { de: a.t, ate, fora: c.fora });
        }
        for (const [texto, r] of abertos) if (!aqui.has(texto)) { fecha(texto, r); abertos.delete(texto); }
      });
      for (const [texto, r] of abertos) fecha(texto, r);
    }
    cortes.sort((a, b) => b.fora - a.fora).slice(0, porTipo()).forEach(c =>
      avisos.push(`de ${fmt(c.de)} a ${fmt(c.ate)} s (plano ${c.m.i}) o texto "${c.texto.slice(0, 40)}" sai cortado na borda do quadro (${Math.round(c.fora * 100)} % dele fora): quem assiste lê só um pedaço. Enquadre o texto inteiro ou deixe ele fora do quadro.`));
  } catch (e) { /* idem */ }
  return avisos;
}

/** A conta de uma obra `{ duracao, planos }` (a de `montar`): { linhas, avisos } em português, ou null. */
export function conferirPlanos(obra) {
  if (!obra || !Array.isArray(obra.planos) || !obra.planos.length) return null;
  const planos = obra.planos.filter(p => p && p.ate > p.de && typeof p.atualizar === 'function' && p.camera);
  if (!planos.length) return null;
  const quebrou = quebras(planos);
  const medidos = planos.map((p, i) => {
    const pontos = amostrar(p, p.camera);
    let quadros = null;
    try { quadros = quadroAQuadro(p); } catch (e) { quadros = null; }
    return { i: i + 1, de: p.de, ate: p.ate, dur: p.ate - p.de, anda: andou(pontos), cena: p.cena, pontos, quadros };
  });
  if (!medidos.some(m => m.cena && m.cena.userData && m.cena.userData.desenho)) return null;

  const dur = obra.duracao || planos[planos.length - 1].ate;
  const longos = medidos.filter(m => m.dur >= LONGO[0] && m.dur <= LONGO[1] && m.anda);
  const pedidos = longosPedidos(dur);
  const curto = medidos.reduce((a, b) => (b.dur < a.dur ? b : a));
  const parados = medidos.filter(m => !m.anda);
  const parado = parados.reduce((s, m) => s + m.dur, 0) / dur;
  const lugares = new Set(medidos.map(m => m.cena).filter(Boolean)).size;
  const porPlano = dur / medidos.length;

  const linhas = [
    `a conta da cena (referencias/historia.md): ${medidos.length} plano${medidos.length > 1 ? 's' : ''} em ${fmt(dur)} s (1 a cada ${fmt(porPlano)} s), ${lugares} lugar${lugares > 1 ? 'es' : ''}, ` +
      `${longos.length} plano${longos.length === 1 ? '' : 's'} longo${longos.length === 1 ? '' : 's'} (5 a 8 s com a câmera andando) de ${pedidos} pedido${pedidos > 1 ? 's' : ''}, ` +
      `o mais curto ${fmt(curto.dur)} s, a câmera parada ${Math.round(parado * 100)} % do tempo`,
  ];
  const avisos = [...quebrou];
  if (longos.length < pedidos) {
    const quase = medidos.filter(m => m.dur >= 3.5 && m.dur < LONGO[0]).map(m => `${m.i} (${trecho(m)})`);
    avisos.push(`${longos.length} plano${longos.length === 1 ? '' : 's'} longo${longos.length === 1 ? '' : 's'} de ${pedidos}: um vídeo de ${fmt(dur)} s pede ${pedidos} plano${pedidos > 1 ? 's' : ''} de 5 a 8 s com a câmera andando (o aéreo que desce até a pessoa e segue com ela, a volta em quem fala, a câmera atravessando o lugar)` +
      (quase.length ? `; os mais perto disso: ${quase.join(', ')}` : '') + '. Junte dois planos curtos do mesmo lugar num só com a câmera andando.');
  }
  for (const m of medidos.filter(m => m.dur >= LONGO[0] && m.dur <= LONGO[1] && !m.anda))
    avisos.push(`o plano ${m.i} (${trecho(m)}) tem ${fmt(m.dur)} s e a câmera parada: um plano longo anda o tempo todo.`);
  for (const m of medidos.filter(m => m.dur > LONGO[1]))
    avisos.push(`o plano ${m.i} (${trecho(m)}) tem ${fmt(m.dur)} s: passa de 8 s; corte em dois ou mude o que a câmera mostra no meio.`);
  if (curto.dur < 1) avisos.push(`o plano ${curto.i} (${trecho(curto)}) tem ${fmt(curto.dur)} s: nenhum plano com menos de 1 s.`);
  if (parado > 0.15)
    avisos.push(`a câmera fica parada ${Math.round(parado * 100)} % do tempo (no máximo 15 %): ${parados.map(m => `${m.i} (${trecho(m)})`).join(', ')}. Ponha a câmera andando (um empurrão lento, uma volta, a câmera seguindo quem anda).`);
  for (const [a, b] of trechosVazios(medidos)) {
    const quais = medidos.filter(m => m.ate > a && m.de < b).map(m => m.i);
    avisos.push(`de ${fmt(a)} a ${fmt(b)} s ninguém em cena e nada se mexendo no quadro (plano${quais.length > 1 ? 's' : ''} ${quais.join(', ')}): o lugar vazio parado. Ponha alguém ou uma coisa agindo dentro do quadro (uma placa caindo, o líquido enchendo: \`D.anima\`), ou encurte esse trecho para menos de ${fmt(VAZIO_S)} s.`);
  }
  avisos.push(...oQueSeVe(medidos));
  if (typeof globalThis !== 'undefined' && globalThis.CONFERIR_DEPURA)
    for (const m of medidos) for (const a of m.pontos) if (a.visto) {
      const v = a.visto, M = v.maior;
      linhas.push(`depura p${m.i} ${fmt(a.t)} s: ` + (M ? `maior ${Math.round(M.h * 100)}% rosto ${Math.round(M.graus)}° cima ${Math.round(M.cima)}°${M.rostoNoQuadro ? '' : ' (fora)'} comRosto ${Math.round(v.comRosto * 100)}%` : 'ninguém') + (v.cabeca ? ` · pedaço na borda ${Math.round(v.cabeca.h * 100)}%` : '') +
        (v.tapa ? ` · tapa ${Math.round(v.tapa.area * 100)}% ${v.tapa.nome}` : '') + v.cortados.map(c => ` · cortado "${c.texto}" ${Math.round(c.fora * 100)}%`).join(''));
    }
  // um vídeo curto feito só dos longos pedidos (um plano longo de 6 s) é o que a regra pede: não é "poucos planos"
  const soLongosPedidos = longos.length === medidos.length && medidos.length <= pedidos;
  if (porPlano > 4.5 && !soLongosPedidos) avisos.push(`poucos planos: 1 a cada ${fmt(porPlano)} s (o gênero troca a cada ~3 s).`);
  if (dur >= 30 && lugares < 3) avisos.push(`${lugares} lugar${lugares > 1 ? 'es' : ''} em ${fmt(dur)} s: uma história contada passa por 4 a 12 lugares, um por ideia da fala.`);
  return { linhas, avisos };
}
