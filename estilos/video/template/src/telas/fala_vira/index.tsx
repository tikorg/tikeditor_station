import { useCurrentFrame } from "remotion";
import { c, FPS, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Caixa, Moldura, useCasca, useCoresDaCasca, useMovimento, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { chega, meio, pousa } from "../escuro";
import { sorte } from "../espaco";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";

/* A FALA VIRA (2026-12-20): o que a pessoa fala, à esquerda (o microfone e a onda da voz), vira outra coisa à direita,
   que se escreve na hora em que é dita: um gráfico, um texto, um vídeo. Embaixo, se pedido, a trilha que se monta
   sozinha enquanto isso. */

export type FalaViraProps = TelaBase & {
  casca?: CascaPedida;
  /** o que está escrito embaixo do microfone (padrão "você fala") */
  fala?: string;
  /** no que vira: 1 a 3 palavras */
  vira: string;
  /** o segundo em que o resultado se escreve */
  viraEm?: number;
  /** o desenho do resultado: "grafico" (padrão), "texto", "video", "imagem" */
  desenho?: "grafico" | "texto" | "video" | "imagem";
  /** a trilha que se monta embaixo, com o nome dela ("trilha") */
  trilha?: string;
  entrada?: Entrada;
  saida?: Saida;
};

/** Os blocos da trilha: de, até (fração), e se é o da cor da conta. */
const BLOCOS = [[0.02, 0.08], [0.1, 0.2], [0.22, 0.25], [0.28, 0.52, 1], [0.54, 0.64], [0.67, 0.71], [0.74, 0.9, 1], [0.92, 0.98]] as const;

const Onda: React.FC<{ t: number; w: number; h: number; n: number; cor: string; viva: string }> = ({ t, w, h, n, cor, viva }) => {
  const passo = w / n;
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      {Array.from({ length: n }, (_, i) => {
        // a fala anda da direita para a esquerda: cada barra guarda o volume de quando nasceu
        const q = Math.floor(t * 11) - (n - i);
        const volume = 0.16 + 0.84 * Math.abs(Math.sin(q * 0.42)) * (0.35 + 0.65 * sorte(q + 400));
        const alto = Math.max(passo * 0.56, volume * h);
        return <rect key={i} x={i * passo} y={(h - alto) / 2} width={passo * 0.56} height={alto} rx={passo * 0.28} fill={i >= n - 4 ? viva : cor} />;
      })}
    </svg>
  );
};

export const FalaVira: React.FC<FalaViraProps> = ({ em, ate, lado, casca, fala = "você fala", vira, viraEm, desenho = "grafico", trilha, entrada, saida }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const nasce = viraEm ?? em + 1.1;
  const kf = pousa(t, em + 0.2, 0.45);
  const liga = chega(t, nasce - 0.4, 0.45);
  const kv = pousa(t, nasce - 0.1, 0.45);
  const letras = [...String(vira ?? "")];
  const dur = Math.min(0.9, letras.length * 0.05);
  const corpo = Math.min(52, 400 / (0.58 * Math.max(1, letras.length)));
  // o conteúdo do resultado cresce até o fim do cartão, nunca parado de vez
  const cresce = chega(t, nasce + 0.25, 0.9);
  const agulha = Math.min(1, Math.max(0, (t - nasce + 0.2) / Math.max(1.4, Math.min(3.4, ate - nasce - 0.7))));
  const peca: React.CSSProperties = { borderRadius: p(26), background: k.trilho, boxShadow: `inset 0 0 0 ${p(1.5)}px ${k.linha}` };
  const barra = (largo: number, cor: string, i: number) => <div key={i} style={{ height: p(13), width: `${largo * chega(t, nasce + 0.25 + i * 0.14, 0.5)}%`, borderRadius: 99, background: cor }} />;
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={900}>
      <div style={mov.style}>
        <Caixa casca={pele} raio={p(40)} style={{ padding: p(30) }}>
          <div style={{ display: "flex", alignItems: "stretch" }}>
            <div style={{ ...peca, flex: "none", width: p(252), height: p(286), padding: `${p(28)}px ${p(20)}px`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", opacity: Math.min(1, kf * 1.6), transform: `scale(${(0.9 + 0.1 * kf).toFixed(4)})` }}>
              <div style={{ width: p(78), height: p(78), borderRadius: 99, display: "grid", placeItems: "center", background: mix(c.accent, "#ffffff", 0.06), boxShadow: `0 0 0 ${(p(9) * (0.5 + 0.5 * Math.sin(t * 5))).toFixed(1)}px color-mix(in srgb, ${c.accent} 22%, transparent)` }}>
                <Icone nome="mic" tamanho={p(42)} cor={c.onAccent} traco={2.1} />
              </div>
              <Pedaco id="fala">
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(Math.min(33, 212 / (0.56 * Math.max(1, fala.length)))), letterSpacing: "-.01em", whiteSpace: "nowrap" }}>{fala}</div>
              </Pedaco>
              <Onda t={t} w={p(204)} h={p(62)} n={17} cor={k.suave} viva={c.accent} />
            </div>
            {/* a linha tracejada leva uma coisa à outra */}
            <div style={{ flex: "none", width: p(74), position: "relative" }}>
              <svg width={p(74)} height={p(286)} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <path d={`M${p(8)} ${p(143)}H${p(8 + 52 * liga)}`} stroke={c.accent} strokeWidth={p(4)} strokeLinecap="round" strokeDasharray={`${p(2)} ${p(11)}`} strokeDashoffset={-t * p(26)} opacity={liga} />
                <path d={`M${p(50)} ${p(133)}L${p(62)} ${p(143)}L${p(50)} ${p(153)}`} fill="none" stroke={c.accent} strokeWidth={p(4)} strokeLinecap="round" strokeLinejoin="round" opacity={Math.max(0, liga * 2 - 1)} />
              </svg>
            </div>
            <div style={{ ...peca, flex: 1, minWidth: 0, height: p(286), padding: p(30), position: "relative", overflow: "hidden", opacity: Math.min(1, kv * 1.6), transform: `scale(${(0.9 + 0.1 * kv).toFixed(4)})` }}>
              <Pedaco id="vira">
                <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1.12, letterSpacing: "-.025em", whiteSpace: "nowrap" }}>
                  {letras.map((l, i) => {
                    const q = chega(t, nasce + (dur * i) / Math.max(1, letras.length), 0.22);
                    return (
                      <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: q, transform: `translateY(${((1 - q) * 0.28).toFixed(3)}em)`, filter: q < 1 ? `blur(${((1 - q) * 8).toFixed(1)}px)` : undefined }}>
                        {l}
                      </span>
                    );
                  })}
                </div>
              </Pedaco>
              {desenho === "grafico" && (
                <div style={{ position: "absolute", left: p(30), right: p(30), bottom: p(28), height: p(128), display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: p(24) }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: p(16), alignSelf: "center" }}>{[92, 100, 62].map((l, i) => barra(l, i === 2 ? c.accent : k.linha, i))}</div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: p(13) }}>
                    {[0.42, 0.66, 1, 0.78].map((v, i) => (
                      <div key={i} style={{ width: p(30), height: p(124) * v * pousa(t, nasce + 0.35 + i * 0.1, 0.5), borderRadius: p(8), background: i === 2 ? c.accent : k.suave, opacity: i === 2 ? 1 : 0.5 }} />
                    ))}
                  </div>
                </div>
              )}
              {desenho === "texto" && <div style={{ position: "absolute", left: p(30), right: p(30), bottom: p(32), display: "flex", flexDirection: "column", gap: p(17) }}>{[100, 94, 98, 56].map((l, i) => barra(l, i === 3 ? c.accent : k.linha, i))}</div>}
              {(desenho === "video" || desenho === "imagem") && (
                <div style={{ position: "absolute", left: p(30), right: p(30), bottom: p(28), height: p(132), borderRadius: p(18), overflow: "hidden", background: `linear-gradient(135deg, ${mix(c.accent, "#ffffff", 0.3)}, ${mix(c.accent, "#000000", 0.28)})`, opacity: cresce }}>
                  <svg viewBox="0 0 400 132" preserveAspectRatio="xMidYMax slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                    <circle cx={318} cy={38} r={20} fill="#ffffff" opacity={0.75} />
                    <path d={`M0 132L${96 - 8 * cresce} 52L176 108L252 64L400 132Z`} fill="#000000" opacity={0.26} />
                  </svg>
                  {desenho === "video" && (
                    <>
                      <div style={{ position: "absolute", left: "50%", top: "46%", width: p(60), height: p(60), margin: `${-p(30)}px 0 0 ${-p(30)}px`, borderRadius: 99, background: "#ffffff", display: "grid", placeItems: "center" }}>
                        <svg width={p(24)} height={p(26)} viewBox="0 0 24 26">
                          <path d="M4 2L22 13L4 24Z" fill={c.ink} stroke={c.ink} strokeWidth={2} strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div style={{ position: "absolute", left: 0, bottom: 0, height: p(7), width: `${(agulha * 100).toFixed(1)}%`, background: "#ffffff" }} />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          {trilha && (
            <div style={{ ...peca, marginTop: p(22), height: p(92), borderRadius: p(22), display: "flex", alignItems: "center", padding: `0 ${p(28)}px`, gap: p(24), opacity: meio(t, em + 0.35, 0.4) }}>
              <Pedaco id="trilha" style={{ flex: "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: p(12), fontFamily: fonts.text, fontWeight: 600, fontSize: p(28), color: k.suave, whiteSpace: "nowrap" }}>
                  <span style={{ width: p(13), height: p(13), borderRadius: 9, background: k.suave }} />
                  {trilha}
                </div>
              </Pedaco>
              <div style={{ position: "relative", flex: 1, height: p(64) }}>
                <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: p(2), background: k.linha }} />
                {BLOCOS.map(([a, b, vivo], i) => {
                  const f = Math.min(b, agulha);
                  return f <= a ? null : <div key={i} style={{ position: "absolute", left: `${a * 100}%`, width: `${(f - a) * 100}%`, top: p(vivo ? 14 : 18), height: p(vivo ? 36 : 28), borderRadius: p(8), background: vivo ? c.accent : k.suave, opacity: vivo ? 1 : 0.62 }} />;
                })}
                <div style={{ position: "absolute", left: `${(agulha * 100).toFixed(2)}%`, top: 0, bottom: 0, width: p(4), marginLeft: -p(2), borderRadius: 9, background: k.texto }} />
              </div>
            </div>
          )}
        </Caixa>
      </div>
    </Moldura>
  );
};
