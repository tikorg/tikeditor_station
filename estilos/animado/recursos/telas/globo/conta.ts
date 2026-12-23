/* A CONTA DO GLOBO: onde fica cada lugar na esfera, quais pontos são terra, por onde a câmera anda e quando cada viagem sai e
   pousa. Só depende do segundo pedido; nada é desenhado aqui. */

export type Vetor = [number, number, number];
export type Lugar = { nome: string; pais?: string; lat?: number; lon?: number; valor?: number };
/** O mundo de `telas/pais/mundo.json`: pelo código ISO, o nome e os anéis. */
export type Mundo = Record<string, [string, string[]]>;
type Ponto = [number, number];

const G = Math.PI / 180;
const prende = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const vetorDe = (lon: number, lat: number): Vetor => [Math.cos(lat * G) * Math.sin(lon * G), Math.sin(lat * G), Math.cos(lat * G) * Math.cos(lon * G)];
export const lonLatDe = ([a, b, c]: Vetor): Ponto => [Math.atan2(a, c) / G, Math.asin(prende(b, -1, 1)) / G];
const vezes = (u: Vetor, v: Vetor) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
/** A distância entre dois lugares na esfera, em graus. */
export const grausEntre = (u: Vetor, v: Vetor) => Math.acos(prende(vezes(u, v), -1, 1)) / G;

/* ---- os contornos ---- */
const abre = (s: string): Ponto[] => {
  const pontos: Ponto[] = [];
  let [i, x, y] = [0, 0, 0];
  const numero = () => {
    let [r, bits, b] = [0, 0, 32];
    while (b >= 32) { b = s.charCodeAt(i++) - 63; r |= (b & 31) << bits; bits += 5; }
    return r & 1 ? ~(r >> 1) : r >> 1;
  };
  while (i < s.length) { x += numero(); y += numero(); pontos.push([x / 50, y / 50]); }
  return pontos;
};
const abertos = new WeakMap<Mundo, Record<string, Ponto[][]>>();
const aneisDe = (mundo: Mundo) => {
  let a = abertos.get(mundo);
  if (!a) abertos.set(mundo, (a = Object.fromEntries(Object.entries(mundo).map(([iso, [, aneis]]) => [iso, aneis.map(abre)]))));
  return a;
};
/** Onde a linha de latitude `lat` corta os anéis, em ordem: entre a 1ª e a 2ª é dentro, entre a 2ª e a 3ª é fora… */
const cortes = (aneis: Ponto[][], lat: number): number[] => {
  const xs: number[] = [];
  for (const a of aneis) for (let i = 0; i < a.length; i++) {
    const [p, q] = [a[i]!, a[(i + 1) % a.length]!];
    if (p[1] > lat !== q[1] > lat) xs.push(p[0] + ((lat - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
  }
  return xs.sort((a, b) => a - b);
};
const dentro = (aneis: Ponto[][], lon: number, lat: number) => cortes(aneis, lat).filter(x => x < lon).length % 2 === 1;
/** O meio do pedaço maior do país. */
const meioDe = (aneis: Ponto[][]): Ponto => {
  let melhor = { area: -1, x: 0, y: 0 };
  for (const a of aneis) {
    let [s, x, y] = [0, 0, 0];
    for (let i = 0; i < a.length; i++) {
      const [p, q] = [a[i]!, a[(i + 1) % a.length]!];
      const c = p[0] * q[1] - q[0] * p[1];
      s += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c;
    }
    const area = Math.abs(s) * Math.cos((y / (3 * s || 1)) * G);
    if (area > melhor.area) melhor = { area, x: x / (3 * s || 1), y: y / (3 * s || 1) };
  }
  return [melhor.x, melhor.y];
};

const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
/** O código do país: já é um código, ou é o nome dele em português, inglês ou espanhol. */
export const codigoDe = (pais: string | undefined, mundo: Mundo, nomes: Record<string, string>): string | undefined => {
  if (!pais) return undefined;
  const c = pais.trim().toUpperCase();
  return mundo[c] ? c : nomes[plano(pais)];
};
/** Quanto a coordenada pode cair fora do contorno (a ilha e o porto que o mapa simplificou), em graus. */
const FOLGA = 1.2;
/** Onde o lugar fica. Uma coordenada fora do país dito (o sinal trocado, a latitude no lugar da longitude) não vale: o ponto vai
    para o meio do país. Sem coordenada e sem país, não há lugar. */
export const lugarDe = (l: Lugar, mundo: Mundo, nomes: Record<string, string>): { iso?: string; v: Vetor } | null => {
  const iso = codigoDe(l.pais, mundo, nomes);
  const tem = Number.isFinite(l.lat) && Number.isFinite(l.lon) && Math.abs(l.lat!) <= 90 && Math.abs(l.lon!) <= 180;
  if (!iso) return tem ? { v: vetorDe(l.lon!, l.lat!) } : null;
  const aneis = aneisDe(mundo)[iso]!;
  if (tem) {
    const v = vetorDe(l.lon!, l.lat!);
    if (dentro(aneis, l.lon!, l.lat!) || aneis.some(a => a.some(p => grausEntre(v, vetorDe(p[0], p[1])) < FOLGA))) return { iso, v };
  }
  return { iso, v: vetorDe(...meioDe(aneis)) };
};

/* ---- os pontos de terra ---- */
export type Malha = { n: number; xyz: Float32Array; pais: Uint16Array; codigos: string[] };
const malhas = new Map<number, Malha>();
/** Um ponto a cada `passo` graus onde há terra, e de que país ele é. */
export const malhaDe = (mundo: Mundo, passo: number): Malha => {
  const pronta = malhas.get(passo);
  if (pronta) return pronta;
  const todos = Object.entries(aneisDe(mundo)).map(([iso, aneis], i) => ({ iso, i, aneis: aneis.map(a => ({ a, y0: Math.min(...a.map(p => p[1])), y1: Math.max(...a.map(p => p[1])) })) }));
  const [xyz, pais]: [number[], number[]] = [[], []];
  for (let f = 0; f * passo < 180; f++) {
    const lat = -90 + (f + 0.5) * passo;
    const n = Math.max(1, Math.round((360 * Math.cos(lat * G)) / passo));
    const dono = new Map<number, number>();
    for (const { i, aneis } of todos) {
      const xs = cortes(aneis.filter(r => r.y0 <= lat && r.y1 >= lat).map(r => r.a), lat);
      for (let j = 0; j + 1 < xs.length; j += 2) for (let q = Math.ceil(((xs[j]! + 180) / 360) * n - 0.5); q <= ((xs[j + 1]! + 180) / 360) * n - 0.5; q++) dono.set(((q % n) + n) % n, i);
    }
    for (const [q, i] of dono) { xyz.push(...vetorDe(-180 + ((q + 0.5) / n) * 360, lat)); pais.push(i); }
  }
  const m = { n: pais.length, xyz: Float32Array.from(xyz), pais: Uint16Array.from(pais), codigos: todos.map(t => t.iso) };
  if (malhas.size > 3) malhas.clear();
  malhas.set(passo, m);
  return m;
};

/* ---- a câmera ---- */
/** O lugar que fica de frente, em graus, e o raio do globo em px. */
export type Camera = { lon: number; lat: number; raio: number };
/** O giro da câmera, pronto para muitos pontos. x para a direita, y para cima, z para quem olha; em raios do globo. */
export const olhar = ({ lon, lat }: { lon: number; lat: number }) => {
  const [cl, sl, cf, sf] = [Math.cos(lon * G), Math.sin(lon * G), Math.cos(lat * G), Math.sin(lat * G)];
  return (a: number, b: number, c: number): Vetor => {
    const d = a * sl + c * cl;
    return [a * cl - c * sl, cf * b - sf * d, sf * b + cf * d];
  };
};
/** Acima disto os lugares não cabem de um lado só do globo. */
const LADO = 66;
/** O centro que deixa o mais longe o mais perto possível. */
const centroDe = (vs: Vetor[]): { c: Vetor; longe: number } => {
  const une = (v: Vetor): Vetor => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  let c = une(vs.reduce<Vetor>((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [1e-6, 1e-6, 1e-6]));
  for (let i = 0; i < 200; i++) {
    const d = vs.reduce((a, b) => (vezes(b, c) < vezes(a, c) ? b : a));
    const p = 1 / (i + 2);
    c = une([c[0] + (d[0] - c[0]) * p, c[1] + (d[1] - c[1]) * p, c[2] + (d[2] - c[2]) * p]);
  }
  return { c, longe: Math.max(...vs.map(v => grausEntre(v, c))) };
};
/** A câmera em que todos os lugares cabem na caixa (meia largura, meia altura). `cheio`: o raio do globo inteiro. */
export const enquadra = (vs: Vetor[], mw: number, mh: number, cheio: number, maximo: number): Camera & { cabe: boolean } => {
  const { c, longe } = centroDe(vs);
  const [lon, la] = lonLatDe(c);
  const lat = prende(la, -48, 48);
  const ve = olhar({ lon, lat });
  if (longe > LADO) return { lon, lat, raio: cheio, cabe: false };
  let raio = maximo;
  for (const v of vs) { const [x, y] = ve(...v); raio = Math.min(raio, mw / Math.max(1e-3, Math.abs(x)), mh / Math.max(1e-3, Math.abs(y))); }
  return { lon, lat, raio: Math.max(raio, cheio * 0.9), cabe: true };
};

export type Parada = Camera & { s: number };
const curto = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
/** A câmera no segundo `t`: o caminho reto entre as paradas, alisado, para ela nunca parar e arrancar de novo. */
export const cameraEm = (t: number, paradas: Parada[], janela = 1.5): Camera => {
  // a longitude vai sempre pelo lado mais curto
  const ps = paradas.reduce<Parada[]>((a, p) => { const u = a.at(-1); a.push(u ? { ...p, lon: u.lon + curto(p.lon - u.lon) } : p); return a; }, []);
  const reto = (s: number): Vetor => {
    let i = 0;
    while (i + 1 < ps.length && ps[i + 1]!.s <= s) i++;
    const [a, b] = [ps[i]!, ps[i + 1] ?? ps[i]!];
    const f = b.s > a.s ? prende((s - a.s) / (b.s - a.s), 0, 1) : 0;
    return [a.lon + (b.lon - a.lon) * f, a.lat + (b.lat - a.lat) * f, Math.log(a.raio) + (Math.log(b.raio) - Math.log(a.raio)) * f];
  };
  const soma: Vetor = [0, 0, 0];
  let peso = 0;
  for (let i = -15; i <= 15; i++) {
    const w = 1 + Math.cos((i / 16) * Math.PI);
    const p = reto(t + (i / 15) * (janela / 2));
    for (let j = 0; j < 3; j++) soma[j]! += p[j]! * w;
    peso += w;
  }
  return { lon: soma[0] / peso, lat: soma[1] / peso, raio: Math.exp(soma[2] / peso) };
};

/* ---- as viagens ---- */
/** Quanto dura um voo: menos quando são muitos. */
export const vooDe = (n: number, saiEm: number, chegaEm: number) => prende((chegaEm - saiEm) * (n > 1 ? 0.3 : 1), 0.4, 1.2);
/** Quando cada um sai e pousa: o primeiro sai em `saiEm`, o último pousa em `chegaEm`. */
export const viagensDe = (n: number, saiEm: number, chegaEm: number): { sai: number; pousa: number }[] => {
  const voo = vooDe(n, saiEm, chegaEm);
  const vao = n > 1 ? Math.max(0, chegaEm - saiEm - voo) / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => ({ sai: saiEm + vao * i, pousa: saiEm + vao * i + voo }));
};
/** O caminho pelo ar: `partes`+1 pontos de `de` a `para`, mais alto quanto mais longe. */
export const arcoDe = (de: Vetor, para: Vetor, partes = 56): Vetor[] => {
  const ang = Math.max(1e-4, grausEntre(de, para) * G);
  const alto = 0.05 + 0.24 * (ang / Math.PI);
  return Array.from({ length: partes + 1 }, (_, i) => {
    const f = i / partes;
    const [p, q] = ang > 3.1 ? [1 - f, f] : [Math.sin((1 - f) * ang) / Math.sin(ang), Math.sin(f * ang) / Math.sin(ang)];
    const h = 1 + alto * Math.min(1, ang * 2.2) * 4 * f * (1 - f);
    return [(de[0] * p + para[0] * q) * h, (de[1] * p + para[1] * q) * h, (de[2] * p + para[2] * q) * h];
  });
};
/** Um ponto no ar some atrás do globo. */
export const aVista = ([x, y, z]: Vetor) => z > 0 || x * x + y * y > 1;

/** O número no alto: a soma do que já pousou; sem valores, quantos lugares. O último para na soma exata. */
export const somaEm = (t: number, valores: (number | undefined)[], pousos: number[]): number => {
  const tem = valores.some(v => v !== undefined);
  return valores.reduce<number>((s, v, i) => {
    const vale = tem ? (v ?? 0) : 1;
    const f = prende((t - pousos[i]!) / 0.45, 0, 1);
    return s + (f >= 1 ? vale : tem ? vale * (1 - (1 - f) ** 3) : f > 0 ? 1 : 0);
  }, 0);
};

/* ---- as etiquetas ---- */
export type Caixa = { x: number; y: number; w: number; h: number };
export const cruza = (a: Caixa, b: Caixa) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** Os lados em que a etiqueta pode ficar, em volta do ponto: [para o lado, para cima ou para baixo]. */
export const LADOS: [number, number][] = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -2.1], [0, 2.1], [1, -2.1], [-1, -2.1], [1, 2.1], [-1, 2.1]];
export const caixaDa = (p: { x: number; y: number }, [lx, ly]: [number, number], w: number, h: number, vao = 20): Caixa => ({
  x: lx > 0 ? p.x + (ly ? -h * 0.4 : vao) : lx < 0 ? p.x - w + (ly ? h * 0.4 : -vao) : p.x - w / 2,
  y: p.y - h / 2 + ly * (h / 2 + vao),
  w,
  h,
});
type Momento = { pontos: ({ x: number; y: number } | null)[]; fora: Caixa[] };
/** Um lado só para cada etiqueta, no filme inteiro (ela não pode pular): o que menos encosta nas outras, nos pontos e no que já está
    na tela. `null`: não coube em lado nenhum, e a tela mostra só a bandeira. */
export const arruma = (larguras: number[], alto: number, momentos: Momento[], quadro: Caixa): ([number, number] | null)[] => {
  const postas: ([number, number] | null)[] = [];
  larguras.forEach((w, i) => {
    let melhor: { nota: number; pior: number; l: [number, number] } | null = null;
    LADOS.forEach((l, o) => {
      let [nota, pior] = [o * 12, 0];
      for (const m of momentos) {
        const p = m.pontos[i];
        if (!p) continue;
        const c = caixaDa(p, l, w, alto);
        const dentroDe = cruza(c, quadro);
        let bate = (c.w * c.h - dentroDe) * 1.5 + m.fora.reduce((s, f) => s + cruza(c, f), 0);
        m.pontos.forEach((q, j) => {
          if (j === i || !q) return;
          bate += cruza(c, { x: q.x - 13, y: q.y - 13, w: 26, h: 26 }) * 2;
          if (j < i) bate += postas[j] ? cruza(c, caixaDa(q, postas[j]!, larguras[j]!, alto)) * 2 : 0;
        });
        nota += bate / momentos.length;
        pior = Math.max(pior, bate / (w * alto));
      }
      if (!melhor || nota < melhor.nota) melhor = { nota, pior, l };
    });
    const m = melhor as { pior: number; l: [number, number] } | null;
    postas.push(m && m.pior < 0.12 ? m.l : null);
  });
  return postas;
};
