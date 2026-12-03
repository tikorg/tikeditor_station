import { useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";

export type MedidorProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** o ícone e o nome do que se mede ("Consultas da semana"), e o que vai no canto ("Hoje") */
  icone?: IconeDaBiblioteca;
  titulo: string;
  quando?: string;
  /** o número grande, as casas, a unidade e o segundo em que ele é dito */
  valor: number;
  casas?: number;
  unidade?: string;
  valorEm?: number;
  /** a linha de baixo do número ("6 a mais que na semana passada") */
  rotulo?: string;
  /** as barras do período (de 2 a 7): a letra de cada uma e o valor dela */
  barras: { rotulo: string; valor: number }[];
  /** a barra que o cursor aponta (a partir de 1), quando, e o que a pílula diz ("12 na quinta") */
  destaque?: number;
  destaqueEm?: number;
  dica?: string;
};

const numero = (v: number, casas: number) => (v >= 1000 ? v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas }) : v.toFixed(casas).replace(".", ","));

/** Um número grande com o período ao lado em barras; o cursor aponta uma barra e ela diz o valor. */
export const Medidor: React.FC<MedidorProps> = ({ em, ate, lado, casca, entrada, saida, icone, titulo, quando, valor, casas = 0, unidade, valorEm, rotulo, barras, destaque, destaqueEm, dica }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const lista = (Array.isArray(barras) ? barras : []).filter(b => b && Number.isFinite(b.valor)).slice(0, 7);
  const teto = Math.max(1, ...lista.map(b => b.valor));
  const conta = ramp(frame, F(valorEm ?? em + 0.9), F(valorEm ?? em + 0.9) + 32, ease.out);
  const alvo = Number.isFinite(valor) ? valor : 0;
  const escolhida = destaque !== undefined && destaqueEm !== undefined && frame >= F(destaqueEm) ? destaque - 1 : -1;
  const pop = destaqueEm === undefined ? 0 : spr(frame, F(destaqueEm), SPRINGS.pop);
  const nome = icone && Object.hasOwn(ICONES, icone) ? icone : "activity";
  const sCima = usePeca(em + 0.45, "esquerda");
  const sValor = usePeca(em + 0.6);
  const sRotulo = usePeca(em + 1.6);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={880}>
      <div style={mov.style}>
        <Caixa casca={pele} raio={p(40)} style={{ padding: p(40) }}>
          <div style={{ ...sCima, display: "flex", alignItems: "center", gap: p(14) }}>
            <Pedaco id="icone" como="span" style={{ display: "flex", flex: "none" }} icone={n => <Icone nome={n} tamanho={p(40)} cor={c.accent} traco={2.2} />}>
              <Icone nome={nome} tamanho={p(40)} cor={c.accent} traco={2.2} />
            </Pedaco>
            <Pedaco id="titulo" como="span" style={{ display: "flex", minWidth: 0 }}>
              <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(34) }}>{titulo}</span>
            </Pedaco>
            {quando && <span style={{ marginLeft: "auto", color: k.suave, fontSize: p(26) }}>{quando}</span>}
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: p(30), marginTop: p(70) }}>
            <div style={{ minWidth: 0 }}>
              <Pedaco id="@numero">
                <div style={{ ...sValor, fontFamily: fonts.display, fontWeight: 700, fontSize: p(104), lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  {numero(alvo * conta, casas)}
                  {/* com muitas barras a unidade desce para baixo do número (7 barras + "126 encomendas" se encostavam) */}
                  {unidade && <span style={{ fontSize: p(40), fontWeight: 600, marginLeft: lista.length > 5 ? 0 : p(10), display: lista.length > 5 ? "block" : undefined, marginTop: lista.length > 5 ? p(8) : undefined }}>{unidade}</span>}
                </div>
              </Pedaco>
              {rotulo && (
                <Pedaco id="rotulo">
                  <div style={{ ...sRotulo, color: k.suave, fontSize: p(26), lineHeight: 1.3, marginTop: p(12), maxWidth: p(380) }}>{rotulo}</div>
                </Pedaco>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: p(24), position: "relative", flex: "none" }}>
              {lista.map((b, i) => {
                // cada barra cresce na sua vez; depois que o cursor aponta uma, as outras se apagam
                const sobe = spr(frame, F(em + 0.9 + i * 0.12), SPRINGS.pop);
                const sel = i === escolhida;
                return (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: p(12), fontSize: p(22), color: k.suave, position: "relative" }}>
                    {sel && dica && (
                      <span style={{ position: "absolute", bottom: p(176 + 38 + 16), left: "50%", transform: `translateX(-50%) scale(${0.5 + 0.5 * pop})`, opacity: Math.min(1, pop * 2), background: k.botao, color: k.noBotao, borderRadius: 999, padding: `${p(8)}px ${p(18)}px`, fontWeight: 600, fontSize: p(22), whiteSpace: "nowrap" }}>{dica}</span>
                    )}
                    <div style={{ width: p(24), height: p(176), borderRadius: 999, background: k.linha, position: "relative", overflow: "hidden" }}>
                      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${Math.max(8, (b.valor / teto) * 100)}%`, borderRadius: 999, background: c.accent, transform: `scaleY(${sobe})`, transformOrigin: "50% 100%", opacity: escolhida >= 0 && !sel ? 0.35 : 1 }} />
                    </div>
                    {b.rotulo}
                  </div>
                );
              })}
            </div>
          </div>
        </Caixa>
      </div>
    </Moldura>
  );
};
