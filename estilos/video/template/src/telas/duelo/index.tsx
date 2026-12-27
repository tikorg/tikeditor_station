import { alpha, c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Cenario, letraDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { chega, pousa } from "../escuro";
import { itensDaCena, numeroEscrito, seg } from "../titulo_da_cena";

/* DUELO DE NÚMEROS (2026-12-27): duas escolhas frente a frente, critério por critério; os dois números contam juntos e as
   barras saem do meio, na proporção de verdade entre eles. O critério que decide fica numa caixa. */

type Linha = { criterio?: string; a: number; b: number; prefixo?: string; sufixo?: string; casas?: number; destaque?: boolean; em?: number };
export type DueloProps = TelaBase & {
  forma?: FormaDaCena;
  esquerda: string;
  direita: string;
  /** a linha embaixo dos nomes: em que condições a comparação vale */
  base?: string;
  itens: Partial<Linha>[];
  pergunta?: string;
  perguntaEm?: number;
  cor?: string;
  corDaDireita?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const canais = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const longe = (a: string, b: string) => { const [p, q] = [canais(a), canais(b)]; return Math.hypot(...p.map((v, i) => v - q[i]!)); };

export const Duelo: React.FC<DueloProps> = ({ em, ate, lado, forma, esquerda, direita, base, itens, pergunta, perguntaEm, cor, corDaDireita, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const b2 = tonsDaCena(corDaDireita ?? "marca2").fio;
  // duas cores que se confundem não são dois lados
  const [ca, cb] = [k.fio, longe(k.fio, b2) > 90 ? b2 : mix(c.accent, "#ffffff", 0.86)];
  const lista = itensDaCena(itens, 5).filter((i): i is Linha => Number.isFinite(i.a) && Number.isFinite(i.b));
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        const dentro = W - 104;
        const corpoNome = Math.min(104, (dentro * 0.43) / (0.74 * Math.max(3, String(esquerda ?? "").length, String(direita ?? "").length)));
        const [n1, risco, selo] = [chega(t, em + 0.08, 0.4), chega(t, em + 0.15, 0.5), pousa(t, em + 0.3, 0.4)];
        const topo = 44 + corpoNome * 1.12;
        const inicio = topo + (base ? 92 : 46);
        const pe = pergunta ? 92 : 36;
        const vao = 16;
        const alt = Math.min(210, (H - inicio - pe - vao * (lista.length - 1)) / Math.max(1, lista.length));
        const sobra = Math.max(0, H - inicio - pe - lista.length * alt - vao * (lista.length - 1)) / 2;
        const nome = (texto: string, id: string, dir: boolean) => (
          <div style={{ position: "absolute", top: 40, [dir ? "right" : "left"]: 52, opacity: n1, transform: `translateX(${((1 - n1) * (dir ? 40 : -40)).toFixed(1)}px)` }}>
            <Pedaco id={id}><div style={{ fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: corpoNome, lineHeight: 1.08, letterSpacing: "-.02em", color: k.texto, whiteSpace: "nowrap" }}>{texto}</div></Pedaco>
          </div>
        );
        return (
          <>
            <div style={{ position: "absolute", left: -500, top: 0, width: 900, height: H, background: `radial-gradient(50% 50% at 50% 50%, ${alpha(ca, 0.22)} 0%, ${alpha(ca, 0)} 100%)` }} />
            <div style={{ position: "absolute", left: W - 400, top: 0, width: 900, height: H, background: `radial-gradient(50% 50% at 50% 50%, ${alpha(cb, 0.16)} 0%, ${alpha(cb, 0)} 100%)` }} />
            {nome(esquerda, "esquerda", false)}
            {nome(direita, "direita", true)}
            <div style={{ position: "absolute", left: 52, top: topo, width: (dentro / 2) * risco, height: 5, borderRadius: 9, background: ca }} />
            <div style={{ position: "absolute", right: 52, top: topo, width: (dentro / 2) * risco, height: 5, borderRadius: 9, background: cb }} />
            <div style={{ position: "absolute", left: W / 2 - 30, top: topo - 28, width: 60, height: 60, borderRadius: 99, background: "#ffffff", color: "#14151c", display: "grid", placeItems: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 44, lineHeight: 1, paddingBottom: 5, boxSizing: "border-box", transform: `scale(${selo.toFixed(3)})` }}>×</div>
            {base && <div style={{ position: "absolute", left: 52, right: 52, top: topo + 38, textAlign: "center", opacity: chega(t, em + 0.35, 0.4) }}><Pedaco id="base"><div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: Math.min(29, dentro / (0.54 * base.length)), color: k.suave, whiteSpace: "nowrap" }}>{base}</div></Pedaco></div>}
            {lista.map((it, i) => {
              const quando = seg(it.em, em + 0.55 + i * 0.5);
              const p = chega(t, quando, 0.55);
              const surge = chega(t, quando, 0.25);
              const chao = chega(t, em + 0.3 + i * 0.06, 0.3);
              const maior = Math.max(Math.abs(it.a), Math.abs(it.b)) || 1;
              const casas = Math.max(0, Math.min(2, Math.round(seg(it.casas, Number.isInteger(it.a) && Number.isInteger(it.b) ? 0 : 1))));
              const escrito = (v: number, q = 1) => `${it.prefixo ? `${it.prefixo} ` : ""}${numeroEscrito(v * q, casas)}${it.sufixo ?? ""}`;
              const corpo = Math.min(64, alt * 0.36, (dentro / 2 - 50) / (0.58 * Math.max(escrito(it.a).length, escrito(it.b).length)));
              const indice = itens.indexOf(it);
              const numero = (v: number, dir: boolean) => (
                <div style={{ position: "absolute", [dir ? "left" : "right"]: dentro / 2 + 22, top: "31%", fontFamily: fonts.text, fontWeight: 800, fontSize: corpo, lineHeight: 1.1, color: k.texto, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{escrito(v, p)}</div>
              );
              return (
                <div key={i} style={{ position: "absolute", left: 52, width: dentro, top: inicio + sobra + i * (alt + vao), height: alt, borderRadius: 26, opacity: chao, background: it.destaque ? `linear-gradient(180deg, ${alpha(k.base, 0.5)}, ${alpha(k.base, 0.3)})` : undefined, boxShadow: it.destaque ? `inset 0 0 0 2px ${alpha(k.fio, 0.35 + 0.4 * p)}` : undefined }}>
                  <div style={{ opacity: surge }}>
                    {it.criterio && <div style={{ position: "absolute", left: 20, right: 20, top: "7%", textAlign: "center" }}><Pedaco id={`itens.${indice}`}><div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: Math.min(31, alt * 0.19, (dentro - 60) / (0.54 * it.criterio.length)), lineHeight: 1.2, color: "rgba(255,255,255,.86)", whiteSpace: "nowrap" }}>{it.criterio}</div></Pedaco></div>}
                    {numero(it.a, false)}
                    {numero(it.b, true)}
                  </div>
                  <div style={{ position: "absolute", left: 28, right: 28, bottom: alt * 0.13, height: 9, borderRadius: 9, background: "rgba(255,255,255,.09)" }}>
                    <div style={{ position: "absolute", right: "50%", marginRight: 2, height: 9, borderRadius: "9px 0 0 9px", background: ca, width: `${((Math.abs(it.a) / maior) * 49.6 * p).toFixed(2)}%` }} />
                    <div style={{ position: "absolute", left: "50%", marginLeft: 2, height: 9, borderRadius: "0 9px 9px 0", background: cb, width: `${((Math.abs(it.b) / maior) * 49.6 * p).toFixed(2)}%` }} />
                  </div>
                </div>
              );
            })}
            {pergunta && <div style={{ position: "absolute", left: 52, right: 52, bottom: 30, textAlign: "center", opacity: chega(t, seg(perguntaEm, em + 0.9 + lista.length * 0.5), 0.35) }}><Pedaco id="pergunta"><div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: Math.min(36, dentro / (0.56 * pergunta.length)), color: k.texto, whiteSpace: "nowrap" }}>{pergunta}</div></Pedaco></div>}
          </>
        );
      }}
    </Cenario>
  );
};
