import React from "react";
import { useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { c, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { ICONES } from "../icones";
import { hex, useLetra } from "../letreiro";
import { Palco3D } from "../palco_3d";
import { TelaCheia } from "../pecas_do_cartao";
import { cunhoDe } from "./cunho";
import { montar } from "./montar";
import { erros, type CenaDaViagem } from "./roteiro";

/* A VIAGEM DA FICHA: uma ficha de metal com a marca cunhada, um celular, um cartão e um globo de pontos, num mundo claro, e
   um objeto que segue de uma cena para a outra. O filme é a lista `cenas`, na ordem de quem escreve: cada `jeito` é uma peça
   solta, e uma só já é um cartão de qualquer vídeo. `roteiro.ts` faz as contas, `montar.ts` põe cada coisa no segundo dela. */

export type Viagem3dProps = TelaBase & {
  cenas?: CenaDaViagem[];
  /** o que vai cunhado: até 3 letras, um ícone da biblioteca, ou um arquivo do pedido (uma logo sem fundo) */
  selo?: string;
  /** o nome no cartão; sem ele, o da conta */
  nome?: string;
  letra?: FonteDaMarca;
  marca?: string;
  acento?: string;
  metal?: string;
  papel?: string;
};

/** Os segundos do vídeo viram segundos do cartão, e um campo esvaziado no editor (`null`) é um campo que não veio. */
const doCartao = (cenas: CenaDaViagem[], em: number) => cenas.map(x => ({ ...(Object.fromEntries(Object.entries(x).filter(([, v]) => v !== null && v !== "")) as CenaDaViagem), em: x.em - em }));

/** A segunda cor: a mesma da marca, um passo mais quente e mais clara. */
const vizinha = (cor: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255) as [number, number, number], M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
  const h = !d ? 30 : 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4), quente = h > 45 && h < 290 ? h - 34 : (h + 38) % 360, s = Math.max(0.6, d), k = (n: number) => { const x = (n + quente / 30) % 12, l = 0.63; return l - Math.min(l, 1 - l) * s * Math.max(-1, Math.min(x - 3, 9 - x, 1)); };
  return `#${[0, 8, 4].map(n => Math.round(255 * k(n)).toString(16).padStart(2, "0")).join("")}`;
};

export const Viagem3d: React.FC<Viagem3dProps> = ({ em, ate, cenas: pedidas, selo, nome, letra, marca, acento, metal, papel }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS - em;
  const familia = fonteDaMarca(letra) ?? fonteDaMarca("Inter")!;
  const chegou = useLetra(`"${familia}"`);
  const id = JSON.stringify(pedidas ?? []);
  const cenas = React.useMemo(() => {
    const l = doCartao(JSON.parse(id) as CenaDaViagem[], em), falhas = erros(l, ate - em);
    for (const [i, x] of l.entries()) for (const k of x.itens ?? []) if (k.icone && !Object.hasOwn(ICONES, k.icone)) falhas.push(`cena ${i + 1}: \`icone\` é um da biblioteca (${Object.keys(ICONES).join(", ")})`);
    if (falhas.length) throw new Error(`viagem_3d: ${falhas.slice(0, 4).join(" · ")}`);
    return l;
  }, [id, em, ate]);
  const m0 = hex(marca) ? marca : hex(c.accent) ? c.accent : "#cf2349", l0 = luminance(m0), cor = l0 > 0.4 ? mix(m0, "#000000", 0.35) : l0 < 0.02 ? mix(m0, "#ffffff", 0.2) : m0;
  const quente = hex(acento) ? acento : vizinha(cor), chao = hex(papel) && luminance(papel) > 0.6 ? papel : "#eef0ec";
  const tintas = { marca: cor, acento: quente, escura: mix(cor, "#14040c", 0.46), tinta: "#17100f", cinza: "#716a6c", papel: chao, morno: mix(chao, mix(cor, quente, 0.6), 0.1), metal: hex(metal) ? metal : undefined };
  const quem = nome ?? MARCA.nome, figura = selo && /\.\w{3,4}$/.test(selo) ? arquivo(selo) : selo ? null : logoDaMarca();
  const chave = JSON.stringify([id, em, ate, width, height, familia, chegou, tintas, quem, selo, figura]);
  return (
    <TelaCheia em={em} ate={ate} style={{ background: chao }}>
      <Palco3D key={chegou ? "pronta" : "espera"} nome="viagem_3d" chave={chave} t={t} largura={width} altura={height} luz={0}
        monta={async () => montar({ cenas, ate: ate - em, largura: width, altura: height, familia, tintas, nome: quem, cunho: await cunhoDe({ figura, selo, nome: quem, familia }) })} />
    </TelaCheia>
  );
};
