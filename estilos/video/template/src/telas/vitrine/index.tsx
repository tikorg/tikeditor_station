import { useCurrentFrame } from "remotion";
import { bump, ease, F, ramp } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao, Chao } from "../pecas_do_cartao";

export type VitrineProps = TelaBase & {
  /** a pele do painel de baixo: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** a foto do cliente (o id de uma mídia do projeto); sem ela, a cor da marca */
  foto?: string;
  /** a pílula no alto da foto ("Novo") */
  selo?: string;
  /** o nome do que se mostra e uma linha de apoio */
  titulo: string;
  texto?: string;
  /** a nota com a estrela ("4,9") e um detalhe curto ao lado ("30 dias grátis") */
  nota?: string;
  detalhe?: string;
  /** o botão, o segundo em que o cursor aperta e a frase que toma o cartão */
  botao?: string;
  apertoEm?: number;
  feito?: string;
};

/** Uma foto alta com um painel embaixo: a foto abre de cima para baixo, o painel se preenche, o botão conclui. */
export const Vitrine: React.FC<VitrineProps> = ({ em, ate, lado, casca, entrada, saida, foto, selo, titulo, texto, nota, detalhe, botao, apertoEm, feito }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada ?? "virar", saida);
  // a foto abre como uma cortina, de cima para baixo: o cartão chega vazio e ela o enche
  const abre = ramp(frame, F(em + 0.35), F(em + 0.35) + 24, ease.out);
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  const inunda = aperto === null || !feito ? 0 : ramp(frame, aperto + 4, aperto + 24, ease.inOut);
  const visto = aperto === null ? 0 : ramp(frame, aperto + 20, aperto + 30, ease.out);
  const sSelo = usePeca(em + 1.1, "cresce");
  const sPainel = usePeca(em + 0.8);
  const sTitulo = usePeca(em + 0.95);
  const sTexto = usePeca(em + 1.1);
  const sNota = usePeca(em + 1.3, "cresce");
  const sDetalhe = usePeca(em + 1.42, "cresce");
  const sBotao = usePeca(em + 1.6);
  const pilula: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: p(8), background: k.trilho, borderRadius: 999, padding: `${p(8)}px ${p(18)}px`, fontWeight: 600, fontSize: p(22) };
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={660}>
      <div style={mov.style}>
        <CursorDoCartao toques={[{ em: apertoEm, x: 52, y: 91 }]} tamanho={p(58)} />
        <div style={{ position: "relative", height: p(850), borderRadius: p(44), overflow: "hidden", background: k.vidro ? "rgba(20,20,28,.5)" : k.fundo, boxShadow: `${k.sombra}, ${k.borda}`, fontFamily: fonts.text }}>
          <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 0 ${(1 - abre) * 100}% 0)` }}>
            <Chao foto={foto} />
          </div>
          {selo && (
            <Pedaco id="selo" style={{ position: "absolute", left: p(26), top: p(26) }}>
              <span style={{ ...sSelo, display: "inline-block", background: "rgba(255,255,255,.92)", color: "#16151b", borderRadius: 999, padding: `${p(9)}px ${p(20)}px`, fontWeight: 700, fontSize: p(22) }}>{selo}</span>
            </Pedaco>
          )}
          <div style={{ ...sPainel, position: "absolute", left: p(18), right: p(18), bottom: p(18) }}>
            <Caixa casca={pele} raio={p(32)} style={{ padding: p(30), display: "flex", flexDirection: "column", gap: p(14), boxShadow: k.borda }}>
              <Pedaco id="titulo">
                <div style={{ ...sTitulo, fontFamily: fonts.display, fontWeight: 700, fontSize: p(46), lineHeight: 1.08 }}>{titulo}</div>
              </Pedaco>
              {texto && (
                <Pedaco id="texto">
                  <div style={{ ...sTexto, fontSize: p(25), lineHeight: 1.3, color: k.suave }}>{texto}</div>
                </Pedaco>
              )}
              {(nota || detalhe) && (
                <div style={{ display: "flex", gap: p(10), flexWrap: "wrap" }}>
                  {nota && (
                    <span style={{ ...sNota, ...pilula }}>
                      <Icone nome="star" tamanho={p(22)} cor={c.accent} traco={2.4} />
                      {nota}
                    </span>
                  )}
                  {detalhe && <span style={{ ...sDetalhe, ...pilula }}>{detalhe}</span>}
                </div>
              )}
              {botao && (
                <Pedaco id="botao">
                  <div data-fundo-da-peca="" style={{ ...sBotao, transform: `scale(${1 - 0.05 * afunda})`, marginTop: p(8), background: k.botao, color: k.noBotao, borderRadius: 999, padding: p(22), fontWeight: 700, fontSize: p(27), textAlign: "center" }}>{botao}</div>
                </Pedaco>
              )}
            </Caixa>
          </div>
          {inunda > 0 && (
            <div style={{ position: "absolute", inset: 0, background: c.accent, color: c.onAccent, clipPath: `circle(${inunda * 160}% at 50% 91%)`, display: "grid", placeItems: "center", alignContent: "center", gap: p(18), textAlign: "center" }}>
              <div style={{ opacity: visto, transform: `scale(${0.5 + 0.5 * visto})` }}>
                <Icone nome="check" tamanho={p(90)} cor={c.onAccent} traco={2.6} />
              </div>
              <div>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(50), padding: `0 ${p(30)}px`, opacity: visto, transform: `translateY(${(1 - visto) * p(20)}px)` }}>{feito}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Moldura>
  );
};
