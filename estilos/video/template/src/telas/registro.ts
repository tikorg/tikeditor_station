import { KIT, type SfxEvent, type SfxKind } from "../sfx/kit";
import { sonsDaRegra, type SomDaTela } from "./sons_da_tela";

/* O registro de uma tela como DADO: o que o `tela.json` dela declara além do texto do catálogo.

   `sons`: um som por coisa que acontece na tela. A forma de cada linha e a REGRA (quando soa, com que som)
   moram num arquivo só, `sons_da_tela.ts`: é a cópia byte a byte de `src/gateway/sons_da_tela.ts` da
   estação (a ferramenta `projeto` escreve os sons de um cartão com a mesma regra; um teste mantém os dois
   iguais). Aqui ela só vira os eventos do kit.

   `tempos`: os campos da tela que são TEMPOS (segundos do vídeo), como caminhos: "fraseEm", "itens[].em".
   A ferramenta `projeto` usa para aceitar `fala:"…"` neles e para mover junto quando o cartão se move.

   `tipos`: o que cada campo É (texto, número, opção…), para o editor desenhar o campo certo; quem lê é o
   painel (`resources/app/editor/video/telas.ts`), a tela não.

   Tudo é lido aqui (o player e o render) e, pelo lugares.json, pela ferramenta `projeto` na estação:
   a mesma tabela, nenhuma tela escreve som em código. */

export type { SomDaTela };

export type TelaJson = { sons?: SomDaTela[]; tempos?: string[]; vazia?: boolean; [chave: string]: unknown };

/** Os sons de um cartão dessa tela: `t` = os campos dele com os tempos no relógio da peça, e o `em`. */
export const sonsDe =
  (sons: SomDaTela[] = []) =>
  (t: { em: number } & Record<string, unknown>): SfxEvent[] =>
    sonsDaRegra(sons, t.em, t, nome => nome in KIT).map(s => ({ t: s.t, kind: s.som as SfxKind, ...(s.ganho === undefined ? {} : { gain: s.ganho }), ...(s.sobre ? { on: s.sobre } : {}) }));
