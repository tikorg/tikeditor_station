import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { alpha, FPS, useLayout } from "../../theme";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import type { VideosProps } from "./index";
import { chaoEscuro, MidiaDoCartao } from "./midia";

/* RODA (forma da `videos`; dynamic edit, medido num vídeo de referência): um carrossel de cartões
   em pé num cilindro que gira na horizontal, ~2,3 cartões por segundo (medido). O da frente fica reto e grande, os
   das pontas girados, menores e escuros; o chão escuro reflete cada cartão (o reflexo é o próprio cartão espelhado
   pelo navegador: nenhum vídeo toca duas vezes). Só os 3 da frente tocam; os outros mostram o primeiro quadro.
   Entra girando mais rápido e assenta na velocidade dela; no `escureceEm` escurece pela metade (o que entra por cima,
   um adesivo, vira o assunto). A pessoa recortada pode ficar NA FRENTE (a camada do recorte, outra tela). */

/** Cartões por segundo que passam pelo meio (medido: 0,6 s para andar 25% da largura). */
const VELOCIDADE = 2.3;
/** Até onde um cartão aparece, em graus a partir da frente. */
const ATE_GRAUS = 76;

export const Roda: React.FC<VideosProps> = ({ em, ate, itens: itensDitos, escureceEm }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  if (frame < Math.round(em * FPS) || frame >= Math.round(ate * FPS)) return null;
  const W = layout.width;
  const H = layout.height;
  const t = frame / FPS;
  const vida = t - em;
  const itens = (Array.isArray(itensDitos) ? itensDitos : []).filter(it => it && typeof it === "object").slice(0, 12);
  const n = Math.max(1, itens.length);

  // o cartão e o cilindro por formato (SPEC: 46% da altura deitado e no Feed, 40% no Reels); o raio faz o cartão
  // de ±76° chegar perto da borda do quadro, e cabem no cilindro tantos cartões quantos couberem com um vão
  const ch = H * (layout.id === "reels" ? 0.4 : 0.46);
  const cw = (ch * 9) / 16;
  const u = cw / 400;
  const R = W * 0.664;
  const P = R * 2.2;
  const vagas = Math.max(6, Math.round((2 * Math.PI * R) / (cw * 1.15)));
  const passo = 360 / vagas;
  const cy = H * 0.46;

  // o giro: entra varrendo mais rápido e assenta na velocidade medida, sem parar
  const entra = ramp(frame, F(em), F(em) + 18, ease.out);
  const giro = VELOCIDADE * passo * vida + 80 * (1 - entra);
  const aparece = ramp(frame, F(em), F(em) + 8, ease.out);
  const escurece = typeof escureceEm === "number" && Number.isFinite(escureceEm) ? 0.5 * ramp(frame, F(escureceEm), F(escureceEm) + 7, ease.inOut) : 0;

  const vistas = Array.from({ length: vagas }, (_, s) => {
    let th = (s * passo - giro) % 360;
    if (th > 180) th -= 360;
    if (th < -180) th += 360;
    return { s, th };
  })
    .filter(v => Math.abs(v.th) <= ATE_GRAUS)
    .sort((a, b) => Math.abs(b.th) - Math.abs(a.th));
  // os 3 da frente tocam (os últimos da lista: desenhados por cima)
  const tocam = new Set(vistas.slice(-3).map(v => v.s));

  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id, 1, { x: 50, y: 50 })} data-videos="roda" style={{ background: chaoEscuro(vida), overflow: "hidden" }}>
      {/* o chão: escurece do pé dos cartões para baixo */}
      <div style={{ position: "absolute", left: 0, right: 0, top: cy + ch / 2, bottom: 0, background: `linear-gradient(180deg, ${alpha("#000000", 0.15)}, ${alpha("#000000", 0.55)})` }} />
      <AbsoluteFill style={{ perspective: `${P.toFixed(0)}px`, perspectiveOrigin: `50% ${cy.toFixed(0)}px`, opacity: aparece }}>
        <div style={{ position: "absolute", left: W / 2, top: cy, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translateZ(${(-R).toFixed(1)}px)` }}>
          {vistas.map(({ s, th }) => {
            const it = itens[s % n]!;
            const ponta = Math.min(1, Math.abs(th) / ATE_GRAUS);
            return (
              <div
                key={s}
                data-cartao={s % n}
                style={{
                  position: "absolute",
                  left: -cw / 2,
                  top: -ch / 2,
                  width: cw,
                  height: ch,
                  borderRadius: cw * 0.06,
                  overflow: "hidden",
                  background: "#16120f",
                  backfaceVisibility: "hidden",
                  transform: `rotateY(${th.toFixed(2)}deg) translateZ(${R.toFixed(1)}px)`,
                  boxShadow: `0 0 0 ${3 * u}px #2b2521`,
                  WebkitBoxReflect: `below ${(6 * u).toFixed(1)}px linear-gradient(transparent 70%, rgba(255,255,255,0.25))`,
                }}
              >
                <MidiaDoCartao midia={it.midia} de={em} ate={ate} n={s} parado={!tocam.has(s)} />
                <div style={{ position: "absolute", inset: 0, background: alpha("#000000", Math.min(0.85, 0.7 * ponta ** 1.4 + escurece)) }} />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 80% at 50% 46%, rgba(0,0,0,0) 50%, ${alpha("#000000", 0.55)} 100%)`, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
