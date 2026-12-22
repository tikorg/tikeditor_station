import React from "react";
import { AbsoluteFill, continueRender, delayRender, Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01, F } from "../../take";
import { c, fonts, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { cabe, claro, hex, medir, montar, passa, Quadro, Texto, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { Corre, segue, tonsDaLuz } from "../transforma";

/* O PRODUTO EM DESTAQUE: a foto de verdade do cliente, sem fundo, no meio do quadro o filme inteiro. Atrás dela, uma palavra
   enorme por cena; o chão novo nasce de trás do produto e cobre o quadro. O produto nunca sai de cena: ele cai, pula, gira,
   chega perto, vira estampa, espera a escolha, mostra o preço e dá lugar à marca. O filme é a lista `cenas`. Medidas em px
   de um quadro cujo lado menor tem 1080, com o zero no MEIO. */

export type Gesto = "cai" | "pula" | "gira" | "perto" | "estampa" | "escolhas" | "preco" | "logo";
export type CenaDoProduto = {
  em: number;
  /** a palavra enorme atrás do produto (até ~10 letras, numa linha só) */
  palavra?: string;
  /** uma linha pequena, embaixo */
  linha?: string;
  gesto?: Gesto;
  /** "marca", "noite", "papel" ou "#rrggbb" */
  chao?: string;
  tinta?: string;
  /** só em "escolhas": as etiquetas em volta; a que começa com "+" é a que o cursor liga. `{ texto, produto }`: ele liga, e o
      produto vira essa foto no mesmo aperto */
  etiquetas?: (string | { texto: string; produto?: string })[];
  /** outra foto sem fundo a partir daqui */
  produto?: string;
  som?: string;
};
export type ProdutoEmDestaqueProps = TelaBase & {
  produto?: string;
  cenas?: CenaDoProduto[];
  letra?: FonteDaMarca;
  marca?: string;
  noite?: string;
  papel?: string;
  logo?: string;
};

/** O pote do exemplo, desenhado: só para a tela ter o que mostrar antes de a foto do cliente chegar. */
const POTE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="760" height="900" viewBox="0 0 760 900"><defs><linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#5b2a12"/><stop offset=".22" stop-color="#d98a3d"/><stop offset=".5" stop-color="#b5602a"/><stop offset=".82" stop-color="#7a3a18"/><stop offset="1" stop-color="#4a200d"/></linearGradient><linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="#8d8f96"/><stop offset=".3" stop-color="#fafafa"/><stop offset=".6" stop-color="#b9bbc2"/><stop offset="1" stop-color="#6d6f76"/></linearGradient></defs><path d="M70 250c0-60 40-96 90-104h440c50 8 90 44 90 104v520c0 70-52 120-120 120H190c-68 0-120-50-120-120z" fill="url(#v)"/><rect x="118" y="14" width="524" height="140" rx="26" fill="url(#t)"/><path d="M118 104h524v24H118z" fill="#00000022"/><rect x="70" y="380" width="620" height="310" fill="#fff7e8"/><circle cx="380" cy="535" r="96" fill="#e4572e"/><path d="M330 540l36 38 68-78" fill="none" stroke="#fff7e8" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 262c0-34 18-58 44-66v640c-28-10-44-36-44-70z" fill="#ffffff55"/></svg>')}`;

/** O mesmo pote em outra cor: a escolha que muda o produto, no exemplo. */
const POTE2 = POTE.replace(/%23(d98a3d|b5602a)/g, (_m, c: string) => (c === "d98a3d" ? "%237fb069" : "%23437a45"));

type Etiqueta = { texto: string; liga: boolean; produto?: string };
/** `produto`: a foto em que a cena começa. */
type Pronta = Required<Pick<CenaDoProduto, "em" | "palavra" | "linha" | "gesto">> & { i: number; fim: number; chao: string; tinta: string; produto: string; etiquetas: Etiqueta[] };
const TROCA = 0.42;

const preparar = (cenas: CenaDoProduto[], produto: string, ate: number, cores: { marca: string; noite: string; papel: string }): Pronta[] => {
  const cor = (v: string | undefined, sobra: string) => (v === "marca" || v === "noite" || v === "papel" ? cores[v] : hex(v) ? v : sobra);
  let foto = produto;
  return [...cenas].filter(x => x && Number.isFinite(x.em)).sort((a, b) => a.em - b.em).map((x, i, l) => {
    // o preço é o do produto do filme: a versão escolhida só fica nele quando a cena diz
    if (x.gesto === "preco") foto = produto;
    foto = x.produto ?? foto;
    const chao = cor(x.chao, cores[(["marca", "papel", "noite"] as const)[i % 3]!]);
    const pedida = cor(x.tinta, claro(chao) ? cores.noite : cores.papel);
    const tinta = Math.abs(luminance(pedida) - luminance(chao)) < 0.08 ? (claro(chao) ? cores.noite : cores.papel) : pedida;
    const etiquetas = (x.etiquetas ?? []).slice(0, 6).map((e): Etiqueta => (typeof e === "string" ? { texto: e.replace(/^\s*\+\s*/, ""), liga: /^\s*\+/.test(e) } : { texto: String(e?.texto ?? "").replace(/^\s*\+\s*/, ""), liga: true, produto: e?.produto }));
    const comeca = foto;
    // o que foi escolhido segue nas cenas seguintes, até o preço
    if (x.gesto === "escolhas") foto = etiquetas.reduce((f, e) => e.produto ?? f, foto);
    return { i, em: x.em, fim: l[i + 1]?.em ?? ate, palavra: String(x.palavra ?? ""), linha: String(x.linha ?? ""), gesto: x.gesto ?? (i ? "pula" : "cai"), etiquetas, chao, tinta, produto: comeca };
  });
};

/** Largura ÷ altura de cada foto; segura o quadro até saber. */
const useProporcoes = (enderecos: string[]) => {
  const chave = [...new Set(enderecos)].join("\n");
  const [prontas, setProntas] = React.useState<Record<string, number>>({});
  React.useEffect(() => {
    const lista = chave.split("\n").filter(Boolean);
    const espera = delayRender("produto_em_destaque: a foto do produto");
    let vivo = true;
    void Promise.all(lista.map(url => new Promise<[string, number]>(ok => {
      const im = new Image();
      im.onload = () => ok([url, im.naturalWidth / Math.max(1, im.naturalHeight)]);
      im.onerror = () => ok([url, 1]);
      im.src = url;
    }))).then(l => {
      if (vivo) setProntas(Object.fromEntries(l));
      requestAnimationFrame(() => continueRender(espera));
    });
    return () => {
      vivo = false;
      continueRender(espera);
    };
  }, [chave]);
  return prontas;
};

type Medidas = { W: number; H: number; pilha: string; peso: number };
type Lugar = { x: number; y: number; giro: number; tam: number; largo: number; alto: number; tomba: number; sombra: number };

/** O tamanho do produto numa cena: cabe na caixa, qualquer que seja a forma dele. */
const caixa = (prop: number, l: number, a: number) => (prop > l / a ? { l, a: l / prop } : { l: a * prop, a });
/** A caixa em que a foto do produto cabe, em tamanho 1: largura e altura. */
const caixaDaFoto = (W: number, H: number) => (W > H ? [W * 0.52, H * 0.66] : [W * 1.02, H * 0.46]);

/** Onde o produto está no segundo `u` da cena, e como ele chega vindo da pose de antes. */
const lugarDe = (p: Pronta, u: number, W: number, H: number): Lugar => {
  const d = p.fim - p.em;
  const deitado = W > H;
  const casa = deitado ? (p.linha ? 0.09 : 0.13) * H : (p.linha ? 0.035 : 0.06) * H;
  const vivo = Math.sin(u * 2.1) * 7;
  const base: Lugar = { x: 0, y: casa + vivo, giro: Math.sin(u * 1.3 + p.i) * 1.6, tam: 1 + 0.035 * (u / Math.max(0.5, d)), largo: 1, alto: 1, tomba: Math.sin(u * 1.1) * 9, sombra: 1 };
  const treme = (em: number, forca: number) => (u > em ? forca * Math.exp(-(u - em) * 11) * Math.sin((u - em) * 46) : 0);
  if (p.gesto === "cai") {
    // na abertura ele já está no quadro 0, que é a capa do vídeo
    const cai = passa(u, 0, 0.2, "entrada");
    const amassa = u > 0.2 ? 0.2 * Math.exp(-(u - 0.2) * 9) * Math.cos((u - 0.2) * 24) : 0;
    return { ...base, y: base.y - (1 - cai) * H * (p.i ? 0.95 : 0.36), giro: base.giro - 14 * (1 - cai), largo: 1 + amassa, alto: 1 - amassa, sombra: 0.35 + 0.65 * cai };
  }
  if (p.gesto === "pula") {
    const abaixa = passa(u, 0, 0.1, "saida") * (1 - passa(u, 0.1, 0.08, "saida"));
    const t = clamp01((u - 0.12) / 0.46);
    const voo = 4 * t * (1 - t);
    const bate = u > 0.58 ? 0.13 * Math.exp(-(u - 0.58) * 10) * Math.cos((u - 0.58) * 26) : 0;
    return { ...base, y: base.y - voo * H * (deitado ? 0.16 : 0.12), giro: base.giro + (p.i % 2 ? 1 : -1) * 13 * Math.sin(t * Math.PI * 2) * (1 - t), largo: 1 + 0.12 * abaixa - 0.05 * voo + bate, alto: 1 - 0.14 * abaixa + 0.07 * voo - bate, sombra: 1 - 0.55 * voo };
  }
  if (p.gesto === "gira") {
    const g = passa(u, 0, 0.62, "expo");
    return { ...base, giro: base.giro - 360 * (1 - g), tam: base.tam * (1 - 0.26 * Math.sin(Math.PI * clamp01(u / 0.5))), sombra: 0.5 + 0.5 * g };
  }
  if (p.gesto === "perto") {
    const v = passa(u, 0, 0.5, "expo");
    const anda = clamp01(u / Math.max(0.8, d));
    const tam = 1 + v * (deitado ? 0.65 : 0.9) + 0.1 * anda;
    // chega perto, mas o topo dele para no pé da palavra lá no alto: a conta é a de um produto alto (a caixa
    // toda), e um largo fica ainda mais baixo. Crescendo 2,6× no meio do quadro ele cobria o "QUEIJO" inteiro.
    const meio = -H * (deitado ? 0.2 : 0.3) + (caixaDaFoto(W, H)[1] * tam) / 2;
    return { ...base, x: v * W * (deitado ? 0.16 - 0.1 * anda : 0.1 - 0.12 * anda), y: base.y * (1 - v) + v * meio, giro: base.giro + v * (-8 + 5 * anda), tam, tomba: base.tomba * (1 - v), sombra: 1 - v };
  }
  if (p.gesto === "escolhas") return { ...base, tam: base.tam * (deitado ? 0.86 : 0.8), y: H * (deitado ? 0.04 : 0.07) + vivo, x: 0, giro: base.giro + tremores(p, d).reduce((s, em) => s + treme(em, 7), 0) };
  if (p.gesto === "preco") {
    const v = passa(u, 0, 0.5, "mola");
    return { ...base, x: (deitado ? -0.25 * W : -0.06 * W) * v, y: base.y + v * H * (deitado ? -0.06 : 0.085), giro: base.giro - 7 * v, tam: base.tam * (1 - (deitado ? 0.2 : 0.1) * v) };
  }
  if (p.gesto === "estampa") return { ...base, tam: base.tam * 1.04 };
  return base;
};
/** Os segundos em que o cursor liga cada etiqueta. */
const tremores = (p: Pronta, d: number) => {
  const n = p.etiquetas.filter(e => e.liga).length;
  return Array.from({ length: n }, (_, i) => 0.75 + ((d - 1.1) * i) / Math.max(1, n));
};

/** A foto que está em cena no segundo `u`, a de antes dela e há quanto tempo trocou. */
const fotoEm = (p: Pronta, u: number) => {
  const liga = p.gesto === "escolhas" ? tremores(p, p.fim - p.em) : [];
  let [agora, antes, desde] = [p.produto, p.produto, 9];
  p.etiquetas.filter(e => e.liga).forEach((e, i) => {
    if (!e.produto || e.produto === agora || u < (liga[i] ?? Infinity)) return;
    [antes, agora, desde] = [agora, e.produto, u - liga[i]!];
  });
  return { agora, antes, desde };
};

/** A foto, com a sombra no chão e uma luz que passa por cima dela uma vez a cada cena. */
const Foto: React.FC<{ url: string; prop: number; l: number; a: number; p: Lugar; luz: number; chao: string; opaca?: number }> = ({ url, prop, l, a, p, luz, chao, opaca = 1 }) => {
  const m = caixa(prop, l, a);
  const [w, h] = [m.l * p.tam, m.a * p.tam];
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, perspective: 1600, opacity: opaca }}>
      <div style={{ position: "absolute", left: p.x - w * 0.46, top: p.y + h * 0.42, width: w * 0.92, height: h * 0.17, borderRadius: "50%", background: "rgba(0,0,0,1)", filter: `blur(${(w * 0.035).toFixed(1)}px)`, opacity: (claro(chao) ? 0.3 : 0.5) * Math.max(0, p.sombra), transform: `scale(${(0.72 + 0.28 * p.sombra).toFixed(3)})` }} />
      <div style={{ position: "absolute", left: p.x - w / 2, top: p.y - h / 2, width: w, height: h, transformOrigin: "50% 92%", transform: `rotateY(${p.tomba.toFixed(2)}deg) scale(${p.largo.toFixed(4)}, ${p.alto.toFixed(4)})` }}>
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${p.giro.toFixed(2)}deg)` }}>
          <Img src={url} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
          {luz > 0 && luz < 1 && (
            <div style={{ position: "absolute", inset: 0, mixBlendMode: "soft-light", background: `linear-gradient(105deg, transparent ${(luz * 150 - 40).toFixed(1)}%, rgba(255,255,255,.95) ${(luz * 150 - 22).toFixed(1)}%, transparent ${(luz * 150 - 4).toFixed(1)}%)`, WebkitMaskImage: `url("${url}")`, maskImage: `url("${url}")`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
          )}
        </div>
      </div>
    </div>
  );
};

/** O que fica atrás do produto: o chão, a palavra e, na estampa, as fileiras dele mesmo. */
/** Uma letra que desce da linha de base: a cedilha do Ç, o rabo do Q, uma vírgula (o O passa dela só um fio). */
const desceDaLinha = (ch: string, pilha: string, peso: number) => medir(ch, pilha, peso).desce > 0.05;
/** Quanto a palavra cresce até o fim da cena (devagar, a partir do meio dela). */
const CRESCE = 0.05;

/** Onde a palavra enorme da cena fica e como cada letra entra: o mesmo para o fundo e para o que dela desce à frente. */
const palavraPosta = (p: Pronta, u: number, W: number, H: number, pilha: string, peso: number, prop: number) => {
  const deitado = W > H;
  const d = p.fim - p.em;
  const atraso = p.i ? 0.1 : -0.3;
  const alt = p.gesto === "logo" ? 0 : p.gesto === "preco" ? cabe(W, H, 0.3, 0.42) : p.gesto === "escolhas" ? cabe(W, H, 0.24, 0.5) : cabe(W, H, 0.36, 0.6);
  // uma linha só: a segunda cairia atrás do produto ("2 × 90 g" saiu "2 ×" e o resto sumiu atrás do lanche)
  const texto = p.palavra.replace(/\|/g, " ");
  const larg = W * (p.gesto === "preco" && deitado ? 0.44 : 0.93);
  // a palavra mora no alto, e o produto cobre só o pé dela
  const topo = -H * (deitado ? 0.44 : 0.4);
  let bloco = montar(texto, pilha, peso, larg, H * alt, 2.3, 1);
  const linha = bloco.linhas[0];
  // Com uma letra que desce da linha, o pé da palavra para no topo do produto: o que desce cai à frente dele, preso à
  // letra. No deitado o produto cobria metade das letras do meio, e "PEÇA" saía "PECA" com a cedilha boiando na alface.
  if (p.gesto !== "preco" && linha && bloco.letras.some(l => desceDaLinha(l.ch, pilha, peso))) {
    const assentado = lugarDe(p, Math.min(0.9, d), W, H);
    const [L, A] = caixaDaFoto(W, H);
    const limite = assentado.y - (caixa(prop, L, A).a * assentado.tam) / 2;
    const r = linha.alto / bloco.alt;
    const pe = (a: number) => topo + a / 2 + (1 + CRESCE) * (a * r - a / 2);
    if (pe(bloco.alt) > limite) bloco = montar(texto, pilha, peso, larg, Math.max(H * 0.14, (limite - topo) / (0.5 + (1 + CRESCE) * (r - 0.5))), 2.3, 1);
  }
  const x = p.gesto === "preco" && deitado ? W * 0.24 : 0;
  const y = p.gesto === "preco" ? (deitado ? -H * 0.06 : -H * 0.27) : topo + bloco.alt / 2;
  const escala = 1 + CRESCE * (u / Math.max(0.6, d));
  const grupo = `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${escala.toFixed(4)})`;
  /** De 0 (a letra ainda vem de baixo) a 1 (pousou). */
  const veio = (i: number) => passa(u, atraso + (i - bloco.linhas[bloco.letras[i]!.linha]!.de) * 0.028, 0.44, "expo");
  const cada = (i: number) => {
    const v = veio(i);
    return { t: `translate(0 ${((1 - v) * bloco.linhas[bloco.letras[i]!.linha]!.alto * 1.25).toFixed(1)})`, o: clamp01(v * 4) };
  };
  return { bloco, grupo, y, escala, cada, veio, vale: Boolean(p.palavra) && p.gesto !== "estampa" && p.gesto !== "logo" };
};

/** O pé das letras que descem da linha (a cedilha do Ç…), de novo, à frente do produto, recortado logo acima da linha
    de base para sair preso à letra. Só depois que a letra pousa: entrando de baixo, a cedilha subia sozinha pela cara do
    produto enquanto a letra vinha escondida atrás dele. Some também enquanto o produto (`topo`: onde está o topo dele
    agora, com o zero no meio do quadro) cobre mais de um quarto da letra, como no alto de um pulo: aí a cedilha ficava
    sozinha em cima do pão. */
const PeDaPalavra: React.FC<Medidas & { p: Pronta; u: number; prop: number; topo: number }> = ({ p, u, prop, topo, W, H, pilha, peso }) => {
  const id = React.useId().replace(/:/g, "");
  const { bloco, grupo, y, escala, veio, vale } = palavraPosta(p, u, W, H, pilha, peso, prop);
  const descem = vale ? bloco.letras.flatMap((l, i) => (desceDaLinha(l.ch, pilha, peso) ? [i] : [])) : [];
  if (!descem.length) return null;
  return (
    <Quadro W={W} H={H}>
      <g transform={grupo} style={{ fontFamily: pilha, fontWeight: peso }}>
        {descem.map(i => {
          const l = bloco.letras[i]!;
          const alto = bloco.linhas[l.linha]!.alto * escala;
          const coberto = (y + l.y * escala - topo) / alto;
          const o = clamp01((veio(i) - 0.97) / 0.03) * clamp01((0.3 - coberto) / 0.1);
          if (o <= 0) return null;
          return (
            <g key={i} transform={`translate(${l.x.toFixed(2)} ${l.y.toFixed(2)}) scale(1 ${bloco.ky.toFixed(4)})`} opacity={o}>
              <clipPath id={`${id}-${i}`} clipPathUnits="userSpaceOnUse"><rect x={-l.corpo} y={-0.06 * l.corpo} width={l.corpo * 3} height={l.corpo} /></clipPath>
              <g clipPath={`url(#${id}-${i})`}>
                <text x={0} y={0} fontSize={l.corpo} fill={p.tinta}>{l.ch}</text>
              </g>
            </g>
          );
        })}
      </g>
    </Quadro>
  );
};

const Fundo: React.FC<Medidas & { p: Pronta; u: number; url: string; prop: number }> = ({ p, u, url, prop, W, H, pilha, peso }) => {
  const deitado = W > H;
  const [meio, base, beira] = tonsDaLuz(p.chao, 1);
  const { bloco, grupo, cada, vale } = palavraPosta(p, u, W, H, pilha, peso, prop);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle ${(Math.hypot(W, H) * 0.5).toFixed(0)}px at 50% 54%, ${meio} 0%, ${base} 60%, ${beira} 100%)` }}>
      {p.gesto === "estampa" && Array.from({ length: deitado ? 4 : 7 }, (_, f) => {
        const alto = H / (deitado ? 3 : 6);
        const m = caixa(prop, alto * 1.25, alto * 0.78);
        const passo = m.l * 1.34;
        const anda = ((u * 190 * (f % 2 ? 1 : -1)) % passo) + (f % 2 ? passo / 2 : 0);
        const n = Math.ceil(W / passo) + 4;
        const v = passa(u, 0.03 * f, 0.45, "expo");
        return Array.from({ length: n }, (_, j) => (
          <Img key={`${f}-${j}`} src={url} style={{ position: "absolute", left: (j - 2) * passo + anda, top: (f - 0.5) * alto + (alto - m.a) / 2, width: m.l, height: m.a, opacity: 0.94, transform: `scale(${v.toFixed(3)}) rotate(${(f % 2 ? 9 : -9).toFixed(1)}deg)` }} />
        ));
      })}
      {vale && (
        <Quadro W={W} H={H}>
          <g transform={grupo}>
            <Texto bloco={bloco} pilha={pilha} peso={peso} tinta={p.tinta} forte={p.tinta} cada={cada} />
          </g>
        </Quadro>
      )}
    </AbsoluteFill>
  );
};

/** Um cursor de seta, desenhado. */
const Seta: React.FC<{ x: number; y: number; aperta: number }> = ({ x, y, aperta }) => (
  <svg viewBox="0 0 24 24" style={{ position: "absolute", left: x - 8, top: y - 6, width: 84, height: 84, transform: `scale(${1 - 0.16 * aperta})`, transformOrigin: "20% 15%", filter: "drop-shadow(0 6px 9px rgba(0,0,0,.35))" }}>
    <path d="M4 2.6 19.6 11l-6.7 1.9-3.5 6.4z" fill="#101014" stroke="#ffffff" strokeWidth={1.7} strokeLinejoin="round" />
  </svg>
);

/** As etiquetas em volta do produto; o cursor passa pelas que começam com "+" e as liga. */
const Escolhas: React.FC<{ p: Pronta; u: number; W: number; H: number; marca: string }> = ({ p, u, W, H, marca }) => {
  const deitado = W > H;
  const d = p.fim - p.em;
  const casas = deitado ? [[-0.34, -0.06], [0.34, -0.12], [-0.31, 0.24], [0.32, 0.2], [-0.36, 0.42], [0.36, 0.44]] : [[-0.25, -0.125], [0.27, -0.085], [-0.25, 0.225], [0.24, 0.275], [-0.22, 0.335], [0.24, 0.385]];
  const liga = tremores(p, d);
  let k = -1;
  const alvo: [number, number][] = [];
  const itens = p.etiquetas.map((e, i) => {
    const troca = e.liga;
    if (troca) k++;
    const [x, y] = [casas[i]![0]! * W, casas[i]![1]! * H];
    if (troca) alvo.push([x, y]);
    return { texto: e.texto, troca, em: troca ? liga[k]! : 0, x, y, i };
  });
  const cursor = (eixo: 0 | 1) => segue(u, eixo ? H * 0.62 : W * 0.3, alvo.map((a, i) => [liga[i]! - 0.34, 0.32, a[eixo]! + (eixo ? 26 : 60), "expo"] as [number, number, number, "expo"]));
  const aperta = liga.reduce((s, em) => s + (u > em - 0.05 ? Math.exp(-Math.abs(u - em) * 16) : 0), 0);
  const escura = claro(p.chao);
  // a etiqueta ligada é da cor da marca; num chão dessa mesma cor ela sumia: aí ela sai na cor da letra da cena
  const acesa = Math.abs(luminance(marca) - luminance(p.chao)) < 0.08 ? p.tinta : marca;
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, fontFamily: fonts.text }}>
      {itens.map(t => {
        const v = passa(u, 0.12 + 0.07 * t.i, 0.5, "mola");
        const on = t.troca ? passa(u, t.em, 0.18, "saida") : 0;
        const pulo = t.troca && u > t.em ? 0.12 * Math.exp(-(u - t.em) * 9) * Math.cos((u - t.em) * 26) : 0;
        return (
          <div key={t.i} style={{ position: "absolute", left: t.x, top: t.y + Math.sin(u * 1.7 + t.i * 1.9) * 6, transform: `translate(-50%, -50%) scale(${(v * (1 + pulo)).toFixed(4)})`, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 18, padding: "20px 34px", borderRadius: 999, fontSize: 43, fontWeight: 700, letterSpacing: "-0.01em", color: on > 0.5 ? (claro(acesa) ? "#101014" : "#ffffff") : escura ? "#101014" : "#ffffff", background: on > 0 ? mix(escura ? "#ffffff" : "#1c1c22", acesa, on) : escura ? "#ffffff" : "#1c1c22", boxShadow: `0 0 0 ${(6 * on).toFixed(1)}px ${p.chao}, 0 18px 40px rgba(0,0,0,.22)` }}>
            {t.troca && (
              <span style={{ width: 40, height: 40, borderRadius: 999, border: `4px solid ${on > 0.5 ? "currentColor" : "rgba(128,128,140,.65)"}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 24 24" width={26} height={26}><path d="M4.5 12.6 9.8 18 19.5 6.6" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - on} /></svg>
              </span>
            )}
            {t.texto}
          </div>
        );
      })}
      {alvo.length > 0 && u > liga[0]! - 0.6 && <Seta x={cursor(0)} y={cursor(1)} aperta={Math.min(1, aperta)} />}
    </div>
  );
};

/** A linha pequena, embaixo, palavra por palavra. */
const Linha: React.FC<{ p: Pronta; u: number; W: number; H: number; emCima: boolean }> = ({ p, u, W, H, emCima }) => {
  const deitado = W > H;
  const palavras = p.linha.split(/\s+/).filter(Boolean);
  const naFrente = p.gesto === "perto" || p.gesto === "estampa" || emCima;
  return (
    <div style={{ position: "absolute", left: W * 0.07, right: W * 0.07, bottom: H * (deitado ? 0.055 : 0.15), display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 0.26em", fontFamily: fonts.text, fontWeight: 700, fontSize: deitado ? 50 : 58, lineHeight: 1.22, letterSpacing: "-0.015em", textAlign: "center", color: p.tinta, ...(naFrente ? { color: p.chao, background: p.tinta, borderRadius: 999, padding: "20px 46px", boxShadow: "0 18px 44px rgba(0,0,0,.25)", transform: `scale(${passa(u, 0.22, 0.42, "mola").toFixed(4)})` } : {}) }}>
        {palavras.map((w, i) => {
          const v = passa(u, 0.3 + i * 0.05, 0.36, "expo");
          return <span key={i} style={{ display: "inline-block", opacity: clamp01(v * 1.5), transform: `translateY(${((1 - v) * 34).toFixed(1)}px)` }}>{w}</span>;
        })}
      </div>
    </div>
  );
};

const Cena: React.FC<Medidas & { prontas: Pronta[]; proporcoes: Record<string, number>; endereco: (foto: string) => string; marca: string; logo?: string }> = ({ prontas, proporcoes, endereco, W, H, pilha, peso, marca, logo }) => {
  const t = useCurrentFrame() / FPS;
  const n = Math.max(0, prontas.filter(p => t >= p.em - 1e-4).length - 1);
  const p = prontas[n]!;
  const antes = prontas[n - 1];
  const u = t - p.em;
  const foto = fotoEm(p, u);
  const url = endereco(foto.agora);
  const prop = proporcoes[url] ?? 1;
  const urlDeAntes = antes ? endereco(fotoEm(antes, u + p.em - antes.em).agora) : "";
  const deitado = W > H;
  const [L, A] = caixaDaFoto(W, H);
  // a pose de antes escorre para a nova: o produto nunca pula de um lugar para o outro
  const novo = lugarDe(p, u, W, H);
  const solto = p.gesto === "cai" ? 1 : passa(u, 0, 0.4, "expo");
  const velho = antes ? lugarDe(antes, p.em - antes.em, W, H) : novo;
  const entre = (k: "x" | "y" | "tam" | "tomba" | "sombra") => velho[k] + (novo[k] - velho[k]) * solto;
  const lugar: Lugar = { ...novo, x: entre("x"), y: entre("y"), tam: entre("tam"), tomba: entre("tomba"), sombra: entre("sombra") };
  // um produto alto desce até a linha de baixo: aí ela ganha fundo, para se ler por cima dele
  const parado = lugarDe(p, p.fim - p.em, W, H);
  const emCima = H / 2 + parado.y + (caixa(prop, L, A).a * parado.tam) / 2 > H * (deitado ? 0.945 : 0.85) - 90 && Math.abs(parado.x) < W * 0.2;
  const some = p.gesto === "logo" ? passa(u, 0, 0.3, "entrada") : 0;
  const cobre = antes ? passa(u, 0, TROCA, "saida") : 1;
  const raio = cobre * Math.hypot(W, H) * 0.62;
  const [cx, cy] = [W / 2 + lugar.x, H / 2 + lugar.y];
  const topo = lugar.y - (caixa(prop, L, A).a * lugar.tam) / 2;
  const fora = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, transparent ${raio.toFixed(1)}px, #000 ${raio.toFixed(1)}px)`;
  const surge = passa(u, 0.16, 0.5, "mola");
  return (
    <>
      {antes && cobre < 1 && <Fundo p={antes} u={t - antes.em} url={urlDeAntes} prop={proporcoes[urlDeAntes] ?? 1} W={W} H={H} pilha={pilha} peso={peso} />}
      <AbsoluteFill style={cobre < 1 ? { clipPath: `circle(${raio.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` } : undefined}>
        <Fundo p={p} u={u} url={url} prop={prop} W={W} H={H} pilha={pilha} peso={peso} />
      </AbsoluteFill>
      {foto.desde < 0.1 && <Foto url={endereco(foto.antes)} prop={proporcoes[endereco(foto.antes)] ?? 1} l={L} a={A} p={lugar} luz={0} chao={p.chao} />}
      {some < 1 && <Foto url={url} prop={prop} l={L} a={A} opaca={clamp01(foto.desde / 0.08)} p={{ ...lugar, tam: lugar.tam * (1 - some) * (0.84 + 0.16 * passa(foto.desde, 0, 0.42, "mola")), giro: lugar.giro + 200 * some }} luz={p.gesto === "logo" ? 0 : (u - 0.55) / 0.7} chao={p.chao} />}
      {antes && cobre < 1 && (
        // o pé da palavra que sai fica fora do círculo, como o resto dela: sem ele "PEÇA" virava "PECA" na troca
        <AbsoluteFill style={{ WebkitMaskImage: fora, maskImage: fora }}>
          <PeDaPalavra p={antes} u={t - antes.em} prop={proporcoes[urlDeAntes] ?? 1} topo={topo} W={W} H={H} pilha={pilha} peso={peso} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={cobre < 1 ? { clipPath: `circle(${raio.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` } : undefined}>
        <PeDaPalavra p={p} u={u} prop={prop} topo={topo} W={W} H={H} pilha={pilha} peso={peso} />
      </AbsoluteFill>
      {p.gesto === "escolhas" && <Escolhas p={p} u={u} W={W} H={H} marca={marca} />}
      {p.linha && p.gesto !== "logo" && <Linha p={p} u={u} W={W} H={H} emCima={emCima} />}
      {p.gesto === "logo" && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ transform: `scale(${(surge * (1 + 0.03 * (u / Math.max(0.6, p.fim - p.em)))).toFixed(4)})`, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
            {logo && !p.palavra ? <Img src={logo} style={{ maxWidth: Math.min(W * 0.66, 900), maxHeight: H * 0.28, objectFit: "contain" }} /> : (
              <div style={{ fontFamily: pilha, fontWeight: peso, fontSize: Math.min((W * 0.84) / Math.max(3, ...(p.palavra || MARCA.nome).split("|").map(x => x.length * 0.68)), deitado ? 330 : 300), lineHeight: 0.95, letterSpacing: "-0.02em", color: p.tinta, textAlign: "center", whiteSpace: "pre-line" }}>{(p.palavra || MARCA.nome).replace(/\|/g, "\n")}</div>
            )}
            {p.linha && <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 50, color: p.tinta, opacity: passa(u, 0.45, 0.4, "saida") }}>{p.linha}</div>}
          </div>
        </AbsoluteFill>
      )}
    </>
  );
};

export const ProdutoEmDestaque: React.FC<ProdutoEmDestaqueProps> = ({ em, ate, produto = "", cenas = [], letra = "Archivo Black", marca, noite = "#141216", papel = "#fbf3e4", logo }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const quadro = useCurrentFrame();
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const cor = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const prontas = React.useMemo(() => preparar(cenas, produto, ate, { marca: cor, noite, papel }), [cenas, produto, ate, cor, noite, papel]);
  const endereco = (foto: string) => (foto === "exemplo" ? POTE : foto === "exemplo2" ? POTE2 : foto ? arquivo(foto) : "");
  const proporcoes = useProporcoes(prontas.flatMap(p => [p.produto, ...p.etiquetas.map(e => e.produto ?? "")]).map(endereco));
  const pilha = `"${fonteDaMarca(letra) ?? fonteDaMarca("Archivo Black")}"`;
  const peso = letra === "Anton" || letra === "Bebas Neue" || letra === "Archivo Black" || letra === "Space Mono" ? 400 : 900;
  useLetra(pilha);
  // sem a proporção da foto o produto ainda não está no lugar dele: a medida do quadro espera
  const medindo = prontas.some(p => [p.produto, ...p.etiquetas.map(e => e.produto ?? "")].some(f => f && !proporcoes[endereco(f)]));
  if (!prontas.length) return null;
  if (!prontas.some(p => p.produto)) throw new Error('produto_em_destaque: falta a foto do produto sem fundo (`produto`). Tire o fundo com `recortar <foto> --saida <recorte.png> --objeto`');
  if (produto !== "exemplo" && prontas.some(p => [p.produto, ...p.etiquetas.map(e => e.produto)].some(f => f?.startsWith("exemplo")))) throw new Error("produto_em_destaque: uma cena ou etiqueta ficou com a foto do exemplo; ponha a do pedido ou tire o `produto` dela");
  const t = quadro / FPS;
  const corre = prontas.some(p => t >= p.em && t < p.em + 0.7) && t > prontas[0]!.em - 1e-3;
  return (
    <TelaCheia em={em} ate={ate} style={{ background: prontas[0]!.chao }}>
      <div data-medindo={medindo ? "" : undefined} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden" }}>
        <Corre px={corre ? 9 : 0}>
          <Cena prontas={prontas} proporcoes={proporcoes} endereco={endereco} W={W} H={H} pilha={pilha} peso={peso} marca={cor} logo={logo ? arquivo(logo) : logoDaMarca() ?? undefined} />
        </Corre>
      </div>
    </TelaCheia>
  );
};
