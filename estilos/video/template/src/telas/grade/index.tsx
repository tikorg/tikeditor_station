import { useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao } from "../pecas_do_cartao";

export type GradeProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** de 4 a 8 itens: o ícone, o nome e a ação pequena; `ligadoEm` = o segundo em que o ponto verde acende */
  itens: { nome: string; icone?: IconeDaBiblioteca; ligadoEm?: number }[];
  /** a ação pequena de cada item ("Abrir", "Ligar") */
  acao?: string;
  /** quantas colunas (padrão 4 deitado, 2 em pé) */
  colunas?: number;
  /** o item que o cursor aperta (a partir de 1), quando, e a frase com que ele toma o cartão */
  aberto?: number;
  abertoEm?: number;
  feito?: string;
};

/** Uma grade de funções ou aplicativos: entram em cascata, alguns acendem, o cursor aperta um e ele toma o cartão. */
export const Grade: React.FC<GradeProps> = ({ em, ate, lado, casca, entrada, saida, itens, acao, colunas, aberto, abertoEm, feito }) => {
  const frame = useCurrentFrame();
  const { p, layout } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.nome === "string").slice(0, 8);
  const cols = Math.max(2, Math.min(4, Math.round(colunas ?? (layout.id === "youtube" ? 4 : 2))));
  const linhas = Math.max(1, Math.ceil(lista.length / cols));
  const alvo = aberto !== undefined && abertoEm !== undefined ? Math.max(0, Math.min(lista.length - 1, aberto - 1)) : -1;
  const sobre = alvo >= 0 && frame >= F(abertoEm!) - 6;
  // o item apertado cresce do lugar dele até tomar o cartão: a grade vira o que foi escolhido
  const abre = alvo < 0 ? 0 : ramp(frame, F(abertoEm!), F(abertoEm!) + 20, ease.inOut);
  const visto = alvo < 0 ? 0 : ramp(frame, F(abertoEm!) + 14, F(abertoEm!) + 26, ease.out);
  const col = alvo % cols;
  const lin = Math.floor(alvo / cols);
  const corte = `inset(${(lin / linhas) * 100 * (1 - abre)}% ${((cols - 1 - col) / cols) * 100 * (1 - abre)}% ${((linhas - 1 - lin) / linhas) * 100 * (1 - abre)}% ${(col / cols) * 100 * (1 - abre)}%)`;
  const nomeDe = (i: number) => (lista[i]?.icone && Object.hasOwn(ICONES, lista[i]!.icone!) ? lista[i]!.icone! : "layers");
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={cols === 4 ? 1000 : 720}>
      <div style={mov.style}>
        <CursorDoCartao toques={[{ em: alvo < 0 ? undefined : abertoEm, x: ((col + 0.45) / cols) * 100, y: ((lin + 0.5) / linhas) * 100 }]} tamanho={p(58)} />
        <Caixa casca={pele} raio={p(40)} style={{ position: "relative", overflow: "hidden", display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {lista.map((item, i) => {
            const m = spr(frame, F(em + 0.4 + i * 0.11), SPRINGS.pop);
            const ligado = item.ligadoEm !== undefined ? spr(frame, F(item.ligadoEm), SPRINGS.pop) : 0;
            return (
              <div key={i} style={{ padding: `${p(34)}px ${p(30)}px`, borderRight: (i + 1) % cols ? `1px solid ${k.linha}` : undefined, borderBottom: i < lista.length - cols ? `1px solid ${k.linha}` : undefined, display: "flex", flexDirection: "column", gap: p(20), background: sobre && i === alvo ? k.trilho : "transparent", visibility: abre >= 1 ? "hidden" : undefined }}>
                <span style={{ width: p(74), height: p(74), borderRadius: p(20), background: k.trilho, display: "grid", placeItems: "center", position: "relative", opacity: Math.min(1, m * 2.5), transform: `scale(${0.5 + 0.5 * m})` }}>
                  <Icone nome={nomeDe(i)} tamanho={p(36)} cor={k.texto} traco={2.2} />
                  <span style={{ position: "absolute", right: -p(7), top: -p(7), width: p(20), height: p(20), borderRadius: 999, background: c.good, transform: `scale(${ligado})` }} />
                </span>
                <div style={{ opacity: Math.min(1, m * 2.5), transform: `translateY(${(1 - m) * p(18)}px)` }}>
                  <Pedaco id={`itens.${i}`}>
                    <div style={{ fontWeight: 700, fontSize: p(28), lineHeight: 1.2 }}>{item.nome}</div>
                  </Pedaco>
                  {acao && (
                    <div style={{ display: "flex", alignItems: "center", gap: p(8), color: k.suave, fontSize: p(22), marginTop: p(4) }}>
                      {acao}
                      <Icone nome="arrow" tamanho={p(22)} cor={k.suave} traco={2} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {alvo >= 0 && abre > 0 && (
            <div style={{ position: "absolute", inset: 0, background: c.accent, color: c.onAccent, clipPath: corte, display: "grid", placeItems: "center", alignContent: "center", gap: p(14), textAlign: "center" }}>
              <div style={{ opacity: visto, transform: `scale(${0.5 + 0.5 * visto})` }}>
                <Icone nome={nomeDe(alvo)} tamanho={p(100)} cor={c.onAccent} traco={2} />
              </div>
              <div>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(48), opacity: visto, transform: `translateY(${(1 - visto) * p(20)}px)` }}>{feito ?? lista[alvo]!.nome}</div>
              </div>
            </div>
          )}
        </Caixa>
      </div>
    </Moldura>
  );
};
