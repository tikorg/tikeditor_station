import { useContext } from "react";
import { useCurrentFrame } from "remotion";
import { initials, MARCA } from "../../marca";
import { BlocoCtx, MarcaCtx, useBloco, useLinha } from "../../peca/contexto";
import { c, desfoqueDoVidro, fonts, FPS, logoDaMarca, shadow, useLayout } from "../../theme";
import { useAparencia } from "../aparencia";
import { LogoDaMarca, Lugar, Pedaco, useEscala, type TelaBase } from "../base";

export type Rede = "instagram" | "youtube" | "tiktok" | "whatsapp" | "site";

export type PerfilProps = TelaBase & {
  /** o @ ou o endereço, como o cliente escreveu */
  texto: string;
  rede?: Rede;
  /** uma linha pequena embaixo da pílula ("valores ilustrativos") */
  nota?: string;
  /** true: sem logo na marca, um disco com as iniciais do nome dela vem na frente */
  monograma?: boolean;
};

const Icone: React.FC<{ rede: Rede; t: number; cor?: string }> = ({ rede, t, cor = "#ffffff" }) => {
  const stroke = { fill: "none", stroke: cor, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={t} height={t} viewBox="0 0 24 24">
      {rede === "instagram" && (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" {...stroke} />
          <circle cx="12" cy="12" r="4" {...stroke} />
          <circle cx="17.2" cy="6.8" r="0.9" fill={cor} />
        </>
      )}
      {rede === "youtube" && (
        <>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" {...stroke} />
          <path d="M10.2 9.2v5.6l4.8-2.8z" fill={cor} />
        </>
      )}
      {rede === "tiktok" && <path d="M14 4v10.5a3.5 3.5 0 1 1-3-3.46M14 4c.5 2.2 2 3.7 4.5 4" {...stroke} />}
      {rede === "whatsapp" && <path d="M4.5 19.5l1.2-3.6A7.5 7.5 0 1 1 8.4 18.4zM9.3 8.8c.3 2.6 2.3 4.6 4.9 5.2l1.1-1.2 1.7.8" {...stroke} />}
      {rede === "site" && (
        <>
          <circle cx="12" cy="12" r="8.5" {...stroke} />
          <path d="M3.5 12h17M12 3.5c2.4 2.3 3.4 5.2 3.4 8.5s-1 6.2-3.4 8.5c-2.4-2.3-3.4-5.2-3.4-8.5s1-6.2 3.4-8.5z" {...stroke} />
        </>
      )}
    </svg>
  );
};

/** O @ do cliente numa pílula pequena no canto de baixo, nos segundos em que o pedido manda. Com logo na
    marca da conta, ele vem na frente (num disco branco), antes do ícone da rede. */
export const Perfil: React.FC<PerfilProps> = ({ em, ate, lado = "embaixo", texto, rede = "instagram", nota, monograma = false }) => {
  const s = useEscala();
  const frame = useCurrentFrame();
  const linha = useLinha();
  // o selo segue o tom do que está por baixo (2026-11-11: sempre escuro, pesava no papel claro de uma cena,
  // e a nota branca não se lia): sobre um chão claro, pílula clara com letra escura e a nota em tinta escura
  const claro = linha?.tomEm(frame / FPS) === "claro";
  // (CONTRATO_PEDIDOS 192) na aparência que a pessoa escolheu, a pílula é a caixa dela
  const ficha = useAparencia()?.pele?.ficha;
  const caixa = ficha?.cartao;
  const marca = useContext(MarcaCtx);
  const temLogo = logoDaMarca() !== null;
  const disco = monograma && !temLogo;
  const nome = (typeof marca?.nome === "string" && marca.nome.trim()) || MARCA.nome;
  // No celular, sobre uma tela que enche o quadro (o palco de uma cena desenhada, uma estação), o selo
  // nascido no canto esquerdo fica CENTRADO no pé, como o da conta nos vídeos desenhados de onde ele vem;
  // sobre a gravação ele continua no canto (ali o meio é da legenda). Arrastado para a direita, fica onde foi posto.
  const layout = useLayout();
  const bloco = useBloco();
  const agora = frame / FPS;
  // (qualquer tela cheia: o palco escuro de uma cena também; decide pelo tempo do cartão, não pelo instante,
  // para o selo não andar de um lado para o outro quando a gravação aparece entre duas cenas)
  const cheias = linha?.cheias ?? [];
  const coberto = cheias.reduce((n, f) => n + Math.max(0, Math.min(ate, f.ate) - Math.max(em, f.em)), 0);
  const sobCheia = coberto >= (ate - em) * 0.5 || cheias.some(f => agora >= f.em && agora < f.ate);
  const centra = sobCheia && layout.id !== "youtube" && !!bloco && bloco.x !== undefined && bloco.x < 50;
  const corpo = (
    <Lugar em={em} ate={ate} lado={lado}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: centra ? "center" : "flex-start", gap: s(6) }}>
        <div style={{ display: "flex", alignItems: "center", gap: s(10), background: claro ? c.light : c.card, color: claro ? c.ink : c.cardText, borderRadius: 999, padding: `${s(9)}px ${s(20)}px ${s(9)}px ${s(temLogo || disco ? 9 : 14)}px`, boxShadow: claro ? "0 8px 22px rgba(8,10,20,.12)" : shadow, border: `1px solid ${claro ? "#e3e3ea" : c.cardLine}`, fontFamily: fonts.text, fontWeight: 650, fontSize: s(22), whiteSpace: "nowrap", ...(caixa ? { background: caixa.fundo, color: caixa.texto, border: `1px solid ${caixa.linha}`, boxShadow: caixa.sombra, ...desfoqueDoVidro(ficha) } : {}) }}>
          {temLogo && (
            <Pedaco id="@logo" como="span" style={{ display: "flex", flex: "none" }}>
              <LogoDaMarca tamanho={s(38)} />
            </Pedaco>
          )}
          {disco && (
            <Pedaco id="@logo" como="span" style={{ display: "flex", flex: "none" }}>
              <span style={{ width: s(38), height: s(38), borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: s(15), flex: "none" }}>{initials(nome)}</span>
            </Pedaco>
          )}
          <Pedaco id="@rede" como="span" style={{ display: "flex", flex: "none" }}>
            <Icone rede={rede} t={s(26)} cor={caixa ? caixa.texto : claro ? c.ink : "#ffffff"} />
          </Pedaco>
          <Pedaco id="texto" como="span" style={{ display: "flex" }}>
            <span>{texto}</span>
          </Pedaco>
        </div>
        {nota && (
          <Pedaco id="nota" como="span" style={{ display: "flex", alignSelf: "center" }}>
            <span style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: s(17), lineHeight: 1.2, color: claro ? c.muted : "rgba(255,255,255,.9)", textShadow: claro ? undefined : "0 1px 4px rgba(0,0,0,.7)", whiteSpace: "nowrap" }}>{nota}</span>
          </Pedaco>
        )}
      </div>
    </Lugar>
  );
  return centra ? <BlocoCtx.Provider value={{ ...bloco!, x: 50 }}>{corpo}</BlocoCtx.Provider> : corpo;
};
