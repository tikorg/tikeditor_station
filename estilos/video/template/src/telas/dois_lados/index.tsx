import { useCurrentFrame } from "remotion";
import { clamp01, ease, F, ramp, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import { noiteDaMarca } from "../aparencia";
import { Pedaco } from "../base";
import { Familia, Linhas, Rotulo, useCanto, useFamilia, useLinhas, type FamiliaProps } from "../familia";
import { MidiaDoCartao } from "../videos/midia";

/** A mesma conversa nos dois lados: de um, ninguém responde; do outro, a resposta chega. */
export type ConversaDosLados = {
  /** o que a pessoa escreveu */
  mensagem: string;
  /** a hora ("23:04") (opcional) */
  hora?: string;
  /** a resposta do lado que responde */
  resposta?: string;
  /** o que fica combinado, com um certo na frente ("Sábado, 9h, marcado") (opcional) */
  feito?: string;
  /** o que se lê no lado sem resposta ("Sem resposta") (opcional) */
  silencio?: string;
};
export type DoisLadosProps = FamiliaProps & {
  /** os dois lados, da esquerda para a direita: a mídia e a etiqueta de cada um */
  itens?: { midia?: string; etiqueta?: string }[];
  /** no lugar das mídias: a mesma conversa respondida e sem resposta */
  conversa?: ConversaDosLados;
  /** onde a divisória para, em % da largura (padrão 50) */
  para?: number;
  /** quando a divisória corre; sem ele, com a última palavra da frase */
  correEm?: number;
};

const Balao: React.FC<{ q: number; lado: "de" | "ra"; fundo: string; cor: string; nasce: number; children: React.ReactNode }> = ({ q, lado, fundo, cor, nasce, children }) => (
  <div style={{ alignSelf: lado === "de" ? "flex-start" : "flex-end", marginTop: lado === "ra" ? 14 * q : 0, maxWidth: (lado === "de" ? 560 : 540) * q, width: "max-content", padding: `${26 * q}px ${32 * q}px`, borderRadius: 34 * q, [lado === "de" ? "borderBottomLeftRadius" : "borderBottomRightRadius"]: 8 * q, background: fundo, color: cor, transformOrigin: lado === "de" ? "0% 100%" : "100% 100%", transform: `scale(${nasce.toFixed(3)})` }}>{children}</div>
);

/** Os dois lados numa moldura só: a divisória corre, mostra um, mostra o outro, e para onde a fala pede. */
export const DoisLados: React.FC<DoisLadosProps> = ({ em, ate, lado, rotulo, linhas, itens: ditos, conversa, para = 50, correEm }) => {
  const frame = useCurrentFrame();
  const m = useFamilia(true);
  const canto = useCanto(36);
  const itens = Array.isArray(ditos) ? ditos : [];
  const alto = rotulo ? (m.cheia ? 80 : 60) * m.u : 0;
  const { prontas, alturaDoTexto, pousa } = useLinhas(linhas, em, m, (m.altura - alto) * (m.lado ? 1 : 0.44), true);
  const W = m.largura;
  const H = Math.max(300 * m.u, Math.min(W * 0.79, m.lado ? m.altura : m.altura - alto - alturaDoTexto - 50 * m.u));
  const q = Math.min(W / 864, H / 560);
  const noite = noiteDaMarca();
  const corre = correEm ?? pousa - 0.5;
  const t = frame / FPS;
  const e = ramp(frame, F(em) + 7, F(em) + 25, ease.out);
  // abre inteiro no lado de antes, corre quase até a borda e volta para onde a fala pede; parada, ela respira
  const fim = Math.max(0.12, Math.min(0.88, (Number.isFinite(para) ? para : 50) / 100));
  const x = ramp(frame, F(corre), F(corre + 0.85), ease.inOut);
  const y = ramp(frame, F(corre + 0.95), F(corre + 1.65), ease.inOut);
  const p = 1 - 0.9 * x + (fim - 0.1) * y + (y >= 1 ? 0.018 * Math.sin((t - corre - 1.65) * 2.2) : 0);
  const resposta = spr(frame, F(corre + 0.35), SPRINGS.pop);
  const marcado = spr(frame, F(corre + 1.15), SPRINGS.pop);
  const texto: React.CSSProperties = { position: "absolute", inset: 0, fontFamily: fonts.text, fontWeight: 600, fontSize: 38 * q, lineHeight: 1.25, letterSpacing: "-0.01em" };
  const pergunta = conversa && (
    <>
      {conversa.mensagem}
      {/* (o vão é um espaço: some quando a hora cai na linha de baixo) */}
      {conversa.hora && <>{"\u2002"}<small style={{ fontSize: 28 * q, opacity: 0.6, whiteSpace: "nowrap" }}>{conversa.hora}</small></>}
    </>
  );
  const etiqueta = (i: 0 | 1) => {
    const nome = itens[i]?.etiqueta;
    if (!nome) return null;
    // a etiqueta some quando o lado dela fica estreito demais
    const cabe = clamp01(((i ? 1 - p : p) * W - (nome.length * 0.6 * 32 + 48 + 40) * q) / (40 * q));
    return (
      <Pedaco id={`itens.${i}`} style={{ position: "absolute", top: 26 * q, [i ? "right" : "left"]: 26 * q, opacity: cabe }}>
        <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 32 * q, lineHeight: 1.1, padding: `${14 * q}px ${24 * q}px`, borderRadius: 99, whiteSpace: "nowrap", background: i ? c.accent : "#ffffff", color: i ? c.onAccent : "#141416" }}>{nome}</div>
      </Pedaco>
    );
  };
  const dentro = (i: 0 | 1) =>
    conversa ? (
      <div style={{ ...texto, background: i ? mix(noite, c.accent, 0.3) : "#5f5c67", color: "#ffffff" }}>
        {/* (um embaixo do outro: uma mensagem de duas linhas empurra o que vem depois dela) */}
        <div style={{ position: "absolute", left: 34 * q, right: 34 * q, top: 112 * q, display: "flex", flexDirection: "column" }}>
          <Balao q={q} lado="de" fundo={i ? "#ffffff" : "#c9c7cf"} cor="#17131f" nasce={1}>{pergunta}</Balao>
          {i === 0 && conversa.silencio && <div style={{ marginTop: 26 * q, marginLeft: 4 * q, fontSize: 34 * q, opacity: 0.62 }}>{conversa.silencio}</div>}
          {i === 1 && conversa.resposta && <Balao q={q} lado="ra" fundo={c.accent} cor={c.onAccent} nasce={resposta}>{conversa.resposta}</Balao>}
        </div>
        {i === 1 && conversa.feito && (
          <div style={{ position: "absolute", right: 34 * q, bottom: 26 * q, display: "flex", alignItems: "center", gap: 14 * q, padding: `${22 * q}px ${28 * q}px`, borderRadius: 34 * q, background: "#ffffff", color: "#17131f", transformOrigin: "100% 50%", transform: `scale(${marcado.toFixed(3)})` }}>
            <svg width={38 * q} height={38 * q} viewBox="0 0 38 38"><circle cx={19} cy={19} r={19} fill="#1f9d57" /><path d="m11 20 6 6 11-13" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></svg>
            {conversa.feito}
          </div>
        )}
      </div>
    ) : (
      <MidiaDoCartao midia={itens[i]?.midia} de={em} ate={ate} n={i} />
    );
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
        <div data-dois-lados={conversa ? "conversa" : "midia"} style={{ position: "relative", width: W, height: H, borderRadius: canto * m.u, overflow: "hidden", background: alpha("#000000", 0.9), opacity: Math.min(1, e * 1.5), transform: `translateY(${((1 - e) * 130 * m.u).toFixed(1)}px) scale(${(0.95 + 0.05 * e).toFixed(4)})` }}>
          <div style={{ position: "absolute", inset: 0 }}>{dentro(1)}{etiqueta(1)}</div>
          <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)` }}>{dentro(0)}{etiqueta(0)}</div>
          <div aria-hidden style={{ position: "absolute", top: 0, bottom: 0, left: `${(p * 100).toFixed(2)}%`, width: 8 * q, marginLeft: -4 * q, background: "#ffffff", opacity: ramp(frame, F(corre) - 2, F(corre) + 2) }}>
            <svg viewBox="0 0 84 84" width={84 * q} height={84 * q} style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -42 * q, marginTop: -42 * q, filter: `drop-shadow(0 ${10 * q}px ${14 * q}px rgba(0,0,0,.35))` }}>
              <circle cx={42} cy={42} r={42} fill="#ffffff" />
              <path d="M32 28 18 42l14 14M52 28l14 14-14 14" fill="none" stroke="#111111" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      }
    />
  );
};
