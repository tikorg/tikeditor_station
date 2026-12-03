import { useCurrentFrame } from "remotion";
import { bump, ease, F, ramp } from "../../take";
import { c, fonts } from "../../theme";
import { LogoDaMarca, Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao } from "../pecas_do_cartao";

export type AndamentoProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** a pílula de cima ("Pedido 218", "Plano de 8 semanas") */
  selo?: string;
  /** o que está em andamento, e uma linha de apoio */
  titulo: string;
  texto?: string;
  /** até 2 dados curtos com ícone ("3 itens", "Entrega 10:00") */
  dados?: string[];
  /** o nome da barra ("Progresso") e quanto ela enche, de 0 a 100 */
  rotulo?: string;
  valor: number;
  /** o segundo em que a barra enche e o número conta */
  valorEm?: number;
  /** o rodapé: o nome e o valor ("Etapa", "No forno") */
  rodape?: string;
  rodapeValor?: string;
  /** o botão, e o segundo em que o cursor aperta */
  botao?: string;
  apertoEm?: number;
  /** a frase que toma o cartão, na cor da marca, depois do aperto ("Cliente avisado") */
  feito?: string;
  /** true: o logo da conta no canto */
  logo?: boolean;
};

/** Um cartão de algo em andamento: o que é, a barra que enche, o botão; apertado, a cor da marca toma o cartão. */
export const Andamento: React.FC<AndamentoProps> = ({ em, ate, lado, casca, entrada, saida, selo, titulo, texto, dados = [], rotulo, valor, valorEm, rodape, rodapeValor, botao, apertoEm, feito, logo }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const alvo = Math.max(0, Math.min(100, Number.isFinite(valor) ? valor : 0));
  const enche = ramp(frame, F(valorEm ?? em + 1), F(valorEm ?? em + 1) + 30, ease.out);
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  // a cor da marca nasce no botão e toma o cartão: a ação tem um resultado que se vê
  const inunda = aperto === null || !feito ? 0 : ramp(frame, aperto + 4, aperto + 24, ease.inOut);
  const visto = aperto === null ? 0 : ramp(frame, aperto + 20, aperto + 30, ease.out);
  const a = (n: number) => em + 0.45 + n * 0.14;
  const lista = (Array.isArray(dados) ? dados : []).filter(d => typeof d === "string" && d).slice(0, 2);
  const sSelo = usePeca(a(0), "esquerda");
  const sTitulo = usePeca(a(1));
  const sTexto = usePeca(a(2));
  const sDados = usePeca(a(3));
  const sBarra = usePeca(a(4));
  const sPe = usePeca(a(6));
  const sBotao = usePeca(a(7), "cresce");
  const sLogo = usePeca(a(1), "cresce");
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={840}>
      <div style={mov.style}>
        <CursorDoCartao toques={[{ em: apertoEm, x: 80, y: 88 }]} tamanho={p(58)} />
        <Caixa casca={pele} raio={p(40)} style={{ position: "relative", overflow: "hidden" }}>
          {/* o que a onda cobriu sai de cena (a estação lia o texto antigo como "coberto" pelo resultado) */}
          <div style={{ visibility: inunda >= 1 ? "hidden" : undefined }}>
          <div style={{ background: k.trilho, padding: p(40), display: "flex", flexDirection: "column", gap: p(16), position: "relative" }}>
            {logo && (
              <div style={{ ...sLogo, position: "absolute", right: p(40), top: p(36) }}>
                <LogoDaMarca tamanho={p(120)} />
              </div>
            )}
            {selo && (
              <Pedaco id="selo" style={{ alignSelf: "flex-start" }}>
                <span style={{ ...sSelo, display: "inline-block", background: k.fundo, borderRadius: 999, padding: `${p(8)}px ${p(20)}px`, fontWeight: 600, fontSize: p(22) }}>{selo}</span>
              </Pedaco>
            )}
            <Pedaco id="titulo">
              <div style={{ ...sTitulo, fontFamily: fonts.display, fontWeight: 700, fontSize: p(48), lineHeight: 1.1, maxWidth: logo ? "76%" : undefined }}>{titulo}</div>
            </Pedaco>
            {texto && (
              <Pedaco id="texto">
                <div style={{ ...sTexto, fontSize: p(28), lineHeight: 1.3, color: k.suave, maxWidth: logo ? "76%" : undefined }}>{texto}</div>
              </Pedaco>
            )}
            {lista.length > 0 && (
              <div style={{ ...sDados, display: "flex", alignItems: "center", gap: p(26), fontWeight: 600, fontSize: p(26) }}>
                {lista.map((d, i) => (
                  <span key={i} style={{ display: "flex", alignItems: "center", gap: p(10) }}>
                    <Icone nome={i === 0 ? "layers" : "clock"} tamanho={p(30)} cor={k.texto} traco={2} />
                    {d}
                  </span>
                ))}
              </div>
            )}
            <div style={{ ...sBarra, marginTop: p(18), display: "flex", flexDirection: "column", gap: p(12) }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: p(26) }}>
                <span style={{ color: k.suave }}>{rotulo}</span>
                <b style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(alvo * enche)}%</b>
              </div>
              <div style={{ height: p(14), borderRadius: 999, background: k.linha, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${alvo * enche}%`, borderRadius: 999, background: k.texto }} />
              </div>
            </div>
          </div>
          {(rodape || botao) && (
            <div style={{ padding: `${p(28)}px ${p(40)}px`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: p(20) }}>
              <div style={{ ...sPe, fontSize: p(28) }}>
                {rodape && <span style={{ color: k.suave }}>{rodape}: </span>}
                <b>{rodapeValor}</b>
              </div>
              {botao && (
                <Pedaco id="botao" style={{ flex: "none" }}>
                  <div data-fundo-da-peca="" style={{ ...sBotao, transform: `scale(${1 - 0.08 * afunda})`, background: k.botao, color: k.noBotao, borderRadius: 999, padding: `${p(20)}px ${p(36)}px`, fontWeight: 700, fontSize: p(28), whiteSpace: "nowrap" }}>{botao}</div>
                </Pedaco>
              )}
            </div>
          )}
          </div>
          {inunda > 0 && (
            <div style={{ position: "absolute", inset: 0, background: c.accent, color: c.onAccent, clipPath: `circle(${inunda * 160}% at 80% 88%)`, display: "grid", placeItems: "center", alignContent: "center", gap: p(18), textAlign: "center" }}>
              <div style={{ opacity: visto, transform: `scale(${0.5 + 0.5 * visto})` }}>
                <Icone nome="check" tamanho={p(84)} cor={c.onAccent} traco={2.6} />
              </div>
              <div>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(50), opacity: visto, transform: `translateY(${(1 - visto) * p(20)}px)` }}>{feito}</div>
              </div>
            </div>
          )}
        </Caixa>
      </div>
    </Moldura>
  );
};
