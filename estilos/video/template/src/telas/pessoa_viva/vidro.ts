import { clamp01 } from "../../take/math";
import { passa } from "../letreiro";
import { S, cabe, comum, elaPorCima, letra, quebra, type Pinta } from "./ferramentas";

/* A PALAVRA DE VIDRO (2026-12-28): um letreiro de vidro grosso na parede, em perspectiva. Cada ponto da letra é calculado: a altura do
   vidro (arredondada na beirada, reta no meio) dá a inclinação, e a inclinação dá de onde vem a luz daquele ponto. No meio a parede
   aparece como é; na beirada ela dobra. O brilho acende uma letra de cada vez. */

/** o relevo da palavra, visto de frente: quanto há de letra, a inclinação nos dois sentidos, a distância até a beirada (em corpos) e a sombra */
type Relevo = { w: number; h: number; corpo: number; ha: Float32Array; nx: Float32Array; ny: Float32Array; dist: Float32Array; sombra: Float32Array; letras: { x: number; linha: number }[]; linhas: number };
const CORPO = 280, FOLGA = 44, BISEL = 0.068;
let guardado: { chave: string; relevo: Relevo } | null = null;

/** a distância de cada ponto até o mais perto fora da letra (Felzenszwalb, exata) */
const distancias = (dentro: Uint8Array, w: number, h: number): Float32Array => {
  const d = new Float32Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < d.length; i++) d[i] = dentro[i] ? 1e9 : 0;
  const linha = (de: number, passo: number, m: number) => {
    for (let q = 0; q < m; q++) f[q] = d[de + q * passo]!;
    let k = 0; v[0] = 0; z[0] = -1e12; z[1] = 1e12;
    for (let q = 1; q < m; q++) {
      let s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
      while (s <= z[k]!) { k--; s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e12;
    }
    k = 0;
    for (let q = 0; q < m; q++) { while (z[k + 1]! < q) k++; d[de + q * passo] = (q - v[k]!) ** 2 + f[v[k]!]!; }
  };
  for (let x = 0; x < w; x++) linha(x, w, h);
  for (let y = 0; y < h; y++) linha(y * w, 1, w);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]!);
  return d;
};
/** média em volta, `r` pontos, nos dois sentidos */
const amacia = (a: Float32Array, w: number, h: number, r: number): Float32Array => {
  const passo = (de: Float32Array, m: number, n: number, dentro: number, fora: number) => {
    const s = new Float32Array(de.length);
    for (let j = 0; j < n; j++) { let soma = 0; const o = j * fora; for (let i = -r; i < m; i++) { if (i + r < m) soma += de[o + (i + r) * dentro]!; if (i - r - 1 >= 0) soma -= de[o + (i - r - 1) * dentro]!; if (i >= 0) s[o + i * dentro] = soma / (2 * r + 1); } }
    return s;
  };
  return passo(passo(a, w, h, 1, w), h, w, w, 1);
};

const relevoDe = (ls: string[], familia: string): Relevo => {
  const g = Object.assign(document.createElement("canvas"), { width: 8, height: 8 }).getContext("2d", { willReadFrequently: true })!;
  letra(g, CORPO, familia, 900, "left", "alphabetic");
  const larg = ls.map(l => g.measureText(l).width), chave = `${familia}|${ls.join("\n")}|${larg.map(l => l.toFixed(2)).join()}`;
  if (guardado?.chave === chave) return guardado.relevo;
  const medida = ls.map(l => g.measureText(l)), alto = Math.max(...medida.map(m => m.actualBoundingBoxAscent)), baixo = Math.max(...medida.map(m => m.actualBoundingBoxDescent)), passo = (alto + baixo) + CORPO * 0.12;
  const w = Math.ceil(Math.max(...larg)) + FOLGA * 2, h = Math.ceil(passo * ls.length - CORPO * 0.12) + FOLGA * 2;
  g.canvas.width = w; g.canvas.height = h; letra(g, CORPO, familia, 900, "left", "alphabetic"); g.fillStyle = "#fff";
  const letras: Relevo["letras"] = [];
  ls.forEach((l, i) => { const x0 = (w - larg[i]!) / 2, y = FOLGA + alto + i * passo; g.fillText(l, x0, y); Array.from(l).forEach((q, n, todas) => { if (q.trim()) letras.push({ x: x0 + g.measureText(todas.slice(0, n).join("")).width + g.measureText(q).width / 2, linha: i }); }); });
  const px = g.getImageData(0, 0, w, h).data, ha = new Float32Array(w * h), dentro = new Uint8Array(w * h);
  for (let i = 0; i < ha.length; i++) { ha[i] = px[i * 4 + 3]! / 255; dentro[i] = px[i * 4 + 3]! > 127 ? 1 : 0; }
  const dist = amacia(amacia(distancias(dentro, w, h).map((v, i) => Math.max(0, v - 1 + (ha[i]! < 1 ? ha[i]! : 0.5))), w, h, 2), w, h, 2), bisel = CORPO * BISEL;
  let alt = new Float32Array(w * h);
  for (let i = 0; i < alt.length; i++) { const t = Math.min(1, dist[i]! / bisel); alt[i] = Math.sin((t * Math.PI) / 2) * bisel * 0.72; }
  alt = amacia(amacia(alt, w, h, 2), w, h, 2) as Float32Array<ArrayBuffer>;
  const nx = new Float32Array(w * h), ny = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; nx[i] = (alt[i + 1]! - alt[i - 1]!) / 2; ny[i] = (alt[i + w]! - alt[i - w]!) / 2; }
  for (let i = 0; i < dist.length; i++) dist[i] = dist[i]! / CORPO;
  const relevo: Relevo = { w, h, corpo: CORPO, ha, nx, ny, dist, sombra: amacia(amacia(ha, w, h, 9), w, h, 9), letras, linhas: ls.length };
  guardado = { chave, relevo };
  return relevo;
};

/** do quadro para a palavra de frente: a conta inversa da perspectiva que leva o retângulo w × h aos quatro cantos */
const deVolta = (w: number, h: number, [a, b, c, d]: [number, number][]) => {
  const [x0, y0] = a!, [x1, y1] = b!, [x2, y2] = c!, [x3, y3] = d!;
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, i = (dx1 * sy - sx * dy1) / det;
  const m = [x1 - x0 + g * x1, x3 - x0 + i * x3, x0, y1 - y0 + g * y1, y3 - y0 + i * y3, y0, g, i, 1] as const;
  const [A, B, C, D, E, F, G, H, I] = m;
  const n = [E * I - F * H, C * H - B * I, B * F - C * E, F * G - D * I, A * I - C * G, C * D - A * F, D * H - E * G, B * G - A * H, A * E - B * D] as const;
  return (x: number, y: number): [number, number] => { const q = n[6] * x + n[7] * y + n[8]; return [((n[0] * x + n[1] * y + n[2]) / q) * w, ((n[3] * x + n[4] * y + n[5]) / q) * h]; };
};

export const vidro: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), largo = W > H, texto = (k.texto || "vidro").toLocaleUpperCase("pt-BR"), ls = quebra(texto, !largo && Array.from(texto).length > 9 ? 2 : 1);
  const r = relevoDe(ls, m.titulo), prop = r.w / r.h;
  // o lado de perto é maior: a parede foge para a direita, e a palavra desce por ela e passa atrás da cabeça
  const altoMax = H * (largo ? 0.44 : ls.length > 1 ? 0.3 : 0.24), larg = Math.min(W * 0.97, altoMax * prop), hm = Math.min(altoMax, (larg / prop) * 1.12), he = hm * 1.24, hd = hm * 0.8, cai = hm * 0.15;
  const x0 = Math.max(W * 0.015, Math.min(W * 0.985 - larg, cab.x - larg / 2)), cy = Math.max(he / 2 + cai * 0.2 + 8 * s, cab.topo + cab.a * 0.2 - hm / 2);
  const cantos: [number, number][] = [[x0, cy - cai - he / 2], [x0 + larg, cy + cai - hd / 2], [x0 + larg, cy + cai + hd / 2], [x0, cy - cai + he / 2]], volta = deVolta(r.w, r.h, cantos);
  // só a caixa da palavra, em pontos de verdade da folha
  const z = g.getTransform().a, sala = c.vazio(), pinc = sala.getContext("2d")!, X = Math.max(0, Math.floor((x0 - 30 * s) * z)), Y = Math.max(0, Math.floor(Math.min(cantos[0]![1], cantos[1]![1]) * z)), LX = Math.min(sala.width, Math.ceil((x0 + larg + 30 * s) * z)) - X, LY = Math.min(sala.height, Math.ceil((Math.max(cantos[2]![1], cantos[3]![1]) + 30 * s) * z)) - Y;
  if (LX < 2 || LY < 2) return elaPorCima(c);
  const de = pinc.getImageData(0, 0, sala.width, sala.height).data, SW = sala.width, SH = sala.height, folha = c.folha(6), sai = folha.ctx.createImageData(LX, LY), px = sai.data;
  const fim = 1 - passa(u, d - 0.28, 0.28, "saida"), n = r.letras.length, unidade = (hm / r.h) * z, corpo = r.corpo * unidade;
  // cada letra se forma um pouco depois da anterior; depois o brilho visita uma por vez
  const forma = r.letras.map((_, i) => passa(u, 0.02 + (i / Math.max(1, n)) * 0.16, 0.26, "saida") * fim), anda = clamp01((u - 0.24) / Math.max(0.35, Math.min(1.3, d - 0.7))) * (n + 1) - 1, luz = r.letras.map((_, i) => Math.exp(-(((anda - i) / 0.62) ** 2)) * fim);
  const por = Array.from({ length: r.linhas }, (_, l) => r.letras.map((q, i) => ({ x: q.x, i })).filter(q => r.letras[q.i]!.linha === l));
  const campo = (a: Float32Array, x: number, y: number) => { const xi = x | 0, yi = y | 0; if (xi < 0 || yi < 0 || xi >= r.w - 1 || yi >= r.h - 1) return 0; const fx = x - xi, fy = y - yi, i = yi * r.w + xi; return (a[i]! * (1 - fx) + a[i + 1]! * fx) * (1 - fy) + (a[i + r.w]! * (1 - fx) + a[i + r.w + 1]! * fx) * fy; };
  const cor = (x: number, y: number, q: number) => { const xx = Math.min(SW - 1.01, Math.max(0, x)), yy = Math.min(SH - 1.01, Math.max(0, y)), xi = xx | 0, yi = yy | 0, fx = xx - xi, fy = yy - yi, i = (yi * SW + xi) * 4 + q; return (de[i]! * (1 - fx) + de[i + 4]! * fx) * (1 - fy) + (de[i + SW * 4]! * (1 - fx) + de[i + SW * 4 + 4]! * fx) * fy; };
  const faixa = (v: number, meio: number, larga: number) => Math.exp(-(((v - meio) / larga) ** 2));
  for (let y = 0; y < LY; y++) for (let x = 0; x < LX; x++) {
    const [fx, fy] = volta((X + x + 0.5) / z, (Y + y + 0.5) / z); if (fx < 0 || fy < 0 || fx >= r.w || fy >= r.h) continue;
    const ha = campo(r.ha, fx, fy), sombra = campo(r.sombra, fx - r.corpo * 0.045, fy - r.corpo * 0.075), i = (y * LX + x) * 4; if (ha < 0.004 && sombra < 0.004) continue;
    const linha = por[Math.min(r.linhas - 1, Math.floor((fy / r.h) * r.linhas))]!; let qual = 0, perto = 1e9; for (const q of linha) { const dd = Math.abs(q.x - fx); if (dd < perto) { perto = dd; qual = q.i; } }
    const f = forma[qual]!; if (f <= 0) continue;
    // fora da letra: só a sombra macia que o vidro deixa na parede
    const escuro = sombra * 0.3 * f * (1 - ha); let R = 0, G = 0, B = 0, A = escuro;
    if (ha > 0.004) {
      const nx = campo(r.nx, fx, fy), ny = campo(r.ny, fx, fy), incl = Math.min(1, Math.hypot(nx, ny)), dist = campo(r.dist, fx, fy);
      // a beirada olha para o outro lado da letra; as três cores dobram um pouco diferente
      const forca = corpo * 0.42 * f, sx = X + x + corpo * 0.012 * f, sy = Y + y + corpo * 0.012 * f;
      R = cor(sx + nx * forca * 0.93, sy + ny * forca * 0.93, 0); G = cor(sx + nx * forca, sy + ny * forca, 1); B = cor(sx + nx * forca * 1.07, sy + ny * forca * 1.07, 2);
      // a luz vem do alto à esquerda, com uma mais fraca de baixo à direita; entre as duas a beirada escurece
      const lado = (-nx * 0.55 - ny * 0.83) / Math.max(0.001, incl), aceso = incl * (faixa(lado, 1, 0.42) * 0.62 + faixa(lado, -1, 0.3) * 0.34), fecha = incl * (faixa(lado, -0.35, 0.45) * 0.42 + faixa(dist, 0.012, 0.01) * 0.2);
      // os dois fios: o de fora, na quina, e o de dentro, onde o bisel vira o vidro reto
      const fio = faixa(dist, 0.005, 0.0055) * (0.5 + 0.3 * lado) + faixa(dist, BISEL * 1.02, 0.006) * (0.2 + 0.16 * lado);
      const l = luz[qual]!, prata = l * (0.34 + 0.6 * faixa(((fx * 0.5 + fy) / r.corpo) % 0.62, 0.3, 0.13) + incl * (0.35 + 0.5 * Math.max(0, lado)));
      const some = 1 - Math.min(0.75, fecha * f) - 0.075 * f * (1 - l), soma = Math.min(0.96, Math.max(0, (aceso + fio) * f + prata * 0.8));
      R = R * some; G = G * some; B = B * some; R += (255 - R) * soma; G += (255 - G) * soma; B += (253 - B) * soma;
      const a = ha * Math.min(1, f * 1.6); A = a + escuro * (1 - a); const kk = A > 0 ? a / A : 0; R *= kk; G *= kk; B *= kk;
    }
    px[i] = R; px[i + 1] = G; px[i + 2] = B; px[i + 3] = A * 255;
  }
  folha.ctx.setTransform(1, 0, 0, 1, 0, 0); folha.ctx.putImageData(sai, X, Y); folha.ctx.setTransform(z, 0, 0, z, 0, 0);
  g.drawImage(folha.tela, 0, 0, W, H); elaPorCima(c);
};
