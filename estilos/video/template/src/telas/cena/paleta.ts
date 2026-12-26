import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { alpha, c, fonts as daCasa, mix, useLayout, type FormatId } from "../../theme";
import { fontesDoJeito, jeito } from "./jeito";
import tela from "./tela.json";

/* O que as peças da cena leem: o palco de cada formato, as cores e as fontes. Nada aqui é de um vídeo:
   a cor é a da marca que está valendo (theme.ts `c`: a do documento, ou a do projeto), os neutros são os
   do palco (quentes, para qualquer cor de marca assentar neles), e os lugares vêm do formato que desenha.

   O PALCO. Toda peça é posta num quadrado de 1000 × 1000 unidades (x 0 = esquerda, y 0 = alto). Cada
   formato põe esse quadrado, na mesma proporção, na faixa livre entre o alto (onde uma legenda fica) e
   o pé (onde um selo de conta fica): uma peça dentro do quadrado nunca encosta em nenhum dos dois. A
   camada das peças também some acima e abaixo da `faixa`: o que voa para fora (uma moeda, a câmera que
   aproxima) dissolve antes de chegar lá. As caixas são dados: `palco` no tela.json. */

export { alpha, mix };

export const FPS = 30;

/** Unidades do palco: o quadrado em que toda peça é posta. */
export const PALCO = 1000;

export type Quadro = {
  id: FormatId;
  width: number;
  height: number;
  /** O quadrado do palco no quadro: o canto de cima à esquerda (px) e a escala (px por unidade). */
  palco: { left: number; top: number; escala: number };
  /** A faixa em que as peças são vistas (px do quadro): acima e abaixo dela, somem. */
  faixa: { top: number; bottom: number };
};

const PALCOS = tela.palco as Record<FormatId, Pick<Quadro, "palco" | "faixa">>;

/** O palco do formato que está desenhando. */
export const useQuadro = (): Quadro => {
  const { id, width, height } = useLayout();
  return { id, width, height, ...PALCOS[id] };
};

/** Um ponto do palco (unidades) → o quadro (px). */
export const noQuadro = (l: Quadro, x: number, y: number) => ({ x: l.palco.left + x * l.palco.escala, y: l.palco.top + y * l.palco.escala });

/* ---- as fontes: as da tela (a da marca, quando a conta tem uma) e a Space Mono dos rótulos ---- */

const mono = (file: string, weight: string) => {
  // um render espera o arquivo (loadFont segura o quadro); o player desenha assim que ele chega
  if (typeof document !== "undefined") void loadFont({ family: "Space Mono", url: staticFile(`fonts/${file}`), weight }).catch(() => undefined);
};
mono("SpaceMono-Regular.ttf", "400");
mono("SpaceMono-Bold.ttf", "700");

export const fonts = {
  get display() {
    return fontesDoJeito().display;
  },
  get text() {
    return daCasa.text;
  },
  get mono() {
    return fontesDoJeito().mono ?? "Space Mono";
  },
};

/* ---- as cores ---- */

const luminance = (color: string) => {
  const v = color.replace("#", "");
  const full = v.length === 3 ? v.split("").map(ch => ch + ch).join("") : v;
  const [r, g, b] = [0, 2, 4].map(i => {
    const s = parseInt(full.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

/**
 * A paleta. `a*` = a marca (lida a cada quadro: a marca chega com o documento); o resto são os neutros
 * do palco. Uma luz só, do alto à esquerda: `faces()` (luz.ts) dá as três faces de um sólido.
 */
export const P = {
  get a() {
    return c.accent;
  },
  /** a marca no palco escuro (brilhos, letreiros): uma cor muito escura é clareada para ainda ser lida */
  get aNoite() {
    return luminance(c.accent) < 0.12 ? mix(c.accent, "#ffffff", 0.45) : c.accent;
  },
  get aHi() {
    return mix(this.aNoite, "#ffffff", 0.38);
  },
  get aLo() {
    return mix(c.accent, "#000000", 0.38);
  },
  get aTint() {
    return mix(c.accent, "#ffffff", 0.86);
  },
  /** o texto em cima da cor da marca */
  get sobreA() {
    return c.onAccent;
  },
  /** a bolha de quem fala no vídeo: a marca bem clara (um mensageiro neutro, nunca o verde de um app) */
  get chatOut() {
    return mix(c.accent, "#ffffff", 0.8);
  },
  get night() {
    return jeito().neutros?.(false).night ?? "#0b0907";
  },
  get panel() {
    return jeito().neutros?.(false).panel ?? "#17130f";
  },
  get panelHi() {
    return jeito().neutros?.(false).panelHi ?? "#211b16";
  },
  get line() {
    return jeito().neutros?.(false).line ?? "rgba(255,255,255,.09)";
  },
  get txt() {
    return jeito().neutros?.(false).txt ?? "#f3ede4";
  },
  get txt2() {
    return jeito().neutros?.(false).txt2 ?? "#9a9086";
  },
  get paper() {
    return jeito().neutros?.(false).paper ?? "#f3efe6";
  },
  get card() {
    return jeito().neutros?.(false).card ?? "#fffdf8";
  },
  get ink() {
    return jeito().neutros?.(false).ink ?? "#1c1814";
  },
  get ink2() {
    return jeito().neutros?.(false).ink2 ?? "#7b7369";
  },
  get red() {
    return jeito().neutros?.(false).red ?? "#e5484d";
  },
  get green() {
    return jeito().neutros?.(false).green ?? "#1fa855";
  },
  get gold() {
    return jeito().neutros?.(false).gold ?? "#f5c24a";
  },
};

/** As cores que uma peça aceita pelo nome ("vermelho", "verde", "marca"), lidas na hora. */
export const COR = {
  get vermelho() {
    return P.red;
  },
  get verde() {
    return P.green;
  },
  get marca() {
    return P.a;
  },
};

/** O nome de cor que a peça usa: o que foi escrito, se ela o conhece, senão o padrão dela. Um nome que não existe
    ("branco" num chip) dava uma cor vazia à conta de cores e derrubava o render do vídeo inteiro (2026-12-26). */
export const nomeDaCor = <K extends string>(cor: unknown, nomes: readonly K[], padrao: K): K => ((nomes as readonly unknown[]).includes(cor) ? (cor as K) : padrao);
/** A cor de uma peça que aceita qualquer uma: "#rrggbb", ou um dos nomes de `COR`; outra coisa é o padrão. */
export const corLivre = (cor: unknown, padrao: string): string => (typeof cor !== "string" ? padrao : /^#[0-9a-f]{6}$/i.test(cor) ? cor : Object.hasOwn(COR, cor) ? COR[cor as keyof typeof COR] : padrao);
