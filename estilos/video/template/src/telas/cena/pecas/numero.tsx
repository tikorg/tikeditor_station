import { RISE_LENGTH } from "../../../sfx";
import { bump, F, fadeIn, SPRINGS, spr, squash } from "../../../take";
import { alpha, fonts, mix, nomeDaCor, P } from "../paleta";
import { rnd } from "../luz";
import { letreiro, ou, Solto } from "../jeito";
import { peca, useContorno, type Base } from "../peca";

/* A big number: a label in small caps over it ("PASSO", "GRAUS"), the digits rolling like a slot machine
   until the word it lands on, then a squash and a glow. A string ("01", "7×", "R$ 0") lands the
   same way; only a number (valor: 83) counts as a value on screen ("valores ilustrativos" unless
   `doCliente`). */

export type Numero = Base & {
  tipo: "numero";
  /** 83 (a value) or "01" (a label, a step). */
  valor: number | string;
  /** Small caps over it: "PASSO", "KM", "LITROS/DIA". */
  rotulo?: string;
  prefixo?: string;
  sufixo?: string;
  /** Decimal places of a number (default 0). */
  casas?: number;
  /** The word it lands on (default: em + 0.6 when it rolls, em + 0.2 when not). Before it, the digits roll. */
  pousaEm?: number;
  /** Roll the digits before landing (default true for a number, false for a string). */
  rola?: boolean;
  /** Height of the digits, units (default 300). */
  tamanho?: number;
  /** The digits' colour: "marca" (default), "tinta", "vermelho", "verde". */
  cor?: "marca" | "tinta" | "vermelho" | "verde";
};

const texto = (p: Numero) => {
  const v = typeof p.valor === "number" ? p.valor.toLocaleString("pt-BR", { minimumFractionDigits: p.casas ?? 0, maximumFractionDigits: p.casas ?? 0 }) : p.valor;
  return `${p.prefixo ?? ""}${v}${p.sufixo ?? ""}`;
};
const rolls = (p: Numero) => p.rola ?? typeof p.valor === "number";
const pousaDe = (p: Numero) => p.pousaEm ?? p.em + (rolls(p) ? 0.6 : 0.2);

export const numero = peca<Numero>({
  tamanho: p => {
    const t = p.tamanho ?? 300;
    return { w: Math.max(260, texto(p).length * t * 0.64 + 60), h: t * 1.08 + (p.rotulo ? 64 : 0) };
  },
  camada: "base",
  entrada: "propria",
  tempos: p => (p.pousaEm !== undefined ? [p.pousaEm] : []),
  sons: p => [...(rolls(p) ? [{ t: pousaDe(p) - RISE_LENGTH, kind: "rise" as const, gain: 0.16 }] : []), { t: pousaDe(p), kind: "knock" as const, on: texto(p) }],
  numero: p => typeof p.valor === "number",
  letras: true,
  Desenho: ({ p, f, escuro }) => {
    const aro = useContorno();
    const t = p.tamanho ?? 300;
    const at = F(p.em);
    const land = F(pousaDe(p));
    const e = spr(f, at, SPRINGS.soft);
    const sq = squash(f, land, 0.08, 18);
    const glow = bump(f, land, 16);
    const rolling = rolls(p) && f < land;
    const final = texto(p);
    // while rolling, every digit is a random one that changes every 2 frames
    const shown = rolling ? final.replace(/\d/g, (_, k: number) => String(Math.floor(rnd(Math.floor(f / 2), k + 3) * 10))) : final;
    const cor = nomeDaCor(p.cor, ["marca", "tinta", "vermelho", "verde"], "marca");
    const base = { marca: escuro ? P.aNoite : P.a, tinta: escuro ? P.txt : P.ink, vermelho: P.red, verde: P.green }[cor];
    const hi = cor === "marca" ? P.aHi : mix(base, "#ffffff", 0.3);
    const lo = cor === "marca" ? P.aLo : mix(base, "#000000", 0.3);
    return (
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: fadeIn(e) }}>
        {p.rotulo && <Solto aro={aro} style={{ fontFamily: fonts.mono, fontWeight: 700, fontSize: 30, letterSpacing: ou(14, 8), color: escuro ? P.txt2 : P.ink2, height: 64, lineHeight: "64px", paddingLeft: ou(14, 0), marginBottom: ou(0, 14) }}>{p.rotulo}</Solto>}
        <div style={{ transform: `scale(${(0.55 + 0.45 * e) * sq.sx}, ${(0.55 + 0.45 * e) * sq.sy})`, transformOrigin: "50% 100%", filter: ou<string | undefined>(`drop-shadow(0 0 ${40 + 30 * glow}px ${alpha(cor === "tinta" ? "#ffffff" : base, escuro ? 0.42 + 0.3 * glow : 0.18 + 0.2 * glow)})`, undefined) }}>
          <span style={{ display: "block", fontFamily: fonts.display, fontWeight: 800, fontSize: t, letterSpacing: -t * 0.045, lineHeight: 1.05, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", background: rolling ? "none" : ou(`linear-gradient(180deg, ${hi}, ${base} 55%, ${lo})`, "none"), WebkitBackgroundClip: rolling ? undefined : ou<string | undefined>("text", undefined), color: rolling ? (escuro ? "#5b524a" : "#c9bfb1") : ou("transparent", base), ...(rolling ? {} : letreiro(base)) }}>{shown}</span>
        </div>
      </div>
    );
  },
});
