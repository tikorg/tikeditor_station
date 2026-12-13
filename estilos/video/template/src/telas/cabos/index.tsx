import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp01, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import type { TelaBase } from "../base";
import { ChaoDoComputador, Chip, coresDaCena, IconeDoPrograma, larguraDoChip, saida3, tempo, useLetrasProntas, useQuadro, type CorDoChip, type Programa } from "../computador";
import type { IconeDaBiblioteca } from "../icones";
import { deriva, Mundo, type Vista } from "../motion";
import { TelaCheia } from "../pecas_do_cartao";

/* CABOS (2026-12-07): as coisas que o pedido junta (chips coloridos com ícone) ligadas por cabos ao programa. Os
   chips entram em fila, cada um com uma porta; o ícone do programa chega; de cada porta sai um cabo com o plugue na
   ponta, que se curva e converge num nó; do nó, um cabo só vai até o ícone e encaixa; a corrente na cor da marca
   corre dos chips ao nó e do nó ao ícone; e a pílula de pronto ("Conectado") nasce embaixo do ícone.

   Medido quadro a quadro (30 fps) num vídeo de referência: os chips a ~0,1 s um do outro; o ícone entra 0,2–0,6 s
   com a câmera indo para o lado; os cabos crescem em ~1 s até o nó, que pulsa; o cabo do nó ao ícone leva ~0,6 s e
   o encaixe acende um anel no ícone; a corrente leva ~0,6 s; a pílula nasce ~0,4 s depois. A cena desliza devagar
   até o fim (nada para). */

export type ChipDoCabo = { texto: string; cor?: CorDoChip; icone?: IconeDaBiblioteca };

export type CabosProps = TelaBase & {
  /** o programa: o nome, o logo (uma imagem do projeto) e a cor do ícone */
  programa?: Programa;
  /** o chão: "escuro" (padrão) ou "claro" */
  chao?: "escuro" | "claro";
  /** o que se liga ao programa: 2 a 6 chips, cada um com o texto, a cor e o ícone */
  chips?: ChipDoCabo[];
  /** o segundo em que os cabos começam a sair das portas; sem ele, 0,8 s depois de a tela entrar */
  ligaEm?: number;
  /** o segundo em que a corrente corre; sem ele, 2 s depois de os cabos começarem */
  correnteEm?: number;
  /** a pílula de pronto embaixo do ícone ("Conectado") (opcional) */
  pronto?: string;
  /** o segundo em que a pílula nasce; sem ele, 1 s depois da corrente */
  prontoEm?: number;
};

type P = { x: number; y: number };
/** Um ponto e a direção numa curva de Bézier cúbica. */
const bezier = (a: P, b: P, c2: P, d: P, t: number) => {
  const u = 1 - t;
  const ponto = { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c2.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c2.y + t * t * t * d.y };
  const dx = 3 * u * u * (b.x - a.x) + 6 * u * t * (c2.x - b.x) + 3 * t * t * (d.x - c2.x);
  const dy = 3 * u * u * (b.y - a.y) + 6 * u * t * (c2.y - b.y) + 3 * t * t * (d.y - c2.y);
  return { ...ponto, angulo: (Math.atan2(dy, dx) * 180) / Math.PI };
};

export const Cabos: React.FC<CabosProps> = ({ em, ate, programa, chao = "escuro", chips = [], ligaEm, correnteEm, pronto, prontoEm }) => {
  const frame = useCurrentFrame();
  const q = useQuadro();
  // a largura dos chips (as portas ficam na ponta deles) só com a letra carregada
  useLetrasProntas(fonts.text, 650);
  const { W, H, k, deitado, livre, meio } = q;
  const t = frame / FPS;
  const cena = coresDaCena(chao);
  const lista = chips.slice(0, 6);
  const n = Math.max(1, lista.length);

  const liga = tempo(ligaEm) ? ligaEm : em + 0.8;
  const corre = tempo(correnteEm) ? correnteEm : liga + 2;
  const fica = tempo(prontoEm) ? prontoEm : corre + 1;

  // ---- o desenho (px do mundo): deitado, chips à esquerda → nó → ícone à direita; em pé, chips em cima → nó → ícone embaixo
  const corpo = deitado ? 34 : 40;
  const passo = corpo * 2.45;
  const lado = deitado ? 210 : 220;
  const larguras = lista.map(ch => larguraDoChip(ch.texto, ch.icone, corpo));
  const maior = Math.max(corpo * 4, ...larguras);
  const colunaH = (n - 1) * passo;
  const porta = corpo * 0.36;
  const icone: P = deitado ? { x: livre.x + livre.w * 0.76, y: meio.y } : { x: meio.x, y: livre.y + livre.h * 0.8 };
  // a coluna dos chips alinhada pela direita (as portas numa reta)
  const direita = deitado ? livre.x + livre.w * 0.3 : meio.x + maior / 2 - corpo;
  // em pé o nó fica embaixo das portas, um pouco à direita: os cabos descem sem voltar por cima dos chips
  const no: P = deitado ? { x: livre.x + livre.w * 0.53, y: meio.y } : { x: direita + porta * 1.6 + 70, y: livre.y + livre.h * 0.56 };
  const topo = deitado ? meio.y - colunaH / 2 : livre.y + livre.h * 0.1;
  const portas: P[] = lista.map((_, i) => ({ x: direita + porta * 1.6, y: topo + i * passo }));

  // ---- os tempos de cada coisa
  const entraChip = (i: number) => spr(frame, Math.round((em + 0.05 + i * 0.1) * FPS), SPRINGS.pop);
  const iconeVem = spr(frame, Math.round((em + 0.3) * FPS), SPRINGS.pop);
  const cresce = (i: number) => saida3((t - (liga + i * 0.08)) / 0.9);
  const pulsoDoNo = clamp01((t - (liga + 0.95)) / 0.3);
  const vaiAoIcone = saida3((t - (liga + 1.2)) / 0.6);
  const encaixe = clamp01((t - (liga + 1.8)) / 0.3);
  const corrente = (i: number) => saida3((t - (corre + i * 0.05)) / 0.4);
  const correnteFinal = saida3((t - (corre + 0.4)) / 0.25);
  const pilula = pronto ? spr(frame, Math.round(fica * FPS), SPRINGS.pop) : 0;

  // ---- a câmera: começa nos chips, vai para o desenho inteiro quando o ícone chega, e desliza devagar até o fim
  const tudo: Vista = { x: deitado ? (direita - maior + icone.x + lado / 2) / 2 : meio.x, y: deitado ? meio.y : (topo + icone.y + lado / 2) / 2, escala: 1 };
  const nosChips: Vista = { x: deitado ? direita - maior / 2 : meio.x, y: deitado ? meio.y : topo + colunaH / 2, escala: deitado ? 1.25 : 1.15 };
  const p = saida3((t - (em + 0.15)) / 0.5);
  const s0 = Math.exp(Math.log(nosChips.escala) + (Math.log(tudo.escala) - Math.log(nosChips.escala)) * p);
  const desliza = (t - em) * (deitado ? 10 : 6);
  const d = deriva(t - em, 0.4);
  const vista: Vista = { x: nosChips.x + (tudo.x - nosChips.x) * p + desliza, y: nosChips.y + (tudo.y - nosChips.y) * p + d.y, escala: s0 * (1 + 0.03 * clamp01((t - em) / Math.max(0.5, ate - em))), rx: d.rx, ry: d.ry };
  const andando = p > 0.02 && p < 0.98;

  // ---- os cabos: Bézier da porta ao nó (deitado: saem e chegam de lado; em pé: saem de lado e descem)
  const curva = (a: P): [P, P, P, P] => (deitado ? [a, { x: a.x + 200, y: a.y }, { x: no.x - 220, y: no.y }, no] : [a, { x: a.x + 90, y: a.y }, { x: no.x, y: no.y - 220 }, no]);
  const doNo: [P, P, P, P] = deitado ? [no, { x: no.x + 120, y: no.y }, { x: icone.x - lado / 2 - 120, y: icone.y }, { x: icone.x - lado / 2 - 6, y: icone.y }] : [no, { x: no.x, y: no.y + 90 }, { x: icone.x, y: icone.y - lado / 2 - 90 }, { x: icone.x, y: icone.y - lado / 2 - 6 }];
  const caminho = ([a, b, c2, d2]: [P, P, P, P]) => `M${a.x} ${a.y}C${b.x} ${b.y} ${c2.x} ${c2.y} ${d2.x} ${d2.y}`;
  const cinza = chao === "escuro" ? "rgba(255,255,255,.28)" : "rgba(23,21,29,.25)";
  const luz = mix(c.accent, "#ffffff", 0.15);
  const grosso = deitado ? 4 : 5;

  // o plugue na ponta de um cabo que cresce
  const plugue = (chave: string, curvaDele: [P, P, P, P], q2: number, aceso: number) => {
    if (q2 <= 0 || q2 >= 1) return null;
    const b = bezier(...curvaDele, q2);
    return <div key={chave} style={{ position: "absolute", left: b.x - 13, top: b.y - 7, width: 26, height: 14, borderRadius: 5, background: aceso > 0.5 ? luz : chao === "escuro" ? "#c9c7d1" : "#5e5b67", transform: `rotate(${b.angulo}deg)`, boxShadow: "0 3px 8px rgba(0,0,0,.35)" }} />;
  };

  return (
    <TelaCheia em={em} ate={ate} style={{ background: cena.chao, overflow: "hidden" }}>
      <ChaoDoComputador tom={chao} />
      <Mundo largura={W} altura={H} quadro={{ w: q.layout.width, h: q.layout.height }} k={k} vista={vista} andando={andando}>
        {/* os cabos: o cinza que cresce e, por cima, a corrente */}
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {portas.map((a, i) => {
            const cv = curva(a);
            return (
              <g key={i}>
                <path d={caminho(cv)} pathLength={1} fill="none" stroke={cinza} strokeWidth={grosso} strokeLinecap="round" strokeDasharray={`${cresce(i)} 2`} />
                {corrente(i) > 0 && <path d={caminho(cv)} pathLength={1} fill="none" stroke={luz} strokeWidth={grosso + 1} strokeLinecap="round" strokeDasharray={`${corrente(i)} 2`} style={{ filter: `drop-shadow(0 0 6px ${alpha(c.accent, 0.9)})` }} />}
              </g>
            );
          })}
          <path d={caminho(doNo)} pathLength={1} fill="none" stroke={cinza} strokeWidth={grosso + 2} strokeLinecap="round" strokeDasharray={`${vaiAoIcone} 2`} />
          {correnteFinal > 0 && <path d={caminho(doNo)} pathLength={1} fill="none" stroke={luz} strokeWidth={grosso + 3} strokeLinecap="round" strokeDasharray={`${correnteFinal} 2`} style={{ filter: `drop-shadow(0 0 8px ${alpha(c.accent, 0.9)})` }} />}
        </svg>
        {/* os plugues nas pontas, enquanto os cabos crescem */}
        {portas.map((a, i) => plugue(`p${i}`, curva(a), cresce(i), corrente(i)))}
        {plugue("no", doNo, vaiAoIcone, correnteFinal)}

        {/* o nó */}
        {pulsoDoNo > 0 && (
          <>
            <div style={{ position: "absolute", left: no.x - 40, top: no.y - 40, width: 80, height: 80, borderRadius: 99, border: `3px solid ${alpha(c.accent, 0.8 * (1 - pulsoDoNo))}`, transform: `scale(${0.4 + 0.9 * pulsoDoNo})` }} />
            <div style={{ position: "absolute", left: no.x - 13, top: no.y - 13, width: 26, height: 26, borderRadius: 99, background: c.accent, boxShadow: `0 0 0 6px ${alpha(c.accent, 0.25)}, 0 0 24px ${alpha(c.accent, 0.8)}`, transform: `scale(${Math.min(1, pulsoDoNo * 3)})` }} />
          </>
        )}

        {/* os chips com as portas */}
        {lista.map((ch, i) => {
          const e = entraChip(i);
          if (e <= 0) return null;
          return (
            <div key={i} style={{ position: "absolute", left: direita - larguras[i]!, top: topo + i * passo - corpo * 0.81, display: "flex", alignItems: "center", transform: `scale(${e})`, transformOrigin: "100% 50%", opacity: Math.min(1, e * 2) }}>
              <Chip texto={ch.texto} icone={ch.icone} cor={ch.cor} corpo={corpo} />
              <div style={{ position: "absolute", left: larguras[i]! + porta * 0.6, top: corpo * 0.81 - porta, width: porta * 2, height: porta * 2, borderRadius: 99, boxSizing: "border-box", border: `${Math.max(3, corpo * 0.1)}px solid ${corrente(i) > 0.05 ? luz : cena.suave}`, background: corrente(i) > 0.05 ? alpha(c.accent, 0.35) : "transparent" }} />
            </div>
          );
        })}

        {/* o ícone do programa, o anel do encaixe e a pílula */}
        <div style={{ position: "absolute", left: icone.x - lado / 2, top: icone.y - lado / 2, transform: `translateX(${(1 - iconeVem) * (deitado ? 160 : 0)}px) translateY(${(1 - iconeVem) * (deitado ? 0 : 120)}px) scale(${0.6 + 0.4 * iconeVem})`, opacity: Math.min(1, iconeVem * 2) }}>
          {encaixe > 0 && encaixe < 1 && <div style={{ position: "absolute", inset: 0, borderRadius: lado * 0.26, boxShadow: `0 0 0 ${lado * 0.05}px ${alpha(c.accent, 0.85 * (1 - encaixe))}, 0 0 ${lado * 0.5}px ${alpha(c.accent, 0.6 * (1 - encaixe))}`, transform: `scale(${1 + 0.5 * encaixe})` }} />}
          <IconeDoPrograma programa={programa} tamanho={lado} brilho={0.45 * correnteFinal} />
        </div>
        {pronto && pilula > 0 && (
          <div style={{ position: "absolute", left: icone.x, top: icone.y + lado / 2 + corpo * 0.9, transform: `translateX(-50%) scale(${pilula})`, transformOrigin: "50% 0", display: "flex", alignItems: "center", gap: corpo * 0.35, padding: `${corpo * 0.32}px ${corpo * 0.7}px`, borderRadius: 999, background: chao === "escuro" ? "rgba(255,255,255,.08)" : "#ffffff", boxShadow: `0 0 0 1.5px ${cena.linha}, 0 10px 24px rgba(0,0,0,.25)`, fontFamily: fonts.text, fontWeight: 600, fontSize: corpo * 0.85, color: cena.tinta, whiteSpace: "nowrap" }}>
            <span style={{ width: corpo * 0.42, height: corpo * 0.42, borderRadius: 99, background: c.good, boxShadow: `0 0 ${corpo * 0.4}px ${alpha(c.good, 0.8)}` }} />
            {pronto}
          </div>
        )}
      </Mundo>
    </TelaCheia>
  );
};
