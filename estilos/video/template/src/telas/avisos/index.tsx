import { useCurrentFrame } from "remotion";
import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, type CascaPedida, type Saida } from "../cascas";
import { CursorDoCartao, Fim } from "../pecas_do_cartao";

export type AvisosProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como a pilha sai */
  saida?: Saida;
  /** os avisos, do primeiro que chega ao último: cada um cai no seu segundo e empurra os outros para baixo */
  itens: { titulo: string; texto?: string; icone?: IconeDaBiblioteca; em: number }[];
  /** o segundo em que o cursor aperta o de cima: os avisos ganham o check, um depois do outro */
  lidoEm?: number;
  /** a frase que fica no lugar da pilha quando tudo foi resolvido, e quando ("Tudo em dia") */
  resumo?: string;
  resumoEm?: number;
};

/** A altura de um aviso na pilha (px do desenho de origem), com o respiro de baixo. */
const ALTURA = 132;

/** Avisos que caem um a um e empilham; o cursor aperta, eles ficam resolvidos e viram um anel com o check. */
export const Avisos: React.FC<AvisosProps> = ({ em, ate, lado, casca, saida, itens, lidoEm, resumo, resumoEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  // a pilha não tem entrada própria: quem entra é cada aviso; a saída é a pedida
  const mov = useMovimento(em - 1, ate, "montar", saida);
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.titulo === "string" && Number.isFinite(i.em)).slice(0, 5);
  const some = resumo && resumoEm !== undefined ? ramp(frame, F(resumoEm), F(resumoEm) + 10, ease.inOut) : 0;
  const anel = resumoEm === undefined ? 0 : ramp(frame, F(resumoEm) + 6, F(resumoEm) + 26, ease.out);
  const visto = resumoEm === undefined ? 0 : ramp(frame, F(resumoEm) + 22, F(resumoEm) + 32, ease.out);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={760}>
      <div style={{ ...mov.style, position: "relative" }}>
        <CursorDoCartao toques={[{ em: lidoEm, x: 52, y: 12 }]} tamanho={p(58)} />
        <div style={{ display: "flex", flexDirection: "column", opacity: 1 - some, transform: `scale(${1 - 0.7 * some})` }}>
          {/* o último que chegou fica em cima */}
          {[...lista].reverse().map((item, j) => {
            const i = lista.length - 1 - j;
            const m = spr(frame, F(item.em), SPRINGS.pop);
            const abre = ramp(frame, F(item.em), F(item.em) + 12, ease.out);
            const lido = lidoEm !== undefined && frame >= F(lidoEm) + j * 4;
            const nome = item.icone && Object.hasOwn(ICONES, item.icone) ? item.icone : "bell";
            return (
              <div key={i} style={{ height: p(ALTURA) * abre, opacity: fadeIn(m), transform: `translateY(${(1 - m) * -p(40)}px) scale(${0.94 + 0.06 * m})` }}>
                <Caixa casca={pele} raio={p(28)} style={{ height: p(ALTURA - 16), padding: `0 ${p(24)}px`, display: "flex", alignItems: "center", gap: p(20) }}>
                  <span style={{ width: p(58), height: p(58), borderRadius: p(16), background: lido ? c.good : k.trilho, display: "grid", placeItems: "center", flex: "none" }}>
                    <Icone nome={lido ? "check" : nome} tamanho={p(30)} cor={lido ? "#08351c" : k.texto} traco={2.4} />
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <Pedaco id={`itens.${i}`} como="span" style={{ display: "flex" }}>
                      <span style={{ fontWeight: 700, fontSize: p(30), lineHeight: 1.2 }}>{item.titulo}</span>
                    </Pedaco>
                    {item.texto && <span style={{ fontSize: p(26), lineHeight: 1.25, color: k.suave }}>{item.texto}</span>}
                  </div>
                </Caixa>
              </div>
            );
          })}
        </div>
        {resumo && resumoEm !== undefined && (
          // a frase do fim tem o chão dela (a pílula): sem cartão em volta, o texto solto sumia num fundo escuro
          <Fim casca={pele} visto={visto} anel={anel} tamanho={p(66)}>
            <span>{resumo}</span>
          </Fim>
        )}
      </div>
    </Moldura>
  );
};
