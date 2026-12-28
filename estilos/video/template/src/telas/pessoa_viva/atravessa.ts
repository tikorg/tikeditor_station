import { clamp01 } from "../../take/math";
import { S, type Pinta } from "./ferramentas";
import type { Cabeca, Tela2D } from "./quadros";

/* ATRAVESSA (2026-12-28): a câmera entra na roupa da pessoa, e no fundo dela, minúscula, já está a cena seguinte, que cresce até encher o
   quadro. O cartão fica em cima do corte (`Cena.corte`, `Cena.antes`). Os tamanhos foram medidos quadro a quadro num vídeo de referência.
   Tudo é a própria gravação: em volta da cena pequena, a sala dela (sem a pessoa, que sairia repetida) espelhada e cada vez mais desfocada, nunca preto.
   Cada ponto soma a imagem ao longo do caminho que ele andou naquele quadro (o borrão de uma câmera de verdade, sem degraus).
   Sem corte embaixo, entra na pessoa e sai na mesma gravação. */

const Q = 30;
/** o valor em `t` quadros, por pontos medidos a partir de `de`; antes e depois, o primeiro e o último */
const medido = (pontos: readonly number[], de: number, t: number) => { const x = Math.min(pontos.length - 1, Math.max(0, t - de)), i = Math.min(pontos.length - 2, Math.floor(x)); return pontos[i]! + (pontos[i + 1]! - pontos[i]!) * (x - i); };
/** o tamanho (em logaritmo) de quem sai, desde 7 quadros antes do corte; e o de quem chega, desde o corte */
const SAI = [0, 0.015, 0.05, 0.12, 0.25, 0.47, 0.79, 1.16, 1.55, 1.9, 2.25, 2.6], CHEGA = [0.055, 0.1, 0.165, 0.27, 0.41, 0.56, 0.7, 0.81, 0.89, 0.94, 0.97, 0.988, 0.997, 1].map(Math.log);
const suave = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };

/** por onde entrar: o pedaço mais liso e escuro da roupa, perto do peito (nunca o logo, a mão ou o microfone), e a cor dele */
const porOnde = (px: Uint8ClampedArray, mascara: Uint8ClampedArray, w: number, h: number, cab: Cabeca, W: number, H: number) => {
  const cx = (cab.x / W) * w, cy = ((cab.topo + cab.a * 1.85) / H) * h, lado = (cab.l / W) * w, r = Math.max(2, Math.round(lado * 0.17));
  // nunca pelo rosto: do queixo para baixo, mesmo que só reste a beirada do quadro
  const queixo = Math.min(h - r - 1, Math.round(((cab.topo + cab.a * 1.08) / H) * h));
  let melhor = { x: cx, y: Math.max(queixo, Math.min(h * 0.82, cy)), cor: [30, 30, 32], custo: 1e9 };
  for (let y = Math.max(r, queixo, Math.min(h - r - 1, Math.round(cy - lado * 0.6))); y < Math.min(h - r, cy + lado * 1.1); y++) for (let x = Math.max(r, Math.round(cx - lado * 0.75)); x < Math.min(w - r, cx + lado * 0.75); x++) {
    let n = 0, s = 0, s2 = 0, R = 0, G = 0, B = 0, falta = 0;
    for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const k = ((y + j) * w + x + i) * 4, l = px[k]! * 0.299 + px[k + 1]! * 0.587 + px[k + 2]! * 0.114; if (mascara[k + 3]! < 200) falta++; n++; s += l; s2 += l * l; R += px[k]!; G += px[k + 1]!; B += px[k + 2]!; }
    const media = s / n, custo = Math.sqrt(Math.max(0, s2 / n - media * media)) * 2.2 + media * 0.22 + (falta / n) * 400 + (Math.hypot(x - cx, (y - cy) * 0.8) / lado) * 16;
    if (custo < melhor.custo) melhor = { x, y, cor: [R / n, G / n, B / n], custo };
  }
  return melhor;
};

export const atravessa: Pinta = c => {
  const { ctx: g, W, H, u, d } = c, corte = c.corte ?? d / 2, f = (u - corte) * Q;
  if (f <= -7 || f >= CHEGA.length - 1) return void g.drawImage(c.fundo, 0, 0, W, H);
  const veio = c.antes ?? { fundo: c.fundo, pessoa: c.pessoa, cab: c.cab };
  // a conta é feita num quadro menor e ampliada: metade no render, um quarto no editor. O que está parado no meio continua nítido
  const z = g.getTransform().a, w = Math.round((W * z) / (2 * Math.max(1, S(c) * z))), h = Math.round((w * H) / W);
  const pw = 108, ph = Math.round((pw * H) / W), alvo = porOnde(new Uint8ClampedArray(c.amostra(veio.fundo, pw, ph)), new Uint8ClampedArray(c.amostra(veio.pessoa, pw, ph)), pw, ph, veio.cab, W, H);
  const X = ((alvo.x + 0.5) / pw) * w, Y = ((alvo.y + 0.5) / ph) * h, tecido = alvo.cor.map(v => v * 0.6);
  const ler = (t: Tela2D) => new Uint8ClampedArray(c.amostra(t, w, h));
  const depois = f >= 0, sai = f < 4 ? ler(depois ? veio.fundo : c.fundo) : null, chega = depois ? ler(c.fundo) : null;
  const mw = 22, mh = Math.max(8, Math.round((mw * H) / W)), sala = depois ? c.vazio() : null, salaMedia = sala ? ler(sala) : null, miudo = sala ? new Uint8ClampedArray(c.amostra(sala, mw, mh)) : null;
  const zs0 = medido(SAI, -7, f - 0.85), zs1 = medido(SAI, -7, f), zc0 = f < 0.5 ? CHEGA[0]! - 0.45 : medido(CHEGA, 0, f - 0.85), zc1 = medido(CHEGA, 0, f), e1 = Math.exp(zc1);
  // o buraco na roupa: do tamanho da cena com o brilho dela, e em 4 quadros maior que o quadro
  const raio = depois ? Math.hypot(w, h) * [0.15, 0.27, 0.55, 1.3, 3][Math.min(4, Math.floor(f + 0.01))]! : 0, luzSai = 1 - 0.42 * suave((zs1 - 0.7) / 1.1), luzChega = 0.62 + 0.38 * suave((e1 - 0.05) / 0.6);
  const img = new ImageData(w, h), px = img.data, cor = [0, 0, 0];
  const espelho = (v: number, n: number) => { const m = Math.abs(v) % (2 * n); return m > n ? 2 * n - m : m; };
  const somar = (de: Uint8ClampedArray, x: number, y: number, peso = 1, lw = w, lh = h) => { const xx = Math.min(lw - 1.01, Math.max(0, espelho(x, lw) - 0.5)), yy = Math.min(lh - 1.01, Math.max(0, espelho(y, lh) - 0.5)), xi = xx | 0, yi = yy | 0, fx = xx - xi, fy = yy - yi, i = (yi * lw + xi) * 4, a = (1 - fx) * (1 - fy) * peso, b = fx * (1 - fy) * peso, cc = (1 - fx) * fy * peso, dd = fx * fy * peso, l = lw * 4; for (let k = 0; k < 3; k++) cor[k] = cor[k]! + de[i + k]! * a + de[i + 4 + k]! * b + de[i + l + k]! * cc + de[i + l + 4 + k]! * dd; };
  const apaga = 0.9 - 0.55 * suave(f / 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - X, dy = y + 0.5 - Y, r = Math.hypot(dx, dy), o = (y * w + x) * 4; let R = 0, G = 0, B = 0;
    const dentro = depois ? (1 - suave((r / raio - 0.05) / 0.95)) ** 0.8 : 0, ruido = ((x * 12.9898 + y * 78.233) % 1 + ((x * 7 + y * 13) % 11) / 11) % 1;
    if (chega && dentro > 0.002) {
      // até onde o raio anda na cena antes de sair dela (1 = a beirada)
      const borda = Math.min(dx > 0 ? (w - 1 - X) / dx : dx < 0 ? (1 - X) / dx : 1e9, dy > 0 ? (h - 1 - Y) / dy : dy < 0 ? (1 - Y) / dy : 1e9);
      const longe = Math.max(0, 1 / (borda * e1) - 1), mexe = r * (Math.exp(-zc0) - Math.exp(-zc1)), espalha = 0.16 * suave(longe * 2.2), turva = suave((longe - 0.1) / 1.2), n = Math.min(26, Math.max(1, Math.ceil(mexe / 1.6), longe > 0 ? 18 : 1));
      cor[0] = cor[1] = cor[2] = 0;
      for (let k = 0; k < n; k++) { const p = n > 1 ? (k + ruido) / n : 0, q = Math.exp(-(zc1 + (zc0 - zc1) * p)) * (1 - espalha * p), sx = X + dx * q, sy = Y + dy * q; const qb = Math.min(q, borda), fora = suave((q / borda - 1) / 0.3), nitida = (1 - fora);
        // dentro dela, a cena; logo depois da beirada o corpo ainda se estica um pouco, e então só a sala
        if (nitida > 0.01) somar(chega, X + dx * qb, Y + dy * qb, nitida); if (fora > 0.01) { if (turva < 0.99) somar(salaMedia!, sx, sy, fora * (1 - turva)); if (turva > 0.01) somar(miudo!, (sx / w) * mw, (sy / h) * mh, fora * turva, mw, mh); } }
      // a luz da cena morre para longe dela, no tecido
      const l = 1 / (1 + longe * apaga), lz = (l * luzChega) / n; R = cor[0]! * lz + tecido[0]! * (1 - l); G = cor[1]! * lz + tecido[1]! * (1 - l); B = cor[2]! * lz + tecido[2]! * (1 - l);
    }
    if (sai && dentro < 0.998) {
      const q1 = Math.exp(-zs1), mexe = r * (Math.exp(-zs0) - q1), n = Math.min(30, Math.max(1, Math.ceil(mexe / 1.6))); cor[0] = cor[1] = cor[2] = 0;
      for (let k = 0; k < n; k++) { const q = n > 1 ? Math.exp(-(zs1 + ((zs0 - zs1) * (k + ruido)) / n)) : q1; somar(sai, X + dx * q, Y + dy * q); }
      // perto da entrada o tecido já está na sombra de dentro
      const fundo = suave((zs1 - 0.55) / 0.75), sombra = 1 - 0.58 * fundo * (1 - suave(r / (w * 0.62))), l = (luzSai * sombra * (1 - dentro)) / n; R = R * dentro + cor[0]! * l; G = G * dentro + cor[1]! * l; B = B * dentro + cor[2]! * l;
    }
    px[o] = R; px[o + 1] = G; px[o + 2] = B; px[o + 3] = 255;
  }
  const folha = c.folha(5), a = folha.ctx; a.setTransform(1, 0, 0, 1, 0, 0); a.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(folha.tela, 0, 0, w, h, 0, 0, W, H);
  // quase parada, a imagem inteira volta por cima, no mesmo tamanho: a passagem do quadro menor para o de verdade não se vê
  const parada = depois ? suave((f - 8) / 4) : 1 - suave((f + 6) / 2.5); if (parada > 0) { const k = Math.exp(depois ? zc1 : zs1), ax = (X / w) * W, ay = (Y / h) * H; g.globalAlpha = parada; g.drawImage(c.fundo, ax - ax * k, ay - ay * k, W * k, H * k); g.globalAlpha = 1; }
};
