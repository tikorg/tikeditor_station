import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { FPS, logoDaMarca, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { TelaCheia } from "../pecas_do_cartao";
import { Letras, Plano, segue, type Linha } from "../transforma";
import { TELA } from "./objetos";
import { cantosDaTela, LenteECelular, paraOsCantos } from "./palco";
import { erros, luzEm, MERGULHO, roteiroDe, SOME, type CenaDaAbertura } from "./roteiro";

/* A ABERTURA EM 3D: a coisa do negócio (`coisa.ts`), um celular, a lente dele, a logo que se forma no vidro e a luz que sai dela, num plano só, sem corte. As
   cenas são a lista `cenas`, na ordem de quem escreve; `roteiro.ts` tira dela a câmera e a emenda entre duas quaisquer. */

export type Abertura3dProps = TelaBase & {
  cenas?: CenaDaAbertura[];
  /** a logo que se forma na lente (um arquivo do pedido); sem ela, a da conta; sem nenhuma, a fala se forma no vidro */
  logo?: string;
  logoBranca?: boolean;
  corpo?: string;
  noite?: string;
  papel?: string;
};

/** A força da luz redonda do chão escuro. */
const LUZ = 1.15;

const linhas = (f?: { fina?: string; forte?: string }): Linha[] => [{ texto: f?.fina ?? "" }, { texto: f?.forte ?? "", forte: true }];

export const Abertura3d: React.FC<Abertura3dProps> = ({ em, ate, cenas: pedidas, logo, logoBranca, corpo = "#8d8f94", noite = "#0c0c0e", papel = "#f5f5f6" }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS - em;
  const deitado = width > height;
  const figura = logo ? arquivo(logo) : logoDaMarca();
  const id = JSON.stringify(pedidas ?? []);
  const { cenas, roteiro } = React.useMemo(() => {
    // os segundos do vídeo viram segundos do cartão
    const cenas = (JSON.parse(id) as CenaDaAbertura[]).map(c => ({ ...c, em: c.em - em }));
    const falhas = erros(cenas, ate - em);
    if (falhas.length) throw new Error(`abertura_3d: ${falhas.slice(0, 4).join(" · ")}`);
    return { cenas, roteiro: roteiroDe(cenas, deitado) };
  }, [id, em, ate, deitado]);
  const coisas = JSON.stringify(cenas.map(c => (c.jeito === "objeto" ? c.objeto : null)));
  const k = Math.min(width, height) / 1080;
  const agora = cenas.filter(c => t >= c.em - 1e-4).at(-1) ?? cenas[0]!;
  const claro = agora.jeito === "luz";
  // onde a fala fica: em pé, em cima do celular e embaixo da lente; deitado, à direita, no meio da altura
  const onde = (parte: number) => (deitado ? { x: 430, y: 0, largura: 860 } : { y: (parte * height) / k });

  // a frase da tela: na primeira cena ela enche o quadro e, quando a câmera recua, prende no celular; nas outras já vem presa
  const estado = roteiro(t);
  const { cantos, deFrente } = cantosDaTela(estado, width, height);
  const solta = cenas[0]!.jeito === "tela" ? segue(t, 1, [[0.8, 0.6, 0, "meio"]]) : 0;
  const L = 1080;
  const A = (L * TELA.a) / TELA.l;
  const cheiaL = Math.min(width, height) * (0.98 + 0.05 * t); // (nada fica parado: ela cresce bem devagar)
  const cheiaA = (cheiaL * A) / L;
  const alvo = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, yy]) => ({ x: width / 2 + (x! * cheiaL) / 2, y: height / 2 + (yy! * cheiaA) / 2 }));
  const presa = cantos.map((c, i) => ({ x: c.x + (alvo[i]!.x - c.x) * solta, y: c.y + (alvo[i]!.y - c.y) * solta }));

  // a luz: nasce no meio do objeto e cobre o quadro inteiro; quando a cena dela acaba, volta para onde nasceu
  const luz = luzEm(cenas, t);
  const meio = { x: width / 2 + estado.x * height, y: height / 2 + estado.y * height };
  const raio = luz * 1.08 * Math.hypot(Math.max(meio.x, width - meio.x), Math.max(meio.y, height - meio.y));
  /** A fala de cada cena: quando entra, quando sai e onde. */
  const falas = cenas.map((c, i) => {
    const seguinte = cenas[i + 1];
    const mergulha = c.jeito === "costas" && (seguinte?.jeito === "pecas" || seguinte?.jeito === "logo");
    const antes = cenas[i - 1]?.jeito;
    // (saindo do vidro ou da luz, o celular ainda enche o quadro: a fala espera ele chegar)
    const espera = antes === "luz" ? 0.3 : c.jeito === "costas" && (antes === "logo" || antes === "pecas") ? 0.35 : 0;
    const sai = seguinte ? seguinte.em - (seguinte.jeito === "luz" ? 0.38 : c.jeito === "objeto" || seguinte.jeito === "objeto" ? SOME + 0.12 : mergulha ? MERGULHO - 0.02 : 0.12) : c.jeito === "luz" ? ate - em - 0.28 : undefined;
    return { c, i, sai, linhas: linhas(c), em: c.em + espera + { tela: 0.15, costas: 0.55, pecas: 0.2, logo: 0.73, luz: -0.08, objeto: 0.3 }[c.jeito] };
  }).filter(f => f.c.fina || f.c.forte);
  return (
    <TelaCheia em={em} ate={ate}>
      <Plano largura={width} altura={height} t={t} cor={claro ? papel : noite} luz={claro ? 0 : LUZ}
        atras={<LenteECelular t={t} largura={width} altura={height} roteiro={roteiro} logo={figura} coisas={coisas} logoBranca={logoBranca} corpo={corpo} papel={papel} noite={noite} luz={LUZ} some={claro} />}>
        {!claro && falas.map(f => (f.c.jeito === "costas" ? <Letras key={f.i} t={t} em={f.em} sai={f.sai} linhas={f.linhas} {...onde(-0.35)} corpo={140} />
          : f.c.jeito === "pecas" || f.c.jeito === "objeto" ? <Letras key={f.i} t={t} em={f.em} sai={f.sai} linhas={f.linhas} {...onde(0.37)} corpo={140} desce />
          : f.c.jeito === "logo" ? <Letras key={f.i} t={t} em={f.em} sai={f.sai} linhas={f.linhas} {...(figura ? onde(0.21) : { x: (estado.x * height) / k, y: (estado.y * height) / k, largura: deitado ? 470 : 620 })} corpo={200} entra="foco" desce /> : null))}
      </Plano>
      {estado.celular && deFrente && !claro && falas.filter(f => f.c.jeito === "tela").map(f => (
        <AbsoluteFill key={f.i}>
          <div style={{ position: "absolute", left: 0, top: 0, width: L, height: A, transformOrigin: "0 0", transform: paraOsCantos(L, A, presa) }}>
            <div style={{ position: "absolute", left: L / 2, top: A / 2 }}><Letras t={t} em={f.i ? f.em : -1} sai={(cenas[f.i + 1]?.em ?? 1e8) + 0.7} linhas={f.linhas} corpo={240} largura={L * 0.8} cor="#0d0d0f" /></div>
          </div>
        </AbsoluteFill>
      ))}
      {raio > 0 && !claro && <div style={{ position: "absolute", left: meio.x - raio, top: meio.y - raio, width: raio * 2, height: raio * 2, borderRadius: "50%", background: papel, boxShadow: `0 0 ${raio * 0.35}px ${papel}` }} />}
      {falas.filter(f => f.c.jeito === "luz").map(f => <AbsoluteFill key={f.i}><div style={{ position: "absolute", left: "50%", top: "50%", transform: `scale(${k})` }}><Letras t={t} em={f.i ? f.em : 0.1} sai={f.sai} linhas={f.linhas} corpo={210} largura={900} cor="#0d0d0f" /></div></AbsoluteFill>)}
    </TelaCheia>
  );
};
