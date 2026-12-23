import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { c, fonts, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Assinatura, caber, claro, hex, larguraDe, Linhas, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { linhaDe, lugaresEm, reguaDe, rotuloEm, selosDe, temEstimado, valeAte, valorEm, type Corredor, type Marco, type Selo, type Selos } from "./conta";
import TABELA from "./selos.json";

/* A CORRIDA DE BARRAS: uma disputa ao longo do tempo. Cada barra cresce com o dado dela e desliza para o lugar novo
   quando passa outra; um relógio grande diz quando. `marcos` são os pontos no tempo e `itens` quem corre, com um
   valor por marco. Medidas em px de um quadro cujo lado menor tem 1080, com o zero no canto de cima. */

export type CorridaDeBarrasProps = TelaBase & {
  titulo?: string;
  medida?: string;
  marcos?: Marco[];
  itens?: Corredor[];
  mostra?: number;
  prefixo?: string;
  sufixo?: string;
  casas?: number;
  fonte?: string;
  nota?: string;
  fecho?: { em: number; texto: string };
  assinaEm?: number;
  letra?: FonteDaMarca;
  fundo?: string;
  marca?: string;
  lingua?: string;
  logo?: string;
};

const PESO = 800;
/** O selo redondo de uma barra: a bandeira, a marca na cor dela, um emoji, uma foto ou as iniciais. */
const Disco: React.FC<{ selo: Selo; x: number; y: number; d: number; chao: string; tinta: string }> = ({ selo, x, y, d, chao, tinta }) => {
  const arquivo = useArquivo();
  const id = `selo${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const r = d / 2;
  const fundo = selo.tipo === "marca" ? selo.cor : claro(chao) ? mix(chao, "#ffffff", 0.75) : mix(chao, tinta, 0.14);
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><clipPath id={id}><circle cx={r} cy={r} r={r} /></clipPath></defs>
      <circle cx={r} cy={r} r={r} fill={fundo} />
      {selo.tipo === "foto" && <foreignObject width={d} height={d}><Img src={arquivo(selo.src)} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover", display: "block" }} /></foreignObject>}
      {selo.tipo === "bandeira" && <g clipPath={`url(#${id})`}><g transform={`scale(${d / 512})`} dangerouslySetInnerHTML={{ __html: selo.corpo }} /></g>}
      {selo.tipo === "emoji" && <g transform={`translate(${d * 0.15} ${d * 0.15}) scale(${(d * 0.7) / 32})`} dangerouslySetInnerHTML={{ __html: selo.corpo }} />}
      {selo.tipo === "marca" && <path transform={`translate(${d * 0.23} ${d * 0.23}) scale(${(d * 0.54) / 24})`} d={selo.traco} fill={luminance(selo.cor) > 0.6 ? "#15151a" : "#ffffff"} />}
      {selo.tipo === "letras" && <text x={r} y={r + d * 0.145} textAnchor="middle" fontSize={d * 0.4} fontWeight={PESO} fill={mix(chao, tinta, 0.7)}>{selo.texto}</text>}
      {/* o fio separa do chão a bandeira branca e a marca preta */}
      <circle cx={r} cy={r} r={r - 1} fill="none" stroke={tinta} strokeOpacity={0.12} strokeWidth={2} />
    </g>
  );
};
/** A barra nasce reta no eixo e é redonda só na ponta. */
const barraDe = (x: number, y: number, l: number, a: number, r: number) => `M${x} ${y}h${l - r}a${r} ${r} 0 0 1 ${r} ${r}v${a - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${r - l}z`;

export const CorridaDeBarras: React.FC<CorridaDeBarrasProps> = ({ em, ate, titulo = "", medida, marcos: vindos = [], itens = [], mostra = 8, prefixo = "", sufixo = "", casas = 0, fonte, nota, fecho, assinaEm, letra, fundo = "papel", marca, lingua = "pt-BR", logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;

  const daLetra = letra && fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);

  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const chao = fundo === "papel" ? "#f5f1ea" : fundo === "noite" ? "#101117" : fundo === "marca" ? acento : hex(fundo) ? fundo : "#f5f1ea";
  const tinta = claro(chao) ? "#15151a" : "#ffffff";
  // a cor da marca que some no chão dá lugar à da letra
  const forte = Math.abs(luminance(acento) - luminance(chao)) < 0.12 ? tinta : acento;
  const calma = mix(chao, tinta, 0.62);
  const neutra = forte === tinta ? mix(chao, tinta, 0.42) : mix(chao, tinta, claro(chao) ? 0.9 : 0.5);

  const marcos = React.useMemo(() => vindos.filter(m => m && Number.isFinite(m.em)).sort((a, b) => a.em - b.em), [vindos]);
  const linhas = React.useMemo(() => itens.map(i => linhaDe(i.valores ?? [], marcos)), [itens, marcos]);
  const valores = linhas.map(l => valorEm(l, t));
  const lugares = lugaresEm(linhas, t, FPS);
  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);

  // quem manda na cor: as barras com destaque; sem nenhuma, quem termina na frente
  const vence = linhas.reduce((m, l, i) => ((l.at(-1)?.v ?? 0) > (linhas[m]?.at(-1)?.v ?? 0) ? i : m), 0);
  const marcada = itens.findIndex(i => i.destaque);
  const heroi = marcada >= 0 ? marcada : vence;
  const corDe = (i: number) => { const { cor, destaque } = itens[i]!; return hex(cor) ? cor : destaque || i === heroi ? forte : neutra; };
  const escrito = (v: number) => `${prefixo}${v.toLocaleString(lingua, { minimumFractionDigits: casas, maximumFractionDigits: casas })}${sufixo}`;

  /* ---- o quadro: o título em cima, as barras, o relógio e a fonte ---- */
  const [x0, x1, y0] = [margem.left, W - margem.right, margem.top];
  const y1 = H - (deitado ? 84 : margem.bottom);
  const larg = x1 - x0;
  const recorte = `corrida${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const fila = Math.max(2, Math.min(mostra, itens.length || 2));
  const tit = caber(titulo, pilha, larg, deitado ? 1 : 2, deitado ? 84 : H > 1500 ? 92 : 72, 40);
  const altoTit = titulo ? tit.linhas.length * tit.corpo * 1.06 : 0;
  const [a0, a1] = [marcos[0]?.rotulo, marcos.at(-1)?.rotulo];
  const med = medida ? caber([medida, /^\d{4}$/.test(a0 ?? "") && /^\d{4}$/.test(a1 ?? "") && !/\d{4}/.test(medida) && `${a0} → ${a1}`].filter(Boolean).join(", "), pilha, larg, 1, 36, 24, 500) : null;
  const altoMed = med ? med.corpo * 1.3 + 8 : 0;
  // o fecho toma o lugar do título e da medida, sem empurrar as barras
  const fim = fecho && caber(fecho.texto, pilha, larg, deitado ? 1 : 2, tit.corpo, 32);
  const altoCima = Math.max(altoTit + altoMed, fim && !deitado ? fim.linhas.length * fim.corpo * 1.06 : 0);
  const estimado = nota ?? (temEstimado(marcos, itens) ? "Entre um dado e outro, valores estimados." : "");
  const pe = caber([fonte && `Fonte: ${fonte.replace(/^fonte:\s*/i, "")}`, estimado].filter(Boolean).join(fonte && !/[.!]$/.test(fonte) ? ". " : " "), pilha, larg, 2, 28, 22, 500);
  const altoPe = fonte || estimado ? pe.linhas.length * pe.corpo * 1.3 : 0;
  const coluna = deitado ? 400 : 0;
  const corpoAno = (() => {
    const maior = marcos.reduce((m, { rotulo }) => Math.max(m, larguraDe(String(rotulo), 1, pilha)), 1);
    return deitado ? Math.min(190, (coluna - 10) / maior) : Math.min(H > 1500 ? 210 : 150, (larg * 0.56) / maior);
  })();
  const b0 = y0 + altoCima + 74;
  // o relógio com letra de perna ("Ago") sobe, para não encostar na fonte
  const perna = marcos.some(m => /[gjpqyç,]/.test(String(m.rotulo))) ? corpoAno * 0.2 : 0;
  // em pé o aviso tem a linha dele, entre a última barra e o relógio
  const altoAviso = !deitado && marcos.some(m => m.aviso) ? 92 : 0;
  const b1 = y1 - altoPe - (deitado ? 26 : corpoAno * 0.8 + perna + 56 + altoAviso);
  const passo = (b1 - b0) / fila;
  const barra = Math.min(passo * 0.6, 84);
  const selos = React.useMemo(() => selosDe(itens, TABELA as unknown as Selos), [itens]);
  const disco = selos.some(Boolean) ? Math.min(passo * 0.68, 92) : 0;
  const xNome = x0 + (disco ? disco + 16 : 0);
  const maiorNome = Math.max(1, ...itens.map(i => larguraDe(i.nome, 1, pilha, 700)));
  const corpoNome = Math.min(39, passo * 0.42, (larg * (disco ? 0.25 : 0.3)) / maiorNome);
  const nomes = xNome - x0 + maiorNome * corpoNome + 24;
  const corpoValor = Math.min(39, passo * 0.44);
  // o líder leva a posição escrita, entre a barra e o número dele
  const primeiro = /^(pt|es|it)/.test(lingua) ? "1º" : "#1";
  const corpoChip = corpoValor * 0.62;
  const largChip = larguraDe(primeiro, corpoChip, pilha) + 24;
  const largValor = Math.max(0, ...linhas.flatMap(l => l.map(n => larguraDe(escrito(n.v), corpoValor, pilha)))) + 40 + largChip;
  const bx = x0 + nomes;
  const cheia = Math.max(40, larg - coluna - nomes - largValor);
  // a escala é a de quem está na frente agora, e nunca zera
  const maior = Math.max(1e-9, ...valores);
  const maiorMarca = 10 ** Math.floor(Math.log10(Math.max(1, ...linhas.flatMap(l => l.map(n => n.v)))));
  const compr = (v: number) => Math.max(8, (v / maior) * cheia);
  const cabem = cheia / (larguraDe(maiorMarca.toLocaleString(lingua), 24, pilha, 500) + 34);
  const topo = (lugar: number) => b0 + lugar * passo + (passo - barra) / 2;

  /* ---- o que acontece agora ---- */
  const avisos = marcos.filter(m => m.aviso);
  const agora = avisos.filter(m => m.em <= t).at(-1);
  const depois = agora && avisos.find(m => m.em > agora.em);
  const some = agora ? Math.min(agora.em + 2.8, depois?.em ?? Infinity, fecho?.em ?? Infinity, assinaEm ?? Infinity) : 0;
  // o aviso sai quando deixa de ser verdade (a barra perde o lugar), com o tempo de ser lido
  const vale = agora ? Math.min(some, Math.max(agora.em + 1.2, valeAte(linhas, itens.findIndex(i => i.nome === agora.avisoDe), agora.em, some, FPS))) : 0;
  const chega = agora ? passa(t, agora.em, 0.4, "mola") * (1 - passa(t, vale - 0.2, 0.2, "entrada")) : 0;
  const fechou = fecho ? passa(t, fecho.em, 0.6, "saida") : 0;
  // o título acaba de sair antes de a frase entrar no lugar dele
  const [saiu, entrou] = [clamp01(fechou / 0.5), clamp01((fechou - 0.5) / 0.5)];
  const assina = assinaEm === undefined ? 0 : passa(t, assinaEm, 0.75, "expo");

  const ordem = itens.map((_, i) => i).filter(i => valores[i]! > 0 && lugares[i]! < fila + 0.02);
  const antes = lugaresEm(linhas, t - 2 / FPS, FPS);
  const subindo = (i: number) => clamp01((antes[i]! - lugares[i]!) * 5);
  ordem.sort((a, b) => subindo(a) - subindo(b) || lugares[b]! - lugares[a]!);

  // o nome de quem é passado some antes de a outra barra chegar nele: nunca dois nomes misturados
  const visto = (k: number) => ordem.slice(k + 1).reduce((m, j) => Math.min(m, clamp01((Math.abs(lugares[j]! - lugares[ordem[k]!]!) - 0.5) / 0.3)), 1);
  const naLista = (i: number) => clamp01((fila - lugares[i]!) * 2.5) * clamp01(valores[i]! / (maior * 0.004));
  const faixa = mix(chao, forte, forte === tinta ? 0.07 : 0.15);
  const h = { x: bx, y: topo(lugares[heroi] ?? 0), l: compr(valores[heroi] ?? 0), a: barra };
  const entre = (a: number, b: number) => a + (b - a) * assina;
  // a logo tem as cores dela: o chão do fim volta ao do filme. Sem logo, o nome assina na cor da barra.
  const chaoFim = itens.length ? mix(corDe(heroi), logo_ ? chao : corDe(heroi), assinaEm === undefined ? 0 : passa(t, assinaEm + 0.3, 0.4, "meio")) : chao;

  return (
    <TelaCheia em={em} ate={ate} style={{ background: chao }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha, color: tinta }}>
        <div style={{ position: "absolute", left: x0, top: y0, fontSize: tit.corpo, fontWeight: PESO, lineHeight: 1.06, opacity: 1 - saiu, transform: `translateY(${(-26 * saiu).toFixed(1)}px)` }}>
          {med && <div style={{ fontSize: med.corpo, fontWeight: 500, lineHeight: 1.3, marginBottom: 8 }}><Linhas bloco={med} tinta={calma} forte={calma} /></div>}
          <Linhas bloco={tit} tinta={tinta} forte={forte} />
        </div>
        {fim && entrou > 0 && (
          <div style={{ position: "absolute", left: x0, top: y0, fontSize: fim.corpo, fontWeight: PESO, lineHeight: 1.06, opacity: entrou, transform: `translateY(${(34 * (1 - entrou)).toFixed(1)}px)` }}>
            <Linhas bloco={fim} tinta={tinta} forte={forte} />
          </div>
        )}
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: W, height: H, overflow: "visible", fontVariantNumeric: "tabular-nums" }}>
          <line x1={bx} x2={bx} y1={b0} y2={b1} stroke={mix(chao, tinta, 0.34)} strokeWidth={2} opacity={1 - 0.7 * fechou} />
          {[{ v: 0, o: 1 }, ...reguaDe(maior, cabem)].map(({ v, o }) => (
            <g key={v} opacity={o * (1 - 0.7 * fechou)}>
              <line x1={bx + (v / maior) * cheia} x2={bx + (v / maior) * cheia} y1={b0} y2={b1} stroke={mix(chao, tinta, 0.14)} strokeWidth={2} />
              <text x={bx + (v / maior) * cheia} y={b0 - 14} fontSize={24} fontWeight={500} textAnchor="middle" fill={calma}>{v.toLocaleString(lingua, { maximumFractionDigits: 2 })}</text>
            </g>
          ))}
          {/* quem entra na lista ou sai dela aparece pela beira de baixo, nunca por cima do ano nem da fonte */}
          <defs><clipPath id={recorte}><rect x={-W} y={-H} width={W * 3} height={H + b1} /></clipPath></defs>
          <g clipPath={`url(#${recorte})`}>
          {itens[heroi] && <rect x={x0 - 16} y={b0 + (lugares[heroi]! + 0.05) * passo} width={bx + cheia + largValor - x0 + 24} height={passo * 0.9} rx={16} fill={faixa} opacity={naLista(heroi)} />}
          {ordem.map((i, z) => {
            const item = itens[i]!;
            const y = topo(lugares[i]!);
            const l = compr(valores[i]!);
            const sobe = subindo(i);
            const falado = agora?.avisoDe === item.nome ? chega : 0;
            const meio = y + barra / 2;
            const cor = corDe(i);
            // quem passa, ou é citado no aviso, engorda um pouco; o nome e o selo ficam no lugar
            const alta = barra * (1 + 0.12 * sobe + 0.1 * falado);
            const letras = visto(z);
            const lider = clamp01(1 - 2.2 * lugares[i]!);
            const xValor = bx + l + 16;
            return (
              <g key={i} opacity={naLista(i) * (i === heroi ? 1 : 1 - 0.68 * fechou)}>
                <defs><linearGradient id={`${recorte}${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(cor, "#ffffff", 0.16)} /><stop offset="1" stopColor={cor} /></linearGradient></defs>
                {/* o contorno na cor do chão separa quem passa de quem é passado */}
                <path d={barraDe(bx, meio - alta / 2, l, alta, Math.min(12, l / 2, barra / 3))} fill={`url(#${recorte}${i})`} stroke={chao} strokeWidth={5 * sobe} paintOrder="stroke" />
                <g opacity={letras}>
                  {selos[i] && <Disco selo={selos[i]!} x={x0} y={meio - disco / 2} d={disco} chao={chao} tinta={tinta} />}
                  <text x={xNome} y={meio + corpoNome * 0.35} fontSize={corpoNome} fontWeight={700} fill={tinta}>{item.nome}</text>
                  {lider > 0 && (
                    <g opacity={lider ** 4} transform={`translate(${xValor} ${meio})`}>
                      <rect y={-corpoChip * 0.8} width={largChip} height={corpoChip * 1.6} rx={corpoChip * 0.5} fill={i === heroi ? chao : mix(chao, tinta, 0.1)} />
                      <text x={largChip / 2} y={corpoChip * 0.35} textAnchor="middle" fontSize={corpoChip} fontWeight={PESO} fill={i === heroi ? forte : tinta}>{primeiro}</text>
                    </g>
                  )}
                  <text x={xValor + (largChip + 12) * lider} y={meio + corpoValor * 0.35} fontSize={corpoValor} fontWeight={PESO} fill={cor === neutra ? tinta : cor}>{escrito(valores[i]!)}</text>
                </g>
              </g>
            );
          })}
          </g>
          <text x={x1} y={y1 - altoPe - perna - (deitado ? 30 : 36)} textAnchor="end" fontSize={corpoAno} fontWeight={PESO} letterSpacing="-0.04em" fill={tinta}>{rotuloEm(marcos, t)}</text>
        </svg>
        {agora && chega > 0 && (() => {
          const tom = claro(forte) ? "#15151a" : "#ffffff";
          const a = caber(agora.aviso!, pilha, (deitado ? coluna - 48 : larg - 110), deitado ? 3 : 1, 38, 24, 700);
          // em pé, a linha logo abaixo das barras; deitado, no alto da coluna do relógio: nunca sobre uma barra
          const onde: React.CSSProperties = deitado ? { right: W - x1, bottom: H - (y1 - altoPe - perna - 30 - corpoAno * 0.8 - 40), transformOrigin: "100% 100%" } : { left: x0, top: b1 + 14, transformOrigin: "0% 50%" };
          const quem = itens.findIndex(i => i.nome === agora.avisoDe);
          const cresce = quem >= 0 && valorEm(linhas[quem]!, agora.em) > valorEm(linhas[quem]!, agora.em - 0.5);
          return (
            <div style={{ position: "absolute", ...onde, display: "flex", alignItems: "center", gap: 14, padding: deitado ? "16px 24px" : "13px 28px", borderRadius: deitado ? 26 : 60, background: forte, fontSize: a.corpo, fontWeight: 700, lineHeight: 1.14, opacity: clamp01(chega * 2), transform: `scale(${(0.7 + 0.3 * chega).toFixed(4)})` }}>
              {cresce && !deitado && <svg width={a.corpo * 0.7} height={a.corpo * 0.8} viewBox="0 0 14 16" fill="none" stroke={tom} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M7 14.5V2M1.8 7 7 1.8 12.2 7" /></svg>}
              <div><Linhas bloco={a} tinta={tom} forte={tom} /></div>
            </div>
          );
        })()}
        {altoPe > 0 && <div style={{ position: "absolute", left: x0, top: y1 - altoPe, fontSize: pe.corpo, fontWeight: 500, lineHeight: 1.3, color: calma }}><Linhas bloco={pe} tinta={calma} forte={calma} /></div>}
        {assina > 0 && <div style={{ position: "absolute", left: entre(h.x, 0), top: entre(h.y, 0), width: entre(h.l, W), height: entre(h.a, H), borderRadius: entre(12, 0), background: chaoFim }} />}
        {assinaEm !== undefined && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.55} W={W} H={H} pilha={pilha} tinta={claro(chaoFim) ? "#15151a" : "#ffffff"} />}
      </div>
    </TelaCheia>
  );
};
