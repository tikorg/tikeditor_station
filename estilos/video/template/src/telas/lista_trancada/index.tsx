import { useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { cabeNaLinha } from "../../take/letra";
import { alpha, c, fonts } from "../../theme";
import { Pedaco } from "../base";
import { Familia, Linhas, Rotulo, useCanto, useFamilia, useLinhas, useSuperficie, type FamiliaProps } from "../familia";
import { useIdentidade } from "../identidade";
import { pesoDoTexto } from "../peso_da_ficha";

export type ListaTrancadaProps = FamiliaProps & {
  /** os itens, na ordem: o texto está ali, fora de foco, até destrancar */
  itens: { texto: string }[];
  /** quando o primeiro destranca; sem ele, 0,5 s depois da última palavra da frase */
  abreEm?: number;
  /** quantos destrancam (padrão 1: só o primeiro) */
  abertos?: number;
};

/** A lista inteira está ali, trancada e fora de foco; na palavra certa o primeiro item destranca. */
export const ListaTrancada: React.FC<ListaTrancadaProps> = ({ em, ate, lado, rotulo, linhas, itens: ditos, abreEm, abertos = 1 }) => {
  const frame = useCurrentFrame();
  const m = useFamilia(true);
  const ficha = useIdentidade();
  const s = useSuperficie();
  const canto = useCanto(36);
  const itens = (Array.isArray(ditos) ? ditos : []).filter(i => i && typeof i.texto === "string" && i.texto.trim()).slice(0, 6);
  const alto = rotulo ? (m.cheia ? 80 : 60) * m.u : 0;
  const { prontas, alturaDoTexto, pousa } = useLinhas(linhas, em, m, (m.altura - alto) * (m.lado ? 1 : 0.46), true);
  const livre = m.lado ? m.altura : m.altura - alto - alturaDoTexto - (m.cheia ? 70 : 36) * m.u;
  const h = Math.max(60 * m.u, Math.min((m.cheia ? 142 : 92) * m.u, livre / Math.max(1, itens.length)));
  const corpo = Math.min(48 * m.u, h * 0.36);
  const recuo = h * 0.26;
  const abre = abreEm ?? pousa + 0.5;
  const n = Math.max(0, Math.min(itens.length, Math.round(Number.isFinite(abertos) ? abertos : 1)));
  const surge = ramp(frame, F(em) + 6, F(em) + 24, ease.out);
  const cadeado = h * 0.35;
  const largo = m.largura - recuo * 2 - h * 0.45 - h * 0.21 - cadeado - h * 0.2;
  const letra = itens.reduce((k, i) => Math.min(k, cabeNaLinha(i.texto, corpo, largo, fonts.text)), corpo);
  const t = (frame - F(em)) / 30;
  return (
    <Familia
      em={em}
      ate={ate}
      lado={lado}
      m={m}
      prontas={prontas}
      texto={
        <>
          <Rotulo texto={rotulo} em={em} m={m} />
          <Linhas prontas={prontas} m={m} />
        </>
      }
      desenho={
        <div style={{ position: "relative", borderRadius: canto * m.u, background: s.fundo, overflow: "hidden", opacity: Math.min(1, surge * 1.5), transform: `translateY(${((1 - surge) * 120 * m.u).toFixed(1)}px)` }}>
          {itens.map((item, i) => {
            const x = ramp(frame, F(em) + 9 + i * 3.4, F(em) + 22 + i * 3.4, ease.out);
            const aqui = F(abre) + i * 9;
            const z = i < n ? ramp(frame, aqui, aqui + 13, ease.inOut) : 0;
            const solta = i < n ? ramp(frame, aqui - 3, aqui + 6, ease.out) : 0;
            const treme = i < n && frame > aqui - 15 && frame < aqui - 3 ? Math.sin((frame - aqui) * 2.3) * 5 * m.u : 0;
            const cor = z > 0.35 ? c.onAccent : s.texto;
            const naLista = (ditos as { texto: string }[]).indexOf(item);
            return (
              <Pedaco key={i} id={`itens.${naLista}`} em={em}>
                <div data-trancado={i < n ? "abre" : "fica"} style={{ position: "relative", display: "flex", alignItems: "center", gap: h * 0.21, height: h, padding: `0 ${recuo}px`, borderTop: i ? `${Math.max(1, 3 * m.u)}px solid ${s.linha}` : undefined, color: cor, opacity: x }}>
                  <span aria-hidden style={{ position: "absolute", inset: 0, background: c.accent, transformOrigin: "0% 50%", transform: `scaleX(${z.toFixed(4)})` }} />
                  <span style={{ position: "relative", flex: "none", width: h * 0.45, height: h * 0.45, borderRadius: h * 0.1, background: alpha(cor, 0.14), display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: h * 0.24, fontVariantNumeric: "tabular-nums" }}>{i + 1}</span>
                  <span style={{ position: "relative", flex: 1, minWidth: 0, whiteSpace: "nowrap", fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 700), fontSize: letra, letterSpacing: "-0.02em", opacity: 0.75 + 0.25 * z, filter: z < 1 ? `blur(${(15 * m.u * (letra / (48 * m.u)) * (1 - z)).toFixed(1)}px)` : undefined, transform: `translateX(${((1 - x) * 60 * m.u).toFixed(1)}px)` }}>{item.texto}</span>
                  <svg viewBox="0 0 50 50" width={cadeado} height={cadeado} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" style={{ position: "relative", flex: "none", overflow: "visible", opacity: 0.55 + 0.45 * Math.max(solta, z), transform: `translateX(${treme.toFixed(1)}px) scale(${(1 + 0.18 * Math.sin(solta * Math.PI)).toFixed(3)})` }}>
                    <path d="M15 24v-8a10 10 0 0 1 20 0v8" style={{ transformOrigin: "35px 24px", transform: `translate(0px, ${(-8 * solta).toFixed(1)}px) rotate(${(-24 * solta).toFixed(1)}deg)` }} />
                    <rect x={9} y={24} width={32} height={22} rx={5} fill="currentColor" stroke="none" />
                  </svg>
                </div>
              </Pedaco>
            );
          })}
          {/* a luz que passa pela lista, para ela nunca ficar parada */}
          <span aria-hidden style={{ position: "absolute", top: 0, bottom: 0, width: 260 * m.u, left: ((t * 520) % 1500) * m.u - 280 * m.u, background: `linear-gradient(90deg, transparent, ${alpha(s.texto, 0.12)}, transparent)`, pointerEvents: "none" }} />
        </div>
      }
    />
  );
};
