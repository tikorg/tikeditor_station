import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { FPS, logoDaMarca, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { TelaCheia } from "../pecas_do_cartao";
import { Letras, Plano, segue, type Linha, type Passo } from "../transforma";
import { TELA } from "./objetos";
import { cantosDaTela, distancia, LenteECelular, paraOsCantos, type Estado } from "./palco";

/* A ABERTURA DE COMERCIAL, num plano só: a frase enche o quadro → a câmera recua e a frase estava na tela de um celular
   → o celular vira de costas → a câmera entra na lente dele → a lente se abre em peças e se fecha com a logo dentro →
   a luz sai do vidro, cobre tudo e é o chão claro da próxima cena. */

export type Abertura3dProps = TelaBase & {
  /** as falas, na ordem: [a que abre, na tela; a que fica com o celular de costas; o nome debaixo da logo; a que fica no chão claro] */
  falas?: { fina?: string; forte?: string }[];
  /** a logo que se forma na lente (um arquivo do pedido); sem ela, a da conta */
  logo?: string;
  logoBranca?: boolean;
  corpo?: string;
  noite?: string;
  papel?: string;
};

/** Os segundos da abertura: mude aqui e o som do `tela.json` junto. */
const RECUA = 0.8;
const VIRA = 1.65;
const ENTRA = 2.95;
/** A câmera está dentro do vidro: o celular sai e fica só a lente, sem ninguém ver a troca. */
const TROCA = 3.4;
const ACENDE = 5.75;
export const FIM_DA_ABERTURA = 6.25;
/** A força da luz redonda do chão escuro. */
const LUZ = 1.15;

/** Deitado, o objeto fica à esquerda e a fala à direita (em pé, a fala fica em cima do celular e embaixo da lente). */
const LADO = 0.4;

const roteiroDe = (deitado: boolean) => (t: number): Estado => {
  const lenteDe = (parte: number) => Math.log(distancia(2, parte)); // `parte`: o aro em partes da altura
  const celularDe = (parte: number) => Math.log(distancia(16, parte));
  const s = (v0: number, passos: Passo[]) => segue(t, v0, passos);
  const vida = (a: number, v: number, f = 0) => a * Math.sin(t * v + f) * Math.min(1, Math.max(0, (t - RECUA) * 2));
  const x = (deitado
    ? s(0, [[VIRA, 0.9, -LADO, "meio"], [ENTRA, 0.42, 0, "meio"], [TROCA + 0.05, 0.85, -LADO, "meio"]])
    : 0) + vida(0.002, 1.3);
  const y = (deitado ? 0 : s(0, [[VIRA, 0.8, 0.085, "meio"], [ENTRA, 0.42, 0, "meio"], [TROCA + 0.05, 0.85, -0.17, "meio"]])) + vida(0.0025, 1.7, 1);
  return {
    dist: Math.exp(s(celularDe(deitado ? 5.2 : 2.5), [
      [RECUA, 0.75, celularDe(deitado ? 0.74 : 0.6), "meio"],
      [VIRA + 0.3, 1, celularDe(deitado ? 0.82 : 0.64), "meio"],
      [ENTRA, 0.46, lenteDe(1.7), "entrada"],
      [TROCA + 0.02, 1.1, lenteDe(deitado ? 0.5 : 0.36), "freia"],
      [4.55, 0.7, lenteDe(deitado ? 0.62 : 0.475), "meio"],
      [ACENDE, 0.5, lenteDe(deitado ? 0.9 : 0.72), "entrada"],
    ])),
    x,
    y,
    eixo: s(1, [[ENTRA - 0.25, 0.6, 0, "meio"]]),
    rx: s(0, [[RECUA, 0.7, 5, "meio"], [VIRA, 0.9, -7, "meio"], [ENTRA, 0.42, 0, "meio"], [TROCA + 0.02, 0.62, -56, "meio"], [4.15, 0.75, -4, "meio"]]) + vida(1.2, 1.9),
    ry: s(180, [[RECUA, 0.7, 171, "meio"], [VIRA, 1, 378, "meio"], [ENTRA, 0.42, 360, "meio"], [4.15, 0.8, 355, "meio"]]) + vida(1.4, 1.4, 2),
    rz: s(0, [[RECUA, 0.7, -5, "meio"], [VIRA, 0.95, 8, "meio"], [ENTRA, 0.42, 0, "meio"], [TROCA + 0.02, 0.62, -26, "meio"], [4.15, 0.75, 0, "meio"]]),
    abre: s(0, [[TROCA + 0.06, 0.58, 0.85, "saida"], [4.12, 0.52, 0, "meio"]]),
    corpo: t >= TROCA,
    celular: t < TROCA,
    logo: s(0, [[4.5, 0.8, 1, "meio"]]),
    logoTam: 1,
    brilho: s(-1.6, [[5.05, 0.7, 1.6, "meio"]]),
    janela: s(1, [[4.5, 0.25, 0, "meio"]]),
    risco: s(0, [[VIRA + 0.35, 0.3, 0.5, "meio"], [ENTRA - 0.2, 0.35, 0, "meio"], [4.2, 0.3, 0.8, "meio"], [5, 0.45, 0, "meio"]]),
    // (o risco de luz anda em volta do objeto)
    riscoX: (deitado ? x : 0) + s(-0.14, [[VIRA + 0.3, 1, 0.12, "meio"], [3.8, 0.1, -0.2, "corte"], [4.15, 0.95, 0.03, "meio"]]),
    riscoY: s(-0.16, [[VIRA + 0.3, 1, -0.03, "meio"], [3.8, 0.1, deitado ? -0.075 : -0.25, "corte"], [4.15, 0.95, deitado ? -0.02 : -0.19, "meio"]]),
  };
};

const linhas = (f?: { fina?: string; forte?: string }): Linha[] => [{ texto: f?.fina ?? "" }, { texto: f?.forte ?? "", forte: true }];

export const Abertura3d: React.FC<Abertura3dProps> = ({ em, ate, falas = [], logo, logoBranca, corpo = "#8d8f94", noite = "#0c0c0e", papel = "#f5f5f6" }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS - em;
  const deitado = width > height;
  const roteiro = React.useMemo(() => roteiroDe(deitado), [deitado]);
  const k = Math.min(width, height) / 1080;
  const [naTela, costas, nome, chao] = falas.map(linhas);
  const claro = t >= FIM_DA_ABERTURA;
  // onde a fala fica: em pé, em cima do celular e embaixo da lente; deitado, à direita, no meio da altura
  const onde = (parte: number) => (deitado ? { x: 430, y: 0, largura: 860 } : { y: (parte * height) / k });

  // a frase da tela: enche o quadro no começo; quando a câmera recua, prende no celular e vai com ele
  const estado = roteiro(t);
  const { cantos, deFrente } = cantosDaTela(estado, width, height);
  const solta = segue(t, 1, [[RECUA, 0.6, 0, "meio"]]);
  const L = 1080;
  const A = (L * TELA.a) / TELA.l;
  const cheiaL = Math.min(width, height) * (0.98 + 0.05 * t); // (nada fica parado: ela cresce bem devagar)
  const cheiaA = (cheiaL * A) / L;
  const alvo = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, yy]) => ({ x: width / 2 + (x! * cheiaL) / 2, y: height / 2 + (yy! * cheiaA) / 2 }));
  const presa = cantos.map((c, i) => ({ x: c.x + (alvo[i]!.x - c.x) * solta, y: c.y + (alvo[i]!.y - c.y) * solta }));

  // a luz que sai do vidro: nasce no meio da lente e cobre o quadro inteiro
  const luz = segue(t, 0, [[ACENDE, FIM_DA_ABERTURA - ACENDE, 1, "entrada"]]);
  const meio = { x: width / 2 + estado.x * height, y: height / 2 + estado.y * height };
  const raio = luz * 1.08 * Math.hypot(Math.max(meio.x, width - meio.x), Math.max(meio.y, height - meio.y));
  return (
    <TelaCheia em={em} ate={ate}>
      <Plano largura={width} altura={height} t={t} cor={claro ? papel : noite} luz={claro ? 0 : LUZ}
        atras={<LenteECelular t={t} largura={width} altura={height} roteiro={roteiro} logo={logo ? arquivo(logo) : logoDaMarca()} logoBranca={logoBranca} corpo={corpo} papel={papel} noite={noite} luz={LUZ} some={claro} />}>
        {!claro && costas && <Letras t={t} em={VIRA + 0.55} sai={ENTRA + 0.02} linhas={costas} {...onde(-0.35)} corpo={140} />}
        {!claro && nome && <Letras t={t} em={4.85} sai={ACENDE + 0.12} linhas={nome} {...onde(0.21)} corpo={200} entra="foco" desce />}
      </Plano>
      {!claro && raio > 0 && <div style={{ position: "absolute", left: meio.x - raio, top: meio.y - raio, width: raio * 2, height: raio * 2, borderRadius: "50%", background: papel, boxShadow: `0 0 ${raio * 0.35}px ${papel}` }} />}
      {naTela && deFrente && t < VIRA + 0.7 && (
        <AbsoluteFill>
          <div style={{ position: "absolute", left: 0, top: 0, width: L, height: A, transformOrigin: "0 0", transform: paraOsCantos(L, A, presa) }}>
            <div style={{ position: "absolute", left: L / 2, top: A / 2 }}><Letras t={t} em={-1} sai={VIRA + 2} linhas={naTela} corpo={240} largura={L * 0.8} cor="#0d0d0f" /></div>
          </div>
        </AbsoluteFill>
      )}
      {chao && t > ACENDE && <AbsoluteFill><div style={{ position: "absolute", left: "50%", top: "50%", transform: `scale(${k})` }}><Letras t={t} em={FIM_DA_ABERTURA - 0.08} sai={ate - em - 0.28} linhas={chao} corpo={210} largura={900} cor="#0d0d0f" /></div></AbsoluteFill>}
    </TelaCheia>
  );
};
