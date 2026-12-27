import { useMemo } from "react";
import { alpha, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Cenario, letraDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { chega, meio, milhar, pousa } from "../escuro";
import { mapaDe, nomeDoPais } from "../pais/contornos";
import { alturaDoTitulo, itensDaCena, seg, TituloDaCena } from "../titulo_da_cena";

/* CIDADES LIGADAS (2026-12-27): o contorno de verdade de um país, um arco que sai da cidade de origem para cada cidade
   dita, e a soma no alto que cresce a cada chegada. A soma sai dos números das cidades: nunca discorda deles. */

type Cidade = { cidade: string; lat: number; lon: number; valor?: number; em?: number };
export type ConexoesProps = TelaBase & {
  forma?: FormaDaCena;
  /** o código do país em duas letras */
  pais: string;
  rotulo?: string;
  /** o que a soma conta ("pacientes") e a linha embaixo (sem ela, o nome do país) */
  unidade?: string;
  embaixo?: string;
  /** de onde os arcos saem */
  origem?: Partial<Cidade>;
  itens: Partial<Cidade>[];
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const noMapa = (c?: Partial<Cidade>): c is Cidade => !!c && typeof c.cidade === "string" && !!c.cidade && Number.isFinite(c.lat) && Number.isFinite(c.lon) && Math.abs(c.lat!) <= 90 && Math.abs(c.lon!) <= 180;
type Quadro = { x: number; y: number; w: number; h: number };
const cruza = (a: Quadro, b: Quadro) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const CORPO = 31;

export const Conexoes: React.FC<ConexoesProps> = ({ em, ate, lado, forma, pais, rotulo, unidade, embaixo, origem, itens, cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const mapa = useMemo(() => mapaDe(String(pais ?? "")), [pais]);
  const destinos = itensDaCena(itens, 8).filter(noMapa);
  const base = noMapa(origem) ? origem : undefined;
  const partida = seg(base?.em, em + 0.45);
  // cada arco CHEGA na palavra da cidade
  const chegadas = destinos.map((d, i) => seg(d.em, partida + 0.55 + i * 0.42));
  const conta = [base, ...destinos].some(d => Number.isFinite(d?.valor));
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        if (!mapa) return null;
        const pontos = [...(base ? [base] : []), ...destinos].map(d => mapa.ponto(d.lon, d.lat));
        const alto = conta ? 262 : alturaDoTitulo({ rotulo, nome: embaixo ?? nomeDoPais(pais), largura: W - 104, corpo: 64 });
        const area = { x: 40, y: alto + 20, w: W - 80, h: H - alto - 56 };
        // o país inteiro; com as cidades todas num canto dele, a câmera já nasce mais perto
        const { caixa } = mapa;
        let foco: Quadro = caixa;
        if (pontos.length > 1) {
          const [xs, ys] = [pontos.map(p => p[0]), pontos.map(p => p[1])];
          const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
          if (w < caixa.w * 0.36 && h < caixa.h * 0.36) {
            const [fw, fh] = [Math.max(w * 1.7, caixa.w * 0.3), Math.max(h * 1.6, caixa.h * 0.3)];
            foco = { x: Math.min(...xs) + w / 2 - fw / 2, y: Math.min(...ys) + h / 2 - fh / 2, w: fw, h: fh };
          }
        }
        const perto = foco !== caixa;
        const z = Math.min(area.w / foco.w, area.h / foco.h);
        const [mx, my] = [area.x + area.w / 2 - (foco.x + foco.w / 2) * z, area.y + area.h / 2 - (foco.y + foco.h / 2) * z];
        const na = (c: Cidade): [number, number] => { const [x, y] = mapa.ponto(c.lon, c.lat); return [mx + x * z, my + y * z]; };
        const o = base ? na(base) : undefined;
        const lugares = destinos.map(na);
        // cada nome no primeiro lado livre: longe da origem, sem cobrir outro nome nem outro ponto
        const ocupados: Quadro[] = [...(o ? [o] : []), ...lugares].map(([x, y]) => ({ x: x - 13, y: y - 13, w: 26, h: 26 }));
        const rotular = (c: Cidade, [x, y]: [number, number], esquerda: boolean) => {
          const w = c.cidade.length * CORPO * 0.56 + 6, h = CORPO * 1.25;
          const [d, e] = [{ x: x + 20, y: y - h / 2, w, h }, { x: x - 20 - w, y: y - h / 2, w, h }];
          const opcoes = [...(esquerda ? [e, d] : [d, e]), { x: x - w / 2, y: y - 18 - h, w, h }, { x: x - w / 2, y: y + 18, w, h }];
          const cabe = opcoes.find(q => q.x > 8 && q.x + q.w < W - 8 && !ocupados.some(b => cruza(q, b))) ?? opcoes.find(q => q.x > 8 && q.x + q.w < W - 8) ?? d;
          ocupados.push(cabe);
          return cabe;
        };
        const nomeDaOrigem = base && o ? rotular(base, o, lugares.filter(p => p[0] > o[0]).length >= lugares.length / 2) : undefined;
        const nomes = destinos.map((d, i) => rotular(d, lugares[i]!, !!o && lugares[i]![0] < o[0]));
        const soma = [base, ...destinos].reduce((s, d, i) => s + (Number.isFinite(d?.valor) ? d!.valor! * chega(t, (base ? [partida, ...chegadas] : [em, ...chegadas])[i]! - 0.1, 0.35) : 0), 0);
        const surge = chega(t, em + 0.05, 0.5);
        const nome = (c: Cidade, q: Quadro, p: number, id: string) =>
          p > 0 && (
            <div key={id} style={{ position: "absolute", left: q.x, top: q.y, width: q.w, textAlign: "center", opacity: Math.min(1, p * 1.4) }}>
              <Pedaco id={id}>
                <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: CORPO, lineHeight: 1.25, color: k.texto, whiteSpace: "nowrap", textShadow: `0 0 12px ${k.chao}, 0 0 5px ${k.chao}` }}>{c.cidade}</div>
              </Pedaco>
            </div>
          );
        const esconde = perto ? `linear-gradient(180deg, transparent ${alto - 30}px, #000 ${alto + 70}px, #000 ${H - 60}px, transparent ${H}px)` : undefined;
        return (
          <>
            <div style={{ position: "absolute", left: W / 2 - 520, top: alto - 120, width: 1040, height: H - alto + 160, background: `radial-gradient(50% 50% at 50% 50%, ${alpha(k.base, 0.34)} 0%, ${alpha(k.base, 0)} 100%)` }} />
            <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "hidden", opacity: surge, WebkitMaskImage: esconde, maskImage: esconde }}>
              <g transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)}) scale(${(z * (0.96 + 0.04 * surge)).toFixed(4)})`}>
                {perto && <path d={mapa.outros} fill={mix(k.chao2, k.base, 0.08)} />}
                <path d={mapa.pais} fill={mix(k.chao2, k.base, 0.36)} stroke={alpha(k.fio, 0.5)} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
              </g>
            </svg>
            <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              {o &&
                lugares.map(([x, y], i) => {
                  const corre = meio(t, chegadas[i]! - 0.36, 0.36);
                  if (corre <= 0) return null;
                  const [dx, dy] = [x - o[0], y - o[1]];
                  const vira = (dx < 0 ? 1 : -1) * 0.2;
                  const d = `M${o[0].toFixed(1)} ${o[1].toFixed(1)}Q${(o[0] + dx / 2 - dy * vira).toFixed(1)} ${(o[1] + dy / 2 + dx * vira).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  return (
                    <g key={i} fill="none" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - corre}>
                      <path d={d} pathLength={1} stroke={alpha(k.fio, 0.28)} strokeWidth={11} />
                      <path d={d} pathLength={1} stroke={k.fio} strokeWidth={4} />
                    </g>
                  );
                })}
              {lugares.map(([x, y], i) => {
                const p = pousa(t, chegadas[i]!, 0.4);
                const onda = (t - chegadas[i]!) / 0.7;
                return p <= 0 ? null : (
                  <g key={i}>
                    {onda < 1 && <circle cx={x} cy={y} r={10 + 34 * onda} fill="none" stroke={k.texto} strokeWidth={3} opacity={0.6 * (1 - onda)} />}
                    <circle cx={x} cy={y} r={9 * p} fill={k.texto} />
                  </g>
                );
              })}
              {o && <circle cx={o[0]} cy={o[1]} r={11 * pousa(t, partida - 0.15, 0.4)} fill={k.fio} stroke={k.chao} strokeWidth={3} />}
            </svg>
            {base && nomeDaOrigem && nome(base, nomeDaOrigem, chega(t, partida - 0.1, 0.3), "origem.cidade")}
            {destinos.map((d, i) => nome(d, nomes[i]!, chega(t, chegadas[i]!, 0.25), `itens.${itens.indexOf(d)}`))}
            {conta ? (
              <div style={{ position: "absolute", left: 0, right: 0, top: 44, textAlign: "center" }}>
                {rotulo && <Pedaco id="rotulo"><div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 25, letterSpacing: ".2em", textTransform: "uppercase", color: k.fio, opacity: surge }}>{rotulo}</div></Pedaco>}
                <Pedaco id="@numero">
                  <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 14, fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: 134, lineHeight: 1.06, letterSpacing: "-.03em", color: k.texto, fontVariantNumeric: "lining-nums tabular-nums", opacity: surge }}>
                    {milhar(soma)}
                    {unidade && <span style={{ fontFamily: fonts.text, fontSize: 46, letterSpacing: 0 }}>{unidade}</span>}
                  </div>
                </Pedaco>
                <Pedaco id="embaixo"><div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 30, color: k.suave, opacity: surge }}>{embaixo ?? nomeDoPais(pais)}</div></Pedaco>
              </div>
            ) : (
              <TituloDaCena t={t} em={em} rotulo={rotulo} nome={embaixo ?? nomeDoPais(pais)} k={k} letra={letra} largura={W - 104} corpo={64} centro idDoNome="embaixo" />
            )}
          </>
        );
      }}
    </Cenario>
  );
};
