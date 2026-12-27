/* Onde há terra, com o contorno dos países que a estação já tem (globo/conta.ts faz a mesma conta). */
type P = [number, number];
const abre = (s: string): P[] => { const r: P[] = []; let i = 0, x = 0, y = 0; const n = () => { let v = 0, b = 0, c = 32; while (c >= 32) { c = s.charCodeAt(i++) - 63; v |= (c & 31) << b; b += 5; } return v & 1 ? ~(v >> 1) : v >> 1; }; while (i < s.length) { x += n(); y += n(); r.push([x / 50, y / 50]); } return r; };
export const terraDe = (mundo: Record<string, [string, string[]]>) => {
  const aneis = Object.values(mundo).flatMap(([, a]) => a.map(abre)).map(a => ({ a, x0: Math.min(...a.map(p => p[0])), x1: Math.max(...a.map(p => p[0])), y0: Math.min(...a.map(p => p[1])), y1: Math.max(...a.map(p => p[1])) }));
  return (lon: number, lat: number) => aneis.some(({ a, x0, x1, y0, y1 }) => { if (lon < x0 || lon > x1 || lat < y0 || lat > y1) return false; let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [xi, yi] = a[i]!, [xj, yj] = a[j]!; if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) d = !d; } return d; });
};
