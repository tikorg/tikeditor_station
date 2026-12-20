import { useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { cabeNaLinha } from "../../take/letra";
import { c, FPS, fonts } from "../../theme";
import { Pedaco } from "../base";
import { Familia, Linhas, Rotulo, useCanto, useFamilia, useLinhas, useSuperficie, type FamiliaProps } from "../familia";
import { useIdentidade } from "../identidade";
import { pesoDoTexto } from "../peso_da_ficha";

export type DegrausProps = FamiliaProps & {
  /** os degraus, do primeiro ao mais alto: de 2 a 5, curtos */
  itens: { texto: string; /** quando ele sobe; sem ele, um depois do outro com o cartão */ em?: number }[];
  /** a etiqueta em cima do primeiro degrau ("Você está aqui") (opcional) */
  aqui?: string;
  /** quando a etiqueta chega e o caminho começa a subir; sem ele, com a última palavra da frase */
  aquiEm?: number;
};

/** A escada: cada passo é um degrau mais alto, quem assiste está no primeiro, e o caminho sobe até o último. */
export const Degraus: React.FC<DegrausProps> = ({ em, ate, lado, rotulo, linhas, itens: ditos, aqui, aquiEm }) => {
  const frame = useCurrentFrame();
  const m = useFamilia(true);
  const ficha = useIdentidade();
  const s = useSuperficie();
  const itens = (Array.isArray(ditos) ? ditos : []).filter(i => i && typeof i.texto === "string" && i.texto.trim()).slice(0, 5);
  const N = itens.length;
  const alto = rotulo ? (m.cheia ? 80 : 60) * m.u : 0;
  const { prontas, alturaDoTexto, pousa } = useLinhas(linhas, em, m, (m.altura - alto) * (m.lado ? 1 : 0.4), true);
  const H = Math.max(240 * m.u, Math.min((m.cheia ? 660 : 420) * m.u, m.lado ? m.altura : m.altura - alto - alturaDoTexto - 50 * m.u));
  const vao = 14 * m.u;
  const W = N ? (m.largura - vao * (N - 1)) / N : 0;
  const altura = (i: number) => H * (0.29 + (N > 1 ? (0.6 * i) / (N - 1) : 0));
  const p = (n: number) => n * m.u * Math.min(1, H / (520 * m.u));
  // o nome do degrau quebra entre as palavras; a palavra mais comprida de todas manda no tamanho
  const corpo = itens.flatMap(i => i.texto.split(/\s+/)).reduce((k, w) => Math.min(k, cabeNaLinha(w, p(m.cheia ? 40 : 36), W - p(34), fonts.text)), p(m.cheia ? 40 : 36));
  const topo = itens.map((_, i) => ({ x: i * (W + vao) + W / 2, y: H - altura(i) - p(30) }));
  const chega = aquiEm ?? pousa - 0.25;
  const t = frame / FPS;
  const sobe = ramp(frame, F(chega + 0.35), F(chega + 1.35));
  const pontos = topo.slice(0, -1).flatMap((a, i) => Array.from({ length: 12 }, (_, k) => ({ x: a.x + ((topo[i + 1]!.x - a.x) * k) / 12, y: a.y + ((topo[i + 1]!.y - a.y) * k) / 12 })));
  // a bolinha sobe o caminho e recomeça, até o cartão sair
  const volta = Math.max(0, Math.min(1, ((((t - chega - 0.75) % 2.4) + 2.4) % 2.4) / 1.5));
  const q = ease.inOut(t < chega + 0.75 ? 0 : volta) * Math.max(0, N - 1);
  const j = Math.min(Math.max(0, N - 2), Math.floor(q));
  const bola = N > 1 ? { x: topo[j]!.x + (topo[j + 1]!.x - topo[j]!.x) * (q - j), y: topo[j]!.y + (topo[j + 1]!.y - topo[j]!.y) * (q - j) } : (topo[0] ?? { x: 0, y: 0 });
  const bate = ((((t - chega) % 1.1) + 1.1) % 1.1) / 1.1;
  const acesa = ramp(frame, F(chega + 0.65), F(chega + 0.85));
  const raio = useCanto(24) * m.u;
  const etiqueta = aqui ? cabeNaLinha(aqui, p(32), Math.max(W, p(250)) - p(48), fonts.text) : 0;
  const pula = spr(frame, F(chega), SPRINGS.pop);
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
        <div style={{ position: "relative", height: H, display: "flex", alignItems: "flex-end", gap: vao }}>
          {itens.map((item, i) => {
            const at = item.em !== undefined && Number.isFinite(item.em) ? F(item.em) : F(em) + 12 + i * 4;
            const x = ramp(frame, at, at + 18, ease.out);
            const naLista = (ditos as { texto: string }[]).indexOf(item);
            return (
              <Pedaco key={i} id={`itens.${naLista}`} em={item.em} style={{ flex: "none", width: W }}>
                <div style={{ position: "relative", height: altura(i), borderRadius: `${raio}px ${raio}px 0 0`, background: i ? s.fundo : c.accent, color: i ? s.texto : c.onAccent, transformOrigin: "50% 100%", transform: `scaleY(${x.toFixed(4)})`, overflow: "hidden" }}>
                  <span style={{ position: "absolute", left: p(20), right: p(10), bottom: p(24), fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 700), fontSize: corpo, lineHeight: 1.1, letterSpacing: "-0.025em", opacity: ramp(frame, at + 9, at + 16) }}>{item.texto}</span>
                </div>
              </Pedaco>
            );
          })}
          <svg viewBox={`0 0 ${m.largura.toFixed(1)} ${H.toFixed(1)}`} fill="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
            {pontos.map((o, i) => (
              <circle key={i} cx={o.x} cy={o.y} r={p(4.5)} fill={s.texto} opacity={(0.8 * Math.max(0, Math.min(1, (sobe - i / pontos.length) / 0.08))).toFixed(2)} />
            ))}
            <circle cx={bola.x} cy={bola.y} r={p(17)} fill={c.accent} opacity={acesa} />
            <circle cx={bola.x} cy={bola.y} r={p(17 + bate * 26)} stroke={c.accent} strokeWidth={p(5)} opacity={(acesa * (1 - bate) * 0.8).toFixed(3)} />
          </svg>
          {aqui && N > 0 && (
            <Pedaco id="aqui" em={chega} style={{ position: "absolute", left: 0, bottom: altura(0) + p(74) }}>
              <div style={{ position: "relative", whiteSpace: "nowrap", fontFamily: fonts.text, fontWeight: 700, fontSize: etiqueta, padding: `${p(16)}px ${p(24)}px`, borderRadius: 99, background: s.texto, color: s.avesso, transform: `scale(${pula.toFixed(3)})`, transformOrigin: `${p(52)}px 120%` }}>
                {aqui}
                <span aria-hidden style={{ position: "absolute", left: p(40), top: "calc(100% - 2px)", border: `${p(14)}px solid transparent`, borderTopColor: s.texto, borderBottom: 0 }} />
              </div>
            </Pedaco>
          )}
        </div>
      }
    />
  );
};
