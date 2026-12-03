import { useCurrentFrame } from "remotion";
import { bump, F, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao, DiscoDaMarca, Fim, useFim } from "../pecas_do_cartao";

export type OfertaProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** o que se oferece ("Consulta nutricional") e de quem ou para quem ("com a Dra. Ana") */
  oque: string;
  apoio?: string;
  /** a linha grande: a data, o nome do plano, o tamanho */
  titulo: string;
  /** até 3 etiquetas curtas */
  etiquetas?: string[];
  /** o preço como o cliente escreve e a linha pequena de baixo */
  preco?: string;
  nota?: string;
  /** o botão de guardar no canto: antes e depois de o cursor marcar, e quando */
  salvar?: string;
  salvo?: string;
  salvoEm?: number;
  /** o botão, o segundo em que o cursor aperta e a frase em que o cartão se resolve */
  botao?: string;
  apertoEm?: number;
  feito?: string;
};

/** Uma oferta com preço e botão: o cursor guarda no canto, aperta o botão e o cartão encolhe num anel que se fecha. */
export const Oferta: React.FC<OfertaProps> = ({ em, ate, lado, casca, entrada, saida, oque, apoio, titulo, etiquetas, preco, nota, salvar, salvo, salvoEm, botao, apertoEm, feito }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada ?? "virar", saida ?? "cair");
  const marca = salvoEm === undefined ? null : F(salvoEm);
  const guardado = marca !== null && frame >= marca;
  const pula = marca === null ? 0 : spr(frame, marca, SPRINGS.pop);
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  const fim = useFim(aperto === null || !feito ? null : aperto + 8);
  const sMarca = usePeca(em + 0.55, "cresce");
  const sSalvar = usePeca(em + 0.65, "cresce");
  const sOque = usePeca(em + 0.8);
  const sTitulo = usePeca(em + 0.95);
  const sPe = usePeca(em + 1.6);
  const sBotao = usePeca(em + 1.8, "cresce");
  const lista = (Array.isArray(etiquetas) ? etiquetas : []).filter(e => typeof e === "string").slice(0, 3);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={740}>
      <div style={{ ...mov.style, position: "relative" }}>
        <CursorDoCartao toques={[{ em: salvoEm, x: 86, y: 13 }, { em: apertoEm, x: 80, y: 86 }]} tamanho={p(58)} />
        <Caixa casca={pele} raio={p(44)} style={{ padding: p(42), opacity: 1 - fim.some, transform: `scale(${1 - 0.25 * fim.some})` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <DiscoDaMarca tamanho={p(96)} style={sMarca} />
            {salvar && (
              <div style={{ ...sSalvar, transform: `scale(${guardado ? 0.9 + 0.16 * pula : 1})`, display: "flex", alignItems: "center", gap: p(10), border: `${Math.max(1, p(2))}px solid ${guardado ? "transparent" : k.linha}`, background: guardado ? c.accent : "transparent", color: guardado ? c.onAccent : k.texto, borderRadius: p(18), padding: `${p(12)}px ${p(20)}px`, fontWeight: 600, fontSize: p(23) }}>
                <Icone nome="star" tamanho={p(24)} cor={guardado ? c.onAccent : k.texto} traco={2.2} />
                {guardado && salvo ? salvo : salvar}
              </div>
            )}
          </div>
          <div style={{ ...sOque, marginTop: p(38), fontSize: p(26) }}>
            <Pedaco id="oque" como="span">
              <b>{oque}</b>
            </Pedaco>
            {apoio && <span style={{ color: k.suave }}> {apoio}</span>}
          </div>
          <Pedaco id="titulo">
            <div style={{ ...sTitulo, fontFamily: fonts.display, fontWeight: 700, fontSize: p(58), lineHeight: 1.1, margin: `${p(10)}px 0 ${p(24)}px` }}>{titulo}</div>
          </Pedaco>
          {lista.length > 0 && (
            <div style={{ display: "flex", gap: p(12), flexWrap: "wrap" }}>
              {lista.map((e, i) => {
                const m = spr(frame, F(em + 1.2 + i * 0.14), SPRINGS.pop);
                return (
                  <span key={i} style={{ background: k.trilho, borderRadius: 999, padding: `${p(9)}px ${p(20)}px`, fontWeight: 600, fontSize: p(22), opacity: Math.min(1, m * 2.5), transform: `scale(${0.5 + 0.5 * m})` }}>
                    {e}
                  </span>
                );
              })}
            </div>
          )}
          <div style={{ ...sPe, display: "flex", alignItems: "center", justifyContent: "space-between", gap: p(20), marginTop: p(40), paddingTop: p(30), borderTop: `1px solid ${k.linha}` }}>
            <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              {preco && (
                <Pedaco id="preco" como="span" style={{ display: "flex" }}>
                  <b style={{ fontFamily: fonts.display, fontSize: p(38), lineHeight: 1.1 }}>{preco}</b>
                </Pedaco>
              )}
              {nota && <span style={{ fontSize: p(22), color: k.suave }}>{nota}</span>}
            </div>
            {botao && (
              <Pedaco id="botao" style={{ flex: "none" }}>
                <div data-fundo-da-peca="" style={{ ...sBotao, transform: `scale(${1 - 0.06 * afunda})`, background: k.botao, color: k.noBotao, borderRadius: 999, padding: `${p(22)}px ${p(36)}px`, fontWeight: 700, fontSize: p(27), whiteSpace: "nowrap" }}>{botao}</div>
              </Pedaco>
            )}
          </div>
        </Caixa>
        <Fim casca={pele} visto={fim.visto} anel={fim.anel} tamanho={p(66)}>
          <span style={{ display: "flex" }}>
            <span>{feito}</span>
          </span>
        </Fim>
      </div>
    </Moldura>
  );
};
