import { useCurrentFrame } from "remotion";
import { bump, ease, F, ramp, SPRINGS, spr } from "../../take";
import { c, fonts, luminance } from "../../theme";
import { useAparencia } from "../aparencia";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao, Disco } from "../pecas_do_cartao";
import { usePalco } from "../palco_contexto";

type Linha = { nome: string; valor: string };

export type FichaProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** a pessoa: o nome, a linha de baixo, a foto (sem ela, as iniciais) e o selo verde de conferida */
  nome: string;
  papel?: string;
  foto?: string;
  conferido?: boolean;
  /** as duas abas: a que abre marcada e a que o cursor escolhe, e quando */
  aba?: string;
  abaDepois?: string;
  trocaEm?: number;
  /** o dado em destaque: o que é, o número que conta, as casas, a unidade e a linha verde de baixo */
  rotulo?: string;
  valor?: number;
  casas?: number;
  unidade?: string;
  nota?: string;
  /** as linhas de nome e valor da primeira aba e as da segunda */
  linhas?: Linha[];
  linhasDepois?: Linha[];
  /** os dois botões, o segundo em que o cursor aperta o principal e a frase do verso */
  apoio?: string;
  botao?: string;
  apertoEm?: number;
  feito?: string;
};

const numero = (v: number, casas: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** A ficha de uma pessoa: o número conta, o cursor troca de aba e as linhas mudam, e o botão vira o cartão para o verso. */
export const Ficha: React.FC<FichaProps> = ({ em, ate, lado, casca, entrada, saida, nome, papel, foto, conferido, aba, abaDepois, trocaEm, rotulo, valor, casas = 0, unidade, nota, linhas, linhasDepois, apoio, botao, apertoEm, feito }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const palco = usePalco();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const escolhido = !!useAparencia()?.visual;
  const mov = useMovimento(em, ate, entrada, saida);
  const troca = trocaEm === undefined ? null : F(trocaEm);
  const desliza = troca === null ? 0 : spr(frame, troca, SPRINGS.snap);
  const muda = troca === null ? 0 : ramp(frame, troca, troca + 10, ease.out);
  const conta = ramp(frame, F(em + 0.9), F(em + 0.9) + 30, ease.out);
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  // o verso é o resultado: o cartão vira inteiro, e a troca das faces acontece de perfil, quando não se vê
  const gira = aperto === null || !feito ? 0 : ramp(frame, aperto + 5, aperto + 29, ease.inOut);
  const verso = gira > 0.5;
  const sFoto = usePeca(em + 0.3, "cresce");
  const sNome = usePeca(em + 0.45, "esquerda");
  const sAbas = usePeca(em + 0.65);
  const sDado = usePeca(em + 0.8);
  const sLinhas = usePeca(em + 1.15);
  const sBotoes = usePeca(em + 1.45);
  const uma = (Array.isArray(linhas) ? linhas : []).filter(l => l && typeof l.nome === "string").slice(0, 4);
  const outra = (Array.isArray(linhasDepois) ? linhasDepois : []).filter(l => l && typeof l.nome === "string").slice(0, 4);
  const desenha = (l: Linha[], grupo: string) =>
    l.map((linha, i) => (
      <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: p(20), padding: `${p(17)}px 0`, borderBottom: `1px solid ${k.linha}`, fontSize: p(25) }}>
        <span style={{ color: k.suave }}>{linha.nome}</span>
        <span style={{ display: "flex" }}>
          <b style={{ fontWeight: 600, textAlign: "right" }}>{linha.valor}</b>
        </span>
      </div>
    ));
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={700}>
      <div style={mov.style}>
        <CursorDoCartao toques={[{ em: trocaEm, x: 72, y: 24 }, { em: apertoEm, x: 74, y: 93 }]} tamanho={p(58)} />
        <div style={{ position: "relative", transform: `${palco.ativo ? "" : "perspective(1400px) "}rotateY(${gira * 180}deg)` }}>
          <Caixa casca={pele} raio={p(44)} style={{ padding: p(40), opacity: verso ? 0 : 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: p(22) }}>
              <Disco nome={nome} foto={foto} tamanho={p(104)} style={sFoto} />
              <div style={{ ...sNome, display: "flex", flexDirection: "column", minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: p(10) }}>
                  <Pedaco id="nome" como="span" style={{ display: "flex", minWidth: 0 }}>
                    <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(38), lineHeight: 1.1 }}>{nome}</span>
                  </Pedaco>
                  {conferido && (
                    <span style={{ width: p(32), height: p(32), borderRadius: 999, background: c.good, display: "grid", placeItems: "center", flex: "none" }}>
                      <Icone nome="check" tamanho={p(20)} cor="#ffffff" traco={3} />
                    </span>
                  )}
                </div>
                {papel && <span style={{ fontSize: p(24), color: k.suave }}>{papel}</span>}
              </div>
            </div>
            {aba && abaDepois && (
              <div style={{ ...sAbas, position: "relative", display: "grid", gridTemplateColumns: "1fr 1fr", background: k.trilho, borderRadius: 999, padding: p(7), margin: `${p(30)}px 0`, fontWeight: 600, fontSize: p(23), textAlign: "center" }}>
                <span style={{ position: "absolute", left: p(7), top: p(7), bottom: p(7), width: `calc(50% - ${p(7)}px)`, borderRadius: 999, background: k.vidro ? "rgba(255,255,255,.28)" : pele === "escuro" || (escolhido && luminance(k.texto) > 0.5) ? "rgba(255,255,255,.2)" : "#ffffff", boxShadow: "0 2px 10px rgba(0,0,0,.14)", transform: `translateX(${desliza * 100}%)` }} />
                <span style={{ position: "relative", padding: p(13) }}>{aba}</span>
                <span style={{ position: "relative", padding: p(13) }}>{abaDepois}</span>
              </div>
            )}
            {valor !== undefined && (
              <div style={{ ...sDado, background: k.trilho, borderRadius: p(28), padding: p(28), marginTop: aba && abaDepois ? 0 : p(30) }}>
                {rotulo && <div style={{ fontSize: p(23), color: k.suave }}>{rotulo}</div>}
                <Pedaco id="@valor">
                  <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(66), lineHeight: 1.15, fontVariantNumeric: "tabular-nums" }}>
                    {numero(valor * conta, casas)}
                    {unidade}
                  </div>
                </Pedaco>
                {nota && <b style={{ fontSize: p(24), color: c.good }}>{nota}</b>}
              </div>
            )}
            {uma.length > 0 && (
              <div style={{ ...sLinhas, display: "grid", marginTop: p(10) }}>
                <div style={{ gridArea: "1 / 1", opacity: 1 - muda, transform: `translateY(${-muda * p(14)}px)` }}>{desenha(uma, "linhas")}</div>
                {outra.length > 0 && <div style={{ gridArea: "1 / 1", opacity: muda, transform: `translateY(${(1 - muda) * p(14)}px)` }}>{desenha(outra, "linhasDepois")}</div>}
              </div>
            )}
            {(apoio || botao) && (
              <div style={{ ...sBotoes, display: "flex", gap: p(14), marginTop: p(30) }}>
                {apoio && <div style={{ flex: 1, background: k.trilho, borderRadius: 999, padding: p(22), fontWeight: 700, fontSize: p(26), textAlign: "center" }}>{apoio}</div>}
                {botao && (
                  <Pedaco id="botao" style={{ flex: 1 }}>
                    <div data-fundo-da-peca="" style={{ transform: `scale(${1 - 0.05 * afunda})`, display: "flex", alignItems: "center", justifyContent: "center", gap: p(10), background: k.botao, color: k.noBotao, borderRadius: 999, padding: p(22), fontWeight: 700, fontSize: p(26) }}>
                      {botao}
                      <Icone nome="arrow" tamanho={p(26)} cor={k.noBotao} traco={2.4} />
                    </div>
                  </Pedaco>
                )}
              </div>
            )}
          </Caixa>
          {verso && (
            <div style={{ position: "absolute", inset: 0, transform: "rotateY(180deg)", borderRadius: p(44), background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", alignContent: "center", gap: p(22), textAlign: "center", fontFamily: fonts.text, boxShadow: k.sombra }}>
              <Disco nome={nome} foto={foto} tamanho={p(150)} cor="rgba(255,255,255,.22)" />
              <Icone nome="check" tamanho={p(70)} cor={c.onAccent} traco={2.6} />
              <div>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(46), padding: `0 ${p(30)}px` }}>{feito}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Moldura>
  );
};
