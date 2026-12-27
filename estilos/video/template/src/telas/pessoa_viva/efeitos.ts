import { clamp01 } from "../../take/math";
import { passa } from "../letreiro";
import type { Cena, Tela2D } from "./quadros";

/* OS EFEITOS DA PESSOA VIVA: cada um é uma função que pinta um quadro a partir da cena (quadros.tsx) e do tempo `u`. Todos
   começam e terminam na gravação como ela é (menos `sopro`, em que a pessoa vai embora): dá para pôr no meio de uma fala. */

export const EFEITOS = [
  "selecao", "fila", "relogio", "teclado", "anel", "codigo", "parede", "mergulho", "comentario", "camadas", "rabisco",
  "corte", "etiquetas", "foco", "cedula", "audio", "manga", "aproxima", "jornal", "sopro",
] as const;
export type Efeito = (typeof EFEITOS)[number];
export const ehEfeito = (v: unknown): v is Efeito => (EFEITOS as readonly unknown[]).includes(v);

export type Tema = {
  marca: string; noite: string; papel: string; tinta: string;
  titulo: string; texto: string; mono: string; mao: string; serifa: string;
};
export type Campos = { texto: string; apoio: string; itens: string[]; numero: number | null };
type Pinta = (c: Cena, k: Campos, m: Tema) => void;
type Ctx = CanvasRenderingContext2D;

/* ---- ferramentas ---- */
const TAU = Math.PI * 2;
const acaso = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
const mola = (s: number, v = 15, m = 8) => (s <= 0 ? 0 : 1 - Math.exp(-m * s) * Math.cos(v * s));
/** entra em `dura` s, fica, sai nos últimos `volta` s */
const presenca = (c: Cena, entra: number, volta: number, atraso = 0) => passa(c.u, atraso, entra, "saida") * (1 - passa(c.u, c.d - volta, volta, "entrada"));
const poe = (c: Cena, t: Tela2D, x = 0, y = 0, k = 1, cx = 0, cy = 0) => c.ctx.drawImage(t, cx + (x - 0) - cx * k, cy + y - cy * k, c.W * k, c.H * k);
const rgb = (h: string): [number, number, number] => { const n = Number.parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const cor = (h: string, a: number) => `rgba(${rgb(h).join(",")},${a.toFixed(3)})`;
const claro = (h: string) => { const [r, g, b] = rgb(h); return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
const caixa = (g: Ctx, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
const letra = (g: Ctx, corpo: number, familia: string, peso = 700, alinha: CanvasTextAlign = "center", base: CanvasTextBaseline = "middle") => { g.font = `${peso} ${corpo.toFixed(1)}px ${familia}`; g.textAlign = alinha; g.textBaseline = base; };
/** o corpo em que `texto` cabe em `larg`, no máximo `max` */
const cabe = (g: Ctx, texto: string, familia: string, peso: number, larg: number, max: number) => { g.font = `${peso} 100px ${familia}`; return Math.min(max, (larg / Math.max(1, g.measureText(texto).width)) * 100); };
/** quebra em até `n` linhas de largura parecida */
const quebra = (texto: string, n: number) => {
  const ps = texto.trim().split(/\s+/), alvo = texto.length / n, ls: string[] = [""];
  for (const p of ps) { if (ls.at(-1) && ls.length < n && ls.at(-1)!.length + p.length / 2 > alvo) ls.push(""); ls[ls.length - 1] = `${ls.at(-1)} ${p}`.trim(); }
  return ls;
};
/** (o Safari não tem filtro no canvas) */
const temFiltro = (g: Ctx): boolean => "filter" in g;
/** fora de foco por `r` px: o filtro quando existe; no Safari, encolher e crescer */
const borrado = (c: Cena, g: Ctx, t: Tela2D, r: number, n: number) => {
  if (r < 0.5) return void g.drawImage(t, 0, 0, c.W, c.H);
  if (temFiltro(g)) { g.save(); g.filter = `blur(${((r * g.getTransform().a)).toFixed(1)}px)`; g.drawImage(t, 0, 0, c.W, c.H); g.restore(); return; }
  const f = c.folha(n), k = 1 / (1 + r / 3);
  f.ctx.drawImage(t, 0, 0, c.W * k, c.H * k);
  g.drawImage(f.tela, 0, 0, f.tela.width * k, f.tela.height * k, 0, 0, c.W, c.H);
};
const S = (c: Cena) => Math.min(c.W, c.H) / 1080;
const lum = (d: Uint8ClampedArray, i: number) => (d[i]! * 0.299 + d[i + 1]! * 0.587 + d[i + 2]! * 0.114) / 255;
const comum = (c: Cena) => c.ctx.drawImage(c.fundo, 0, 0, c.W, c.H);
const elaPorCima = (c: Cena) => c.ctx.drawImage(c.pessoa, 0, 0, c.W, c.H);

/* ---- a interface em volta do rosto ---- */

/** Um cursor com nome entra, desenha uma seleção em volta do rosto, e ela acompanha a pessoa. */
const selecao: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, cab, u } = c, s = S(c), fora = c.d - 0.4;
  const pad = cab.l * 0.24, x0 = cab.x - cab.l / 2 - pad, y0 = cab.topo - pad * 0.8, w = cab.l + pad * 2, h = cab.a + pad * 1.5;
  const chega = passa(u, 0, 0.32, "saida"), puxa = passa(u, 0.34, 0.36, "meio"), vai = passa(u, fora, 0.36, "entrada");
  const ax = x0 + w * puxa, ay = y0 + h * puxa;
  const cx = puxa > 0 ? ax : c.W * 1.05 + (x0 - c.W * 1.05) * chega, cy = puxa > 0 ? ay : c.H * 0.62 + (y0 - c.H * 0.62) * chega;
  if (puxa > 0) {
    const f = 1 - passa(u, fora + 0.16, 0.2, "saida"), lw = Math.max(2, 4 * s);
    g.save(); g.globalAlpha = f;
    // a linha-guia do meio
    g.strokeStyle = m.marca; g.lineWidth = lw * 0.6; g.setLineDash([10 * s, 10 * s]);
    if (puxa >= 1) { g.beginPath(); g.moveTo(x0 + w / 2, 0); g.lineTo(x0 + w / 2, c.H); g.stroke(); }
    g.setLineDash([]); g.lineWidth = lw; g.strokeRect(x0, y0, w * puxa, h * puxa);
    g.fillStyle = cor(m.marca, 0.08); g.fillRect(x0, y0, w * puxa, h * puxa);
    const q = 9 * s;
    for (const [a, b] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]]) { g.fillStyle = "#fff"; g.fillRect(x0 + w * puxa * a! - q, y0 + h * puxa * b! - q, q * 2, q * 2); g.strokeRect(x0 + w * puxa * a! - q, y0 + h * puxa * b! - q, q * 2, q * 2); }
    const medida = `${Math.round((w * puxa) / s / 10) * 10} × ${Math.round((h * puxa) / s / 10) * 10}`;
    letra(g, 28 * s, m.texto, 700); const lt = g.measureText(medida).width + 28 * s;
    g.fillStyle = m.marca; caixa(g, x0 + (w * puxa) / 2 - lt / 2, y0 + h * puxa + 18 * s, lt, 44 * s, 8 * s); g.fill();
    g.fillStyle = claro(m.marca) ? m.tinta : "#fff"; g.fillText(medida, x0 + (w * puxa) / 2, y0 + h * puxa + 41 * s);
    g.restore();
  }
  seta(g, cx + (c.W * 1.12 - cx) * vai, cy + c.H * 0.14 * vai, 1.15 * s, m, k.texto);
};
/** A setinha com a etiqueta do nome. */
const seta = (g: Ctx, x: number, y: number, s: number, m: Tema, nome: string) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.shadowColor = "rgba(0,0,0,.3)"; g.shadowBlur = 12; g.shadowOffsetY = 4;
  g.fillStyle = m.marca; g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineJoin = "round";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 52); g.lineTo(27, 31); g.lineTo(50, 24); g.closePath(); g.stroke(); g.shadowColor = "transparent"; g.fill();
  if (nome) {
    letra(g, 32, m.texto, 700, "left"); const w = g.measureText(nome).width + 40;
    caixa(g, 36, 48, w, 56, 14); g.fill(); g.fillStyle = claro(m.marca) ? m.tinta : "#fff"; g.fillText(nome, 56, 77);
  }
  g.restore();
};

/** O teclado do celular sobe, a palavra é digitada pela metade e a sugestão tocada voa para o campo. */
const teclado: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u } = c, s = S(c), p = presenca(c, 0.4, 0.32);
  const w = Math.min(W, 1080 * s), x0 = (W - w) / 2, h = w * 0.62, y0 = H - h * p, tecla = w / 10;
  const alvo = k.texto || "sim", fica = k.apoio, meio = Math.max(1, Math.ceil(Array.from(alvo).length * 0.5));
  const t0 = 0.36, passo = Math.min(0.13, 0.62 / meio), feitas = Math.min(meio, Math.max(0, Math.floor((u - t0) / passo) + 1));
  const toca = t0 + meio * passo + 0.16, voa = passa(u, toca + 0.06, 0.3, "meio");
  const digitado = Array.from(alvo).slice(0, feitas).join("");
  // o campo em cima do teclado
  const fy = y0 - 150 * s; g.save(); g.globalAlpha = p;
  g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = 40 * s; g.shadowOffsetY = 12 * s; g.fillStyle = "#fff"; caixa(g, x0 + 40 * s, fy, w - 80 * s, 116 * s, 58 * s); g.fill(); g.shadowColor = "transparent";
  const cheia = `${fica ? `${fica} ` : ""}${voa >= 1 ? alvo : digitado}`, inteira = `${fica ? `${fica} ` : ""}${alvo}`;
  const corpo = cabe(g, inteira, m.texto, 600, w - 200 * s, 54 * s); letra(g, corpo, m.texto, 600, "left");
  g.fillStyle = m.tinta; g.fillText(cheia, x0 + 90 * s, fy + 60 * s);
  const fim = x0 + 90 * s + g.measureText(cheia).width; if ((u * 2) % 1 < 0.6) { g.fillStyle = m.marca; g.fillRect(fim + 5 * s, fy + 30 * s, 4 * s, 58 * s); }
  // as teclas
  g.fillStyle = "#d3d6dd"; g.fillRect(x0, y0, w, h + 4); g.restore();
  g.save(); g.translate(x0, y0);
  const faixa = 92 * s * (w / (1080 * s)), cand = [`“${digitado}”`, alvo, `${alvo}…`], na = (u - toca) > 0 && u - toca < 0.14;
  letra(g, 42 * s, m.texto, 600);
  cand.forEach((t, i) => {
    const cx = (w * (i + 0.5)) / 3; if (feitas === 0) return;
    if (i === 1) { g.fillStyle = na ? cor(m.marca, 0.35) : "#fff"; caixa(g, cx - w / 6 + 14 * s, 14 * s, w / 3 - 28 * s, faixa - 24 * s, 14 * s); g.fill(); }
    g.fillStyle = i === 1 ? m.tinta : "#5c6068"; if (i !== 1 || voa <= 0 || voa >= 1) { letra(g, cabe(g, t, m.texto, 600, w / 3 - 50 * s, 42 * s), m.texto, 600); g.fillText(t, cx, faixa * 0.5); }
  });
  const agora = feitas > 0 && feitas <= meio ? Array.from(digitado).at(-1)!.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase() : "", desde = u - t0 - (feitas - 1) * passo;
  const alt = (h - faixa - 40 * s) / 4.1;
  ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].forEach((l, r) => Array.from(l).forEach((ch, i) => {
    const x = (w - l.length * tecla) / 2 + i * tecla, y = faixa + r * alt, on = ch === agora && desde < 0.15;
    g.fillStyle = "rgba(0,0,0,.28)"; caixa(g, x + 6 * s, y + 9 * s, tecla - 12 * s, alt - 16 * s, 10 * s); g.fill();
    g.fillStyle = on ? cor(m.marca, 1) : "#fff"; caixa(g, x + 6 * s, y + 5 * s, tecla - 12 * s, alt - 16 * s, 10 * s); g.fill();
    if (on) { caixa(g, x - 12 * s, y - alt * 0.92, tecla + 24 * s, alt * 1.02, 18 * s); g.fill(); letra(g, 74 * s, m.texto, 600); g.fillStyle = claro(m.marca) ? m.tinta : "#fff"; g.fillText(ch, x + tecla / 2, y - alt * 0.4); }
    else { letra(g, 46 * s, m.texto, 500); g.fillStyle = "#15161a"; g.fillText(ch, x + tecla / 2, y + alt * 0.47); }
  }));
  g.fillStyle = "#fff"; caixa(g, w * 0.24, faixa + 3 * alt + 5 * s, w * 0.52, alt - 16 * s, 10 * s); g.fill();
  g.restore();
  // a sugestão voa em arco até o campo
  if (voa > 0 && voa < 1) {
    letra(g, corpo, m.texto, 600, "left"); const px = x0 + 90 * s + (fica ? g.measureText(`${fica} `).width : 0), lw = g.measureText(alvo).width;
    const sx = W / 2 - lw / 2, sy = y0 + faixa / 2;
    g.save(); g.fillStyle = m.marca; g.fillText(alvo, sx + (px - sx) * voa, sy + (fy + 60 * s - sy) * voa - Math.sin(Math.PI * voa) * 60 * s); g.restore();
  }
};

/** As letras caem no campo de comentário, viram um comentário publicado, vem a resposta e as curtidas sobem. */
const comentario: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u } = c, s = S(c), p = presenca(c, 0.35, 0.32), w = Math.min(W - 60 * s, 980 * s), x = (W - w) / 2;
  const ls = Array.from(k.texto || "quero"), t0 = 0.4, passo = Math.min(0.09, 0.5 / ls.length), manda = t0 + ls.length * passo + 0.35;
  const sobe = passa(u, manda, 0.35, "mola"), resp = k.apoio ? passa(u, manda + 0.45, 0.35, "mola") : 0;
  const base = H - (H > W ? 330 : 200) * s, y = base + 500 * s * (1 - p), corpo = 52 * s;
  g.save(); g.globalAlpha = clamp01(p * 1.6);
  const cartao = (cy: number, alt: number) => { g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 36 * s; g.shadowOffsetY = 12 * s; g.fillStyle = "#fff"; caixa(g, x, cy, w, alt, 44 * s); g.fill(); g.shadowColor = "transparent"; };
  const bola = (cx: number, cy: number, r: number, tom: string) => { g.fillStyle = tom; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.fillStyle = cor("#ffffff", 0.9); g.beginPath(); g.arc(cx, cy - r * 0.22, r * 0.34, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx, cy + r * 0.62, r * 0.6, r * 0.42, 0, Math.PI, TAU); g.fill(); };
  if (resp > 0) {
    const cy = y - 380 * s + 156 * s, q = clamp01(resp * 1.4); g.save(); g.globalAlpha *= q; g.translate(0, (1 - resp) * 60 * s);
    g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 30 * s; caixa(g, x + 90 * s, cy, w - 90 * s, 118 * s, 40 * s); g.fill(); g.shadowColor = "transparent";
    bola(x + 154 * s, cy + 59 * s, 34 * s, m.marca); letra(g, cabe(g, k.apoio, m.texto, 600, w - 290 * s, 40 * s), m.texto, 600, "left"); g.fillStyle = m.tinta; g.fillText(k.apoio, x + 210 * s, cy + 61 * s); g.restore();
  }
  if (sobe > 0) {
    const cy = y - 380 * s * Math.min(1.04, sobe); g.save(); g.globalAlpha *= clamp01(sobe * 2); cartao(cy, 136 * s); bola(x + 74 * s, cy + 68 * s, 40 * s, "#9aa3b2");
    letra(g, cabe(g, k.texto || "quero", m.texto, 700, w - 380 * s, corpo), m.texto, 700, "left"); g.fillStyle = m.tinta; g.fillText(k.texto || "quero", x + 142 * s, cy + 70 * s);
    const n = Math.round((k.numero ?? 248) * passa(u, manda + 0.3, 0.9, "saida")), bate = 1 + 0.25 * Math.max(0, Math.sin((u - manda - 0.3) * 14)) * Math.exp(-3 * Math.max(0, u - manda - 0.3));
    g.save(); g.translate(x + w - 170 * s, cy + 68 * s); g.scale(s * bate, s * bate); coracao(g, n > 0 ? "#f0364f" : "#c3c7cf"); g.restore();
    letra(g, 36 * s, m.texto, 700, "left"); g.fillStyle = "#5c6068"; g.fillText(String(n), x + w - 130 * s, cy + 70 * s); g.restore();
  }
  cartao(y, 136 * s);
  const px = x + 60 * s, meioY = y + 70 * s; letra(g, corpo, m.texto, 700, "left");
  if (u < manda) {
    let ax = px;
    ls.forEach((ch, i) => {
      const lw = g.measureText(ch).width, q = u - t0 - i * passo;
      if (q > 0) {
        // cai do alto, bate e quica uma vez
        const cai = 0.26, dy = q < cai ? -(1 - (q / cai) ** 2) * (y - H * 0.2) : -Math.abs(Math.sin(((q - cai) / 0.16) * Math.PI)) * 34 * s * Math.exp(-9 * (q - cai));
        g.save(); g.translate(ax + lw / 2, meioY + dy); g.rotate(q < cai ? (acaso(i, 3) - 0.5) * 1.6 * (1 - q / cai) : 0); g.fillStyle = m.tinta; g.textAlign = "center"; const maior = q < cai ? 1 + 0.9 * (1 - q / cai) : 1; g.scale(maior, maior); g.fillText(ch, 0, 0); g.restore();
      }
      ax += lw;
    });
    if (u < t0 + 0.1) { g.fillStyle = "#a3a8b3"; g.fillText("Comente…", px, meioY); }
  } else { g.fillStyle = "#a3a8b3"; g.fillText("Comente…", px, meioY); }
  const aperta = 1 - 0.18 * Math.sin(Math.PI * clamp01((u - manda + 0.12) / 0.24)); g.save(); g.translate(x + w - 76 * s, meioY); g.scale(aperta, aperta); g.fillStyle = m.marca; g.beginPath(); g.arc(0, 0, 44 * s, 0, TAU); g.fill(); g.strokeStyle = claro(m.marca) ? m.tinta : "#fff"; g.lineWidth = 7 * s; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(0, 18 * s); g.lineTo(0, -16 * s); g.moveTo(-15 * s, -2 * s); g.lineTo(0, -18 * s); g.lineTo(15 * s, -2 * s); g.stroke(); g.restore();
  g.restore();
};
const coracao = (g: Ctx, tom: string) => { g.fillStyle = tom; g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-34, -4, -20, -28, 0, -12); g.bezierCurveTo(20, -28, 34, -4, 0, 20); g.fill(); };

/** Uma mensagem de voz: a bolha sobe com a onda tocando, chega o "entregue", e vai embora por cima. */
const audio: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), w = Math.min(W * 0.84, 900 * s), h = 210 * s;
  const e = mola(u, 11, 7), vai = passa(u, d - 0.3, 0.3, "entrada"), y = (H > W ? H * 0.68 : H * 0.7) + (1 - e) * 520 * s - vai * H * 0.25, x = (W - w) / 2;
  g.save(); g.globalAlpha = clamp01(u * 8) * (1 - vai); g.translate(W / 2, y); g.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); g.translate(-W / 2, -y);
  g.shadowColor = "rgba(0,0,0,.3)"; g.shadowBlur = 50 * s; g.shadowOffsetY = 18 * s; g.fillStyle = m.marca; caixa(g, x, y, w, h, 70 * s); g.fill(); g.shadowColor = "transparent";
  const sobre = claro(m.marca) ? m.tinta : "#ffffff", r = 74 * s, ax = x + 106 * s, ay = y + h / 2;
  // o retrato é a própria pessoa, ao vivo
  g.save(); g.beginPath(); g.arc(ax, ay, r, 0, TAU); g.clip(); const lado = cab.a * 1.5, kk = (r * 2) / lado; g.drawImage(c.fundo, ax - (cab.x - lado / 2) * kk - r, ay - (cab.topo - cab.a * 0.2) * kk - r, W * kk, H * kk); g.restore();
  g.strokeStyle = sobre; g.lineWidth = 5 * s; g.beginPath(); g.arc(ax, ay, r, 0, TAU); g.stroke();
  const ini = x + 214 * s, larg = w - 214 * s - 60 * s, n = Math.floor(larg / (15 * s)), toca = clamp01((u - 0.3) / Math.max(0.3, d - 0.7));
  for (let i = 0; i < n; i++) {
    const foi = i / n < toca, vivo = Math.abs(i / n - toca) < 0.05 ? 1.35 : 1, hh = (14 + 74 * Math.abs(Math.sin(i * 0.7) * 0.6 + (acaso(i, 2) - 0.3) * 0.7)) * s * vivo * clamp01((u - 0.12 - i * 0.008) * 7);
    g.fillStyle = cor(sobre, foi ? 1 : 0.42); caixa(g, ini + i * 15 * s, ay - 14 * s - hh / 2, 8 * s, Math.max(4 * s, hh), 4 * s); g.fill();
  }
  const seg = Math.floor(toca * Math.max(d, 1) * 1 + 1); letra(g, 30 * s, m.texto, 600, "left"); g.fillStyle = cor(sobre, 0.9); g.fillText(`0:${String(seg).padStart(2, "0")}`, ini, y + h - 38 * s);
  if (k.texto) { g.textAlign = "right"; g.fillText(k.texto, x + w - 60 * s, y + h - 38 * s); }
  const chegou = passa(u, 0.6, 0.25, "saida"); if (k.apoio && chegou > 0) { g.globalAlpha *= chegou; letra(g, 30 * s, m.texto, 700, "right"); g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 10 * s; g.fillText(k.apoio, x + w - 20 * s, y + h + 36 * s); }
  g.restore();
};

/** Etiquetas caem e se empilham na cabeça, balançam com a pessoa e no fim voam com um tapa. */
const etiquetas: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, u, d, cab } = c, s = S(c), alt = 92 * s, tapa = passa(u, d - 0.34, 0.34, "saida");
  const itens = k.itens.length ? k.itens : [k.texto || "?"], passo = Math.min(0.2, (d * 0.45) / itens.length);
  itens.slice(0, 5).forEach((t, i) => {
    const q = u - i * passo; if (q <= 0) return;
    const cai = 0.2, ate = cab.topo - alt * (0.42 + i * 0.94) + 6 * s, torto = (i % 2 ? 1 : -1) * (0.05 + 0.05 * acaso(i, 5));
    const pousou = q >= cai, dy = pousou ? 0 : -(1 - (q / cai) ** 2) * (ate + 260 * s), bate = pousou ? Math.exp(-11 * (q - cai)) * Math.cos((q - cai) * 38) : 0;
    letra(g, 48 * s, m.texto, 800); const w = Math.min(W * 0.8, g.measureText(t).width + 64 * s), tom = i % 3 === 0 ? m.marca : i % 3 === 1 ? "#ffffff" : m.tinta;
    const um = (atras: number, a: number) => {
      g.save(); g.globalAlpha = a * (1 - tapa ** 3); g.translate(cab.x + (acaso(i, 9) - 0.5) * 46 * s + tapa * W * (0.7 + 0.2 * i), ate + dy - atras - tapa * (260 + 90 * i) * s); g.rotate(torto + bate * 0.1 + tapa * (1.2 + i * 0.6)); g.scale(1 + bate * 0.09, 1 - bate * 0.16);
      g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = 20 * s; g.shadowOffsetY = 8 * s; g.fillStyle = tom; caixa(g, -w / 2, -alt / 2, w, alt, 22 * s); g.fill(); g.shadowColor = "transparent";
      const f = Math.min(1, (w - 40 * s) / g.measureText(t).width); g.scale(f, f); g.fillStyle = claro(tom) ? m.tinta : "#fff"; g.fillText(t, 0, 3 * s); g.restore();
    };
    // caindo, o rastro dela
    if (!pousou) for (let b = 4; b > 0; b--) um(b * 46 * s, 0.13);
    um(0, 1);
  });
};

/* ---- o que passa por trás e em volta ---- */

/** Cópias da pessoa saem de trás dela para os dois lados, falando junto, e voltam. */
const fila: Pinta = (c) => {
  const { ctx: g, W, H, u, d, cab } = c, n = W > H ? 4 : 3;
  g.drawImage(c.fundo, 0, 0, W, H);
  for (let i = n; i > 0; i--) for (const lado of [-1, 1]) {
    const p = passa(u, (i - 1) * 0.07, 0.42, "mola") * (1 - passa(u, d - 0.36 + (n - i) * 0.03, 0.27, "entrada")); if (p <= 0.002) continue;
    const kk = 1 - 0.15 * i * Math.min(1, p), dx = lado * p * (Math.min(cab.l * 1.28, (W * 0.5) / (n * 0.8)) * i * (1 - 0.06 * i) + cab.l * 0.2), pe = Math.min(H, cab.topo + cab.a * 4.2);
    const f = c.folha(0); f.ctx.drawImage(c.pessoa, 0, 0, W, H); f.ctx.globalCompositeOperation = "source-atop"; f.ctx.fillStyle = `rgba(0,0,0,${(0.1 * i).toFixed(2)})`; f.ctx.fillRect(0, 0, W, H);
    // cresce e encolhe em volta dos pés dela, para a fila ficar no mesmo chão
    g.drawImage(f.tela, cab.x + dx - cab.x * kk, pe - pe * kk, W * kk, H * kk);
  }
  elaPorCima(c);
};

/** Um ponteiro varre o quadro e, por onde passa, a sala vira um mostrador em volta da cabeça. */
const relogio: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), cx = cab.x, cy = cab.topo + cab.a * 0.5, R = Math.hypot(W, H);
  const a0 = passa(u, d - 0.42, 0.42, "meio") * TAU, a1 = passa(u, 0, 0.5, "meio") * TAU; if (a1 <= a0) return elaPorCima(c);
  g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0 - Math.PI / 2, a1 - Math.PI / 2); g.closePath(); g.clip();
  g.fillStyle = m.papel; g.fillRect(0, 0, W, H);
  const r = Math.max(cab.l * 1.18, Math.min(W * 0.42, H * 0.36));
  g.strokeStyle = cor(m.tinta, 0.85); g.fillStyle = m.tinta;
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, forte = i % 5 === 0; g.lineWidth = (forte ? 6 : 2.5) * s; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * 1.02, cy - Math.cos(a) * r * 1.02); g.lineTo(cx + Math.sin(a) * r * (forte ? 1.09 : 1.06), cy - Math.cos(a) * r * (forte ? 1.09 : 1.06)); g.stroke(); }
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; letra(g, r * 0.17, m.titulo, 700); g.fillText(String(i), cx + Math.sin(a) * r * 0.86, cy - Math.cos(a) * r * 0.86); }
  // as palavras do dia em volta do mostrador, no arco de cima (dos lados elas sairiam do quadro em pé)
  const abre = (H > W ? 108 : 150) * (TAU / 360), ditas = k.itens.slice(0, 6);
  ditas.forEach((t, i) => { const a = ditas.length > 1 ? -abre / 2 + (abre * (i + 0.5)) / ditas.length : 0, corpo = cabe(g, t, m.texto, 700, (r * 1.24 * abre * 0.86) / ditas.length, 46 * s); g.save(); g.translate(cx + Math.sin(a) * r * 1.24, cy - Math.cos(a) * r * 1.24); g.rotate(a); letra(g, corpo, m.texto, 700); g.fillStyle = i % 2 ? m.tinta : m.marca; g.fillText(t, 0, 0); g.restore(); });
  g.restore();
  const ponta = a0 > 0 ? a0 : a1; if ((a1 < TAU || a0 > 0) && ponta < TAU) { g.strokeStyle = m.marca; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ponta) * R, cy - Math.cos(ponta) * R); g.stroke(); }
  elaPorCima(c);
};

/** As letras giram num anel em volta da cabeça: passam por trás e pela frente dela. */
const anel: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, u, d, cab } = c, p = passa(u, 0, 0.45, "mola") * (1 - passa(u, d - 0.3, 0.3, "entrada")); if (p <= 0) return;
  const base = `${(k.texto || "agora").toLocaleUpperCase("pt-BR")} · `, corpo = cab.a * 0.3, R = Math.min(W * 0.44, cab.l * 1.12) * (0.4 + 0.6 * p); letra(g, corpo, m.titulo, 800);
  const uma = g.measureText(base).width, vezes = Math.max(1, Math.round((TAU * R) / (uma * 1.02))), ls = Array.from(base.repeat(vezes)), total = ls.reduce((v, ch) => v + g.measureText(ch).width, 0), esc = Math.min(1.15, (TAU * R) / total);
  let a = 0; // na altura do queixo: atrás ele passa pela nuca, na frente pelo pescoço, e o rosto fica livre
  const cy = cab.topo + cab.a * 0.82, gira = u * 1.9 + (1 - p) * 2;
  const postas = ls.map(ch => { const w = g.measureText(ch).width; const ang = ((a + w / 2) / total) * TAU - gira; a += w; return { ch, ang }; });
  const metade = (frente: boolean) => postas.forEach(({ ch, ang }) => {
    const z = Math.cos(ang); if (z >= 0 !== frente || ch === " ") return;
    // de costas a letra fica espelhada e mais escura, como num anel de verdade
    g.save(); g.globalAlpha = clamp01(p * 2); g.translate(cab.x + Math.sin(ang) * R, cy + z * R * 0.24); g.scale((z >= 0 ? 1 : -1) * Math.max(0.05, Math.abs(z)) * esc * (0.88 + 0.2 * z), esc * (0.88 + 0.2 * z));
    g.fillStyle = frente ? "#ffffff" : m.marca; if (frente) { g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = corpo * 0.2; g.shadowOffsetY = corpo * 0.05; } letra(g, corpo, m.titulo, 800); g.fillText(ch, 0, 0); g.restore();
  });
  metade(false); elaPorCima(c); metade(true);
};

/** Uma parede de quadradinhos enche de baixo para cima atrás da pessoa, com o número contando. */
const parede: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c); comum(c);
  const p = passa(u, 0, 0.18, "saida") * (1 - passa(u, d - 0.22, 0.22, "saida")), cols = W > H ? 14 : 7, lado = W / cols, lins = Math.ceil(H / lado);
  g.save(); g.globalAlpha = p; g.fillStyle = m.papel; g.fillRect(0, 0, W, H);
  const mini = c.folha(1); mini.ctx.drawImage(c.fundo, 0, 0, W, H);
  const enche = Math.max(0.3, d - 0.75), folga = lado * 0.06, tons = [m.marca, m.tinta, "#ffffff", m.marca];
  for (let i = 0; i < cols * lins; i++) {
    const l = Math.floor(i / cols), col = i % cols, em = 0.12 + ((l + acaso(i, 1) * 1.4) / (lins + 1.4)) * enche, e = mola(u - em, 17, 12); if (u < em) continue;
    const x = col * lado, y = H - (l + 1) * lado, r = lado - folga * 2; g.save(); g.translate(x + lado / 2, y + lado / 2); g.scale(e, e); caixa(g, -r / 2, -r / 2, r, r, lado * 0.09); g.clip();
    // cada quadradinho é um corte diferente da própria gravação
    const z = 0.32 + acaso(i, 4) * 0.4, src = W * 0.9 * z * (0.6 + 0.4 * acaso(i, 6)), sx = clampa(cab.x - src / 2 + (acaso(i, 7) - 0.5) * W * 0.3, 0, W - src), sy = clampa(cab.topo + (acaso(i, 8) - 0.3) * cab.a * 1.6, 0, H - src), q = mini.tela.width / W;
    g.drawImage(mini.tela, sx * q, sy * q, src * q, src * q, -r / 2, -r / 2, r, r); const tinge = acaso(i, 11); if (tinge < 0.55) { g.globalAlpha = p * 0.5; g.fillStyle = tons[Math.floor(tinge * 7) % 4]!; g.fillRect(-r / 2, -r / 2, r, r); }
    g.restore();
  }
  g.restore(); elaPorCima(c);
  const alvo = k.numero ?? 100, n = Math.round(alvo * passa(u, 0.12, enche, "saida")), t = n.toLocaleString("pt-BR"), rotulo = k.texto; g.save(); g.globalAlpha = p;
  const corpo = 120 * s; letra(g, corpo, m.titulo, 800, "left"); const w1 = g.measureText(alvo.toLocaleString("pt-BR")).width; const cr = rotulo ? cabe(g, rotulo, m.texto, 700, 520 * s, 46 * s) : 0; letra(g, cr || 10, m.texto, 700, "left"); const w2 = rotulo ? g.measureText(rotulo).width + 26 * s : 0;
  const w = w1 + w2 + 80 * s, x = (W - w) / 2, y = H * (H > W ? 0.74 : 0.78); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 40 * s; g.fillStyle = m.tinta; caixa(g, x, y, w, 170 * s, 36 * s); g.fill(); g.shadowColor = "transparent";
  g.fillStyle = "#fff"; letra(g, corpo, m.titulo, 800, "left"); g.fillText(t, x + 40 * s, y + 91 * s); if (rotulo) { letra(g, cr, m.texto, 700, "left"); g.fillStyle = cor("#ffffff", 0.75); g.fillText(rotulo, x + 40 * s + w1 + 26 * s, y + 96 * s); } g.restore();
};
const clampa = (v: number, a: number, b: number) => Math.min(Math.max(v, a), Math.max(a, b));

/** A sala vira papel; atrás da pessoa, uma linha à mão e uma palavra enorme em contorno que é rabiscada por dentro. */
const rabisco: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c); comum(c);
  const p = passa(u, 0, 0.16, "saida") * (1 - passa(u, d - 0.2, 0.2, "saida")); g.save(); g.globalAlpha = p; g.fillStyle = m.papel; g.fillRect(0, 0, W, H);
  // o traço ferve: um desenho novo a cada 1/8 de segundo
  const v = Math.floor(u * 8), t = (k.texto || "ideia").toLocaleUpperCase("pt-BR"), corpo = cabe(g, t, m.titulo, 800, W * 0.94, H * 0.3);
  const cy = Math.max(corpo * 0.62, H > W ? cab.topo - corpo * 0.16 : cab.topo + cab.a * 0.45), f = c.folha(2);
  letra(f.ctx, corpo, m.titulo, 800); f.ctx.fillStyle = "#000"; f.ctx.fillText(t, W / 2, cy);
  f.ctx.globalCompositeOperation = "source-in"; f.ctx.strokeStyle = m.marca; f.ctx.lineWidth = corpo * 0.045; f.ctx.lineJoin = "round"; f.ctx.beginPath();
  const riscos = Math.round((W * 1.1) / (corpo * 0.055)), ate = riscos * passa(u, 0.32, 0.42, "meio");
  for (let i = 0; i <= ate; i++) { const x = W * -0.05 + i * corpo * 0.055 + (i % 2 ? corpo * 0.3 : 0), y = cy + (i % 2 ? -1 : 1) * corpo * (0.42 + 0.08 * acaso(i, v)); if (i) f.ctx.lineTo(x, y); else f.ctx.moveTo(x, y); }
  f.ctx.stroke(); g.drawImage(f.tela, 0, 0, W, H);
  const risca = passa(u, 0.1, 0.4, "meio"); letra(g, corpo, m.titulo, 800); g.strokeStyle = m.tinta; g.lineWidth = Math.max(3, corpo * 0.014); g.lineJoin = "round"; if (risca < 1) g.setLineDash([corpo * 3.4 * risca, corpo * 9]);
  if (risca > 0) for (let i = 0; i < 2; i++) g.strokeText(t, W / 2 + (acaso(i, v) - 0.5) * 7 * s, cy + (acaso(i + 5, v) - 0.5) * 7 * s); g.setLineDash([]);
  if (k.apoio) { const cm = cabe(g, k.apoio, m.mao, 700, W * 0.7, 120 * s), q = passa(u, 0.05, 0.3, "saida"); letra(g, cm, m.mao, 700); const lw = g.measureText(k.apoio).width, y = cy - corpo * 0.5 - cm * 0.5; g.save(); g.beginPath(); g.rect(W / 2 - lw / 2 - 20, y - cm, (lw + 40) * q, cm * 2); g.clip(); g.fillStyle = m.tinta; g.translate(W / 2, y); g.rotate(-0.03); g.fillText(k.apoio, 0, 0); g.restore(); }
  g.restore(); elaPorCima(c);
};

/* ---- a pessoa redesenhada ---- */

/** Uma linha desce e, por onde passa, a imagem vira texto; a letra encolhe até ser quase imagem de novo. */
const codigo: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d } = c, s = S(c), desce = passa(u, 0, 0.36, "meio"), sobe = passa(u, d - 0.34, 0.34, "meio"), y1 = H * (sobe > 0 ? 1 - sobe : desce); if (y1 <= 0) return;
  const cela = (28 - 17 * passa(u, 0.3, Math.max(0.2, d - 0.6), "meio")) * s * (c.fundo.width < W ? 1.5 : 1), cols = Math.ceil(W / (cela * 0.62)), lins = Math.ceil(H / cela), tudo = c.amostra(c.fundo, cols, lins), ela = c.amostra(c.pessoa, cols, lins);
  const ls = Array.from(`${(k.texto || "ideia").toUpperCase()} `.replace(/\s+/g, " ")), cw = W / cols, ch = H / lins, corre = Math.floor(u * 14); g.save(); g.beginPath(); g.rect(0, 0, W, y1); g.clip(); g.fillStyle = m.noite; g.fillRect(0, 0, W, H); letra(g, ch * 1.2, m.mono, 800);
  // a luz da pele e a da roupa, cada uma esticada do mais escuro ao mais claro dela: é o que deixa ver o rosto nas letras
  const daPele = (i: number) => tudo[i]! > tudo[i + 2]! + 22 && tudo[i]! > 60, luzes: [number[], number[]] = [[], []];
  for (let i = 0; i < ela.length; i += 4) if (ela[i + 3]! > 200) luzes[daPele(i) ? 0 : 1].push(lum(tudo, i));
  const faixa = luzes.map(v => { v.sort((a, b) => a - b); const de = v[Math.floor(v.length * 0.06)] ?? 0, ate = v[Math.floor(v.length * 0.94)] ?? 1; return [de, Math.max(0.12, ate - de)] as const; });
  // por cor e por força, para trocar a tinta poucas vezes
  const montes = new Map<string, [string, number, number][]>();
  for (let y = 0; y < lins && y * ch < y1; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4, dela = ela[i + 3]! > 110, L = lum(tudo, i); if (!dela && (acaso(x + y * cols, 1) > 0.55 || L < 0.06)) continue;
    const pele = daPele(i), [de, vai] = faixa[pele ? 0 : 1]!, forca = dela ? Math.floor(clamp01((L - de) / vai) * 7.99) : Math.min(1, Math.floor(L * 1.6));
    const chave = `${dela ? (pele ? "p" : "m") : "f"}${forca}`, ch1 = ls[(x + y * 3 + (dela ? 0 : corre)) % ls.length]!; if (dela || ch1 !== " ") (montes.get(chave) ?? montes.set(chave, []).get(chave)!).push([ch1, x, y]);
  }
  const roupa = claro(m.marca) || lumDe(m.marca) > 0.3 ? m.marca : clarear(m.marca, 0.45);
  // a cor cheia vem crescendo atrás das letras, até a pessoa quase voltar inteira, só em duas tintas
  const cheio = 0.62 * passa(u, 0.32, Math.max(0.2, d - 0.7), "meio");
  for (const [chave, v] of montes) {
    const f = Number(chave[1]), dela = chave[0] !== "f", tom = chave[0] === "p" ? m.papel : roupa;
    if (dela && cheio > 0.01) { g.fillStyle = cor(tom, cheio * (0.06 + 0.134 * f)); g.beginPath(); for (const [, x, y] of v) g.rect(x * cw, y * ch, cw + 0.5, ch + 0.5); g.fill(); }
    g.fillStyle = dela ? cor(tom, 0.2 + 0.114 * f) : `rgba(255,255,255,${0.07 + 0.07 * f})`;
    for (const [l, x, y] of v) g.fillText(l, (x + 0.5) * cw, (y + 0.5) * ch);
  }
  g.restore(); if (y1 < H) { g.save(); g.fillStyle = m.marca; g.shadowColor = m.marca; g.shadowBlur = 40 * s; g.fillRect(0, y1 - 4 * s, W, 8 * s); g.restore(); }
};
const lumDe = (h: string) => { const [r, g, b] = rgb(h); return (r * 0.299 + g * 0.587 + b * 0.114) / 255; };
const clarear = (h: string, p: number) => `#${rgb(h).map(v => Math.round(v + (255 - v) * p).toString(16).padStart(2, "0")).join("")}`;

/** O retrato ao vivo, gravado em linhas finas, dentro de uma cédula com o número. */
const cedula: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), p = passa(u, 0, 0.34, "expo"), vai = passa(u, d - 0.26, 0.26, "entrada"), emPe = H > W;
  const w = emPe ? W * 0.9 : H * 1.42, h = emPe ? W * 1.32 : H * 0.8, tom = escurecer(m.marca, 0.45), chao = clarear(m.marca, 0.86);
  g.save(); g.fillStyle = cor(m.noite, 0.78 * p * (1 - vai)); g.fillRect(0, 0, W, H); g.translate(W / 2 + vai * W * 1.1, H / 2 + (1 - p) * H * 0.9); g.rotate((1 - p) * 0.35 - 0.02 + vai * 0.2);
  g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 60 * s; g.fillStyle = chao; caixa(g, -w / 2, -h / 2, w, h, 16 * s); g.fill(); g.shadowColor = "transparent"; g.save(); caixa(g, -w / 2, -h / 2, w, h, 16 * s); g.clip();
  // o fundo em ondas finas que se cruzam
  g.strokeStyle = cor(tom, 0.2); g.lineWidth = 1.6 * s;
  for (let i = 0; i < 46; i++) { g.beginPath(); for (let x = 0; x <= 60; x++) { const a = x / 60, y = -h / 2 + (i / 45) * h + Math.sin(a * TAU * 3 + i * 0.42) * h * 0.022 + Math.sin(a * TAU * 7 - i * 0.3 + u) * h * 0.008; x ? g.lineTo(-w / 2 + a * w, y) : g.moveTo(-w / 2, y); } g.stroke(); }
  g.strokeStyle = tom; g.lineWidth = 5 * s; g.strokeRect(-w / 2 + 26 * s, -h / 2 + 26 * s, w - 52 * s, h - 52 * s); g.lineWidth = 2 * s; g.strokeRect(-w / 2 + 38 * s, -h / 2 + 38 * s, w - 76 * s, h - 76 * s);
  const rx = emPe ? w * 0.36 : h * 0.33, ry = emPe ? h * 0.33 : h * 0.4, oy = emPe ? -h * 0.03 : 0;
  // as rosetas em volta do retrato
  g.lineWidth = 1.5 * s; g.strokeStyle = cor(tom, 0.5); for (let n = 0; n < 3; n++) { g.beginPath(); for (let i = 0; i <= 360; i++) { const a = (i / 360) * TAU, r = 1.06 + n * 0.035 + 0.045 * Math.sin(a * 24 + n * 2.1); const x = Math.cos(a) * rx * r, y = oy + Math.sin(a) * ry * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.save(); g.beginPath(); g.ellipse(0, oy, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = clarear(m.marca, 0.93); g.fillRect(-w / 2, -h / 2, w, h);
  // cada linha engorda onde a pessoa é escura
  const area = Math.max(cab.a * 2.35, cab.l * 2.6), z = (ry * 2) / area, ox = -cab.x * z, oyy = oy - ry + (-cab.topo + cab.a * 0.42) * z, passoL = 7.2 * s, cols = 240, lins = Math.round((240 * H) / W), t = c.amostra(c.pessoa, cols, lins); g.fillStyle = tom;
  for (let y = oy - ry; y < oy + ry; y += passoL) {
    const cima: [number, number][] = [], baixo: [number, number][] = []; const solta = () => { if (cima.length > 1) { g.beginPath(); cima.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); baixo.reverse().forEach(([a, b]) => g.lineTo(a, b)); g.fill(); } cima.length = 0; baixo.length = 0; };
    for (let x = -rx; x <= rx; x += 5 * s) { const yy = y + Math.sin(x * 0.02 / s + y * 0.012 / s) * 5 * s, fx = Math.floor(((x - ox) / z / W) * cols), fy = Math.floor(((yy - oyy) / z / H) * lins), i = (fy * cols + fx) * 4; if (fx < 0 || fy < 0 || fx >= cols || fy >= lins || t[i + 3]! < 90) { solta(); continue; } const g1 = passoL * 0.5 * clamp01(1.06 - lum(t, i) * 1.12) + 0.45 * s; cima.push([x, yy - g1]); baixo.push([x, yy + g1]); } solta();
  }
  g.restore(); g.strokeStyle = tom; g.lineWidth = 6 * s; g.beginPath(); g.ellipse(0, oy, rx, ry, 0, 0, TAU); g.stroke();
  const n = k.numero === null ? k.apoio || "100" : k.numero.toLocaleString("pt-BR"), escrito = Array.from(n).slice(0, Math.ceil(Array.from(n).length * passa(u, 0.3, 0.45, "corte") * clamp01((u - 0.3) / 0.4))).join("");
  const cn = cabe(g, n, m.serifa, 400, w * 0.3, 120 * s); g.fillStyle = tom; for (const [a, b] of [[-1, -1], [1, 1]]) { letra(g, cn, m.serifa, 400, a! < 0 ? "left" : "right"); g.fillText(escrito, a! * (w / 2 - 64 * s), b! * (h / 2 - 64 * s - cn * 0.36)); }
  if (k.texto) { const t2 = k.texto.toLocaleUpperCase("pt-BR"), ct = cabe(g, t2, m.serifa, 400, w * (emPe ? 0.8 : 0.3), 62 * s); letra(g, ct, m.serifa, 400, emPe ? "center" : "left"); emPe ? g.fillText(t2, 0, h / 2 - 178 * s) : g.fillText(t2, -w / 2 + 64 * s, h / 2 - 90 * s); }
  g.restore(); g.restore();
};
const escurecer = (h: string, p: number) => `#${rgb(h).map(v => Math.round(v * (1 - p)).toString(16).padStart(2, "0")).join("")}`;

/** Um quadro de mangá: preto e branco duro, linhas de velocidade e a palavra enorme; pisca invertido na pancada. */
const manga: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), inverte = u < 0.07 || (u > d * 0.62 && u < d * 0.62 + 0.07), preto = inverte ? "#fff" : "#000", branco = inverte ? "#000" : "#fff", q = Math.floor(u * 15), treme = Math.exp(-7 * u) * 26 * s;
  g.save(); g.translate((acaso(q, 1) - 0.5) * treme, (acaso(q, 2) - 0.5) * treme); g.fillStyle = branco; g.fillRect(-50, -50, W + 100, H + 100);
  const cx = cab.x, cy = cab.topo + cab.a * 0.6, R = Math.hypot(W, H); g.fillStyle = preto;
  for (let i = 0; i < 130; i++) { const a = (i / 130) * TAU + acaso(i, q) * 0.05, gr = 0.004 + 0.016 * acaso(i, q + 9), r0 = Math.max(cab.l, cab.a) * (1.05 + 0.75 * acaso(i, q + 3)); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a - gr) * R, cy + Math.sin(a - gr) * R); g.lineTo(cx + Math.cos(a + gr) * R, cy + Math.sin(a + gr) * R); g.fill(); }
  // ela em três tintas: preto, retícula e branco
  const esc = 0.5, cols = Math.round(W * esc * (c.fundo.width / W)), lins = Math.round((cols * H) / W), t = c.amostra(c.pessoa, cols, lins), f = c.folha(3), im = f.ctx.createImageData(cols, lins), [P, B] = inverte ? [255, 0] : [0, 255], ponto = 5;
  let soma = 0, nn = 0; for (let i = 0; i < t.length; i += 64) if (t[i + 3]! > 200) { soma += lum(t, i); nn++; } const corta = clampa((nn ? soma / nn : 0.4) * 0.82, 0.16, 0.5);
  for (let y = 0; y < lins; y++) for (let x = 0; x < cols; x++) { const i = (y * cols + x) * 4; if (t[i + 3]! < 40) continue; const L = lum(t, i) * (255 / Math.max(1, t[i + 3]!)) * (t[i + 3]! / 255), gx = (x + (Math.floor(y / ponto) % 2 ? ponto / 2 : 0)) % ponto - ponto / 2, gy = (y % ponto) - ponto / 2, v = L < corta ? P! : L < corta * 1.75 && Math.hypot(gx, gy) < ponto * 0.34 ? P! : B!; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = t[i + 3]!; }
  const peq = f.ctx; peq.setTransform(1, 0, 0, 1, 0, 0); peq.putImageData(im, 0, 0); const zoom = 1.16 - 0.1 * passa(u, 0, 0.2, "saida") + 0.03 * u;
  // o contorno grosso que separa ela das linhas
  const fio = c.folha(4); fio.ctx.drawImage(c.pessoa, 0, 0, W, H); fio.ctx.globalCompositeOperation = "source-in"; fio.ctx.fillStyle = branco; fio.ctx.fillRect(0, 0, W, H); const e = 9 * s; for (let i = 0; i < 8; i++) g.drawImage(fio.tela, cx - cx * zoom + Math.cos((i / 8) * TAU) * e, cy - cy * zoom + Math.sin((i / 8) * TAU) * e, W * zoom, H * zoom);
  g.imageSmoothingEnabled = true; g.drawImage(f.tela, 0, 0, cols, lins, cx - cx * zoom, cy - cy * zoom, W * zoom, H * zoom);
  if (k.texto) { const tt = k.texto.toLocaleUpperCase("pt-BR"), corpo = cabe(g, tt, m.titulo, 900, W * 0.88, H * 0.2), b = 1 + 1.3 * (1 - passa(u, 0.03, 0.14, "saida")); g.save(); g.translate(W / 2, H * (H > W ? 0.72 : 0.78)); g.rotate(-0.09); g.transform(1, 0, -0.16, 1, 0, 0); g.scale(b, b); letra(g, corpo, m.titulo, 900); g.lineJoin = "round"; g.strokeStyle = branco; g.lineWidth = corpo * 0.24; g.strokeText(tt, 0, 0); g.strokeStyle = preto; g.lineWidth = corpo * 0.11; g.strokeText(tt, 0, 0); g.fillStyle = inverte ? "#000" : m.marca; g.fillText(tt, 0, 0); g.restore(); }
  g.restore();
};

/** A primeira página de um jornal com a foto viva em retícula; no fim o papel rasga ao meio e a pessoa está atrás. */
const jornal: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), bate = passa(u, 0, 0.22, "saida"), rasga = passa(u, d - 0.42, 0.42, "entrada"), abre = passa(u, d - 0.5, 0.12, "saida"), f = c.folha(5), j = f.ctx, papel = "#efe9da", tinta = "#1b1916";
  j.fillStyle = papel; j.fillRect(0, 0, W, H); const mg = W * 0.06, larg = W - mg * 2, nome = k.apoio || "O Jornal", manchete = k.texto || "Notícia";
  let y = H * (H > W ? 0.075 : 0.05); const cn = cabe(j, nome, m.serifa, 400, larg * 0.9, (H > W ? 128 : 84) * s); letra(j, cn, m.serifa, 400, "center", "top"); j.fillStyle = tinta; j.fillText(nome, W / 2, y); y += cn * 1.12;
  j.fillRect(mg, y, larg, 5 * s); j.fillRect(mg, y + 11 * s, larg, 2 * s); y += 34 * s;
  const deitado = W > H, col = deitado ? larg * 0.46 : larg, ls = quebra(manchete, Array.from(manchete).length > (deitado ? 18 : 14) ? (Array.from(manchete).length > 34 ? 3 : 2) : 1), cm = Math.min(...ls.map(l => cabe(j, l, m.serifa, 400, col, (deitado ? 118 : 150) * s))); ls.forEach(l => { letra(j, cm, m.serifa, 400, deitado ? "left" : "center", "top"); j.fillText(l, deitado ? mg : W / 2, y); y += cm * 1.02; }); y += 22 * s;
  // a foto: pontos que engordam no escuro
  const fx = deitado ? mg + larg * 0.5 : mg, fy = deitado ? H * 0.05 + cn * 1.12 + 34 * s : y, fw = deitado ? larg * 0.5 : larg, fh = deitado ? H * 0.95 - fy : Math.min(H * 0.8 - y, fw * 0.95), z = Math.max(fw / W, fh / H, fh / (cab.a * 2.5)), ox = clampa(fx + fw / 2 - cab.x * z, fx + fw - W * z, fx), oy = clampa(fy + fh * 0.16 - cab.topo * z, fy + fh - H * z, fy);
  j.save(); j.beginPath(); j.rect(fx, fy, fw, fh); j.clip(); j.fillStyle = "#e2dbc9"; j.fillRect(fx, fy, fw, fh); const pt = 9 * s, cols = Math.round((W * z) / pt), lins = Math.round((H * z) / pt), a = c.amostra(c.fundo, Math.min(cols, 400), Math.min(lins, 720)), ac = Math.min(cols, 400), al = Math.min(lins, 720); j.fillStyle = tinta; j.beginPath();
  for (let l = 0; l * pt * 0.86 < fh + pt; l++) for (let x = 0; x * pt < fw + pt; x++) { const px = fx + (x + (l % 2) / 2) * pt, py = fy + l * pt * 0.86, ix = Math.floor(((px - ox) / (W * z)) * ac), iy = Math.floor(((py - oy) / (H * z)) * al); if (ix < 0 || iy < 0 || ix >= ac || iy >= al) continue; const r = pt * 0.68 * Math.sqrt(clamp01(1.02 - lum(a, (iy * ac + ix) * 4))); if (r > 0.5) { j.moveTo(px + r, py); j.arc(px, py, r, 0, TAU); } } j.fill(); j.restore();
  // as colunas: riscos no lugar do texto miúdo
  const cy0 = deitado ? y : fy + fh + 30 * s, cw = deitado ? larg * 0.46 : larg, ncol = deitado ? 2 : 3; j.fillStyle = cor(tinta, 0.5); for (let n = 0; n < ncol; n++) for (let l = 0; cy0 + l * 24 * s < H * 0.94; l++) j.fillRect(mg + n * (cw / ncol + 6 * s), cy0 + l * 24 * s, (cw / ncol - 26 * s) * (l % 7 === 6 ? 0.55 : 0.92 + 0.08 * acaso(l, n)), 8 * s);
  const meio = (y1: number) => W / 2 + (acaso(Math.round(y1 / (22 * s)), 3) - 0.5) * 64 * s + Math.sin(y1 / (140 * s)) * 34 * s;
  const lado = (dir: number, borda: number) => { g.beginPath(); g.moveTo(dir < 0 ? -20 : W + 20, -20); for (let y1 = -20; y1 <= H + 40; y1 += 22 * s) g.lineTo(meio(y1) + dir * -borda * (0.5 + acaso(Math.round(y1 / (22 * s)), 7)), y1); g.lineTo(dir < 0 ? -20 : W + 20, H + 40); g.closePath(); };
  g.save(); g.globalAlpha = clamp01(u * 14); const e = 1.22 - 0.22 * bate; g.translate(W / 2, H / 2); g.scale(e, e); g.rotate((1 - bate) * -0.06); g.translate(-W / 2, -H / 2);
  if (abre <= 0) g.drawImage(f.tela, 0, 0, W, H);
  else for (const dir of [-1, 1]) { g.save(); g.translate(dir * (abre * 16 * s + rasga * W * 0.72), rasga * H * 0.05); g.translate(W / 2, H); g.rotate(dir * rasga * 0.2); g.translate(-W / 2, -H); g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 34 * s; lado(dir, 0); g.fillStyle = "#fffdf6"; g.fill(); g.restore(); lado(dir, -22 * s); g.clip(); g.drawImage(f.tela, 0, 0, W, H); g.restore(); }
  g.restore();
};

/* ---- o quadro e a câmera ---- */

/** Um papel cobre o quadro com a palavra vazada; a câmera mergulha dentro de uma letra até o vídeo abrir. */
const mergulho: Pinta = (c, k, m) => {
  comum(c);
  const { ctx: g, W, H, u, d } = c, t = k.texto || "dentro", ls = quebra(t, W > H || Array.from(t).length < 10 ? 1 : 2), f = c.folha(6), j = f.ctx, corpo = Math.min(...ls.map(l => cabe(j, l, m.titulo, 900, W * 0.88, H * 0.42)));
  j.fillStyle = "#000"; letra(j, corpo, m.titulo, 900); ls.forEach((l, i) => j.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * corpo * 0.96));
  // o ponto mais largo por dentro de uma letra: é por ele que a câmera passa
  const cols = 160, lins = Math.round((160 * H) / W), a = c.amostra(f.tela, cols, lins), cheio = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < lins && a[(y * cols + x) * 4 + 3]! > 200; let bx = cols / 2, by = lins / 2, br = 0;
  for (let y = 0; y < lins; y++) for (let x = 0; x < cols; x++) { if (!cheio(x, y)) continue; let r = br; while (r < 40 && [0, 1, 2, 3, 4, 5, 6, 7].every(n => cheio(Math.round(x + Math.cos((n / 8) * TAU) * (r + 1)), Math.round(y + Math.sin((n / 8) * TAU) * (r + 1))))) r++; if (r > br) [bx, by, br] = [x, y, r]; }
  const cobre = passa(u, 0, 0.16, "saida"), dura = Math.min(0.62, d * 0.55), vai = passa(u, d - dura, dura, "entrada"), px = ((bx + 0.5) / cols) * W, py = ((by + 0.5) / lins) * H, max = Math.max(30, (Math.hypot(W, H) * 1.5) / Math.max(4, (br * W) / cols)), z = Math.exp(Math.log(max) * vai) * (1 + 0.05 * u);
  const v = c.folha(7), q = v.ctx; q.fillStyle = m.papel; q.fillRect(0, 0, W, H); q.globalCompositeOperation = "destination-out"; q.fillStyle = "#000"; const ax = px + (W / 2 - px) * vai, ay = py + (H / 2 - py) * vai; q.translate(ax, ay); q.scale(z, z); q.translate(-px, -py); letra(q, corpo, m.titulo, 900); ls.forEach((l, i) => q.fillText(l, W / 2, H / 2 + (i - (ls.length - 1) / 2) * corpo * 0.96));
  if (vai < 1) { g.save(); g.globalAlpha = cobre; g.drawImage(v.tela, 0, 0, W, H); g.restore(); }
};

/** O quadro se inclina e se abre em camadas, cada uma com o nome dela, e se junta de novo. */
const camadas: Pinta = (c, k, m) => {
  const { ctx: g, W, H, u, d } = c, s = S(c), p = passa(u, 0, 0.5, "expo") * (1 - passa(u, d - 0.4, 0.4, "expo")); if (p < 0.004) return comum(c);
  g.fillStyle = m.noite; g.fillRect(0, 0, W, H); const nomes = k.itens.length ? k.itens : ["Fundo", "Texto", "Você", "Som"], sala = c.vazio(), n = 4;
  const palavra = c.folha(0); { const t = (k.texto || "camadas").toLocaleUpperCase("pt-BR"), corpo = cabe(palavra.ctx, t, m.titulo, 800, W * 0.9, H * 0.24); letra(palavra.ctx, corpo, m.titulo, 800); palavra.ctx.fillStyle = m.marca; palavra.ctx.fillText(t, W / 2, Math.max(corpo * 0.7, c.cab.topo - corpo * 0.1)); }
  const lerp = (a: number, b: number) => a + (b - a) * p, passoX = (W > H ? 0.15 : 0.07) * W, passoY = (W > H ? 0.02 : 0.135) * H;
  for (let i = 0; i < n; i++) {
    g.save(); const o = i - (n - 1) / 2; g.translate(W / 2 + o * passoX * p, H / 2 + o * passoY * p); g.transform(lerp(1, 0.6), lerp(0, 0.17), lerp(0, -0.2), lerp(1, 0.44), 0, 0); g.translate(-W / 2, -H / 2);
    const a = clamp01(p * 3); if (i === 0) { g.drawImage(sala, 0, 0, W, H); } else { g.fillStyle = `rgba(255,255,255,${(0.07 * a).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    if (i === 1) { g.globalAlpha = a; g.drawImage(palavra.tela, 0, 0, W, H); g.globalAlpha = 1; } if (i === 2) g.drawImage(c.pessoa, 0, 0, W, H);
    if (i === 3) { g.globalAlpha = a; const b = 46, bw = W / b; g.fillStyle = "#fff"; for (let j = 0; j < b; j++) { const hh = H * 0.2 * (0.15 + 0.85 * Math.abs(Math.sin(j * 0.55 + u * 9) * Math.cos(j * 0.23 - u * 5))); caixa(g, j * bw + bw * 0.22, H * 0.8 - hh / 2, bw * 0.56, hh, bw * 0.28); g.fill(); } g.globalAlpha = 1; }
    g.strokeStyle = `rgba(255,255,255,${(0.75 * a).toFixed(3)})`; g.lineWidth = 5 * s; g.strokeRect(0, 0, W, H);
    if (nomes[i]) { const q = passa(u, 0.34 + i * 0.07, 0.2, "saida") * a; g.globalAlpha = q; letra(g, 62 * s, m.texto, 800, "left"); const lw = g.measureText(nomes[i]!).width + 60 * s; g.fillStyle = i === 2 ? m.marca : "#fff"; caixa(g, 24 * s, 24 * s, lw, 108 * s, 20 * s); g.fill(); g.fillStyle = i === 2 && !claro(m.marca) ? "#fff" : m.tinta; g.fillText(nomes[i]!, 54 * s, 81 * s); }
    g.restore();
  }
};

/** Uma linha branca corta o quadro na diagonal, a metade de cima desliza e volta. */
const corte: Pinta = (c, _k, m) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), cy = cab.topo + cab.a * 1.25, inc = -0.3, y0 = cy - inc * cab.x, y1 = y0 + inc * W, risca = passa(u, 0.06, 0.1, "corte") ? passa(u, 0.06, 0.12, "saida") : 0;
  const abre = passa(u, 0.24, 0.3, "expo") * (1 - passa(u, d - 0.3, 0.26, "expo")), L = Math.hypot(1, inc), dx = (W * 0.11 * abre) / L, dy = dx * inc - 10 * s * abre; g.fillStyle = m.marca; g.fillRect(0, 0, W, H);
  const parte = (cima: boolean, x: number, y: number) => { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-W, y0 - inc * W); g.lineTo(2 * W, y1 + inc * W); g.lineTo(2 * W, cima ? -H : 2 * H); g.lineTo(-W, cima ? -H : 2 * H); g.closePath(); g.clip(); g.drawImage(c.fundo, 0, 0, W, H);
    // o que a metade deixa para trás é a própria sala, nunca um buraco
    g.restore(); };
  g.drawImage(c.fundo, 0, 0, W, H); if (abre > 0) { g.save(); g.fillStyle = cor(m.marca, 1); g.fillRect(0, 0, W, H); g.restore(); parte(false, -dx * 0.5, -dy * 0.5); g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 40 * s; parte(true, dx, dy); g.restore(); }
  const some = 1 - passa(u, 0.24, 0.16, "saida"); if (risca > 0 && some > 0) { g.save(); g.globalAlpha = some; g.strokeStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 30 * s; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(0, y0); g.lineTo(W * risca, y0 + (y1 - y0) * risca); g.stroke(); g.restore(); }
};

/** O foco sai do fundo e vai para a pessoa, com a câmera respirando. */
const foco: Pinta = (c) => {
  const { ctx: g, W, H, u, d, cab } = c, s = S(c), chega = passa(u, 0, 0.22, "saida"), troca = passa(u, d * 0.38, Math.min(0.5, d * 0.35), "meio"), volta = 1 - passa(u, d - 0.28, 0.28, "saida");
  const rf = 26 * s * troca * volta, rp = 20 * s * chega * (1 - troca), z = 1 + 0.045 * Math.sin(Math.PI * clamp01(u / d)); g.save(); g.translate(cab.x, cab.topo); g.scale(z, z); g.translate(-cab.x, -cab.topo);
  if (rf < 0.5 && rp < 0.5) comum(c); else { borrado(c, g, c.vazio(), rf, 2); borrado(c, g, c.pessoa, rp, 3); } g.restore();
};

/** A sala cresce por trás enquanto a pessoa fica do mesmo tamanho, e volta. */
const aproxima: Pinta = (c) => {
  const { ctx: g, W, H, u, d, cab } = c, volta = Math.min(0.45, d * 0.3), p = passa(u, 0, d - volta, "meio") * (1 - passa(u, d - volta, volta, "meio")); if (p < 0.002) return comum(c);
  const z = 1 + 0.7 * p, cy = cab.topo + cab.a * 0.5; g.drawImage(c.vazio(), cab.x - cab.x * z, cy - cy * z, W * z, H * z);
  const v = g.createRadialGradient(cab.x, cy, cab.a, cab.x, cy, Math.hypot(W, H) * 0.7); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(0,0,0,${(0.4 * p).toFixed(3)})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  // só onde há gravação: com a pessoa num lado do quadro, a sala não cresce por cima do resto
  g.globalCompositeOperation = "destination-in"; g.drawImage(c.fundo, 0, 0, W, H); g.globalCompositeOperation = "source-over"; elaPorCima(c);
};

/** A pessoa se desfaz em pontinhos, da esquerda para a direita, e a sala fica vazia. */
const sopro: Pinta = (c) => {
  const { ctx: g, W, H, u, d } = c, s = S(c), some = Math.max(0.5, Math.min(d * 0.62, 1.4)); if (u < 0.05) return comum(c);
  g.drawImage(c.vazio(), 0, 0, W, H); const frente = (y: number) => -W * 0.12 + W * 1.3 * passa(u, 0.05, some, "meio") + Math.sin(y / (90 * s)) * 34 * s + Math.sin(y / (37 * s) + u * 5) * 14 * s;
  g.save(); g.beginPath(); g.moveTo(W * 1.4, -10); for (let y = -10; y <= H + 20; y += 16 * s) g.lineTo(frente(y), y); g.lineTo(W * 1.4, H + 20); g.closePath(); g.clip(); elaPorCima(c); g.restore();
  const cela = (c.fundo.width < W ? 18 : 10) * s, cols = Math.ceil(W / cela), lins = Math.ceil(H / cela), t = c.amostra(c.pessoa, cols, lins), vel = (W * 1.3) / some;
  // são milhares de pontos: vão direto nos pixels de uma folha com metade do tamanho, de uma vez (um a um, cada quadro levava segundos)
  const lw = Math.ceil(W / 2), lh = Math.ceil(H / 2), px = new ImageData(lw, lh), o = px.data;
  for (let y = 0; y < lins; y++) {
    const f = frente(y * cela);
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (t[i + 3]! < 120) continue;
      const n = y * cols + x, foi = (f - x * cela) / vel - acaso(n, 2) * 0.1, q = foi / (0.45 + 0.5 * acaso(n, 3));
      if (foi <= 0 || q >= 1) continue;
      const x0 = Math.round((x * cela + q ** 1.4 * (170 + 330 * acaso(n, 4)) * s + Math.sin(q * 5 + acaso(n, 5) * 6) * 26 * s * q) / 2);
      const y0 = Math.round((y * cela - q ** 1.6 * (40 + 330 * acaso(n, 6)) * s) / 2);
      const r = Math.max(1, Math.round((cela * (1.05 - 0.75 * q)) / 2)), a = 1 - q ** 2;
      for (let yy = Math.max(0, y0); yy < Math.min(lh, y0 + r); yy++)
        for (let xx = Math.max(0, x0); xx < Math.min(lw, x0 + r); xx++) {
          const k = (yy * lw + xx) * 4, b = (o[k + 3]! / 255) * (1 - a), soma = a + b;
          for (let v = 0; v < 3; v++) o[k + v] = (t[i + v]! * a + o[k + v]! * b) / soma;
          o[k + 3] = soma * 255;
        }
    }
  }
  const p = document.createElement("canvas"); p.width = lw; p.height = lh; p.getContext("2d")!.putImageData(px, 0, 0);
  g.drawImage(p, 0, 0, lw * 2, lh * 2);
};

export const PINTAR: Record<Efeito, Pinta> = { selecao, fila, relogio, teclado, anel, codigo, parede, mergulho, comentario, camadas, rabisco, corte, etiquetas, foco, cedula, audio, manga, aproxima, jornal, sopro };
