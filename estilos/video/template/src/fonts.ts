import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

/* Local fonts only (public/fonts): the station has no internet, so never a Google Fonts package or
   a web font (the render breaks). Sora, Inter and Manrope are the screens' own, variable, weights
   100–900. The account's font (the brand's `fonte`, one of the contract's FONTES) is loaded when a
   document asks for it (`fonteDaMarca`), from the same files a slide is drawn with: a slide's own
   faces (`TE …`, peca/slide_desenho.ts) are declared over these very files of public/fonts (Playfair
   Display, Bebas Neue and Caveat included, byte copies of container/fonts). */
const load = (family: string, file: string, weight = "100 900", style: "normal" | "italic" = "normal") => {
  // a render waits for the file (loadFont holds the frame); the player draws as soon as it lands
  if (typeof document !== "undefined") void loadFont({ family, url: staticFile(`fonts/${file}`), weight, style }).catch(() => undefined);
  return family;
};
export const SORA = load("Sora", "Sora.ttf");
export const INTER = load("Inter", "Inter.ttf");
export const MANROPE = load("Manrope", "Manrope.ttf");
/** (2026-12-11) the opening title's own face (`titulo_brilho`): Playfair Display Italic, a byte copy of
    container/fonts/biblioteca/playfairdisplay. Its own family name, so a slide's roman Playfair never picks it. */
export const PLAYFAIR_ITALICA = load("Titulo Playfair Italica", "PlayfairDisplay-Italic[wght].ttf", "400 900", "italic");

/** (2026-12-20, CONTRATO_PEDIDOS 192) The serif of the "papel" look the person picks: DM Serif Display, a byte copy of
    container/fonts/biblioteca/dmserifdisplay, loaded on its first use. */
let serifa: string | null = null;
export const serifaDoPapel = () => (serifa ??= load("Papel DM Serif", "DMSerifDisplay-Regular.ttf", "400"));

/** The file of each font an account may pick (the contract's FONTES but "marca"). */
const ARQUIVOS_DA_MARCA = {
  Sora: "Sora.ttf",
  Inter: "Inter.ttf",
  Manrope: "Manrope.ttf",
  "Playfair Display": "PlayfairDisplay[wght].ttf",
  "Bebas Neue": "BebasNeue-Regular.ttf",
  Caveat: "Caveat[wght].ttf",
  Montserrat: "Montserrat[wght].ttf",
  // (duas espessuras, dois arquivos: a normal aqui; a negrita o navegador engrossa a partir dela)
  "Space Mono": "SpaceMono-Regular.ttf",
  Anton: "Anton-Regular.ttf",
  "Archivo Black": "ArchivoBlack-Regular.ttf",
  "Bricolage Grotesque": "BricolageGrotesque[opsz,wdth,wght].ttf",
  "Instrument Sans": "InstrumentSans[wdth,wght].ttf",
  Unbounded: "Unbounded[wght].ttf",
} as const;
/** As famílias que uma tela aceita num campo `fonte` (o `tipos` do tela.json lista as mesmas). */
export type FonteDaMarca = keyof typeof ARQUIVOS_DA_MARCA;
const DA_MARCA: Record<string, string> = ARQUIVOS_DA_MARCA;
const carregadas = new Map<string, string>([["Sora", SORA], ["Inter", INTER], ["Manrope", MANROPE]]);

/** The family of the account's font, loaded on its first use; null for a name that is not on the list.
    One face covers every weight the screens ask (a font with one weight is never faked bold: the
    browser draws its own letters, in the editor's player and in the render alike). */
export const fonteDaMarca = (nome: unknown): string | null => {
  if (typeof nome !== "string" || !(nome in DA_MARCA)) return null;
  let familia = carregadas.get(nome);
  if (!familia) {
    familia = load(`Marca ${nome}`, DA_MARCA[nome]!);
    carregadas.set(nome, familia);
  }
  return familia;
};
