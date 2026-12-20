import { Familia, Linhas, Rotulo, useFamilia, useLinhas, type FamiliaProps } from "../familia";

export type DuasLetrasProps = FamiliaProps;

/** Uma frase em duas letras: a da marca, pesada, e a itálica na palavra que fica. Cada linha chega quando é dita. */
export const DuasLetras: React.FC<DuasLetrasProps> = ({ em, ate, lado, rotulo, linhas }) => {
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
          <Linhas prontas={prontas} m={m} />
        </>
      }
    />
  );
};
