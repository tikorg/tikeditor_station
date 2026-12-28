import { useId } from "react";
import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { FPS } from "../theme";
import { useLinha } from "./contexto";
import { pancadaEm, type NoQuadro } from "./pancada";

/* O quadro inteiro na pancada da música (pancada.ts). O borrão de zoom é de verdade: os pontos correm do meio para fora, e não
   um desfoque por igual. Um mapa diz, em cada ponto, para que lado e quanto ele fica do meio (vermelho = x, verde = y); o
   `feDisplacementMap` anda com a imagem por ele, um pouco mais a cada passada, e a média das passadas é o borrão.
   O Chrome desenha a cena de novo a cada vez que um filtro a consulta: por isso ela chega ao filtro já desenhada (uma camada
   dela) e o borrão chega pronto à separação das cores. Sem isso, um quadro da batida levava 14 s no render, e não 5. */

const PASSADAS = 7;
/** Abaixo disto o borrão e a cor separada não se veem: nem entram. */
const BORRA = 0.004, ABRE = 0.06;
/** O mapa do quadro: 0,5 no meio, na mesma régua (o lado maior) para x e y. */
const mapa = (W: number, H: number) => {
  const M = Math.max(W, H), v = (px: number, L: number) => Math.round(255 * (0.5 + (px - L / 2) / M));
  const g = (id: string, eixo: string, L: number, cor: (n: number) => string) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" ${eixo}="${L}" ${eixo === "x2" ? 'y2="0"' : 'x2="0"'}><stop offset="0" stop-color="${cor(v(0, L))}"/><stop offset="1" stop-color="${cor(v(L, L))}"/></linearGradient>`;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${g("x", "x2", W, n => `rgb(${n},0,0)`)}${g("y", "y2", H, n => `rgb(0,${n},0)`)}</defs><rect width="${W}" height="${H}" fill="url(#x)"/><rect width="${W}" height="${H}" fill="url(#y)" style="mix-blend-mode:screen"/></svg>`)}`;
};

const Filtro: React.FC<{ id: string; W: number; H: number; q: NoQuadro }> = ({ id, W, H, q }) => {
  const M = Math.max(W, H), escala = (z: number) => (M * (1 / (1 + z) - 1)).toFixed(2);
  const borra = q.borrao > BORRA, abre = q.cor > ABRE ? 0.0045 * q.cor : 0;
  const area = { filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H, colorInterpolationFilters: "sRGB" } as const;
  const oMapa = <feImage href={mapa(W, H)} x={0} y={0} width={W} height={H} preserveAspectRatio="none" result="mapa" />;
  const anda = (de: string, z: number, sai: string) => <feDisplacementMap key={sai} in={de} in2="mapa" scale={escala(z)} xChannelSelector="R" yChannelSelector="G" result={sai} />;
  const so = (canal: 0 | 1 | 2, de: string, sai: string) => <feColorMatrix key={sai} in={de} type="matrix" values={[0, 1, 2].map(l => (l === canal ? [0, 1, 2].map(k => (k === canal ? 1 : 0)).join(" ") + " 0 0" : "0 0 0 0 0")).join(" ") + " 0 0 0 1 0"} result={sai} />;
  return (
    <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
      <defs>
        {borra && (
          <filter id={`${id}-b`} {...area}>
            {oMapa}
            <feOffset in="SourceGraphic" dx={0} dy={0} result="s0" />
            {Array.from({ length: PASSADAS - 1 }, (_, i) => [
              anda("SourceGraphic", (q.borrao * (i + 1)) / (PASSADAS - 1), `p${i}`),
              // a média corrida: cada passada entra com o mesmo peso
              <feComposite key={`m${i}`} in={i ? `m${i - 1}` : "s0"} in2={`p${i}`} operator="arithmetic" k1={0} k2={(i + 1) / (i + 2)} k3={1 / (i + 2)} k4={0} result={`m${i}`} />,
            ])}
          </filter>
        )}
        {abre > 0 && (
          <filter id={`${id}-c`} {...area}>
            {oMapa}
            {/* a cor se abre do meio para fora: o vermelho um pouco maior, o azul um pouco menor */}
            {so(0, "SourceGraphic", "r")}{so(1, "SourceGraphic", "g")}{so(2, "SourceGraphic", "b")}
            {anda("r", abre, "r2")}{anda("b", -abre, "b2")}
            <feComposite in="r2" in2="g" operator="arithmetic" k1={0} k2={1} k3={1} k4={0} result="rg" />
            <feComposite in="rg" in2="b2" operator="arithmetic" k1={0} k2={1} k3={1} k4={0} />
          </filter>
        )}
      </defs>
    </svg>
  );
};

/** Só o Chrome (o do render e o de quase todo mundo) corre os pontos por um mapa sobre um vídeo tocando; nos outros, no
    editor, o borrão é um desfoque simples. O vídeo que se baixa sai sempre do nosso. */
const temMapa = () => getRemotionEnvironment().isRendering || (typeof navigator !== "undefined" && /Chrom(e|ium)\//.test(navigator.userAgent));

/** Sem um cartão `pancada` na peça, nada disto existe na página. */
export const NaPancada: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const linha = useLinha()!;
  const id = `pancada-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { width: W, height: H } = linha.layout;
  const t = useCurrentFrame() / FPS;
  if (!linha.golpes.length) return <>{children}</>;
  const q = pancadaEm(linha.golpes, t, W, H), k = Math.min(W, H);
  const borra = !!q && q.borrao > BORRA, abre = !!q && q.cor > ABRE, mexe = borra || abre, mapeia = mexe && temMapa();
  const filtro = q && [
    mapeia ? abre && `url(#${id}-c)` : q.borrao > 0.02 && `blur(${(q.borrao * 0.05 * k).toFixed(1)}px)`,
    q.luz > 0.01 && `brightness(${(1 + 0.95 * q.luz ** 1.2).toFixed(3)})`,
    q.cinza && "grayscale(0.94) contrast(1.3)",
  ].filter(Boolean).join(" ");
  return (
    <>
      {q && mapeia && <Filtro id={id} W={W} H={H} q={q} />}
      <AbsoluteFill data-pancada={q ? "1" : undefined} style={q ? { filter: filtro || undefined, transform: `translate(${(q.x * k).toFixed(2)}px, ${(q.y * k).toFixed(2)}px) rotate(${q.giro.toFixed(3)}deg) scale(${(1 + q.perto).toFixed(4)})` } : undefined}>
        <AbsoluteFill style={mapeia && borra ? { filter: `url(#${id}-b)`, willChange: "filter" } : undefined}>
          <AbsoluteFill style={mapeia ? { willChange: "transform" } : undefined}>{children}</AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
      {q && q.escuro > 0.01 && <AbsoluteFill style={{ background: "#000", opacity: q.escuro, pointerEvents: "none" }} />}
    </>
  );
};
