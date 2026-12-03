/* As contas do personagem que não dependem de React: onde cada pose fica no palco e qual pose vale em cada
   quadro. Ficam à parte para o render final do EffectCraft (container/render/personagem_ec.ts) fazer
   EXATAMENTE as mesmas contas que a tela: a troca da prévia pela versão final não pode mexer o corpo. */


/** Uma pose: a imagem (uma mídia do projeto, de fundo transparente) e como ela se assenta sobre a base. */
export type Pose = {
  midia: string;
  /** a caixa do desenho dentro da imagem, em px dela [x0, y0, x1, y1]; ausente: a imagem inteira (uma imagem já recortada no desenho). Vale na base e numa pose inteira nova; numa pose do tamanho da base sem `olhos` não muda nada (ela fica sobre a base) */
  caixa?: [number, number, number, number];
  /** numa pose inteira nova: o tamanho da cabeça, em px DESTA imagem (a distância entre os olhos, ou o número que `cabeca` mede); com o `olhos` da base, a cabeça sai do mesmo tamanho */
  olhos?: number;
  /** um ajuste fino do tamanho (1 = como medido) */
  escala?: number;
  /** um empurrão de uma pose inteira nova, em unidades do palco */
  dx?: number;
  dy?: number;
  /** graus que o corpo inclina enquanto esta pose aparece */
  inclina?: number;
};

export const LADO = 512;

export type Tamanho = { w: number; h: number };
export type Lugar = { left: number; top: number; w: number; h: number };

/** Onde cada pose fica no palco, em repouso (as contas do motor antigo; a caixa é dado, o tamanho é o do arquivo). */
export function lugares(poses: Record<string, Pose>, tamanhos: Record<string, Tamanho>, pes: { x: number; pe: number; altura: number }): Record<string, Lugar> {
  const base = tamanhos.base;
  if (!base || !poses.base) return {};
  const caixaDe = (nome: string): [number, number, number, number] => poses[nome]!.caixa ?? [0, 0, tamanhos[nome]!.w, tamanhos[nome]!.h];
  const [bx0, by0, bx1, by1] = caixaDe("base");
  const sBase = pes.altura / Math.max(1, by1 - by0);
  const olhosBase = poses.base.olhos;
  const out: Record<string, Lugar> = {};
  for (const [nome, pose] of Object.entries(poses)) {
    const m = tamanhos[nome];
    if (!m) continue;
    if (nome === "base" || (m.w === base.w && m.h === base.h && !pose.olhos)) {
      // pixel por pixel sobre a base: os pés e a escala da própria base
      const s = sBase * (pose.escala ?? 1);
      out[nome] = { w: m.w * s, h: m.h * s, left: pes.x - ((bx0 + bx1) / 2) * s, top: pes.pe - by1 * s };
      continue;
    }
    const s = sBase * (olhosBase && pose.olhos ? olhosBase / pose.olhos : 1) * (pose.escala ?? 1);
    const [x0, , x1, y1] = caixaDe(nome);
    out[nome] = { w: m.w * s, h: m.h * s, left: pes.x - ((x0 + x1) / 2) * s + (pose.dx ?? 0), top: pes.pe - y1 * s + (pose.dy ?? 0) };
  }
  return out;
}

/** A pose no quadro f da volta: a última troca em f ou antes; antes da primeira, a última do laço. */
export function poseNo(trocas: { de: number; pose: string }[], f: number) {
  if (!trocas.length) return "base";
  let atual = trocas[trocas.length - 1]!.pose;
  for (const t of trocas) if (t.de <= f) atual = t.pose;
  return atual;
}

