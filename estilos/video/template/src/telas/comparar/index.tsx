import { useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { alpha, FPS, fonts, useLayout } from "../../theme";
import { Lugar, type TelaBase } from "../base";
import { Brilhinho } from "../videos/adesivos";
import { MidiaDoCartao } from "../videos/midia";

/* COMPARAR (dynamic edit, 2026-12-07; medido num vídeo de referência): dois cartões em pé
   lado a lado (o original e a cópia, o antes e o depois, o certo e o errado). Medido: os dois aproximam no assunto
   (1 → 1,35, 0,35 s, saindo rápido); no `julgaEm` o vencedor ganha um halo dourado (0,2 s) e brilhinhos que piscam
   em volta, e o outro perde a cor até o cinza (0,3 s). O cartão vai com `escurece`: a pessoa atrás escurece e
   desfoca (SOB, peca/linha.ts). */

export type CompararProps = TelaBase & {
  /** os dois cartões, da esquerda para a direita: o vídeo (ou a imagem) e uma palavra opcional */
  itens: { midia?: string; palavra?: string }[];
  /** qual vence: "esquerda" (padrão) ou "direita" */
  vencedor?: "esquerda" | "direita";
  /** o segundo do julgamento; sem ele, 0,4 s depois de o cartão entrar */
  julgaEm?: number;
};

const OURO = "#ffc94a";
/** Os brilhinhos em volta do vencedor: onde (fração do cartão), o tamanho e o atraso de cada um. */
const BRILHOS = [
  { x: -0.08, y: 0.12, s: 0.16, d: 0.12 },
  { x: 1.06, y: 0.3, s: 0.12, d: 0.22 },
  { x: -0.1, y: 0.62, s: 0.1, d: 0.32 },
  { x: 1.1, y: 0.78, s: 0.15, d: 0.18 },
  { x: 0.5, y: -0.06, s: 0.11, d: 0.4 },
  { x: 0.2, y: 1.05, s: 0.09, d: 0.28 },
];

export const Comparar: React.FC<CompararProps> = ({ em, ate, lado = "centro", itens: itensDitos, vencedor = "esquerda", julgaEm }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const t = frame / FPS;
  const itens = (Array.isArray(itensDitos) ? itensDitos : []).filter(it => it && typeof it === "object").slice(0, 2);
  while (itens.length < 2) itens.push({});
  const W = layout.width;
  const H = layout.height;
  // o tamanho de cada cartão (SPEC): 67% da altura no YouTube, 42% da largura no Reels, 40% no Feed
  const cw = layout.id === "youtube" ? (H * 0.67 * 9) / 16 : W * (layout.id === "reels" ? 0.42 : 0.36);
  const ch = (cw * 16) / 9;
  const vao = layout.id === "youtube" ? W * 0.11 : W * 0.05;
  const u = cw / 400;
  const julga = F(julgaEm ?? em + 0.4);
  const aproxima = 1 + 0.35 * ramp(frame, F(em), F(em) + 11, ease.out);
  const halo = ramp(frame, julga, julga + 6, ease.out);
  const cinza = ramp(frame, julga + 1, julga + 10, ease.inOut);
  const vence = vencedor === "direita" ? 1 : 0;

  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div data-comparar={vencedor} style={{ display: "flex", gap: vao, alignItems: "center" }}>
        {itens.map((it, k) => {
          const ganhou = k === vence;
          const palavra = typeof it.palavra === "string" ? it.palavra.trim() : "";
          return (
            <div key={k} style={{ position: "relative", width: cw, height: ch, flex: "none" }}>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: cw * 0.06,
                  overflow: "hidden",
                  background: "#16120f",
                  filter: ganhou ? (halo > 0 ? `brightness(${(1 + 0.08 * halo).toFixed(3)})` : undefined) : cinza > 0 ? `grayscale(${cinza.toFixed(3)}) brightness(${(1 - 0.15 * cinza).toFixed(3)})` : undefined,
                  boxShadow: ganhou
                    ? `0 0 0 ${3 * u}px ${alpha(OURO, 0.25 + 0.75 * halo)}, 0 0 ${70 * u * halo}px ${alpha(OURO, 0.75 * halo)}, 0 ${24 * u}px ${50 * u}px rgba(0,0,0,.5)`
                    : `0 0 0 ${3 * u}px #2b2521, 0 ${24 * u}px ${50 * u}px rgba(0,0,0,.5)`,
                }}
              >
                <div style={{ position: "absolute", inset: 0, transform: `scale(${aproxima.toFixed(4)})`, transformOrigin: "50% 42%" }}>
                  <MidiaDoCartao midia={it.midia} de={em} ate={ate} n={k} />
                </div>
                {palavra && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "40%", background: `linear-gradient(180deg, transparent, ${alpha("#000000", 0.5)})` }} />}
                {palavra && (
                  <div style={{ position: "absolute", left: "5%", right: "5%", bottom: ch * 0.08, textAlign: "center", whiteSpace: "nowrap", fontFamily: fonts.display, fontWeight: 800, fontSize: Math.min(cw * 0.1, (cw * 0.88) / (0.6 * Math.max(1, palavra.length))), lineHeight: 1.1, color: "#ffffff", textShadow: `0 ${2 * u}px ${8 * u}px rgba(0,0,0,.7)` }}>
                    {palavra}
                  </div>
                )}
              </div>
              {/* os brilhinhos do vencedor: cada um nasce no seu atraso e pisca, nunca para */}
              {ganhou &&
                BRILHOS.map((b, i) => {
                  const nasce = julga + F(b.d);
                  if (frame < nasce) return null;
                  const p = ramp(frame, nasce, nasce + 5, ease.out);
                  const pisca = 0.65 + 0.35 * Math.sin((t - b.d) * 7 + i * 1.9);
                  const tam = cw * b.s;
                  return (
                    <div key={i} style={{ position: "absolute", left: b.x * cw - tam / 2, top: b.y * ch - tam / 2, width: tam, height: tam, transform: `scale(${(p * pisca).toFixed(3)}) rotate(${((t - b.d) * 40).toFixed(1)}deg)`, filter: `drop-shadow(0 0 ${tam * 0.25}px ${alpha(OURO, 0.9)})` }}>
                      <Brilhinho tamanho={tam} cor={OURO} />
                    </div>
                  );
                })}
            </div>
          );
        })}
      </div>
    </Lugar>
  );
};
