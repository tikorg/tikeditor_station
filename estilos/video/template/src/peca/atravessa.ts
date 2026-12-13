import { createContext, useContext } from "react";

/* UMA TELA QUE ATRAVESSA A PESSOA (2026-12-10, a chuva). Ela é desenhada duas vezes no mesmo quadro: entre os
   cartões (Cartoes.tsx), a metade de LONGE, e de novo por cima da pessoa recortada (`NaFrenteDaPessoa`, logo depois
   de `PessoasNaFrente` em Peca.tsx), a metade de PERTO. Com a pessoa recortada na frente (`projeto pessoa por
   --frente`), uma parte cai atrás dela e a outra na frente; sem o recorte, as duas metades ficam juntas sobre a
   gravação e o quadro é o mesmo de uma camada só. Fora dessas duas camadas (a prévia, o editor), "todas". */
export type LadoDaPessoa = "todas" | "atras" | "frente";

export const LadoDaPessoaCtx = createContext<LadoDaPessoa>("todas");

export const useLadoDaPessoa = () => useContext(LadoDaPessoaCtx);
