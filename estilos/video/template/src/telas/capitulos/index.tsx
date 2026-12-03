import { useCurrentFrame } from "remotion";
import { bump, F, fadeIn, LetterDrop, ramp, Ring, SPRINGS, spr } from "../../take";
import { marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { fimDaPilula, semPilulaEm } from "../../peca/linha";
import { c, fonts, FPS, useLayout } from "../../theme";
import { Pedaco, posicao, type TelaBase } from "../base";
import { SeloDaMarca } from "../estacao";
import { sombraDaFolha, useFolha } from "../numero/folha";

export type CapitulosProps = TelaBase & {
  /** os capítulos do vídeo, em ordem: o título curto de cada um e o segundo em que começa */
  itens: { titulo: string; em: number }[];
  /** false: sem o trilho no alto (só o cartão de cada capítulo) */
  trilho?: boolean;
  /** quanto o cartão de um capítulo fica na tela, em segundos (padrão 1,7) */
  segura?: number;
  /** true: o selo da conta no canto do painel, o vídeo todo (só existe no YouTube com gravação em pé). Padrão: sem
      (nada fica fixo na tela sem o pedido pedir) */
  marca?: boolean;
};

/** Quanto o cartão de um capítulo leva para sair (s). */
const SAI = 0.25;

/* Os capítulos de um vídeo longo, num cartão do tamanho do vídeo: um trilho fino no alto (um segmento por
   capítulo, o atual enchendo com o tempo) e, a cada capítulo que começa, a pílula com o número e o título
   por um instante, no lugar do cartão. O capítulo que começa junto com o cartão não ganha pílula (ali está
   a abertura do vídeo), nem o capítulo que abre com uma tela cheia (uma lâmina, uma cena): a tela cheia abre
   o capítulo sozinha, sem a pílula por cima dela. O trilho continua. */
export const Capitulos: React.FC<CapitulosProps> = ({ em, ate, lado = "centro", itens, trilho = true, marca = false, segura = 1.7 }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  const { p } = useFolha();
  if (frame < F(em) || frame >= F(ate)) return null;
  const caps = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.titulo === "string" && Number.isFinite(i.em)).sort((a, b) => a.em - b.em);
  if (!caps.length) return null;
  const t = frame / FPS;
  const fim = (i: number) => caps[i + 1]?.em ?? ate;
  // o capítulo em que o vídeo está, e a pílula dele (só enquanto segura)
  const k = Math.max(0, caps.reduce((n, cap, i) => (t >= cap.em ? i : n), -1));
  const cap = caps[k]!;
  const at = F(cap.em);
  // a pílula dá o lugar ao primeiro cartão do capítulo: encurta até 0,1 s antes dele (nunca menos de 1 s)
  const ateAPilula = fimDaPilula(cap.em, segura, fim(k), linha?.entradas ?? []);
  // (encurtada, ela já saiu quando o cartão entra: a saída de 0,25 s acaba ali, em vez de começar)
  const sai = F(ateAPilula) - (ateAPilula < Math.min(cap.em + segura, fim(k) - 0.1) - 1e-6 ? F(SAI) : 0);
  // uma tela cheia no quadro enquanto a pílula ficaria: o capítulo abre com ela, sem pílula
  const sobCheia = semPilulaEm(linha?.cheias ?? [], cap.em, ateAPilula);
  const temPilula = cap.em - em > 0.15 && !sobCheia && frame >= at && frame < sai + F(SAI);
  // O painel (YouTube com gravação em pé) nunca fica em branco: onde não há cartão nem tela cheia, a pílula
  // do capítulo atual descansa no meio dele (o `PAINEL_VAZIOS` do vídeo de vendas de onde o leiaute vem).
  // Volta 0,35 s depois de o último cartão sair e dá o lugar 0,1 s antes de o próximo entrar.
  const ocupado = (q: number) => !!linha && (linha.soltoEm(q) || linha.cheias.some(f => q >= f.em - 0.05 && q < f.ate + 0.3));
  const proxima = Math.min(...(linha?.entradas ?? []).filter(q => q > t - 1e-6), ...(linha?.cheias ?? []).map(f => f.em).filter(q => q > t - 1e-6), ate);
  const descansa = !!layout.painel && !temPilula && frame >= sai + F(SAI) && !ocupado(t) && !ocupado(t - 0.35) && proxima - t > 0.1;
  // desde quando descansa: o fim do último cartão (ou da própria pílula)
  let volta = frame;
  if (descansa) while (volta > at && !ocupado((volta - 1) / FPS - 0.35) && volta - 1 >= sai + F(SAI)) volta--;
  const mostraPilula = temPilula || descansa;
  const eNaHora = spr(frame, at, SPRINGS.pop);
  const e = descansa ? Math.min(spr(frame, volta, SPRINGS.soft), 1 - ramp(frame, F(proxima) - 6, F(proxima) - 3)) : eNaHora;
  const x = descansa ? 0 : ramp(frame, sai, sai + F(SAI));
  const disco = spr(frame, at + 2, { mass: 0.7, damping: 9, stiffness: 150 });
  const mostra = ramp(frame, F(em) + 6, F(em) + 20) * (1 - ramp(frame, F(ate) - 10, F(ate)));
  // o título numa linha: desce a letra até caber na coluna
  const corpo = Math.min(64, Math.floor(1290 / Math.max(1, cap.titulo.length)));
  const tamanho = (bloco?.tamanho ?? 100) / 100;
  const noLugar: React.CSSProperties =
    bloco && bloco.x !== undefined && bloco.y !== undefined
      ? { position: "absolute", left: `${bloco.x}%`, top: `${bloco.y}%`, width: "max-content", maxWidth: layout.width, transform: `translate(-50%, -50%) scale(${tamanho})` }
      : { position: "absolute", ...posicao(layout, lado), display: "flex", justifyContent: "center" };
  // o trilho: dentro da margem do formato, no alto (no Reels, logo abaixo do que a interface cobre)
  const topo = layout.id === "reels" ? layout.margem.top : layout.id === "youtube" ? 22 : 26;
  // em pé no YouTube (a pessoa numa coluna, o painel ao lado): o trilho no pé do painel e o capítulo atual,
  // grande, no alto dele o vídeo todo (o painel nunca fica sem dizer onde o vídeo está)
  const painel = layout.painel;
  const noPainel: React.CSSProperties = painel ? { left: painel.left, width: painel.width, top: layout.height - 80 } : { left: layout.margem.left, right: layout.margem.right, top: topo };
  const eCap = spr(frame, at, SPRINGS.pop);
  // sob uma tela cheia (a lâmina já diz o título dela) o capítulo do alto do painel some; o selo fica
  const sobALamina = (linha?.cheias ?? []).some(f => t >= f.em && t < f.ate);
  return (
    <>
      {painel && (
        <div style={{ position: "absolute", left: painel.left, top: 64, width: painel.width, display: "flex", alignItems: "center", gap: 22, opacity: mostra }}>
          <span style={{ opacity: sobALamina ? 0 : 1, width: 84, height: 84, borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: 46, flex: "none", transform: `scale(${(0.5 + 0.5 * eCap) * (1 + 0.25 * bump(frame, at + 3, 12))})` }}>{k + 1}</span>
          <span style={{ opacity: sobALamina ? 0 : 1, fontFamily: fonts.display, fontWeight: 800, fontSize: 52, lineHeight: 1.15, letterSpacing: "-0.01em", color: c.ink, whiteSpace: "nowrap" }}>
            <LetterDrop key={k} text={cap.titulo} frame={frame} at={at + 2} stagger={0.9} from={-40} tilt={-8} />
          </span>
          {/* o selo da conta no canto do painel, o vídeo todo (a marca do vídeo de vendas) */}
          {marca && <Pedaco id="marca" como="span" style={{ display: "flex", marginLeft: "auto", flex: "none" }}><span style={{ flex: "none" }}><SeloDaMarca altura={60} /></span></Pedaco>}
        </div>
      )}
      {trilho && caps.length > 1 && (
        // (H2) no painel, sob uma tela cheia (a lâmina, a tela final) o trilho some com o capítulo: a tela é dela
        <div style={{ position: "absolute", ...noPainel, display: "flex", gap: p(10), opacity: painel && sobALamina ? 0 : mostra }}>
          {caps.map((cada, i) => {
            const q = Math.max(0, Math.min(1, (t - cada.em) / Math.max(0.1, fim(i) - cada.em)));
            return (
              <span key={i} style={{ flex: Math.max(1, fim(i) - cada.em), height: p(10), borderRadius: 999, background: painel ? "#e3e3ea" : "rgba(255,255,255,.55)", overflow: "hidden", position: "relative", boxShadow: "0 1px 4px rgba(23,19,31,.28)" }}>
                <span style={{ position: "absolute", inset: 0, background: c.accent, transformOrigin: "left center", transform: `scaleX(${q})` }} />
              </span>
            );
          })}
        </div>
      )}
      <div {...marcaDaCaixa(bloco?.id, tamanho, bloco && bloco.x !== undefined && bloco.y !== undefined ? { x: bloco.x, y: bloco.y } : undefined)} style={noLugar}>
        <div style={{ display: "flex", alignItems: "center", gap: p(24), padding: `${p(14)}px ${p(50)}px ${p(14)}px ${p(14)}px`, borderRadius: 999, background: c.light, border: "2px solid #e3e3ea", boxShadow: sombraDaFolha, color: c.ink, opacity: mostraPilula ? fadeIn(e) * (1 - x) : 0, transform: `translateY(${x * p(30)}px) scale(${(0.9 + 0.1 * e) * (1 - 0.08 * x)})` }}>
          <span style={{ position: "relative", display: "grid", flex: "none", transform: `scale(${(0.4 + 0.6 * disco) * (1 + 0.12 * bump(frame, at + 5, 12))})` }}>
            <Ring frame={frame} at={at + 4} size={p(150)} color={c.accent} len={18} />
            <span style={{ width: p(100), height: p(100), borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: p(54) }}>{k + 1}</span>
          </span>
          <Pedaco id={`itens.${(itens as unknown[]).indexOf(cap)}`} como="span" em={cap.em} style={{ display: "flex" }}>
            <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: p(corpo), letterSpacing: "-0.01em", whiteSpace: "nowrap", lineHeight: 1.2 }}>
              <LetterDrop key={k} text={cap.titulo} frame={frame} at={at + 3} stagger={1.1} from={-50} tilt={-10} />
            </span>
          </Pedaco>
        </div>
      </div>
    </>
  );
};
