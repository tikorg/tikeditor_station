import React from "react";
import { useCurrentFrame } from "remotion";
import { Group, Object3D, Vector3, type Texture } from "three";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { c, FPS, logoDaMarca, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Assinatura, claro, Frase, hex, passa, useLetra } from "../letreiro";
import { distanciaDe, Palco3D, textura, type Cena3D, type Olhar } from "../palco_3d";
import { TelaCheia } from "../pecas_do_cartao";
import { Corre } from "../transforma";
import { PAGINAS_DO_EXEMPLO } from "./exemplo";
import { ABERTA, costas, folha, mede, NOTE, notebook, VISOR, type Folha } from "./objetos";

/* O SITE NO NOTEBOOK: a imagem de verdade do site do cliente na tela de um notebook 3D sem marca. Ele se abre, a página
   rola, a câmera dá a volta, mergulha na tela até a página ser o quadro inteiro, ou se afasta até ela ser uma placa entre
   muitas, num anel de páginas que gira. Uma câmera só, sem corte. O filme é a lista `cenas`, em qualquer ordem: entre o
   notebook e o anel, a passagem é sempre a página no quadro inteiro, e quem a faz é a tela (`PONTE`). */

export type GestoDoSite = "abre" | "rola" | "lado" | "cima" | "perto" | "volta" | "mergulha" | "fecha" | "anel" | "logo";
export type CenaDoSite = {
  em: number;
  gesto?: GestoDoSite;
  /** a frase grande; a palavra entre *asteriscos* sai na cor da marca */
  titulo?: string;
  /** qual página aparece (1 = a primeira) */
  pagina?: number;
  /** até onde a página rola nesta cena: 0 = o alto, 1 = o fim */
  rola?: number;
  chao?: string;
  som?: string;
};
export type SiteNoNotebookProps = TelaBase & { paginas?: string[]; cenas?: CenaDoSite[]; letra?: FonteDaMarca; marca?: string; noite?: string; papel?: string; corpo?: string; logo?: string };

type Pronta = { i: number; em: number; fim: number; gesto: GestoDoSite; titulo: string; pagina: number; rola: number; chao: string; tinta: string };
const TROCA = 0.55;
/** Quanto leva a página a encher o quadro, no fim de uma cena, quando a seguinte é do outro lado (notebook ou anel). */
const PONTE = 0.6;
/** Depois de nada, de uma assinatura ou do notebook fechado não há página para o anel sair dela. */
const nasceDoNada = (antes?: { gesto: GestoDoSite }) => !antes || antes.gesto === "logo" || antes.gesto === "fecha";
const doAnel = (p?: { gesto: GestoDoSite }) => p?.gesto === "anel" || p?.gesto === "logo";

const preparar = (cenas: CenaDoSite[], quantas: number, ate: number, cores: { marca: string; noite: string; papel: string }): Pronta[] => {
  let pagina = 0;
  let rola = 0;
  let chao = cores.papel;
  const prontas = [...cenas].filter(x => x && Number.isFinite(x.em)).sort((a, b) => a.em - b.em).map((x, i, l) => {
    const nova = x.pagina ? Math.min(quantas, Math.max(1, Math.round(x.pagina))) - 1 : pagina;
    if (nova !== pagina) rola = 0;
    pagina = nova;
    rola = x.rola == null ? rola : clamp01(x.rola);
    chao = x.chao === "marca" || x.chao === "noite" || x.chao === "papel" ? cores[x.chao] : hex(x.chao) ? x.chao : chao;
    return { i, em: x.em, fim: l[i + 1]?.em ?? ate, gesto: x.gesto ?? (i ? "rola" : "abre"), titulo: String(x.titulo ?? ""), pagina, rola, chao, tinta: claro(chao) ? cores.noite : cores.papel };
  });
  // um anel que nasce do nada e acaba num notebook já traz na frente a página dele: a passagem não troca de imagem
  prontas.forEach((p, i) => { const s = prontas[i + 1]; if (p.gesto === "anel" && nasceDoNada(prontas[i - 1]) && s && !doAnel(s) && s.pagina !== p.pagina) Object.assign(p, { pagina: s.pagina, rola: 0 }); });
  return prontas;
};

type Pose = { ry: number; rx: number; parte: number; x: number; y: number; graus: number; perto: number };
/** A pose do notebook no segundo `u` da cena. `parte` = quanto da largura do quadro ele toma; `perto` = 1 é a página no quadro inteiro. */
const poseDe = (p: Pronta, u: number, deitado: boolean): Pose => {
  const d = Math.max(0.6, p.fim - p.em);
  const v = clamp01(u / d);
  const lado = p.titulo && deitado ? 0.33 : 0;
  const baixo = p.titulo && !deitado ? 0.1 : 0.02;
  const base: Pose = { ry: -16 + 12 * v, rx: 15, parte: deitado ? (p.titulo ? 0.45 : 0.54) : 0.76, x: lado || (deitado ? 0 : -0.012), y: baixo, graus: ABERTA, perto: 0 };
  if (p.gesto === "abre") return { ...base, ry: -44 + 22 * passa(u, -0.1, 1.5, "expo") + 5 * v, rx: 27 - 11 * passa(u, 0, 1.3, "expo"), graus: 26 + (ABERTA - 26) * passa(u, 0.06, 0.95, "expo"), parte: base.parte * (0.92 + 0.08 * passa(u, 0, 1, "expo")) };
  if (p.gesto === "lado") return { ...base, ry: 34 - 10 * v, rx: 11, parte: base.parte * (deitado ? 1.08 : 0.98), x: deitado && p.titulo ? 0.31 : 0 };
  if (p.gesto === "cima") return { ...base, ry: -6 + 12 * v, rx: 46 - 6 * v, parte: base.parte * 0.9, graus: ABERTA + 14 };
  if (p.gesto === "perto") return { ...base, ry: 9 - 14 * v, rx: 9, parte: base.parte * (deitado ? (p.titulo ? 1.3 : 1.55) : 1.5) * (1 + 0.06 * v), x: deitado && p.titulo ? 0.42 : 0, y: p.titulo && !deitado ? 0.16 : 0.05 };
  if (p.gesto === "volta") return { ...base, ry: -20 + 360 * passa(u, 0.1, Math.min(2.4, d - 0.2), "meio"), rx: 14 };
  if (p.gesto === "fecha") return { ...base, ry: 4 - 26 * passa(u, 0, 1.2, "expo"), rx: 16 + 10 * passa(u, 0.1, 1, "expo"), graus: ABERTA * (1 - passa(u, 0.15, 0.95, "meio")) + 1, parte: base.parte * 0.92 };
  if (p.gesto === "mergulha") return { ...base, ry: 0, rx: ABERTA - 90, x: 0, y: 0, perto: 1 };
  return { ...base, ry: 15 - 24 * v, rx: 12, parte: base.parte * 1.05 };
};
const COLADA: Pose = { ry: 0, rx: ABERTA - 90, parte: 0.5, x: 0, y: 0, graus: ABERTA, perto: 1 };
const entre = (a: Pose, b: Pose, v: number): Pose => Object.fromEntries((Object.keys(b) as (keyof Pose)[]).map(k => [k, a[k] + (b[k] - a[k]) * v])) as Pose;

/** Onde a página está rolada no segundo `t` (0 a 1), sem pular entre as cenas. */
const roladaEm = (prontas: Pronta[], n: number, t: number) => {
  const p = prontas[n]!;
  const antes = prontas[n - 1];
  const de = antes && antes.pagina === p.pagina ? antes.rola : 0;
  const d = p.fim - p.em;
  return de + (p.rola - de) * passa(t - p.em, Math.min(0.35, d * 0.2), Math.max(0.4, d * 0.72), "meio");
};

const cenaDoSite = async (enderecos: string[], prontas: Pronta[], W: number, H: number, corpo: string): Promise<Cena3D> => {
  const mapas = await Promise.all(enderecos.map(textura));
  const deitado = W > H;
  const aspecto = W / H;
  const g = new Group();
  const note = notebook(mapas[prontas[0]!.pagina]!, corpo);
  g.add(note.grupo);

  // o anel: fileiras de placas em pé, cada uma com uma parte de uma página
  const anel = new Group();
  const [pl, pa] = deitado ? [2.2, 1.375] : [2, 2.5];
  const n = deitado ? 13 : 9;
  const raioDoAnel = (pl * 1.09) / 2 / Math.tan(Math.PI / n);
  const naFrente = prontas.find(doAnel) ?? prontas[prontas.length - 1]!;
  const placas: { f: Folha; fila: number; i: number }[] = [];
  const filas = [-1, 0, 1].map(fila => {
    const roda = new Group();
    roda.position.set(0, fila * (pa + 0.2), -raioDoAnel);
    for (let i = 0; i < n; i++) {
      const frente = !fila && !i;
      const qual = frente ? naFrente.pagina : (i + (fila + 1) * 2 + naFrente.pagina) % mapas.length;
      const f = folha(mapas[qual]!, pl, pa, 0.07);
      const sobra = Math.max(0, f.material.uniforms.pagina!.value - pa / pl);
      f.material.uniforms.topo!.value = sobra * (((i * 0.37 + (fila + 1) * 0.23) % 1) * 0.96);
      mede(f, pl, pa, 0.07);
      const giro = (i / n) * Math.PI * 2;
      const lugar = new Group();
      lugar.rotation.y = giro;
      f.position.z = raioDoAnel;
      const tras = costas(pl, pa, 0.07, "#1a1a1d");
      tras.position.z = raioDoAnel - 0.012;
      lugar.add(f, tras);
      roda.add(lugar);
      placas.push({ f, fila, i });
    }
    anel.add(roda);
    return roda;
  });
  g.add(anel);
  const daFrente = placas.find(p => !p.fila && !p.i)!;
  const pontas = [-1, 1].map(x => { const o = new Object3D(); o.position.set((x * pl) / 2, 0, 0); daFrente.f.parent!.add(o); o.position.z = raioDoAnel; return o; });

  const topoDe = (m: Texture, parte: number, l: number, a: number) => {
    const im = m.image as { width: number; height: number };
    return parte * Math.max(0, im.height / im.width - a / l);
  };
  return {
    grupo: g,
    marcos: [...note.cantos, note.meio, ...pontas],
    fecha: () => mapas.forEach((m: Texture) => m.dispose()),
    poe: t => {
      const k = Math.max(0, prontas.filter(p => t >= p.em - 1e-4).length - 1);
      const p = prontas[k]!;
      const antes = prontas[k - 1];
      const u = t - p.em;
      const chao = antes ? mix(antes.chao, p.chao, passa(u, 0, TROCA, "saida")) : p.chao;
      const noAnel = doAnel(p);
      note.grupo.visible = !noAnel;
      anel.visible = noAnel;
      if (noAnel) {
        // o anel de que esta cena faz parte: ele começou na primeira cena seguida de anel (a assinatura leva embora o que havia)
        let i0 = k;
        while (i0 > 0 && doAnel(prontas[i0 - 1]) && prontas[i0 - 1]!.gesto !== "logo") i0--;
        const inicio = prontas[i0]!;
        const vai = inicio.gesto === "anel" ? inicio : null;
        const w = t - inicio.em;
        const seguinte = prontas[k + 1];
        // sem nada antes (ou depois de uma assinatura), o anel nasce pequeno em vez de sair da página cheia
        const doNada = nasceDoNada(prontas[i0 - 1]);
        // para um notebook depois dele, a página volta a encher o quadro
        const junta = p.gesto === "anel" && seguinte && !doAnel(seguinte) ? passa(t, p.fim - PONTE, PONTE, "meio") : 0;
        const sai = (doNada ? 1 : passa(w, 0.02, 0.95, "expo")) * (1 - junta);
        const fora = p.gesto === "logo" ? (doNada && !vai ? 1 : passa(u, 0, 0.75, "entrada")) : 0;
        const nasce = doNada ? passa(w, 0, 0.8, "expo") : 1;
        const daVez = mapas[inicio.pagina]!;
        const imagem = daVez.image as { width: number; height: number };
        daFrente.f.material.uniforms.mapa!.value = daVez;
        daFrente.f.material.uniforms.pagina!.value = imagem.height / imagem.width;
        // começa como a página no quadro inteiro (o fim do mergulho) e encolhe até ser uma placa do anel
        const a = (pl / aspecto) * 1.006 + (pa - (pl / aspecto) * 1.006) * sai;
        mede(daFrente.f, pl, a, 0.07 * sai);
        const rolada = topoDe(daFrente.f.material.uniforms.mapa!.value as Texture, roladaEm(prontas, i0, Math.min(t, inicio.fim)), pl, a);
        daFrente.f.material.uniforms.topo!.value = rolada;
        anel.scale.setScalar(Math.max(0.001, (1 - fora) * nasce));
        anel.visible = fora < 1 && nasce > 0.001;
        // (no fim, para a página voltar ao quadro, a roda termina a volta em que está)
        const solta = 26 * w * passa(w, doNada ? 0 : 0.25, 0.9, "meio");
        const roda = solta + (Math.round(solta / 360) * 360 - solta) * junta + 150 * fora;
        // as fileiras de cima e de baixo chegam de fora: no começo a página ainda ocupa o quadro inteiro
        filas.forEach((r, i) => { r.position.y = (i - 1) * (pa + 0.2 + 1.6 * pa * (1 - sai)); r.rotation.y = ((i === 1 ? -roda : roda * 0.8 + 14 * sai) * Math.PI) / 180; });
        const apaga = (p.titulo && p.gesto === "anel" ? 1 - 0.84 * passa(u, k === i0 ? 0.6 : 0, 0.5, "saida") * (1 - junta) : vai?.titulo ? 0.16 + 0.84 * passa(u, 0, 0.3, "saida") : 1);
        for (const x of placas) x.f.material.uniforms.acesa!.value = apaga;
        const dist = Math.exp(Math.log(distanciaDe(pl / aspecto, 1.004)) * (1 - sai) + Math.log(distanciaDe(pl / aspecto, deitado ? 0.33 : 0.56)) * sai) * (1 + 0.06 * Math.min(1, w / 4));
        return { olhar: { dist, alvo: [0, 0, 0], rx: 7 * sai, ry: -9 * sai, rz: -7 * sai + 26 * fora }, chao };
      }
      const solto = passa(u, 0, p.gesto === "mergulha" ? 0.85 : 0.8, p.gesto === "mergulha" ? "meio" : "expo");
      const novo = poseDe(p, u, deitado);
      // de onde vem: da cena de antes; do anel, com a página no quadro inteiro; de uma assinatura, lá do fundo
      const de = !antes ? null : antes.gesto === "logo" ? { ...novo, parte: novo.parte * 0.04 } : antes.gesto === "anel" ? COLADA : poseDe(antes, p.em - antes.em, deitado);
      const parado = de ? entre(de, novo, solto) : novo;
      // para onde vai: antes de um anel (ou da assinatura), a página enche o quadro, se a cena já não é o mergulho
      const seguinte = prontas[k + 1];
      const ponte = seguinte && doAnel(seguinte) && p.gesto !== "mergulha" ? passa(t, p.fim - PONTE, PONTE, "meio") : 0;
      // (fechado, ele não reabre para isso: vai embora para o fundo)
      const pose = ponte > 0 && p.gesto === "fecha" ? { ...parado, parte: parado.parte * (1 - 0.97 * ponte) } : ponte > 0 ? entre(parado, { ...COLADA, ry: Math.round(parado.ry / 360) * 360 }, ponte) : parado;
      note.abre(pose.graus);
      // a tela acende quando a tampa passa do meio; a troca de página pisca
      const troca = antes && antes.pagina !== p.pagina ? 0.8 * Math.exp(-u * 9) : 0;
      const m = note.visor.material.uniforms;
      m.mapa!.value = mapas[p.pagina]!;
      const im = mapas[p.pagina]!.image as { width: number; height: number };
      m.pagina!.value = im.height / im.width;
      m.acesa!.value = clamp01((pose.graus - 30) / 34) * (1 - troca) + 0.02;
      m.vidro!.value = 1 - pose.perto;
      // a tela muda de forma até ter a do quadro (em pé, cresce para cima e para baixo)
      const alto = VISOR.a + ((VISOR.l / aspecto) * 1.006 - VISOR.a) * passa(pose.perto, 0.25, 0.75, "meio");
      mede(note.visor, VISOR.l, alto, 0.03 * (1 - pose.perto));
      m.topo!.value = topoDe(mapas[p.pagina]!, roladaEm(prontas, k, t), VISOR.l, alto);
      note.grupo.updateMatrixWorld(true);
      const tela = new Vector3().setFromMatrixPosition(note.meio.matrixWorld);
      const v = pose.perto;
      // a página crescida passa na frente do teclado
      note.visor.material.depthTest = v < 0.12;
      note.visor.renderOrder = v < 0.12 ? 2 : 9;
      const casa = new Vector3(0, 0.86, -0.35).lerp(tela, v);
      const longe = distanciaDe(NOTE.l / aspecto, pose.parte);
      const colado = distanciaDe(VISOR.l / aspecto, 1.004);
      const olhar: Olhar = { dist: Math.exp(Math.log(longe) * (1 - v) + Math.log(colado) * v), alvo: [casa.x, casa.y, casa.z], rx: pose.rx, ry: pose.ry, x: pose.x, y: pose.y };
      return { olhar, chao };
    },
  };
};

export const SiteNoNotebook: React.FC<SiteNoNotebookProps> = ({ em, ate, paginas = [], cenas = [], letra = "Manrope", marca, noite = "#121214", papel = "#efece6", corpo = "#c3c5ca", logo }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const quadro = useCurrentFrame();
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const cor = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const enderecos = React.useMemo(() => {
    const doExemplo = PAGINAS_DO_EXEMPLO(cor);
    return paginas.map(p => { const e = /^exemplo(\d)?$/.exec(p); return e ? doExemplo[(Number(e[1] ?? 1) - 1) % doExemplo.length]! : arquivo(p); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginas.join("|"), cor]);
  const prontas = React.useMemo(() => preparar(cenas, Math.max(1, enderecos.length), ate, { marca: cor, noite, papel }), [cenas, enderecos.length, ate, cor, noite, papel]);
  const pilha = `"${fonteDaMarca(letra) ?? fonteDaMarca("Manrope")}"`;
  useLetra(pilha);
  if (!prontas.length) return null;
  if (!enderecos.length) throw new Error("site_no_notebook: falta a imagem do site (`paginas`). Pegue com `pesquisa site <endereço>` ou use a que o cliente mandou");
  const t = quadro / FPS;
  const n = Math.max(0, prontas.filter(p => t >= p.em - 1e-4).length - 1);
  const p = prontas[n]!;
  const u = t - p.em;
  // quando a página vai encher o quadro no fim da cena, a frase sai antes dela
  const depois = prontas[n + 1];
  const vaiEncher = depois && doAnel(depois) !== doAnel(p) && p.gesto !== "mergulha";
  const dela = p.fim - p.em - (vaiEncher ? PONTE - 0.1 : 0);
  return (
    <TelaCheia em={em} ate={ate} style={{ background: prontas[0]!.chao }}>
      <Palco3D nome="site_no_notebook" chave={JSON.stringify([enderecos.map(e => e.length + e.slice(-40)), prontas, W > H, corpo])} monta={() => cenaDoSite(enderecos, prontas, W, H, hex(corpo) ? corpo : "#c3c5ca")} t={t} largura={width} altura={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <Corre px={u < 1.5 || u > p.fim - p.em - 0.25 ? 8 : 0}>
          {p.titulo && p.gesto !== "logo" && <Frase key={p.i} texto={p.titulo} u={u} d={dela} W={W} H={H} pilha={pilha} marca={p.gesto === "anel" ? mix(cor, "#ffffff", 0.3) : cor} tinta={p.gesto === "anel" ? "#ffffff" : p.tinta} lugar={p.gesto === "anel" ? "meio" : W > H ? "lado" : "cima"} atraso={p.gesto === "anel" ? 0.75 : p.i ? 0.22 : -0.5} />}
          {p.gesto === "logo" && <Assinatura logo={logo ? arquivo(logo) : logoDaMarca() ?? undefined} nome={MARCA.nome} linha={!logo && !logoDaMarca() && p.titulo?.replace(/\*/g, "").trim().toLowerCase() === MARCA.nome.trim().toLowerCase() ? undefined : p.titulo} u={u} W={W} H={H} pilha={pilha} tinta={p.tinta} />}
        </Corre>
      </div>
    </TelaCheia>
  );
};
