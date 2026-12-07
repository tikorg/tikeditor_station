import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp01 } from "../../take";
import { alpha, c, FPS, fonts, luminance, mix, useLayout } from "../../theme";
import { useBloco } from "../../peca/contexto";
import { LogoDaMarca, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { GradeDaFicha } from "../vida_do_cartao";
import { camera, cascata, deriva, entra, Mundo, TituloDaTomada, useAndando, type Chave } from "../motion";

/* TOMADA (2026-11-23, o filme de lançamento): um movimento inteiro de um filme de produto, desenhado de uma vez.
   `tipo: "recuo"`: uma peça da interface enche o quadro, o cursor aperta, a peça muda, e a câmera recua até a
   JANELA inteira do produto, inclinada sobre a luz da marca, enquanto o título entra e o resto da tela se monta.
   A interface é redesenhada (nunca um print): nítida em qualquer distância, e cada pedaço se mexe sozinho.
   Todo texto é campo; a cor e a fonte são da marca. */

export type TomadaProps = TelaBase & {
  tipo?: "recuo";
  tema?: "claro" | "escuro";
  /** o chão por baixo da janela: escuro e saturado (padrão), ou claro quando o pedido pede */
  chao?: "escuro" | "claro";
  /** o título da tomada, curto, com verbo: entra enquanto a câmera recua */
  titulo?: string;
  /** a palavra (ou as palavras) do título que vão na cor da marca */
  realce?: string;
  /** a janela do produto: o nome dele, o menu, o título da página e as linhas dela (os textos do print) */
  janela: { nome?: string; menu?: string[]; pagina?: string; linhas?: { titulo: string; sub?: string; cor?: "marca" | "apoio" | "neutra" }[] };
  /** a peça que enche o quadro: um controle da tela, com o texto de verdade */
  peca: { rotulo?: string; estado: string; valor?: string; botao: string; estadoDepois?: string; botaoDepois?: string; ondas?: boolean };
  /** o segundo em que o cursor aperta o botão (no relógio do vídeo) */
  apertoEm?: number;
  /** o segundo em que a câmera começa a recuar (sem ele, 0,5 s depois do aperto) */
  recuoEm?: number;
};

// o mundo: um quadro de 1920 × 1080 px de desenho com a janela no meio
const M = { w: 1920, h: 1080 };
const J = { x: 280, y: 150, w: 1360, h: 800, barra: 54, lado: 250 };
// a peça, dentro do painel da direita da janela
const P = { x: J.x + J.w - 470, y: J.y + 470, w: 420, h: 96 };
const CENTRO_DA_PECA = { x: P.x + P.w / 2, y: P.y + P.h / 2 };

const Barra: React.FC<{ w: number | string; h?: number; cor: string; style?: React.CSSProperties }> = ({ w, h = 10, cor, style }) => <div style={{ width: w, height: h, borderRadius: h, background: cor, ...style }} />;

export const Tomada: React.FC<TomadaProps> = ({ em, ate, tema: temaDito = "claro", chao: chaoDito = "escuro", titulo, realce, janela, peca, apertoEm, recuoEm }) => {
  const frame = useCurrentFrame();
  /* O estilo do produto da conta (2026-11-24, `useIdentidade()`): a janela, as linhas, a peça e o botão saem na
     cara do produto, e o chão é o dele. A ficha vale por cima do `tema` e do `chao` pedidos (um cartão escuro no
     produto = interface escura); `identidade: "livre"` no cartão solta. Sem ficha, tudo como sempre. */
  const ficha = useIdentidade();
  const kf = ficha?.cartao;
  const fundoDoProduto = kf ? (kf.fundo ?? c.light) : undefined;
  const tintaDoProduto = kf ? (kf.texto ?? c.ink) : undefined;
  const chaoDoProduto = ficha?.chao?.cor ?? /#[0-9a-f]{6}\b/i.exec(ficha?.chao?.degrade ?? "")?.[0];
  const tema = fundoDoProduto ? (luminance(fundoDoProduto) < 0.5 ? "escuro" : "claro") : temaDito;
  const chao = chaoDoProduto ? (luminance(chaoDoProduto) < 0.4 ? "escuro" : "claro") : chaoDito;
  const peso = ficha?.titulo?.peso ?? 800;
  // (os cantos do mundo estão em px de site, 1:1: o do cartão do produto vale direto, com teto)
  const canto = (padrao: number, teto: number) => (kf?.canto === undefined ? padrao : kf.canto === "pilula" ? teto : Math.min(kf.canto, teto));
  const bf = ficha?.botao;
  const botao = { fundo: bf?.fundo ?? c.accent, texto: bf?.texto ?? (bf?.fundo ? (luminance(bf.fundo) > 0.55 ? "#17151f" : "#ffffff") : c.onAccent), canto: (padrao: number, teto: number) => (bf?.canto === undefined ? padrao : bf.canto === "pilula" ? teto : Math.min(bf.canto, teto)) };
  const layout = useLayout();
  const bloco = useBloco();
  const t = frame / FPS - em;
  const dura = ate - em;
  // (a iBanPay fica 0,7 s no botão antes de recuar: de perto é um instante, não uma cena)
  const aperto = (apertoEm ?? em + 0.7) - em;
  const recuo = (recuoEm ?? em + aperto + 0.3) - em;
  const k = Math.max(layout.width / M.w, layout.height / M.h);
  const escuro = tema === "escuro";
  // o chão é escuro mesmo com a interface clara: o papel claro salta dele
  const noite = escuro || chao !== "claro";

  // a câmera: abre em cima da peça, de frente; recua em 1,1 s até a janela inteira, inclinada; e segue chegando
  // um pouco mais perto, devagar, até o fim (nada fica parado)
  // (medido a 6 quadros/s contra as referências: a iBanPay muda 26% do quadro por quadro e nunca para; a 1ª versão
  // desta tomada mudava 1 a 3% nos 2 s de perto e 2 a 5% de longe. Por isso: de perto a câmera CHEGA o tempo todo,
  // de lado e de frente; de longe ela continua girando em volta da janela, que sangra para fora do quadro)
  const perto = (M.w * 0.72) / P.w;
  const chaves: Chave[] = [
    { em: 0, x: CENTRO_DA_PECA.x - 150, y: CENTRO_DA_PECA.y + 34, escala: perto * 0.62, rx: 5, ry: 14 },
    { em: recuo, dur: recuo, curva: "saida", x: CENTRO_DA_PECA.x, y: CENTRO_DA_PECA.y, escala: perto, rx: 0, ry: 0 },
    // de longe a janela fica ABAIXO do título (o alto do quadro é dele) e sangra para fora pela direita e por baixo
    { em: recuo + 1.0, dur: 1.0, curva: "expo", x: M.w / 2 + 210, y: M.h / 2 - 96, escala: 1.2, rx: 11, ry: -21 },
    { em: Math.max(recuo + 1.1, dura), dur: Math.max(0.1, dura - recuo - 1.0), curva: "suave", x: M.w / 2 + 60, y: M.h / 2 - 60, escala: 1.34, rx: 6, ry: -8 },
  ];
  const andando = useAndando(chaves, em, layout.width, k);
  if (frame < Math.round(em * FPS) || frame >= Math.round(ate * FPS)) return null;

  const v0 = camera(chaves, t);
  // longe, o mundo balança devagar; de perto, só respira
  const longe = clamp01((perto - v0.escala) / (perto - 0.9));
  const d = deriva(t, longe);
  const vista = { ...v0, rx: (v0.rx ?? 0) + d.rx, ry: (v0.ry ?? 0) + d.ry, y: v0.y + d.y };

  // as cores da interface: claras ou escuras, com a marca no que é ação
  const ui = escuro
    ? { chao: mix(c.accent, "#07050c", 0.9), janela: "#17141f", barra: "#1f1b29", lado: "#1b1824", linha: alpha("#ffffff", 0.08), tinta: "#f4f2f8", suave: alpha("#ffffff", 0.5), osso: alpha("#ffffff", 0.1), cartao: "#221e2d" }
    : { chao: mix(c.accent, "#ffffff", 0.9), janela: "#ffffff", barra: "#f4f2f8", lado: "#f8f6fb", linha: "rgba(23,19,31,.10)", tinta: "#17131f", suave: "#6b6577", osso: "rgba(23,19,31,.13)", cartao: "#ffffff" };
  if (noite && !escuro) ui.chao = mix(c.accent, "#07050c", 0.8);
  if (fundoDoProduto && tintaDoProduto) {
    const suave = kf?.suave ?? mix(tintaDoProduto, fundoDoProduto, 0.42);
    Object.assign(ui, { janela: fundoDoProduto, barra: mix(tintaDoProduto, fundoDoProduto, 0.95), lado: mix(tintaDoProduto, fundoDoProduto, 0.97), linha: kf?.linha ?? alpha(tintaDoProduto, 0.1), tinta: tintaDoProduto, suave, osso: alpha(tintaDoProduto, 0.12), cartao: fundoDoProduto });
  }
  if (ficha?.chao?.cor) ui.chao = ficha.chao.cor;
  // (a peça: o cartão do produto; num produto escuro, um degrau acima do fundo da janela, para se soltar dela)
  const fundoDaPeca = fundoDoProduto ? (escuro ? mix(tintaDoProduto!, fundoDoProduto, 0.9) : fundoDoProduto) : escuro ? "#2a2536" : "#ffffff";
  const luz1 = noite ? mix(c.accent, "#000000", 0.1) : mix(c.accent, "#ffffff", 0.38);
  const luz2 = noite ? mix(c.second, "#000000", 0.1) : mix(c.second, "#ffffff", 0.5);
  // sobre o chão escuro a janela só existe de longe: de perto a peça está solta no chão, e a janela acende atrás
  // dela no meio do recuo, quando a câmera já corre
  const vemAJanela = entra(t, recuo + 0.25, 0.4);
  const apertado = t >= aperto;
  const afunda = clamp01(1 - Math.abs(t - aperto) / 0.12);
  const troca = entra(t, aperto, 0.35);
  // quanto do resto da janela já se montou: cada pedaço entra na ordem da distância até a peça, com o recuo
  const monta = (i: number) => entra(t, recuo + 0.12 + cascata(i, 0.07), 0.55);
  const linhas = janela.linhas ?? [];
  const menu = janela.menu ?? [];
  const cores = { marca: c.accent, apoio: c.second, neutra: ui.osso };

  // o cursor: vem de baixo e da direita num arco, chega no botão no aperto e sai com o recuo
  const alvo = { x: P.x + P.w - 62, y: P.y + P.h / 2 + 6 };
  const ida = entra(t, aperto - 0.6, 0.6);
  const cursor = { x: alvo.x + (1 - ida) * 150, y: alvo.y + (1 - ida) * 120 - Math.sin(ida * Math.PI) * 26, o: clamp01((t - (aperto - 0.7)) / 0.15) * (1 - entra(t, recuo + 0.25, 0.3)) };

  return (
    <AbsoluteFill data-tomada="recuo" data-centro={bloco?.id} style={{ background: ficha?.chao?.degrade ?? ui.chao, overflow: "hidden" }}>
      {/* a luz da marca: duas manchas que andam, e o halo atrás da janela */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(${layout.width * 0.62}px ${layout.width * 0.5}px at ${(24 + Math.sin(t * 0.21) * 12).toFixed(2)}% ${(20 + Math.cos(t * 0.17) * 9).toFixed(2)}%, ${alpha(luz1, noite ? 0.6 : 1)} 0%, ${alpha(luz1, 0)} 70%), radial-gradient(${layout.width * 0.55}px ${layout.width * 0.55}px at ${(80 + Math.cos(t * 0.19 + 1) * 11).toFixed(2)}% ${(84 + Math.sin(t * 0.23 + 2) * 8).toFixed(2)}%, ${alpha(luz2, noite ? 0.55 : 1)} 0%, ${alpha(luz2, 0)} 70%)`,
        }}
      />
      {/* (145) a grade da ficha da conta, quando ela pede */}
      <GradeDaFicha tom={noite ? "escuro" : "claro"} />
      {/* de perto: uma faixa de luz atravessa o quadro atrás da peça, e some com o recuo */}
      <AbsoluteFill style={{ opacity: (1 - longe) * 0.9, background: `linear-gradient(180deg, ${alpha(c.accent, 0)} 30%, ${alpha(noite ? mix(c.accent, "#ffffff", 0.25) : mix(c.accent, "#ffffff", 0.45), noite ? 0.5 : 0.8)} 50%, ${alpha(c.accent, 0)} 70%)`, transform: `translateX(${(Math.sin(t * 1.3) * 3).toFixed(2)}%)` }} />
      {/* as bordas escurecem um pouco: o olho fica no meio */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 70% at 50% 50%, rgba(0,0,0,0) 55%, ${alpha(noite ? "#000000" : mix(c.second, "#17131f", 0.6), noite ? 0.55 : 0.16)} 100%)` }} />
      <Mundo largura={M.w} altura={M.h} quadro={{ w: layout.width, h: layout.height }} k={k} vista={vista} andando={andando}>
        {/* o halo: a luz atrás da janela, que a destaca do fundo */}
        <div style={{ position: "absolute", left: J.x - 260, top: J.y - 200, width: J.w + 520, height: J.h + 400, background: `radial-gradient(closest-side, ${alpha(noite ? mix(c.accent, "#ffffff", 0.3) : "#ffffff", noite ? 0.5 : 0.95)} 0%, ${alpha(noite ? c.accent : "#ffffff", 0)} 100%)`, opacity: longe, transform: "translateZ(-120px)" }} />
        {/* a janela */}
        <div style={{ position: "absolute", left: J.x, top: J.y, width: J.w, height: J.h, borderRadius: 26, background: ui.janela, overflow: "hidden", opacity: noite ? vemAJanela : 1, boxShadow: `0 60px 140px ${alpha(noite ? "#000000" : mix(c.second, "#17131f", 0.5), noite ? 0.6 : 0.26)}, 0 0 0 1.5px ${ui.linha}, 0 -3px 0 0 ${alpha(c.accent, 0.9 * longe)}, 0 -18px 60px -8px ${alpha(c.accent, 0.55 * longe)}, -14px 0 50px -14px ${alpha(c.second, 0.45 * longe)}`, fontFamily: fonts.text, color: ui.tinta }}>
          {/* a barra de cima */}
          <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: J.barra, background: ui.barra, borderBottom: `1.5px solid ${ui.linha}`, display: "flex", alignItems: "center", gap: 9, padding: "0 20px" }}>
            {["#ff5f57", "#febc2e", "#28c840"].map(cor => (
              <div key={cor} style={{ width: 13, height: 13, borderRadius: 13, background: cor }} />
            ))}
            <Barra w={300} h={22} cor={ui.osso} style={{ margin: "0 auto" }} />
          </div>
          {/* o menu do lado */}
          <div style={{ position: "absolute", left: 0, top: J.barra, width: J.lado, bottom: 0, background: ui.lado, borderRight: `1.5px solid ${ui.linha}`, padding: "22px 20px", boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 26, opacity: monta(4) }}>
              <LogoDaMarca tamanho={34} style={{ borderRadius: 9 }} />
              <div style={{ fontFamily: fonts.display, fontWeight: peso, fontSize: 17, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{janela.nome}</div>
            </div>
            {(menu.length ? menu : ["", "", "", "", ""]).slice(0, 8).map((item, i) => {
              const m = monta(5 + i);
              const ativo = i === 1;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 11, height: 38, marginBottom: 6, padding: "0 10px", borderRadius: 10, background: ativo ? alpha(c.accent, 0.12) : "transparent", opacity: m, transform: `translateX(${(1 - m) * -18}px)` }}>
                  <div style={{ width: 16, height: 16, borderRadius: 5, background: ativo ? c.accent : ui.osso, flex: "none" }} />
                  {item ? <div style={{ fontSize: 15, fontWeight: ativo ? 700 : 500, color: ativo ? ui.tinta : ui.suave, whiteSpace: "nowrap" }}>{item}</div> : <Barra w={90 + ((i * 37) % 60)} cor={ui.osso} />}
                </div>
              );
            })}
          </div>
          {/* a página: o título e as linhas dela */}
          <div style={{ position: "absolute", left: J.lado + 34, top: J.barra + 30, width: J.w - J.lado - 34 - 500 }}>
            <div style={{ fontFamily: fonts.display, fontWeight: peso, fontSize: 30, letterSpacing: "-0.02em", opacity: monta(2), transform: `translateY(${(1 - monta(2)) * 14}px)` }}>{janela.pagina}</div>
            <Barra w={170} h={9} cor={ui.osso} style={{ marginTop: 12, opacity: monta(3) }} />
            <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 12 }}>
              {(linhas.length ? linhas : [{ titulo: "" }, { titulo: "" }, { titulo: "" }, { titulo: "" }]).slice(0, 6).map((l, i) => {
                const m = monta(3 + i);
                const cor = cores[l.cor ?? (i === 0 ? "marca" : "neutra")];
                return (
                  <div key={i} style={{ height: 74, borderRadius: canto(14, 28), background: ui.cartao, boxShadow: i === 0 ? `0 0 0 ${1.5 + 2.5 * entra(t, recuo + 1.7, 0.3)}px ${mix(ui.janela, c.accent, entra(t, recuo + 1.7, 0.3))}, 0 10px 30px ${alpha(c.accent, 0.25 * entra(t, recuo + 1.7, 0.3))}` : `0 0 0 1.5px ${ui.linha}`, display: "flex", alignItems: "center", gap: 16, padding: "0 18px", opacity: m, transform: `translateY(${(1 - m) * 22}px) scale(${0.97 + 0.03 * m})`, transformOrigin: "50% 50%" }}>
                    <div style={{ width: 6, height: 40, borderRadius: 6, background: cor, flex: "none" }} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {l.titulo ? <div style={{ fontSize: 17, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.titulo}</div> : <Barra w="62%" h={11} cor={ui.osso} />}
                      {l.sub ? <div style={{ fontSize: 14, color: ui.suave, marginTop: 4 }}>{l.sub}</div> : <Barra w="38%" h={8} cor={ui.osso} style={{ marginTop: 9 }} />}
                    </div>
                    {(() => {
                      // depois do recuo cada linha ganha a marca dela, uma depois da outra: sempre algo novo
                      const s = entra(t, recuo + 1.75 + cascata(i, 0.22), 0.4);
                      return (
                        <div style={{ position: "relative", width: 54, height: 24 }}>
                          <Barra w={54} h={24} cor={ui.osso} style={{ position: "absolute", opacity: 1 - s }} />
                          <div style={{ position: "absolute", inset: 0, borderRadius: 24, background: i === 0 ? c.accent : alpha(c.good, 0.9), opacity: s, transform: `scale(${0.4 + 0.6 * s + 0.25 * Math.sin(s * Math.PI)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <svg width={15} height={15} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#ffffff" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
          {/* o painel da direita, onde a peça mora */}
          <div style={{ position: "absolute", right: 0, top: J.barra, width: 500, bottom: 0, borderLeft: `1.5px solid ${ui.linha}`, padding: "30px 30px", boxSizing: "border-box" }}>
            <div>
              <Barra w={210} h={16} cor={ui.osso} />
              <Barra w={300} h={9} cor={ui.osso} style={{ marginTop: 12 }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 34 }}>
              {[0, 1, 2, 3].map(i => {
                // os vizinhos da peça já estão lá de perto: entram no começo da tomada, um depois do outro
                const m = entra(t, 0.05 + cascata(i, 0.09), 0.45);
                return (
                  <div key={i} style={{ opacity: m, transform: `translateY(${(1 - m) * 14}px)` }}>
                    <Barra w={70} h={8} cor={ui.osso} />
                    <Barra w={130} h={15} cor={alpha(ui.tinta, 0.22)} style={{ marginTop: 10 }} />
                  </div>
                );
              })}
            </div>
            <div style={{ position: "absolute", left: 30, right: 30, bottom: 34, display: "flex", flexDirection: "column", gap: 12, opacity: entra(t, 0.3, 0.5) }}>
              <div style={{ height: 52, borderRadius: botao.canto(13, 26), background: botao.fundo, opacity: 0.3 + 0.62 * longe }} />
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ flex: 1, height: 46, borderRadius: 12, boxShadow: `0 0 0 1.5px ${ui.linha}` }} />
                <div style={{ flex: 1, height: 46, borderRadius: 12, boxShadow: `0 0 0 1.5px ${ui.linha}` }} />
              </div>
            </div>
          </div>
        </div>
        {/* o brilho atrás da peça, POR CIMA da janela (a janela cobre a luz do fundo): de perto a peça está sobre a
            cor da marca, nunca branco sobre branco; some com o recuo */}
        <div style={{ position: "absolute", left: P.x - 520, top: P.y - 330, width: P.w + 1040, height: P.h + 660, borderRadius: "50%", background: `radial-gradient(closest-side, ${alpha(noite ? mix(c.accent, "#ffffff", 0.15) : mix(c.accent, "#ffffff", 0.3), noite ? 0.5 : 0.75)} 0%, ${alpha(c.second, noite ? 0.2 : 0.22)} 55%, ${alpha(c.accent, 0)} 100%)`, opacity: 1 - longe * 0.85 }} />
        {/* a PEÇA: por cima da janela, um pouco à frente dela */}
        <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, borderRadius: canto(22, 48), background: fundoDaPeca, boxShadow: `0 ${10 + 14 * longe}px ${28 + 30 * longe}px ${alpha(escuro ? "#000000" : mix(c.second, "#17131f", 0.5), 0.2)}, 0 0 0 1.5px ${ui.linha}, 0 0 0 ${6 * troca * (1 - entra(t, aperto + 0.35, 0.5))}px ${alpha(c.good, 0.35)}`, display: "flex", alignItems: "center", gap: 14, padding: "0 16px 0 20px", boxSizing: "border-box", fontFamily: fonts.text, color: ui.tinta, transform: `translateZ(${40 * longe}px) scale(${1 - afunda * 0.025})` }}>
          <div style={{ width: 13, height: 13, borderRadius: 13, flex: "none", background: apertado ? c.good : c.bad, boxShadow: `0 0 0 ${apertado ? 0 : 4 + 3 * Math.sin(t * 6)}px ${alpha(c.bad, 0.22)}` }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            {peca.rotulo && <div style={{ fontSize: 12.5, fontWeight: 600, color: ui.suave, marginBottom: 2 }}>{peca.rotulo}</div>}
            <div style={{ position: "relative", height: 26, fontFamily: fonts.display, fontWeight: peso, fontSize: 21, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>
              <div style={{ position: "absolute", left: 0, top: 0, opacity: 1 - troca, transform: `translateY(${-troca * 12}px)` }}>{peca.estado}</div>
              <div style={{ position: "absolute", left: 0, top: 0, opacity: troca, transform: `translateY(${(1 - troca) * 12}px)` }}>{peca.estadoDepois ?? peca.estado}</div>
            </div>
          </div>
          {peca.ondas !== false && (
            <div style={{ display: "flex", alignItems: "center", gap: 3, height: 30, flex: "none", opacity: 1 - troca }}>
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} style={{ width: 3.5, borderRadius: 3, background: c.accent, height: 6 + 22 * Math.abs(Math.sin(t * (5 + (i % 3)) + i * 1.3)) }} />
              ))}
            </div>
          )}
          {peca.valor && <div style={{ fontFamily: fonts.display, fontWeight: peso, fontSize: 21, fontVariantNumeric: "tabular-nums", flex: "none", opacity: 1 - troca * 0.5 }}>{relogio(peca.valor, apertado ? aperto : t)}</div>}
          <div style={{ flex: "none", height: 50, minWidth: 96, padding: "0 18px", borderRadius: botao.canto(14, 25), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 17, background: apertado ? botao.fundo : ui.tinta, color: apertado ? botao.texto : fundoDoProduto ?? (escuro ? "#17131f" : "#ffffff"), transform: `scale(${1 - afunda * 0.08})` }}>{apertado ? (peca.botaoDepois ?? peca.botao) : peca.botao}</div>
        </div>
        {/* a AÇÃO de longe: o que a peça fez (o estado novo) sai dela num cartão, voa num arco até a primeira linha
            da página e pousa nela; a linha acende. Sempre algo acontecendo depois do recuo. */}
        {(() => {
          const voo = entra(t, recuo + 1.05, 0.7);
          if (voo <= 0 || !(peca.estadoDepois ?? peca.estado)) return null;
          const de = { x: P.x + 40, y: P.y - 8 };
          const para = { x: J.x + J.lado + 34 + 250, y: J.y + J.barra + 30 + 104 };
          const some = entra(t, recuo + 1.8, 0.3);
          return (
            <div style={{ position: "absolute", left: de.x + (para.x - de.x) * voo, top: de.y + (para.y - de.y) * voo - Math.sin(voo * Math.PI) * 120, padding: "9px 16px", borderRadius: 13, background: c.accent, color: c.onAccent, fontFamily: fonts.display, fontWeight: 800, fontSize: 16, whiteSpace: "nowrap", boxShadow: `0 16px 34px ${alpha(c.accent, 0.4)}`, opacity: Math.min(1, voo * 4) * (1 - some), transform: `translateZ(${90 * Math.sin(voo * Math.PI) + 30}px) rotate(${((1 - voo) * -7).toFixed(2)}deg) scale(${1 + 0.25 * Math.sin(voo * Math.PI)})` }}>
              {peca.estadoDepois ?? peca.estado}
            </div>
          );
        })()}
        {/* o cursor */}
        <svg width={34} height={34} viewBox="0 0 24 24" style={{ position: "absolute", left: cursor.x, top: cursor.y, opacity: cursor.o, transform: `translateZ(${60 * longe}px) scale(${1 - afunda * 0.18})`, transformOrigin: "0 0", filter: "drop-shadow(0 3px 5px rgba(0,0,0,.3))" }}>
          <path d="M4 2l15 9-7 1.5L9 20z" fill="#17131f" stroke="#ffffff" strokeWidth={1.6} />
        </svg>
      </Mundo>
      {/* o título: entra enquanto a câmera recua, por cima de tudo, fora do mundo */}
      {titulo && <TituloDaTomada texto={titulo} realce={realce} t={t} em={recuo + 0.25} quadro={{ w: layout.width, h: layout.height }} />}
    </AbsoluteFill>
  );
};

/** "36:13" que corre: os segundos somados ao relógio de onde parte. */
const relogio = (de: string, segundos: number) => {
  const m = /^(\d+):(\d\d)$/.exec(de);
  if (!m) return de;
  const total = Number(m[1]) * 60 + Number(m[2]) + Math.max(0, Math.floor(segundos));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};
