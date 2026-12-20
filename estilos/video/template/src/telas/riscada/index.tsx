import { Familia, Linhas, Rotulo, useFamilia, useLinhas, type FamiliaProps, type LinhaRiscavel } from "../familia";

export type RiscadaProps = Omit<FamiliaProps, "linhas"> & {
  linhas?: LinhaRiscavel[];
  /** quando o risco passa pela palavra errada; sem ele, 0,5 s depois de ela chegar */
  riscaEm?: number;
};

/** "O problema não é o preço, é o silêncio.": a palavra errada chega, o risco passa por cima dela e a certa é escrita embaixo. */
export const Riscada: React.FC<RiscadaProps> = ({ em, ate, lado, rotulo, linhas, riscaEm }) => {
  const m = useFamilia(false);
  const { prontas } = useLinhas(linhas, em, m, m.altura - (rotulo ? 80 * m.u : 0), false);
  return (
    <Familia
      em={em}
      ate={ate}
      lado={lado}
      m={m}
      prontas={prontas}
      fantasma
      texto={
        <>
          <Rotulo texto={rotulo} em={em} m={m} />
          <Linhas prontas={prontas} m={m} riscaEm={riscaEm} />
        </>
      }
    />
  );
};
