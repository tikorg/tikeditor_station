import { Img, staticFile } from "remotion";
import { c, fonts, mix } from "../../theme";
import { Pedaco } from "../base";

/* Um iPhone e a tela de uma conversa dentro dele (modo claro, como quem segura o celular vê): o
   cabeçalho com o contato, o fundo, o campo de mensagem. Uma conversa mostrada num cartão pequeno parece
   maquete; dentro do aparelho ela é "o que a pessoa vê", e pode ser grande: o aparelho é mais alto que a
   janela da tela e o pé dele fica de fora. Todas as medidas são as de um aparelho de 860 px de largura;
   a tela `conversa` o desenha nessa medida e reduz para o formato. */

/** As medidas do aparelho para uma largura de fora (proporções do iPhone 15/16). */
export const medidas = (w: number) => {
  const bezel = Math.round(w * 0.019);
  const screenW = w - bezel * 2;
  return { bezel, screenW, h: Math.round(w * 2.06), radius: Math.round(w * 0.15), status: Math.round(screenW * 0.13) };
};

const Sinal: React.FC<{ h: number }> = ({ h }) => (
  <svg width={h * 1.5} height={h} viewBox="0 0 18 12" fill="#000">
    <rect x="0" y="8" width="3" height="4" rx="1" />
    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
    <rect x="10" y="3" width="3" height="9" rx="1" />
    <rect x="15" y="0" width="3" height="12" rx="1" />
  </svg>
);

const Bateria: React.FC<{ h: number }> = ({ h }) => (
  <svg width={h * 2.1} height={h} viewBox="0 0 27 13" fill="none">
    <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke="#000" strokeOpacity=".4" />
    <rect x="2" y="2" width="20" height="9" rx="2.5" fill="#000" />
    <path d="M25 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2Z" fill="#000" fillOpacity=".45" />
  </svg>
);

/** O aparelho, `w` de largura. Os filhos são o conteúdo da tela, em px da tela (0,0 = o canto dela). */
export const Celular: React.FC<{ w: number; hora: string; children: React.ReactNode }> = ({ w, hora, children }) => {
  const m = medidas(w);
  const botao = (lado: "left" | "right", top: number, altura: number) => <span style={{ position: "absolute", [lado]: -5, top: m.h * top, width: 7, height: m.h * altura, borderRadius: 4, background: "#2a2a2e" }} />;
  return (
    <div style={{ position: "relative", width: w, height: m.h }}>
      {botao("left", 0.2, 0.035)}
      {botao("left", 0.27, 0.065)}
      {botao("left", 0.35, 0.065)}
      {botao("right", 0.3, 0.1)}
      <div style={{ position: "absolute", inset: 0, borderRadius: m.radius, background: "#0b0b0d", boxShadow: "inset 0 0 0 3px #3b3b41, inset 0 0 0 5px #17171a" }} />
      <div style={{ position: "absolute", left: m.bezel, top: m.bezel, width: m.screenW, height: m.h - m.bezel * 2, borderRadius: m.radius - m.bezel, overflow: "hidden", background: "#fff", fontFamily: fonts.text, color: "#17151f" }}>
        {children}
        {/* a barra de cima: por cima do conteúdo, como no aparelho */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: m.status, color: "#000" }}>
          <span style={{ position: "absolute", left: m.screenW * 0.085, top: m.status * 0.36, fontSize: m.status * 0.33, lineHeight: 1, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{hora}</span>
          <span style={{ position: "absolute", left: "50%", top: m.status * 0.2, width: m.screenW * 0.31, height: m.status * 0.62, marginLeft: -m.screenW * 0.155, borderRadius: 999, background: "#000" }} />
          <span style={{ position: "absolute", right: m.screenW * 0.07, top: m.status * 0.37, display: "flex", alignItems: "center", gap: m.status * 0.1, fontSize: m.status * 0.29, lineHeight: 1, fontWeight: 600 }}>
            <Sinal h={m.status * 0.2} />
            {/* (H2) a rede ao lado do sinal, como no aparelho dos filmes de onde a tela vem */}
            <span>5G</span>
            <Bateria h={m.status * 0.23} />
          </span>
        </div>
      </div>
    </div>
  );
};

const Traco: React.FC<{ size: number; color?: string; children: React.ReactNode }> = ({ size, color = "#000", children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    {children}
  </svg>
);

/** As iniciais de um nome: "Loja do Bairro" → "LD". */
export const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(parte => parte[0]!.toUpperCase())
    .join("");

/** A tela de uma conversa enchendo o aparelho: o cabeçalho, o fundo e o campo de mensagem. Os filhos vão
    sobre o fundo (o fio das mensagens). `whatsapp`: o papel de parede e o verde dele; sem isso, um
    aplicativo de mensagens neutro, com o botão na cor da marca. */
export const TelaDaConversa: React.FC<{ w: number; head?: number; nome: string; status?: string; whatsapp: boolean; chamadas?: boolean; children: React.ReactNode }> = ({ w, head = 120, nome, status, whatsapp, chamadas, children }) => {
  const m = medidas(w);
  const top = m.status + head;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top, bottom: 0, background: whatsapp ? "#efeae2" : "#f4f4f7" }}>
        {whatsapp && <Img src={staticFile("telas/conversa/wallpaper-light.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.9 }} />}
      </div>
      {children}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: top, background: "#f6f6f6", borderBottom: "2px solid #dedee2" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: m.status, height: head, display: "flex", alignItems: "center", gap: head * 0.14, padding: `0 ${head * 0.22}px 0 ${head * 0.12}px` }}>
          <Traco size={head * 0.42} color="#007aff">
            <path d="m15 18-6-6 6-6" />
          </Traco>
          <span style={{ width: head * 0.66, height: head * 0.66, borderRadius: 999, background: mix(c.second, "#ffffff", 0.86), color: c.second, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: head * 0.25, flex: "none" }}>{iniciais(nome)}</span>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15, whiteSpace: "nowrap", minWidth: 0, flex: 1, overflow: "hidden" }}>
            <Pedaco id="nome" como="span" style={{ display: "flex", minWidth: 0, overflow: "hidden" }}>
              <span style={{ fontWeight: 600, fontSize: head * 0.31, overflow: "hidden", textOverflow: "ellipsis" }}>{nome}</span>
            </Pedaco>
            {status && <span style={{ fontSize: head * 0.22, color: "#8e8e93" }}>{status}</span>}
          </div>
          {/* os ícones de vídeo e de ligação só com `chamadas` (o anúncio da série tinha; a conversa do vídeo de sistema, não) */}
          {chamadas && (
            <span style={{ display: "flex", alignItems: "center", gap: head * 0.26, flex: "none" }}>
              <Traco size={head * 0.38}>
                <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
                <rect x="2" y="6" width="14" height="12" rx="2" />
              </Traco>
              <Traco size={head * 0.34}>
                <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
              </Traco>
            </span>
          )}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: m.screenW * 0.2, background: "#f6f6f6", borderTop: "2px solid #dedee2", display: "flex", alignItems: "flex-start", gap: m.screenW * 0.03, padding: `${m.screenW * 0.025}px ${m.screenW * 0.04}px` }}>
        <Traco size={m.screenW * 0.075}>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </Traco>
        <span style={{ flex: 1, height: m.screenW * 0.085, borderRadius: 999, background: "#fff", boxShadow: "inset 0 0 0 2px #d8d8dc" }} />
        <span style={{ width: m.screenW * 0.085, height: m.screenW * 0.085, borderRadius: 999, background: whatsapp ? "#20c25d" : c.accent, flex: "none" }} />
      </div>
    </>
  );
};

/** Os dois vistos azuis de uma mensagem lida. */
export const Vistos: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.66} viewBox="0 0 18 12" fill="none" stroke="#53bdeb" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    <path d="M1 6.5 4.2 10 10.5 2" />
    <path d="M7.2 9.2 8 10l6.3-8" />
  </svg>
);
