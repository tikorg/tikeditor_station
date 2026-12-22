import type { TelaBase } from "../base";
import { alpha, c, mix } from "../../theme";
import { meio } from "../escuro";
import { assenta, Etiqueta, PalcoClaro, quando } from "../claro";
import { mapaDe, nomeDoPais } from "./contornos";

/* PAÍS (2026-12-22): o mapa que mostra de onde é a notícia. Começa no continente, voa até o país (que acende na cor da
   marca), o pino cai na cidade e a etiqueta diz o lugar. Os contornos são os de verdade, de qualquer país. */

export type PaisProps = TelaBase & {
  /** o código do país em duas letras (ISO 3166: "NG", "BR", "US") */
  pais: string;
  /** o nome que aparece (sem ele, o nome do país em português) */
  nome?: string;
  /** a cidade, acima do nome do país na etiqueta */
  cidade?: string;
  /** a latitude e a longitude da cidade (graus; sul e oeste negativos): onde o pino cai */
  lat?: number;
  lon?: number;
  /** o segundo em que a câmera voa até o país (sem ele, logo na entrada) */
  zoomEm?: number;
  /** o segundo em que o pino cai (na palavra do lugar) */
  pinoEm?: number;
};

export const Pais: React.FC<PaisProps> = ({ em, ate, pais, nome, cidade, lat, lon, zoomEm, pinoEm }) => (
  <PalcoClaro em={em} ate={ate} semGrade>
    {({ t, u, w, h, area }) => {
      const mapa = mapaDe(String(pais ?? ""));
      if (!mapa) return null;
      const voa = quando(zoomEm, em, 0.25);
      const cai = quando(pinoEm, em, voa + 0.55);
      const z = meio(t, voa, 0.6);
      const { caixa } = mapa;
      const cabe = Math.min((area.w * 0.8) / caixa.w, (area.h * 0.62) / caixa.h);
      // de longe: o continente em volta (nunca mais que ~70 graus de largura, nem menos que 3 vezes o país)
      const longe = Math.min(cabe / 2.6, w / 620);
      const escala = longe * (cabe / longe) ** z;
      const cx = caixa.x + caixa.w / 2;
      const cy = caixa.y + caixa.h / 2;
      const mx = w / 2;
      const my = area.y + area.h * 0.56;
      const temPonto = typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon);
      const [px, py] = temPonto ? mapa.ponto(lon, lat) : [cx, cy];
      const x = mx + (px - cx) * escala;
      const y = my + (py - cy) * escala;
      const p = assenta(t, cai, 0.45);
      const etiqueta = assenta(t, cai + 0.18, 0.4);
      const acende = meio(t, voa + 0.1, 0.35);
      const titulo = nome ?? nomeDoPais(pais) ?? "";
      const pino = 92 * u;
      const terra = mix(c.accent, "#ffffff", 0.68);
      const onda = t > cai + 0.25 ? ((t - cai - 0.25) % 1.4) / 1.4 : -1;
      // a etiqueta do lado do pino que tem mais espaço
      const direita = x < w * 0.56;
      return (
        <>
          <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <g transform={`translate(${mx} ${my}) scale(${escala}) translate(${-cx} ${-cy})`}>
              <path d={mapa.outros} fill={terra} stroke="#ffffff" strokeWidth={3 * u} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
              <path d={mapa.pais} fill={mix(terra, c.accent, acende)} stroke="#ffffff" strokeWidth={4 * u} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </g>
            {onda >= 0 && <ellipse cx={x} cy={y} rx={onda * 90 * u} ry={onda * 46 * u} fill="none" stroke="#ffffff" strokeWidth={5 * u} opacity={0.8 * (1 - onda)} />}
          </svg>
          {p > 0 && (
            <svg width={pino} height={pino * 1.3} viewBox="0 0 100 130" style={{ position: "absolute", left: x - pino / 2, top: y - pino * 1.27 - (1 - p) * 420 * u, overflow: "visible", opacity: Math.min(1, p * 3), filter: `drop-shadow(0 ${10 * u}px ${10 * u}px rgba(20,28,64,.35))` }}>
              <path d="M50 127 C40 98 8 80 8 47 A42 42 0 0 1 92 47 C92 80 60 98 50 127Z" fill="#ffc629" />
              <circle cx={50} cy={47} r={16} fill="#ffffff" />
            </svg>
          )}
          {etiqueta > 0 && (
            <div style={{ position: "absolute", top: y - pino * 1.2, ...(direita ? { left: x + pino * 0.62 } : { right: w - x + pino * 0.62 }), display: "flex", flexDirection: "column", alignItems: direita ? "flex-start" : "flex-end", gap: 8 * u }}>
              {cidade && <Etiqueta id="cidade" texto={cidade} u={u} p={etiqueta} tamanho={Math.min(56, (area.w * 0.4) / u / (0.6 * Math.max(4, cidade.length)))} branca />}
              {titulo && <Etiqueta id="nome" texto={titulo} u={u} p={assenta(t, cai + 0.28, 0.4)} tamanho={Math.min(cidade ? 38 : 56, (area.w * 0.4) / u / (0.6 * Math.max(4, titulo.length)))} style={{ boxShadow: `0 0 0 ${3 * u}px #ffffff, 0 ${10 * u}px ${28 * u}px ${alpha("#141c40", 0.25)}` }} />}
            </div>
          )}
        </>
      );
    }}
  </PalcoClaro>
);
