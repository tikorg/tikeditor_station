import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp01, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { ChaoDoComputador, coresDaCena, coresDoChip, IconeDoPrograma, saida3, tempo, useQuadro, type CorDoChip, type Programa } from "../computador";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { deriva, Mundo, type Vista } from "../motion";
import { TelaCheia } from "../pecas_do_cartao";

/* ÁRVORE (2026-12-07): um trabalho dividido em etapas e passos, com o check um por um. Começa de perto no cartão
   da raiz (o programa, o nome, o rótulo); a câmera recua e da raiz desce uma linha que abre nos ramos; as colunas
   descem do desfoque em cascata, cada uma com o título, o ícone e os passos; as linhas acendem da raiz até as
   colunas; e cada passo ganha o check na cor da coluna, um depois do outro, no segundo em que a fala o diz.
   Deitado as colunas ficam lado a lado; em pé, uma embaixo da outra, com a câmera descendo atrás do check.

   Medido quadro a quadro (30 fps) num vídeo de referência: o recuo em ~0,6 s; as colunas descem 0,4–1,2 s em
   cascata; as linhas acendem 1,4–1,6 s; os checks a ~0,2 s um do outro na mesma coluna e ~0,4 s entre colunas. */

export type ColunaDaArvore = { titulo: string; cor?: CorDoChip; icone?: IconeDaBiblioteca };
export type PassoDaArvore = { texto: string; icone?: IconeDaBiblioteca; coluna: number; em?: number };

export type ArvoreProps = TelaBase & {
  /** o programa: o ícone na raiz (o logo é uma imagem do projeto) */
  programa?: Programa;
  /** o chão: "escuro" (padrão) ou "claro" */
  chao?: "escuro" | "claro";
  /** a raiz: o título (o nome do trabalho) e o rótulo pequeno no canto ("SKILL.md") */
  raiz?: { titulo?: string; rotulo?: string };
  /** o número grande ao lado ("1") (opcional) */
  numero?: string;
  /** a contagem ao lado ("9 passos") (opcional) */
  total?: string;
  /** as etapas, da esquerda para a direita (2 a 4) */
  colunas?: ColunaDaArvore[];
  /** os passos, na ordem: o texto, o ícone, a coluna (a partir de 1) e o segundo do check */
  passos?: PassoDaArvore[];
  /** o segundo em que a câmera recua e a árvore abre; sem ele, 0,2 s depois de a tela entrar */
  abreEm?: number;
  /** o segundo do 1º check dos passos sem `em`; sem ele, 1,6 s depois de abrir */
  confereEm?: number;
};

const CORES_PADRAO: CorDoChip[] = ["azul", "verde", "roxo", "amarelo"];

export const Arvore: React.FC<ArvoreProps> = ({ em, ate, programa, chao = "escuro", raiz = {}, numero, total, colunas = [], passos = [], abreEm, confereEm }) => {
  const frame = useCurrentFrame();
  const q = useQuadro();
  const { W, H, k, deitado, livre, meio } = q;
  const t = frame / FPS;
  const cena = coresDaCena(chao);
  const cols = colunas.slice(0, 4);
  const n = Math.max(1, cols.length);
  const abre = tempo(abreEm) ? abreEm : em + 0.2;
  const confere = tempo(confereEm) ? confereEm : abre + 1.6;

  // os passos de cada coluna, e quando cada um ganha o check
  const porColuna = cols.map(() => [] as { passo: PassoDaArvore; n: number; em: number }[]);
  let seq = confere;
  let antes = -1;
  passos.forEach((p, i) => {
    const ci = Math.min(n - 1, Math.max(0, Math.round(p.coluna) - 1));
    if (antes >= 0) seq += ci === antes ? 0.2 : 0.4;
    antes = ci;
    porColuna[ci]?.push({ passo: p, n: i + 1, em: tempo(p.em) ? p.em : seq });
  });

  // ---- o desenho (px do mundo)
  const corpo = deitado ? 27 : 30;
  const stepH = corpo * 2.6;
  const headH = corpo * 2.6;
  const gap = corpo * 0.45;
  const raizW = deitado ? 500 : 640;
  const raizH = deitado ? 142 : 170;
  const colW = deitado ? Math.min(480, (livre.w * 0.86 - (n - 1) * 40) / n) : Math.min(820, livre.w - 110);
  const altura = (i: number) => headH + (porColuna[i]?.length ?? 0) * (stepH + gap);
  const raizPos = { x: meio.x - raizW / 2 + (deitado ? 0 : 40), y: deitado ? livre.y + 40 : livre.y + 50 };
  const raizFundo = raizPos.y + raizH;
  const xs: number[] = [];
  const ys: number[] = [];
  if (deitado) {
    const largura = n * colW + (n - 1) * 40;
    const x0 = meio.x - largura / 2 + (numero || total ? 70 : 0);
    cols.forEach((_, i) => (xs.push(x0 + i * (colW + 40)), ys.push(raizFundo + 130)));
  } else {
    let y = raizFundo + 90;
    cols.forEach((_, i) => (xs.push(meio.x - colW / 2 + 40), ys.push(y), (y += altura(i) + 56)));
  }
  const tronco = deitado ? meio.x : xs[0]! - 46;
  const fimDaArvore = deitado ? Math.max(...cols.map((_, i) => ys[i]! + altura(i))) : (ys.at(-1) ?? raizFundo) + altura(n - 1);

  // ---- a câmera: de perto na raiz; recua para a árvore inteira; em pé, desce atrás do check
  const perto: Vista = { x: raizPos.x + raizW / 2, y: raizPos.y + raizH / 2, escala: deitado ? 2.1 : 1.45 };
  // a árvore inteira (deitado); em pé, a largura da coluna manda e o alto fica no quadro
  const inteira: Vista = (() => {
    const topo = raizPos.y - 30;
    const h = fimDaArvore - topo + 40;
    const escala = deitado ? Math.min(1, (livre.h * 0.96) / h) : Math.min(1, (livre.w * 0.98) / (colW + 140));
    return { x: meio.x, y: topo + Math.min(h, (livre.h * 0.96) / escala) / 2, escala };
  })();
  const recua = saida3((t - abre) / 0.65);
  let vista: Vista = { x: perto.x + (inteira.x - perto.x) * recua, y: perto.y + (inteira.y - perto.y) * recua, escala: Math.exp(Math.log(perto.escala) + (Math.log(inteira.escala) - Math.log(perto.escala)) * recua) };
  if (!deitado && n > 0) {
    // em pé: a câmera vai para a coluna do check de agora (a média suave dos centros, pesada pelo tempo)
    let alvo = inteira.y;
    cols.forEach((_, i) => {
      const comeca = porColuna[i]?.[0]?.em ?? confere;
      const p = saida3((t - (comeca - 0.35)) / 0.5);
      if (p > 0) alvo = alvo + (ys[i]! + altura(i) / 2 - alvo) * p;
    });
    const zoom = Math.min(1.12, (livre.h * 0.85) / Math.max(1, Math.max(...cols.map((_, i) => altura(i))) + 120));
    const segue = saida3((t - (confere - 0.4)) / 0.5);
    vista = { x: vista.x, y: vista.y + (alvo - vista.y) * segue, escala: vista.escala * (1 + (Math.max(1, zoom / vista.escala) - 1) * segue) };
    // depois do último check, a árvore toda no quadro quando ela ainda se lê inteira (o Feed); nunca um pedaço da raiz
    const topo = raizPos.y - 30;
    const h = fimDaArvore + 40 - topo;
    const toda = Math.min(1, (livre.w * 0.98) / (colW + 140), (livre.h * 0.96) / h);
    if (toda >= 0.7) {
      const ultimo = Math.max(confere, ...porColuna.flat().map((p) => p.em));
      const volta = saida3((t - (ultimo + 0.45)) / 0.7);
      const alvoTodo = { y: topo + h / 2 - (livre.y + livre.h / 2 - H / 2) / toda, escala: toda };
      vista = { x: vista.x, y: vista.y + (alvoTodo.y - vista.y) * volta, escala: Math.exp(Math.log(vista.escala) + (Math.log(alvoTodo.escala) - Math.log(vista.escala)) * volta) };
    }
  }
  if (!deitado) {
    // em pé, nunca um pedaço vazio em cima ou embaixo da árvore quando ela é maior que o quadro (o pé não sobe do
    // fim da área livre, o alto não desce do começo dela); menor que o quadro, no meio
    const e = vista.escala;
    const minimo = raizPos.y - 30 + (H / 2 - livre.y) / e;
    const maximo = fimDaArvore + 40 - (livre.y + livre.h - H / 2) / e;
    const preso = minimo <= maximo ? Math.min(maximo, Math.max(minimo, vista.y)) : (minimo + maximo) / 2;
    vista = { ...vista, y: vista.y + (preso - vista.y) * recua };
  }
  const d = deriva(t - em, 0.35);
  vista = { ...vista, x: vista.x - (t - em) * 5, y: vista.y + d.y, rx: d.rx, ry: d.ry, escala: vista.escala * (1 + 0.025 * clamp01((t - em) / Math.max(0.5, ate - em))) };
  const andando = recua > 0.03 && recua < 0.97;

  // ---- as linhas: da raiz a cada coluna, e a luz que corre nelas
  const acende = (i: number) => saida3((t - (abre + 1.2 + i * 0.06)) / 0.4);
  const caminho = (i: number) => (deitado ? `M${tronco} ${raizFundo}V${raizFundo + 65}H${xs[i]! + colW / 2}V${ys[i]!}` : `M${tronco} ${raizFundo}V${ys[i]! + headH / 2}H${xs[i]!}`);
  const linhaCinza = chao === "escuro" ? "rgba(255,255,255,.18)" : "rgba(23,21,29,.18)";
  const desce = saida3((t - (abre + 0.25)) / 0.45);
  const vemRaiz = saida3((t - em) / 0.25);

  return (
    <TelaCheia em={em} ate={ate} style={{ background: cena.chao, overflow: "hidden" }}>
      <ChaoDoComputador tom={chao} />
      <Mundo largura={W} altura={H} quadro={{ w: q.layout.width, h: q.layout.height }} k={k} vista={vista} andando={andando}>
        {/* as linhas */}
        <svg width={W} height={Math.max(H, fimDaArvore + 200)} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {cols.map((_, i) => (
            <g key={i}>
              <path d={caminho(i)} pathLength={1} fill="none" stroke={linhaCinza} strokeWidth={3} strokeLinejoin="round" strokeDasharray={`${desce} 2`} />
              {acende(i) > 0 && <path d={caminho(i)} pathLength={1} fill="none" stroke={c.accent} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${acende(i)} 2`} style={{ filter: `drop-shadow(0 0 6px ${alpha(c.accent, 0.85)})` }} />}
            </g>
          ))}
        </svg>

        {/* a raiz */}
        <div style={{ position: "absolute", left: raizPos.x, top: raizPos.y, width: raizW, height: raizH, borderRadius: 24, background: `linear-gradient(160deg, ${alpha(mix(c.accent, "#ffffff", 0.2), 0.32)}, ${alpha(c.accent, 0.14)})`, boxShadow: `0 0 0 1.5px ${alpha(c.accent, 0.55)}, 0 24px 60px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.18)`, display: "flex", alignItems: "center", gap: raizH * 0.16, padding: `0 ${raizH * 0.22}px`, boxSizing: "border-box", fontFamily: fonts.display, color: cena.tinta, opacity: vemRaiz, transform: `scale(${0.94 + 0.06 * vemRaiz})`, overflow: "hidden" }}>
          <IconeDoPrograma programa={programa} tamanho={raizH * 0.56} />
          <Pedaco id="raiz" style={{ fontWeight: 800, fontSize: raizH * 0.22, lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{raiz.titulo ?? programa?.nome ?? ""}</Pedaco>
          {raiz.rotulo && <div style={{ position: "absolute", right: raizH * 0.14, top: raizH * 0.1, fontFamily: fonts.text, fontWeight: 600, fontSize: raizH * 0.1, color: cena.suave, letterSpacing: "0.04em" }}>{raiz.rotulo}</div>}
          <div style={{ position: "absolute", left: raizH * 0.22, right: raizH * 0.22, bottom: raizH * 0.1, height: Math.max(4, raizH * 0.04), borderRadius: 99, background: c.accent, boxShadow: `0 0 12px ${alpha(c.accent, 0.8)}` }} />
        </div>

        {/* o número grande e a contagem */}
        {(numero || total) && (
          <div style={{ position: "absolute", left: deitado ? livre.x + 10 : raizPos.x - 120, top: deitado ? (ys[0] ?? raizFundo) : raizPos.y, width: deitado ? (xs[0] ?? 0) - livre.x - 40 : 100, fontFamily: fonts.display, color: cena.tinta, opacity: desce }}>
            {numero && <div style={{ fontWeight: 800, fontSize: deitado ? 120 : 110, lineHeight: 1, color: alpha(cena.tinta, 0.9) }}>{numero}</div>}
            {total && deitado && <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: corpo * 0.75, letterSpacing: "0.12em", color: cena.suave, marginTop: 10, textTransform: "uppercase" }}>{total}</div>}
          </div>
        )}

        {/* as colunas */}
        {cols.map((col, i) => {
          const cor = coresDoChip(col.cor ?? CORES_PADRAO[i % CORES_PADRAO.length]);
          const vem = saida3((t - (abre + 0.35 + i * 0.18)) / 0.5);
          if (vem <= 0) return null;
          return (
            <div key={i} style={{ position: "absolute", left: xs[i], top: ys[i], width: colW, opacity: vem, transform: `translateY(${(1 - vem) * -40}px)`, filter: vem < 1 ? `blur(${(1 - vem) * 14}px)` : undefined, fontFamily: fonts.text, color: cena.tinta }}>
              <div style={{ height: headH, display: "flex", alignItems: "center", gap: corpo * 0.5, padding: `0 ${corpo * 0.5}px`, borderRadius: corpo * 0.6, background: chao === "escuro" ? "rgba(255,255,255,.05)" : "#ffffff", boxShadow: `0 0 0 1.5px ${cena.linha}` }}>
                <span style={{ width: corpo * 1.6, height: corpo * 1.6, borderRadius: corpo * 0.45, background: cor.fundo, display: "grid", placeItems: "center", flex: "none" }}>
                  {col.icone && Object.hasOwn(ICONES, col.icone) && <Icone nome={col.icone} tamanho={corpo * 0.95} cor={cor.tinta} traco={2.4} />}
                </span>
                <Pedaco id={`colunas.${i}`} como="span" style={{ flex: 1, fontWeight: 700, fontSize: corpo * 0.95, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{col.titulo}</Pedaco>
                <span style={{ color: cena.suave, fontWeight: 800, letterSpacing: "0.1em" }}>··</span>
              </div>
              {(porColuna[i] ?? []).map((p, j) => {
                const ok = clamp01((t - p.em) / 0.15);
                const bate = spr(frame, Math.round(p.em * FPS), SPRINGS.pop);
                return (
                  <div key={j} style={{ marginTop: gap, height: stepH, display: "flex", alignItems: "center", gap: corpo * 0.55, padding: `0 ${corpo * 0.55}px`, borderRadius: corpo * 0.55, background: ok > 0 ? mix(chao === "escuro" ? "#1b1a20" : "#ffffff", cor.fundo, 0.12 * ok) : chao === "escuro" ? "rgba(255,255,255,.035)" : "rgba(255,255,255,.75)", boxShadow: `0 0 0 ${1.5 + ok}px ${ok > 0 ? alpha(cor.fundo, 0.3 + 0.6 * ok) : cena.linha}` }}>
                    <span style={{ width: corpo * 1.35, height: corpo * 1.35, borderRadius: 99, flex: "none", display: "grid", placeItems: "center", background: ok > 0.5 ? cor.fundo : "transparent", boxShadow: `inset 0 0 0 2px ${ok > 0.5 ? cor.fundo : cena.suave}`, fontWeight: 700, fontSize: corpo * 0.7, color: cena.suave, transform: `scale(${ok > 0 ? 0.85 + 0.15 * bate : 1})` }}>
                      {ok > 0.5 ? <Icone nome="check" tamanho={corpo * 0.85} cor={cor.tinta} traco={3} /> : p.n}
                    </span>
                    <Pedaco id={`passos.${p.n - 1}`} como="span" style={{ flex: 1, fontSize: corpo * 0.85, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.passo.texto}</Pedaco>
                    {p.passo.icone && Object.hasOwn(ICONES, p.passo.icone) && <Icone nome={p.passo.icone} tamanho={corpo * 0.95} cor={ok > 0.5 ? cor.fundo : cena.suave} traco={2.2} />}
                  </div>
                );
              })}
            </div>
          );
        })}
      </Mundo>
    </TelaCheia>
  );
};
