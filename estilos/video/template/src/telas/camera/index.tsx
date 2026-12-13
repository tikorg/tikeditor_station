import { alpha, c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { chega, Chip, focoDe, Foto, PalcoEscuro, pousa } from "../escuro";

/* CAMERA (dynamic edit F22, 2026-12-07): o painel de uma câmera sobre o palco escuro: a prévia (a imagem do pedido com o zoom de
   agora), a escada de enquadramento (3 degraus, do aberto ao fechado: o degrau do zoom de agora aceso), o número do zoom
   que rola e o gráfico do zoom no tempo, desenhado ao vivo. Cada momento da fala mexe em tudo junto: APROXIMA salta numa
   mola, AFASTA desce em ~0,5 s, CORTE é um degrau seco; entre eles o zoom anda devagar (o número nunca para: medido
   1,00 → 1,08× em ~2,5 s). Um balão com o rótulo do momento pousa no gráfico. */

type Momento = { tipo?: "aproxima" | "afasta" | "corte"; zoom?: number; em?: number; rotulo?: string };
export type CameraProps = TelaBase & {
  /** a imagem da prévia (um quadro do vídeo do cliente) */
  imagem?: string;
  /** para onde o zoom aproxima, em % da imagem */
  foco?: { x?: number; y?: number };
  /** os degraus da escada (3, no máximo 4), do mais aberto ao mais fechado: [{ texto }] ("Corpo", "Busto", "Rosto") */
  degraus?: { texto?: string }[];
  /** os momentos: o que a câmera faz, até quanto e quando */
  momentos?: Momento[];
  /** o nome do número (padrão "Zoom") */
  rotulo?: string;
};

const DERIVA_DO_ZOOM = 0.03;
const MAX_Z = 3;

/** O zoom no segundo `t` (da tela), seguindo os momentos em ordem. */
type Passo = { tipo: "aproxima" | "afasta" | "corte"; zoom: number; s: number; rotulo?: string; i: number };
const zoomEm = (t: number, momentos: Passo[]) => {
  let z = 1 + DERIVA_DO_ZOOM * Math.max(0, t);
  let antes = 1;
  let desde = -1;
  for (const m of momentos) {
    if (t < m.s) break;
    // o zoom de quando o momento começa, que vem do anterior andando devagar
    const de = desde < 0 ? 1 + DERIVA_DO_ZOOM * m.s : antes + DERIVA_DO_ZOOM * 0.6 * Math.max(0, m.s - desde - 0.5);
    const para = m.zoom;
    const p = m.tipo === "corte" ? 1 : m.tipo === "afasta" ? chega(t, m.s, 0.5) : pousa(t, m.s, 0.45);
    z = de + (para - de) * p;
    antes = para;
    desde = m.s;
    // depois que chegou, anda devagar de novo
    z += DERIVA_DO_ZOOM * 0.6 * Math.max(0, t - m.s - 0.5);
  }
  return Math.max(1, Math.min(MAX_Z + 0.3, z));
};

export const Camera: React.FC<CameraProps> = ({ em, ate, imagem, foco: focoDito, degraus, momentos, rotulo = "Zoom" }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      const foco = focoDe(focoDito);
      const ditos = (Array.isArray(degraus) ? degraus : []).map(d => (typeof d?.texto === "string" ? d.texto : "")).filter(Boolean);
      const passos = (ditos.length ? ditos : ["Longe", "Meio", "Perto"]).slice(0, 4);
      const ms = (Array.isArray(momentos) ? momentos : [])
        .map((m, i): Passo | null => (typeof m?.em === "number" ? { tipo: m.tipo === "afasta" || m.tipo === "corte" ? m.tipo : "aproxima", zoom: Math.max(1, Math.min(MAX_Z, Number(m.zoom) || 1.6)), s: m.em - em, rotulo: m.rotulo, i } : null))
        .filter((m): m is Passo => m !== null)
        .sort((a, b) => a.s - b.s);
      const z = zoomEm(t, ms);
      const zMax = Math.max(2, ...ms.map(m => m.zoom)) + 0.15;
      // o degrau aceso: o zoom de agora repartido entre 1 e o maior zoom dos momentos
      const degrau = Math.max(0, Math.min(passos.length - 1, Math.floor(((z - 1) / Math.max(0.01, zMax - 1)) * passos.length)));
      const u = Math.min(area.w, area.h) / 1000;
      const entra = pousa(t, 0, 0.5);

      // o painel
      const pw = area.w * (deitado ? 0.9 : 0.96);
      const pad = 26 * u;
      // em pé: a prévia 4:3 no alto, a escada e o número numa linha, o gráfico embaixo; o painel tem a altura disso
      const linhaH = 150 * u;
      const graficoH = deitado ? area.h * 0.86 * 0.26 : 230 * u;
      const prevW2 = deitado ? Math.min((pw - 3 * pad) * 0.64, (area.h * 0.86 - graficoH - 3 * pad) * (16 / 9)) : pw - 2 * pad;
      const prevH = deitado ? prevW2 * (9 / 16) : Math.min(prevW2 * 0.75, area.h * 0.9 - graficoH - linhaH - 4 * pad);
      const ph = deitado ? area.h * 0.86 : prevH + linhaH + graficoH + 4 * pad;
      const px = area.x + (area.w - pw) / 2;
      const py = area.y + (area.h - ph) / 2;
      const colX = deitado ? pad * 2 + prevW2 : pad;
      const colY = deitado ? pad : pad * 2 + prevH;
      const colW = deitado ? pw - prevW2 - 3 * pad : pw - 2 * pad;
      const gy = ph - pad - graficoH;

      // o gráfico: o tempo da tela no x, o zoom no y; a linha até agora
      const dur = Math.max(1, ate - em);
      const gw = pw - 2 * pad;
      const ptos: string[] = [];
      const agora = Math.max(0, Math.min(dur, t));
      for (let k = 0; k <= 80; k++) {
        const s = (agora * k) / 80;
        const zz = zoomEm(s, ms);
        ptos.push(`${((s / dur) * gw).toFixed(1)},${(graficoH - ((zz - 1) / (zMax - 1)) * graficoH * 0.86 - graficoH * 0.07).toFixed(1)}`);
      }
      const ponta = ptos.at(-1)!.split(",").map(Number);

      return (
        <div style={{ position: "absolute", left: px, top: py, width: pw, height: ph, borderRadius: 22 * u, background: mix(c.accent, "#121117", 0.9), border: `${1.5 * u}px solid ${alpha("#ffffff", 0.1)}`, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.55)`, opacity: chega(t, 0, 0.35), transform: `scale(${(0.94 + 0.06 * entra).toFixed(4)})` }}>
          {/* a prévia */}
          <div style={{ position: "absolute", left: pad, top: pad, width: prevW2, height: prevH }}>
            <Foto midia={imagem} foco={foco} zoom={z} raio={14 * u} style={{ position: "absolute", inset: 0 }} />
            <div style={{ position: "absolute", left: 18 * u, top: 16 * u }}>
              <Chip p={pousa(t, 0.25, 0.3)} tamanho={Math.max(16, 22 * u)} ponto={c.bad} texto="REC" />
            </div>
          </div>
          {/* a escada e o número */}
          <div style={{ position: "absolute", left: colX, top: colY, width: colW, display: "flex", flexDirection: deitado ? "column" : "row", gap: 14 * u, alignItems: deitado ? "stretch" : "flex-end" }}>
            <div style={{ display: "flex", flexDirection: deitado ? "column" : "row", gap: 10 * u, flex: deitado ? undefined : 1 }}>
              {passos.map((texto, i) => {
                const aceso = i === degrau;
                const p = pousa(t, 0.2 + i * 0.08, 0.35);
                return (
                  <div key={i} style={{ flex: deitado ? undefined : 1, display: "flex", alignItems: "center", gap: 12 * u, padding: `${14 * u}px ${18 * u}px`, borderRadius: 14 * u, background: aceso ? c.accent : alpha("#ffffff", 0.06), color: aceso ? c.onAccent : alpha("#ffffff", 0.72), fontFamily: fonts.text, fontWeight: 700, fontSize: 26 * u, opacity: Math.min(1, p * 1.4), transform: `translateX(${((1 - p) * 20).toFixed(2)}px) scale(${aceso ? 1.03 : 1})`, boxShadow: aceso ? `0 0 ${20 * u}px ${alpha(c.accent, 0.5)}` : undefined }}>
                    {/* os degraus: barras que crescem do aberto ao fechado */}
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 3 * u }}>
                      {passos.map((_, j) => (
                        <div key={j} style={{ width: 6 * u, height: (10 + j * 7) * u, borderRadius: 2, background: j <= i ? (aceso ? c.onAccent : alpha("#ffffff", 0.7)) : alpha("#ffffff", 0.18) }} />
                      ))}
                    </div>
                    <Pedaco id={`degraus.${i}`} como="span">{texto}</Pedaco>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: `${16 * u}px ${18 * u}px`, borderRadius: 14 * u, background: alpha("#000000", 0.3), color: "#ffffff", fontFamily: fonts.display, fontVariantNumeric: "tabular-nums", minWidth: deitado ? undefined : 190 * u, opacity: chega(t, 0.3, 0.3) }}>
              <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 20 * u, color: alpha("#ffffff", 0.6) }}>
                {/* o tom apagado na cor (não na opacidade): a cor que a pessoa escolhe para a peça sai inteira */}
                <Pedaco id="rotulo" como="span">{rotulo}</Pedaco>
              </div>
              <div style={{ fontWeight: 800, fontSize: (deitado ? 84 : 54) * u, lineHeight: 1.1 }}>{z.toFixed(2).replace(".", ",")}×</div>
            </div>
          </div>
          {/* o gráfico, desenhado ao vivo */}
          <div style={{ position: "absolute", left: pad, top: gy, width: gw, height: graficoH, borderRadius: 12 * u, background: alpha("#000000", 0.25), opacity: chega(t, 0.2, 0.3) }}>
            <svg width={gw} height={graficoH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              {[0.25, 0.5, 0.75].map(f => (
                <line key={f} x1={0} x2={gw} y1={graficoH * f} y2={graficoH * f} stroke={alpha("#ffffff", 0.06)} strokeWidth={1} />
              ))}
              <polyline points={ptos.join(" ")} fill="none" stroke={c.accent} strokeWidth={Math.max(2, 4 * u)} strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 ${6 * u}px ${alpha(c.accent, 0.7)})` }} />
              <circle cx={ponta[0]} cy={ponta[1]} r={7 * u} fill="#ffffff" />
            </svg>
            {ms.map(m => {
              const p = pousa(t, m.s, 0.35);
              if (p <= 0) return null;
              const x = (Math.max(0, m.s) / dur) * gw;
              const texto = m.rotulo ?? (m.tipo === "aproxima" ? "aproxima" : m.tipo === "afasta" ? "afasta" : "corte");
              return (
                <div key={m.i} style={{ position: "absolute", left: Math.max(60 * u, Math.min(gw - 60 * u, x)), top: 10 * u, transform: `translate(-50%, 0) scale(${(0.7 + 0.3 * p).toFixed(3)})`, opacity: Math.min(1, p * 1.5), padding: `${6 * u}px ${12 * u}px`, borderRadius: 999, background: m.tipo === "corte" ? "#ffffff" : c.accent, color: m.tipo === "corte" ? "#111" : c.onAccent, fontFamily: fonts.text, fontWeight: 700, fontSize: 18 * u, whiteSpace: "nowrap" }}>
                  <Pedaco id={`momentos.${m.i}`} como="span">{texto}</Pedaco>
                </div>
              );
            })}
          </div>
        </div>
      );
    }}
  </PalcoEscuro>
);
