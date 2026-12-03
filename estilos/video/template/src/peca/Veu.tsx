import { AbsoluteFill, useCurrentFrame } from "remotion";
import { c, FPS } from "../theme";
import { useLinha } from "./contexto";
import { VEU } from "./linha";

/* (2026-11-17, o dono: "filme queimando, um swipe, ou qualquer coisa que soe mais natural") Os véus que cobrem
   um corte seco, por cima de tudo, como o clarão: `preto` (mergulho no preto), `queimado` (filme queimando),
   `luz` (luz vazando) e `apagao` (apaga e volta quente, 2026-11-19). Tudo é função do tempo e de uma semente do bloco: o mesmo quadro no editor e no vídeo
   baixado, em qualquer navegador (o ruído usa `Math.imul`, nunca `Math.sin`, que dá bits diferentes no Safari).
   Só CSS: gradientes, opacidade, `blur`. A borda borrada some para dentro: a camada sobra 2× o borrão em volta. */

/** Um número de 0 a 1 de um inteiro e da semente: o mesmo em V8 e em JSC. */
const ruido = (n: number, semente: number) => {
  let h = Math.imul((n | 0) ^ Math.imul(semente | 0, 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
/** Ruído suave de -1 a 1 ao longo de `x`. */
const onda = (semente: number, x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const s = f * f * (3 - 2 * f);
  return (ruido(i, semente) * (1 - s) + ruido(i + 1, semente) * s) * 2 - 1;
};
const n2 = (n: number) => n.toFixed(2);

/** Uma cor entre `a` e `b` (r, g, b de 0 a 255), em `p` de 0 a 1. */
const mistura = (a: number[], b: number[], p: number) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, p)))).join(",");
const VERMELHO = [255, 64, 32];
const LARANJA = [255, 140, 40];
const AMARELO = [255, 232, 96];
const CLARO = [255, 246, 196];
/** A cor do queimado enquanto esquenta (`q` de 0 a 1): vermelho, laranja, amarelo forte. */
const corQueimando = (q: number) => (q < 0.5 ? mistura(VERMELHO, LARANJA, q / 0.5) : mistura(LARANJA, AMARELO, (q - 0.5) / 0.4));

/** (2026-11-19, os reels do Cliente B) O filme queimando: esquenta de um lado (vermelho, laranja, amarelo forte,
    com faixas em pé), estoura em amarelo quase branco no corte e sai em faixas pelo mesmo lado. A mistura é
    `lighten`: o escuro da imagem vira a cor e o claro fica, o amarelo forte do dele (o azul parado, o vermelho e o
    verde no alto), nunca o branco de um `screen`. `u`: segundos desde o corte. */
const Queimado: React.FC<{ e: number; semente: number; u: number; k: number }> = ({ e, semente, u, k }) => {
  const { antes, segura, depois } = VEU.queimado;
  const esquerda = ruido(1, semente) < 0.5;
  const para = esquerda ? "right" : "left";
  // a borda que queima: de um lado (o da semente), com três faixas em pé que tremem um pouco
  const faixas = (cor: string, alfa: number, cobre: number) =>
    [0, 1, 2].map(i => {
      const meio = Math.max(0, cobre * (0.35 + 0.25 * i) + 4 * onda(semente + 31 * i, k / 5));
      const larg = 10 + 7 * i;
      return `linear-gradient(to ${para}, rgba(${cor},0) ${n2(Math.max(0, meio - larg))}%, rgba(${cor},${n2(alfa)}) ${n2(meio)}%, rgba(${cor},0) ${n2(meio + larg)}%)`;
    });
  let camadas: string[];
  if (u < 0) {
    const q = Math.min(1, Math.max(0, 1 + u / antes));
    const cor = corQueimando(q);
    const cobre = 25 + 95 * q;
    const alfa = Math.min(1, 0.3 + 0.75 * q);
    camadas = [...faixas(mistura(LARANJA, AMARELO, q), Math.min(1, alfa + 0.15), cobre), `linear-gradient(to ${para}, rgba(${cor},${n2(alfa)}) 0%, rgba(${cor},${n2(alfa)}) ${n2(cobre * 0.6)}%, rgba(${cor},0) ${n2(cobre)}%)`];
  } else if (u < segura) {
    camadas = [`radial-gradient(ellipse at ${esquerda ? 35 : 65}% 45%, rgba(${CLARO.join(",")},0.95) 0%, rgba(${AMARELO.join(",")},0.92) 70%)`];
  } else {
    const o = Math.min(1, Math.max(0, (u - segura) / depois));
    const alfa = (1 - o) ** 1.3;
    const cobre = 75 * (1 - o) + 10;
    camadas = [...faixas(mistura(AMARELO, VERMELHO, 0.4 + 0.4 * o), alfa, cobre), `linear-gradient(to ${para}, rgba(${mistura(LARANJA, VERMELHO, o)},${n2(alfa * 0.9)}) 0%, rgba(255,120,40,0) ${n2(cobre)}%)`];
  }
  return (
    <div
      data-veu="queimado"
      data-forca={n2(e)}
      style={{ position: "absolute", inset: -40, pointerEvents: "none", mixBlendMode: "lighten", backgroundImage: camadas.join(", "), filter: "blur(18px) saturate(1.2)" }}
    />
  );
};

/** (2026-11-19, os reels do Cliente B) O apagão: a imagem escurece em linha reta até o preto, fica 1 quadro preta (o
    corte), volta já na imagem nova com âmbar por cima (a faixa quente sobe e sai pelo alto) e a imagem limpa entra
    num corte seco. Só alfa (preto e âmbar por cima, sem mistura): o caminho rápido do render serve, como no `preto`.
    `u`: segundos desde o corte. */
const Apagao: React.FC<{ u: number }> = ({ u }) => {
  const { antes, segura, depois } = VEU.apagao;
  const preto = u < 0 ? Math.min(1, Math.max(0, 1 + u / antes)) : u < segura ? 1 : Math.max(0, 1 - (u - segura) / depois) ** 3;
  const p = u < segura ? 0 : Math.min(1, (u - segura) / depois);
  const quente = u < segura ? 0 : 0.34 + 0.24 * p;
  // nos últimos quadros a imagem limpa sobe de baixo (a borda da faixa quente)
  const borda = Math.max(0, (p - 0.55) / 0.45) * 100;
  return (
    <>
      {quente > 0 && (
        <AbsoluteFill
          data-veu="apagao-quente"
          style={{ background: `linear-gradient(to top, rgba(255,136,56,0) 0%, rgba(255,136,56,0) ${n2(borda)}%, rgba(255,136,56,${n2(quente * 0.9)}) ${n2(Math.min(100, borda + 14))}%, rgba(255,150,70,${n2(quente)}) 100%)` }}
        />
      )}
      {preto > 0 && <AbsoluteFill data-veu="apagao" style={{ background: "#000", opacity: n2(preto) }} />}
    </>
  );
};

/** A luz vazando: duas manchas âmbar que atravessam o quadro, o mais claro no corte. */
const Luz: React.FC<{ e: number; semente: number; p: number; k: number }> = ({ e, semente, p, k }) => {
  const ida = ruido(2, semente) < 0.5;
  const cx = ida ? -20 + 140 * p : 120 - 140 * p;
  const manchas = [
    `radial-gradient(circle at ${n2(cx)}% ${n2(40 + 10 * onda(semente, k / 13))}%, rgba(255,179,92,${n2(0.9 * e)}) 0%, rgba(255,179,92,0) ${n2(70 + 20 * e)}%)`,
    `radial-gradient(circle at ${n2(cx + (ida ? -18 : 18))}% ${n2(55 + 10 * onda(semente + 5, k / 15))}%, rgba(255,214,160,${n2(0.8 * e)}) 0%, rgba(255,214,160,0) ${n2(60 + 20 * e)}%)`
  ];
  return (
    <div
      data-veu="luz"
      style={{ position: "absolute", inset: -48, pointerEvents: "none", mixBlendMode: "screen", backgroundColor: `rgba(255,236,210,${n2(0.6 * e)})`, backgroundImage: manchas.join(", "), filter: "blur(24px)" }}
    />
  );
};

/** (2026-11-22, o filme de lançamento) A forma da marca: um círculo na cor da marca cresce do meio até cobrir o
    quadro (devagar no começo, depressa no fim), cobre o corte, e abre do meio na cena nova (um furo que cresce). Só
    alfa (uma cor por cima): o mesmo no player e no render. `u`: segundos desde o corte. */
const Forma: React.FC<{ u: number }> = ({ u }) => {
  const { antes, segura, depois } = VEU.forma;
  // 0 = nada; 100 = o raio que cobre o canto do quadro (o raio em % da diagonal: `farthest-corner`)
  if (u < 0) {
    const p = Math.min(1, Math.max(0, 1 + u / antes));
    const r = p * p * p * 102;
    return <AbsoluteFill data-veu="forma" style={{ background: `radial-gradient(circle farthest-corner at 50% 50%, ${c.accent} ${n2(r)}%, transparent ${n2(r + 0.4)}%)` }} />;
  }
  if (u < segura) return <AbsoluteFill data-veu="forma" style={{ background: c.accent }} />;
  const p = Math.min(1, Math.max(0, (u - segura) / depois));
  const r = (1 - (1 - p) ** 3) * 102;
  return <AbsoluteFill data-veu="forma" style={{ background: `radial-gradient(circle farthest-corner at 50% 50%, transparent ${n2(r)}%, ${c.accent} ${n2(r + 0.4)}%)` }} />;
};

export const Veus: React.FC = () => {
  const linha = useLinha()!;
  const k = useCurrentFrame();
  const v = linha.veuEm(k / FPS);
  if (!v.preto && !v.queimado && !v.luz && !v.apagao && !v.forma) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {v.luz && <Luz e={v.luz.e} semente={v.luz.semente} p={v.luz.p} k={k} />}
      {v.queimado && <Queimado e={v.queimado.e} semente={v.queimado.semente} u={v.queimado.u} k={k} />}
      {v.apagao && <Apagao u={v.apagao.u} />}
      {v.forma && <Forma u={v.forma.u} />}
      {v.preto > 0 && <AbsoluteFill data-veu="preto" style={{ background: "#000", opacity: v.preto }} />}
    </AbsoluteFill>
  );
};
