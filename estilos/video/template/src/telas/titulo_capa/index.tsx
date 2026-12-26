import { cabeNaLinha, letraNaPagina } from "../../take/letra";
import { ease, F, ramp } from "../../take/math";
import { c, fonts, useLayout } from "../../theme";
import { PLAYFAIR_ITALICA } from "../../fonts";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { fonteDaPeca, Pedaco, useEntrada, usePedaco, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTexto, pesoDoTitulo } from "../peso_da_ficha";

/* O TÍTULO DE CAPA (2026-12-25): a abertura de um vlog ou de um Reels cortado na batida. Uma palavra na letra da marca,
   pesada, e outra na itálica com serifa, lado a lado quando cabem grandes, uma sob a outra quando não. Já está inteiro no
   primeiro quadro (que é a capa de quem posta) e cresce de uma vez no corte pedido (`cresceEm`). Feito para ficar ATRÁS da
   pessoa desde o começo: um bloco `pessoas` com `nivel: "frente"` por cima (`projeto pessoa por --frente`). Sobre uma
   paisagem ele se lê sozinho. */

export type TituloCapaProps = TelaBase & {
  /** a parte na letra da marca, 1 ou 2 palavras */
  texto: string;
  /** a parte na itálica, 1 ou 2 palavras */
  italico?: string;
  /** a linha pequena embaixo: a série, o lugar, o dia */
  apoio?: string;
  /** a cor da parte em itálico: "#rrggbb" ou "marca"; sem ela, branca */
  cor?: string;
  /** o segundo do corte em que ele passa de pequeno a grande; sem ele, nasce grande */
  cresceEm?: number;
};

let pena: CanvasRenderingContext2D | null | undefined;
/** Quantos "em" o texto ocupa; sem a letra na página, a conta larga (nunca passa da borda). */
const larguraDe = (texto: string, estilo: string, pilha: string) => {
  pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  const fonte = `${estilo} 100px ${pilha}`;
  if (pena && letraNaPagina(pilha) && document.fonts.check(fonte)) {
    pena.font = fonte;
    return pena.measureText(texto).width / 100;
  }
  return texto.length * 0.62;
};
const corDita = (cor: string | undefined) => (cor === "marca" ? c.accent : typeof cor === "string" && /^#[0-9a-f]{3,8}$/i.test(cor) ? cor : "#ffffff");

/** O tamanho dele antes de crescer. */
const PEQUENO = 0.6;
/** Quanto a itálica é maior que a pesada, para as duas terem a mesma presença. */
const ITALICA = 1.1;
const VAO = 0.2;

export const TituloCapa: React.FC<TituloCapaProps> = ({ em, ate, texto, italico, apoio, cor, cresceEm }) => {
  const layout = useLayout();
  const bloco = useBloco();
  const ficha = useIdentidade();
  const { frame, visivel, opacidade } = useEntrada(em, ate, true);
  const pesada = fonteDaPeca(usePedaco("texto")?.fonte) ?? `"${fonts.display}"`;
  const fina = fonteDaPeca(usePedaco("italico")?.fonte) ?? `"${PLAYFAIR_ITALICA}"`;
  if (!visivel || !(texto || italico)) return null;
  const u = Math.min(layout.width, layout.height) / 1080;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 30;
  const peso = pesoDoTitulo(ficha, 800);
  const cabe = 0.88 * layout.width;
  const teto = (layout.width > layout.height ? 330 : 300) * u;
  const a = texto ? larguraDe(texto, String(peso), pesada) : 0;
  const b = italico ? larguraDe(italico, "italic 500", fina) * ITALICA : 0;
  const emLinha = Math.min(teto, cabe / Math.max(0.1, a + b + (a && b ? VAO : 0)));
  // (empilhado, a altura também manda: as duas linhas e a de apoio cabem do meio dele até a borda mais perto)
  const alto = (2 * Math.min(y, 100 - y) * 0.94 * layout.height) / 100 / ((bloco?.tamanho ?? 100) / 100);
  const emPilha = Math.min(teto, cabe / Math.max(0.1, a, b), (alto - (apoio ? 76 * u : 0)) / (0.98 + 1.02 * ITALICA));
  // lado a lado enquanto não encolhe demais; senão, uma sob a outra
  const pilha = !!texto && !!italico && emLinha < 0.72 * emPilha;
  const corpo = Math.floor(pilha ? emPilha : emLinha);
  const cresce = typeof cresceEm === "number" && Number.isFinite(cresceEm) && cresceEm > em && cresceEm < ate;
  const pequeno = cresce && frame < F(cresceEm);
  // pousa: chega um pouco maior e assenta, no corte em que cresce (no começo ele já está pousado: é a capa)
  const pousa = cresce && !pequeno ? 1.07 - 0.07 * ramp(frame, F(cresceEm), F(cresceEm) + 7, ease.out) : 1;
  const k = (bloco?.tamanho ?? 100) / 100;
  const sombra = `0 ${4 * u}px ${34 * u}px rgba(0,0,0,.34), 0 ${2 * u}px ${6 * u}px rgba(0,0,0,.22)`;
  const linha: React.CSSProperties = { whiteSpace: "pre", textShadow: sombra };
  return (
    <div
      {...marcaDaCaixa(bloco?.id, k, { x, y })}
      style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) scale(${(k * (pequeno ? PEQUENO : 1) * pousa).toFixed(4)})`, width: "max-content", opacity: opacidade, color: "#ffffff" }}
    >
      <div style={{ display: "flex", flexDirection: pilha ? "column" : "row", alignItems: pilha ? "center" : "baseline", justifyContent: "center", gap: pilha ? 0 : corpo * VAO }}>
        {texto ? (
          <Pedaco id="texto">
            <div style={{ ...linha, fontFamily: `${pesada}, sans-serif`, fontWeight: peso, fontSize: corpo, lineHeight: pilha ? 0.98 : 1.1, letterSpacing: "-0.035em" }}>{texto}</div>
          </Pedaco>
        ) : null}
        {italico ? (
          <Pedaco id="italico">
            <div style={{ ...linha, fontFamily: `${fina}, "Playfair Display", serif`, fontStyle: "italic", fontWeight: 500, fontSize: corpo * ITALICA, lineHeight: pilha ? 1.02 : 1.1, color: corDita(cor) }}>{italico}</div>
          </Pedaco>
        ) : null}
      </div>
      {apoio ? (
        <div style={{ display: "flex", justifyContent: "center", marginTop: (pilha ? 18 : 4) * u }}>
          <Pedaco id="apoio">
            {/* (o título pequeno encolhe a caixa inteira: a linha de apoio cresce o mesmo tanto e se lê igual) */}
            <div style={{ ...linha, fontFamily: `"${fonts.text}", sans-serif`, fontWeight: pesoDoTexto(ficha, 600), lineHeight: 1.25, fontSize: cabeNaLinha(apoio, 46 * u, cabe, `"${fonts.text}"`) / (pequeno ? PEQUENO : 1) }}>{apoio}</div>
          </Pedaco>
        </div>
      ) : null}
    </div>
  );
};
