import { createElement } from "react";
import TABELA from "./icones.json";

/* Os ícones da biblioteca: UMA tabela de dados (icones.json: os 25 do Ilustrado, os traços do Selfie, os
   Lucide do Carrossel e da Imagem, e os dois traços à mão da Thumbnail), numa grade de 24 × 24, só traço
   (uma forma com `cheio` é pintada com a cor do ícone). É a mesma tabela que o elemento `icone` de um slide
   desenha (peca/slide_desenho.ts recebe-a como argumento) e que o contrato lista (`ICONES` em
   contracts/projeto.ts; um teste da estação mantém os dois iguais). Um ícone novo: uma linha no JSON e o
   id no contrato. Nunca o logo de outra empresa. */

type Forma = { t: string; cheio?: boolean } & Record<string, string | number | boolean | undefined>;

export const ICONES = TABELA as unknown as Record<string, Forma[]>;
export type IconeDaBiblioteca = keyof typeof TABELA;
/** Os ids, na ordem da tabela. */
export const ICONES_IDS = Object.keys(TABELA) as IconeDaBiblioteca[];

/** Um ícone da biblioteca: `tamanho` em px, a cor e a grossura do traço (nas 24 unidades dele). */
export const Icone: React.FC<{ nome: string; tamanho: number; cor?: string; traco?: number; style?: React.CSSProperties }> = ({ nome, tamanho, cor = "currentColor", traco = 2, style }) => {
  const formas = Object.hasOwn(ICONES, nome) ? ICONES[nome]! : null;
  if (!formas) return null;
  return (
    <svg data-icone={nome} width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={traco} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", ...style }}>
      {formas.map(({ t, cheio, ...geo }, i) => createElement(t, { key: i, ...geo, ...(cheio ? { fill: cor } : {}) }))}
    </svg>
  );
};
