/* A LOGO NO PRETO: letra escura some no fundo do buraco. Só ela clareia; as cores da marca e um selo escuro com desenho claro dentro ficam como são. */
const VISIVEL = 24, ESCURA = 0.09, CLARA = 0.35;
const linear = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Muda os pontos `rgba` no lugar; devolve quantos clareou. Uma mancha escura clareia quando encosta no vazio e não guarda nada claro. */
export const clareiaALetraEscura = (d: Uint8ClampedArray, l: number, a: number): number => {
  const n = l * a, tipo = new Uint8Array(n); // 0 vazio, 1 escuro, 2 cor, 3 claro
  let vazios = 0;
  for (let i = 0; i < n; i++) {
    const k = i * 4; if (d[k + 3]! < VISIVEL) { vazios++; continue; }
    const y = 0.2126 * linear(d[k]!) + 0.7152 * linear(d[k + 1]!) + 0.0722 * linear(d[k + 2]!); tipo[i] = y < ESCURA ? 1 : y > CLARA ? 3 : 2;
  }
  if (!vazios) return 0;
  const visto = new Uint8Array(n), fila = new Int32Array(n); let mudou = 0;
  for (let s = 0; s < n; s++) {
    if (tipo[s] !== 1 || visto[s]) continue;
    let fim = 0, vazio = 0, claro = 0; fila[fim++] = s; visto[s] = 1;
    for (let p = 0; p < fim; p++) {
      const i = fila[p]!, x = i % l;
      for (const v of [x > 0 ? i - 1 : -1, x < l - 1 ? i + 1 : -1, i - l, i + l < n ? i + l : -1]) {
        if (v < 0 || tipo[v] === 0) { vazio++; continue; }
        if (tipo[v] !== 1) { if (tipo[v] === 3 || d[v * 4 + 3]! > 250) claro++; continue; }
        if (!visto[v]) { visto[v] = 1; fila[fim++] = v; }
      }
    }
    if (claro > vazio * 0.15) continue;
    for (let p = 0; p < fim; p++) { const k = fila[p]! * 4; for (let c = 0; c < 3; c++) d[k + c] = 255 - (255 - d[k + c]!) * 0.08; }
    mudou += fim;
  }
  return mudou;
};
