/* O motor do PONTO: pinta um `Filme` (quem o monta, com as palavras do pedido, é `conta.ts`). Tudo é função do tempo `t`
   (em quadros de 30 por segundo, com fração), num canvas 2D: o borrão é a média de vários instantes do obturador, e o ponto
   é uma cápsula que vai de onde ele estava até onde está. Medidas em px de um palco cujo lado menor tem 1080. */
import { caixaEm, escreveNumero, larguraEm, lugaresDaLinha, noTraco, projecao, type Bloco, type Chao, type Chave, type Curva, type Disco, type Filme, type Medidor, type Numero, type Palavra, type Regra, type Regua, type Reticula, type Tempo, type Traco } from "./conta";


type C = CanvasRenderingContext2D;
const { min, max, abs, sin, cos, PI, exp, pow, hypot, floor } = Math;
const preso = (v: number, a = 0, b = 1) => max(a, min(b, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const fase = (t: number, a: number, dura: number) => preso((t - a) / dura);
const sai3 = (p: number) => 1 - pow(1 - p, 3);
const meio3 = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - pow(-2 * p + 2, 3) / 2);
/** o disparo do ponto: arranca em meio quadro e freia comprido (medido quadro a quadro) */
const RISCA = [0, 0.02, 0.096, 0.36, 0.655, 0.83, 0.92, 0.965, 0.988, 0.997, 1];
const dispara = (p: number) => { const v = preso(p) * 10; const i = min(9, floor(v)); return lerp(RISCA[i]!, RISCA[i + 1]!, v - i); };
const gira = (p: number) => 0.5 - 0.5 * cos(PI * p);
const acaso = (n: number) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

/** O valor de uma lista de tempos no instante t, macio entre um e outro. */
const noTempo = <T extends Record<string, unknown>>(lista: Tempo<T>, t: number, chave: keyof T, padrao = 0, curva = (p: number) => p): number => {
  const v = (i: number) => Number(lista[i]![chave] ?? padrao);
  if (!lista.length || t <= lista[0]!.em) return lista.length ? v(0) : padrao;
  for (let i = 1; i < lista.length; i++) if (t < lista[i]!.em) return lista[i]!.corta ? v(i - 1) : lerp(v(i - 1), v(i), curva((t - lista[i - 1]!.em) / (lista[i]!.em - lista[i - 1]!.em)));
  return v(lista.length - 1);
};

/** O chão de agora, e a cor do ponto nele: num chão da cor da marca, o ponto é claro. */
const chaoEm = (f: Filme, t: number): Chao => { let chao: Chao = "claro"; for (const q of f.fundo) if (t >= q.em + (q.abre ?? 0)) chao = q.chao; return chao; };
const doPonto = (f: Filme, t: number) => (chaoEm(f, t) === "marca" ? f.papel : f.cor);
const tinge = (f: Filme, chao: Chao) => (chao === "claro" ? f.papel : chao === "escuro" ? f.noite : f.cor);

// ---------- letras ----------
const fonte = (familia: string, corpo: number, peso: number) => `${peso} ${corpo}px "${familia}"`;
let lapis: C | null = null;
const comLapis = <T,>(familia: string, peso: number, f: (c: C) => T) => { lapis ??= document.createElement("canvas").getContext("2d")!; lapis.font = fonte(familia, 1000, peso); return f(lapis); };
/** A régua de verdade: mede com a letra que está na página (só depois de ela chegar: `index.tsx` espera). */
export const REGRA: Regra = {
  largura: (texto, familia, peso) => comLapis(familia, peso, c => c.measureText(texto).width / 1000),
  caixa: (ch, familia, peso) => comLapis(familia, peso, c => { const q = c.measureText(ch); return { e: -q.actualBoundingBoxLeft / 1000, d: q.actualBoundingBoxRight / 1000, t: q.actualBoundingBoxAscent / 1000, b: q.actualBoundingBoxDescent / 1000 }; }),
};
const mede = (texto: string, familia: string, peso: number) => larguraEm(REGRA, texto, familia, peso);
const caixaDa = (ch: string, familia: string, peso: number) => caixaEm(REGRA, ch, familia, peso);
/** O pingo do i, tirado da caixa da própria letra. */
const pingoDe = (familia: string, peso: number) => { const q = caixaDa("i", familia, peso); const r = (q.d - q.e) / 2; return { x: q.e + r, y: -(q.t - r), r }; };

const palavra = (c: C, p: Palavra, t: number, f: Filme) => {
  const z = p.respira ? noTempo(p.respira, t, "z", 1, gira) : 1;
  if (z === 1) return letreiro(c, p, t, f);
  const mx = p.x + (mede(p.texto, p.familia ?? f.familia, p.peso ?? 700).largo * p.corpo) / 2, my = p.y - p.corpo * 0.36;
  c.save(); c.translate(mx, my); c.scale(z, z); c.translate(-mx, -my); letreiro(c, p, t, f); c.restore();
};
const letreiro = (c: C, p: Palavra, t: number, f: Filme) => {
  const peso = p.peso ?? 700, familia = p.familia ?? f.familia, letras = [...p.texto];
  if (t < p.em - 1) return;
  const m = mede(p.texto, familia, peso);
  const cor = p.claraEm !== undefined && t >= p.claraEm ? f.papel : (p.cor ?? f.tinta);
  const desenha = (dx: number, dyDe: (i: number) => number) => {
    let n = 0;
    letras.forEach((ch, i) => {
      if (ch === " ") return;
      const k = n++;
      if (p.oco?.some(q => q.i === i && q.fora.some(([d, e]) => t >= d && t < e))) return;
      const propria = p.letras?.[i];
      const nasce = propria?.em ?? p.em + k * (p.passo ?? 0.95);
      const u = t - nasce;
      const entra = propria?.entra ?? p.entra ?? "sobe";
      if (u < 0) return;
      let x = p.x + m.xs[i]! * p.corpo + dx, y = p.y + dyDe(i), a = 1;
      if (entra !== "corte") {
        const resta = (p.de ?? 200) * exp(-0.82 * u) + (p.de ?? 200) * 0.1 * exp(-0.3 * u) * (u < 12 ? 1 - u / 12 : 0);
        if (entra === "lado") x -= resta; else y += resta;
        a = preso(u / 1.3);
      }
      if (p.sobeNa) y -= p.sobeNa.base[i]! * sai3(fase(t, p.sobeNa.em + k * p.sobeNa.passo, 6.5));
      if (p.sai !== undefined) {
        const s = t - p.sai - (p.saida === "some" ? 0 : k * (p.passoSai ?? 0.75));
        if (s > 0) {
          if (p.saida === "some") a *= 1 - preso(s / (p.duraSai ?? 5));
          else { y += (p.saida === "desce" ? 1 : -1) * 12.5 * pow(s, 2.25) * (p.corpo > 90 ? 1 : 0.6); a *= 1 - preso((s - 0.8) / (p.duraSai ?? 4.2)); }
        }
      }
      if (a <= 0.004) return;
      c.globalAlpha = a; c.fillStyle = p.pinta?.i === i && t >= p.pinta.em ? doPonto(f, t) : cor; c.font = fonte(familia, p.corpo, peso);
      const pg = p.pingo?.find(q => q.i === i);
      c.fillText(pg ? "ı" : ch, x, y);
      if (pg && !pg.fora.some(([d, e]) => t >= d && t < e)) { const g = pingoDe(familia, peso); c.beginPath(); c.arc(x + g.x * p.corpo, y + g.y * p.corpo, g.r * p.corpo, 0, 2 * PI); c.fill(); }
      c.globalAlpha = 1;
    });
  };
  const cortes = (p.fatias ?? []).filter(q => t >= q.em);
  if (!cortes.length || (p.juntaEm !== undefined && t > p.juntaEm + 3)) return desenha(0, () => 0);
  // as fatias: cada corte novo reparte a palavra e manda cada pedaço para a altura dele
  const junta = p.juntaEm === undefined ? 0 : meio3(fase(t, p.juntaEm, 2));
  const xs = cortes.map(q => q.x).sort((a, b) => a - b);
  const ult = cortes[cortes.length - 1]!, ant = cortes[cortes.length - 2];
  const chega = sai3(fase(t, ult.em, 2.4));
  for (let i = 0; i <= xs.length; i++) {
    const de = i ? xs[i - 1]! : -4000, ate = i < xs.length ? xs[i]! : 4000;
    // de que pedaço do corte anterior este veio
    const velhos = cortes.slice(0, -1).map(q => q.x).sort((a, b) => a - b);
    const j = velhos.filter(x => x < (de < -3000 ? ate - 1 : de + 1)).length;
    const dy = lerp(ant ? ant.dy[j]! : 0, ult.dy[i]!, chega) * (1 - junta), dx = lerp(ant?.dx ? ant.dx[j]! : 0, ult.dx?.[i] ?? 0, chega) * (1 - junta);
    c.save(); c.beginPath(); c.rect(de + dx, -3000, ate - de, 8000); c.clip(); desenha(dx, () => dy); c.restore();
  }
};

// ---------- a régua do corte ----------
const pilula = (c: C, x: number, y: number, l: number, a: number, r = a / 2) => { c.beginPath(); c.roundRect(x, y, max(0.1, l), a, min(r, max(0.05, l / 2))); };
const regua = (c: C, p: Regua, t: number, f: Filme) => {
  if (t < p.em || t > p.ate) return;
  const g = sai3(fase(t, p.em, 7)), x0 = p.x, l = p.l, y = p.y, apaga = p.mergulha === undefined ? 1 - fase(t, p.ate - 5, 5) : 1;
  c.globalAlpha = preso((t - p.em) / 4) * apaga; c.fillStyle = p.tinta ?? f.tinta;
  c.font = fonte(f.familia, 35, 500); c.fillText("V1", x0, y - 67);
  const q = floor(QUADRO), dois = (n: number) => String(n).padStart(2, "0");
  c.font = fonte(f.familia, 37, 500); c.textAlign = "right"; c.fillText(`00:00:${dois(floor(q / 30))}:${dois(q % 30)}`, x0 + l, y - 67); c.textAlign = "left";
  c.fillRect(x0, y, l * g, 2.4);
  c.fillStyle = "#8d8d8d"; for (let i = 0; i <= 36; i++) if (i / 36 <= g) c.fillRect(x0 + (l - 2) * (i / 36), y - (i % 4 ? 6 : 13), 1.6, i % 4 ? 6 : 13);
  const xs = p.cortes.filter(k => t >= k.em).map(k => k.x).sort((a, b) => a - b), lim = [x0 + 3, ...xs, x0 + l - 3];
  for (let i = 0; i < lim.length - 1; i++) {
    const de = lim[i]! + (i ? 4 : 0), ate = min(lim[i + 1]! - (i < lim.length - 2 ? 4 : 0), x0 + l * g);
    if (ate > de) { pilula(c, de, y + 28, ate - de, 62); c.fillStyle = "#d9d9d9"; c.fill(); c.strokeStyle = "#4a4a4a"; c.lineWidth = 1.8; c.stroke(); }
  }
  c.fillStyle = doPonto(f, t); for (const x of xs) c.fillRect(x - 1.5, y - 25, 3, 116);
  if (p.som !== undefined && p.mergulha !== undefined && t >= p.som) {
    const e = 1 - exp(-0.72 * (QUADRO - p.som + 0.4)), yy = y + 100, a = 166, ll = (l - 4) * preso(e);
    c.fillStyle = f.noite; pilula(c, x0 + 1, yy, ll, a, 10); c.fill();
    const perto = fase(t, p.mergulha + 2.6, 2.4); c.save(); c.clip();
    for (let i = 0; i < (l - 12) / 14.3; i++) {
      const x = x0 + 6 + i * 14.3, onda = floor(1 + 5.2 * acaso(i * 7 + floor(q / 2) * 13) * (0.45 + 0.55 * abs(sin(i * 0.21 + 2))));
      for (let j = 0; j < 9; j++) { const aceso = j < onda; if (perto > 0.98) continue; c.globalAlpha = 1 - perto; c.fillStyle = aceso ? "#f2f2f0" : "#262626"; c.beginPath(); c.arc(x, yy + 73 - j * 14.3, aceso ? 2.7 : 1.2, 0, 2 * PI); c.fill(); }
    }
    c.restore();
    c.fillStyle = p.tinta ?? f.tinta; c.font = fonte(f.familia, 30, 500); c.globalAlpha = preso((t - p.som) / 3); c.fillText("A1", x0, yy + a + 38);
  }
  c.globalAlpha = 1;
};

// ---------- o medidor de som ----------
/** a que distância do ponto (px) a sucção chega, e em quantos quadros */
const ONDA = [{ em: 0, q: 0 }, { em: 52, q: 0.7 }, { em: 156, q: 2.1 }, { em: 312, q: 3.6 }, { em: 416, q: 5.3 }, { em: 468, q: 6.5 }, { em: 598, q: 9.7 }, { em: 728, q: 12.9 }, { em: 858, q: 16.6 }, { em: 1113, q: 20.1 }];
const medidor = (c: C, p: Medidor, t: number, f: Filme) => {
  if (t < p.em || t > p.ate) return;
  const e = 1 - exp(-1.5 * (t - p.em)), k = lerp(0.62, 1, e);
  const cx = p.x + ((p.colunas - 1) / 2) * p.passo, cy = p.y + 60;
  c.save(); c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy); c.globalAlpha = preso((t - p.em + 0.3) / 0.7);
  let i = 0; while (i < p.niveis.length - 1 && p.niveis[i + 1]!.em <= t) i++;
  const v = p.niveis[i]!.v;
  // num quadro largo a sucção corre mais: a coluna mais longe também chega antes do fim
  const longe = max(1, hypot(max(p.alvo[0] - p.x, p.x + (p.colunas - 1) * p.passo - p.alvo[0]), p.fileiras * p.passo) / 1113);
  for (let a = 0; a < p.colunas; a++) for (let b = 0; b < p.fileiras; b++) {
    const x = p.x + a * p.passo, y = p.y - b * p.passo;
    c.fillStyle = "#2f2f2f"; c.beginPath(); c.arc(x, y, 3.1, 0, 2 * PI); c.fill();
    if (b >= v[a]!) continue;
    // sugado: quem está mais perto do ponto vai primeiro, esticado na direção dele
    const d = hypot(x - p.alvo[0], y - p.alvo[1]) / longe, parte = p.suga + noTempo(ONDA, d, "q"), dura = max(4.4, 7.8 - d / 370);
    const anda = (s: number) => 0.5 - 0.5 * cos(PI * preso((s - parte) / dura));
    const g = anda(t);
    if (g >= 1) continue;
    const de = anda(t - 0.16), px = lerp(x, p.alvo[0], g), py = lerp(y, p.alvo[1], g), qx = lerp(x, p.alvo[0], de), qy = lerp(y, p.alvo[1], de);
    const r = 9.6 * (1 - 0.3 * preso(hypot(px - qx, py - qy) / 60));
    c.strokeStyle = "#f4f4f2"; c.lineWidth = r * 2; c.lineCap = "round"; c.beginPath(); c.moveTo(qx, qy); c.lineTo(px + 0.01, py); c.stroke();
  }
  c.fillStyle = "#a9a9a7"; c.globalAlpha *= 1 - fase(t, p.ate - 5, 4); c.font = fonte(f.familia, 31, 500); c.letterSpacing = "2.4px"; c.textAlign = "right";
  c.fillText(`PICO  -${(0.7 + 1.5 * acaso(floor(t / 3))).toFixed(1)} dB`, p.x + (p.colunas - 1) * p.passo + 90, p.y + 142); c.letterSpacing = "0px"; c.textAlign = "left";
  c.restore(); c.globalAlpha = 1;
};

// ---------- as letras com volume ----------
const nascida = (w: Bloco["trocas"][number], linha: number, i: number) => w.em + (w.passo ?? 0) * i + (w.desce ?? 0) * linha;
const bloco = (c: C, b: Bloco, t: number, f: Filme, fatias: number) => {
  if (t < b.em || t > b.ate) return;
  const v = (k: "x" | "y" | "z" | "ry" | "rx") => noTempo(b.pose, t, k, 0, meio3);
  const pose = { x: v("x"), y: v("y"), z: v("z"), ry: (v("ry") * PI) / 180, rx: (v("rx") * PI) / 180 };
  const projeta = projecao(pose);
  // o retângulo da seleção, embaixo das letras
  const s = b.selecao;
  if (s && t >= s.em && t < s.ate) {
    const [px, py] = pontoEm(f, t), a0 = 1 - fase(t, s.ate - 3, 3);
    c.globalAlpha = 0.09 * a0; c.fillStyle = doPonto(f, t); c.fillRect(s.a[0], s.a[1], px - s.a[0], py - s.a[1]);
    c.globalAlpha = a0; c.strokeStyle = doPonto(f, t); c.lineWidth = 2.6; c.strokeRect(s.a[0], s.a[1], px - s.a[0], py - s.a[1]); c.globalAlpha = 1;
  }
  const u = b.sublinha;
  if (u && t >= u.em && t < u.ate) { c.globalAlpha = 1 - fase(t, u.ate - 4, 4); c.fillStyle = doPonto(f, t); c.fillRect(u.x, u.y, pontoEm(f, min(t, u.em + 9))[0] - u.x, 3); c.globalAlpha = 1; }
  let n = 0;
  const w0 = mede(b.de.palavra, b.de.familia, b.de.peso), minus = [...b.de.palavra];
  b.linhas.forEach((txt, linha) => [...txt].forEach((ch, i) => {
    const k = n++;
    let q: (typeof b.trocas)[number] | undefined, antes = "inicio";
    for (const w of b.trocas) if (w.linhas.includes(linha) && t >= nascida(w, linha, i)) { antes = q ? q.face : "inicio"; q = w; }
    let giro = 0, eixo: "x" | "y" = "y", nome = q ? q.face : "inicio", glifo = ch, minusculo = 0;
    if (q) { const p = gira(fase(t, nascida(q, linha, i), q.dura ?? 5)); eixo = q.eixo; if (p < 0.5) { nome = antes; giro = p * PI; } else giro = (p - 1) * PI; }
    // a chegada: a letrinha da palavra gira, cresce e vira a maiúscula do bloco
    const parte = b.de.em + i * b.de.passo + linha * b.de.desce, chega = gira(fase(t, parte, b.de.dura)), pousa = sai3(fase(t, parte + b.de.dura / 2, b.de.dura * 1.1));
    if (chega < 1) { eixo = "x"; if (chega < 0.5) { giro = chega * PI; minusculo = 1; } else giro = (chega - 1) * PI; }
    const face = b.faces[nome]!, L = lugaresDaLinha(REGRA, txt, face, linha, b.meios[linha]!)[i]!;
    let familia = face.familia, peso = face.peso, { cx, cy, l, a, ox, oy } = L;
    if (pousa < 1) {
      const q0 = caixaDa(minus[k]!, b.de.familia, b.de.peso), mx = (b.de.x + (w0.xs[k]! + (q0.e + q0.d) / 2) * b.de.corpo - pose.x) / pose.z, my = (b.de.y - b.de.corpo * 0.3 - pose.y) / pose.z;
      // a palavra inteira cai enquanto cada letra tomba; a maiúscula já nasce perto do lugar dela
      const cai = 42 * pow(preso(t - b.de.em - 0.2, 0, 4), 1.25);
      if (minusculo) { cx = lerp(mx, cx, chega * 0.12); cy = my + cai / pose.z; } else { cx = lerp(lerp(mx, cx, 0.74), cx, pousa); cy = lerp(lerp(my, cy, 0.7), cy, pousa); }
      if (minusculo) { familia = b.de.familia; peso = b.de.peso; glifo = minus[k]!; const e = b.de.corpo / pose.z; l = e; a = e; ox = -(q0.e + q0.d) / 2; oy = 0.3; }
      else { const q1 = 0.62 + 0.38 * pousa; l *= q1; a *= q1; }
    }
    let puxa = 1;
    if (b.estica && b.estica.linha === linha && b.estica.letra === i && !(q && q.em > b.estica.quadros[0]![0] && t >= q.em + (q.passo ?? 0) * i + (q.dura ?? 5) / 2)) {
      const e = b.estica.quadros; puxa = noTempo(e.map(([em, v0]) => ({ em, v: v0 })), t, "v", 1);
      if (t < e[0]![0] || t > e[e.length - 1]![0]) puxa = 1;
    }
    const topoY = cy - (a * oy), fundo = 62;
    const ponto = (x: number, y: number, z: number) => {
      let [lx, ly, lz] = [(x + ox) * l, (y + oy) * a, z];
      if (puxa !== 1) ly = (cy + ly - topoY) * puxa + topoY - cy;
      if (eixo === "y") [lx, lz] = [lx * cos(giro) + lz * sin(giro), lz * cos(giro) - lx * sin(giro)];
      else [ly, lz] = [ly * cos(giro) - lz * sin(giro), ly * sin(giro) + lz * cos(giro)];
      return projeta(cx + lx, cy + ly, lz);
    };
    const profunda = minusculo ? 14 : fundo * preso(chega * 1.2);
    // a perna da letra em 3 pontos dá a transformação plana daquela fatia
    const folha = (z: number, cor: string) => {
      const o = ponto(-ox, -oy, z), px = ponto(-ox + 0.4, -oy, z), py = ponto(-ox, -oy + 0.4, z);
      const A = (px[0] - o[0]) / 40, B = (px[1] - o[1]) / 40, D = (py[0] - o[0]) / 40, E = (py[1] - o[1]) / 40;
      c.save(); c.transform(A, B, D, E, o[0], o[1]); c.fillStyle = cor; c.font = fonte(familia, 100, peso); c.fillText(glifo, ox * 100, oy * 100); c.restore();
    };
    // de costas, a ordem das fatias se inverte
    const frente = cos(giro) >= 0, deLado = abs(sin(giro + (eixo === "y" ? pose.ry : 0)));
    const nn = max(3, Math.round(fatias * (0.35 + deLado)));
    for (let j = 0; j < nn; j++) { const p = j / nn, z = frente ? lerp(profunda, 0, p) : lerp(0, profunda, p), g = Math.round(lerp(138, 84, p) + 34 * deLado * (1 - p)); folha(z, `rgb(${g},${g},${g - 2})`); }
    const brilho = 46 * abs(sin(giro)), claro = Math.round(b.claro ? 240 - brilho : 11 + brilho); folha(frente ? 0 : profunda, `rgb(${claro},${claro},${claro})`);
  }));
};

// ---------- a curva ----------
export const naCurva = (p: Curva, k: number): [number, number] => [p.x + (p.l * k) / p.n, p.y - p.a * pow(max(0, k) / p.n, p.potencia)];
const curva = (c: C, p: Curva, t: number, f: Filme) => {
  if (t < p.em || t > p.ate + 6) return;
  const g = sai3(fase(t, p.em, 8)), some = 1 - fase(t, p.ate + 1, 3), cede = p.vira ? meio3(fase(t, p.ate - 1, 4)) : 0, [v0, v1, vy] = p.vira ?? [0, 0, 0], eixo = p.a + 129;
  const x0 = p.x - 23, x1 = p.x + p.l + 22, y0 = p.y + 30;
  c.globalAlpha = some; c.fillStyle = "#b4b4b4"; c.fillRect(x0, y0 - eixo * g, 1.8, eixo * g); c.fillRect(x0, y0, (x1 - x0) * g, 1.8);
  for (let k = 0; k <= p.n; k++) if (k / p.n <= g) c.fillRect(p.x + (p.l * k) / p.n, y0 - 9, 1.6, 9);
  if (p.rotulo) { c.fillStyle = "#6f6f6f"; c.font = fonte(f.familia, 28, 500); c.letterSpacing = "2.2px"; c.textAlign = "right"; c.globalAlpha = some * fase(t, p.em + 4, 5); c.fillText(p.rotulo, x1, y0 + 47); c.letterSpacing = "0px"; c.textAlign = "left"; }
  c.globalAlpha = some; c.strokeStyle = (p.tinta ?? f.tinta); c.lineWidth = 2; c.beginPath();
  for (let i = 0; i <= 60 * g; i++) { const [x, y] = naCurva(p, (i / 60) * p.n); const yy = lerp(y, vy, cede), xx = lerp(x, lerp(v0, v1, i / 60), cede); if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
  c.stroke(); c.fillStyle = (p.tinta ?? f.tinta);
  p.pontos.forEach((em, k) => { if (t < em) return; const [x, y] = naCurva(p, k), r = 8.5 * min(1.25, (t - em) / 1.2) * (t - em > 2 ? 0.8 : 1) * (1 - 0.4 * cede); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.fill(); });
  c.globalAlpha = 1;
};

// ---------- a chave que apaga a luz ----------
const chave = (c: C, p: Chave, t: number, f: Filme) => {
  if (t < p.em || t > p.ate) return;
  const g = fase(t, p.em, 1.2), a = g * (1 - fase(t, p.some, 3.6)), noite = t >= p.escurece && t < 1e9;
  c.globalAlpha = a; pilula(c, p.x - p.l / 2, p.y - p.a / 2, p.l, p.a);
  if (noite) { c.fillStyle = f.papel; c.fill(); } else { c.fillStyle = f.papel; c.fill(); c.strokeStyle = f.tinta; c.lineWidth = 6.5; c.stroke(); c.globalAlpha = a * 0.5 * (1 - fase(t, p.em + 3, 4)); c.lineWidth = 1.6; c.beginPath(); c.moveTo(p.x - p.l / 2, p.y); c.lineTo(p.x + p.l / 2, p.y); c.stroke(); }
  c.globalAlpha = 1;
};
/** O escuro que se abre em pontos (retícula) a partir da chave. */
const escurece = (c: C, f: Filme, t: number, em: number, dura: number, x: number, y: number, passo = 47) => {
  const R = lerp(0, 1500, pow(fase(t, em, dura), 1.25));
  const nx = Math.ceil(f.W / 2 / passo) + 1, ny = Math.ceil(f.H / 2 / passo) + 1;
  c.fillStyle = f.noite;
  c.beginPath(); c.arc(x, y, max(0, R - 160), 0, 2 * PI); c.fill();
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
    const px = x + i * passo, py = y + j * passo, d = hypot(px - x, py - y), r = passo * 0.75 * preso((R - d) / 260);
    if (r > 0.4 && d > R - 230) { c.beginPath(); c.arc(px, py, r, 0, 2 * PI); c.fill(); }
  }
};

// ---------- a retícula de cor ----------
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const matiz = (h: number, s: number, l: number) => { const a = s * min(l, 1 - l), k = (n: number) => (n + h / 30) % 12, g = (n: number) => l - a * max(-1, min(k(n) - 3, 9 - k(n), 1)); return [g(0) * 255, g(8) * 255, g(4) * 255]; };
/** O matiz de um lugar da roda: vermelho à direita, sobe no sentido contrário ao do relógio. */
export const matizDe = (dx: number, dy: number) => ((Math.atan2(-dy, dx) * 180) / PI + 360) % 360;
const RAIO = 350, ANEL = 315;
/** para que lado a luz da roda sai (graus, 90 = para baixo), contado de quando a roda abre */
const LADO = [{ em: 34, g: 90 }, { em: 44, g: 74 }, { em: 52, g: 62 }, { em: 66, g: 64 }, { em: 76, g: 80 }, { em: 84, g: 90 }];
const reticula = (c: C, p: Reticula, t: number, f: Filme) => {
  if (t < p.em || t > p.ate) return;
  const abre = t < p.roda ? 0 : 1 - exp(-1.6 * max(0, t - p.roda - 1.9)), fecha = fase(t, p.fecha, 3.6), raio = RAIO * abre * (1 - pow(fecha, 1.4));
  const passo = t < p.roda ? 47.2 : 42.2, ux = t - p.roda;
  const antes = t < p.roda;
  const frente = lerp(0, 1500, pow(fase(t, p.fecha + 1.6, 5.2), 1.5));
  const nx = Math.ceil(f.W / 2 / passo) + 1, ny = Math.ceil(f.H / 2 / passo) + 1;
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
    const dx = (i + (antes ? 0.5 : 0)) * passo, dy = (j + (antes ? 0.5 : 0)) * passo, d = hypot(dx, dy);
    let r: number, cor: number[];
    if (antes) {
      // ao apagar da chave, uma onda sai dela pela grade
      const onda = exp(-pow((d - 95 * (t - p.roda + 6)) / 190, 2)) * preso((t - p.roda + 6) / 1.5) * preso(1.4 - (t - p.roda + 6) / 7);
      r = lerp(1.2, 7.4, fase(t, p.em, 5)) * (1 + 0.6 * onda) * (1 - 0.55 * fase(t, p.roda - 2.2, 2.2)); { const l = lerp(172, 226, onda); cor = [l, l, l]; }
    } else {
      // a luz sai da roda para um lado (que gira com o tempo) e viaja para fora: longe, ainda se vê o lado de antes
      const fora = max(0, d - 330), tv = t - fora / 21, lado = noTempo(LADO, tv - p.roda, "g", 90) * (PI / 180), th = Math.atan2(dy, dx), perto = cos(th - lado);
      const cone = exp(-pow((1 - perto) / 0.33, 1.35)), cima = exp(-pow(dx / 190, 2)) * preso(-dy / 300) * exp(-fora / 420);
      const cinta = exp(-pow((dy - 60) / 210, 2)) * exp(-pow(fora / 420, 2)) * (0.16 + 0.34 * (1 - fase(ux, 14, 26)));
      const bola = 0.34 * exp(-pow(dx / 250, 2) - pow((dy - 600 - 6 * ux) / 150, 2)) * (1 - fase(ux, 16, 18));
      let forca = 0.375 + 0.05 * preso(perto) + 0.48 * cone * exp(-pow(fora / 600, 2)) + 0.24 * cima + cinta + bola + 0.04 * sin(d / 74 - t * 0.42);
      if (d < 330) forca = 0.8;
      // a cor: a onda mais nova que já passou por aqui; as primeiras tingem o quadro inteiro por um instante
      cor = [205, 203, 198];
      for (const o of p.ondas) if (t >= o.em) { const R = 300 + 21 * (t - o.em), inteiro = o.inteira ? 1 - fase(t, o.em + o.inteira, 4) : 0, m = max(preso((R - d) / 60 + 0.5), inteiro) * lerp(0.3, 1, preso((forca - 0.33) / 0.25)); const q = rgb(o.cor); cor = cor.map((z, w) => lerp(z, q[w]!, m)); }
      // o clarão do começo: todas as cores da roda, abrindo
      const est = 1 - fase(ux, 10.5, 4);
      if (est > 0) { const R = 150 + 80 * ux, dentro = preso((R - d) / 140), m = dentro * est, vivo = preso(1.2 - max(0, ux - 7) / 7) * lerp(0.45, 1, preso((R - d) / 260)); const h = matiz(matizDe(dx, dy), 0.46 * vivo + 0.12, 0.57 + 0.2 * (1 - vivo)); cor = cor.map((z, w) => lerp(z, h[w]!, m)); forca = lerp(forca, 0.98 - 0.34 * preso((R - d - 330) / 300), dentro * (1 - fase(ux, 8, 7))); }
      if (frente > 0) { const m = preso((frente - d) / 120 + 0.4); cor = cor.map(z => lerp(z, 232, m)); forca = lerp(forca, 1.7, preso((frente - d) / 170 + 0.2)); }
      r = 21.5 * min(1.45, max(0.16, forca)); const opaco = lerp(0.62, 1, preso(forca * 1.35)); cor = cor.map(z => z * opaco);
    }
    c.fillStyle = `rgb(${cor.map(z => Math.round(z)).join(",")})`; c.beginPath(); c.arc(p.x + dx, p.y + dy, r, 0, 2 * PI); c.fill();
  }
  if (raio > 4 && !antes) {
    const k = raio / RAIO, some = 1 - fecha;
    c.globalAlpha = lerp(0.5, 0.9, fase(ux, 2.5, 4.5)) * (fecha ? lerp(1, 0.4, fecha) : 1); c.fillStyle = "#000"; c.beginPath(); c.arc(p.x, p.y, raio, 0, 2 * PI); c.fill();
    c.globalAlpha = 0.35 * some; c.strokeStyle = "#b9b9b9"; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, raio, 0, 2 * PI); c.stroke(); c.beginPath(); c.arc(p.x, p.y, 157 * k, 0, 2 * PI); c.stroke();
    c.beginPath(); c.moveTo(p.x - raio * 1.06, p.y); c.lineTo(p.x + raio * 1.06, p.y); c.moveTo(p.x, p.y - raio); c.lineTo(p.x, p.y + raio * 1.05); c.stroke();
    for (let a = 0; a < 12; a++) { const q = (a * PI) / 6; c.beginPath(); c.moveTo(p.x + cos(q) * raio, p.y + sin(q) * raio); c.lineTo(p.x + cos(q) * raio * 1.045, p.y + sin(q) * raio * 1.045); c.stroke(); }
    const anel = c.createConicGradient(0, p.x, p.y); for (let i = 0; i <= 12; i++) { const h = matiz((360 - i * 30) % 360, 0.66, 0.56); anel.addColorStop(i / 12, `rgb(${h.map(z => Math.round(z)).join(",")})`); }
    c.globalAlpha = some; c.strokeStyle = anel; c.lineWidth = 4.2; c.beginPath(); c.arc(p.x, p.y, ANEL * k, 0, 2 * PI); c.stroke();
    const [x, y] = pontoEm(f, t), sat = hypot(x - p.x, y - p.y) / ANEL, h = sat < 0.02 ? 0 : matizDe(x - p.x, y - p.y);
    c.globalAlpha = 0.86 * some * fase(t, p.roda + 3, 4); c.fillStyle = "#e4e4e2"; c.font = fonte(f.familia, 26, 500); c.letterSpacing = "2px"; c.textAlign = "center";
    c.fillText(`MATIZ ${String(Math.round(h)).padStart(3, "0")}°    SAT ${sat.toFixed(2)}`, p.x, p.y + 246); c.letterSpacing = "0px"; c.textAlign = "left"; c.globalAlpha = 1;
  }
};

// ---------- o traço, o disco e o número ----------
const traco = (c: C, p: Traco, t: number) => {
  c.globalAlpha = 1 - fase(t, p.ate - 4, 4); if (c.globalAlpha <= 0) { c.globalAlpha = 1; return; }
  c.strokeStyle = p.cor; c.lineWidth = p.grosso; c.lineCap = "round"; c.lineJoin = "round";
  for (const q of p.trechos) {
    const reto = p.grosso > 10, u = fase(t, q.em - q.dura, q.dura), g = reto ? u : meio3(u);
    if (g <= 0) continue;
    c.beginPath(); for (let i = 0; i <= 90; i++) { const [x, y] = noTraco(q.pontos, (g * i) / 90); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  }
  c.globalAlpha = 1;
};
const disco = (c: C, p: Disco, t: number, f: Filme) => { const r = p.r * sai3(fase(t, p.em, 3)) * (1 - fase(t, p.ate - 4, 4)); if (r <= 0) return; c.fillStyle = doPonto(f, t); c.beginPath(); c.arc(p.x, p.y, r, 0, 2 * PI); c.fill(); };
/** Correndo, cada algarismo ocupa o lugar do mais largo e o número não treme; ao chegar, cada um volta à largura dele. */
const numero = (c: C, p: Numero, t: number, f: Filme) => {
  if (t < p.em || t > p.ate) return;
  const peso = 700, solta = 1 - fase(t, p.em + p.dura - 5, 5), dele = (q: string) => mede(q, f.familia, peso).largo, L = (ch: string) => lerp(dele(ch), /\d/.test(ch) ? max(...[..."0123456789"].map(dele)) : dele(ch), solta) * p.corpo, letras = [...(p.antes + escreveNumero(p.valor * meio3(fase(t, p.em, p.dura)), p.casas) + p.depois)];
  c.globalAlpha = fase(t, p.em, 3) * (1 - fase(t, p.ate - 5, 5)); c.fillStyle = p.cor; c.font = fonte(f.familia, p.corpo, peso); c.textAlign = "center";
  let x = p.x - letras.reduce((n, ch) => n + L(ch), 0) / 2; for (const ch of letras) { const l = L(ch); c.fillText(ch, x + l / 2, p.y); x += l; }
  c.textAlign = "left"; c.globalAlpha = 1;
};

// ---------- o ponto ----------
const passoAtual = (f: Filme, t: number) => { let i = 0; while (i < f.passos.length - 1 && t >= f.passos[i + 1]!.em - (f.passos[i + 1]!.dura ?? 6)) i++; return i; };
/** o raio vale até outro passo dizer outro */
const raioAte = (f: Filme, i: number) => { for (let k = i; k >= 0; k--) { const r = f.passos[k]!.r; if (r !== undefined) return r; } return f.passos[0]!.r ?? 23; };
export const pontoEm = (f: Filme, t: number): [number, number, number] => {
  const i = passoAtual(f, t), p = f.passos[i]!, a = f.passos[i - 1] ?? p, dura = p.dura ?? 6, u = i ? fase(t, p.em - dura, dura) : 1;
  const r0 = raioAte(f, i - 1), r1 = raioAte(f, i);
  if (p.por) { const [x, y] = noTraco(p.por, p.jeito === "macio" ? meio3(u) : u); return [x, y, lerp(r0, r1, sai3(u))]; }
  if (p.jeito === "quica") return [lerp(a.x, p.x, meio3(u)), lerp(a.y, p.y, u) - 4 * (p.alto ?? 0) * u * (1 - u), lerp(r0, r1, u)];
  if (p.jeito === "arco") return [lerp(a.x, p.x, u), lerp(a.y, p.y, u) - 4 * (p.alto ?? 0) * u * (1 - u), lerp(r0, r1, u)];
  const e = p.jeito === "reta" ? u : p.jeito === "cai" ? u * u : p.jeito === "freia" ? sai3(u) : p.jeito === "macio" ? meio3(u) : dispara(u);
  return [lerp(a.x, p.x, e), lerp(a.y, p.y, e) - 4 * (p.alto ?? 0) * e * (1 - e), lerp(r0, r1, e)];
};
const pulsa = (f: Filme, t: number) => (f.pulsos ?? []).reduce((v, p) => (t >= p.em && t < p.em + 12 ? v * (1 + p.forca * exp(-(t - p.em) / 2.1)) : v), 1);

const anel = (c: C, x: number, y: number, r0: number, R: number, u: number, cor: string, grosso = 1.9, forca = 1) => { if (u <= 0 || u >= 1) return; c.globalAlpha = 0.75 * forca * pow(1 - u, 1.1); c.strokeStyle = cor; c.lineWidth = grosso; c.beginPath(); c.arc(x, y, lerp(r0, R, 1 - pow(1 - u, 3.4)), 0, 2 * PI); c.stroke(); c.globalAlpha = 1; };
const aneis = (c: C, f: Filme, t: number) => {
  f.passos.forEach(p => { const v = p.anel ?? 1; const em = p.em - (!p.jeito || p.jeito === "risca" ? 1.6 : 0.8); if (v && t >= em) anel(c, p.x, p.y, (p.r ?? 23) * 0.9, (p.r ?? 23) * 3.7 * v, (t - em) / 20, doPonto(f, t)); });
  (f.pulsos ?? []).forEach(p => { if (p.anel !== 0 && t >= p.em && t < p.em + 20) { const [x, y, r] = pontoEm(f, p.em); anel(c, x, y, r, r * 3.9 * (p.anel ?? 1), (t - p.em) / 20, doPonto(f, t)); } });
  (f.aneis ?? []).forEach(p => anel(c, p.x, p.y, p.de, p.ate, (t - p.em) / p.dura, doPonto(f, t), p.grosso, p.opaca));
};
/** A cápsula: o ponto de meio quadro atrás até agora. `seco`: só o disco (o borrão vem da média). */
const ponto = (c: C, f: Filme, t: number, seco: boolean) => {
  const i = passoAtual(f, t), p = f.passos[i]!, [x, y, r0] = pontoEm(f, t), r = r0 * pulsa(f, t);
  c.fillStyle = doPonto(f, t);
  if (seco) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); return; }
  const cedo = max(t - 0.55, i ? p.em - (p.dura ?? 6) : -99), corta = p.corta && t - 0.55 < p.em - (p.dura ?? 6), [ax, ay] = pontoEm(f, corta ? t : cedo), d = hypot(x - ax, y - ay);
  if (d > 1.5) { c.strokeStyle = doPonto(f, t); c.lineCap = "round"; c.lineWidth = 2 * r * (1 - (p.jeito === "quica" ? 0.12 : 0.3) * preso((d - 40) / 160)); c.beginPath(); c.moveTo(ax, ay); c.lineTo(x, y); c.stroke(); return; }
  const m = (p.amassa ?? (!p.jeito || p.jeito === "risca" ? 0.26 : 0.1)) * (t >= p.em - 1 ? exp(-max(0, t - p.em + 1) / 1.9) : 0);
  c.beginPath(); c.ellipse(x, y, r * (1 + m), r * (1 - m * 0.8), 0, 0, 2 * PI); c.fill();
};

// ---------- o quadro ----------
const cena = (c: C, f: Filme, t: number, fatias: number, comPonto: boolean) => {
  const chao = chaoEm(f, t), escuro = chao === "escuro";
  c.setTransform(BASE, 0, 0, BASE, 0, 0);
  c.fillStyle = tinge(f, chao); c.fillRect(-4000, -4000, 9000, 10000);
  aCamera(c, f, t);
  // o chão novo se abre a partir do ponto
  for (const q of f.fundo) if (q.abre && t >= q.em && t < q.em + q.abre) { const [x, y, r] = pontoEm(f, q.em); c.fillStyle = tinge(f, q.chao); c.beginPath(); c.arc(x, y, lerp(r, hypot(max(x, f.W - x), max(y, f.H - y)) * 1.1, pow(fase(t, q.em, q.abre), 2.2)), 0, 2 * PI); c.fill(); }
  const ch = f.pecas.find((p): p is Chave => p.tipo === "chave" && t >= p.escurece && t < p.ate);
  if (ch && t >= ch.escurece && t < min(ch.ate, ch.escurece + 4) && !escuro) escurece(c, f, QUADRO, ch.escurece, 1.9, ch.x, ch.y);
  const atras = f.passos[passoAtual(f, t)]!.atras;
  if (comPonto && atras) ponto(c, f, t, true);
  for (const p of f.pecas) {
    if (p.tipo === "palavra") palavra(c, p, t, f);
    else if (p.tipo === "bloco") bloco(c, p, t, f, fatias);
    else if (p.tipo === "curva") curva(c, p, t, f);
    else if (p.tipo === "chave") chave(c, p, t, f);
    else if (p.tipo === "medidor") medidor(c, p, t, f);
    else if (p.tipo === "reticula") reticula(c, p, t, f);
    else if (p.tipo === "regua") mergulho(c, p, t, f);
    else if (p.tipo === "traco") traco(c, p, t);
    else if (p.tipo === "disco") disco(c, p, t, f);
    else if (p.tipo === "numero") numero(c, p, t, f);
  }
  fio(c, f, t);
  aneis(c, f, t);
  if (comPonto && !atras) ponto(c, f, t, true);
};
/** A régua é a única cena em que a câmera entra num objeto: ela mergulha no som. */
const mergulho = (c: C, p: Regua, t: number, f: Filme) => {
  const z = p.mergulha !== undefined && t > p.mergulha ? exp(0.072 * pow(t - p.mergulha, 1.97)) : 1;
  c.save(); c.translate(p.foco[0], p.foco[1]); c.scale(z, z); c.translate(-p.foco[0], -p.foco[1]); regua(c, p, t, f); c.restore();
};
/** O fio da agulha de corte: do ponto até o pé da régua. */
const fio = (c: C, f: Filme, t: number) => {
  for (const w of f.fios ?? []) if (t >= w.em && t < w.ate) {
    const [x, y] = pontoEm(f, t), base = w.topo ?? y, pe = w.topo !== undefined ? y : lerp(y, w.y, sai3(fase(t, w.em, w.dura))), fim = w.recolhe !== undefined && t > w.recolhe ? lerp(pe, y, pow(fase(t, w.recolhe, w.ate - w.recolhe), 1.15)) : pe;
    c.globalAlpha = w.topo !== undefined ? 1 - fase(t, w.ate - 5, 5) : 1; c.fillStyle = doPonto(f, t); c.fillRect(x - 1.5, base, 3, fim - base); c.globalAlpha = 1;
  }
};
/** o quadro que está sendo pintado: o que é relógio ou retícula não borra */
let QUADRO = 0;
let BASE = 1;
const aCamera = (c: C, f: Filme, t: number) => { const z = noTempo(f.camera, t, "z", 1), x = noTempo(f.camera, t, "x", f.W / 2), y = noTempo(f.camera, t, "y", f.H / 2); c.translate(x, y); c.scale(z, z); c.translate(-x, -y); };

const folhas = new Map<string, HTMLCanvasElement>();
/** Pinta o quadro `n`. `amostras`: quantos instantes do obturador entram no borrão (o player usa menos). */
export const pintar = (alvo: HTMLCanvasElement, f: Filme, n: number, amostras: number, fatias = 16) => {
  QUADRO = n;
  const { width: W, height: H } = alvo, c = alvo.getContext("2d")!;
  BASE = W / f.W;
  const corre = f.borrao.find(([a, b]) => n >= a && n <= b), aberto = corre?.[2] ?? 0.62, N = corre ? amostras : 1;
  const borraPonto = f.passos[passoAtual(f, n)]!.borra ?? false;
  if (N === 1) cena(c, f, n, fatias, false);
  else {
    const id = `${W}x${H}`; let g = folhas.get(id);
    if (!g) { g = document.createElement("canvas"); g.width = W; g.height = H; folhas.set(id, g); }
    const q = g.getContext("2d")!;
    for (let i = 0; i < N; i++) {
      cena(q, f, n - aberto * (1 - i / (N - 1)), fatias, borraPonto);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 / (i + 1); c.drawImage(g, 0, 0); c.globalAlpha = 1;
    }
  }
  c.setTransform(BASE, 0, 0, BASE, 0, 0); aCamera(c, f, n);
  if (!(borraPonto && N > 1)) ponto(c, f, n, false);
};
