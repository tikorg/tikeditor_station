import type { TelaBase } from "../base";
import { Pedaco } from "../base";
import { c } from "../../theme";
import { assenta, corpoQueCabe, Etiqueta, itensDe, letraDaMesa, MidiaDaMesa, PalcoClaro, quando, SOMBRA_DO_CARTAO } from "../claro";

/* QUEM (2026-12-22): a pessoa de quem a notícia fala: a foto dela num cartão branco, o nome numa faixa da cor da marca
   com alças de seleção (como um nome marcado) e as etiquetas curtas que pousam na palavra ("20 anos", "autodidata"). */

export type QuemProps = TelaBase & {
  /** a foto ou o vídeo da pessoa */
  midia?: string;
  /** o segundo do arquivo em que o vídeo começa */
  inicio?: number;
  nome: string;
  /** o segundo em que o nome entra */
  nomeEm?: number;
  /** até 3 fatos curtos, cada um na palavra dele */
  fatos?: { texto?: string; em?: number }[];
};

export const Quem: React.FC<QuemProps> = ({ em, ate, midia, inicio, nome, nomeEm, fatos }) => (
  <PalcoClaro em={em} ate={ate}>
    {({ t, u, area, deitado }) => {
      const h = area.h * 0.9;
      const w = Math.min(area.w * (deitado ? 0.5 : 0.84), h * 0.86);
      const x = area.x + (area.w - w) / 2;
      const y = area.y + area.h * 0.02;
      const e = assenta(t, 0, 0.45);
      const n = assenta(t, quando(nomeEm, em, 0.35), 0.4);
      const faixa = Math.min(area.w * 0.96, w * 1.1);
      const corpo = corpoQueCabe(nome, faixa * 0.86, 92 * u);
      const alca = 20 * u;
      const lugares = [
        // nas beiras do cartão, fora do miolo de cima, onde fica o rosto
        { left: x - 34 * u, top: y + h * 0.07 },
        { right: 2 * area.x + area.w - x - w - 34 * u, top: y + h * 0.61 },
        { left: x - 34 * u, top: y + h * 0.68 },
      ];
      return (
        <>
          <div style={{ position: "absolute", left: x, top: y, width: w, height: h, padding: 16 * u, borderRadius: 34 * u, background: "#ffffff", boxShadow: SOMBRA_DO_CARTAO(u), opacity: Math.min(1, 0.35 + e), transform: `translateY(${((1 - e) * 90 * u).toFixed(1)}px) rotate(${((1 - e) * -3).toFixed(2)}deg)` }}>
            <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 22 * u, overflow: "hidden" }}>
              <MidiaDaMesa midia={midia} inicio={inicio} de={em} ate={ate} />
            </div>
          </div>
          {nome && n > 0 && (
            <div style={{ position: "absolute", left: area.x, width: area.w, top: y + h * 0.8, display: "flex", justifyContent: "center", opacity: Math.min(1, n * 2), transform: `scale(${(0.8 + 0.2 * n).toFixed(4)})` }}>
              <div style={{ position: "relative", padding: `${corpo * 0.24}px ${corpo * 0.42}px`, background: c.accent, color: c.onAccent, outline: `${4 * u}px solid #ffffff`, boxShadow: SOMBRA_DO_CARTAO(u) }}>
                <Pedaco id="nome">
                  <div style={{ ...letraDaMesa(corpo), whiteSpace: "nowrap" }}>{nome}</div>
                </Pedaco>
                {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b], i) => (
                  <span key={i} style={{ position: "absolute", width: alca, height: alca, background: "#ffffff", border: `${4 * u}px solid ${c.accent}`, [a ? "right" : "left"]: -alca / 2, [b ? "bottom" : "top"]: -alca / 2 }} />
                ))}
              </div>
            </div>
          )}
          {itensDe(fatos, 3).map((f, i) =>
            f.texto ? <Etiqueta key={i} id={`fatos.${i}`} texto={f.texto} u={u} p={assenta(t, quando(f.em, em, 0.9 + i * 0.5), 0.4)} tamanho={Math.min(48, (area.w * 0.42) / u / (0.58 * Math.max(4, f.texto.length)))} branca style={{ position: "absolute", ...lugares[i]!, rotate: `${[-4, 3, -2][i]}deg` }} /> : null
          )}
        </>
      );
    }}
  </PalcoClaro>
);
