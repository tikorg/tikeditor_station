import React, { createElement, useContext, useId } from "react";
import { getRemotionEnvironment, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { Shutter } from "../../take";
import { c, fonts, FPS, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { ICONES, ICONES_IDS } from "../icones";
import { hex, larguraDe, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { acaso, anda, copiaEm, duraDaEntrada, erros, passoDas, poseEm, preso, riscoDa, saidaEm, type Forma, type Peca, type Pose } from "./conta";

/* A LINHA VIVA: desenho em linha fina sobre um fundo quieto. Cada peça se risca, foca, cresce, anda, vira outra coisa ou
   voa embora na palavra que a diz, e uma cor só (a da marca) aponta o que importa. O filme é uma lista de peças; uma peça
   pode morar dentro de outra (`dentro`) e anda junto com ela. */

export type LinhaVivaProps = TelaBase & { pecas?: Peca[]; batidas?: { em: number; som?: string }[]; fundo?: string; letra?: FonteDaMarca; marca?: string };

const FUNDOS: Record<string, { chao: string; luz: string; linha: string; brilho: number }> = {
  noite: { chao: "#0d0d0e", luz: "#17171b", linha: "#f7f7f5", brilho: 0.8 },
  papel: { chao: "#f1eee7", luz: "#fbf9f5", linha: "#1b1a19", brilho: 0 },
};
type Mundo = { linha: string; marca: string; chao: string; pilha: string; fator: number };
const MundoCtx = React.createContext<Mundo>({ linha: "#fff", marca: "#fff", chao: "#000", pilha: "", fator: 1 });

/** Um traço que se risca até `p` (0 a 1). */
const Risco: React.FC<{ forma: Forma; p: number; cor: string; grosso: number; solto: boolean; fundo?: string }> = ({ forma, p, cor, grosso, solto, fundo }) => {
  const { t = "path", cheio, fino, tracejado, cor: _cor, ...geo } = forma;
  if (p <= 0) return null;
  const base: Record<string, unknown> = { ...geo, stroke: cor, strokeWidth: grosso * (fino ? 0.6 : 1), strokeLinecap: "round", strokeLinejoin: "round", fill: cheio ? cor : (fundo ?? "none"), fillOpacity: cheio ? preso(p * 2 - 1) : preso(p * 4) };
  // achatada, a espessura é medida na tela: é assim que um desenho fechado vira uma linha
  if (solto) return createElement(t, { ...base, vectorEffect: "non-scaling-stroke" });
  if (tracejado) return createElement(t, { ...base, strokeDasharray: `${grosso * 3.2} ${grosso * 2.6}`, opacity: p });
  return createElement(t, p >= 1 ? base : { ...base, pathLength: 1, strokeDasharray: `${p} 2` });
};

/** Um retângulo que começa a ser riscado no canto de cima, à esquerda. */
const retangulo = (l: number, a: number, raio: number) => {
  const r = Math.max(0, Math.min(raio, l / 2, a / 2));
  const [x, y] = [l / 2, a / 2];
  return `M${-x + r},${-y}H${x - r}A${r},${r} 0 0 1 ${x},${-y + r}V${y - r}A${r},${r} 0 0 1 ${x - r},${y}H${-x + r}A${r},${r} 0 0 1 ${-x},${y - r}V${-y + r}A${r},${r} 0 0 1 ${-x + r},${-y}Z`;
};

const SORTEIO = "abcdefghjkmnopqrstuvxyz0123456789?$&%";
const [FINA, FORTE] = [220, 750];
/** A letra: `*assim*` sai grossa, `_assim_` sai na cor da marca (e grossa). `|` quebra a linha. */
const Escrita: React.FC<{ p: Peca; t: number; cor: string; grossa: boolean }> = ({ p, t, cor, grossa }) => {
  const { pilha, marca } = useContext(MundoCtx);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const corpo = p.corpo ?? 90;
  const aperta = -0.035 * corpo;
  const entra = p.entra ?? "foca";
  let estilo: "" | "*" | "_" = "";
  let n = 0;
  // a letra em que a palavra de cada letra começa: em `revela` acende a palavra inteira
  const inicio: number[] = [];
  const linhas = (p.texto ?? "").split("|").map(l => {
    let antes = " ";
    const trechos: { letras: { ch: string; x: number; i: number }[]; estilo: string; l: number }[] = [];
    let x = 0;
    for (const parte of l.split(/([*_])/)) {
      if (parte === "*" || parte === "_") { estilo = estilo ? "" : parte; continue; }
      if (!parte) continue;
      const peso = estilo || grossa ? FORTE : (p.peso ?? FINA);
      const letras = [...parte].map(ch => {
        const onde = x;
        x += larguraDe(ch, corpo, pilha, peso) + aperta;
        inicio[n] = n === 0 || ch === " " || antes === " " ? n : inicio[n - 1]!;
        antes = ch;
        return { ch, x: onde, i: n++ };
      });
      trechos.push({ letras, estilo, l: x });
    }
    return { trechos, larg: x - aperta };
  });
  const total = Math.max(1, n);
  const dura = duraDaEntrada(p);
  const passo = Math.floor(t * 14);
  let ordem = 0;
  return (
    <>
      {linhas.map(({ trechos, larg }, j) => {
        const x0 = p.alinha === "esquerda" ? 0 : p.alinha === "direita" ? -larg : -larg / 2;
        const y = (j - (linhas.length - 1) / 2) * corpo * 1.16 + corpo * 0.27;
        return trechos.map((tr, k) => {
          const vez = ordem++;
          const q = entra === "foca" ? anda(t, p.em + vez * 0.13, dura, "saida") : 1;
          if (q <= 0) return null;
          const foco = entra === "foca" ? 13 * (1 - q) : 0;
          const tinta = tr.estilo === "_" ? marca : cor;
          return (
            <g key={`${j}-${k}`} opacity={q} transform={`translate(0 ${26 * (1 - q)})`} filter={foco > 0.3 ? `url(#f${id}${j}${k})` : undefined}>
              {foco > 0.3 && <filter id={`f${id}${j}${k}`} x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation={foco} /></filter>}
              <g fill={tinta} style={{ fontFamily: pilha, fontSize: corpo, fontWeight: tr.estilo || grossa ? FORTE : (p.peso ?? FINA) }}>
                {tr.letras.map(({ ch, x, i }) => {
                  if (ch === " ") return null;
                  const chegou = p.em + (i / total) * dura;
                  if (entra === "digita" && t < chegou) return null;
                  const falsa = entra === "embaralha" && t < chegou;
                  const calada = entra === "revela" ? 0.28 + 0.72 * anda(t, p.em + (inicio[i]! / total) * dura, 0.12, "reta") : 1;
                  return <text key={i} x={x0 + x} y={y} opacity={falsa ? 0.36 : calada}>{falsa ? SORTEIO[Math.floor(acaso(i, passo + (i % 3)) * SORTEIO.length)] : ch}</text>;
                })}
              </g>
            </g>
          );
        });
      })}
    </>
  );
};

const doIcone = (nome: string): Forma[] => (Object.hasOwn(ICONES, nome) ? (ICONES[nome] as Forma[]) : []);

/** O desenho de uma peça, já no lugar dela. `escala`: quanto ela e quem a segura aumentam o desenho (a linha não engrossa junto). */
const Corpo: React.FC<{ p: Peca; pose: Pose; t: number; cor: string; escala: number }> = ({ p, pose, t, cor, escala }) => {
  const { chao, marca } = useContext(MundoCtx);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const solto = Math.abs(pose.ky) < 0.999;
  const { fator } = useContext(MundoCtx);
  const grosso = solto ? pose.grosso * fator : pose.grosso / escala;
  const tapa = p.tapa ? chao : undefined;
  const riscos = (formas: Forma[], quadro: [number, number], l: number, quanto: (i: number) => number) => {
    const f = l / quadro[0];
    const [cx, cy] = p.quadro || p.tipo !== "traco" ? [quadro[0] / 2, quadro[1] / 2] : [0, 0];
    return (
      <g transform={`scale(${f}) translate(${-cx} ${-cy})`}>
        {formas.map((forma, i) => <Risco key={i} forma={forma} p={quanto(i)} cor={forma.cor ? pinta(forma.cor, cor, marca) : cor} grosso={solto ? grosso : grosso / f} solto={solto} fundo={tapa} />)}
      </g>
    );
  };
  const desenha = !p.entra || p.entra === "desenha";
  switch (p.tipo) {
    case "traco":
    case "icone": {
      const formas = p.tipo === "icone" ? doIcone(p.nome!) : (p.formas ?? []);
      return riscos(formas, p.tipo === "icone" ? [24, 24] : (p.quadro ?? [pose.l, pose.l]), pose.l, i => (desenha ? riscoDa(p, i, formas.length, t) : 1));
    }
    case "caixa":
      return <Risco forma={{ d: retangulo(pose.l, pose.a, (p.raio ?? 24) / escala), tracejado: p.tracejada }} p={desenha ? riscoDa(p, 0, 1, t) : 1} cor={cor} grosso={grosso} solto={solto} fundo={tapa} />;
    case "texto":
      return <Escrita p={p} t={t} cor={cor} grossa={p.nome === "forte"} />;
    case "cota": {
      const l = pose.l * anda(t, p.em, duraDaEntrada(p), "saida");
      const s = 13 / escala;
      const d = p.nome === "seta" ? `M0,0H${l}M${s},${-s}L0,0L${s},${s}M${l - s},${-s}L${l},0L${l - s},${s}` : `M0,0H${l}M0,${-s}V${s}M${l},${-s}V${s}`;
      return <g transform={`translate(${-l / 2} 0)`}><Risco forma={{ d }} p={1} cor={cor} grosso={grosso * 0.85} solto={false} /></g>;
    }
    case "ponto":
      return <circle r={pose.l / 2} fill={cor} />;
    case "onda": {
      const q = anda(t, p.em, p.dura ?? 0.55, "saida");
      return q >= 1 ? null : <circle r={(pose.l / 2) * (0.45 + 0.55 * q)} fill="none" stroke={cor} strokeWidth={grosso * 0.7} opacity={0.75 * (1 - q)} />;
    }
    case "certo": {
      const r = pose.l / 2;
      const q = anda(t, p.em + 0.1, 0.45, "mola");
      const v = anda(t, p.em + 0.26, 0.3, "saida");
      const o = anda(t, p.em, 0.7, "saida");
      return (
        <>
          {o < 1 && <circle r={r * (0.8 + 1.1 * o)} fill="none" stroke={cor} strokeWidth={grosso * 0.6} opacity={0.7 * (1 - o)} />}
          <circle r={Math.max(0, r * q)} fill={cor} />
          <Risco forma={{ d: `M${-r * 0.4},${r * 0.04}L${-r * 0.1},${r * 0.34}L${r * 0.42},${-r * 0.3}` }} p={v} cor={luminance(cor) > 0.3 ? "#111113" : "#ffffff"} grosso={r * 0.2} solto={false} />
        </>
      );
    }
    case "varios": {
      const n = Math.max(1, Math.min(200, Math.round(p.n ?? 1)));
      const tam = p.tam ?? 60;
      const trocas = [{ em: -1e9, forma: p.forma }, ...(p.passos ?? []).filter(s => s.forma).map(s => ({ em: s.em + (s.dura ?? 0.5) * 0.5, forma: s.forma }))].filter(s => t >= s.em);
      const forma = trocas.at(-1)?.forma;
      const formas = forma ? doIcone(forma) : (p.formas ?? []);
      const dura = p.dura ?? Math.min(1.2, n * 0.05);
      return (
        <>
          {Array.from({ length: n }, (_, i) => {
            const quando = p.em + (i / n) * dura;
            const q = anda(t, quando, p.cai ? 0.42 : 0.35, p.cai ? "entrada" : "mola");
            if (q <= 0) return null;
            const { x, y } = copiaEm(p, i, t);
            const assenta = p.cai ? anda(t, quando + 0.42, 0.3, "saida") : 1;
            const torto = p.cai ? (acaso(i, 5) - 0.5) * (1 - assenta) : 0;
            return (
              <g key={i} opacity={preso(q * 3)} transform={`translate(${x + torto * tam * 0.5} ${y - (p.cai ? (1 - q) * 520 : 0)}) rotate(${torto * 26 + (p.cai ? (1 - q) * (acaso(i, 2) - 0.5) * 240 : 0)}) scale(${p.cai ? 1 : 0.4 + 0.6 * q})`}>
                {riscos(formas, forma ? [24, 24] : (p.quadro ?? [24, 24]), tam, () => 1)}
              </g>
            );
          })}
        </>
      );
    }
    case "luz": {
      const q = anda(t, p.em, p.dura ?? 0.7, "saida");
      const [l, a] = [pose.l, pose.a];
      return (
        <>
          <defs>
            <linearGradient id={`l${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cor} stopOpacity="0.38" /><stop offset="0.65" stopColor={cor} stopOpacity="0.14" /><stop offset="1" stopColor={cor} stopOpacity="0" /></linearGradient>
            <filter id={`b${id}`} x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="7" /></filter>
          </defs>
          <path d={`M${-l * 0.07},0H${l * 0.07}L${(l / 2) * (0.5 + 0.5 * q)},${a}H${(-l / 2) * (0.5 + 0.5 * q)}Z`} fill={`url(#l${id})`} opacity={q} filter={`url(#b${id})`} />
        </>
      );
    }
    default:
      return null;
  }
};

const pinta = (cor: string | undefined, linha: string, marca: string) => (cor === "marca" ? marca : hex(cor) ? cor : linha);

const Ramo: React.FC<{ p: Peca; i: number; todas: Peca[]; t: number; deitado: boolean; escala: number }> = ({ p, i, todas, t, deitado, escala }) => {
  const { linha, marca } = useContext(MundoCtx);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (t < p.em - 0.001) return null;
  const pose = poseEm(p, t, deitado);
  const s = saidaEm(p, pose, t, i);
  if (s.q >= 1) return null;
  const cresce = p.entra === "cresce" ? anda(t, p.em, p.dura ?? 0.5, "mola") : 1;
  const surge = p.entra === "surge" || p.entra === "cresce" ? preso((t - p.em) / 0.25) : 1;
  const k = pose.k * s.k * (0.5 + 0.5 * cresce);
  const opaca = pose.opaca * s.opaca * surge;
  if (opaca <= 0.003) return null;
  const dela = escala * Math.max(0.02, k);
  let cor = pinta(p.cor, linha, marca);
  for (const passo of p.passos ?? []) if (passo.cor) cor = mix(cor, pinta(passo.cor, linha, marca), anda(t, passo.em, passo.dura ?? 0.5, passo.curva));
  const filhas = p.id ? todas.map((q, j) => ({ q, j })).filter(({ q }) => q.dentro === p.id) : [];
  const dentro = filhas.map(({ q, j }) => <Ramo key={j} p={q} i={j} todas={todas} t={t} deitado={false} escala={dela} />);
  const vara = `translate(${(pose.x + s.dx).toFixed(2)} ${(pose.y + s.dy).toFixed(2)}) rotate(${(pose.giro + s.giro).toFixed(3)}) scale(${k.toFixed(5)} ${(k * pose.ky).toFixed(5)})`;
  return (
    <g transform={vara} opacity={opaca} filter={s.foco > 0.3 ? `url(#s${id})` : undefined}>
      {s.foco > 0.3 && <filter id={`s${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={s.foco} /></filter>}
      {p.recorta && <clipPath id={`c${id}`}><path d={retangulo(pose.l, pose.a, (p.raio ?? 24) / dela)} /></clipPath>}
      <Corpo p={p} pose={pose} t={t} cor={cor} escala={dela} />
      {p.recorta ? <g clipPath={`url(#c${id})`}>{dentro}</g> : dentro}
    </g>
  );
};

const Desenho: React.FC<{ pecas: Peca[]; W: number; H: number; meio: number; escala: number; deitado: boolean; brilho: number }> = ({ pecas, W, H, meio, escala, deitado, brilho }) => {
  const t = useCurrentFrame() / FPS;
  const folha = (luz: boolean) => (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "hidden", filter: luz ? `blur(${9 * escala}px) opacity(${brilho})` : undefined }}>
      <g transform={`translate(${W / 2} ${meio}) scale(${escala})`}>
        {pecas.map((p, i) => (p.dentro ? null : <Ramo key={i} p={p} i={i} todas={pecas} t={t} deitado={deitado} escala={1} />))}
      </g>
    </svg>
  );
  // o brilho é o mesmo desenho desfocado, numa folha por baixo: um filtro dentro do svg fazia o render levar 7 vezes mais
  return (
    <>
      {brilho > 0 && folha(true)}
      {folha(false)}
    </>
  );
};

export const LinhaViva: React.FC<LinhaVivaProps> = ({ em, ate, pecas = [], fundo = "noite", letra, marca }) => {
  const { width: W, height: H } = useLayout();
  const t = useCurrentFrame() / FPS;
  const daLetra = letra && fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  useLetra(pilha);
  const falhas = erros(pecas, ICONES_IDS);
  if (falhas.length) throw new Error(`linha_viva: ${falhas.slice(0, 4).join(" · ")}`);
  const f = FUNDOS[fundo] ?? FUNDOS.noite!;
  const vinda = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  // a marca escura demais sumiria na noite, e a clara demais no papel
  const viva = f.brilho > 0 ? (luminance(vinda) < 0.16 ? mix(vinda, "#ffffff", 0.4) : vinda) : luminance(vinda) > 0.5 ? mix(vinda, "#000000", 0.35) : vinda;
  const deitado = W > H;
  // o palco fica acima do meio: embaixo mora a legenda, e em pé o que a plataforma cobre. Deitado sobra pouca altura:
  // ele encolhe para o y 480 acabar antes da legenda
  const escala = Math.min(W / 1080, H / (deitado ? 1286 : 1180));
  const meio = H * (deitado ? 0.412 : H / W > 1.5 ? 0.432 : 0.48);
  const corre = passoDas(pecas, t - 1 / FPS, t, deitado) * escala;
  const desenho = <Desenho pecas={pecas} W={W} H={H} meio={meio} escala={escala} deitado={deitado} brilho={f.brilho} />;
  return (
    <TelaCheia em={em} ate={ate} style={{ background: `radial-gradient(circle ${620 * escala}px at 50% ${meio}px, ${f.luz} 0%, ${f.luz} 35%, ${f.chao} 100%)` }}>
      <MundoCtx.Provider value={{ linha: f.linha, marca: viva, chao: f.chao, pilha, fator: escala }}>
        {corre > 9 && !getRemotionEnvironment().isPlayer ? <Shutter samples={6}>{desenho}</Shutter> : desenho}
      </MundoCtx.Provider>
    </TelaCheia>
  );
};
