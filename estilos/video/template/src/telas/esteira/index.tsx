import { Img } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { Palco, TORTO, useLetras, useTintas, useVolta, type ArrastoProps } from "../arrasto";
import { Pedaco } from "../base";
import { mix } from "../../theme";

export type EsteiraProps = ArrastoProps & {
  /** de 3 a 8 imagens do projeto; `foco`: a altura da imagem que fica à vista no cartão, em % (padrão: 50) */
  itens: { midia: string; foco?: number }[];
  /** o que o botão diz antes e depois de apertado */
  antes?: string;
  depois?: string;
  /** a etiqueta torta, no alto à esquerda */
  dica?: string;
};

type Pontos = [number, number][];
/** Uma curva lisa pelos pontos (segundo, valor), sem passar deles. */
const curva = (t: number, p: Pontos) => {
  const n = p.length;
  if (t <= p[0]![0]) return p[0]![1];
  if (t >= p[n - 1]![0]) return p[n - 1]![1];
  let i = 0;
  while (t > p[i + 1]![0]) i++;
  const d = (j: number) => (p[j + 1]![1] - p[j]![1]) / (p[j + 1]![0] - p[j]![0]);
  const m = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const a = d(j - 1);
    const b = d(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = p[i + 1]![0] - p[i]![0];
  const s = (t - p[i]![0]) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p[i]![1] + (s3 - 2 * s2 + s) * h * m(i) + (-2 * s3 + 3 * s2) * p[i + 1]![1] + (s3 - s2) * h * m(i + 1);
};

/* Um giro: o botão é apertado (0,2 s), a fila anda uma (0,65) e mais uma (0,94), e o botão volta (1,1). Os números saíram
   de um post de referência, quadro a quadro; `tela.json` põe um som em cada um desses segundos. */
const GIRO = 1.3;
const ANDA1: Pontos = [[0.5, 0], [0.55, 0.036], [0.6, 0.18], [0.65, 0.55], [0.7, 0.855], [0.75, 0.98], [0.8, 1]];
const ANDA2: Pontos = [[0.883, 0], [0.9, 0.2], [0.95, 0.72], [1, 1], [1.09, 1.085], [1.167, 1.035], [1.255, 1]];
const BOTAO: Pontos = [[0.1, 1], [0.2, 0.925], [0.367, 1.035], [0.5, 1], [0.533, 0.93], [0.567, 0.56], [0.6, 0], [1.05, 0], [1.067, 0.14], [1.1, 0.72], [1.133, 1.015], [1.167, 1.11], [1.2, 1.08], [1.235, 1.015], [1.27, 1]];
const MAO_X: Pontos = [[0.5, 670], [0.55, 696], [0.6, 771], [0.65, 830], [0.7, 848], [0.75, 843], [0.95, 843], [1, 820], [1.05, 761], [1.1, 699], [1.15, 676], [1.2, 670]];
const MAO_Y: Pontos = [[0.5, 1076], [0.55, 1068], [0.6, 1053], [0.7, 1040], [0.95, 1040], [1, 1046], [1.05, 1056], [1.1, 1068], [1.17, 1076]];
const ACESO: Pontos = [[0.12, 1], [0.2, 0.992], [0.35, 1.014], [0.5, 1], [0.62, 0.95], [0.8, 0.93], [0.9, 0.93], [1.02, 1], [1.1, 1.01], [1.25, 1]];

const ALTO = 700;
/** O topo da caixa no desenho de 1350 de onde saem estas medidas. */
const Y0 = 455;

/** Imagens numa fila: a do meio acesa, e a cada aperto do botão a fila anda duas. */
export const Esteira: React.FC<EsteiraProps> = props => {
  const { em, dura, letra, cores, itens, antes, depois, dica } = props;
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.midia === "string").slice(0, 8);
  const n = lista.length;
  const passos = Math.max(1, Math.ceil(n / 2));
  // uma fila curta dá a volta duas vezes: o vídeo de um slide tem 3 s ou mais
  const giros = passos < 3 ? passos * 2 : passos;
  const t = useVolta(em, dura, giros * GIRO);
  const k = useTintas(cores);
  const f = useLetras(letra);
  const arquivo = useArquivo();

  const volta = Math.min(giros - 1, Math.floor(t / GIRO));
  const g = volta % passos;
  const u = t - volta * GIRO;
  // numa lista ímpar, o último giro anda uma só: a fila sempre fecha
  const dois = !(n % 2 && g === passos - 1);
  const andou = g * 2 + curva(u, ANDA1) + (dois ? curva(u, ANDA2) : 0);
  const feito = u >= 0.2167 && u < 0.8;
  const b = curva(u, BOTAO);
  const aceso = curva(u, ACESO);
  // com 3 ou 4, a fila se repete: ninguém some no meio do quadro
  const fila = n < 5 ? [...lista, ...lista] : lista;
  const cartoes = fila
    .map((item, i) => {
      let o = i - andou;
      o -= Math.round(o / fila.length) * fila.length;
      return { item, i, o };
    })
    .filter(c => Math.abs(c.o) < 2.3)
    .sort((x, y) => Math.abs(y.o) - Math.abs(x.o));
  const rotulo = (feito ? depois : antes) ?? "";
  const maior = Math.max((antes ?? "").length, (depois ?? "").length + 2);

  return (
    <Palco {...props} alto={ALTO} padrao={59.6} tintas={k}>
      {cartoes.map(({ item, i, o }) => {
        const a = Math.abs(o);
        const longe = Math.min(1, a);
        const lado = Math.sign(o);
        const e = aceso * (1 - longe) + 0.8 * longe;
        return (
          <div key={i} style={{ position: "absolute", left: 330, top: 552 - Y0, width: 420, height: 504, borderRadius: 38, overflow: "hidden", opacity: Math.min(1, (2.3 - a) / 0.3), transform: `translate(${(lado * (longe * 378 + Math.max(0, a - 1) * 346)).toFixed(2)}px, ${((1 - e) * -4).toFixed(2)}px) rotate(${(lado * longe * 2.6).toFixed(3)}deg) scale(${e.toFixed(4)})` }}>
            <Img src={arquivo(item.midia)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${typeof item.foco === "number" ? item.foco : 50}%`, display: "block" }} />
            <div style={{ position: "absolute", inset: 0, background: "#000000", opacity: 0.56 * longe }} />
          </div>
        );
      })}
      {dica && (
        <>
          <svg width="42" height="42" viewBox="0 0 24 24" style={{ position: "absolute", left: 351, top: 474 - Y0 }}>
            <path d="M2.5 10.5 21 3l-7.5 18.5-2.8-8.2z" fill="none" stroke={k.claro} strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
          <div style={{ position: "absolute", right: 725, top: 521 - Y0, rotate: `${TORTO}deg`, background: k.claro, color: k.tinta, fontFamily: f.texto, fontWeight: 700, fontSize: 24, lineHeight: 1.2, borderRadius: "20px 0 20px 20px", padding: "11px 17px", whiteSpace: "nowrap", boxShadow: `0 4px 0 ${mix(k.claro, "#000000", 0.35)}` }}>{dica}</div>
        </>
      )}
      {b > 0 && (
        <div style={{ position: "absolute", left: 350, top: 1004 - Y0 + 24 * Math.max(0, 1 - b), width: 380, height: 104, borderRadius: 99, background: feito ? k.marca : k.claro, color: k.tinta, display: "grid", placeItems: "center", fontFamily: f.titulo, fontWeight: 700, fontSize: Math.min(42, Math.floor(330 / (maior * 0.56))), letterSpacing: "-.03em", whiteSpace: "nowrap", transform: `scale(${b.toFixed(4)})` }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Pedaco id={feito ? "depois" : "antes"} como="span">
              <span>{rotulo}</span>
            </Pedaco>
            {feito && (
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 13l4.5 5L19 5.5" />
              </svg>
            )}
          </span>
        </div>
      )}
      <svg width="58" height="58" viewBox="0 0 24 24" style={{ position: "absolute", left: curva(u, MAO_X) - 8, top: curva(u, MAO_Y) - 5 - Y0, overflow: "visible", filter: "drop-shadow(0 5px 6px rgba(0,0,0,.4))", transform: `scale(${1 - 0.1 * (1 - Math.min(1, b)) * (u < 0.4 ? 1 : 0)})` }}>
        <path d="M3.5 2 18.6 14.2 11.9 15 15.2 21.7 11.9 23.2 8.7 16.4 3.9 20.9z" fill={k.tinta} stroke={k.marca} strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    </Palco>
  );
};
