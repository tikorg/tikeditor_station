import { useLinha } from "../../peca/contexto";
import { frenteEm, NA_FRENTE } from "../../peca/recorte";
import { alpha, c, fonts, FPS, mix, visualDaPeca } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { MidiaDoCartao } from "../videos/midia";
import { Icone, type IconeDaBiblioteca } from "../icones";
import { chega, meio, PalcoEscuro, pousa } from "../escuro";

/* CARTAS (dynamic edit F19 + F20, 2026-12-07): de 2 a 6 cartas de verso para cima numa cena escura, que viram uma a uma com a
   fala. A virada leva 0,3 s (medido: a largura vai a zero no meio e volta, rotateY); a carta sobe ~4 % e passa ~5 % do
   tamanho e assenta em ~0,2 s; a que acabou de virar fica em foco e as outras escurecem. A frente: creme, canto redondo
   grande, o selo escuro redondo com o número no alto, o ícone grande no meio, a etiqueta escura embaixo. O verso: a cor
   da marca muito escura com uma grade fina e um selo da marca no meio.
   (2026-12-11) Uma carta pode trazer uma imagem (`midia`: uma foto ou um vídeo, de ponta a ponta, com o rótulo branco
   embaixo e sem selo). No visual com brilho toda carta ganha um fio grosso e um halo na cor do brilho. Com a pessoa
   recortada NA FRENTE no mesmo tempo (`projeto pessoa por --frente`, recorte.ts `NA_FRENTE`): as cartas sobem (a cabeça
   e os ombros ficam no meio, elas acima), nenhuma escurece (o olho fica nela, não numa carta) e todas ficam um pouco
   desfocadas, atrás dela. */

export type CartasProps = TelaBase & {
  /** as cartas: o ícone, o rótulo e o segundo em que vira */
  itens?: { icone?: IconeDaBiblioteca; rotulo?: string; viraEm?: number; midia?: string }[];
  /** o número no selo de cada carta (padrão sim) */
  numero?: boolean;
};

const VIRA = 0.3;

/** A frente com a imagem da carta: a foto ou o vídeo de ponta a ponta (desde a virada `de` até o fim da tela) e o
    rótulo branco embaixo, legível sobre qualquer imagem. */
const FrenteComImagem: React.FC<{ w: number; h: number; i: number; midia: string; rotulo?: string; de: number; ate: number }> = ({ w, h, i, midia, rotulo, de, ate }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: w * 0.11, overflow: "hidden", background: "#000000" }}>
    <MidiaDoCartao midia={midia} de={de} ate={ate} n={i} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "42%", background: `linear-gradient(180deg, transparent, ${alpha("#000000", 0.5)})` }} />
    <div style={{ position: "absolute", left: w * 0.06, right: w * 0.06, bottom: h * 0.08, textAlign: "center", color: "#ffffff", fontFamily: fonts.text, fontWeight: 800, fontSize: Math.max(14, w * 0.09), lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textShadow: `0 0 ${w * 0.025}px rgba(0,0,0,.9), 0 ${w * 0.008}px ${w * 0.012}px rgba(0,0,0,.9)`, opacity: rotulo ? 1 : 0 }}>
      <Pedaco id={`itens.${i}`} como="span">{rotulo || "·"}</Pedaco>
    </div>
  </div>
);

const Frente: React.FC<{ w: number; h: number; i: number; icone?: string; rotulo?: string; numero: boolean }> = ({ w, h, i, icone, rotulo, numero }) => {
  const creme = mix("#f6efe3", c.accent, 0.04);
  const tinta = mix("#16141c", c.accent, 0.12);
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: w * 0.11, background: `linear-gradient(170deg, ${creme} 0%, ${mix(creme, "#d9cdb8", 0.35)} 100%)`, boxShadow: `inset 0 0 0 ${w * 0.012}px ${alpha("#000000", 0.06)}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: `${h * 0.07}px ${w * 0.08}px ${h * 0.07}px` }}>
      <div style={{ width: w * 0.22, height: w * 0.22, borderRadius: 99, background: tinta, color: "#ffffff", display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: w * 0.11, opacity: numero ? 1 : 0 }}>{i + 1}</div>
      <div style={{ display: "grid", placeItems: "center" }}>
        {icone ? <Icone nome={icone} tamanho={w * 0.42} cor={tinta} traco={1.8} /> : <div style={{ width: w * 0.3, height: w * 0.3, borderRadius: 99, background: alpha(c.accent, 0.85) }} />}
      </div>
      <div style={{ maxWidth: "100%", padding: `${h * 0.022}px ${w * 0.09}px`, borderRadius: 999, background: tinta, color: "#ffffff", fontFamily: fonts.text, fontWeight: 700, fontSize: Math.max(14, w * 0.085), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", opacity: rotulo ? 1 : 0 }}>
        <Pedaco id={`itens.${i}`} como="span">{rotulo || "·"}</Pedaco>
      </div>
    </div>
  );
};

const Verso: React.FC<{ w: number }> = ({ w }) => {
  const fundo = mix(c.accent, "#0a0910", 0.78);
  const linha = alpha(mix(c.accent, "#ffffff", 0.3), 0.14);
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: w * 0.11, background: fundo, backgroundImage: `linear-gradient(${linha} 1px, transparent 1px), linear-gradient(90deg, ${linha} 1px, transparent 1px)`, backgroundSize: `${w * 0.12}px ${w * 0.12}px`, boxShadow: `inset 0 0 0 ${w * 0.03}px ${alpha(mix(c.accent, "#ffffff", 0.2), 0.55)}`, display: "grid", placeItems: "center" }}>
      <div style={{ width: w * 0.34, height: w * 0.34, borderRadius: 99, border: `${w * 0.025}px solid ${mix(c.accent, "#ffffff", 0.15)}`, boxShadow: `0 0 ${w * 0.12}px ${alpha(c.accent, 0.5)}`, display: "grid", placeItems: "center" }}>
        <div style={{ width: w * 0.12, height: w * 0.12, borderRadius: 99, background: c.accent }} />
      </div>
    </div>
  );
};

export const Cartas: React.FC<CartasProps> = ({ em, ate, itens, numero = true }) => {
  const linha = useLinha();
  const aceso = visualDaPeca() === "brilho";
  return (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      // a pessoa na frente agora (0 a 1)
      const frente = linha ? frenteEm(linha.pessoas, em + t, FPS) : 0;
      const lista = (Array.isArray(itens) ? itens : []).slice(0, 6);
      const n = Math.max(1, lista.length);
      // deitado: uma fileira; em pé: duas colunas (uma só com 1 carta)
      const cols = deitado ? n : Math.min(2, n);
      const rows = Math.ceil(n / cols);
      const gap = Math.min(area.w, area.h) * 0.04;
      const AR = 0.7;
      const w = Math.min((area.w * 0.9 - gap * (cols - 1)) / cols, ((area.h * (deitado ? 0.7 : 0.8) - gap * (rows - 1)) / rows) * AR, deitado ? area.w * 0.2 : 9999);
      const h = w / AR;
      const gw = cols * w + (cols - 1) * gap;
      const gh = rows * h + (rows - 1) * gap;
      const gx = area.x + (area.w - gw) / 2;
      const gy = Math.max(area.y, area.y + (area.h - gh) / 2 - NA_FRENTE.sobe * area.h * frente);
      // o segundo de cada virada (sem ele: 0,8 s depois de entrar, uma a cada 0,6 s)
      const viras = lista.map((it, i) => (typeof it?.viraEm === "number" ? it.viraEm - em : 0.8 + i * 0.6));
      const ultima = viras.reduce((m, v, i) => (t >= v && (m < 0 || v >= viras[m]!) ? i : m), -1);
      return (
        <>
          {lista.map((it, i) => {
            const linha = Math.floor(i / cols);
            const naLinha = Math.min(cols, n - linha * cols);
            const lx = area.x + (area.w - (naLinha * w + (naLinha - 1) * gap)) / 2;
            const x = (rows > 1 ? lx : gx) + (i % cols) * (w + gap);
            const y = gy + linha * (h + gap);
            const entra = pousa(t, i * 0.08, 0.45);
            const p = meio(t, viras[i]!, VIRA);
            const virou = p >= 0.5;
            // a largura vai a zero no meio da virada; sobe ~4 % e passa ~5 % do tamanho, e assenta em ~0,2 s
            const sx = Math.max(0.001, Math.abs(Math.cos(Math.PI * p)));
            const sobe = t >= viras[i]! ? Math.sin(Math.PI * Math.min(1, p)) : 0;
            const assenta = virou ? pousa(t, viras[i]! + VIRA, 0.25) : 0;
            const extra = 0.05 * sobe + (virou ? 0.05 * (1 - assenta) : 0);
            const foco = ultima < 0 || ultima === i ? 1 : chega(t, viras[ultima]!, 0.25);
            const brilho = ultima >= 0 && ultima !== i ? 1 - 0.45 * foco * (1 - frente) : 1;
            const filtro = [brilho < 1 ? `brightness(${brilho.toFixed(3)})` : "", frente > 0 ? `blur(${(w * 0.0042 * frente).toFixed(2)}px)` : ""].filter(Boolean).join(" ");
            // no visual com brilho: o fio grosso e o halo na cor do brilho, por cima da sombra de sempre
            const acesa = aceso ? `0 0 0 ${(w * 0.03).toFixed(1)}px ${c.glow}, 0 0 ${(w * 0.12).toFixed(1)}px ${alpha(c.glow, 0.85)}, 0 0 ${(w * 0.35).toFixed(1)}px ${alpha(c.glow, 0.4)}, ` : "";
            const midia = typeof it?.midia === "string" && it.midia ? it.midia : null;
            return (
              <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: Math.min(1, entra * 1.4), transform: `translateY(${(-0.04 * h * sobe + (1 - entra) * 40).toFixed(2)}px) scale(${((0.85 + 0.15 * entra) * (1 + extra)).toFixed(4)})`, filter: filtro || undefined, zIndex: ultima === i ? 2 : 1 }}>
                <div style={{ position: "absolute", inset: 0, transform: `scaleX(${sx.toFixed(4)})`, boxShadow: `${acesa}0 ${h * (0.06 + 0.05 * sobe)}px ${h * 0.14}px rgba(0,0,0,.5)`, borderRadius: w * 0.11 }}>
                  {!virou ? <Verso w={w} /> : midia ? <FrenteComImagem w={w} h={h} i={i} midia={midia} rotulo={it?.rotulo} de={em + viras[i]!} ate={ate} /> : <Frente w={w} h={h} i={i} icone={it?.icone} rotulo={it?.rotulo} numero={numero} />}
                </div>
              </div>
            );
          })}
        </>
      );
    }}
  </PalcoEscuro>
  );
};
