import { useCurrentFrame } from "remotion";
import { bump, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { alpha, c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";

export type ComentarProps = TelaBase & {
  /** o que vem antes da palavra ("Comenta") */
  rotulo: string;
  /** a palavra que a pessoa pede nos comentários ("AGENDA"), até 12 letras */
  palavra: string;
  /** o segundo em que a palavra é dita: ela se digita a partir daí; sem ele, 0,4 s depois de o cartão entrar */
  digitarEm?: number;
  /** a linha embaixo ("que eu te mando o link") e quando entra (opcional) */
  nota?: string;
  notaEm?: number;
};

/** Segundos por letra: "AGENDA" leva 0,5 s. */
const POR_LETRA = 0.085;

/** "Comenta ____": a palavra se digita quando é dita e, inteira, uma seta desce apontando os comentários. */
export const Comentar: React.FC<ComentarProps> = ({ em, ate, lado, rotulo, palavra, digitarEm, nota, notaEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const letras = Array.from(palavra);
  // a palavra fica inteira pelo menos 0,7 s antes de o cartão sair
  const de = F(Math.min(digitarEm ?? em + 0.4, ate - 0.7 - letras.length * POR_LETRA));
  const inteira = de + Math.max(1, Math.round(F(letras.length * POR_LETRA)));
  const n = Math.round(letras.length * ramp(frame, de, inteira));
  const pousou = bump(frame, inteira, 12);
  // o cursor: aceso enquanto digita, pisca três vezes e some
  const cursor = frame < inteira ? 1 : frame < inteira + 36 && Math.floor((frame - inteira) / 6) % 2 === 0 ? 1 : 0;
  const seta = spr(frame, inteira + 4, SPRINGS.pop);
  const aponta = bump(frame, inteira + 14, 10) + bump(frame, inteira + 26, 10);
  const comNota = nota ? spr(frame, F(notaEm ?? em), SPRINGS.soft) : 0;
  // a palavra numa linha: até 8 letras em 112; daí desce até caber
  const corpo = Math.min(112, Math.floor(880 / Math.max(1, letras.length)));
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: p(14) }}>
        <Folha style={{ maxWidth: "100%", padding: `${p(26)}px ${p(44)}px ${p(30)}px`, borderRadius: p(36), display: "flex", flexDirection: "column", alignItems: "center", gap: p(10) }}>
          <Pedaco id="rotulo" como="span" style={{ display: "flex" }}>
            <span style={{ fontWeight: 600, fontSize: p(46), lineHeight: 1.2, textAlign: "center" }}>{rotulo}</span>
          </Pedaco>
          <Pedaco id="palavra" style={{ maxWidth: "100%" }}>
          <div style={{ minWidth: p(560), maxWidth: "100%", height: p(150), borderRadius: p(30), border: `${p(4)}px solid ${c.accent}`, background: tons().accentTint, display: "flex", alignItems: "center", justifyContent: "center", padding: `0 ${p(34)}px`, transform: `scale(${1 + 0.08 * pousou})` }}>
            {/* a palavra inteira, para a sonda do rascunho (take/sonda.ts): ficou inteira na tela? */}
            <span data-inteiro={palavra} style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1, letterSpacing: "0.02em", color: c.accent, whiteSpace: "nowrap" }}>{letras.slice(0, n).join("")}</span>
            <span style={{ width: p(8), height: p(corpo * 0.9), borderRadius: p(4), background: c.accent, marginLeft: p(8), opacity: cursor, flex: "none" }} />
          </div>
          </Pedaco>
          {nota && (
            <Pedaco id="nota" como="span" em={notaEm ?? em} style={{ display: "flex" }}>
              <span style={{ fontWeight: 500, fontSize: p(38), lineHeight: 1.2, color: c.muted, textAlign: "center", opacity: frame < F(notaEm ?? em) ? 0 : fadeIn(comNota), transform: `translateY(${(1 - comNota) * p(24)}px)` }}>{nota}</span>
            </Pedaco>
          )}
        </Folha>
        <Pedaco id="@seta" em={(inteira + 4) / 30} icone={nome => <div data-fundo-da-peca="" style={{ width: p(96), height: p(96), borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", boxShadow: `0 14px 34px ${alpha(c.accent, 0.5)}`, opacity: frame < inteira + 4 ? 0 : fadeIn(seta), transform: `translateY(${aponta * p(18)}px) scale(${0.4 + 0.6 * seta})` }}><Icone nome={nome} tamanho={p(58)} cor={c.onAccent} traco={3.2} /></div>}>
        <div data-fundo-da-peca="" style={{ width: p(96), height: p(96), borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", boxShadow: `0 14px 34px ${alpha(c.accent, 0.5)}`, opacity: frame < inteira + 4 ? 0 : fadeIn(seta), transform: `translateY(${aponta * p(18)}px) scale(${0.4 + 0.6 * seta})` }}>
          <Icone nome="arrow-down" tamanho={p(58)} cor={c.onAccent} traco={3.2} />
        </div>
        </Pedaco>
      </div>
    </Coluna>
  );
};
