import { alpha, c, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { chega, Chip, comNumero, Foto, imagemDa, midiasDe, PalcoEscuro, pousa } from "../escuro";

/* PRANCHA (dynamic edit F21, 2026-12-07): a folha de contato numa janela, sobre o palco escuro. A janela entra vazia; os quadros
   fazem pop um a um (medido: um a cada 0,08 s) com o chip contando; depois a grade apaga um pouco e um DESTAQUE passa de
   quadro em quadro (0,25 s cada): o ativo claro, com a borda na cor da marca e um selo no canto. Em `escolheEm` o destaque
   para no quadro escolhido (os outros apagam mais): muitos quadros → 1 imagem. Sem `escolheEm`, ele segue passando. */

type Imagem = { midia?: string };
export type PranchaProps = TelaBase & {
  /** os quadros (6 a 12; do vídeo do cliente) */
  imagens?: Imagem[];
  /** o chip da janela, com {n} no lugar dos quadros que já entraram ("{n} quadros → 1 imagem") */
  rotulo?: string;
  /** o segundo em que os quadros começam a entrar (padrão: 0,35 s depois de entrar) */
  cheiaEm?: number;
  /** o segundo em que o destaque começa a passar (padrão: 0,4 s depois do último quadro) */
  passaEm?: number;
  /** o segundo em que o destaque para no escolhido (opcional; sem ele, segue passando) */
  escolheEm?: number;
  /** qual quadro é o escolhido, contando de 1 (padrão: o do meio) */
  escolhida?: number;
  /** o selo redondo no canto do quadro em destaque (padrão sim) */
  selos?: boolean;
};

const POP = 0.08;
const PASSO = 0.25;

export const Prancha: React.FC<PranchaProps> = ({ em, ate, imagens, rotulo = "{n} quadros", cheiaEm, passaEm, escolheEm, escolhida, selos = true }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      const midias = midiasDe(imagens);
      const n = Math.max(4, Math.min(16, midias.length || 9));
      const cols = deitado ? (n <= 6 ? 3 : n <= 12 ? (n === 9 ? 3 : 4) : 4) : n <= 6 ? 2 : 3;
      const rows = Math.ceil(n / cols);
      const u = Math.min(area.w, area.h) / 1000;
      const barra = 54 * u;
      const pad = 22 * u;
      const gap = 12 * u;
      // a janela: o maior tamanho que cabe com quadros 16:9
      const maxW = area.w * (deitado ? 0.62 : 0.96);
      const maxH = area.h * (deitado ? 0.86 : 0.7);
      const cw = Math.min((maxW - 2 * pad - gap * (cols - 1)) / cols, ((maxH - barra - 2 * pad - gap * (rows - 1)) / rows) * (16 / 9));
      const ch = cw * (9 / 16);
      const ww = cols * cw + (cols - 1) * gap + 2 * pad;
      const wh = rows * ch + (rows - 1) * gap + 2 * pad + barra;
      const wx = area.x + (area.w - ww) / 2;
      const wy = area.y + (area.h - wh) / 2;

      const c0 = (cheiaEm ?? em + 0.35) - em;
      const p0 = (passaEm ?? em + 0.35 + n * POP + 0.4) - em;
      const e0 = escolheEm !== undefined ? escolheEm - em : Infinity;
      const alvo = Math.max(0, Math.min(n - 1, Math.round(escolhida ?? Math.ceil(n / 2)) - 1));
      const entrados = Math.max(0, Math.min(n, Math.floor((t - c0) / POP) + 1));
      const passando = t >= p0;
      const escolheu = t >= e0;
      const ativo = escolheu ? alvo : passando ? Math.floor((t - p0) / PASSO) % n : -1;
      const desde = escolheu ? e0 : p0 + Math.floor((t - p0) / PASSO) * PASSO;
      const brilho = pousa(t, desde, 0.22);
      const apaga = chega(t, p0, 0.3);
      const apagaMais = chega(t, e0, 0.35);
      const janela = pousa(t, 0, 0.45);

      return (
        <div style={{ position: "absolute", left: wx, top: wy, width: ww, height: wh, borderRadius: 18 * u, background: mix(c.accent, "#141319", 0.9), border: `${1.5 * u}px solid ${alpha("#ffffff", 0.1)}`, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.55)`, opacity: chega(t, 0, 0.3), transform: `scale(${(0.9 + 0.1 * janela).toFixed(4)})` }}>
          {/* a barra da janela: os três pontos e o chip que conta */}
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: barra, display: "flex", alignItems: "center", gap: 10 * u, padding: `0 ${pad}px`, borderBottom: `${1 * u}px solid ${alpha("#ffffff", 0.07)}` }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{ width: 13 * u, height: 13 * u, borderRadius: 99, background: alpha("#ffffff", 0.2) }} />
            ))}
            <div style={{ flex: 1 }} />
            <Chip p={pousa(t, c0, 0.3)} tamanho={Math.max(16, 22 * u)} style={{ background: alpha("#000000", 0.35) }} texto={<Pedaco id="rotulo" como="span">{comNumero(rotulo, String(entrados))}</Pedaco>} />
          </div>
          {Array.from({ length: n }, (_, i) => {
            const p = pousa(t, c0 + i * POP, 0.25);
            if (p <= 0) return null;
            const x = pad + (i % cols) * (cw + gap);
            const y = barra + pad + Math.floor(i / cols) * (ch + gap);
            const eAtivo = i === ativo;
            const luz = eAtivo ? 1 : (1 - 0.4 * apaga) * (1 - 0.6 * apagaMais);
            const cresce = eAtivo ? 0.05 * Math.sin(Math.PI * Math.min(1, brilho)) + (escolheu ? 0.04 * Math.min(1, brilho) : 0) : 0;
            return (
              <div key={i} style={{ position: "absolute", left: x, top: y, width: cw, height: ch, opacity: Math.min(1, p * 1.5), transform: `scale(${((0.6 + 0.4 * p) * (1 + cresce)).toFixed(4)})`, zIndex: eAtivo ? 2 : 1 }}>
                <Foto midia={imagemDa(midias, i)} semente={i} raio={8 * u} filtro={luz < 1 ? `brightness(${luz.toFixed(3)}) saturate(${(0.5 + 0.5 * luz).toFixed(3)})` : undefined} style={{ position: "absolute", inset: 0, boxShadow: eAtivo ? `0 0 0 ${Math.max(2, 4 * u)}px ${c.accent}, 0 0 ${24 * u}px ${alpha(c.accent, 0.6)}` : undefined }} />
                {eAtivo && selos && (
                  <div style={{ position: "absolute", right: -12 * u, top: -12 * u, width: 40 * u, height: 40 * u, borderRadius: 99, background: c.accent, display: "grid", placeItems: "center", boxShadow: `0 ${6 * u}px ${16 * u}px rgba(0,0,0,.4)`, transform: `scale(${Math.min(1.1, brilho).toFixed(3)})` }}>
                    <Icone nome={escolheu ? "check" : "star"} tamanho={22 * u} cor={c.onAccent} traco={3} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }}
  </PalcoEscuro>
);
