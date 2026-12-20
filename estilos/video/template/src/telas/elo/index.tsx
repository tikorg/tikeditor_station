import { useCurrentFrame } from "remotion";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Caixa, Moldura, useCasca, useCoresDaCasca, useMovimento, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { chega, Foto, pousa } from "../escuro";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";

/* ELO (2026-12-20): duas fotos com o nome de cada uma, e no meio um círculo que liga as duas e vira uma palavra: "os dois
   com a mesma voz", "o mesmo médico nos dois endereços". Ninguém ganha nem perde (isso é o `comparar`). */

export type EloProps = TelaBase & {
  casca?: CascaPedida;
  /** as duas fotos: a mídia do projeto, o que fica no meio dela (0 a 100), o nome e a hora em que é dita */
  itens: { midia?: string; foco?: { x: number; y: number }; nome: string; em?: number }[];
  /** o ícone do círculo, e a palavra em que ele vira quando a fala diz o que liga os dois */
  icone?: IconeDaBiblioteca;
  palavra?: string;
  eloEm?: number;
  entrada?: Entrada;
  saida?: Saida;
};

export const Elo: React.FC<EloProps> = ({ em, ate, lado, casca, itens, icone, palavra, eloEm, entrada, saida }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const dois = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i === "object").slice(0, 2);
  const horas = dois.map((i, n) => i.em ?? em + 0.35 + n * 0.55);
  const liga = eloEm ?? Math.max(em + 1.4, ...horas.map(h => h + 0.6));
  const ic = icone && Object.hasOwn(ICONES, icone) ? icone : "link";
  const dita = String(palavra ?? "").trim();
  const vira = dita ? chega(t, liga, 0.3) : 0;
  const bate = pousa(t, liga, 0.5);
  const kc = pousa(t, em + 0.3, 0.45);
  const D = 168;
  const largo = dita ? Math.max(D, Math.min(430, dita.length * 25 + 96)) : D;
  const fundo = k.vidro ? "#ffffff" : k.fundo;
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={900}>
      <div style={mov.style}>
        <Caixa casca={pele} raio={p(40)} style={{ padding: p(24) }}>
          <div style={{ position: "relative", display: "flex", gap: p(18) }}>
            {dois.map((it, i) => {
              const q = pousa(t, em + 0.1 + i * 0.12, 0.45);
              const ok = pousa(t, horas[i]!, 0.4);
              const aceso = chega(t, horas[i]!, 0.4);
              const nome = String(it.nome ?? "");
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, opacity: Math.min(1, q * 1.6), transform: `translateX(${((1 - q) * (i ? 40 : -40)).toFixed(1)}px)` }}>
                  <Foto midia={it.midia} foco={it.foco} semente={i + 3} zoom={1.04 + 0.05 * chega(t, em, Math.max(2, ate - em))} raio={p(26)} filtro={aceso < 1 ? `brightness(${(0.62 + 0.38 * aceso).toFixed(3)}) saturate(${(0.5 + 0.5 * aceso).toFixed(3)})` : undefined} style={{ width: "100%", height: p(380), boxShadow: `0 0 0 ${p(4 * aceso).toFixed(1)}px ${c.accent}` }}>
                    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "46%", background: "linear-gradient(180deg, transparent, rgba(0,0,0,.66))" }} />
                    <div style={{ position: "absolute", left: p(20), right: p(20), bottom: p(18), display: "flex", alignItems: "center", justifyContent: i ? "flex-end" : "flex-start", gap: p(12) }}>
                      {i === 1 && ok > 0 && <Certo k={ok} p={p} />}
                      <Pedaco id={`itens.${i}`} style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(Math.min(44, 290 / (0.58 * Math.max(1, nome.length)))), letterSpacing: "-.02em", color: "#ffffff", whiteSpace: "nowrap", textShadow: `0 ${p(2)}px ${p(12)}px rgba(0,0,0,.6)` }}>{nome}</div>
                      </Pedaco>
                      {i === 0 && ok > 0 && <Certo k={ok} p={p} />}
                    </div>
                  </Foto>
                </div>
              );
            })}
            {/* o círculo que liga: cresce e vira a palavra */}
            <div style={{ position: "absolute", left: "50%", top: "45%", transform: `translate(-50%, -50%) scale(${(kc * (1 + 0.07 * Math.sin(Math.min(1, bate) * Math.PI))).toFixed(4)})`, width: p(D + (largo - D) * vira), height: p(D - 40 * vira), borderRadius: 999, background: mix(fundo, c.accent, vira), boxShadow: `0 0 0 ${p(9)}px ${fundo}, 0 ${p(18)}px ${p(44)}px ${alpha("#000000", 0.4)}`, display: "grid", placeItems: "center", overflow: "hidden" }}>
              <div style={{ gridArea: "1 / 1", opacity: 1 - vira, display: "flex" }}>
                <Pedaco id="icone" icone={n => <Icone nome={n} tamanho={p(74)} cor={c.accent} traco={2} />}>
                  <Icone nome={ic} tamanho={p(74)} cor={c.accent} traco={2} />
                </Pedaco>
              </div>
              {dita && vira > 0 && (
                <div style={{ gridArea: "1 / 1", opacity: vira }}>
                  <Pedaco id="palavra">
                    <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(Math.min(46, 340 / (0.56 * Math.max(1, dita.length)))), letterSpacing: "-.02em", color: c.onAccent, whiteSpace: "nowrap" }}>{dita}</div>
                  </Pedaco>
                </div>
              )}
            </div>
          </div>
        </Caixa>
      </div>
    </Moldura>
  );
};

const Certo: React.FC<{ k: number; p: (n: number) => number }> = ({ k, p }) => (
  <span style={{ flex: "none", width: p(42), height: p(42), borderRadius: 99, background: c.accent, display: "grid", placeItems: "center", transform: `scale(${k.toFixed(3)})` }}>
    <Icone nome="ok" tamanho={p(25)} cor={c.onAccent} traco={3} />
  </span>
);
