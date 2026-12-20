import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { clamp01, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { ChaoDoComputador, comTudoNoQuadro, coresDaCena, IconeDoPrograma, Janela, noArco, saida3, Spinner, tempo, useQuadro, type Programa } from "../computador";
import { Icone } from "../icones";
import { deriva, Mundo, type Vista } from "../motion";
import { TelaCheia } from "../pecas_do_cartao";
import type { CascaPedida } from "../cascas";
import { Trilhas } from "./trilhas";

/* EDITOR DE VÍDEO (2026-12-07): o pedido virando vídeo, com duas janelas: o chat do programa (o pedido enviado e
   a resposta "Criando…" com o spinner) e um editor de vídeo (a prévia 9:16, a trilha dos clipes, a da onda do som
   e a agulha). Os clipes saem do chat um a um, voam em arco e encaixam na trilha com um tranco; a onda cresce com
   eles; depois a agulha anda e a prévia mostra o clipe que está debaixo dela. Deitado as janelas ficam lado a
   lado (o chat à esquerda); em pé, o chat em cima e o editor embaixo.

   Medido quadro a quadro (30 fps) num vídeo de referência: o 1º clipe sai ~0,7 s depois da resposta; voa ~0,45 s;
   um a cada ~0,25 s; a agulha começa ~0,3 s depois do último e cruza a trilha devagar até o fim. */

export type ClipeDoEditor = { imagem?: string };

export type EditorVideoProps = TelaBase & {
  /** "janelas" (padrão: a tela inteira, o chat e o editor) ou "trilhas" (um cartão sobre a gravação: os programas no alto e o editor que se monta) */
  visual?: "janelas" | "trilhas";
  /** só nas trilhas: a pele do cartão, os programas do alto e o título que se escreve, cada um quando é dito */
  casca?: CascaPedida;
  programas?: { nome: string; em?: number }[];
  titulo?: string;
  tituloEm?: number;
  /** o chão: "escuro" (padrão) ou "claro" */
  chao?: "escuro" | "claro";
  /** o programa do chat: o nome e o ícone (o logo é uma imagem do projeto) */
  programa?: Programa;
  /** o pedido no balão do chat */
  pedido?: string;
  /** a resposta do programa, ao lado do spinner (padrão "Criando…") */
  resposta?: string;
  /** o nome do projeto no alto do editor ("consulta.mp4") (opcional) */
  projeto?: string;
  /** os clipes, na ordem da trilha (3 a 6): cada um com uma imagem do projeto (sem ela, a cor da marca) */
  clipes?: ClipeDoEditor[];
  /** o segundo em que o 1º clipe sai do chat; sem ele, 0,9 s depois de a tela entrar */
  montaEm?: number;
  /** o segundo em que a agulha começa a andar; sem ele, 0,3 s depois de o último clipe encaixar */
  tocaEm?: number;
};

type P = { x: number; y: number };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const suave = (p: number) => {
  const q = clamp01(p);
  return q * q * (3 - 2 * q);
};
/** alturas da onda, fixas (0..1) */
const onda = (i: number) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43 + 1.1));

/** O pedido que vira vídeo: as duas janelas de tela cheia, ou o cartão das trilhas. */
export const EditorVideo: React.FC<EditorVideoProps> = props => (props.visual === "trilhas" ? <Trilhas {...props} /> : <Janelas {...props} />);

const Janelas: React.FC<EditorVideoProps> = ({ em, ate, chao = "escuro", programa, pedido, resposta = "Criando…", projeto, clipes = [], montaEm, tocaEm }) => {
  const frame = useCurrentFrame();
  const q = useQuadro();
  const arquivo = useArquivo();
  const { W, H, k, deitado, livre, meio } = q;
  const t = frame / FPS;
  const cena = coresDaCena(chao);
  const lista: ClipeDoEditor[] = clipes.slice(0, 6);
  while (lista.length < 3) lista.push({});
  const n = lista.length;
  const monta = tempo(montaEm) ? montaEm : em + 0.9;
  const passo = 0.25;
  const encaixa = (i: number) => monta + i * passo + 0.45;
  const toca = Math.max(tempo(tocaEm) ? tocaEm : 0, encaixa(n - 1) + 0.3);

  // ---- as janelas (px do mundo)
  // as duas janelas deixam margem na área livre: a câmera chega um pouco sem cortar nenhuma
  const largura = livre.w * (deitado ? 0.9 : 0.92);
  const chatW = deitado ? 540 : largura;
  const chatH = deitado ? 640 : 400;
  const edW = deitado ? largura - chatW - 50 : largura;
  const edH = deitado ? 640 : Math.min(820, livre.h - chatH - 60);
  const chatX = deitado ? meio.x - largura / 2 : meio.x - chatW / 2;
  const chatY = deitado ? meio.y - chatH / 2 : livre.y + 10;
  const edX = deitado ? chatX + chatW + 50 : meio.x - edW / 2;
  const edY = deitado ? meio.y - edH / 2 : chatY + chatH + 40;

  // dentro do editor: a prévia 9:16 em cima, a trilha embaixo
  const barra = 34;
  const trilhaH = deitado ? 230 : 250;
  const previaH = edH - barra - trilhaH - 40;
  const previaW = (previaH * 9) / 16;
  const previaX = edX + edW / 2 - previaW / 2;
  const previaY = edY + barra + 16;
  const pad = 24;
  const trilhaX = edX + pad + 70;
  const trilhaW = edW - pad * 2 - 70;
  const reguaY = edY + edH - trilhaH + 4;
  const clipeY = reguaY + 40;
  const clipeH = deitado ? 70 : 78;
  const ondaY = clipeY + clipeH + 18;
  const ondaH = deitado ? 64 : 70;
  const slotW = trilhaW / n;

  // ---- a resposta no chat, de onde saem os clipes
  const respostaY = chatY + barra + (deitado ? 250 : 190);
  const saida: P = { x: chatX + chatW * 0.3, y: respostaY + 20 };

  // ---- a agulha e o clipe debaixo dela
  const anda = clamp01((t - toca) / Math.max(0.5, ate - 0.15 - toca));
  const agulha = trilhaX + trilhaW * 0.02 + trilhaW * 0.92 * anda;
  const debaixo = Math.min(n - 1, Math.max(0, Math.floor((agulha - trilhaX) / slotW)));
  const encaixados = lista.filter((_, i) => t >= encaixa(i)).length;
  const naPrevia = t >= toca ? debaixo : Math.max(0, encaixados - 1);
  const previaVem = encaixados > 0 ? 1 : 0;

  // ---- a câmera: perto do chat no começo, desce para a trilha com os clipes, no fim as duas
  const tudo: P = deitado ? { x: (chatX + edX + edW) / 2, y: meio.y } : { x: meio.x, y: (chatY + edY + edH) / 2 };
  const chatC: P = { x: chatX + chatW / 2, y: chatY + chatH / 2 };
  const trilhaC: P = { x: trilhaX + trilhaW / 2, y: clipeY + clipeH / 2 };
  const vistaEm = (s: number): Vista => {
    let f = chatC;
    f = { x: lerp(f.x, trilhaC.x, suave((s - (monta - 0.1)) / 0.7)), y: lerp(f.y, trilhaC.y, suave((s - (monta - 0.1)) / 0.7)) };
    const fim = suave((s - (toca + 0.2)) / 0.9);
    f = { x: lerp(f.x, tudo.x, fim), y: lerp(f.y, tudo.y, fim) };
    const d = deriva(s - em, 0.35);
    const vai = clamp01((s - em) / Math.max(0.5, ate - em));
    // a câmera pende para o que se mexe, com as duas janelas sempre inteiras
    const v = { x: lerp(tudo.x, f.x, 0.3) - (s - em) * 4, y: lerp(tudo.y, f.y, 0.3) + d.y, escala: (1 + 0.05 * (1 - fim)) * (1 + 0.03 * vai), rx: d.rx, ry: d.ry };
    return comTudoNoQuadro(v, { x0: Math.min(chatX, edX), y0: Math.min(chatY, edY), x1: Math.max(chatX + chatW, edX + edW), y1: Math.max(chatY + chatH, edY + edH) }, q);
  };
  const vista = vistaEm(t);
  const depois = vistaEm(t + 1 / FPS);
  const andando = Math.hypot((depois.x - vista.x) * vista.escala * k, (depois.y - vista.y) * vista.escala * k) > q.layout.width * 0.004 || Math.abs(depois.escala / vista.escala - 1) > 0.012;

  const entrada = saida3((t - em) / 0.35);
  const corpo = deitado ? 26 : 30;
  const pronto = spr(frame, Math.round((encaixa(n - 1) + 0.05) * FPS), SPRINGS.pop);
  // sem imagem, cada clipe num tom da marca (claro, médio, escuro), para a trilha ler como cortes diferentes
  const fundoDoClipe = (i: number) => `linear-gradient(135deg, ${mix(c.accent, "#ffffff", [0.32, 0.08, 0.18][i % 3]!)}, ${mix(c.accent, "#141317", [0.25, 0.55, 0.4][i % 3]!)})`;
  const imagemDo = (i: number) => (lista[i]?.imagem ? arquivo(lista[i]!.imagem!) : null);

  // um clipe: a imagem dele (ou a cor da marca), no tamanho pedido
  const clipe = (i: number, w: number, h: number, style?: React.CSSProperties, chave?: React.Key) => {
    const src = imagemDo(i);
    return (
      <div key={chave} style={{ width: w, height: h, borderRadius: 10, overflow: "hidden", background: fundoDoClipe(i), boxShadow: `0 0 0 2px ${alpha("#ffffff", 0.14)}`, position: "relative", ...style }}>
        {src && <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
      </div>
    );
  };

  return (
    <TelaCheia em={em} ate={ate} style={{ background: cena.chao, overflow: "hidden" }}>
      <ChaoDoComputador tom={chao} />
      <Mundo largura={W} altura={H} quadro={{ w: q.layout.width, h: q.layout.height }} k={k} vista={vista} andando={andando}>
        {/* o chat */}
        <Janela x={chatX} y={chatY} w={chatW} h={chatH} tom={chao} style={{ opacity: entrada, transform: `translateY(${(1 - entrada) * 20}px)` }}>
          <div style={{ position: "absolute", left: 24, right: 24, top: 12, display: "flex", alignItems: "center", gap: 12, fontWeight: 700, fontSize: corpo * 0.9 }}>
            <IconeDoPrograma programa={programa} tamanho={corpo * 1.35} />
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{programa?.nome ?? ""}</span>
          </div>
          {pedido && (
            <Pedaco id="pedido" style={{ position: "absolute", right: 24, top: corpo * 3, maxWidth: chatW * 0.78, padding: `${corpo * 0.55}px ${corpo * 0.75}px`, borderRadius: corpo * 0.8, background: chao === "escuro" ? mix(c.accent, "#2a2930", 0.88) : mix(c.accent, "#f1f0f4", 0.9), fontSize: corpo * 0.9, lineHeight: 1.35, boxSizing: "border-box", display: "-webkit-box", WebkitLineClamp: deitado ? 4 : 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{pedido}</Pedaco>
          )}
          <div style={{ position: "absolute", left: 24, top: respostaY - chatY - barra, display: "flex", alignItems: "center", gap: 12, fontSize: corpo * 0.9, color: cena.suave }}>
            <IconeDoPrograma programa={programa} tamanho={corpo * 1.15} />
            {pronto > 0.05 ? (
              <span style={{ width: corpo, height: corpo, borderRadius: 99, background: c.good, display: "grid", placeItems: "center", transform: `scale(${pronto})` }}>
                <Icone nome="check" tamanho={corpo * 0.7} cor="#fff" traco={3.2} />
              </span>
            ) : (
              <Spinner tamanho={corpo * 0.9} cor={c.accent} t={t} />
            )}
            <span style={{ backgroundImage: `linear-gradient(90deg, ${cena.suave} 0%, ${cena.tinta} ${((t * 0.9) % 1) * 140 - 20}%, ${cena.suave} ${((t * 0.9) % 1) * 140 + 10}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{resposta}</span>
          </div>
        </Janela>

        {/* o editor */}
        <Janela x={edX} y={edY} w={edW} h={edH} tom={chao} style={{ opacity: entrada, transform: `translateY(${(1 - entrada) * 20}px)` }}>
          {projeto && <Pedaco id="projeto" style={{ position: "absolute", left: 0, right: 0, top: -barra + 8, textAlign: "center", fontSize: 18, fontWeight: 600, color: cena.suave }}>{projeto}</Pedaco>}
        </Janela>
        {/* a prévia */}
        <div style={{ position: "absolute", left: previaX, top: previaY, width: previaW, height: previaH, borderRadius: 12, overflow: "hidden", background: chao === "escuro" ? "#0d0c10" : "#e9e8ee", boxShadow: `0 0 0 1.5px ${cena.linha}`, opacity: entrada }}>
          {previaVem > 0 && lista.map((_, i) => {
            const vis = i === naPrevia ? 1 : 0;
            if (!vis) return null;
            return clipe(i, previaW, previaH, { position: "absolute", inset: 0, borderRadius: 0, boxShadow: "none" }, i);
          })}
          {t >= toca && (
            <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, height: 4, borderRadius: 4, background: "rgba(255,255,255,.3)" }}>
              <div style={{ width: `${anda * 100}%`, height: "100%", borderRadius: 4, background: c.accent }} />
            </div>
          )}
        </div>
        {/* a régua, as trilhas e a agulha */}
        <div style={{ position: "absolute", left: trilhaX, top: reguaY, width: trilhaW, height: 24, opacity: entrada, backgroundImage: `repeating-linear-gradient(90deg, ${alpha(cena.tinta, 0.35)} 0 2px, transparent 2px ${trilhaW / 24}px)`, backgroundSize: "100% 10px", backgroundRepeat: "no-repeat", backgroundPosition: "0 14px" }} />
        {[
          { y: clipeY, h: clipeH, icone: "video" as const },
          { y: ondaY, h: ondaH, icone: "mic" as const },
        ].map((faixa, j) => (
          <React.Fragment key={j}>
            <div style={{ position: "absolute", left: edX + pad, top: faixa.y + faixa.h / 2 - 18, width: 44, height: 36, borderRadius: 8, display: "grid", placeItems: "center", background: alpha(cena.tinta, 0.06), opacity: entrada }}>
              <Icone nome={faixa.icone} tamanho={20} cor={cena.suave} traco={2.2} />
            </div>
            <div style={{ position: "absolute", left: trilhaX, top: faixa.y, width: trilhaW, height: faixa.h, borderRadius: 10, background: alpha(cena.tinta, 0.05), boxShadow: `inset 0 0 0 1.5px ${alpha(cena.tinta, 0.08)}`, opacity: entrada }} />
          </React.Fragment>
        ))}
        {lista.map((_, i) => {
          if (t < encaixa(i)) return null;
          const tranco = spr(frame, Math.round(encaixa(i) * FPS), SPRINGS.pop);
          const brilho = 1 - clamp01((t - encaixa(i)) / 0.4);
          return (
            <div key={i} style={{ position: "absolute", left: trilhaX + i * slotW + 3, top: clipeY, transform: `scaleY(${0.85 + 0.15 * tranco})`, boxShadow: brilho > 0 ? `0 0 0 3px ${alpha(c.accent, brilho)}, 0 0 18px ${alpha(c.accent, 0.6 * brilho)}` : undefined, borderRadius: 10 }}>
              {clipe(i, slotW - 6, clipeH)}
            </div>
          );
        })}
        {/* a onda, que cresce com os clipes */}
        <svg width={trilhaW} height={ondaH} style={{ position: "absolute", left: trilhaX, top: ondaY }}>
          {Array.from({ length: 64 }, (_, b) => {
            const x = (b / 64) * trilhaW;
            const doClipe = Math.min(n - 1, Math.floor(x / slotW));
            const cresce = saida3((t - encaixa(doClipe)) / 0.3);
            const h = onda(b) * (ondaH - 16) * cresce;
            if (h <= 0.5) return null;
            return <rect key={b} x={x + 2} y={ondaH / 2 - h / 2} width={Math.max(2, trilhaW / 64 - 4)} height={h} rx={2} fill={x < agulha - trilhaX && t >= toca ? c.accent : alpha(c.accent, 0.45)} />;
          })}
        </svg>
        {/* a agulha */}
        <div style={{ position: "absolute", left: agulha - 1.5, top: reguaY + 6, width: 3, height: ondaY + ondaH - reguaY, background: c.accent, opacity: entrada, boxShadow: `0 0 8px ${alpha(c.accent, 0.7)}` }}>
          <div style={{ position: "absolute", left: -8, top: -8, width: 19, height: 14, borderRadius: 4, background: c.accent }} />
        </div>

        {/* os clipes em voo, do chat à trilha */}
        {lista.map((_, i) => {
          const p = (t - (monta + i * passo)) / 0.45;
          if (p <= 0 || p >= 1) return null;
          const alvo: P = { x: trilhaX + i * slotW + slotW / 2, y: clipeY + clipeH / 2 };
          const pos = noArco(saida, alvo, saida3(p), deitado ? 160 : 120);
          const w = lerp(slotW * 0.55, slotW - 6, saida3(p));
          const h = lerp(clipeH * 0.8, clipeH, saida3(p));
          return (
            <div key={i} style={{ position: "absolute", left: pos.x - w / 2, top: pos.y - h / 2, transform: `rotate(${(1 - p) * (i % 2 ? 8 : -8)}deg)`, filter: "drop-shadow(0 10px 20px rgba(0,0,0,.4))", opacity: Math.min(1, p * 6) }}>
              {clipe(i, w, h)}
            </div>
          );
        })}
      </Mundo>
    </TelaCheia>
  );
};
