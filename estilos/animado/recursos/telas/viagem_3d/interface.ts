import { ICONES } from "../icones";
import { escreveNumero } from "./roteiro";

/* A TELA DO CELULAR, pintada num canvas a cada quadro: 393 × 859 pontos, como o aparelho. Cada parte recebe os dados e o
   quanto já andou; nada aqui sabe de tempo. */
export const PONTOS = { l: 393, a: 859 };
export type Tinta = { tinta: string; cinza: string; forte: string; de: string; ate: string; fundo: string; rosa: string; quente: string };
export type Q = CanvasRenderingContext2D;
/** A letra de cada folha (a da marca): quem abre a folha diz, e tudo o que se escreve nela sai assim. */
const letras = new WeakMap<Q, string>();
export const comLetra = (q: Q, familia: string) => { letras.set(q, `"${familia}", Inter, sans-serif`); return q; };
const letraDe = (q: Q) => letras.get(q) ?? "Inter, sans-serif";

export const texto = (q: Q, s: string, x: number, y: number, o: { t: number; p?: number; cor: string; lado?: CanvasTextAlign; junta?: number; cabe?: number }) => {
  const poe = (t: number) => { q.font = `${o.p ?? 500} ${t}px ${letraDe(q)}`; q.letterSpacing = `${(o.junta ?? -0.02) * t}px`; };
  poe(o.t);
  // o que não cabe encolhe até caber
  const l = o.cabe ? q.measureText(s).width : 0; if (o.cabe && l > o.cabe) poe((o.t * o.cabe) / l);
  q.textAlign = o.lado ?? "left"; q.textBaseline = "alphabetic"; q.fillStyle = o.cor;
  q.fillText(s, x, y + o.t * 0.364);
};
export const caixa = (q: Q, x: number, y: number, l: number, a: number, r: number, cor: string | CanvasGradient, sombra?: [number, number, string]) => {
  q.save();
  if (sombra) { q.shadowBlur = sombra[0] * q.getTransform().a; q.shadowOffsetY = sombra[1] * q.getTransform().a; q.shadowColor = sombra[2]; }
  q.fillStyle = cor; q.beginPath(); q.roundRect(x, y, l, a, r); q.fill(); q.restore();
};
const SOMBRA: [number, number, string] = [16, 5, "rgba(150,95,95,.13)"];
export const degrade = (q: Q, x: number, y: number, l: number, a: number, de: string, ate: string) => { const g = q.createLinearGradient(x, y, x + l, y + a); g.addColorStop(0, de); g.addColorStop(1, ate); return g; };

/* ---- os ícones da biblioteca, num quadrado de 24 ---- */
export const icone = (q: Q, nome: string, x: number, y: number, t: number, cor: string, grosso = 1.9) => {
  const formas = Object.hasOwn(ICONES, nome) ? ICONES[nome]! : [];
  q.save(); q.translate(x - t / 2, y - t / 2); q.scale(t / 24, t / 24); q.strokeStyle = q.fillStyle = cor; q.lineWidth = grosso; q.lineCap = "round"; q.lineJoin = "round";
  for (const f of formas) {
    const n = (k: string) => Number(f[k] ?? 0), p = f.t === "path" ? new Path2D(String(f.d)) : new Path2D();
    if (f.t === "circle") p.arc(n("cx"), n("cy"), n("r"), 0, 7);
    if (f.t === "rect") p.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
    if (f.cheio) q.fill(p); else q.stroke(p);
  }
  q.restore();
};

/* ---- as partes ---- */
export const fundoDaTela = (q: Q, c: Tinta) => {
  q.fillStyle = c.fundo; q.fillRect(0, 0, PONTOS.l, PONTOS.a);
  const mancha = (x: number, y: number, r: number, cor: string) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, cor.replace(/[\d.]+\)$/, "0)")); q.fillStyle = g; q.fillRect(0, 0, PONTOS.l, PONTOS.a); };
  mancha(390, 60, 330, c.quente); mancha(0, 700, 420, c.rosa);
};
export const barraDeCima = (q: Q, c: Tinta) => {
  texto(q, "9:41", 35, 30.5, { t: 17, p: 680, cor: c.tinta });
  q.fillStyle = c.tinta;
  [4.5, 6.8, 9.2, 11.6].forEach((a, i) => { q.beginPath(); q.roundRect(306 + i * 4.8, 36.5 - a, 3.1, a, 0.8); q.fill(); });
  q.strokeStyle = c.tinta; q.lineCap = "butt"; q.lineWidth = 2.1;
  [3.4, 6.8, 10.2].forEach(r => { q.beginPath(); q.arc(336.5, 36.6, r, -Math.PI * 0.75, -Math.PI * 0.25); q.stroke(); });
  q.beginPath(); q.arc(336.5, 35.6, 1.5, 0, 7); q.fill();
  q.globalAlpha = 0.4; q.lineWidth = 1; q.beginPath(); q.roundRect(350.5, 25, 23, 11.5, 3.6); q.stroke(); q.globalAlpha = 1;
  q.beginPath(); q.roundRect(352.3, 26.8, 18, 7.9, 2.2); q.fill();
};
/** A ilha: `l` a largura dela; o recado (de um lado e do outro) aparece em `a`. */
export const ilha = (q: Q, l: number, alto: number, c: Tinta, recado?: { de: string; ate: string; a: number }) => {
  const x = PONTOS.l / 2;
  caixa(q, x - l / 2, 28.6 - alto / 2, l, alto, alto / 2, "#0d0809");
  if (recado && recado.a > 0.01) {
    q.save(); q.globalAlpha = recado.a;
    texto(q, recado.de, x - l / 2 + 20, 28.6, { t: 16.5, p: 600, cor: "#f6efec", cabe: recado.ate ? l * 0.42 : l - 72 });
    texto(q, recado.ate, x + l / 2 - 44, 28.6, { t: 16.5, p: 600, cor: "#f6efec", lado: "right", cabe: l * 0.34 });
    q.fillStyle = degrade(q, x + l / 2 - 36, 16, 24, 24, c.de, c.ate); q.beginPath(); q.arc(x + l / 2 - 22.5, 28.6, 12.5, 0, 7); q.fill();
    icone(q, "ok", x + l / 2 - 22.5, 28.6, 16, "#fff", 2.8);
    q.restore();
  }
};
/** O número que rola: cada casa é uma roda. `anda` = quanto ele muda por quadro (é o borrão das casas que correm). `cabe` =
    a largura que ele pode tomar, contando o maior valor que vai mostrar. */
export const numero = (q: Q, v: number, x: number, y: number, t0: number, cor: string, anda: number, o: { antes: string; casas: number; depois: string; maior: number; cabe: number }) => {
  q.save();
  const fundo = q.globalAlpha; // quem chama já pode estar apagando a tela
  q.letterSpacing = "0px"; q.textBaseline = "alphabetic"; q.fillStyle = cor;
  const poe = (t: number) => { q.font = `680 ${t}px ${letraDe(q)}`; };
  const largura = (s: string, t: number) => [...s].reduce((l, ch) => l + (/\d/.test(ch) ? 0.622 : 0.25) * t, 0);
  poe(t0);
  const junto = q.measureText(o.antes).width + q.measureText(o.depois).width + largura(escreveNumero(o.maior, o.casas), t0), t = t0 * Math.min(1, o.cabe / junto);
  poe(t);
  const casa = 0.622 * t, base = y + t * 0.364, passo = t * 0.98;
  const certo = Math.round(Math.max(0, v) * 10 ** o.casas) / 10 ** o.casas, s = escreveNumero(certo, o.casas);
  let px = x;
  q.textAlign = "left"; q.fillText(o.antes, px, base); px += q.measureText(o.antes).width - 0.012 * t;
  const digitos = s.replace(/\D/g, "").length;
  let k = 0;
  for (const ch of s) {
    q.textAlign = "center";
    if (ch === "," || ch === ".") { q.fillText(ch, px + 0.125 * t, base); px += 0.25 * t; continue; }
    const peso = 10 ** (digitos - 1 - k - o.casas); k++;
    const corre = Math.abs(anda) / peso; // casas por quadro
    const m = (z: number) => String(((z % 10) + 10) % 10);
    q.save();
    q.beginPath(); q.rect(px - 0.1 * t, y - t * 0.6, casa + 0.2 * t, t * 1.2); q.clip();
    if (corre > 6) {
      // correndo: vários algarismos no mesmo lugar, cada um meio apagado (o olho não pega nenhum)
      const acaso = (i: number) => { const s2 = Math.sin((certo * 13.7 + k * 41.3 + i * 77.7) * 1.31) * 43758.5; return s2 - Math.floor(s2); };
      for (let i = 0; i < 3; i++) { q.globalAlpha = fundo * 0.21; q.fillText(["3", "8", "0", "8", "5", "3", "6"][Math.floor(acaso(i) * 7)]!, px + casa / 2, base + (acaso(i + 9) - 0.5) * 0.14 * t); }
    } else {
      const d = Math.floor(certo / peso + 1e-6), g2 = Math.min(1, Math.max(0, (corre - 0.8) / 4));
      q.globalAlpha = fundo * (1 - 0.35 * g2); q.fillText(m(d), px + casa / 2, base);
      if (g2 > 0.15) { q.globalAlpha = fundo * (0.4 * g2); q.fillText(m(d + (anda > 0 ? -1 : 1)), px + casa / 2, base + 0.05 * passo); }
    }
    q.restore();
    px += casa;
  }
  if (o.depois) { q.textAlign = "left"; q.fillText(o.depois, px, base); }
  q.restore();
};
/** A barra de baixo: `qual` pode ser quebrado (a bolinha corre de um ícone para o outro). */
export const abas = (q: Q, qual: number, c: Tinta, icones = ["predio", "grafico", "arrow", "wallet"]) => {
  caixa(q, 26, 772, 342, 65, 32.5, "#f7f8f6", [22, 6, "rgba(150,90,95,.22)"]);
  const xs = [69, 154, 240, 325], i = Math.min(2, Math.floor(qual)), bx = xs[i]! + (xs[i + 1]! - xs[i]!) * (qual - i);
  caixa(q, bx - 35, 779, 70, 51, 25.5, c.rosa);
  icones.forEach((n, k) => { const p = Math.max(0, 1 - Math.abs(qual - k) * 1.6); icone(q, n, xs[k]!, 804.5, 34, "#2a2325", 2); if (p > 0) { q.save(); q.globalAlpha = p; icone(q, n, xs[k]!, 804.5, 34, "#fffdfc", 2.2); icone(q, n, xs[k]!, 804.5, 34, c.forte, 1.85); q.restore(); } });
};
/** A janela do pote (onde as moedas caem). */
export const pote = (q: Q, y: number, a: number) => {
  caixa(q, 12, y, 369, a, 37, "#f3efec", SOMBRA);
  const g = q.createLinearGradient(0, y, 0, y + a); g.addColorStop(0, "#f1f2ef"); g.addColorStop(0.35, "#f2eeeb"); g.addColorStop(1, "#f3e6e2");
  caixa(q, 12, y, 369, a, 37, g);
};
export const pontilhado = (q: Q, ys: number[], a: number) => { q.save(); q.globalAlpha = a; q.strokeStyle = "rgba(190,160,150,.55)"; q.lineWidth = 0.8; q.setLineDash([1.2, 6]); for (const y of ys) { q.beginPath(); q.moveTo(34, y); q.lineTo(359, y); q.stroke(); } q.restore(); };
export const cartaoBranco = (q: Q, x: number, y: number, l: number, a: number, r: number) => caixa(q, x, y, l, a, r, "#f4f5f3", SOMBRA);
export const pilula = (q: Q, s: string, x: number, y: number, l: number, a: number, fundo: string | CanvasGradient, cor: string, t: number, p = 600) => { caixa(q, x, y, l, a, a / 2, fundo); texto(q, s, x + l / 2, y + a / 2, { t, p, cor, lado: "center" }); };
export type Linha = { icone: string; nome: string; valor: string; nova?: boolean };
const linha = (q: Q, l: Linha, y: number, c: Tinta, a: number) => {
  q.save(); q.globalAlpha *= a;
  cartaoBranco(q, 24, y, 352, 73, 22);
  if (l.nova) caixa(q, 30.5, y + 14.5, 44, 44, 13, degrade(q, 30, y + 14, 44, 44, c.de, c.ate));
  else caixa(q, 30.5, y + 14.5, 44, 44, 13, c.rosa);
  icone(q, l.icone || "ok", 52.5, y + 36.5, 25, l.nova ? "#fff" : c.forte, l.nova ? 2.1 : 1.7);
  texto(q, l.nome, 90, y + 36.5, { t: 21, p: 520, cor: c.tinta, junta: -0.03, cabe: l.valor ? 165 : 268 });
  texto(q, l.valor, 361, y + 36.5, { t: 21, p: 520, cor: c.tinta, lado: "right", junta: -0.03, cabe: 98 });
  q.restore();
};
/** O lugar de uma linha que ainda não chegou. */
const vazia = (q: Q, y: number, c: Tinta, a: number) => { q.save(); q.globalAlpha *= a; caixa(q, 24, y, 352, 73, 22, "rgba(255,255,255,.55)"); caixa(q, 30.5, y + 14.5, 44, 44, 13, c.rosa); caixa(q, 90, y + 29, 120, 14, 7, c.rosa); caixa(q, 300, y + 29, 61, 14, 7, c.rosa); q.restore(); };
/** A lista que se empilha de cima para baixo: cada linha entra na sua hora (`p`, 0 a 1) no lugar que estava guardado. */
export const pilhaDeLinhas = (q: Q, linhas: (Linha & { p: number })[], y0: number, passo: number, c: Tinta) => linhas.forEach((l, i) => { const y = y0 + i * passo; if (l.p < 1) vazia(q, y, c, 1 - l.p); if (l.p > 0) linha(q, l, y + 26 * (1 - l.p), c, Math.min(1, l.p * 1.6)); });
/** A lista que recebe uma linha nova por cima e empurra as outras: `entra` (0 a 1) é quanto a primeira já desceu. */
export const lista = (q: Q, linhas: Linha[], entra: number, y0: number, c: Tinta, cabem = 3, passo = 81) => {
  q.save();
  q.beginPath(); q.rect(0, y0 - 14, PONTOS.l, passo * cabem + 22); q.clip();
  for (let i = 0; i < cabem + 1; i++) {
    const l = linhas[i], y = y0 + (i - (1 - entra)) * passo, some = Math.max(0, Math.min(1, (y0 + passo * (cabem - 0.15) - y) / (passo * 0.5)));
    if (l) linha(q, l, y, c, i === 0 ? Math.min(1, entra * 1.6) : some); else vazia(q, y, c, some);
  }
  q.restore();
};
/** As ondas do encosto do cartão, dentro da caixa vazia. */
export const vaga = (q: Q, ondas: { r: number; a: number }[], cor: string, chao: string) => {
  const [x, y, l, a] = [16, 491, 361, 226];
  caixa(q, x, y, l, a, 24, chao);
  q.save(); q.beginPath(); q.roundRect(x, y, l, a, 24); q.clip(); q.strokeStyle = cor;
  for (const o of ondas) { q.globalAlpha = o.a; q.lineWidth = 5; q.beginPath(); q.arc(x + l / 2, y + a / 2, o.r, 0, 7); q.stroke(); }
  q.restore();
};
