import { useCurrentFrame } from "remotion";
import { c, FPS, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Caixa, Moldura, useCasca, useCoresDaCasca, useMovimento, type CascaPedida } from "../cascas";
import { chega, pousa } from "../escuro";
import { sorte } from "../espaco";
import { useFolha } from "../numero/folha";

/* AS TRILHAS (2026-12-20, `visual: "trilhas"` do `editor_video`): um cartão sobre a gravação, não a tela inteira. Os
   programas em pílulas no alto, a linha que desce deles e, embaixo, um editor que se monta: o título se escreve, a régua
   corre e três trilhas (imagem, som, texto) se enchem de blocos atrás da agulha. */

export type TrilhasProps = TelaBase & {
  casca?: CascaPedida;
  /** os programas do alto, até 3 ("ou" entre eles), cada um quando é dito */
  programas?: { nome: string; em?: number }[];
  titulo?: string;
  tituloEm?: number;
  montaEm?: number;
};

export const Trilhas: React.FC<TrilhasProps> = ({ em, ate, lado, casca, programas, titulo, tituloEm, montaEm }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate);
  const nomes = (Array.isArray(programas) ? programas : []).filter(x => x && typeof x.nome === "string" && x.nome.trim()).slice(0, 3);
  const horas = nomes.map((x, i) => x.em ?? em + 0.1 + i * 0.3);
  const abre = nomes.length ? Math.max(...horas) + 0.25 : em + 0.1;
  const caixa = chega(t, abre, 0.5);
  const monta = montaEm ?? abre + 0.6;
  const escreve = tituloEm ?? abre + 0.25;
  const letras = [...String(titulo ?? "")];
  // a agulha cruza em até 3 s, ou no tempo que o cartão tem
  const agulha = Math.min(1, Math.max(0, (t - monta) / Math.max(1, Math.min(3, ate - monta - 0.5))));
  const cores = [c.accent, k.suave, mix(c.second, "#ffffff", 0.18)];
  const corpo = Math.min(44, 720 / (0.58 * Math.max(1, nomes.reduce((n, x) => n + x.nome.length, 0) + nomes.length * 5)));
  const W = 840;
  // o meio de cada pílula, para a linha que desce dela (a largura de uma letra da marca, com folga)
  const larg = nomes.map(x => x.nome.length * corpo * 0.58 + 76);
  const vao = nomes.length > 1 ? 74 : 0;
  const total = larg.reduce((a, b) => a + b, 0) + vao * (nomes.length - 1);
  const meios = larg.map((l, i) => W / 2 + 30 - total / 2 + larg.slice(0, i).reduce((a, b) => a + b, 0) + vao * i + l / 2);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={900}>
      <div style={mov.style}>
        {nomes.length > 0 && (
          <div style={{ position: "relative", height: p(150) }}>
            {nomes.map((x, i) => {
              const q = pousa(t, horas[i]!, 0.42);
              return (
                <div key={i}>
                  {i > 0 && <div style={{ position: "absolute", left: p(meios[i]! - larg[i]! / 2 - vao), width: p(vao), top: p(18), textAlign: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: p(32), color: "#ffffff", textShadow: `0 ${p(2)}px ${p(12)}px rgba(0,0,0,.7)`, opacity: Math.min(1, q) }}>ou</div>}
                  <div style={{ position: "absolute", left: p(meios[i]! - larg[i]! / 2), width: p(larg[i]!), top: 0, opacity: Math.min(1, q * 1.6), transform: `scale(${(0.8 + 0.2 * q).toFixed(4)})` }}>
                    <Caixa casca={pele} raio={999} style={{ height: p(78), display: "flex", alignItems: "center", justifyContent: "center", gap: p(14) }}>
                      <span style={{ width: p(14), height: p(14), borderRadius: 99, background: c.accent, flex: "none" }} />
                      <Pedaco id={`programas.${i}`}>
                        <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(corpo), letterSpacing: "-.02em", whiteSpace: "nowrap" }}>{x.nome}</div>
                      </Pedaco>
                    </Caixa>
                  </div>
                </div>
              );
            })}
            <svg width={p(900)} height={p(150)} viewBox="0 0 900 150" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              {meios.map((x, i) => (
                <path key={i} d={`M${x} 80V114H450V150`} fill="none" stroke={c.accent} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - caixa} opacity={caixa > 0 ? 1 : 0} />
              ))}
            </svg>
          </div>
        )}
        <div style={{ opacity: Math.min(1, caixa * 1.6), transform: `translateY(${((1 - caixa) * p(26)).toFixed(1)}px)` }}>
          <Caixa casca={pele} raio={p(38)} style={{ padding: p(30) }}>
            {titulo && (
              <Pedaco id="titulo">
                <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(Math.min(54, 800 / (0.58 * Math.max(1, letras.length)))), letterSpacing: "-.03em", lineHeight: 1.15, whiteSpace: "nowrap", marginBottom: p(20) }}>
                  {letras.map((l, i) => {
                    const q = chega(t, escreve + i * 0.035, 0.22);
                    return (
                      <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: q, transform: `translateY(${((1 - q) * 0.28).toFixed(3)}em)`, filter: q < 1 ? `blur(${((1 - q) * 8).toFixed(1)}px)` : undefined }}>
                        {l}
                      </span>
                    );
                  })}
                </div>
              </Pedaco>
            )}
            <div style={{ position: "relative" }}>
              <svg viewBox={`0 0 ${W} 22`} style={{ width: "100%", height: p(22), display: "block", marginBottom: p(16) }}>
                {Array.from({ length: 43 }, (_, i) => (
                  <path key={i} d={`M${2 + i * ((W - 4) / 42)} 22V${i % 7 ? 12 : 2}`} stroke={k.suave} strokeWidth={2.5} opacity={chega(t, abre + 0.2 + i * 0.012, 0.25) * 0.7} />
                ))}
              </svg>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ position: "relative", height: p(68), marginTop: i ? p(14) : 0, borderRadius: p(16), background: k.trilho, boxShadow: `inset 0 0 0 ${p(1.5)}px ${k.linha}`, overflow: "hidden" }}>
                  {Array.from({ length: 5 }, (_, n) => {
                    const de = 0.012 + n * 0.198 + sorte(i * 9 + n) * 0.035;
                    const w = 0.11 + sorte(i * 5 + n + 2) * 0.045;
                    const q = chega(agulha, de, 0.06);
                    return (
                      <div key={n} style={{ position: "absolute", left: `${de * 100}%`, width: `${w * q * 100}%`, top: p(9), bottom: p(9), borderRadius: p(10), background: cores[i], opacity: i === 1 ? 0.75 : 0.95, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "space-evenly" }}>
                        {i === 1 && q > 0.9 && Array.from({ length: 9 }, (_, b) => <span key={b} style={{ width: p(4), height: `${26 + 52 * sorte(n * 11 + b + 60)}%`, borderRadius: 9, background: k.vidro ? "rgba(0,0,0,.45)" : k.fundo, opacity: 0.8 }} />)}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div style={{ position: "absolute", left: `${agulha * 99.4}%`, top: p(2), bottom: -p(8), width: p(5), borderRadius: 9, background: k.texto, opacity: chega(t, abre + 0.3, 0.3) }}>
                <div style={{ position: "absolute", left: p(-8), top: 0, width: p(21), height: p(17), borderRadius: p(6), background: k.texto }} />
              </div>
            </div>
          </Caixa>
        </div>
      </div>
    </Moldura>
  );
};
