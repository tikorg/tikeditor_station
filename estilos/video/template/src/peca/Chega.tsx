import { AbsoluteFill, useCurrentFrame } from "remotion";
import { F } from "../take/math";
import { noiteDaMarca } from "../telas/aparencia";
import { LogoDaMarca } from "../telas/base";
import { useNomeDaMarca } from "../telas/estacao";
import { alpha, c, FPS, fonts, logoDaMarca, mix, useLayout } from "../theme";
import type { ChegadaDoCartao, VisualDoCartao } from "./tipos";

/* (2026-12-20, CONTRATO_PEDIDOS 192) Como um cartão chega quando a pessoa escolheu a aparência dele: uma camada em volta
   do cartão inteiro, do tamanho do quadro, igual para toda tela (as que entram por `useEntrada` e as de casca, que têm
   entrada própria: as duas ficam de fora, `entra: "corte"` e `BlocoCtx.chega`). A camada existe em TODO quadro do
   cartão, nunca só na chegada: um quadro parado desenhado por outro caminho tem outra fração de pixel.

   `desliza`: vem da direita e assenta; `sobe`: sobe de baixo numa mola (uma tela cheia, sem passar do lugar: a imagem apareceria na borda); `vira`: gira como uma porta; `estoura`: cresce e
   passa do tamanho; `seco`: já está. */

/** Quanto cada chegada leva (s). */
export const DURA_A_CHEGADA: Record<ChegadaDoCartao, number> = { desliza: 0.5, sobe: 0.6, vira: 0.6, estoura: 0.55, seco: 0 };
const expo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
const mola = (x: number) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.exp(-6.5 * x) * Math.cos(9 * x) * (1 - x ** 6));
const lim = (x: number) => Math.min(1, Math.max(0, x));

export const Chega: React.FC<{ tipo?: ChegadaDoCartao; visual?: VisualDoCartao; jaCheia?: boolean; semMoldura?: boolean; /** o chão e a tinta de uma tela cheia que não é a da noite (a da cor da marca) */ chao?: string; tinta?: string; ordem?: { i: number; de: number }; /** a saída do cartão */ sai?: string; /** (2026-12-22) o cartão está sobre uma tela dividida */ naEmenda?: boolean; /** outra tela cheia entra logo que esta acaba: esta espera até este segundo */ emenda?: number; em: number; ate: number; x: number; y: number; children: React.ReactNode }> = ({ tipo = "seco", visual, jaCheia = false, semMoldura = false, chao, tinta = "#ffffff", ordem, sai, naEmenda = false, emenda, em, ate, x, y, children }) => {
  const frame = useCurrentFrame();
  const { width, height } = useLayout();
  const cheia = visual === "tela" || jaCheia;
  const p = DURA_A_CHEGADA[tipo] ? lim((frame - F(em)) / FPS / DURA_A_CHEGADA[tipo]) : frame >= F(em) ? 1 : 0;
  const menor = Math.min(width, height);
  let transform = "none";
  let opacity = 1;
  if (tipo === "desliza") transform = `translateX(${((1 - expo(p)) * (cheia ? width : width * 0.92)).toFixed(2)}px)`;
  else if (tipo === "sobe") (transform = `translateY(${(cheia ? (1 - expo(p)) * height : (1 - mola(p)) * menor * 0.39).toFixed(2)}px) scale(${cheia ? 1 : (0.9 + 0.1 * mola(p)).toFixed(4)})`), (opacity = cheia ? 1 : lim(p * 5));
  else if (tipo === "vira") (transform = `perspective(${Math.round(menor * 2)}px) rotateY(${((1 - expo(p)) * -96).toFixed(3)}deg)`), (opacity = lim(p * 8));
  else if (tipo === "estoura") (transform = `scale(${Math.max(0, cheia ? 1.3 - 0.3 * expo(p) : 0.2 + 0.8 * mola(p)).toFixed(4)})`), (opacity = lim(p * 6));
  // o vidro desfoca o que está atrás dele, e dentro de uma opacidade não há nada atrás: ele entra e sai só andando
  if (visual === "vidro") {
    opacity = 1;
    const cai = lim((frame - F(ate)) / F(0.35));
    if (cai > 0) transform = `translateY(${(cai * cai * height * 0.9).toFixed(2)}px)`;
  }
  // o papel fica um pouco torto, como quem foi colado à mão
  if (visual === "papel" && !jaCheia) transform = `${transform === "none" ? "" : `${transform} `}rotate(-2.2deg)`;
  // a tela cheia sai num esmaecer curto com o cartão dela; em "corte", de uma vez; com outra tela cheia logo depois
  // (`emenda`), espera parada até ela cobrir
  const sozinha = cheia && !jaCheia && emenda === undefined;
  const some = sozinha ? lim((frame - F(ate)) / F(0.35)) : 0;
  if (frame < F(em) || (sozinha && sai === "corte" && frame >= F(ate)) || (emenda !== undefined && frame >= F(emenda))) return null;
  return (
    <div data-chega={tipo} style={{ position: "absolute", inset: 0, transformOrigin: `${cheia ? 50 : x}% ${cheia ? 50 : y}%`, transform, opacity: opacity * (1 - some), willChange: "transform" }}>
      {cheia && !jaCheia && (chao ? <AbsoluteFill style={{ background: chao }} /> : <ChaoDoVisual />)}
      {cheia && !jaCheia && !semMoldura && <Moldura em={em} ate={ate} ordem={ordem} tinta={tinta} />}
      {visual === "palavras" && <Veu y={y} em={em} ate={ate} seco={sai === "corte"} faixa={naEmenda} />}
      {children}
    </div>
  );
};

/** O chão da tela cheia escolhida: a noite da marca com um brilho largo da cor dela. */
const ChaoDoVisual: React.FC = () => {
  const { width, height } = useLayout();
  const noite = noiteDaMarca();
  return <AbsoluteFill style={{ background: `radial-gradient(${Math.round(width * 0.85)}px ${Math.round(height * 0.4)}px at 26% 46%, ${alpha(c.accent, 0.2)}, transparent 70%), linear-gradient(170deg, ${noite}, ${mix(noite, c.accent, 0.14)})` }} />;
};

/** Em volta da tela cheia, na área segura: a marca da conta em cima à esquerda; com mais de uma no vídeo, qual é esta
    ("2 de 3") e as barrinhas, que enchem com ela. Uma conta sem nome nem logo fica sem a marca. */
const Moldura: React.FC<{ em: number; ate: number; ordem?: { i: number; de: number }; tinta: string }> = ({ em, ate, ordem, tinta }) => {
  const frame = useCurrentFrame();
  const { width, height, margem } = useLayout();
  const nome = useNomeDaMarca();
  const u = Math.min(width, height) / 1080;
  const varias = !!ordem && ordem.de > 1;
  const anda = lim((frame - F(em)) / Math.max(1, F(ate) - F(em)));
  return (
    <div style={{ position: "absolute", left: margem.left, right: margem.right, top: margem.top, color: tinta, fontFamily: fonts.display }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 * u, height: 60 * u }}>
        {logoDaMarca() !== null && <LogoDaMarca tamanho={60 * u} />}
        {nome && <span style={{ fontWeight: 700, fontSize: 38 * u, letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{nome}</span>}
        {varias && <span style={{ marginLeft: "auto", flex: "none", fontFamily: fonts.text, fontWeight: 600, fontSize: 34 * u, fontVariantNumeric: "tabular-nums" }}>{ordem.i + 1} de {ordem.de}</span>}
      </div>
      {varias && (
        <div style={{ display: "flex", gap: 10 * u, marginTop: 24 * u, height: 8 * u }}>
          {Array.from({ length: ordem.de }, (_, j) => (
            <span key={j} style={{ flex: 1, borderRadius: 4 * u, background: alpha(tinta, 0.22), overflow: "hidden" }}>
              <span style={{ display: "block", height: "100%", borderRadius: 4 * u, background: tinta, transformOrigin: "0% 50%", transform: `scaleX(${(j < ordem.i ? 1 : j === ordem.i ? anda : 0).toFixed(4)})` }} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/** "Só palavras": a imagem escurece aos poucos em volta da altura do cartão, para a letra se ler sobre uma parede clara.
    (2026-12-22, CONTRATO_PEDIDOS 207) `faixa`: sobre uma tela dividida, só uma faixa em volta da letra (as duas
    imagens continuam vivas); `seco`: um cartão que sai em corte leva o véu junto, nada sobra na cena seguinte. */
const Veu: React.FC<{ y: number; em: number; ate: number; seco: boolean; faixa: boolean }> = ({ y, em, ate, seco, faixa }) => {
  const frame = useCurrentFrame();
  const noite = noiteDaMarca();
  const v = lim((frame - F(em)) / 5) * (seco ? (frame < F(ate) ? 1 : 0) : 1 - lim((frame - F(ate)) / F(0.35)));
  if (faixa) return <AbsoluteFill style={{ opacity: v, background: `linear-gradient(to bottom, transparent ${Math.max(0, y - 17)}%, ${alpha(noite, 0.7)} ${Math.max(0, y - 2)}%, ${alpha(noite, 0.7)} ${Math.min(100, y + 5)}%, transparent ${Math.min(100, y + 20)}%)` }} />;
  const baixo = y >= 50;
  return <AbsoluteFill style={{ opacity: v, background: `linear-gradient(to ${baixo ? "bottom" : "top"}, transparent ${baixo ? Math.max(0, y - 30) : Math.max(0, 70 - y)}%, ${alpha(noite, 0.74)} ${baixo ? Math.max(20, y - 4) : Math.max(20, 96 - y)}%, ${alpha(noite, 0.78)})` }} />;
};
