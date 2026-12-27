import React, { useEffect, useRef, useState } from "react";
import { continueRender, delayRender, Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { letraNaPagina } from "../../take/letra";
import { c, fonts, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Assinatura, caber, claro, hex, Linhas, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { Bolinha } from "./bolinha";
import { acaso, bolas, enquadrar, erros, naOrdem, noPonto, noQuadro, parteEm, raioDe, vao, type Grupo, type Parte, type Ponto } from "./conta";

/* O "E SE…?": a câmera entra em alguém e mostra o que acontece lá. O filme é a lista `partes`, na ordem de quem escreve: a
   `pessoa` na tela, ou `dentro` dela. Uma janela redonda faz qualquer passagem entre uma e outra. As imagens são paradas; o
   movimento é todo daqui. Medidas em px de um quadro cujo lado menor tem 1080. */

export type ESeProps = TelaBase & {
  partes?: Parte[];
  grupos?: Grupo[];
  momentos?: { em: number; texto: string }[];
  fonte?: string;
  cor?: string;
  assinaEm?: number;
  letra?: FonteDaMarca;
  marca?: string;
  logo?: string;
};

const CORES = ["#ffa928", "#4fa3ff", "#ff5d73", "#52d69a"];
const AMARELO = "#ffd43a";

/** Largura ÷ altura de cada imagem, lida dela: o render espera todas. */
const useProporcoes = (enderecos: (string | undefined)[]): Record<string, number> => {
  const [lidas, setLidas] = useState<Record<string, number>>({});
  const todas = [...new Set(enderecos.filter(Boolean))] as string[];
  const [espera] = useState(() => (todas.length ? delayRender("e_se: o tamanho das imagens") : null));
  const solta = useRef(false);
  useEffect(() => {
    let vivo = true;
    void Promise.all(todas.map(src => new Promise<[string, number] | null>(ok => {
      const im = new Image();
      im.onload = () => ok([src, im.naturalWidth / Math.max(1, im.naturalHeight)]);
      im.onerror = () => ok(null);
      im.src = src;
    }))).then(r => {
      if (vivo) setLidas(Object.fromEntries(r.filter(x => x !== null)));
      requestAnimationFrame(() => { if (espera !== null && !solta.current) { solta.current = true; continueRender(espera); } });
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todas.join("|"), espera]);
  return lidas;
};

/** O que as duas partes precisam saber do quadro. */
type Quadro = { W: number; H: number; deitado: boolean; t: number; pilha: string; topo: number; pe: number; x0: number; larg: number; acento: string };
/** O ponto por onde a câmera entra e sai: % da imagem da pessoa. */
const ENTRA: Ponto = { x: 50, y: 24 };

/** Onde a pessoa fica: o mais alto que cabe, de pé no chão do quadro (`imagem gerar` corta a sobra: cada recorte tem a sua proporção). */
const corpoDe = (q: Quadro, p: number) => {
  const [cabeA, cabeL] = q.deitado ? [q.H * 0.98, q.W * 0.5] : [q.H - q.topo - 230, q.W * 1.06];
  const a = Math.min(cabeA, cabeL / p);
  const px = q.deitado ? q.W * 0.7 : q.W / 2;
  return { x: px - (a * p) / 2, y: q.H - a, l: a * p, a, px };
};

/** A pessoa no chão de cor. `mergulha`: 0 a 1, a câmera avançando para dentro dela; `volta`: 0 a 1, saindo. */
const Pessoa: React.FC<{ q: Quadro; p: Parte; src?: string; proporcao: number; fim: number; chao: string; mergulha: number; volta: number; primeira: boolean }> = ({ q, p, src, proporcao, fim, chao, mergulha, volta, primeira }) => {
  const { W, H, t, deitado, pilha, topo, x0, larg, acento } = q;
  const u = t - p.em;
  const corpo = corpoDe(q, proporcao);
  const { px, l: larga, a: alta } = corpo;
  const boca = noQuadro(p.entra ?? ENTRA, corpo);
  const nasce = primeira ? passa(u, 0, 0.6, "mola") : 1;
  const susto = p.espanto ? passa(u, 0.3, 0.55, "mola") : 1;
  const respira = Math.sin(u * 2.1);
  const nela = 1 + (1 - volta) * 1.5 + mergulha * 2.4;
  const incha = p.espanto ? 0.94 + 0.06 * susto : 0.9 + 0.1 * nasce;
  const espera = primeira ? 0.1 : 0.35;
  const some = 1 - passa(t, fim - 0.15, 0.3, "entrada");
  const dito = p.titulo ? caber(p.titulo, pilha, larg, deitado ? 5 : 3, deitado ? 96 : 92, 46) : null;
  const fina = p.fina ? caber(p.fina, pilha, larg, 2, 60, 34, 700) : null;
  const forte = p.forte ? caber(p.forte.toLocaleUpperCase("pt-BR"), pilha, larg, deitado ? 3 : 2, deitado ? 170 : 190, 64) : null;
  const tinta = claro(chao) ? "#171326" : "#ffffff";
  const destaque = claro(chao) ? mix(acento, "#000000", 0.3) : AMARELO;
  const bate = passa(u, espera + 0.2, 0.5, "mola");
  return (
    <div style={{ position: "absolute", inset: 0, background: chao }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at ${((px / W) * 100).toFixed(1)}% 42%, ${mix(chao, "#ffffff", 0.34)} 0%, ${chao} 46%, ${mix(chao, "#1b0f3a", 0.24)} 100%)` }} />
      {Array.from({ length: 9 }, (_, i) => { const d = 90 + 190 * acaso(i + 3); return <div key={i} style={{ position: "absolute", left: W * acaso(i + 11) - d / 2 + Math.sin(t * 0.5 + i) * 18, top: H * acaso(i + 23) - d / 2 - (u * 9) % 60, width: d, height: d, borderRadius: "50%", background: "#ffffff", opacity: 0.07 + 0.06 * acaso(i + 31) }} />; })}
      {p.espanto && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 16 }, (_, i) => { const g = ((i + 0.5) / 16) * Math.PI * 2 + u * 0.12; const [a, b] = [larga * 0.5, larga * (0.5 + 0.16 * susto * (i % 2 ? 1 : 0.6))]; const y = corpo.y + alta * 0.34; return <line key={i} x1={px + Math.cos(g) * a} y1={y + Math.sin(g) * a} x2={px + Math.cos(g) * b} y2={y + Math.sin(g) * b} stroke={AMARELO} strokeWidth={13} strokeLinecap="round" opacity={passa(u, 0.35, 0.2, "saida")} />; })}
        </svg>
      )}
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${boca.x}px ${boca.y}px`, transform: `scale(${nela.toFixed(4)})` }}>
        <div style={{ position: "absolute", left: corpo.x, top: corpo.y, width: larga, height: alta, transformOrigin: "50% 100%", transform: `translateY(${((1 - nasce) * 90 + 6).toFixed(1)}px) rotate(${(Math.sin(u * 1.3) * 0.7).toFixed(3)}deg) scale(${(incha * (1 - 0.004 * respira)).toFixed(4)}, ${(incha * (1 + 0.008 * respira)).toFixed(4)})` }}>
          {src ? <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "50% 100%", filter: "drop-shadow(0 18px 40px rgba(20,8,48,0.35))" }} /> : <svg width={larga} height={alta} viewBox="-60 -70 120 180"><Bolinha id={`rosto${p.em}`} r={46} cor="#f2a35e" cara={p.espanto ? "susto" : "sono"} /></svg>}
        </div>
      </div>
      {(dito || fina || forte) && (
        <div style={{ position: "absolute", left: x0, top: topo, width: larg, height: deitado ? H - topo * 2 : undefined, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, textAlign: deitado ? "left" : "center", opacity: some }}>
          {dito && <div style={{ fontSize: dito.corpo, fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.03em", opacity: passa(u, espera, 0.3, "saida"), transform: `translateY(${((1 - passa(u, espera, 0.45, "saida")) * 34).toFixed(1)}px)` }}><Linhas bloco={dito} tinta={tinta} forte={destaque} /></div>}
          {fina && <div style={{ fontSize: fina.corpo, fontWeight: 700, lineHeight: 1.12, opacity: passa(u, espera, 0.3, "saida") }}><Linhas bloco={fina} tinta={tinta} forte={destaque} /></div>}
          {forte && <div style={{ fontSize: forte.corpo, fontWeight: 900, lineHeight: 1, letterSpacing: "-0.03em", paintOrder: "stroke fill", WebkitTextStroke: `${(forte.corpo * 0.13).toFixed(1)}px #2a1536`, filter: "drop-shadow(0 9px 0 rgba(42,21,54,0.55))", transformOrigin: deitado ? "0 50%" : "50% 50%", transform: `scale(${bate.toFixed(4)}) rotate(${((1 - bate) * -7).toFixed(2)}deg)` }}><Linhas bloco={forte} tinta={AMARELO} forte={AMARELO} /></div>}
        </div>
      )}
    </div>
  );
};

/** Por dentro: a foto, as bolinhas desta parte e a frase de agora. */
const Dentro: React.FC<{ q: Quadro; p: Parte; src?: string; proporcao: number; fim: number; grupos: { g: Grupo; cor: string }[]; momentos: { em: number; texto: string }[]; fonte?: string; chega: number; sai: number }> = ({ q, p, src, proporcao, fim, grupos, momentos, fonte, chega, sai }) => {
  const { W, H, t, deitado, pilha, x0, larg, pe } = q;
  const alvos = p.alvos ?? [];
  const caixa = enquadrar(W, H, proporcao, alvos);
  const pontos = alvos.map(a => noQuadro(a, caixa));
  const r = raioDe(pontos, 1080);
  const deOnde = (g: Grupo) => noQuadro(g.de ?? p.saida ?? { x: alvos.length ? alvos.reduce((s, a) => s + a.x, 0) / alvos.length : 50, y: 26 }, caixa);
  const lista = grupos.map(x => x.g);
  const todas = bolas(lista, pontos, deOnde, r, W, H, t);
  const vez = lista.filter(g => t >= g.em).length - 1;
  const corDe = (i: number) => grupos[i]!.cor;
  const perto = 1.03 + 0.07 * ((t - p.em) / Math.max(1, fim - p.em)) + 0.5 * (1 - chega) + 0.35 * sai;
  const foco = pontos.length ? { x: pontos.reduce((s, a) => s + a.x, 0) / pontos.length, y: pontos.reduce((s, a) => s + a.y, 0) / pontos.length } : { x: W / 2, y: H / 2 };
  const ja = momentos.filter(m => t >= m.em).length - 1;
  const agora = momentos[ja];
  const frase = agora ? caber(agora.texto, pilha, deitado ? 640 : larg, deitado ? 5 : 2, deitado ? 80 : 72, 40) : null;
  const nome = lista[vez]?.nome;
  const placa = nome ? { v: vao(pontos, deOnde(lista[vez]!), r, W, H), q: passa(t, lista[vez]!.em + 0.35, 0.45, "mola") } : null;
  const aFonte = fonte ? caber(/^fonte:/i.test(fonte) ? fonte : `Fonte: ${fonte}`, pilha, deitado ? 640 : larg, 2, 30, 25, 600) : null;
  return (
    <div style={{ position: "absolute", inset: 0, background: "#0a041c" }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${foco.x}px ${foco.y}px`, transform: `translateY(${(Math.sin(t * 0.8) * 5).toFixed(1)}px) scale(${perto.toFixed(4)})` }}>
        {src ? <Img src={src} style={{ position: "absolute", left: caixa.x, top: caixa.y, width: caixa.l, height: caixa.a, maxWidth: "none", ...(caixa.a < H ? { maskImage: "linear-gradient(180deg, #000 82%, transparent 99%)", WebkitMaskImage: "linear-gradient(180deg, #000 82%, transparent 99%)" } : {}) }} /> : <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 30%, #7c3fd0, #1a0b33 70%)` }} />}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {!src && pontos.map((a, i) => <path key={i} d={`M${a.x - r * 1.5} ${a.y - r * 0.6} Q${a.x} ${a.y + r * 2.4} ${a.x + r * 1.5} ${a.y - r * 0.6}`} fill="none" stroke="#2fb8a0" strokeWidth={r * 0.7} strokeLinecap="round" />)}
          {todas.map(b => <g key={`${b.g}.${b.i}`} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`} opacity={b.ve.toFixed(3)}><Bolinha id={`b${p.em}x${b.g}x${b.i}`} r={b.r} cor={corDe(b.g)} cara={lista[b.g]?.cara ?? "feliz"} giro={b.giro} /></g>)}
          {pontos.map((a, i) => {
            const quem = noPonto(lista, pontos.length, i, t);
            if (!quem) return null;
            const n = passa(quem.ha, 0, 0.4, "mola");
            const some = 1 - passa(quem.ha, 0.55, 0.4, "saida");
            return (
              <g key={i} transform={`translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`}>
                <circle r={r * (0.95 + 0.37 * n)} fill="none" stroke="#ffffff" strokeWidth={r * 0.09} opacity={0.35 + 0.6 * some} />
                {some > 0 && Array.from({ length: 9 }, (_, j) => { const g = Math.PI * (1.08 + (j / 8) * 0.84); return <line key={j} x1={Math.cos(g) * r * 1.55} y1={Math.sin(g) * r * 1.55} x2={Math.cos(g) * r * (1.55 + 0.5 * n)} y2={Math.sin(g) * r * (1.55 + 0.5 * n)} stroke={mix(corDe(quem.g), "#ffffff", 0.4)} strokeWidth={r * 0.1} strokeLinecap="round" opacity={some} />; })}
              </g>
            );
          })}
        </svg>
        {placa && placa.q > 0 && <div key={vez} style={{ position: "absolute", left: placa.v.x, top: placa.v.y, transform: `translate(-50%, -50%) scale(${placa.q.toFixed(4)})`, whiteSpace: "nowrap", padding: "12px 30px 14px", borderRadius: 60, background: "rgba(20,14,52,0.9)", border: `4px solid ${mix(corDe(vez), "#ffffff", 0.3)}`, color: "#ffffff", fontSize: deitado ? 38 : 42, fontWeight: 800, letterSpacing: "0.01em" }}>{nome}</div>}
      </div>
      {/* poeira de luz perto da lente */}
      {Array.from({ length: 10 }, (_, i) => { const d = 26 + 110 * acaso(i + 61); return <div key={i} style={{ position: "absolute", left: W * acaso(i + 71) + Math.sin(t * 0.6 + i * 2) * 34, top: ((H * acaso(i + 81) - t * (14 + 26 * acaso(i + 91))) % (H + 200) + H + 200) % (H + 200) - 100, width: d, height: d, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,255,0.5), rgba(255,150,240,0))", opacity: 0.35 }} />; })}
      {frase && <div style={{ position: "absolute", inset: 0, background: deitado ? "linear-gradient(90deg, rgba(10,4,28,0.78), rgba(10,4,28,0) 46%)" : `linear-gradient(0deg, rgba(10,4,28,0.86) ${((pe / H) * 100).toFixed(0)}%, rgba(10,4,28,0) 40%)` }} />}
      {frase && agora && (
        <div key={ja} style={{ position: "absolute", left: x0, ...(deitado ? { top: 0, height: H, justifyContent: "center" } : { bottom: pe + (aFonte ? 86 : 20) }), width: deitado ? 640 : larg, display: "flex", flexDirection: "column", textAlign: deitado ? "left" : "center", fontSize: frase.corpo, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.025em", opacity: passa(t, agora.em, 0.22, "saida") * (1 - passa(t, fim - 0.15, 0.2, "entrada")), transform: `translateY(${((1 - passa(t, agora.em, 0.4, "saida")) * 30).toFixed(1)}px)`, textShadow: "0 4px 26px rgba(8,2,24,0.8)" }}>
          <Linhas bloco={frase} tinta="#ffffff" forte={vez >= 0 ? mix(corDe(vez), "#ffffff", 0.22) : AMARELO} />
        </div>
      )}
      {aFonte && <div style={{ position: "absolute", left: x0, bottom: deitado ? 50 : pe - 8, width: deitado ? 640 : larg, textAlign: deitado ? "left" : "center", fontSize: aFonte.corpo, fontWeight: 600, lineHeight: 1.3, color: "#ffffff", opacity: 0.78 * chega }}><Linhas bloco={aFonte} tinta="#ffffff" forte="#ffffff" /></div>}
    </div>
  );
};

export const ESe: React.FC<ESeProps> = ({ em, ate, partes: pedidas = [], grupos = [], momentos = [], fonte, cor, assinaEm, letra, marca, logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;
  const partes = [...pedidas].sort((a, b) => a.em - b.em);
  const falhas = erros(partes, grupos, ate);
  if (falhas.length) throw new Error(`e_se: ${falhas.slice(0, 4).join(" · ")}`);

  const daLetra = fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#6c7bff";
  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);
  const chao = hex(cor) ? cor : luminance(acento) > 0.62 || luminance(acento) < 0.05 ? "#7d8bff" : mix(acento, "#ffffff", 0.18);
  const imagens = partes.map(p => (p.imagem ? arquivo(p.imagem) : undefined));
  const proporcoes = useProporcoes(imagens);
  const [x0, larg] = deitado ? [110, 700] : [70, W - 140];
  const q: Quadro = { W, H, deitado, t, pilha, topo: deitado ? 70 : margem.top + 20, pe: deitado ? 70 : margem.bottom, x0, larg, acento };

  const lista = naOrdem(grupos).map((g, i) => ({ g, cor: hex(g.cor) ? g.cor : CORES[i % CORES.length]! }));
  const n = partes.indexOf(parteEm(partes, t)!);
  const fimDe = (i: number) => partes[i + 1]?.em ?? ate;
  const proporcao = (i: number) => (imagens[i] ? proporcoes[imagens[i]!] : undefined) ?? (partes[i]!.jeito === "pessoa" || !deitado ? 2 / 3 : 1.5);
  // a passagem: a janela redonda abre (ou fecha) no ponto da pessoa por onde se entra; sem pessoa, no meio do quadro
  const v = n ? passa(t, partes[n]!.em, 0.7, "meio") : 1;
  const abre = partes[n]!.jeito === "dentro" || partes[n - 1]?.jeito !== "dentro";
  const daPessoa = [n, n - 1].find(i => partes[i]?.jeito === "pessoa");
  const boca = v < 1 && daPessoa !== undefined ? noQuadro(partes[daPessoa]!.entra ?? ENTRA, corpoDe(q, proporcao(daPessoa))) : { x: W / 2, y: H / 2 };
  const janela = Math.hypot(Math.max(boca.x, W - boca.x), Math.max(boca.y, H - boca.y)) * 1.04 * (abre ? v : 1 - v);
  const desenha = (i: number, v: number, saindo: boolean) => {
    const p = partes[i]!;
    const fim = fimDe(i);
    const daqui = <T extends { em: number }>(l: T[], de: (x: T) => number = x => x.em) => l.filter(x => de(x) >= p.em - 1e-4 && de(x) < fim);
    return p.jeito === "pessoa"
      ? <Pessoa key={i} q={q} p={p} src={imagens[i]} proporcao={proporcao(i)} fim={fim} chao={chao} primeira={!i} volta={i && !saindo && partes[i - 1]!.jeito === "dentro" ? v : 1} mergulha={partes[i + 1]?.jeito === "dentro" ? passa(t, fim - 0.1, 0.8, "entrada") : 0} />
      : <Dentro key={i} q={q} p={p} src={imagens[i]} proporcao={proporcao(i)} fim={fim} grupos={lista.filter(x => x.g.em >= p.em - 1e-4 && x.g.em < fim)} momentos={daqui(momentos)} fonte={fonte} chega={saindo ? 1 : v} sai={saindo ? v : 0} />;
  };
  const [embaixo, emCima] = v >= 1 ? [desenha(n, 1, false), null] : abre ? [desenha(n - 1, v, true), desenha(n, v, false)] : [desenha(n, v, false), desenha(n - 1, v, true)];
  const assina = assinaEm == null ? 0 : passa(t, assinaEm, 0.8, "expo");
  const chaoFim = logo_ ? "#ffffff" : acento;

  return (
    <TelaCheia em={em} ate={ate} style={{ background: chao }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha }}>
        {embaixo}
        {emCima && <div style={{ position: "absolute", inset: 0, clipPath: `circle(${janela.toFixed(1)}px at ${boca.x.toFixed(1)}px ${boca.y.toFixed(1)}px)` }}>{emCima}</div>}
        {emCima && <div style={{ position: "absolute", left: boca.x - janela, top: boca.y - janela, width: janela * 2, height: janela * 2, borderRadius: "50%", boxShadow: "inset 0 0 0 10px rgba(255,236,255,0.92), 0 0 70px 14px rgba(255,190,255,0.55)" }} />}
        {assina > 0 && <div style={{ position: "absolute", left: W / 2, top: H / 2, width: Math.hypot(W, H) * 1.05, height: Math.hypot(W, H) * 1.05, borderRadius: "50%", background: chaoFim, transform: `translate(-50%, -50%) scale(${assina.toFixed(4)})` }} />}
        {assinaEm != null && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.5} W={W} H={H} pilha={pilha} tinta={claro(chaoFim) ? "#15151a" : "#ffffff"} />}
      </div>
    </TelaCheia>
  );
};
