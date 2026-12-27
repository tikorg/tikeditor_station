import { useId } from "react";
import { alpha, fonts, mix } from "../../theme";
import { type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Aviso, Cenario, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { chega, meio } from "../escuro";
import { alturaDoTitulo, itensDaCena, Marca, numeroEscrito, seg, TituloDaCena } from "../titulo_da_cena";

/* PLANTA QUE VIRA PROJETO (2026-12-27): a planta se risca a nanquim no papel; na palavra uma mancha da cor da conta nasce
   no cômodo do assunto e toma o quadro, e o traço vira branco, como uma cópia heliográfica. Depois acendem o cômodo e a
   medida. Os cômodos podem ser os do imóvel de verdade (em metros); sem eles, a planta da biblioteca, com o aviso. */

type Movel = "sala" | "quarto" | "cozinha" | "banheiro" | "varanda" | "escada" | "mesa" | "vazio";
type Porta = "cima" | "baixo" | "esquerda" | "direita" | "nenhuma";
export type Comodo = { nome?: string; tipo?: Movel; x: number; y: number; largura: number; fundo: number; porta?: Porta };
export type PlantaAzulProps = TelaBase & {
  forma?: FormaDaCena;
  rotulo?: string;
  nome?: string;
  itens?: Partial<Comodo>[];
  inundaEm?: number;
  /** o nome do cômodo que acende, e quando */
  destaque?: string;
  destaqueEm?: number;
  /** a medida embaixo ("7,80 m"); sem ela, a largura dos cômodos dados */
  medida?: string;
  medidaEm?: number;
  aviso?: string;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const CASA: Comodo[] = [
  { nome: "Escada", tipo: "escada", x: 0, y: 0, largura: 1.9, fundo: 2, porta: "nenhuma" },
  { nome: "Entrada", tipo: "vazio", x: 1.9, y: 0, largura: 3.1, fundo: 2, porta: "baixo" },
  { nome: "Cozinha", tipo: "cozinha", x: 5, y: 0, largura: 2.8, fundo: 3.2, porta: "esquerda" },
  { nome: "Sala", tipo: "sala", x: 0, y: 2, largura: 5, fundo: 3.2, porta: "nenhuma" },
  { nome: "Lavabo", tipo: "banheiro", x: 5, y: 3.2, largura: 2.8, fundo: 2, porta: "esquerda" },
  { nome: "Varanda", tipo: "varanda", x: 0, y: 5.2, largura: 7.8, fundo: 2.4, porta: "nenhuma" },
];
const vale = (c: Partial<Comodo>): c is Comodo => [c.x, c.y, c.largura, c.fundo].every(Number.isFinite) && c.largura! > 0.2 && c.fundo! > 0.2;
const cx = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const oval = (x: number, y: number, rx: number, ry: number) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

/** O que se risca dentro de um cômodo, em metros, preso às paredes dele. */
const movelDe = ({ tipo, x, y, largura: w, fundo: h }: Comodo): string[] => {
  const g = 0.18;
  if (tipo === "quarto") { const [l, c] = [Math.min(1.8, w * 0.6), Math.min(2.1, h * 0.62)]; const a = x + (w - l) / 2; return [cx(a, y + g, l, c), cx(a + l * 0.08, y + g + 0.12, l * 0.38, 0.42), cx(a + l * 0.54, y + g + 0.12, l * 0.38, 0.42), `M${a} ${y + g + c * 0.36}h${l}`]; }
  if (tipo === "sala") return [cx(x + w * 0.3, y + g, w * 0.4, h * 0.17), oval(x + w / 2, y + h * 0.42, w * 0.13, h * 0.09), cx(x + w * 0.24, y + h * 0.72, w * 0.52, h * 0.2)];
  if (tipo === "cozinha") return [cx(x + g, y + g, w - 2 * g, 0.6), cx(x + w * 0.2, y + g + 0.12, w * 0.24, 0.36), oval(x + w * 0.66, y + g + 0.3, 0.13, 0.13), oval(x + w * 0.82, y + g + 0.3, 0.13, 0.13), cx(x + w - g - 0.6, y + g + 0.7, 0.6, h * 0.4)];
  if (tipo === "banheiro") return [cx(x + w - g - 0.9, y + g, 0.9, Math.min(1.3, h - 2 * g)), oval(x + w * 0.3, y + g + 0.3, 0.2, 0.27), cx(x + w * 0.3 - 0.24, y + g - 0.06, 0.48, 0.14)];
  if (tipo === "varanda") return [cx(x + 0.3, y + 0.55, w - 0.6, h - 0.85), cx(x + w * 0.36, y + h * 0.42, w * 0.28, h * 0.32), cx(x + w * 0.31, y + h * 0.5, w * 0.03, h * 0.16), cx(x + w * 0.66, y + h * 0.5, w * 0.03, h * 0.16)];
  if (tipo === "mesa") return [cx(x + w * 0.25, y + h * 0.3, w * 0.5, h * 0.26), oval(x + w / 2, y + h * 0.7, 0.24, 0.24)];
  if (tipo === "escada") return Array.from({ length: 7 }, (_, i) => `M${x + g} ${y + g + (i * (h - 2 * g)) / 6}h${w - 2 * g}`);
  return [];
};
/** A porta: o vão na parede (apaga o traço) e o arco da folha. */
const portaDe = ({ porta, x, y, largura: w, fundo: h }: Comodo) => {
  const v = Math.min(0.85, w * 0.4, h * 0.6);
  if (porta === "cima" || porta === "baixo") { const [a, b, s] = [x + w * 0.62, porta === "cima" ? y : y + h, porta === "cima" ? 1 : -1]; return { vao: `M${a} ${b}h${v}`, arco: `M${a} ${b}v${s * v}A${v} ${v} 0 0 ${s > 0 ? 0 : 1} ${a + v} ${b}` }; }
  if (porta === "esquerda" || porta === "direita") { const [a, b, s] = [porta === "esquerda" ? x : x + w, y + h * 0.55, porta === "esquerda" ? 1 : -1]; return { vao: `M${a} ${b}v${v}`, arco: `M${a} ${b}h${s * v}A${v} ${v} 0 0 ${s > 0 ? 1 : 0} ${a} ${b + v}` }; }
  return null;
};
/** A mancha: um contorno que ondula enquanto cresce, sempre igual no mesmo quadro. */
const mancha = (x: number, y: number, r: number, vida: number) =>
  `M${Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const q = r * (1 + 0.13 * Math.sin(a * 3 + 0.7 + vida) + 0.08 * Math.sin(a * 5 - 1.9 - vida * 1.6) + 0.04 * Math.sin(a * 9 + 2.2));
    return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`;
  }).join("L")}Z`;

export const PlantaAzul: React.FC<PlantaAzulProps> = ({ em, ate, lado, forma, rotulo, nome, itens, inundaEm, destaque, destaqueEm, medida, medidaEm, aviso, cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const clip = `m${useId().replace(/[^\w-]/g, "")}`;
  const dados = itensDaCena(itens, 14).filter(vale);
  const dele = dados.length > 0;
  const comodos = dele ? dados : CASA;
  const inunda = seg(inundaEm, em + 1.3);
  const doDestaque = destaque ? comodos.find(c => c.nome?.toLowerCase() === destaque.trim().toLowerCase()) : undefined;
  const acende = Math.max(inunda + 0.3, seg(destaqueEm, inunda + 0.55));
  const [x0, y0] = [Math.min(...comodos.map(c => c.x)), Math.min(...comodos.map(c => c.y))];
  const [lw, lh] = [Math.max(...comodos.map(c => c.x + c.largura)) - x0, Math.max(...comodos.map(c => c.y + c.fundo)) - y0];
  const escrita = medida ?? (dele ? `${numeroEscrito(lw, 2)} m` : "");
  const papel = "#e6e5dc", azul = mix(k.base, "#0d1f4a", 0.42);
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        const alto = alturaDoTitulo({ rotulo, nome, largura: W - 104, corpo: 66 }) || 30;
        const area = { x: 84, y: alto + 40, w: W - 168, h: H - alto - 40 - (escrita ? 118 : 76) };
        const z = Math.min(area.w / lw, area.h / lh);
        const [mx, my] = [area.x + (area.w - lw * z) / 2 - x0 * z, area.y + (area.h - lh * z) / 2 - y0 * z];
        const centro = doDestaque ?? { x: x0 + lw * 0.3, y: y0 + lh * 0.3, largura: lw * 0.4, fundo: lh * 0.4 };
        const [bx, by] = [mx + (centro.x + centro.largura / 2) * z, my + (centro.y + centro.fundo / 2) * z];
        const cresce = meio(t, inunda, 0.55);
        const cheio = cresce >= 1;
        // o bastante para encher o quadro em volta da cena, em pé e deitado
        const FORA = 760;
        const tinta = mancha(bx, by, 1900 * cresce ** 2.1, t * 3);
        const folha = (deAzul: boolean, sem: boolean) => {
          const [traco, fundo] = deAzul ? ["#f3f7ff", azul] : ["#23221f", papel];
          const luz = deAzul ? chega(t, acende, 0.4) : 0;
          const cota = deAzul ? chega(t, Math.max(inunda + 0.45, seg(medidaEm, acende + 0.35)), 0.4) : 0;
          const pe = my + (y0 + lh) * z + 40;
          const [e, d] = [mx + x0 * z, mx + (x0 + lw) * z];
          const corpo = Math.max(21, Math.min(30, z * 0.34));
          return (
            <>
              {!sem && <div style={{ position: "absolute", left: -FORA, top: -FORA, width: W + 2 * FORA, height: H + 2 * FORA, background: fundo }} />}
              {deAzul && !sem && <div style={{ position: "absolute", left: -FORA, top: -FORA, width: W + 2 * FORA, height: H + 2 * FORA, backgroundImage: "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />}
              <TituloDaCena t={t} em={em} rotulo={rotulo} nome={nome} k={k} letra={letra} largura={W - 104} corpo={66} cor={traco} corDoRotulo={alpha(traco, 0.75)} semMarca={sem} />
              <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <g transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)}) scale(${z.toFixed(4)})`} fill="none" stroke={traco} strokeLinejoin="round">
                  {luz > 0 && doDestaque && <rect x={doDestaque.x} y={doDestaque.y} width={doDestaque.largura} height={doDestaque.fundo} fill="#ffffff" opacity={0.24 * luz} stroke="none" />}
                  {comodos.map((c, i) => {
                    // as paredes primeiro, um cômodo atrás do outro; o miolo vem em cima
                    const atraso = em + 0.12 + (i / comodos.length) * 0.4;
                    const [p, q] = [meio(t, atraso, 0.45), meio(t, atraso + 0.25, 0.4)];
                    const porta = portaDe(c);
                    if (p <= 0) return null;
                    return (
                      <g key={i}>
                        <path d={cx(c.x, c.y, c.largura, c.fundo)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} strokeWidth={(c.tipo === "varanda" ? 2.4 : 5.5) / z} />
                        {q > 0 && movelDe(c).map((d2, n) => <path key={n} d={d2} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} strokeWidth={2 / z} opacity={0.85} />)}
                        {q > 0 && porta && <path d={porta.arco} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} strokeWidth={2 / z} />}
                      </g>
                    );
                  })}
                  {comodos.map((c, i) => { const p = portaDe(c); return p && t > em + 0.6 ? <path key={i} d={p.vao} stroke={fundo} strokeWidth={9 / z} /> : null; })}
                </g>
                {cota > 0 && escrita && (
                  <path d={`M${e} ${pe - 10}v20M${d} ${pe - 10}v20M${e} ${pe}h${((d - e) / 2 - escrita.length * 9 - 14) * cota}M${d} ${pe}h${-((d - e) / 2 - escrita.length * 9 - 14) * cota}`} stroke={traco} strokeWidth={2} opacity={cota} />
                )}
              </svg>
              {comodos.map((c, i) => {
                const p = chega(t, em + 0.55 + i * 0.05, 0.3);
                if (!c.nome || p <= 0) return null;
                // onde o desenho do cômodo deixa a letra livre
                // (2026-12-27) num pedido real o arco da porta de baixo cortou o nome: na mesa ele vai para cima dela, no resto para o lado da porta
                const mesa = c.tipo === "mesa", desvia = c.porta === "baixo" && ["quarto", "cozinha", "banheiro"].includes(c.tipo ?? "");
                const f = mesa ? (c.porta === "cima" ? 0.86 : 0.15) : c.tipo === "sala" ? 0.6 : c.tipo === "varanda" ? 0.13 : c.tipo === "vazio" || !c.tipo ? (c.porta === "baixo" ? 0.3 : c.porta === "cima" ? 0.72 : 0.5) : c.tipo === "escada" ? 0.5 : 0.82;
                const cabe = Math.min(corpo, (c.largura * z * (desvia ? 0.56 : 0.92)) / (0.56 * c.nome.length));
                const texto = <span style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: cabe, lineHeight: 1.1, color: traco, background: c.tipo === "escada" ? fundo : undefined, padding: "0 6px", whiteSpace: "nowrap" }}>{c.nome}</span>;
                return (
                  <div key={i} style={{ position: "absolute", left: mx + (c.x + c.largura * (desvia ? 0.31 : 0.5)) * z, top: my + (c.y + c.fundo * f) * z, transform: "translate(-50%, -50%)", opacity: p }}>
                    {dele ? <Marca id={`itens.${itens!.indexOf(c)}`} sem={sem}>{texto}</Marca> : texto}
                  </div>
                );
              })}
              {cota > 0 && escrita && (
                <div style={{ position: "absolute", left: e, width: d - e, top: pe - 20, textAlign: "center", opacity: cota }}>
                  <Marca id="medida" sem={sem}><div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 30, lineHeight: "40px", color: traco }}>{escrita}</div></Marca>
                </div>
              )}
            </>
          );
        };
        return (
          <>
            {!cheio && folha(false, false)}
            {cresce > 0 && !cheio && (
              <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <path d={tinta} fill={azul} />
              </svg>
            )}
            {cresce > 0 && (
              <div style={{ position: "absolute", inset: 0, clipPath: cheio ? undefined : `url(#${clip})` }}>
                <svg width={0} height={0} style={{ position: "absolute" }}><clipPath id={clip} clipPathUnits="userSpaceOnUse"><path d={tinta} /></clipPath></svg>
                {folha(true, !cheio)}
              </div>
            )}
            <Aviso t={t} em={em} texto={aviso ?? (dele ? "" : "planta ilustrativa")} cor={cresce > 0.6 ? "rgba(255,255,255,.75)" : "rgba(35,34,31,.7)"} ponto={cresce > 0.6 ? "#ffffff" : azul} style={{ top: undefined, bottom: 26 }} />
          </>
        );
      }}
    </Cenario>
  );
};
