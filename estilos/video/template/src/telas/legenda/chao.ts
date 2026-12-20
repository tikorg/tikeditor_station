/* O tom do chão: uma tela cheia que tem chão próprio declara no tela.json se ele é claro ou escuro
   (`"tomDoChao": "claro"`, ou `"tomDoChao": { "campo": "tom", "padrao": "escuro" }` quando é um campo do cartão que
   diz: a `cena`; com `"escuroSe": { "campo", "valores" }` outro campo do cartão escurece o chão em qualquer tom). Quem fica POR CIMA de uma tela cheia (a legenda, o selo da conta) lê daqui para trocar a
   tinta: letra escura no papel claro, letra clara na noite. Sem tela cheia no instante, ou com uma que não
   declara o chão: null (por baixo está a gravação, e cada um se desenha como sobre vídeo). */

export type TomDoChao = "claro" | "escuro";

type Fatos = { cheia?: boolean; cheiaSe?: unknown; sobreAImagem?: boolean; tomDoChao?: unknown };
type CartaoDoChao = { tela: string; em: number; ate: number; campos?: Record<string, unknown>; vale?: { visual?: string; jaCheia?: boolean } };

const tom = (v: unknown): TomDoChao | null => (v === "claro" || v === "escuro" ? v : null);

/** A mesma regra de `linha.ts` (`cheiaSe`), sem importar a linha: este arquivo não importa nada. */
const naForma = (regra: unknown, campos?: Record<string, unknown>) => {
  const r = regra as { campo?: unknown; valores?: unknown; ausente?: unknown } | null | undefined;
  if (!r || typeof r.campo !== "string" || !Array.isArray(r.valores)) return false;
  const v = campos?.[r.campo];
  return v === undefined || v === null || v === "" ? r.ausente === true : r.valores.includes(v);
};

/** O tom que uma tela declara para um cartão dela, ou null. */
export const tomDoChaoDe = (fatos: Fatos | undefined, campos?: Record<string, unknown>, daMarca?: TomDoChao | null): TomDoChao | null => {
  const chao = fatos?.tomDoChao;
  if (typeof chao === "string") return tom(chao);
  const r = chao as { campo?: unknown; padrao?: unknown; escuroSe?: unknown; daMarca?: unknown } | null | undefined;
  if (!r || typeof r.campo !== "string") return null;
  // (ponto 3, 2026-11-25) uma tela que pinta o chão da MARCA quando a conta tem ficha (`"daMarca": true`: o
  // fechamento): o tom é o desse chão, que quem chama lê da ficha; o cartão solto da ficha ("identidade":"livre") não
  if (r.daMarca === true && daMarca && campos?.identidade !== "livre") return daMarca;
  // outro campo do cartão escurece o chão nos dois tons (a parede de tijolo do jeito "neon" de uma `cena`)
  if (naForma(r.escuroSe, campos)) return "escuro";
  return tom(campos?.[r.campo]) ?? tom(r.padrao);
};

/** O tom do chão em `t`: o da tela cheia que está no quadro (a que começou por último), ou null. */
export const tomDoChaoEm = (cartoes: readonly CartaoDoChao[], telas: Record<string, Fatos | undefined>, t: number, daMarca?: TomDoChao | null): TomDoChao | null => {
  let achado: { em: number; tom: TomDoChao | null } | null = null;
  for (const c of cartoes) {
    const fatos = telas[c.tela];
    // (CONTRATO_PEDIDOS 192) um cartão solto que a pessoa pôs em "tela cheia": o chão é a noite da marca
    const escolhida = c.vale?.visual === "tela" && !c.vale.jaCheia;
    const cheia = (fatos?.cheia === true || escolhida || naForma(fatos?.cheiaSe, c.campos)) && fatos?.sobreAImagem !== true;
    if (!cheia || t < c.em || t >= c.ate) continue;
    if (!achado || c.em >= achado.em) achado = { em: c.em, tom: escolhida ? "escuro" : tomDoChaoDe(fatos, c.campos, daMarca) };
  }
  return achado?.tom ?? null;
};
