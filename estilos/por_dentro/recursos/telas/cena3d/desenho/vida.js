/*
 * A vida que se vê (tikeditor, 2026-12-10): o quanto cada boneco 3D (corpo.js) se mexe sozinho, sem a cena pedir.
 * Por quê: olhando o vídeo a 12 quadros por segundo, os bonecos ficavam congelados dentro do plano (a respiração de
 * 1 % e o balanço de 0,8° não aparecem em 0,7 s, e quem não fala ficava com os braços parados). Agora, sem pedir nada:
 * - o corpo respira, balança, sobe e desce de leve e troca o peso de uma perna para a outra;
 * - a cabeça olha em volta, acena e inclina; os olhos mudam de lugar de vez em quando;
 * - cada braço livre (sem gesto nem objeto pedido) troca de gesto com calma: parado, a cada 1,3 a 2,2 s; falando, a
 *   cada ~1 s, com a mão marcando o ritmo;
 * - o braço que a cena pôs fica no gesto, com uma ênfase pequena (o dedo que aponta vai e volta, a mão que segura sobe
 *   e desce de leve).
 * De longe (um plano aberto), o mesmo gesto fica maior: o que se mexe 1 cm de perto some de longe.
 * A fala entra e sai em 0,25 s (`pesoDaFala`; nos braços, 0,45 s) e nenhum ritmo muda de velocidade: nada pula na
 * borda de uma fala.
 * Quem olha para uma coisa (`virado`, `olhaCabeca`, um objeto na mão) mexe menos a cabeça e não mexe os olhos.
 * `gestos: false` desliga tudo isso (fica a respiração de antes); `vida: false`, até a respiração.
 * Tudo é função do segundo: o mesmo `t` dá o mesmo quadro, em qualquer ordem. Sem three.js (os testes o leem no node).
 */
const TAU = 2 * Math.PI;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rad = d => (d * Math.PI) / 180;
const hh = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const suave = u => u * u * (3 - 2 * u);

/** Os gestos que um braço livre faz sozinho (repetir um nome = mais vezes aquele). */
export const GESTOS_VIVOS = {
  parado: ['solto', 'solto', 'cintura', 'solto', 'peito', 'mostra'],
  falando: ['solto', 'mostra', 'frente', 'peito', 'mostra', 'solto'],
  sentado: ['solto', 'solto', 'peito', 'mostra'],
  sentadoFalando: ['solto', 'mostra', 'peito', 'mostra', 'frente'],
};
const OLHARES = [0, -0.25, 0.25, 0, 0.375, -0.375];
/** A ênfase de um braço que a cena pôs num gesto: para onde a mão vai e volta (metros; fora, cima, frente). */
const ENFASE = {
  aponta: [0, 0.02, 0.05], frente: [0, 0.03, 0.04], empurra: [0, 0.01, 0.05], alto: [0.02, 0.05, 0],
  comemora: [0.03, 0.06, 0], mostra: [0.04, 0.03, 0.02], segura: [0, 0.025, 0.015], cintura: [0.015, 0.01, 0],
  peito: [0, 0.015, 0.01], cruzado: [0, 0.012, 0], queixo: [0, 0.01, 0.01], cabeca: [0.01, 0.02, 0], boca: [0, 0.01, 0.01],
};

/** Quanto da fala vale no segundo `t` (0 a 1): sobe e desce em `rampa` segundos, no meio da borda de cada trecho. */
export function pesoDaFala(t, falando, rampa = 0.25) {
  if (!falando) return 0;
  if (falando === true) return 1;
  if (!Array.isArray(falando)) return 0;
  let p = 0;
  for (const [a, b] of falando) p = Math.max(p, clamp(Math.min(t - a, b - t) / rampa + 0.5, 0, 1));
  return suave(p);
}

/** A agenda de um braço: [o gesto de antes, o de agora, quanto da troca já foi (0 a 1)], uma troca a cada `dur` s. */
function agenda(t, lista, dur, troca, semente) {
  const off = hh(semente, 3) * dur, n = Math.floor((t + off) / dur), ini = n * dur - off;
  const bruto = k => Math.floor(hh(k * 7.31 + semente, 11) * lista.length);
  const idx = k => { const a = bruto(k); return a === bruto(k - 1) ? (a + 1) % lista.length : a; };
  return [lista[idx(n - 1)], lista[idx(n)], suave(clamp((t - ini) / troca, 0, 1))];
}

/** Os gestos de um braço livre neste segundo: `[[nome, peso], …]`, os pesos somando 1 (a mão vai para a média). */
export function bracoLivre(t, lado, { i, semente, sentado = false, fala = 0 }) {
  const s = i * 13 + semente + (lado === 'esq' ? 0 : 50);
  const lp = sentado ? GESTOS_VIVOS.sentado : GESTOS_VIVOS.parado, lf = sentado ? GESTOS_VIVOS.sentadoFalando : GESTOS_VIVOS.falando;
  const out = [];
  if (fala < 1) {
    const [a, b, u] = agenda(t, lp, 1.3 + 0.9 * hh(i, lado === 'esq' ? 33 : 34), 0.45, s);
    out.push([a, (1 - fala) * (1 - u)], [b, (1 - fala) * u]);
  }
  if (fala > 0) {
    const [a, b, u] = agenda(t, lf, 0.8 + 0.35 * hh(i, lado === 'esq' ? 31 : 32), 0.4, s + 7);
    out.push([a, fala * (1 - u)], [b, fala * u]);
  }
  return out.filter(([, p]) => p > 0);
}

/**
 * O que a vida soma ao corpo neste segundo. `it` = o item do `elenco.quadro`; `i`, `semente` = o personagem; `modo`;
 * `d` = a distância da câmera em metros de boneco (de longe, mais). Ângulos em radianos, distâncias em metros.
 * `olhar` = para onde vão os olhos (null: os do item).
 */
export function vidaDoCorpo(t, it, { i, semente, modo = 'parado', d = 3 }) {
  const ritmo = i * 1.7 + semente, vida = it.vida !== false;
  const anda = modo === 'andando' || modo === 'correndo', sentado = modo === 'sentado';
  const vivo = vida && it.gestos !== false && modo !== 'deitado' && modo !== 'caindo';
  const fala = vivo ? pesoDaFala(t, it.falando) : 0, falaBraco = vivo ? pesoDaFala(t, it.falando, 0.45) : 0;
  const longe = clamp(d / 3, 1, 2.2), longeCab = clamp(d / 4, 1, 1.5);
  const v = { vivo, fala, falaBraco, longe, resp: 1, balanco: 0, inclina: 0, sobe: 0, lado: 0, yaw: 0, pitch: 0, roll: 0, olhar: null };
  if (!vida) return v;
  if (!vivo) {
    v.resp = 1 + 0.012 * Math.sin(t * TAU / 3.1 + ritmo);
    v.balanco = anda ? 0 : rad(0.8) * Math.sin(t * TAU / 4.3 + ritmo * 1.3);
    return v;
  }
  v.resp = 1 + 0.025 * Math.sin(t * TAU / 2.4 + ritmo);
  if (!anda) {
    v.balanco = rad(2.6) * longe * Math.sin(t * TAU / 2.6 + ritmo * 1.3);
    v.inclina = rad(2 + 0.6 * fala) * Math.sin(t * TAU / 1.9 + ritmo * 0.9);
    if (!sentado) {
      // o quique de desenho animado (falando, um pouco mais) e o peso que passa de uma perna para a outra
      v.sobe = (0.011 + 0.005 * fala) * longe * (0.5 + 0.5 * Math.sin(t * TAU / 1.1 + ritmo));
      v.lado = 0.022 * longe * Math.sin(t * TAU / 5.3 + ritmo * 0.6);
    }
  }
  // a cabeça: olha em volta (duas ondas), acena (falando, no ritmo da fala) e inclina; quem olha uma coisa, menos
  const atento = it.virado != null || !!it.olhaCabeca || !!it.segura || !!it.seguraEsq;
  const quieta = (atento ? 0.45 : 1) * (anda ? 0.5 : 1);
  v.yaw = quieta * rad(13 - 4 * fala) * longeCab * (0.6 * Math.sin(t * TAU / 3.1 + ritmo) + 0.4 * Math.sin(t * TAU / 1.9 + ritmo * 2.1));
  v.pitch = rad(3) * Math.sin(t * TAU * 0.8 + ritmo * 1.7) + fala * rad(3.5) * Math.sin(t * TAU * 1.7 + ritmo * 1.7);
  v.roll = quieta * rad(4) * Math.sin(t * TAU / 2.3 + ritmo * 0.7);
  // os olhos mudam de lugar a cada 2 a 3 s (os de quem olha uma coisa ficam nela)
  if (it.olhar == null && !atento) {
    const dur = 2 + hh(i, 21), n = Math.floor((t + hh(i, 22) * dur) / dur);
    v.olhar = OLHARES[Math.floor(hh(n * 3.7 + semente, 23) * OLHARES.length)];
  }
  return v;
}

/** O que a vida soma à mão neste segundo (metros de adulto: fora do corpo, cima, frente), já com o "de longe". */
export function maoViva(t, lado, nome, livre, v, { i, semente }) {
  if (!v.vivo) return [0, 0, 0];
  const ritmo = i * 1.7 + semente, s = lado === 'esq' ? 1 : -1;
  const out = [0, 0.022 * Math.sin(t * TAU / 2.4 + ritmo), (livre ? 0.035 : 0.015) * Math.sin(t * TAU / 2.1 + ritmo + s)];
  if (livre) out[1] += 0.03 * v.fala * Math.sin(t * TAU * 2.1 + ritmo + s);
  else {
    const e = typeof nome === 'string' ? ENFASE[nome] : null;
    if (e) { const k = (0.6 + 0.4 * v.fala) * Math.sin(t * TAU / 1.7 + ritmo + s * 0.8); for (let j = 0; j < 3; j++) out[j] += e[j] * k; }
  }
  return out.map(x => x * v.longe);
}
