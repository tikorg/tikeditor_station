import { useCurrentFrame } from "remotion";
import { count, F, fadeIn, ramp, SPRINGS, spr, squash } from "../../take";
import { alpha, c, fonts, visualDaPeca } from "../../theme";
import { Pedaco, tonsDoCartao, type TelaBase } from "../base";
import { useAparencia } from "../aparencia";
import { cantoDa, useIdentidade } from "../identidade";
import { pesoDoTexto, pesoDoTitulo } from "../peso_da_ficha";
import { Coluna, Folha, useFolha } from "./folha";

export type NumeroProps = TelaBase & {
  /** só som (tela.json, `sons`): true: o pop do cartão toca quando ele assenta (0,18 s depois de entrar), não na entrada */
  popTarde?: boolean;
  /** o número: conta de 0 até ele e pousa em `valorEm` */
  valor?: number;
  /** no lugar do número, um texto curto que pousa inteiro ("R$ 0", "Zero") */
  texto?: string;
  /** quando o número é dito: é aí que ele pousa; sem ele, 1 s depois de o cartão entrar */
  valorEm?: number;
  /** casas depois da vírgula (padrão 0) */
  casas?: number;
  /** o que vem colado antes ("R$", "+") e depois ("%", "×", " mil") */
  prefixo?: string;
  sufixo?: string;
  /** o que o número é, numa frase curta */
  rotulo: string;
  /** de onde ele vem, como o cliente disse (opcional) */
  fonte?: string;
  /** true: a fonte numa pílula embaixo do cartão, em vez de dentro dele */
  fonteEmbaixo?: boolean;
  /** true: um traço na cor da marca se desenha embaixo quando o número pousa */
  sublinha?: boolean;
};

/** 28 → "28"; 1,5 com 1 casa → "1,5"; 12000 → "12.000". */
const escrito = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Um número grande que conta e pousa na palavra em que é dito, com o que ele é e de onde vem. */
export const Numero: React.FC<NumeroProps> = ({ em, ate, lado, valor, texto, valorEm, casas = 0, prefixo, sufixo, rotulo, fonte, fonteEmbaixo = false, sublinha = false }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  // (ponto 3) numa marca com ficha a folha é o cartão da marca: o fundo, a letra, a linha, a sombra e o canto dela
  const ficha = useIdentidade();
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  // (CONTRATO_PEDIDOS 192) sem caixa em volta, o número é o cartão: o maior que cabe na coluna, e o que ele é grande embaixo
  const visual = useAparencia()?.visual;
  const solta = ficha?.cartao?.nu ? (visual === "tela" ? "tela" : "palavras") : null;
  const naPele = (canto: number): React.CSSProperties =>
    pele ? { background: pele.fundo, color: pele.texto, border: `1px solid ${pele.linha}`, borderRadius: p(cantoDa(ficha, canto)), ...(pele.sombra ? { boxShadow: pele.sombra } : {}) } : {};
  const pousa = F(valorEm ?? em + 1);
  const conta = texto === undefined;
  const n = conta ? escrito(count(frame, Math.min(pousa - 8, F(em) + 4), pousa, 0, valor ?? 0), casas) : frame >= pousa - 2 ? texto : "";
  // o pouso: com o traço, o número amassa e volta; sem ele, incha 6% e assenta
  const bate = squash(frame, pousa, 0.14, 18);
  const incha = 1 + 0.06 * Math.sin(Math.PI * Math.min(1, spr(frame, pousa, SPRINGS.pop)));
  const traco = ramp(frame, pousa + 1, pousa + 11);
  const chip = spr(frame, pousa + 6, SPRINGS.soft);
  // um número comprido (12.000, R$ 1.250,00) encolhe para ficar numa linha, pelo texto final dele: nunca pula contando
  const final = `${prefixo ?? ""}${conta ? escrito(valor ?? 0, casas) : texto}${sufixo ?? ""}`;
  // com o traço (o número sozinho sobre a pessoa) o cartão abraça o número, com 200 de corpo; sem ele enche a coluna
  const corpo = Math.min(solta ? (solta === "tela" ? 620 : 420) : !conta ? 104 : sublinha ? 200 : 230, Math.floor((conta ? 1230 : 1300) / Math.max(1, final.length)));
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: p(18) }}>
        <Folha style={sublinha ? { maxWidth: "100%", borderRadius: p(44), padding: `${p(26)}px ${p(64)}px ${p(40)}px`, textAlign: "center", ...naPele(44) } : { alignSelf: "stretch", padding: `${p(34)}px ${p(48)}px ${p(40)}px`, textAlign: solta === "tela" ? "left" : "center", ...naPele(32) }}>
          <Pedaco id="@numero" em={pousa / 30}>
          <div style={{ minHeight: conta ? undefined : p(130), fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(corpo), lineHeight: sublinha ? 1.05 : 1, letterSpacing: sublinha ? "-0.04em" : undefined, color: visualDaPeca() === "brilho" ? c.glow : c.accent, textShadow: visualDaPeca() === "brilho" ? `0 0 ${p(30)}px ${alpha(c.glow, 0.55)}` : undefined, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", transform: sublinha ? `scale(${bate.sx}, ${bate.sy})` : `scale(${incha})`, transformOrigin: sublinha ? "center bottom" : "center" }}>
            {prefixo && <span style={{ fontSize: "0.34em", marginRight: "0.12em", verticalAlign: "0.9em" }}>{prefixo.trim()}</span>}
            {n}
            {sufixo}
          </div>
          </Pedaco>
          <Pedaco id="rotulo">
            <div style={{ marginTop: p(10), fontWeight: pesoDoTexto(ficha, 600), fontSize: p(solta === "tela" ? 84 : solta ? 62 : 46), lineHeight: solta ? 1.06 : 1.2, ...(solta ? { fontFamily: fonts.display, letterSpacing: "-0.035em", fontWeight: pesoDoTitulo(ficha, 800) } : {}) }}>{rotulo}</div>
          </Pedaco>
          {sublinha && <div style={{ height: p(7), borderRadius: p(4), marginTop: p(18), background: c.accent, transformOrigin: "left center", transform: `scaleX(${traco})` }} />}
          {fonte && !fonteEmbaixo && (
            <Pedaco id="fonte">
              <div style={{ marginTop: p(16), fontWeight: pesoDoTexto(ficha, 500), fontSize: p(28), color: pele ? pele.suave : c.muted }}>{fonte}</div>
            </Pedaco>
          )}
        </Folha>
        {fonte && fonteEmbaixo && (
          <Pedaco id="fonte" em={(pousa + 6) / 30}>
          <div style={{ padding: `${p(14)}px ${p(26)}px`, borderRadius: 999, background: pele ? pele.fundo : c.light, border: `2px solid ${pele ? pele.linha : "#e3e3ea"}`, boxShadow: pele?.sombra ?? "0 12px 30px rgba(8,10,20,.22)", fontWeight: pesoDoTexto(ficha, 600), fontSize: p(34), color: pele ? pele.texto : c.ink, textAlign: "center", opacity: frame < pousa + 6 ? 0 : fadeIn(chip), transform: `translateY(${(1 - chip) * -p(30)}px)` }}>{fonte}</div>
          </Pedaco>
        )}
      </div>
    </Coluna>
  );
};
