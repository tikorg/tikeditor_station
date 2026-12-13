import { FPS } from "../theme";

/* (2026-12-07, CONTRATO_PEDIDOS 150) As passagens de luz e desfoque, medidas quadro a quadro num vídeo de
   referência: três véus de luz que DESFOCAM o quadro inteiro em volta
   de um corte (`estouro`, `holofote`, `lampejo`), o bloco que se desfaz em pontinhos (`particulas`) e a luz que apaga
   num bloco claro (`luzApagaEm`). Aqui só as contas do tempo (o mesmo número no editor e no vídeo baixado); quem
   desenha é peca/brilho.tsx (os véus) e peca/luz_do_bloco.tsx (o bloco). As cores são sempre as da marca. */

/** Os véus de luz com desfoque. */
export type Brilho = "estouro" | "holofote" | "lampejo";
export const ehBrilho = (p: string | undefined): p is Brilho => p === "estouro" || p === "holofote" || p === "lampejo";

/** Um quadro de um véu de luz, `f` quadros desde o corte (o corte é o quadro 0): `d` o desfoque do quadro inteiro (σ
    em px de um quadro de 1080 no lado menor) e a força de cada luz (0 a 1). `alcance`: até onde as línguas de luz do
    estouro chegaram (fração do quadro). */
export type QuadroDeBrilho = { f: number; d: number; linguas?: number; alcance?: number; creme?: number; cauda?: number; lado?: number; cone?: number; tinta?: number; claro?: number; rosa?: number; branco?: number };

/** O estouro (D5): duas línguas de luz entram pelos cantos enquanto a imagem desfoca, estoura em creme quase cheio 3
    quadros antes do corte, e a cena nova vem desfocada com a cauda da luz saindo por um canto: nítida em 4 quadros. */
const ESTOURO: QuadroDeBrilho[] = [
  { f: -8, d: 1, linguas: 0.25, alcance: 0.2 },
  { f: -7, d: 2.5, linguas: 0.55, alcance: 0.4 },
  { f: -6, d: 4, linguas: 0.75, alcance: 0.55 },
  { f: -5, d: 5.5, linguas: 0.9, alcance: 0.7 },
  { f: -4, d: 7, linguas: 1, alcance: 0.9, creme: 0.35 },
  { f: -3, d: 9, linguas: 1, alcance: 1, creme: 0.85 },
  { f: -2, d: 9, linguas: 0.8, alcance: 1, creme: 0.95 },
  { f: -1, d: 10, linguas: 0.6, alcance: 1, creme: 0.9 },
  { f: 0, d: 15, creme: 0.55, cauda: 0.85 },
  { f: 1, d: 5, cauda: 0.6 },
  { f: 2, d: 4, cauda: 0.35 },
  { f: 3, d: 3, cauda: 0.12 },
  { f: 4, d: 1.5 }
];

/** A luz do alto (D6): o quadro desfoca sem luz, a luz entra de um lado, e no corte um cone de luz do alto cobre quase
    tudo por 4 quadros (creme no meio do topo, a cor da marca, os cantos de baixo deixam ver a cena nova); depois a cena
    nova aparece desfocada com a cauda saindo pelo outro lado. O desfoque de antes do corte é forte (o rosto some):
    medido com o empurrão da câmera descontado (o quadro nítido levado ao mesmo zoom e lugar antes de comparar). */
const HOLOFOTE: QuadroDeBrilho[] = [
  { f: -6, d: 7.5 },
  { f: -5, d: 12 },
  { f: -4, d: 16 },
  { f: -3, d: 19.5 },
  { f: -2, d: 22, lado: 0.25 },
  { f: -1, d: 25, lado: 0.7 },
  { f: 0, d: 12, cone: 0.95 },
  { f: 1, d: 12, cone: 1 },
  { f: 2, d: 11, cone: 0.95 },
  { f: 3, d: 9, cone: 0.75 },
  { f: 4, d: 7.5, cauda: 0.7 },
  { f: 5, d: 5, cauda: 0.45 },
  { f: 6, d: 1.5, cauda: 0.2 }
];

/** O lampejo (D7; o D8 é o mesmo): desfoque neutro, o quadro tinge no tom fundo da 2ª cor da marca, o claro entra de um
    lado e o rosa do outro, estoura em branco no corte, e volta ao tom fundo sobre a cena nova até sumir. */
const LAMPEJO: QuadroDeBrilho[] = [
  { f: -7, d: 3 },
  { f: -6, d: 4.5 },
  { f: -5, d: 7 },
  { f: -4, d: 8, tinta: 0.75 },
  { f: -3, d: 9, tinta: 0.8, claro: 0.6 },
  { f: -2, d: 10, tinta: 0.5, claro: 0.9, rosa: 0.5, branco: 0.75 },
  { f: -1, d: 11, tinta: 0.4, claro: 0.9, rosa: 0.6, branco: 0.9 },
  { f: 0, d: 12, tinta: 0.5, claro: 0.6, rosa: 0.85, branco: 0.45 },
  { f: 1, d: 8, tinta: 0.6, claro: 0.15, rosa: 0.7 },
  { f: 2, d: 5, tinta: 0.8 },
  { f: 3, d: 1.5, tinta: 0.55 }
];

export const QUADROS_DO_BRILHO: Record<Brilho, readonly QuadroDeBrilho[]> = { estouro: ESTOURO, holofote: HOLOFOTE, lampejo: LAMPEJO };

/** Quanto cada véu de luz cobre antes e depois do corte (s): o primeiro quadro da tabela e o seguinte ao último. */
export const VEU_DO_BRILHO: Record<Brilho, { antes: number; segura: number; depois: number }> = {
  estouro: { antes: 8 / FPS, segura: 0, depois: 5 / FPS },
  holofote: { antes: 6 / FPS, segura: 0, depois: 7 / FPS },
  lampejo: { antes: 7 / FPS, segura: 0, depois: 4 / FPS }
};

const CHAVES = ["d", "linguas", "alcance", "creme", "cauda", "lado", "cone", "tinta", "claro", "rosa", "branco"] as const;
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

/** O quadro de um véu de luz `u` segundos depois do corte (negativo: antes), ou null fora dele. Entre dois quadros da
    tabela (um player fora de 30 qps) a conta anda em linha reta; num quadro inteiro, o número medido. */
export const brilhoNoQuadro = (tipo: Brilho, u: number): QuadroDeBrilho | null => {
  const tabela = QUADROS_DO_BRILHO[tipo];
  const f = u * FPS;
  const primeiro = tabela[0]!.f;
  const ultimo = tabela[tabela.length - 1]!.f;
  if (f < primeiro - 1e-6 || f >= ultimo + 1 - 1e-6) return null;
  const i = Math.max(0, Math.min(tabela.length - 1, Math.floor(f + 1e-6) - primeiro));
  const a = tabela[i]!;
  const b = tabela[i + 1];
  const p = b ? Math.min(1, Math.max(0, f - a.f)) : 0;
  const q: QuadroDeBrilho = { f: r4(f), d: 0 };
  for (const k of CHAVES) {
    const va = a[k] ?? 0;
    const vb = b ? (b[k] ?? 0) : va;
    const v = r4(va + (vb - va) * p);
    if (k === "d" || v > 0) q[k] = v;
  }
  return q;
};

/** O desfoque do quadro inteiro em px: o σ medido num quadro de 1080 no lado menor, na escala do formato (os três
    formatos têm 1080 no lado menor: o mesmo nos três; o rascunho em meia escala, a metade). */
export const desfoqueDoQuadro = (d: number, ladoMenor: number) => (d * ladoMenor) / 1080;

/* ---------- o bloco que se desfaz em pontinhos (`particulas`, D9) ---------- */

/** Quanto o bloco leva para se desfazer (a saída: os últimos segundos dele) e para se juntar (a entrada: os primeiros). */
export const DESFAZ = { sai: 1, entra: 0.6 };

/** Um bloco no meio do `particulas` em `t`: `p` de 0 (inteiro) a 1 (todo em pontinhos), `sai` (saindo ou entrando),
    ou null. A saída é DENTRO do tempo do bloco (some inteiro no `ate`, como num corte): toda tela serve, a que nunca
    soube desta passagem também. Num bloco curto, metade dele. */
export const desfazEm = (b: { em: number; ate: number; entra?: string; sai?: string }, t: number): { p: number; sai: boolean } | null => {
  const dura = Math.max(0, b.ate - b.em);
  if (b.sai === "particulas") {
    const d = Math.min(DESFAZ.sai, dura / 2);
    if (d > 0 && t >= b.ate - d && t < b.ate) return { p: r4((t - (b.ate - d)) / d), sai: true };
  }
  if (b.entra === "particulas") {
    const d = Math.min(DESFAZ.entra, dura / 2);
    if (d > 0 && t >= b.em && t < b.em + d) return { p: r4(1 - (t - b.em) / d), sai: false };
  }
  return null;
};

/** Algum bloco se desfaz em `t` (o render desenha esse quadro inteiro pela página: camadas.ts). */
export const desfazendo = (blocos: readonly { em: number; ate: number; entra?: string; sai?: string }[], t: number) => blocos.some(b => desfazEm(b, t) !== null);

/* ---------- a luz que apaga (`luzApagaEm`, D11) ---------- */

/** A luz apaga em 0,6 s, devagar no começo e no fim (medido: −28 a −32 por quadro no meio). */
export const LUZ_APAGA = { dura: 0.6 };

/** Quanto a luz de um bloco já apagou em `t`, de 0 a 1 (`luzApagaEm` conta do `em` do bloco). */
export const apagadoEm = (b: { em: number; luzApagaEm?: number }, t: number) => {
  // um segundo torto (não é número, antes do bloco) é dito pela linha, e o bloco fica aceso
  if (typeof b.luzApagaEm !== "number" || !Number.isFinite(b.luzApagaEm) || b.luzApagaEm < 0) return 0;
  const p = Math.min(1, Math.max(0, (t - (b.em + b.luzApagaEm)) / LUZ_APAGA.dura));
  return r4(p * p * (3 - 2 * p));
};

/** A luz do bloco já apagou mais da metade em `t` (o tom do chão vira escuro: a legenda por cima troca de cor). */
export const apagouEm = (b: { em: number; luzApagaEm?: number }, t: number) => apagadoEm(b, t) >= 0.5;

/** O erro de um `luzApagaEm` (fora do bloco, não é número), ou null. */
export const erroDaLuzApaga = (b: { em: number; ate: number; luzApagaEm?: unknown }): string | null => {
  const v = b.luzApagaEm;
  if (v === undefined) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) return "luzApagaEm é um número (segundos desde o começo do bloco)";
  if (v < 0 || v >= b.ate - b.em) return `luzApagaEm ${v} fica fora do bloco (de 0 a ${Math.max(0, Math.round((b.ate - b.em) * 100) / 100)} s)`;
  return null;
};
