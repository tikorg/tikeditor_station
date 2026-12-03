import { createContext, useContext } from "react";

/* O palco (2026-11-22, o filme de lançamento): quem é dono do fundo, da perspectiva, da câmera e do desfoque
   quando um cartão está dentro de uma janela ou sob a câmera. Um cartão lê daqui para não repetir o que o
   palco já faz: com `ativo`, o pai já tem `perspective` e `transform-style: preserve-3d` (um giro do cartão
   herda a perspectiva dele, sem `perspective()` próprio) e todo desfoque é do palco.

   `tema`: o tema da peça, um só para os cartões e para o fundo vivo (o cliente escolhe uma vez).
   Sem provider: `ativo` falso, e o cartão desenha como sempre. */
export type TemaDoPalco = "claro" | "cor" | "escuro" | "vidro";
export type Palco = { ativo: boolean; tema?: TemaDoPalco };

export const PalcoCtx = createContext<Palco>({ ativo: false });
export const usePalco = () => useContext(PalcoCtx);
