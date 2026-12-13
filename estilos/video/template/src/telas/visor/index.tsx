import { alpha, c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Cantos, chega, Chip, focoDe, Foto, PalcoEscuro, pousa, proporcao } from "../escuro";

/* VISOR (dynamic edit F17, 2026-12-07): uma imagem do pedido vira o quadro de uma câmera. O quadro cresce e pousa; os quatro cantos
   do visor entram de fora para dentro com o REC piscando e o relógio correndo; e a câmera de dentro aproxima do foco
   devagar no começo e cada vez mais depressa (medido: quase nada por 1 s, depois 1,77× em 1,25 s), até o fim do cartão:
   nunca para. Com `alvo`, colchetes pequenos pousam no ponto que a fala nomeia, com a pílula do que é.
   Tudo sobre o palco escuro (escuro.tsx). */

export type VisorProps = TelaBase & {
  /** a imagem (uma foto do cliente, um quadro do vídeo dele) */
  imagem?: string;
  /** a forma do quadro: "16:9", "9:16", "4:5", "1:1" (padrão: 16:9 no YouTube, 4:5 em pé e no Feed) */
  proporcao?: "16:9" | "1:1" | "4:5" | "9:16";
  /** para onde a câmera aproxima, em % da imagem (x da esquerda, y do alto) */
  foco?: { x?: number; y?: number };
  /** até quantas vezes a câmera chega no fim do cartão (1,2 a 3; padrão 1,8) */
  zoom?: number;
  /** o segundo em que a câmera começa a aproximar (sem ele, 1 s depois de entrar) */
  zoomEm?: number;
  /** o texto do REC (padrão "REC"; "" tira o REC e o relógio) */
  rec?: string;
  /** o rótulo do chip do zoom (padrão: só o número, "1,00×") */
  rotulo?: string;
  /** um ponto que a fala nomeia: colchetes em volta e a pílula com o texto */
  alvo?: { texto?: string; x?: number; y?: number };
  /** o segundo em que o alvo é marcado */
  alvoEm?: number;
};

/** O relógio do REC, "00:00:03:12" (horas, minutos, segundos, quadros). */
const relogio = (s: number) => {
  const q = Math.floor(Math.max(0, s) * 30);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(q / 108000))}:${p(Math.floor(q / 1800) % 60)}:${p(Math.floor(q / 30) % 60)}:${p(q % 30)}`;
};

export const Visor: React.FC<VisorProps> = ({ em, ate, imagem, proporcao: forma, foco: focoDito, zoom = 1.8, zoomEm, rec = "REC", rotulo, alvo, alvoEm }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      // sem forma dita: a do vídeo deitado no YouTube, 4:5 em pé (o quadro grande no celular)
      const r = proporcao(forma, deitado ? "16:9" : "4:5");
      // o quadro: o maior que cabe na área livre com folga (os cantos e o chip ficam dentro)
      const maxW = area.w * (deitado ? 0.74 : 0.96);
      const maxH = area.h * (deitado ? 0.8 : 0.62);
      const w = Math.min(maxW, maxH * r);
      const h = w / r;
      const u = Math.min(w, h) / 600;
      const entra = pousa(t, 0, 0.42);
      const cantos = pousa(t, 0.32, 0.4);
      const foco = focoDe(focoDito);
      // a câmera de dentro: devagar no começo, mais depressa até o fim (ease-in), nunca parada
      const z0 = Math.max(1.05, Math.min(3, Number(zoom) || 1.8));
      const de = (zoomEm ?? em + 1) - em;
      const p = Math.max(0, Math.min(1, (t - de) / Math.max(0.5, ate - em - de)));
      const z = 1 + (z0 - 1) * p * p;
      // o alvo, no quadro: o ponto da imagem visto pela câmera que aproxima em volta do foco
      const ax = alvo && alvo.x !== undefined ? foco.x + (Number(alvo.x) - foco.x) * z : 0;
      const ay = alvo && alvo.y !== undefined ? foco.y + (Number(alvo.y) - foco.y) * z : 0;
      const marca = alvo?.texto && alvoEm !== undefined ? pousa(t, alvoEm - em, 0.4) : 0;
      const lado = h * 0.26 * Math.min(1.6, z);
      const piscando = Math.floor(t * 2) % 2 === 0;
      return (
        <div style={{ position: "absolute", left: area.x + (area.w - w) / 2, top: area.y + (area.h - h) / 2, width: w, height: h, opacity: chega(t, 0, 0.18), transform: `scale(${(0.82 + 0.18 * entra).toFixed(4)})` }}>
          <Foto midia={imagem} foco={foco} zoom={z} raio={18 * u} style={{ position: "absolute", inset: 0, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.55), 0 0 0 ${1.5 * u}px ${alpha("#ffffff", 0.14)}` }}>
            {/* o véu do visor: as bordas um pouco mais escuras, o meio aceso */}
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,.28) 100%)", opacity: Math.min(1, cantos) }} />
            {marca > 0 && (
              <div style={{ position: "absolute", left: `${ax}%`, top: `${ay}%`, width: lado, height: lado, transform: "translate(-50%, -50%)" }}>
                <Cantos p={marca} braco={lado * 0.28} traco={3.2 * u} />
                <div style={{ position: "absolute", left: "50%", bottom: "100%", transform: `translate(-50%, ${-10 * u}px) scale(${(0.85 + 0.15 * Math.min(1, marca)).toFixed(3)})`, opacity: Math.min(1, marca * 1.5), padding: `${6 * u}px ${14 * u}px`, borderRadius: 999, background: c.accent, color: c.onAccent, fontFamily: fonts.text, fontWeight: 700, fontSize: 20 * u, whiteSpace: "nowrap", boxShadow: `0 ${8 * u}px ${24 * u}px ${alpha(c.accent, 0.45)}` }}>
                  <Pedaco id="alvo">{alvo?.texto}</Pedaco>
                </div>
              </div>
            )}
          </Foto>
          {/* os cantos do visor, um pouco para dentro da borda */}
          <div style={{ position: "absolute", inset: 18 * u }}>
            <Cantos p={cantos} braco={46 * u} traco={4.5 * u} />
          </div>
          {/* o chip do zoom, no alto à esquerda: o número segue a câmera */}
          <div style={{ position: "absolute", left: 36 * u, top: 34 * u }}>
            <Chip p={cantos} tamanho={20 * u} texto={rotulo ? `${rotulo} · ${z.toFixed(2).replace(".", ",")}×` : `${z.toFixed(2).replace(".", ",")}×`} />
          </div>
          {/* o REC piscando e o relógio, embaixo à esquerda */}
          {rec !== "" && (
            <div style={{ position: "absolute", left: 40 * u, bottom: 36 * u, display: "flex", alignItems: "center", gap: 12 * u, opacity: Math.min(1, cantos * 1.5), color: "#ffffff", fontFamily: fonts.text, fontWeight: 700, fontSize: 21 * u, letterSpacing: "0.04em", fontVariantNumeric: "tabular-nums", textShadow: "0 1px 6px rgba(0,0,0,.6)" }}>
              <div style={{ width: 15 * u, height: 15 * u, borderRadius: 99, background: c.bad, opacity: piscando ? 1 : 0.25, boxShadow: piscando ? `0 0 ${12 * u}px ${alpha(c.bad, 0.9)}` : "none" }} />
              <Pedaco id="rec" como="span">{rec}</Pedaco>
              <span style={{ fontWeight: 500, opacity: 0.85 }}>{relogio(t)}</span>
            </div>
          )}
        </div>
      );
    }}
  </PalcoEscuro>
);
