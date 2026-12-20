import { Img, useCurrentFrame } from "remotion";
import { ease, F, ramp, spr } from "../../take";
import { FPS, fonts, useLayout } from "../../theme";
import { useArquivo, useBloco, useLinha } from "../../peca/contexto";
import { Lugar, type TelaBase } from "../base";
import { CARTOES, Cartaozinho, type CartaoDoAdesivo } from "./cartaozinho";
import { Adesivo as Desenho, ADESIVOS_NOMES, flutua, salto, type NomeDoAdesivo } from "../videos/adesivos";

/* ADESIVO (dynamic edit, 2026-12-07; medido num vídeo de referência): uma figurinha com
   volume, sem texto, solta por cima do vídeo, ou a etiqueta de preço amarela e inclinada. Entra de um jeito
   (`entrada`): "voa" vem de fora do quadro pelo lado mais perto, girando, e assenta numa mola (0,23 s); "estoura"
   nasce pequena e passa um pouco do tamanho (o salto medido). Depois flutua e nunca para. Vários adesivos = vários
   cartões, cada um no seu x e y. */

export type AdesivoProps = TelaBase & {
  /** o desenho: "brilho", "estrela", "coracao", "camera", "dinheiro", "foguete", "raio" ou "trofeu" */
  desenho?: NomeDoAdesivo;
  /** uma imagem do cliente (um PNG sem fundo) no lugar do desenho */
  imagem?: string;
  /** a etiqueta de preço no lugar do adesivo: o texto dela ("R$ 250") */
  etiqueta?: string;
  /** um cartãozinho escuro e inclinado com um desenho que se faz sozinho, no lugar do adesivo */
  cartao?: CartaoDoAdesivo;
  entrada?: "voa" | "estoura";
};

/** O lado do adesivo em px, por formato (SPEC: 20% da largura no YouTube, 30% no Reels, 26% no Feed). */
const ladoDo = (id: string, w: number) => w * (id === "youtube" ? 0.2 : id === "reels" ? 0.3 : 0.26);

export const Adesivo: React.FC<AdesivoProps> = ({ em, ate, lado = "esquerda", desenho, imagem, etiqueta, cartao, entrada }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  const arquivo = useArquivo();
  const at = F(em);
  const t = frame / FPS;
  const texto = typeof etiqueta === "string" ? etiqueta.trim() : "";
  const mini = cartao && (CARTOES as readonly string[]).includes(cartao) ? cartao : null;
  const jeito = entrada ?? (texto || mini ? "estoura" : "voa");
  const side = ladoDo(layout.id, layout.width);
  // de que lado vem voando: o do canto em que ele fica
  const daEsquerda = bloco?.x !== undefined ? bloco.x < 50 : lado !== "direita";
  const fora = (daEsquerda ? -1 : 1) * layout.width * 0.55;

  // voa: a mola leva de fora até o lugar, passa um pouco e volta (pousa em ~7 quadros); estoura: o salto medido
  const mola = spr(frame, at, { mass: 0.5, damping: 11, stiffness: 210 });
  const voo = jeito === "voa" ? { x: (1 - mola) * fora, giro: (1 - mola) * (daEsquerda ? -220 : 220), escala: 0.7 + 0.3 * Math.min(1, mola) } : { x: 0, giro: 0, escala: salto(frame - at) };
  const pousou = jeito === "voa" ? em + 0.25 : em + 0.1;
  const f = flutua(Math.max(0, t - pousou), daEsquerda ? 0 : 1.3);
  const calma = ramp(frame, F(pousou), F(pousou) + 8, ease.out);

  const midia = imagem ? linha?.midias[imagem] : undefined;
  const src = imagem && midia?.tipo === "imagem" ? arquivo(imagem) : null;
  const inclina = texto ? -8 : 0;
  const corpo = texto ? (
    <Etiqueta texto={texto} altura={layout.id === "youtube" ? layout.height * 0.075 : layout.height * 0.042} />
  ) : mini ? (
    <Cartaozinho nome={mini} largura={side * 0.76} t={t - em} esquerda={daEsquerda} />
  ) : src ? (
    <Img src={src} style={{ width: side, height: side, objectFit: "contain", display: "block", filter: "drop-shadow(0 18px 24px rgba(0,0,0,.45))" }} />
  ) : (
    <Desenho nome={desenho && (ADESIVOS_NOMES as readonly string[]).includes(desenho) ? desenho : "brilho"} tamanho={side} />
  );

  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div
        data-adesivo={texto ? "etiqueta" : mini ? "cartao" : jeito}
        style={{
          display: "inline-block",
          transform: `translate(${voo.x.toFixed(1)}px, ${(f.y * side * calma).toFixed(1)}px) rotate(${(voo.giro + inclina + f.giro * calma).toFixed(2)}deg) scale(${voo.escala.toFixed(4)})`,
          transformOrigin: "50% 60%",
        }}
      >
        {corpo}
      </div>
    </Lugar>
  );
};

/** A etiqueta de preço: amarela, com o furo do cordão, o texto escuro em negrito. */
const Etiqueta: React.FC<{ texto: string; altura: number }> = ({ texto, altura }) => {
  const h = altura;
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", gap: h * 0.22, height: h, padding: `0 ${h * 0.42}px 0 ${h * 0.3}px`, borderRadius: h * 0.16, background: "linear-gradient(180deg, #ffe46b 0%, #ffcf1f 55%, #f2b400 100%)", boxShadow: `inset 0 ${h * 0.04}px 0 rgba(255,255,255,.7), inset 0 -${h * 0.05}px 0 rgba(160,110,0,.45), 0 ${h * 0.18}px ${h * 0.32}px rgba(0,0,0,.4)`, whiteSpace: "nowrap" }}>
      <div style={{ width: h * 0.2, height: h * 0.2, borderRadius: "50%", background: "#5a4300", boxShadow: "inset 0 1px 2px rgba(0,0,0,.6)", flex: "none" }} />
      <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: h * 0.56, lineHeight: 1, color: "#2a1f00", letterSpacing: "-0.01em" }}>{texto}</div>
    </div>
  );
};
