import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { c, fonts, FPS, logoDaMarca, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { sorte } from "../espaco";
import { Assinatura, caber, claro, hex, larguraDe, Linhas, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { cameraEm, etapasDe, lugaresDe, marcasDe, vezesDe, type Coisa } from "./conta";
import { objetoDe } from "./objetos";

/* A ESCALA: coisas de alturas bem diferentes no mesmo chão. A câmera recua, a que enchia o quadro vira a medida da
   próxima, e a régua diz quantas vezes. Tudo está no tamanho certo o tempo todo: só a câmera se mexe. Medidas em px de
   um quadro cujo lado menor tem 1080, com o zero no canto de cima. */

export type EscalaRealProps = TelaBase & {
  titulo?: string;
  selo?: string;
  medida?: string;
  unidade?: string;
  coisas?: Coisa[];
  fecho?: { em: number; texto: string };
  fonte?: string;
  ceu?: string;
  assinaEm?: number;
  letra?: FonteDaMarca;
  marca?: string;
  lingua?: string;
  logo?: string;
};

type Ceu = { ar: string[]; chao: string[]; longe: [string, string]; nuvem: string; estrelas: number; tinta: string };
const CEUS: Record<string, Ceu> = {
  entardecer: { ar: ["#10163c", "#2c2c62", "#6b3f74", "#c25a66", "#f08f5a", "#fbc684"], chao: ["#c98a5b", "#8a5539", "#3d2320"], longe: ["#c0705f", "#8d4c55"], nuvem: "#ffd9c4", estrelas: 1, tinta: "#ffffff" },
  noite: { ar: ["#060a1f", "#0e1638", "#1c2a5c", "#33467f", "#5b6fa6"], chao: ["#2f3b66", "#1b2446", "#0b1026"], longe: ["#26335f", "#1c274d"], nuvem: "#a9b9e8", estrelas: 1.6, tinta: "#ffffff" },
  dia: { ar: ["#3f86d6", "#69a9e6", "#9ccbf0", "#d3e9f7", "#f6efdd"], chao: ["#a9c98a", "#6f9e63", "#3f6a48"], longe: ["#a5c7cf", "#7fae9f"], nuvem: "#ffffff", estrelas: 0, tinta: "#12233f" },
};
const PESO = 800;

export const EscalaReal: React.FC<EscalaRealProps> = ({ em, ate, titulo = "", selo = "Escala real", medida = "Alturas na mesma régua", unidade = "m", coisas: vindas = [], fecho, fonte, ceu = "entardecer", assinaEm, letra, marca, lingua = "pt-BR", logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;
  const base = `escala${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const daLetra = letra && fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const ar = CEUS[ceu] ?? CEUS.entardecer!;
  const tinta = ar.tinta;

  const coisas = React.useMemo(() => vindas.filter(x => x && x.valor > 0 && Number.isFinite(x.em)).sort((a, b) => a.em - b.em), [vindas]);
  const [x0, x1, y0] = [margem.left, W - margem.right, margem.top];
  const chao = H - (deitado ? 178 : margem.bottom + 66);
  const larg = x1 - x0;
  const topo = y0 + (deitado ? 100 : 180);
  const colunaTexto = deitado ? W * 0.25 : W * 0.46;
  const yTexto = topo + (deitado ? 40 : 60);
  // o número (até 210), a folga e até três linhas da comparação
  const palco = { W, H, chao, topo, texto: x0 + colunaTexto * 1.06, baixo: yTexto + (deitado ? 330 : 370) };
  const larguras = coisas.map(x => x.valor * (x.imagem ? (x.proporcao ?? 1) : objetoDe(x.desenho).w));
  const etapas = etapasDe(coisas, larguras, palco);
  const lugares = lugaresDe(etapas);
  if (!coisas.length) return null;

  /* ---- a câmera: uma etapa por coisa ---- */
  const agora = Math.max(0, coisas.filter(x => x.em <= t).length - 1);
  const dela = coisas[agora]!;
  const prox = coisas[agora + 1]?.em ?? fecho?.em ?? assinaEm ?? ate;
  const recuo = agora ? Math.min(1.7, Math.max(0.6, (prox - dela.em) * 0.62)) : 0.01;
  const p = agora ? passa(t, dela.em, recuo, "meio") : 1;
  const cam = cameraEm(etapas, lugares, agora, p, W);
  const naTela = (i: number) => W / 2 + (lugares[i]! - cam.x) * cam.s;
  // quanto o mundo já ficou para trás (0 no começo, 1 na última coisa): o céu escurece e as nuvens descem com isso
  const [s0, s1] = [etapas[0]!.s, etapas.at(-1)!.s];
  const longe = s1 < s0 ? clamp01(Math.log(s0 / cam.s) / Math.log(s0 / s1)) : 0;
  const horizonte = chao - H * 0.055;

  const fechou = fecho ? passa(t, fecho.em, 0.6, "saida") : 0;
  const assina = assinaEm === undefined ? 0 : passa(t, assinaEm, 0.8, "expo");
  const lido = (v: number) => {
    const casas = v < 10 ? 1 : 0;
    return `${v.toLocaleString(lingua, { maximumFractionDigits: casas })} ${unidade}`;
  };

  /* ---- os textos ---- */
  const forte = ceu === "dia" ? (claro(acento) ? tinta : acento) : ceu === "noite" ? "#ffd98f" : ar.ar.at(-1)!;
  const tit = caber(titulo, pilha, deitado ? larg * 0.6 : larg, deitado ? 2 : 3, deitado ? 84 : 98, 44);
  const tituloSai = coisas[1] ? passa(t, coisas[1].em - 0.1, 0.35, "entrada") : 0;
  const velha = agora > 0 ? coisas[agora - 1]! : null;
  const chegou = velha ? passa(t, dela.em + recuo * 0.8, 0.45, "mola") : 0;
  const vai = velha ? 1 - passa(t, (coisas[agora + 1]?.em ?? Infinity) - 0.05, 0.25, "entrada") : 0;
  const vezes = velha ? vezesDe(dela.valor, velha.valor, lingua) : "";
  const corpoVezes = Math.min(deitado ? 170 : 210, (colunaTexto * 1.04) / Math.max(1, larguraDe(vezes, 1, pilha)));
  const comp = dela.compara ? caber(dela.compara, pilha, colunaTexto, 3, 58, 34, 700) : null;
  const fim = fecho && caber(fecho.texto, pilha, colunaTexto, 4, deitado ? 76 : 80, 40);
  const [somem, entra] = [1 - clamp01(fechou / 0.5), clamp01((fechou - 0.5) / 0.5)];
  const pe = fonte ? caber(`Fonte: ${fonte.replace(/^fonte:\s*/i, "")}`, pilha, larg, 2, 26, 22, 500) : null;
  const sombra = tinta === "#ffffff" ? "0 2px 18px rgba(20,12,40,.45)" : "0 2px 18px rgba(255,255,255,.55)";

  /* ---- a régua da nova, em vezes da anterior ---- */
  const xr = naTela(agora) + Math.max((larguras[agora]! * cam.s) / 2, 70) + 34;
  const regua = velha ? passa(t, dela.em + recuo * 0.55, Math.max(0.5, recuo * 0.6), "saida") : 0;

  // manchas no chão que passam na câmera em qualquer tamanho: sem elas o recuo não se sente
  const manchas: React.ReactNode[] = [];
  for (let n = -4; n <= 9; n++) {
    const d = 4 ** n * cam.s;
    if (d < 70 || d > W * 2.4) continue;
    const luz = clamp01((d - 70) / 160) * clamp01((W * 2.4 - d) / (W * 1.2));
    const [i0, i1] = [Math.floor((cam.x * cam.s - W / 2) / d) - 1, Math.ceil((cam.x * cam.s + W / 2) / d) + 1];
    for (let i = i0; i <= i1; i++) {
      const a = sorte(i * 3.7 + n * 17.3 + 5);
      const fundo = sorte(i * 9.1 + n * 5.9 + 2);
      const y = horizonte + 14 + fundo * (H - horizonte) * 0.8;
      manchas.push(<ellipse key={`${n}_${i}`} cx={W / 2 + (i + a) * d - cam.x * cam.s} cy={y} rx={d * (0.1 + a * 0.16)} ry={3 + fundo * 11} fill={a > 0.5 ? ar.chao[2] : ar.nuvem} opacity={luz * (a > 0.5 ? 0.2 : 0.09)} />);
    }
  }
  const serra = (semente: number, alto: number, g: number) => {
    const passo = 60;
    return `M-60 ${horizonte + 2}${Array.from({ length: Math.ceil((W + 120) / passo) + 1 }, (_, i) => {
      const x = (i * passo - 60 - W / 2) * g + semente * 100;
      const y = 0.5 + 0.28 * Math.sin(x / 210 + semente) + 0.22 * Math.sin(x / 83 + semente * 2.1);
      return `L${i * passo - 60} ${(horizonte - alto * y).toFixed(1)}`;
    }).join("")}L${W + 60} ${horizonte + 2}Z`;
  };

  const rotulo = (i: number) => {
    const x = coisas[i]!;
    const nova = i === agora;
    const alto = x.valor * cam.s;
    const o = nova ? (agora ? passa(t, x.em + recuo * 0.4, 0.4, "saida") : passa(t, em + 0.35, 0.4, "saida")) : i === agora - 1 ? 1 : i === agora - 2 ? 1 - passa(t, dela.em, 0.35, "entrada") : 0;
    if (o <= 0) return null;
    const corpo = nova ? 44 : 44 - 8 * (agora ? p : 0);
    const nome = caber(x.nome, pilha, deitado ? 420 : 380, 2, corpo, corpo * 0.7, 800);
    // o número conta junto com a câmera, da altura de antes até a dela
    const v = nova && velha ? velha.valor * (x.valor / velha.valor) ** passa(t, x.em + recuo * 0.4, recuo * 0.65, "saida") : x.valor;
    const metade = Math.max(...nome.linhas.map(l => larguraDe(l.map(w => w.w).join(" "), nome.corpo, pilha)), larguraDe(lido(x.valor), corpo * 0.8, pilha, 600)) / 2;
    const y = chao - alto - 20;
    const altoTexto = nome.linhas.length * nome.corpo * 1.08 + corpo * 0.95;
    // na altura do número grande, o nome também fica fora da coluna dele
    const esquerda = nova && velha && y - altoTexto < palco.baixo ? Math.max(x0, palco.texto) : x0;
    const cx = Math.min(W - 40 - metade, Math.max(esquerda + metade, naTela(i)));
    // enquanto a coisa ainda passa do quadro, o nome espera: em cima dela ele cobriria o desenho
    const dentro = clamp01((y - altoTexto - (y0 + (deitado ? 0 : 60))) / 50 + (nova && p < 1 ? 0 : 1));
    return (
      <div key={i} style={{ position: "absolute", left: cx - 400, width: 800, top: Math.max(y0 - 10, y - altoTexto), textAlign: "center", opacity: dentro * o * (nova ? 1 : 1 - fechou * 0.35), fontSize: nome.corpo, fontWeight: 800, lineHeight: 1.08, textShadow: sombra }}>
        <Linhas bloco={nome} tinta={tinta} forte={tinta} />
        <div style={{ fontSize: corpo * 0.8, fontWeight: 600, lineHeight: 1.15, opacity: 0.88, fontVariantNumeric: "tabular-nums" }}>{lido(nova && v < x.valor * 0.999 ? (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)) : x.valor)}</div>
      </div>
    );
  };

  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);
  const chaoFim = logo_ ? "#ffffff" : acento;
  const tintaFim = claro(chaoFim) ? "#15151a" : "#ffffff";

  return (
    <TelaCheia em={em} ate={ate} style={{ background: ar.ar[0] }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha, color: tinta }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: W, height: H }}>
          <defs>
            <linearGradient id={`${base}ar`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-H * 0.5 * (1 - longe)} y2={horizonte}>{ar.ar.map((cor, i) => <stop key={i} offset={i / (ar.ar.length - 1)} stopColor={cor} />)}</linearGradient>
            <linearGradient id={`${base}chao`} x1="0" x2="0" y1="0" y2="1">{ar.chao.map((cor, i) => <stop key={i} offset={i / (ar.chao.length - 1)} stopColor={cor} />)}</linearGradient>
            <radialGradient id={`${base}sol`}><stop offset="0" stopColor="#fff3cf" stopOpacity={0.95} /><stop offset="0.25" stopColor="#ffe0a3" stopOpacity={0.5} /><stop offset="1" stopColor="#ffd08a" stopOpacity={0} /></radialGradient>
            <radialGradient id={`${base}nuvem`}><stop offset="0" stopColor={ar.nuvem} stopOpacity={0.5} /><stop offset="0.6" stopColor={ar.nuvem} stopOpacity={0.22} /><stop offset="1" stopColor={ar.nuvem} stopOpacity={0} /></radialGradient>
            <radialGradient id={`${base}sombra`}><stop offset="0" stopColor="#1b0f14" stopOpacity={0.5} /><stop offset="1" stopColor="#1b0f14" stopOpacity={0} /></radialGradient>
          </defs>
          <rect width={W} height={horizonte + 2} fill={`url(#${base}ar)`} />
          {ar.estrelas > 0 && Array.from({ length: 70 }, (_, i) => <circle key={i} cx={sorte(i + 1) * W} cy={sorte(i + 40) * horizonte * 0.5} r={1 + sorte(i + 80) * 1.5} fill="#ffffff" opacity={clamp01(longe * ar.estrelas + (ar.estrelas > 1 ? 0.5 : 0)) * (0.35 + 0.35 * Math.sin(t * 1.6 + i)) * (1 - (sorte(i + 40) * 0.8))} />)}
          {ceu !== "noite" && <ellipse cx={W * 0.3} cy={horizonte - 30} rx={W * 0.62} ry={H * 0.2} fill={`url(#${base}sol)`} />}
          {Array.from({ length: 11 }, (_, i) => {
            const y = horizonte * (0.24 + 0.066 * i) + longe * horizonte * 0.05 * (i % 3);
            const l = W * (0.3 + sorte(i + 7) * 0.5) * (1 - 0.25 * longe);
            const x = ((sorte(i + 3) * 1.4 + t * 0.012 * (1 + (i % 3))) % 1.4 - 0.2) * W;
            return <ellipse key={i} cx={x} cy={y} rx={l} ry={9 + sorte(i + 11) * 15} fill={`url(#${base}nuvem)`} opacity={0.75} />;
          })}
          <path d={serra(1.3, 120 - 60 * longe, 1 + longe * 1.6)} fill={ar.longe[0]} opacity={0.75} />
          <path d={serra(4.1, 66 - 34 * longe, 1 + longe * 2.4)} fill={ar.longe[1]} opacity={0.8} />
          <rect y={horizonte} width={W} height={H - horizonte} fill={`url(#${base}chao)`} />
          {manchas}
          {coisas.map((x, i) => {
            const alto = x.valor * cam.s;
            const cx = naTela(i);
            const metade = (larguras[i]! * cam.s) / 2;
            // a próxima só aparece quando a câmera começa a recuar para ela
            const o = i <= agora ? (i === agora && agora ? clamp01((t - x.em) / 0.25) : 1) : 0;
            if (o <= 0 || cx + metade < -40 || cx - metade > W + 40 || alto < 0.6) return null;
            const { Desenho } = objetoDe(x.desenho);
            return (
              <g key={i} opacity={o}>
                <ellipse cx={cx + metade * 0.35} cy={chao + 2} rx={metade * 1.5 + 6} ry={Math.min(26, 4 + metade * 0.1)} fill={`url(#${base}sombra)`} />
                {x.imagem ? (
                  <foreignObject x={cx - alto * 4} y={chao - alto} width={alto * 8} height={alto}><div style={{ height: "100%", display: "flex", justifyContent: "center" }}><Img src={arquivo(x.imagem)} style={{ height: "100%", width: "auto", maxWidth: "none", display: "block" }} /></div></foreignObject>
                ) : (
                  <g transform={`translate(${cx.toFixed(3)} ${chao}) scale(${(alto / 100).toFixed(6)})`}><Desenho id={`${base}o${i}`} /></g>
                )}
              </g>
            );
          })}
          {velha && regua > 0 && (
            <g stroke={tinta} fill={tinta} opacity={0.92}>
              <line x1={xr} x2={xr} y1={chao} y2={chao - dela.valor * cam.s * regua} strokeWidth={2.5} />
              {marcasDe(dela.valor, velha.valor).map((m, i, todas) => {
                const parte = (m * velha.valor) / dela.valor;
                const o = clamp01((regua - parte + 0.03) * 14);
                const y = chao - m * velha.valor * cam.s;
                return (
                  <g key={i} opacity={o}>
                    <line x1={xr - 9} x2={xr + 9} y1={y} y2={y} strokeWidth={2.5} />
                    <line x1={xr - 12} x2={naTela(agora) - (larguras[agora]! * cam.s) / 2 - 30} y1={y} y2={y} strokeWidth={2} strokeDasharray="3 8" opacity={0.42} />
                    <text x={xr + 18} y={y + 8} fontSize={25} fontWeight={600} stroke="none">{i === todas.length - 1 ? vezesDe(dela.valor, velha.valor, lingua).replace("~", "") : `${m.toLocaleString(lingua)}×`}</text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>
        {coisas.map((_, i) => (i <= agora ? rotulo(i) : null))}
        <div style={{ position: "absolute", left: x0, top: y0, display: "flex", alignItems: "baseline", gap: 14, textShadow: sombra }}>
          <span style={{ width: 15, height: 15, borderRadius: 9, background: acento, alignSelf: "center" }} />
          <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase" }}>{selo}</span>
        </div>
        <div style={{ position: "absolute", left: x0, top: y0 + 44, fontSize: 25, fontWeight: 500, opacity: 0.78, textShadow: sombra }}>{medida}</div>
        {titulo && tituloSai < 1 && <div style={{ position: "absolute", left: x0, top: palco.topo - (deitado ? 0 : 40), fontSize: tit.corpo, fontWeight: PESO, lineHeight: 1.05, letterSpacing: "-0.02em", opacity: 1 - tituloSai, transform: `translateY(${(-30 * tituloSai).toFixed(1)}px)`, textShadow: sombra }}><Linhas bloco={tit} tinta={tinta} forte={forte} /></div>}
        {velha && chegou > 0 && vai * somem > 0 && (
          <div style={{ position: "absolute", left: x0, top: yTexto, opacity: clamp01(chegou * 1.6) * vai * somem, textShadow: sombra }}>
            <div style={{ fontSize: corpoVezes, fontWeight: PESO, lineHeight: 0.95, letterSpacing: "-0.04em", whiteSpace: "nowrap", transformOrigin: "0% 80%", transform: `scale(${(0.7 + 0.3 * chegou).toFixed(4)})` }}>{vezes}</div>
            {comp && <div style={{ fontSize: comp.corpo, fontWeight: 700, lineHeight: 1.08, marginTop: 12, opacity: passa(t, dela.em + recuo * 0.8 + 0.22, 0.35, "saida") }}><Linhas bloco={comp} tinta={tinta} forte={forte} /></div>}
          </div>
        )}
        {fim && entra > 0 && <div style={{ position: "absolute", left: x0, top: yTexto, fontSize: fim.corpo, fontWeight: PESO, lineHeight: 1.05, letterSpacing: "-0.02em", opacity: entra, transform: `translateY(${(30 * (1 - entra)).toFixed(1)}px)`, textShadow: sombra }}><Linhas bloco={fim} tinta={tinta} forte={forte} /></div>}
        {pe && <div style={{ position: "absolute", left: x0, top: chao + (deitado ? 84 : 40), fontSize: pe.corpo, fontWeight: 500, lineHeight: 1.3, color: mix(ar.chao[2]!, "#ffffff", 0.92) }}><Linhas bloco={pe} tinta="inherit" forte="inherit" /></div>}
        {/* o chão sobe e vira o fundo da assinatura */}
        {assina > 0 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H * assina, background: chaoFim }} />}
        {assinaEm !== undefined && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.5} W={W} H={H} pilha={pilha} tinta={tintaFim} />}
      </div>
    </TelaCheia>
  );
};
