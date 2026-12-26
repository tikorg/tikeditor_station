import { bump, F, fadeIn, SPRINGS, spr } from "../../../take";
import { alpha, corLivre, fonts, nomeDaCor, P } from "../paleta";
import { rnd, sombraCartao } from "../luz";
import { ou, t } from "../jeito";
import { peca, type Base } from "../peca";
import { Ladrilho, type Icone } from "./icones";

/* A drawn screen of a made-up system (an app, an order board, a machine's display): a window bar (three
   dots, a grey caption, a chip on its word), a title, and rows that slide in on their words, each with
   a tile, a label and its value: a text, or a number whose digits roll until the word it lands on. A
   "?" (written as the value, only when the speech says it is not known) waits in a dashed box with a
   gentle pulse. An optional footer line ("● atualizado hoje"). */

export type LinhaPainel = {
  rotulo: string;
  /** A grey line under the label: "por dia", "unidades". */
  sub?: string;
  icone?: Icone;
  /** The tile's colour (default the brand's). */
  cor?: string;
  /** The row's value, always given: a text ("pronto", "R$ 18") or a number (a value on screen: "valores ilustrativos" unless `doCliente`). */
  valor: string | number;
  em: number;
  /** A number lands on this word (default em + 0.5). */
  pousaEm?: number;
};

export type Painel = Base & {
  tipo: "painel";
  titulo?: string;
  /** The window bar's caption: "app · cozinha", "torrador". */
  barra?: string;
  /** A chip at the bar's right, on its word: "hoje". */
  chip?: { texto: string; em: number };
  linhas: LinhaPainel[];
  /** A line under the rows on its word, after a dot in the brand's colour (or "verde", "vermelho"). */
  rodape?: { texto: string; em: number; cor?: "marca" | "verde" | "vermelho" };
  /** Width, units (default 860). */
  largura?: number;
};

const ROW = 136;
const head = (p: Painel) => 104 + (p.titulo ? 84 : 0);

export const painel = peca<Painel>({
  tamanho: p => ({ w: p.largura ?? 860, h: head(p) + p.linhas.length * ROW + (p.rodape ? 64 : 0) + 30 }),
  camada: "base",
  entrada: "sobe",
  tempos: p => [...p.linhas.map(l => l.em), ...p.linhas.filter(l => l.pousaEm !== undefined).map(l => l.pousaEm!), ...(p.chip ? [p.chip.em] : []), ...(p.rodape ? [p.rodape.em] : [])],
  // the window's bar and the title: a stamp goes under them
  protege: p => [{ x0: 0, y0: 0, x1: p.largura ?? 860, y1: head(p) }],
  sons: p => [
    ...p.linhas.map(l => ({ t: l.em, kind: "pop" as const, on: l.rotulo })),
    // (2026-12-11) a value lands: the tutorial's blips, low, mid and high in turn
    ...p.linhas.filter(l => typeof l.valor === "number").map((l, i) => ({ t: l.pousaEm ?? l.em + 0.5, kind: (["blip-2", "blip-1", "blip-3"] as const)[i % 3]!, on: `${l.rotulo} pousa` })),
    ...(p.chip ? [{ t: p.chip.em, kind: "chip" as const, on: p.chip.texto }] : []),
    ...(p.rodape ? [{ t: p.rodape.em + 0.05, kind: "blip-2" as const, on: p.rodape.texto }] : []),
  ],
  numero: p => p.linhas.some(l => typeof l.valor === "number"),
  Desenho: ({ p, f, escuro }) => {
    const w = p.largura ?? 860;
    const ink = escuro ? P.txt : P.ink;
    const ink2 = escuro ? P.txt2 : P.ink2;
    const chip = p.chip ? spr(f, F(p.chip.em), SPRINGS.pop) : 0;
    const foot = p.rodape ? spr(f, F(p.rodape.em), SPRINGS.soft) : 0;
    const top = head(p);
    return (
      <>
        <div style={{ position: "absolute", inset: 0, borderRadius: 36, background: escuro ? ou(`linear-gradient(160deg, ${P.panelHi}, ${P.panel} 60%)`, P.panel) : P.card, border: `1.5px solid ${escuro ? P.line : "rgba(60,40,20,.08)"}`, boxShadow: sombraCartao(escuro) }} />
        <div style={{ position: "absolute", left: 36, top: 26, width: w - 72, height: 50, display: "flex", alignItems: "center", gap: 12 }}>
          {["#f0a39f", "#f3cf86", "#9ed7a4"].map(cl => (
            <div key={cl} style={{ width: 18, height: 18, borderRadius: 9, background: cl }} />
          ))}
          {p.barra && <span style={{ fontFamily: fonts.mono, fontSize: 22, color: ink2, marginLeft: 14 }}>{p.barra}</span>}
          <div style={{ flex: 1 }} />
          {p.chip && <div style={{ opacity: fadeIn(chip), transform: `scale(${0.6 + 0.4 * chip})`, padding: "6px 18px", borderRadius: 999, background: alpha(P.a, escuro ? 0.2 : 0.13), color: escuro ? P.aHi : P.aLo, fontFamily: fonts.mono, fontWeight: 700, fontSize: 22 }}>{p.chip.texto}</div>}
        </div>
        <div style={{ position: "absolute", left: 0, top: 96, width: w, height: 1.5, background: escuro ? P.line : "rgba(60,40,20,.08)" }} />
        {p.titulo && <div style={{ position: "absolute", left: 48, top: 118, fontFamily: fonts.text, fontWeight: 800, fontSize: 48, color: ink, letterSpacing: -1, whiteSpace: "nowrap" }}>{p.titulo}</div>}
        {p.linhas.map((l, i) => {
          const at = F(l.em);
          const e = spr(f, at - 1, SPRINGS.soft);
          const land = F(l.pousaEm ?? l.em + 0.5);
          const num = typeof l.valor === "number";
          const rolling = num && f < land;
          const value = num ? (rolling ? String(Math.floor(rnd(Math.floor(f / 2), i) * 10 ** String(l.valor).length)) : (l.valor as number).toLocaleString("pt-BR")) : String(l.valor);
          const unknown = value === "?";
          // a "?" waits with a slow pulse; a number lands with a bump
          const pulse = unknown && f > at + 12 ? 0.05 * Math.sin(((f - at) / 30) * Math.PI * 1.4 + i) : 0;
          const b = bump(f, num ? land : at + 6, 14);
          if (f < at - 1) return null;
          return (
            <div key={i} style={{ position: "absolute", left: 48, top: top + i * ROW, width: w - 96, height: ROW - 14, display: "flex", alignItems: "center", gap: 28, opacity: fadeIn(e), transform: `translateX(${(1 - e) * 90}px)` }}>
              {l.icone && <Ladrilho tipo={l.icone} cor={corLivre(l.cor, P.a)} />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 38, color: ink, letterSpacing: -0.5, whiteSpace: "nowrap" }}>{l.rotulo}</div>
                {l.sub && <div style={{ fontFamily: fonts.mono, fontSize: 22, color: ink2, marginTop: 2 }}>{l.sub}</div>}
              </div>
              <div style={{ minWidth: 150, height: 100, padding: "0 18px", borderRadius: 20, border: unknown ? `3px dashed ${escuro ? "rgba(255,255,255,.18)" : "rgba(60,40,20,.2)"}` : `2px solid ${alpha(P.a, 0.35)}`, background: t(escuro ? "#0e0b09" : "#faf6ee"), display: "flex", alignItems: "center", justifyContent: "center", fontFamily: unknown ? fonts.display : fonts.mono, fontWeight: 800, fontSize: unknown ? 66 : 56, color: rolling ? (escuro ? "#5b524a" : "#b9ae9f") : escuro ? P.aHi : P.a, transform: `scale(${1 + 0.12 * b + pulse})` }}>{value}</div>
              {i < p.linhas.length - 1 && <div style={{ position: "absolute", left: 0, right: 0, bottom: -8, height: 1.5, background: escuro ? P.line : "rgba(60,40,20,.07)" }} />}
            </div>
          );
        })}
        {p.rodape && f >= F(p.rodape.em) - 1 && (
          <div style={{ position: "absolute", left: 48, top: top + p.linhas.length * ROW + 8, display: "flex", alignItems: "center", gap: 12, opacity: fadeIn(foot), fontFamily: fonts.mono, fontSize: 24, color: ink2 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: { marca: P.a, verde: P.green, vermelho: P.red }[nomeDaCor(p.rodape.cor, ["vermelho", "verde", "marca"], "marca")] }} />
            {p.rodape.texto}
          </div>
        )}
      </>
    );
  },
});
