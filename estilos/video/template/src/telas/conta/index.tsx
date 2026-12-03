import { useCurrentFrame } from "remotion";
import { count, F, fadeIn, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";

export type ContaProps = TelaBase & {
  /** as parcelas, como se escreve uma conta: "4 caixas × R$ 300" */
  linhas: { texto: string; em: number }[];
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

/** Uma soma: as parcelas entram cada uma na palavra, um traço, e o total conta e pousa em verde. */
export const Conta: React.FC<ContaProps> = ({ em, ate, lado, linhas, resultado, resultadoEm, prefixo, casas = 0, unidade, etiqueta }) => {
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
        {etiqueta && <Pedaco id="etiqueta" como="span" style={{ display: "inline-block", marginBottom: p(22) }}><span style={{ display: "inline-block", padding: `${p(6)}px ${p(20)}px`, borderRadius: 99, background: t.secondTint, color: c.second, fontSize: p(28), fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase" }}>{etiqueta}</span></Pedaco>}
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
