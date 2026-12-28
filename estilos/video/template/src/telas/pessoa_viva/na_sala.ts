import { clamp01 } from "../../take/math";
import { passa } from "../letreiro";
import type { Cena, Tela2D } from "./quadros";
import { acaso, borrado, cabe, caixa, claro, comum, cor, elaPorCima, letra, quebra, S, TAU, type Ctx, type Ficha, type Pinta, type Tema } from "./ferramentas";

/* OS EFEITOS NA SALA (2026-12-27, um reel de dezessete efeitos, medido quadro a quadro): a pessoa fica sempre na frente e
   inteira, e o que muda é o lugar em volta dela. Como em efeitos.ts, cada um é uma função do tempo `u` e devolve a
   gravação como ela é no começo e no fim. As imagens são as do cliente (`fichas[].imagem`); sem imagem, o texto da ficha. */

/* ---- ferramentas só daqui ---- */
const mistura = (a: number, b: number, p: number) => a + (b - a) * p;
const sombra = (g: Ctx, r: number, y: number, a = 0.35) => { g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = r * g.getTransform().a; g.shadowOffsetY = y * g.getTransform().a; };
const semSombra = (g: Ctx) => { g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0; };
/** quanto a pessoa desce para a cabeça ficar em `alvo` do quadro: abre lugar em cima dela sem cobrir o rosto */
const desce = (c: Cena, alvo: number) => Math.max(0, alvo * c.H - c.cab.topo);
/** a silhueta encosta na beirada da gravação à esquerda ou à direita: ali o braço acaba num corte reto, e ela não pode sair do lugar */
const encosta = (c: Cena): { esq: boolean; dir: boolean } => {
  const px = c.amostra(c.pessoa, 90, 60), conta = (x: number) => { let n = 0; for (let y = 0; y < 60; y++) if (px[(y * 90 + x) * 4 + 3]! > 120) n++; return n; };
  return { esq: conta(1) > 2, dir: conta(88) > 2 };
};
/** a cor da marca clara o bastante para brilhar no escuro */
const acesa = (h: string) => { let [r, g, b] = [1, 3, 5].map(i => Number.parseInt(h.slice(i, i + 2), 16)) as [number, number, number]; for (let i = 0; i < 8 && r * 0.299 + g * 0.587 + b * 0.114 < 150; i++) [r, g, b] = [r + (255 - r) * 0.16, g + (255 - g) * 0.16, b + (255 - b) * 0.16]; return `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`; };
/** a imagem enche a caixa, cortada no meio (o alto dela primeiro, quando é mais alta) */
const enche = (g: Ctx, im: HTMLImageElement, x: number, y: number, w: number, h: number) => {
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k;
  g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * 0.2, sw, sh, x, y, w, h);
};
/** um cartão do cliente: a imagem dele, ou o texto num papel da marca */
const ficha = (g: Ctx, f: Ficha, i: number, x: number, y: number, w: number, h: number, m: Tema, r = w * 0.09) => {
  g.save(); caixa(g, x, y, w, h, r); g.fillStyle = f.imagem ? "#fff" : i % 2 ? m.tinta : m.marca; g.fill(); semSombra(g); g.clip();
  if (f.imagem) enche(g, f.imagem, x, y, w, h);
  else if (f.texto) { const ls = quebra(f.texto, Math.min(3, f.texto.split(/\s+/).length)), corpo = Math.min(...ls.map(l => cabe(g, l, m.titulo, 800, w * 0.8, h * 0.2))); letra(g, corpo, m.titulo, 800); g.fillStyle = claro(i % 2 ? m.tinta : m.marca) ? m.tinta : "#fff"; ls.forEach((l, n) => g.fillText(l, x + w / 2, y + h / 2 + (n - (ls.length - 1) / 2) * corpo * 1.12)); }
  g.restore();
};
/** a silhueta da pessoa engordada em `r` px numa cor só, numa folha: o contorno de adesivo e o traço de giz saem daqui */
const gorda = (c: Cena, n: number, r: number, tom: string): Tela2D => {
  // metade do tamanho: são 16 cópias, e a beirada engordada não tem detalhe a perder
  const f = c.folha(n), g = f.ctx, q = 0.5;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.drawImage(c.pessoa, Math.cos(a) * r * q, Math.sin(a) * r * q, c.W * q, c.H * q); }
  g.drawImage(c.pessoa, 0, 0, c.W * q, c.H * q);
  g.globalCompositeOperation = "source-in"; g.fillStyle = tom; g.fillRect(0, 0, c.W, c.H); g.globalCompositeOperation = "source-over";
  return f.tela;
};
const poeMeia = (c: Cena, g: Ctx, t: Tela2D, x = 0, y = 0) => g.drawImage(t, 0, 0, t.width / 2, t.height / 2, x, y, c.W, c.H);
/** um traço à mão por pontos (0 a 1), que se faz até `p` e ferve com a semente `v` */
const traco = (g: Ctx, pts: readonly (readonly [number, number])[], x: number, y: number, k: number, p: number, v: number, treme: number) => {
  const ate = (pts.length - 1) * clamp01(p); if (ate <= 0) return;
  g.beginPath();
  for (let i = 0; i <= Math.ceil(ate); i++) {
    const a = pts[Math.min(i, pts.length - 1)]!, o = pts[Math.max(0, i - 1)]!, f = i > ate ? ate - (i - 1) : 1;
    const px = x + (o[0] + (a[0] - o[0]) * f) * k + (acaso(i, v) - 0.5) * treme, py = y + (o[1] + (a[1] - o[1]) * f) * k + (acaso(i + 40, v) - 0.5) * treme;
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  }
  g.stroke();
};
const escuro = (c: Cena, a: number, tom = "10,14,16") => { c.ctx.fillStyle = `rgba(${tom},${a.toFixed(3)})`; c.ctx.fillRect(0, 0, c.W, c.H); c.ctx.globalCompositeOperation = "destination-in"; c.ctx.drawImage(c.fundo, 0, 0, c.W, c.H); c.ctx.globalCompositeOperation = "source-over"; };
const vazias = (k: { fichas: Ficha[] }, n: number, texto = ""): Ficha[] => (k.fichas.length ? k.fichas : Array.from({ length: n }, () => ({ texto, imagem: null, valor: null, desenho: "" })));

/* ---- as imagens do cliente em volta da pessoa ---- */

/** As imagens giram num anel em volta da pessoa: passam por trás dela, menores e mais escuras, e pela frente, abaixo do rosto. */
export const orbita: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), fs = vazias(k, 5, k.texto), n = Math.max(5, Math.min(8, fs.length)), p = passa(u, 0, 0.5, "mola") * (1 - passa(u, d - 0.3, 0.3, "entrada")); if (p <= 0) return;
  const h = Math.min(cab.a * 1.15, H * 0.27), w = h * 0.6, R = Math.min(W * 0.5 - w * 0.36, cab.l * 2.1) * (0.35 + 0.65 * p), cy = Math.min(H - h * 1.15, cab.topo + cab.a * 1.6);
  const postas = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + u * 0.75 + (1 - p) * 1.6 + 0.5; return { i, x: cab.x + Math.sin(a) * R, z: Math.cos(a), a }; }).sort((a, b) => a.z - b.z);
  const metade = (frente: boolean) => postas.forEach(({ i, x, z, a }) => {
    const e = (0.78 + 0.22 * z) * p, y = cy + z * h * 0.62;
    // de perto não sobra lugar embaixo do rosto: a que passaria por cima dele passa por trás
    const noRosto = Math.abs(x - cab.x) < cab.l * 0.55 + (w * e) / 2 && y - (h * e) / 2 < cab.topo + cab.a * 1.02;
    if ((z >= 0 && !noRosto) !== frente) return;
    g.save(); g.globalAlpha = clamp01(p * 1.5); g.translate(x, y); g.transform(1, Math.sin(a) * -0.07, 0, 1, 0, 0); g.scale(e * (0.82 + 0.18 * Math.abs(Math.cos(a))), e);
    sombra(g, 26 * s, 12 * s); ficha(g, fs[i % fs.length]!, i, -w / 2, -h / 2, w, h, m);
    if (z < 0) { caixa(g, -w / 2, -h / 2, w, h, w * 0.09); g.fillStyle = `rgba(0,0,0,${(-z * 0.4).toFixed(2)})`; g.fill(); }
    g.lineWidth = 3 * s; g.strokeStyle = "rgba(255,255,255,.85)"; caixa(g, -w / 2, -h / 2, w, h, w * 0.09); g.stroke(); g.restore();
  });
  metade(false); elaPorCima(c); metade(true);
};

/** a imagem desfocada: ela mesma em miniatura, que ampliada sai macia. Vários `filter: blur` no mesmo quadro apagam o que já estava
    pintado no canvas (visto no render de 2026-12-27: a gravação limpa voltava no meio do efeito): aqui nunca um por imagem */
const miudas = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const miuda = (im: HTMLImageElement): HTMLCanvasElement => {
  const ja = miudas.get(im); if (ja) return ja;
  const t = Object.assign(document.createElement("canvas"), { width: 15, height: 20 }), g = t.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high"; enche(g, im, 0, 0, 15, 20); miudas.set(im, t);
  return t;
};

/** A parede atrás da pessoa enche das imagens do cliente, uma por cima do desfoque da outra, no ângulo da sala. */
export const mural: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), fs = vazias(k, 1, k.texto), sai = 1 - passa(u, d - 0.24, 0.24, "saida"), cols = W > H ? 7 : 4, w = (W * 1.12) / cols, h = w * 1.32, lins = Math.ceil((H * 1.05) / h), dura = Math.min(0.6, d * 0.4);
  escuro(c, 0.45 * passa(u, 0, 0.3, "saida") * sai);
  for (let i = 0; i < cols * lins; i++) {
    const col = i % cols, lin = Math.floor(i / cols), t = ((col + 0.5) / cols) * 2 - 1, nasce = (Math.abs(col + 0.5 - (cab.x / W) * cols) * 0.09 + acaso(i, 2) * 0.55) * dura, q = u - nasce; if (q <= 0) continue;
    const e = passa(q, 0, 0.26, "saida"), x = W / 2 + t * W * 0.56, y = (lin + 0.5) * h - H * 0.02 + (1 - e) * -40 * s;
    // o ângulo da sala: as colunas dos lados deitam para dentro
    g.save(); g.globalAlpha = e * sai; g.translate(x, y); g.transform(1, t * 0.13, 0, 1, 0, 0); g.scale(1.25 - 0.25 * e, 1.25 - 0.25 * e);
    const f = fs[(i * 5 + lin) % fs.length]!; ficha(g, f, i, -w / 2 + 4 * s, -h / 2 + 4 * s, w - 8 * s, h - 8 * s, m, 6 * s);
    if (f.imagem && e < 0.9) { g.globalAlpha = e * sai * (1 - e / 0.9); g.imageSmoothingQuality = "high"; g.drawImage(miuda(f.imagem), -w / 2 + 4 * s, -h / 2 + 4 * s, w - 8 * s, h - 8 * s); g.globalAlpha = e * sai; }
    // longe da câmera é mais escuro: a pessoa continua sendo o mais claro do quadro
    g.fillStyle = `rgba(8,10,14,${(0.34 + 0.12 * acaso(i, 5)).toFixed(2)})`; g.fillRect(-w / 2 + 4 * s, -h / 2 + 4 * s, w - 8 * s, h - 8 * s); g.restore();
  }
  elaPorCima(c);
};

/** Recortes de papel caem na parede atrás da pessoa, um depois do outro; o último é o que importa e vem marcado. */
export const recortes: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), fs = vazias(k, 1, k.texto || "?").slice(0, 10), sai = passa(u, d - 0.26, 0.26, "entrada"), passo = Math.min(0.12, (d * 0.5) / fs.length);
  escuro(c, 0.3 * passa(u, 0, 0.25, "saida") * (1 - sai));
  // os lugares na parede, dos dois lados da cabeça e em cima dela, do mais perto ao mais longe
  const largo = W > H, w = largo ? W * 0.19 : W * 0.36, lugares: [number, number][] = largo ? [[0.17, 0.2], [0.83, 0.2], [0.14, 0.5], [0.86, 0.5], [0.33, 0.13], [0.67, 0.13], [0.17, 0.8], [0.83, 0.8], [0.32, 0.42], [0.68, 0.42]] : [[0.22, 0.15], [0.78, 0.13], [0.21, 0.265], [0.79, 0.25], [0.5, 0.055], [0.2, 0.375], [0.8, 0.36], [0.5, 0.19], [0.2, 0.48], [0.8, 0.47]];
  fs.forEach((f, i) => {
    const q = u - i * passo; if (q <= 0) return;
    const fim = i === fs.length - 1 && fs.length > 1, [lx, ly] = fim && !largo ? [0.5, Math.max(0.13, cab.topo / H - 0.1)] : lugares[i]!, e = passa(q, 0, 0.2, "saida"), torto = (acaso(i, 3) - 0.5) * 0.2, bate = q > 0.2 ? Math.exp(-14 * (q - 0.2)) * Math.sin((q - 0.2) * 40) * 0.03 : 0, tipo = fim ? 0 : i % 4;
    const corpo0 = w * 0.135, ls = quebra(f.texto || "?", Math.max(1, Math.min(4, Math.round((f.texto || "?").length / 11)))), fam = tipo === 2 ? m.texto : m.serifa, peso = tipo === 1 ? 500 : 700, corpo = Math.min(...ls.map(l => cabe(g, l, fam, peso, w * 0.84, corpo0))), hh = f.imagem ? w * 0.7 : corpo * 1.16 * ls.length + w * 0.2;
    g.save(); g.globalAlpha = clamp01(q * 12); g.translate(lx * W, ly * H + sai * sai * (H * 0.9 + 200 * s * acaso(i, 8))); g.rotate(torto + (1 - e) * 0.25 + bate + sai * (acaso(i, 7) - 0.5)); const z = (fim ? 1.12 : 1) * (1.55 - 0.55 * e); g.scale(z, z);
    sombra(g, 24 * s, 12 * s, 0.4); const papel = tipo === 3 ? m.tinta : tipo === 1 ? m.papel : "#ffffff"; g.fillStyle = papel; caixa(g, -w / 2, -hh / 2, w, hh, tipo === 2 ? 22 * s : 3 * s); g.fill(); semSombra(g);
    if (f.imagem) { g.save(); g.beginPath(); g.rect(-w / 2 + 10 * s, -hh / 2 + 10 * s, w - 20 * s, hh - 20 * s); g.clip(); enche(g, f.imagem, -w / 2 + 10 * s, -hh / 2 + 10 * s, w - 20 * s, hh - 20 * s); g.restore(); }
    else {
      if (tipo === 0) { g.fillStyle = cor(m.tinta, 0.5); g.fillRect(-w * 0.42, -hh / 2 + w * 0.055, w * 0.84, 2 * s); }
      letra(g, corpo, fam, peso);
      ls.forEach((l, n) => {
        const y = (n - (ls.length - 1) / 2) * corpo * 1.16 + w * 0.02;
        // o marca-texto no recorte que importa, linha por linha
        if (fim) { const lw = g.measureText(l).width + 14 * s, risca = passa(q, 0.22 + n * 0.12, 0.2, "meio"); g.fillStyle = cor(m.marca, claro(m.marca) ? 0.95 : 0.34); g.fillRect(-lw / 2, y - corpo * 0.52, lw * risca, corpo * 1.02); }
        g.fillStyle = claro(papel) ? m.tinta : "#fff"; g.fillText(l, 0, y);
      });
    }
    g.restore();
  });
  elaPorCima(c);
};

/* ---- a sala vira uma tela ---- */

/** A parte de cima do quadro vira uma página clara: as imagens caem uma a uma na caixa, a frase é digitada e o botão acende. */
export const solta: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), p = passa(u, 0, 0.3, "saida") * (1 - passa(u, d - 0.3, 0.3, "entrada")), largo = W > H; if (p < 0.002) return comum(c);
  const dy = largo ? 0 : desce(c, 0.47) * p, dx = largo && !encosta(c).esq ? Math.max(0, W * 0.76 - cab.x) * p : 0, fs = vazias(k, 3, "").slice(0, 6);
  g.drawImage(c.fundo, dx, dy, W, H);
  // em pé a página é o alto do quadro; deitado, o lado esquerdo
  const pw = largo ? W * 0.6 : W, ph = largo ? H : cab.topo + dy + cab.a * 0.95, px = largo ? -pw * (1 - p) : 0, py = largo ? 0 : -ph * (1 - p);
  g.save(); sombra(g, 30 * s, 0, 0.25); g.fillStyle = m.papel; g.fillRect(px, py, pw, ph); semSombra(g); g.translate(px, py);
  const w = Math.min(pw - 110 * s, 940 * s), x = (pw - w) / 2, cw = Math.min((w - 60 * s) / fs.length - 14 * s, 150 * s), ch = cw * 1.45, h = ch + 190 * s, livre = largo ? ph : cab.topo + dy, y = Math.max(60 * s, (livre - h) / 2 + (k.apoio ? 44 * s : 0));
  if (k.apoio) { letra(g, cabe(g, k.apoio, m.titulo, 800, w, 58 * s), m.titulo, 800); g.fillStyle = m.tinta; g.fillText(k.apoio, pw / 2, y - 62 * s); }
  sombra(g, 34 * s, 12 * s, 0.13); g.fillStyle = "#fff"; caixa(g, x, y, w, h, 34 * s); g.fill(); semSombra(g);
  const t0 = 0.26, passo = Math.min(0.12, (d * 0.32) / fs.length), cheia = t0 + fs.length * passo + 0.16;
  g.save(); g.globalAlpha = 1 - passa(u, t0 + passo, 0.25, "saida"); g.setLineDash([14 * s, 12 * s]); g.lineWidth = 4 * s; g.strokeStyle = cor(m.tinta, 0.3); caixa(g, x + 18 * s, y + 18 * s, w - 36 * s, h - 36 * s, 24 * s); g.stroke(); g.restore();
  fs.forEach((f, i) => {
    const q = u - t0 - i * passo; if (q <= 0) return; const e = passa(q, 0, 0.26, "saida"), fx = x + 34 * s + i * (cw + 14 * s) + cw / 2, fy = y + 30 * s + ch / 2, pousa = q > 0.26 ? Math.exp(-12 * (q - 0.26)) * Math.sin((q - 0.26) * 34) * 0.05 : 0;
    g.save(); g.globalAlpha = clamp01(q * 10); g.translate(fx + (1 - e) * (120 - 60 * i) * s, fy - (1 - e) * 420 * s); g.rotate((1 - e) * (acaso(i, 2) - 0.5) * 1.1); g.scale(1.25 - 0.25 * e + pousa, 1.25 - 0.25 * e - pousa); sombra(g, 14 * s, 6 * s, 0.25); ficha(g, f, i, -cw / 2, -ch / 2, cw, ch, m, 14 * s); g.restore();
  });
  // a frase digitada embaixo das imagens
  const ls = Array.from(k.texto), rapido = Math.min(0.045, Math.max(0.012, (d - 0.55 - cheia) / Math.max(1, ls.length))), foi = Math.floor(clamp01((u - cheia) / Math.max(0.01, rapido * ls.length)) * ls.length), corpo = cabe(g, k.texto || "a", m.texto, 600, w - 200 * s, 44 * s), ty = y + h - 66 * s;
  letra(g, corpo, m.texto, 600, "left"); g.fillStyle = m.tinta; const dito = ls.slice(0, foi).join(""); g.fillText(dito, x + 40 * s, ty);
  if (foi < ls.length || (u * 2) % 1 < 0.6) { g.fillStyle = m.marca; g.fillRect(x + 44 * s + g.measureText(dito).width, ty - corpo * 0.55, 4 * s, corpo * 1.1); }
  const pronto = ls.length > 0 && foi >= ls.length, bate = 1 + 0.16 * Math.sin(Math.PI * clamp01((u - cheia - rapido * ls.length) / 0.24)), r = 38 * s;
  g.save(); g.translate(x + w - 66 * s, ty); g.scale(bate, bate); g.fillStyle = pronto ? m.marca : cor(m.tinta, 0.18); caixa(g, -r, -r, r * 2, r * 2, 20 * s); g.fill(); g.strokeStyle = claro(m.marca) && pronto ? m.tinta : "#fff"; g.lineWidth = 6 * s; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(0, 15 * s); g.lineTo(0, -15 * s); g.moveTo(-13 * s, -2 * s); g.lineTo(0, -15 * s); g.lineTo(13 * s, -2 * s); g.stroke(); g.restore();
  g.restore();
  g.drawImage(c.pessoa, dx, dy, W, H);
};

/** A sala some e vira uma tela do cliente numa janela; a pessoa desce para a frente dela, como num fundo verde. */
export const tela: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), largo = W > H, p = passa(u, 0.12, 0.34, "saida") * (1 - passa(u, d - 0.3, 0.3, "entrada")); if (p < 0.002) return comum(c);
  const f = k.fichas.find(x => x.imagem), linhas = k.fichas.filter(x => x.texto && !x.imagem).slice(0, 5);
  comum(c); g.save(); g.globalAlpha = clamp01(p * 1.6);
  const l = g.createLinearGradient(0, 0, W * 0.4, H); l.addColorStop(0, m.marca); l.addColorStop(1, m.noite); g.fillStyle = l; g.fillRect(0, 0, W, H);
  const w = largo ? W * 0.62 : W * 0.93, h = largo ? H * 0.84 : H * 0.6, x = largo ? W * 0.045 : (W - w) / 2, y = (largo ? H * 0.08 : H * 0.085) + (1 - p) * 90 * s, topo = 62 * s;
  g.translate(x + w / 2, y + h / 2); g.scale(1.08 - 0.08 * p, 1.08 - 0.08 * p); g.translate(-x - w / 2, -y - h / 2);
  sombra(g, 60 * s, 26 * s, 0.4); g.fillStyle = "#fff"; caixa(g, x, y, w, h, 26 * s); g.fill(); semSombra(g); g.save(); caixa(g, x, y, w, h, 26 * s); g.clip();
  g.fillStyle = "#eceef1"; g.fillRect(x, y, w, topo); ["#ff5f57", "#febc2e", "#28c840"].forEach((t, i) => { g.fillStyle = t; g.beginPath(); g.arc(x + (36 + i * 32) * s, y + topo / 2, 9 * s, 0, TAU); g.fill(); });
  if (k.apoio) { letra(g, cabe(g, k.apoio, m.texto, 600, w - 300 * s, 28 * s), m.texto, 600); g.fillStyle = "#4b5059"; g.fillText(k.apoio, x + w / 2, y + topo / 2 + 1); }
  if (f?.imagem) {
    // a página do cliente anda devagar para cima, como quem rola
    const iw = w, ih = (f.imagem.naturalHeight / f.imagem.naturalWidth) * iw, sobra = Math.max(0, ih - (h - topo)); if (ih < h - topo) enche(g, f.imagem, x, y + topo, w, h - topo); else g.drawImage(f.imagem, x, y + topo - Math.min(sobra, 240 * s) * passa(u, 0.45, Math.max(0.6, d - 0.8), "meio"), iw, ih);
  } else {
    const larg = largo ? w * 0.62 : w - 100 * s, tx = x + 50 * s; let ty = y + topo + 80 * s;
    if (k.texto) { const ls = quebra(k.texto, k.texto.length > 18 ? 2 : 1), corpo = Math.min(...ls.map(t => cabe(g, t, m.titulo, 800, larg, 84 * s))); letra(g, corpo, m.titulo, 800, "left"); g.fillStyle = m.tinta; ls.forEach(t => { g.fillText(t, tx, ty); ty += corpo * 1.1; }); ty += 26 * s; }
    linhas.forEach((it, i) => { const e = passa(u, 0.42 + i * 0.12, 0.24, "saida"); if (e <= 0) return; g.save(); g.globalAlpha *= e; g.translate(0, (1 - e) * 26 * s); g.fillStyle = i ? "#f4f5f7" : cor(m.marca, 0.14); caixa(g, tx, ty + i * 98 * s, larg, 82 * s, 20 * s); g.fill(); g.fillStyle = m.marca; g.beginPath(); g.arc(tx + 42 * s, ty + i * 98 * s + 41 * s, 13 * s, 0, TAU); g.fill(); letra(g, cabe(g, it.texto, m.texto, 600, larg - 110 * s, 38 * s), m.texto, 600, "left"); g.fillStyle = m.tinta; g.fillText(it.texto, tx + 76 * s, ty + i * 98 * s + 43 * s); g.restore(); });
  }
  g.restore(); g.restore();
  // ela encolhe para a frente da janela: o meio embaixo (em pé) ou a direita (deitado), sempre encostada no pé do quadro
  const b = encosta(c), solta2 = !b.esq && !b.dir, e = mistura(1, solta2 ? (largo ? 0.92 : 0.8) : 1, p), alvo = largo ? (b.esq ? cab.x : Math.max(cab.x, W * 0.8)) : solta2 ? W / 2 : cab.x, tx = mistura(cab.x, alvo, p), ty = mistura(cab.topo, Math.max(cab.topo, H * (largo ? 0.24 : 0.5)), p);
  g.save(); if (p > 0.6) sombra(g, 40 * s, 10 * s, 0.35); g.drawImage(c.pessoa, tx - cab.x * e, ty - cab.topo * e, W * e, H * e); g.restore();
};

/** A gravação encolhe para dentro de um cartão com cantos, e a cabeça e as mãos continuam saindo dele. */
export const moldura: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), p = passa(u, 0, 0.4, "saida") * (1 - passa(u, d - 0.32, 0.32, "entrada")); if (p < 0.002) return comum(c);
  const largo = W > H, z = mistura(1, largo ? 0.84 : 0.86, p), px = cab.x, py = H * 0.5, sobe = largo ? 40 * S(c) : -Math.max(0, cab.topo - H * 0.2) * 0.75, X = (x: number) => mistura(0, W / 2 - px, p) + px + (x - px) * z, Y = (y: number) => py + (y - py) * z + sobe * p;
  // atrás, a própria sala, fora de foco e escura
  borrado(c, g, c.vazio(), 46 * s * p, 2); escuro(c, 0.5 * p);
  const lado = largo ? Math.min(W * 0.36, cab.l * 1.9) : Math.min(W * 0.5, cab.l * 1.62), a = { x0: X(mistura(0, Math.max(0, cab.x - lado), p)), x1: X(mistura(W, Math.min(W, cab.x + lado), p)), y0: Y(mistura(0, cab.topo + cab.a * (largo ? 0.2 : 0.34), p)), y1: Y(H) - (largo ? 30 : 0) * s * p }, w = a.x1 - a.x0, h = a.y1 - a.y0, r = 44 * s * p;
  g.save(); sombra(g, 70 * s * p, 24 * s * p, 0.55); g.fillStyle = "#000"; caixa(g, a.x0, a.y0, w, h, r); g.fill(); semSombra(g); caixa(g, a.x0, a.y0, w, h, r); g.clip(); g.drawImage(c.fundo, X(0), Y(0), W * z, H * z);
  const v = g.createLinearGradient(0, a.y1 - h * 0.42, 0, a.y1); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(0,0,0,${(0.7 * p).toFixed(2)})`); g.fillStyle = v; g.fillRect(a.x0, a.y0, w, h); g.restore();
  g.save(); g.globalAlpha = p; g.lineWidth = 3 * s; g.strokeStyle = "rgba(255,255,255,.45)"; caixa(g, a.x0, a.y0, w, h, r); g.stroke(); g.restore();
  // o que sai do cartão: a pessoa inteira em cima, sumindo aos poucos até o meio do peito
  const f = c.folha(1), j = f.ctx; j.drawImage(c.pessoa, X(0), Y(0), W * z, H * z); const de = Y(cab.topo + cab.a * 1.15), ate = Y(cab.topo + cab.a * 2.3), q = j.createLinearGradient(0, de, 0, ate); q.addColorStop(0, "#000"); q.addColorStop(1, `rgba(0,0,0,${(1 - p).toFixed(3)})`); j.globalCompositeOperation = "destination-in"; j.fillStyle = q; j.fillRect(0, 0, W, H); g.drawImage(f.tela, 0, 0, W, H);
  // a interface de um vídeo publicado, sem a marca de rede nenhuma
  const ic = (i: number, faz: () => void) => { const e = passa(u, 0.34 + i * 0.09, 0.24, "mola") * p; if (e <= 0) return; g.save(); g.globalAlpha = clamp01(e); g.translate(a.x1 - 56 * s, a.y1 - (330 - i * 88) * s); g.scale(e * s, e * s); g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineJoin = g.lineCap = "round"; g.beginPath(); faz(); g.stroke(); g.restore(); };
  ic(0, () => { g.moveTo(0, 22); g.bezierCurveTo(-40, -6, -22, -34, 0, -14); g.bezierCurveTo(22, -34, 40, -6, 0, 22); }); ic(1, () => { g.arc(0, 0, 22, 0.75 * Math.PI, 2.55 * Math.PI); g.lineTo(-22, 22); g.closePath(); }); ic(2, () => { g.moveTo(-24, -18); g.lineTo(26, -22); g.lineTo(4, 24); g.lineTo(-4, 0); g.closePath(); g.moveTo(-4, 0); g.lineTo(26, -22); });
  const e = passa(u, 0.42, 0.3, "saida") * p; g.save(); g.globalAlpha = e; if (k.texto) { letra(g, cabe(g, k.texto, m.texto, 700, w - 190 * s, 34 * s), m.texto, 700, "left"); g.fillStyle = "#fff"; g.fillText(k.texto, a.x0 + 40 * s, a.y1 - 96 * s); } if (k.apoio) { letra(g, cabe(g, k.apoio, m.texto, 500, w - 190 * s, 28 * s), m.texto, 500, "left"); g.fillStyle = "rgba(255,255,255,.85)"; g.fillText(k.apoio, a.x0 + 40 * s, a.y1 - 56 * s); }
  g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(a.x0 + 40 * s, a.y1 - 26 * s, w - 80 * s, 4 * s); g.fillStyle = "#fff"; g.fillRect(a.x0 + 40 * s, a.y1 - 26 * s, (w - 80 * s) * clamp01(u / d), 4 * s); g.restore();
};

/** A câmera recua: a gravação era uma janela, com os passos sendo conferidos ao lado, a trilha enchendo e a conta até o fim. */
export const recuo: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d } = c, s = S(c), largo = W > H, p = passa(u, 0, 0.45, "saida") * (1 - passa(u, d - 0.32, 0.32, "entrada")); if (p < 0.002) return comum(c);
  const passos = k.itens.slice(0, 5), t0 = 0.4, t1 = Math.max(t0 + 0.4, d - 0.62), conta = clamp01((u - t0) / (t1 - t0)), pronto = passa(u, t1, 0.2, "saida"), verde = "#23a25a";
  g.fillStyle = m.papel; g.fillRect(0, 0, W, H);
  const z = mistura(1, largo ? 0.56 : 0.6, p), vw = W * z, vh = H * z, x = mistura(0, largo ? W * 0.39 : W * 0.345, p), y = mistura(0, largo ? H * 0.17 : H * 0.2, p), barra = 58 * s * p, pe = 118 * s * p, r = 26 * s * p;
  g.save(); sombra(g, 60 * s * p, 22 * s * p, 0.28); g.fillStyle = "#fff"; caixa(g, x, y - barra, vw, vh + barra + pe, r); g.fill(); semSombra(g); caixa(g, x, y - barra, vw, vh + barra + pe, r); g.clip(); g.drawImage(c.fundo, x, y, vw, vh); g.globalAlpha = p;
  [0, 1, 2].forEach(i => { g.fillStyle = "#d3d5da"; g.beginPath(); g.arc(x + (30 + i * 26) * s, y - barra / 2, 8 * s, 0, TAU); g.fill(); }); if (k.texto) { letra(g, cabe(g, k.texto, m.texto, 600, vw - 240 * s, 26 * s), m.texto, 600); g.fillStyle = "#4b5059"; g.fillText(k.texto, x + vw / 2, y - barra / 2); }
  // a trilha: pedaços que enchem com a onda da voz
  const tx = x + 26 * s, tw = vw - 52 * s, ty = y + vh + 34 * s, th = 52 * s; g.fillStyle = "#eceef1"; caixa(g, tx, ty, tw, th, 10 * s); g.fill(); g.save(); g.beginPath(); g.rect(tx, ty, tw * conta, th); g.clip(); g.fillStyle = m.marca; caixa(g, tx, ty, tw, th, 10 * s); g.fill(); if (pronto > 0) { g.globalAlpha = pronto * p; g.fillStyle = verde; g.fill(); g.globalAlpha = p; }
  g.fillStyle = claro(m.marca) ? cor(m.tinta, 0.55) : "rgba(255,255,255,.65)"; for (let i = 0; i < tw / (9 * s); i++) { const a = th * (0.18 + 0.6 * acaso(i, 4)); g.fillRect(tx + i * 9 * s, ty + (th - a) / 2, 4 * s, a); } g.restore(); g.fillStyle = "#fff"; [0.27, 0.52, 0.8].forEach(q => g.fillRect(tx + tw * q, ty, 4 * s, th)); g.fillStyle = m.tinta; if (conta > 0 && conta < 1) g.fillRect(tx + tw * conta - 2 * s, ty - 12 * s, 4 * s, th + 24 * s); g.restore();
  if (pronto > 0) { g.save(); g.globalAlpha = pronto * p; g.strokeStyle = verde; g.lineWidth = 6 * s; caixa(g, x, y - barra, vw, vh + barra + pe, r); g.stroke(); g.restore(); }
  // o painel dos passos, encostado na janela
  if (passos.length) {
    const e = passa(u, 0.2, 0.36, "saida") * p, w = largo ? W * 0.31 : W * 0.5, lh = 70 * s, ph = passos.length * lh + (k.apoio ? 96 : 44) * s, ax = (largo ? W * 0.06 : W * 0.045) - (1 - e) * 120 * s, ay = largo ? H * 0.42 : H * 0.42; g.save(); g.globalAlpha = e; sombra(g, 44 * s, 16 * s, 0.22); g.fillStyle = "#fff"; caixa(g, ax, ay, w, ph, 24 * s); g.fill(); semSombra(g);
    if (k.apoio) { letra(g, cabe(g, k.apoio, m.texto, 700, w - 60 * s, 30 * s), m.texto, 700, "left"); g.fillStyle = m.tinta; g.fillText(k.apoio, ax + 30 * s, ay + 44 * s); g.fillStyle = "#eceef1"; g.fillRect(ax + 30 * s, ay + 74 * s, w - 60 * s, 4 * s); g.fillStyle = m.marca; g.fillRect(ax + 30 * s, ay + 74 * s, (w - 60 * s) * conta, 4 * s); }
    passos.forEach((t, i) => { const feito = passa(u, t0 + ((i + 0.7) / passos.length) * (t1 - t0), 0.18, "mola"), yy = ay + (k.apoio ? 92 : 22) * s + (i + 0.5) * lh, cx = ax + 46 * s; g.globalAlpha = e * (feito > 0 ? 1 : 0.4); g.lineWidth = 4 * s; if (feito > 0) { g.fillStyle = verde; g.beginPath(); g.arc(cx, yy, 17 * s * feito, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(cx - 7 * s, yy); g.lineTo(cx - 2 * s, yy + 6 * s); g.lineTo(cx + 8 * s, yy - 6 * s); g.stroke(); } else { g.strokeStyle = "#9aa0ab"; g.beginPath(); g.arc(cx, yy, 14 * s, u * 9, u * 9 + TAU * 0.7); g.stroke(); } letra(g, cabe(g, t, m.texto, 600, w - 110 * s, 31 * s), m.texto, 600, "left"); g.fillStyle = m.tinta; g.fillText(t, ax + 78 * s, yy + 1); }); g.restore();
  }
  // a conta, com os números rolando
  const e = passa(u, 0.3, 0.3, "saida") * p, corpo = (largo ? 190 : 170) * s; g.save(); g.globalAlpha = e; letra(g, corpo, m.titulo, 800, "left"); g.fillStyle = m.tinta; const n = `${Math.round(conta * 100)}%`; g.fillText(n, largo ? W * 0.06 : W * 0.045, largo ? H * 0.27 : H * 0.13); g.restore();
};

/* ---- à mão ---- */

/** Colagem: a pessoa vira um adesivo de contorno branco sobre papéis rasgados e riscos, com a palavra em letras recortadas. */
export const colagem: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), largo = W > H, p = passa(u, 0, 0.14, "saida") * (1 - passa(u, d - 0.18, 0.18, "saida")); if (p <= 0) return;
  const v = Math.floor(u * 8), dy = largo ? desce(c, 0.2) * p : desce(c, 0.33) * p, jx = (acaso(v, 1) - 0.5) * 5 * s, jy = (acaso(v, 2) - 0.5) * 5 * s;
  g.save(); g.globalAlpha = p; g.fillStyle = m.papel; g.fillRect(0, 0, W, H); g.strokeStyle = cor(m.tinta, 0.08); g.lineWidth = 2 * s; for (let i = 0; i < Math.max(W, H) / (90 * s); i++) { g.beginPath(); g.moveTo(i * 90 * s, 0); g.lineTo(i * 90 * s, H); g.moveTo(0, i * 90 * s); g.lineTo(W, i * 90 * s); g.stroke(); }
  // os papéis rasgados: a beirada é sorteada uma vez e não ferve
  const rasgo = (x: number, y: number, w: number, h: number, tom: string, n: number, quando: number) => { const e = passa(u, quando, 0.16, "saida"); if (e <= 0) return; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((acaso(n, 1) - 0.5) * 0.14 + (1 - e) * 0.2); g.scale(1.3 - 0.3 * e, 1.3 - 0.3 * e); g.beginPath(); for (let i = 0; i < 48; i++) { const q = i / 12, t = q % 1, l = Math.floor(q), f = (acaso(i, n) - 0.5) * 22 * s; const [a, b] = l === 0 ? [-w / 2 + w * t, -h / 2 + f] : l === 1 ? [w / 2 + f, -h / 2 + h * t] : l === 2 ? [w / 2 - w * t, h / 2 + f] : [-w / 2 + f, h / 2 - h * t]; if (i) g.lineTo(a, b); else g.moveTo(a, b); } g.closePath(); sombra(g, 16 * s, 8 * s, 0.22); g.fillStyle = "#fff"; g.fill(); semSombra(g); g.scale(0.97, 0.965); g.fillStyle = tom; g.fill(); g.restore(); };
  rasgo(W * 0.52, H * 0.3, W * 0.56, H * 0.28, m.marca, 3, 0); rasgo(-W * 0.08, H * 0.52, W * 0.5, H * 0.3, cor(m.marca, 0.25), 7, 0.05);
  // os riscos de giz de cera, que fervem
  g.lineCap = g.lineJoin = "round"; const risco = (x: number, y: number, w: number, h: number, tom: string, n: number, grosso: number) => { const pts = Array.from({ length: 26 }, (_, i) => [i / 25, i % 2 ? 0.05 + 0.1 * acaso(i, n) : 0.9 + 0.1 * acaso(i, n + 1)] as const); g.save(); g.translate(x, y); g.scale(1, h / w); g.strokeStyle = tom; g.lineWidth = grosso * s; traco(g, pts, 0, 0, w, passa(u, 0.08 + n * 0.02, 0.4, "meio"), v, 9 * s); g.restore(); };
  risco(W * 0.06, H * 0.05, W * 0.8, H * 0.2, cor(m.marca, 0.35), 1, 13); risco(W * 0.7, H * 0.36, W * 0.27, H * 0.13, m.tinta, 4, 9); risco(W * 0.06, H * 0.6, W * 0.2, H * 0.09, "#e0405e", 6, 9);
  g.strokeStyle = m.tinta; g.lineWidth = 6 * s; for (const [x, y] of [[0.08, 0.36], [0.92, 0.55], [0.1, 0.74]] as const) { traco(g, [[0, 0], [1, 1]], x * W - 18 * s, y * H - 18 * s, 36 * s, 1, v, 4 * s); traco(g, [[1, 0], [0, 1]], x * W - 18 * s, y * H - 18 * s, 36 * s, 1, v + 3, 4 * s); }
  // ela: sombra, contorno branco, e por cima a gravação
  g.save(); sombra(g, 26 * s, 14 * s, 0.4); poeMeia(c, g, gorda(c, 3, 15 * s, "#ffffff"), jx, dy + jy); g.restore(); g.drawImage(c.pessoa, jx, dy + jy, W, H);
  // a palavra, letra por letra, cada uma num papel
  const ls = Array.from((k.texto || "").trim()), n = ls.filter(x => x !== " ").length;
  if (n) {
    const larg = largo ? W * 0.42 : W * 0.9, lado = Math.min(larg / ls.length, (largo ? 170 : 210) * s), x0 = largo ? W * 0.04 : (W - lado * ls.length) / 2, y = largo ? H * 0.2 : Math.max(lado * 0.8, Math.min(H * 0.15, (cab.topo + dy) * 0.5)), passo = Math.min(0.09, (d * 0.35) / n), tons = [m.marca, "#ffffff", "#f1d9d2", m.tinta], fams = [m.titulo, m.serifa, m.texto];
    ls.forEach((ch, i) => { const q = u - 0.12 - i * passo; if (ch === " " || q <= 0) return; const e = passa(q, 0, 0.14, "saida"), tom = tons[(i * 3) % 4]!; g.save(); g.translate(x0 + (i + 0.5) * lado, y + (acaso(i, 5) - 0.5) * lado * 0.16); g.rotate((acaso(i, 6) - 0.5) * 0.24 + (1 - e) * 0.5); g.scale(1.7 - 0.7 * e, 1.7 - 0.7 * e); sombra(g, 14 * s, 7 * s, 0.35); g.fillStyle = tom; g.fillRect(-lado * 0.46, -lado * 0.54, lado * 0.92, lado * 1.08); semSombra(g); letra(g, cabe(g, ch, fams[i % 3]!, 800, lado * 0.7, lado * 0.86), fams[i % 3]!, 800); g.fillStyle = claro(tom) ? (i % 3 === 1 ? "#c81e3c" : m.tinta) : "#fff"; g.fillText(ch, 0, lado * 0.04); g.restore(); });
    const volta = passa(u, 0.12 + ls.length * passo + 0.12, 0.34, "meio"), rx = (lado * ls.length) / 2 + 26 * s, ry = lado * 0.78; g.strokeStyle = "#c81e3c"; g.lineWidth = 7 * s; g.save(); g.translate(x0 + (lado * ls.length) / 2, y); traco(g, Array.from({ length: 41 }, (_, i) => { const a = -2.2 + (i / 40) * TAU * 1.06; return [Math.cos(a) * rx * (1 + i * 0.0012), Math.sin(a) * ry * (1 + i * 0.002)] as const; }), 0, 0, 1, volta, v, 3 * s); g.restore();
  }
  g.restore();
};

type Pontos = readonly (readonly [number, number])[];
const arco = (x: number, y: number, r: number, de: number, ate: number, n = 16): Pontos => Array.from({ length: n + 1 }, (_, i) => { const a = de + ((ate - de) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const; });
/** os desenhos de giz, num quadrado de 0 a 1: cada um é uma lista de traços, na ordem em que a mão os faria */
export const NOMES_DOS_DESENHOS = ["coracao", "estrela", "lampada", "raio", "relogio", "dinheiro", "seta", "certo", "errado", "casa", "balao", "camera"] as const;
export type Desenho = (typeof NOMES_DOS_DESENHOS)[number];
export const DESENHOS: Record<Desenho, Pontos[]> = {
  coracao: [[[0.5, 0.92], [0.2, 0.62], [0.06, 0.38], [0.12, 0.16], [0.3, 0.1], [0.44, 0.18], [0.5, 0.32], [0.56, 0.18], [0.7, 0.1], [0.88, 0.16], [0.94, 0.38], [0.8, 0.62], [0.5, 0.92]]],
  estrela: [Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.2 : 0.48; return [0.5 + Math.cos(a) * r, 0.52 + Math.sin(a) * r] as const; })],
  lampada: [arco(0.5, 0.4, 0.32, Math.PI * 0.72, Math.PI * 2.28), [[0.3, 0.66], [0.36, 0.78], [0.64, 0.78], [0.7, 0.66]], [[0.38, 0.88], [0.62, 0.88]], [[0.4, 0.42], [0.46, 0.54], [0.54, 0.42], [0.6, 0.54]]],
  raio: [[[0.6, 0.04], [0.22, 0.56], [0.48, 0.56], [0.36, 0.96], [0.8, 0.4], [0.52, 0.4], [0.6, 0.04]]],
  relogio: [arco(0.5, 0.5, 0.44, -Math.PI / 2, Math.PI * 1.5, 24), [[0.5, 0.5], [0.5, 0.2]], [[0.5, 0.5], [0.7, 0.6]]],
  dinheiro: [arco(0.5, 0.5, 0.44, -Math.PI / 2, Math.PI * 1.5, 24), [[0.66, 0.34], [0.5, 0.27], [0.36, 0.36], [0.42, 0.48], [0.6, 0.54], [0.64, 0.66], [0.5, 0.74], [0.33, 0.66]], [[0.5, 0.18], [0.5, 0.83]]],
  seta: [[[0.08, 0.86], [0.2, 0.5], [0.48, 0.3], [0.88, 0.24]], [[0.66, 0.06], [0.9, 0.24], [0.72, 0.46]]],
  certo: [[[0.08, 0.54], [0.36, 0.84], [0.94, 0.14]]],
  errado: [[[0.12, 0.12], [0.88, 0.88]], [[0.88, 0.12], [0.12, 0.88]]],
  casa: [[[0.06, 0.5], [0.5, 0.1], [0.94, 0.5]], [[0.18, 0.42], [0.18, 0.92], [0.82, 0.92], [0.82, 0.42]], [[0.42, 0.92], [0.42, 0.64], [0.6, 0.64], [0.6, 0.92]]],
  balao: [[[0.24, 0.72], [0.1, 0.94], [0.44, 0.76], [0.72, 0.76], [0.92, 0.6], [0.92, 0.28], [0.72, 0.1], [0.28, 0.1], [0.08, 0.28], [0.08, 0.58], [0.24, 0.72]]],
  camera: [[[0.06, 0.24], [0.66, 0.24], [0.66, 0.78], [0.06, 0.78], [0.06, 0.24]], [[0.66, 0.46], [0.94, 0.28], [0.94, 0.74], [0.66, 0.56]]],
};

/** A sala escurece, um contorno de giz ferve em volta da pessoa e os desenhos do que ela diz se fazem dos dois lados. */
export const giz: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), largo = W > H, p = passa(u, 0, 0.2, "saida") * (1 - passa(u, d - 0.24, 0.24, "saida")), v = Math.floor(u * 8); if (p <= 0) return;
  escuro(c, 0.66 * p, "22,32,36");
  // o anel do giz: a silhueta gorda menos a silhueta um pouco menos gorda, cada uma torta para um lado que muda 8 vezes por segundo
  const jx = (acaso(v, 1) - 0.5) * 7 * s, jy = (acaso(v, 2) - 0.5) * 7 * s, f = c.folha(5), j = f.ctx; poeMeia(c, j, gorda(c, 3, 25 * s, "#f6f4ee"), jx, jy); j.globalCompositeOperation = "destination-out"; poeMeia(c, j, gorda(c, 4, 12 * s, "#000"), -jx * 0.4, -jy * 0.4);
  // o grão: falhas pequenas, novas a cada traço
  j.fillStyle = "#000"; for (let i = 0; i < 1500; i++) { j.globalAlpha = 0.35 + 0.5 * acaso(i, v + 9); j.fillRect(acaso(i, v) * W, acaso(i, v + 50) * H, (4 + 16 * acaso(i, 3)) * s, (2 + 5 * acaso(i, 4)) * s); }
  j.globalAlpha = 1; j.globalCompositeOperation = "source-over"; g.save(); g.globalAlpha = p; g.drawImage(f.tela, 0, 0, W, H); g.restore(); elaPorCima(c);
  const lado = (largo ? 230 : 250) * s, lugares: [number, number][] = largo ? [[0.17, 0.26], [0.83, 0.26], [0.13, 0.62], [0.87, 0.62]] : [[0.16, Math.max(0.08, cab.topo / H - 0.04)], [0.84, Math.max(0.08, cab.topo / H - 0.04)], [0.5, Math.max(0.055, cab.topo / H - 0.13)], [0.86, cab.topo / H + 0.2]];
  const fs = k.fichas.slice(0, 4), passo = Math.min(0.4, (d * 0.45) / Math.max(1, fs.length)); g.save(); g.globalAlpha = p; g.lineCap = g.lineJoin = "round";
  fs.forEach((it, i) => {
    const q = u - 0.16 - i * passo; if (q <= 0) return; const des: Pontos[] | undefined = DESENHOS[it.desenho as Desenho], [lx, ly] = lugares[i]!, x = lx * W - lado / 2, y = ly * H - lado / 2, tom = i % 2 ? "#f6f4ee" : acesa(m.marca);
    if (des) { const cada = 0.34 / des.length; for (const [n, grosso] of [[0, 12], [1, 7]] as const) { g.strokeStyle = tom; g.globalAlpha = p * (n ? 0.6 : 0.95); g.lineWidth = grosso * s; des.forEach((t, w) => traco(g, t, x, y, lado, (q - w * cada) / cada, v + n * 17, (n ? 12 : 6) * s)); } }
    if (it.texto) { const e = passa(q, des ? 0.3 : 0, 0.26, "saida"), corpo = cabe(g, it.texto, m.mao, 700, lado * 1.35, des ? 62 * s : 100 * s), ty = des ? y + lado + corpo * 0.5 : ly * H; letra(g, corpo, m.mao, 700); const lw = g.measureText(it.texto).width; g.save(); g.globalAlpha = p; g.beginPath(); g.rect(lx * W - lw / 2 - 12, ty - corpo, (lw + 24) * e, corpo * 2); g.clip(); g.fillStyle = "#f6f4ee"; g.translate(lx * W, ty); g.rotate((acaso(v, i) - 0.5) * 0.02); g.fillText(it.texto, 0, 0); g.restore(); }
  });
  g.restore();
};

/* ---- atrás da cabeça ---- */

/** Um gráfico se desenha na parede atrás da pessoa: a linha corre branca e, na virada, acende na cor da marca com a etiqueta. */
export const grafico: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), largo = W > H, p = passa(u, 0, 0.24, "saida") * (1 - passa(u, d - 0.26, 0.26, "saida")), fs = k.fichas.filter(f => f.valor !== null); if (p <= 0 || fs.length < 2) return elaPorCima(c);
  escuro(c, 0.58 * p); const vs = fs.map(f => f.valor!), min = Math.min(...vs), max = Math.max(...vs), n = vs.length, x0 = W * 0.09, x1 = W * 0.91, y1 = largo ? H * 0.2 : Math.max(H * 0.13, cab.topo * 0.62), y0 = Math.min(H * 0.72, cab.topo + cab.a * (largo ? 1.1 : 0.75));
  const P = vs.map((q, i) => [x0 + ((x1 - x0) * i) / (n - 1), y0 - ((q - min) / Math.max(1e-6, max - min)) * (y0 - y1)] as const);
  // a virada: o ponto de onde sai a maior subida
  let vira = 0; for (let i = 1; i < n; i++) if (vs[i]! - vs[i - 1]! > vs[vira + 1]! - vs[vira]!) vira = i - 1;
  // e volta até onde ela começou: um degrau de metade dela já é a mesma subida
  while (vira > 0 && vs[vira]! - vs[vira - 1]! > (vs[vira + 1]! - vs[vira]!) * 0.5) vira--;
  const corre = passa(u, 0.12, Math.max(0.5, Math.min(1.1, d - 0.7)), "meio") * (n - 1), ponto = (t: number) => { const i = Math.min(n - 2, Math.floor(t)), f = t - i; return [mistura(P[i]![0], P[i + 1]![0], f), mistura(P[i]![1], P[i + 1]![1], f)] as const; }, forte = acesa(m.marca);
  g.save(); g.globalAlpha = p; g.lineCap = g.lineJoin = "round";
  fs.forEach((f, i) => { const on = corre >= i - 0.05; g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(P[i]![0], y1 - 40 * s); g.lineTo(P[i]![0], y0 + 60 * s); g.stroke(); if (f.texto) { letra(g, cabe(g, f.texto, m.texto, 700, ((x1 - x0) / n) * 0.92, 32 * s), m.texto, 700); g.fillStyle = `rgba(255,255,255,${on ? 0.95 : 0.4})`; g.fillText(f.texto, P[i]![0], y1 - 84 * s); } });
  const linha = (de: number, ate: number) => { g.beginPath(); g.moveTo(...ponto(de)); for (let i = Math.floor(de) + 1; i < ate; i++) g.lineTo(P[i]![0], P[i]![1]); g.lineTo(...ponto(ate)); };
  if (corre > 0) { g.strokeStyle = "#fff"; g.lineWidth = 7 * s; linha(0, Math.min(corre, Math.max(vira, 0.001))); g.stroke(); }
  if (corre > vira) {
    const [ax, ay] = ponto(corre); linha(vira, corre); g.lineTo(ax, y0 + 200 * s); g.lineTo(P[vira]![0], y0 + 200 * s); g.closePath(); const l = g.createLinearGradient(0, y1, 0, y0 + 200 * s); l.addColorStop(0, cor(forte, 0.55)); l.addColorStop(1, cor(forte, 0)); g.fillStyle = l; g.fill();
    g.strokeStyle = forte; g.lineWidth = 11 * s; g.shadowColor = forte; g.shadowBlur = 26 * s * g.getTransform().a; linha(vira, corre); g.stroke(); semSombra(g);
  }
  P.forEach(([x, y], i) => { if (corre < i) return; g.fillStyle = i > vira ? forte : "#fff"; g.beginPath(); g.arc(x, y, 11 * s, 0, TAU); g.fill(); });
  if (corre > 0 && corre < n - 1) { const [ax, ay] = ponto(corre), b = g.createRadialGradient(ax, ay, 0, ax, ay, 60 * s); b.addColorStop(0, "rgba(255,255,255,.95)"); b.addColorStop(0.3, cor(forte, 0.6)); b.addColorStop(1, cor(forte, 0)); g.fillStyle = b; g.beginPath(); g.arc(ax, ay, 60 * s, 0, TAU); g.fill(); }
  const desde = u - 0.12 - Math.max(0.5, Math.min(1.1, d - 0.7)); if (desde > 0) { const q = (desde * 1.3) % 1; g.strokeStyle = cor(forte, 1 - q); g.lineWidth = 5 * s; g.beginPath(); g.arc(P[n - 1]![0], P[n - 1]![1], (14 + 50 * q) * s, 0, TAU); g.stroke(); }
  g.restore(); elaPorCima(c);
  // a etiqueta fica na frente, para ser lida
  const e = passa(u - 0.12, Math.max(0.2, ((vira + 0.3) / (n - 1)) * 0.8), 0.28, "mola") * p; if (k.texto && e > 0) { g.save(); const corpo = cabe(g, k.texto, m.titulo, 800, W * 0.4, 46 * s); letra(g, corpo, m.titulo, 800); const w = g.measureText(k.texto).width + 60 * s, h = corpo * 1.8, perto = (q: number) => Math.min(W - w / 2 - 30 * s, Math.max(w / 2 + 30 * s, q)), tapa = Math.abs(perto(P[vira]![0]) - cab.x) < (cab.l + w) / 2, emCima = cab.topo - h * 0.8, cabeEmCima = emCima > y1 - 10 * s, x = tapa && !cabeEmCima ? perto(cab.x - (cab.l + w) / 2 - 30 * s) : perto(P[vira]![0]), y = tapa && cabeEmCima ? Math.min(emCima, P[vira]![1] - 170 * s) : Math.max(y1 + 10 * s, P[vira]![1] - 170 * s); g.globalAlpha = clamp01(e); g.setLineDash([8 * s, 8 * s]); g.strokeStyle = forte; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x + Math.max(-w / 2, Math.min(w / 2, P[vira]![0] - x)), y + h / 2); g.lineTo(P[vira]![0], P[vira]![1]); g.stroke(); g.setLineDash([]); g.translate(x, y); g.scale(e, e); g.fillStyle = m.marca; caixa(g, -w / 2, -h / 2, w, h, h / 2); g.fill(); g.fillStyle = claro(m.marca) ? m.tinta : "#fff"; g.fillText(k.texto, 0, corpo * 0.05); g.restore(); }
};

/** Capa de revista: o nome enorme sobe de uma fresta atrás da cabeça, uma moldura fina se fecha e as chamadas entram. */
export const capa: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), largo = W > H, fim = 1 - passa(u, d - 0.26, 0.26, "saida"), p = passa(u, 0, 0.3, "saida") * fim; if (p <= 0) return;
  const t = (k.texto || "capa").toLocaleUpperCase("pt-BR"), corpo = cabe(g, t, m.serifa, 700, W * (largo ? 0.8 : 0.9), H * (largo ? 0.42 : 0.24)), alto = corpo * 0.72, margem = 44 * s;
  escuro(c, 0.24 * p); const base = Math.max(margem + 30 * s + alto, Math.min(cab.topo + cab.a * 0.3, H * 0.6));
  // cada letra sobe da mesma linha, uma logo depois da outra
  g.save(); g.globalAlpha = fim; g.beginPath(); g.rect(0, base - alto * 1.45, W, alto * 1.48); g.clip(); letra(g, corpo, m.serifa, 700, "left", "alphabetic"); g.fillStyle = "#fbf8f1"; let x = (W - g.measureText(t).width) / 2; const ls = Array.from(t); ls.forEach((ch, i) => { const e = passa(u, 0.04 + i * Math.min(0.05, 0.25 / ls.length), 0.42, "saida"); g.fillText(ch, x, base + (1 - e) * alto * 1.3); x += g.measureText(ch).width; }); g.restore();
  elaPorCima(c);
  const q = passa(u, 0.12, 0.55, "meio"), mw = W - margem * 2, mh = H - margem * 2, volta = 2 * (mw + mh); g.save(); g.globalAlpha = fim * 0.85; g.strokeStyle = "#fbf8f1"; g.lineWidth = 3 * s; g.setLineDash([volta * q, volta]); g.strokeRect(margem, margem, mw, mh); g.setLineDash([]); g.restore();
  // as chamadas: a 1ª embaixo à esquerda, a 2ª à direita, a 3ª outra vez à esquerda; por cima da roupa, nunca do rosto
  const chamadas = k.itens.slice(0, 3), larg = W * (largo ? 0.24 : 0.4), apoioY = H - margem - 60 * s; g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 16 * s * g.getTransform().a; g.fillStyle = "#fbf8f1";
  chamadas.forEach((txt, i) => { const e = passa(u, 0.42 + i * 0.12, 0.3, "saida"); if (e <= 0) return; const ls2 = quebra(txt, txt.length > 14 ? 2 : 1), cc = Math.min(...ls2.map(l => cabe(g, l, m.serifa, 700, larg, 58 * s))), dir = i === 1, xx = dir ? W - margem - 40 * s : margem + 40 * s, yy = H * (largo ? 0.62 : 0.74) + (i === 2 ? 170 : dir ? 70 : 0) * s; g.globalAlpha = e * fim; letra(g, cc, m.serifa, 700, dir ? "right" : "left"); ls2.forEach((l, z) => g.fillText(l, xx, yy + z * cc * 1.12 + (1 - e) * 24 * s)); g.fillRect(dir ? xx - 60 * s * e : xx, yy - cc * 0.9, 60 * s * e, 4 * s); });
  if (k.apoio && apoioY - 40 * s > cab.topo + cab.a * 1.05) { const e = passa(u, 0.5, 0.3, "saida"); g.globalAlpha = e * fim; letra(g, cabe(g, k.apoio, m.texto, 600, W * 0.8, 30 * s), m.texto, 600); g.fillText(k.apoio, W / 2, apoioY + 12 * s); } g.restore();
};

/** Um celular torto entra ao lado do rosto, atrás do ombro: a conversa chega, um reflexo passa pelo vidro e o botão é tocado. */
export const aparelho: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), p = passa(u, 0, 0.42, "mola") * (1 - passa(u, d - 0.28, 0.28, "entrada")); if (p <= 0) return;
  // do lado em que sobra mais parede
  const dir = W - (cab.x + cab.l / 2) >= cab.x - cab.l / 2 ? 1 : -1, sobra = dir > 0 ? W - (cab.x + cab.l / 2) : cab.x - cab.l / 2, w = Math.min(sobra * 0.86, cab.a * 1.5, H * 0.36), h = w * 2.02, cx = cab.x + dir * (cab.l / 2 + sobra * 0.5) + dir * (1 - p) * W * 0.5, cy = Math.max(h * 0.5 + 30 * s, Math.min(H - h * 0.4, cab.topo + cab.a * 0.2)), q = w / 330;
  g.save(); g.translate(cx, cy + Math.sin(u * 2.2) * 5 * s); g.rotate(dir * 0.06 * p); g.transform(1, dir * -0.07, 0, 1, 0, 0); g.scale(q, q); g.translate(-165, -333);
  g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 60 * s * g.getTransform().a; g.shadowOffsetX = dir * 14 * s; g.shadowOffsetY = 26 * s; g.fillStyle = "#07080b"; caixa(g, 0, 0, 330, 666, 52); g.fill(); g.shadowOffsetX = 0; semSombra(g); g.lineWidth = 3; g.strokeStyle = "#5b606b"; g.stroke();
  g.save(); caixa(g, 11, 11, 308, 644, 42); g.clip(); g.fillStyle = "#14171d"; g.fillRect(0, 0, 330, 666); g.fillStyle = "#07080b"; caixa(g, 116, 22, 98, 26, 13); g.fill();
  g.fillStyle = m.marca; g.beginPath(); g.arc(48, 88, 19, 0, TAU); g.fill(); letra(g, cabe(g, k.apoio || " ", m.texto, 700, 210, 22), m.texto, 700, "left"); g.fillStyle = "#fff"; g.fillText(k.apoio, 78, 89); g.fillStyle = "rgba(255,255,255,.09)"; g.fillRect(11, 122, 308, 2);
  // as mensagens, uma de cada lado, cada uma do tamanho do que diz
  const ms = k.itens.slice(0, 4), passo = Math.min(0.4, (d * 0.36) / Math.max(1, ms.length)); let y = 144;
  ms.forEach((txt, i) => { const e = passa(u, 0.3 + i * passo, 0.24, "saida"), ls = quebra(txt, Math.min(4, Math.max(1, Math.ceil(txt.length / 19)))), corpo = Math.min(...ls.map(l => cabe(g, l, m.texto, 600, 214, 23))); letra(g, corpo, m.texto, 600, "left"); const lw = Math.max(...ls.map(l => g.measureText(l).width)) + 34, alt = ls.length * corpo * 1.25 + 26, meu = i % 2 === 1, x = meu ? 303 - lw : 27; if (e > 0) { g.save(); g.globalAlpha = e; g.translate(0, (1 - e) * 26); g.fillStyle = meu ? m.marca : "#272c36"; caixa(g, x, y, lw, alt, 20); g.fill(); g.fillStyle = meu && claro(m.marca) ? m.tinta : "#fff"; ls.forEach((l, n) => g.fillText(l, x + 17, y + 13 + (n + 0.5) * corpo * 1.25)); g.restore(); } y += alt + 12; });
  if (k.texto) { const toca = u - (0.3 + ms.length * passo + 0.15), e = passa(toca, -0.15, 0.24, "saida"), aperta = 1 - 0.09 * Math.sin(Math.PI * clamp01((toca - 0.25) / 0.22)), feito = toca > 0.36; if (e > 0) { g.save(); g.globalAlpha = e; g.translate(165, Math.min(y + 32, 600)); g.scale(aperta, aperta); g.fillStyle = feito ? m.marca : "#fff"; caixa(g, -128, -29, 256, 58, 29); g.fill(); letra(g, cabe(g, k.texto, m.texto, 700, 216, 24), m.texto, 700); g.fillStyle = feito && !claro(m.marca) ? "#fff" : m.tinta; g.fillText(k.texto, 0, 1); if (toca > 0.2 && toca < 0.7) { g.globalAlpha = 1 - clamp01((toca - 0.2) / 0.5); g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.arc(50, 4, 14 + 60 * clamp01((toca - 0.2) / 0.5), 0, TAU); g.stroke(); } g.restore(); } }
  const bx = mistura(-260, 560, passa(u, 0.35, 0.6, "meio")), l = g.createLinearGradient(bx, 0, bx + 150, 60); l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(0.5, "rgba(255,255,255,.22)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, 330, 666); g.restore(); g.restore();
  elaPorCima(c);
};

/** Um quadro escuro em ângulo na parede, atrás da cabeça: os itens são conferidos um a um e a barra enche. */
export const quadro: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), its = k.itens.slice(0, 5), n = Math.max(1, its.length), p = passa(u, 0, 0.36, "saida") * (1 - passa(u, d - 0.26, 0.26, "entrada")); if (p <= 0) return;
  // em cima da cabeça quando cabe; senão, no lado em que sobra parede
  const linha = 88 * s, alto = (k.texto ? 124 : 70) * s + n * linha, cima = cab.topo > alto * 0.92 + 20 * s, esq = cab.x > W / 2, w = cima ? Math.min(W * 0.86, 940 * s) : Math.max(W * 0.26, (esq ? cab.x - cab.l * 0.62 : W - cab.x - cab.l * 0.62) - 50 * s), x = cima ? Math.max(30 * s, Math.min(W - w - 30 * s, cab.x - w / 2)) : esq ? 40 * s : W - w - 40 * s, y = cima ? Math.max(24 * s, cab.topo + 26 * s - alto) : Math.max(30 * s, cab.topo + cab.a * 0.5 - alto / 2), cor2 = acesa(m.marca);
  const passo = Math.min(0.5, Math.max(0.2, (d - 0.85) / n)), quando = (i: number) => 0.4 + i * passo, feitos = its.filter((_, i) => u >= quando(i)).length, barra = its.reduce((v, _, i) => v + passa(u, quando(i), 0.28, "saida"), 0) / n;
  g.save(); g.globalAlpha = clamp01(p * 1.3); g.translate(x + w / 2, y + alto / 2 - (1 - p) * 70 * s); g.transform(1, 0.022, 0, 1, 0, 0); g.scale(0.92 + 0.08 * p, 0.92 + 0.08 * p); g.translate(-w / 2, -alto / 2);
  sombra(g, 60 * s, 24 * s, 0.45); g.fillStyle = "rgba(24,26,31,.93)"; caixa(g, 0, 0, w, alto, 34 * s); g.fill(); semSombra(g); g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = 2 * s; g.stroke(); const topo = k.texto ? 104 * s : 50 * s;
  if (k.texto) { letra(g, cabe(g, k.texto, m.texto, 700, w - 220 * s, 34 * s), m.texto, 700, "left"); g.fillStyle = "rgba(255,255,255,.72)"; g.fillText(k.texto, 44 * s, 48 * s); letra(g, 30 * s, m.texto, 700, "right"); g.fillStyle = "#fff"; g.fillText(`${feitos}/${n}`, w - 44 * s, 48 * s); }
  g.fillStyle = "rgba(255,255,255,.15)"; caixa(g, 44 * s, topo - 22 * s, w - 88 * s, 7 * s, 4 * s); g.fill(); if (barra > 0) { g.fillStyle = cor2; caixa(g, 44 * s, topo - 22 * s, (w - 88 * s) * barra, 7 * s, 4 * s); g.fill(); }
  its.forEach((txt, i) => { const q = u - quando(i), on = passa(q, 0, 0.22, "mola"), vem = passa(u, 0.12 + i * 0.07, 0.24, "saida"), yy = topo + (i + 0.5) * linha, cx = 74 * s, r = 24 * s; g.save(); g.globalAlpha *= vem; g.lineWidth = 4 * s; if (on > 0) { g.fillStyle = cor2; g.beginPath(); g.arc(cx, yy, r * on, 0, TAU); g.fill(); g.strokeStyle = m.tinta; g.lineCap = g.lineJoin = "round"; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(cx - 10 * s, yy); g.lineTo(cx - 3 * s, yy + 8 * s); g.lineTo(cx + 11 * s, yy - 9 * s); g.stroke(); } else { g.strokeStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.arc(cx, yy, r, 0, TAU); g.stroke(); } letra(g, cabe(g, txt, m.titulo, 700, w - 170 * s, 48 * s), m.titulo, 700, "left"); g.fillStyle = on > 0 ? "#fff" : "rgba(255,255,255,.5)"; g.fillText(txt, 122 * s, yy + 2 * s); g.restore(); });
  g.restore(); elaPorCima(c);
};

/** Os que se compõem na parede da gravação: quando ela ocupa só uma parte do quadro, eles ficam dentro dela. */
export const NA_PAREDE: ReadonlySet<string> = new Set(["moldura", "recortes", "grafico", "recuo", "giz", "capa", "vidro", "aparelho", "quadro", "atravessa"]);
