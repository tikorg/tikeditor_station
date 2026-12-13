import { AbsoluteFill } from "remotion";
import { useLayout } from "../theme";
import { transformDoLado } from "./ao_lado";
import type { AoLado } from "./tipos";

/** (CONTRATO_PEDIDOS 153) O bloco no lado (ao_lado.ts): uma camada do quadro inteiro que leva o desenho dele
    do lugar dele (`x`, `y`: o meio, em % do quadro) até o lado, menor e inclinado. A camada existe em todo quadro
    do bloco (antes da 1ª troca, parada): a tela dentro dela nunca é montada de novo no meio do vídeo. Sem `aoLado`,
    nenhuma camada: o desenho é o de sempre, o mesmo HTML. */
export const NoLado: React.FC<{ aoLado?: AoLado; em: number; x: number; y: number; t: number; children: React.ReactNode }> = ({ aoLado, em, x, y, t, children }) => {
  const layout = useLayout();
  if (!aoLado) return <>{children}</>;
  const lado = transformDoLado(aoLado, layout.id, layout, em, x, y, t);
  return (
    <AbsoluteFill data-ao-lado="1" style={lado ?? undefined}>
      {children}
    </AbsoluteFill>
  );
};
