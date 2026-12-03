import { useContext } from "react";
import { Img } from "remotion";
import { initials } from "../../../marca";
import { MarcaCtx } from "../../../peca/contexto";
import { F, fadeIn, SPRINGS, spr } from "../../../take";
import { logoDaMarca } from "../../../theme";
import { alpha, fonts, P } from "../paleta";
import { sombraCartao } from "../luz";
import { Solto, sombra } from "../jeito";
import { peca, type Base } from "../peca";

/* chamado: the close on the stage. The account's logo (or a monogram of its name), its name, and the
   call the speech makes, each line on its word. The brand is the document's (the account's): its name
   and logo are never written in the scene. */

export type Chamado = Base & {
  tipo: "chamado";
  /** Each line on the word it is said: [{ texto: "Link na bio", em }]; botao = a button. */
  linhas: { texto: string; em: number; botao?: boolean }[];
  /** The name under the mark (default the name of the account's brand). */
  nome?: string;
};

export const chamado = peca<Chamado>({
  tamanho: p => ({ w: 820, h: 300 + p.linhas.length * 104 }),
  camada: "base",
  entrada: "pop",
  tempos: p => p.linhas.map(l => l.em),
  sons: p => [{ t: p.em + 0.1, kind: "pop", on: "marca" }, ...p.linhas.flatMap(l => [{ t: l.em, kind: "pop" as const, gain: 0.26, on: l.texto }, ...(l.botao ? [{ t: l.em + 0.47, kind: "tap" as const, on: "botão" }] : [])])],
  Desenho: ({ p, f, escuro }) => {
    const marca = useContext(MarcaCtx);
    const nome = p.nome ?? marca?.nome ?? "";
    const logo = logoDaMarca();
    return (
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <div style={{ width: 170, height: 170, borderRadius: 85, background: logo ? "#fff" : P.a, border: `5px solid ${P.a}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", boxShadow: sombraCartao(escuro) }}>
          {logo ? <Img src={logo} style={{ width: "78%", height: "78%", objectFit: "contain" }} /> : <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 64, color: P.sobreA }}>{initials(nome)}</span>}
        </div>
        <Solto sempre={false} style={{ height: 70, fontFamily: fonts.display, fontWeight: 800, fontSize: 58, color: escuro ? P.txt : P.ink, letterSpacing: -1.5, whiteSpace: "nowrap" }}>{nome}</Solto>
        {p.linhas.map((l, i) => {
          const e = spr(f, F(l.em), SPRINGS.pop);
          if (f < F(l.em) - 1) return <div key={i} style={{ height: 82 }} />;
          return l.botao ? (
            <div key={i} style={{ height: 82, padding: "0 46px", borderRadius: 41, background: P.a, color: P.sobreA, display: "flex", alignItems: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 40, opacity: fadeIn(e), transform: `scale(${0.6 + 0.4 * e})`, boxShadow: sombra(`6px 14px 30px ${alpha(P.a, 0.4)}`), whiteSpace: "nowrap" }}>{l.texto}</div>
          ) : (
            <Solto key={i} sempre={false} marca style={{ height: 82, display: "flex", alignItems: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 46, color: escuro ? P.aHi : P.a, opacity: fadeIn(e), transform: `translateY(${(1 - e) * 20}px)`, whiteSpace: "nowrap" }}>{l.texto}</Solto>
          );
        })}
      </div>
    );
  },
});
