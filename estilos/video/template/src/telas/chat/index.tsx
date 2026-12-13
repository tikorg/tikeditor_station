import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp01, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, fonts, luminance, mix } from "../../theme";
import type { TelaBase } from "../base";
import { ChaoDoComputador, Chip, coresDaCena, IconeDeArquivo, IconeDoPrograma, larguraDoChip, LogoDoPrograma, Mao, medir, noArco, saida3, Spinner, tempo, useLetrasProntas, useQuadro, type Arquivo, type CorDoChip, type Programa } from "../computador";
import { Icone, type IconeDaBiblioteca } from "../icones";
import { deriva, Mundo, type Vista } from "../motion";
import { TelaCheia } from "../pecas_do_cartao";

/* CHAT (2026-12-07): a janela de chat de um programa, sem gravar a tela. O arquivo do pedido pode chegar arrastado
   pela mão até a barra (que ganha o contorno tracejado de soltar e vira o compositor com o anexo); o pedido é
   digitado no tempo da fala, com marca-texto atrás das palavras entre *asteriscos* e as palavras-chave virando
   CHIPS coloridos com ícone no meio da linha, no segundo em que são ditas; a câmera chega perto e segue o cursor
   de texto; ao enviar, o texto sobe e some, o balão aparece à direita e, se o pedido disser, a resposta do
   programa com o spinner.

   Medido quadro a quadro (30 fps) num vídeo de referência: o arquivo desce do alto num arco lento (~1,2 s) com a
   mão; a barra ganha o contorno ~0,6 s antes de ele chegar; a câmera chega ~1,4× na barra nos 0,4 s antes; ao
   soltar a barra cresce em ~0,2 s; a digitação colada na fala (~25–29 letras/s); o chip nasce em ~4 quadros
   passando um pouco do tamanho; ao enviar o texto desfoca e some em ~0,15 s e o balão entra ~0,2 s depois. */

/** Uma palavra do texto que vira chip: a palavra como está no texto, a cor, o ícone e quando é dita. */
export type ChipDoTexto = { palavra: string; cor?: CorDoChip; icone?: IconeDaBiblioteca; em?: number };

export type ChatProps = TelaBase & {
  /** o programa: o logo no alto da janela (uma imagem do projeto), o nome e a cor do ícone */
  programa?: Programa;
  /** o chão: "escuro" (padrão: a cor da marca quase preta) ou "claro" */
  chao?: "escuro" | "claro";
  /** o arquivo anexado ao pedido (opcional) */
  anexo?: Arquivo;
  /** o segundo em que a mão SOLTA o arquivo na barra (vem do alto 1,2 s antes); sem ele, o anexo já está lá */
  anexoEm?: number;
  /** o pedido digitado; *entre asteriscos* = o marca-texto atrás */
  texto?: string;
  /** as palavras do texto que viram chips coloridos (cada uma no segundo `em` em que é dita) */
  chips?: ChipDoTexto[];
  /** o segundo em que começa a digitar; sem ele, 0,4 s depois de a tela entrar (ou de o anexo chegar) */
  digitaEm?: number;
  /** quantos segundos a digitação leva (sem ele, ~26 letras por segundo) */
  digitar?: number;
  /** o segundo em que o pedido é enviado (o balão); sem ele, fica no compositor */
  enviaEm?: number;
  /** a resposta do programa depois de enviar, com o spinner ("Criando…") (opcional) */
  resposta?: string;
  /** o texto apagado do compositor vazio ("Pergunte qualquer coisa") (opcional) */
  dica?: string;
};

type Seg = { tipo: "texto"; s: string; marcado: boolean } | { tipo: "chip"; s: string; chip: ChipDoTexto };
type Ficha = { tipo: "palavra"; s: string; marcado: boolean; u0: number; n: number; x: number; linha: number; w: number } | { tipo: "chip"; s: string; chip: ChipDoTexto; u0: number; n: 1; x: number; linha: number; w: number };

/** O texto em pedaços: os trechos *marcados* e as palavras dos chips (cada chip na 1ª vez que a palavra aparece
    depois do chip anterior). */
const pedacos = (texto: string, chips: readonly ChipDoTexto[]): Seg[] => {
  const segs: Seg[] = [];
  for (const p of texto.split(/(\*[^*]+\*)/)) {
    if (!p) continue;
    const m = /^\*([^*]+)\*$/.exec(p);
    segs.push({ tipo: "texto", s: m ? m[1]! : p, marcado: !!m });
  }
  let desde = 0;
  for (const chip of chips) {
    const palavra = (chip.palavra ?? "").trim().toLowerCase();
    if (!palavra) continue;
    for (let i = desde; i < segs.length; i++) {
      const seg = segs[i]!;
      if (seg.tipo !== "texto") continue;
      const onde = seg.s.toLowerCase().indexOf(palavra);
      if (onde < 0) continue;
      const antes = seg.s.slice(0, onde);
      const depois = seg.s.slice(onde + palavra.length);
      const novos: Seg[] = [...(antes ? [{ ...seg, s: antes }] : []), { tipo: "chip", s: seg.s.slice(onde, onde + palavra.length), chip }, ...(depois ? [{ ...seg, s: depois }] : [])];
      segs.splice(i, 1, ...novos);
      desde = i + (antes ? 2 : 1);
      break;
    }
  }
  return segs;
};

/** As fichas do texto postas em linhas de `largura` (px do mundo), com a letra no corpo `corpo`. Cada letra vale
    uma unidade de digitação; um chip inteiro vale uma (ele nasce de uma vez). */
const emLinhas = (segs: readonly Seg[], largura: number, corpo: number) => {
  const fichas: Ficha[] = [];
  const corpoDoChip = corpo * 0.8;
  let u = 0;
  let x = 0;
  let linha = 0;
  for (const seg of segs) {
    if (seg.tipo === "chip") {
      const w = larguraDoChip(seg.s, seg.chip.icone, corpoDoChip) + corpo * 0.3;
      if (x > 0 && x + w > largura) (linha++, (x = 0));
      fichas.push({ tipo: "chip", s: seg.s, chip: seg.chip, u0: u, n: 1, x, linha, w });
      x += w;
      u += 1;
      continue;
    }
    for (const s of seg.s.match(/\s+|\S+\s*/g) ?? []) {
      const cheia = medir(s, corpo, 450);
      const seca = medir(s.trimEnd(), corpo, 450);
      if (x > 0 && s.trim() && x + seca > largura) (linha++, (x = 0));
      // (um espaço que cai no começo da linha não ocupa lugar)
      const w = x === 0 && !s.trim() ? 0 : cheia;
      fichas.push({ tipo: "palavra", s, marcado: seg.marcado, u0: u, n: s.length, x, linha, w });
      x += w;
      u += s.length;
    }
  }
  return { fichas, total: u, linhas: (fichas.at(-1)?.linha ?? 0) + 1 };
};

/** Onde termina o que já foi digitado (`u` unidades): x e linha. */
const fimDoDigitado = (fichas: readonly Ficha[], u: number, corpo: number) => {
  let fim = { x: 0, linha: 0 };
  for (const f of fichas) {
    if (u <= f.u0) break;
    if (f.tipo === "chip") fim = { x: f.x + f.w, linha: f.linha };
    else fim = { x: f.x + medir(f.s.slice(0, Math.min(f.n, Math.floor(u - f.u0))), corpo, 450), linha: f.linha };
  }
  return fim;
};

const suave = (p: number) => {
  const q = clamp01(p);
  return q * q * (3 - 2 * q);
};
const entre = (a: number, b: number, p: number) => a + (b - a) * p;
const rumo = (a: Vista, b: Vista, p: number): Vista => ({ x: entre(a.x, b.x, p), y: entre(a.y, b.y, p), escala: Math.exp(entre(Math.log(a.escala), Math.log(b.escala), p)) });

export const Chat: React.FC<ChatProps> = ({ em, ate, programa, chao = "escuro", anexo, anexoEm, texto = "", chips = [], digitaEm, digitar, enviaEm, resposta, dica }) => {
  const frame = useCurrentFrame();
  const q = useQuadro();
  // as medidas das palavras só com a letra carregada (o cursor, as linhas e os chips saem delas)
  const letras = useLetrasProntas(fonts.text, 450);
  const { W, H, k, deitado, livre, meio } = q;
  const t = frame / FPS;
  const cena = coresDaCena(chao);

  // ---- o compositor (px do mundo)
  const corpo = deitado ? 30 : 38;
  const lh = corpo * 1.55;
  const pad = corpo * 0.75;
  // em pé o compositor deixa margem dos lados: a câmera chega nele e ele continua inteiro no quadro
  const cw = deitado ? 1080 : Math.round(livre.w * 0.84);
  const x0 = meio.x - cw / 2;
  const y0 = livre.y + livre.h * (deitado ? 0.58 : 0.55);
  const larguraDoTexto = cw - pad * 2;
  const barraH = corpo * 1.7;
  const anexoH = corpo * 2.4;

  // ---- o texto: pedaços, linhas e a agenda da digitação
  const segs = React.useMemo(() => pedacos(texto, chips), [texto, chips]);
  const { fichas, total } = emLinhas(segs, larguraDoTexto, corpo);
  const arrasta = !!anexo && tempo(anexoEm);
  const t0 = tempo(digitaEm) ? digitaEm : (arrasta ? anexoEm! : em) + 0.4;
  const dura = tempo(digitar) && digitar > 0 ? digitar : Math.max(0.6, total / 26);
  // os pontos [unidade, segundo]: o começo, cada chip no segundo em que é dito, o fim; sempre andando pra frente
  const pontos: [number, number][] = [[0, t0]];
  for (const f of fichas) if (f.tipo === "chip" && tempo(f.chip.em)) pontos.push([f.u0, f.chip.em]);
  pontos.push([total, t0 + dura]);
  pontos.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < pontos.length; i++) pontos[i]![1] = Math.max(pontos[i]![1], pontos[i - 1]![1] + (pontos[i]![0] - pontos[i - 1]![0]) / 60);
  const tFim = pontos.at(-1)![1];
  const unidadeEm = (s: number) => {
    if (s <= pontos[0]![1]) return 0;
    for (let i = 1; i < pontos.length; i++) {
      const [u1, t1] = pontos[i]!;
      const [u0, ta] = pontos[i - 1]!;
      if (s < t1) return u0 + ((s - ta) / Math.max(1e-6, t1 - ta)) * (u1 - u0);
    }
    return total;
  };
  const tempoDa = (u: number) => {
    for (let i = 1; i < pontos.length; i++) {
      const [u1, t1] = pontos[i]!;
      const [ua, ta] = pontos[i - 1]!;
      if (u <= u1) return ta + ((u - ua) / Math.max(1e-6, u1 - ua)) * (t1 - ta);
    }
    return tFim;
  };
  const enviado = tempo(enviaEm) && t >= enviaEm;
  const u = enviado ? total : unidadeEm(t);

  // ---- a altura do compositor: cresce com o anexo e com cada linha nova; volta ao vazio depois de enviar
  const anexoVem = !anexo ? 0 : arrasta ? saida3((t - anexoEm!) / 0.2) : 1;
  let linhasH = lh;
  for (const f of fichas) if (f.linha > 0 && f.u0 === fichas.find(g => g.linha === f.linha)!.u0) linhasH += lh * saida3((t - tempoDa(f.u0)) / 0.18);
  const volta = tempo(enviaEm) ? saida3((t - enviaEm - 0.08) / 0.2) : 0;
  const cheioH = pad + anexoVem * (anexoH + corpo * 0.5) + linhasH + barraH + pad * 0.5;
  const vazioH = pad + lh + barraH + pad * 0.5;
  const ch = entre(cheioH, vazioH, volta);

  // ---- o balão e a resposta, depois de enviar
  const corpoB = corpo * 0.9;
  const balaoMax = cw * 0.72;
  const padB = corpoB * 0.8;
  const noBalao = React.useMemo(() => emLinhas(segs, balaoMax - padB * 2, corpoB), [segs, balaoMax, padB, corpoB, letras]);
  const balaoW = Math.min(balaoMax, Math.max(corpoB * 4, ...noBalao.fichas.map(f => f.x + (f.tipo === "chip" ? f.w : medir(f.s.trimEnd(), corpoB, 450)))) + padB * 2);
  const balaoH = noBalao.linhas * corpoB * 1.5 + padB * 1.6;
  const balao = tempo(enviaEm) ? spr(frame, Math.round((enviaEm + 0.12) * FPS), SPRINGS.soft) : 0;
  const respostaVem = tempo(enviaEm) && resposta ? saida3((t - (enviaEm + 0.55)) / 0.3) : 0;
  const respH = corpo * 1.8;
  const balaoBaixo = y0 - corpo * 0.9 - respH * respostaVem;
  const anexoDoBalaoH = anexo ? corpo * 2.1 : 0;
  const topoDaConversa = balaoBaixo - balaoH - (anexo ? anexoDoBalaoH + corpo * 0.4 : 0);

  // ---- o arrasto do anexo
  const ida = arrasta ? suave((t - (anexoEm! - 1.2)) / 1.2) : 1;
  const deOnde = { x: x0 + cw * 0.06, y: livre.y + livre.h * 0.12 };
  const ate_ = { x: x0 + pad + corpo * 2, y: y0 + vazioH / 2 };
  const folhaH = deitado ? 120 : 150;
  const noAr = arrasta ? noArco(deOnde, ate_, ida, 70) : ate_;
  const arquivoVisto = arrasta ? clamp01((t - (anexoEm! - 1.3)) / 0.1) * (1 - clamp01((t - anexoEm!) / 0.12)) : 0;
  const pega = arrasta && t < anexoEm! + 0.05 ? 1 : 0;
  const maoSai = arrasta ? clamp01((t - (anexoEm! + 0.05)) / 0.22) : 1;
  const tracejado = arrasta ? clamp01((t - (anexoEm! - 0.6)) / 0.15) * (1 - clamp01((t - anexoEm!) / 0.1)) : 0;

  // ---- a câmera: o quadro todo; chega na barra antes do anexo ou da digitação; segue o cursor; recua ao enviar
  const centroDaBarra = { x: meio.x, y: y0 + vazioH / 2 };
  // em pé a câmera só aproxima até o compositor caber inteiro e segue o cursor mais pela altura (as linhas)
  const cabe = (livre.w * 0.96) / (cw + corpo);
  const z1 = deitado ? 1.38 : Math.min(1.1, cabe);
  const z2 = deitado ? 1.5 : Math.min(1.2, cabe);
  const folga = deitado ? Math.max(0, (cw - W / z2) / 2 + corpo) : Math.max(0, (livre.w / z2 - cw) / 2 - corpo * 0.25);
  const cursorEm = (s: number) => {
    const fim = fimDoDigitado(fichas, enviado ? total : unidadeEm(s), corpo);
    return { x: x0 + pad + fim.x, y: y0 + pad + anexoVem * (anexoH + corpo * 0.5) + fim.linha * lh + lh / 2 };
  };
  const vistaEm = (s: number): Vista => {
    let v: Vista = { x: W / 2, y: H / 2, escala: 1 };
    const barra: Vista = { ...centroDaBarra, escala: z1 };
    const wBarra = Math.max(arrasta ? suave((s - (anexoEm! - 0.6)) / 0.45) : 0, texto ? suave((s - (t0 - 0.5)) / 0.4) : 0);
    v = rumo(v, barra, wBarra);
    if (texto) {
      // o cursor de agora e o de logo antes (a câmera vai atrás dele sem tremer)
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < 6; i++) {
        const p = cursorEm(s - i * 0.06);
        cx += p.x / 6;
        cy += p.y / 6;
      }
      const segue: Vista = { x: centroDaBarra.x + Math.max(-folga, Math.min(folga, (cx - centroDaBarra.x) * 0.6)), y: entre(centroDaBarra.y, cy, 0.5), escala: z2 };
      v = rumo(v, segue, suave((s - t0) / 0.35) * (1 - suave((s - (tFim + 0.15)) / 0.45)));
    }
    if (tempo(enviaEm)) {
      const fundo = y0 + vazioH;
      const alto = Math.min(topoDaConversa, y0 - corpo * 6);
      // depois de enviar, a conversa e o compositor inteiros no quadro (em pé, o compositor tem a largura da área livre)
      const escala = Math.min(deitado ? 1.2 : 1.08, (livre.h * 0.9) / Math.max(1, fundo - alto), (livre.w * 0.98) / (cw + corpo * 2));
      v = rumo(v, { x: meio.x, y: (alto + fundo) / 2, escala }, suave((s - (enviaEm + 0.05)) / 0.7));
    }
    // e nunca para: chega um pouco o tempo todo, e o mundo balança devagar
    const d = deriva(s - em, 0.4);
    return { x: v.x - (s - em) * 4, y: v.y + d.y, escala: v.escala * (1 + 0.025 * clamp01((s - em) / Math.max(0.5, ate - em))), rx: d.rx, ry: d.ry };
  };
  const vista = vistaEm(t);
  const depois = vistaEm(t + 1 / FPS);
  const andando = Math.hypot((depois.x - vista.x) * vista.escala * k, (depois.y - vista.y) * vista.escala * k) > q.layout.width * 0.004 || Math.abs(depois.escala / vista.escala - 1) > 0.015;

  // ---- o que se vê
  const sai = tempo(enviaEm) ? clamp01((t - enviaEm) / 0.15) : 0;
  const cursor = cursorEm(t);
  const digitando = t >= t0 && t <= tFim;
  const focado = t >= t0 - 0.3 && !enviado;
  const piscaAceso = digitando || Math.floor((t - t0) * 2.2) % 2 === 0;
  const temTexto = u > 0 && !enviado;
  const aperta = tempo(enviaEm) ? clamp01(1 - Math.abs(t - enviaEm) / 0.1) : 0;
  const entrada = saida3((t - em) / 0.35);

  return (
    <TelaCheia em={em} ate={ate} style={{ background: cena.chao, overflow: "hidden" }}>
      <ChaoDoComputador tom={chao} />
      <Mundo largura={W} altura={H} quadro={{ w: q.layout.width, h: q.layout.height }} k={k} vista={vista} andando={andando}>
        {/* o logo do programa no alto */}
        <div style={{ position: "absolute", left: meio.x, top: livre.y + (deitado ? 70 : 110), transform: `translate(-50%, 0) translateY(${(1 - entrada) * -16}px)`, opacity: entrada }}>
          <LogoDoPrograma programa={programa} altura={deitado ? 58 : 74} />
        </div>

        {/* a conversa: o anexo, o balão do pedido e a resposta */}
        {balao > 0 && (
          <>
            {anexo && (
              <div style={{ position: "absolute", left: x0 + cw - corpo * 10.5, top: balaoBaixo - balaoH - anexoDoBalaoH - corpo * 0.4, width: corpo * 10.5, height: anexoDoBalaoH, opacity: Math.min(1, balao * 1.5), transform: `scale(${0.85 + 0.15 * balao})`, transformOrigin: "100% 100%" }}>
                <CartaoDoAnexo anexo={anexo} corpo={corpo * 0.85} cena={cena} />
              </div>
            )}
            <div style={{ position: "absolute", left: x0 + cw - balaoW, top: balaoBaixo - balaoH, width: balaoW, height: balaoH, borderRadius: corpoB * 0.9, background: chao === "escuro" ? mix(c.accent, "#2a2930", 0.88) : mix(c.accent, "#f1f0f4", 0.9), opacity: Math.min(1, balao * 1.5), transform: `scale(${0.7 + 0.3 * balao})`, transformOrigin: "100% 100%" }}>
              <div style={{ position: "absolute", left: padB, top: padB * 0.8 }}>
                <Fichas fichas={noBalao.fichas} u={noBalao.total} corpo={corpoB} lh={corpoB * 1.5} cor={cena.tinta} tempoDa={() => -1} frame={frame} />
              </div>
            </div>
            {resposta && respostaVem > 0 && (
              <div style={{ position: "absolute", left: x0, top: balaoBaixo + corpo * 0.3, height: respH, display: "flex", alignItems: "center", gap: corpo * 0.45, opacity: respostaVem, transform: `translateY(${(1 - respostaVem) * 12}px)`, fontFamily: fonts.text, fontSize: corpo * 0.85, color: cena.suave }}>
                <IconeDoPrograma programa={programa} tamanho={corpo * 1.25} />
                <Spinner tamanho={corpo * 0.8} cor={c.accent} t={t} />
                <span style={{ backgroundImage: `linear-gradient(90deg, ${cena.suave} 0%, ${cena.tinta} ${((t * 0.9) % 1) * 140 - 20}%, ${cena.suave} ${((t * 0.9) % 1) * 140 + 10}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{resposta}</span>
              </div>
            )}
          </>
        )}

        {/* o compositor */}
        <div style={{ position: "absolute", left: x0, top: y0, width: cw, height: ch, borderRadius: corpo * 0.75, background: cena.campo, boxShadow: `${cena.sombra}, 0 0 0 1.5px ${cena.linha}`, transform: `translateY(${(1 - entrada) * 24}px)`, opacity: entrada }}>
          {/* o contorno tracejado de soltar */}
          {tracejado > 0 && <div style={{ position: "absolute", inset: -8, borderRadius: corpo * 0.75 + 8, border: `3px dashed ${c.accent}`, opacity: tracejado, boxShadow: `0 0 24px ${alpha(c.accent, 0.35 * tracejado)}` }} />}
          {anexo && anexoVem > 0 && volta < 1 && (
            <div style={{ position: "absolute", left: pad, top: pad, width: Math.min(cw - pad * 2, corpo * 11), height: anexoH, opacity: anexoVem * (1 - volta), transform: `scale(${0.8 + 0.2 * anexoVem})`, transformOrigin: "0 50%" }}>
              <CartaoDoAnexo anexo={anexo} corpo={corpo} cena={cena} />
            </div>
          )}
          <div style={{ position: "absolute", left: pad, top: pad + anexoVem * (1 - volta) * (anexoH + corpo * 0.5), width: larguraDoTexto, opacity: 1 - sai, transform: `translateY(${-sai * corpo}px)`, filter: sai > 0 ? `blur(${sai * 6}px)` : undefined }}>
            {temTexto || (sai > 0 && sai < 1) ? (
              <Fichas fichas={fichas} u={u} corpo={corpo} lh={lh} cor={cena.tinta} tempoDa={tempoDa} frame={frame} />
            ) : (
              dica && <div style={{ height: lh, lineHeight: `${lh}px`, fontFamily: fonts.text, fontSize: corpo, color: cena.suave, whiteSpace: "nowrap" }}>{dica}</div>
            )}
          </div>
          {/* o cursor de texto */}
          {focado && piscaAceso && <div style={{ position: "absolute", left: cursor.x - x0 + 1, top: cursor.y - y0 - corpo * 0.62, width: Math.max(2, corpo * 0.07), height: corpo * 1.24, borderRadius: 2, background: c.accent }} />}
          {/* a barra de baixo: o "+" e o botão de enviar */}
          <div style={{ position: "absolute", left: pad, right: pad, bottom: pad * 0.5, height: barraH, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ width: barraH * 0.8, height: barraH * 0.8, borderRadius: 999, border: `1.5px solid ${cena.linha}`, display: "grid", placeItems: "center" }}>
              <Icone nome="plus" tamanho={corpo * 0.8} cor={cena.suave} traco={2.2} />
            </div>
            <div style={{ width: barraH * 0.85, height: barraH * 0.85, borderRadius: 999, background: temTexto || aperta > 0 ? c.accent : cena.osso, display: "grid", placeItems: "center", transform: `scale(${1 - 0.14 * aperta})` }}>
              <svg width={corpo * 0.8} height={corpo * 0.8} viewBox="0 0 24 24" fill="none" stroke={temTexto || aperta > 0 ? c.onAccent : cena.suave} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </div>
          </div>
        </div>

        {/* o arquivo que a mão traz */}
        {anexo && arquivoVisto > 0 && (
          <div style={{ position: "absolute", left: noAr.x - folhaH * 0.4, top: noAr.y - folhaH * 0.5, opacity: arquivoVisto, transform: `scale(${(0.7 + 0.3 * ida) * (1 - 0.5 * clamp01((t - anexoEm!) / 0.12))}) rotate(${(1 - ida) * -8}deg)`, zIndex: 4 }}>
            <IconeDeArquivo tipo={anexo.tipo} rotulo={anexo.rotulo} cor={anexo.cor} folha={chao === "escuro" ? "clara" : "escura"} altura={folhaH} />
          </div>
        )}
        {arrasta && <Mao x={noAr.x + folhaH * (0.2 + 0.25 * saida3(maoSai))} y={noAr.y + folhaH * (0.26 + 0.35 * saida3(maoSai))} tamanho={folhaH * 0.6} pega={pega} opacidade={clamp01((t - (anexoEm! - 1.1)) / 0.1) * (1 - maoSai)} zIndex={5} />}
      </Mundo>
    </TelaCheia>
  );
};

/** As fichas do texto já digitadas: as palavras (com o marca-texto atrás das marcadas) e os chips, que nascem
    passando um pouco do tamanho. `tempoDa(u0)` = quando o chip nasceu (−1: já estava lá). */
const Fichas: React.FC<{ fichas: readonly Ficha[]; u: number; corpo: number; lh: number; cor: string; tempoDa: (u: number) => number; frame: number }> = ({ fichas, u, corpo, lh, cor, tempoDa, frame }) => (
  <div style={{ position: "relative", fontFamily: fonts.text, fontSize: corpo, fontWeight: 450, color: cor, lineHeight: `${lh}px` }}>
    {fichas.map((f, i) => {
      if (u <= f.u0) return null;
      if (f.tipo === "chip") {
        const nasceu = tempoDa(f.u0);
        const p = nasceu < 0 ? 1 : spr(frame, Math.round(nasceu * FPS), SPRINGS.pop);
        const corpoDoChip = corpo * 0.8;
        return (
          <div key={i} style={{ position: "absolute", left: f.x + corpo * 0.12, top: f.linha * lh + (lh - corpoDoChip * 1.62) / 2, transform: `scale(${p})`, transformOrigin: "0 50%", opacity: Math.min(1, p * 2) }}>
            <Chip texto={f.s} icone={f.chip.icone} cor={f.chip.cor} corpo={corpoDoChip} />
          </div>
        );
      }
      const visto = f.s.slice(0, Math.min(f.n, Math.floor(u - f.u0)));
      return (
        <React.Fragment key={i}>
          {f.marcado && visto.trim() && <div style={{ position: "absolute", left: f.x - 3, top: f.linha * lh + lh * 0.16, width: medir(visto, corpo, 450) + 6, height: lh * 0.68, borderRadius: 4, background: alpha(c.accent, 0.38) }} />}
          <span style={{ position: "absolute", left: f.x, top: f.linha * lh, whiteSpace: "pre" }}>{visto}</span>
        </React.Fragment>
      );
    })}
  </div>
);

/** O anexo no compositor e em cima do balão: a folha, o nome e o detalhe. */
const CartaoDoAnexo: React.FC<{ anexo: Arquivo; corpo: number; cena: ReturnType<typeof coresDaCena> }> = ({ anexo, corpo, cena }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: corpo * 0.45, height: "100%", maxWidth: "100%", padding: `0 ${corpo * 0.6}px 0 ${corpo * 0.35}px`, boxSizing: "border-box", borderRadius: corpo * 0.5, background: mix(cena.campo, cena.tinta, 0.06), boxShadow: `0 0 0 1.5px ${cena.linha}`, fontFamily: fonts.text, color: cena.tinta, float: "right" }}>
    <IconeDeArquivo tipo={anexo.tipo} rotulo={anexo.rotulo} cor={anexo.cor} folha={luminance(cena.campo) > 0.5 ? "escura" : "clara"} altura={corpo * 1.6} />
    <div style={{ minWidth: 0 }}>
      <div style={{ fontWeight: 650, fontSize: corpo * 0.78, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{anexo.nome ?? ""}</div>
      {anexo.detalhe && <div style={{ fontSize: corpo * 0.62, color: cena.suave, marginTop: corpo * 0.08, whiteSpace: "nowrap" }}>{anexo.detalhe}</div>}
    </div>
  </div>
);

