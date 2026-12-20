import { useCurrentFrame } from "remotion";
import { count, F, fadeIn, SPRINGS, spr } from "../../take";
import { alpha, c, fonts, tintaDoCartao } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";

export type ContaProps = TelaBase & {
  /** as parcelas, como se escreve uma conta: "4 caixas × R$ 300" */
  linhas: { texto: string; em: number; valor?: string }[];
  /** "soma" (padrão: a conta no meio, o total em verde) ou "orcamento" (uma folha com o item à esquerda e o `valor` dele à direita) */
  visual?: "soma" | "orcamento";
  /** só no orçamento: o total não se diz, sai em bolinhas ("R$ ●● . ●●●") */
  escondido?: boolean;
  /** o total */
  resultado: number;
  /** quando a pessoa diz o total (ele conta até lá em meio segundo) */
  resultadoEm: number;
  /** a moeda ou o sinal antes do total ("R$", "US$"); sem ele, uma contagem */
  prefixo?: string;
  /** casas depois da vírgula (padrão 0) */
  casas?: number;
  /** o que o total é, embaixo ("por mês", "por ano") */
  unidade?: string;
  /** uma etiqueta pequena em cima, quando os valores não são do cliente ("Exemplo") */
  etiqueta?: string;
};

/* (2026-12-20) O orçamento: o cabeçalho, cada item com o que vale à direita, e o total, que conta ou fica escondido. */
const Orcamento: React.FC<ContaProps> = ({ em, ate, lado, linhas, resultado, resultadoEm, prefixo, casas = 0, unidade, etiqueta, escondido }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const t = tons();
  const at = F(resultadoEm);
  const n = count(frame, at - 2, at + 16, 0, resultado);
  const total = `${prefixo ? `${prefixo.trim()} ` : ""}${n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
  const final = `${prefixo ? `${prefixo.trim()} ` : ""}${resultado.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
  // escondido, o número vira bolinhas: quantas casas ele tem se vê, o valor não
  const casasDele = Math.round(Math.abs(resultado)).toLocaleString("pt-BR");
  const rotulo: React.CSSProperties = { fontSize: p(28), fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: c.muted, whiteSpace: "nowrap" };
  const sublinha = spr(frame, at + (escondido ? casasDele.length * 2 : 14), SPRINGS.soft);
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <Folha style={{ padding: `${p(34)}px ${p(44)}px ${p(38)}px` }}>
        {etiqueta && (
          <Pedaco id="etiqueta">
            <div style={rotulo}>{etiqueta}</div>
          </Pedaco>
        )}
        {linhas.map((linha, i) => {
          const e = spr(frame, F(linha.em), SPRINGS.pop);
          const corpo = Math.min(50, 760 / (0.58 * Math.max(1, linha.texto.length + (linha.valor?.length ?? 0) + 2)));
          return (
            <div key={i} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: p(24), marginTop: i ? p(14) : etiqueta ? p(18) : 0, fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1.2, letterSpacing: "-.025em", whiteSpace: "nowrap", opacity: frame < F(linha.em) ? 0.12 : fadeIn(e), transform: `translateY(${(1 - e) * p(16)}px)` }}>
              <Pedaco id={`linhas.${i}`} em={linha.em}>
                <div>{linha.texto}</div>
              </Pedaco>
              {linha.valor && <div style={{ color: c.accent }}>{linha.valor}</div>}
            </div>
          );
        })}
        <div style={{ margin: `${p(26)}px 0 ${p(24)}px`, height: p(3), borderRadius: p(2), background: t.inset }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: p(24), minHeight: p(78) }}>
          {unidade ? (
            <Pedaco id="unidade">
              <div style={rotulo}>{unidade}</div>
            </Pedaco>
          ) : (
            <span />
          )}
          <Pedaco id="@total" em={resultadoEm}>
            <div style={{ position: "relative", fontFamily: fonts.display, fontWeight: 800, fontSize: p(Math.min(76, 520 / (0.58 * Math.max(1, final.length)))), lineHeight: 1, letterSpacing: "-.025em", color: escondido ? c.ink : c.good, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", opacity: frame < at - 2 ? 0 : 1, paddingBottom: p(14) }}>
              {escondido ? (
                <span style={{ display: "flex", alignItems: "center", gap: p(13) }}>
                  {prefixo && <span style={{ color: c.accent, marginRight: p(6) }}>{prefixo.trim()}</span>}
                  {[...casasDele].map((ch, i) => {
                    const k = spr(frame, at + i * 2, SPRINGS.pop);
                    return /\d/.test(ch) ? <span key={i} style={{ width: p(32), height: p(32), borderRadius: 99, background: c.ink, transform: `scale(${k})` }} /> : <span key={i} style={{ width: p(9), height: p(9), borderRadius: 9, background: c.ink, alignSelf: "flex-end", marginBottom: p(18), opacity: fadeIn(k) }} />;
                  })}
                </span>
              ) : (
                total
              )}
              <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: p(5), borderRadius: 9, background: escondido ? c.accent : alpha(c.good, 0.5), transform: `scaleX(${sublinha})`, transformOrigin: "right" }} />
            </div>
          </Pedaco>
        </div>
      </Folha>
    </Coluna>
  );
};

/** Uma soma, ou a folha de um orçamento. */
export const Conta: React.FC<ContaProps> = props => (props.visual === "orcamento" ? <Orcamento {...props} /> : <Soma {...props} />);

/** Uma soma: as parcelas entram cada uma na palavra, um traço, e o total conta e pousa em verde. */
const Soma: React.FC<ContaProps> = ({ em, ate, lado, linhas, resultado, resultadoEm, prefixo, casas = 0, unidade, etiqueta }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const t = tons();
  const at = F(resultadoEm);
  const escrito = (n: number | null) => `= ${prefixo ? `${prefixo.trim()} ` : ""}${n === null ? "…" : n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
  const mostra = frame >= at - 2;
  const n = count(frame, at - 2, at + 16, 0, resultado);
  const bate = spr(frame, at + 16, SPRINGS.pop);
  // um total comprido (um valor alto, "US$") encolhe para ficar numa linha, pelo texto final: nunca pula contando
  const corpo = Math.min(140, Math.floor(1300 / escrito(resultado).length));
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <Folha style={{ padding: `${p(30)}px ${p(48)}px ${p(38)}px`, textAlign: "center" }}>
        {etiqueta && <Pedaco id="etiqueta" como="span" style={{ display: "inline-block", marginBottom: p(22) }}><span style={{ display: "inline-block", padding: `${p(6)}px ${p(20)}px`, borderRadius: 99, background: t.secondTint, color: tintaDoCartao() ? c.ink : c.second, fontSize: p(28), fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase" }}>{etiqueta}</span></Pedaco>}
        {linhas.map((linha, i) => {
          const e = spr(frame, F(linha.em), SPRINGS.pop);
          return (
            <Pedaco key={i} id={`linhas.${i}`} em={linha.em}>
            <div style={{ marginTop: i === 0 ? 0 : p(8), fontFamily: fonts.display, fontWeight: 800, fontSize: p(Math.min(56, Math.floor(1340 / Math.max(1, linha.texto.length)))), lineHeight: 1.15, opacity: frame < F(linha.em) ? 0.12 : fadeIn(e), transform: `translateY(${(1 - e) * p(20)}px)` }}>
              {linha.texto}
            </div>
            </Pedaco>
          );
        })}
        <div style={{ margin: `${p(22)}px auto ${p(14)}px`, height: p(4), width: "70%", borderRadius: p(2), background: t.inset }} />
        <Pedaco id="@total" em={resultadoEm}>
          <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1, whiteSpace: "nowrap", color: c.good, fontVariantNumeric: "tabular-nums", opacity: mostra ? 1 : 0.12, transform: `scale(${1 + 0.07 * Math.sin(Math.PI * Math.min(1, bate))})` }}>{escrito(mostra ? n : null)}</div>
        </Pedaco>
        {unidade && (
          <Pedaco id="unidade">
            <div style={{ marginTop: p(8), fontSize: p(40), fontWeight: 600, color: c.muted }}>{unidade}</div>
          </Pedaco>
        )}
      </Folha>
    </Coluna>
  );
};
