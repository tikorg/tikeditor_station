import { Img, useCurrentFrame } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { ease, F, lerp, ramp } from "../../take";
import { Pedaco, type TelaBase } from "../base";
import { Coluna, useFolha } from "../numero/folha";
import { semente, sorteio } from "../mao";

/* (2026-12-07, dynamic edit E3) O esboço a lápis que vira a peça: uma folha branca entra, um lápis desenha o contorno do
   quadro (o 9:16 de um reel, o 16:9 de um vídeo deitado) e depois rabisca, de cima para baixo, um esboço da imagem
   do cliente (a imagem em traço de grafite); na palavra dita o lápis sai, a folha se endireita e o esboço ganha a
   cor da imagem: a ideia virou a peça. A imagem é do pedido (uma foto, um print, um quadro do vídeo). */

/** O papel. */
const PAPEL = "#fdfcf8";
/** O grafite. */
const GRAFITE = "#4a4a50";
/** Quadros do contorno (o medido: o quadro inteiro em ~0,6 s) e do esboço (~1,3 s). */
const QUADROS_DO_CONTORNO = 18;
const QUADROS_DO_ESBOCO = 40;

const PROPORCOES = { "9:16": 9 / 16, "16:9": 16 / 9, "4:5": 4 / 5, "1:1": 1 } as const;
type Proporcao = keyof typeof PROPORCOES;

export type EsbocoProps = TelaBase & {
  /** a imagem que o lápis esboça e que aparece colorida no fim: o id de uma imagem do projeto */
  midia?: string;
  /** a proporção do quadro que o lápis desenha: "9:16" (padrão), "16:9", "4:5" ou "1:1" */
  proporcao?: Proporcao;
  /** o segundo em que o esboço ganha a cor (opcional: sem ele, logo depois de o lápis terminar) */
  colorirEm?: number;
};

/** O lápis: corpo amarelo sextavado, a madeira, a ponta de grafite, a ponteira e a borracha. A ponta fica em (0, 0). */
const Lapis: React.FC<{ comprimento: number }> = ({ comprimento: L }) => {
  const w = L * 0.11;
  return (
    <svg width={L} height={w} viewBox={`0 ${-w / 2} ${L} ${w}`} style={{ position: "absolute", left: 0, top: -w / 2, overflow: "visible", transformOrigin: `0 ${w / 2}px` }}>
      <g style={{ filter: "drop-shadow(0 6px 6px rgba(0,0,0,.28))" }}>
        <polygon points={`0,0 ${L * 0.13},${-w * 0.42} ${L * 0.13},${w * 0.42}`} fill="#e8c49a" />
        <polygon points={`0,0 ${L * 0.045},${-w * 0.15} ${L * 0.045},${w * 0.15}`} fill="#2f2f33" />
        <rect x={L * 0.13} y={-w / 2} width={L * 0.69} height={w} fill="#f3b72b" />
        <rect x={L * 0.13} y={-w / 2} width={L * 0.69} height={w * 0.3} fill="#f8cf5a" />
        <rect x={L * 0.13} y={w * 0.2} width={L * 0.69} height={w * 0.3} fill="#dc9a1f" />
        <rect x={L * 0.82} y={-w / 2} width={L * 0.07} height={w} fill="#b9bcc2" />
        <rect x={L * 0.89} y={-w / 2} width={L * 0.11} height={w} rx={w * 0.3} fill="#ef8f9b" />
      </g>
    </svg>
  );
};

/** Um ponto do contorno de um retângulo l × a percorrido a partir do canto de cima à esquerda, em sentido horário. */
const noContorno = (l: number, a: number, p: number) => {
  const d = p * 2 * (l + a);
  if (d < l) return { x: d, y: 0 };
  if (d < l + a) return { x: l, y: d - l };
  if (d < 2 * l + a) return { x: l - (d - l - a), y: a };
  return { x: 0, y: a - (d - 2 * l - a) };
};

/** Uma folha onde o lápis desenha o quadro e o esboço da imagem, que depois ganha cor. */
export const Esboco: React.FC<EsbocoProps> = ({ em, ate, lado, midia, proporcao = "9:16", colorirEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const arquivo = useArquivo();
  const razao = PROPORCOES[proporcao] ?? PROPORCOES["9:16"];
  const deitado = razao > 1;
  const largura = deitado ? 860 : razao >= 0.99 ? 640 : 560;
  const margem = p(34);
  const l = p(largura) - 2 * margem;
  const a = l / razao;
  const s = semente(`${midia ?? ""}|${proporcao}`);
  const src = typeof midia === "string" && midia ? arquivo(midia) : null;
  const id = `esboco-${Math.round(s * 1e6)}`;
  // a ordem: a folha pousa, o lápis chega e contorna o quadro, rabisca o esboço, sai; o esboço ganha cor
  const contorno = F(em) + 8;
  const esboco = contorno + QUADROS_DO_CONTORNO + 2;
  const fimDoEsboco = esboco + (src ? QUADROS_DO_ESBOCO : 0);
  const colore = colorirEm !== undefined ? Math.max(fimDoEsboco, F(colorirEm)) : fimDoEsboco + 6;
  const pc = ramp(frame, contorno, contorno + QUADROS_DO_CONTORNO, ease.inOut);
  const pe = src ? ramp(frame, esboco, fimDoEsboco, ease.sine) : 1;
  const cor = ramp(frame, colore, colore + 10, ease.out);
  // a ponta do lápis: no contorno, depois em zigue-zague descendo pela imagem (o rabisco), depois sai para fora
  const zig = (q: number) => {
    const voltas = 5.5;
    const u = (q * voltas) % 1;
    return { x: (u < 0.5 ? u * 2 : 2 - u * 2) * l, y: Math.min(1, q * 1.04) * a };
  };
  let ponta = noContorno(l, a, pc);
  if (frame >= esboco && src) ponta = zig(pe);
  else if (frame >= esboco) ponta = { x: l, y: a };
  const sai = ramp(frame, fimDoEsboco + 1, fimDoEsboco + 12, ease.in);
  const chega = ramp(frame, contorno - 8, contorno, ease.out);
  const tremor = Math.sin(frame * 2.7 + s * 9) * p(1.6);
  const lapisX = ponta.x + lerp(p(160), 0, chega) + sai * p(260);
  const lapisY = ponta.y + lerp(p(120), 0, chega) + sai * p(140) + tremor;
  const mostraLapis = frame >= contorno - 8 && sai < 1;
  // a folha entra um pouco torta e se endireita quando ganha cor (vira o cartão)
  const giro = lerp(-3 + 2 * sorteio(s, 2), 0, cor);
  const perimetro = 2 * (l + a);
  const linha = Math.max(2, p(4));
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={largura}>
      <div style={{ transform: `rotate(${giro.toFixed(3)}deg)` }}>
        <div style={{ position: "relative", background: PAPEL, borderRadius: lerp(p(8), p(26), cor), padding: margem, boxShadow: "0 26px 60px rgba(0,0,0,.38), 0 5px 14px rgba(0,0,0,.2)" }}>
          <div style={{ position: "relative", width: l, height: a }}>
            {src && (
              <Pedaco id="imagem" style={{ position: "absolute", inset: 0 }}>
                <svg width={0} height={0} style={{ position: "absolute" }}>
                  <filter id={id} colorInterpolationFilters="sRGB">
                    <feColorMatrix type="saturate" values="0" result="cinza" />
                    <feConvolveMatrix in="cinza" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="bordas" />
                    <feComponentTransfer in="bordas" result="traco">
                      <feFuncR type="linear" slope={-4} intercept={1} />
                      <feFuncG type="linear" slope={-4} intercept={1} />
                      <feFuncB type="linear" slope={-4} intercept={1} />
                    </feComponentTransfer>
                    <feComponentTransfer in="cinza" result="sombra">
                      <feFuncR type="linear" slope={0.45} intercept={0.58} />
                      <feFuncG type="linear" slope={0.45} intercept={0.58} />
                      <feFuncB type="linear" slope={0.45} intercept={0.58} />
                    </feComponentTransfer>
                    <feBlend in="traco" in2="sombra" mode="multiply" />
                  </filter>
                </svg>
                {/* o esboço aparece de cima para baixo atrás da ponta do lápis */}
                <div style={{ position: "absolute", inset: 0, overflow: "hidden", clipPath: `inset(0 0 ${((1 - Math.min(1, pe * 1.04)) * 100).toFixed(2)}% 0)`, opacity: 1 - cor }}>
                  <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", filter: `url(#${id})`, mixBlendMode: "multiply" }} />
                </div>
                <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: p(14) * cor, opacity: cor }}>
                  {/* colorida, a imagem chega devagar mais perto: o cartão nunca fica parado */}
                  <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transform: `scale(${(1.04 - 0.04 * cor + 0.035 * ramp(frame, colore, colore + F(5))).toFixed(4)})` }} />
                </div>
              </Pedaco>
            )}
            <svg width={l} height={a} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: 1 - cor }}>
              <rect x={0} y={0} width={l} height={a} fill="none" stroke={GRAFITE} strokeWidth={linha} strokeLinejoin="round" strokeDasharray={`${perimetro} ${perimetro}`} strokeDashoffset={perimetro * (1 - pc)} />
            </svg>
            {mostraLapis && (
              <div style={{ position: "absolute", left: lapisX, top: lapisY, opacity: 1 - sai, transform: "rotate(-38deg)", transformOrigin: "0 0" }}>
                <Lapis comprimento={p(300)} />
              </div>
            )}
          </div>
        </div>
      </div>
    </Coluna>
  );
};
