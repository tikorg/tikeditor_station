import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { alpha, c, FPS, fonts, mix, useLayout } from "../../theme";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { Adesivo, ADESIVOS_NOMES, flutua, salto } from "./adesivos";
import { cabe, destaqueEm, trechosDo } from "./comum";
import type { VideosProps } from "./index";
import { chaoEscuro, MidiaDoCartao } from "./midia";

/* PALCO (forma da `videos`; dynamic edit, medido num vídeo de referência): UM cartão grande no meio
   de um chão escuro com luzes desfocadas. Ele cresce até o tamanho dele, depois aproxima devagar e deriva. Cada
   item é um assunto: no `em` dele o vídeo do cartão corta para o do item, a palavra troca e o contorno que brilha
   passa para a cor do assunto em 0,3 s (branco, violeta, dourado…); o adesivo do item pousa em volta do cartão
   com o salto e fica flutuando. */

/** Uma cor por assunto, na ordem dos itens (a primeira é o branco do começo). */
const CORES = ["#ffffff", "#8b7bff", "#ffc94a", "#5fd4c4", "#ff8a65", "#e58cff"];

/** Onde cada adesivo fica em volta do cartão: frações da largura e da altura dele, a partir do meio. */
const LUGARES = [
  { x: -0.56, y: -0.36 },
  { x: 0.56, y: -0.26 },
  { x: 0.58, y: 0.2 },
  { x: -0.58, y: 0.12 },
  { x: 0.5, y: 0.44 },
  { x: -0.5, y: 0.46 },
];

/** As luzes do fundo: onde (fração do quadro), o raio (fração do lado menor) e a fase da deriva. */
const LUZES = [
  { x: 0.12, y: 0.2, r: 0.09, f: 0 },
  { x: 0.84, y: 0.16, r: 0.07, f: 1.3 },
  { x: 0.9, y: 0.7, r: 0.11, f: 2.1 },
  { x: 0.18, y: 0.78, r: 0.08, f: 3.4 },
  { x: 0.5, y: 0.08, r: 0.06, f: 4.2 },
  { x: 0.32, y: 0.5, r: 0.05, f: 5.1 },
  { x: 0.7, y: 0.42, r: 0.06, f: 0.7 },
  { x: 0.6, y: 0.9, r: 0.07, f: 2.8 },
];

export const Palco: React.FC<VideosProps> = ({ em, ate, itens: itensDitos, troca }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  if (frame < Math.round(em * FPS) || frame >= Math.round(ate * FPS)) return null;
  const W = layout.width;
  const H = layout.height;
  const t = frame / FPS;
  const vida = t - em;
  const itens = (Array.isArray(itensDitos) ? itensDitos : []).filter(it => it && typeof it === "object").slice(0, 6);
  const { ativo: ditoAtivo, desde } = destaqueEm(itens, t, em);
  const ativo = Math.max(0, ditoAtivo);

  // o cartão: 70% da altura deitado e no Feed, 66% da largura em pé (SPEC)
  const emPe = layout.id === "reels";
  const ch = emPe ? (W * 0.66 * 16) / 9 : H * 0.7;
  const cw = (ch * 9) / 16;
  const u = cw / 400;
  const cresce = ramp(frame, F(em), F(em) + 12, ease.out);
  const escala = (0.62 + 0.38 * cresce) * (1 + Math.min(0.06, 0.014 * vida));
  const dx = Math.sin(vida * 0.45) * W * 0.006;
  const dy = Math.sin(vida * 0.35 + 1) * H * 0.005;

  // a cor do contorno: passa da cor do assunto de antes para a do atual em 0,3 s
  const corDe = (k: number) => CORES[k % CORES.length]!;
  const passou = ditoAtivo < 0 ? 1 : ramp(frame, F(desde), F(desde) + 9, ease.inOut);
  const antes = ditoAtivo <= 0 ? corDe(0) : corDe(ditoAtivo - 1);
  const cor = mix(antes, corDe(ativo), passou);

  const it = itens[ativo] ?? {};
  const deMidia = ditoAtivo < 0 ? em : desde;
  const proxima = itens.map(x => x.em).filter((e): e is number => typeof e === "number" && Number.isFinite(e) && e > deMidia + 1e-6).sort((a, b) => a - b)[0];
  const ateMidia = Math.min(ate, proxima ?? ate);
  const passo = typeof troca === "number" && troca > 0.05 ? troca : 0.5;
  const palavra = typeof it.palavra === "string" ? it.palavra.trim() : "";

  // os adesivos dos itens que já vieram, cada um no seu lugar em volta do cartão
  const pousados = itens
    .map((x, k) => ({ k, nome: x.adesivo, em: typeof x.em === "number" && Number.isFinite(x.em) ? x.em : null }))
    .filter(a => a.nome && (ADESIVOS_NOMES as readonly string[]).includes(a.nome) && a.em !== null && a.em <= t + 1e-6);
  const lado = cw * 0.26;
  const menor = Math.min(W, H);

  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id, 1, { x: 50, y: 50 })} data-videos="palco" style={{ background: chaoEscuro(vida), overflow: "hidden" }}>
      {/* as luzes desfocadas do fundo, na cor da marca e quentes, derivando devagar */}
      {LUZES.map((l, i) => {
        const r = l.r * menor;
        const x = l.x * W + Math.sin(vida * 0.25 + l.f) * W * 0.02;
        const y = l.y * H + Math.cos(vida * 0.2 + l.f) * H * 0.015;
        const tom = i % 2 === 0 ? c.accent : "#ffd2a0";
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, ${alpha(tom, 0.22)} 0%, ${alpha(tom, 0.08)} 45%, transparent 70%)`, opacity: 0.6 + 0.4 * Math.sin(vida * 0.8 + l.f) ** 2 }} />;
      })}

      <div style={{ position: "absolute", left: W / 2 + dx, top: H / 2 + dy, width: 0, height: 0, transform: `scale(${escala.toFixed(4)})` }}>
        <div
          data-cartao={ativo}
          style={{
            position: "absolute",
            left: -cw / 2,
            top: -ch / 2,
            width: cw,
            height: ch,
            borderRadius: cw * 0.06,
            overflow: "hidden",
            background: "#16120f",
            opacity: ramp(frame, F(em), F(em) + 6),
            boxShadow: `0 0 0 ${4 * u}px ${cor}, 0 0 ${50 * u}px ${alpha(cor, 0.6)}, 0 0 ${110 * u}px ${alpha(cor, 0.25)}, 0 ${30 * u}px ${60 * u}px rgba(0,0,0,.6)`,
          }}
        >
          {trechosDo(it, 0, 1, deMidia, ateMidia, passo).map((tr, j, todos) => (
            <MidiaDoCartao key={`${ativo}-${j}`} midia={tr.midia} de={tr.de} ate={tr.ate} cauda={j === todos.length - 1} n={ativo} />
          ))}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "50%", background: `linear-gradient(180deg, transparent, ${alpha("#000000", 0.5)})` }} />
          {palavra && (
            <div style={{ position: "absolute", left: "5%", right: "5%", top: ch * 0.7, textAlign: "center", whiteSpace: "nowrap", fontFamily: fonts.display, fontWeight: 800, fontSize: cabe(palavra, cw * 0.1, cw * 0.88), lineHeight: 1.1, color: "#ffffff", textShadow: `0 ${2 * u}px ${8 * u}px rgba(0,0,0,.7)` }}>
              {palavra}
            </div>
          )}
        </div>
        {pousados.map((a, i) => {
          const lugar = LUGARES[i % LUGARES.length]!;
          const f = flutua(t - a.em!, a.k);
          return (
            <div key={a.k} style={{ position: "absolute", left: lugar.x * cw - lado / 2, top: lugar.y * ch - lado / 2 + f.y * lado, width: lado, height: lado, transform: `scale(${salto(frame - F(a.em!)).toFixed(4)}) rotate(${f.giro.toFixed(2)}deg)` }}>
              <Adesivo nome={a.nome!} tamanho={lado} />
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, ${alpha("#000000", 0.45)} 100%)`, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
