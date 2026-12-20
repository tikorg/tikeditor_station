import { useMemo } from "react";
import { mix } from "../../theme";
import type { TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Aviso, Cabecalho, Cenario, NumeroDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena, type TonsDaCena } from "../cenario";
import { chega, pousa } from "../escuro";
import { bloco, olhar, sorte, traco, type Face, type Olhar } from "../espaco";

/* PRÉDIO (2026-12-20): um prédio que sobe andar por andar numa cidade à noite, com o número de andares contando
   junto. O que ainda não subiu aparece em linha fina; cada andar cai no lugar, as janelas dele acendem, e no fim a
   cobertura pousa. A câmera gira devagar o tempo todo. Desenhado com contas (`espaco.ts`), sem WebGL. */

export type PredioProps = TelaBase & {
  /** "cartao" (padrão): um painel; "cheia": o quadro inteiro */
  forma?: FormaDaCena;
  /** a linha pequena e o nome no alto */
  rotulo?: string;
  nome?: string;
  /** quantos andares: o número que conta e os andares que sobem (o desenho vai de 4 a 30) */
  andares: number;
  /** a palavra embaixo do número (padrão "andares") */
  unidade?: string;
  /** quando o prédio começa a subir e quando o último andar chega (a palavra do número) */
  sobeEm?: number;
  prontoEm?: number;
  /** o aviso do canto (padrão "imagem ilustrativa"; "" tira) */
  aviso?: string;
  /** a cor da cena (padrão a da conta) e a letra do nome e do número */
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const PE = 0.4;
const JANELAS = ["#ffd08a", "#ffbf6b", "#ffe2b0", "#e9a552"] as const;

/** A cidade desfocada atrás: torres com janelas acesas, sorteadas sempre iguais. */
const Cidade: React.FC<{ W: number; H: number; t: number; k: TonsDaCena }> = ({ W, H, t, k }) => {
  const torres = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const perto = i % 3 === 0;
        const w = 70 + sorte(i + 3) * 90;
        const h = H * (perto ? 0.34 + sorte(i + 9) * 0.34 : 0.16 + sorte(i + 9) * 0.24);
        const x = -760 + (i / 30) * 2440 + (sorte(i + 21) - 0.5) * 60;
        const luzes: string[] = ["", "", "", ""];
        for (let a = 0; a < Math.floor(w / 22); a++)
          for (let b = 0; b < Math.floor(h / 30); b++) {
            const s = sorte(i * 97 + a * 13.7 + b * 5.3);
            if (s < 0.34) luzes[Math.floor(s * 997) % 4] += `M${(x + 8 + a * 22).toFixed(0)} ${(H - h + 12 + b * 30).toFixed(0)}h10v13h-10z`;
          }
        return { x, w, h, perto, luzes };
      }),
    [H],
  );
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "blur(5px)" }}>
      <g transform={`translate(${(-t * 2.4).toFixed(2)} 0)`}>
        {torres.map((q, i) => (
          <g key={i} opacity={q.perto ? 0.95 : 0.6}>
            <rect x={q.x} y={H - q.h} width={q.w} height={q.h + 900} fill={q.perto ? mix(k.base, "#0d1222", 0.86) : mix(k.base, "#151b31", 0.82)} />
            {q.luzes.map((d, n) => (
              <path key={n} d={d} fill={JANELAS[n]} opacity={0.62} />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
};

const Faces: React.FC<{ faces: Face[] }> = ({ faces }) => (
  <>
    {faces.map((f, i) => (
      <path key={i} d={f.d} fill={f.cor} stroke={f.cor} strokeWidth={0.7} strokeLinejoin="round" />
    ))}
  </>
);

/** As janelas acesas das duas faces que se veem de um andar, uma cor por desenho. */
const janelas = (ver: Olhar, andar: number, y: number, giro: number) => {
  const R = 0.9;
  const feitas: string[] = ["", "", "", ""];
  const lados = [0, 1, 2, 3].filter(l => {
    // a face aponta para quem olha?
    const a = (l * Math.PI) / 2 + giro;
    return Math.cos(a) > 0.04;
  });
  for (const l of lados) {
    const [c, s] = [Math.cos((l * Math.PI) / 2), Math.sin((l * Math.PI) / 2)];
    const p = (u: number, v: number) => ver(u * c + R * s, v, -u * s + R * c);
    for (let j = 0; j < 8; j++) {
      const luz = sorte(andar * 31 + l * 7 + j * 3.3);
      if (luz > 0.8) continue;
      const u0 = -0.72 + j * 0.185;
      feitas[Math.floor(luz * 991) % 4] += traco([p(u0, y + 0.1), p(u0, y + 0.31), p(u0 + 0.115, y + 0.31), p(u0 + 0.115, y + 0.1)]);
    }
  }
  return feitas;
};

const Torre: React.FC<{ W: number; H: number; t: number; n: number; de: number; ate: number; em: number; k: TonsDaCena }> = ({ W, H, t, n, de, ate, em, k }) => {
  const giro = 0.62 + (t - em) * 0.075;
  const alto = n * PE;
  // a câmera se afasta o bastante para o prédio inteiro caber, do térreo à cobertura
  const dist = Math.max(13, (alto + 3) * 1.86 * Math.max(1, 800 / H + 0.06));
  const ver = olhar({ giro, sobe: 0.27, dist, alvo: [0, alto * 0.5 + 0.1, 0], fov: 34, w: W, h: H, cx: W * 0.69, cy: H * 0.52 });
  const feitos = n * (1 - (1 - Math.max(0, Math.min(1, (t - de) / Math.max(0.2, ate - de)))) ** 1.7);
  const topo = pousa(t, ate, 0.5);
  const linhas = chega(t, em + 0.3, 0.6) * (1 - chega(t, ate, 0.4));
  const caixa = (y: number, w: number, h: number, cor: string, emCima?: string) => bloco(ver, { x: 0, z: 0, y, w, d: w, h, cor }, emCima);
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <ellipse cx={ver(0, 0, 0)[0]} cy={ver(0, 0, 0)[1] + 6} rx={(ver(2.9, 0, 0)[0] - ver(-2.9, 0, 0)[0]) / 2 || 200} ry={60} fill="#000000" opacity={0.35} style={{ filter: "blur(16px)" }} />
      <Faces faces={caixa(-0.12, 4, 0.12, "#2a2f3f")} />
      <path d={traco([ver(-1.3, 0.01, 1.72), ver(1.3, 0.01, 1.72), ver(1.3, 0.01, 1.3), ver(-1.3, 0.01, 1.3)])} fill="#ffcf8a" opacity={0.85} />
      {/* o que ainda vai subir: a linha fina de cada andar */}
      {linhas > 0 && (
        <g fill="none" stroke={k.fio} strokeWidth={1.3} opacity={0.42 * linhas}>
          {Array.from({ length: n + 1 }, (_, i) => i).filter(i => i >= Math.floor(feitos)).map(i => (
            <path key={i} d={traco([ver(-1.08, i * PE, 1.08), ver(1.08, i * PE, 1.08), ver(1.08, i * PE, -1.08), ver(-1.08, i * PE, -1.08)])} />
          ))}
          {[[-1.08, 1.08], [1.08, 1.08], [1.08, -1.08], [-1.08, -1.08]].map(([x, z], i) => (
            <path key={`v${i}`} d={traco([ver(x!, feitos * PE, z!), ver(x!, alto, z!)])} />
          ))}
        </g>
      )}
      {Array.from({ length: n }, (_, i) => {
        const p = Math.max(0, Math.min(1, feitos - i));
        if (p <= 0) return null;
        const q = 1 - (1 - p) ** 3;
        const y = i * PE + (1 - q) * 0.7;
        const z = 0.86 + 0.14 * q;
        return (
          <g key={i} opacity={Math.min(1, q * 1.6)}>
            <Faces faces={caixa(y, 2.26 * z, 0.085, "#b9a78f")} />
            <Faces faces={caixa(y + 0.085, 1.8 * z, PE - 0.085, "#4b3b2c")} />
            {janelas(ver, i, y, giro).map((d, c) => (
              <path key={c} d={d} fill={JANELAS[c]} opacity={0.3 + 0.7 * q} />
            ))}
            {[[-1, -1], [-1, 1], [1, -1], [1, 1]]
              .map(([a, b]) => ({ x: a! * 0.98 * z, z: b! * 0.98 * z }))
              .sort((a, b) => ver(b.x, y, b.z)[2] - ver(a.x, y, a.z)[2])
              .slice(1)
              .map((s, c) => (
                <Faces key={c} faces={bloco(ver, { ...s, y: y + 0.085, w: 0.13, d: 0.13, h: PE - 0.085, cor: "#8f7c66" })} />
              ))}
          </g>
        );
      })}
      {topo > 0 && (
        <g opacity={Math.min(1, topo * 2)}>
          <Faces faces={caixa(alto + (1 - Math.min(1, topo)) * 0.6, 2.34, 0.1, "#c6b59c")} />
          <Faces faces={caixa(alto + 0.1 + (1 - Math.min(1, topo)) * 0.8, 1.35, 0.3, "#8a6a46", "#c6b59c")} />
          <Faces faces={caixa(alto + 0.4 + (1 - Math.min(1, topo)) * 1, 1.7, 0.07, "#e7dccb")} />
        </g>
      )}
      {/* os jardins do térreo, na frente */}
      {Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * Math.PI * 2, i }))
        .map(({ a, i }) => ({ p: ver(Math.cos(a) * 1.76, 0.17, Math.sin(a) * 1.76), i }))
        .filter(({ p }) => p[2] < ver(0, 0, 0)[2])
        .map(({ p, i }) => {
          const r = ((0.17 + sorte(i) * 0.08) * (H / 2 / Math.tan((34 * Math.PI) / 360))) / p[2];
          return (
            <g key={i}>
              <circle cx={p[0]} cy={p[1]} r={r} fill="#234a30" />
              <circle cx={p[0] - r * 0.25} cy={p[1] - r * 0.3} r={r * 0.6} fill="#3b7048" />
            </g>
          );
        })}
    </svg>
  );
};

export const Predio: React.FC<PredioProps> = ({ em, ate, lado, forma, rotulo, nome, andares, unidade = "andares", sobeEm, prontoEm, aviso = "imagem ilustrativa", cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const alvo = Number.isFinite(andares) ? Math.max(1, Math.round(andares)) : 1;
  const n = Math.max(4, Math.min(30, alvo));
  const de = sobeEm ?? em + 0.6;
  const fim = Math.max(de + 0.4, prontoEm ?? de + 1.8);
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => (
        <>
          <Cidade W={W} H={H} t={t - em} k={k} />
          <div style={{ position: "absolute", inset: -900, background: `linear-gradient(180deg, ${k.chao} 900px, transparent 1270px), linear-gradient(0deg, ${k.chao} 420px, transparent 960px), linear-gradient(90deg, transparent calc(50% - 110px), ${k.chao} calc(50% - 10px), transparent calc(50% + 130px))`, opacity: 0.85 }} />
          <Torre W={W} H={H} t={t} n={n} de={de} ate={fim} em={em} k={k} />
          <Cabecalho t={t} em={em} rotulo={rotulo} nome={nome} k={k} letra={letra} largura={440} />
          <div style={{ position: "absolute", left: 52, top: H * 0.36 }}>
            <NumeroDaCena t={t} em={de - 0.15} de={de} ate={fim} valor={alvo} embaixo={unidade} k={k} letra={letra} corpo={alvo > 99 ? 132 : 176} />
          </div>
          <Aviso t={t} em={em} texto={aviso} cor={k.suave} ponto={k.fio} style={{ right: undefined, left: 52, top: H - 72 }} />
        </>
      )}
    </Cenario>
  );
};
