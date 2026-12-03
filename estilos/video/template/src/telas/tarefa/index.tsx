import { useCurrentFrame } from "remotion";
import { bump, F, ramp, SPRINGS, spr } from "../../take";
import { c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao, Disco, Fim, useFim } from "../pecas_do_cartao";

export type TarefaProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** a tarefa e o estado dela antes e depois de o cursor marcar */
  titulo: string;
  estado?: string;
  estadoDepois?: string;
  /** o botão de marcar e o segundo em que o cursor aperta */
  marcar?: string;
  apertoEm?: number;
  /** a linha do prazo: o nome ("Prazo") e o valor ("28 de novembro") */
  prazoNome?: string;
  prazo?: string;
  /** as pessoas: o nome da linha ("Pessoas") e até 4 nomes, que viram discos com as iniciais */
  pessoasNome?: string;
  pessoas?: string[];
  /** as etiquetas: o nome da linha ("Etiquetas") e até 3 */
  etiquetasNome?: string;
  etiquetas?: string[];
  /** o comentário que se digita: quem escreve, o texto e quando começa */
  autor?: string;
  comentario?: string;
  comentarioEm?: number;
  /** a frase em que o cartão se resolve depois de marcado */
  feito?: string;
};

/** Uma tarefa com prazo, pessoas e etiquetas: o comentário se digita, o cursor marca, o estado fica verde e o cartão encolhe. */
export const Tarefa: React.FC<TarefaProps> = ({ em, ate, lado, casca, entrada, saida, titulo, estado, estadoDepois, marcar, apertoEm, prazoNome, prazo, pessoasNome, pessoas, etiquetasNome, etiquetas, autor, comentario, comentarioEm, feito }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada ?? "desdobrar", saida ?? "cair");
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const feita = aperto !== null && frame >= aperto;
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  const pula = aperto === null ? 0 : spr(frame, aperto, SPRINGS.pop);
  const fim = useFim(aperto === null || !feito ? null : aperto + 22);
  const gente = (Array.isArray(pessoas) ? pessoas : []).filter(n => typeof n === "string").slice(0, 4);
  const tags = (Array.isArray(etiquetas) ? etiquetas : []).filter(e => typeof e === "string").slice(0, 3);
  const texto = comentario ?? "";
  // o comentário se escreve na hora: uma letra por vez, com o cursor de texto piscando no fim
  const inicio = F(comentarioEm ?? em + 1.7);
  // (ele termina pelo menos 1,2 s antes de o cartão sair ou de encolher no resultado: o texto fica inteiro
  // na tela, qualquer que seja o tamanho dele)
  const some = aperto !== null && feito ? Math.min(F(ate), aperto + 22) : F(ate);
  const dura = Math.max(4, Math.min(Math.round(texto.length * 0.9), some - inicio - F(1.2)));
  const escritas = Math.floor(ramp(frame, inicio, inicio + dura) * texto.length);
  const sTitulo = usePeca(em + 0.45, "esquerda");
  const sEstado = usePeca(em + 0.6, "cresce");
  const sMarcar = usePeca(em + 0.75);
  const sPrazo = usePeca(em + 0.95);
  const sGente = usePeca(em + 1.1);
  const sTags = usePeca(em + 1.3);
  const sComentario = usePeca(em + 1.55);
  const cores = [mix(c.accent, "#ffffff", 0.55), mix(c.second, "#ffffff", 0.55), mix(c.accent, c.second, 0.5)];
  const nomeDaLinha: React.CSSProperties = { color: k.suave, fontSize: p(24) };
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={840}>
      <div style={{ ...mov.style, position: "relative" }}>
        <CursorDoCartao toques={[{ em: apertoEm, x: 14, y: 30 }]} tamanho={p(58)} />
        <Caixa casca={pele} raio={p(44)} style={{ padding: p(42), opacity: 1 - fim.some, transform: `scale(${1 - 0.25 * fim.some})` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: p(20) }}>
            <Pedaco id="titulo" style={{ minWidth: 0 }}>
              <div style={{ ...sTitulo, fontFamily: fonts.display, fontWeight: 700, fontSize: p(42), lineHeight: 1.1 }}>{titulo}</div>
            </Pedaco>
            {estado && (
              <span style={{ ...sEstado, transform: `scale(${feita ? 0.9 + 0.14 * pula : 1})`, background: feita ? c.good : k.trilho, color: feita ? "#ffffff" : k.texto, borderRadius: 999, padding: `${p(9)}px ${p(20)}px`, fontWeight: 700, fontSize: p(22), whiteSpace: "nowrap", flex: "none" }}>{feita && estadoDepois ? estadoDepois : estado}</span>
            )}
          </div>
          {marcar && (
            <div style={{ ...sMarcar, marginTop: p(24) }}>
              <Pedaco id="marcar" style={{ display: "inline-block" }}>
                <div data-fundo-da-peca="" style={{ transform: `scale(${1 - 0.06 * afunda})`, display: "inline-flex", alignItems: "center", gap: p(10), border: `${Math.max(1, p(2))}px solid ${feita ? "transparent" : k.linha}`, background: feita ? c.good : "transparent", color: feita ? "#ffffff" : k.texto, borderRadius: p(18), padding: `${p(13)}px ${p(22)}px`, fontWeight: 600, fontSize: p(24) }}>
                  <Icone nome="check" tamanho={p(24)} cor={feita ? "#ffffff" : k.texto} traco={2.6} />
                  {marcar}
                </div>
              </Pedaco>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: `${p(180)}px 1fr`, alignItems: "center", rowGap: p(24), margin: `${p(34)}px 0` }}>
            {prazo && (
              <>
                <span style={{ ...sPrazo, ...nomeDaLinha }}>{prazoNome}</span>
                <Pedaco id="prazo" como="span" style={{ display: "flex" }}>
                  <b style={{ ...sPrazo, fontSize: p(26) }}>{prazo}</b>
                </Pedaco>
              </>
            )}
            {gente.length > 0 && (
              <>
                <span style={{ ...sGente, ...nomeDaLinha }}>{pessoasNome}</span>
                <div style={{ display: "flex" }}>
                  {gente.map((nome, i) => {
                    const m = spr(frame, F(em + 1.1 + i * 0.12), SPRINGS.pop);
                    return <Disco key={i} nome={nome} tamanho={p(56)} cor={mix(c.accent, "#8a8a96", i * 0.28)} style={{ marginLeft: i ? -p(12) : 0, border: `${Math.max(1, p(3))}px solid ${k.vidro ? "rgba(255,255,255,.5)" : k.fundo}`, opacity: Math.min(1, m * 2.5), transform: `scale(${0.4 + 0.6 * m})` }} />;
                  })}
                </div>
              </>
            )}
            {tags.length > 0 && (
              <>
                <span style={{ ...sTags, ...nomeDaLinha }}>{etiquetasNome}</span>
                <div style={{ display: "flex", gap: p(10), flexWrap: "wrap" }}>
                  {tags.map((e, i) => {
                    const m = spr(frame, F(em + 1.3 + i * 0.13), SPRINGS.pop);
                    return (
                      <span key={i} style={{ background: cores[i % 3], color: "#16151b", borderRadius: 999, padding: `${p(8)}px ${p(18)}px`, fontWeight: 600, fontSize: p(22), opacity: Math.min(1, m * 2.5), transform: `scale(${0.5 + 0.5 * m})` }}>
                        {e}
                      </span>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          {autor && comentario && (
            <div style={{ ...sComentario, display: "flex", gap: p(18), paddingTop: p(28), borderTop: `1px solid ${k.linha}`, fontSize: p(25) }}>
              <Disco nome={autor} tamanho={p(60)} />
              <div style={{ minWidth: 0 }}>
                <b>{autor}</b>
                <Pedaco id="comentario">
                  <div style={{ color: k.suave, lineHeight: 1.3, minHeight: p(33) }}>
                    {texto.slice(0, escritas)}
                    {escritas < texto.length && frame >= inicio && <span style={{ display: "inline-block", width: Math.max(1, p(3)), height: "1em", background: k.texto, verticalAlign: "-0.12em", marginLeft: p(3), opacity: Math.floor(frame / 8) % 2 ? 0 : 1 }} />}
                  </div>
                </Pedaco>
              </div>
            </div>
          )}
        </Caixa>
        <Fim casca={pele} visto={fim.visto} anel={fim.anel} tamanho={p(66)} cor={c.good}>
          <span style={{ display: "flex" }}>
            <span>{feito}</span>
          </span>
        </Fim>
      </div>
    </Moldura>
  );
};
