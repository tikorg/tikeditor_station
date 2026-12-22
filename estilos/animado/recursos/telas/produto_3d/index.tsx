import React from "react";
import { useCurrentFrame } from "remotion";
import { Group, Object3D, type Texture } from "three";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { c, FPS, logoDaMarca, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Assinatura, claro, Frase, hex, passa, useLetra } from "../letreiro";
import { distanciaDe, Palco3D, textura, type Cena3D } from "../palco_3d";
import { TelaCheia } from "../pecas_do_cartao";
import { Corre } from "../transforma";
import { embalagem, medida, rotuloEscrito, sombraDe, type Embalagem, type Forma } from "./objetos";

/* O PRODUTO EM 3D: a embalagem do cliente (pote, frasco, garrafa, lata ou caixa) feita em código, com a arte do rótulo dele
   enrolada nela. Ela chega girando, mostra o rótulo de perto, abre a tampa, ganha a medida, se divide nas versões e dá lugar
   à marca. O filme é a lista `cenas`. */

export type GestoDaEmbalagem = "chega" | "gira" | "perto" | "abre" | "medida" | "versoes" | "logo";
export type CenaDaEmbalagem = {
  em: number;
  gesto?: GestoDaEmbalagem;
  /** a frase grande; a palavra entre *asteriscos* sai na cor da marca */
  titulo?: string;
  /** só em "medida": o que a régua diz ("18 cm") */
  medida?: string;
  chao?: string;
  som?: string;
};
export type VersaoDaEmbalagem = { corpo?: string; tampa?: string; rotulo?: string; nome?: string; linha?: string; cor?: string };
export type Produto3dProps = TelaBase & {
  forma?: Forma;
  /** a arte do rótulo (uma imagem); sem ela, escreve `nome`, `linha` e `detalhe` */
  rotulo?: string;
  nome?: string;
  linha?: string;
  detalhe?: string;
  corpo?: string;
  tampa?: string;
  corDoRotulo?: string;
  versoes?: VersaoDaEmbalagem[];
  cenas?: CenaDaEmbalagem[];
  letra?: FonteDaMarca;
  marca?: string;
  noite?: string;
  papel?: string;
  logo?: string;
};

type Pronta = { i: number; em: number; fim: number; gesto: GestoDaEmbalagem; titulo: string; medida: string; chao: string; tinta: string };
const preparar = (cenas: CenaDaEmbalagem[], ate: number, cores: { marca: string; noite: string; papel: string }): Pronta[] => {
  let chao = cores.papel;
  return [...cenas].filter(x => x && Number.isFinite(x.em)).sort((a, b) => a.em - b.em).map((x, i, l) => {
    chao = x.chao === "marca" || x.chao === "noite" || x.chao === "papel" ? cores[x.chao] : hex(x.chao) ? x.chao : chao;
    return { i, em: x.em, fim: l[i + 1]?.em ?? ate, gesto: x.gesto ?? (i ? "gira" : "chega"), titulo: String(x.titulo ?? ""), medida: String(x.medida ?? ""), chao, tinta: claro(chao) ? cores.noite : cores.papel };
  });
};

type Porte = { W: number; H: number; alto: number; largo: number; rotulo: { y: number; alto: number }; /** em pé, as que se apoiam bem empilham */ torre: boolean; quantas: number };
type Pose = { giro: number; sobe: number; tomba: number; rx: number; parte: number; x: number; y: number; foco: number; tampa: number; fila: number };
/** A pose no segundo `u`. `giro` em graus (0 = o rótulo de frente), `parte` = quanto da altura do quadro a embalagem toma,
    `foco` = onde a câmera mira na altura dela (0 a 1), `tampa` = quanto ela saiu, `fila` = quanto as versões se abriram. */
const poseDe = (p: Pronta, u: number, m: Porte): Pose => {
  const { W, H, alto, largo, rotulo, torre, quantas } = m;
  const deitado = W > H;
  /** quanto da altura do quadro ela toma quando `unidades` de largura ocupam `parte` da largura dele */
  const pelaLargura = (unidades: number, parte: number) => (((parte * W) / unidades) * alto) / H;
  const d = Math.max(0.6, p.fim - p.em);
  const v = clamp01(u / d);
  const lado = p.titulo && deitado ? 0.4 : 0;
  const baixo = p.titulo && !deitado ? 0.115 : 0.01;
  const base: Pose = { giro: -13 + 26 * v, sobe: 0, tomba: 0, rx: 7, parte: deitado ? 0.74 : Math.min(0.54, pelaLargura(largo, 0.84)), x: lado, y: baixo, foco: 0.5, tampa: 0, fila: 0 };
  if (p.gesto === "chega") return { ...base, giro: -430 * (1 - passa(u, -0.3, 1.6, "expo")) + 12 * v, sobe: -0.62 * (1 - passa(u, -0.1, 0.9, "expo")), tomba: 15 * (1 - passa(u, 0, 1.2, "expo")), rx: 7 + 9 * (1 - passa(u, 0, 1.3, "expo")) };
  if (p.gesto === "gira") return { ...base, giro: -360 * (1 - passa(u, 0, Math.min(1.5, d * 0.7), "expo")) + 14 * v, tomba: -5, parte: deitado ? 0.7 : Math.min(0.47, pelaLargura(largo, 0.74)) };
  if (p.gesto === "perto") return { ...base, giro: -20 + 32 * v, parte: (deitado ? (0.98 * alto) / rotulo.alto : pelaLargura(largo, 1.16)) * (1 + 0.05 * v), x: 0.03 - 0.06 * v, y: 0, foco: rotulo.y / alto, rx: 3, tomba: -6 + 4 * v };
  if (p.gesto === "abre") return { ...base, giro: -18 + 20 * v, rx: 17, tampa: passa(u, 0.18, 0.7, "expo"), parte: base.parte * 0.88, y: base.y + 0.07 };
  if (p.gesto === "medida") return { ...base, giro: -8 + 12 * v, rx: 2, parte: deitado ? 0.64 : Math.min(base.parte, pelaLargura(largo + 0.95, 0.9)), x: deitado ? 0.47 : 0.075 };
  if (p.gesto === "versoes") return { ...base, giro: -14 + 22 * v, rx: torre ? 3 : 5, parte: torre ? (p.titulo ? 0.63 : 0.86) / quantas : Math.min(deitado ? 0.62 : 0.5, pelaLargura(largo * (1 + (quantas - 1) * 1.16), 0.94)), foco: torre ? quantas / 2 : 0.5, x: 0, y: p.titulo ? (deitado ? 0.15 : 0.125) : 0.01, fila: passa(u, 0.04, 0.75, "expo") };
  return base;
};
const entre = (a: Pose, b: Pose, v: number): Pose => Object.fromEntries((Object.keys(b) as (keyof Pose)[]).map(k => [k, a[k] + (b[k] - a[k]) * v])) as Pose;

type Dados = { forma: Forma; versoes: { corpo: string; tampa: string; rotulo?: string; nome: string; linha?: string; detalhe?: string; cor: string; tinta: string; marca: string }[]; prontas: Pronta[]; W: number; H: number; pilha: string };
/** Quanto da volta do corpo o rótulo escrito ocupa, por forma (largura ÷ altura da arte). */
const VOLTA: Record<Forma, number> = { pote: 4.4, frasco: 2.7, garrafa: 2.6, lata: 1.98, caixa: 0.66 };

const cenaDaEmbalagem = async ({ forma, versoes, prontas, W, H, pilha }: Dados): Promise<Cena3D> => {
  await Promise.all([600, 700, 800].map(p => document.fonts.load(`${p} 80px ${pilha}`, "Aa").catch(() => [])));
  const deitado = W > H;
  const g = new Group();
  const artes = await Promise.all(versoes.map(v => (v.rotulo ? textura(v.rotulo) : Promise.resolve(rotuloEscrito({ nome: v.nome, linha: v.linha, detalhe: v.detalhe, cor: v.cor, tinta: v.tinta, marca: v.marca, pilha, volta: VOLTA[forma] })))));
  const todas: { eixo: Group; tomba: Group; e: Embalagem; sombra: Object3D; ponta: Object3D[] }[] = versoes.map((v, i) => {
    const e = embalagem(forma, v.corpo, v.tampa, artes[i]!);
    const eixo = new Group();
    const tomba = new Group();
    tomba.add(e.grupo);
    const sombra = sombraDe(e.largo, forma === "caixa" ? e.largo * 0.8 : e.largo);
    eixo.add(tomba, sombra);
    const ponta = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, y]) => { const o = new Object3D(); o.position.set((x! * e.largo) / 2, y! * e.alto, 0); e.grupo.add(o); return o; });
    const centro = new Object3D();
    centro.position.set(0, e.alto / 2, e.largo / 2);
    e.grupo.add(centro);
    g.add(eixo);
    return { eixo, tomba, e, sombra, ponta: [...ponta, centro] };
  });
  const { alto, largo, rotulo } = todas[0]!.e;
  const torre = !deitado && (forma === "pote" || forma === "lata" || forma === "caixa");
  const porte: Porte = { W, H, alto, largo, rotulo, torre, quantas: todas.length };
  const regua = prontas.find(p => p.gesto === "medida" && p.medida);
  const linha = regua ? medida(regua.medida, alto, regua.tinta, pilha) : null;
  if (linha) {
    linha.grupo.position.set(-largo / 2 - 0.2, 0, 0.02);
    g.add(linha.grupo);
  }
  return {
    grupo: g,
    marcos: todas.flatMap(x => x.ponta),
    fecha: () => artes.forEach((a: Texture) => a.dispose()),
    poe: t => {
      const k = Math.max(0, prontas.filter(p => t >= p.em - 1e-4).length - 1);
      const p = prontas[k]!;
      const antes = prontas[k - 1];
      const u = t - p.em;
      const chao = antes ? mix(antes.chao, p.chao, passa(u, 0, 0.5, "saida")) : p.chao;
      const naLogo = p.gesto === "logo";
      const alvoP = naLogo && antes ? antes : p;
      const uP = naLogo && antes ? t - antes.em : u;
      const novo = poseDe(alvoP, uP, porte);
      const anterior = naLogo ? undefined : antes;
      const pose = anterior ? entre(poseDe(anterior, p.em - anterior.em, porte), novo, passa(u, 0, 0.75, "expo")) : novo;
      // o giro inteiro é uma volta de verdade: sai de onde estava e dá a volta até a frente
      if (anterior && p.gesto === "gira") pose.giro = novo.giro;
      const fora = naLogo ? passa(u, 0, 0.55, "entrada") : 0;
      todas.forEach((x, i) => {
        // a primeira fica no meio; as outras saem de trás dela, uma de cada lado
        const casa = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? -1 : 1);
        x.eixo.visible = i === 0 || pose.fila > 0.01;
        // empilhadas, cada uma cai em cima da de baixo, uma depois da outra
        const cai = torre && i ? clamp01((pose.fila - 0.16 * (i - 1)) / (1 - 0.16 * (todas.length - 2))) : 0;
        if (torre) x.eixo.position.set(0, i * alto * (1 + 1.5 * (1 - cai)), 0);
        else x.eixo.position.set(casa * largo * 1.16 * pose.fila, 0, -Math.abs(casa) * 0.35 * pose.fila);
        x.sombra.visible = !torre || i === 0;
        const atraso = Math.sin((t + i * 0.7) * 1.5) * 0.012;
        x.tomba.position.y = pose.sobe + (torre && pose.fila > 0 ? 0 : Math.max(0, atraso)) + fora * 0.2;
        x.tomba.rotation.set(0, 0, (pose.tomba * Math.PI) / 180);
        x.e.grupo.rotation.y = ((pose.giro + casa * -9 * pose.fila + 520 * fora) * Math.PI) / 180;
        x.tomba.scale.setScalar(Math.max(0.001, 1 - fora));
        x.sombra.scale.setScalar(Math.max(0.001, (1 - fora) * (1 - Math.min(0.9, Math.abs(pose.sobe) * 0.4))));
      });
      todas.forEach(x => {
        const casa = (x.e.tampa.userData.casa ??= x.e.tampa.position.y) as number;
        x.e.tampa.position.y = casa + pose.tampa * alto * 0.3;
        x.e.tampa.rotation.set((-13 * pose.tampa * Math.PI) / 180, (430 * pose.tampa * Math.PI) / 180, (16 * pose.tampa * Math.PI) / 180);
      });
      if (linha) {
        const w = regua && k === prontas.indexOf(regua) ? u : -1;
        const fim = regua ? regua.fim - regua.em : 0;
        linha.cresce(w < 0 ? 0 : passa(w, 0.3, 0.6, "expo") * (1 - passa(w, fim - 0.18, 0.18, "entrada")), w < 0 ? 0 : passa(w, 0.6, 0.35, "saida") * (1 - passa(w, fim - 0.18, 0.12, "saida")));
      }
      return { olhar: { dist: distanciaDe(alto, pose.parte), alvo: [0, alto * pose.foco, 0], rx: pose.rx, ry: 0, x: pose.x, y: pose.y }, chao };
    },
  };
};

export const Produto3d: React.FC<Produto3dProps> = ({ em, ate, forma = "pote", rotulo, nome, linha, detalhe, corpo = "#f4f1ea", tampa, corDoRotulo, versoes = [], cenas = [], letra = "Sora", marca, noite = "#15151a", papel = "#ece7dd", logo }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const quadro = useCurrentFrame();
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const cor = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const prontas = React.useMemo(() => preparar(cenas, ate, { marca: cor, noite, papel }), [cenas, ate, cor, noite, papel]);
  const pilha = `"${fonteDaMarca(letra) ?? fonteDaMarca("Sora")}"`;
  const temLetra = useLetra(pilha);
  const lista = React.useMemo(() => [{} as VersaoDaEmbalagem, ...versoes.slice(0, 4)].map(v => {
    const fundo = hex(v.cor) ? v.cor : hex(corDoRotulo) ? corDoRotulo : papel;
    const arte = v.rotulo ?? (v.cor || v.nome ? undefined : rotulo);
    return { corpo: hex(v.corpo) ? v.corpo : corpo, tampa: hex(v.tampa) ? v.tampa : hex(tampa) ? tampa : noite, rotulo: arte ? arquivo(arte) : undefined, nome: v.nome ?? nome ?? MARCA.nome, linha: v.linha ?? linha, detalhe, cor: fundo, tinta: claro(fundo) ? noite : papel, marca: fundo.toLowerCase() === cor.toLowerCase() ? (claro(fundo) ? noite : papel) : cor };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [versoes, rotulo, nome, linha, detalhe, corpo, tampa, corDoRotulo, cor, noite, papel]);
  if (!prontas.length || !temLetra) return null;
  const t = quadro / FPS;
  const p = prontas[Math.max(0, prontas.filter(x => t >= x.em - 1e-4).length - 1)]!;
  const u = t - p.em;
  const naFrente = p.gesto === "perto";
  return (
    <TelaCheia em={em} ate={ate} style={{ background: prontas[0]!.chao }}>
      <Palco3D nome="produto_3d" chave={JSON.stringify([forma, lista, prontas, W > H])} monta={() => cenaDaEmbalagem({ forma, versoes: lista, prontas, W, H, pilha })} t={t} largura={width} altura={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <Corre px={u < 1.4 || u > p.fim - p.em - 0.25 ? 8 : 0}>
          {p.titulo && p.gesto !== "logo" && !naFrente && <Frase key={p.i} texto={p.titulo} u={u} d={p.fim - p.em} W={W} H={H} pilha={pilha} marca={cor.toLowerCase() === p.chao.toLowerCase() ? p.tinta : cor} tinta={p.tinta} lugar={W > H && p.gesto !== "versoes" ? "lado" : "cima"} atraso={p.i ? 0.22 : -0.5} />}
          {p.gesto === "logo" && <Assinatura logo={logo ? arquivo(logo) : logoDaMarca() ?? undefined} nome={MARCA.nome} linha={p.titulo} u={u} em={0.42} W={W} H={H} pilha={pilha} tinta={p.tinta} />}
        </Corre>
      </div>
    </TelaCheia>
  );
};
