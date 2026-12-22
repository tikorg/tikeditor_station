import type { TelaBase } from "../base";
import { assenta, corpoQueCabe, Etiqueta, itensDe, MidiaDaMesa, PalcoClaro, quando, SOMBRA_DO_CARTAO } from "../claro";
import { meio } from "../escuro";

/* MOSAICO (2026-12-22): "em escala", "para todo mundo", "milhares": seis cartões com as fotos do pedido e, na palavra, a
   câmera se afasta e eles viram dezenas. As fotos se repetem; os cartões do fundo ficam parados (um vídeo por cartão do
   miolo, no máximo quatro tocando). */

export type MosaicoProps = TelaBase & {
  /** de 1 a 6 fotos ou vídeos; menos de seis se repetem */
  itens: { midia?: string }[];
  /** o segundo em que a câmera se afasta (fala:"escala") */
  abreEm?: number;
  /** uma frase curta no meio, depois que abre */
  texto?: string;
  /** o segundo da frase (sem ele, 0,5 s depois de abrir) */
  textoEm?: number;
};

/** Deitado, a grade é mais larga: 9 colunas não chegavam às laterais. */
const COLUNAS = { emPe: 9, deitado: 15 };
const FILAS = 17;

export const Mosaico: React.FC<MosaicoProps> = ({ em, ate, itens, abreEm, texto, textoEm }) => (
  <PalcoClaro em={em} ate={ate}>
    {({ t, u, w, h, area, deitado }) => {
      const lista = itensDe(itens, 6);
      const abre = quando(abreEm, em, Math.min(1.1, (ate - em) * 0.4));
      const z = meio(t, abre, 0.95);
      const vao = 26 * u;
      const COLS = deitado ? COLUNAS.deitado : COLUNAS.emPe;
      const cols = deitado ? 3 : 2;
      const filas = deitado ? 2 : 3;
      const cw = Math.min((area.w - vao * (cols - 1)) / cols, ((area.h - vao * (filas - 1)) / filas) * (deitado ? 1.4 : 1.3));
      const ch = Math.min((area.h - vao * (filas - 1)) / filas, cw * 0.86);
      const k = 1 - 0.68 * z;
      const mx = w / 2;
      const my = area.y + area.h / 2 + (h / 2 - area.y - area.h / 2) * z;
      const frase = assenta(t, quando(textoEm, em, abre + 0.5), 0.4);
      // a casa 0,0 do miolo na grade grande
      const c0 = Math.floor((COLS - cols) / 2);
      const f0 = Math.floor((FILAS - filas) / 2);
      const cartoes = [];
      for (let f = 0; f < FILAS; f++)
        for (let col = 0; col < COLS; col++) {
          const i = (f - f0) * cols + (col - c0);
          const miolo = col >= c0 && col < c0 + cols && f >= f0 && f < f0 + filas;
          const x = (col - c0 - (cols - 1) / 2) * (cw + vao);
          const y = (f - f0 - (filas - 1) / 2) * (ch + vao);
          const e = miolo ? assenta(t, i * 0.07, 0.4) : z > 0 ? 1 : 0;
          if (e <= 0 || Math.abs(x * k) > w / 2 + cw * k || Math.abs(y * k) > h / 2 + ch * k * 1.5) continue;
          const n = (col + f * 2 + (f % 3)) % Math.max(1, lista.length);
          const qual = miolo ? i % Math.max(1, lista.length) : n;
          cartoes.push(
            <div key={`${f}.${col}`} style={{ position: "absolute", left: x - cw / 2, top: y - ch / 2, width: cw, height: ch, padding: 11 * u, borderRadius: 24 * u, background: "#ffffff", boxShadow: SOMBRA_DO_CARTAO(u), opacity: Math.min(1, e * 2), transform: `scale(${(0.8 + 0.2 * e).toFixed(4)})` }}>
              <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 15 * u, overflow: "hidden" }}>
                <MidiaDaMesa midia={lista[qual]?.midia} de={em} ate={ate} n={qual} parado={!miolo || i >= 4} />
              </div>
            </div>
          );
        }
      return (
        <>
          <div style={{ position: "absolute", left: mx, top: my, transform: `scale(${k.toFixed(5)})` }}>{cartoes}</div>
          {texto && frase > 0 && (
            <div style={{ position: "absolute", left: 0, right: 0, top: area.y + area.h * 0.44, display: "flex", justifyContent: "center" }}>
              <Etiqueta id="texto" texto={texto} u={u} p={frase} tamanho={corpoQueCabe(texto, area.w * 0.86, 92 * u) / u} />
            </div>
          )}
        </>
      );
    }}
  </PalcoClaro>
);
