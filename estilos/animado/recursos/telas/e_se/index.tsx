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
import { acaso, bolas, enquadrar, naOrdem, noPonto, noQuadro, raioDe, vao, type Grupo, type Ponto } from "./conta";

/* O "E SE…?": alguém com uma dúvida, a câmera mergulha dentro dele, mostra o que acontece lá, e volta para a cara de espanto. As
   imagens são paradas; o movimento é todo daqui. Medidas em px de um quadro cujo lado menor tem 1080. */

export type ESeProps = TelaBase & {
  titulo?: string;
  curioso?: string;
  surpreso?: string;
  dentro?: string;
  mergulho?: Ponto;
  mergulhaEm?: number;
  voltaEm?: number;
  alvos?: Ponto[];
  saida?: Ponto;
  grupos?: Grupo[];
  momentos?: { em: number; texto: string }[];
  fecho?: { fina?: string; forte: string };
  fonte?: string;
  cor?: string;
  assinaEm?: number;
  letra?: FonteDaMarca;
  marca?: string;
  logo?: string;
};

const CORES = ["#ffa928", "#4fa3ff", "#ff5d73", "#52d69a"];
const AMARELO = "#ffd43a";

/** Largura ÷ altura da imagem, lida dela: o render espera. */
const useProporcao = (src?: string) => {
  const [lida, setLida] = useState<{ src: string; p: number } | null>(null);
  const [espera] = useState(() => (src ? delayRender("e_se: o tamanho da imagem") : null));
  const solta = useRef(false);
  useEffect(() => {
    const solte = () => { if (espera !== null && !solta.current) { solta.current = true; continueRender(espera); } };
    if (!src) return solte();
    let vivo = true;
    const im = new Image();
    im.onload = () => { if (vivo) setLida({ src, p: im.naturalWidth / Math.max(1, im.naturalHeight) }); requestAnimationFrame(solte); };
    im.onerror = solte;
    im.src = src;
    return () => { vivo = false; };
  }, [src, espera]);
  return lida && lida.src === src ? lida.p : null;
};

export const ESe: React.FC<ESeProps> = ({ em, ate, titulo = "", curioso, surpreso, dentro, mergulho = { x: 50, y: 24 }, mergulhaEm, voltaEm, alvos = [], saida, grupos = [], momentos = [], fecho, fonte, cor, assinaEm, letra, marca, logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;

  const daLetra = fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#6c7bff";
  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);

  const desce = mergulhaEm ?? em + 3;
  const volta = Math.max(desce + 2, voltaEm ?? ate - 5);
  const abre = passa(t, desce, 0.75, "meio");
  const fecha = passa(t, volta, 0.65, "meio");
  const la = abre > 0 && fecha < 1;

  /* ---- a pessoa ---- */
  const chao = hex(cor) ? cor : luminance(acento) > 0.62 || luminance(acento) < 0.05 ? "#7d8bff" : mix(acento, "#ffffff", 0.18);
  const topo = deitado ? 70 : margem.top + 20;
  const pe = deitado ? 70 : margem.bottom;
  // `imagem gerar` corta a sobra transparente: cada recorte tem a sua proporção. O mais alto que cabe, de pé no chão do quadro
  const px = deitado ? W * 0.7 : W / 2;
  const [cabeA, cabeL] = deitado ? [H * 0.98, W * 0.5] : [H - topo - 230, W * 1.06];
  const chegou = t >= volta;
  const oCurioso = curioso ? arquivo(curioso) : undefined;
  const oSurpreso = surpreso ? arquivo(surpreso) : oCurioso;
  const [dela, delaDepois] = [useProporcao(oCurioso) ?? 2 / 3, useProporcao(oSurpreso) ?? 2 / 3];
  const corpoDe = (p: number) => { const a = Math.min(cabeA, cabeL / p); return { x: px - (a * p) / 2, y: H - a, l: a * p, a }; };
  const corpo = corpoDe(chegou ? delaDepois : dela);
  const [larga, alta] = [corpo.l, corpo.a];
  const boca = noQuadro(mergulho, corpo);
  const respira = Math.sin((t - em) * 2.1);
  const nasce = passa(t, em, 0.6, "mola");
  const susto = passa(t, volta + 0.3, 0.55, "mola");
  const nela = chegou ? 1 + (1 - fecha) * 1.5 : 1 + passa(t, desce - 0.1, 0.8, "entrada") * 2.4;
  const incha = chegou ? 0.94 + 0.06 * susto : 0.9 + 0.1 * nasce;
  const pessoa = chegou ? oSurpreso : oCurioso;

  /* ---- por dentro ---- */
  const lugar = dentro ? arquivo(dentro) : undefined;
  const proporcao = useProporcao(lugar) ?? (deitado ? 1.5 : 2 / 3);
  const caixa = enquadrar(W, H, proporcao, alvos);
  const pontos = alvos.map(a => noQuadro(a, caixa));
  const r = raioDe(pontos, 1080);
  const deOnde = (g: Grupo) => noQuadro(g.de ?? saida ?? { x: alvos.length ? alvos.reduce((s, a) => s + a.x, 0) / alvos.length : 50, y: 26 }, caixa);
  const lista = naOrdem(grupos);
  const corDe = (i: number) => (hex(lista[i]?.cor) ? lista[i]!.cor! : CORES[i % CORES.length]!);
  const todas = la ? bolas(grupos, pontos, deOnde, r, W, H, t) : [];
  const vez = lista.filter(g => t >= g.em).length - 1;
  const raio = Math.hypot(Math.max(boca.x, W - boca.x), Math.max(boca.y, H - boca.y)) * 1.04;
  const janela = raio * (t >= volta ? 1 - fecha : abre);
  const anda = (t - desce) / Math.max(1, volta - desce);
  const perto = 1.03 + 0.07 * anda + 0.5 * (1 - abre) + 0.35 * fecha;
  const foco = pontos.length ? { x: pontos.reduce((s, p) => s + p.x, 0) / pontos.length, y: pontos.reduce((s, p) => s + p.y, 0) / pontos.length } : { x: W / 2, y: H / 2 };

  /* ---- as letras ---- */
  const [x0, larg] = deitado ? [110, 700] : [70, W - 140];
  const dito = titulo && t < desce + 0.3 ? caber(titulo, pilha, larg, deitado ? 5 : 3, deitado ? 96 : 92, 46) : null;
  const ja = momentos.filter(m => t >= m.em).length - 1;
  const agora = la && ja >= 0 && momentos[ja]!.em >= desce ? momentos[ja]! : null;
  const frase = agora ? caber(agora.texto, pilha, deitado ? 640 : larg, deitado ? 5 : 2, deitado ? 80 : 72, 40) : null;
  const nome = lista[vez]?.nome;
  const placa = nome ? { v: vao(pontos, deOnde(lista[vez]!), r, W, H), q: passa(t, lista[vez]!.em + 0.35, 0.45, "mola") } : null;
  const fim = fecho && chegou ? { fina: fecho.fina ? caber(fecho.fina, pilha, larg, 2, 60, 34, 700) : null, forte: caber(fecho.forte.toLocaleUpperCase("pt-BR"), pilha, larg, deitado ? 3 : 2, deitado ? 170 : 190, 64) } : null;
  const aFonte = fonte ? caber(/^fonte:/i.test(fonte) ? fonte : `Fonte: ${fonte}`, pilha, deitado ? 640 : larg, 2, 30, 25, 600) : null;
  const tintaFora = claro(chao) ? "#171326" : "#ffffff";
  const forteFora = claro(chao) ? mix(acento, "#000000", 0.3) : AMARELO;
  const bate = fim ? passa(t, volta + 0.55, 0.5, "mola") : 0;
  const assina = assinaEm == null ? 0 : passa(t, assinaEm, 0.8, "expo");
  const chaoFim = logo_ ? "#ffffff" : acento;

  return (
    <TelaCheia em={em} ate={ate} style={{ background: chao }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha }}>
        {/* a pessoa no chão de cor, com luzes soltas atrás */}
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at ${((px / W) * 100).toFixed(1)}% 42%, ${mix(chao, "#ffffff", 0.34)} 0%, ${chao} 46%, ${mix(chao, "#1b0f3a", 0.24)} 100%)` }} />
        {Array.from({ length: 9 }, (_, i) => { const d = 90 + 190 * acaso(i + 3); return <div key={i} style={{ position: "absolute", left: W * acaso(i + 11) - d / 2 + Math.sin(t * 0.5 + i) * 18, top: H * acaso(i + 23) - d / 2 - ((t - em) * 9) % 60, width: d, height: d, borderRadius: "50%", background: "#ffffff", opacity: 0.07 + 0.06 * acaso(i + 31) }} />; })}
        {chegou && (
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            {Array.from({ length: 16 }, (_, i) => { const g = ((i + 0.5) / 16) * Math.PI * 2 + (t - volta) * 0.12; const [a, b] = [larga * 0.5, larga * (0.5 + 0.16 * susto * (i % 2 ? 1 : 0.6))]; const y = corpo.y + alta * 0.34; return <line key={i} x1={px + Math.cos(g) * a} y1={y + Math.sin(g) * a} x2={px + Math.cos(g) * b} y2={y + Math.sin(g) * b} stroke={AMARELO} strokeWidth={13} strokeLinecap="round" opacity={passa(t, volta + 0.35, 0.2, "saida")} />; })}
          </svg>
        )}
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${boca.x}px ${boca.y}px`, transform: `scale(${nela.toFixed(4)})` }}>
          <div style={{ position: "absolute", left: corpo.x, top: corpo.y, width: larga, height: alta, transformOrigin: "50% 100%", transform: `translateY(${((1 - nasce) * 90 + 6).toFixed(1)}px) rotate(${(Math.sin((t - em) * 1.3) * 0.7).toFixed(3)}deg) scale(${(incha * (1 - 0.004 * respira)).toFixed(4)}, ${(incha * (1 + 0.008 * respira)).toFixed(4)})` }}>
            {pessoa ? <Img src={pessoa} style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "50% 100%", filter: "drop-shadow(0 18px 40px rgba(20,8,48,0.35))" }} /> : <svg width={larga} height={alta} viewBox="-60 -70 120 180"><Bolinha id="rosto" r={46} cor="#f2a35e" cara={chegou ? "susto" : "sono"} /></svg>}
          </div>
        </div>
        {dito && (
          <div style={{ position: "absolute", left: x0, top: topo, width: larg, height: deitado ? H - topo * 2 : undefined, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: deitado ? "left" : "center", fontSize: dito.corpo, fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.03em", opacity: passa(t, em + 0.1, 0.3, "saida") * (1 - passa(t, desce - 0.15, 0.3, "entrada")), transform: `translateY(${((1 - passa(t, em + 0.1, 0.45, "saida")) * 34).toFixed(1)}px)` }}>
            <Linhas bloco={dito} tinta={tintaFora} forte={forteFora} />
          </div>
        )}
        {fim && (
          <div style={{ position: "absolute", left: x0, top: topo, width: larg, height: deitado ? H - topo * 2 : undefined, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, textAlign: deitado ? "left" : "center" }}>
            {fim.fina && <div style={{ fontSize: fim.fina.corpo, fontWeight: 700, lineHeight: 1.12, opacity: passa(t, volta + 0.35, 0.3, "saida") }}><Linhas bloco={fim.fina} tinta={tintaFora} forte={forteFora} /></div>}
            <div style={{ fontSize: fim.forte.corpo, fontWeight: 900, lineHeight: 1, letterSpacing: "-0.03em", paintOrder: "stroke fill", WebkitTextStroke: `${(fim.forte.corpo * 0.13).toFixed(1)}px #2a1536`, filter: "drop-shadow(0 9px 0 rgba(42,21,54,0.55))", transformOrigin: deitado ? "0 50%" : "50% 50%", transform: `scale(${bate.toFixed(4)}) rotate(${((1 - bate) * -7).toFixed(2)}deg)` }}><Linhas bloco={fim.forte} tinta={AMARELO} forte={AMARELO} /></div>
          </div>
        )}

        {/* por dentro: a janela redonda que nasce no ponto do mergulho */}
        {la && (
          <>
            <div style={{ position: "absolute", inset: 0, clipPath: `circle(${janela.toFixed(1)}px at ${boca.x.toFixed(1)}px ${boca.y.toFixed(1)}px)`, background: "#0a041c" }}>
              <div style={{ position: "absolute", inset: 0, transformOrigin: `${foco.x}px ${foco.y}px`, transform: `translateY(${(Math.sin(t * 0.8) * 5).toFixed(1)}px) scale(${perto.toFixed(4)})` }}>
                {lugar ? <Img src={lugar} style={{ position: "absolute", left: caixa.x, top: caixa.y, width: caixa.l, height: caixa.a, maxWidth: "none", ...(caixa.a < H ? { maskImage: "linear-gradient(180deg, #000 82%, transparent 99%)", WebkitMaskImage: "linear-gradient(180deg, #000 82%, transparent 99%)" } : {}) }} /> : <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 30%, #7c3fd0, #1a0b33 70%)` }} />}
                <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                  {!lugar && pontos.map((p, i) => <path key={i} d={`M${p.x - r * 1.5} ${p.y - r * 0.6} Q${p.x} ${p.y + r * 2.4} ${p.x + r * 1.5} ${p.y - r * 0.6}`} fill="none" stroke="#2fb8a0" strokeWidth={r * 0.7} strokeLinecap="round" />)}
                  {todas.map(b => <g key={`${b.g}.${b.i}`} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`} opacity={b.ve.toFixed(3)}><Bolinha id={`b${b.g}x${b.i}`} r={b.r} cor={corDe(b.g)} cara={lista[b.g]?.cara ?? "feliz"} giro={b.giro} /></g>)}
                  {pontos.map((p, i) => {
                    const q = noPonto(grupos, pontos.length, i, t);
                    if (!q) return null;
                    const n = passa(q.ha, 0, 0.4, "mola");
                    const some = 1 - passa(q.ha, 0.55, 0.4, "saida");
                    return (
                      <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
                        <circle r={r * (0.95 + 0.37 * n)} fill="none" stroke="#ffffff" strokeWidth={r * 0.09} opacity={0.35 + 0.6 * some} />
                        {some > 0 && Array.from({ length: 9 }, (_, j) => { const g = Math.PI * (1.08 + (j / 8) * 0.84); return <line key={j} x1={Math.cos(g) * r * 1.55} y1={Math.sin(g) * r * 1.55} x2={Math.cos(g) * r * (1.55 + 0.5 * n)} y2={Math.sin(g) * r * (1.55 + 0.5 * n)} stroke={mix(corDe(q.g), "#ffffff", 0.4)} strokeWidth={r * 0.1} strokeLinecap="round" opacity={some} />; })}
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
                <div key={ja} style={{ position: "absolute", left: x0, ...(deitado ? { top: 0, height: H, justifyContent: "center" } : { bottom: pe + (aFonte ? 86 : 20) }), width: deitado ? 640 : larg, display: "flex", flexDirection: "column", textAlign: deitado ? "left" : "center", fontSize: frase.corpo, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.025em", opacity: passa(t, agora.em, 0.22, "saida") * (1 - passa(t, volta - 0.15, 0.2, "entrada")), transform: `translateY(${((1 - passa(t, agora.em, 0.4, "saida")) * 30).toFixed(1)}px)`, textShadow: "0 4px 26px rgba(8,2,24,0.8)" }}>
                  <Linhas bloco={frase} tinta="#ffffff" forte={vez >= 0 ? mix(corDe(vez), "#ffffff", 0.22) : AMARELO} />
                </div>
              )}
              {aFonte && <div style={{ position: "absolute", left: x0, bottom: deitado ? 50 : pe - 8, width: deitado ? 640 : larg, textAlign: deitado ? "left" : "center", fontSize: aFonte.corpo, fontWeight: 600, lineHeight: 1.3, color: "#ffffff", opacity: 0.78 * abre }}><Linhas bloco={aFonte} tinta="#ffffff" forte="#ffffff" /></div>}
            </div>
            <div style={{ position: "absolute", left: boca.x - janela, top: boca.y - janela, width: janela * 2, height: janela * 2, borderRadius: "50%", boxShadow: "inset 0 0 0 10px rgba(255,236,255,0.92), 0 0 70px 14px rgba(255,190,255,0.55)" }} />
          </>
        )}
        {assina > 0 && <div style={{ position: "absolute", left: W / 2, top: H / 2, width: Math.hypot(W, H) * 1.05, height: Math.hypot(W, H) * 1.05, borderRadius: "50%", background: chaoFim, transform: `translate(-50%, -50%) scale(${assina.toFixed(4)})` }} />}
        {assinaEm != null && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.5} W={W} H={H} pilha={pilha} tinta={claro(chaoFim) ? "#15151a" : "#ffffff"} />}
      </div>
    </TelaCheia>
  );
};
