import type { Midia, Seg, Trecho } from "./tipos";

/* (2026-12-11, CONTRATO_PEDIDOS 175; o dono: "A IA só pode melhorar a luz, não pode mudar a boca ou mudar o rosto,
   cenário, etc, apenas a luz") A luz melhorada de um trecho. A estação ilumina pedaços da gravação (`projeto luz`,
   ou o render antes de desenhar: container/render/luz_feita.mjs) e cada pedaço é um arquivo com a imagem dela quadro a
   quadro, só com a luz mudada. Aqui só a conta de quais arquivos cobrem o trecho; quem desenha é Gravacao.tsx. */

/** Quão perto um pedaço tem de cobrir o trecho (s do arquivo; o `LUZ.margem` do contrato). */
export const LUZ_MARGEM = 0.02;

/** Uma parte do trecho, no relógio do ARQUIVO da gravação: a imagem do pedaço iluminado (`url`, cujo relógio começa
    em `inicio`), ou a da gravação (sem `url`: um buraco que nenhum pedaço cobre). */
export type ParteDaLuz = { de: Seg; ate: Seg; url?: string; inicio: Seg };

/** As partes do trecho com a luz dele, em ordem, cobrindo de `de` a `ate`; ou null: o trecho sem luz, ou nenhum pedaço
    dela chega nele (a gravação como veio). A marca que a estação procura para saber que o pacote desenha a luz
    (`bibliotecaComLuz`) é este nome no Gravacao.tsx. */
export const luzFeitaDo = (t: Pick<Trecho, "luz" | "de" | "ate">, midia: Pick<Midia, "luz"> | undefined): ParteDaLuz[] | null => {
  if (!t.luz || !midia?.luz?.feitas?.length) return null;
  const feitas = midia.luz.feitas
    .filter(f => f.tipo === t.luz && typeof f.url === "string" && f.url && f.ate > f.de && f.ate > t.de && f.de < t.ate)
    .sort((a, b) => a.de - b.de);
  if (!feitas.length) return null;
  const partes: ParteDaLuz[] = [];
  let desde = t.de;
  for (const f of feitas) {
    if (f.ate <= desde + LUZ_MARGEM) continue;
    if (f.de > t.ate - LUZ_MARGEM) break;
    if (f.de > desde + LUZ_MARGEM) {
      partes.push({ de: desde, ate: f.de, inicio: 0 });
      desde = f.de;
    }
    const ate = Math.min(f.ate, t.ate);
    partes.push({ de: desde, ate, url: f.url, inicio: f.de });
    desde = ate;
    if (desde >= t.ate - LUZ_MARGEM) break;
  }
  if (desde < t.ate - LUZ_MARGEM) partes.push({ de: desde, ate: t.ate, inicio: 0 });
  return partes.some(p => p.url) ? partes : null;
};

/** (2026-12-12) Os quadros de cada parte, contados do 1º quadro do trecho, [from, ate): como a página toca cada uma
    (Gravacao.tsx, `VideoDoTrecho`: uma <Sequence> por parte; a última vai até o fim do trecho). `fps`: o do template
    (theme.ts; daqui não se importa: a estação lê este arquivo no node, sem o Remotion). */
export const quadrosDasPartes = (t: Pick<Trecho, "de"> & { n: number; velocidade: number }, partes: ParteDaLuz[], fps: number) =>
  partes.map((parte, i) => ({
    parte,
    from: Math.round(((parte.de - t.de) / t.velocidade) * fps),
    ate: i === partes.length - 1 ? t.n : Math.round(((parte.ate - t.de) / t.velocidade) * fps),
  }));

/** (2026-12-12; o dono: "temos que ensinar já agora") A imagem do quadro `k` do trecho (contado do 1º): o arquivo da
    parte (`url`; sem ela, a gravação num buraco) e o segundo DELE que a página mostra, a conta do Remotion
    ((trimBefore + quadro × velocidade) / FPS, `getMediaTime`) com o trimBefore da parte. O caminho rápido do render lê
    daqui (camadas.ts, `recorteDoQuadro`), para pegar o mesmo quadro do mesmo arquivo que a página. */
export const imagemDaLuzNoQuadro = (t: Pick<Trecho, "de"> & { n: number; velocidade: number }, partes: ParteDaLuz[], k: number, fps: number): { url?: string; segundo: Seg } | null => {
  const q = quadrosDasPartes(t, partes, fps).find(p => p.ate > p.from && k >= p.from && k < p.ate);
  if (!q) return null;
  const segundo = (Math.max(0, Math.round((q.parte.de - q.parte.inicio) * fps)) + (k - q.from) * t.velocidade) / fps;
  return { ...(q.parte.url ? { url: q.parte.url } : {}), segundo };
};
