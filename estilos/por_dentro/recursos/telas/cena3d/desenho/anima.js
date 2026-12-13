/*
 * O jeito de desenho animado de entrar, sair, pular e voar (nosso): cada função dá um número (ou uma posição) para o
 * segundo `t`, para pôr no campo de quem aparece no `elenco.quadro`. Tudo depende só de `t`.
 *   escala: D.anima.cresce(t, 3.2) * D.anima.some(t, 6)       entra com um "pop" em 3,2 s e some em 6 s
 *   ...D.anima.quica(t, 4)                                     { pulo, estica }: três pulos que vão baixando
 *   treme: D.anima.treme(t, 5, 6.5)                            treme entre 5 e 6,5 s
 *   const [x, y, z] = D.anima.voa(t, 2, 1.2, [0, 0, 0], [3, 0, -2])   voa num arco de um ponto a outro
 *   escala: D.anima.pisca(t, 7) ? 1 : 0                        some e volta três vezes (um aviso, um susto)
 * As coisas que agem sozinhas (um objeto a cada ~3 s fazendo algo, não só na mão de alguém):
 *   const c = D.anima.cai(t, 9, { altura: 0.9 }); placa.position.y = 0.92 + c.y; placa.rotation.z = c.giro   cai e quica
 *   frasco.scale.y = 0.2 + 0.8 * D.anima.enche(t, 12, 1.5)     enche (o líquido, a mancha que cresce, a barra)
 *   pilha.rotation.z = D.anima.balanca(t, 5, 7)                 balança e para (a pilha torta, a placa da loja)
 *   roda.rotation.y = D.anima.gira(t, 3, 1, 2)                  gira duas voltas em 1 s (o ponteiro, a moeda, a tampa)
 * Trocar sem pular (de um quadro para o outro nada muda de lugar de uma vez: quem assiste vê um erro):
 *   bracos: { dir: D.anima.passa(t, 11, 'mostra', [0.9, 1.15, -0.95]) }   o braço vai de um gesto ao outro em 0,3 s
 *   rumo: D.anima.passa(t, 12.7, 0, 90)                         o corpo (ou um número qualquer) vira aos poucos
 *   const p = D.anima.caminho([[0, -2], [1.6, -2], [1.6, 1]], (t - 12.7) * 1.3, { rumo: 0 })
 *     { x: p.x, z: p.z, modo: 'andando', direcao: p.direcao, andou: p.andou }   anda pelos pontos virando nas curvas;
 *     a câmera que segue usa o mesmo `p.rumo` (ela vira junto, sem saltar)
 */
const entre = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const suave = k => k * k * (3 - 2 * k);

/** 0 antes de `em`; depois passa um pouco do tamanho (o "pop") e assenta em 1, em `dur` segundos. */
export function cresce(t, em, dur = 0.35) {
  const k = entre((t - em) / dur);
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const c = 2.2, u = k - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

/** 1 antes de `em`; depois incha um pouco e some até 0, em `dur` segundos. */
export function some(t, em, dur = 0.3) {
  const k = entre((t - em) / dur);
  if (k <= 0) return 1;
  if (k >= 1) return 0;
  return (1 - k) * (1 + 0.6 * Math.sin(Math.PI * k));
}

/** Pulos que vão baixando a partir de `em`: { pulo, estica } (o pulo em metros; achata no chão, estica no ar). */
export function quica(t, em, { altura = 0.5, vezes = 3, periodo = 0.42 } = {}) {
  const u = (t - em) / periodo;
  if (u < 0 || u >= vezes) return { pulo: 0, estica: 0 };
  const n = Math.floor(u), f = u - n, h = altura * Math.pow(0.5, n), m = Math.pow(0.6, n);
  // achata no pouso (perto de f = 0 e f = 1), estica subindo e descendo, redondo no alto (f = 0,5); tudo contínuo: o
  // estica antigo trocava de -0,2 para +0,11 num quadro só, a cada pouso (a prova paga de 2026-12-10, à noite: o mofo
  // "pulava" de forma aos 28,75 e 29,5 s). O primeiro pouso não existe (em `em` ele sai do chão): começa em 0.
  const borda = Math.min(f, 1 - f), pouso = Math.exp(-Math.pow(borda / 0.07, 2)), voo = Math.sin(Math.PI * Math.min(1, borda / 0.5));
  const entra = n === 0 ? entre(f / 0.08) : 1, sai = n === vezes - 1 ? entre((1 - f) / 0.08) : 1;
  // o pouso do fim deste pulo é o do começo do próximo: a mesma força (a do próximo, mais baixo)
  const mPouso = f < 0.5 ? m : m * 0.6;
  return { pulo: h * 4 * f * (1 - f), estica: -0.2 * mPouso * pouso * (f < 0.5 ? entra : sai) + 0.14 * m * voo * (1 - pouso) * Math.min(entra, sai) };
}

/** A força do tremor entre `de` e `ate` (sobe e desce em 0,1 s), para o campo `treme`. */
export function treme(t, de, ate, forca = 1) {
  if (t < de || t > ate) return 0;
  return forca * entre(Math.min(t - de, ate - t) / 0.1);
}

/** Visível ou não: some e volta `vezes` vezes em `dur` segundos a partir de `em` (fora disso, visível). */
export function pisca(t, em, vezes = 3, dur = 0.6) {
  if (t < em || t >= em + dur) return true;
  return Math.floor((t - em) / (dur / (2 * vezes))) % 2 === 1;
}

/** Uma posição [x, y, z] num arco de `de` a `para` entre `em` e `em + dur` (sai e chega devagar); `arco` em metros. */
export function voa(t, em, dur, de, para, arco = 1) {
  const k = suave(entre((t - em) / dur)), a = arco * 4 * k * (1 - k);
  return [de[0] + (para[0] - de[0]) * k, de[1] + (para[1] - de[1]) * k + a, de[2] + (para[2] - de[2]) * k];
}

/** Cai de `altura` (metros) a partir de `em` e quica `quiques` vezes: { y } (a altura acima do chão dela, para somar à
 *  posição) e { giro } (o quanto tomba no ar, radianos; pare em `giroFinal`). Antes de `em`: y = altura. */
export function cai(t, em, { altura = 1, quiques = 2, giroFinal = 0, voltas = 0.5 } = {}) {
  const g = 9.8, tq = Math.sqrt((2 * altura) / g), d = t - em;
  if (d <= 0) return { y: altura, giro: 0 };
  if (d < tq) return { y: altura - 0.5 * g * d * d, giro: (d / tq) * voltas * Math.PI * 2 + giroFinal * (d / tq) };
  let r = d - tq, v = g * tq * 0.4;
  for (let i = 0; i < quiques; i++) { const dur = (2 * v) / g; if (r < dur) return { y: v * r - 0.5 * g * r * r, giro: voltas * Math.PI * 2 + giroFinal }; r -= dur; v *= 0.4; }
  return { y: 0, giro: voltas * Math.PI * 2 + giroFinal };
}

/** De 0 a 1 entre `em` e `em + dur`, saindo e chegando devagar: o líquido subindo, a mancha crescendo, a barra enchendo. */
export function enche(t, em, dur = 1) { return suave(entre((t - em) / dur)); }

/** Um balanço que começa e para sozinho entre `de` e `ate` (radianos, para `rotation.z` ou `.x`): a pilha torta, a placa. */
export function balanca(t, de, ate, forca = 0.12, vezes = 3) {
  if (t <= de || t >= ate) return 0;
  const k = (t - de) / (ate - de);
  return forca * Math.sin(k * vezes * Math.PI * 2) * Math.sin(k * Math.PI);
}

/** O ângulo (radianos) de `voltas` voltas entre `em` e `em + dur`, saindo e chegando devagar. */
export function gira(t, em, dur = 1, voltas = 1) { return suave(entre((t - em) / dur)) * voltas * Math.PI * 2; }

/** Trocar sem pular: `de` antes de `em`, `para` depois de `em + dur`, e no meio o caminho saindo e chegando devagar.
 *  Dois números (o `rumo`, uma altura, uma escala) ou duas listas de números do mesmo tamanho ([x, y, z]): o valor do
 *  meio. Dois ângulos em graus atravessam pelo lado mais curto quando `op.graus` (o `rumo`: de 350 a 10 passa por 0).
 *  Outros (dois gestos do braço, um gesto e um ponto): { de, para, k }, que o `bracos` de quem aparece entende (a mão
 *  sai de um e chega no outro). */
export function passa(t, em, de, para, dur = 0.3, op = {}) {
  const k = suave(entre((t - em) / dur));
  if (k <= 0) return de;
  if (k >= 1) return para;
  if (typeof de === 'number' && typeof para === 'number') {
    let d = para - de;
    if (op.graus) d = ((d % 360) + 540) % 360 - 180;
    return de + d * k;
  }
  if (Array.isArray(de) && Array.isArray(para) && de.length === para.length && de.every(n => typeof n === 'number') && para.every(n => typeof n === 'number'))
    return de.map((a, i) => a + (para[i] - a) * k);
  return { de, para, k };
}

/** Andar por um caminho de pontos [[x, z], …] sem virar de uma vez nas curvas: onde a pessoa está depois de `metros`
 *  andados (presa no começo e no fim), `direcao` [dx, dz] e `rumo` (graus, o mesmo do `rumo` de quem aparece e do
 *  `segue` da câmera) que viram aos poucos numa curva de `op.curva` metros (1,2), e `andou` (para o passo). `op.rumo`
 *  (graus): para onde a pessoa olhava parada; ela vira dele para o caminho nos primeiros `op.vira` metros (0,5), em vez
 *  de girar num quadro. Por quê (a prova paga de 2026-12-10, à noite): o caminho feito à mão na cena trocava a direção
 *  num quadro em cada canto, e o corpo e a câmera que seguia viravam de uma vez (13,9 e 19,1 s). */
export function caminho(pontos, metros, op = {}) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < pontos.length - 1; i++) {
    const [ax, az] = pontos[i], [bx, bz] = pontos[i + 1], s = Math.hypot(bx - ax, bz - az);
    if (s > 1e-9) { seg.push({ ax, az, dx: (bx - ax) / s, dz: (bz - az) / s, de: total, s }); total += s; }
  }
  if (!seg.length) { const [x, z] = pontos[0] || [0, 0], r = op.rumo || 0; return { x, z, direcao: [Math.sin((r * Math.PI) / 180), Math.cos((r * Math.PI) / 180)], rumo: r, andou: 0 }; }
  const d = entre(metros, 0, total);
  const em = m => { for (const g of seg) if (m <= g.de + g.s || g === seg[seg.length - 1]) { const u = entre(m - g.de, 0, g.s); return [g.ax + g.dx * u, g.az + g.dz * u]; } };
  const [x, z] = em(d);
  // a direção: a da corda entre um pouco antes e um pouco depois (a curva), virando junto com o caminho
  const c = (op.curva == null ? 1.2 : op.curva) / 2, a = em(Math.max(0, d - c)), b = em(Math.min(total, d + c));
  let dx = b[0] - a[0], dz = b[1] - a[1];
  const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
  let rumo = (Math.atan2(dx, dz) * 180) / Math.PI;
  if (op.rumo != null) rumo = passa(d, 0, op.rumo, rumo, op.vira == null ? 0.5 : op.vira, { graus: true });
  const r = (rumo * Math.PI) / 180;
  return { x, z, direcao: [Math.sin(r), Math.cos(r)], rumo, andou: d };
}

export const anima = { cresce, some, quica, treme, pisca, voa, cai, enche, balanca, gira, passa, caminho };
