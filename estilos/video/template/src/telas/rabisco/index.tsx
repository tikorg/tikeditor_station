import { createElement } from "react";
import { useCurrentFrame } from "remotion";
import { ease, F, ramp, spr, SPRINGS } from "../../take";
import { c, mix, sombraComBrilho, visualDaPeca } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { ICONES, type IconeDaBiblioteca } from "../icones";
import { Coluna, useFolha } from "../numero/folha";
import { desenhado, EscritaAMao, larguraDaMao, letrasDe, quadrosDaEscrita, semente, SetaAMao, sorteio, SublinhadoAMao } from "../mao";

/* (2026-12-07, dynamic edit E4) A folha-resumo desenhada à mão: uma folha clara onde a caneta escreve o título e o
   sublinha, e depois desenha cada item traço a traço (um ícone da biblioteca, ~0,4 s), uma seta curva até um
   segundo ícone quando o item é uma troca ("foto → vídeo"), e o rótulo à mão embaixo, que escurece de cinza para
   preto. Tudo em tinta escura, só UM item na cor da marca (`colorido`): o olho vai nele. Os ícones, os rótulos e
   o item colorido são do pedido. */

/** O papel: um branco quente. (2026-12-11, CONTRATO_PEDIDOS 164) No visual com brilho, a lousa: o escuro da folha. */
const PAPEL = "#fbf9f4";
const papel = () => (visualDaPeca() === "brilho" ? c.light : PAPEL);
/** A tinta da caneta (no visual com brilho, o giz: a letra clara). */
const TINTA = "#1c1c22";
const tintaDaCaneta = () => (visualDaPeca() === "brilho" ? c.ink : TINTA);
/** Quadros que um ícone leva para se desenhar (o medido: ~0,4 s). */
const QUADROS_DO_ICONE = 12;
/** Sem o segundo dito, um item a cada 0,6 s (o medido). */
const ENTRE_ITENS = 0.6;

export type ItemDoRabisco = { icone: IconeDaBiblioteca; rotulo?: string; para?: IconeDaBiblioteca; em?: number };

export type RabiscoProps = TelaBase & {
  /** o título, escrito à mão e sublinhado ("a consulta") */
  titulo: string;
  /** os itens: o ícone, o rótulo à mão, um segundo ícone para onde a seta vai (opcional) e quando é dito */
  itens: ItemDoRabisco[];
  /** o número do item (a partir de 1) que sai na cor da marca; os outros, só tinta (opcional) */
  colorido?: number;
};

type Forma = { t: string; cheio?: boolean } & Record<string, string | number | boolean | undefined>;

/** Um ícone da biblioteca desenhado traço a traço com a caneta: cada forma depois da outra, em `quadros`. Uma
    forma cheia pinta no fim. O traço treme de leve (um filtro de ruído pela semente), como à mão. */
const IconeAMao: React.FC<{ nome: string; tamanho: number; at: number; tinta: string; fundo?: string; s: number; quadros?: number }> = ({ nome, tamanho, at, tinta, fundo, s, quadros = QUADROS_DO_ICONE }) => {
  const frame = useCurrentFrame();
  const formas = (Object.hasOwn(ICONES, nome) ? ICONES[nome]! : []) as Forma[];
  if (!formas.length || frame < at) return <div style={{ width: tamanho, height: tamanho }} />;
  const n = formas.length;
  const cada = quadros / n;
  const id = `rabisco-${Math.round(s * 1e6)}`;
  const pinta = ramp(frame, at + quadros - 2, at + quadros + 4, ease.out);
  const disco = fundo ? spr(frame, at + quadros - 3, SPRINGS.pop) : 0;
  return (
    <div style={{ position: "relative", width: tamanho, height: tamanho }}>
      {fundo && <div style={{ position: "absolute", inset: "-8%", borderRadius: "46% 54% 50% 48%", background: fundo, transform: `scale(${Math.min(1.08, disco).toFixed(4)}) rotate(${(-8 + 16 * sorteio(s, 3)).toFixed(1)}deg)`, opacity: Math.min(1, disco * 1.5) }} />}
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={tinta} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" style={{ position: "relative", overflow: "visible", display: "block" }}>
        <defs>
          <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={Math.round(s * 97)} />
            <feDisplacementMap in="SourceGraphic" scale={0.7} />
          </filter>
        </defs>
        <g filter={`url(#${id})`}>
          {formas.map(({ t, cheio, ...geo }, i) => {
            const p = desenhado(frame, at + i * cada, Math.max(2, Math.round(cada)));
            if (frame < at + i * cada) return null;
            return createElement(t, { key: i, ...geo, pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - p, ...(cheio ? { fill: tinta, fillOpacity: pinta } : {}) });
          })}
        </g>
      </svg>
    </div>
  );
};

/** A folha-resumo desenhada: o título à mão sublinhado e os itens (ícone traço a traço, seta, rótulo), um colorido. */
export const Rabisco: React.FC<RabiscoProps> = ({ em, ate, lado, titulo, itens, colorido }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const lista = (Array.isArray(itens) ? itens : []).filter(it => it && typeof it.icone === "string").slice(0, 6);
  const s = semente(`${titulo}|${lista.map(it => `${it.icone}${it.rotulo ?? ""}`).join("|")}`);
  const corpo = p(74);
  const escreve = F(em) + 5;
  const escrita = quadrosDaEscrita(letrasDe(titulo ?? ""));
  const sublinha = escreve + escrita + 1;
  const base = sublinha + 7;
  const entradas: number[] = [];
  lista.forEach((it, i) => {
    const dito = typeof it.em === "number" && Number.isFinite(it.em) ? F(it.em) : base + F(i * ENTRE_ITENS);
    entradas.push(Math.max(base, i ? entradas[i - 1]! + 6 : 0, dito));
  });
  const colunas = lista.length > 2 ? 2 : Math.max(1, lista.length);
  const icone = p(lista.length > 4 ? 96 : 116);
  const larguraDoTitulo = larguraDaMao(titulo ?? "", corpo);
  // a largura de uma célula da grade (a folha de 840 menos as margens, dividida pelas colunas): um rótulo mais largo
  // que ela escreve menor, até caber. A conta é pelas letras (a letra à mão tem ~0,33 da altura de largura por
  // caractere, medido; 0,36 deixa folga), nunca pelo canvas: no quadro em que se mede, a fonte ainda pode não ter
  // carregado, e a conta de reserva (0,5) encolhia o rótulo à toa
  const celula = (p(840) - 2 * p(50) - (colunas - 1) * p(40)) / colunas;
  const corpoDoRotulo = (rotulo: string) => Math.max(p(26), Math.min(p(44), celula / (Math.max(1, Array.from(rotulo).length) * 0.36)));
  // a folha respira devagar (nunca congela)
  const t = frame - F(em);
  const balanco = -1 + 0.4 * Math.sin(t / 29 + s * 5);
  const marca = c.accent;
  // (CONTRATO_PEDIDOS 164) na lousa do visual com brilho, o item marcado na cor do brilho (a da marca some no escuro)
  const tintaDoMarcado = visualDaPeca() === "brilho" ? c.glow : mix(c.accent, "#000000", 0.08);
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={840}>
      <div style={{ transform: `rotate(${balanco.toFixed(3)}deg)`, transformOrigin: "50% 40%" }}>
        <div style={{ background: papel(), borderRadius: p(14), boxShadow: visualDaPeca() === "brilho" ? sombraComBrilho(p(1)) : "0 26px 60px rgba(0,0,0,.38), 0 5px 14px rgba(0,0,0,.2)", padding: `${p(46)}px ${p(50)}px ${p(54)}px` }}>
          <Pedaco id="titulo">
            <div style={{ position: "relative", display: "inline-block", paddingBottom: corpo * 0.3 }}>
              <EscritaAMao texto={titulo ?? ""} at={escreve} corpo={corpo} tinta={tintaDaCaneta()} inclina={-1.5} />
              <div style={{ position: "absolute", left: 0, top: corpo * 1.12 }}>
                <SublinhadoAMao largura={Math.min(larguraDoTitulo * 1.04, p(700))} at={sublinha} tinta={tintaDaCaneta()} espessura={Math.max(2, corpo * 0.06)} s={(s * 3) % 1} />
              </div>
            </div>
          </Pedaco>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas}, 1fr)`, columnGap: p(40), rowGap: p(34), marginTop: p(30) }}>
            {lista.map((it, i) => {
              const at = entradas[i]!;
              const cor = colorido === i + 1;
              const tinta = cor ? tintaDoMarcado : tintaDaCaneta();
              const temPara = typeof it.para === "string" && Object.hasOwn(ICONES, it.para);
              const setaEm = at + QUADROS_DO_ICONE;
              const paraEm = setaEm + 8;
              const rotuloEm = (temPara ? paraEm : at) + QUADROS_DO_ICONE + 1;
              const rotulo = typeof it.rotulo === "string" ? it.rotulo : "";
              // o rótulo escreve em cinza e escurece até a tinta depois de escrito (o medido)
              const escuro = ramp(frame, rotuloEm + quadrosDaEscrita(letrasDe(rotulo)), rotuloEm + quadrosDaEscrita(letrasDe(rotulo)) + 10, ease.inOut);
              const tintaDoRotulo = mix("#8d8b86", cor ? tintaDoMarcado : tintaDaCaneta(), escuro);
              const ss = sorteio(s, 10 + i);
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: p(10) }}>
                  <div style={{ display: "flex", alignItems: "center", gap: p(22) }}>
                    <IconeAMao nome={it.icone} tamanho={icone} at={at} tinta={tinta} fundo={cor ? mix(marca, "#ffffff", 0.78) : undefined} s={ss} />
                    {temPara && (
                      <>
                        <div style={{ position: "relative", width: p(80), height: icone * 0.5 }}>
                          <div style={{ position: "absolute", left: 0, top: icone * 0.32 }}>
                            <SetaAMao fim={{ x: p(80), y: 0 }} at={setaEm} quadros={8} forma="curva" espessura={Math.max(2, p(5))} tinta={tinta} s={(ss * 5) % 1} dobra={-1} />
                          </div>
                        </div>
                        <IconeAMao nome={it.para!} tamanho={icone} at={paraEm} tinta={tinta} s={(ss * 9) % 1} />
                      </>
                    )}
                  </div>
                  {rotulo && (
                    <Pedaco id={`itens.${i}`} em={it.em}>
                      <EscritaAMao texto={rotulo} at={rotuloEm} corpo={corpoDoRotulo(rotulo)} tinta={tintaDoRotulo} grossura="caneta" inclina={-1 + 2 * ss} />
                    </Pedaco>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Coluna>
  );
};
