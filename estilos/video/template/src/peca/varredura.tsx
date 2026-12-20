import { useCurrentFrame } from "remotion";
import { c, FPS, mix, useLayout } from "../theme";
import { useLinha } from "./contexto";
import type { Caixa as Area } from "../theme";

/* (2026-12-20, CONTRATO_PEDIDOS 191; o anúncio do clone do Cliente A, aprovado pelo o dono) A VARREDURA num corte da
   gravação: uma linha de luz desce pela imagem e deixa a gravação nova acima dela, no lugar da de antes. Serve para
   trocar a roupa, os óculos ou o fundo de quem fala, com o rosto no mesmo lugar.

   Quem esconde a emenda é o recorte da caixa do trecho novo (`Imagem`, Gravacao.tsx: o `clipPath`), por cima do ÚLTIMO
   quadro do trecho de antes, que fica parado por baixo enquanto a linha desce (o mesmo elemento dele: nunca dois vídeos
   tocando). Aqui só a luz: a linha branca, o clarão acima dela e os pontinhos, presos à caixa da pessoa. `varreEm`
   (linha.ts) diz em que altura a linha está. */

/** Um número de 0 a 1 de um inteiro: o mesmo em V8 e em JSC (o `ruidoDoRisco` de Gravacao.tsx). */
const sorte = (n: number) => {
  let h = Math.imul((n | 0) ^ 0x2f6e2b1, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

/** As medidas num quadro de 1080 no lado menor: a linha, o clarão acima dela e os pontinhos. */
const LUZ = { linha: 5, clarao: 190, pontos: 16, ponto: 5, espalha: 120 };

export const LinhaDeLuz: React.FC = () => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  const L = useLayout();
  const v = linha.varreEm(frame / FPS);
  if (!v) return null;
  const b = v.caixa;
  const u = Math.min(L.width, L.height) / 1080;
  const y = b.height * v.linha;
  const cor = mix(c.accent, "#ffffff", 0.35);
  const px = (n: number) => `${(n * u).toFixed(1)}px`;
  return (
    <div data-varredura={v.id} style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, overflow: "hidden", borderRadius: v.raio, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: y - LUZ.clarao * u, height: LUZ.clarao * u, background: `linear-gradient(to bottom, transparent, ${cor})`, opacity: 0.3, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", left: "-4%", right: "-4%", top: y - (LUZ.linha * u) / 2, height: LUZ.linha * u, background: "#ffffff", boxShadow: `0 0 ${px(12)} ${px(3)} ${cor}, 0 0 ${px(46)} ${px(14)} ${cor}` }} />
      {Array.from({ length: LUZ.pontos }, (_, n) => (
        <div key={n} style={{ position: "absolute", left: `${(sorte(n) * 100).toFixed(1)}%`, top: y + (sorte(n + 40) - 0.75) * LUZ.espalha * u, width: LUZ.ponto * u, height: LUZ.ponto * u, borderRadius: 99, background: cor, opacity: 0.3 + 0.6 * sorte(n * 7 + Math.floor(frame / 2) * 101), filter: "blur(1px)" }} />
      ))}
    </div>
  );
};

/** O quadro inteiro menos a caixa `b` (canto `raio`), como um `clip-path`: o chão de um trecho que chega por uma varredura
    nunca pinta sobre a pessoa do trecho de antes, que ainda está na caixa. `escala` = a do próprio elemento recortado (o
    desfoque ao vivo cresce a partir do meio; o recorte é medido antes dela). */
export const foraDaCaixa = (b: Area, raio: number, quadro: { width: number; height: number }, escala = 1) => {
  const [W, H, r] = [quadro.width, quadro.height, raio / escala];
  const x = (v: number) => (W / 2 + (v - W / 2) / escala).toFixed(1);
  const y = (v: number) => (H / 2 + (v - H / 2) / escala).toFixed(1);
  const [x0, x1, y0, y1] = [x(b.left), x(b.left + b.width), y(b.top), y(b.top + b.height)];
  const c = (dx: number, dy: number) => `a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${dx.toFixed(1)} ${dy.toFixed(1)}`;
  return `path(evenodd, "M0 0H${W}V${H}H0Z M${(+x0 + r).toFixed(1)} ${y0}H${(+x1 - r).toFixed(1)}${c(r, r)}V${(+y1 - r).toFixed(1)}${c(-r, r)}H${(+x0 + r).toFixed(1)}${c(-r, -r)}V${(+y0 + r).toFixed(1)}${c(r, -r)}Z")`;
};

/** (191) A beira de uma caixa de canto redondo (`quadro.canto`): a sombra em volta dela e um fio claro por dentro. Fica
    por cima da gravação, na camada dos cartões: o caminho rápido do render a desenha uma vez só (Gravacao.tsx). */
export const BeiraDaCaixa: React.FC<{ b: Area; raio: number; /** a força da sombra, de 0 a 1 */ sombra?: number }> = ({ b, raio, sombra = 1 }) => {
  const L = useLayout();
  const u = Math.min(L.width, L.height) / 1080;
  const px = (n: number) => `${(n * u).toFixed(1)}px`;
  return <div data-beira-da-caixa style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, borderRadius: raio, boxShadow: `0 ${px(30)} ${px(80)} rgba(0,0,0,${(0.45 * sombra).toFixed(3)}), inset 0 0 0 ${px(1.5)} rgba(255,255,255,.14)`, pointerEvents: "none" }} />;
};
