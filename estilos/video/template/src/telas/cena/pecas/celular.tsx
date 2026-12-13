import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../../take";
import { fonts, mix, P } from "../paleta";
import { junto, sombraChao } from "../luz";
import { largura, quebrar } from "../medida";
import { ou, t } from "../jeito";
import { peca, type Base } from "../peca";

/* A phone with a chat in a neutral messenger (no real app's colours, logo or wallpaper): the other
   person's name and status on top, each message popping in on its word, the `digitando` text in the status
   before each of the other person's messages. On `muda` the status becomes another text; only with
   `muda.apaga` does the chat also grey out (a conversation the speech says is over). Older messages
   scroll up when the chat fills. 540 × 940 units. The messages are Inter 34 (readable at escala 0.85);
   a phone with one or two messages is mostly an empty screen: the lister asks for 3 to 5. */

export type MensagemChat = {
  /** "outro" = the other person in the chat (left, white); "eu" = the side of who speaks in the video (right, the brand's tint). */
  de: "outro" | "eu";
  texto: string;
  /** The word it arrives on. */
  em: number;
  /** "14:02" */
  hora?: string;
};

export type Celular = Base & {
  tipo: "celular";
  /** The other person's name on top: "Rui", "Fornecedor". */
  contato: string;
  /** The status under the name ("online"); none = no line. */
  status?: string;
  /** What the status says in the 0.7 s before each of the other person's messages ("digitando…"); none = the status never changes. */
  digitando?: string;
  /** The phone's clock ("14:02"); none = no clock. */
  hora?: string;
  mensagens: MensagemChat[];
  /** On its word the status becomes this text ("visto às 9h", "em reunião"); `apaga: true` also greys the chat out (default: it stays). */
  muda?: { texto: string; em: number; apaga?: boolean };
  /** A chip under the last message on its word ("HOJE", "2 DIAS DEPOIS"), and an optional grey line under it. */
  rodape?: { texto: string; em: number; nota?: string };
};

const W = 540;
const H = 940;
const SCREEN = { x: 16, y: 16, w: W - 32, h: H - 32 };
const CHAT_TOP = 196;
const BUBBLE_MAX = 410;
/** A message's text: Inter 34, 42 a line. */
const MSG = 34;
const LINE = 42;
const HORA = 20;

// the text wraps beside the time ("14:02") inside the bubble's 40 of padding
const horaW = (m: MensagemChat) => (m.hora ? 12 + largura(m.hora, "texto", HORA) : 0);
const linhas = (m: MensagemChat) => quebrar(m.texto, "texto", MSG, BUBBLE_MAX - 40 - horaW(m)).length;
const altura = (m: MensagemChat) => 24 + linhas(m) * LINE;

export const celular = peca<Celular>({
  tamanho: () => ({ w: W, h: H }),
  camada: "base",
  entrada: "sobe",
  tempos: p => [...p.mensagens.map(m => m.em), ...(p.muda ? [p.muda.em] : []), ...(p.rodape ? [p.rodape.em] : [])],
  sons: p => [
    ...p.mensagens.map(m => ({ t: m.em + 0.02, kind: "bubble" as const, on: m.texto })),
    ...(p.muda ? [{ t: p.muda.em + 0.05, kind: p.muda.apaga ? ("air-short" as const) : ("blip-2" as const), on: p.muda.texto }] : []),
    ...(p.rodape ? [{ t: p.rodape.em, kind: "chip" as const, on: p.rodape.texto }] : []),
  ],
  numero: p => p.mensagens.some(m => /(R\$|US\$|\$|€|£)\s?\d|\d\s?%/.test(m.texto)),
  letra: () => MSG,
  avisos: p =>
    p.mensagens.length < 3
      ? [`${p.mensagens.length === 1 ? "1 mensagem" : `${p.mensagens.length} mensagens`}: a tela do celular fica quase vazia; mostre a conversa (3 a 5 mensagens, cada uma na sua palavra) ou use a peça mensagem para uma só`]
      : [],
  Desenho: ({ p, f, escuro }) => {
    const gone = p.muda?.apaga ? ramp(f, F(p.muda.em), F(p.muda.em) + 12, ease.out) : 0;
    // "digitando…" in the 0.7 s before each of the other person's messages
    const typing = !!p.digitando && p.mensagens.some((m, i) => m.de === "outro" && f >= F(m.em) - 21 && f < F(m.em) && (i === 0 || f >= F(p.mensagens[i - 1]!.em)));
    const status = p.muda && f >= F(p.muda.em) ? p.muda.texto : typing ? p.digitando : p.status ?? "";
    // the messages that arrived, stacked from the top; scroll up when they pass the chat's bottom
    let y = CHAT_TOP + 24;
    const placed = p.mensagens.map(m => {
      const at = y;
      y += altura(m) + 14;
      return { m, y: at };
    });
    const shownBottom = placed.filter(x => f >= F(x.m.em) - 1).reduce((b, x) => Math.max(b, x.y + altura(x.m)), CHAT_TOP);
    const foot = p.rodape && f >= F(p.rodape.em) - 1 ? 150 : 0;
    const scroll = Math.max(0, shownBottom + foot - (SCREEN.y + SCREEN.h - 40));
    const chip = p.rodape ? spr(f, F(p.rodape.em), SPRINGS.pop) : 0;
    const initial = (p.contato ?? "").trim()[0]?.toUpperCase() ?? "?";
    return (
      <>
        <div style={{ position: "absolute", left: 40, top: H - 30, width: W - 80, height: 70, borderRadius: "50%", background: sombraChao(escuro) }} />
        {/* the body: light from the top-left on the metal edge */}
        <div style={{ position: "absolute", inset: 0, borderRadius: 78, background: ou("linear-gradient(145deg,#4a4a50,#18181b 38%,#0c0c0e)", t("#26262b")), boxShadow: ou("inset 0 0 0 3px #55555c, 18px 40px 90px rgba(0,0,0,.55)", `inset 0 0 0 3px ${t("#55555c")}`) }} />
        {/* a neutral messenger: a plain light screen, no app's wallpaper */}
        <div style={{ position: "absolute", left: SCREEN.x, top: SCREEN.y, width: SCREEN.w, height: SCREEN.h, borderRadius: 64, overflow: "hidden", background: ou("linear-gradient(180deg,#f2f2f4,#eaeaee)", t("#eeeef1")) }}>
          <div style={{ position: "absolute", left: 0, top: -SCREEN.y - scroll, width: SCREEN.w, height: H + 400 }}>
            {placed.map(({ m, y: top }, i) => {
              const e = spr(f, F(m.em), SPRINGS.pop);
              if (f < F(m.em) - 1) return null;
              const mine = m.de === "eu";
              return (
                <div key={i} style={{ position: "absolute", top, left: mine ? undefined : 30, right: mine ? 30 : undefined, maxWidth: BUBBLE_MAX, opacity: fadeIn(e) * (1 - 0.45 * gone), filter: gone ? `grayscale(${gone})` : undefined, transformOrigin: mine ? "100% 100%" : "0% 100%", transform: `scale(${0.7 + 0.3 * e})`, padding: "12px 20px 12px", borderRadius: mine ? "22px 22px 6px 22px" : "22px 22px 22px 6px", background: mine ? P.chatOut : ou("#ffffff", P.card), boxShadow: "0 1.5px 1.5px rgba(0,0,0,.1)", display: "flex", alignItems: "flex-end", gap: 12 }}>
                  <span style={{ fontFamily: fonts.text, fontSize: MSG, color: ou("#111b21", mine ? "#111b21" : P.ink), lineHeight: `${LINE}px` }}>{junto(m.texto)}</span>
                  {m.hora && (
                    <span style={{ fontFamily: fonts.text, fontSize: HORA, color: ou("#667781", mine ? "#667781" : P.ink2), whiteSpace: "nowrap" }}>{m.hora}</span>
                  )}
                </div>
              );
            })}
            {p.rodape && f >= F(p.rodape.em) - 1 && (
              <div style={{ position: "absolute", left: 0, width: SCREEN.w, top: shownBottom + 34, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: fadeIn(chip), transform: `scale(${0.7 + 0.3 * chip})` }}>
                <div style={{ padding: "8px 22px", borderRadius: 12, background: ou("#ffffff", P.card), boxShadow: "0 1.5px 1.5px rgba(0,0,0,.1)", fontFamily: fonts.mono, fontWeight: 700, fontSize: 28, color: ou("#667781", P.ink2), letterSpacing: 1 }}>{p.rodape.texto}</div>
                {p.rodape.nota && <span style={{ fontFamily: fonts.text, fontStyle: "italic", fontSize: 30, color: ou("#8a959c", P.ink2) }}>{p.rodape.nota}</span>}
              </div>
            )}
          </div>
          {/* the status bar and the chat's header stay on top while the messages scroll */}
          <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: CHAT_TOP - SCREEN.y, background: ou("#f6f5f3", t("#f6f5f3")), borderBottom: "1px solid rgba(0,0,0,.08)" }} />
          <div style={{ position: "absolute", left: 50, top: 22, fontFamily: fonts.text, fontWeight: 700, fontSize: 23, color: ou("#111", P.ink) }}>{p.hora ?? ""}</div>
          <div style={{ position: "absolute", left: SCREEN.w / 2 - 72, top: 16, width: 144, height: 40, borderRadius: 20, background: "#000" }} />
          <div style={{ position: "absolute", right: 46, top: 24, display: "flex", gap: 4, alignItems: "flex-end" }}>
            {[8, 12, 16, 20].map(h => (
              <div key={h} style={{ width: 6, height: h, borderRadius: 2, background: ou("#111", P.ink) }} />
            ))}
          </div>
          <div style={{ position: "absolute", left: 22, top: 84, width: SCREEN.w - 44, height: 70, display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontFamily: fonts.text, fontSize: 52, color: "#007aff", lineHeight: 1, marginTop: -8 }}>‹</span>
            <div style={{ width: 58, height: 58, borderRadius: 29, background: mix(P.a, "#ffffff", 0.75), display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.text, fontWeight: 800, fontSize: 28, color: P.aLo, filter: gone ? `grayscale(${gone})` : undefined }}>{initial}</div>
            <div>
              <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 34, lineHeight: "40px", color: ou("#111", P.ink) }}>{p.contato}</div>
              <div style={{ fontFamily: fonts.text, fontSize: 25, lineHeight: "30px", color: typing ? P.green : ou("#667781", P.ink2), whiteSpace: "nowrap" }}>{status}</div>
            </div>
          </div>
        </div>
      </>
    );
  },
});
