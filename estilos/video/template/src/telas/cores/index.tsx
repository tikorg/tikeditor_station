import { alpha, c, fonts, luminance, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { chega, contar, Foto, PalcoEscuro, pousa, useProporcaoDaImagem } from "../escuro";

/* CORES (dynamic edit F23, 2026-12-07): o painel de cores sobre o palco escuro. A prévia com a imagem do pedido; em `varreEm` uma
   LINHA DE VARREDURA atravessa a prévia da esquerda para a direita (~0,6 s, medido) e cada amostra acende com um anel
   (conta-gotas) quando a linha passa por ela; as pílulas de cor entram em fila (0,08 s cada), cada uma com a cor e o nome;
   as barras enchem com o número contando (~0,5 s cada), na ordem da fala. As cores são as que o pedido dá (lidas da imagem
   pelo agente), nunca inventadas. */

type Amostra = { x?: number; y?: number; cor?: string; nome?: string };
type Barra = { rotulo?: string; valor?: number; em?: number };
export type CoresProps = TelaBase & {
  /** a imagem (um quadro do vídeo do cliente, uma foto) */
  imagem?: string;
  /** as cores lidas na imagem: onde (em %) e qual (#rrggbb), com um nome opcional ("pele", "fundo") */
  amostras?: Amostra[];
  /** as barras: o rótulo, o valor (0 a 100) e o segundo em que enche */
  barras?: Barra[];
  /** o segundo em que a linha atravessa a prévia (padrão: 0,5 s depois de entrar) */
  varreEm?: number;
};

const VARRE = 0.6;
const hexOk = (v: unknown) => (typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : null);

export const Cores: React.FC<CoresProps> = ({ em, ate, imagem, amostras, barras, varreEm }) => {
  // a prévia tem a forma da imagem: os anéis (em % da imagem) caem no ponto certo, sem corte
  const r = useProporcaoDaImagem(imagem) ?? 16 / 9;
  return (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      const as = (Array.isArray(amostras) ? amostras : []).slice(0, 6).map((a, i) => ({ x: Math.max(0, Math.min(100, Number(a?.x ?? 50))), y: Math.max(0, Math.min(100, Number(a?.y ?? 50))), cor: hexOk(a?.cor) ?? mix(c.accent, "#ffffff", 0.2 * i), nome: a?.nome, i }));
      const bs = (Array.isArray(barras) ? barras : []).slice(0, 5).map((b, i) => ({ rotulo: b?.rotulo ?? "", valor: Math.max(0, Math.min(100, Number(b?.valor) || 0)), s: typeof b?.em === "number" ? b.em - em : null, i }));
      const u = Math.min(area.w, area.h) / 1000;
      const v0 = (varreEm ?? em + 0.5) - em;
      const varre = chega(t, v0, VARRE);
      const linhaX = Math.min(1, Math.max(0, (t - v0) / VARRE));
      const fimVarre = v0 + VARRE;

      const pw = area.w * (deitado ? 0.9 : 0.96);
      const pad = 26 * u;
      // em pé, o painel tem a altura do que leva: a prévia, as pílulas (uma ou duas linhas) e as barras
      const colunaH = (as.length > 4 ? 2 : 1) * 56 * u + 22 * u + bs.length * 74 * u;
      const caixaW = deitado ? (pw - 3 * pad) * 0.56 : pw - 2 * pad;
      const caixaH = deitado ? area.h * 0.8 - 2 * pad : Math.min(area.h * 0.5, area.h * 0.9 - colunaH - 3 * pad);
      const prevW2 = Math.min(caixaW, caixaH * r);
      const prevH = prevW2 / r;
      const ph = deitado ? area.h * 0.8 : prevH + colunaH + 3 * pad;
      const px = area.x + (area.w - pw) / 2;
      const py = area.y + (area.h - ph) / 2;
      const colX = deitado ? 2 * pad + caixaW : pad;
      const colY = deitado ? pad : 2 * pad + prevH;
      const colW = deitado ? pw - caixaW - 3 * pad : pw - 2 * pad;
      const entra = pousa(t, 0, 0.5);

      return (
        <div style={{ position: "absolute", left: px, top: py, width: pw, height: ph, borderRadius: 22 * u, background: mix(c.accent, "#121117", 0.9), border: `${1.5 * u}px solid ${alpha("#ffffff", 0.1)}`, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.55)`, opacity: chega(t, 0, 0.35), transform: `scale(${(0.94 + 0.06 * entra).toFixed(4)})` }}>
          {/* a prévia e a varredura */}
          <div style={{ position: "absolute", left: deitado ? pad + (caixaW - prevW2) / 2 : pad + (pw - 2 * pad - prevW2) / 2, top: deitado ? (ph - prevH) / 2 : pad, width: prevW2, height: prevH, borderRadius: 14 * u, overflow: "hidden" }}>
            <Foto midia={imagem} raio={0} style={{ position: "absolute", inset: 0 }} />
            {t >= v0 && linhaX < 1 && (
              <>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${linhaX * 100}%`, background: alpha("#ffffff", 0.08) }} />
                <div style={{ position: "absolute", top: 0, bottom: 0, left: `${linhaX * 100}%`, width: 4 * u, transform: "translateX(-50%)", background: "#ffffff", boxShadow: `0 0 ${18 * u}px ${6 * u}px ${alpha(c.accent, 0.7)}` }} />
              </>
            )}
            {as.map(a => {
              // o anel acende quando a linha passa por ele
              const p = pousa(t, v0 + (a.x / 100) * VARRE, 0.35);
              if (p <= 0) return null;
              const d = 46 * u;
              return (
                <div key={a.i} style={{ position: "absolute", left: `${a.x}%`, top: `${a.y}%`, width: d, height: d, transform: `translate(-50%, -50%) scale(${(0.5 + 0.5 * p).toFixed(3)})`, opacity: Math.min(1, p * 1.5), borderRadius: 99, border: `${4 * u}px solid #ffffff`, background: a.cor, boxShadow: `0 0 0 ${2 * u}px ${alpha("#000000", 0.35)}, 0 ${6 * u}px ${16 * u}px rgba(0,0,0,.45)` }} />
              );
            })}
          </div>
          {/* as pílulas e as barras */}
          <div style={{ position: "absolute", left: colX, top: colY, width: colW, display: "flex", flexDirection: "column", gap: 22 * u }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 * u }}>
              {as.map((a, k) => {
                const p = pousa(t, fimVarre + 0.05 + k * 0.08, 0.35);
                if (p <= 0) return null;
                const claro = luminance(a.cor) > 0.45;
                return (
                  <div key={a.i} style={{ display: "flex", alignItems: "center", gap: 10 * u, padding: `${9 * u}px ${16 * u}px ${9 * u}px ${9 * u}px`, borderRadius: 999, background: alpha("#ffffff", 0.07), color: "#ffffff", fontFamily: fonts.text, fontWeight: 600, fontSize: 22 * u, opacity: Math.min(1, p * 1.5), transform: `translateY(${((1 - Math.min(1, p)) * 16).toFixed(2)}px) scale(${(0.8 + 0.2 * p).toFixed(3)})` }}>
                    <div style={{ width: 34 * u, height: 34 * u, borderRadius: 99, background: a.cor, boxShadow: claro ? `inset 0 0 0 ${1.5 * u}px ${alpha("#000000", 0.25)}` : undefined }} />
                    <Pedaco id={`amostras.${a.i}`} como="span">{a.nome || a.cor.toUpperCase()}</Pedaco>
                  </div>
                );
              })}
            </div>
            {bs.map((b, k) => {
              const s = b.s ?? fimVarre + 0.4 + k * 0.5;
              const p = pousa(t, s - 0.15, 0.3);
              if (p <= 0) return null;
              const enche = chega(t, s, 0.5);
              const cor = as[k % Math.max(1, as.length)]?.cor ?? c.accent;
              return (
                <div key={b.i} style={{ opacity: Math.min(1, p * 1.5) }}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#ffffff", fontFamily: fonts.text, fontWeight: 600, fontSize: 24 * u, marginBottom: 8 * u }}>
                    <Pedaco id={`barras.${b.i}`} como="span">{b.rotulo}</Pedaco>
                    <span style={{ fontFamily: fonts.display, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{contar(t, 0, b.valor, s, 0.5)}%</span>
                  </div>
                  <div style={{ height: 16 * u, borderRadius: 99, background: alpha("#ffffff", 0.08), overflow: "hidden" }}>
                    <div style={{ width: `${b.valor * enche}%`, height: "100%", borderRadius: 99, background: cor, boxShadow: `0 0 ${12 * u}px ${alpha(cor, 0.6)}` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }}
  </PalcoEscuro>
  );
};
