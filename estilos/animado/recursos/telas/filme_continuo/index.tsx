import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { c, fonts, FPS, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { ICONES } from "../icones";
import { Formas, Letras, Plano, Risco, Roleta, segue, useMeio, type Linha } from "../transforma";
import { TelaCheia } from "../pecas_do_cartao";
import { erros, lida, monta, type Dados } from "./conta";

/* UM FILME QUE SE TRANSFORMA: uma forma só atravessa todas as cenas, e cada `jeito` diz no que ela vira. As cenas são
   peças soltas, na ordem de quem escreve (`conta.ts`). Um jeito que o pedido precisa e não há é uma função em `POE`. */

export type FilmeContinuoProps = TelaBase & Dados & {
  /** a cor do chão em que a tela anterior acabou (a `abertura_3d` acaba no `papel` dela): a forma nasce desse chão */
  chao?: string;
};

export const FilmeContinuo: React.FC<FilmeContinuoProps> = props => {
  const { width, height } = useLayout();
  const t = useCurrentFrame() / FPS - props.em;
  // duas cores e o branco: a noite da marca (o chão) e a cor dela (a forma)
  const noite = mix(c.accent, "#0b0b0d", 0.97);
  return (
    <TelaCheia em={props.em} ate={props.ate}>
      <Plano largura={width} altura={height} t={t} cor={noite}>
        <Cenas {...props} t={t} noite={noite} />
      </Plano>
    </TelaCheia>
  );
};

const Cenas: React.FC<FilmeContinuoProps & { t: number; noite: string }> = ({ em, ate, t, noite, cenas, chao }) => {
  const { mw, mh, cobre } = useMeio();
  const marca = c.accent;
  const id = JSON.stringify(cenas);
  const filme = useMemo(() => {
    // os segundos do vídeo viram segundos do cartão; um campo esvaziado no editor (null) é um campo que não veio
    const limpo = JSON.parse(id ?? "[]", (_, v) => v ?? undefined) as NonNullable<Dados["cenas"]>;
    const dados = { cenas: limpo.map(x => ({ ...lida(x), em: x.em - em })) };
    const falhas = erros(dados, ate - em, ICONES);
    if (falhas.length) throw new Error(`filme_continuo: ${falhas.slice(0, 4).join(" · ")}`);
    return monta(dados, ate - em, { W: mw * 2, H: mh * 2, cobre }, { marca, noite, vazia: mix(noite, "#ffffff", 0.09), meia: mix(mix(noite, "#ffffff", 0.13), marca, 0.2), sobre: luminance(marca) > 0.45 ? noite : "#ffffff" }, chao);
  }, [id, em, ate, mw, mh, marca, noite, chao]);

  // a vida de quem espera: os pontinhos sobem um depois do outro, e a casa que enche dá um pulo
  const mexe = (forma: string, s: number) => {
    const digita = filme.digita.find(d => s > d.em && s < d.ate && d.ids.includes(forma));
    if (digita) return { y: -24 * Math.max(0, Math.sin((s - digita.em - digita.ids.indexOf(forma) * 0.13) * 8.5)) };
    const pulo = filme.pulos[forma];
    if (pulo === undefined || s < pulo || s > pulo + 0.3) return undefined;
    const cresce = 26 * Math.sin((Math.PI * (s - pulo)) / 0.3);
    return { l: cresce, a: cresce };
  };
  const linhas = (x: { fina?: string; forte?: string }): Linha[] => [{ texto: x.fina ?? "" }, { texto: x.forte ?? "", forte: true }];
  // o que vai dentro de uma forma anda com ela: os textos daquela casa, e o desenho
  const casas = [...new Set([...filme.textos.flatMap(x => x.casa ?? []), ...(filme.desenhos.length ? ["f"] : [])])];
  const dentro = Object.fromEntries(casas.map(casa => [casa, () => (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
      {filme.textos.filter(x => x.casa === casa).map((x, i) => <Letras key={i} t={t} em={x.em} sai={x.sai} linhas={linhas(x)} y={x.y} corpo={x.corpo} largura={x.largura} cor={x.cor} />)}
      {casa === "f" && filme.desenhos.map((d, i) => <Desenho key={i} t={t} {...d} cor={luminance(marca) > 0.45 ? noite : "#ffffff"} />)}
    </div>
  )]));

  return (
    <>
      <Formas em={em} cenas={filme.cenas} mexe={mexe} dentro={dentro} />
      {filme.roletas.map((r, i) => <Roleta key={i} inicio={em} em={r.em} dura={r.dura} sai={r.sai} itens={r.itens} escolhida={r.itens.length - 1} y={r.y} passo={r.passo} corpo={r.corpo} />)}
      {filme.textos.filter(x => x.esquerda).map((x, i) => <Rotulo key={i} t={t} em={x.em} sai={x.sai} texto={x.forte ?? ""} x={x.x} y={x.y} corpo={Math.min(x.corpo, x.largura / Math.max(1, (x.forte ?? "").length * 0.56))} cor={x.cor} />)}
      {filme.textos.filter(x => !x.casa && !x.esquerda).map((x, i) => <Letras key={i} t={t} em={x.em} sai={x.sai} linhas={linhas(x)} x={x.x} y={x.y} corpo={x.corpo} largura={x.largura} cor={x.cor} entra={x.entra} />)}
      {filme.riscos.map((r, i) => <Risco key={i} t={t} em={r.em} sai={r.sai} y={r.y} l={r.l} cor={marca} />)}
    </>
  );
};

/** Um ícone da biblioteca que se risca, no meio da forma. */
const Desenho: React.FC<{ t: number; em: number; sai?: number; nome: string; cor: string }> = ({ t, em, sai = 1e9, nome, cor }) => {
  const risca = segue(t, 0, [[em, 0.7, 1, "meio"]]);
  const some = segue(t, 1, [[sai, 0.2, 0, "entrada"]]);
  const icone = ICONES[nome as keyof typeof ICONES] as { t: string }[] | undefined;
  if (!icone || risca <= 0 || some <= 0) return null;
  return (
    <svg viewBox="0 0 24 24" width={230} height={230} style={{ position: "absolute", left: -115, top: -115, opacity: some, overflow: "visible" }} fill="none" stroke={cor} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      {icone.map(({ t: forma, ...medidas }, i) => React.createElement(forma, { key: i, ...medidas, pathLength: 1, strokeDasharray: `${risca} 2` }))}
    </svg>
  );
};

/** O nome ao lado de uma parada: começa sempre no mesmo lugar. */
const Rotulo: React.FC<{ t: number; em: number; sai?: number; texto: string; x: number; y: number; corpo: number; cor: string }> = ({ t, em, sai = 1e9, texto, x, y, corpo, cor }) => {
  const chega = segue(t, 0, [[em, 0.4, 1, "saida"]]);
  const vai = segue(t, 0, [[sai, 0.25, 1, "entrada"]]);
  if (chega <= 0 || vai >= 1) return null;
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(${((1 - chega) * -40).toFixed(2)}px, -50%)`, opacity: chega * (1 - vai), filter: vai > 0 ? `blur(${(vai * 14).toFixed(1)}px)` : undefined, color: cor, fontFamily: fonts.display, fontWeight: 800, fontSize: corpo, lineHeight: 1.1, letterSpacing: "-0.045em", whiteSpace: "pre" }}>{texto}</div>;
};
