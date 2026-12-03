import { useCurrentFrame } from "remotion";
import { bump, ease, F, ramp, SPRINGS, spr } from "../../take";
import { alpha, c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao } from "../pecas_do_cartao";

export type EscolhaProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** o que se escolhe ("Encomenda") e a pílula de baixo ("SÁBADO 8:00") */
  titulo: string;
  selo?: string;
  /** de 2 a 4 opções: o nome, uma linha de apoio, o ícone e o valor que ela dá ao total */
  opcoes: { nome: string; texto?: string; icone?: IconeDaBiblioteca; valor?: number }[];
  /** a opção que já vem marcada (a partir de 1; padrão 1), a que o cursor escolhe, e quando */
  marcada?: number;
  escolhida?: number;
  escolhaEm?: number;
  /** o nome do total ("TOTAL") e o que vem antes do número ("R$ ") */
  total?: string;
  prefixo?: string;
  casas?: number;
  /** o botão, o segundo em que o cursor aperta e a frase que toma o cartão */
  botao?: string;
  apertoEm?: number;
  feito?: string;
};

const numero = (v: number, casas: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Opções com uma marcada e o total embaixo; o cursor escolhe outra, o total muda, e o botão conclui. */
export const Escolha: React.FC<EscolhaProps> = ({ em, ate, lado, casca, entrada, saida, titulo, selo, opcoes, marcada = 1, escolhida, escolhaEm, total, prefixo = "", casas = 2, botao, apertoEm, feito }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const lista = (Array.isArray(opcoes) ? opcoes : []).filter(o => o && typeof o.nome === "string").slice(0, 4);
  const troca = escolhida !== undefined && escolhaEm !== undefined ? F(escolhaEm) : null;
  const atual = (troca !== null && frame >= troca ? escolhida! : marcada) - 1;
  const v = (i: number) => (Number.isFinite(lista[i]?.valor) ? (lista[i]!.valor as number) : 0);
  // o total conta até o valor da opção marcada e, quando o cursor escolhe outra, conta de um ao outro
  const sobe = ramp(frame, F(em + 1.1), F(em + 1.1) + 20, ease.out);
  const muda = troca === null ? 0 : ramp(frame, troca, troca + 16, ease.out);
  const valor = v(marcada - 1) * sobe + (troca === null ? 0 : (v(escolhida! - 1) - v(marcada - 1)) * muda);
  const temTotal = lista.some(o => Number.isFinite(o.valor));
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  const inunda = aperto === null || !feito ? 0 : ramp(frame, aperto + 4, aperto + 24, ease.inOut);
  const visto = aperto === null ? 0 : ramp(frame, aperto + 20, aperto + 30, ease.out);
  const sTitulo = usePeca(em + 0.45);
  const sSelo = usePeca(em + 0.6, "cresce");
  const sTotal = usePeca(em + 1.0);
  const sBotao = usePeca(em + 1.3);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={700}>
      <div style={mov.style}>
        <CursorDoCartao toques={[{ em: escolhaEm, x: 82, y: 31 + 12.5 * ((escolhida ?? 2) - 1) }, { em: apertoEm, x: 52, y: 93 }]} tamanho={p(58)} />
        <Caixa casca={pele} raio={p(44)} style={{ position: "relative", overflow: "hidden" }}>
          <div style={{ padding: `${p(52)}px ${p(44)}px ${p(36)}px`, background: `linear-gradient(180deg, ${alpha(c.accent, 0.7)}, ${alpha(c.accent, 0)})`, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: p(18) }}>
            <Pedaco id="titulo">
              <div style={{ ...sTitulo, fontFamily: fonts.display, fontWeight: 700, fontSize: p(56), lineHeight: 1.05 }}>{titulo}</div>
            </Pedaco>
            {selo && (
              <Pedaco id="selo">
                <span style={{ ...sSelo, display: "inline-block", border: `${Math.max(1, p(2))}px solid currentColor`, borderRadius: 999, padding: `${p(8)}px ${p(20)}px`, fontWeight: 600, fontSize: p(22), letterSpacing: "0.04em" }}>{selo}</span>
              </Pedaco>
            )}
          </div>
          <div style={{ padding: `0 ${p(34)}px`, display: "flex", flexDirection: "column", gap: p(16) }}>
            {lista.map((o, i) => {
              const m = spr(frame, F(em + 0.7 + i * 0.15), SPRINGS.pop);
              const sel = i === atual;
              const bola = sel ? spr(frame, i === marcada - 1 && (troca === null || frame < troca) ? F(em + 1.1) : (troca ?? 0), SPRINGS.pop) : 0;
              const nome = o.icone && Object.hasOwn(ICONES, o.icone) ? o.icone : "wallet";
              return (
                <div key={i} style={{ opacity: Math.min(1, m * 2.5), transform: `translateY(${(1 - m) * p(22)}px)`, display: "flex", alignItems: "center", gap: p(22), border: `${Math.max(1, p(2.5))}px solid ${sel ? c.accent : k.linha}`, background: sel ? k.trilho : "transparent", borderRadius: p(28), padding: `${p(20)}px ${p(24)}px` }}>
                  <span style={{ width: p(82), height: p(60), borderRadius: p(14), background: k.trilho, display: "grid", placeItems: "center", flex: "none" }}>
                    <Icone nome={nome} tamanho={p(30)} cor={k.texto} traco={2.2} />
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <Pedaco id={`opcoes.${i}`} como="span" style={{ display: "flex" }}>
                      <span style={{ fontWeight: 700, fontSize: p(28) }}>{o.nome}</span>
                    </Pedaco>
                    {o.texto && <span style={{ fontSize: p(22), color: k.suave }}>{o.texto}</span>}
                  </div>
                  <span style={{ marginLeft: "auto", width: p(36), height: p(36), borderRadius: 999, border: `${Math.max(1, p(3))}px solid ${sel ? c.accent : k.suave}`, display: "grid", placeItems: "center", flex: "none" }}>
                    <span style={{ width: p(20), height: p(20), borderRadius: 999, background: c.accent, transform: `scale(${bola})` }} />
                  </span>
                </div>
              );
            })}
          </div>
          {temTotal && (
            <div style={{ ...sTotal, display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: `${p(36)}px ${p(44)}px ${p(24)}px` }}>
              <span style={{ color: k.suave, fontSize: p(22), letterSpacing: "0.08em" }}>{total}</span>
              <Pedaco id="@total" como="span" style={{ display: "flex" }}>
                <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(64), lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                  {prefixo}
                  {numero(valor, casas)}
                </span>
              </Pedaco>
            </div>
          )}
          {botao && (
            <div style={{ padding: `${temTotal ? 0 : p(30)}px ${p(34)}px ${p(34)}px` }}>
              <Pedaco id="botao">
                <div data-fundo-da-peca="" style={{ ...sBotao, transform: `scale(${1 - 0.05 * afunda})`, background: c.accent, color: c.onAccent, borderRadius: 999, padding: `${p(26)}px`, fontWeight: 700, fontSize: p(28), textAlign: "center" }}>
                  {botao}
                  {temTotal && ` ${prefixo}${numero(valor, casas)}`}
                </div>
              </Pedaco>
            </div>
          )}
          {inunda > 0 && (
            <div style={{ position: "absolute", inset: 0, background: c.accent, color: c.onAccent, clipPath: `circle(${inunda * 160}% at 50% 93%)`, display: "grid", placeItems: "center", alignContent: "center", gap: p(18), textAlign: "center" }}>
              <div style={{ opacity: visto, transform: `scale(${0.5 + 0.5 * visto})` }}>
                <Icone nome="check" tamanho={p(90)} cor={c.onAccent} traco={2.6} />
              </div>
              <div>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(52), opacity: visto, transform: `translateY(${(1 - visto) * p(20)}px)` }}>{feito}</div>
              </div>
              {temTotal && <b style={{ fontSize: p(32), opacity: visto }}>{`${prefixo}${numero(valor, casas)}`}</b>}
            </div>
          )}
        </Caixa>
      </div>
    </Moldura>
  );
};
