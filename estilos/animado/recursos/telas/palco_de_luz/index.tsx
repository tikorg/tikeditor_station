import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { alpha, c, FPS, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { atrasa, entre, Foco, Mira, Onda, Poeira, pulos } from "../direcao";
import { sorte } from "../espaco";
import { ICONES } from "../icones";
import { hex, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { segue, type Passo } from "../transforma";
import { COLUNAS, contando, erros, escreve, espaca, linhaDe, LINHAS, outra, prepara, type Cena, type Dados, type Jeito, type Pronto, type Topico } from "./conta";
import { Ao, apaga, Corpo } from "./objeto";

/* O PALCO: um chão escuro, uma luz, e UM objeto que atravessa o filme. A cada frase ele VIRA outra coisa: os mil pontos, a medida,
   os cartões, o corte, a quantidade, o gráfico, a palavra do fim. O objeto vem em `objeto` (o desenho DESTE pedido) e as cenas são peças
   soltas, na ordem de quem escreve: um jeito novo é uma função em `CENAS` e o mínimo dele em `conta.ts`.
   Quem apresenta (a gravação, o clone, um boneco 3D) é a camada de BAIXO: nas janelas de `quem` o palco encolhe, sobe e abre a
   parte de baixo do quadro (deitado, a direita). Sem `quem`, ninguém aparece. Medidas em px de um quadro de lado menor 1080. */

export type PalcoDeLuzProps = TelaBase & Dados & { marca?: string; letra?: FonteDaMarca; lingua?: string };

const NOITE = "#0f1114";
const LUZ = "#f1ede4";
const NUNCA = 1e9;
const semNulos = (v: unknown): unknown => (Array.isArray(v) ? v.map(semNulos) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null).map(([k, x]) => [k, semNulos(x)])) : v);
/** O corpo da letra em que `texto`, na largura do palco, cabe: até `maior`. */
const cabe = (texto: string, maior: number) => Math.min(maior, 902 / (0.58 * Math.max(1, texto.length)));
type P = { o: Pronto; bater: (s: number) => number; t: number; em: number; ate: number; cena: Cena; cor: string; mono: string; pilha: string; lingua: string };
/** Entra crescendo de leve, sai encolhendo: ninguém aparece de um quadro para o outro. */
const vez = (t: number, em: number, ate: number) => ({ a: entre(t, em, em + 0.28, "saida") * (1 - entre(t, ate - 0.16, ate + 0.04, "entrada")), s: 0.93 + 0.07 * entre(t, em, em + 0.5, "saida") - 0.05 * entre(t, ate - 0.16, ate + 0.04, "entrada") });
const mola = (u: number) => (u <= 0 ? 0 : 1 - Math.exp(-7 * u) * Math.cos(9 * u));
const Solto: React.FC<{ x?: number; y?: number; s: number; a?: number; gira?: number; children: React.ReactNode }> = ({ x = 0, y = 0, s, a = 1, gira = 0, children }) => <g {...apaga(a)} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${gira.toFixed(2)}) scale(${s.toFixed(4)})`}>{children}</g>;
const Etiqueta: React.FC<{ x: number; y: number; a: number; mono: string; cor?: string; children: string }> = ({ x, y, a, mono, cor, children }) => {
  const l = children.length * 19.8 + 32;
  return <g opacity={clamp01(a)} transform={`translate(${x} ${y}) scale(${(0.8 + 0.2 * a).toFixed(3)})`}><rect x={-l / 2} y={-25} width={l} height={50} rx={8} fill={cor ?? "#1b1e23"} /><text textAnchor="middle" y={10.5} fontFamily={mono} fontSize={32} fontWeight={700} fill={cor ? "#141216" : LUZ}>{children}</text></g>;
};

/** "tum-tum" a cada `cada` segundos, de 0 a 1; sem `cada`, a coisa só respira */
const batida = (cada?: number) => (s: number) => { if (!cada) return 0.22 + 0.22 * Math.sin(s * 1.9); const u = ((((s + 0.5) % cada) + cada) % cada) / cada; return Math.exp(-((u - 0.12) ** 2) / 0.003) + 0.55 * Math.exp(-((u - 0.34) ** 2) / 0.003); };
/** O objeto vivo, com o salto e a cauda que chega depois: `onde` em px da cena. */
const Vivo: React.FC<{ o: Pronto; bater: (s: number) => number; t: number; cor: string; s: number; onde?: (t: number) => { x: number; y: number }; saltos?: [number, number][]; vida?: number; quieto?: boolean } & Partial<React.ComponentProps<typeof Corpo>>> = ({ o, bater, t, cor, s, onde = () => ({ x: 0, y: 0 }), saltos = [], vida = 1, quieto, ...mais }) => {
  const g = pulos(t, saltos);
  const y = (q: number) => onde(q).y + pulos(q, saltos).y * 210 * s;
  const b = quieto ? 0 : bater(t);
  const cauda = (solta: number) => ({ x: (atrasa(q => onde(q).x, t, solta) - onde(t).x) / s, y: (atrasa(y, t, solta) - y(t)) / s - (quieto ? 0 : 5 * atrasa(bater, t, solta * 0.6) * solta) });
  return <g transform={`translate(${onde(t).x.toFixed(2)} ${y(t).toFixed(2)}) scale(${(s * g.sx * (1 + 0.03 * b)).toFixed(4)} ${(s * g.sy * (1 + 0.045 * b)).toFixed(4)})`}><Corpo objeto={o} marca={cor} vida={vida} t={t} bate={b} cauda={cauda} {...mais} /></g>;
};

/* ---- as cenas: cada uma desenha dentro de 900 × 615, com o zero no meio ---- */
const CENAS: Record<Jeito, React.FC<P>> = {
  // metade chapada, metade viva; depois a luz toma tudo
  acende: ({ o, bater, t, em, ate, cena, cor, mono }) => {
    const corte = segue(t, 0, [[cena.aEm ?? NUNCA, 0.5, -330, "expo"]]);
    const v = vez(t, em - 0.3, ate);
    const id = React.useId().replace(/:/g, "");
    return (
      <Solto s={v.s} a={v.a}>
        <defs><clipPath id={`${id}e`}><rect x={-900} y={-700} width={900 + corte} height={1600} /></clipPath><clipPath id={`${id}d`}><rect x={corte} y={-700} width={1400} height={1600} /></clipPath></defs>
        <g clipPath={`url(#${id}e)`}><Vivo o={o} bater={bater} t={t} cor={cor} s={2.35} onde={() => ({ x: 0, y: 8 })} vida={0} quieto /></g>
        <g clipPath={`url(#${id}d)`}><Vivo o={o} bater={bater} t={t} cor={cor} s={2.35} onde={() => ({ x: 0, y: 8 })} saltos={[[(cena.aEm ?? NUNCA) + 0.42, 0.42]]} /></g>
        {corte > -325 && <rect x={corte - 1.5} y={-300} width={3} height={620} fill="#ffffff" opacity={0.85} />}
        {(cena.textos ?? []).slice(0, 2).map((txt, i) => <Etiqueta key={i} x={i ? 325 : -325} y={-246} a={mola(t - em - 0.15 - i * 0.12) * (1 - entre(t, (cena.aEm ?? NUNCA) - 0.05, (cena.aEm ?? NUNCA) + 0.2))} mono={mono} cor={i ? cor : undefined}>{txt}</Etiqueta>)}
      </Solto>
    );
  },
  // o objeto se desfaz em mil pontos, que viram a grade e acendem em onda; o número conta junto
  mil: ({ o, t, em, ate, cena, cor, pilha, lingua }) => {
    const letras = cabe(cena.numero ?? "", 132);
    const [a, b] = [cena.aEm ?? em + 0.5, cena.bEm ?? NUNCA];
    const some = 1 - entre(t, ate - 0.2, ate + 0.02, "entrada");
    const conta = entre(t, em + 0.25, a + 0.25, "freia");
    return (
      <g opacity={some}>
        {o.pontos.map(([x, y], i) => {
          const [col, lin] = [i % COLUNAS, Math.floor(i / COLUNAS)];
          const [gx, gy] = [(col - (COLUNAS - 1) / 2) * 21.4, (lin - (LINHAS - 1) / 2) * 16.6 - 82];
          const p = entre(t, em + 0.25 * sorte(i + 3), em + 0.62 + 0.25 * sorte(i + 3), "expo");
          const longe = Math.hypot(gx, gy + 82) / 460;
          const acende = clamp01((t - em - 0.7 - longe * 0.55) / 0.12);
          const bate = t > b ? Math.exp(-(((t - b) * 1.25 - longe) ** 2) / 0.006) : 0;
          const pisca = Math.max(bate, acende * (0.35 + 0.65 * (sorte(i * 1.7) > 0.72 ? 0.5 + 0.5 * Math.sin(t * 7 + i) : 0)), acende * Math.exp(-(((t - em - 0.75) * 1.4 - longe) ** 2) / 0.01));
          const l = 3.2 + 7.6 * p + 4 * bate;
          const [px, py] = [x * 2.35 + (gx - x * 2.35) * p, y * 2.35 + 8 + (gy - y * 2.35 - 8) * p];
          return <rect key={i} x={px - l / 2} y={py - l / 2} width={l} height={l} rx={2.4} fill={mix(mix(cor, "#14161a", 0.72 * p), mix(cor, "#ffffff", 0.35 + 0.4 * bate), pisca)} />;
        })}
        <text textAnchor="middle" y={262} fontFamily={pilha} fontSize={letras} fontWeight={800} letterSpacing={-0.053 * letras} fill={LUZ} opacity={entre(t, em + 0.2, em + 0.45, "saida")} transform={`translate(0 262) scale(${(1 + 0.07 * Math.max(0, 1 - Math.abs(t - a - 0.28) / 0.14)).toFixed(4)}) translate(0 -262)`} style={{ fontVariantNumeric: "tabular-nums" }}>{contando(cena.numero ?? "", conta, lingua)}</text>
      </g>
    );
  },
  // chapado, ao lado de outra coisa na escala certa; a régua mostra a altura de cada um
  medida: ({ o, bater, t, em, ate, cena, cor, mono }) => {
    const v = vez(t, em, ate);
    const a = cena.aEm ?? em + 0.6;
    const p = entre(t, a - 0.2, a + 0.7, "saida");
    const r = entre(t, a + 0.25, a + 0.75, "saida");
    const { cada, caixa: q } = outra(cena.desenho, ICONES);
    const vezes = cena.vezes ?? 1;
    const [l1, a1, l2, a2] = [o.caixa.x1 - o.caixa.x0, o.caixa.y1 - o.caixa.y0, Math.max(1e-6, q.x1 - q.x0), Math.max(1e-6, q.y1 - q.y0)];
    // a altura do objeto em px: a maior que deixa os dois, na mesma escala, dentro do lado de cada um
    const alt = Math.min(324, 324 / vezes, (370 * a1) / l1, (370 * a2) / (l2 * vezes));
    const [s1, s2, baixo] = [alt / a1, (alt * vezes) / a2, 22 + Math.max(alt, alt * vezes) / 2];
    const x = (s: number) => ({ x: segue(s, 0, [[a - 0.45, 0.6, -215, "expo"]]), y: baixo - o.caixa.y1 * s1 });
    const tetos = [baixo - alt, ...(Math.abs(vezes - 1) > 0.02 ? [baixo - alt * vezes] : [])];
    return (
      <Solto s={v.s} a={v.a}>
        <Vivo o={o} bater={bater} t={t} cor={cor} s={s1} onde={x} vida={0} quieto />
        <Solto x={215 - ((q.x0 + q.x1) / 2) * s2} y={baixo - q.y1 * s2} s={s2} a={clamp01(p * 3)}><Ao cada={cada} p={p} grosso={3.1 / s2} /></Solto>
        <g stroke={LUZ} strokeWidth={2} opacity={r}>
          {[...tetos, baixo].map((y, i) => <g key={i}><line x1={-215 - 200 * r} x2={215 + 200 * r} y1={y} y2={y} strokeDasharray="2 9" strokeLinecap="round" /><circle cx={-215 - 200 * r} cy={y} r={5} fill={LUZ} /><circle cx={215 + 200 * r} cy={y} r={5} fill={LUZ} /></g>)}
          <line x1={0} x2={0} y1={baixo - (baixo - Math.min(...tetos)) * r} y2={baixo} />
        </g>
        {cena.texto && <Etiqueta x={0} y={250} a={mola(t - a - 0.5)} mono={mono} cor={cor}>{cena.texto}</Etiqueta>}
      </Solto>
    );
  },
  // de perto: a luz sobe por ele e as fibras acendem
  camadas: ({ o, bater, t, em, ate, cena, cor }) => {
    const a = cena.aEm ?? em + 1;
    const v = vez(t, em, ate);
    return <Solto s={v.s * segue(t, 1, [[a - 0.5, 1.6, 1.12, "meio"]])} a={v.a}><Vivo o={o} bater={bater} t={t} cor={cor} s={2.3} onde={() => ({ x: 0, y: 34 })} saltos={[[a, 0.4]]} sobe={entre(t, em + 0.1, a - 0.05, "meio")} fibra={entre(t, a - 0.3, a + 0.6, "saida")} /></Solto>;
  },
  // as partes (ou o desenho de cada item) chegam em cartões, um por palavra
  cartoes: ({ o, t, ate, cena, cor, mono }) => {
    const itens = (cena.itens ?? []).slice(0, 4);
    const junta = entre(t, ate - 0.3, ate + 0.05, "entrada");
    const passo = itens.length > 3 ? 218 : 270;
    const larg = passo - 18;
    const postos = itens.map((it, i) => (it.desenho ? outra(it.desenho, ICONES) : { cada: null, caixa: o.partes[i]?.caixa ?? o.caixa }));
    // as partes do mesmo objeto ficam na mesma escala; os desenhos soltos enchem cada um o seu cartão
    const cabeEm = (q: typeof o.caixa) => Math.min((larg * (itens.length > 3 ? 0.54 : 0.68)) / Math.max(1, q.x1 - q.x0), (itens.length > 3 ? 128 : 168) / Math.max(1, q.y1 - q.y0));
    const comum = Math.min(...postos.filter(q => !q.cada).map(q => cabeEm(q.caixa)));
    return (
      <g {...apaga(1 - junta)}>
        {itens.map((it, i) => {
          const u = t - it.em;
          const p = mola(u);
          const x = (i - (itens.length - 1) / 2) * passo * (1 - 0.55 * junta);
          const { cada, caixa: q } = postos[i]!;
          const s = cada ? cabeEm(q) : comum;
          return (
            <Solto key={i} x={x} y={(1 - p) * 120 + Math.sin(t * 1.4 + i) * 3} s={0.86 + 0.14 * p} a={clamp01(u * 7)} gira={(1 - p) * (i - (itens.length - 1) / 2) * 5}>
              <rect x={-larg / 2} y={-140} width={larg} height={280} rx={24} fill={mix(NOITE, "#ffffff", 0.085)} stroke="#ffffff" strokeOpacity={0.09} strokeWidth={1.5} />
              <text x={22 - larg / 2} y={-98} fontFamily={mono} fontSize={Math.min(larg > 220 ? 27 : 23, (larg - 40) / (0.61 * Math.max(1, (it.texto ?? "").length)))} fill={LUZ} opacity={0.9}>{it.texto}</text>
              <g transform={`translate(0 34) scale(${s.toFixed(4)}) translate(${(-(q.x0 + q.x1) / 2).toFixed(2)} ${(-(q.y0 + q.y1) / 2).toFixed(2)})`}>
                {cada ? <g fill="none" stroke={mix(cor, "#ffffff", 0.25)} strokeWidth={5 / s} strokeLinecap="round" strokeLinejoin="round">{cada.map((ts, k) => <path key={k} d={escreve(ts)} />)}</g> : o.partes[i] && <><path d={o.partes[i]!.d} fill={cor} opacity={0.5} style={{ filter: "blur(9px)" }} /><path d={o.partes[i]!.d} fill={mix(cor, "#ffffff", 0.05)} stroke={mix(cor, "#ffffff", 0.6)} strokeWidth={1.2} /></>}
              </g>
            </Solto>
          );
        })}
      </g>
    );
  },
  // aberto: a cada item umas partes acendem, e o que passa por ali corre pelos caminhos. `forte` é o que sai de uma vez
  corte: ({ o, bater, t, em, ate, cena, cor }) => {
    const itens = cena.itens ?? [];
    const v = vez(t, em, ate);
    const luzes = o.partes.map((_, n) => segue(t, 0.12, itens.flatMap((it, i): Passo[] => (it.partes?.includes(n)
      ? [...(it.forte ? [[it.em - 0.6, 0.3, 0.55, "saida"] as Passo, [it.em, 0.1, 1, "saida"] as Passo] : [[it.em - 0.3, 0.25, 1, "saida"] as Passo]), ...(itens[i + 1] && !itens[i + 1]!.partes?.includes(n) ? [[itens[i + 1]!.em - 0.6, 0.25, 0.08, "saida"] as Passo] : [])]
      : []))));
    const fortes = itens.filter(it => it.forte).map(it => it.em);
    const saltos = fortes.map(s => [s, 0.7] as [number, number]);
    const caminhos = useMemo(() => itens.map(it => (it.caminhos ?? []).flatMap(d => o.leva(d)).map(q => espaca(q, 25))), [JSON.stringify(itens), o]);
    return (
      <Solto s={v.s * segue(t, 1, fortes.flatMap((e): Passo[] => [[e - 0.3, 0.3, 0.96, "meio"], [e, 0.45, 1.06, "saida"]]))} a={v.a}>
        <Vivo o={o} bater={bater} t={t} cor={cor} s={2.4} onde={() => ({ x: 0, y: 46 })} saltos={saltos} abre={1} luzes={luzes} quieto />
        <g transform={`translate(0 ${(46 + pulos(t, saltos).y * 504).toFixed(2)}) scale(2.4)`}>
          {itens.map((it, n) => caminhos[n]!.map((pts, c) => Array.from({ length: it.forte ? 23 : 13 }, (_, i) => {
            const k = i * 2 + c;
            const s = it.forte ? it.em + sorte(k * 2.3) * 0.42 : it.em - 0.15 + k * 0.055;
            const u = (t - s) / (it.forte ? 0.75 + 0.4 * sorte(k) : 0.8);
            if (u <= 0 || u >= 1) return null;
            const lado = sorte(k * 5.3 + 1) - 0.5;
            const f = (it.forte ? 1 - (1 - u) ** 2 : u * u * (3 - 2 * u)) * 24;
            const j = Math.min(23, Math.floor(f));
            // as gotas vêm juntas pelo caminho e se abrem na ponta
            const abre = 9 + (it.forte ? 26 * u * u : 14 * (1 - u));
            const [x, y] = [0, 1].map(d => pts[j]![d]! + (pts[j + 1]![d]! - pts[j]![d]!) * (f - j) + lado * (d ? abre * 0.6 : abre));
            return <circle key={`${n}.${c}.${i}`} cx={x} cy={y} r={0.9 + 1.3 * sorte(k * 9.1)} fill={mix(cor, "#ffffff", 0.75)} opacity={Math.min(1, u * 6, (1 - u) * 3)} />;
          })))}
        </g>
        {fortes.map(e => <Onda key={e} t={t} em={e} x={0} y={30} de={150} ate={560} cor={cor} />)}
      </Solto>
    );
  },
  // pouco num copinho; depois as garrafas, uma a uma
  enche: ({ t, em, ate, cena, cor, mono }) => {
    const [a, b] = [cena.aEm ?? em + 1, cena.bEm ?? NUNCA];
    const v = vez(t, em, ate);
    const id = React.useId().replace(/:/g, "");
    const muda = segue(t, 0, [[b - 0.95, 0.55, 1, "expo"]]);
    const vidro = (w: number, h: number, nivel: number, k: number) => {
      const y = h / 2 - 8 - (h - 26) * nivel;
      const onda = Array.from({ length: 21 }, (_, i) => `${(-w / 2 + (w * i) / 20).toFixed(1)} ${(y + Math.sin(i * 0.65 + t * 5 + k) * 3.2 * Math.min(1, nivel * 5)).toFixed(1)}`).join("L");
      return (
        <>
          <clipPath id={`${id}${k}`}><rect x={-w / 2 + 6} y={-h / 2 + 6} width={w - 12} height={h - 12} rx={w * 0.15} /></clipPath>
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.2} fill="#ffffff" fillOpacity={0.045} stroke="#ffffff" strokeOpacity={0.32} strokeWidth={2} />
          {nivel > 0.005 && <g clipPath={`url(#${id}${k})`}><path d={`M${onda}L${w / 2} ${h}L${-w / 2} ${h}Z`} fill={`url(#${id}l)`} /><path d={`M${onda}`} fill="none" stroke={mix(cor, "#ffffff", 0.75)} strokeWidth={3} /></g>}
          <rect x={-w / 2 + 14} y={-h / 2 + 18} width={5} height={h * 0.5} rx={2.5} fill="#ffffff" opacity={0.16} />
        </>
      );
    };
    const cheio = cena.nivel ?? 0.7;
    const nivel = cheio * entre(t, em + 0.3, a + 0.15, "meio");
    const quantos = cena.quantos ?? 5;
    const junto = Math.min(1, 5 / quantos);
    return (
      <Solto s={v.s} a={v.a}>
        <defs><linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(cor, "#ffffff", 0.2)} /><stop offset="1" stopColor={mix(cor, "#08090c", 0.45)} /></linearGradient></defs>
        <Solto x={-330 * muda} y={150 * muda - 20 * (1 - muda)} s={1 - 0.62 * muda} a={1 - 0.45 * muda}>
          {vidro(230, 330, clamp01(nivel), 0)}
          {[0.25, 0.5, 0.75].map(q => <line key={q} x1={74} x2={102} y1={157 - 304 * q} y2={157 - 304 * q} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={2} />)}
          <Etiqueta x={218} y={157 - 304 * cheio} a={mola(t - a - 0.05) * (1 - muda)} mono={mono} cor={cor}>{cena.textos?.[0] ?? ""}</Etiqueta>
        </Solto>
        {Array.from({ length: quantos }, (_, i) => {
          const u = t - b + 0.55 - i * 0.1;
          const p = mola(u);
          return <Solto key={i} x={(i - (quantos - 1) / 2) * 142 * junto + 76} y={(1 - p) * 90 - 10 + 190 * (1 - junto)} s={(0.8 + 0.2 * p) * junto} a={clamp01(u * 7)}><path d="M-24 -196H24V-160H-24Z" fill="#ffffff" fillOpacity={0.05} stroke="#ffffff" strokeOpacity={0.32} strokeWidth={2} />{vidro(116, 320, 0.92 * entre(t, b - 0.1 + i * 0.13, b + 0.35 + i * 0.13, "saida"), i + 1)}</Solto>;
        })}
        <Etiqueta x={76} y={228} a={mola(t - b - 0.35)} mono={mono} cor={cor}>{cena.textos?.[1] ?? ""}</Etiqueta>
      </Solto>
    );
  },
  // uma linha que se risca (os valores do pedido, ou as batidas); um trecho dela acende
  grafico: ({ t, em, ate, cena, cor, mono }) => {
    const [a, b] = [cena.aEm ?? em + 1.2, cena.bEm ?? NUNCA];
    const v = vez(t, em, ate);
    const id = React.useId().replace(/:/g, "");
    const anda = entre(t, em + 0.1, a + 0.2, "meio");
    const pulso = (u: number) => { const f = (d: number, h: number, l: number) => h * Math.exp(-((u - d) ** 2) / l); return [0.24, 0.76].reduce((s, d) => s + f(d - 0.055, -16, 0.00025) + f(d - 0.014, 24, 0.00004) + f(d, -190, 0.00006) + f(d + 0.016, 60, 0.00005) + f(d + 0.075, -30, 0.0005), 0); };
    const y = cena.valores ? linhaDe(cena.valores) : pulso;
    const d = Array.from({ length: 421 }, (_, i) => `${((i / 420 - 0.5) * 860).toFixed(1)} ${y(i / 420).toFixed(1)}`).join("L");
    const luz = entre(t, b - 0.05, b + 0.3, "saida");
    const px = (anda - 0.5) * 860;
    const lado = Math.max(0, 414 - (cena.texto ?? "").length * 9.9);
    const [e, f] = (cena.faixa ?? (cena.valores ? [0.66, 1] : [0.3256, 0.6744])).map(q => (q - 0.5) * 860) as [number, number];
    const trecho = Array.from({ length: 61 }, (_, i) => { const u = (e + (f - e) * luz * (i / 60)) / 860 + 0.5; return `${((u - 0.5) * 860).toFixed(1)} ${(cena.valores ? y(u) : 0).toFixed(1)}`; }).join("L");
    return (
      <Solto s={v.s} a={v.a} y={40}>
        <g stroke="#ffffff" strokeOpacity={0.05}>{Array.from({ length: 13 }, (_, i) => <line key={i} x1={-430 + i * 71.7} x2={-430 + i * 71.7} y1={-250} y2={150} />)}{Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1={-430} x2={430} y1={-250 + i * 66.7} y2={-250 + i * 66.7} />)}</g>
        <clipPath id={id}><rect x={-440} y={-300} width={10 + 860 * anda} height={600} /></clipPath>
        <path clipPath={`url(#${id})`} d={`M${d}`} fill="none" stroke={cor} strokeWidth={13} strokeLinejoin="round" opacity={0.35 * (1 - 0.6 * luz)} style={{ filter: "blur(9px)" }} />
        <path d={`M${d}`} fill="none" stroke={mix(mix(cor, "#ffffff", 0.35), "#3a3c42", 0.55 * luz)} strokeWidth={4.5} strokeLinejoin="round" clipPath={`url(#${id})`} />
        {luz > 0 && <g opacity={luz}><rect x={e} y={-250} width={(f - e) * luz} height={400} fill={cor} opacity={0.13} /><path d={`M${trecho}`} fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /><path d={`M${trecho}`} fill="none" stroke={cor} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" opacity={0.6} style={{ filter: "blur(10px)" }} />{[e, f].map(x => <line key={x} x1={x} x2={x} y1={-250} y2={150} stroke={LUZ} strokeWidth={2} strokeDasharray="2 9" strokeLinecap="round" />)}</g>}
        {anda > 0 && anda < 1 && <circle cx={px} cy={y(anda)} r={9} fill="#ffffff" />}
        <Etiqueta x={cena.valores ? Math.max(-lado, Math.min(lado, (e + f) / 2)) : 0} y={cena.valores ? 196 : -90} a={mola(t - b - 0.35)} mono={mono} cor={cor}>{cena.texto ?? ""}</Etiqueta>
      </Solto>
    );
  },
  // o fecho: ele descansa pequeno, e o número (ou a palavra) da fala enche o palco
  assina: ({ o, bater, t, em, cena, cor, pilha, lingua, mono }) => {
    const a = cena.aEm ?? em + 2;
    const v = vez(t, em, NUNCA);
    const dito = cena.palavra ?? cena.numero ?? "";
    const letras = cabe(dito, 222);
    const vira = entre(t, a - 0.2, a + 0.3, "expo");
    const p = mola((t - a + 0.1) * 1.1);
    return (
      <Solto s={v.s} a={v.a}>
        <Vivo o={o} bater={bater} t={t} cor={cor} s={2.35 - 1.55 * vira} onde={s => ({ x: 0, y: 8 - 220 * entre(s, a - 0.2, a + 0.3, "expo") })} saltos={[[a, 0.3]]} />
        {t > a - 0.1 && <g transform={`translate(0 95) scale(${(0.7 + 0.3 * p).toFixed(4)})`} opacity={clamp01((t - a + 0.1) * 8)}><text textAnchor="middle" fontFamily={pilha} fontSize={letras} fontWeight={800} letterSpacing={(/[a-z$]/i.test(dito) ? -0.03 : -0.0586) * letras} fill={cor} style={{ filter: "blur(22px)" }} opacity={0.55}>{dito}</text><text textAnchor="middle" fontFamily={pilha} fontSize={letras} fontWeight={800} letterSpacing={(/[a-z$]/i.test(dito) ? -0.03 : -0.0586) * letras} fill={mix(cor, "#ffffff", 0.12)}>{dito}</text></g>}
        {cena.texto && <Solto y={215} s={1.45}><Etiqueta x={0} y={0} a={mola(t - a - 0.45)} mono={mono}>{cena.texto}</Etiqueta></Solto>}
      </Solto>
    );
  },
};

export const PalcoDeLuz: React.FC<PalcoDeLuzProps> = ({ em, ate, lado: _lado, marca, letra, lingua: dita, ...resto }) => {
  const lingua = dita ?? "pt-BR";
  // um campo esvaziado no editor (`null`) é um campo que não veio
  const id_ = JSON.stringify(resto);
  const dados = useMemo(() => semNulos(JSON.parse(id_)) as Dados, [id_]);
  const falhas = useMemo(() => erros(dados, em, ate, ICONES, lingua), [dados, em, ate, lingua]);
  if (falhas.length) throw new Error(`palco_de_luz: ${falhas.slice(0, 4).join(" · ")}`);
  const { cenas = [], topicos = [], quem = [] } = dados;
  const objeto = useMemo(() => prepara(dados.objeto!), [dados]);
  const bater = batida(dados.bate);
  const { width, height } = useLayout();
  const t = useCurrentFrame() / FPS;
  const id = React.useId().replace(/:/g, "");
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;
  const pilha = `"${fonteDaMarca(letra ?? "Inter") ?? "Inter"}"`;
  const mono = `"${fonteDaMarca("Space Mono")}"`;
  const prontas = [useLetra(pilha), useLetra(mono)].every(Boolean);
  const cor = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff6a5c";

  /* quem apresenta: o palco abre caminho 0,5 s antes de a pessoa chegar inteira */
  const com = quem.reduce((m, q) => Math.max(m, entre(t, q.em - 0.05, q.em + 0.55, "expo") * (1 - entre(t, q.ate - 0.45, q.ate + 0.15, "expo")), q.em <= em && t < q.em + 0.6 ? 1 : 0), 0);
  const vai = (sem: number, junto: number) => sem + (junto - sem) * com;
  const palco = deitado ? { x: vai(W / 2, 640), y: vai(505, 520), s: vai(0.98, 0.94) } : { x: W / 2, y: vai(885, 715), s: vai(1, 0.6) };

  /* a cena da vez (e a que está saindo) */
  const lista = cenas.map((q, i) => ({ q, de: q.em, fim: cenas[i + 1]?.em ?? ate }));
  const vivas = lista.filter(o => t >= o.de - 0.02 && t < o.fim + 0.05);
  const agoraCena = lista.filter(o => t >= o.de).pop();
  const semLuz = agoraCena && ["medida", "enche", "grafico", "cartoes"].includes(agoraCena.q.jeito);
  const aceso = segue(t, 1, lista.map(o => [o.de, 0.35, ["medida"].includes(o.q.jeito) ? 0.05 : ["enche", "grafico", "cartoes", "mil"].includes(o.q.jeito) ? 0.4 : 1, "saida"] as Passo)) * (0.85 + 0.25 * bater(t));
  const ondas = lista.flatMap(o => (o.q.jeito === "acende" && o.q.aEm ? [o.q.aEm + 0.42] : o.q.jeito === "mil" && o.q.bEm ? [o.q.bEm] : o.q.jeito === "camadas" && o.q.aEm ? [o.q.aEm] : o.q.jeito === "assina" && o.q.aEm ? [o.q.aEm] : []));

  /* as faixas: pequenas, em letra de máquina, só com o palco inteiro */
  const [fx, fl] = deitado ? [W / 2 - 440, 880] : [100, W - 200];
  const fy = deitado ? 876 : 1254;
  const passo = deitado ? 32 : 40;
  const nomeL = deitado ? 190 : 196;
  const larg = fl - nomeL;
  const onde = (s: number) => larg * clamp01((s - em) / Math.max(0.1, ate - em));
  const agora = topicos.reduce((n, o, i) => (t >= o.em ? i : n), -1);
  const traco = (o: Topico, i: number) => {
    const p = clamp01((t - o.em) / Math.max(0.1, o.ate - o.em));
    if (p <= 0) return null;
    const l = onde(o.ate) - onde(o.em) - 6;
    const q = i === agora ? mix(cor, "#ffffff", 0.2) : mix(cor, NOITE, 0.35);
    if (o.desenho === "barra") return <><defs><linearGradient id={`${id}b${i}`}><stop offset="0" stopColor={mix(cor, NOITE, 0.6)} /><stop offset="0.6" stopColor={mix(cor, "#ffffff", 0.7)} /><stop offset="1" stopColor={cor} /></linearGradient></defs><rect y={-3.5} width={l * p} height={7} rx={3.5} fill={`url(#${id}b${i})`} /></>;
    if (o.desenho === "pontos") return Array.from({ length: 4 }, (_, j) => <circle key={j} cx={8 + (j * (l - 16)) / 3} r={6 * mola(p * 6 - j * 1.4)} fill={q} />);
    const d = Array.from({ length: 161 }, (_, j) => { const u = j / 160; const v = (u * 4) % 1; return `${(u * l).toFixed(1)} ${(o.desenho === "pulso" ? (v < 0.36 ? 0 : v < 0.42 ? 9 : v < 0.48 ? -12 : v < 0.54 ? 5 : 0) : -7 * Math.sin(u * 9.4)).toFixed(1)}`; }).join("L");
    return <path d={`M${d}`} fill="none" stroke={q} strokeWidth={2.6} strokeLinejoin="round" pathLength={1} strokeDasharray={`${p.toFixed(4)} 2`} />;
  };
  const faixasEmbaixo = deitado && topicos.length > 0;
  const abreEmbaixo = deitado ? `linear-gradient(to right, #000 ${vai(100, 52)}%, transparent ${vai(130, 64)}%)` : `linear-gradient(to bottom, #000 ${vai(100, 50)}%, transparent ${vai(130, 58)}%)`;

  return (
    <TelaCheia em={em} ate={ate}>
      <div data-medindo={prontas || (letraNaPagina(pilha) && letraNaPagina(mono)) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", color: LUZ }}>
        <div style={{ position: "absolute", inset: 0, WebkitMaskImage: com > 0.001 ? abreEmbaixo : undefined, maskImage: com > 0.001 ? abreEmbaixo : undefined }}>
          <Foco W={W} H={H} cor={NOITE} marca={cor} x={palco.x} y={palco.y} raio={(deitado ? 560 : 620) * palco.s} aceso={aceso} facho={0.85} />
        </div>
        {!semLuz && <Poeira t={t} x={palco.x} y={palco.y} raio={430 * palco.s} aceso={aceso} quantos={40} />}
        {ondas.map(s => <Onda key={s} t={t} em={s} x={palco.x} y={palco.y} de={150 * palco.s} ate={(deitado ? 540 : 600) * palco.s} cor={cor} grosso={6} />)}
        <Mira x={palco.x} y={palco.y} l={900 * palco.s} a={615 * palco.s} cor={alpha("#ffffff", 0.2)} braco={vai(40, 26)} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {/* deitado, os fios compridos somem antes das faixas */}
          {faixasEmbaixo && <defs><linearGradient id={`${id}p`} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={795} y2={862}><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#ffffff" stopOpacity={com} /></linearGradient><mask id={`${id}q`} maskUnits="userSpaceOnUse" x={0} y={-200} width={W} height={H + 400}><rect y={-200} width={W} height={H + 400} fill={`url(#${id}p)`} /></mask></defs>}
          <g mask={faixasEmbaixo ? `url(#${id}q)` : undefined}><g transform={`translate(${palco.x.toFixed(2)} ${palco.y.toFixed(2)}) scale(${palco.s.toFixed(4)})`}>
            {vivas.map(({ q, de, fim }) => { const C = CENAS[q.jeito]; return C ? <C key={de} o={objeto} bater={bater} t={t} em={de} ate={fim} cena={q} cor={cor} mono={mono} pilha={pilha} lingua={lingua} /> : null; })}
          </g></g>
          <g opacity={(1 - com) ** 2}>
            {topicos.map((o, i) => (
              <g key={i} transform={`translate(${fx} ${fy + i * passo})`}>
                <text y={8} fontFamily={mono} fontSize={deitado ? 24 : 29} fontWeight={i === agora ? 700 : 400} fill={LUZ} opacity={i === agora ? 1 : 0.36}>{o.nome}</text>
                <g transform={`translate(${nomeL + onde(o.em)} 0)`}>{traco(o, i)}</g>
              </g>
            ))}
            {topicos.length > 0 && <g transform={`translate(${fx + nomeL + onde(t)} ${fy - 38})`}><line y2={(topicos.length - 1) * passo + 62} stroke="#ffffff" strokeOpacity={0.75} strokeWidth={2} /><circle r={6} fill="#ffffff" /></g>}
          </g>
        </svg>
      </div>
    </TelaCheia>
  );
};
