import React, { useLayoutEffect, useMemo, useRef } from "react";
import { getRemotionEnvironment, useCurrentFrame } from "remotion";
import { fonteDaMarca, serifaDoPapel, type FonteDaMarca } from "../../fonts";
import { c, FPS, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { ICONES } from "../icones";
import { hex, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { erros, monta, type Dados, type Familias } from "./conta";
import { pintar, REGRA } from "./motor";

/* O PONTO: um ponto só leva o olho de uma cena à outra, sem corte. O filme é a lista `cenas`, na ordem de quem escreve: cada
   `jeito` é uma peça (a palavra que nasce do ponto, o objeto que ele desenha, o número que ele conta, o corte, o volume, a
   curva…), uma só já serve de cartão em qualquer vídeo. `conta.ts` põe as peças (um jeito novo é uma função em `POE`),
   `motor.ts` pinta. */

export type PontoProps = TelaBase & Dados & { marca?: string; papel?: string; noite?: string; letra?: FonteDaMarca };

/** Os segundos do vídeo viram segundos do cartão, e um campo esvaziado no editor (`null`) é um campo que não veio. */
const doCartao = (v: unknown, em: number, chave = ""): unknown => {
  if (Array.isArray(v)) return v.map(x => doCartao(x, em));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null).map(([k, x]) => [k, doCartao(x, em, k)]));
  return typeof v === "number" && chave === "em" ? v - em : v;
};

/** A cor do ponto se lê no claro e no escuro: a muito clara escurece, a muito escura clareia. */
const legivel = (cor: string) => { const l = luminance(cor); return l > 0.6 ? mix(cor, "#000000", 0.3) : l < 0.06 ? mix(cor, "#ffffff", 0.35) : cor; };

export const Ponto: React.FC<PontoProps> = ({ em, ate, lado: _lado, marca, papel, noite, letra, ...resto }) => {
  const { width, height } = useLayout();
  const quadro = useCurrentFrame();
  const folha = useRef<HTMLCanvasElement>(null);
  const texto = fonteDaMarca(letra) ?? fonteDaMarca("Montserrat")!, grossa = fonteDaMarca("Montserrat")!, playfair = fonteDaMarca("Playfair Display")!, archivo = fonteDaMarca("Archivo Black")!, anton = fonteDaMarca("Anton")!, serifa = serifaDoPapel();
  // todas, sempre na mesma ordem: um canvas não se pinta de novo quando a letra chega
  const chegou = [useLetra(`"${texto}"`), useLetra(`"${grossa}"`), useLetra(`"${playfair}"`), useLetra(`"${archivo}"`), useLetra(`"${anton}"`), useLetra(`"${serifa}"`)].every(Boolean);
  const cor = legivel(hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff571c");
  const claro = hex(papel) && luminance(papel) > 0.55 ? papel : "#e8e8e8", escuro = hex(noite) && luminance(noite) < 0.08 ? noite : "#070707";
  const dados = doCartao(resto, em) as Dados, id = JSON.stringify(dados);
  const falhas = useMemo(() => erros(dados, ate - em, ICONES), [id, ate, em]);
  if (falhas.length) throw new Error(`ponto: ${falhas.slice(0, 4).join(" · ")}`);
  const filme = useMemo(() => {
    if (!chegou) return null;
    const familias: Familias = { texto, faces: [{ familia: playfair, peso: 900 }, { familia: archivo, peso: 400 }, { familia: grossa, peso: 900 }, { familia: serifa, peso: 400 }, { familia: anton, peso: 400 }] };
    return monta(dados, ate - em, width, height, REGRA, { cor, papel: claro, tinta: "#0b0b0b", noite: escuro }, familias, ICONES);
  }, [chegou, id, ate, em, width, height, cor, claro, escuro, texto]);
  const n = quadro - em * FPS, dentro = quadro >= Math.round(em * FPS) && quadro < Math.round(ate * FPS);
  // no player ele corre ao vivo: menos instantes no borrão, menos fatias no volume; parado num quadro, ele é pintado como no render
  const vivo = getRemotionEnvironment().isPlayer;
  useLayoutEffect(() => {
    const c = folha.current;
    if (!filme || !dentro || !c) return;
    pintar(c, filme, n, vivo ? 3 : 10, vivo ? 7 : 18);
    if (!vivo) return;
    const parou = setTimeout(() => pintar(c, filme, n, 10, 18), 150);
    return () => clearTimeout(parou);
  }, [filme, n, dentro, vivo, width, height]);
  return (
    <TelaCheia em={em} ate={ate} style={{ background: claro }}>
      <canvas ref={folha} width={width} height={height} style={{ width: "100%", height: "100%", display: "block" }} />
    </TelaCheia>
  );
};
