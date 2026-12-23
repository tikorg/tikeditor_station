import React, { useEffect, useState } from "react";
import { continueRender, delayRender, Img } from "remotion";
import { letraNaPagina } from "../take/letra";
import { luminance } from "../theme";
import { segue, type Curva } from "./transforma";

/* O CARTAZ (as telas cheias de letra enorme): mede a letra de verdade e monta a frase num bloco em que cada linha enche a largura (a linha curta fica
   maior), escolhendo sozinho onde quebrar. Tudo em volta do zero, que é o meio do bloco. */

export type LetraPosta = { ch: string; x: number; y: number; corpo: number; linha: number; forte: boolean };
/** `topo`, `pe` (linha de base), `alto` (do topo à linha de base), `sobra` (o que desce dela), `de` e `ate`: as letras da linha. */
export type LinhaPosta = { topo: number; pe: number; meio: number; alto: number; sobra: number; larg: number; de: number; ate: number };
/** `ky`: quanto a letra foi esticada para o alto (o cartaz em pé pede letra mais alta que larga). */
export type Bloco = { letras: LetraPosta[]; linhas: LinhaPosta[]; larg: number; alt: number; ky: number };

let pena: CanvasRenderingContext2D | null | undefined;
const caneta = () => (pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
type Medida = { avanco: number; sobe: number; desce: number };
const medidas = new Map<string, Medida>();
/** O avanço e a altura de uma letra a 1 px de corpo; sem a letra na página, a conta larga. */
/** A medida de uma letra em 1 de corpo: quanto ela avança, sobe e desce da linha de base. */
export const medir = (ch: string, pilha: string, peso: number): Medida => {
  const p = caneta();
  const fonte = `${peso} 200px ${pilha}`;
  if (!p || !letraNaPagina(pilha) || !document.fonts.check(fonte)) return { avanco: ch === " " ? 0.26 : 0.55, sobe: 0.86, desce: 0 };
  const chave = `${fonte}${ch}`;
  let m = medidas.get(chave);
  if (!m) {
    p.font = fonte;
    const t = p.measureText(ch);
    m = { avanco: t.width / 200, sobe: Math.max(0, t.actualBoundingBoxAscent / 200), desce: Math.max(0, t.actualBoundingBoxDescent / 200) };
    medidas.set(chave, m);
  }
  return m;
};

type Pal = { letras: string[]; forte: boolean };
const lerPalavras = (texto: string): Pal[][] => {
  let aceso = false;
  return texto.toLocaleUpperCase("pt-BR").split("|").map(l => l.trim().split(/\s+/).filter(Boolean).map(p => {
    if (p.startsWith("*")) aceso = true;
    const forte = aceso;
    if (/\*[^\p{L}\p{N}*]*$/u.test(p.slice(1))) aceso = false;
    return { letras: [...p.replace(/\*/g, "")], forte };
  })).filter(l => l.length);
};

/** Todas as quebras de `palavras` em até `max` linhas. */
const quebras = (n: number, max: number): number[][] => {
  const todas: number[][] = [];
  const vai = (de: number, cortes: number[]) => {
    todas.push([...cortes, n]);
    if (cortes.length + 1 >= max) return;
    for (let i = de; i < n; i++) vai(i + 1, [...cortes, i]);
  };
  vai(1, []);
  return todas;
};

const guardados = new Map<string, Bloco>();
/** Monta `texto` num bloco de até `larg` × `alt`. `|` obriga a quebra; sem ele a quebra é a que mais enche. `alta`: até quantas
    vezes a letra pode ser esticada para o alto quando sobra quadro. */
export const montar = (texto: string, pilha: string, peso: number, larg: number, alt: number, alta = 1, maxLinhas = 4): Bloco => {
  const chave = [texto, pilha, peso, larg, alt, alta, maxLinhas, letraNaPagina(pilha)].join("§");
  const pronto = guardados.get(chave);
  if (pronto) return pronto;
  const linhas = lerPalavras(texto);
  const palavras = linhas.flat();
  const vazio: Bloco = { letras: [], linhas: [], larg: 0, alt: 0, ky: 1 };
  if (!palavras.length) return vazio;
  const espaco = medir(" ", pilha, peso).avanco * 0.9;
  const medeLinha = (ps: Pal[]) => {
    const ms = ps.flatMap(p => p.letras.map(ch => medir(ch, pilha, peso)));
    return { ps, em: ms.reduce((s, m) => s + m.avanco, 0) + espaco * (ps.length - 1), sobe: Math.max(...ms.map(m => m.sobe)), desce: Math.max(...ms.map(m => m.desce)) };
  };
  const opcoes = linhas.length > 1 ? [linhas] : quebras(palavras.length, Math.min(maxLinhas, palavras.length)).map(cs => cs.map((fim, i) => palavras.slice(cs[i - 1] ?? 0, fim)));
  let melhor: { nota: number; ls: { m: ReturnType<typeof medeLinha>; corpo: number }[]; vao: number } | null = null;
  for (const o of opcoes) {
    const ms = o.map(medeLinha);
    const menor = Math.min(...ms.map(m => larg / m.em));
    // a linha curta cresce até 2,6 vezes a menor: mais que isso ela engole as outras
    const corpos = ms.map(m => Math.min(larg / m.em, menor * 2.6));
    const vaoDe = (cs: number[]) => Math.max(...cs) * 0.055;
    const total = ms.reduce((s, m, i) => s + corpos[i]! * (m.sobe + m.desce), 0) + vaoDe(corpos) * (ms.length - 1);
    const k = Math.min(1, alt / total);
    const ls = ms.map((m, i) => ({ m, corpo: corpos[i]! * k }));
    const nota = ls.reduce((s, l) => s + l.corpo * l.corpo * l.m.em, 0);
    if (!melhor || nota > melhor.nota) melhor = { nota, ls, vao: vaoDe(corpos) * k };
  }
  const { ls, vao } = melhor!;
  const tinta = ls.reduce((s, l) => s + l.corpo * (l.m.sobe + l.m.desce), 0);
  const ky = Math.min(alta, Math.max(1, (alt - vao * (ls.length - 1)) / tinta));
  const altura = tinta * ky + vao * (ls.length - 1);
  const bloco: Bloco = { letras: [], linhas: [], larg: 0, alt: altura, ky };
  let y = -altura / 2;
  ls.forEach(({ m, corpo }, i) => {
    const alto = corpo * m.sobe * ky;
    const pe = y + alto;
    const l = corpo * m.em;
    let x = -l / 2;
    const de = bloco.letras.length;
    m.ps.forEach((p, j) => {
      if (j) x += espaco * corpo;
      for (const ch of p.letras) {
        bloco.letras.push({ ch, x, y: pe, corpo, linha: i, forte: p.forte });
        x += medir(ch, pilha, peso).avanco * corpo;
      }
    });
    bloco.linhas.push({ topo: y, pe, meio: y + alto / 2, alto, sobra: corpo * m.desce * ky, larg: l, de, ate: bloco.letras.length - 1 });
    bloco.larg = Math.max(bloco.larg, l);
    y = pe + corpo * m.desce * ky + vao;
  });
  if (guardados.size > 200) guardados.clear();
  guardados.set(chave, bloco);
  return bloco;
};

const pontos = new Map<string, { x: number; y: number; r: number }>();
/** O lugar mais cheio de tinta do bloco (o meio da haste mais grossa) e quanto cabe em volta: é por ali que a câmera passa. */
export const porDentro = (b: Bloco, pilha: string, peso: number) => {
  const p = caneta();
  if (!p || !b.letras.length || !letraNaPagina(pilha)) return { x: 0, y: 0, r: 20 };
  const chave = `${pilha}${peso}${b.letras.map(l => l.ch).join("")}${b.larg.toFixed(0)}x${b.alt.toFixed(0)}`;
  const pronto = pontos.get(chave);
  if (pronto) return pronto;
  const k = 260 / Math.max(b.larg, b.alt);
  const [w, h] = [Math.ceil(b.larg * k) + 4, Math.ceil(b.alt * k) + 4];
  p.canvas.width = w;
  p.canvas.height = h;
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.clearRect(0, 0, w, h);
  p.fillStyle = "#000";
  for (const l of b.letras) {
    p.font = `${peso} ${l.corpo}px ${pilha}`;
    p.setTransform(k, 0, 0, k * b.ky, w / 2 + l.x * k, h / 2 + l.y * k);
    p.fillText(l.ch, 0, 0);
  }
  const d = p.getImageData(0, 0, w, h).data;
  const dist = new Float32Array(w * h);
  let melhor = { x: 0, y: 0, r: 0, nota: -1 };
  // a distância de cada ponto cheio à beira mais perto, em duas passadas
  for (let i = 0; i < w * h; i++) dist[i] = d[i * 4 + 3]! > 200 ? 1e6 : 0;
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : dist[y * w + x]!);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dist[y * w + x]) dist[y * w + x] = Math.min(dist[y * w + x]!, v(x - 1, y) + 1, v(x, y - 1) + 1, v(x - 1, y - 1) + 1.41, v(x + 1, y - 1) + 1.41);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    if (!dist[i]) continue;
    dist[i] = Math.min(dist[i]!, v(x + 1, y) + 1, v(x, y + 1) + 1, v(x + 1, y + 1) + 1.41, v(x - 1, y + 1) + 1.41);
    const nota = dist[i]! - 0.01 * Math.hypot(x - w / 2, y - h / 2);
    if (nota > melhor.nota) melhor = { x: (x + 0.5 - w / 2) / k, y: (y + 0.5 - h / 2) / k, r: dist[i]! / k, nota };
  }
  p.setTransform(1, 0, 0, 1, 0, 0);
  const alvo = { x: melhor.x, y: melhor.y, r: melhor.r };
  pontos.set(chave, alvo);
  return alvo;
};

/** Segura o quadro até a letra estar na página e desenha de novo com ela: medir com a de reserva desarruma tudo. */
export const useLetra = (pilha: string) => {
  const [pronta, setPronta] = useState(() => letraNaPagina(pilha));
  useEffect(() => {
    if (letraNaPagina(pilha)) {
      setPronta(true);
      return;
    }
    const espera = delayRender(`a letra ${pilha}`);
    const desiste = Date.now() + 15_000;
    const olha = setInterval(() => {
      if (!letraNaPagina(pilha) && Date.now() < desiste) return;
      clearInterval(olha);
      setPronta(true);
      requestAnimationFrame(() => continueRender(espera));
    }, 20);
    return () => {
      clearInterval(olha);
      continueRender(espera);
    };
  }, [pilha]);
  return pronta;
};

/* ---- o que as telas de cartaz têm em comum: a cor, o quadro com o zero no meio e as letras soltas ---- */

export const hex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export const claro = (cor: string) => luminance(cor) > 0.42;
/** Quanto do quadro a frase pode tomar: deitado (o YouTube) o quadro é baixo, e a letra precisa de quase todo ele. */
export const cabe = (W: number, H: number, emPe: number, deitado: number) => (W > H ? deitado : emPe);

const cheio = (W: number, H: number) => ({ position: "absolute" as const, inset: 0, width: "100%", height: "100%", overflow: "visible" as const, viewBox: `${-W / 2} ${-H / 2} ${W} ${H}` });
/** Um desenho do tamanho do quadro, com o zero no meio. */
export const Quadro: React.FC<{ W: number; H: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ W, H, children, style }) => {
  const { viewBox, ...s } = cheio(W, H);
  return <svg viewBox={viewBox} style={{ ...s, ...style }}>{children}</svg>;
};
/** As letras de um bloco, cada uma com o seu `transform` (contas em volta do pé dela). */
export const Texto: React.FC<{ bloco: Bloco; pilha: string; peso: number; tinta: string; forte: string; cada?: (i: number, linha: number) => { t?: string; o?: number } | undefined; contorno?: number; so?: number }> = ({ bloco, pilha, peso, tinta, forte, cada, contorno, so }) => (
  <g style={{ fontFamily: pilha, fontWeight: peso }} data-medindo={letraNaPagina(pilha) ? undefined : ""}>
    {bloco.letras.map((l, i) => {
      if (so !== undefined && l.linha !== so) return null;
      const m = cada?.(i, l.linha);
      const cor = l.forte ? forte : tinta;
      return (
        <text key={i} x={0} y={0} fontSize={l.corpo} opacity={m?.o} transform={`translate(${l.x.toFixed(2)} ${l.y.toFixed(2)}) ${m?.t ?? ""} scale(1 ${bloco.ky.toFixed(4)})`} fill={contorno ? "none" : cor} stroke={contorno ? cor : undefined} strokeWidth={contorno}>
          {l.ch}
        </text>
      );
    })}
  </g>
);
/** De 0 a 1 a partir de `em`. */
export const passa = (u: number, em: number, dura: number, curva: Curva) => segue(u, 0, [[em, dura, 1, curva]]);

/** A frase grande de uma cena, palavra por palavra; a que estiver entre *asteriscos* sai na cor `marca`. `lugar`: "cima" do
    objeto (em pé), ao "lado" dele (deitado) ou no "meio" do quadro. Sai sozinha no fim da cena (`d` = quanto ela dura). */
export const Frase: React.FC<{ texto: string; u: number; d: number; W: number; H: number; pilha: string; tinta: string; marca: string; lugar: "cima" | "lado" | "meio"; atraso?: number }> = ({ texto, u, d, W, H, pilha, tinta, marca, lugar, atraso = 0.22 }) => {
  const deitado = W > H;
  const some = 1 - passa(u, d - 0.2, 0.2, "entrada");
  let forte = false;
  const palavras = texto.split(/\s+/).filter(Boolean).map(w => {
    if (w.startsWith("*")) forte = true;
    const e = forte;
    if (/\*[.,!?]?$/.test(w)) forte = false;
    return { w: w.replace(/\*/g, ""), forte: e };
  });
  const maior = Math.max(...palavras.map(w => w.w.length), 4);
  const largo = lugar === "lado" ? W * 0.36 : W * 0.86;
  const total = palavras.reduce((s, w) => s + w.w.length + 1, 0);
  // em cima, em pé, a frase longa diminui até caber em duas linhas: a cena começa logo embaixo dela
  const emDuas = lugar === "cima" && !deitado ? (largo * 1.72) / (total * 0.54) : Infinity;
  const corpo = Math.min(lugar === "meio" ? (deitado ? 190 : 166) : deitado ? 138 : 150, largo / (maior * 0.6), Math.max(84, emDuas));
  const onde: React.CSSProperties = lugar === "meio" ? { inset: 0, justifyContent: "center", alignItems: "center", textAlign: "center" } : lugar === "lado" ? { left: W * 0.065, top: 0, bottom: 0, width: largo, justifyContent: "center" } : { left: W * 0.07, right: W * 0.07, top: H * 0.105, textAlign: "center", alignItems: "center" };
  return (
    <div style={{ position: "absolute", ...onde, display: "flex", flexDirection: "column", opacity: some, transform: `translateY(${(-40 * (1 - some)).toFixed(1)}px)` }}>
      <div style={{ width: largo, fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1.02, letterSpacing: "-0.035em", color: tinta }}>
        {palavras.map((w, i) => {
          const v = passa(u, atraso + i * 0.07, 0.5, "expo");
          return <React.Fragment key={i}><span style={{ display: "inline-block", opacity: Math.min(1, v * 2.4), transform: `translateY(${((1 - v) * corpo * 0.7).toFixed(1)}px)`, color: w.forte ? marca : tinta }}>{w.w}</span>{" "}</React.Fragment>;
        })}
      </div>
    </div>
  );
};

/* ---- um texto comum que cabe: o tamanho é escolhido aqui, para o quadro saber quanto ele ocupa ---- */
type PalavraLida = { w: string; forte: boolean };
const palavrasLidas = (texto: string): PalavraLida[] => {
  let forte = false;
  // "R$ 10" não se parte no fim da linha
  return texto.replace(/(R\$|US\$)\s+/g, "$1\u00a0").split(/[^\S\u00a0]+/).filter(Boolean).map(w => {
    if (w.startsWith("*")) forte = true;
    const p = { w: w.replace(/\*/g, ""), forte };
    if (/\*[.,!?:]?$/.test(w)) forte = false;
    return p;
  });
};
/** A largura de um texto de uma linha. */
export const larguraDe = (texto: string, corpo: number, pilha: string, peso = 800) => [...texto].reduce((s, ch) => s + medir(ch, pilha, peso).avanco * corpo, 0);
/** O texto no maior corpo em que ele cabe em `max` linhas: quebrado aqui, para o quadro saber quanto ele ocupa. */
export const caber = (texto: string, pilha: string, larg: number, max: number, de: number, ate: number, peso = 800): { corpo: number; linhas: PalavraLida[][] } => {
  const ps = palavrasLidas(texto);
  const quebra = (corpo: number, ate: number): PalavraLida[][] => {
    const linhas: PalavraLida[][] = [[]];
    let x = 0;
    for (const p of ps) {
      const l = larguraDe(p.w, corpo, pilha, peso);
      if (x && x + l > ate) { linhas.push([]); x = 0; }
      linhas.at(-1)!.push(p);
      x += l + medir(" ", pilha, peso).avanco * corpo;
    }
    return linhas;
  };
  for (let corpo = de; ; corpo -= 2) {
    const linhas = quebra(corpo, larg);
    const coube = linhas.length <= max && ps.every(p => larguraDe(p.w, corpo, pilha, peso) <= larg);
    if (!coube && corpo > ate) continue;
    // linhas parecidas: nunca uma palavra sozinha embaixo de uma linha cheia
    let certas = linhas;
    for (let l = larg * 0.96; linhas.length > 1 && l > larg * 0.5; l -= larg * 0.04) {
      const outras = quebra(corpo, l);
      if (outras.length > linhas.length || ps.some(p => larguraDe(p.w, corpo, pilha, peso) > l)) break;
      certas = outras;
    }
    return { corpo, linhas: certas };
  }
};
/** O que `caber` quebrou, linha por linha; o que estava entre *asteriscos* na cor `forte`. */
export const Linhas: React.FC<{ bloco: ReturnType<typeof caber>; tinta: string; forte: string }> = ({ bloco, tinta, forte }) => (
  <>{bloco.linhas.map((l, i) => <div key={i} style={{ whiteSpace: "nowrap" }}>{l.map((p, j) => <span key={j} style={{ color: p.forte ? forte : tinta }}>{j ? " " : ""}{p.w}</span>)}</div>)}</>
);

/** A marca que assina: a logo (ou o nome dela, escrito) e uma linha embaixo. */
export const Assinatura: React.FC<{ logo?: string; nome: string; linha?: string; u: number; em?: number; W: number; H: number; pilha: string; tinta: string }> = ({ logo, nome, linha, u, em = 0.4, W, H, pilha, tinta }) => {
  if (u <= em) return null;
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, transform: `scale(${passa(u, em, 0.55, "mola").toFixed(4)})` }}>
      {logo ? <Img src={logo} style={{ maxWidth: Math.min(W * 0.66, 900), maxHeight: H * 0.26, objectFit: "contain" }} /> : <div style={{ fontFamily: pilha, fontWeight: 800, fontSize: Math.min(210, (W * 0.8) / (Math.max(4, nome.length) * 0.58)), letterSpacing: "-0.04em", color: tinta }}>{nome}</div>}
      {linha && <div style={{ fontFamily: pilha, fontWeight: 600, fontSize: 52, color: tinta, opacity: passa(u, em + 0.4, 0.4, "saida") }}>{linha}</div>}
    </div>
  );
};
