import { LinearSRGBColorSpace, WebGLRenderer } from "three";

// Um desenhista só para a página inteira: o fundo e cada objeto desenham aqui e copiam para um canvas 2D. O navegador
// aceita poucos desenhistas ao mesmo tempo, e nada fica guardado de um quadro para o outro.
let r: WebGLRenderer | null = null;
export const desenhista = (largura: number, altura: number): WebGLRenderer => {
  if (r?.getContext().isContextLost()) r = null;
  if (!r) {
    r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    r.outputColorSpace = LinearSRGBColorSpace;
    r.setPixelRatio(1);
    r.setClearColor(0x000000, 0);
  }
  r.setSize(largura, altura, false);
  r.clear();
  return r;
};
