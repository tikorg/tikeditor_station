import { createContext, useContext } from "react";
import { useAparencia } from "./aparencia";
import { estiloDaConta, lerEstilo, type EstiloDaConta } from "../theme";

/* O estilo do produto da conta vale SEMPRE por padrão (theme.ts, `estiloDaConta`). O pedido do cliente vence
   (o dono, 2026-11-24: "se o cliente pedir pra mudar algo ou seguir outro estilo, o agente tem que fazer"): o
   campo `identidade` de um cartão diz o que muda NAQUELE cartão, sem tocar a ficha da conta.

   - `"livre"`: este cartão não segue a ficha (a casca ou o tom pedidos valem, como numa conta sem ficha);
   - `{ cartao: { fundo: "#000" } … }`: um pedaço de ficha, conferido como ela, por cima da da conta.

   Quem desenha lê por `useIdentidade()`, nunca direto de `estiloDaConta()`. */
export type Identidade = "livre" | Record<string, unknown> | undefined;
export const IdentidadeCtx = createContext<Identidade>(undefined);

const junta = (a: EstiloDaConta | null, b: EstiloDaConta | null): EstiloDaConta | null => {
  if (!a || !b) return b ?? a;
  return { ...a, ...b, chao: { ...a.chao, ...b.chao }, cartao: { ...a.cartao, ...b.cartao }, botao: { ...a.botao, ...b.botao }, titulo: { ...a.titulo, ...b.titulo }, texto: { ...a.texto, ...b.texto } };
};
/** A ficha que vale para o cartão em que este componente está, ou null (o cartão da casa). */
export const useIdentidade = (): EstiloDaConta | null => {
  const dita = useContext(IdentidadeCtx);
  // (2026-12-20, CONTRATO_PEDIDOS 192) a aparência que a pessoa escolheu vence a ficha da conta e o que o cartão dizia
  const escolhida = useAparencia()?.pele?.ficha;
  if (escolhida) return escolhida;
  if (dita === "livre") return null;
  return dita && typeof dita === "object" ? junta(estiloDaConta(), lerEstilo(dita)) : estiloDaConta();
};
/** Um canto: o da ficha (uma pílula = 999), limitado a `teto`; sem ele na ficha, `padrao`. */
export const cantoDa = (ficha: EstiloDaConta | null, padrao: number, teto = padrao * 1.8) => {
  const v = ficha?.cartao?.canto;
  return v === undefined ? padrao : v === "pilula" ? 999 : Math.min(v, teto);
};
