/*
 * Massinha (tikeditor, 2026-12-20): formas moles que se juntam sem emenda (um rosto com nariz e bochecha, uma mão com
 * dedos, um cabelo em mechas), feitas de uma função de distância: `massa(f, min, max, passo)` dá a geometria da
 * superfície onde `f(x, y, z)` = 0 (dentro < 0), com a normal tirada da própria função (lisa em qualquer tamanho).
 * Tudo é conta: a mesma função dá a mesma geometria. Feita uma vez e guardada por quem chama.
 */
import * as THREE from 'three';

const { abs, min, max, sqrt, hypot } = Math;
/** A união macia de duas distâncias: `k` metros de raio na emenda. */
export const junta = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
/** Tirar `b` de `a`, com a beira macia. */
export const tira = (a, b, k) => { const h = max(k - abs(a + b), 0) / k; return max(a, -b) + h * h * k * 0.25; };
/** O que está nas duas, com a quina redonda. */
export const cruza = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
/** Um elipsoide: centro e raios. */
export const ovo = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = hypot(x / rx, y / ry, z / rz), k1 = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** Um bastão de `a` até `b`, que afina de `r0` para `r1`. */
export const bastao = (x, y, z, a, b, r0, r1 = r0) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-12)));
  return hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h);
};
/** A distância no plano até um polígono ([[x, y], …]). */
export const poligono = (x, y, pts) => {
  let d = 1e9, s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1];
    const h = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), bx = wx - ex * h, by = wy - ey * h;
    d = min(d, bx * bx + by * by);
    const c1 = y >= pts[i][1], c2 = y < pts[j][1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * sqrt(d);
};

/** A geometria da superfície de `f` dentro da caixa `lo`..`hi` (metros), com uma malha de `h` metros. */
export function massa(f, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const V = new Float32Array(nx * ny * nz), B = 6, raio = B * h * 0.87 * 1.7, id = (i, j, k) => i + nx * (j + ny * k);
  // os blocos longe da superfície levam só o sinal: a conta inteira fica perto dela
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const d = f(lo[0] + (i0 + B / 2) * h, lo[1] + (j0 + B / 2) * h, lo[2] + (k0 + B / 2) * h), longe = abs(d) > raio;
    for (let k = k0; k < min(nz, k0 + B); k++) for (let j = j0; j < min(ny, j0 + B); j++) for (let i = i0; i < min(nx, i0 + B); i++)
      V[id(i, j, k)] = longe ? d : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  }
  const vert = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { g[c] = V[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (g[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let c = 0; c < 8; c++) for (let e = 1; e < 8; e <<= 1) {
      if (c & e) continue;
      const a = g[c], b = g[c | e]; if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      sx += (c & 1) + (e === 1 ? t : 0); sy += ((c >> 1) & 1) + (e === 2 ? t : 0); sz += (c >> 2) + (e === 4 ? t : 0); n++;
    }
    vert[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, troca) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (troca) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = V[id(i, j, k)] < 0;
    if (a !== V[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !a);
    if (a !== V[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !a);
    if (a !== V[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !a);
  }
  const P = new Float32Array(pos), N = new Float32Array(pos.length), e = h * 0.25;
  for (let q = 0; q < P.length; q += 3) {
    let x = P[q], y = P[q + 1], z = P[q + 2], gx = 0, gy = 0, gz = 0;
    for (let volta = 0; volta < 3; volta++) {
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      const L = hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L;
      if (volta < 2) { const d = max(-h * 0.6, min(h * 0.6, f(x, y, z) / max(0.5, L / (2 * e)))); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    P[q] = x; P[q + 1] = y; P[q + 2] = z; N[q] = gx; N[q + 1] = gy; N[q + 2] = gz;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return geo;
}

/** O ponto da superfície de `f` olhando de frente em (x, y): o maior z com f = `folga` (metros para fora). */
export function naFrente(f, x, y, folga = 0, z1 = 0.4, z0 = 0) {
  let a = z0, b = z1; // dentro em a, fora em b
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(x, y, m) < folga) a = m; else b = m; }
  return (a + b) / 2;
}
