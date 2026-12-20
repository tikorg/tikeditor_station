import { useCurrentFrame } from "remotion";
import { clamp01, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, fonts, mix, tintaDoCartao } from "../../theme";
import type { TelaBase } from "../base";
import { ChaoDoComputador, coresDaCena, curvaMedida, IconeDeArquivo, IconeDoPrograma, Mao, noArco, saida3, Spinner, tempo, useQuadro, type Arquivo, type Programa } from "../computador";
import { camera, deriva, Mundo, useAndando, type Chave } from "../motion";
import { TelaCheia } from "../pecas_do_cartao";

/* SOLTAR (2026-12-07): o arquivo do pedido é arrastado pela mão até o ícone do programa, que o engole e pulsa; um
   selo pode nascer no canto ("GRÁTIS"); e, quando o pedido fala em instalar, o ícone vai para o canto de um cartão
   de vidro escuro sobre um arco de luz, com a barra que enche e o ponto verde de pronto.

   Os tempos foram medidos quadro a quadro (30 fps) num vídeo de referência: o ícone parado num quadro tracejado; o
   arquivo entra no canto de baixo e a mão o leva num arco em 0,45 s, rápida no começo e FREANDO na chegada; o selo
   nasce logo depois da chegada; o ícone engole o arquivo em 2 quadros (0,27 s depois) e um anel de luz pulsa pra
   fora em ~0,2 s. O cartão desliza do ícone pro meio em 0,35 s; a barra vai de 0 a 100% em 1,3 s numa curva em S
   (os pontos lidos estão em `CURVA`); 0,4 s depois o texto de andamento vira o de pronto, com o ponto verde. */

export type SoltarProps = TelaBase & {
  /** o programa: o nome, o logo (uma imagem do projeto) e a cor do ícone */
  programa?: Programa;
  /** o arquivo que é arrastado: o nome, o tipo, o rótulo curto no ícone e um detalhe (o tamanho) */
  arquivo?: Arquivo;
  /** o chão: "claro" (papel, padrão) ou "escuro" (a cor da marca quase preta) */
  chao?: "claro" | "escuro";
  /** o segundo em que o arquivo CHEGA no ícone (a mão sai 0,45 s antes); sem ele, 0,9 s depois de a tela entrar */
  soltaEm?: number;
  /** o selo que nasce no canto do ícone ("GRÁTIS") (opcional) */
  selo?: string;
  /** o cartão de instalação, depois que o ícone engole o arquivo: o texto enquanto a barra enche e o de pronto */
  instalar?: { texto?: string; feito?: string };
  /** o segundo em que o cartão de instalação aparece; sem ele, 0,55 s depois da chegada (fica pronto 2 s depois) */
  instalaEm?: number;
};

// a barra, lida quadro a quadro: [fração do tempo da barra, fração da barra]
const CURVA = [[0, 0], [0.15, 0.08], [0.31, 0.34], [0.46, 0.64], [0.62, 0.82], [0.77, 0.92], [0.92, 0.97], [1, 1]] as const;
const BARRA = 1.3;
/** do cartão aparecer até ficar pronto: 0,35 s chegando, a barra, 0,4 s cheia */
export const PRONTO_DEPOIS = 0.35 + BARRA + 0.4;

export const Soltar: React.FC<SoltarProps> = ({ em, ate, programa, arquivo, chao = "claro", soltaEm, selo, instalar, instalaEm }) => {
  const frame = useCurrentFrame();
  const q = useQuadro();
  const { W, H, k, deitado, meio } = q;
  const t = frame / FPS;
  const solta = tempo(soltaEm) ? soltaEm : em + 0.9;
  const comCartao = !!instalar;
  const cartaoEm = tempo(instalaEm) ? instalaEm : solta + 0.55;
  const barraEm = cartaoEm + 0.35;
  const feito = cartaoEm + PRONTO_DEPOIS;
  const cena = coresDaCena(chao);

  // o ícone no meio da área livre
  const lado = deitado ? 230 : 290;
  const alvo = { x: meio.x, y: meio.y - (deitado ? 10 : 40) };
  // o arquivo: entra no canto de baixo à esquerda e chega no ícone num arco, freando
  const ida = saida3((t - (solta - 0.45)) / 0.45);
  // (em pé o quadro é estreito: o arquivo vem mais de baixo que do lado)
  const de = deitado ? { x: alvo.x - lado * 2.1, y: alvo.y + lado * 1.35 } : { x: alvo.x - lado * 1.1, y: alvo.y + lado * 1.9 };
  const chegada = { x: alvo.x - lado * 0.08, y: alvo.y + lado * 0.08 };
  const pos = noArco(de, chegada, ida, lado * 0.35);
  // ao chegar, o arquivo passa um pouco do tamanho e assenta (a mola de quem pousa)
  const assenta = spr(frame, Math.round(solta * FPS), SPRINGS.snap);
  const engole = clamp01((t - (solta + 0.27)) / 0.07);
  const aparece = clamp01((t - (solta - 0.55)) / 0.1);
  const pega = t < solta + 0.12 ? 1 : 1 - clamp01((t - (solta + 0.12)) / 0.1);
  // solta e vai embora logo, para baixo e para a direita (não fica em cima do ícone que engole)
  const maoSai = clamp01((t - (solta + 0.12)) / 0.22);
  // o anel de luz que pulsa quando o ícone engole, e o ícone que estufa junto
  const onda = clamp01((t - (solta + 0.3)) / 0.22);
  const estufa = engole > 0 ? Math.sin(Math.PI * clamp01((t - (solta + 0.27)) / 0.2)) : 0;
  const carimbo = selo ? spr(frame, Math.round((solta + 0.07) * FPS), SPRINGS.pop) : 0;

  // o cartão: cresce do ícone até o meio, e o ícone vai para o canto dele
  const cw = deitado ? 620 : 860;
  const ch = deitado ? 230 : 300;
  const card = { x: meio.x - cw / 2, y: meio.y - ch / 2 - (deitado ? 0 : 20) };
  const vem = comCartao ? saida3((t - cartaoEm) / 0.35) : 0;
  const canto = { x: card.x + cw - 50, y: card.y + 46 };
  const iconeEm = { x: alvo.x + (canto.x - alvo.x) * vem, y: alvo.y + (canto.y - alvo.y) * vem };
  const iconeLado = lado * (1 - vem) + 52 * vem;
  const barra = curvaMedida(CURVA, (t - barraEm) / BARRA);
  const pronto = comCartao && t >= feito;
  const verde = clamp01((t - feito) / 0.15);

  // a câmera: chega devagar o tempo todo (nada congela) e respira
  const dura = Math.max(0.5, ate - em);
  const chaves: Chave[] = [
    { em: 0, x: W / 2, y: H / 2, escala: 1 },
    { em: dura, dur: dura, curva: "suave", x: W / 2, y: H / 2, escala: 1.05 },
  ];
  const andando = useAndando(chaves, em, q.layout.width, k);
  const v = camera(chaves, t - em);
  const d = deriva(t - em, 0.35);
  const vista = { ...v, rx: d.rx, ry: d.ry, y: v.y + d.y };
  const fileH = deitado ? 180 : 230;
  const folha = chao === "escuro" ? "clara" : "escura";

  return (
    <TelaCheia em={em} ate={ate} style={{ background: cena.chao, overflow: "hidden" }}>
      <ChaoDoComputador tom={chao} />
      {comCartao && <ArcoDeLuz p={vem} t={t} k={k} W={W} H={H} escuro={chao === "escuro"} />}
      <Mundo largura={W} altura={H} quadro={{ w: q.layout.width, h: q.layout.height }} k={k} vista={vista} andando={andando}>
        {/* o quadro tracejado em volta do ícone (some quando o cartão vem) */}
        <div style={{ position: "absolute", left: alvo.x - lado * 0.68, top: alvo.y - lado * 0.68, width: lado * 1.36, height: lado * 1.36, borderRadius: lado * 0.16, border: `3px dashed ${cena.tracejado}`, opacity: 1 - vem, boxSizing: "border-box" }} />
        {/* o anel de luz */}
        {onda > 0 && onda < 1 && <div style={{ position: "absolute", left: alvo.x - lado * 0.5, top: alvo.y - lado * 0.5, width: lado, height: lado, borderRadius: lado * 0.26, boxShadow: `0 0 0 ${lado * 0.05}px ${alpha(c.accent, 0.8 * (1 - onda))}, 0 0 ${lado * 0.5}px ${alpha(c.accent, 0.6 * (1 - onda))}`, transform: `scale(${1 + 0.6 * onda})` }} />}
        {/* o ícone do programa */}
        <div style={{ position: "absolute", left: iconeEm.x - iconeLado / 2, top: iconeEm.y - iconeLado / 2, transform: `scale(${1 + 0.07 * estufa})`, zIndex: 3 }}>
          <IconeDoPrograma programa={programa} tamanho={iconeLado} brilho={0.6 * estufa} />
          {selo && carimbo > 0 && (
            <div style={{ position: "absolute", right: -iconeLado * 0.22, top: -iconeLado * 0.14, padding: `${lado * 0.035}px ${lado * 0.08}px`, borderRadius: 999, background: c.accent, color: c.onAccent, fontFamily: fonts.display, fontWeight: 800, fontSize: lado * 0.13, letterSpacing: "0.04em", whiteSpace: "nowrap", transform: `scale(${carimbo})`, opacity: Math.min(1, carimbo * 2) * (1 - vem), boxShadow: `0 6px 16px ${alpha(c.accent, 0.4)}` }}>
              {selo}
            </div>
          )}
        </div>
        {/* o arquivo na mão */}
        {arquivo && aparece > 0 && engole < 1 && (
          <div style={{ position: "absolute", left: pos.x - fileH * 0.4, top: pos.y - fileH * 0.5, opacity: aparece, transform: `scale(${(1 - 0.8 * engole) * (1 + 0.06 * (1 - assenta) * (t >= solta ? 1 : 0))}) rotate(${(1 - ida) * -10}deg)`, zIndex: 4 }}>
            <IconeDeArquivo tipo={arquivo.tipo} rotulo={arquivo.rotulo} cor={arquivo.cor} folha={folha} altura={fileH} />
          </div>
        )}
        {/* a mão segura a folha pelo canto de baixo à direita, por cima dela (o rótulo fica à vista) */}
        {arquivo && <Mao x={pos.x + fileH * (0.2 + 0.25 * saida3(maoSai))} y={pos.y + fileH * (0.26 + 0.35 * saida3(maoSai))} tamanho={fileH * 0.6} pega={pega} opacidade={aparece * (1 - maoSai)} zIndex={5} />}
        {/* o cartão de instalação */}
        {comCartao && vem > 0 && (
          <div style={{ position: "absolute", left: card.x, top: card.y, width: cw, height: ch, borderRadius: 26, background: alpha(tintaDoCartao() && chao === "escuro" ? mix(c.card, "#ffffff", 0.06) : mix(c.accent, "#141317", 0.9), 0.94), boxShadow: `0 40px 100px rgba(0,0,0,.5), 0 0 0 1.5px rgba(255,255,255,.12), inset 0 1px 0 rgba(255,255,255,.1)`, opacity: Math.min(1, vem * 1.6), transform: `scale(${0.6 + 0.4 * vem})`, transformOrigin: `${((canto.x - card.x) / cw) * 100}% ${((canto.y - card.y) / ch) * 100}%`, color: "#f4f3f7", fontFamily: fonts.text, padding: `${ch * 0.13}px ${cw * 0.05}px`, boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between", zIndex: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: cw * 0.035 }}>
              <IconeDeArquivo tipo={arquivo?.tipo} rotulo={arquivo?.rotulo} cor={arquivo?.cor} folha="clara" altura={ch * 0.36} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: ch * 0.13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: cw * 0.66 }}>{arquivo?.nome ?? programa?.nome ?? ""}</div>
                {arquivo?.detalhe && <div style={{ fontSize: ch * 0.075, color: "rgba(244,243,247,.55)", marginTop: ch * 0.02 }}>{arquivo.detalhe}</div>}
              </div>
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: cw * 0.015, fontSize: ch * 0.075, color: "rgba(244,243,247,.75)" }}>
                {pronto ? <span style={{ width: ch * 0.07, height: ch * 0.07, borderRadius: 99, background: c.good, boxShadow: `0 0 ${ch * 0.06}px ${alpha(c.good, 0.8)}`, transform: `scale(${0.4 + 0.6 * verde})` }} /> : <Spinner tamanho={ch * 0.08} cor="rgba(244,243,247,.8)" t={t} />}
                <span style={{ flex: 1 }}>{pronto ? (instalar?.feito ?? "") : (instalar?.texto ?? "")}</span>
                <span style={{ fontFamily: fonts.display, fontWeight: 600, fontSize: ch * 0.11, color: "#f4f3f7", fontVariantNumeric: "tabular-nums" }}>{Math.round(barra * 100)} %</span>
              </div>
              <div style={{ marginTop: ch * 0.05, height: ch * 0.022, borderRadius: 99, background: "rgba(255,255,255,.12)", overflow: "hidden" }}>
                <div style={{ width: `${barra * 100}%`, height: "100%", borderRadius: 99, background: pronto ? mix("#ffffff", c.good, 0.15 * verde) : "#f4f3f7", boxShadow: "0 0 10px rgba(255,255,255,.5)" }} />
              </div>
            </div>
          </div>
        )}
      </Mundo>
    </TelaCheia>
  );
};

/** O arco de luz atrás do cartão: o horizonte de um planeta na cor da marca, embaixo do quadro, que acende com o
    cartão e respira devagar. Fica fora do mundo (é o chão). Num chão claro, só o brilho, mais fraco. */
const ArcoDeLuz: React.FC<{ p: number; t: number; k: number; W: number; H: number; escuro: boolean }> = ({ p, t, k, W, H, escuro }) => {
  if (p <= 0) return null;
  const r = Math.max(W, H) * 0.62;
  const cx = W / 2;
  const cy = H * 0.5 + r * 0.72;
  const luz = mix(c.accent, "#ffffff", 0.25);
  const forca = escuro ? 1 : 0.55;
  return (
    <div style={{ position: "absolute", left: (cx - r) * k, top: (cy - r) * k, width: r * 2 * k, height: r * 2 * k, borderRadius: "50%", opacity: p * forca * (0.9 + 0.1 * Math.sin(t * 1.3)), background: escuro ? (tintaDoCartao() ? mix(c.card, c.accent, 0.04) : mix(c.accent, "#0b0a0d", 0.88)) : "transparent", boxShadow: `0 ${-6 * k}px ${18 * k}px ${-4 * k}px ${alpha(luz, 0.9)}, 0 ${-40 * k}px ${120 * k}px ${-10 * k}px ${alpha(c.accent, 0.55)}, inset 0 ${10 * k}px ${40 * k}px ${alpha(c.accent, 0.25)}` }} />
  );
};
