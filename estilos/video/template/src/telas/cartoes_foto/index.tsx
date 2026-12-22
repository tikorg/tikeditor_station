import type { TelaBase } from "../base";
import { assenta, CartaoBranco, chega, entreCaixas, itensDe, PalcoClaro, quando, type Caixa } from "../claro";
import { Dinheiro, Notas } from "./dinheiro";

/* CARTÕES DE FOTO (2026-12-22): a fala cita coisas e cada uma chega num cartão branco com foto ou vídeo; quando chega a
   próxima, as que já estavam se rearrumam para dar lugar (1 grande, 2 empilhados, 2 em cima e 1 embaixo, 4 em grade).
   O nome (ou o logo da empresa) abre no pé do cartão na palavra dita. Com `dinheiroEm`, os cartões sobem e maços de
   dinheiro caem e empilham embaixo de cada um; com `dinheiro: "notas"`, umas notas soltas pousam (um preço baixo). */

export type CartoesFotoProps = TelaBase & {
  /** de 1 a 4 cartões, na ordem da fala */
  itens: {
    /** a foto ou o vídeo (o id de uma mídia do projeto) */
    midia?: string;
    /** o segundo do arquivo em que o vídeo começa */
    inicio?: number;
    /** o nome no pé do cartão */
    texto?: string;
    /** o logo da empresa no lugar do nome (o id de uma imagem do projeto) */
    logo?: string;
    /** o segundo em que o cartão chega */
    em?: number;
    /** o segundo em que o nome ou o logo abre no pé (sem ele, junto com o cartão) */
    nomeEm?: number;
    /** outra foto ou outro vídeo que troca no mesmo cartão */
    troca?: string;
    /** o segundo da troca */
    trocaEm?: number;
  }[];
  /** "macos" (padrão): maços caem e empilham até virar um bloco; "notas": poucas notas soltas */
  dinheiro?: "macos" | "notas";
  /** o segundo em que o dinheiro começa a cair (sem ele, não há dinheiro) */
  dinheiroEm?: number;
};

/** O lugar de cada cartão quando há `n` deles na área. */
const arranjo = (n: number, a: Caixa, deitado: boolean, vao: number): Caixa[] => {
  const meia = (a.w - vao) / 2;
  if (deitado) {
    if (n === 1) return [{ x: a.x + a.w * 0.2, y: a.y, w: a.w * 0.6, h: a.h }];
    const w = Math.min((a.w - vao * (n - 1)) / n, a.h * 0.86);
    const x0 = a.x + (a.w - w * n - vao * (n - 1)) / 2;
    const h = Math.min(a.h, w * 1.12);
    return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + vao), y: a.y + (a.h - h) / 2, w, h }));
  }
  if (n === 1) return [{ x: a.x + a.w * 0.04, y: a.y + a.h * 0.03, w: a.w * 0.92, h: a.h * 0.94 }];
  const alto = (a.h - vao) / 2;
  if (n === 2) return [0, 1].map(i => ({ x: a.x, y: a.y + i * (alto + vao), w: a.w, h: alto }));
  const topo = [0, 1].map(i => ({ x: a.x + i * (meia + vao), y: a.y, w: meia, h: alto }));
  if (n === 3) return [...topo, { x: a.x, y: a.y + alto + vao, w: a.w, h: alto }];
  return [...topo, ...topo.map(c => ({ ...c, y: a.y + alto + vao }))];
};

export const CartoesFoto: React.FC<CartoesFotoProps> = ({ em, ate, itens, dinheiro = "macos", dinheiroEm }) => (
  <PalcoClaro em={em} ate={ate}>
    {({ t, u, area, deitado }) => {
      const lista = itensDe(itens, 4).map((it, i) => ({ ...it, chega: quando(it.em, em, i === 0 ? 0 : i * 0.35) }));
      const n = lista.length;
      const cai = quando(dinheiroEm, em);
      const vao = 26 * u;
      // cada chegada é um arranjo novo; o dinheiro também (os cartões vão para o alto, lado a lado)
      const doAlto = { ...area, h: area.h * (deitado ? 0.46 : dinheiro === "notas" ? 0.56 : 0.42) };
      const passos: { quando: number; caixas: Caixa[] }[] = lista.map((it, i) => ({ quando: it.chega, caixas: arranjo(i + 1, area, deitado, vao) }));
      if (Number.isFinite(cai)) {
        const w = Math.min((area.w - vao * (n - 1)) / Math.max(1, n), n === 1 ? area.w * (deitado ? 0.4 : 0.78) : Infinity);
        passos.push({ quando: cai - 0.25, caixas: lista.map((_, i) => ({ x: area.x + (area.w - w * n - vao * (n - 1)) / 2 + i * (w + vao), y: doAlto.y, w, h: doAlto.h })) });
      }
      const caixaDe = (i: number) => {
        let caixa: Caixa | null = null;
        for (const passo of passos) {
          const alvo = passo.caixas[i];
          if (!alvo || t < passo.quando) continue;
          caixa = caixa ? entreCaixas(caixa, alvo, assenta(t, passo.quando, 0.46)) : alvo;
        }
        return caixa;
      };
      // deitado a pilha é baixa e larga: o alto dela subiria no nome do cartão
      const folga = (deitado ? 96 : 20) * u;
      const pe = { x: area.x, y: doAlto.y + doAlto.h + folga, w: area.w, h: area.h - doAlto.h - folga + (deitado ? 60 * u : 0) };
      return (
        <>
          {lista.map((it, i) => {
            const caixa = caixaDe(i);
            if (!caixa) return null;
            const e = i === 0 && it.chega < 0.05 ? 1 : assenta(t, it.chega, 0.42);
            const troca = quando(it.trocaEm, em);
            const de = em + it.chega;
            const fotos = it.troca && Number.isFinite(troca) ? [{ midia: it.midia, inicio: it.inicio, de, ate: em + troca }, { midia: it.troca, de: em + troca, ate }] : [{ midia: it.midia, inicio: it.inicio, de, ate }];
            return (
              <CartaoBranco
                key={i}
                caixa={caixa}
                u={u}
                fotos={fotos}
                n={i}
                texto={it.texto}
                logo={it.logo}
                pe={chega(t, quando(it.nomeEm, em, it.chega), 0.3)}
                id={`itens.${i}`}
                style={{ opacity: Math.min(1, e * 2.2), transform: `translateY(${((1 - e) * 130 * u).toFixed(1)}px) scale(${(0.9 + 0.1 * e).toFixed(4)})`, zIndex: i }}
              />
            );
          })}
          {Number.isFinite(cai) && t >= cai && (dinheiro === "notas" ? <Notas caixa={pe} t={t - cai} u={u} /> : lista.slice(0, 2).map((_, i) => {
            const alvo = passos.at(-1)!.caixas[i]!;
            const meio = Math.min(2, n);
            const w = pe.w / meio;
            return <Dinheiro key={i} caixa={{ x: n > 2 ? pe.x + i * w : alvo.x, y: pe.y, w: n > 2 ? w : alvo.w, h: pe.h }} t={t - cai - i * 0.13} dura={Math.max(1.4, ate - em - cai)} semente={i} />;
          }))}
        </>
      );
    }}
  </PalcoClaro>
);
