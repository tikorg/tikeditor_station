import { useCurrentFrame } from "remotion";
import { c, FPS, fonts, luminance, mix, useLayout } from "../../theme";
import { fonteDaMarca } from "../../fonts";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { fonteDaPeca, Pedaco, useEntrada, usePedaco, type TelaBase } from "../base";
import { useTomDoChao } from "../pecas_do_cartao";
import { useLetra } from "../letreiro";
import { compor, ehJeitoVivo, LetrasVivas, SAIDAS_VIVAS, type JeitoVivo, type SaidaViva, type Troca } from "../letras_vivas";

/* A PALAVRA VIVA (2026-12-27): uma palavra ou uma frase curta solta sobre a gravação, que chega de um de trinta jeitos
   (telas/letras_vivas.tsx). A tela só dá o lugar, a cor que se lê no chão em que está, a letra e a saída. */

export type PalavraVivaProps = TelaBase & {
  /** 1 a 5 palavras; o que está entre *asteriscos* sai na cor forte; `|` quebra a linha */
  texto: string;
  jeito?: JeitoVivo;
  /** nos jeitos `troca` e `empilha`: as palavras que vêm depois do texto, cada uma no segundo em que é dita */
  trocas?: Troca[];
  /** como vai embora, nos últimos décimos antes do `ate`; sem ela, esmaece */
  saida?: SaidaViva;
  /** a cor forte: "#rrggbb" ou "marca" (a da conta, o padrão) */
  cor?: string;
  /** a letra do catálogo; sem ela, a da conta */
  letra?: string;
};

export const PalavraViva: React.FC<PalavraVivaProps> = ({ em, ate, texto = "", jeito, trocas, saida, cor, letra }) => {
  const layout = useLayout();
  const bloco = useBloco();
  const t = useCurrentFrame() / FPS;
  const { visivel, opacidade } = useEntrada(em, ate);
  const claro = useTomDoChao(em) === "claro";
  const familia = fonteDaMarca(letra);
  const pilha = fonteDaPeca(usePedaco("texto")?.fonte) ?? (familia ? `"${familia}", sans-serif` : fonts.display);
  useLetra(pilha);
  if (!visivel || (!texto && !trocas?.length)) return null;
  const qual: JeitoVivo = ehJeitoVivo(jeito) ? jeito : "pula";
  const { width: W, height: H, margem } = layout;
  const alto = qual === "fileiras" || qual === "roda" || qual === "empilha";
  // a área segura de cada formato; quem corre em fileiras e quem dá a volta precisa de mais altura
  const larg = Math.min(W - 2 * Math.max(margem.left, margem.right), H * 1.1);
  const alt = Math.min(H * (H > W ? (alto ? 0.36 : 0.2) : alto ? 0.62 : 0.34), qual === "roda" ? larg : Infinity);
  const x = bloco?.x ?? 50, y = bloco?.y ?? (H > W ? (alto ? 75 : 66) : 60), k = (bloco?.tamanho ?? 100) / 100;
  // a cor da conta puxada até se ler no chão em que a palavra está
  let forte = typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : c.accent;
  if (forte === c.accent) for (let i = 0; i < 14 && (claro ? luminance(forte) > 0.3 : luminance(forte) < 0.34); i++) forte = mix(forte, claro ? "#000000" : "#ffffff", 0.12);
  // a caixa que o editor mede é a do texto parado, nunca o quadro inteiro
  // o vão que a palavra tem de cada lado de onde está: o visto e a folha da máquina ficam dentro dele
  const vao = qual === "rabisca" || qual === "maquina" ? (W * 2 * Math.min(x, 100 - x)) / 100 : W;
  const p = compor(texto, pilha, 800, larg, alt);
  const w = alto || qual === "troca" ? larg : p.larg + p.corpo * 0.2, h = alto || qual === "troca" ? alt : p.alt + p.corpo * 0.5;
  const sombra = claro ? undefined : `drop-shadow(0 ${(H * 0.002).toFixed(1)}px ${(H * 0.008).toFixed(1)}px rgba(0,0,0,.45))`;
  return (
    <div {...marcaDaCaixa(bloco?.id, k, { x, y })} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: w, height: h, transform: `translate(-50%, -50%) scale(${k})`, opacity: opacidade, pointerEvents: "none" }}>
      <Pedaco id="texto">
        <svg width={w} height={h} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} style={{ display: "block", overflow: "visible", filter: sombra }}>
          <LetrasVivas jeito={qual} texto={texto} trocas={trocas?.map(v => ({ ...v, em: v.em - em }))} sai={SAIDAS_VIVAS.includes(saida as SaidaViva) && saida !== "esmaece" ? saida : undefined} fim={ate - em} u={t - em} larg={larg} alt={alt} quadro={vao / k} pilha={pilha} peso={800} tinta={claro ? c.ink : "#ffffff"} forte={forte} />
        </svg>
      </Pedaco>
    </div>
  );
};
