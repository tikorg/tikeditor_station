import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../../take";
import { alpha, COR, corLivre, fonts, nomeDaCor, P } from "../paleta";
import { junto, sombraCartao } from "../luz";
import { caber, LETRA_MIN, umaLinha } from "../medida";
import { ou, t } from "../jeito";
import { peca, type Base } from "../peca";
import { Ladrilho, Simbolo, type Icone } from "./icones";

/* A card lit from the top-left: a task, a person's status, a business, a note. Two shapes: "linha"
   (an icon at the left, the title and a line beside it) and "coluna" (a big icon on top, the title
   and the line under it, centred). Every part of it is optional; its height follows what it has.
   Each text is one line that fits the card: the title shrinks to fit (never under 30), the grey line,
   the note and the chip are at the smallest readable size; what still does not fit is cut with "…"
   and the lister warns. A carimbo never covers the title (protege). */

export type Cartao = Base & {
  tipo: "cartao";
  /** "linha" (default) or "coluna". */
  forma?: "linha" | "coluna";
  /** Width in units (default 720 in linha, 400 in coluna). */
  largura?: number;
  /** The small caps label on top, after a dot in the brand's colour: "ENCOMENDA", "PASSO 2". */
  selo?: string;
  /** A chip in the brand's colour at the top-right: "novo", "lançamento". */
  etiqueta?: string;
  /** The tile's icon: any name of ICONES (icones.tsx). */
  icone?: Icone;
  /** The tile's colour (default the brand's). */
  corIcone?: string;
  titulo?: string;
  /** A grey line under the title. */
  texto?: string;
  /** A coloured line at the bottom (default the brand's colour): "retirada: sábado". */
  nota?: { texto: string; cor?: "vermelho" | "verde" | "marca" };
  /** An empty checkbox before the title… */
  check?: boolean;
  /** …and the word it gets ticked on. */
  checkEm?: number;
  /** A chip that pops in at the bottom on its word (default green): "pronto ✓". */
  chip?: { texto: string; em: number; cor?: "verde" | "marca" | "vermelho" };
  /** The word it wins: the brand's ring, a small lift. */
  destaqueEm?: number;
  /** The word it loses: grey and faded. */
  apagaEm?: number;
};

/** The grey line, the note and the chip: the smallest readable size. */
const MIUDO = LETRA_MIN;
const TEXTO_LINHA = 40;

/** It has the checkbox: `check`, or a word to tick it on. */
const temCheck = (p: Cartao) => p.check === true || p.checkEm !== undefined;

const medidas = (p: Cartao) => {
  const coluna = p.forma === "coluna";
  const w = p.largura ?? (coluna ? 400 : 720);
  let h = 64;
  if (coluna) {
    if (p.icone) h += 130;
    if (p.titulo) h += 52;
    if (p.texto) h += TEXTO_LINHA;
    if (p.nota) h += 48;
    if (p.chip) h += 68;
  } else {
    if (p.selo || p.etiqueta) h += 56;
    const text = (p.titulo ? 52 : 0) + (p.texto ? TEXTO_LINHA : 0);
    h += Math.max(p.icone ? 84 : 0, temCheck(p) ? 44 : 0, text);
    if (p.nota) h += 48;
    if (p.chip) h += 68;
  }
  return { w, h };
};

/** The width the title and the grey line have beside the icon and the box (linha) or inside the padding (coluna). */
const vao = (p: Cartao) => {
  const { w } = medidas(p);
  return p.forma === "coluna" ? w - 48 : w - 72 - (p.icone ? 84 + 24 : 0) - (temCheck(p) ? 44 + 24 : 0);
};
const tituloDe = (p: Cartao) => caber(p.titulo ?? "", p.forma === "coluna" ? "texto800" : "texto700", p.forma === "coluna" ? 36 : 40, vao(p), 30, -0.5);
const linhaDe = (p: Cartao) => caber(p.texto ?? "", "mono", MIUDO, vao(p), MIUDO);
const notaDe = (p: Cartao) => caber(p.nota?.texto ?? "", "mono", MIUDO, medidas(p).w - (p.forma === "coluna" ? 48 : 72), MIUDO);

export const cartao = peca<Cartao>({
  tamanho: medidas,
  camada: "base",
  entrada: "sobe",
  tempos: p => [p.chip?.em, p.checkEm, p.destaqueEm, p.apagaEm].filter((t): t is number => t !== undefined),
  sons: p => [
    { t: p.em + 0.05, kind: "pop" },
    ...(p.chip ? [{ t: p.chip.em, kind: "chip" as const, on: p.chip.texto }] : []),
    ...(p.checkEm !== undefined ? [{ t: p.checkEm, kind: "done" as const, on: "check" }] : []),
    ...(p.destaqueEm !== undefined ? [{ t: p.destaqueEm, kind: "done" as const, gain: 0.2, on: "destaque" }] : []),
  ],
  numero: p => /(R\$|US\$|\$|€|£)\s?\d|\d\s?%/.test(`${p.titulo ?? ""} ${p.texto ?? ""} ${p.nota?.texto ?? ""}`),
  avisos: p => [
    ...(p.titulo && !tituloDe(p).cabe ? [`o título "${p.titulo}" não cabe no cartão e sai cortado: encurte, ou aumente a largura`] : []),
    ...(p.texto && !linhaDe(p).cabe ? [`o texto "${p.texto}" não cabe no cartão e sai cortado (${Math.floor(vao(p) / (MIUDO * 0.612))} letras nessa largura): encurte, ou aumente a largura`] : []),
    ...(p.nota && !notaDe(p).cabe ? [`a nota "${p.nota.texto}" não cabe no cartão e sai cortada: encurte`] : []),
  ],
  letra: p => Math.min(p.titulo ? tituloDe(p).tamanho : 99, p.texto || p.nota || p.chip ? MIUDO : 99),
  // the selo and the title row: a stamp goes under them
  protege: p => {
    const { w } = medidas(p);
    if (p.forma === "coluna") return [{ x0: 0, y0: 0, x1: w, y1: 32 + (p.icone ? 130 : 0) + (p.titulo ? 52 : 0) }];
    const top = 32 + (p.selo || p.etiqueta ? 56 : 0);
    const text = (p.titulo ? 52 : 0) + (p.texto ? TEXTO_LINHA : 0);
    const row = Math.max(p.icone ? 84 : 0, temCheck(p) ? 44 : 0, text);
    return [{ x0: 0, y0: 0, x1: w, y1: top + (row - text) / 2 + (p.titulo ? 52 : 0) }];
  },
  Desenho: ({ p, f, escuro }) => {
    const coluna = p.forma === "coluna";
    const win = p.destaqueEm !== undefined ? spr(f, F(p.destaqueEm), SPRINGS.pop) : 0;
    const lose = p.apagaEm !== undefined ? ramp(f, F(p.apagaEm), F(p.apagaEm) + 10, ease.out) : 0;
    const ticked = p.checkEm !== undefined ? spr(f, F(p.checkEm), SPRINGS.pop) : 0;
    const chip = p.chip ? spr(f, F(p.chip.em), SPRINGS.pop) : 0;
    const ink = escuro ? P.txt : P.ink;
    const ink2 = escuro ? P.txt2 : P.ink2;
    const card: React.CSSProperties = {
      position: "absolute",
      inset: 0,
      borderRadius: 30,
      background: escuro ? ou(`linear-gradient(160deg, ${P.panelHi}, ${P.panel} 60%)`, P.panel) : P.card,
      border: win > 0 ? `${4 * Math.min(1, win)}px solid ${P.a}` : `1.5px solid ${escuro ? P.line : "rgba(60,40,20,.08)"}`,
      boxShadow: win > 0 ? ou(`0 26px 64px ${alpha(P.a, 0.32 * Math.min(1, win))}, ${sombraCartao(escuro)}`, "none") : sombraCartao(escuro),
    };
    const chipEl = p.chip && (
      <div style={{ display: "flex", justifyContent: coluna ? "center" : "flex-start", marginTop: 16, opacity: fadeIn(chip), transform: `scale(${0.6 + 0.4 * chip})`, transformOrigin: coluna ? "50% 50%" : "0 50%" }}>
        <div style={{ padding: "8px 22px", borderRadius: 999, background: alpha(COR[nomeDaCor(p.chip.cor, ["vermelho", "verde", "marca"], "verde")], 0.14), color: COR[nomeDaCor(p.chip.cor, ["vermelho", "verde", "marca"], "verde")], fontFamily: fonts.text, fontWeight: 800, fontSize: MIUDO, whiteSpace: "nowrap" }}>{p.chip.texto}</div>
      </div>
    );
    const nota = p.nota && (
      <div style={{ fontFamily: fonts.mono, fontSize: MIUDO, color: nomeDaCor(p.nota.cor, ["vermelho", "verde", "marca"], "marca") === "marca" ? (escuro ? P.aHi : P.a) : COR[nomeDaCor(p.nota.cor, ["vermelho", "verde", "marca"], "marca")], marginTop: 10, maxWidth: "100%", ...umaLinha }}>{p.nota.texto}</div>
    );
    return (
      <div style={{ position: "absolute", inset: 0, filter: lose ? `grayscale(${lose})` : undefined, opacity: 1 - 0.5 * lose, transform: `translateY(${-10 * Math.min(1, win)}px) scale(${1 + 0.035 * win})` }}>
        <div style={card} />
        {coluna ? (
          <div style={{ position: "absolute", inset: 0, padding: "32px 24px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
            {p.icone && (
              <div style={{ height: 130, display: "flex", alignItems: "center" }}>
                <Ladrilho tipo={p.icone} cor={corLivre(p.corIcone, P.a)} tamanho={104} />
              </div>
            )}
            {p.titulo && <div style={{ fontFamily: fonts.text, fontWeight: 800, fontSize: tituloDe(p).tamanho, color: ink, letterSpacing: -0.5, lineHeight: "52px", maxWidth: vao(p), ...umaLinha }}>{junto(p.titulo)}</div>}
            {p.texto && <div style={{ fontFamily: fonts.mono, fontSize: MIUDO, color: ink2, lineHeight: `${TEXTO_LINHA}px`, maxWidth: vao(p), ...umaLinha }}>{p.texto}</div>}
            {nota}
            {chipEl}
          </div>
        ) : (
          <div style={{ position: "absolute", inset: 0, padding: "32px 36px" }}>
            {(p.selo || p.etiqueta) && (
              <div style={{ display: "flex", alignItems: "center", gap: 12, height: 40, marginBottom: 16, fontFamily: fonts.mono, fontWeight: 700, fontSize: 24, color: ink2, letterSpacing: 2 }}>
                {p.selo && <div style={{ width: 12, height: 12, borderRadius: 6, background: escuro ? P.aHi : P.a }} />}
                {p.selo}
                <div style={{ flex: 1 }} />
                {p.etiqueta && <span style={{ padding: "4px 14px", borderRadius: 8, background: alpha(P.a, escuro ? 0.18 : 0.12), color: escuro ? P.aHi : P.aLo, letterSpacing: 0 }}>{p.etiqueta}</span>}
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              {p.icone && <Ladrilho tipo={p.icone} cor={corLivre(p.corIcone, P.a)} />}
              {temCheck(p) && (
                <div style={{ width: 44, height: 44, borderRadius: 11, border: `3px solid ${ticked > 0 ? P.green : t(escuro ? "#6a6057" : "#c9bfb1")}`, background: ticked > 0 ? P.green : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {ticked > 0 && <div style={{ transform: `scale(${ticked})` }}><Simbolo tipo="ok" tamanho={30} traco={3} /></div>}
                </div>
              )}
              <div style={{ minWidth: 0, maxWidth: vao(p) }}>
                {p.titulo && <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: tituloDe(p).tamanho, color: ink, letterSpacing: -0.5, lineHeight: "52px", ...umaLinha }}>{p.titulo}</div>}
                {p.texto && <div style={{ fontFamily: fonts.mono, fontSize: MIUDO, color: ink2, lineHeight: `${TEXTO_LINHA}px`, ...umaLinha }}>{p.texto}</div>}
              </div>
            </div>
            {nota}
            {chipEl}
          </div>
        )}
      </div>
    );
  },
});
