import { useCurrentFrame } from "remotion";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import { Pedaco, useTomDoCartao, type TelaBase } from "../base";
import { Moldura, useMovimento, type Entrada, type Saida } from "../cascas";
import { chega, pousa } from "../escuro";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";

/* DISCO (2026-12-20): um botão redondo grande que pousa com uma sigla, uma palavra curta ou um ícone ("IA", "PDF", "SUS"),
   com um anel que se fecha em volta; na palavra certa ele vira um certo. Solto sobre a gravação, sem caixa. */

export type DiscoProps = TelaBase & {
  /** a sigla ou a palavra curta de dentro (até 7 letras); sem ela, o ícone */
  texto?: string;
  icone?: IconeDaBiblioteca;
  /** o segundo em que ele vira um certo (opcional) */
  okEm?: number;
  /** a linha embaixo do disco (opcional) */
  rotulo?: string;
  cor?: string;
  entrada?: Entrada;
  saida?: Saida;
};

const CERTO = "#1f9d5b";

export const Disco: React.FC<DiscoProps> = ({ em, ate, lado, texto, icone, okEm, rotulo, cor, entrada, saida }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const mov = useMovimento(em, ate, entrada, saida);
  const claro = useTomDoCartao(undefined, em) === "claro";
  const propria = typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : cor === "marca2" ? c.second : c.accent;
  const k = pousa(t, em + 0.05, 0.5);
  const anel = chega(t, em + 0.2, 0.8);
  const ok = okEm === undefined ? 0 : pousa(t, okEm, 0.42);
  const vira = okEm === undefined ? 0 : chega(t, okEm - 0.06, 0.2);
  const fundo = mix(propria, CERTO, vira);
  const ic = icone && Object.hasOwn(ICONES, icone) ? icone : "sparkles";
  const dito = String(texto ?? "").trim();
  const kr = chega(t, em + 0.35, 0.45);
  const D = 250;
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={760} abraca>
      <div style={{ ...mov.style, display: "flex", flexDirection: "column", alignItems: "center", padding: p(20) }}>
        <div style={{ position: "relative", width: p(D), height: p(D), transform: `scale(${(k * (1 + 0.012 * Math.sin(t * 2.6)) * (1 + 0.1 * vira * (1 - Math.min(1, ok)))).toFixed(4)})`, opacity: Math.min(1, k * 2) }}>
          {/* a onda do certo */}
          {ok > 0 && <div style={{ position: "absolute", inset: p(-70 * Math.min(1, (t - okEm!) / 0.7)), borderRadius: 999, boxShadow: `inset 0 0 0 ${p(7)}px ${alpha(CERTO, 0.6 * Math.max(0, 1 - (t - okEm!) / 0.7))}` }} />}
          <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: `linear-gradient(160deg, ${mix(fundo, "#ffffff", 0.14)}, ${mix(fundo, "#000000", 0.14)})`, boxShadow: `0 ${p(26)}px ${p(60)}px ${alpha(mix(fundo, "#000000", 0.5), 0.5)}, inset 0 ${p(3)}px 0 rgba(255,255,255,.25)` }} />
          <svg viewBox="0 0 250 250" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
            <circle cx={125} cy={125} r={109} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.85} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - anel} />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 1 - vira, transform: `scale(${(1 - 0.4 * vira).toFixed(3)})` }}>
            {dito ? (
              <Pedaco id="texto">
                <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(Math.min(104, 176 / (0.64 * Math.max(1, dito.length)))), letterSpacing: "-.03em", color: "#ffffff", lineHeight: 1, whiteSpace: "nowrap" }}>{dito}</div>
              </Pedaco>
            ) : (
              <Pedaco id="icone" icone={n => <Icone nome={n} tamanho={p(112)} cor="#ffffff" traco={1.9} />}>
                <Icone nome={ic} tamanho={p(112)} cor="#ffffff" traco={1.9} />
              </Pedaco>
            )}
          </div>
          {ok > 0 && (
            <svg viewBox="0 0 250 250" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: `scale(${(0.7 + 0.3 * ok).toFixed(3)})` }}>
              <path d="M78 130L112 163L176 94" fill="none" stroke="#ffffff" strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chega(t, okEm!, 0.32)} />
            </svg>
          )}
        </div>
        {rotulo && (
          <Pedaco id="rotulo">
            <div style={{ marginTop: p(28), fontFamily: fonts.display, fontWeight: 700, fontSize: p(Math.min(46, 700 / (0.55 * rotulo.length))), letterSpacing: "-.015em", color: claro ? c.ink : "#ffffff", textShadow: claro ? "none" : `0 ${p(3)}px ${p(16)}px rgba(0,0,0,.65)`, whiteSpace: "nowrap", opacity: kr, transform: `translateY(${((1 - kr) * p(16)).toFixed(1)}px)` }}>{rotulo}</div>
          </Pedaco>
        )}
      </div>
    </Moldura>
  );
};
