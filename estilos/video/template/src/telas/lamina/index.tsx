import { AbsoluteFill, useCurrentFrame } from "remotion";
import { count, ease, F, fadeIn, LetterDropWords, ramp, SPRINGS, spr, squash } from "../../take";
import { alpha, c, fonts, luminance, tintaDoCartao, useLayout } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { Cheia } from "./cheia";

export type LaminaProps = TelaBase & {
  /** "prova": um fato, com número ou sem · "oferta": o que a pessoa recebe, item por item · "metodo": as etapas, numeradas e ligadas */
  tipo: "prova" | "oferta" | "metodo";
  titulo: string;
  /** oferta e metodo: cada item entra na palavra em que é dito */
  itens?: { texto: string; em: number }[];
  /** prova: o número (conta de 0 e pousa em `numeroEm`), com o que vem colado antes e depois */
  numero?: number;
  numeroEm?: number;
  casas?: number;
  prefixo?: string;
  sufixo?: string;
  /** prova: a frase que diz o que o fato é */
  detalhe?: string;
  /** prova: de onde vem, escrito inteiro ("Fonte: pesquisa com 212 clientes") */
  fonte?: string;
};

const escrito = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** A unidade da lâmina: a menor medida do quadro sobre 1080 (o mesmo desenho serve aos quatro formatos). */
const useU = () => {
  const { width, height, margem } = useLayout();
  return { u: Math.min(width, height) / 1080, largo: width > height, width, margem };
};

const folha = (u: number): React.CSSProperties => (tintaDoCartao() && luminance(c.ink) > 0.5 ? { background: alpha("#ffffff", 0.08), border: "2px solid rgba(255,255,255,.1)" } : tintaDoCartao() ? { background: luminance(c.light) > 0.8 ? c.light : alpha("#ffffff", 0.2), border: `2px solid ${alpha(c.ink, 0.08)}`, boxShadow: `0 ${14 * u}px ${36 * u}px ${alpha(c.ink, 0.08)}` } : { background: c.light, border: "2px solid #e3e3ea", boxShadow: `0 ${14 * u}px ${36 * u}px ${alpha(c.ink, 0.08)}` });

const Titulo: React.FC<{ at: number; texto: string; corpo: number }> = ({ at, texto, corpo }) => {
  const frame = useCurrentFrame();
  return (
    <Pedaco id="titulo" style={{ maxWidth: "100%" }}>
      <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: corpo, lineHeight: 1.15, letterSpacing: "-0.015em", color: c.ink, textAlign: "center", maxWidth: "100%" }}>
        <LetterDropWords text={texto} frame={frame} at={at} stagger={0.9} from={-60} tilt={-8} />
      </div>
    </Pedaco>
  );
};

const Prova: React.FC<LaminaProps> = ({ em, titulo, numero, numeroEm, casas = 0, prefixo, sufixo, detalhe, fonte }) => {
  const frame = useCurrentFrame();
  const { u, width } = useU();
  const at = F(em);
  const pousa = numero === undefined ? at : F(numeroEm ?? em + 1.2);
  // conta devagar desde a entrada até a palavra: a lâmina nunca fica parada esperando o número
  const comeca = Math.min(pousa - 10, at + 8);
  const bate = squash(frame, pousa, 0.12, 18);
  const det = spr(frame, pousa + 8, SPRINGS.soft);
  const src = spr(frame, pousa + 16, SPRINGS.soft);
  const final = `${prefixo ?? ""}${escrito(numero ?? 0, casas)}${sufixo ?? ""}`;
  // o número numa linha: desce de 250 até caber em 86% do quadro
  const corpo = Math.min(250 * u, (width * 0.86) / (0.62 * Math.max(1, final.length)));
  return (
    <>
      <Titulo at={at + 2} texto={titulo} corpo={64 * u} />
      {numero !== undefined && (
        <Pedaco id="@numero" como="span" em={pousa / 30} style={{ display: "flex" }}>
        <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: corpo, lineHeight: 1.05, letterSpacing: "-0.03em", color: c.accent, fontVariantNumeric: "tabular-nums", transform: `scale(${bate.sx}, ${bate.sy})`, transformOrigin: "center bottom", whiteSpace: "nowrap" }}>
          {prefixo}
          {escrito(count(frame, comeca, pousa, 0, numero, ease.sine), casas)}
          {sufixo}
        </span>
        </Pedaco>
      )}
      {detalhe && (
        <Pedaco id="detalhe" como="span" em={(pousa + 8) / 30} style={{ display: "flex", maxWidth: "92%" }}>
          <span style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 46 * u, lineHeight: 1.3, color: c.ink, textAlign: "center", maxWidth: "100%", opacity: fadeIn(det), transform: `translateY(${(1 - det) * 24}px)` }}>{detalhe}</span>
        </Pedaco>
      )}
      {fonte && (
        <Pedaco id="fonte" em={(pousa + 16) / 30} style={{ maxWidth: "100%" }}>
        <div style={{ ...folha(u), maxWidth: "100%", padding: `${14 * u}px ${26 * u}px`, borderRadius: 40 * u, fontFamily: fonts.text, fontWeight: 600, fontSize: 36 * u, lineHeight: 1.25, color: c.ink, textAlign: "center", opacity: fadeIn(src), transform: `translateY(${(1 - src) * 20}px)` }}>{fonte}</div>
        </Pedaco>
      )}
    </>
  );
};

const Oferta: React.FC<LaminaProps> = ({ em, titulo, itens = [] }) => {
  const frame = useCurrentFrame();
  const { u, largo } = useU();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 * u, width: largo ? 1180 * u : "100%" }}>
      <div style={{ marginBottom: 14 * u, maxWidth: "100%" }}>
        <Titulo at={F(em) + 2} texto={titulo} corpo={70 * u} />
      </div>
      {itens.map((it, i) => {
        const e = spr(frame, F(it.em), SPRINGS.soft);
        const check = spr(frame, F(it.em) + 4, SPRINGS.pop);
        return (
          <Pedaco key={i} id={`itens.${i}`} em={it.em} style={{ width: "100%" }}>
          <div style={{ ...folha(u), width: "100%", minHeight: (largo ? 92 : 104) * u, display: "flex", alignItems: "center", gap: 26 * u, padding: `${14 * u}px ${34 * u}px ${14 * u}px ${18 * u}px`, borderRadius: 30 * u, opacity: fadeIn(e), transform: `translateX(${(1 - e) * 80}px)` }}>
            <span style={{ width: 70 * u, height: 70 * u, borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", flex: "none", transform: `scale(${0.3 + 0.7 * check})` }}>
              <Icone nome="check" tamanho={42 * u} cor={c.onAccent} traco={3.4} />
            </span>
            <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 50 * u, lineHeight: 1.2, color: c.ink, minWidth: 0, overflowWrap: "break-word" }}>{it.texto}</span>
          </div>
          </Pedaco>
        );
      })}
    </div>
  );
};

const Metodo: React.FC<LaminaProps> = ({ em, titulo, itens = [] }) => {
  const frame = useCurrentFrame();
  const { u, largo } = useU();
  const n = Math.max(1, itens.length);
  // lado a lado no quadro largo; no celular uma embaixo da outra (mais de 4 etapas encolhem para caber)
  const k = largo ? 1 : Math.min(1, 4.4 / n);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 * u * k, width: "100%" }}>
      <Titulo at={F(em) + 2} texto={titulo} corpo={70 * u} />
      <div style={{ display: "flex", flexDirection: largo ? "row" : "column", alignItems: "center", maxWidth: "100%" }}>
        {itens.map((it, i) => {
          const e = spr(frame, F(it.em), SPRINGS.pop);
          const linha = i ? ramp(frame, F(it.em) - 6, F(it.em) + 2) : 0;
          return (
            <div key={i} style={{ display: "flex", flexDirection: largo ? "row" : "column", alignItems: "center", minWidth: 0 }}>
              {i > 0 && (
                <span style={{ width: largo ? 70 * u : 8 * u, height: largo ? 8 * u : 54 * u * k, borderRadius: 8, background: tintaDoCartao() ? alpha(c.ink, 0.14) : "#e3e3ea", position: "relative", overflow: "hidden", flex: "none" }}>
                  <span style={{ position: "absolute", inset: 0, background: c.accent, transformOrigin: largo ? "left center" : "center top", transform: largo ? `scaleX(${linha})` : `scaleY(${linha})` }} />
                </span>
              )}
              <Pedaco id={`itens.${i}`} em={it.em} style={{ maxWidth: "100%", minWidth: 0 }}>
              <div style={{ ...folha(u), width: largo ? Math.min(380, 1500 / n) * u : 820 * u, maxWidth: "100%", minHeight: largo ? 300 * u : 0, display: "flex", flexDirection: largo ? "column" : "row", alignItems: "center", gap: 22 * u * k, padding: `${28 * u * k}px ${28 * u}px`, borderRadius: 34 * u, opacity: fadeIn(e), transform: `scale(${0.7 + 0.3 * e})` }}>
                <span style={{ width: 96 * u * k, height: 96 * u * k, borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: 52 * u * k, flex: "none" }}>{i + 1}</span>
                <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 46 * u * k, lineHeight: 1.2, color: c.ink, textAlign: largo ? "center" : "left", minWidth: 0, overflowWrap: "break-word" }}>{it.texto}</span>
              </div>
              </Pedaco>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** A tela inteira com o fundo da marca, em corte seco a partir da pessoa e de volta: a prova, a oferta ou o método. */
export const Lamina: React.FC<LaminaProps> = props => {
  const { margem, width } = useLayout();
  const { u, largo } = useU();
  // no celular a lâmina tem 86% da largura, centrada no quadro (a do vídeo de vendas: com a margem do
  // formato, 83% e fora do meio, "3 vidros: suave, médio e forte" quebrava em duas linhas)
  const lado = largo ? null : Math.round(width * 0.07);
  return (
    <Cheia em={props.em} ate={props.ate}>
      <AbsoluteFill style={{ left: lado ?? margem.left, right: lado ?? margem.right, top: margem.top, bottom: margem.bottom, width: "auto", height: "auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 * u }}>
        {props.tipo === "prova" ? <Prova {...props} /> : props.tipo === "oferta" ? <Oferta {...props} /> : <Metodo {...props} />}
      </AbsoluteFill>
    </Cheia>
  );
};
