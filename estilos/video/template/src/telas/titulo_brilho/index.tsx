import { F } from "../../take";
import { c, FPS, useLayout } from "../../theme";
import { PLAYFAIR_ITALICA } from "../../fonts";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { fonteDaPeca, Pedaco, useEntrada, usePedaco, type TelaBase } from "../base";
import { letraNaPagina } from "../../take/letra";

/* O TÍTULO DE ABERTURA COM BRILHO (2026-12-11). O título grande do começo de um vídeo em pé, na altura da cabeça:
   serifada itálica branca, letra a letra da esquerda para a direita, com brilho em volta e riscos de luz saindo dos
   dois lados até a borda do quadro. Feito para entrar NA FRENTE do rosto (lê-se inteiro) e depois passar para TRÁS
   da pessoa: um bloco `pessoas` com `nivel: "frente"` a partir da troca (`projeto cartao por --atras`). A tela só
   desenha o título; quem passa por cima dele é a pessoa recortada (Peca.tsx, `PessoasNaFrente`). */

export type TituloBrilhoProps = TelaBase & {
  /** o título, curto (1 a 3 palavras, numa linha) */
  texto: string;
  /** a cor do brilho e dos riscos: "#rrggbb" ou "marca"; sem ela, branca */
  cor?: string;
  /** false tira os riscos de luz dos lados */
  riscos?: boolean;
};

const lim = (v: number) => Math.min(1, Math.max(0, v));
const sai = (p: number) => 1 - (1 - lim(p)) ** 3;

/** "#rrggbb" → "r,g,b" (o brilho é a mesma cor em várias opacidades) */
const rgb = (hex: string) => {
  const h = hex.replace("#", "");
  const cheio = h.length === 3 ? [...h].map((x) => x + x).join("") : h.slice(0, 6);
  const n = Number.parseInt(cheio, 16);
  return Number.isFinite(n) ? `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}` : "255,255,255";
};
const daCor = (cor: string | undefined) => (cor === "marca" ? c.accent : typeof cor === "string" && /^#[0-9a-f]{3,8}$/i.test(cor) ? cor : "#ffffff");

let pena: CanvasRenderingContext2D | null | undefined;
const PLAYFAIR = `"${PLAYFAIR_ITALICA}"`;
/** Quantos "em" o texto ocupa na itálica, na família `pilha` (a da tela, ou a que a pessoa escolheu para o título no
    editor). A letra carregada mede de verdade; sem ela, a conta larga: 0,5 por letra na da tela, 0,6 numa escolhida
    (a de `cabeNaLinha`: uma família larga nunca passa da borda). */
const largura = (texto: string, pilha = PLAYFAIR) => {
  pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  const fonte = `italic 600 100px ${pilha}`;
  if (pena && letraNaPagina(pilha) && document.fonts.check(fonte)) {
    pena.font = fonte;
    return pena.measureText(texto).width / 100;
  }
  return texto.length * (pilha === PLAYFAIR ? 0.5 : 0.6);
};

/** Um risco de luz: uma linha fina com brilho, que nasce na beira do título e corre para a borda do quadro. */
const Risco: React.FC<{ lado: "esq" | "dir"; y: number; comprimento: number; grossura: number; p: number; vida: number; u: number; tom: string }> = ({ lado, y, comprimento, grossura, p, vida, u, tom }) => {
  const w = comprimento * sai(p);
  if (w <= 0.5) return null;
  // o forte fica perto das letras e some para a borda
  const para = lado === "esq" ? "left" : "right";
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        [lado === "esq" ? "right" : "left"]: 0,
        width: w,
        height: grossura,
        borderRadius: grossura,
        background: `linear-gradient(to ${para}, rgba(255,255,255,1), rgba(${tom},.75) 35%, rgba(${tom},0))`,
        opacity: 0.55 + 0.45 * vida,
        filter: `drop-shadow(0 0 ${3 * u}px rgba(${tom},1)) drop-shadow(0 0 ${10 * u}px rgba(${tom},.8)) drop-shadow(0 ${2 * u}px ${8 * u}px rgba(0,0,0,.25))`,
      }}
    />
  );
};

export const TituloBrilho: React.FC<TituloBrilhoProps> = ({ em, ate, texto, cor, riscos }) => {
  const layout = useLayout();
  const bloco = useBloco();
  const { frame, visivel, opacidade } = useEntrada(em, ate);
  // a fonte que a pessoa escolheu para o título (Pedaço "texto") desenha as letras por cima da da tela: medir nela
  const pilha = fonteDaPeca(usePedaco("texto")?.fonte) ?? PLAYFAIR;
  if (!visivel || !texto) return null;
  const u = Math.min(layout.width, layout.height) / 1080;
  const letras = Array.from(texto);
  // o título inteiro chega em ~1,1 s, cada letra 0,07 s depois da anterior no máximo
  const dt = Math.min(0.07, 1.1 / Math.max(1, letras.length));
  // o corpo que faz a linha caber em 86% da largura (o cartão ainda cresce com o tamanho dele)
  const corpo = Math.min(160 * u, Math.floor((0.86 * layout.width) / Math.max(0.1, largura(texto, pilha))));
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 24;
  const k = (bloco?.tamanho ?? 100) / 100;
  const t = frame / FPS;
  const tom = rgb(daCor(cor));
  // a saída: some com um pouco de desfoque
  const borra = (1 - opacidade) * 10 * u;
  // os riscos nascem quando as primeiras letras chegam e correm até a borda do quadro
  const pRisco = (t - em - 0.05) / 0.45;
  const vida = 0.5 + 0.5 * Math.sin(t * 5.1);
  const vida2 = 0.5 + 0.5 * Math.sin(t * 3.7 + 1.3);
  const brilho = (forte: number) =>
    [
      `0 0 ${2 * u}px rgba(255,255,255,${(0.9 * forte).toFixed(3)})`,
      `0 0 ${10 * u}px rgba(${tom},${(0.75 * forte).toFixed(3)})`,
      `0 0 ${26 * u}px rgba(${tom},${(0.55 * forte).toFixed(3)})`,
      `0 0 ${60 * u}px rgba(${tom},${(0.35 * forte).toFixed(3)})`,
      // a sombra escura e macia que separa o branco de uma parede clara
      `0 ${3 * u}px ${18 * u}px rgba(0,0,0,.30)`,
    ].join(", ");
  const comRiscos = riscos !== false;
  // cada risco corre da beira das letras até a borda do quadro, nunca além (px antes da escala do cartão)
  const meiaLetra = (largura(texto, pilha) * corpo) / 2;
  const ateEsq = Math.max(0, ((x / 100) * layout.width) / k - meiaLetra + corpo * 0.1);
  const ateDir = Math.max(0, ((1 - x / 100) * layout.width) / k - meiaLetra + corpo * 0.12);
  return (
    <div
      {...marcaDaCaixa(bloco?.id, k, { x, y })}
      style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) scale(${k})`, width: "max-content", opacity: opacidade, filter: borra > 0.2 ? `blur(${borra.toFixed(1)}px)` : undefined }}
    >
      <div style={{ position: "relative" }}>
        {comRiscos ? (
          <>
            {/* dois riscos de cada lado, um longo e um curto, na altura do meio das minúsculas */}
            <div style={{ position: "absolute", right: "100%", top: 0, bottom: 0, width: ateEsq, marginRight: -corpo * 0.1, pointerEvents: "none" }}>
              <Risco lado="esq" y={corpo * 0.78} comprimento={Math.min(layout.width * 0.55, ateEsq)} grossura={4 * u} p={pRisco} vida={vida} u={u} tom={tom} />
              <Risco lado="esq" y={corpo * 0.93} comprimento={Math.min(layout.width * 0.22, ateEsq)} grossura={2.4 * u} p={pRisco - 0.25} vida={vida2} u={u} tom={tom} />
            </div>
            <div style={{ position: "absolute", left: "100%", top: 0, bottom: 0, width: ateDir, marginLeft: -corpo * 0.12, pointerEvents: "none" }}>
              <Risco lado="dir" y={corpo * 0.72} comprimento={Math.min(layout.width * 0.55, ateDir)} grossura={4 * u} p={pRisco - 0.1} vida={vida2} u={u} tom={tom} />
              <Risco lado="dir" y={corpo * 0.9} comprimento={Math.min(layout.width * 0.25, ateDir)} grossura={2.4 * u} p={pRisco - 0.35} vida={vida} u={u} tom={tom} />
            </div>
          </>
        ) : null}
        <Pedaco id="texto">
          <div style={{ fontFamily: `"${PLAYFAIR_ITALICA}", "Playfair Display", serif`, fontStyle: "italic", fontWeight: 600, fontSize: corpo, lineHeight: 1.15, letterSpacing: 0, whiteSpace: "pre", color: "#ffffff" }}>
            {letras.map((l, i) => {
              // cada letra chega da esquerda, borrada e mais acesa, e assenta
              const p = sai((frame - F(em + i * dt)) / F(0.3));
              // a letra que ainda não chegou guarda o lugar dela e não conta como texto na tela
              if (p <= 0) return <span key={i} style={{ visibility: "hidden" }}>{l}</span>;
              return (
                <span
                  key={i}
                  style={{
                    display: "inline-block",
                    whiteSpace: "pre",
                    opacity: p,
                    transform: `translateX(${(-(1 - p) * 0.28 * corpo).toFixed(2)}px)`,
                    filter: p < 1 ? `blur(${((1 - p) * 14 * u).toFixed(2)}px)` : undefined,
                    textShadow: brilho(1 + 0.8 * (1 - p)),
                  }}
                >
                  {l}
                </span>
              );
            })}
          </div>
        </Pedaco>
      </div>
    </div>
  );
};
