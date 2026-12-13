/**
 * (2026-12-02, CONTRATO_PEDIDOS 137, slice 3) What the tools take of the
 * station ↔ API contract, here and not imported: the order image is public
 * (`container/Dockerfile`) and carries no `src/contracts/worker.ts` (its
 * motors, model names and prices). A byte copy of `worker.ts`'s, held equal
 * to it by `tests/imagem_publica.test.ts`: a change there fails that test.
 */

/** (2026-12-11, CONTRATO_PEDIDOS 175) A still of the light question, characters. */
export const WORKER_LUZ_IMAGE_CHARS = 48 * 1024

/** CONTRATO_PEDIDOS 75: the longest role name ("quem pergunta"). */
export const ROLE_MAX_CHARACTERS = 40

/** A role's key: what makes "Quem pergunta" and "quem  pergunta" the same role. */
export function papelKey(papel: string) {
  return papel
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:a|o|as|os|um|uma) /, '')
}
