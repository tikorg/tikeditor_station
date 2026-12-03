import { useCurrentFrame } from "remotion";
import { useBloco, useLinha } from "../../peca/contexto";
import { pontoDaImagem } from "../../peca/linha";
import { FPS, useLayout } from "../../theme";

/* O que as telas que vão SOBRE uma gravação de tela ou um print (cursor, digitado, realce) precisam saber
   da imagem de baixo. Num cartão com `segue: "imagem"`, as medidas delas são da IMAGEM do trecho que toca
   (% dela) e acompanham a câmera: o anel fica no botão antes, durante e depois de um zoom. Sem isso (ou
   fora de um documento: a prévia), as mesmas medidas são % do quadro. */
export const useImagem = () => {
  const frame = useCurrentFrame();
  const linha = useLinha();
  const bloco = useBloco();
  const layout = useLayout();
  const cartao = linha?.cartoes.find(c => c.id === bloco?.id);
  if (!linha || cartao?.segue !== "imagem")
    return {
      segue: false,
      /** quantas vezes a câmera aproxima agora */
      escala: 1,
      /** o tamanho da imagem no quadro SEM zoom, em px */
      largura: layout.width,
      altura: layout.height,
      /** um ponto da imagem (em % dela) no quadro de agora, em px */
      ponto: (x: number, y: number) => ({ x: (x / 100) * layout.width, y: (y / 100) * layout.height }),
    };
  const t = frame / FPS;
  const L = linha.layout;
  const trecho = linha.trechoEm(t);
  const m = trecho && (trecho.tipo === "video" || trecho.tipo === "imagem") ? linha.midias[trecho.midia!] : undefined;
  const dims = m && m.largura && m.altura ? { W: m.largura, H: m.altura } : linha.dims;
  const cam = linha.camera(t);
  const em = (x: number, y: number) => pontoDaImagem(L, trecho?.caixa ?? L.pessoa, dims, cam, x, y, trecho?.quadro?.foco);
  const a = em(0, 0);
  const b = em(100, 100);
  return {
    segue: true,
    escala: cam.escala,
    largura: (((b.x - a.x) / 100) * L.width) / cam.escala,
    altura: (((b.y - a.y) / 100) * L.height) / cam.escala,
    ponto: (x: number, y: number) => {
      const p = em(x, y);
      return { x: (p.x / 100) * L.width, y: (p.y / 100) * L.height };
    },
  };
};

/** Uma coisa presa num ponto: aparece no lugar em 0,18 s (um pouco menor, sem quicar) e some em 0,15 s. `k` 0 → 1. */
export const aparece = (t: number, em: number, ate: number) => {
  if (t < em || t > ate + 0.15) return 0;
  const p = Math.min(1, (t - em) / 0.18);
  const q = Math.max(0, Math.min(1, (t - ate) / 0.15));
  return (1 - (1 - p) ** 3) * (1 - q ** 3);
};
