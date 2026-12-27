import { initials } from "../../marca";
import { ICONES } from "../icones";
import { icone } from "./interface";
import type { Cunho } from "./objetos";

/* O QUE VAI CUNHADO NA FICHA: a silhueta da logo, um ícone da biblioteca ou até três letras. */

/** A silhueta de uma imagem sem fundo, cortada rente a ela; null se ela tem fundo (viraria um quadrado) ou é comprida demais. */
const silhueta = async (url: string) => {
  const im = new Image(); im.crossOrigin = "anonymous"; im.src = url; await im.decode();
  const n = 512, k = n / Math.max(im.naturalWidth || n, im.naturalHeight || n), c = document.createElement("canvas"); c.width = c.height = n;
  const q = c.getContext("2d", { willReadFrequently: true })!; q.drawImage(im, 0, 0, (im.naturalWidth || n) * k, (im.naturalHeight || n) * k);
  const d = q.getImageData(0, 0, n, n).data; let [x0, y0, x1, y1, cheios] = [n, n, 0, 0, 0];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3]! > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cheios++; }
  const [l, a] = [x1 - x0 + 1, y1 - y0 + 1];
  return cheios < 40 || cheios > 0.93 * l * a || l > 2.4 * a ? null : { c, x0, y0, l, a };
};
const deLetras = (s: string, familia: string): Cunho => q => {
  const t = s.length > 2 ? 0.5 : s.length > 1 ? 0.66 : 1; q.font = `800 100px "${familia}", Inter, sans-serif`; q.letterSpacing = "-4px"; q.textAlign = "left"; q.textBaseline = "alphabetic";
  const m = q.measureText(s), l = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, a = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min((t * 1.25) / 100, 1.06 / l, 0.84 / a);
  q.save(); q.scale(k, k); q.fillText(s, -l / 2 + m.actualBoundingBoxLeft, a / 2 - m.actualBoundingBoxDescent); q.restore();
};
export const cunhoDe = async ({ figura, selo, nome, familia }: { figura: string | null; selo?: string; nome: string; familia: string }): Promise<Cunho> => {
  if (selo && Object.hasOwn(ICONES, selo)) return q => icone(q, selo, 0, 0, 1.02, String(q.fillStyle), 2.6);
  // (uma logo que não abre não derruba o filme: ficam as iniciais)
  const s = figura ? await silhueta(figura).catch(() => null) : null;
  if (s) return q => {
    const t = document.createElement("canvas"); t.width = s.l; t.height = s.a; const z = t.getContext("2d")!; z.drawImage(s.c, -s.x0, -s.y0); z.globalCompositeOperation = "source-in"; z.fillStyle = q.fillStyle; z.fillRect(0, 0, s.l, s.a);
    const k = Math.min(1.1 / s.l, 0.96 / s.a, 1.24 / Math.hypot(s.l, s.a)); q.drawImage(t, (-s.l * k) / 2, (-s.a * k) / 2, s.l * k, s.a * k);
  };
  return deLetras(selo && !/\.\w{3,4}$/.test(selo) ? selo.slice(0, 3) : initials(nome).slice(0, 2), familia);
};
