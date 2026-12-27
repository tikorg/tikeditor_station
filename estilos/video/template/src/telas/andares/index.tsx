import { useMemo } from "react";
import { alpha, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Aviso, Cenario, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { chega, pousa } from "../escuro";
import { bloco, emOrdem, olhar, sombra, traco, type NaTela, type Olhar, type Solido } from "../espaco";
import { alturaDoTitulo, itensDaCena, seg, TituloDaCena } from "../titulo_da_cena";
import { PISOS, type Piso, type TipoDePiso } from "./pisos";

/* ANDARES QUE SE ABREM (2026-12-27): um imóvel de dois ou três andares em volume, um em cima do outro; na palavra eles
   se separam e mostram o que tem dentro, e uma linha fina leva ao nome de cada um. Os andares são os da biblioteca. */

export type AndaresProps = TelaBase & {
  forma?: FormaDaCena;
  rotulo?: string;
  nome?: string;
  abreEm?: number;
  /** de cima para baixo, como se lê */
  itens: { tipo?: TipoDePiso; andar?: string; nome?: string; em?: number }[];
  aviso?: string;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const GIRO = -0.62, SOBE = 0.8, PAREDE = 0.95;
const PADRAO: TipoDePiso[] = ["quartos", "sala", "garagem"];
const pisoDe = (tipo: unknown, i: number): Piso => PISOS[(typeof tipo === "string" && tipo in PISOS ? tipo : PADRAO[i % 3]) as TipoDePiso];
const chao = (ver: Olhar, x0: number, z0: number, x1: number, z1: number) => traco([ver(x0, 0, z1), ver(x0, 0, z0), ver(x1, 0, z0), ver(x1, 0, z1)]);
/** Tudo o que pode aparecer de um andar, para medir o tamanho dele na tela. */
const pontas = (ver: Olhar): NaTela[] => [-4.65, 4.65].flatMap(x => [-3.65, 5.9].flatMap(z => [ver(x, -0.35, z), ver(x, z > 0 ? 0.2 : PAREDE, z)]));

/** Um andar desenhado uma vez só: abrir é mover o desenho pronto, sem refazer conta por quadro. */
const desenhar = (ver: Olhar, p: Piso, laje: string) => {
  const solidos: Solido[] = [
    ...p.paredes.map(([x1, z1, x2, z2, h = PAREDE]) => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, w: Math.abs(x2 - x1) + 0.16, d: Math.abs(z2 - z1) + 0.16, h, cor: "#d9d5cc" })),
    ...p.coisas,
    ...(p.frente?.coisas ?? []),
  ];
  return {
    base: [...(p.frente ? bloco(ver, { x: 0, z: 3.5 + p.frente.fundo / 2, y: -0.2, w: 9.16, d: p.frente.fundo, h: 0.2, cor: p.frente.cor }) : []), ...bloco(ver, { x: 0, z: 0, y: -0.3, w: 9.16, d: 7.16, h: 0.3, cor: laje }, p.chao)],
    manchas: (p.manchas ?? []).map(([x0, z0, x1, z1, cor]) => ({ d: chao(ver, x0, z0, x1, z1), cor })),
    sombras: solidos.filter(s => (s.y ?? 0) < 0.1).map(s => sombra(ver, s, 0.4)).join(""),
    dentro: `${chao(ver, -4.5, -3.5, 4.5, 3.5)}${p.frente ? chao(ver, -4.5, 3.5, 4.5, 3.5 + p.frente.fundo) : ""}`,
    faces: emOrdem(solidos, GIRO).flatMap(i => bloco(ver, solidos[i]!, i < p.paredes.length ? "#ffffff" : undefined)),
  };
};

export const Andares: React.FC<AndaresProps> = ({ em, ate, lado, forma, rotulo, nome, abreEm, itens, aviso = "imagem ilustrativa", cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const lista = itensDaCena(itens, 3);
  const abre = seg(abreEm, em + 0.6);
  const tipos = lista.map(i => i.tipo).join();
  const nomeado = lista.some(i => i.nome || i.andar);
  const caixaDe = (W: number, H: number) => {
    const corpo = H > 900 ? 82 : 58;
    const alto = (alturaDoTitulo({ rotulo, nome, largura: W - 104, corpo }) || 20) + 14;
    return { corpo, alto, larg: nomeado ? W * 0.69 : W * 0.86, alt: H - alto - 60 };
  };
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        const { corpo, alto, larg, alt } = caixaDe(W, H);
        return (
          <>
            <TituloDaCena t={t} em={em} rotulo={rotulo} nome={nome} k={k} letra={letra} largura={W - 104} corpo={corpo} />
            <Pilha key={tipos} {...{ t, em, abre, lista, W, H, alto, larg, alt }} fio={k.fio} texto={k.texto} luz={k.base} laje={mix(k.base, "#3a3d46", 0.7)} />
            <Aviso t={t} em={em} texto={aviso} cor={k.suave} ponto={k.fio} style={{ top: undefined, right: undefined, left: 52, bottom: 14 }} />
          </>
        );
      }}
    </Cenario>
  );
};

const Pilha: React.FC<{ t: number; em: number; abre: number; lista: AndaresProps["itens"]; W: number; H: number; alto: number; larg: number; alt: number; fio: string; texto: string; luz: string; laje: string }> = ({ t, em, abre, lista, W, H, alto, larg, alt, fio, texto, luz, laje }) => {
  const n = Math.max(1, lista.length);
  const tipos = lista.map(i => i.tipo).join();
  const cena = useMemo(() => {
    const base = { giro: GIRO, sobe: SOBE, dist: 34, w: 1000, cx: 0, cy: 0 };
    const medir = pontas(olhar({ ...base, h: 1000 }));
    const lados = (i: 0 | 1) => [Math.min(...medir.map(p => p[i])), Math.max(...medir.map(p => p[i]))] as const;
    const [[x0, x1], [y0, y1]] = [lados(0), lados(1)];
    // cada andar aberto ocupa uma faixa; o quintal de um entra por trás do de baixo
    const faixa = (y1 - y0) * 0.78;
    const z = Math.min(larg / (x1 - x0), alt / ((y1 - y0) + faixa * (n - 1)));
    const ver = olhar({ ...base, h: 1000 * z });
    const sobra = ver(0, PAREDE + 0.3, 0)[1] - ver(0, 0, 0)[1];
    return { andares: lista.map((it, i) => desenhar(ver, pisoDe(it.tipo, i), laje)), esq: x0 * z, dir: x1 * z, topo: y0 * z, pe: y1 * z, faixa: faixa * z, junto: -sobra, ponta: ver(4.6, PAREDE * 0.6, 3.5) };
  }, [tipos, n, larg, alt, laje]);
  const p = pousa(t, abre, 0.5);
  const passo = cena.junto + (cena.faixa - cena.junto) * p;
  const total = cena.pe - cena.topo + passo * (n - 1);
  const x = 48 - cena.esq;
  const y = alto + 10 + (H - alto - 60 - total) / 2 - cena.topo;
  const surge = chega(t, em + 0.1, 0.45);
  return (
    <>
      <div style={{ position: "absolute", left: x + cena.esq - 60, top: alto - 20, width: cena.dir - cena.esq + 120, height: H - alto, background: `radial-gradient(50% 50% at 50% 50%, ${alpha(luz, 0.3)} 0%, ${alpha(luz, 0)} 100%)` }} />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: surge }}>
        {cena.andares.map((_, j) => {
          const i = n - 1 - j; // o de baixo primeiro
          const a = cena.andares[i]!;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${(y + i * passo + (1 - surge) * 30).toFixed(1)})`}>
              {a.base.map((f, m) => <path key={m} d={f.d} fill={f.cor} />)}
              {a.manchas.map((f, m) => <path key={m} d={f.d} fill={f.cor} />)}
              <clipPath id={`piso-${i}-${Math.round(em * 100)}`}><path d={a.dentro} /></clipPath>
              <path d={a.sombras} fill="#1b1d24" opacity={0.2} clipPath={`url(#piso-${i}-${Math.round(em * 100)})`} />
              {a.faces.map((f, m) => <path key={m} d={f.d} fill={f.cor} stroke={f.cor} strokeWidth={0.6} strokeLinejoin="round" />)}
            </g>
          );
        })}
      </svg>
      {lista.map((it, i) => {
        const quando = seg(it.em, abre + 0.55 + i * 0.3);
        const [a, b] = [chega(t, quando, 0.25), chega(t, quando + 0.12, 0.3)];
        if (a <= 0 || !(it.nome || it.andar)) return null;
        const [px, py] = [x + cena.ponta[0], y + i * passo + cena.ponta[1]];
        const tx = x + cena.dir + 34;
        const cabe = W - tx - 24;
        const maior = Math.max(...String(it.nome ?? "").split(/\s+/).map(q => q.length), 1);
        return (
          <div key={i}>
            <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              <circle cx={px} cy={py} r={6 * a} fill={fio} />
              <path d={`M${px} ${py}H${px + (tx - 14 - px) * a}`} stroke={fio} strokeWidth={2.5} />
            </svg>
            <div style={{ position: "absolute", left: tx, top: py - 18, width: cabe, opacity: b, transform: `translateX(${((1 - b) * -10).toFixed(1)}px)` }}>
              <Pedaco id={`itens.${i}`}>
              {it.andar && <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 23, letterSpacing: ".12em", textTransform: "uppercase", color: fio, lineHeight: 1.5 }}>{it.andar}</div>}
              {it.nome && <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: Math.min(36, cabe / (0.6 * maior)), lineHeight: 1.18, color: texto }}>{it.nome}</div>}
              </Pedaco>
            </div>
          </div>
        );
      })}
    </>
  );
};
