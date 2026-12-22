import mundo from "./mundo.json";

/* Os contornos de todos os países (Natural Earth 1:50m, domínio público), guardados em `mundo.json`: pelo código ISO de
   duas letras, o nome em português e os anéis (pontos em 1/50 de grau, a diferença de um para o outro, no código de
   polilinha). A projeção é a mais simples que não deforma o país do meio: a longitude vezes o cosseno da latitude dele. */

const PASSO = 50;
const DADOS = mundo as unknown as Record<string, [string, string[]]>;

export type Ponto = [number, number];

const abre = (s: string): Ponto[] => {
  const pontos: Ponto[] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  const numero = () => {
    let r = 0;
    let bits = 0;
    let b = 32;
    while (b >= 32) {
      b = s.charCodeAt(i++) - 63;
      r |= (b & 31) << bits;
      bits += 5;
    }
    return r & 1 ? ~(r >> 1) : r >> 1;
  };
  while (i < s.length) {
    x += numero();
    y += numero();
    pontos.push([x / PASSO, y / PASSO]);
  }
  return pontos;
};

let abertos: Record<string, Ponto[][]> | null = null;
const todos = () => (abertos ??= Object.fromEntries(Object.entries(DADOS).map(([iso, [, aneis]]) => [iso, aneis.map(abre)])));

export const nomeDoPais = (iso: string): string | undefined => DADOS[iso.trim().toUpperCase()]?.[0];

export type Mapa = {
  /** o caminho SVG do país, e o de todos os outros juntos */
  pais: string;
  outros: string;
  /** a caixa do pedaço maior do país (a França sem a Guiana), nas unidades do desenho */
  caixa: { x: number; y: number; w: number; h: number };
  /** longitude e latitude para o desenho */
  ponto: (lon: number, lat: number) => Ponto;
};

const guardados = new Map<string, Mapa>();

/** O mundo desenhado em volta de um país; null com um código que não existe. */
export const mapaDe = (codigo: string): Mapa | null => {
  const iso = codigo.trim().toUpperCase();
  const pronto = guardados.get(iso);
  if (pronto) return pronto;
  const dele = todos()[iso];
  if (!dele) return null;
  const maior = dele[0]!;
  const lats = maior.map(p => p[1]);
  const k = Math.max(0.2, Math.cos((((Math.min(...lats) + Math.max(...lats)) / 2) * Math.PI) / 180));
  const ponto = (lon: number, lat: number): Ponto => [lon * k * 10, -lat * 10];
  const caminho = (aneis: Ponto[][]) => aneis.map(a => `M${a.map(([lon, lat]) => ponto(lon, lat).map(n => n.toFixed(1)).join(" ")).join("L")}Z`).join("");
  const xs = maior.map(p => ponto(p[0], 0)[0]);
  const ys = lats.map(l => -l * 10);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const mapa: Mapa = {
    pais: caminho(dele),
    outros: Object.entries(todos()).filter(([i]) => i !== iso).map(([, a]) => caminho(a)).join(""),
    caixa: { x, y, w: Math.max(1, Math.max(...xs) - x), h: Math.max(1, Math.max(...ys) - y) },
    ponto,
  };
  guardados.set(iso, mapa);
  return mapa;
};
