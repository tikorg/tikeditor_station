import { useContext } from "react";
import { useCurrentFrame } from "remotion";
import { MARCA } from "../../marca";
import { MarcaCtx } from "../../peca/contexto";
import { ease, F, ramp } from "../../take";
import { alpha, c, FPS, fonts, useLayout } from "../../theme";
import { Lugar, type TelaBase } from "../base";
import { Brilhinho } from "../videos/adesivos";
import { MidiaDoCartao } from "../videos/midia";

/* CELULAR (dynamic edit, 2026-12-07; medido num vídeo de referência): um celular em pé com o
   vídeo do cliente enchendo a tela e a interface de uma rede por cima (o @ embaixo à esquerda, curtir, comentar e
   enviar na coluna da direita, desenhados, sem a marca de nenhuma rede). No `em` de cada item o clipe troca num
   corte seco e uma leva de faíscas na cor da marca estoura em volta do aparelho, depois pisca e some. */

export type CelularProps = TelaBase & {
  /** os vídeos (ou imagens) que passam na tela; cada um entra no seu `em` (o primeiro, na entrada) */
  itens: { midia?: string; em?: number }[];
  /** o @ que aparece na interface; sem ele, o nome da marca */
  perfil?: string;
};

/** A altura do aparelho, por formato (SPEC: 80% da altura no YouTube, 62% no Reels, 75% no Feed). */
const alturaDo = (id: string, h: number) => h * (id === "youtube" ? 0.8 : id === "reels" ? 0.62 : 0.75);
/** A menor letra que se lê em cada formato (a mesma régua do teste das telas). */
const pisoDo = (id: string, h: number) => h * (id === "youtube" ? 0.019 : id === "reels" ? 0.0135 : 0.016);

/** As faíscas de uma leva: onde (fração do aparelho, fora dele), o tamanho e o atraso. */
const FAISCAS = [
  { x: -0.16, y: 0.18, s: 0.13, d: 0 },
  { x: 1.14, y: 0.12, s: 0.1, d: 0.05 },
  { x: -0.12, y: 0.55, s: 0.08, d: 0.1 },
  { x: 1.18, y: 0.46, s: 0.14, d: 0.03 },
  { x: -0.18, y: 0.86, s: 0.11, d: 0.08 },
  { x: 1.12, y: 0.82, s: 0.09, d: 0.12 },
];

const Icone: React.FC<{ tipo: "curtir" | "comentar" | "enviar"; t: number }> = ({ tipo, t }) => {
  const traco = { fill: "none", stroke: "#ffffff", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" style={{ filter: "drop-shadow(0 1px 3px rgba(0,0,0,.5))" }}>
      {tipo === "curtir" && <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" {...traco} />}
      {tipo === "comentar" && <path d="M4.5 18.5l1.3-3.4A7.5 7.5 0 1 1 9 18.3z" {...traco} />}
      {tipo === "enviar" && <path d="M21 3.5L10.5 13.5M21 3.5l-6.5 17-4-7-7-4z" {...traco} />}
    </svg>
  );
};

export const Celular: React.FC<CelularProps> = ({ em, ate, lado = "centro", itens: itensDitos, perfil }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const marca = useContext(MarcaCtx);
  const t = frame / FPS;
  const itens = (Array.isArray(itensDitos) ? itensDitos : []).filter(it => it && typeof it === "object");
  if (itens.length === 0) itens.push({});
  // a hora de cada item: a dita, senão a entrada (o primeiro) ou um a cada 1,5 s
  const horas = itens.map((it, k) => (typeof it.em === "number" && Number.isFinite(it.em) ? it.em : em + k * 1.5));
  let ativo = 0;
  horas.forEach((h, k) => {
    if (h <= t + 1e-6 && h >= horas[ativo]!) ativo = k;
  });
  const deAtivo = Math.max(em, horas[ativo]!);
  const proxima = horas.filter(h => h > deAtivo + 1e-6).sort((a, b) => a - b)[0];
  const ateAtivo = Math.min(ate, proxima ?? ate);

  const ph = alturaDo(layout.id, layout.height);
  const pw = ph / 2.06;
  const bezel = pw * 0.025;
  const raio = pw * 0.14;
  const sw = pw - bezel * 2;
  const sh = ph - bezel * 2;
  const piso = pisoDo(layout.id, layout.height);
  const letra = Math.max(sw * 0.05, piso);
  const icone = Math.max(sw * 0.1, piso * 1.9);
  const nome = (typeof perfil === "string" && perfil.trim()) || marca?.nome || MARCA.nome || "";
  const arroba = nome.startsWith("@") ? nome : `@${nome.toLowerCase().replace(/\s+/g, "")}`;
  const caixaW = pw * 1.5;

  // a leva de faíscas da troca: estoura no `em` do item e vai sumindo em ~1 s, piscando
  const leva = F(deAtivo);
  const idade = (frame - leva) / FPS;

  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div data-celular={ativo} style={{ position: "relative", width: caixaW, height: ph }}>
        {/* o aparelho */}
        <div style={{ position: "absolute", left: (caixaW - pw) / 2, top: 0, width: pw, height: ph, borderRadius: raio, background: "#0b0b0d", boxShadow: `inset 0 0 0 ${Math.max(2, pw * 0.006)}px #3b3b41, 0 ${ph * 0.03}px ${ph * 0.07}px rgba(0,0,0,.45), 0 0 ${ph * 0.06}px ${alpha(c.accent, 0.25)}` }}>
          <div style={{ position: "absolute", left: bezel, top: bezel, width: sw, height: sh, borderRadius: raio - bezel, overflow: "hidden", background: "#000" }}>
            <MidiaDoCartao key={ativo} midia={itens[ativo]?.midia} de={deAtivo} ate={ateAtivo} n={ativo} />
            {/* as sombras que deixam a interface ler sobre qualquer vídeo */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "14%", background: `linear-gradient(180deg, ${alpha("#000000", 0.4)}, transparent)` }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "32%", background: `linear-gradient(180deg, transparent, ${alpha("#000000", 0.55)})` }} />
            {/* a ilha de cima */}
            <div style={{ position: "absolute", left: "50%", top: sh * 0.014, width: sw * 0.3, height: sw * 0.085, marginLeft: -sw * 0.15, borderRadius: 999, background: "#000" }} />
            {/* a coluna da direita: curtir, comentar, enviar */}
            <div style={{ position: "absolute", right: sw * 0.04, bottom: sh * 0.17, display: "flex", flexDirection: "column", alignItems: "center", gap: icone * 0.55 }}>
              {(["curtir", "comentar", "enviar"] as const).map((tipo, k) => {
                const bate = tipo === "curtir" ? 1 + 0.18 * Math.max(0, 1 - Math.abs(idade - 0.25) / 0.15) * (idade >= 0 ? 1 : 0) : 1;
                return (
                  <div key={tipo} style={{ transform: `scale(${bate.toFixed(3)})`, opacity: ramp(frame, F(em) + 4 + k * 2, F(em) + 8 + k * 2) }}>
                    <Icone tipo={tipo} t={icone} />
                  </div>
                );
              })}
            </div>
            {/* o @ embaixo à esquerda, com o disco da conta */}
            <div style={{ position: "absolute", left: sw * 0.05, right: sw * 0.2, bottom: sh * 0.06, display: "flex", alignItems: "center", gap: letra * 0.5, opacity: ramp(frame, F(em) + 6, F(em) + 11) }}>
              <div style={{ width: letra * 1.7, height: letra * 1.7, flex: "none", borderRadius: "50%", background: c.accent, boxShadow: "0 0 0 2px #ffffff" }} />
              <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: letra, lineHeight: 1.25, color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textShadow: "0 1px 4px rgba(0,0,0,.6)" }}>{arroba}</div>
            </div>
          </div>
        </div>

        {/* as faíscas da troca em volta do aparelho */}
        {idade >= 0 &&
          idade < 1.4 &&
          FAISCAS.map((f, i) => {
            const nasce = ramp(frame, leva + F(f.d), leva + F(f.d) + 4, ease.out);
            const some = 1 - ramp(frame, leva + F(0.8 + f.d), leva + F(1.3 + f.d));
            if (nasce * some <= 0) return null;
            const pisca = 0.7 + 0.3 * Math.sin((idade - f.d) * 16 + i * 2.1);
            const tam = pw * f.s;
            const espalha = 1 + 0.12 * ramp(frame, leva, leva + F(1.2), ease.out);
            const x = (caixaW - pw) / 2 + pw / 2 + (f.x - 0.5) * pw * espalha;
            return (
              <div key={i} style={{ position: "absolute", left: x - tam / 2, top: f.y * ph - tam / 2, width: tam, height: tam, opacity: some, transform: `scale(${(nasce * pisca).toFixed(3)}) rotate(${((idade - f.d) * 90).toFixed(1)}deg)`, filter: `drop-shadow(0 0 ${tam * 0.3}px ${alpha(c.accent, 0.9)})` }}>
                <Brilhinho tamanho={tam} cor={c.accent} />
              </div>
            );
          })}
      </div>
    </Lugar>
  );
};
