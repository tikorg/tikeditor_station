import { useContext } from "react";
import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { MARCA } from "../../marca";
import { MarcaCtx, marcaDaCaixa, useArquivo, useBloco, useLinha } from "../../peca/contexto";
import { ease, F, ramp } from "../../take";
import { alpha, c, FPS, fonts, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { chaoEscuro, MidiaDoCartao } from "../videos/midia";

/* CANAL (dynamic edit, 2026-12-07; medido num vídeo de referência): um chip pequeno no
   canto de cima (o disco do canal, o nome e a conta que sobe numa curva S) que VIRA o painel do canal. No `abreEm`
   o texto do chip some, o disco voa pro alto e vira o cabeçalho, o chão escuro sobe por cima da gravação e entram
   o player (o vídeo do cliente tocando) e o cartão com a conta, que corre com arranque forte e freio no fim. Até o
   `abreEm` o chão é transparente: a pessoa continua no quadro. Medido: nenhum som. */

export type CanalProps = TelaBase & {
  /** o nome do canal ou do perfil; sem ele, o nome da marca */
  nome?: string;
  /** a conta que sobe (12 em "12 mil seguidores") */
  numero: number;
  /** a casa da conta: "mil", "mi" (opcional) */
  unidade?: string;
  /** o que se conta: "seguidores", "inscritos" (opcional) */
  rotulo?: string;
  /** quantos vídeos o canal tem, na segunda linha do cartão (opcional) */
  videos?: number;
  /** os vídeos do canal: o primeiro toca no player, os outros na tira embaixo dele */
  itens?: { midia?: string }[];
  /** uma foto do perfil no disco; sem ela, a primeira letra do nome na cor da marca */
  foto?: string;
  /** o segundo em que o chip vira o painel; sem ele, 0,85 s depois de entrar */
  abreEm?: number;
};

/** A conta como se escreve: 1.234, ou com uma casa ("1,5"). */
const escrita = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const casasDe = (n: number) => (Number.isInteger(n) ? 0 : 1);

const ESCURO_CARTAO = "#1d1916";

export const Canal: React.FC<CanalProps> = ({ em, ate, nome, numero, unidade, rotulo, videos, itens: itensDitos, foto, abreEm }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  const arquivo = useArquivo();
  const marca = useContext(MarcaCtx);
  if (frame < Math.round(em * FPS) || frame >= Math.round(ate * FPS)) return null;
  const W = layout.width;
  const H = layout.height;
  const M = layout.margem;
  const deitado = layout.id === "youtube";
  const t = frame / FPS;
  const abre = Math.min(typeof abreEm === "number" && Number.isFinite(abreEm) ? abreEm : em + 0.85, ate);
  const fA = F(abre);
  const total = typeof numero === "number" && Number.isFinite(numero) ? numero : 0;
  const casas = casasDe(total);
  const nomeDito = (typeof nome === "string" && nome.trim()) || marca?.nome || MARCA.nome || "";
  const unid = typeof unidade === "string" ? unidade.trim() : "";
  const rot = typeof rotulo === "string" ? rotulo.trim() : "";
  const itens = (Array.isArray(itensDitos) ? itensDitos : []).filter(it => it && typeof it === "object").slice(0, 6);
  const fotoSrc = foto && linha?.midias[foto]?.tipo === "imagem" ? arquivo(foto) : null;

  // ---- o chip (do em ao abreEm): canto de cima à esquerda
  const hc = H * (deitado ? 0.08 : layout.id === "reels" ? 0.05 : 0.06);
  const d0 = hc * 0.78;
  const x0 = M.left;
  const y0 = M.top;
  const nasce = ramp(frame, F(em), F(em) + 6, ease.out);
  const contaChip = total * ramp(frame, F(em + 0.35), F(em + 0.78), ease.inOut);
  const textoSome = 1 - ramp(frame, fA, fA + 3);
  const corpoCresce = ramp(frame, fA, fA + 6, ease.out);
  const corpoSome = 1 - ramp(frame, fA + 2, fA + 7);

  // ---- o painel (do abreEm em diante)
  const chao = ramp(frame, fA + 2, fA + 10, ease.inOut);
  const voo = ramp(frame, fA + 1, fA + 8, ease.inOut);
  const entra = ramp(frame, fA + 6, fA + 11, ease.out);
  const entra2 = ramp(frame, fA + 8, fA + 13, ease.out);
  const conta = total * (1 - Math.pow(1 - ramp(frame, fA + 14, fA + 27), 1.5));
  const vida = Math.max(0, t - abre);

  // o painel por formato. Deitado: o cabeçalho em cima, o player à esquerda (45% da largura) com a tira embaixo e
  // o cartão à direita. Em pé: uma pilha (cabeçalho, player, tira, cartão) que encolhe por igual até caber entre as
  // margens (no Feed e no quadrado ela não cabe inteira no tamanho do Reels).
  const livre = W - M.left - M.right;
  const nTira = Math.max(0, Math.min(5, itens.length));
  const temVideos = typeof videos === "number" && Number.isFinite(videos) && videos > 0;
  const piso = H * (deitado ? 0.026 : layout.id === "reels" ? 0.018 : 0.021);
  const montar = (k: number) => {
    const d1 = (deitado ? H * 0.11 : W * 0.13) * k;
    const pw = (deitado ? W * 0.45 : livre * (layout.id === "reels" ? 1 : 0.94)) * k;
    const ph = (pw * 9) / 16;
    const px = deitado ? W * 0.07 : M.left + (livre - pw) / 2;
    const py = deitado ? Math.max(M.top + d1 + H * 0.06, H * 0.5 - ph / 2 - H * 0.04) : M.top + d1 + H * 0.025;
    const vao = pw * 0.02;
    const tw = nTira > 0 ? (pw - vao * 4) / 5 : 0;
    const th = (tw * 9) / 16;
    const tiraY = py + ph + pw * 0.03;
    const grande = (deitado ? H * 0.085 : W * 0.1) * k;
    const pequeno = Math.max(grande * 0.36, piso);
    const cw = deitado ? W * 0.27 : pw;
    const cx = deitado ? W - W * 0.07 - cw : px;
    const cy = deitado ? py : (nTira > 0 ? tiraY + th : py + ph) + pw * 0.045;
    const altoCartao = grande * 0.64 + grande * 1.05 + (temVideos ? grande * 0.22 + pequeno * 1.2 : 0) + 2;
    return { d1, pw, ph, px, py, vao, tw, th, tiraY, grande, pequeno, cw, cx, cy, pe: deitado ? Math.max(cy + altoCartao, tiraY + th) : cy + altoCartao };
  };
  const cheio = montar(1);
  const cabe = H - M.bottom - M.top;
  const P = deitado || cheio.pe - M.top <= cabe ? cheio : montar(Math.max(0.5, (cabe / (cheio.pe - M.top)) * 0.98));
  const { d1, pw, ph, px, py, vao, tw, th, tiraY, grande, pequeno, cw, cx, cy } = P;
  const cab = M.top + d1 / 2;
  const u = deitado ? H / 1080 : W / 1080;
  // o cabeçalho: o disco alinhado com a beira esquerda do player, o nome ao lado
  const discoX = px + d1 / 2;
  const nomeX = px + d1 + d1 * 0.22;
  const nomeL = (deitado ? cx + cw : px + pw) - nomeX;

  // o disco: do chip ao cabeçalho, com um arco pra cima
  const cxDisco = x0 + hc * 0.11 + d0 / 2 + (discoX - (x0 + hc * 0.11 + d0 / 2)) * voo;
  const cyDisco = y0 + hc / 2 + (cab - (y0 + hc / 2)) * voo - Math.sin(voo * Math.PI) * H * 0.03;
  const dDisco = d0 + (d1 - d0) * voo;
  const letra = (nomeDito.replace(/^@/, "").trim()[0] ?? "").toUpperCase();
  const disco = (
    <div style={{ width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden", background: fotoSrc ? "#000" : c.accent, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 ${4 * u}px ${14 * u}px rgba(0,0,0,.35)` }}>
      {fotoSrc ? (
        <Img src={fotoSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: dDisco * 0.5, lineHeight: 1, color: "#ffffff" }}>{letra}</div>
      )}
    </div>
  );

  const contaEscrita = (v: number) => `${escrita(casas ? Math.round(v * 10) / 10 : Math.round(v), casas)}${unid ? ` ${unid}` : ""}`;

  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id, 1, { x: 50, y: 50 })} data-canal={frame < fA ? "chip" : "painel"} style={{ overflow: "hidden" }}>
      {chao > 0 && <AbsoluteFill style={{ background: chaoEscuro(vida), opacity: chao }} />}

      {/* o chip: some no abreEm (o texto antes, o corpo crescendo a partir do canto) */}
      {corpoSome > 0 && (
        <div style={{ position: "absolute", left: x0, top: y0, height: hc, display: "flex", alignItems: "center", gap: hc * 0.18, padding: `0 ${hc * 0.4}px 0 ${hc * 0.11 + d0 + hc * 0.18}px`, borderRadius: hc, background: alpha("#121212", 0.78), opacity: nasce * corpoSome, transform: `scale(${(0.85 + 0.15 * nasce + 0.5 * corpoCresce).toFixed(4)})`, transformOrigin: "0% 0%", whiteSpace: "nowrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: hc * 0.04, opacity: textoSome }}>
            <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: hc * 0.3, lineHeight: 1.1, color: "#ffffff" }}>{nomeDito}</div>
            <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: hc * 0.26, lineHeight: 1.1, color: alpha("#ffffff", 0.72), fontVariantNumeric: "tabular-nums" }}>{contaEscrita(contaChip)}</div>
          </div>
        </div>
      )}

      {/* o nome no cabeçalho, ao lado do disco */}
      {voo > 0 && (
        <div style={{ position: "absolute", left: nomeX, width: nomeL, top: cab - grande * 0.3, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", opacity: ramp(frame, fA + 6, fA + 10), fontFamily: fonts.display, fontWeight: 800, fontSize: grande * 0.5, lineHeight: 1.2, color: "#ffffff", whiteSpace: "nowrap" }}>
          {nomeDito}
        </div>
      )}

      {/* o player com o vídeo do canal tocando */}
      {entra > 0 && (
        <div style={{ position: "absolute", left: px, top: py, width: pw, height: ph, borderRadius: pw * 0.025, overflow: "hidden", background: "#000", opacity: entra, transform: `scale(${(0.96 + 0.04 * entra).toFixed(4)})`, boxShadow: `0 ${20 * u}px ${50 * u}px rgba(0,0,0,.5)` }}>
          <MidiaDoCartao midia={itens[0]?.midia} de={abre} ate={ate} n={0} />
          <div style={{ position: "absolute", left: 0, bottom: 0, height: Math.max(3, ph * 0.012), width: `${Math.min(100, 4 + vida * 9).toFixed(2)}%`, background: c.accent }} />
        </div>
      )}

      {/* a tira de miniaturas: enche da esquerda, a primeira com o anel da marca */}
      {itens.slice(0, nTira).map((it, k) => {
        const e = ramp(frame, fA + 17 + k, fA + 21 + k, ease.out);
        if (e <= 0) return null;
        return (
          <div key={k} style={{ position: "absolute", left: px + k * (tw + vao), top: tiraY, width: tw, height: th, borderRadius: tw * 0.06, overflow: "hidden", opacity: e, transform: `translateY(${((1 - e) * th * 0.3).toFixed(1)}px)`, boxShadow: k === 0 ? `0 0 0 ${Math.max(2, 3 * u)}px ${c.accent}` : `0 0 0 1px ${alpha("#ffffff", 0.12)}` }}>
            <MidiaDoCartao midia={it.midia} de={abre} ate={ate} n={k} parado />
          </div>
        );
      })}

      {/* o cartão do canal: a conta corre com arranque forte e freio no fim */}
      {entra2 > 0 && (
        <div style={{ position: "absolute", left: cx, top: cy, width: cw, padding: `${grande * 0.32}px ${grande * 0.36}px`, boxSizing: "border-box", borderRadius: grande * 0.22, background: ESCURO_CARTAO, border: `1px solid ${alpha("#ffffff", 0.08)}`, opacity: entra2, transform: `scale(${(0.96 + 0.04 * entra2).toFixed(4)})`, boxShadow: `0 ${20 * u}px ${50 * u}px rgba(0,0,0,.45)` }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: grande * 0.16, flexWrap: "wrap" }}>
            <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: grande, lineHeight: 1.05, color: "#ffffff", fontVariantNumeric: "tabular-nums" }}>{escrita(casas ? Math.round(conta * 10) / 10 : Math.round(conta), casas)}</div>
            {(unid || rot) && <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: pequeno * 1.15, lineHeight: 1.2, color: alpha("#ffffff", 0.75) }}>{[unid, rot].filter(Boolean).join(" ")}</div>}
          </div>
          {temVideos && (
            <div style={{ display: "flex", alignItems: "center", gap: pequeno * 0.5, marginTop: grande * 0.22 }}>
              <svg width={pequeno} height={pequeno} viewBox="0 0 24 24">
                <rect x="2" y="4.5" width="20" height="15" rx="4" fill={alpha("#ffffff", 0.45)} />
                <path d="M10 9v6l5-3z" fill={ESCURO_CARTAO} />
              </svg>
              <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: pequeno, lineHeight: 1.2, color: alpha("#ffffff", 0.72), whiteSpace: "nowrap" }}>{`${escrita(Math.round(videos), 0)} vídeos`}</div>
              <div style={{ display: "flex", gap: pequeno * 0.28, marginLeft: pequeno * 0.2 }}>
                {[0, 1, 2, 3, 4].map(k => {
                  const cheio = ramp(frame, fA + 20 + k * 3, fA + 24 + k * 3);
                  return <div key={k} style={{ width: pequeno * 0.36, height: pequeno * 0.36, borderRadius: "50%", background: cheio > 0.5 ? c.accent : alpha("#ffffff", 0.18), transform: `scale(${(0.7 + 0.3 * cheio).toFixed(3)})` }} />;
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* o disco por último: voa do chip pro cabeçalho por cima de tudo */}
      <div style={{ position: "absolute", left: cxDisco - dDisco / 2, top: cyDisco - dDisco / 2, width: dDisco, height: dDisco, opacity: nasce, transform: `scale(${(0.7 + 0.3 * nasce).toFixed(4)})` }}>{disco}</div>
    </AbsoluteFill>
  );
};
