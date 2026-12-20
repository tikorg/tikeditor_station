import { useMemo } from "react";
import { fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Aviso, Cabecalho, Cenario, NumeroDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { chega, meio, pousa } from "../escuro";
import { olhar, sorte, traco, type Olhar } from "../espaco";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";

/* MAPA (2026-12-20): um mapa de ruas inclinado, um pino que finca no lugar e o caminho que se desenha pelas ruas até
   o destino, com os minutos contando junto. As quadras são sorteadas (sempre as mesmas): não é o mapa de lugar
   nenhum, e por isso o `aviso`. Desenhado com contas (`espaco.ts`), sem serviço de mapa e sem internet. */

export type MapaProps = TelaBase & {
  /** "cartao" (padrão): um painel; "cheia": o quadro inteiro */
  forma?: FormaDaCena;
  /** a linha pequena e o nome no alto */
  rotulo?: string;
  nome?: string;
  /** o número que conta enquanto o caminho se desenha (os minutos) e a unidade (padrão "min") */
  tempo?: number;
  unidade?: string;
  /** quando o pino finca, quando o caminho começa e quando chega */
  pinoEm?: number;
  rotaEm?: number;
  chegaEm?: number;
  /** a placa do destino ("Metrô") e o ícone dela (padrão: local) */
  destino?: string;
  icone?: IconeDaBiblioteca;
  /** as duas ruas escritas no mapa (opcional) */
  rua?: string;
  travessa?: string;
  aviso?: string;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

/** O caminho, do pino ao destino, pelas ruas (na unidade do mapa). */
const CAMINHO = [[0.56, 0.52], [0.56, 1.09], [-0.72, 1.09], [-0.72, 2.27], [-2.0, 2.27]] as const;

type Quadra = { x0: number; z0: number; x1: number; z1: number; tom: number };
const quadras = (): Quadra[] => {
  const r: Quadra[] = [];
  const poe = (x: number, z: number, w: number, d: number, tom: number) => r.push({ x0: x, z0: z, x1: x + w, z1: z + d, tom });
  for (let i = -13; i < 14; i++)
    for (let j = -12; j < 12; j++) {
      const n = i * 40 + j;
      const x = i * 1.28;
      const z = j * 1.18;
      if ((i === 0 && j === -2) || (i === -4 && j === 3) || (i === 5 && j === -5)) {
        poe(x, z, 1.12, 1.02, 4);
        continue;
      }
      const tom = (k: number) => Math.floor(sorte(n * 3.3 + k) * 4);
      if (sorte(n) > 0.45) {
        const m = 0.35 + sorte(n + 5) * 0.3;
        poe(x, z, 1.12 * m - 0.04, 1.02, tom(0));
        poe(x + 1.12 * m + 0.04, z, 1.12 * (1 - m) - 0.04, 1.02, tom(1));
      } else {
        poe(x, z, 1.12, 0.62, tom(2));
        poe(x, z + 0.68, 1.12, 0.34, tom(3));
      }
    }
  return r;
};

/** Um texto deitado no mapa: a matriz que leva um pedaço plano do chão para a tela. */
const deitado = (ver: Olhar, x: number, z: number, vira = false) => {
  const o = ver(x, 0, z);
  const e = 0.01;
  const dx = vira ? ver(x, 0, z - e) : ver(x + e, 0, z);
  const dz = vira ? ver(x + e, 0, z) : ver(x, 0, z + e);
  // 1 unidade do texto = 1/100 do mapa
  return `matrix(${[dx[0] - o[0], dx[1] - o[1], dz[0] - o[0], dz[1] - o[1], o[0], o[1]].map(n => n.toFixed(4)).join(" ")})`;
};

export const Mapa: React.FC<MapaProps> = ({ em, ate, lado, forma, rotulo, nome, tempo, unidade = "min", pinoEm, rotaEm, chegaEm, destino, icone, rua, travessa, aviso = "mapa ilustrativo", cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const todas = useMemo(quadras, []);
  const pino = pinoEm ?? em + 0.5;
  const rota = Math.max(pino + 0.3, rotaEm ?? pino + 0.8);
  const fim = Math.max(rota + 0.4, chegaEm ?? rota + 1.4);
  const tons = [0.86, 0.8, 0.9, 0.73].map(p => mix(k.base, "#101730", p));
  const temTempo = Number.isFinite(tempo) && tempo! > 0;
  const ic = icone && Object.hasOwn(ICONES, icone) ? icone : "local";
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H, cheia }) => {
        // a câmera começa perto do pino e abre até caber o caminho inteiro
        const abre = meio(t, rota - 0.3, Math.max(1.2, fim - rota + 0.4));
        const ver = olhar({ giro: -0.16 - 0.02 * Math.sin(t * 0.35), sobe: 1.02, dist: 8.6 + 2.2 * abre - 0.05 * (t - em), alvo: [0.2 - 0.85 * abre, 0, 0.35 + 1.15 * abre], fov: 36, w: W, h: H, cx: W * 0.64, cy: H * 0.53 });
        const desenho = ["", "", "", "", ""];
        for (const q of todas) {
          const m = ver((q.x0 + q.x1) / 2, 0, (q.z0 + q.z1) / 2);
          if (m[0] < -760 || m[0] > W + 760 || m[1] < -260 || m[1] > H + 260) continue;
          desenho[q.tom] += traco([ver(q.x0, 0, q.z1), ver(q.x0, 0, q.z0), ver(q.x1, 0, q.z0), ver(q.x1, 0, q.z1)]);
        }
        const faixa = (x0: number, z0: number, x1: number, z1: number) => traco([ver(x0, 0, z1), ver(x0, 0, z0), ver(x1, 0, z0), ver(x1, 0, z1)]);
        const trechos = CAMINHO.slice(1).map((q, i) => Math.hypot(q[0] - CAMINHO[i]![0], q[1] - CAMINHO[i]![1]));
        const total = trechos.reduce((a, b) => a + b, 0);
        const kr = meio(t, rota, fim - rota);
        let falta = kr * total;
        const pts = [ver(CAMINHO[0][0], 0, CAMINHO[0][1])];
        trechos.forEach((c, i) => {
          if (falta <= 0) return;
          const f = Math.min(1, falta / c);
          pts.push(ver(CAMINHO[i]![0] + (CAMINHO[i + 1]![0] - CAMINHO[i]![0]) * f, 0, CAMINHO[i]![1] + (CAMINHO[i + 1]![1] - CAMINHO[i]![1]) * f));
          falta -= c;
        });
        const linha = `M${pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}`;
        const ponta = pts[pts.length - 1]!;
        const kp = pousa(t, pino, 0.5);
        const [px, py] = ver(CAMINHO[0][0], 0, CAMINHO[0][1]);
        const [cx, cy] = ver(CAMINHO[4][0], 0, CAMINHO[4][1]);
        const pulso = ((t - em) * 0.8) % 1;
        const kd = pousa(t, fim - 0.05, 0.45);
        const roda = (r: number) => `translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(1 .84)`;
        return (
          <>
            <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: chega(t, em, 0.5) }}>
              <rect x={-900} y={-400} width={W + 1800} height={H + 800} fill={mix(k.base, "#090d1c", 0.93)} />
              {desenho.map((d, i) => (
                <path key={i} d={d} fill={i === 4 ? "#1a463c" : tons[i]} />
              ))}
              <path d={faixa(-0.8, -15, -0.64, 15) + faixa(-17, 1.02, 18, 1.18)} fill={mix(k.base, "#33406f", 0.62)} opacity={0.8} />
              {kr > 0 && (
                <g fill="none" stroke={k.fio} strokeLinejoin="round" strokeLinecap="round">
                  <path d={linha} strokeWidth={30} opacity={0.18} />
                  <path d={linha} strokeWidth={10} />
                </g>
              )}
              {kr > 0 && kr < 1 && <circle cx={ponta[0]} cy={ponta[1]} r={13} fill="#ffffff" />}
              {kp > 0 && (
                <g transform={roda(1)}>
                  <circle r={30 + pulso * 74} fill="none" stroke={k.fio} strokeWidth={3} opacity={(1 - pulso) * 0.6} />
                  <circle r={44 * Math.min(1, kp)} fill={k.fio} fillOpacity={0.18} stroke={k.fio} strokeWidth={2.4} />
                </g>
              )}
            </svg>
            <div style={{ position: "absolute", inset: "-900px", background: `radial-gradient(620px ${cheia ? 860 : 560}px at calc(900px + (100% - 1800px) * .58) calc(900px + (100% - 1800px) * .48), transparent 40%, rgba(5,7,14,.78) 100%)` }} />
            <div style={{ position: "absolute", left: -900, top: -900, bottom: -900, width: 900 + W * 0.5, background: `linear-gradient(90deg, ${k.chao} 62%, transparent)`, opacity: 0.86 }} />
            <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: chega(t, em + 0.3, 0.5) }}>
              {travessa && (
                <text transform={deitado(ver, -0.655, -0.15, true)} fontSize={11.5} letterSpacing={1.4} fontWeight={700} fill="#c3cdee" opacity={0.9} style={{ fontFamily: fonts.text, textTransform: "uppercase" }}>
                  {travessa}
                </text>
              )}
              {rua && (
                <text transform={deitado(ver, 0.78, 1.145)} fontSize={11.5} letterSpacing={1.4} fontWeight={700} fill="#c3cdee" opacity={0.9} style={{ fontFamily: fonts.text, textTransform: "uppercase" }}>
                  {rua}
                </text>
              )}
            </svg>
            {kp > 0 && (
              <div style={{ position: "absolute", left: px, top: py - (1 - Math.min(1, kp)) * 240, transform: "translate(-50%, -100%)", opacity: Math.min(1, kp * 2) }}>
                <svg width={112} height={144} viewBox="0 0 60 77" style={{ display: "block", filter: "drop-shadow(0 14px 18px rgba(0,0,0,.45))" }}>
                  <path d="M30 76C30 76 57 45 57 28A27 27 0 1 0 3 28C3 45 30 76 30 76Z" fill={k.fio} />
                  <path d="M30 76C30 76 57 45 57 28A27 27 0 0 0 30 1Z" fill="#000000" opacity={0.14} />
                  <circle cx="30" cy="28" r="11" fill={mix(k.base, "#05060d", 0.85)} />
                </svg>
              </div>
            )}
            {destino && kd > 0 && (
              <div style={{ position: "absolute", left: cx, top: cy, transformOrigin: "36px 50%", transform: `translate(-36px, -50%) scale(${kd.toFixed(3)})` }}>
                <Pedaco id="destino">
                  <div style={{ display: "flex", alignItems: "center", gap: 14, background: mix(k.base, "#0a1026", 0.8), borderRadius: 20, padding: "11px 24px 11px 12px", boxShadow: `inset 0 0 0 2px ${k.fio}, 0 14px 36px rgba(0,0,0,.5)`, whiteSpace: "nowrap" }}>
                    <span style={{ width: 50, height: 50, borderRadius: 13, background: k.fio, display: "grid", placeItems: "center" }}>
                      <Icone nome={ic} tamanho={31} cor={mix(k.base, "#05060d", 0.85)} traco={2.4} />
                    </span>
                    <span style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 31, color: "#f2f5ff" }}>{destino}</span>
                  </div>
                </Pedaco>
              </div>
            )}
            <Cabecalho t={t} em={em} rotulo={rotulo} nome={nome} k={k} letra={letra} />
            {temTempo && (
              <div style={{ position: "absolute", left: 52, top: H * 0.34 }}>
                <NumeroDaCena t={t} em={rota - 0.15} de={rota} ate={fim} valor={tempo!} unidade={unidade} k={k} letra={letra} corpo={tempo! > 99 ? 132 : 176} />
              </div>
            )}
            <Aviso t={t} em={em} texto={aviso} cor={k.suave} ponto={k.fio} />
          </>
        );
      }}
    </Cenario>
  );
};
