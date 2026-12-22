import type { TelaBase } from "../base";
import { Pedaco } from "../base";
import { alpha, c, mix } from "../../theme";
import { meio } from "../escuro";
import { assenta, chega, corpoQueCabe, letraDaMesa, MidiaInteira, PalcoClaro, quando } from "../claro";

/* PEDESTAL (2026-12-22): uma coisa em cima de um pedestal branco com o preço numa placa. Na palavra que diz que ela é
   cara, difícil ou para poucos, o pedestal CRESCE, a câmera se afasta, uma escada curta chega do lado e uma seta
   pontilhada sobe até onde a escada não alcança: "inacessível" sem escrever a palavra. Sem `cresceEm`, é só a vitrine. */

export type PedestalProps = TelaBase & {
  /** a coisa em cima: uma imagem do projeto SEM fundo (PNG recortado) */
  imagem?: string;
  /** a placa do pedestal: o preço ou o nome curto */
  placa?: string;
  /** a linha pequena da placa (o modelo, a fonte do preço) */
  detalhe?: string;
  /** o segundo em que a placa aparece */
  placaEm?: number;
  /** o segundo em que o pedestal cresce e a escada chega (fala:"inacessível") */
  cresceEm?: number;
  /** o segundo em que a seta pontilhada sobe (sem ele, 0,9 s depois de crescer) */
  setaEm?: number;
};

const Escada: React.FC<{ altura: number }> = ({ altura }) => (
  <svg height={altura} width={altura * 0.62} viewBox="0 0 124 200" style={{ display: "block", overflow: "visible" }}>
    <g stroke="#8a5a26" strokeWidth={7} strokeLinecap="round">
      <line x1={74} y1={14} x2={116} y2={194} />
      <line x1={58} y1={14} x2={94} y2={194} opacity={0.55} />
      {[70, 116, 160].map(y => <line key={y} x1={58 + ((y - 14) / 180) * 36} y1={y} x2={74 + ((y - 14) / 180) * 42} y2={y} strokeWidth={5} />)}
    </g>
    {[46, 82, 118, 154].map(y => {
      const f = (y - 10) / 184;
      return <rect key={y} x={42 - f * 32} y={y} width={34 + f * 40} height={11} rx={3} fill="#e2ab63" stroke="#b67c37" strokeWidth={2} />;
    })}
    <path d="M40 10 L8 196" stroke="#cf9147" strokeWidth={12} strokeLinecap="round" />
    <path d="M78 10 L86 196" stroke="#cf9147" strokeWidth={12} strokeLinecap="round" />
    <rect x={30} y={3} width={58} height={15} rx={5} fill="#e9b871" stroke="#b67c37" strokeWidth={2} />
  </svg>
);

export const Pedestal: React.FC<PedestalProps> = ({ em, ate, imagem, placa, detalhe, placaEm, cresceEm, setaEm }) => (
  <PalcoClaro em={em} ate={ate} semGrade>
    {({ t, u, area }) => {
      const sobe = quando(cresceEm, em);
      const g = Number.isFinite(sobe) ? Math.min(1.03, assenta(t, sobe, 0.85)) : 0;
      const seta = meio(t, quando(setaEm, em, sobe + 0.9), 0.55);
      const chao = area.y + area.h * 0.97;
      const entre = (a: number, b: number) => a + (b - a) * g;
      // de perto: a coisa grande num pedestal baixo; de longe: pequena no alto de uma coluna
      const larg = entre(Math.min(area.w * 0.62, 600 * u), 250 * u);
      const alto = entre(area.h * 0.38, area.h * 0.72);
      const objW = entre(Math.min(area.w * 0.92, 900 * u), 470 * u);
      const objH = entre(area.h * 0.46, area.h * 0.22);
      const x = entre(area.x + area.w / 2, area.x + area.w / 2 + 150 * u);
      const topo = chao - alto;
      const marca = assenta(t, quando(placaEm, em, 0.25), 0.4);
      const escada = Number.isFinite(sobe) ? assenta(t, sobe + 0.12, 0.6) : 0;
      const escadaH = area.h * 0.3;
      const escadaX = x - larg / 2 - escadaH * 0.62 - 90 * u;
      const placaW = larg * entre(0.66, 0.92);
      const sombra = mix(c.accent, "#8f9cc4", 0.75);
      const aba = larg * 0.075;
      return (
        <>
          <div style={{ position: "absolute", left: x - larg * 0.85, top: chao - 34 * u, width: larg * 1.9, height: 80 * u, borderRadius: "50%", background: `radial-gradient(closest-side, ${alpha(sombra, 0.6)}, ${alpha(sombra, 0)})` }} />
          {/* a coluna: um cilindro branco, a base e o tampo mais largos */}
          <div style={{ position: "absolute", left: x - larg / 2, top: topo + aba * 0.8, width: larg, height: alto - aba * 1.6, background: "linear-gradient(90deg, #cfd4e6 0%, #f2f4fb 16%, #ffffff 44%, #f3f5fb 72%, #c6cce1 100%)" }} />
          {[topo, chao - aba * 1.7].map((y, i) => (
            <div key={i} style={{ position: "absolute", left: x - larg / 2 - aba, top: y, width: larg + 2 * aba, height: aba * 1.7, borderRadius: `${aba * 0.7}px`, background: "linear-gradient(90deg, #c9cfe2 0%, #f5f7fd 18%, #ffffff 46%, #eef1f9 76%, #bcc4dc 100%)", boxShadow: `0 ${aba * 0.35}px ${aba * 0.6}px ${alpha(sombra, 0.35)}` }} />
          ))}
          <div style={{ position: "absolute", left: x - objW / 2, top: topo - objH + 6 * u, width: objW, height: objH, filter: `drop-shadow(0 ${14 * u}px ${12 * u}px rgba(26,34,70,.28))` }}>
            <Pedaco id="@imagem" style={{ position: "absolute", inset: 0 }}>
              <MidiaInteira midia={imagem} noPe />
            </Pedaco>
          </div>
          {placa && marca > 0 && (
            <div style={{ position: "absolute", left: x - placaW / 2, top: topo + entre(alto * 0.3, alto * 0.12), width: placaW, padding: `${larg * 0.05}px ${larg * 0.05}px`, borderRadius: 16 * u, background: c.accent, color: c.onAccent, textAlign: "center", opacity: Math.min(1, marca * 2), transform: `scale(${(0.75 + 0.25 * marca).toFixed(4)})`, boxShadow: `0 ${8 * u}px ${22 * u}px ${alpha(c.accent, 0.35)}` }}>
              <Pedaco id="placa">
                <div style={{ ...letraDaMesa(corpoQueCabe(placa, placaW * 0.84, 84 * u)), whiteSpace: "nowrap" }}>{placa}</div>
              </Pedaco>
              {detalhe && (
                <Pedaco id="detalhe">
                  <div style={{ ...letraDaMesa(Math.max(entre(24, 19) * u, corpoQueCabe(detalhe, placaW * 0.84, 28 * u))), fontWeight: 600, marginTop: 5 * u, opacity: 0.92 }}>{detalhe}</div>
                </Pedaco>
              )}
            </div>
          )}
          {escada > 0 && (
            <div style={{ position: "absolute", left: escadaX - (1 - escada) * 500 * u, top: chao - escadaH + 8 * u }}>
              <Escada altura={escadaH} />
            </div>
          )}
          {seta > 0 && (() => {
            const pe = chao - escadaH - 30 * u;
            const alcance = (pe - (topo - objH * 0.5)) * seta;
            const sx = escadaX + escadaH * 0.3;
            return (
              <svg style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", overflow: "visible" }}>
                <line x1={sx} y1={pe} x2={sx} y2={pe - alcance} stroke={c.accent} strokeWidth={8 * u} strokeLinecap="round" strokeDasharray={`0 ${20 * u}`} />
                <path d={`M${sx - 24 * u} ${pe - alcance + 6 * u} L${sx} ${pe - alcance - 20 * u} L${sx + 24 * u} ${pe - alcance + 6 * u}`} fill="none" stroke={c.accent} strokeWidth={10 * u} strokeLinecap="round" strokeLinejoin="round" opacity={chega(seta, 0, 0.2)} />
              </svg>
            );
          })()}
        </>
      );
    }}
  </PalcoClaro>
);
