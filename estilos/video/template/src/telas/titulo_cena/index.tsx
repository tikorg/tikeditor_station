import { useCurrentFrame } from "remotion";
import { alpha, c, FPS, fonts, luminance, mix } from "../../theme";
import { Pedaco, useTomDoCartao, type TelaBase } from "../base";
import { Moldura, useMovimento, type Entrada, type Saida } from "../cascas";
import { letraDaCena, type LetraDaCena } from "../cenario";
import { chega, pousa } from "../escuro";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { emLinhas } from "../linhas";
import { useFolha } from "../numero/folha";

/* TÍTULO DA CENA (2026-12-20): o nome que abre uma parte do vídeo, solto sobre a gravação: uma linha pequena em cima
   ("Se eu fosse") e o nome grande embaixo, que bate na palavra dele. Três jeitos de desenhar o nome, que o cliente
   escolhe: `metal` (letra de aço com a beira na cor da conta), `brilho` (na cor da conta, com a luz dela em volta) e
   `emblema` (um ícone, a linha espaçada e o nome letra por letra, como a placa de um lugar). A tinta da linha pequena
   sai do chão: escura sobre uma tela clara, clara sobre a gravação. */

export type TituloCenaProps = TelaBase & {
  /** a linha pequena de cima (opcional) */
  antes?: string;
  /** o nome grande, curto: até 12 letras fica numa linha; mais que isso, em duas */
  nome: string;
  /** o segundo em que o nome bate (a palavra dita) */
  nomeEm?: number;
  visual?: "brilho" | "metal" | "emblema";
  /** o ícone do `emblema` */
  icone?: IconeDaBiblioteca;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

export const TituloCena: React.FC<TituloCenaProps> = ({ em, ate, lado, antes, nome, nomeEm, visual = "brilho", icone, cor, letra, entrada, saida }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const mov = useMovimento(em, ate, entrada, saida);
  const claro = useTomDoCartao(undefined, em) === "claro";
  const base = typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : cor === "marca2" ? c.second : c.accent;
  // o nome se lê no chão em que está: a cor da conta puxada para o claro sobre a gravação, para o escuro numa tela clara
  let viva = base;
  for (let i = 0; i < 14 && (claro ? luminance(viva) > 0.3 : luminance(viva) < 0.34); i++) viva = mix(viva, claro ? "#000000" : "#ffffff", 0.12);
  const tinta = claro ? c.ink : "#ffffff";
  const sombra = claro ? "none" : `0 ${p(3)}px ${p(20)}px rgba(0,0,0,.6)`;
  const bate = nomeEm ?? em + (antes ? 0.45 : 0.15);
  const linhas = emLinhas(String(nome ?? ""));
  const maior = Math.max(1, ...linhas.map(l => l.length));
  const emblema = visual === "emblema";
  const corpo = Math.min(emblema ? 128 : linhas.length > 1 ? 132 : 196, (emblema ? 820 : 880) / (0.6 * maior));
  const k1 = chega(t, em + 0.05, 0.5);
  const ic = icone && Object.hasOwn(ICONES, icone) ? icone : "estrela";
  const luz = 0.75 + 0.25 * Math.sin(t * 2.4);
  const doNome: React.CSSProperties =
    visual === "metal"
      ? {
          backgroundImage: claro ? "linear-gradient(180deg, #5b6170 0%, #23262f 46%, #4a505e 54%, #15171d 100%)" : "linear-gradient(180deg, #ffffff 0%, #c9ccd4 44%, #8d929e 55%, #f1f2f6 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          filter: `drop-shadow(0 ${p(3)}px 0 ${base}) drop-shadow(0 ${p(3)}px 0 ${mix(base, "#000000", 0.35)}) drop-shadow(0 ${p(12)}px ${p(16)}px rgba(0,0,0,.45))`,
        }
      : emblema
        ? { color: claro ? c.ink : "#f8f5ef", textShadow: sombra }
        : { color: viva, textShadow: claro ? `0 0 ${p(40)}px ${alpha(viva, 0.35)}` : `0 0 ${p(46)}px ${alpha(viva, 0.55 * luz)}, 0 ${p(4)}px ${p(20)}px rgba(0,0,0,.5)` };
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={900} abraca>
      <div style={{ ...mov.style, textAlign: "center", padding: `${p(6)}px ${p(8)}px`, whiteSpace: "nowrap" }}>
        {emblema && (
          <Pedaco id="@icone" style={{ width: "max-content", margin: `0 auto ${p(14)}px` }} icone={n => <Icone nome={n} tamanho={p(76)} cor={viva} traco={1.6} />}>
            <div style={{ opacity: k1, transform: `translateY(${((1 - k1) * p(18)).toFixed(1)}px)` }}>
              <Icone nome={ic} tamanho={p(76)} cor={viva} traco={1.6} />
            </div>
          </Pedaco>
        )}
        {antes && (
          <Pedaco id="antes">
            <div style={{ fontFamily: emblema ? fonts.text : fonts.display, fontWeight: emblema ? 700 : 600, fontSize: p(emblema ? 30 : 50), letterSpacing: emblema ? ".24em" : "-.01em", marginRight: emblema ? "-.24em" : 0, textTransform: emblema ? "uppercase" : "none", lineHeight: 1.2, color: emblema ? viva : tinta, opacity: k1 * 0.94, transform: `translateY(${((1 - k1) * p(22)).toFixed(1)}px)`, textShadow: sombra }}>{antes}</div>
          </Pedaco>
        )}
        <Pedaco id="nome">
          <div style={{ marginTop: p(emblema ? 8 : linhas.length > 1 ? 12 : 4) }}>
            {linhas.map((linha, i) => {
              if (emblema)
                // letra por letra: a nova chega de baixo, fora de foco
                return (
                  <div key={i} style={{ fontFamily: letraDaCena(letra ?? "serifa"), fontWeight: 700, fontSize: p(corpo), lineHeight: 1.1, letterSpacing: "-.01em", ...doNome }}>
                    {[...linha].map((l, n) => {
                      const q = chega(t, bate + (n + i * 8) * 0.045, 0.28);
                      return (
                        <span key={n} style={{ display: "inline-block", whiteSpace: "pre", opacity: q, transform: `translateY(${((1 - q) * 0.28).toFixed(3)}em)`, filter: q < 1 ? `blur(${((1 - q) * 8).toFixed(1)}px)` : undefined }}>
                          {l}
                        </span>
                      );
                    })}
                  </div>
                );
              const q = pousa(t, bate + i * 0.16, 0.48);
              return (
                <div key={i} style={{ fontFamily: letraDaCena(letra), fontWeight: 800, fontSize: p(corpo), lineHeight: 1.06, letterSpacing: "-.035em", paddingBottom: ".06em", opacity: Math.min(1, q * 2), transform: `translateY(${((1 - q) * p(50)).toFixed(1)}px) scale(${(0.86 + 0.14 * q).toFixed(4)})`, ...doNome }}>
                  {linha}
                </div>
              );
            })}
          </div>
        </Pedaco>
      </div>
    </Moldura>
  );
};
