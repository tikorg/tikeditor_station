import { Img } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { Dica, Palco, Ponteiro, mola, seg, solta, useLetras, useTintas, useVolta, vai, type ArrastoProps } from "../arrasto";
import { Pedaco } from "../base";
import { Icone, type IconeDaBiblioteca } from "../icones";

export type LequeProps = ArrastoProps & {
  /** de 3 a 6 cartões: o nome curto, a cor do papel, e a figura (uma imagem do projeto ou um ícone) */
  itens: { nome: string; cor?: string; midia?: string; icone?: IconeDaBiblioteca }[];
  /** o campo que recebe os cartões: o que ele diz vazio e cheio, e como se conta */
  campo?: { vazio?: string; cheio?: string; um?: string; varios?: string };
  /** a etiqueta torta embaixo */
  dica?: string;
};

const PAPEIS = ["#ffb27a", "#cdb6ff", "#fff7ec", "#8ee0b4", "#ff8a8a"];
/** A ordem em que a mão pega: nunca da esquerda para a direita. */
const ORDEM: Record<number, number[]> = { 3: [1, 2, 0], 4: [2, 0, 3, 1], 5: [3, 1, 4, 0, 2], 6: [3, 1, 5, 2, 0, 4] };
const PASSO: Record<number, number> = { 3: 236, 4: 206, 5: 166, 6: 142 };
/** Com seis, os cartões são menores e abrem menos: os das pontas não saem do quadro. */
const JEITO = { cartao: 1, giro: 12.5, desce: 22 };
const JEITO_DE_SEIS = { cartao: 0.86, giro: 9, desce: 12 };
const ALTO = 700;
/** O topo da caixa no desenho de 1350 de onde saem estas medidas. */
const Y0 = 540;

/** Cartões em leque que a mão leva, um a um, para dentro de um campo; o botão é apertado e eles voltam. */
export const Leque: React.FC<LequeProps> = props => {
  const { em, dura, letra, cores, itens, campo, dica } = props;
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.nome === "string").slice(0, 6);
  const n = lista.length;
  const ordem = ORDEM[n] ?? lista.map((_, i) => i);
  const volta = 0.95 + n * 0.6;
  const t = useVolta(em, dura, volta + 0.65);
  const k = useTintas(cores);
  const f = useLetras(letra);
  const arquivo = useArquivo();
  const passo = PASSO[n] ?? 236;
  const jeito = n === 6 ? JEITO_DE_SEIS : JEITO;
  // com seis, o vizinho cobre a direita de cada cartão: o nome e a figura ficam à esquerda, e o nome cabe no que se vê
  const seis = n === 6;
  const letraDeSeis = Math.max(24, Math.min(37, Math.floor(150 / (Math.max(1, ...lista.map(i => i.nome.length)) * 0.52))));

  const pega = (i: number) => 0.4 + i * 0.6;
  const vez = (j: number) => ordem.indexOf(j);
  // onde cada cartão está no leque, e quanto dele ainda é ocupado: os que ficam se juntam
  const ocupa = lista.map((_, i) => (t >= volta ? 1 : 1 - vai(seg(t, pega(vez(i)) + 0.2, pega(vez(i)) + 0.58))));
  const total = ocupa.reduce((a, b) => a + b, 0);
  const lugar = (j: number) => {
    const o = ocupa.slice(0, j).reduce((a, b) => a + b, 0) + ocupa[j]! / 2 - total / 2;
    return { x: 540 + o * passo, y: 740 + o * o * jeito.desce, r: o * jeito.giro };
  };
  const mao = (j: number, em_ = t) => {
    const a = pega(vez(j));
    return { sobe: solta(seg(em_, a, a + 0.2)), cai: vai(seg(em_, a + 0.2, a + 0.52)) };
  };
  const ponto = (j: number) => {
    const l = lugar(j);
    const { sobe, cai } = mao(j);
    // pego, ele sobe, mas nunca passa do topo do leque: ali em cima fica o que o slide escreve
    const alto = Math.max(0, Math.min(56, l.y - 746));
    return { x: l.x + (540 - l.x) * cai, y: l.y - alto * sobe * (1 - cai) + (1072 - l.y) * cai, r: l.r * (1 - cai), e: 1 + 0.05 * sobe * (1 - cai) - 0.73 * cai };
  };
  const dentro = t >= volta ? 0 : ordem.filter((_, i) => t >= pega(i) + 0.5).length;
  const vem = mola(seg(t, volta, volta + 0.5));
  const engole = ordem.reduce((b, _, i) => {
    const x = seg(t, pega(i) + 0.5, pega(i) + 0.72);
    return x > 0 && x < 1 ? Math.sin(x * Math.PI) : b;
  }, 0);
  const aperto = Math.sin(seg(t, volta - 0.23, volta) * Math.PI);

  // o caminho da mão: do botão a cada cartão, dele ao campo, e de volta ao botão
  const botao = [918, 1118] as const;
  const caminho: [number, number, number][] = [[0, ...botao]];
  ordem.forEach((j, i) => {
    const p = ponto(j);
    caminho.push([pega(i), p.x + 30, p.y + 40], [pega(i) + 0.2, p.x + 30, p.y - 10], [pega(i) + 0.5, 560, 1130]);
  });
  caminho.push([volta - 0.33, ...botao], [volta + 0.65, ...botao]);
  let q = 0;
  while (q < caminho.length - 2 && t >= caminho[q + 1]![0]) q++;
  const a = caminho[q]!;
  const b = caminho[q + 1]!;
  const m = vai(seg(t, a[0], b[0]));

  return (
    <Palco {...props} alto={ALTO} padrao={65.9} tintas={k}>
      {lista.map((item, j) => {
        let p = ponto(j);
        let o = 1;
        if (t >= volta) {
          const l = lugar(j);
          // o balanço da mola fica na abertura e no giro: para cima ele passaria do topo do leque
          const chega = Math.min(1, vem);
          p = { x: 540 + (l.x - 540) * vem, y: l.y + 300 * (1 - chega), r: l.r * vem, e: 0.5 + 0.5 * chega };
          o = seg(t, volta, volta + 0.12);
        } else if (mao(j).cai >= 1) o = 0;
        return (
          <div key={j} style={{ position: "absolute", left: 0, top: 0, width: 250, height: 380, opacity: o, transform: `translate(${(p.x - 125).toFixed(2)}px, ${(p.y - 190 - Y0).toFixed(2)}px) rotate(${p.r.toFixed(3)}deg) scale(${(p.e * jeito.cartao).toFixed(4)})` }}>
            <div style={{ boxSizing: "border-box", width: "100%", height: "100%", borderRadius: 24, border: `7px solid ${k.claro}`, background: item.cor || PAPEIS[j % PAPEIS.length], color: "#23102e", padding: "16px 12px", boxShadow: "0 18px 40px rgba(0,0,0,.47)", display: "flex", flexDirection: "column", alignItems: "center", overflow: "hidden" }}>
              <Pedaco id={`itens.${j}`} style={{ width: "100%" }}>
                <div style={{ fontFamily: f.titulo, fontWeight: 800, fontSize: seis ? letraDeSeis : item.nome.length > 11 ? 31 : 37, letterSpacing: "-.04em", lineHeight: 1.2, textAlign: seis ? "left" : "center", whiteSpace: "nowrap" }}>{item.nome}</div>
              </Pedaco>
              <div style={{ flex: 1, width: "100%", minHeight: 0, display: "grid", placeItems: seis ? "center start" : "center" }}>
                {item.midia ? <Img src={arquivo(item.midia)} style={{ width: "100%", height: 280, objectFit: "contain" }} /> : item.icone ? <Icone nome={item.icone} tamanho={seis ? 134 : 150} cor="#23102e" traco={1.8} /> : null}
              </div>
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 108, right: 108, top: 1010 - Y0, height: 124, boxSizing: "border-box", borderRadius: 32, background: k.claro, color: "#5f5663", display: "flex", alignItems: "center", gap: 20, padding: "0 24px 0 30px", fontFamily: f.texto, fontSize: 37, transform: `scale(${1 + 0.018 * engole})` }}>
        <Icone nome="plus" tamanho={44} traco={2.2} />
        <span style={{ flex: 1, whiteSpace: "nowrap" }}>{(dentro ? campo?.cheio : campo?.vazio) ?? ""}</span>
        {dentro > 0 && (
          <span style={{ background: k.tinta, color: k.marca, fontWeight: 700, fontSize: 29, borderRadius: 99, padding: "13px 26px", whiteSpace: "nowrap" }}>
            {dentro} {(dentro === 1 ? campo?.um : campo?.varios) ?? ""}
          </span>
        )}
        <span style={{ width: 80, height: 80, borderRadius: "50%", background: k.marca, color: k.tinta, display: "grid", placeItems: "center", flex: "none", transform: `scale(${1 - 0.16 * aperto})` }}>
          <Icone nome="arrow-up" tamanho={48} traco={3} />
        </span>
      </div>
      {dica && (
        <Dica tintas={k} familia={f.texto} style={{ left: 140, top: 1166 - Y0 }}>
          {dica}
        </Dica>
      )}
      <Ponteiro x={a[1] + (b[1] - a[1]) * m} y={a[2] + (b[2] - a[2]) * m - Y0} tintas={k} aperto={aperto} />
    </Palco>
  );
};

