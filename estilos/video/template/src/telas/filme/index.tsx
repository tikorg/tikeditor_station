import { alpha, c, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { chega, Chip, comNumero, contar, Foto, imagemDa, midiasDe, PalcoEscuro, pousa } from "../escuro";

/* FILME (dynamic edit F18, 2026-12-07): uma tira de filme com os quadros do pedido e, em cima, o cartão que toca o vídeo. A tira
   enche da esquerda para a direita (0,67 s, freando); o cartão toca os quadros um atrás do outro, liso. Em `marcaEm` os
   quadros do meio TINGEM na cor de alerta (~6 quadros); em `pulaEm` eles APAGAM, só 1 a cada `passo` fica aceso, e o
   vídeo passa a pular: um anel salta de aceso em aceso a cada 0,6 s e o cartão TROCA de quadro seco, sem meio-termo.
   O chip conta os quadros que sobraram. Sobre o palco escuro. */

type Imagem = { midia?: string };
export type FilmeProps = TelaBase & {
  /** os quadros, em ordem (8 a 16; quadros seguidos do vídeo do cliente) */
  imagens?: Imagem[];
  /** o segundo em que os quadros do meio ficam na cor de alerta (padrão: 2,2 s depois de entrar) */
  marcaEm?: number;
  /** o segundo em que os marcados apagam e o vídeo passa a pular (padrão: 0,4 s depois de marcar) */
  pulaEm?: number;
  /** dos marcados, 1 a cada quantos fica (padrão 4) */
  passo?: number;
  /** o chip em cima da tira, com {n} no lugar dos quadros acesos ("{n} quadros") (opcional) */
  rotulo?: string;
};

export const Filme: React.FC<FilmeProps> = ({ em, ate, imagens, marcaEm, pulaEm, passo = 4, rotulo }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      const midias = midiasDe(imagens);
      const n = Math.max(6, Math.min(16, midias.length || 12));
      const u = Math.min(area.w, area.h) / 1000;
      // a tira: os quadros 16:9 lado a lado, com a faixa dos furos em cima e embaixo
      const gap = 6 * u;
      const fw = Math.min((area.w * 0.96 - gap * (n - 1) - 24 * u) / n, deitado ? 150 * u * 1.6 : 9999);
      const fh = fw * (9 / 16);
      const banda = Math.max(10, fh * 0.28);
      const sw = n * fw + (n - 1) * gap + 24 * u;
      const sh = fh + 2 * banda;
      // o cartão em cima: o maior que cabe no que sobra (16:9 deitado; 4:5 em pé, o quadro cortado como capa)
      const ar = deitado ? 16 / 9 : 4 / 5;
      const livreH = area.h - sh - 40 * u - (rotulo ? 70 * u : 0);
      const cw = Math.min(area.w * (deitado ? 0.62 : 0.9), livreH * 0.94 * ar);
      const chh = cw / ar;
      const blocoH = chh + 40 * u + sh + (rotulo ? 70 * u : 0);
      const top = area.y + (area.h - blocoH) / 2;
      const cx = area.x + (area.w - cw) / 2;
      const sx = area.x + (area.w - sw) / 2;
      const sy = top + chh + 40 * u;

      const m0 = (marcaEm ?? em + 2.2) - em;
      const p0 = (pulaEm ?? m0 + em + 0.4) - em;
      const i1 = Math.floor(n * 0.25);
      const i2 = Math.ceil(n * 0.75) - 1;
      const marcado = (i: number) => i >= i1 && i <= i2;
      const fica = (i: number) => !marcado(i) || (i - i1) % Math.max(1, Math.round(passo)) === 0;
      const acesos = Array.from({ length: n }, (_, i) => i).filter(fica);
      const tinge = chega(t, m0, 0.2);
      const apaga = chega(t, p0, 0.25);

      // o que o cartão mostra: antes de pular, todos os quadros a 12 por segundo; depois, só os acesos, um a cada 0,6 s
      const pulando = t >= p0;
      const k = pulando ? Math.floor((t - p0) / 0.6) % acesos.length : 0;
      const noCartao = pulando ? acesos[k]! : Math.max(0, Math.floor((t - 0.3) * 12)) % n;
      const anel = pulando ? pousa(t, p0 + Math.floor((t - p0) / 0.6) * 0.6, 0.3) : 0;
      const contados = pulando ? contar(t, n, acesos.length, p0, 0.4) : n;
      const toca = pousa(t, p0, 0.35);

      return (
        <>
          {/* o cartão que toca */}
          <div style={{ position: "absolute", left: cx, top, width: cw, height: chh, opacity: chega(t, 0.1, 0.2), transform: `scale(${(0.86 + 0.14 * pousa(t, 0.1, 0.45)).toFixed(4)})` }}>
            <Foto midia={imagemDa(midias, noCartao)} semente={noCartao} raio={18 * u} style={{ position: "absolute", inset: 0, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.55), 0 0 0 ${1.5 * u}px ${alpha("#ffffff", 0.12)}` }} />
            {/* o botão de tocar: pulsa quando o vídeo passa a pular */}
            <div style={{ position: "absolute", left: 28 * u, bottom: 26 * u, width: 64 * u, height: 64 * u, borderRadius: 99, background: alpha("#0b0a10", 0.7), border: `${2 * u}px solid ${alpha("#ffffff", 0.25)}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(1 + 0.18 * Math.sin(Math.PI * Math.min(1, toca))).toFixed(3)})` }}>
              <div style={{ width: 0, height: 0, marginLeft: 6 * u, borderTop: `${13 * u}px solid transparent`, borderBottom: `${13 * u}px solid transparent`, borderLeft: `${21 * u}px solid #ffffff` }} />
            </div>
          </div>
          {/* a tira */}
          <div style={{ position: "absolute", left: sx, top: sy, width: sw, height: sh, borderRadius: 10 * u, background: "#0d0c11", boxShadow: `0 ${16 * u}px ${40 * u}px rgba(0,0,0,.5)`, overflow: "hidden", clipPath: `inset(0 ${((1 - chega(t, 0, 0.67)) * 100).toFixed(2)}% 0 0)` }}>
            {[0, 1].map(lado => (
              <div key={lado} style={{ position: "absolute", left: 0, right: 0, [lado ? "bottom" : "top"]: banda * 0.3, height: banda * 0.4, backgroundImage: `repeating-linear-gradient(90deg, ${alpha("#ffffff", 0.28)} 0 ${banda * 0.5}px, transparent ${banda * 0.5}px ${banda * 1.1}px)`, borderRadius: 2 }} />
            ))}
            {Array.from({ length: n }, (_, i) => {
              // cada quadro nasce quando a tira chega nele (a tira freia no fim)
              const nasce = 0.67 * (1 - Math.cbrt(1 - i / n));
              const p = pousa(t, nasce, 0.18);
              const escuro = marcado(i) && !fica(i) ? apaga : 0;
              // a cor de alerta sai quando pula: os que ficam voltam ao normal, os outros vão ao escuro
              const cor = marcado(i) ? tinge * (1 - apaga) : 0;
              return (
                <div key={i} style={{ position: "absolute", left: 12 * u + i * (fw + gap), top: banda, width: fw, height: fh, opacity: Math.min(1, p * 1.5), transform: `scale(${(0.8 + 0.2 * p).toFixed(4)})` }}>
                  <Foto midia={imagemDa(midias, i)} semente={i} raio={3 * u} filtro={`brightness(${(1 - 0.85 * escuro).toFixed(3)})`} style={{ position: "absolute", inset: 0 }}>
                    {cor > 0 && <div style={{ position: "absolute", inset: 0, background: alpha(c.bad, 0.55 * cor), mixBlendMode: "normal" }} />}
                  </Foto>
                  {pulando && i === noCartao && <div style={{ position: "absolute", inset: -5 * u, borderRadius: 6 * u, border: `${Math.max(2, 4 * u)}px solid ${mix(c.accent, "#ffffff", 0.2)}`, boxShadow: `0 0 ${14 * u}px ${alpha(c.accent, 0.8)}`, transform: `scale(${(1.25 - 0.25 * anel).toFixed(3)})`, opacity: Math.min(1, anel * 1.5) }} />}
                </div>
              );
            })}
          </div>
          {rotulo && (
            <div style={{ position: "absolute", left: area.x, width: area.w, top: sy + sh + 18 * u, display: "flex", justifyContent: "center" }}>
              <Chip p={pousa(t, 0.5, 0.35)} tamanho={Math.max(20, 26 * u)} ponto={pulando ? c.bad : c.accent} texto={<Pedaco id="rotulo" como="span">{comNumero(rotulo, String(contados))}</Pedaco>} />
            </div>
          )}
        </>
      );
    }}
  </PalcoEscuro>
);
