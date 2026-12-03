/* Onde as colunas ficam quando ninguém as moveu (2026-11-18): o ponto que o x e o y do cartão dizem é o MEIO DO ALTO
   do bloco das colunas (as pílulas e as vagas). Puro, sem React: a tela desenha a partir dele e o gateway escreve
   ele como o lugar de um cartão novo (`lugarDoCartao`, src/gateway/projeto_ops.ts, a mesma conta; o teste
   `tests/colunas_lugar.test.ts` prende as duas iguais em todo formato e lado). O alto do bloco não depende de
   quantos itens há nem do tamanho deles: o bloco cresce para baixo. */

export type LayoutDasColunas = {
  width: number;
  height: number;
  margem: { left: number; right: number; top: number; bottom: number };
};

/** A largura e o lugar da área das colunas, sem escala (px do formato que renderiza). */
export function areaDasColunas(layout: LayoutDasColunas, lado: string | undefined) {
  const W = layout.width;
  const H = layout.height;
  const deitado = W > H;
  const esquerda = layout.margem.left;
  const largura = W - layout.margem.left - layout.margem.right;
  // no YouTube as colunas ocupam o terço do lado oposto ao item grande; no celular, a largura segura
  return deitado ? { x: lado === "esquerda" ? W * 0.52 : esquerda, w: largura * 0.46 } : { x: esquerda, w: largura };
}

/** O meio do alto do bloco das colunas, em px e em % do quadro (o x e o y de um cartão que ninguém moveu). */
export function ancoraDasColunas(layout: LayoutDasColunas, lado: string | undefined) {
  const area = areaDasColunas(layout, lado);
  const x = area.x + area.w / 2;
  const y = layout.margem.top;
  return { x, y, xPct: (x / layout.width) * 100, yPct: (y / layout.height) * 100 };
}

type Caixa = { x: number; y: number; lado: number };

/** Onde fica cada coisa no quadro SEM a escala do cartão e com o bloco no lugar de sempre (px do formato que renderiza). */
export function geometria(layout: LayoutDasColunas, n: number, altura: number | undefined, lado: string | undefined) {
  const W = layout.width;
  const H = layout.height;
  const deitado = W > H;
  const area = areaDasColunas(layout, lado);
  const vao = Math.round(area.w * 0.04);
  const larguraDaColuna = (area.w - vao * (n - 1)) / Math.max(1, n);
  const topo = layout.margem.top;
  const pilula = Math.round(Math.min(H, W) * 0.068);
  const pe = (H * (altura ?? (deitado ? 42 : 30))) / 100;
  // o item grande: ao lado da pessoa (no YouTube, perto da borda), abaixo do rosto no celular
  const grande = Math.round(Math.min(W, H) * (deitado ? 0.44 : 0.42));
  const xGrande = lado === "esquerda" ? W * (deitado ? 0.16 : 0.27) : lado === "centro" || lado === "embaixo" ? W / 2 : W * (deitado ? 0.84 : 0.73);
  const yGrande = deitado ? H * 0.6 : lado === "embaixo" ? H * 0.68 : H * 0.6;
  return { area, vao, larguraDaColuna, topo, pilula, pe, grande: { x: xGrande, y: yGrande, lado: grande } as Caixa };
}

/**
 * O tamanho das vagas de TODAS as colunas (o mesmo em todas, decidido pela mais cheia, desde o primeiro quadro: nada muda
 * de tamanho quando chega mais um) e quantas por fileira: o maior que cabe na largura da coluna e até o `pe`, nunca
 * maior que 2,6 pílulas; vezes `t` (`tamanhoDosItens`). Maiores, cabem menos por fileira e as fileiras descem.
 */
export function vagas(g: ReturnType<typeof geometria>, maisCheia: number, t: number) {
  const total = Math.max(1, maisCheia);
  const folga = g.vao * 0.4;
  const inicio = g.topo + g.pilula + g.vao;
  let melhor = { porFileira: 1, lado: 0 };
  for (let porFileira = 1; porFileira <= 4; porFileira++) {
    const fileiras = Math.ceil(total / porFileira);
    const lado = Math.min(g.larguraDaColuna / porFileira - folga, (g.pe - inicio) / fileiras - folga, g.pilula * 2.6);
    if (lado > melhor.lado + 0.5) melhor = { porFileira, lado };
  }
  const lado = Math.max(24, melhor.lado) * t;
  const cabem = Math.max(1, Math.floor((g.larguraDaColuna + folga) / (lado + folga)));
  const porFileira = Math.max(1, Math.min(melhor.porFileira, cabem));
  return { porFileira, lado, inicio, folga, fileiras: Math.ceil(total / porFileira) };
}

/** A vaga do n-ésimo item de uma coluna, sem a escala do cartão: em fileiras, do alto para baixo, cada fileira no meio da coluna. */
export function vaga(g: ReturnType<typeof geometria>, v: ReturnType<typeof vagas>, coluna: number, ordem: number, total: number): Caixa {
  const { porFileira, lado, inicio, folga } = v;
  const f = Math.floor(ordem / porFileira);
  const naFileira = Math.min(porFileira, total - f * porFileira);
  const x0 = g.area.x + coluna * (g.larguraDaColuna + g.vao) + (g.larguraDaColuna - naFileira * lado - (naFileira - 1) * folga) / 2;
  return {
    x: x0 + (ordem % porFileira) * (lado + folga) + lado / 2,
    y: inicio + f * (lado + folga) + lado / 2,
    lado,
  };
}

/** O tamanho das imagens das colunas (`tamanhoDosItens`, %) como fator: de 0,4 a 3; 1 sem ele. */
export const fatorDosItens = (tamanhoDosItens: unknown) =>
  Math.min(300, Math.max(40, typeof tamanhoDosItens === "number" && Number.isFinite(tamanhoDosItens) ? tamanhoDosItens : 100)) / 100;

/**
 * O bloco no quadro: do lugar de sempre (`N`) para o ponto do cartão (`A`, % do quadro; sem ele, `N`), escalado pelo
 * `tamanho` do cartão (`k`) em volta desse ponto. `P` leva um ponto do bloco sem escala para o quadro; `caixa` é a
 * caixa medida (as pílulas e todas as fileiras); o item grande fica onde `lado` diz, só escalado.
 */
export function blocoDasColunas(o: {
  layout: LayoutDasColunas;
  n: number;
  lado: string | undefined;
  altura?: number;
  k: number;
  tamanhoDosItens?: unknown;
  maisCheia: number;
  ponto?: { x: number; y: number };
}) {
  const { layout, k } = o;
  const g = geometria(layout, o.n, o.altura, o.lado);
  const v = vagas(g, o.maisCheia, fatorDosItens(o.tamanhoDosItens));
  const N = ancoraDasColunas(layout, o.lado);
  const A = o.ponto ? { x: (o.ponto.x / 100) * layout.width, y: (o.ponto.y / 100) * layout.height } : { x: N.x, y: N.y };
  const P = (x: number, y: number) => ({ x: A.x + (x - N.x) * k, y: A.y + (y - N.y) * k });
  const fim = Math.max(g.topo + g.pilula, v.inicio + v.fileiras * (v.lado + v.folga) - v.folga);
  const canto = P(g.area.x, g.topo);
  return {
    g,
    v,
    N,
    A,
    P,
    pilula: g.pilula * k,
    caixa: { x: canto.x, y: canto.y, w: g.area.w * k, h: (fim - g.topo) * k },
    grande: { ...g.grande, lado: g.grande.lado * k },
  };
}
