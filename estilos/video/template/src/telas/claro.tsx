import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { useArquivo, useLinha } from "../peca/contexto";
import { alpha, c, FPS, fonts, mix, useLayout, visualDaPeca } from "../theme";
import { Pedaco } from "./base";
import { chega } from "./escuro";
import { Cheia } from "./lamina/cheia";
import { MidiaDoCartao, type MidiaProps } from "./videos/midia";

/* O PALCO CLARO (2026-12-22): a família do reel de notícia. Medido num reel de 2:11 que conta uma notícia: enquanto a
   voz explica, o quadro vira uma mesa branca com uma grade quase invisível, e em cima dela pousam cartões brancos com
   foto, um mapa, um pedestal, uma pilha de dinheiro. Cada coisa entra na palavra dela, quase sem parar.
   - `PalcoClaro`: a tela cheia (as passagens de toda tela cheia) com a grade, a sombra azulada do pé e a área livre,
     que acaba ACIMA da legenda: nada daqui fica embaixo da fala escrita.
   - `CartaoBranco`: a foto ou o vídeo num cartão branco com o nome no pé (ou o logo de uma marca).
   - `Etiqueta`: o nome curto numa placa da cor da marca (ou branca), inclinada como a letra da legenda. */

/** Onde a área livre acaba, na altura do quadro: a legenda de um trecho em tela cheia fica em 80%. */
const PE_DA_AREA = 0.735;

export type PalcoDaMesa = {
  /** segundos desde o `em` da tela */
  t: number;
  /** a unidade: 1 px de um quadro de 1080 de largura (em pé) ou de altura (deitado) */
  u: number;
  w: number;
  h: number;
  deitado: boolean;
  area: { x: number; y: number; w: number; h: number };
};

/** O segundo da tela em que um campo de tempo acontece (o campo é um segundo do vídeo); sem ele, `padrao` ou nunca. */
export const quando = (campo: unknown, em: number, padrao = Infinity) => (typeof campo === "number" && Number.isFinite(campo) ? Math.max(0, campo - em) : padrao);

export const PalcoClaro: React.FC<{ em: number; ate: number; semGrade?: boolean; children: (p: PalcoDaMesa) => React.ReactNode }> = ({ em, ate, semGrade, children }) => {
  const { width: w, height: h, margem } = useLayout();
  const t = useCurrentFrame() / FPS - em;
  const deitado = w > h;
  const u = Math.min(w, h) / 1080;
  const lado = Math.max(56 * u, deitado ? margem.left * 0.6 : 0);
  const topo = deitado ? 60 * u : Math.max(110 * u, margem.top * 0.62);
  const area = { x: lado, y: topo, w: w - 2 * lado, h: h * (deitado ? 0.8 : PE_DA_AREA) - topo };
  const escuro = visualDaPeca() === "brilho";
  const fio = escuro ? "rgba(255,255,255,.05)" : alpha(mix(c.accent, "#1b2440", 0.6), 0.055);
  return (
    <Cheia em={em} ate={ate}>
      {!escuro && <AbsoluteFill style={{ background: `linear-gradient(180deg, #f4f6fb 0%, #f1f3fa 62%, ${mix(c.accent, "#eef1f9", 0.86)} 100%)` }} />}
      {!semGrade && <AbsoluteFill style={{ backgroundImage: `linear-gradient(${fio} ${1.5 * u}px, transparent ${1.5 * u}px), linear-gradient(90deg, ${fio} ${1.5 * u}px, transparent ${1.5 * u}px)`, backgroundSize: `${54 * u}px ${54 * u}px` }} />}
      {/* a câmera nunca para: 0,5% por segundo */}
      <AbsoluteFill style={{ transform: `scale(${(1 + 0.005 * Math.max(0, t)).toFixed(5)})` }}>{children({ t, u, w, h, deitado, area })}</AbsoluteFill>
    </Cheia>
  );
};

/** De 0 a 1 passando um pouco do lugar e assentando: o cartão que pousa na mesa. Curta: ~0,4 s. */
export const assenta = (t: number, em: number, dur = 0.42) => {
  if (t <= em) return 0;
  const p = (t - em) / dur;
  return p >= 1.7 ? 1 : 1 - Math.exp(-5.6 * p) * Math.cos(p * 4.4);
};

export type Caixa = { x: number; y: number; w: number; h: number };
export const entreCaixas = (a: Caixa, b: Caixa, p: number): Caixa => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p, h: a.h + (b.h - a.h) * p });

export const SOMBRA_DO_CARTAO = (u: number) => `0 ${22 * u}px ${54 * u}px rgba(28,38,84,.16), 0 ${4 * u}px ${12 * u}px rgba(28,38,84,.10)`;

/** A letra de um nome na mesa: a dos títulos da conta, pesada e inclinada. */
export const letraDaMesa = (tamanho: number): React.CSSProperties => ({ fontFamily: fonts.display, fontWeight: 800, fontStyle: "italic", fontSize: tamanho, lineHeight: 1.08, letterSpacing: "-.02em" });

/** O corpo que faz `texto` caber em `largura` px, em até `linhas` linhas. */
export const corpoQueCabe = (texto: string, largura: number, maximo: number, linhas = 1) => {
  const palavras = texto.trim().split(/\s+/);
  const maior = Math.max(1, ...palavras.map(p => p.length));
  const total = Math.max(1, texto.trim().length);
  return Math.min(maximo, largura / (0.56 * Math.max(maior, linhas > 1 && palavras.length > 1 ? (total / linhas) * 1.18 : total)));
};

/** A mídia de um cartão da mesa: a do projeto (vídeo ou foto); um caminho do template (o exemplo de uma tela) sai parado. */
export const MidiaDaMesa: React.FC<MidiaProps> = props => {
  const linha = useLinha();
  const arquivo = useArquivo();
  const { midia } = props;
  if (midia && !linha?.midias[midia] && /\.(png|jpe?g|webp)$/i.test(midia)) return <Img src={arquivo(midia)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  return <MidiaDoCartao {...props} />;
};

/** O cartão branco: a mídia com uma borda de papel; com `pe` (0 a 1) abre embaixo o lugar do nome ou do logo. */
export const CartaoBranco: React.FC<{
  caixa: Caixa;
  u: number;
  /** a mídia (e as que trocam no lugar dela), cada uma no tempo dela, em segundos do vídeo */
  fotos: { midia?: string; inicio?: number; de: number; ate: number }[];
  n?: number;
  texto?: string;
  logo?: string;
  /** quanto o pé já abriu (0 a 1) */
  pe?: number;
  id?: string;
  borda?: string;
  style?: React.CSSProperties;
}> = ({ caixa, u, fotos, n = 0, texto, logo, pe = 0, id, borda, style }) => {
  const folga = 13 * u;
  const temPe = !!(texto || logo);
  const alto = temPe ? Math.min(caixa.h * 0.24, 92 * u) * pe : 0;
  return (
    <div style={{ position: "absolute", left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h, borderRadius: 26 * u, background: "#ffffff", boxShadow: `${borda ? `0 0 0 ${6 * u}px ${borda}, ` : ""}${SOMBRA_DO_CARTAO(u)}`, ...style }}>
      <div style={{ position: "absolute", left: folga, top: folga, right: folga, bottom: folga + alto, borderRadius: 16 * u, overflow: "hidden", background: mix(c.accent, "#ffffff", 0.8) }}>
        {fotos.map((f, i) => (
          <MidiaDaMesa key={i} midia={f.midia} inicio={f.inicio} de={f.de} ate={f.ate} n={n + i} cauda={i === fotos.length - 1} />
        ))}
      </div>
      {temPe && pe > 0.02 && (
        <div style={{ position: "absolute", left: folga, right: folga, bottom: folga * 0.6, height: alto, display: "grid", placeItems: "center", opacity: Math.max(0, pe * 1.6 - 0.6), overflow: "hidden" }}>
          <Pedaco id={id ?? "nome"}>
            {logo ? (
              <LogoDeMarca midia={logo} largura={caixa.w * 0.6} altura={alto * 0.56} />
            ) : (
              <div style={{ ...letraDaMesa(corpoQueCabe(texto!, caixa.w - 4 * folga, 44 * u, 2)), color: "#15131d", textAlign: "center", textWrap: "balance" }}>{texto}</div>
            )}
          </Pedaco>
        </div>
      )}
    </div>
  );
};

/** O logo de uma marca de que a fala fala (um arquivo do pedido), inteiro, sem cortar. */
export const LogoDeMarca: React.FC<{ midia: string; largura: number; altura: number }> = ({ midia, largura, altura }) => (
  <div style={{ position: "relative", width: largura, height: altura }}>
    <MidiaInteira midia={midia} />
  </div>
);

/** O nome curto numa placa: `cor` (a da marca) com a letra clara, ou "branca". */
export const Etiqueta: React.FC<{ texto: string; u: number; p: number; tamanho?: number; branca?: boolean; cor?: string; corTexto?: string; ponto?: string; id: string; style?: React.CSSProperties }> = ({ texto, u, p, tamanho = 40, branca, cor = c.accent, corTexto = c.onAccent, ponto, id, style }) =>
  p <= 0 ? null : (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 14 * u, padding: `${tamanho * 0.26 * u}px ${tamanho * 0.52 * u}px`, borderRadius: 14 * u, background: branca ? "#ffffff" : cor, color: branca ? "#15131d" : corTexto, whiteSpace: "nowrap", opacity: Math.min(1, p * 2), transform: `scale(${(0.7 + 0.3 * p).toFixed(4)})`, boxShadow: `0 ${10 * u}px ${28 * u}px rgba(20,28,64,.2)`, ...letraDaMesa(tamanho * u), ...style }}>
      {ponto && <span style={{ width: tamanho * 0.4 * u, height: tamanho * 0.4 * u, borderRadius: 99, background: ponto, flex: "none" }} />}
      <Pedaco id={id} como="span">{texto}</Pedaco>
    </div>
  );

/** Uma imagem do pedido inteira na caixa (um objeto recortado, um logo), sem corte. */
export const MidiaInteira: React.FC<{ midia?: string; style?: React.CSSProperties; noPe?: boolean }> = ({ midia, style, noPe }) => {
  const arquivo = useArquivo();
  const src = midia ? arquivo(midia) : null;
  if (!src) return null;
  return <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", objectPosition: noPe ? "50% 100%" : "50% 50%", display: "block", ...style }} />;
};

/** Uma lista do documento, só com os itens que são um objeto. */
export const itensDe = <T extends object>(lista: T[] | undefined, maximo: number): T[] => (Array.isArray(lista) ? lista : []).filter(i => i && typeof i === "object").slice(0, maximo);

export { chega };
