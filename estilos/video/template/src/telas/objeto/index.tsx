import { useCurrentFrame } from "remotion";
import { F, fadeIn, SPRINGS, spr } from "../../take";
import { c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Cheia, ColunaCheia } from "../lamina/cheia";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";
import { LADO, OBJETOS, type TipoDeObjeto } from "./objetos";

/* (2026-11-21) An object of the world that carries what the speech says: a calendar with the year, a clock
   with the hour, a tag with the price, a scale with the weight, a thermometer with the temperature. The
   object enters on the word that names the subject and its own move ends on the word that says the datum
   (`dadoEm`). The drawings are in objetos.tsx.

   Two looks (`visual`): "solto" (the object alone over the picture, what it is on a pill under it) and
   "folha" (on the white sheet of the data screens, over a disc in the brand's light tone). Two forms
   (`forma`): "sobre" (a card over the picture; default) and "cheia" (the whole frame, on the brand's floor). */

export type ObjetoProps = TelaBase & {
  /** which object: the one the speech's datum lives on */
  tipo: TipoDeObjeto;
  /** the datum as it goes on the object, short ("1997", "14", "7h30", "R$ 89", "72 kg", "38,5°") */
  texto: string;
  /** when the datum is said: the object's move ends there; without it, 0.8 s after the card enters */
  dadoEm?: number;
  /** a short word on the object's head: the calendar's month ("MARÇO"), the tag's "POR" */
  topo?: string;
  /** what the datum is, in a short line under the object */
  rotulo?: string;
  /** thermometer and scale: how far the column or the needle goes, 0 to 100 (default 70) */
  nivel?: number;
  /** clock: where the hands stop, "HH:MM" (default 10:10) */
  ponteiros?: string;
  visual?: "solto" | "folha";
  forma?: "sobre" | "cheia";
};

/** The object itself, `lado` px of the drawing wide, popping in on a spring. */
const Coisa: React.FC<ObjetoProps & { tamanho: number; sombra?: boolean }> = ({ em, tipo, texto, dadoEm, topo, nivel, ponteiros, tamanho, sombra }) => {
  const frame = useCurrentFrame();
  const Desenho = OBJETOS[tipo] ?? OBJETOS.calendario;
  const entra = F(em);
  const pousa = F(dadoEm ?? em + 0.8);
  const e = spr(frame, entra, SPRINGS.pop);
  return (
      <div style={{ width: tamanho, height: tamanho, transform: `scale(${0.7 + 0.3 * e})`, filter: sombra ? "drop-shadow(0 26px 46px rgba(0,0,0,.45)) drop-shadow(0 4px 10px rgba(0,0,0,.25))" : "drop-shadow(0 16px 30px rgba(8,10,20,.2))" }}>
        <div style={{ position: "relative", width: LADO, height: LADO, zoom: tamanho / LADO }}>
          <Desenho f={frame} entra={entra} pousa={pousa} texto={texto} topo={topo} nivel={nivel} ponteiros={ponteiros} />
        </div>
      </div>
  );
};

/** An object that carries the datum of the speech: it enters on the subject and its move ends on the datum. */
export const Objeto: React.FC<ObjetoProps> = props => {
  const { em, ate, lado, dadoEm, rotulo, visual = "solto", forma = "sobre" } = props;
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const t = tons();
  const pousa = F(dadoEm ?? em + 0.8);
  const chip = spr(frame, pousa + 4, SPRINGS.soft);

  if (forma === "cheia")
    return (
      <Cheia em={em} ate={ate}>
        <ColunaCheia largura={900} alto={rotulo ? 1040 : 820}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
            <div style={{ width: 820, height: 820, borderRadius: 999, background: `radial-gradient(circle, ${mix(c.accent, '#ffffff', 0.78)} 0%, ${t.accentTint} 52%, rgba(255,255,255,0) 71%)`, display: "grid", placeItems: "center" }}>
              <Coisa {...props} tamanho={640} />
            </div>
            {rotulo && (
              <Pedaco id="rotulo" em={(pousa + 4) / 30}>
                <div style={{ marginTop: 24, fontFamily: fonts.display, fontWeight: 800, fontSize: 64, lineHeight: 1.16, letterSpacing: "-0.02em", color: c.ink, opacity: frame < pousa + 4 ? 0 : fadeIn(chip), transform: `translateY(${(1 - chip) * 20}px)` }}>{rotulo}</div>
              </Pedaco>
            )}
          </div>
        </ColunaCheia>
      </Cheia>
    );

  if (visual === "folha")
    return (
      <Coluna em={em} ate={ate} lado={lado} largura={640}>
        <Folha style={{ padding: `${p(40)}px ${p(44)}px ${p(38)}px`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ width: p(440), height: p(440), borderRadius: 999, background: t.accentTint, display: "grid", placeItems: "center" }}>
            <Coisa {...props} tamanho={p(340)} />
          </div>
          {rotulo && (
            <Pedaco id="rotulo">
              <div style={{ marginTop: p(22), fontWeight: 600, fontSize: p(44), lineHeight: 1.2 }}>{rotulo}</div>
            </Pedaco>
          )}
        </Folha>
      </Coluna>
    );

  return (
    <Coluna em={em} ate={ate} lado={lado} largura={640}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: p(20) }}>
        <Coisa {...props} tamanho={p(520)} sombra />
        {rotulo && (
          <Pedaco id="rotulo" em={(pousa + 4) / 30}>
            <div style={{ padding: `${p(14)}px ${p(28)}px`, borderRadius: 999, background: c.light, border: "2px solid #e3e3ea", boxShadow: "0 12px 30px rgba(8,10,20,.22)", fontFamily: fonts.text, fontWeight: 600, fontSize: p(36), color: c.ink, textAlign: "center", opacity: frame < pousa + 4 ? 0 : fadeIn(chip), transform: `translateY(${(1 - chip) * -p(24)}px)` }}>{rotulo}</div>
          </Pedaco>
        )}
      </div>
    </Coluna>
  );
};
