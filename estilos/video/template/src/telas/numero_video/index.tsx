import { useId } from "react";
import { useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { cabeNaLinha, medeLetra } from "../../take/letra";
import { alpha, fonts } from "../../theme";
import { useAparencia } from "../aparencia";
import { Pedaco, useTons } from "../base";
import { Familia, Linhas, Rotulo, useFamilia, useLinhas, type FamiliaProps, type Medidas } from "../familia";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";
import { MidiaDoCartao } from "../videos/midia";

export type NumeroVideoProps = FamiliaProps & {
  /** o número, como é escrito ("3", "92°", "40") */
  numero: string;
  /** a palavra ao lado dele ("passos") (opcional) */
  palavra?: string;
  /** o vídeo (ou a imagem) que passa dentro do número */
  midia?: string;
  /** quando o número é dito; sem ele, com o cartão */
  numeroEm?: number;
};

/** A palavra do número: do lado dele, na linha de base; no YouTube em tela cheia, em cima da frase. */
const Palavra: React.FC<{ texto: string; entra: number; corpo: number; junto?: boolean }> = ({ texto, entra, corpo, junto = false }) => {
  const frame = useCurrentFrame();
  const ficha = useIdentidade();
  const y = ramp(frame, F(entra) + 9, F(entra) + 15, ease.out);
  return (
    <Pedaco id="palavra" em={entra}>
      <div style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: corpo, lineHeight: 1, letterSpacing: "-0.05em", whiteSpace: "nowrap", marginBottom: junto ? -corpo * 0.16 : 0, transformOrigin: "0% 100%", opacity: Math.min(1, y * 2), transform: `scale(${(1.3 - 0.3 * y).toFixed(4)})` }}>{texto}</div>
    </Pedaco>
  );
};

/** O número enorme com o vídeo passando dentro dele, e a palavra do lado na linha de base. */
const Numero: React.FC<{ numero: string; palavra?: string; midia?: string; em: number; ate: number; entra: number; m: Medidas; altura: number }> = ({ numero, palavra, midia, em, ate, entra, m, altura }) => {
  const frame = useCurrentFrame();
  const ficha = useIdentidade();
  const k = useTons();
  const claro = useAparencia()?.visual === "claro" || useAparencia()?.visual === "papel";
  const id = `num-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const peso = pesoDoTitulo(ficha, 800);
  const d = medeLetra(numero, fonts.display, peso);
  const largo = (d.esquerda + d.direita) / 100;
  const alto = (d.sobe + d.desce) / 100;
  const corpo = Math.min((m.largura * (palavra ? 0.68 : 1)) / largo, altura / alto);
  const w = corpo * largo;
  const h = corpo * alto;
  const vao = 34 * m.u * (m.cheia ? 1 : 0.6);
  const corpoDaPalavra = palavra ? cabeNaLinha(palavra, Math.round(200 * m.u * (m.cheia ? 1 : 0.5)), m.largura - w - vao, fonts.display) : 0;
  const x = ramp(frame, F(entra), F(entra) + 6, ease.out);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: vao, flex: "none", marginBottom: (m.cheia ? 22 : 12) * m.u }}>
      <Pedaco id="@numero" em={entra} style={{ flex: "none" }}>
        <div style={{ position: "relative", width: w, height: h, transformOrigin: "0% 60%", opacity: Math.min(1, x * 2), transform: `scale(${(1.42 - 0.42 * x).toFixed(4)})`, filter: x > 0 && x < 1 ? `blur(${((1 - x) * 30 * m.u).toFixed(1)}px)` : undefined }}>
          <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
            <defs>
              <clipPath id={id} clipPathUnits="userSpaceOnUse">
                <text x={(d.esquerda / 100) * corpo} y={(d.sobe / 100) * corpo} style={{ fontFamily: fonts.display, fontWeight: peso, fontSize: corpo, letterSpacing: 0 }}>{numero}</text>
              </clipPath>
            </defs>
          </svg>
          <div style={{ position: "absolute", inset: 0, clipPath: `url(#${id})`, WebkitClipPath: `url(#${id})` }}>
            <MidiaDoCartao midia={midia} de={em} ate={ate} />
            {claro && <div style={{ position: "absolute", inset: 0, background: alpha(k.texto, 0.28) }} />}
          </div>
        </div>
      </Pedaco>
      {palavra && <Palavra texto={palavra} entra={entra} corpo={corpoDaPalavra} junto />}
    </div>
  );
};

/** Um número que fica: ele enche a tela com um vídeo passando dentro, e a frase chega embaixo. */
export const NumeroVideo: React.FC<NumeroVideoProps> = ({ em, ate, lado, rotulo, numero, palavra, midia, numeroEm, linhas }) => {
  const m = useFamilia(true);
  const entra = numeroEm ?? em + 0.14;
  const alto = rotulo ? (m.cheia ? 80 : 60) * m.u : 0;
  const { prontas, alturaDoTexto } = useLinhas(linhas, em, m, (m.altura - alto) * (m.lado ? 0.7 : 0.42), true, entra + (palavra ? 0.6 : 0.4));
  const altura = m.lado ? m.altura * 0.9 : Math.min(650 * m.u * (m.cheia ? 1 : 0.5), m.altura - alto - alturaDoTexto - 74 * m.u);
  const num = <Numero numero={String(numero ?? "")} palavra={m.lado ? undefined : palavra} midia={midia} em={em} ate={ate} entra={entra} m={m} altura={Math.max(60 * m.u, altura)} />;
  return (
    <Familia
      em={em}
      ate={ate}
      lado={lado}
      m={m}
      prontas={prontas}
      texto={
        <>
          <Rotulo texto={rotulo} em={em} m={m} />
          {!m.lado && num}
          {m.lado && palavra && <Palavra texto={palavra} entra={entra} corpo={cabeNaLinha(palavra, Math.round(176 * m.u), m.largura, fonts.display)} />}
          <Linhas prontas={prontas} m={m} />
        </>
      }
      desenho={m.lado ? <div style={{ display: "flex", justifyContent: "center" }}>{num}</div> : undefined}
      antes
    />
  );
};
