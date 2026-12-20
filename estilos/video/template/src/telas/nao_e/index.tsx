import { useCurrentFrame } from "remotion";
import { c, FPS, fonts } from "../../theme";
import { Pedaco, useTomDoCartao, type TelaBase } from "../base";
import { Caixa, Moldura, useCasca, useCoresDaCasca, useMovimento, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { chega, pousa } from "../escuro";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";

/* NÃO É (2026-12-20): uma coisa, o sinal de diferente, e a outra riscada de vermelho: "botox não é preenchimento". Solto
   sobre a gravação, ou num cartão na pele da conta. Duas palavras compridas descem para duas linhas. */

export type NaoEProps = TelaBase & {
  /** "solto" (padrão: as palavras sobre a gravação) ou "cartao" */
  forma?: "solto" | "cartao";
  casca?: CascaPedida;
  /** o que é, e com o que se confunde */
  a: string;
  b: string;
  /** o ícone ao lado do segundo (opcional) */
  icone?: IconeDaBiblioteca;
  /** quando o sinal de diferente e o segundo entram, e quando o risco passa por ele */
  naoEm?: number;
  riscaEm?: number;
  entrada?: Entrada;
  saida?: Saida;
};

const VERMELHO = "#ef4444";

export const NaoE: React.FC<NaoEProps> = ({ em, ate, lado, forma = "solto", casca, a, b, icone, naoEm, riscaEm, entrada, saida }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const claro = useTomDoCartao(undefined, em) === "claro";
  const solto = forma !== "cartao";
  const [um, dois] = [String(a ?? ""), String(b ?? "")];
  const nao = naoEm ?? em + 0.5;
  const risca = Math.max(nao + 0.15, riscaEm ?? nao + 0.45);
  const ic = icone && Object.hasOwn(ICONES, icone) ? icone : undefined;
  const letras = um.length + dois.length + (ic ? 2 : 0);
  const pilha = letras > 22;
  const corpo = Math.min(84, pilha ? 800 / (0.58 * Math.max(um.length, dois.length + (ic ? 3 : 1))) : 740 / (0.58 * (letras + 2)));
  const tinta = solto ? (claro ? c.ink : "#ffffff") : k.texto;
  const sombra = solto && !claro ? `0 ${p(3)}px ${p(18)}px rgba(0,0,0,.65)` : "none";
  const [k1, k2, kb] = [pousa(t, em + 0.06, 0.45), pousa(t, nao, 0.42), pousa(t, nao + 0.12, 0.45)];
  const r = chega(t, risca, 0.32);
  const palavra: React.CSSProperties = { fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1.14, letterSpacing: "-.03em", whiteSpace: "nowrap", color: tinta, textShadow: sombra };
  const miolo = (
    <div style={{ display: "flex", flexDirection: pilha ? "column" : "row", alignItems: "center", justifyContent: "center", gap: p(pilha ? 8 : 24), padding: solto ? `${p(12)}px ${p(16)}px` : 0 }}>
      <Pedaco id="a">
        <div style={{ ...palavra, opacity: Math.min(1, k1 * 1.8), transform: `translateY(${((1 - k1) * p(26)).toFixed(1)}px)` }}>{um}</div>
      </Pedaco>
      <svg width={p(corpo * 0.86)} height={p(corpo * 0.86)} viewBox="0 0 60 60" style={{ flex: "none", overflow: "visible", transform: `scale(${(0.4 + 0.6 * k2).toFixed(3)}) rotate(${((1 - k2) * -40).toFixed(1)}deg)`, opacity: Math.min(1, k2 * 2), filter: solto && !claro ? "drop-shadow(0 3px 8px rgba(0,0,0,.5))" : undefined }}>
        <path d="M11 22H49M11 39H49M40 8L20 53" fill="none" stroke={VERMELHO} strokeWidth={7} strokeLinecap="round" />
      </svg>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: p(16), opacity: Math.min(1, kb * 1.8), transform: `translateX(${((1 - kb) * p(28)).toFixed(1)}px)` }}>
        {ic && (
          <Pedaco id="icone" style={{ flex: "none", display: "flex", opacity: 1 - 0.45 * r }} icone={n => <Icone nome={n} tamanho={p(corpo * 0.86)} cor={tinta} traco={2.1} />}>
            <Icone nome={ic} tamanho={p(corpo * 0.86)} cor={tinta} traco={2.1} />
          </Pedaco>
        )}
        <Pedaco id="b">
          <div style={{ ...palavra, opacity: 1 - 0.42 * r }}>{dois}</div>
        </Pedaco>
        <svg width="106%" height={p(corpo * 0.5)} viewBox="0 0 100 20" preserveAspectRatio="none" style={{ position: "absolute", left: "-3%", top: "50%", marginTop: -p(corpo * 0.22), overflow: "visible", pointerEvents: "none", clipPath: `inset(-60% ${((1 - r) * 104 - 4).toFixed(2)}% -60% -4%)` }}>
          {/* quem desenha o risco é o corte: um tracejado com `vectorEffect` mede em px da tela e sai picotado */}
          <path d="M0 12C28 6 66 13 100 7" fill="none" stroke={VERMELHO} strokeWidth={p(corpo * 0.12)} strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={r > 0 ? 1 : 0} />
        </svg>
      </div>
    </div>
  );
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={900} abraca>
      <div style={mov.style}>
        {solto ? (
          miolo
        ) : (
          <Caixa casca={pele} raio={p(38)} style={{ padding: `${p(34)}px ${p(42)}px` }}>
            {miolo}
          </Caixa>
        )}
      </div>
    </Moldura>
  );
};
