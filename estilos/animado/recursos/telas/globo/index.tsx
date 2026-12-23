import React from "react";
import { useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { c, fonts, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Assinatura, caber, claro, hex, larguraDe, Linhas, passa, useLetra } from "../letreiro";
import mundo from "../pais/mundo.json";
import { TelaCheia } from "../pecas_do_cartao";
import BANDEIRAS from "./bandeiras.json";
import { arcoDe, arruma, aVista, caixaDa, cameraEm, enquadra, grausEntre, lugarDe, malhaDe, olhar, somaEm, viagensDe, type Lugar, type Mundo, type Parada, type Vetor } from "./conta";

/* O GLOBO: a cidade do cliente no mundo. O globo gira até ela, as linhas saem (ou chegam), o país de cada lugar se acende, a
   etiqueta entra com a bandeira e o número soma. Medidas em px de um quadro cujo lado menor tem 1080. */

export type GloboProps = TelaBase & {
  titulo?: string;
  origem?: Lugar;
  destinos?: Lugar[];
  sentido?: "sai" | "chega";
  saiEm?: number;
  chegaEm?: number;
  conta?: { rotulo?: string; prefixo?: string; sufixo?: string };
  fecho?: { em: number; texto: string };
  fonte?: string;
  fundo?: string;
  assinaEm?: number;
  letra?: FonteDaMarca;
  marca?: string;
  lingua?: string;
  logo?: string;
};

const MUNDO = mundo as unknown as Mundo;
const { bandeiras, paises } = BANDEIRAS as unknown as { bandeiras: Record<string, string>; paises: Record<string, string> };
const G = Math.PI / 180;
/** A etiqueta: a altura, a bandeira e o corpo da letra. */
const [ALTO, DISCO, CORPO] = [64, 46, 32];
/** Quantos tons o ponto de terra tem, da beira do globo ao meio, e quantos passos ele leva para se acender. */
const [TONS, ACESO] = [6, 5];

type Chao = { chao: string; esfera: [string, string]; terra: string; tinta: string };
const chaoDe = (fundo: string): Chao => {
  if (fundo === "papel") return { chao: "#f6f3ec", esfera: ["#fffefb", "#e9e4d8"], terra: "#8d8778", tinta: "#16151a" };
  if (fundo === "branco") return { chao: "#ffffff", esfera: ["#ffffff", "#eceff3"], terra: "#8b94a3", tinta: "#101318" };
  return { chao: "#060914", esfera: ["#1b2a52", "#0a1128"], terra: "#d3dcf2", tinta: "#f7f6f3" };
};

export const Globo: React.FC<GloboProps> = ({ em, ate, titulo = "", origem, destinos = [], sentido = "sai", saiEm = 3, chegaEm = 10, conta, fecho, fonte, fundo = "noite", assinaEm, letra, marca, lingua = "pt-BR", logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;
  const papel = React.useRef<HTMLCanvasElement>(null);

  const daLetra = letra && fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const cores = chaoDe(fundo);
  const { chao, tinta } = cores;
  const noite = !claro(chao);
  // a cor da marca que se lê neste chão: a escura clareia de noite, a clara escurece de dia
  const viva = noite ? mix(acento, "#ffffff", luminance(acento) < 0.12 ? 0.42 : 0.1) : claro(acento) ? mix(acento, "#000000", 0.35) : acento;
  // a linha passa por cima do país aceso: ela tem outra cor, e um contorno do chão
  const fio = noite ? mix(viva, "#ffffff", 0.62) : tinta;

  /* ---- os lugares ---- */
  const escrito = (v: number) => v.toLocaleString(lingua, { maximumFractionDigits: 1 });
  const chave = JSON.stringify([origem, destinos, sentido, saiEm, chegaEm, fecho, titulo, conta, assinaEm, ate, W, H, pilha, pronta, lingua]);
  const cena = React.useMemo(() => {
    const casa = origem && lugarDe(origem, MUNDO, paises);
    if (!origem || !casa) return null;
    const vao = destinos.flatMap(d => { const l = lugarDe(d, MUNDO, paises); return l ? [{ ...d, ...l }] : []; });
    const todos = [{ ...origem, ...casa, valor: undefined }, ...vao];
    const viagens = viagensDe(vao.length, saiEm, chegaEm);
    // tudo no mesmo país: a bandeira repetida não diz nada, e a câmera pode chegar mais perto
    const comBandeira = new Set(todos.map(l => l.iso)).size > 1;

    // onde os lugares podem aparecer: ao lado do texto, deitado; embaixo dele, em pé
    const [x0, x1, y0] = [margem.left, W - margem.right, margem.top];
    const col = deitado ? 620 : x1 - x0;
    const area = deitado ? { x: x0 + col + 30, y: y0, w: x1 - x0 - col - 30, h: H - y0 - 90 } : { x: x0, y: y0 + 300, w: x1 - x0, h: H - margem.bottom - y0 - 330 };
    const [cx, cy] = [area.x + area.w / 2, area.y + area.h / 2];
    const cheio = deitado ? 480 : 590;
    const [mw, mh] = [area.w / 2 - (deitado ? 130 : 115), area.h / 2 - 90];
    const vs = todos.map(l => l.v);
    const quadro = (us: Vetor[]) => enquadra(us, mw, mh, cheio, cheio * (comBandeira ? 2.6 : 7));
    const inteiro = vao.length ? quadro(vs) : { ...quadro([casa.v]), raio: cheio * 1.6 };
    const primeiro = vao.length ? quadro(vs.slice(0, 2)) : inteiro;
    const [lonCasa, latCasa] = [Math.atan2(casa.v[0], casa.v[2]) / G, Math.asin(casa.v[1]) / G];
    const fim = fecho?.em ?? chegaEm + 1;
    const longe = { ...inteiro, raio: Math.max(cheio, inteiro.raio * 0.84) };
    const anda = (4 * cheio) / longe.raio;
    // quando não cabe tudo de um lado do mundo, o globo fica do mesmo tamanho e só gira: em cada pouso, de frente para a viagem
    const volta = (i: number): Parada => { const [de, para] = [casa.v, vs[i]!]; const f = grausEntre(de, para) > 110 ? 0.68 : 0.5; const q = quadro([para, ...(f > 0.5 ? [arcoDe(de, para, 2)[1]!] : [de])]); return { lon: q.lon, lat: q.lat, raio: cheio, s: viagens[i - 1]!.pousa - (sentido === "chega" ? 0.6 : 0.15) }; };
    const paradas: Parada[] = [
      { s: 0, lon: lonCasa - 80, lat: 10, raio: cheio },
      { s: Math.max(0.1, saiEm - 0.9), lon: lonCasa - 10, lat: latCasa * 0.6, raio: cheio * 1.06 },
      inteiro.cabe ? { ...primeiro, s: saiEm + 0.15 } : volta(1),
      // cada viagem abre o quadro
      ...viagens.slice(1).map((v, i) => (inteiro.cabe ? { ...quadro(vs.slice(0, i + 3)), s: v.sai + 0.1 } : volta(i + 2))),
      ...(inteiro.cabe ? [
        { ...inteiro, s: Math.max(chegaEm, saiEm + 0.5) + 0.2 },
        { ...inteiro, s: Math.max(chegaEm + 0.3, fim - 0.2) },
        { ...longe, lon: longe.lon + anda * 0.3, s: Math.max(chegaEm + 0.4, fim) + 0.8 },
        { ...longe, lon: longe.lon + anda, s: Math.max(ate, fim + 1) },
      ] : [
        // o mundo todo: ele volta para casa e continua girando devagar
        { lon: lonCasa + 28, lat: 12, raio: cheio * 0.96, s: fim + 0.9 },
        { lon: lonCasa + 52, lat: 12, raio: cheio * 0.96, s: Math.max(ate, fim + 2) },
      ]),
    ];
    const desce = (s: number) => (deitado ? 0 : 330 * (titulo ? 1 - passa(s, saiEm - 1.1, 1.2, "meio") : 0) + (fecho ? 60 * passa(s, fecho.em, 1, "meio") : 0));
    const olha = (s: number) => {
      const cam = cameraEm(s, paradas, inteiro.cabe ? 1.5 : 1.1);
      const ve = olhar(cam);
      return { cam, ve, y: cy + desce(s), em: (v: Vetor) => { const [x, y, z] = ve(...v); return { x: cx + x * cam.raio, y: cy + desce(s) - y * cam.raio, z, fora: !aVista([x, y, z]) }; } };
    };
    // a etiqueta entra quando a linha pousa (ou, se elas chegam, quando sai de lá)
    const entra = [saiEm - 0.55, ...viagens.map(v => (sentido === "chega" ? v.sai - 0.1 : v.pousa - 0.08))];
    const textos = todos.map(l => (l.valor === undefined ? "" : `${conta?.prefixo ?? ""}${escrito(l.valor)}${conta?.sufixo ?? ""}`));
    const larguras = todos.map((l, i) => (comBandeira && l.iso && bandeiras[l.iso] ? DISCO + 21 : 24) + larguraDe(l.nome, CORPO, pilha, 700) * 1.02 + (textos[i] ? 12 + larguraDe(textos[i]!, CORPO, pilha, 800) * 1.02 : 0) + 24);
    const acaba = assinaEm ?? ate;
    const quantos = Math.max(2, Math.ceil((acaba - saiEm) / 0.4));
    const momentos = Array.from({ length: quantos }, (_, i) => saiEm + ((acaba - saiEm) * i) / (quantos - 1)).map(s => {
      const o = olha(s);
      const texto = deitado ? { x: 0, y: 0, w: x0 + col, h: H } : { x: 0, y: 0, w: W, h: y0 + (fecho && s > fecho.em ? 285 : 240) };
      return { pontos: vs.map((v, i) => { const p = o.em(v); return s < entra[i]! || p.z < 0.3 || p.y < area.y - 60 || p.x < area.x - 40 || p.x > W - 20 || p.y > area.y + area.h + 90 ? null : p; }), fora: [texto] };
    });
    const lados = arruma(larguras, ALTO, momentos, { x: 24, y: 24, w: W - 24 - (deitado ? 24 : 40), h: H - (deitado ? 48 : margem.bottom - 40) });
    const maior = Math.max(...paradas.map(p => p.raio));
    // de perto, mais pontos: o mapa tem de parecer mapa em qualquer altura
    const pertoDe = cheio * 3.2;
    // chegando muito perto (as cidades de um estado), o mapa troca de pontos no caminho, um por cima do outro
    const niveis = maior > pertoDe ? [0.8, [0.6, 0.45, 0.35, 0.28].find(p => inteiro.raio * p * G <= 21) ?? 0.28] : [[1.4, 1.1, 0.8, 0.6, 0.45].find(p => maior * p * G <= 30) ?? 0.45];
    const acesos = new Map<string, { s: number; v: Vetor }>();
    todos.forEach((l, i) => { const s = i ? (sentido === "chega" ? viagens[i - 1]!.sai : viagens[i - 1]!.pousa) : saiEm - 0.6; if (l.iso && !(acesos.get(l.iso)?.s! <= s)) acesos.set(l.iso, { s, v: l.v }); });
    const arcos = vao.map(d => (sentido === "chega" ? arcoDe(d.v, casa.v) : arcoDe(casa.v, d.v)));
    return { todos, viagens, area, col, x0, x1, y0, cx, olha, entra, textos, larguras, lados, niveis, pertoDe, acesos, arcos, vs, comBandeira };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const vista = cena?.olha(t);

  /* ---- os pontos de terra: só dependem do segundo, e são refeitos inteiros a cada quadro ---- */
  React.useLayoutEffect(() => {
    const tela = papel.current;
    const g = tela?.getContext("2d");
    if (!tela || !g || !cena || !vista) return;
    const px = k * (window.devicePixelRatio || 1);
    [tela.width, tela.height] = [Math.round(W * px), Math.round(H * px)];
    g.setTransform(px, 0, 0, px, 0, 0);
    const { raio } = vista.cam;
    const chegou = cena.niveis.length > 1 ? passa(t, saiEm - 1, 0.7, "meio") : 0;
    cena.niveis.forEach((passo, nivel) => {
    const forca = nivel ? chegou : 1 - chegou;
    if (forca <= 0.01) return;
    const m = malhaDe(MUNDO, passo);
    const ponto = raio * passo * G * 0.33;
    const acende = m.codigos.map(iso => cena.acesos.get(iso));
    const baldes = Array.from({ length: TONS * (ACESO + 1) }, () => new Path2D());
    for (let i = 0; i < m.n; i++) {
      const [a, b, d] = [m.xyz[i * 3]!, m.xyz[i * 3 + 1]!, m.xyz[i * 3 + 2]!];
      const [x, y, z] = vista.ve(a, b, d);
      if (z < 0.03) continue;
      const [X, Y] = [cena.cx + x * raio, vista.y - y * raio];
      if (X < -9 || Y < -9 || X > W + 9 || Y > H + 9) continue;
      const luz = acende[m.pais[i]!];
      // o país se acende a partir do lugar, como uma onda
      const f = luz && t > luz.s ? clamp01((t - luz.s - grausEntre([a, b, d], luz.v) * 0.018) / 0.35) : 0;
      const r = ponto * (0.5 + 0.5 * Math.sqrt(z)) * (1 + 0.28 * f);
      const p = baldes[Math.min(TONS - 1, Math.floor(z * TONS)) * (ACESO + 1) + Math.round(f * ACESO)]!;
      p.moveTo(X + r, Y);
      p.arc(X, Y, r, 0, 7);
    }
    baldes.forEach((p, i) => {
      const [z, f] = [(Math.floor(i / (ACESO + 1)) + 1) / TONS, (i % (ACESO + 1)) / ACESO];
      // num país só, ele é o chão inteiro: aceso mais claro, para as linhas e as cidades aparecerem
      g.globalAlpha = forca * ((0.26 + 0.6 * z) * (1 - f) + (0.58 + 0.42 * z) * f * (cena.comBandeira ? 1 : 1 - 0.55 * clamp01(raio / cena.pertoDe - 0.4)));
      g.fillStyle = f ? mix(cores.terra, viva, f) : cores.terra;
      g.fill(p);
    });
    });
  });

  if (!cena || !vista) return null;
  const { todos, viagens, x0, x1, y0, col, cx, area } = cena;
  const { raio } = vista.cam;
  const cy = vista.y;

  /* ---- o texto ---- */
  const sai = (em_: number, d = 0.35) => 1 - passa(t, em_, d, "entrada");
  const fechou = fecho ? passa(t, fecho.em, 0.5, "saida") : 0;
  const some = saiEm - 0.75;
  const grande = titulo && t < some + 0.4 ? caber(titulo, pilha, col, deitado ? 6 : 4, deitado ? 86 : 92, 44) : null;
  const oFecho = fecho && fechou > 0 ? caber(fecho.texto, pilha, col, deitado ? 6 : 4, deitado ? 78 : 76, 40) : null;
  const corrida = passa(t, saiEm - 0.35, 0.45, "saida") * (fecho ? sai(fecho.em - 0.2, 0.25) : 1);
  const pequeno = titulo ? caber(titulo.replace(/\*/g, ""), pilha, col, 2, 38, 28, 600) : null;
  const pousos = viagens.map(v => v.pousa);
  const soma = somaEm(t, todos.slice(1).map(l => l.valor), pousos);
  const total = somaEm(1e9, todos.slice(1).map(l => l.valor), pousos);
  const inteiros = todos.every(l => l.valor === undefined || Number.isInteger(l.valor));
  const numero = escrito(inteiros ? Math.round(soma) : soma);
  const afixos = `${conta?.prefixo ?? ""}${conta?.sufixo ?? ""}`;
  const corpoN = Math.min(deitado ? 210 : 168, (col * (deitado ? 1 : 0.62)) / Math.max(1, larguraDe(escrito(total).replace(/\d/g, "0"), 1, pilha) + larguraDe(afixos, 0.5, pilha)));
  const bate = Math.max(0, ...pousos.map(s => (t >= s && t < s + 0.4 ? 1 - (t - s) / 0.4 : 0)));
  const larguraN = larguraDe(escrito(total).replace(/\d/g, "0"), corpoN, pilha) + larguraDe(afixos, corpoN * 0.5, pilha);
  const rotulo = conta?.rotulo && caber(conta.rotulo, pilha, deitado ? col : col - 28 - larguraN, 2, deitado ? 52 : 46, 28, 700);
  const pe = fonte ? caber(/^(fonte|conta):/i.test(fonte) ? fonte : `Fonte: ${fonte}`, pilha, col, deitado ? 3 : 2, 26, 22, 500) : null;

  const assina = assinaEm === undefined ? 0 : passa(t, assinaEm, 0.8, "expo");
  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);
  const chaoFim = logo_ ? "#ffffff" : acento;
  const id = `g${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const linha = (i: number) => {
    const { sai: s, pousa } = viagens[i]!;
    if (t <= s) return null;
    const pts = cena.arcos[i]!.map(v => vista.ve(...v));
    const n = pts.length - 1;
    const f = passa(t, s, pousa - s, "meio") * n;
    const no = (q: number): Vetor => { const a = Math.min(n - 1, Math.floor(q)); const u = q - a; return [0, 1, 2].map(j => pts[a]![j]! + (pts[a + 1]![j]! - pts[a]![j]!) * u) as Vetor; };
    const xy = (v: Vetor) => `${(cx + v[0] * raio).toFixed(1)} ${(cy - v[1] * raio).toFixed(1)}`;
    const traco = (de: number, para: number) => {
      let [d, dentro] = ["", false];
      const qs = [de, ...Array.from({ length: n + 1 }, (_, q) => q).filter(q => q > de && q < para), para];
      for (const q of qs) { const v = no(q); const ve = aVista(v); if (ve) d += `${dentro ? "L" : "M"}${xy(v)}`; dentro = ve; }
      return d;
    };
    const todo = traco(0, f);
    // depois do pouso, uma luz continua viajando na linha
    const volta = t > pousa + 0.5 ? (((t - pousa - 0.5 + i * 0.37) % 2.4) / 1.5) * (n + 12) : -1;
    const cabeca = no(f);
    return (
      <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={todo} stroke={viva} strokeWidth={18} opacity={noite ? 0.32 : 0.16} />
        <path d={todo} stroke={chao} strokeWidth={10} opacity={0.75} />
        <path d={todo} stroke={fio} strokeWidth={5} />
        {volta > 0 && volta < n + 12 && <path d={traco(Math.max(0, volta - 12), Math.min(n, Math.max(0.01, volta)))} stroke={noite ? "#ffffff" : viva} strokeWidth={noite ? 7 : 5} />}
        {t < pousa && aVista(cabeca) && <g transform={`translate(${xy(cabeca)})`}><circle r={20} fill={viva} opacity={0.28} /><circle r={9} fill={noite ? "#ffffff" : tinta} /></g>}
      </g>
    );
  };

  const etiqueta = (i: number) => {
    const l = todos[i]!;
    const p = vista.em(l.v);
    const nasce = passa(t, cena.entra[i]!, 0.45, "mola");
    const some_ = clamp01((p.z - 0.14) / 0.14) * clamp01((p.y - area.y + 70) / 40);
    const lado = cena.lados[i];
    if (nasce <= 0.001 || some_ <= 0.001 || (!lado && !cena.comBandeira)) return null;
    const w = lado ? cena.larguras[i]! : DISCO + 14;
    const cx_ = lado ? caixaDa(p, lado, w, ALTO) : { x: p.x - w / 2, y: p.y - w / 2 };
    const casa = i === 0;
    const [fundoE, letraE] = casa ? [acento, claro(acento) ? "#15151a" : "#ffffff"] : noite ? ["#ffffff", "#14151b"] : ["#17171c", "#ffffff"];
    const bandeira = cena.comBandeira && l.iso && bandeiras[l.iso];
    const alto = lado ? ALTO : w;
    return (
      <div key={i} style={{ position: "absolute", left: cx_.x, top: cx_.y, width: w, height: alto, opacity: some_, transform: `scale(${nasce.toFixed(4)})`, transformOrigin: `${(p.x - cx_.x).toFixed(1)}px ${(p.y - cx_.y).toFixed(1)}px`, borderRadius: alto / 2, background: fundoE, color: letraE, boxShadow: "0 8px 24px rgba(0,0,0,.28)", display: "flex", alignItems: "center", gap: 12, paddingLeft: lado ? (bandeira ? 9 : 24) : 7, boxSizing: "border-box", whiteSpace: "nowrap", fontSize: CORPO, fontWeight: 700, lineHeight: 1 }}>
        {bandeira && <svg width={DISCO} height={DISCO} viewBox="0 0 512 512" style={{ flex: "none" }}><g clipPath={`url(#${id}r)`} dangerouslySetInnerHTML={{ __html: bandeira }} /></svg>}
        {lado && <span>{l.nome}</span>}
        {lado && cena.textos[i] && <span style={{ fontWeight: 800, color: claro(fundoE) ? (claro(acento) ? mix(acento, "#000000", 0.4) : acento) : mix(acento, "#ffffff", 0.35) }}>{cena.textos[i]}</span>}
      </div>
    );
  };

  const vento = (cor: string, dir: string, liso: number) => `linear-gradient(${dir}, ${cor} 0%, ${cor} ${liso}%, ${cor}00 100%)`;
  return (
    <TelaCheia em={em} ate={ate} style={{ background: chao }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha, color: tinta }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <radialGradient id={`${id}e`} cx="38%" cy="30%" r="75%"><stop offset="0" stopColor={cores.esfera[0]} /><stop offset="1" stopColor={cores.esfera[1]} /></radialGradient>
            <radialGradient id={`${id}a`}><stop offset="0.86" stopColor={noite ? viva : tinta} stopOpacity={noite ? 0.42 : 0.12} /><stop offset="0.92" stopColor={noite ? viva : tinta} stopOpacity={noite ? 0.12 : 0.04} /><stop offset="1" stopColor={noite ? viva : tinta} stopOpacity="0" /></radialGradient>
            <clipPath id={`${id}r`}><circle cx="256" cy="256" r="256" /></clipPath>
          </defs>
          <circle cx={cx} cy={cy} r={raio * 1.16} fill={`url(#${id}a)`} />
          <circle cx={cx} cy={cy} r={raio} fill={`url(#${id}e)`} stroke={noite ? mix(viva, "#ffffff", 0.5) : tinta} strokeOpacity={noite ? 0.4 : 0.16} strokeWidth={2} />
        </svg>
        <canvas ref={papel} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {viagens.map((_, i) => linha(i))}
          {todos.map((l, i) => {
            const p = vista.em(l.v);
            const s = i ? viagens[i - 1]!.pousa : saiEm - 0.55;
            const nasce = passa(t, cena.entra[i]!, 0.3, "saida");
            if (p.z < 0.03 || nasce <= 0) return null;
            const ondas = i ? (t >= s && t < s + 0.9 ? [(t - s) / 0.9] : []) : [0, 0.5].map(o => (t - s) / 1.8 + o).filter(u => u > 0).map(u => u % 1);
            return <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>{ondas.map((u, q) => <circle key={q} r={12 + u * 58} fill="none" stroke={viva} strokeWidth={4 * (1 - u)} opacity={1 - u} />)}<circle r={(i ? 11 : 15) * nasce} fill={viva} stroke={noite ? "#ffffff" : chao} strokeWidth={4} /></g>;
          })}
        </svg>
        {/* o texto tem sempre um chão liso atrás dele */}
        {deitado ? <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: area.x + 60, background: vento(chao, "90deg", 78) }} /> : <><div style={{ position: "absolute", left: 0, right: 0, top: 0, height: area.y + 60, background: vento(chao, "180deg", 62 + 24 * fechou) }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: margem.bottom + 60, background: vento(chao, "0deg", 80), opacity: pe ? 1 : 0 }} /></>}
        {todos.map((_, i) => etiqueta(todos.length - 1 - i))}

        <div style={{ position: "absolute", left: x0, top: y0, width: col, height: deitado ? H - y0 - 150 : undefined, display: "flex", flexDirection: "column", justifyContent: deitado ? "center" : "flex-start" }}>
          {grande && <div style={{ position: deitado ? "static" : "absolute", top: 0, fontSize: grande.corpo, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em", opacity: sai(some) * passa(t, -0.4, 0.5, "saida"), transform: `translateY(${((1 - sai(some)) * -40).toFixed(1)}px)` }}><Linhas bloco={grande} tinta={tinta} forte={viva} /></div>}
          {!grande && corrida > 0 && (
            <div style={{ opacity: corrida, transform: `translateY(${((1 - corrida) * 24).toFixed(1)}px)` }}>
              {pequeno && <div style={{ fontSize: pequeno.corpo, fontWeight: 600, lineHeight: 1.2, opacity: 0.72 }}><Linhas bloco={pequeno} tinta={tinta} forte={tinta} /></div>}
              <div style={{ display: "flex", flexDirection: deitado ? "column" : "row", alignItems: deitado ? "flex-start" : "center", gap: deitado ? 18 : 28, marginTop: 18 }}>
                <div style={{ minWidth: larguraN * 0.96, fontSize: corpoN, fontWeight: 800, lineHeight: 0.9, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", color: viva, transform: `scale(${(1 + 0.06 * bate).toFixed(4)})`, transformOrigin: "0 60%" }}>
                  {conta?.prefixo && <span style={{ fontSize: "0.5em" }}>{conta.prefixo}</span>}{numero}{conta?.sufixo && <span style={{ fontSize: "0.5em" }}>{conta.sufixo}</span>}
                </div>
                {rotulo && <div style={{ fontSize: rotulo.corpo, fontWeight: 700, lineHeight: 1.1 }}><Linhas bloco={rotulo} tinta={tinta} forte={viva} /></div>}
              </div>
            </div>
          )}
          {oFecho && <div style={{ position: deitado ? "static" : "absolute", top: 0, fontSize: oFecho.corpo, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em", opacity: fechou, transform: `translateY(${((1 - fechou) * 40).toFixed(1)}px)` }}><Linhas bloco={oFecho} tinta={tinta} forte={viva} /></div>}
        </div>
        {pe && <div style={{ position: "absolute", left: x0, bottom: deitado ? 56 : margem.bottom - 90, width: x1 - x0, fontSize: pe.corpo, fontWeight: 500, lineHeight: 1.3, opacity: 0.7 }}><Linhas bloco={pe} tinta={tinta} forte={tinta} /></div>}
        {assina > 0 && <div style={{ position: "absolute", left: W / 2, top: H / 2, width: Math.hypot(W, H) * 1.05, height: Math.hypot(W, H) * 1.05, borderRadius: "50%", background: chaoFim, transform: `translate(-50%, -50%) scale(${assina.toFixed(4)})` }} />}
        {assinaEm !== undefined && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.5} W={W} H={H} pilha={pilha} tinta={claro(chaoFim) ? "#15151a" : "#ffffff"} />}
      </div>
    </TelaCheia>
  );
};
