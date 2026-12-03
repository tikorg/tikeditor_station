import { RISE_LENGTH } from "../../../sfx";
import { bump, F } from "../../../take";
import { alpha, fonts, P } from "../paleta";
import { rnd, sombraCartao } from "../luz";
import { ou, Solto, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A row of slot counters under a small caps title ("FORNADA DE HOJE", "SECAGEM"): every slot rolls
   its digits from the piece's word until `pousaEm`, then they land one after the other (4 frames apart)
   on their value: a number or a text. */

export type Contadores = Base & {
  tipo: "contadores";
  titulo?: string;
  /** Each slot: its label under it and its value, always given (a number: "valores ilustrativos" unless `doCliente`; or a text). */
  itens: { rotulo: string; valor: string | number }[];
  /** The word they land on (default em + 0.6). */
  pousaEm?: number;
};

const SLOT = { w: 196, h: 146, gap: 22 };
const pousaDe = (p: Contadores) => p.pousaEm ?? p.em + 0.6;

export const contadores = peca<Contadores>({
  tamanho: p => ({ w: p.itens.length * SLOT.w + (p.itens.length - 1) * SLOT.gap + 56, h: SLOT.h + 56 + 52 + (p.titulo ? 52 : 0) }),
  camada: "base",
  entrada: "sobe",
  tempos: p => (p.pousaEm !== undefined ? [p.pousaEm] : []),
  sons: p => [{ t: pousaDe(p) - RISE_LENGTH, kind: "rise" as const, gain: 0.14, on: "contadores rolam" }, ...p.itens.map((it, i) => ({ t: pousaDe(p) + (i * 4) / 30, kind: "tick" as const, on: `${it.rotulo} pousa` }))],
  numero: p => p.itens.some(it => typeof it.valor === "number"),
  Desenho: ({ p, f, escuro }) => {
    const top = p.titulo ? 52 : 0;
    return (
      <>
        {p.titulo && <Solto style={{ position: "absolute", left: 0, right: 0, top: 0, height: 40, textAlign: "center", fontFamily: fonts.mono, fontSize: 22, letterSpacing: 3, color: escuro ? P.txt2 : P.ink2 }}>{p.titulo}</Solto>}
        <div style={{ position: "absolute", left: 0, right: 0, top, bottom: 0, borderRadius: 28, background: escuro ? ou(`linear-gradient(160deg, ${P.panelHi}, ${P.panel} 60%)`, P.panel) : P.card, border: `1.5px solid ${escuro ? P.line : "rgba(60,40,20,.08)"}`, boxShadow: sombraCartao(escuro) }} />
        {p.itens.map((it, i) => {
          const land = F(pousaDe(p)) + i * 4;
          const rolling = f < land;
          const final = typeof it.valor === "number" ? it.valor.toLocaleString("pt-BR") : it.valor;
          const digits = Math.max(2, final.length);
          const shown = rolling ? Array.from({ length: digits }, (_, k) => Math.floor(rnd(Math.floor(f / 2), i * 7 + k) * 10)).join("") : final;
          const b = bump(f, land, 12);
          return (
            <div key={i} style={{ position: "absolute", left: 28 + i * (SLOT.w + SLOT.gap), top: top + 28, width: SLOT.w, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ width: SLOT.w, height: SLOT.h, borderRadius: 20, background: t(escuro ? "#0e0b09" : "#f6f1e7"), border: `2px solid ${rolling ? (escuro ? P.line : "rgba(60,40,20,.1)") : alpha(P.a, 0.6)}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.mono, fontWeight: 700, fontSize: shown.length > 3 ? 64 : 92, color: rolling ? (escuro ? "#5b524a" : "#b9ae9f") : escuro ? P.aHi : P.a, transform: `scale(${1 + 0.08 * b})`, textShadow: rolling || !escuro ? "none" : ou(`0 0 24px ${alpha(P.aNoite, 0.7)}`, "none"), boxShadow: rolling ? "none" : ou(`0 0 30px ${alpha(P.a, 0.18)}`, "none") }}>
                {shown}
              </div>
              <span style={{ fontFamily: fonts.mono, fontSize: 22, color: escuro ? P.txt2 : P.ink2, whiteSpace: "nowrap" }}>{it.rotulo}</span>
            </div>
          );
        })}
      </>
    );
  },
});
