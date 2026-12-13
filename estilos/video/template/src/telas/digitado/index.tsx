import { useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { alpha, c, fonts, FPS } from "../../theme";
import type { TelaBase } from "../base";
import { aparece, useImagem } from "../cursor/imagem";

export type DigitadoProps = TelaBase & {
  /** o que é digitado */
  texto: string;
  /** quantos segundos a digitação leva (padrão 1,2); começa 0,3 s depois de o cartão entrar */
  digitar?: number;
  /** a caixa do campo onde se digita, em % da largura da imagem (com `segue: "imagem"`) ou do quadro; a altura, sem ela, abraça o texto */
  largura: number;
  altura?: number;
  /** a altura da letra, em % da altura da imagem (padrão 2,4) */
  corpo?: number;
  /** a cor da letra e a do fundo do campo ("#rrggbb"); sem `fundo`, só as letras sobre a imagem */
  cor?: string;
  fundo?: string;
  /** uma família da biblioteca de fontes (padrão: a fonte de texto da marca) */
  fonte?: FonteDaMarca;
  /** quem digita ("IA", "Você"): uma etiqueta pequena na cor da marca, colada no cursor de texto enquanto ele escreve */
  autor?: string;
  /** (dynamic edit E6) um trecho do texto que ganha o marca-texto: o fundo cresce atrás das letras dele enquanto elas são digitadas */
  marcado?: string;
};

/** Onde o trecho marcado está no texto (em letras): a primeira vez que aparece, com ou sem maiúsculas; null se não está. */
export const trechoMarcado = (letras: string[], marcado: unknown): [number, number] | null => {
  if (typeof marcado !== "string" || !marcado.trim()) return null;
  const alvo = Array.from(marcado.trim());
  const texto = letras.join("");
  let i = texto.indexOf(alvo.join(""));
  if (i < 0) i = texto.toLocaleLowerCase("pt-BR").indexOf(alvo.join("").toLocaleLowerCase("pt-BR"));
  if (i < 0) return null;
  // o índice em letras (um emoji ou acento combinado conta uma), não em unidades de código
  const de = Array.from(texto.slice(0, i)).length;
  return [de, de + alvo.length];
};

/** O cartão entra e a digitação começa depois disto (s): o mesmo que `projeto efeitos digitar` supõe para as teclas. */
export const ESPERA = 0.3;

const hex = (cor: unknown): cor is string => typeof cor === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cor);

/** Um texto que se digita num campo de uma tela gravada, com o cursor de texto: cada letra no instante da tecla dela. */
export const Digitado: React.FC<DigitadoProps> = ({ em, ate, texto, digitar = 1.2, largura, altura, corpo = 2.4, cor, fundo, fonte, autor, marcado }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const imagem = useImagem();
  const t = frame / FPS;
  const k = aparece(t, em, ate);
  if (t < em || t > ate + 0.15) return null;
  const letras = Array.from(typeof texto === "string" ? texto : "");
  const marca = trechoMarcado(letras, marcado);
  const dura = digitar > 0 ? digitar : 1.2;
  const comeca = em + ESPERA;
  // a letra i aparece em comeca + i / (n − 1) × dura: é onde a ferramenta põe a tecla dela
  const n = letras.filter((_, i) => t >= comeca + (i / Math.max(1, letras.length - 1)) * dura).length;
  const digitando = t >= comeca && n < letras.length;
  const acabou = comeca + dura;
  // o cursor de texto: aceso do começo ao fim da digitação, pisca por 1 s e some
  const cursor = t < comeca ? (Math.floor((t - em) * 4) % 2 === 0 ? 1 : 0) : digitando ? 1 : t < acabou + 1 && Math.floor((t - acabou) * 4) % 2 === 0 ? 1 : 0;
  const tamanho = (bloco?.tamanho ?? 100) / 100;
  const w = (Math.max(1, largura) / 100) * imagem.largura;
  const h = altura === undefined ? undefined : (Math.max(0.5, altura) / 100) * imagem.altura;
  const letra = (Math.max(0.5, corpo) / 100) * imagem.altura;
  const tinta = hex(cor) ? cor : c.ink;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 50;
  return (
    <div {...marcaDaCaixa(bloco?.id, tamanho, { x, y })} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: w, height: h, boxSizing: "border-box", padding: hex(fundo) ? `${letra * 0.45}px ${letra * 0.6}px` : 0, borderRadius: letra * 0.3, transform: `translate(-50%, -50%) scale(${tamanho})`, opacity: k, fontFamily: fonteDaMarca(fonte) ?? fonts.text, fontWeight: 500, fontSize: letra, lineHeight: 1.3, color: tinta, textAlign: "left", whiteSpace: "pre-wrap", overflowWrap: "break-word" }}>
      {/* (H2) o fundo cobre o que estava escrito no campo, NÃO a borda dele: fica um quarto de letra para dentro
          da caixa (a caixa é a do campo; cobrindo-a inteira sumia a borda azul de foco da tela gravada) */}
      {hex(fundo) && <span style={{ position: "absolute", inset: letra * 0.25, borderRadius: letra * 0.2, background: fundo }} />}
      <span style={{ position: "relative" }}>
      {/* o texto inteiro, para a sonda do rascunho (take/sonda.ts): ficou inteiro na tela? O que falta digitar guarda o lugar */}
      <span data-inteiro={letras.join("")}>
        {marca ? (
          <>
            {letras.slice(0, Math.min(n, marca[0])).join("")}
            {/* o marca-texto só atrás do que já foi digitado do trecho: ele cresce junto com as letras */}
            {n > marca[0] && <span data-marca-texto="" style={{ background: alpha(c.accent, 0.38), borderRadius: letra * 0.12, boxShadow: `0 0 0 ${(letra * 0.08).toFixed(2)}px ${alpha(c.accent, 0.38)}`, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{letras.slice(marca[0], Math.min(n, marca[1])).join("")}</span>}
            {n > marca[1] && letras.slice(marca[1], n).join("")}
          </>
        ) : (
          letras.slice(0, n).join("")
        )}
      </span>
      <span style={{ position: "relative", display: "inline-block", width: 0, height: "1em", verticalAlign: "baseline" }}>
        <span style={{ position: "absolute", left: 0, top: "-0.02em", width: Math.max(2, letra * 0.07), height: "1.2em", background: tinta, opacity: cursor }} />
        {/* quem digita: a etiqueta anda com o cursor, do começo da digitação até 1 s depois de ela acabar */}
        {typeof autor === "string" && autor.trim() && t >= comeca && t < acabou + 1 && (
          <span style={{ position: "absolute", left: letra * 0.22, top: "0.08em", padding: `0 ${letra * 0.3}px`, height: "1.05em", display: "inline-flex", alignItems: "center", borderRadius: letra * 0.22, background: c.accent, color: c.onAccent, fontFamily: fonts.text, fontWeight: 800, fontSize: letra * 0.62, lineHeight: 1, whiteSpace: "nowrap" }}>{autor.trim()}</span>
        )}
      </span>
      <span style={{ visibility: "hidden" }}>{letras.slice(n).join("")}</span>
      </span>
    </div>
  );
};
