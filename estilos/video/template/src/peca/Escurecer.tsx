import { corDaPeca } from "../telas/base";
import { ESCURO, escuroCss } from "./escuro";
import type { Escuro } from "./tipos";

/** O escuro sobre a caixa em que está (a do trecho, a da imagem por cima): peca/escuro.ts. Uma cor que não é
    cor fica preta (descartada, nunca recusada, como a cor de uma peça).
    Cada lado é uma faixa só da altura do degradê (nada é pintado fora dela): no caminho rápido do render o
    escuro vai na camada dos cartões, e a faixa a desenhar em cada quadro fica do tamanho dele (camadas.ts). */
export const Escurecido: React.FC<{ escuro: Escuro }> = ({ escuro }) => {
  const altura = Math.min(100, Math.max(5, escuro.altura ?? ESCURO.altura));
  const cor = corDaPeca(escuro.cor);
  const faixa = (lado: "baixo" | "cima") => (
    <div key={lado} data-escuro={lado} style={{ position: "absolute", left: 0, right: 0, [lado === "baixo" ? "bottom" : "top"]: 0, height: `${altura}%`, pointerEvents: "none", backgroundImage: escuroCss({ ...escuro, lado, altura: 100 }, cor) }} />
  );
  return <>{escuro.lado !== "cima" && faixa("baixo")}{escuro.lado !== "baixo" && faixa("cima")}</>;
};
