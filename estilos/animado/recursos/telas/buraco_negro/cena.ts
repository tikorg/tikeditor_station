import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, HalfFloatType, LinearSRGBColorSpace, Mesh, NoToneMapping, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Texture,
} from "three";
import { luminance, mix as mistura } from "../../theme";
import { textura } from "../palco_3d";
import { clareiaALetraEscura } from "./logo_no_escuro";
import { beiraDaSombra, Buraco, type Aparencia } from "./buraco";
import { BASE, chao, desenho, folhinha, icone, sobre, Texto, TOM, type Folhinha, type Fonte } from "./kit";
import { Luz } from "./luz";
import {
  acaso, agora, atravessaEm, digita, envia, fimDe, instantes, kf, lugares, mix, nitidez, OLHO, pr, pulso, sai, suave, TEMPO, temBuraco, vezDaRoda, vistaEm,
  type CenaDoBuraco, type Filme, type ItemDoBuraco, type Vista,
} from "./roteiro";

/* O DESENHO DO BURACO NEGRO: cada instante é uma função do segundo, e o quadro é a soma de vários instantes. O que está atrás do buraco
   vai primeiro para uma folha, e é ela que o buraco entorta; o que está na frente vem por cima. O mesmo segundo dá sempre o mesmo quadro. */

/** `viva` = o disco; `clara` = onde ele estoura; `funda` = a luz que sobra; as três saem da cor da marca. */
export type Tintas = { marca: string; acento: string; viva: string; clara: string; funda: string; letra: string };
/** A logo como ela aparece no preto: a letra escura clareada. */
const logoNoEscuro = (t: Texture): Texture => {
  const im = t.image as HTMLImageElement, l0 = im.naturalWidth || im.width, a0 = im.naturalHeight || im.height, k = Math.min(1, 1400 / Math.max(l0, a0)), l = Math.max(1, Math.round(l0 * k)), a = Math.max(1, Math.round(a0 * k));
  let mudou = 0; const nova = desenho(l, a, q => { q.drawImage(im, 0, 0, l, a); const d = q.getImageData(0, 0, l, a); mudou = clareiaALetraEscura(d.data, l, a); q.putImageData(d, 0, 0); });
  if (!mudou) { nova.dispose(); return t; }
  t.dispose(); return nova;
};
export type Marca = { nome: string; emCor: string; selo: string; logo: string | null };
export type Montagem = Filme & { largura: number; altura: number; familia: string; tintas: Tintas; marca: Marca; imagens: Record<string, string>; ritmo: boolean };

const RAD = Math.PI / 180, FOCO = 4;
const cor3 = (x: string) => new Color(x);
/** Uma frase posta no quadro: cada letra com o seu lugar, a palavra a que pertence e a cor dela. */
type Posta = { m: Folhinha; l: number; x: number; y: number; S: number; pal: number; cor: Color };
type Frase = { grupo: Group; letras: Posta[]; palavras: number };
type Cartao = { m: Mesh; fila: number; ang: number; sorte: number; eu: number };

export class CenaDoFilme {
  readonly r: WebGLRenderer;
  private luz: Luz; private buraco = new Buraco(); private quadro: WebGLRenderTarget; private atras: WebGLRenderTarget;
  private W = 0; private H = 0; private A: number; private d: boolean;
  private tela = new PerspectiveCamera(2 * Math.atan(1 / FOCO) / RAD, 1, 0.05, 50); private mundo = new PerspectiveCamera(); private solta = new Scene(); private solto: [number, number] = [0, 0];
  private feito = "";
  constructor(caixa: HTMLElement, private M: Montagem) {
    const r = (this.r = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }));
    r.setPixelRatio(1); r.autoClear = false; r.toneMapping = NoToneMapping; r.outputColorSpace = LinearSRGBColorSpace;
    Object.assign(r.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    caixa.appendChild(r.domElement);
    this.A = M.largura / M.altura; this.d = M.deitado; this.luz = new Luz(r);
    this.quadro = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: true }); this.atras = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: true });
    this.tela.aspect = this.A; this.tela.position.z = FOCO; this.tela.updateProjectionMatrix(); this.mundo.matrixAutoUpdate = false;
  }
  private de(deitado: number, emPe: number) { return this.d ? deitado : emPe; }
  private get olho() { return this.M.olho ?? OLHO; }
  private bate(t: number, cai = 9) { return this.M.ritmo ? pulso(t, this.M.passo, cai) : 0; }

  async monta() {
    const { cenas, imagens } = this.M, urls = new Set(cenas.flatMap(c => (c.itens ?? []).flatMap(x => (x.imagem && (c.jeito === "orbita" || c.jeito === "solta") ? [x.imagem] : []))));
    const figuras = new Map<string, Texture>(await Promise.all([...urls].map(async u => [u, await textura(imagens[u] ?? u)] as [string, Texture])));
    this.logo = this.M.marca.logo ? logoNoEscuro(await textura(this.M.marca.logo)) : null;
    this.frases = cenas.map(c => (c.jeito === "chega" || c.jeito === "engole" ? this.frase(c) : null));
    this.fichas = cenas.map(c => (c.jeito === "engole" ? c.itens!.map(x => this.pilula(x, "ficha")) : []));
    this.rodas = cenas.map(c => (c.jeito === "orbita" ? this.roda(c.itens!, figuras) : null));
    this.soltos = cenas.map(c => (c.jeito === "solta" ? this.artes(c.itens!, figuras, true).map(m => folhinha(m, 1, 1)) : []));
    if (cenas.some(c => !temBuraco(c.jeito))) this.montaMarca();
    this.caixas = cenas.map(c => (c.jeito === "chama" ? this.caixa(c) : null));
  }

  /* ---------- as letras ---------- */
  private fonte(peso: number): Fonte { return { nome: this.M.familia, peso, aperto: -0.03 }; }
  private frase(c: CenaDoBuraco): Frase {
    const g = new Group(), letras: Posta[] = [], cabe = 2 * this.A * this.de(0.8, 0.86), claro = cor3(this.M.tintas.letra), emCor = cor3(mistura(this.M.tintas.viva, "#ffffff", 0.12));
    const ditas = [...(c.palavra ?? "").trim().split(/\s+/).map(s => ({ s, cor: claro })), ...(c.destaque ?? "").trim().split(/\s+/).map(s => ({ s, cor: emCor }))].filter(x => x.s).map(x => ({ ...x, t: new Texto(x.s, this.fonte(700)) }));
    const VAO = 0.24, larg = (l: typeof ditas) => l.reduce((a, x) => a + x.t.largura, 0) + VAO * (l.length - 1);
    // cabe numa linha? Senão quebra em duas, onde elas ficam mais parecidas
    let S = this.de(0.2, 0.14), linhas = [ditas];
    if (larg(ditas) * S > cabe && ditas.length > 1) {
      let corte = 1, melhor = Infinity;
      for (let i = 1; i < ditas.length; i++) { const v = Math.max(larg(ditas.slice(0, i)), larg(ditas.slice(i))); if (v < melhor) { melhor = v; corte = i; } }
      linhas = [ditas.slice(0, corte), ditas.slice(corte)];
    }
    S = Math.min(S, cabe / Math.max(...linhas.map(larg), 0.1));
    const y0 = this.olho.alto ? this.de(0.62, 0.52) : this.de(-0.6, -0.42), alto = S * 1.14; let pal = 0;
    linhas.forEach((l, i) => { let x = (-larg(l) * S) / 2; for (const p of l) { for (const k of p.t.letras) { g.add(k.m); letras.push({ m: k.m, l: k.m.scale.x, x: x + k.x * S, y: y0 - i * alto + (linhas.length - 1) * alto * 0.4, S, pal, cor: p.cor }); } x += (p.t.largura + VAO) * S; pal++; } });
    if (c.linha?.trim()) {
      const t = new Texto(c.linha.trim(), { ...this.fonte(500), aperto: -0.015 }), s = Math.min(this.de(0.094, 0.064), cabe / t.largura), y = y0 - (ditas.length ? (linhas.length - 1) * alto * 0.6 + S * 0.66 + s * 0.85 : 0);
      for (const k of t.letras) { g.add(k.m); letras.push({ m: k.m, l: k.m.scale.x, x: (k.x - t.largura / 2) * s, y, S: s, pal, cor: cor3("#d9cfc8") }); }
      pal++;
    }
    return { grupo: g, letras, palavras: pal };
  }
  /** `some` 0 a 1: as letras dão a volta e caem no buraco, da última para a primeira. `foge`: passam pela câmera que mergulha. */
  private poeFrase(f: Frase, c: CenaDoBuraco, i: number, t: number, v: Vista) {
    const { passo } = this.M, fim = fimDe(this.M, i), z = atravessaEm(this.M, i), cai = z === null || c.jeito === "engole" ? fim - (c.jeito === "engole" ? 0.62 : 0.5) : null, n = f.letras.length;
    f.letras.forEach((k, j) => {
      const a = c.em + 0.1 + k.pal * Math.min(0.24, passo / 2), p = sai(pr(t, a, a + 0.2)), e = cai === null ? 0 : suave(pr(t, cai + (n - j) * (0.16 / n), cai + 0.3 + (n - j) * (0.16 / n))) ** 1.6, foge = z !== null && c.jeito !== "engole" ? suave(pr(t, z - 0.45, z - 0.1)) : 0;
      const rx = k.x - v.x, ry = k.y - v.y, an = 2.6 * e, q = (1 - e) * (1 + 2.4 * foge * foge), cs = Math.cos(an), sn = Math.sin(an), g = (1 - 0.8 * e) * (1 + 2.4 * foge * foge) * k.S, u = k.m.material.uniforms;
      k.m.position.set(v.x + (rx * cs - ry * sn) * q, v.y + (rx * sn + ry * cs) * q - (1 - p) * 0.07, 0); k.m.rotation.z = an; k.m.scale.set(k.l * g, 1.5 * g, 1);
      u.op!.value = p * (1 - pr(e, 0.88, 1)) * (1 - pr(foge, 0.3, 0.9)); u.luz!.value = 1 + 1.3 * (1 - p) + 0.8 * e; (u.cor!.value as Color).copy(k.cor).lerp(cor3(this.M.tintas.viva), e);
    });
    this.passa(f.grupo, this.tela);
  }

  /* ---------- as pílulas: o que cai no buraco e os comentários ---------- */
  private pilula(x: ItemDoBuraco, tipo: "ficha" | "comentario"): { m: Folhinha; l: number } {
    const T = this.M.tintas, q = document.createElement("canvas").getContext("2d")!, ficha = tipo === "ficha", letra = `600 54px "${this.M.familia}", Inter, sans-serif`, s = x.texto!.trim();
    q.font = letra;
    const fundo = x.cor ?? (ficha ? mistura(T.funda, "#100c0e", 0.88) : "#fff8f0"), tinta = luminance(fundo) > 0.42 ? "#1c1216" : "#fdf4ea", ic = x.icone ? 74 : 0, l = Math.ceil(q.measureText(s).width + ic + 92);
    return { l: l / 128, m: folhinha(desenho(l, 128, c => {
      c.fillStyle = fundo; c.strokeStyle = ficha ? mistura(T.viva, "#ffffff", 0.15) : fundo; c.lineWidth = 4; c.beginPath(); c.roundRect(4, 4, l - 8, 120, 60); c.fill(); c.globalAlpha = 0.65; c.stroke(); c.globalAlpha = 1;
      if (x.icone) icone(c, x.icone, 72, 64, 58, tinta);
      c.fillStyle = tinta; c.font = letra; c.textBaseline = "middle"; c.fillText(s, 46 + ic, 67);
    }), 1, 1) };
  }
  private poeFichas(c: CenaDoBuraco, i: number, t: number, v: Vista): { m: Folhinha; tras: boolean }[] {
    const fim = fimDe(this.M, i), cai = fim - TEMPO.cai, lados = c.palavra || c.destaque || c.linha;
    const onde: [number, number][] = this.d
      ? [[-1.3, 0.5], [1.3, 0.52], [-1.32, 0.14], [1.32, 0.16], [-1.26, -0.22], [1.26, -0.2], [-0.62, 0.8], [0.62, 0.81]]
      : lados ? [[-0.24, 0.79], [0.24, 0.665], [-0.24, 0.54], [0.26, 0.415], [-0.26, -0.16], [0.26, -0.24], [-0.1, 0.87], [0.02, -0.76]] : [[-0.22, 0.62], [0.24, 0.5], [-0.24, 0.38], [0.26, -0.36], [-0.24, -0.48], [0.2, -0.6], [0.02, 0.74], [-0.02, -0.72]];
    return this.fichas[i]!.map(({ m, l }, j) => {
      const a0 = c.itens![j]!.em, q = pr(t, a0, a0 + 0.12), f = pr(t, cai + j * 0.04, fim - 0.05 - (7 - j) * 0.015) ** 2.2, alto = this.de(0.19, 0.108), folga = this.A - this.de(0.12, 0.05) - (l * alto * 1.07) / 2 - 0.01;
      const x = Math.max(-folga, Math.min(folga, onde[j]![0])) - v.x, y = onde[j]![1] * (lados && !this.d && this.olho.alto ? -1 : 1) - v.y, ang = Math.atan2(y, x) + 3.6 * f, R = Math.hypot(x, y) * (1 - f) + 0.05, k = mix((1 + 0.05 * this.bate(t)) * (0.72 + 0.28 * sai(q)), 0.3, f);
      // (cada uma boia um pouco: nada fica parado esperando)
      m.position.set(v.x + Math.cos(ang) * R + 0.01 * Math.sin(t * 1.5 + j * 2), v.y + Math.sin(ang) * R + 0.012 * Math.sin(t * 1.9 + j), 0); m.scale.set(l * alto * k * (1 + f * 0.6), alto * k, 1); m.rotation.z = Math.sin(j * 2.7) * 0.08 + f * 3; m.material.uniforms.op!.value = q * (1 - pr(f, 0.8, 0.97));
      return { m, tras: f > 0.12 && Math.sin(ang) > 0 };
    });
  }

  /* ---------- os cartões em volta ---------- */
  /** O desenho de cada cartão. `redondo`: já com o canto e a beira de luz, para a folha solta. */
  private artes(itens: ItemDoBuraco[], figuras: Map<string, Texture>, redondo = false) {
    const { tintas: T, familia } = this.M, d = this.d, CW = d ? 1360 : 1000, CH = d ? 800 : 1240, k = (d ? 1 : 1.2) * (redondo ? 1.35 : 1), letra = (p: number, t: number) => `${p} ${t}px "${familia}", Inter, sans-serif`;
    const vezes = [T.marca, mistura(T.marca, "#0d0a12", 0.72), T.acento, "#fbf7f2"];
    return itens.map((x, j) => desenho(CW, CH, q => {
      if (redondo) { q.beginPath(); q.roundRect(6, 6, CW - 12, CH - 12, 76); q.clip(); }
      const base = x.cor ?? vezes[j % vezes.length]!, clara = luminance(base) > 0.36, tinta = clara ? "#17110f" : "#ffffff", m = d ? 60 : 64, im = x.imagem ? (figuras.get(x.imagem)!.image as HTMLImageElement) : null;
      const g = q.createRadialGradient(CW / 2, CH * 0.4, 60, CW / 2, CH * 0.5, CW * 0.8); g.addColorStop(0, mistura(base, "#ffffff", clara ? 0.3 : 0.14)); g.addColorStop(1, mistura(base, "#000000", clara ? 0.06 : 0.22)); q.fillStyle = g; q.fillRect(0, 0, CW, CH);
      const s = (x.texto ?? "").trim(); q.letterSpacing = "-0.045em"; q.font = letra(800, 400); const cabe = d && im ? CW * 0.46 : CW - 2 * m, mede = (x1: string) => (400 * cabe) / Math.max(1, q.measureText(x1).width);
      // no cartão pequeno, um nome comprido quebra em duas linhas em vez de encolher
      const ps = s.split(/\s+/), pares = ps.slice(1).map((_, n1) => [ps.slice(0, n1 + 1).join(" "), ps.slice(n1 + 1).join(" ")]).sort((a, b) => Math.min(...b.map(mede)) - Math.min(...a.map(mede))), teto = d ? 230 : 250;
      const dizeres = redondo && pares[0] && mede(s) < 0.8 * teto ? pares[0] : [s], corpo = Math.min(dizeres.length > 1 ? 0.8 * teto : teto, ...dizeres.map(mede)); q.font = letra(800, corpo);
      const y1 = m + corpo * 0.8, yT = y1 + (dizeres.length - 1) * corpo * 1.02, xT = m;
      if (im) {
        // a imagem inteira de um lado (deitado) ou embaixo (em pé), cortada para encher
        const [x0, y0, l, a] = d ? [CW * 0.54, m, CW * 0.46 - m, CH - 2 * m] : [m, yT + 60, CW - 2 * m, CH - yT - 60 - m - (x.linha ? 120 : 0)], e = Math.max(l / im.naturalWidth, a / im.naturalHeight);
        q.save(); q.beginPath(); q.roundRect(x0, y0, l, a, 40); q.clip(); q.drawImage(im, x0 + (l - im.naturalWidth * e) / 2, y0 + (a - im.naturalHeight * e) * 0.35, im.naturalWidth * e, im.naturalHeight * e); q.restore();
      } else if (x.icone) icone(q, x.icone, d ? CW * 0.74 : CW / 2, d ? CH * (dizeres.length > 1 ? 0.7 : 0.62) : CH * (dizeres.length > 1 ? 0.65 : 0.58), d ? (dizeres.length > 1 ? 340 : 400) : dizeres.length > 1 ? 480 : 560, tinta, 1.3);
      q.fillStyle = tinta; q.textBaseline = "alphabetic"; dizeres.forEach((x1, n1) => q.fillText(x1, xT, y1 + n1 * corpo * 1.02)); q.letterSpacing = "0px";
      if (x.linha) {
        q.font = letra(600, 56 * k); q.globalAlpha = 0.86; const larga = d ? CW * 0.46 : CW - 2 * m, linhas: string[] = [""];
        for (const p of x.linha.trim().split(/\s+/)) { const junto = `${linhas.at(-1)} ${p}`.trim(); if (q.measureText(junto).width > larga && linhas.at(-1)) linhas.push(p); else linhas[linhas.length - 1] = junto; }
        linhas.forEach((s1, n) => q.fillText(s1, m, CH - m - (linhas.length - 1 - n) * 66 * k)); q.globalAlpha = 1;
      }
      if (redondo) { q.strokeStyle = mistura(T.viva, "#ffffff", 0.15); q.lineWidth = 16; q.beginPath(); q.roundRect(6, 6, CW - 12, CH - 12, 76); q.stroke(); }
    }));
  }
  /** `solta`: cada cartão sai da sombra numa volta, passa do lugar e pousa; no fim todos caem de novo. */
  private soltos: Folhinha[][] = [];
  private poeSoltos(c: CenaDoBuraco, i: number, t: number, v: Vista): { m: Folhinha; tras: boolean }[] {
    const fim = fimDe(this.M, i), cai = fim - TEMPO.cai, n = c.itens!.length, prop = this.d ? 1.7 : 1000 / 1240, onde = lugares(n, this.d, this.A, prop), gira = this.olho.espelho, ultimo = c.itens![n - 1]!.em;
    return this.soltos[i]!.map((m, j) => {
      const a = c.itens![j]!.em, q = pr(t, a - 0.12, a + 0.3), p = sai(q), f = pr(t, cai + j * 0.05, fim - 0.05 - (6 - j) * 0.02) ** 2.2, { p: [x, y], l } = onde[j]!, R = Math.hypot(x, y), foge = 1 - p;
      const passa = 1 + 0.07 * Math.sin(Math.PI * pr(t, a + 0.02, a + 0.42)), ang = Math.atan2(y, x) - gira * 2.2 * foge + gira * 3.4 * f, raio = R * p * passa * (1 - f) + 0.03;
      // depois que todos pousaram, a batida passa de um em um
      const vez = t > ultimo + 0.4 && this.M.ritmo && Math.floor(t / this.M.passo + 1e-6) % n === j ? this.bate(t, 6) + 0.25 : 0, k = Math.max(0.02, mix(0.12, 1, p)) * mix(1, 0.12, f) * (1 + 0.05 * vez), u = m.material.uniforms;
      m.position.set(v.x + Math.cos(ang) * raio + 0.007 * Math.sin(t * 1.4 + j * 2) * p, v.y + Math.sin(ang) * raio + 0.009 * Math.sin(t * 1.8 + j) * p, 0); m.scale.set(l * k * (1 + 0.5 * f), (l / prop) * k, 1);
      m.rotation.z = -gira * 1.5 * foge + gira * 2.6 * f + 0.02 * Math.sin(t * 1.1 + j * 2.3); u.op!.value = pr(q, 0.02, 0.22) * (1 - pr(f, 0.82, 0.98)); u.luz!.value = 1 + 0.9 * foge + 0.22 * vez;
      return { m, tras: f > 0.12 && Math.sin(ang) > 0 };
    }).filter(x => (x.m.material.uniforms.op!.value as number) > 0);
  }
  private roda(itens: ItemDoBuraco[], figuras: Map<string, Texture>) {
    const { tintas: T } = this.M, d = this.d, cl = d ? 3.7 : 2.9, ca = d ? (cl * 800) / 1360 : (cl * 1240) / 1000, mapas = this.artes(itens, figuras);
    const n = d ? 15 : 19, passo = (Math.PI * 2) / n, geo = new PlaneGeometry(1, 1, 28, 6), g = new Group(), cartoes: Cartao[] = [];
    const novo = (fila: number, i: number, total: number, qual: number) => {
      const m = new Mesh(geo, new ShaderMaterial({ ...sobre, depthWrite: true, side: DoubleSide,
        uniforms: { mapa: { value: mapas[qual] }, lados: { value: new Vector2(cl, ca) }, luzBeira: { value: cor3(mistura(T.viva, "#ffffff", 0.1)) }, R: { value: 10 }, ang: { value: 0 }, alt: { value: 0 }, suga: { value: 0 }, acesa: { value: 1 }, borda: { value: 1 }, op: { value: 1 } },
        vertexShader: `uniform vec2 lados; uniform float R, ang, alt, suga; varying vec2 vUvA; varying float raioV; void main() { vUvA = uv; float a = ang + position.x * lados.x / max(R, 0.5); float r = R; float y = alt + position.y * lados.y;
          // a ponta da frente cai antes: o cartão estica, vira fita e some na sombra
          float q = clamp(suga * 2.1 - 1.1 * (1.0 - uv.x), 0.0, 1.0); float c = q * q * (1.6 - 0.6 * q); r = mix(r, 1.15, c); a -= 1.25 * pow(q, 1.7); y *= 1.0 - smoothstep(0.0, 0.85, q); y += position.y * lados.y * 0.35 * q * (1.0 - q); float larg = position.y * lados.y * (1.0 - q); r += larg * 0.55 * smoothstep(0.0, 0.4, q);
          raioV = r; gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, y, cos(a) * r, 1.0); }`,
        fragmentShader: `uniform sampler2D mapa; uniform vec2 lados; uniform vec3 luzBeira; uniform float acesa, borda, op; varying vec2 vUvA; varying float raioV; ${TOM}
          void main() { vec2 v = gl_FrontFacing ? vUvA : vec2(1.0 - vUvA.x, vUvA.y); vec2 p = (v - 0.5) * lados, q = abs(p) - lados * 0.5 + 0.11; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.11; float w = max(fwidth(d), 1e-5); float a = 1.0 - smoothstep(-w, w, d);
            vec3 c = semTom(texture2D(mapa, v).rgb) * acesa; if (!gl_FrontFacing) c *= 0.6; float beira = exp(-pow((d + 0.02) / 0.02, 2.0)) + 0.35 * exp(-abs(d) * 16.0); c = mix(c, luzBeira * 1.15, clamp(beira * borda, 0.0, 1.0)); a *= op * smoothstep(1.4, 2.7, raioV); gl_FragColor = vec4(c * a, a); }` }));
      m.frustumCulled = false; g.add(m); cartoes.push({ m, fila, ang: (i / total) * Math.PI * 2, sorte: acaso(i, fila + 5), eu: fila === 0 && i < itens.length ? i : -1 });
    };
    // na frente, os que param; o resto se espalha em volta e em duas fileiras de fora
    for (let i = 0; i < n; i++) novo(0, i, n, i < itens.length ? i : (i * 5 + 1) % itens.length);
    const fora = d ? 20 : 24;
    for (const f of [1, -1]) for (let i = 0; i < fora; i++) novo(f, i, fora, (i * 5 + (f > 0 ? 2 : 0)) % itens.length);
    const N = 700, p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) p[i * 3 + j] = acaso(i, j + 1); s[i] = acaso(i, 4); }
    const gb = new BufferGeometry(); gb.setAttribute("position", new BufferAttribute(p, 3)); gb.setAttribute("sorte", new BufferAttribute(s, 1));
    const faiscas = new Points(gb, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: { value: 0 }, op: { value: 1 }, px: { value: 1 }, abre: { value: 1 }, suga: { value: 0 }, cor: { value: cor3(mistura(T.viva, "#ffffff", 0.2)) } },
      vertexShader: "attribute float sorte; uniform float t, px, abre, suga; varying float v; void main() { float r = mix(3.0, 21.0, position.x) * abre; r = mix(r, 1.5, smoothstep(0.0, 1.0, suga * (1.4 - 0.4 * position.x))); float a = position.y * 6.2832 - t * 9.0 / sqrt(r + 1.0) - suga * 3.0; float y = (position.z - 0.5) * 7.0 * (1.0 - suga); gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, y, cos(a) * r, 1.0); gl_PointSize = px * (0.5 + sorte); v = (0.4 + sorte) * smoothstep(3.0, 5.0, r) * (1.0 - smoothstep(0.08, 0.4, suga)); }",
      fragmentShader: "uniform float op; uniform vec3 cor; varying float v; void main() { gl_FragColor = vec4(cor * v * op, 1.0); }" }));
    faiscas.frustumCulled = false;
    const palco = new Scene(); palco.add(g, faiscas);
    return { palco, cartoes, faiscas, passo };
  }
  private olhaMundo(v: Vista) {
    const s = v.sobe * RAD, frente = new Vector3(0, Math.sin(s), Math.cos(s)), lado = new Vector3(0, 1, 0).cross(frente).normalize(), alto = frente.clone().cross(lado), c = Math.cos(v.tomba * RAD), n = Math.sin(v.tomba * RAD), foco = v.raio / Math.tan(beiraDaSombra(v.longe)), m = this.mundo;
    m.matrixWorld.makeBasis(lado.clone().multiplyScalar(c).addScaledVector(alto, -n), lado.clone().multiplyScalar(n).addScaledVector(alto, c), frente).setPosition(frente.clone().multiplyScalar(v.longe)); m.matrix.copy(m.matrixWorld); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.matrixWorldAutoUpdate = false;
    // o mesmo tremor de meio pixel dos instantes: é ele que alisa a beira dos cartões
    const N = 0.3, F = 200, dx = (-2 * this.solto[0]) / this.W, dy = (-2 * this.solto[1]) / this.H;
    m.projectionMatrix.set(foco / this.A, 0, -v.x / this.A - dx, 0, 0, foco, -v.y - dy, 0, 0, 0, -(F + N) / (F - N), (-2 * F * N) / (F - N), 0, 0, -1, 0); m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    return frente;
  }
  private cenaRoda(i: number, t: number, v: Vista) {
    const c = this.M.cenas[i]!, R0 = this.rodas[i]!, r = this.r, frente = this.olhaMundo(v), fim = fimDe(this.M, i), cai = fim - TEMPO.cai, vez = vezDaRoda(this.M, i, t), abre = kf(t, [[c.em, 0.1], [c.em + 0.08, 0.9], [c.em + 0.18, 1.62], [c.em + 0.32, 1.22], [c.em + 0.5, 1]]), para = c.itens![0]!.em, perto = pr(t, para - 0.3, para) * (1 - pr(t, cai, cai + 0.15)), bate = this.bate(t);
    const lista = R0.cartoes.map(x => {
      const u = (x.m.material as ShaderMaterial).uniforms, dentro = x.fila === 0, R = (dentro ? 10 : 16.5) * abre, a = x.ang - vez * R0.passo * (dentro ? 1 : 0.55) + (dentro ? 0 : 0.13 + x.fila * 0.06 * t), atraso = x.sorte ** 1.6 * 0.3, s = pr(t, cai + 0.1 + atraso, cai + 0.46 + atraso), foco = x.eu >= 0 ? Math.max(0, 1 - Math.abs(vez - x.eu) * 1.5) : 0;
      u.R!.value = R; u.ang!.value = a; u.alt!.value = dentro ? 0 : x.fila * this.de(4.15, 5.2) * abre; u.suga!.value = s; u.op!.value = pr(t, c.em, c.em + 0.07) * (s >= 1 || (!dentro && t > cai + 0.1 && x.sorte > 0.45) ? 0 : 1);
      u.acesa!.value = mix(mix(0.8, 0.3, perto), 1, foco * perto + (1 - perto) * 0.25); u.borda!.value = mix(0.55, 0.8 + 0.75 * bate, foco);
      const z = new Vector3(Math.sin(a) * R, u.alt!.value, Math.cos(a) * R).dot(frente); x.m.renderOrder = z;
      return { x, tras: z < 0, vivo: u.op!.value > 0 };
    });
    // atrás do buraco: a luz deles faz a curva em volta da sombra. Na frente: por cima
    for (const y of lista) y.x.m.visible = y.tras && y.vivo;
    R0.faiscas.visible = false; r.setRenderTarget(this.atras); r.setClearColor(0, 0); r.clear(); r.render(R0.palco, this.mundo);
    this.pintaBuraco(t, v, i, this.atras.texture);
    for (const y of lista) y.x.m.visible = !y.tras && (y.x.fila === 0 || t > cai + 0.1 || t < para - 0.25) && y.vivo;
    const f = (R0.faiscas.material as ShaderMaterial).uniforms; R0.faiscas.visible = true; f.t!.value = t; f.op!.value = (0.65 + 0.9 * bate) * pr(t, c.em, c.em + 0.1) * (1 - pr(t, fim - 0.35, fim - 0.1)); f.px!.value = Math.min(this.W, this.H) / 360; f.abre!.value = abre; f.suga!.value = pr(t, cai + 0.1, fim);
    r.setRenderTarget(this.quadro); r.clearDepth(); r.render(R0.palco, this.mundo);
  }

  /* ---------- o buraco ---------- */
  private pintaBuraco(t: number, v: Vista, i: number, atras: Texture | null) {
    const T = this.M.tintas, z = atravessaEm(this.M, i), c = this.M.cenas[i]!, orbita = c.jeito === "orbita", engole = c.jeito === "orbita" || c.jeito === "engole" || c.jeito === "solta" ? 0.38 * pr(t, fimDe(this.M, i) - TEMPO.cai, fimDe(this.M, i) - 0.4) : 0;
    const ap: Aparencia = { meio: T.viva, fundo: T.funda, quente: T.clara, forca: 0.66 + 0.32 * this.bate(t) + engole, neblina: orbita ? 0.35 : 0.8, grosso: z === null ? 1 : 1 + 5 * pr(t, z - 0.3, z - 0.12), ligado: z === null ? 1 : 1 - pr(t, z - 0.05, z), dentro: this.olho.dentro, fora: this.olho.fora };
    this.buraco.pinta(this.r, this.quadro, this.W, this.H, v, t * 1.6, ap, atras, this.solto);
  }

  /* ---------- a marca: o anel do buraco fecha e vira letra, ou abre a logo ---------- */
  private logo: Texture | null = null; private marca!: { g: Group; letras: { m: Folhinha; x: number; l: number; cor: Color }[]; selo: Folhinha | null; seloX: number; seloL: number; total: number; figura: Folhinha | null; prop: number };
  private funil!: Folhinha; private brasa!: Folhinha; private aro!: Folhinha; private eclipse!: Folhinha;
  private montaMarca() {
    const { marca: M, tintas: T } = this.M, g = new Group(), LOGO = this.fonte(800), inteira = new Texto(M.nome + M.emCor, LOGO), n1 = [...M.nome].filter(x => x !== " ").length;
    const letras = inteira.letras.map((l, i) => { g.add(l.m); return { m: l.m, x: l.x, l: l.m.scale.x, cor: cor3(i < n1 ? "#fff6ec" : mistura(T.viva, "#ffffff", 0.08)) }; });
    let selo: Folhinha | null = null, seloL = 0;
    if (M.selo) { const q = document.createElement("canvas").getContext("2d")!; q.font = `700 205px "${this.M.familia}", Inter, sans-serif`; const w = Math.ceil(q.measureText(M.selo).width + 250); seloL = (1.36 * w) / 680; selo = folhinha(desenho(w, 380, c => { c.strokeStyle = "#cfc6d8"; c.lineWidth = 18; c.beginPath(); c.roundRect(12, 12, w - 24, 356, 178); c.stroke(); c.fillStyle = "#e9e2ee"; c.font = q.font; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(M.selo, w / 2, 200); }), 1, 1); g.add(selo); }
    let figura: Folhinha | null = null, prop = 1;
    if (this.logo) { const im = this.logo.image as HTMLImageElement; prop = (im.naturalWidth || im.width) / (im.naturalHeight || im.height); figura = folhinha(this.logo, 1, 1); }
    this.marca = { g, letras, selo, seloX: inteira.largura + 0.24 + seloL / 2, seloL, total: selo ? inteira.largura + 0.24 + seloL : inteira.largura, figura, prop };
    const c3 = (x: string) => ({ value: cor3(x) });
    this.funil = chao(`uniform float raio, giro, op, tempo; uniform vec2 meio; uniform vec3 clara, viva, funda; void main() { vec2 p = (vUv * 2.0 - 1.0) * vec2(asp, 1.0) - meio; float d = length(p), a = atan(p.y, p.x) / 6.2831853;
      float g = a + giro * log(d + 0.12) * 0.13 - tempo * 0.5; float f = n1(g * 74.0, 74.0) * 0.6 + n1(g * 151.0 + 5.0, 151.0) * 0.4; f = smoothstep(0.55, 0.88, f); float r1 = n1(g * 74.0 + 3.0, 74.0); f *= smoothstep(0.1, 0.5, fract(r1 * 7.0 + log(d + 0.05) * 0.9 + tempo * 1.3)) * smoothstep(raio * 0.12, raio * 0.8, d) * (0.35 + 0.5 * smoothstep(raio, raio * 2.0, d));
      float larg = 0.014 + raio * 0.016; float z = (d - raio) / larg; float aro = exp(-z * z) * 1.7; float halo = 0.0; for (int i = 1; i < 5; i++) { float k = (d - raio * (1.0 + float(i) * 0.09)) / (larg * 0.8); halo += exp(-k * k) * 0.34 / float(i); }
      gl_FragColor = vec4((viva * f * 0.6 + clara * aro + viva * halo) * op, 0.0); }`, { raio: { value: 1 }, giro: { value: 0 }, op: { value: 1 }, tempo: { value: 0 }, meio: { value: new Vector2() }, clara: c3(T.clara), viva: c3(T.viva), funda: c3(T.funda) });
    this.brasa = chao("uniform float forca, risco, tam; uniform vec3 cor, meioCor; uniform vec2 meio; void main() { vec2 p = (vUv * 2.0 - 1.0) * vec2(asp, 1.0) - meio; float d = length(p * vec2(0.8, 1.0)) / tam; float l = exp(-abs(p.y) * 190.0) * exp(-p.x * p.x * 1.1) * risco; gl_FragColor = vec4(cor * (forca * exp(-d * d * 2.2) + forca * 0.35 * exp(-d * 1.6)) + meioCor * l * 0.8, 0.0); }", { meio: { value: new Vector2() }, forca: { value: 0 }, risco: { value: 0 }, tam: { value: 1 }, cor: c3(T.funda), meioCor: c3(T.viva) });
    this.aro = chao("uniform float raio, larg, op; uniform vec2 meio; uniform vec3 cor; void main() { vec2 p = (vUv * 2.0 - 1.0) * vec2(asp, 1.0) - meio; float z = (length(p) - raio) / larg; gl_FragColor = vec4(cor * op * (exp(-z * z) + 0.25 * exp(-abs(z) * 0.35)), 0.0); }", { raio: { value: 0 }, larg: { value: 0.014 }, op: { value: 0 }, meio: { value: new Vector2() }, cor: c3(T.viva) });
    // o eclipse: a beira de um sol da cor da marca, embaixo
    this.eclipse = chao(`uniform float topo, curva, luz; uniform vec3 clara, viva, funda; void main() { vec2 p = (vUv * 2.0 - 1.0) * vec2(asp, 1.0); float y = topo - p.x * p.x * curva * 0.5; float d = (p.y - y) / sqrt(1.0 + p.x * p.x * curva * curva);
      vec3 c = mix(mix(viva, clara, 0.6), viva * 0.92, smoothstep(0.0, 0.17, d)); c = mix(c, funda * 0.75, smoothstep(0.13, 0.32, d)); c = mix(c, funda * 0.12, smoothstep(0.28, 0.48, d)); c *= 1.0 - smoothstep(0.42, 0.74, d);
      gl_FragColor = vec4((d > 0.0 ? c : viva * 0.012 + mix(viva, clara, 0.4) * exp(d * 60.0)) * luz, 1.0); }`, { topo: { value: -0.4 }, curva: { value: 0.36 }, luz: { value: 1 }, clara: c3(T.clara), viva: c3(T.viva), funda: c3(T.funda) });
  }
  /** `u` = segundos desde que o anel começou a fechar; (y, k) = para onde e quanto ela foi, quando dá lugar à chamada. */
  private cenaMarca(u: number, y: number, k: number, anel: boolean) {
    const m = this.marca, f = this.funil.material.uniforms, b = this.brasa.material.uniforms, vivo = 1 + 0.012 * Math.min(6, u), redonda = !m.figura && /^[OCGQD]/i.test(this.M.marca.nome + this.M.marca.emCor);
    const S = Math.min(this.de(0.56, 0.3), (2 * this.A * 0.86) / m.total) * k * vivo, x0 = (-m.total / 2) * S, xO = redonda ? x0 + m.letras[0]!.x * S : 0, fim = redonda ? 0.37 * S : 0.012;
    // enquanto ela fica, a luz continua girando atrás do nome, e a batida acende
    const fica = this.fica;
    if (anel && fica && this.olho.fecho === "sol") {
      const ec = this.eclipse.material.uniforms, q = suave(pr(u, 0.35, 1.5));
      if (q > 0) { ec.luz!.value = q * (0.8 + 0.4 * this.bate(this.agoraT, 5)); ec.topo!.value = mix(-1.35, this.de(-0.74, -0.62), q) + 0.012 * u; ec.curva!.value = this.de(0.3, 0.8); this.passa(this.eclipse, this.tela); }
    } else if (anel && u > 0.42) {
      const q = suave(pr(u, 0.42, 1.3)); f.raio!.value = Math.max(this.de(0.8, 0.5), (m.figura ? this.de(0.4, 0.3) : (m.total * S) / 2) + 0.16) * mix(1.5, 1, q) + 0.012 * u; f.giro!.value = 0.85; f.tempo!.value = u * 0.5 + 2.5; f.op!.value = q * (0.13 + 0.16 * this.bate(this.agoraT, 5)) * (fica ? 1 : 1 - pr(this.agoraT, this.acaba - 0.35, this.acaba)); f.meio!.value.set(0, y);
      this.passa(this.funil, this.tela);
    }
    if (anel && u < 0.5) {
      f.raio!.value = kf(u, [[0, 2.1], [0.05, 1.6], [0.1, 1.12], [0.15, 0.8], [0.2, 0.56], [0.28, fim], [0.34, fim]]); f.giro!.value = kf(u, [[0, 0], [0.15, 0.3], [0.4, 0.85]]); f.tempo!.value = u * 1.2 + 2.5; f.op!.value = kf(u, [[0, 1], [0.3, 1], [0.42, 0]]); f.meio!.value.set(xO * suave(pr(u, 0.1, 0.28)), y);
      this.passa(this.funil, this.tela);
    }
    const v = anel ? u : u + 0.28;
    b.meio!.value.set(0, y); b.forca!.value = 0.32 * pr(v, 0.3, 0.46) * (1 - 0.45 * pr(v, 0.5, 0.9)); b.risco!.value = kf(v, [[0.3, 0], [0.4, 1], [0.8, 0.15], [1.1, 0]]); b.tam!.value = this.de(0.95, 0.6) * k; if (k > 0.99) this.passa(this.brasa, this.tela);
    if (m.figura) {
      // a logo nasce do ponto em que o anel fechou, ainda acesa
      const p = sai(pr(v, 0.28, 0.62)), a = Math.min(this.de(0.5, 0.34), (2 * this.A * 0.72) / m.prop) * k * vivo * (0.55 + 0.45 * p), w = m.figura.material.uniforms;
      m.figura.scale.set(a * m.prop, a, 1); m.figura.position.set(0, y, 0); w.op!.value = pr(v, 0.28, 0.42); w.luz!.value = 1 + 1.8 * (1 - pr(v, 0.34, 0.7)); return this.passa(m.figura, this.tela);
    }
    m.letras.forEach((l, i) => {
      const nasce = i === 0 && redonda ? pr(v, 0.28, 0.34) : sai(pr(v, 0.34 + i * 0.025, 0.54 + i * 0.03)), w = l.m.material.uniforms, x = mix(redonda ? xO : 0, x0 + l.x * S, i === 0 && redonda ? 1 : nasce);
      l.m.position.set(x, y, 0); l.m.scale.set(l.l * S, 1.5 * S, 1); l.m.renderOrder = 10 - i; w.op!.value = i === 0 && redonda ? nasce : pr(v, 0.32 + i * 0.025, 0.42 + i * 0.03); w.luz!.value = 1 + (i === 0 ? 1.6 * (1 - pr(v, 0.32, 0.52)) : 0.6 * (1 - nasce)); (w.cor!.value as Color).set(this.M.tintas.clara).lerp(l.cor, pr(v, 0.44 + i * 0.02, 0.74 + i * 0.03));
    });
    if (m.selo) { const p = sai(pr(v, 0.62, 0.84)); m.selo.position.set(x0 + (m.seloX - (1 - p) * 0.5) * S, y, 0); m.selo.scale.set(m.seloL * S, ((1.36 * 380) / 680) * S, 1); m.selo.material.uniforms.op!.value = pr(v, 0.62, 0.76); }
    this.passa(m.g, this.tela);
  }
  private subs = new Map<string, Texto>();
  /** A linha pequena, letra a letra, no meio do quadro. */
  private sub(s: string, y: number, t: number, em: number, some = 1) {
    let x = this.subs.get(s); if (!x) this.subs.set(s, (x = new Texto(s, { ...this.fonte(500), aperto: -0.015 })));
    const S = Math.min(this.de(0.098, 0.066), (2 * this.A * 0.86) / x.largura);
    x.letras.forEach((l, i) => { const p = sai(pr(t, em + i * 0.008, em + 0.22 + i * 0.008)); l.m.userData.l ??= l.m.scale.x; l.m.scale.set(l.m.userData.l * S, 1.5 * S, 1); l.m.position.set((l.x - x.largura / 2) * S, y - (1 - p) * 0.05, 0); l.m.material.uniforms.op!.value = p * some; (l.m.material.uniforms.cor!.value as Color).set("#eadfd6"); });
    this.passa(x.grupo, this.tela);
  }

  /* ---------- a chamada: o eclipse, a caixa em que se digita, os comentários ---------- */
  private caixas: ({ caixa: Folhinha; botao: Folhinha; verbo: Texto; dita: Texto; cursor: Folhinha; bolhas: { m: Folhinha; l: number }[]; L: number; A: number; F: number; x: number; y: number; S: number } | null)[] = [];
  private caixa(c: CenaDoBuraco) {
    const T = this.M.tintas, d = this.d, verbo = new Texto(c.palavra!.trim(), this.fonte(700)), dita = new Texto(c.destaque!.trim(), this.fonte(800)), A = this.de(0.36, 0.235), F = this.de(0.2, 0.13), L = Math.max(this.de(1.1, 0.9), dita.largura * F + A * 1.55), S = Math.min(this.de(0.25, 0.165), (2 * this.A * 0.4) / verbo.largura);
    const junto = d ? verbo.largura * S + 0.12 + L : L, px = Math.round((900 * L) / A / 3), py = 300;
    const caixa = folhinha(desenho(px, py, q => { q.fillStyle = "rgba(22,17,24,.94)"; q.strokeStyle = mistura(T.viva, "#ffffff", 0.35); q.lineWidth = 7; q.beginPath(); q.roundRect(6, 6, px - 12, py - 12, 62); q.fill(); q.stroke(); }), L, A);
    const claro = luminance(T.viva) > 0.36, botao = folhinha(desenho(256, 256, q => { q.fillStyle = T.viva; q.beginPath(); q.roundRect(6, 6, 244, 244, 72); q.fill(); q.strokeStyle = claro ? "#1c1216" : "#ffffff"; q.lineWidth = 24; q.lineCap = q.lineJoin = "round"; q.beginPath(); q.moveTo(128, 190); q.lineTo(128, 70); q.moveTo(76, 120); q.lineTo(128, 68); q.lineTo(180, 120); q.stroke(); }), 1, 1);
    const cursor = folhinha(desenho(16, 128, q => { q.fillStyle = mistura(T.viva, "#ffffff", 0.35); q.beginPath(); q.roundRect(1, 1, 14, 126, 7); q.fill(); }), 1, 1);
    return { caixa, botao, verbo, dita, cursor, bolhas: (c.itens ?? []).map(x => this.pilula(x, "comentario")), L, A, F, S, x: d ? junto / 2 - L / 2 : 0, y: this.de(-0.02, -0.08) };
  }
  private cenaChama(i: number, t: number) {
    const c = this.M.cenas[i]!, X = this.caixas[i]!, d = this.d, a = c.em, e = envia(c), dg = digita(c), u = t - a, ec = this.eclipse.material.uniforms, vinda = this.M.cenas[i - 1]?.jeito === "assina", antes = this.M.cenas[i - 1];
    const nasce = suave(pr(u, 0, 0.9)); ec.luz!.value = nasce * (0.86 + 0.34 * this.bate(t, 6)); ec.topo!.value = mix(-1.35, this.de(-0.72, -0.66), nasce) + 0.004 * u; ec.curva!.value = this.de(0.3, 0.8); this.passa(this.eclipse, this.tela);
    const p = sai(pr(u, 0.2, 0.54)), yb = X.y - (1 - p) * 0.16, bate = this.bate(t, 7), bx = X.x + X.L / 2 - X.A * 0.5, aperta = t > e ? Math.exp(-(t - e) * 5) : 0;
    const mk = this.marca, larga = (mk.figura ? Math.min(this.de(0.5, 0.34) * mk.prop, 2 * this.A * 0.72) : Math.min(this.de(0.56, 0.3) * mk.total, 2 * this.A * 0.86)) * this.de(0.3, 0.46);
    // os comentários saem do botão e somem na altura da marca, para não sujar o nome
    const onde: [number, number][] = d ? [[-1.38, 0.74], [1.36, 0.76], [-1.36, 0.46], [1.36, 0.48], [-0.74, 0.84], [0.74, 0.85], [-1.34, -0.42], [1.36, -0.4], [-0.98, -0.62], [0.98, -0.6]] : [[-0.3, 0.87], [0.28, 0.8], [-0.24, 0.72], [0.31, 0.65], [-0.32, -0.42], [0.3, -0.45], [-0.26, -0.57], [0.33, -0.6], [-0.33, -0.72], [0.24, -0.75]];
    X.bolhas.forEach(({ m, l }, j) => {
      const t0 = c.itens![j]!.em; if (t <= t0) return;
      const q = sai(pr(t, t0, t0 + 0.5)), k = this.de(0.17, 0.098) * (0.35 + 0.65 * q) * (1 + 0.05 * bate), folga = this.A - this.de(0.1, 0.04) - (k * l) / 2, [ox, oy] = onde[j]!;
      m.position.set(mix(bx, Math.max(-folga, Math.min(folga, ox)) + 0.012 * Math.sin(t * 1.3 + j * 2), q), mix(X.y, oy + 0.012 * Math.sin(t * 1.7 + j), q) + Math.sin(q * Math.PI) * 0.1, 0); m.scale.set(k * l, k, 1); m.rotation.z = Math.sin(j * 3.3) * 0.07; m.material.uniforms.op!.value = pr(t, t0, t0 + 0.08) * Math.max(pr(Math.abs(m.position.y - this.de(0.5, 0.44)), this.de(0.13, 0.08), this.de(0.2, 0.15)), pr(Math.abs(m.position.x) - (k * l) / 2 - larga, 0, 0.08)); this.passa(m, this.tela);
    });
    // a marca sobe e dá lugar ao pedido (ou já nasce lá em cima)
    const sobe = vinda ? suave(pr(u, 0, 0.42)) : 1; this.cenaMarca(vinda ? t - antes!.em : u, this.de(0.5, 0.44) * sobe, mix(1, this.de(0.6, 0.92), sobe), false);
    // o aperto do botão abre um anel de luz
    if (t >= e && t < e + 0.7) { const q = (t - e) / 0.7, h = this.aro.material.uniforms; h.op!.value = 0.8 * (1 - q) ** 1.5; h.raio!.value = 0.08 + 2 * sai(q); h.larg!.value = 0.012; h.meio!.value.set(bx, yb); this.passa(this.aro, this.tela); }
    X.caixa.position.set(X.x, yb, 0); X.caixa.material.uniforms.op!.value = p; X.caixa.material.uniforms.luz!.value = 1 + 0.12 * bate + 0.4 * aperta; this.passa(X.caixa, this.tela);
    const escreve = (tx: Texto, S: number, x: number, y: number, op: (j: number) => number, cor: string, dy: number) => { tx.letras.forEach((l, j) => { const q = op(j); l.m.userData.l ??= l.m.scale.x; l.m.scale.set(l.m.userData.l * S, 1.5 * S, 1); l.m.position.set(x + l.x * S, y - (1 - q) * dy, 0); l.m.material.uniforms.op!.value = Math.min(1, q * 1.4); (l.m.material.uniforms.cor!.value as Color).set(cor); }); this.passa(tx.grupo, this.tela); };
    const wv = X.verbo.largura * X.S; escreve(X.verbo, X.S, d ? X.x - X.L / 2 - 0.12 - wv : -wv / 2, d ? yb : X.y + 0.225, j => sai(pr(u, 0.2 + j * 0.025, 0.44 + j * 0.025)), this.M.tintas.letra, 0.08);
    const xd = X.x - X.L / 2 + X.A * 0.36, chega = (j: number) => pr(t, dg.de + j * dg.cada, dg.de + j * dg.cada + 0.05); escreve(X.dita, X.F, xd, yb, chega, mistura(this.M.tintas.viva, "#ffffff", 0.15), 0);
    let xc = xd - 0.01; X.dita.letras.forEach((l, j) => { xc = mix(xc, xd + (l.x + l.l / 2) * X.F + 0.02, chega(j)); });
    X.cursor.position.set(xc + 0.012, yb, 0); X.cursor.scale.set(this.de(0.012, 0.009), X.F * 1.1, 1); X.cursor.material.uniforms.op!.value = p * (t < e ? 1 : Math.floor((t - e) / 0.49) % 2 ? 1 : 0); this.passa(X.cursor, this.tela);
    const bo = kf(t, [[dg.ate - 0.12, 0], [dg.ate, 1.15], [dg.ate + 0.09, 1], [e - 0.08, 1], [e, 0.8], [e + 0.12, 1.12], [e + 0.26, 1]]); X.botao.position.set(bx, yb, 0); X.botao.scale.setScalar(X.A * 0.62 * Math.max(0.001, bo)); X.botao.material.uniforms.op!.value = bo > 0.02 ? 1 : 0; X.botao.material.uniforms.luz!.value = 1 + 0.5 * aperta; this.passa(X.botao, this.tela);
    if (c.linha?.trim()) this.sub(c.linha.trim(), this.de(-0.36, -0.3), t, dg.de + 0.3);
  }

  /* ---------- desenhar ---------- */
  private frases: (Frase | null)[] = []; private fichas: { m: Folhinha; l: number }[][] = []; private rodas: (ReturnType<CenaDoFilme["roda"]> | null)[] = [];
  private passa(m: Mesh | Group, cam: PerspectiveCamera, alvo = this.quadro) { this.solta.clear(); this.solta.add(m); const u = (m as Folhinha).material?.uniforms; if (u?.asp) u.asp.value = this.A; this.r.setRenderTarget(alvo); this.r.render(this.solta, cam); }
  /** o segundo deste instante, quando a cena acaba, e se ela é a última do cartão */
  private agoraT = 0; private acaba = 0; private fica = true;
  private instante(t: number) {
    const r = this.r, f = this.M, i = agora(f, t), c = f.cenas[i]!;
    this.agoraT = t; this.acaba = fimDe(f, i); this.fica = i === f.cenas.length - 1;
    r.setRenderTarget(this.quadro); r.setClearColor(0, 1); r.clear(); this.tela.setViewOffset(this.W, this.H, this.solto[0], -this.solto[1], this.W, this.H);
    if (c.jeito === "assina") { this.cenaMarca(t - c.em, 0, 1, true); if (c.linha?.trim()) this.sub(c.linha.trim(), this.de(-0.42, -0.27), t, c.em + 0.8); return; }
    if (c.jeito === "chama") return this.cenaChama(i, t);
    const v = vistaEm(f, t);
    if (c.jeito === "orbita") return this.cenaRoda(i, t, v);
    const fichas = c.jeito === "engole" ? this.poeFichas(c, i, t, v) : c.jeito === "solta" ? this.poeSoltos(c, i, t, v) : [], tras = fichas.filter(x => x.tras);
    if (tras.length) { r.setRenderTarget(this.atras); r.setClearColor(0, 0); r.clear(); for (const x of tras) this.passa(x.m, this.tela, this.atras); }
    this.pintaBuraco(t, v, i, tras.length ? this.atras.texture : null);
    for (const x of fichas) if (!x.tras) this.passa(x.m, this.tela);
    if (this.frases[i]) this.poeFrase(this.frases[i]!, c, i, t, v);
  }
  /** `leve`: no editor o quadro é desenhado ao vivo, com poucos instantes. */
  desenha(t: number, w: number, h: number, leve: boolean) {
    const px = Math.min(leve ? 1 : 2, Math.max(0.25, window.devicePixelRatio || 1)), cheioW = Math.round(w * px), cheioH = Math.round(h * px), chave = `${t} ${cheioW} ${cheioH} ${leve}`;
    if (this.feito === chave) return;
    this.feito = chave;
    t = Math.min(this.M.ate - 1e-3, Math.max(0, t));
    const f = this.M, i = agora(f, t), c = f.cenas[i]!, n = leve ? 2 : instantes(f, t), bate = this.bate(t), buraco = temBuraco(c.jeito);
    this.luz.zoom = 1 + (buraco ? 0.018 : 0.01) * bate; this.luz.sobra = (buraco ? 0.12 : 0.05) * bate; this.luz.grito = 0;
    // um quadro que corre já sai borrado: desenhado menor, ele custa uma fração e não se nota
    const k0 = leve ? 1 : nitidez(n), W = Math.round(cheioW * k0), H = Math.round(cheioH * k0);
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.r.setSize(W, H, false); this.quadro.setSize(W, H); this.atras.setSize(W, H); }
    this.luz.comeca(W, H);
    for (let k = 0; k < n; k++) { this.solto = n === 1 ? [0, 0] : [((k * 0.618) % 1) - 0.5, ((k * 0.382 + 0.25) % 1) - 0.5]; this.instante(t + (k / n) * (0.5 / 30)); this.luz.mais(this.quadro.texture, 1 / n); }
    this.luz.termina(c.jeito === "orbita" ? 0.26 : buraco ? 0.38 : c.jeito === "assina" ? 0.32 : 0.2);
    // espera o desenho acabar antes do próximo quadro: a fila da placa não acumula (pico de 2,2 GB em vez de 2,5)
    if (!leve) this.r.getContext().finish();
  }
  fecha() {
    const solta = (o: object) => (o as { traverse: (f: (x: Mesh) => void) => void }).traverse(x => { x.geometry?.dispose(); const m = x.material as ShaderMaterial | undefined; if (!m) return; for (const u of Object.values(m.uniforms ?? {}) as { value: { isTexture?: boolean; dispose?: () => void } | null }[]) if (u.value?.isTexture) u.value.dispose?.(); m.dispose(); });
    for (const x of this.frases) if (x) solta(x.grupo);
    for (const x of this.fichas.flat()) solta(x.m);
    for (const x of this.soltos.flat()) solta(x);
    for (const x of this.rodas) if (x) solta(x.palco);
    for (const x of this.caixas) if (x) for (const y of [x.caixa, x.botao, x.cursor, x.verbo.grupo, x.dita.grupo, ...x.bolhas.map(b => b.m)]) solta(y);
    for (const x of this.subs.values()) solta(x.grupo);
    if (this.marca) for (const x of [this.marca.g, this.funil, this.brasa, this.aro, this.eclipse, this.marca.figura]) if (x) solta(x);
    this.buraco.fecha(); this.luz.fecha(); this.quadro.dispose(); this.atras.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove();
  }
}
