import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fonteDaMarca } from "../fonts";
import { alpha, c, FPS, fonts, luminance, mix } from "../theme";
import { Pedaco, type Lado } from "./base";
import { Moldura, useMovimento, type Entrada, type Saida } from "./cascas";
import { chega, contar, milhar, PalcoEscuro, pousa } from "./escuro";
import { Cheia } from "./lamina/cheia";
import { useFolha } from "./numero/folha";

/* O CENÁRIO (2026-12-20): a caixa das telas que desenham um lugar inteiro (`predio`, `mapa`, `planta`,
   `regioes_rosto`). A mesma cena em duas formas, que o cliente escolhe no campo `forma`:
   - "cartao" (padrão): um painel de canto redondo, sobre a gravação ou na metade livre da tela dividida;
   - "cheia": o quadro inteiro, com as passagens de toda tela cheia.
   Quem está dentro desenha sempre no tamanho do desenho (W × H, 920 de largura): o cenário é que encolhe para cada
   formato. O chão escuro e o claro saem da cor da conta; estas telas têm desenho próprio e não seguem a casca. */

export type FormaDaCena = "cartao" | "cheia";
export type LetraDaCena = "marca" | "serifa";
export const LARGURA = 920;
export const ALTURA = 800;

export type Cena = {
  /** o segundo do vídeo (o mesmo relógio dos campos `…Em`) */
  t: number;
  W: number;
  H: number;
  cheia: boolean;
};

/** Uma cor do pedido que se pode misturar (#rrggbb, `marca`, `marca2`); qualquer outra coisa, a da conta. */
export const corDaCena = (cor: unknown): string => (typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : cor === "marca2" ? c.second : c.accent);

/** As cores de uma cena, todas tiradas de uma só: o chão quase preto, o fio claro que se lê em cima dele. */
export const tonsDaCena = (cor?: unknown) => {
  const base = corDaCena(cor);
  let fio = base;
  for (let i = 0; i < 12 && luminance(fio) < 0.42; i++) fio = mix(fio, "#ffffff", 0.16);
  return { base, fio, chao: mix(base, "#05060d", 0.9), chao2: mix(base, "#070914", 0.78), azul: mix(base, "#141c3a", 0.72), texto: "#f8f5ef", suave: "rgba(255,255,255,.66)" };
};
export type TonsDaCena = ReturnType<typeof tonsDaCena>;

/** A letra dos nomes e dos números: a da conta, ou a serifada de um empreendimento. */
export const letraDaCena = (letra?: unknown) => (letra === "serifa" ? (fonteDaMarca("Playfair Display") ?? fonts.display) : fonts.display);

export const Cenario: React.FC<{ em: number; ate: number; lado?: Lado; forma?: FormaDaCena; claro?: boolean; cor?: unknown; entrada?: Entrada; saida?: Saida; children: (cena: Cena) => React.ReactNode }> = ({ em, ate, lado, forma, claro = false, cor, entrada, saida, children }) => {
  const { u, layout } = useFolha();
  const t = useCurrentFrame() / FPS;
  const mov = useMovimento(em, ate, entrada, saida);
  const k = tonsDaCena(cor);
  const chaoClaro = `radial-gradient(75% 60% at 50% 30%, #ffffff 0%, ${mix(k.base, "#f2f6fb", 0.95)} 85%)`;
  if (forma === "cheia") {
    // a cena na área que a plataforma não cobre, na altura que couber (nunca esticada)
    const { width: w, height: h, margem } = layout;
    const area = { x: margem.left, y: margem.top, w: w - margem.left - margem.right, h: h - margem.top - margem.bottom };
    const z = Math.min(area.w / LARGURA, area.h / ALTURA);
    const H = Math.min(area.h / z, 1180);
    const miolo = (
      <div style={{ position: "absolute", left: area.x + (area.w - LARGURA * z) / 2, top: area.y + (area.h - H * z) / 2, width: LARGURA, height: H, zoom: z }}>{children({ t, W: LARGURA, H, cheia: true })}</div>
    );
    if (claro)
      return (
        <Cheia em={em} ate={ate}>
          <AbsoluteFill style={{ background: chaoClaro }}>{miolo}</AbsoluteFill>
        </Cheia>
      );
    return (
      <PalcoEscuro em={em} ate={ate}>
        {() => miolo}
      </PalcoEscuro>
    );
  }
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={LARGURA}>
      <div style={mov.style}>
        <div style={{ position: "relative", width: LARGURA * u, height: ALTURA * u, borderRadius: 44 * u, overflow: "hidden", background: claro ? chaoClaro : `radial-gradient(90% 70% at 70% 12%, ${k.chao2} 0%, ${k.chao} 100%)`, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.45), inset 0 0 0 ${1.5 * u}px ${claro ? "rgba(20,30,60,.08)" : "rgba(255,255,255,.1)"}` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: LARGURA, height: ALTURA, zoom: u }}>{children({ t, W: LARGURA, H: ALTURA, cheia: false })}</div>
        </div>
      </div>
    </Moldura>
  );
};

/** O nome do lugar no alto: a linha pequena espaçada e o nome embaixo. */
export const Cabecalho: React.FC<{ t: number; em: number; rotulo?: string; nome?: string; k: TonsDaCena; letra?: unknown; largura?: number }> = ({ t, em, rotulo, nome, k, letra, largura = 560 }) => {
  if (!rotulo && !nome) return null;
  const [a, b] = [chega(t, em + 0.12, 0.5), chega(t, em + 0.22, 0.55)];
  const corpo = Math.min(64, largura / (0.56 * Math.max(1, (nome ?? "").length)));
  return (
    <div style={{ position: "absolute", left: 52, top: 46, maxWidth: largura }}>
      {rotulo && (
        <Pedaco id="rotulo">
          <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 25, letterSpacing: ".2em", textTransform: "uppercase", color: k.fio, whiteSpace: "nowrap", opacity: a, transform: `translateY(${((1 - a) * 12).toFixed(1)}px)` }}>{rotulo}</div>
        </Pedaco>
      )}
      {nome && (
        <Pedaco id="nome">
          <div style={{ fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: corpo, lineHeight: 1.12, marginTop: 6, letterSpacing: "-.015em", color: k.texto, whiteSpace: "nowrap", opacity: b, transform: `translateY(${((1 - b) * 18).toFixed(1)}px)` }}>{nome}</div>
        </Pedaco>
      )}
    </div>
  );
};

/** O aviso do canto ("imagem ilustrativa"): um desenho nunca passa por uma foto do lugar. */
export const Aviso: React.FC<{ t: number; em: number; texto?: string; cor: string; ponto: string; style?: React.CSSProperties }> = ({ t, em, texto, cor, ponto, style }) =>
  texto ? (
    <Pedaco id="aviso" style={{ position: "absolute", right: 48, top: 48, ...style }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, fontFamily: fonts.text, fontWeight: 600, fontSize: 23, color: cor, whiteSpace: "nowrap", opacity: chega(t, em + 0.5, 0.5) }}>
        <span style={{ width: 8, height: 8, borderRadius: 9, background: ponto, flex: "none" }} />
        {texto}
      </div>
    </Pedaco>
  ) : null;

/** O número grande da cena, que conta até o valor entre `de` e `ate` (segundos do vídeo), com a unidade. */
export const NumeroDaCena: React.FC<{ t: number; em: number; de: number; ate: number; valor: number; unidade?: string; embaixo?: string; k: TonsDaCena; letra?: unknown; corpo?: number }> = ({ t, em, de, ate, valor, unidade, embaixo, k, letra, corpo = 150 }) => {
  const a = pousa(t, em, 0.5);
  const fio = chega(t, em + 0.15, 0.6);
  return (
    <div style={{ opacity: Math.min(1, a * 2), transform: `translateY(${((1 - Math.min(1, a)) * 30).toFixed(1)}px)`, transformOrigin: "0 50%" }}>
      <Pedaco id="@numero">
        <div style={{ display: "flex", alignItems: "baseline", gap: corpo * 0.09, fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: corpo, lineHeight: 1, letterSpacing: "-.03em", color: k.texto, fontVariantNumeric: "lining-nums tabular-nums", whiteSpace: "nowrap" }}>
          {milhar(contar(t, 0, valor, de, Math.max(0.2, ate - de)))}
          {unidade && <span style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: Math.max(26, corpo * 0.27), letterSpacing: 0, color: k.fio }}>{unidade}</span>}
        </div>
      </Pedaco>
      {embaixo && (
        <>
          <div style={{ height: 2, width: 178 * fio, margin: "20px 0 16px", background: alpha(k.fio, 0.7) }} />
          <Pedaco id="embaixo">
            <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 26, letterSpacing: ".16em", textTransform: "uppercase", color: k.fio, whiteSpace: "nowrap", opacity: fio }}>{embaixo}</div>
          </Pedaco>
        </>
      )}
    </div>
  );
};
