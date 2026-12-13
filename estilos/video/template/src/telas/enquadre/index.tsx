import { alpha, c, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Cantos, chega, Chip, focoDe, Foto, PalcoEscuro, pousa, proporcao } from "../escuro";

/* ENQUADRE (dynamic edit F14, 2026-12-07): uma imagem deitada (16:9) e a janela de outro formato dentro dela (9:16, 4:5, 1:1).
   A imagem entra apagada, com os colchetes já em volta da janela e as duas etiquetas; a janela ACENDE (0,27 s, medido);
   quando a fala diz que corta, as laterais APAGAM (0,37 s) e o que sobra, o cartão no formato novo, vai para o meio e
   cresce até o tamanho dele no quadro (mola). Depois ele fica vivo no palco (o push-in, F38). Sobre o palco escuro. */

export type EnquadreProps = TelaBase & {
  /** a imagem deitada (um quadro do vídeo do cliente, uma foto) */
  imagem?: string;
  /** onde fica o que importa, em % da imagem: a janela se centra nele (x) */
  foco?: { x?: number; y?: number };
  /** o formato novo: "9:16" (padrão), "4:5" ou "1:1" */
  para?: "9:16" | "4:5" | "1:1";
  /** a etiqueta da imagem inteira (padrão "16:9") */
  rotuloDe?: string;
  /** a etiqueta da janela (padrão o formato novo: "9:16") */
  rotuloPara?: string;
  /** o segundo em que a janela acende (padrão: 0,35 s depois de entrar) */
  acendeEm?: number;
  /** o segundo em que as laterais apagam e o cartão vai pro meio (padrão: 1,2 s depois de entrar) */
  cortaEm?: number;
};

type Caixa = { x: number; y: number; w: number; h: number };
const entre = (a: Caixa, b: Caixa, p: number): Caixa => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p, h: a.h + (b.h - a.h) * p });

export const Enquadre: React.FC<EnquadreProps> = ({ em, ate, imagem, foco: focoDito, para = "9:16", rotuloDe, rotuloPara, acendeEm, cortaEm }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      const forma = para in { "9:16": 1, "4:5": 1, "1:1": 1 } ? para : "9:16";
      const r = proporcao(forma);
      const foco = focoDe(focoDito);
      // a imagem inteira: a maior 16:9 que cabe (no celular, a largura toda)
      const iw = Math.min(area.w * (deitado ? 0.82 : 0.96), area.h * (deitado ? 0.78 : 0.5) * (16 / 9));
      const ih = iw * (9 / 16);
      const R: Caixa = { x: area.x + (area.w - iw) / 2, y: area.y + (area.h - ih) / 2, w: iw, h: ih };
      // a janela: a altura toda da imagem, centrada no foco e presa dentro dela
      const ww = ih * r;
      const W: Caixa = { x: R.x + Math.max(0, Math.min(iw - ww, (iw * foco.x) / 100 - ww / 2)), y: R.y, w: ww, h: ih };
      // depois do corte: o cartão no meio, no tamanho dele no quadro
      const th = Math.min(area.h * (deitado ? 0.8 : 0.7), (area.w * (deitado ? 0.6 : 0.9)) / r);
      const T: Caixa = { x: area.x + (area.w - th * r) / 2, y: area.y + (area.h - th) / 2, w: th * r, h: th };
      const u = Math.min(iw, ih * 1.6) / 1000;

      const ac = (acendeEm ?? em + 0.35) - em;
      const co = (cortaEm ?? em + 1.2) - em;
      const entra = pousa(t, 0, 0.45);
      const acende = chega(t, ac, 0.27);
      const laterais = chega(t, co, 0.37);
      const vai = pousa(t, co + 0.15, 0.55);
      const Wc = entre(W, T, vai);
      const k = Wc.h / W.h;
      // a imagem inteira acompanha a janela (o mesmo pedaço dela continua dentro)
      const Rc: Caixa = { x: Wc.x - (W.x - R.x) * k, y: Wc.y - (W.y - R.y) * k, w: R.w * k, h: R.h * k };
      const raio = 16 * u * k;
      // (a da imagem inteira no canto direito, a da janela no esquerdo dela: nunca uma sobre a outra)
      const etiqueta = (texto: React.ReactNode, p: number, x: number, y: number, direita = false) => (
        <div style={{ position: "absolute", left: x, top: y, transform: `translate(${direita ? "-100%" : "0"}, -100%)`, paddingBottom: 12 * u }}>
          <Chip p={p} tamanho={Math.max(20, 26 * u)} texto={texto} />
        </div>
      );
      return (
        <div style={{ position: "absolute", inset: 0, opacity: chega(t, 0, 0.2), transform: `scale(${(0.9 + 0.1 * entra).toFixed(4)})` }}>
          {/* a imagem inteira, apagada: some quando corta */}
          <div style={{ position: "absolute", left: Rc.x, top: Rc.y, width: Rc.w, height: Rc.h, opacity: 1 - laterais }}>
            <Foto midia={imagem} foco={{ x: 50, y: foco.y }} raio={raio} filtro="brightness(0.42) saturate(0.55)" style={{ position: "absolute", inset: 0, boxShadow: `0 ${24 * u}px ${70 * u}px rgba(0,0,0,.5)` }} />
          </div>
          {/* a janela: a mesma imagem, acesa */}
          <div style={{ position: "absolute", left: Wc.x, top: Wc.y, width: Wc.w, height: Wc.h, overflow: "hidden", borderRadius: raio * (0.4 + 0.6 * laterais), boxShadow: laterais > 0 ? `0 ${30 * u}px ${80 * u}px rgba(0,0,0,${(0.55 * laterais).toFixed(3)})` : undefined }}>
            <div style={{ position: "absolute", left: Rc.x - Wc.x, top: Rc.y - Wc.y, width: Rc.w, height: Rc.h, opacity: Math.max(acende, laterais) }}>
              <Foto midia={imagem} foco={{ x: 50, y: foco.y }} raio={0} style={{ position: "absolute", inset: 0 }} />
            </div>
            {/* o brilho que passa quando acende */}
            {acende > 0 && acende < 1 && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(100deg, ${alpha("#ffffff", 0)} ${(acende * 120 - 40).toFixed(1)}%, ${alpha("#ffffff", 0.22)} ${(acende * 120 - 20).toFixed(1)}%, ${alpha("#ffffff", 0)} ${(acende * 120).toFixed(1)}%)` }} />}
          </div>
          {/* os colchetes do foco, em volta da janela (já estão: chegam com a imagem) */}
          <div style={{ position: "absolute", left: Wc.x, top: Wc.y, width: Wc.w, height: Wc.h }}>
            <Cantos p={pousa(t, 0.1, 0.4)} braco={Math.min(Wc.w, Wc.h) * 0.16} traco={Math.max(3, 5 * u * k)} folga={6 * u * k} cor={mix(c.accent, "#ffffff", 0.15)} />
          </div>
          {etiqueta(<Pedaco id="rotuloDe" como="span">{rotuloDe ?? "16:9"}</Pedaco>, chega(t, 0.15, 0.3) * (1 - laterais), Rc.x + Rc.w, Rc.y, true)}
          {etiqueta(<Pedaco id="rotuloPara" como="span">{rotuloPara ?? forma}</Pedaco>, chega(t, 0.25, 0.3), Wc.x, Wc.y)}
        </div>
      );
    }}
  </PalcoEscuro>
);
