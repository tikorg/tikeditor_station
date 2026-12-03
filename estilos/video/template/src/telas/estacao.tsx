import { useContext } from "react";
import { useCurrentFrame } from "remotion";
import { initials, MARCA } from "../marca";
import { MarcaCtx, useBloco, useLeva } from "../peca/contexto";
import { F, fadeIn, LetterDrop, ramp, SPRINGS, spr, squash } from "../take";
import { c, fonts, logoDaMarca, mix, useLayout } from "../theme";
import { LogoDaMarca } from "./base";
import { Icone } from "./icones";

/* O que as ESTAÇÕES têm em comum (uma tela cheia com o chão claro da marca: a `conversa` na forma cheia, a
   `tela_sistema`): o selo da conta no alto, as frases grandes que caem na palavra, e os passos que ficam
   verdes. O desenho é o de uma coluna de 900 px (o do filme de onde vêm), que cada estação encolhe para o
   formato. */

export type Tom = "ruim" | "marca" | "bom";
export type TituloDaEstacao = { partes: { texto: string; em: number; cor?: Tom }[]; checkEm?: number };
export type Passo = { texto: string; em: number };

const LINHA = "#e3e3ea";
const tinta = (cor: Tom | undefined) => (cor === "ruim" ? c.bad : cor === "bom" ? c.good : cor === "marca" ? c.accent : undefined);

export const Check: React.FC<{ t: number; style?: React.CSSProperties }> = ({ t, style }) => (
  <span style={{ width: t, height: t, borderRadius: 999, background: c.good, display: "grid", placeItems: "center", flex: "none", ...style }}>
    <Icone nome="check" tamanho={t * 0.62} cor="#fff" traco={3.4} />
  </span>
);

/** O nome da marca que vale: o do documento, ou o do projeto. */
export const useNomeDaMarca = () => {
  const marca = useContext(MarcaCtx);
  return (typeof marca?.nome === "string" && marca.nome.trim()) || MARCA.nome;
};

/** O selo da conta: o logo dela (ou um disco na cor da marca com as iniciais) e o nome ao lado, numa
    pílula branca. Fica no alto de uma estação, como a marca no canto do filme de onde ela vem. */
export const SeloDaMarca: React.FC<{ altura?: number }> = ({ altura = 76 }) => {
  const nome = useNomeDaMarca();
  const temLogo = logoDaMarca() !== null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: altura * 0.16, height: altura, padding: `0 ${altura * 0.34}px 0 8px`, borderRadius: 999, background: c.light, border: `2px solid ${LINHA}`, boxShadow: "0 6px 18px rgba(8,10,20,.08)", fontFamily: fonts.brand, fontWeight: 800, fontSize: altura * 0.4, letterSpacing: "-0.02em", color: c.ink, whiteSpace: "nowrap" }}>
      {temLogo ? <LogoDaMarca tamanho={altura - 16} /> : <span style={{ width: altura - 16, height: altura - 16, borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.brand, fontWeight: 800, fontSize: (altura - 16) * 0.42, flex: "none" }}>{initials(nome)}</span>}
      {nome}
    </span>
  );
};

/** As frases grandes de uma estação, à esquerda, na tinta escura do chão claro: cada parte cai na palavra
    dela; cada frase sai 8 quadros antes de a seguinte entrar; a última fica. `largura`: a da coluna. */
export const TitulosDaEstacao: React.FC<{ titulos: TituloDaEstacao[]; largura: number; corpoMax?: number; altura?: number; cor?: string; sombra?: string; centro?: boolean }> = ({ titulos, largura, corpoMax = 104, altura = 130, cor, sombra, centro }) => {
  const f = useCurrentFrame();
  const ausencias = useLeva().ausencias();
  return (
    <div style={{ position: "relative", height: altura, width: largura }}>
      {titulos.map((t, i) => {
        const partes = (t.partes ?? []).filter(parte => parte && typeof parte.texto === "string");
        if (!partes.length) return null;
        const proximo = titulos[i + 1]?.partes?.[0];
        const proprio = proximo ? F(proximo.em) - 8 : undefined;
        // (K8) a câmera foi a outra tela e voltou, e a frase seguinte entra até 1 s depois da volta: a frase de
        // antes ficou lá atrás (voltava por meio segundo, "Chama de novo", antes de "Confirma antes" entrar)
        const ida = proprio === undefined ? undefined : ausencias.find(a => F(partes[0]!.em) < a.de && proprio >= a.de && proprio - a.ate <= 30);
        const out = ida ? ida.de - 6 : proprio;
        if (f < F(partes[0]!.em) || (out !== undefined && f >= out + 6)) return null;
        const x = out === undefined ? 0 : ramp(f, out, out + 6);
        const check = t.checkEm === undefined ? 0 : spr(f, F(t.checkEm), SPRINGS.pop);
        // a frase inteira cabe na coluna: a letra desce até caber
        const letras = partes.reduce((n, parte) => n + parte.texto.length + 1, t.checkEm === undefined ? 0 : 3);
        const corpo = Math.min(corpoMax, Math.floor((largura * 1.72) / Math.max(1, letras)));
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, width: largura, height: altura, display: "flex", alignItems: "center", justifyContent: centro ? "center" : "flex-start", gap: corpo * 0.26, fontFamily: fonts.display, fontWeight: 800, fontSize: corpo, lineHeight: 1.1, letterSpacing: "-0.03em", color: cor ?? c.ink, textShadow: sombra, whiteSpace: "nowrap", opacity: 1 - x, transform: `translateY(${-50 * x}px)` }}>
            {partes.map((parte, j) => (
              <LetterDrop key={j} text={parte.texto} frame={f} at={F(parte.em)} stagger={1.1} from={-70} style={{ color: tinta(parte.cor) }} />
            ))}
            {t.checkEm !== undefined && <Check t={corpo * 0.9} style={{ transform: `scale(${check})`, opacity: fadeIn(check) }} />}
          </div>
        );
      })}
    </div>
  );
};

/** Os passos numa fila de pílulas: cinza até acontecer, verde com o check na palavra. `de`: o quadro em
    que a fila aparece (cada pílula 3 quadros depois da outra). Mais de quatro dividem a linha. */
export const Passos: React.FC<{ itens: Passo[]; de?: number; escala?: number }> = ({ itens, de, escala }) => {
  const f = useCurrentFrame();
  const lista = (Array.isArray(itens) ? itens : []).filter(p => p && typeof p.texto === "string" && Number.isFinite(p.em));
  const k = escala ?? (lista.length > 4 ? 0.85 : 1);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14 * k }}>
      {lista.map((passo, i) => {
        const feito = f >= F(passo.em);
        const e = spr(f, F(passo.em), SPRINGS.pop);
        const bate = squash(f, F(passo.em), 0.14, 12);
        const chega = de === undefined ? 1 : spr(f, de + i * 3, SPRINGS.pop);
        return (
          <div key={i} style={{ height: 72 * k, padding: `0 ${24 * k}px 0 ${15 * k}px`, borderRadius: 999, display: "flex", alignItems: "center", gap: 12 * k, background: feito ? mix(c.good, "#ffffff", 0.88) : c.light, border: `2.5px solid ${feito ? mix(c.good, "#ffffff", 0.6) : LINHA}`, fontFamily: fonts.text, fontWeight: 600, fontSize: 32 * k, color: feito ? c.ink : c.muted, whiteSpace: "nowrap", opacity: fadeIn(chega), transform: `scale(${(0.6 + 0.4 * chega) * bate.sx}, ${(0.6 + 0.4 * chega) * bate.sy})` }}>
            {feito ? <Check t={42 * k} style={{ transform: `scale(${e})` }} /> : <span style={{ width: 42 * k, height: 42 * k, borderRadius: 99, border: "3px dashed #cfcbdc", boxSizing: "border-box" }} />}
            {passo.texto}
          </div>
        );
      })}
    </div>
  );
};

/** (2026-11-24, o reels do Cliente A: a legenda passava por cima das mensagens da conversa em tela cheia) A faixa
    que a conversa cheia guarda para a legenda no pé do fio, em px do quadro: o fio acaba essa altura antes do pé
    da área livre (ali só o papel de parede do aparelho) e a legenda fica no meio dela. Só quando há legenda
    nesses segundos. */
export const faixaDaLegenda = (altura: number) => Math.round(altura * 0.16);

/** A coluna de uma estação ALTA (a conversa: o aparelho é mais alto que o quadro): 900 px de desenho,
    encolhida para a área livre do formato (largura e altura) vezes o `tamanho` do cartão. O topo dela fica
    no alto da área livre; o `y` do cartão a SOBE ou desce inteira SEM encolher (num anúncio a plataforma
    cobre mais embaixo: `y` menor). Ela vai até o pé do QUADRO: o que passa da área livre continua
    desenhado (o aparelho sai pelo pé). Devolve a escala e a altura livre em px do desenho. */
export const useColunaAlta = (largura: number, alto: number) => {
  const { width, height, margem } = useLayout();
  const bloco = useBloco();
  const livre = { w: width - margem.left - margem.right, h: height - margem.top - margem.bottom };
  // em pé (Reels, Feed) a largura manda: a coluna é mais alta que o quadro de propósito (no Feed o aparelho
  // tem os 85% da largura do filme de onde vem); deitado (YouTube), ela cabe na altura livre
  // (no Feed, 4:5, a coluna vai a 94% da largura: o aparelho de 860 fica com os 90% do anúncio de onde a
  // estação vem; com a margem do formato ele ficava em 85%)
  const larguraLivre = height > width && height / width < 1.5 ? Math.max(livre.w, width * 0.942) : livre.w;
  const k = Math.min(1.25, larguraLivre / largura, height > width ? Infinity : livre.h / alto) * Math.max(0.4, Math.min(1, (bloco?.tamanho ?? 100) / 100));
  // o `y` do cartão é o meio da área livre: 50 (o padrão de uma tela cheia) = a coluna no alto da área livre
  const sobe = bloco?.y === undefined ? 0 : ((bloco.y - 50) / 100) * height;
  // (nunca acima de 88% da margem do alto: num anúncio de Reels o topo livre começa em 222 px, não em 250)
  const top = Math.max(margem.top * 0.88, margem.top + sobe);
  return { k, left: (width - largura * k) / 2, top, ateOPe: (height - top) / k, livre: (height - margem.bottom - top) / k };
};
