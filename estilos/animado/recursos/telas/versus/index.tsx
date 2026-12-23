import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { c, fonts, FPS, logoDaMarca, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { sorte } from "../espaco";
import { Assinatura, caber, claro, hex, larguraDe, Linhas, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { Boneco, COISAS, maoDe, type Cores } from "./boneco";
import { contaEm, lugarNaPilha, marcaDe, naPilha, segundoDaSoma, segundoDe, somouEm, tamanhoDaPilha, valeNaPilha, vezesDoLado, type Lado, type Relogio } from "./conta";

/* O VERSUS: duas vidas no mesmo relógio. Cada lado tem o boneco, o que ele faz, a conta e a pilha do que já fez. A folha se
   abre no meio para a pergunta e para a frase do fim. Medidas em px de um quadro cujo lado menor tem 1080. */

type Marco = { quando: number; lado: number; texto: string };
export type VersusProps = TelaBase & {
  titulo?: string;
  relogio?: { nome?: string; inicio?: number; fim: number };
  correEm?: number;
  paraEm?: number;
  lados?: Lado[];
  marcos?: Marco[];
  fecho?: { em: number; texto: string };
  fonte?: string;
  fundo?: string;
  assinaEm?: number;
  letra?: FonteDaMarca;
  marca?: string;
  lingua?: string;
  logo?: string;
};

const PAPEIS: Record<string, [string, string]> = { papel: ["#fbfaf7", "#121214"], branco: ["#ffffff", "#0f0f11"], escuro: ["#15161c", "#f6f5f2"] };
/** Um boneco e o que está em volta dele, na largura: 61 para cada lado do pé. */
const LARGO = 122;
/** O tamanho do prefixo e do sufixo, em relação ao número. */
const UNIDADE = 0.5;

export const Versus: React.FC<VersusProps> = ({ em, ate, titulo = "", relogio, correEm = 2.8, paraEm = 11, lados: vindos = [], marcos = [], fecho, fonte, fundo = "papel", assinaEm, letra, marca, lingua = "pt-BR", logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;

  const daLetra = letra && fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const [papel, tinta] = PAPEIS[fundo] ?? PAPEIS.papel!;
  const escuro = fundo === "escuro";
  const forte = escuro ? (claro(acento) ? acento : mix(acento, "#ffffff", 0.35)) : claro(acento) ? tinta : acento;

  const lados = vindos.slice(0, 2);
  if (lados.length < 2 || !relogio) return null;
  const r: Relogio = { de: relogio.inicio, ate: relogio.fim, em: correEm, fim: paraEm };

  /* ---- a folha: dois lados e a faixa do meio, que abre para a pergunta e para a frase do fim ---- */
  const [x0, x1, y0] = [margem.left, W - margem.right, margem.top];
  const y1 = H - (deitado ? 128 : margem.bottom + 34);
  const some = Math.max(0.2, r.em - 0.75);
  const pergunta = titulo ? 1 - passa(t, some, 0.7, "meio") : 0;
  const fechou = fecho ? passa(t, fecho.em, 0.7, "meio") : 0;
  const abre = Math.max(pergunta, fechou);
  const faixa = deitado ? 600 : 380;
  const aberta = faixa * abre;
  const meio = deitado ? W / 2 : (y0 + y1) / 2;
  const [w, h] = deitado ? [W / 2 - 56 - x0, y1 - y0] : [x1 - x0, (y1 - y0) / 2 - 52];
  const enc = deitado ? 1 - Math.max(0, aberta / 2 - 30) / w : 1 - Math.max(0, aberta / 2 - 22) / h;

  const vale = valeNaPilha(lados);
  const maior = Math.max(...lados.map(l => l.total), 1e-9);
  const escrito = (v: number) => v.toLocaleString(lingua, { maximumFractionDigits: 1 });
  // a coluna do nome, do número e da pilha; o boneco fica com o resto
  const col = w * (deitado ? 0.36 : 0.46);
  const esc = Math.min((w - col) / LARGO, (h * 0.74) / 100);
  const grande = deitado ? 168 : 176;
  // os algarismos têm todos a mesma largura: é ela que conta
  // o "R$" e o "min" são menores: quem se lê de longe é o número
  const largo = (l: Lado, v: number, corpo: number) => larguraDe(escrito(v).replace(/\d/g, "0"), corpo, pilha) + larguraDe(`${l.prefixo ?? ""}${l.sufixo ?? ""}`, corpo * UNIDADE, pilha);
  const corpoMax = Math.min(grande, ...lados.map(l => (w * (deitado ? 0.72 : 0.56) - 90) / Math.max(1, largo(l, l.total, 1))));
  const nomes = lados.map(l => caber(l.nome, pilha, deitado ? w * 0.7 : w * 0.56, deitado ? 2 : 1, 50, 30));
  const altoNome = Math.max(...nomes.map(n => n.linhas.length * n.corpo * 1.08));
  const yNumero = altoNome + 24;
  const yRotulo = yNumero + corpoMax * 0.96 + 34;
  const yPilha = yRotulo + 58;
  const nPilha = lados.map(l => naPilha(l.total, vale));
  const tam = tamanhoDaPilha(Math.max(...nPilha), col, h - yPilha, deitado ? 92 : 84);

  const lado = (l: Lado, i: number) => {
    const espelho = deitado && i === 1;
    const cor = l.destaque ? acento : mix(tinta, papel, 0.55);
    const cores: Cores = { tinta, papel, cor };
    const vezes = vezesDoLado(l);
    const n = somouEm(t, l, r);
    const parte = contaEm(t, l, r) / maior;
    const corpo = corpoMax * (0.62 + 0.38 * parte);
    const valor = contaEm(t, l, r);
    const larguraNumero = largo(l, valor, corpo);
    const ultimo = n > 0 ? t - segundoDaSoma(n, l, r) : 9;
    const soco = n > 0 && t < r.fim + 0.4 ? Math.max(0, 1 - ultimo / 0.22) : 0;
    // o gesto: a mão sobe um pouco antes de cada coisa sair
    let g = 0;
    for (let j = 1; j <= nPilha[i]!; j++) { const u = t - segundoDe(j / nPilha[i]!, r); if (u > -0.18 && u < 0.35) g = Math.max(g, u < 0 ? 1 + u / 0.18 : 1 - u / 0.35); }
    const X = (x: number) => (espelho ? w - x : x);
    const pe = { x: w - 61 * esc, y: h };
    const festa = l.destaque ? passa(t, r.fim + 0.15, 0.45, "saida") : 0;
    const circulo = l.destaque ? passa(t, r.fim + 0.2, 0.7, "meio") : 0;
    const alinha = espelho ? { right: 0, textAlign: "right" as const } : { left: 0 };
    const Desenho = COISAS[l.coisa ?? ""] ?? COISAS.post!;
    const origem = deitado ? `${espelho ? "100%" : "0%"} 62%` : `50% ${i ? "100%" : "0%"}`;
    const passo = l.passo && l.passo > 0 ? l.passo : 1;
    const marco = marcos.filter(m => m.lado === i + 1).map(m => ({ ...m, s: segundoDe(clamp01((m.quando - (r.de ?? 0)) / (r.ate - (r.de ?? 0))), r) })).filter(m => t >= m.s).at(-1);
    const oMarco = marco ? passa(t, marco.s, 0.35, "mola") * (1 - passa(t, Math.min(marco.s + 1.7, fecho?.em ?? Infinity), 0.25, "entrada")) : 0;
    // com a mão no alto, o aviso é estreito e fica do outro lado dela
    const noAlto = l.pose === "grava" || l.pose === "treina";
    const balao = marco && caber(marco.texto, pilha, noAlto ? 220 : 310, 2, 36, 26, 700);
    const cx = { x: X(larguraNumero / 2), y: yNumero + corpoMax * 0.96 - corpo * 0.38 };
    const [rx, ry] = [larguraNumero / 2 + 32, corpo * 0.42 + 24];
    const risco = `M${Array.from({ length: 41 }, (_, q) => { const a = -2.5 + (q / 40) * 6.9; const f = 1 + 0.035 * Math.sin(a * 2.3 + 1) + q * 0.0014; return `${(cx.x + Math.cos(a) * rx * f).toFixed(1)} ${(cx.y + Math.sin(a) * ry * f).toFixed(1)}`; }).join("L")}`;
    return (
      <div key={i} style={{ position: "absolute", left: deitado && i ? W / 2 + 56 : x0, top: deitado || !i ? y0 : meio + 52, width: w, height: h, transformOrigin: origem, transform: `scale(${enc.toFixed(5)})` }}>
        <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }} color={tinta}>
          <ellipse cx={X(pe.x)} cy={h + 5} rx={58 * esc} ry={9} fill={tinta} opacity={0.09} />
          <g transform={`translate(${X(pe.x)} ${pe.y}) scale(${espelho ? -esc : esc} ${esc})`}><Boneco pose={l.pose} t={t + i * 0.7} g={g} festa={festa} espelho={espelho} {...cores} /></g>
          {/* a pilha: cada coisa sai da mão dele, faz um arco e fica */}
          {Array.from({ length: nPilha[i]! }, (_, j) => {
            const s = segundoDe((j + 1) / nPilha[i]!, r);
            const u = clamp01((t - s) / 0.6);
            if (t < s) return null;
            const mao = maoDe(l.pose, s + i * 0.7);
            const fim = lugarNaPilha(j, tam, col);
            const para = { x: fim.x, y: h - fim.y };
            const de = { x: pe.x + mao.x * esc, y: pe.y + mao.y * esc - 20 };
            const p = u * u * (3 - 2 * u);
            const x = de.x + (para.x - de.x) * p;
            const y = de.y + (para.y - de.y) * p * p - Math.sin(p * Math.PI) * h * 0.09;
            const giro = (sorte(j * 3.1 + i * 7) - 0.5) * 16 + (1 - p) * (sorte(j + 4) > 0.5 ? 200 : -200);
            const e = (tam / 100) * 0.94 * (0.45 + 0.55 * Math.min(1, u * 2.2));
            return <g key={j} transform={`translate(${X(x).toFixed(1)} ${y.toFixed(1)}) rotate(${giro.toFixed(1)}) scale(${e.toFixed(4)})`}>{l.imagem ? <foreignObject x={-50} y={-50} width={100} height={100}><Img src={arquivo(l.imagem)} style={{ width: 100, height: 100, objectFit: "contain" }} /></foreignObject> : <Desenho {...cores} />}</g>;
          })}
          {circulo > 0 && <><path d={risco} fill="none" stroke={forte} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - circulo} />{[-2.2, -1.75, -0.95, -0.45, 0.35].map((v, q) => { const a = espelho ? Math.PI - v : v; const o = passa(t, r.fim + 0.75 + q * 0.04, 0.25, "saida"); const [ca, sa] = [Math.cos(a), Math.sin(a)]; return <path key={q} d={`M${cx.x + ca * (rx + 24)} ${cx.y + sa * (ry + 20)}L${cx.x + ca * (rx + 24 + 24 * o)} ${cx.y + sa * (ry + 20 + 26 * o)}`} stroke={forte} strokeWidth={6} strokeLinecap="round" opacity={o} />; })}</>}
        </svg>
        <div style={{ position: "absolute", top: 0, ...alinha, fontSize: nomes[i]!.corpo, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.01em" }}><Linhas bloco={nomes[i]!} tinta={tinta} forte={forte} /></div>
        <div style={{ position: "absolute", top: yNumero, height: corpoMax, ...alinha, display: "flex", alignItems: "flex-end", whiteSpace: "nowrap", fontSize: corpo, fontWeight: 800, lineHeight: 0.84, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums", color: l.destaque ? forte : tinta }}><span style={{ transformOrigin: espelho ? "100% 100%" : "0% 100%", transform: `scale(${(1 + 0.05 * soco).toFixed(4)})` }}>{l.prefixo && <span style={{ fontSize: `${UNIDADE}em`, whiteSpace: "pre" }}>{l.prefixo}</span>}{escrito(valor)}{l.sufixo && <span style={{ fontSize: `${UNIDADE}em`, whiteSpace: "pre", letterSpacing: "-0.02em" }}>{l.sufixo}</span>}</span></div>
        {t < r.fim + 0.6 && Array.from({ length: Math.min(4, n, Math.max(1, Math.floor((corpoMax - 6) / 33))) }, (_, q) => {
          const u = t - segundoDaSoma(n - q, l, r);
          if (u > 0.8) return null;
          return <div key={n - q} style={{ position: "absolute", top: yNumero + corpoMax - 44 - q * 33 - Math.min(1, u / 0.8) * 16, ...(espelho ? { right: larguraNumero + 20 } : { left: larguraNumero + 20 }), fontSize: 28, fontWeight: 800, color: l.destaque ? forte : tinta, opacity: Math.min(1, (0.8 - u) * 3) }}>+{passo.toLocaleString(lingua)}</div>;
        })}
        {l.rotulo && <div style={{ position: "absolute", top: yRotulo, ...alinha, fontSize: 32, fontWeight: 600, opacity: 0.66, whiteSpace: "nowrap" }}>{l.rotulo}</div>}
        {balao && oMarco > 0.01 && <div style={{ position: "absolute", top: h - esc * 104 - balao.linhas.length * balao.corpo * 1.15 - 34, left: X(pe.x) - (w - col) / 2, width: w - col, display: "flex", justifyContent: !noAlto ? "center" : espelho ? "flex-start" : "flex-end" }}><div style={{ padding: "12px 22px", borderRadius: 22, background: l.destaque ? acento : tinta, color: l.destaque ? (claro(acento) ? "#15151a" : "#ffffff") : papel, fontSize: balao.corpo, fontWeight: 700, lineHeight: 1.15, textAlign: "center", transformOrigin: "50% 100%", transform: `scale(${oMarco.toFixed(4)})`, opacity: Math.min(1, oMarco * 2) }}><Linhas bloco={balao} tinta="inherit" forte="inherit" /></div></div>}
      </div>
    );
  };

  const assina = assinaEm === undefined ? 0 : passa(t, assinaEm, 0.8, "expo");
  const texto = (s: string, max: number) => caber(s, pilha, deitado ? faixa - 80 : x1 - x0, max, deitado ? 76 : 88, 40);
  const [tit, fim] = [texto(titulo, deitado ? 5 : 3), fecho && texto(fecho.texto, deitado ? 5 : 3)];
  const dito = fechou > 0 ? fim : tit;
  const regra = mix(papel, tinta, 0.16);
  const pe = fonte ? caber(/^(fonte|conta):/i.test(fonte) ? fonte : `Fonte: ${fonte}`, pilha, x1 - x0, 2, 26, 22, 500) : null;
  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);
  const chaoFim = logo_ ? "#ffffff" : acento;
  const vencedor = lados.findIndex(l => l.destaque);
  const luz = mix(papel, acento, escuro ? 0.14 : 0.08);

  return (
    <TelaCheia em={em} ate={ate} style={{ background: papel }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha, color: tinta }}>
        {vencedor >= 0 && <div style={{ position: "absolute", background: luz, ...(deitado ? { top: 0, bottom: 0, ...(vencedor ? { left: meio + aberta / 2, right: 0 } : { left: 0, right: W - meio + aberta / 2 }) } : { left: 0, right: 0, ...(vencedor ? { top: meio + aberta / 2, bottom: 0 } : { top: 0, bottom: H - meio + aberta / 2 }) }) }} />}
        {[-1, 1].map(s => <div key={s} style={{ position: "absolute", background: regra, ...(deitado ? { left: meio + (s * aberta) / 2 - 1.5, top: 0, bottom: 0, width: 3 } : { top: meio + (s * aberta) / 2 - 1.5, left: 0, right: 0, height: 3 }) }} />)}
        {lados.map(lado)}
        {dito && abre > 0.4 && (
          <div style={{ position: "absolute", ...(deitado ? { left: meio - faixa / 2, width: faixa, top: 0, height: H } : { left: x0, width: x1 - x0, top: meio - faixa / 2, height: faixa }), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: dito.corpo, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.025em", opacity: clamp01((abre - 0.4) / 0.4), transform: `scale(${(0.9 + 0.1 * abre).toFixed(4)})` }}><div><Linhas bloco={dito} tinta={tinta} forte={forte} /></div></div>
        )}
        {abre < 0.5 && (
          <div style={{ position: "absolute", left: deitado ? meio : W / 2, top: deitado ? y0 + 34 : meio, transform: `translate(-50%, -50%) scale(${(1 - abre).toFixed(4)})`, opacity: 1 - abre * 2, display: "flex", alignItems: "center", gap: 18, height: 74, padding: "0 32px", borderRadius: 40, background: papel, border: `4px solid ${tinta}`, fontSize: 34, fontWeight: 800, whiteSpace: "nowrap" }}>
            <span>VS</span><span style={{ width: 3, height: 32, background: tinta, opacity: 0.35 }} />
            <span style={{ fontVariantNumeric: "tabular-nums", textTransform: "uppercase", letterSpacing: "0.04em" }}>{relogio.nome ?? "Dia"} {marcaDe(t, r)}</span>
          </div>
        )}
        {pe && <div style={{ position: "absolute", left: x0, top: y1 + (deitado ? 42 : 34), fontSize: pe.corpo, fontWeight: 500, lineHeight: 1.3, opacity: 0.68 }}><Linhas bloco={pe} tinta={tinta} forte={tinta} /></div>}
        {/* o círculo da marca cresce do meio e vira o fundo da assinatura */}
        {assina > 0 && <div style={{ position: "absolute", left: W / 2, top: H / 2, width: Math.hypot(W, H) * 1.05, height: Math.hypot(W, H) * 1.05, borderRadius: "50%", background: chaoFim, transform: `translate(-50%, -50%) scale(${assina.toFixed(4)})` }} />}
        {assinaEm !== undefined && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.5} W={W} H={H} pilha={pilha} tinta={claro(chaoFim) ? "#15151a" : "#ffffff"} />}
      </div>
    </TelaCheia>
  );
};
