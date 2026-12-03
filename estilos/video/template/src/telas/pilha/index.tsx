import { useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, type CascaPedida, type Saida } from "../cascas";
import { CursorDoCartao } from "../pecas_do_cartao";

export type PilhaProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como a pilha sai */
  saida?: Saida;
  /** de 2 a 4 pílulas, da frente para trás: o nome e o valor à direita; `em` = o segundo em que ela sobe */
  itens: { nome: string; valor?: string; em: number }[];
  /** o segundo em que o cursor aperta a segunda: a da frente vai para trás e a segunda vem para a frente */
  passaEm?: number;
  /** a frase em que a pilha se junta ("4 documentos gerados"), e quando */
  resumo?: string;
  resumoEm?: number;
};

/** Onde fica cada camada, da frente (0) para o fundo: o deslocamento para cima, a escala e a opacidade. */
const CAMADAS = [
  { y: 0, z: 1, o: 1 },
  { y: -112, z: 0.88, o: 0.9 },
  { y: -200, z: 0.77, o: 0.7 },
  { y: -270, z: 0.67, o: 0.5 },
] as const;
/** Quantas camadas a pilha declara ao palco (a profundidade de verdade é dele; aqui é escala e sombra). */
export const CAMADAS_DA_PILHA = CAMADAS.length;

const entre = (a: number, b: number, q: number) => a + (b - a) * q;

/** Pílulas em profundidade: sobem uma a uma de trás da de frente; o cursor passa para a próxima; todas viram uma. */
export const Pilha: React.FC<PilhaProps> = ({ em, ate, lado, casca, saida, itens, passaEm, resumo, resumoEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em - 1, ate, "montar", saida);
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.nome === "string" && Number.isFinite(i.em)).slice(0, 4);
  const n = lista.length;
  const gira = passaEm === undefined ? 0 : ramp(frame, F(passaEm), F(passaEm) + 16, ease.inOut);
  const junta = resumoEm === undefined ? 0 : ramp(frame, F(resumoEm), F(resumoEm) + 12, ease.inOut);
  const visto = resumoEm === undefined ? 0 : spr(frame, F(resumoEm) + 10, SPRINGS.pop);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={860}>
      <div style={{ ...mov.style, position: "relative", height: p(410) }}>
        <CursorDoCartao toques={[{ em: passaEm, x: 52, y: 56 }]} tamanho={p(58)} />
        {lista.map((item, i) => {
          // a camada de cada pílula: i antes de o cursor passar, (i - 1) depois (a da frente vai para o fundo)
          const antes = CAMADAS[i]!;
          const depois = CAMADAS[(i - 1 + n) % n]!;
          const sobe = spr(frame, F(item.em), SPRINGS.pop);
          const y = entre(entre(antes.y, depois.y, gira), 0, junta);
          const z = entre(entre(antes.z, depois.z, gira), 1, junta);
          const frente = gira > 0.5 ? (i - 1 + n) % n === 0 : i === 0;
          const o = entre(entre(antes.o, depois.o, gira), frente ? 1 : 0, junta) * Math.min(1, sobe * 2.5) * (1 - 0.999 * (resumo ? Math.min(1, junta * 1.4) : 0) * (frente ? Math.min(1, visto) : 1));
          return (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: gira > 0.5 ? n - ((i - 1 + n) % n) : n - i, opacity: o, transform: `translateY(${p(y) + (1 - sobe) * p(120)}px) scale(${z * (0.6 + 0.4 * sobe)})` }}>
              <Caixa casca={pele} raio={999} style={{ height: p(136), display: "flex", alignItems: "center", gap: p(26), padding: `0 ${p(48)}px 0 ${p(22)}px`, fontWeight: 600, fontSize: p(34) }}>
                <span style={{ width: p(94), height: p(94), borderRadius: 999, background: mix(c.accent, k.vidro ? "#ffffff" : k.fundo, i * 0.22), color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: p(34), flex: "none" }}>{i + 1}</span>
                <Pedaco id={`itens.${i}`} como="span" style={{ display: "flex", minWidth: 0 }}>
                  <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.nome}</span>
                </Pedaco>
                {item.valor && <b style={{ marginLeft: "auto", fontFamily: fonts.display, whiteSpace: "nowrap" }}>{item.valor}</b>}
              </Caixa>
            </div>
          );
        })}
        {resumo && resumoEm !== undefined && frame >= F(resumoEm) + 8 && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "grid", placeItems: "center", height: p(136), opacity: Math.min(1, visto * 2), transform: `scale(${0.6 + 0.4 * visto})` }}>
            <Caixa casca={pele} raio={999} style={{ display: "flex", alignItems: "center", gap: p(18), padding: `${p(22)}px ${p(40)}px ${p(22)}px ${p(24)}px`, fontWeight: 600, fontSize: p(34) }}>
              <span style={{ width: p(52), height: p(52), borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", flex: "none" }}>
                <svg width={p(30)} height={p(30)} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={c.onAccent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span style={{ display: "flex" }}>
                <span style={{ whiteSpace: "nowrap" }}>{resumo}</span>
              </span>
            </Caixa>
          </div>
        )}
      </div>
    </Moldura>
  );
};
