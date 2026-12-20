import { useCurrentFrame } from "remotion";
import { bump, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { alpha, c, cDaCoisa, fonts, luminance, tintaDoCartao } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";

export type MensagemProps = TelaBase & {
  /** "mensagem" (padrão): a mensagem que alguém mandou, num cartão · "notificacao": o aviso que cai no celular */
  forma?: "mensagem" | "notificacao";
  /** por onde chegou, como a fala diz: "WhatsApp", "Instagram", "E-mail", "Site" */
  app?: string;
  /** um ícone da biblioteca para o aplicativo (padrão: "chat" na mensagem, "bell" na notificação) */
  icone?: IconeDaBiblioteca;
  /** mensagem: quem mandou (opcional) e a hora */
  de?: string;
  hora?: string;
  /** o que a mensagem diz (na notificação: a linha de baixo) */
  texto: string;
  /** mensagem: o contador embaixo ("Sem resposta há" 2 h → 4 h → 6 h): o rótulo e cada valor no seu segundo */
  esperaRotulo?: string;
  espera?: { texto: string; em: number }[];
  /** mensagem: o cartão fica cinza aqui (a venda perdida) */
  perdidaEm?: number;
  /** mensagem: o carimbo vermelho que bate por cima, e quando */
  carimbo?: string;
  carimboEm?: number;
  /** notificacao: o título, o que vai no canto ("agora") e quando ele pulsa */
  titulo?: string;
  quando?: string;
  agoraEm?: number;
};

const ehWhatsApp = (app?: string) => /whats\s*app/i.test(app ?? "");
const WHATSAPP = "#25d366";

const icone = (pedido: string | undefined, padrao: string) => (pedido && Object.hasOwn(ICONES, pedido) ? pedido : padrao);

const Notificacao: React.FC<MensagemProps> = ({ em, ate, lado, app, icone: pedido, titulo, texto, quando, agoraEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const at = F(em);
  // vibra enquanto "toca": os primeiros 0,7 s
  const vibra = frame >= at + 6 && frame < at + 27 ? Math.sin(frame * 2.4) * 1.6 * (1 - ramp(frame, at + 6, at + 27)) : 0;
  const pulso = agoraEm === undefined ? 0 : bump(frame, F(agoraEm), 12);
  const vivo = agoraEm !== undefined && frame >= F(agoraEm);
  const cor = ehWhatsApp(app) ? WHATSAPP : c.accent;
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={860}>
      <div style={{ transform: `rotate(${vibra}deg) scale(${1 + 0.06 * pulso})` }}>
        <Folha style={{ padding: `${p(26)}px ${p(30)}px`, display: "flex", gap: p(24), alignItems: "center", borderRadius: p(36), boxShadow: `0 0 0 ${p(10) * pulso}px ${alpha(cor, 0.45)}, 0 30px 80px rgba(0,0,0,.45), 0 6px 18px rgba(0,0,0,.25)` }}>
          <Pedaco id="icone" style={{ flex: "none" }} icone={nome => <div style={{ width: p(110), height: p(110), borderRadius: p(28), background: ehWhatsApp(app) ? WHATSAPP : alpha(cor, 0.14), display: "grid", placeItems: "center", flex: "none" }}><Icone nome={nome} tamanho={p(64)} cor={ehWhatsApp(app) ? "#ffffff" : cor} traco={2.2} /></div>}>
            <div style={{ width: p(110), height: p(110), borderRadius: p(28), background: ehWhatsApp(app) ? WHATSAPP : alpha(cor, 0.14), display: "grid", placeItems: "center", flex: "none" }}>
              <Icone nome={icone(pedido, "bell")} tamanho={p(64)} cor={ehWhatsApp(app) ? "#ffffff" : cor} traco={2.2} />
            </div>
          </Pedaco>
          <div style={{ display: "flex", flexDirection: "column", gap: p(4), flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: p(12) }}>
              <Pedaco id="titulo" como="span" style={{ display: "flex", minWidth: 0 }}>
                <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(44), lineHeight: 1.15, letterSpacing: "-0.02em", minWidth: 0 }}>{titulo ?? app}</span>
              </Pedaco>
              {quando && <span style={{ marginLeft: "auto", fontSize: p(32), fontWeight: 700, color: vivo ? c.accent : c.muted, whiteSpace: "nowrap", transform: `scale(${1 + 0.3 * pulso})`, transformOrigin: "right center" }}>{quando}</span>}
            </div>
            <Pedaco id="texto" como="span" style={{ display: "flex" }}>
              <span style={{ fontSize: p(40), lineHeight: 1.2, color: c.muted, fontWeight: 500 }}>{texto}</span>
            </Pedaco>
          </div>
        </Folha>
      </div>
    </Coluna>
  );
};

/** Uma mensagem que alguém mandou (com o contador de quem ficou sem resposta e o carimbo da venda perdida), ou a notificação que cai no celular. */
export const Mensagem: React.FC<MensagemProps> = props => {
  const { em, ate, lado, forma = "mensagem", app, icone: pedido, de, hora, texto, esperaRotulo, espera = [], perdidaEm, carimbo, carimboEm } = props;
  const frame = useCurrentFrame();
  const { p } = useFolha();
  if (forma === "notificacao") return <Notificacao {...props} />;
  const perdida = perdidaEm === undefined ? 0 : ramp(frame, F(perdidaEm), F(perdidaEm) + 8);
  const passos = espera.filter(s => s && typeof s.texto === "string" && Number.isFinite(s.em));
  const passo = passos.filter(s => frame >= F(s.em)).length - 1;
  const tique = Math.max(0, ...passos.map(s => bump(frame, F(s.em), 9)));
  // a espera esquenta: âmbar na primeira metade, vermelho na segunda
  const calor = passos.length > 1 ? ramp(frame, F(passos[0]!.em), F(passos[passos.length - 1]!.em)) : 1;
  const corDaEspera = calor < 0.5 ? (luminance(c.ink) > 0.5 && tintaDoCartao() ? "#fbbf24" : "#d97706") : c.bad;
  const whatsapp = ehWhatsApp(app);
  const sobe = passos.length ? spr(frame, F(passos[0]!.em), SPRINGS.pop) : 0;
  const bate = carimboEm === undefined ? 1 : spr(frame, F(carimboEm), SPRINGS.pop);
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={860}>
      <div style={{ position: "relative", paddingTop: carimbo ? p(96) : 0 }}>
        <Folha style={{ padding: `${p(26)}px ${p(32)}px ${p(30)}px`, borderRadius: p(36), filter: `grayscale(${perdida}) brightness(${1 - perdida * 0.1})` }}>
          <div style={{ display: "flex", alignItems: "center", gap: p(14), fontSize: p(30), color: c.muted, fontWeight: 500 }}>
            <Pedaco id="icone" como="span" style={{ display: "flex", flex: "none" }} icone={nome => <Icone nome={nome} tamanho={p(40)} cor={whatsapp ? WHATSAPP : c.accent} traco={2.2} />}>
              <Icone nome={icone(pedido, "chat")} tamanho={p(40)} cor={whatsapp ? WHATSAPP : c.accent} traco={2.2} />
            </Pedaco>
            {app && (
              <Pedaco id="app" como="span" style={{ display: "flex" }}>
                <span style={{ fontWeight: 700, color: c.ink }}>{app}</span>
              </Pedaco>
            )}
            {de && (
              <Pedaco id="de" como="span" style={{ display: "flex" }}>
                <span>{de}</span>
              </Pedaco>
            )}
            {hora && <span style={{ marginLeft: "auto", fontVariantNumeric: "tabular-nums" }}>{hora}</span>}
          </div>
          <Pedaco id="texto">
          <div style={{ marginTop: p(18), background: whatsapp ? "#d9fdd3" : tons().bolhaEu, borderRadius: `${p(26)}px ${p(26)}px ${p(26)}px ${p(8)}px`, padding: `${p(20)}px ${p(26)}px`, fontSize: p(44), lineHeight: 1.22, fontWeight: 500, color: whatsapp && tintaDoCartao() ? "#111b21" : c.ink, textShadow: "none" }}>{texto}</div>
          </Pedaco>
          {passos.length > 0 && (
            // o contador guarda o lugar dele desde o começo: o cartão não cresce quando ele entra
            <div style={{ marginTop: p(20), display: "flex", alignItems: "center", gap: p(14), fontSize: p(40), fontWeight: 600, color: corDaEspera, opacity: passo < 0 ? 0 : fadeIn(sobe), transform: `translateY(${(1 - sobe) * p(30)}px)` }}>
              <Icone nome="clock" tamanho={p(44)} cor={corDaEspera} traco={2.4} />
              {esperaRotulo}
              <span style={{ display: "inline-block", fontFamily: fonts.display, fontWeight: 800, fontSize: p(56), lineHeight: 1.1, transform: `scale(${1 + 0.35 * tique})`, transformOrigin: "left center", fontVariantNumeric: "tabular-nums" }}>{passos[Math.max(0, passo)]!.texto}</span>
            </div>
          )}
        </Folha>
        {carimbo && carimboEm !== undefined && frame >= F(carimboEm) && (
          <Pedaco id="carimbo" em={carimboEm} style={{ position: "absolute", right: 0, top: 0 }}>
          <div style={{ background: tintaDoCartao() ? cDaCoisa.bad : c.bad, color: "#fff", fontFamily: fonts.display, fontWeight: 800, fontSize: p(46), lineHeight: 1.1, padding: `${p(16)}px ${p(30)}px`, borderRadius: p(22), boxShadow: "0 16px 40px rgba(239,68,68,.45)", display: "flex", alignItems: "center", gap: p(14), whiteSpace: "nowrap", opacity: fadeIn(bate), transform: `rotate(-5deg) scale(${0.4 + 0.6 * bate})`, transformOrigin: "right center" }}>
            <Icone nome="x" tamanho={p(44)} cor="#fff" traco={3.2} />
            {carimbo}
          </div>
          </Pedaco>
        )}
      </div>
    </Coluna>
  );
};
