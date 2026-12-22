import type { TelaBase } from "../base";
import { Pedaco } from "../base";
import { AbsoluteFill } from "remotion";
import { alpha, c, mix } from "../../theme";
import { Cantos, meio, PalcoEscuro } from "../escuro";
import { assenta, chega, itensDe, letraDaMesa, MidiaDaMesa, quando } from "../claro";

/* DETECÇÃO (2026-12-22): como uma câmera ou um sensor vê. O vídeo (ou a foto) enche o quadro, os cantos de um visor
   entram, uma varredura desce, e cada coisa é achada na palavra dela: cantos em volta, um véu amarelo e o nome numa
   pílula. No alerta, os contornos pulsam. Serve para qualquer coisa que "enxerga": um aparelho, um exame, um app. */

const ALERTA = "#ffd21f";

export type DeteccaoProps = TelaBase & {
  /** o vídeo ou a foto que enche o quadro */
  midia?: string;
  /** o segundo do arquivo em que o vídeo começa */
  inicio?: number;
  /** a pílula do alto: quem está vendo ("câmera") */
  rotulo?: string;
  /** o segundo em que a varredura desce */
  varreEm?: number;
  /** de 1 a 4 coisas achadas, onde estão na TELA (em % do quadro: o canto e o tamanho) e quando */
  alvos?: { texto?: string; x?: number; y?: number; w?: number; h?: number; em?: number }[];
  /** o segundo em que os contornos pulsam (fala:"avisa", "alerta") */
  alertaEm?: number;
};

export const Deteccao: React.FC<DeteccaoProps> = ({ em, ate, midia, inicio, rotulo, varreEm, alvos, alertaEm }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, w, h, deitado, area }) => {
      const u = Math.min(w, h) / 1080;
      const varre = quando(varreEm, em, 0.35);
      const s = meio(t, varre, 0.8);
      const alerta = quando(alertaEm, em);
      const bate = t >= alerta ? Math.exp(-2.4 * ((t - alerta) % 0.5)) : 0;
      const visor = assenta(t, 0.1, 0.4);
      const m = { x: deitado ? area.x * 0.7 : 64 * u, y: deitado ? 90 * u : area.y * 0.86, w: 0, h: 0 };
      m.w = w - 2 * m.x;
      m.h = h * (deitado ? 0.8 : 0.72) - m.y;
      return (
        <>
          <AbsoluteFill>
            <MidiaDaMesa midia={midia} inicio={inicio} de={em} ate={ate} />
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,10,26,.42) 0%, rgba(6,10,26,.06) 26%, rgba(6,10,26,.06) 62%, rgba(6,10,26,.5) 100%)" }} />
          </AbsoluteFill>
          <div style={{ position: "absolute", left: m.x, top: m.y, width: m.w, height: m.h }}>
            <Cantos p={visor} cor="#ffffff" braco={88 * u} traco={9 * u} />
            {rotulo && (
              <div style={{ position: "absolute", left: 40 * u, top: 40 * u, display: "inline-flex", alignItems: "center", gap: 14 * u, padding: `${10 * u}px ${24 * u}px`, borderRadius: 99, background: c.accent, color: c.onAccent, opacity: Math.min(1, visor * 1.6), ...letraDaMesa(38 * u) }}>
                <span style={{ width: 15 * u, height: 15 * u, borderRadius: 99, background: "currentColor", opacity: t % 1 < 0.6 ? 1 : 0.35 }} />
                <Pedaco id="rotulo" como="span">{rotulo}</Pedaco>
              </div>
            )}
          </div>
          {s > 0 && s < 1 && (
            <div style={{ position: "absolute", left: 0, right: 0, top: s * h - 260 * u, height: 260 * u, background: `linear-gradient(180deg, ${alpha(c.accent, 0)} 0%, ${alpha(mix(c.accent, "#ffffff", 0.25), 0.5)} 100%)`, borderBottom: `${5 * u}px solid ${mix(c.accent, "#ffffff", 0.55)}` }} />
          )}
          {itensDe(alvos, 4).map((a, i) => {
            const e = assenta(t, quando(a.em, em, varre + 0.5 + i * 0.3), 0.36);
            if (e <= 0) return null;
            const num = (v: unknown, padrao: number) => (typeof v === "number" && Number.isFinite(v) ? v : padrao);
            const larg = Math.max(6, Math.min(96, num(a.w, 30)));
            const alt = Math.max(4, Math.min(80, num(a.h, 20)));
            const x = Math.max(2, Math.min(98 - larg, num(a.x, 35)));
            const y = Math.max(4, Math.min(94 - alt, num(a.y, 40)));
            const corpo = Math.min(40 * u, (w * 0.8) / (0.6 * Math.max(4, (a.texto ?? "").length)));
            return (
              <div key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: `${larg}%`, height: `${alt}%`, transform: `scale(${(1 + 0.05 * bate).toFixed(4)})` }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 14 * u, background: alpha(ALERTA, (0.2 + 0.24 * bate) * Math.min(1, e)), boxShadow: bate > 0.02 ? `0 0 ${60 * u * bate}px ${alpha(ALERTA, 0.8 * bate)}` : undefined }} />
                <Cantos p={e} cor={ALERTA} braco={46 * u} traco={8 * u} />
                {a.texto && (
                  <div style={{ position: "absolute", ...(x + larg / 2 > 62 ? { right: 0 } : { left: 0 }), top: -corpo * 1.95, padding: `${corpo * 0.2}px ${corpo * 0.55}px`, borderRadius: 99, background: ALERTA, color: "#17151f", whiteSpace: "nowrap", opacity: chega(t, quando(a.em, em, varre + 0.5 + i * 0.3) + 0.08, 0.2), ...letraDaMesa(corpo) }}>
                    <Pedaco id={`alvos.${i}`} como="span">{a.texto}</Pedaco>
                  </div>
                )}
              </div>
            );
          })}
        </>
      );
    }}
  </PalcoEscuro>
);
