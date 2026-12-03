import { useCurrentFrame } from "remotion";
import { bump, count, F, fadeIn, SPRINGS, spr } from "../../take";
import { alpha, c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Cheia, ColunaCheia } from "../lamina/cheia";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";

/* (2026-11-21) A ring that fills while its number counts: both land together on the word that says the
   number (`valorEm`). A part of a whole: "2% das visitas", "73% dos pacientes", "9 em cada 10".

   Three looks (`visual`), the same fields: "folha" (the white sheet of the data screens, the ring in the
   brand's colour), "solto" (no sheet: a dark disc with the ring on it, straight over the picture) and
   "medidor" (half a ring, a gauge: shorter, it leaves more of the person free). Two forms (`forma`):
   "sobre" (a card over the picture; default) and "cheia" (the whole frame, on the brand's light floor).
   The sheet's measures are the data screens' (a 900 px column in a 1080 frame, times `u`). */

export type AnelProps = TelaBase & {
  /** the part: by default a percentage, 0 to 100; with `total`, the part of that total (9 with total 10) */
  valor: number;
  /** the whole when the number is not a percentage ("9 em cada 10": valor 9, total 10); the ring fills valor / total */
  total?: number;
  /** when the number is said: the ring and the count land there; without it, 1 s after the card enters */
  valorEm?: number;
  /** decimals (default 0) */
  casas?: number;
  /** what comes glued after the number (default "%"; with `total`, nothing) */
  sufixo?: string;
  /** what the number is a part of, short ("das visitas viram venda") */
  rotulo: string;
  /** a second short line in the brand's colour: what that part is in units ("200 vendas") */
  detalhe?: string;
  /** where it comes from, in the client's words */
  fonte?: string;
  visual?: "folha" | "solto" | "medidor";
  forma?: "sobre" | "cheia";
};

const escrito = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** The arc of a ring as an SVG path: from the top, clockwise, `q` of the turn (`meio`: half a ring, from the left to the right over the top). */
const Arco: React.FC<{ lado: number; traco: number; q: number; cor: string; meio?: boolean; brilho?: number }> = ({ lado, traco, q, cor, meio, brilho = 0 }) => {
  const r = (lado - traco) / 2;
  const volta = (meio ? Math.PI : 2 * Math.PI) * r;
  const cheio = Math.max(0, Math.min(1, q)) * volta;
  const d = meio ? `M ${traco / 2} ${lado / 2} A ${r} ${r} 0 0 1 ${lado - traco / 2} ${lado / 2}` : `M ${lado / 2} ${traco / 2} A ${r} ${r} 0 1 1 ${lado / 2 - 0.01} ${traco / 2}`;
  // nothing said yet: no dot of a round cap at zero
  if (cheio <= 0.01) return null;
  return <path d={d} fill="none" stroke={cor} strokeWidth={traco} strokeLinecap="round" strokeDasharray={`${cheio} ${volta * 2}`} style={brilho > 0 ? { filter: `drop-shadow(0 0 ${(traco * 0.5 * brilho).toFixed(2)}px ${cor})` } : undefined} />;
};

type Tintas = { trilho: string; arco: string; numero: string; sufixo: string; rotulo: string; detalhe: string };

/** The ring with the number inside it. `lado` in px of the drawing. */
const Roda: React.FC<AnelProps & { tamanho: number; tintas: Tintas; p: (n: number) => number; dentro?: boolean }> = ({ em, valor, total, valorEm, casas = 0, sufixo, rotulo, detalhe, visual, tamanho, tintas, p, dentro = true }) => {
  const frame = useCurrentFrame();
  const meio = visual === "medidor";
  const pousa = F(valorEm ?? em + 1);
  const de = Math.min(pousa - 10, F(em) + 5);
  const inteiro = total && total > 0 ? total : 100;
  const n = count(frame, de, pousa, 0, valor);
  const q = n / inteiro;
  const fim = sufixo ?? (total ? "" : "%");
  const final = `${escrito(valor, casas)}${fim}`;
  const traco = tamanho * (meio ? 0.115 : 0.1);
  // the landing: the ring swells 4% and settles, the arc glows for a third of a second
  const incha = 1 + 0.04 * Math.sin(Math.PI * Math.min(1, spr(frame, pousa, SPRINGS.pop)));
  const brilho = bump(frame, pousa, 12);
  const cabe = tamanho - traco * 2 - tamanho * 0.12;
  const corpo = Math.min(tamanho * (meio ? 0.3 : 0.27), cabe / (0.6 * Math.max(2, final.length)));
  const some = fadeIn(spr(frame, pousa + 4, SPRINGS.soft));
  return (
    <div style={{ position: "relative", width: p(tamanho), height: p(meio ? tamanho * 0.62 : tamanho), transform: `scale(${incha})`, transformOrigin: meio ? "center 80%" : "center" }}>
              <svg width={p(tamanho)} height={p(meio ? tamanho / 2 + traco / 2 : tamanho)} viewBox={`0 0 ${tamanho} ${meio ? tamanho / 2 + traco / 2 : tamanho}`} style={{ display: "block", overflow: "visible" }}>
          <Arco lado={tamanho} traco={traco} q={1} cor={tintas.trilho} meio={meio} />
          <Arco lado={tamanho} traco={traco} q={q} cor={tintas.arco} meio={meio} brilho={brilho} />
        </svg>
      <div style={{ position: "absolute", left: 0, right: 0, ...(meio ? { bottom: 0 } : { top: 0, bottom: 0 }), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Pedaco id="@numero" em={pousa / 30}>
          <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1, letterSpacing: "-0.03em", color: tintas.numero, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
            {escrito(n, casas)}
            {fim && <span style={{ fontSize: "0.56em", marginLeft: "0.04em", color: tintas.sufixo }}>{fim}</span>}
          </div>
        </Pedaco>
        {dentro && !meio && (
          <Pedaco id="rotulo">
            <div style={{ marginTop: p(tamanho * 0.025), maxWidth: p(cabe), fontFamily: fonts.text, fontWeight: 600, fontSize: p(tamanho * 0.064), lineHeight: 1.18, color: tintas.rotulo }}>{rotulo}</div>
          </Pedaco>
        )}
        {dentro && !meio && detalhe && (
          <Pedaco id="detalhe" em={(pousa + 4) / 30}>
            <div style={{ marginTop: p(tamanho * 0.02), fontFamily: fonts.text, fontWeight: 800, fontSize: p(tamanho * 0.056), color: tintas.detalhe, opacity: some }}>{detalhe}</div>
          </Pedaco>
        )}
      </div>
    </div>
  );
};

/** The lines under the ring (the sheet, the gauge, the full form): what it is, the detail, the source. */
const Linhas: React.FC<{ rotulo: string; detalhe?: string; fonte?: string; pousa: number; p: (n: number) => number; tintas: Tintas; grande?: boolean; soFonte?: boolean }> = ({ rotulo, detalhe, fonte, pousa, p, tintas, grande, soFonte }) => {
  const frame = useCurrentFrame();
  const some = fadeIn(spr(frame, pousa + 4, SPRINGS.soft));
  return (
    <>
      {!soFonte && (
        <Pedaco id="rotulo">
          <div style={{ marginTop: p(grande ? 34 : 18), fontFamily: grande ? fonts.display : fonts.text, fontWeight: grande ? 800 : 600, fontSize: p(grande ? 64 : 46), lineHeight: 1.16, letterSpacing: grande ? "-0.02em" : undefined, color: tintas.rotulo }}>{rotulo}</div>
        </Pedaco>
      )}
      {!soFonte && detalhe && (
        <Pedaco id="detalhe" em={(pousa + 4) / 30}>
          <div style={{ marginTop: p(10), fontFamily: fonts.text, fontWeight: 800, fontSize: p(grande ? 44 : 36), color: tintas.detalhe, opacity: some, transform: `translateY(${(1 - some) * p(10)}px)` }}>{detalhe}</div>
        </Pedaco>
      )}
      {fonte && (
        <Pedaco id="fonte">
          <div style={{ marginTop: p(16), fontFamily: fonts.text, fontWeight: 500, fontSize: p(28), color: grande ? c.muted : tintas.rotulo === c.ink ? c.muted : tintas.rotulo }}>{fonte}</div>
        </Pedaco>
      )}
    </>
  );
};

/** A ring of percentage that fills while the number counts, landing on the word that says it. */
export const Anel: React.FC<AnelProps> = props => {
  const { em, ate, lado, valorEm, rotulo, detalhe, fonte, visual = "folha", forma = "sobre" } = props;
  const { p } = useFolha();
  const t = tons();
  const pousa = F(valorEm ?? em + 1);
  const clara: Tintas = { trilho: t.inset, arco: c.accent, numero: c.ink, sufixo: c.accent, rotulo: c.ink, detalhe: c.accent };
  // on the dark disc the brand's colour is lifted towards white so a dark brand still reads
  const viva = mix(c.accent, "#ffffff", 0.22);
  const escura: Tintas = { trilho: alpha("#ffffff", 0.16), arco: viva, numero: "#ffffff", sufixo: viva, rotulo: alpha("#ffffff", 0.86), detalhe: viva };

  if (forma === "cheia") {
    const q = (n: number) => n;
    return (
      <Cheia em={em} ate={ate}>
        <ColunaCheia largura={900} alto={visual === "medidor" ? 820 : 1080}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
            <Roda {...props} tamanho={visual === "medidor" ? 820 : 720} tintas={{ ...clara, trilho: alpha(c.ink, 0.08) }} p={q} dentro={false} />
            <Linhas rotulo={rotulo} detalhe={detalhe} fonte={fonte} pousa={pousa} p={q} tintas={clara} grande />
          </div>
        </ColunaCheia>
      </Cheia>
    );
  }

  if (visual === "solto")
    return (
      <Coluna em={em} ate={ate} lado={lado} largura={620}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: p(16) }}>
          <div style={{ padding: p(34), borderRadius: 999, background: `radial-gradient(circle at 32% 24%, ${mix(c.card, "#ffffff", 0.1)}, ${c.card} 62%)`, boxShadow: "0 30px 80px rgba(0,0,0,.5), 0 6px 18px rgba(0,0,0,.3), inset 0 0 0 1px rgba(255,255,255,.08)" }}>
            <Roda {...props} tamanho={520} tintas={escura} p={p} />
          </div>
          {fonte && (
            <Pedaco id="fonte">
              <div style={{ padding: `${p(10)}px ${p(22)}px`, borderRadius: 999, background: alpha("#0b0b12", 0.72), fontFamily: fonts.text, fontWeight: 600, fontSize: p(28), color: alpha("#ffffff", 0.86) }}>{fonte}</div>
            </Pedaco>
          )}
        </div>
      </Coluna>
    );

  if (visual === "medidor")
    return (
      <Coluna em={em} ate={ate} lado={lado} largura={760}>
        <Folha style={{ padding: `${p(44)}px ${p(48)}px ${p(38)}px`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <Roda {...props} tamanho={560} tintas={clara} p={p} />
          <Linhas rotulo={rotulo} detalhe={detalhe} fonte={fonte} pousa={pousa} p={p} tintas={clara} />
        </Folha>
      </Coluna>
    );

  return (
    <Coluna em={em} ate={ate} lado={lado} largura={700}>
      <Folha style={{ padding: `${p(44)}px ${p(44)}px ${p(fonte ? 30 : 44)}px`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <Roda {...props} tamanho={560} tintas={clara} p={p} />
        <Linhas rotulo={rotulo} detalhe={detalhe} fonte={fonte} pousa={pousa} p={p} tintas={clara} soFonte />
      </Folha>
    </Coluna>
  );
};
