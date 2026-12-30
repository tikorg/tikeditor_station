import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../fonts";
import { marcaDaCaixa, useBloco } from "../peca/contexto";
import { F } from "../take";
import { alpha, c, fonts, FPS, luminance, mix, useLayout } from "../theme";
import { Lugar, useEntrada, type TelaBase } from "./base";

/* O que as telas do estilo "Faixa" têm em comum (`leque`, `esteira`, `janela`, `convite`): o chão escuro de pontos, o
   cursor na cor da marca, a etiqueta torta, e o tempo que volta ao começo.

   Cada uma desenha numa caixa de 1080 de largura. O segundo 0 é o desenho INTEIRO, e o último é igual ao 0:
   é o que deixa a mesma tela virar o fundo de um slide (a foto do segundo 0 é a imagem parada, o vídeo repete
   sem emenda) e um cartão de qualquer vídeo (acabou a volta, fica parada e inteira até sair). */

export type CoresDoArrasto = { fundo?: string; destaque?: string; janela?: string };
export type ArrastoProps = TelaBase & {
  /** "pontos" (padrão): enche o quadro com o chão escuro de pontos; "nenhum": só o desenho, sobre o vídeo */
  chao?: "pontos" | "nenhum";
  /** a altura do meio do desenho, em % do quadro (só com o chão de pontos) */
  altura?: number;
  /** quanto dura a volta inteira, em segundos */
  dura?: number;
  /** a família dos títulos; sem ela, a da conta */
  letra?: FonteDaMarca;
  /** só quando a conta não tem a cor certa: #rrggbb de cada uma */
  cores?: CoresDoArrasto;
};

/** Torto como um papel colado à mão: tudo que é etiqueta tem o mesmo ângulo. */
export const TORTO = -1.6;
export const LARGURA = 1080;

export const lim = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
/** Quanto de `a` a `b` já passou, de 0 a 1. */
export const seg = (t: number, a: number, b: number) => lim((t - a) / (b - a));
export const solta = (p: number) => 1 - (1 - p) ** 3;
export const vai = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
/** Chega passando um pouco do ponto, e assenta. */
export const mola = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2);
/** O que some no começo da volta (0,05 a 0,3 s) e volta depois, em `de`…`ate`: some, e entra com a curva dita. */
export const some = (t: number, de: number, ate: number, curva: (p: number) => number = solta) => (t < 0.3 ? 1 - seg(t, 0.05, 0.3) : curva(seg(t, de, ate)));

/** O segundo da volta, no relógio do desenho (`natural` = a duração em que ele foi feito). Depois da volta, 0: inteiro. */
export const useVolta = (em: number, dura: number | undefined, natural: number) => {
  const frame = useCurrentFrame();
  const d = typeof dura === "number" && dura > 0 ? dura : natural;
  const t = (frame - F(em)) / FPS;
  return t <= 0 || t >= d ? 0 : (t / d) * natural;
};

/** As cores da conta neste estilo. Tudo sai da cor da marca: um chão quase preto puxado para ela, e a marca acesa. */
export const useTintas = (pedidas?: CoresDoArrasto) => {
  const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
  const crua = hex(pedidas?.destaque) ?? c.accent;
  // uma marca escura sumiria no chão escuro: ela clareia até acender
  let marca = crua;
  for (let i = 0; i < 8 && luminance(marca) < 0.3; i++) marca = mix(marca, "#ffffff", 0.14);
  const fundo = hex(pedidas?.fundo) ?? mix(crua, "#0b0910", 0.95);
  const claro = mix(marca, "#ffffff", 0.94);
  const janela = hex(pedidas?.janela) ?? mix(crua, mix(fundo, "#ffffff", 0.08), 0.8);
  return { fundo, marca, claro, tinta: mix(marca, "#0a0508", 0.93), ponto: mix(fundo, "#ffffff", 0.27), janela, barra: mix(janela, "#ffffff", 0.09), folha: "#fffdfa", letra: "#24182c", suave: "#6f6378", linha: "#eee7f2", tom: mix(marca, "#ffffff", 0.84) };
};
export type Tintas = ReturnType<typeof useTintas>;

/** As duas letras: a do título (a pedida, senão a da conta) e a do texto. */
export const useLetras = (letra?: string) => {
  const familia = fonteDaMarca(letra);
  const corpo = letra === "Bricolage Grotesque" ? fonteDaMarca("Instrument Sans") : null;
  return { titulo: familia ? `"${familia}", sans-serif` : fonts.display, texto: corpo ? `"${corpo}", sans-serif` : fonts.text };
};

/** A tela no lugar dela: enchendo o quadro com o chão de pontos, ou solta sobre o vídeo como qualquer cartão. */
export const Palco: React.FC<ArrastoProps & { alto: number; padrao: number; tintas: Tintas; children: React.ReactNode }> = ({ em, ate, lado, chao = "pontos", altura, alto, padrao, tintas, children }) => {
  const layout = useLayout();
  const bloco = useBloco();
  const { visivel, opacidade } = useEntrada(em, ate, true);
  if (chao === "nenhum") {
    const k = 0.86 * (layout.id === "youtube" ? 0.62 : 1);
    return (
      <Lugar em={em} ate={ate} lado={lado ?? "centro"} abraca solta>
        <div style={{ width: LARGURA * k, height: alto * k }}>
          <div style={{ position: "relative", width: LARGURA, height: alto, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
        </div>
      </Lugar>
    );
  }
  if (!visivel) return null;
  // a caixa enche a largura; num quadro deitado, o que couber na altura
  const k = Math.min(layout.width / LARGURA, (layout.height * 0.86) / alto);
  const meio = (lim(typeof altura === "number" ? altura : padrao, 0, 100) / 100) * layout.height;
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ opacity: opacidade, background: `radial-gradient(circle, ${tintas.ponto} 3px, transparent 3.6px) 6px 0 / 75px 75px ${tintas.fundo}` }}>
      <div style={{ position: "absolute", left: (layout.width - LARGURA * k) / 2, top: meio - (alto * k) / 2, width: LARGURA, height: alto, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
    </AbsoluteFill>
  );
};

/** O cursor: a ponta fica em (x, y). */
export const Ponteiro: React.FC<{ x: number; y: number; tintas: Tintas; tamanho?: number; aperto?: number }> = ({ x, y, tintas, tamanho = 70, aperto = 0 }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" style={{ position: "absolute", left: 0, top: 0, transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${1 - 0.12 * aperto})`, transformOrigin: "17% 10%", filter: "drop-shadow(0 6px 8px rgba(0,0,0,.4))" }}>
    <path d="M4 2.5 20 13l-7.2 1.2L9 21z" fill={tintas.tinta} stroke={tintas.marca} strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

/** A etiqueta clara e torta, com a beira de baixo mais escura. */
export const Dica: React.FC<{ tintas: Tintas; familia: string; redonda?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ tintas, familia, redonda, style, children }) => (
  <div style={{ position: "absolute", rotate: `${TORTO}deg`, background: tintas.claro, color: tintas.tinta, fontFamily: familia, fontWeight: 700, fontSize: 28, lineHeight: 1.2, borderRadius: redonda ? 99 : 20, padding: "13px 24px", whiteSpace: "nowrap", boxShadow: `0 5px 0 ${mix(tintas.claro, "#000000", 0.35)}`, ...style }}>{children}</div>
);

/** O anel que abre e some em volta do que acabou de chegar. */
export const anel = (cor: string, p: number) => (p > 0 && p < 1 ? `0 0 0 ${(p * 30).toFixed(1)}px ${alpha(cor, 0.55 * (1 - p))}` : undefined);
