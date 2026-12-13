import { useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, type CascaPedida, type Saida } from "../cascas";
import { CursorDoCartao, Chao } from "../pecas_do_cartao";

export type FilaProps = TelaBase & {
  /** a pele do painel de cada cartão: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como a fila sai */
  saida?: Saida;
  /** de 3 a 5 cartões: a foto (ou a cor da marca), a pílula, o título e até dois números com a unidade */
  itens: { titulo: string; selo?: string; foto?: string; valor?: string; unidade?: string; valor2?: string; unidade2?: string }[];
  /** o cartão que começa no meio, em foco (a partir de 1; padrão 2) */
  foco?: number;
  /** o segundo em que o cursor arrasta: a fila anda um cartão */
  passaEm?: number;
  /** o segundo em que o cartão em foco cresce e os outros somem */
  abreEm?: number;
  /** (2026-12-07, o D13 de um vídeo de referência) como a fila anda no `passaEm`: "desliza" (padrão: o cursor arrasta e ela desliza 24
      quadros) ou "seco" (num corte seco ela está uma casa adiante, com o foco já no cartão novo, sem cursor) */
  anda?: "desliza" | "seco";
};

/** Uma fila de cartões de foto com um em foco: é trazida de lado, o cursor arrasta para o próximo, o do meio abre. */
export const Fila: React.FC<FilaProps> = ({ em, ate, lado, casca, saida, itens, foco = 2, passaEm, abreEm, anda: jeito }) => {
  const frame = useCurrentFrame();
  const { p, layout } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em - 1, ate, "montar", saida ?? "levado");
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.titulo === "string").slice(0, 5);
  const deitado = layout.id === "youtube";
  const w = p(deitado ? 440 : 520);
  const h = p(deitado ? 600 : 700);
  const passo = w + p(36);
  // a fila é trazida de fora do quadro: o conjunto inteiro desliza, ninguém aparece do nada
  const traz = spr(frame, F(em), SPRINGS.glide);
  // ("seco": a casa toda no quadro do `passaEm`, um degrau; o D13 mediu um corte seco de 1 quadro)
  const seco = jeito === "seco";
  const anda = passaEm === undefined ? 0 : seco ? (frame >= F(passaEm) ? 1 : 0) : ramp(frame, F(passaEm), F(passaEm) + 24, ease.inOut);
  const abre = abreEm === undefined ? 0 : ramp(frame, F(abreEm), F(abreEm) + 16, ease.inOut);
  const meio = Math.max(0, Math.min(lista.length - 1, foco - 1)) + (lista.length > 1 ? Math.min(anda, lista.length - 1 - Math.max(0, Math.min(lista.length - 1, foco - 1))) : 0);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={deitado ? 1520 : 900}>
      <div style={{ ...mov.style, position: "relative", height: h + p(20) }}>
        {/* (no corte seco ninguém arrasta: sem cursor) */}
        {!seco && <CursorDoCartao toques={[{ em: passaEm, x: 76, y: 52 }]} tamanho={p(58)} />}
        {lista.map((item, i) => {
          const longe = Math.min(1, Math.abs(i - meio));
          const m = spr(frame, F(em + 0.75 + i * 0.14), SPRINGS.pop);
          const escala = 1 - 0.14 * longe + 0.14 * abre * (1 - longe);
          return (
            <div key={i} style={{ position: "absolute", left: "50%", top: p(10), width: w, height: h, marginLeft: -w / 2, borderRadius: p(40), overflow: "hidden", fontFamily: fonts.text, boxShadow: k.sombra, zIndex: longe < 0.5 ? 2 : 1, opacity: (1 - 0.45 * longe) * (1 - abre * longe), transform: `translateX(${(i - meio) * passo + (1 - traz) * p(1500)}px) scale(${escala})` }}>
              <div style={{ position: "absolute", inset: 0, filter: `saturate(${1 - 0.25 * longe}) brightness(${1 - 0.18 * longe})` }}>
                <Chao foto={item.foto} n={i} />
              </div>
              {item.selo && <span style={{ position: "absolute", left: p(22), top: p(22), background: "rgba(255,255,255,.92)", color: "#16151b", borderRadius: 999, padding: `${p(8)}px ${p(18)}px`, fontWeight: 700, fontSize: p(21), opacity: Math.min(1, m * 2.5), transform: `scale(${0.5 + 0.5 * m})` }}>{item.selo}</span>}
              <div style={{ position: "absolute", left: p(14), right: p(14), bottom: p(14), opacity: Math.min(1, m * 2.5), transform: `translateY(${(1 - m) * p(26)}px)` }}>
                <Caixa casca={pele} raio={p(28)} style={{ padding: `${p(22)}px ${p(24)}px`, display: "flex", flexDirection: "column", gap: p(12), boxShadow: k.borda }}>
                  <Pedaco id={`itens.${i}`}>
                    <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(34), lineHeight: 1.1 }}>{item.titulo}</div>
                  </Pedaco>
                  {(item.valor || item.valor2) && (
                    <div style={{ display: "flex", gap: p(30), fontSize: p(20), color: k.suave }}>
                      {[[item.valor, item.unidade], [item.valor2, item.unidade2]].map(([v, u], n) =>
                        v ? (
                          <span key={n} style={{ display: "flex", flexDirection: "column" }}>
                            <b style={{ fontFamily: fonts.display, fontSize: p(34), lineHeight: 1.1, color: k.texto }}>{v}</b>
                            {u}
                          </span>
                        ) : null,
                      )}
                    </div>
                  )}
                </Caixa>
              </div>
            </div>
          );
        })}
      </div>
    </Moldura>
  );
};
