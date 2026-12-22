import { fonteDaMarca } from "../../fonts";
import { useCurrentFrame } from "remotion";
import { c, FPS, fonts, useLayout } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { pousa } from "../escuro";
import { emLinhas } from "../linhas";
import { Atravessa, Coluna, useFolha } from "../numero/folha";
import { ENTRELINHA_DO_RECORTE, LETRA_DO_RECORTE, linhasDoRecorte, RESPIRO_DO_RECORTE } from "./recorte";

/* A faixa do título de um corte: de lado a lado do quadro, lisa, com o título em caixa alta na letra
   mais pesada da biblioteca (Montserrat, no peso 900). As medidas são as do motor de cortes sobre um
   quadro de 1080 de largura: a letra de 55 px (a maiúscula tem 39 de altura), 65 px de linha a linha,
   52 px de cor acima da primeira maiúscula e abaixo da última linha; um título mais comprido desce até
   40 px para ficar em duas linhas, e só então ganha a terceira (35 px). */
const PESADA = `${fonteDaMarca("Montserrat") ?? "sans-serif"}, sans-serif`;
const EM = 1000 / 1562;
const LADO = 60;

export type FaixaProps = TelaBase & {
  /** "faixa" (padrão: de lado a lado), "etiqueta" (um cartãozinho de cor no meio, que salta torto e endireita) ou
      "recorte" (2026-12-22: um papel recortado à mão na cor da marca, na emenda de uma tela dividida) */
  forma?: "faixa" | "etiqueta" | "recorte";
  /** o título, curto: sai em caixa alta, em até duas linhas */
  texto: string;
  /** a cor da faixa (padrão o vermelho dos cortes) e a do texto (padrão branco) */
  cor?: string;
  corTexto?: string;
  /** no "recorte": a cor das palavras entre *asteriscos* (padrão amarelo) */
  corForte?: string;
};

/** Uma cor #rgb / #rrggbb é clara? (qualquer outra forma de cor conta como clara) */
const claro = (cor: string) => {
  const m = cor.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return true;
  const v = m[1]!.length === 3 ? m[1]!.split("").map(ch => ch + ch).join("") : m[1]!;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16));
  return 0.299 * r! + 0.587 * g! + 0.114 * b! > 140;
};

/** O corpo da letra (no tamanho do motor de cortes, 86 = uma maiúscula de 39 px) para o título caber. */
const corpoDe = (texto: string, largura: number) => {
  const cabe = (corpo: number, linhas: number) => texto.length * 0.5 * corpo <= (largura - 2 * LADO) * linhas * 0.92;
  for (let corpo = 86; corpo >= 62; corpo -= 2) if (cabe(corpo, 2)) return corpo;
  for (let corpo = 60; corpo > 54; corpo -= 2) if (cabe(corpo, 3)) return corpo;
  return 54;
};

/* (2026-12-20) A etiqueta: branca, de cantos redondos, o título como a fala diz (sem caixa alta) em até duas linhas.
   Salta de um pouco menor e torta, e endireita. */
const Etiqueta: React.FC<FaixaProps> = ({ em, ate, lado, texto, cor = "#FFFFFF", corTexto }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const linhas = emLinhas(texto, 14);
  const corpo = Math.min(72, 740 / (0.58 * Math.max(1, ...linhas.map(l => l.length))));
  const k = pousa(t, em, 0.45);
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={900} abraca>
      <div style={{ transform: `scale(${(0.8 + 0.2 * k).toFixed(4)}) rotate(${((1 - k) * -5).toFixed(2)}deg)`, background: cor, borderRadius: p(46), padding: `${p(28)}px ${p(52)}px ${p(32)}px`, boxShadow: `0 ${p(24)}px ${p(60)}px rgba(0,0,0,.35)`, textAlign: "center" }}>
        <Pedaco id="texto">
          <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), lineHeight: 1.16, letterSpacing: "-.035em", whiteSpace: "nowrap", color: corTexto ?? (claro(cor) ? "#0d0d0d" : "#ffffff") }}>
            {linhas.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </Pedaco>
      </div>
    </Coluna>
  );
};

/* (2026-12-22) O recorte: um papel da cor da marca cortado à mão, de beiras tortas, um pouco mais estreito que o quadro,
   com o título inclinado em até três linhas e as palavras fortes (*assim*) em amarelo. Mora na emenda de uma tela
   dividida (`y` na emenda): cobre a costura das duas imagens, nunca a cabeça de quem fala. Abre do meio para os lados. */
const BEIRA: [number, number][] = [[0.6, 9], [17, 2.5], [38, 7], [61, 0], [83, 5], [99.6, 1.5], [98.6, 34], [100, 66], [98.9, 96], [78, 92.5], [55, 100], [31, 94], [12, 98.5], [0, 92], [1.3, 60], [0.2, 33]];
const Recorte: React.FC<FaixaProps> = ({ em, ate, texto, cor = c.accent, corTexto = c.onAccent, corForte = "#ffd21f" }) => {
  const t = useCurrentFrame() / FPS;
  const layout = useLayout();
  const u = Math.min(layout.width, layout.height) / 1080;
  const limpo = texto.replace(/\*/g, "").trim();
  const linhas = linhasDoRecorte(limpo);
  const maior = Math.max(...limpo.split(/\s+/).map(p => p.length));
  const corpo = Math.min(LETRA_DO_RECORTE, (900 * linhas * 0.86) / (0.56 * Math.max(1, limpo.length)), 900 / (0.62 * maior)) * u;
  const k = pousa(t, em, 0.42);
  const abre = Math.min(1, k * 1.02);
  let forte = false;
  return (
    <Atravessa em={em} ate={ate} yPadrao={50} capa>
      <div style={{ display: "flex", justifyContent: "center", filter: `drop-shadow(0 ${10 * u}px ${18 * u}px rgba(6,10,30,.35))` }}>
        <div style={{ width: 1010 * u, padding: `${RESPIRO_DO_RECORTE.cima * u}px ${48 * u}px ${RESPIRO_DO_RECORTE.baixo * u}px`, background: cor, clipPath: `polygon(${BEIRA.map(([x, y]) => `${(50 + (x - 50) * abre).toFixed(2)}% ${y}%`).join(",")})`, transform: `rotate(-1.2deg) scale(${(0.94 + 0.06 * k).toFixed(4)})`, textAlign: "center" }}>
          <Pedaco id="texto">
            <div style={{ fontFamily: fonts.display, fontWeight: 800, fontStyle: "italic", fontSize: corpo, lineHeight: ENTRELINHA_DO_RECORTE, letterSpacing: "-.025em", textWrap: "balance", color: corTexto }}>
              {texto.split(/(\*)/).map((parte, i) => {
                if (parte === "*") {
                  forte = !forte;
                  return null;
                }
                return parte ? <span key={i} style={forte ? { color: corForte } : undefined}>{parte}</span> : null;
              })}
            </div>
          </Pedaco>
        </div>
      </div>
    </Atravessa>
  );
};

/** Uma faixa de cor de lado a lado com um título em caixa alta: o assunto do vídeo nos primeiros segundos. */
export const Faixa: React.FC<FaixaProps> = props => (props.forma === "etiqueta" ? <Etiqueta {...props} /> : props.forma === "recorte" ? <Recorte {...props} /> : <DeLadoALado {...props} />);

const DeLadoALado: React.FC<FaixaProps> = ({ em, ate, texto, cor = "#E8130F", corTexto = "#FFFFFF" }) => {
  const layout = useLayout();
  // a faixa foi medida num quadro de 1080 de largura: num quadro deitado vale a altura
  const u = Math.min(layout.width, layout.height) / 1080;
  const corpo = corpoDe(texto.trim(), layout.width / u);
  const letra = corpo * EM * u;
  const linha = corpo * 0.76 * u;
  // a cor acima da primeira maiúscula e abaixo da última linha: 0,6 do corpo; a linha já dá (linha − maiúscula) / 2
  const sobra = corpo * 0.6 * u - (linha - 0.7 * letra) / 2;
  // o contorno escuro é da letra clara (o branco sobre o vermelho); uma letra escura vai lisa
  const clara = claro(corTexto);
  return (
    <Atravessa em={em} ate={ate} yPadrao={74} capa>
      <div style={{ background: cor, padding: `${sobra}px ${LADO * u}px`, display: "flex", justifyContent: "center" }}>
        <Pedaco id="texto" style={{ maxWidth: "100%" }}>
        <div style={{ maxWidth: "100%", fontFamily: PESADA, fontWeight: 900, fontSize: letra, lineHeight: `${linha}px`, letterSpacing: 0, textTransform: "uppercase", textAlign: "center", color: corTexto, ...(clara ? { WebkitTextStroke: `${6 * u}px rgba(0,0,0,.9)`, paintOrder: "stroke fill", textShadow: `${2 * u}px ${2 * u}px 0 rgba(0,0,0,.5)` } : {}) } as React.CSSProperties}>{texto}</div>
        </Pedaco>
      </div>
    </Atravessa>
  );
};
