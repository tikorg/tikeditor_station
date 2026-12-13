import { AbsoluteFill, useCurrentFrame } from "remotion";
import { c, FPS } from "../theme";
import { sementeDe } from "./linha";
import { apagadoEm, desfazEm } from "./luz";

/* (2026-12-07, CONTRATO_PEDIDOS 150) O que a luz faz com UM bloco (um cartão ou o que vai por cima), num invólucro
   do quadro inteiro em volta dele, com um filtro SVG (as contas em luz.ts):
   - `particulas` (D9): na saída o bloco anda pro lado, acelerando, e se desfaz em pontinhos que derivam pra lado e
     somem (os pontinhos são o próprio bloco: as cores dele); na entrada, o contrário, chegando um pouco girado.
   - `luzApagaEm` (D11): o que é claro e sem cor no bloco (o chão, o papel, o texto fino) vai ao escuro da marca; o
     que tem cor ou já é escuro fica. A conta: claro = 4 × luminância − 2,5 × (|R−G| + |G−B| + |B−R|) − 2,48 (o creme
     do papel 1,1, um cinza claro 0,7, o laranja e um rosa pastel abaixo de 0).
   O invólucro existe do começo ao fim do bloco quando o documento pede (nunca troca de nó no meio: a tela não monta
   de novo); fora da passagem, sem filtro. Nada recebe o clique (o editor tem as próprias alças). */

type BlocoDeLuz = { id: string; em: number; ate: number; entra?: string; sai?: string; luzApagaEm?: number; x?: number; y?: number };

/** O bloco precisa do invólucro: decidido pelo documento, nunca pelo quadro. */
export const temLuzDoBloco = (b: BlocoDeLuz) => b.entra === "particulas" || b.sai === "particulas" || b.luzApagaEm !== undefined;

const n3 = (n: number) => n.toFixed(3);

/** A conta da luz que apaga, em linhas de `feColorMatrix` (o alfa = o quanto o ponto é claro e sem cor). */
const DIFERENCA_A = "1 -1 0 0 0  0 1 -1 0 0  -1 0 1 0 0  0 0 0 0 1";
const DIFERENCA_B = "-1 1 0 0 0  0 -1 1 0 0  1 0 -1 0 0  0 0 0 0 1";
const SOMA_NO_ALFA = "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 1 1 0 0";
const LUMINANCIA_NO_ALFA = "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.2126 0.7152 0.0722 0 0";

/** O invólucro: `quadro0` = os quadros do vídeo antes do quadro 0 de quem chama (uma `Sequence`); `x`, `y` = o
    meio do bloco em % do quadro, quando quem chama já mediu (um cartão sem `x` no documento). */
export const LuzDoBloco: React.FC<{ b: BlocoDeLuz; quadro0?: number; x?: number; y?: number; children: React.ReactNode }> = ({ b, quadro0 = 0, x = b.x, y = b.y, children }) => {
  const k = useCurrentFrame() + quadro0;
  if (!temLuzDoBloco(b)) return <>{children}</>;
  const t = k / FPS;
  const semente = sementeDe(b.id);
  const id = `luz-${b.id.replace(/[^\w-]/g, "")}`;
  const desfaz = desfazEm(b, t);
  const apagado = apagadoEm(b, t);
  // o lado pra onde vai (e de onde vem): o mais perto da borda; sem x, o da semente
  const lado = x !== undefined ? (x < 50 ? -1 : 1) : semente % 2 === 0 ? -1 : 1;
  const filtros: string[] = [];
  let transform: string | undefined;
  if (desfaz) {
    const p = desfaz.p;
    filtros.push(`url(#${id}-desfaz)`);
    // sai acelerando pro lado (a curva medida); entra chegando do lado, girado ~6° e endireitando
    const dx = lado * (desfaz.sai ? 18 : 12) * p * p;
    const gira = desfaz.sai ? 0 : lado * 6 * p;
    transform = `translateX(${n3(dx)}%) rotate(${n3(gira)}deg)`;
  }
  if (apagado > 0) filtros.push(`url(#${id}-apaga)`);
  const p = desfaz?.p ?? 0;
  // o grão some quando o ruído dele fica abaixo do limiar (que sobe com `p`); o vento leva os que sobram pro lado
  const limiar = 0.2 + 0.72 * p;
  const vento = 240 * p ** 1.5;
  return (
    <>
      <svg aria-hidden style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}>
        <defs>
          {desfaz && (
            <filter id={`${id}-desfaz`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves={1} seed={semente % 997} result="grao" />
              <feColorMatrix in="grao" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  14 0 0 0 ${n3(-14 * limiar)}`} result="mascara" />
              <feComposite in="SourceGraphic" in2="mascara" operator="in" result="restos" />
              <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={2} seed={(semente >>> 3) % 997} result="ar" />
              <feComponentTransfer in="ar" result="vento">
                <feFuncR type="linear" slope="0.5" intercept={lado > 0 ? "0" : "0.5"} />
                <feFuncA type="linear" slope="0" intercept="1" />
              </feComponentTransfer>
              <feDisplacementMap in="restos" in2="vento" scale={n3(vento)} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          )}
          {apagado > 0 && (
            <filter id={`${id}-apaga`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feColorMatrix in="SourceGraphic" type="matrix" values={DIFERENCA_A} result="d1" />
              <feColorMatrix in="SourceGraphic" type="matrix" values={DIFERENCA_B} result="d2" />
              <feComposite in="d1" in2="d2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="d" />
              <feColorMatrix in="d" type="matrix" values={SOMA_NO_ALFA} result="cor" />
              <feColorMatrix in="SourceGraphic" type="matrix" values={LUMINANCIA_NO_ALFA} result="luz" />
              <feComposite in="luz" in2="cor" operator="arithmetic" k1="0" k2="4" k3="-2.5" k4="-2.48" result="claro" />
              <feFlood floodColor={c.card} floodOpacity={n3(apagado)} result="noite" />
              <feComposite in="noite" in2="claro" operator="in" result="escuro" />
              <feComposite in="escuro" in2="SourceAlpha" operator="in" result="dentro" />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="dentro" />
              </feMerge>
            </filter>
          )}
        </defs>
      </svg>
      <AbsoluteFill data-luz-do-bloco={b.id} style={{ pointerEvents: "none", filter: filtros.length ? filtros.join(" ") : undefined, transform, transformOrigin: transform ? `${x ?? 50}% ${y ?? 50}%` : undefined }}>
        {children}
      </AbsoluteFill>
    </>
  );
};
