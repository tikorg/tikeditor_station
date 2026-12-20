import { useCurrentFrame } from "remotion";
import { bump, clamp01, ease, F, lerp, ramp, spr, SPRINGS } from "../../take";
import { c, fonts, tintaDoCartao } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";
import { Coluna, Folha, useFolha } from "../numero/folha";

/* (2026-11-27, o dono sobre o reel TRAVERSE: o "REMOVIDO" carimbado na bula do FDA saiu num slide parado; "cartão
   novo pra carimbo") Um papel com o que a fala diz que mudou de estado, e o carimbo que bate nele na palavra dita:
   REMOVIDO, APROVADO, PROIBIDO, MITO, VERDADE, ESGOTADO. A palavra, a cor e o risco são campos: serve a qualquer
   conta. */

const CORES = { vermelho: "#e5484d", verde: "#2fae66", cinza: "#6b6878" } as const;

export type CarimboProps = TelaBase & {
  /** a linha pequena em cima, o que o papel é ("Bula da testosterona · FDA") (opcional) */
  rotulo?: string;
  /** o que recebe o carimbo ("Risco de infarto") */
  texto: string;
  /** a palavra do carimbo, curta ("REMOVIDO") */
  carimbo: string;
  /** a cor do carimbo: "vermelho" (padrão), "verde", "marca" ou "cinza" */
  cor?: "vermelho" | "verde" | "marca" | "cinza";
  /** um risco passa pelo texto antes de o carimbo bater (o que deixou de valer) */
  riscar?: boolean;
  /** quando o carimbo bate (a palavra em que a pessoa diz a mudança) */
  carimboEm?: number;
};

/** Um papel com um texto e o carimbo que bate nele na palavra dita, com um risco opcional antes. */
export const Carimbo: React.FC<CarimboProps> = ({ em, ate, lado, rotulo, texto, carimbo, cor = "vermelho", riscar = false, carimboEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const ficha = useIdentidade();
  // (192) na aparência escolhida, o vermelho, o verde e o cinza que se leem no chão dela
  const escolhida = tintaDoCartao() !== null;
  const tinta = cor === "marca" ? c.accent : escolhida ? { vermelho: c.bad, verde: c.good, cinza: c.muted }[cor] ?? c.bad : CORES[cor] ?? CORES.vermelho;
  // sem o segundo dito, o carimbo bate 1 s depois de o papel entrar
  const bate = carimboEm !== undefined ? F(carimboEm) : F(em) + 30;
  // o risco passa nos 9 quadros antes da batida; o carimbo cai de grande e assenta; o papel treme um instante
  const risco = riscar ? ramp(frame, bate - 10, bate - 1, ease.out) : 0;
  const cai = spr(frame, bate, SPRINGS.snap);
  const visto = clamp01((frame - bate + 1) / 3);
  const treme = bump(frame, bate + 1, 8);
  const corpo = texto.length > 26 ? 50 : 62;
  const letra = Math.min(84, Math.floor(1100 / Math.max(4, carimbo.length)));
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <div style={{ transform: `translateY(${(p(7) * treme).toFixed(2)}px) scale(${(1 - 0.012 * treme).toFixed(4)})` }}>
        <Folha style={{ padding: `${p(40)}px ${p(48)}px ${p(36)}px`, textAlign: "center" }}>
          {rotulo && (
            <Pedaco id="rotulo">
              <div style={{ fontSize: p(28), fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: c.muted }}>{rotulo}</div>
            </Pedaco>
          )}
          <Pedaco id="texto">
            <div style={{ marginTop: rotulo ? p(18) : 0, fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(corpo), lineHeight: 1.18, color: riscar && risco > 0.5 ? c.muted : c.ink }}>
              <span
                style={{
                  backgroundImage: `linear-gradient(${tinta}, ${tinta})`,
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "0 56%",
                  backgroundSize: `${(risco * 100).toFixed(2)}% ${p(8)}px`,
                  boxDecorationBreak: "clone",
                  WebkitBoxDecorationBreak: "clone",
                  padding: `0 ${p(6)}px`,
                }}
              >
                {texto}
              </span>
            </div>
          </Pedaco>
          <div style={{ height: p(150), display: "grid", placeItems: "center", marginTop: p(14) }}>
            <Pedaco id="carimbo">
              <div
                data-fundo-da-peca=""
                style={{
                  opacity: visto * 0.94,
                  transform: `rotate(-8deg) scale(${lerp(2.1, 1, cai).toFixed(4)})`,
                  border: `${p(7)}px solid ${tinta}`,
                  ...(escolhida ? { outline: `${p(3)}px solid ${tinta}`, outlineOffset: -p(14) } : { boxShadow: `inset 0 0 0 ${p(4)}px #ffffff, inset 0 0 0 ${p(7)}px ${tinta}` }),
                  borderRadius: p(18),
                  padding: `${p(10)}px ${p(30)}px`,
                  color: tinta,
                  fontFamily: fonts.display,
                  fontWeight: 900,
                  fontSize: p(letra),
                  lineHeight: 1.05,
                  letterSpacing: ".04em",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {carimbo}
              </div>
            </Pedaco>
          </div>
        </Folha>
      </div>
    </Coluna>
  );
};
