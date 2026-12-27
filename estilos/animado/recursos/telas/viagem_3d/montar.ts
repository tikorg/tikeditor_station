import { CanvasTexture, Euler, Group, Matrix4, Mesh, Object3D, Plane, PlaneGeometry, Quaternion, ShaderMaterial, SRGBColorSpace, Vector3, type Scene, type WebGLRenderer } from "three";
import type { Cena3D } from "../palco_3d";
import mundo from "../pais/mundo.json";
import { tela2d } from "../pecas_3d";
import * as I from "./interface";
import { decalque, titulo, type Trecho } from "./letras";
import { APARELHO, aparelho, cartao, estudioClaro, fio, folha, globoDePontos, moeda, moedas, naEsfera, SEM_TOM, tonsDe, umaMoeda, type Cunho } from "./objetos";
import { abreComFicha, acaso, celularDe, chuva, colunasDe, curva, ENTRADA, fichasDe, lerNumero, noCelular, paradasDe, prende, reparte, sai, suave, toquesDe, vai, valorDe, type CenaDaViagem } from "./roteiro";
import { terraDe } from "./terra";

/* A CENA DA VIAGEM: monta os objetos que as cenas pedem e diz onde cada um está em cada segundo. O mesmo objeto segue de uma
   cena para a outra: a ficha cai no celular, sai do topo da coluna, dá a volta no globo, e o cartão vira ficha para assinar.
   Medidas em px de um quadro cujo lado menor tem 540; `f` são quadros de 60 por segundo a partir do começo da cena. */

export type Tintas = { marca: string; acento: string; escura: string; tinta: string; cinza: string; papel: string; morno: string; metal?: string };
export type Montagem = { cenas: CenaDaViagem[]; ate: number; largura: number; altura: number; familia: string; tintas: Tintas; cunho: Cunho; nome: string };

/** Do olho ao quadro, em px: a mesma perspectiva em pé e deitado. */
const FOCO = 1188, RAD = Math.PI / 180;
const RAIO = 25.8 / 393, ESP = RAIO * 0.27, FICHAS = 30;
/** Um lugar da tela do celular (em pontos dela) no corpo do celular (1 = a largura da tela). */
const naTela = (x: number, y: number) => [x / 393 - 0.5, (0.5 - y / 859) * APARELHO.a] as const;
type Ficha = [x: number, y: number, r: number, rx: number, ry: number, rz: number];
const entre = (a: number[], b: number[], p: number) => a.map((v, i) => v + (b[i]! - v) * p) as Ficha;

/* ---- as curvas de saída, em quadros antes e depois da cena seguinte ---- */
const PARA_O_LADO = curva([[-12, 0, 1, 0], [-6, -6, 1, 0], [0, -29, 1, 0], [6, -87, 0.97, 0], [10, -170, 0.8, 0.5], [13, -260, 0.16, 2], [15, -330, 0, 3]]);
const PARA_BAIXO = curva([[-17, 0, 1, 0], [-11, 6, 1, 0], [-5, 33, 1, 0], [1, 97, 0.92, 1], [4, 170, 0.62, 2.5], [7, 269, 0.27, 5], [11, 420, 0, 8]]);
/** O palco inteiro que corre para a esquerda e dá lugar ao celular. */
const VARRE = curva([[-39, 0], [-33, -3], [-27, -37], [-21, -152], [-15, -410], [-12, -585], [-9, -712], [-6, -800], [0, -1050]]);
/** O globo que chega por cima. */
const DESCE = curva([[-2, -640], [0, -558], [4, -428], [7, -323], [10, -228], [13, -148], [19, -71], [25, -33], [31, -13], [37, -3.5], [43, 0]]);
/** A ficha da abertura: [quadro, x, y, raio] e a volta dela (a face passeia num eixo que balança duas vezes por volta). */
const ABRE = curva([[-5, 293, 324, 257], [1, 290, 301, 258], [7, 290, 266, 241], [13, 310, 231, 218], [19, 330, 177, 200], [25, 367, 152, 174], [31, 406, 126, 154], [37, 449, 134, 137], [43, 489, 166, 124], [49, 533, 228, 102], [56, 547, 285, 89]]);
const ABRE_GIRA = curva([[-2, -45, -20, 0], [1, -4.6, -24.6, 0], [4, 38.4, -23.5, 0], [7, 85, -8, 0], [10, 117.4, 8.9, 0], [13, 166.9, 21.5, 0], [16, 216.4, 22.6, 0], [19, 254.8, 7.7, 0], [22, 290.3, -9.4, 0], [25, 330.2, -19.2, 0], [28, 352, -17, 0], [31, 370.7, -10.5, 0], [37, 410, -2, -5], [43, 418, 2, -6], [49, 426, 2, -5], [56, 435, 2, -5]]);
/** A volta da ficha que vai parar de frente. */
const POUSA = curva([[0, -92], [3, -64], [6, -34], [9, -6], [12, 10], [18, 43], [24, 82], [30, 113], [36, 136], [42, 147], [48, 157], [54, 166], [66, 175], [84, 179], [114, 183], [240, 193], [600, 212]]);
/** A volta do cartão até virar ficha: [quadro, graus]. */
const VIRA = curva([[-35, 9], [-29, 22], [-26, 36], [-23, 51], [-20, 70], [-18, 84], [-16, 112], [-14, 137], [-12, 160], [-10, 186], [-8, 219], [-6, 255], [-4, 301], [-2, 350], [0, 395], [2, 438], [5, 470]]);

export async function montar({ cenas, ate, largura, altura, familia, tintas: T, cunho, nome }: Montagem): Promise<Cena3D> {
  const emPe = altura >= largura, menor = Math.min(largura, altura), W = (540 * largura) / menor, H = (540 * altura) / menor;
  // (as poses foram medidas em 960 × 540 e em 540 × 960; noutra proporção o meio acompanha)
  const px0 = emPe ? 0 : W - 960, ky = emPe ? H / 960 : 1, kt = emPe ? Math.min(1, ky) : 1;
  const g = new Group();
  const tem = (...j: CenaDaViagem["jeito"][]) => cenas.some(c => j.includes(c.jeito));
  const fimDe = (i: number) => cenas[i + 1]?.em ?? ate;
  const poe = (o: Object3D, u: number, v: number, px: number, d: number, rx: number, ry: number, rz: number) => {
    const k = FOCO / d;
    o.position.set((u - W / 2) / k, -(v - H / 2) / k, -d); o.scale.setScalar(px / k); o.quaternion.setFromEuler(new Euler(rx, ry, rz, "ZXY"));
  };
  const naImagem = (v: Vector3): [number, number] => [W / 2 + (v.x / -v.z) * FOCO, H / 2 - (v.y / -v.z) * FOCO];

  /* o fundo: o papel, com duas manchas mornas que passeiam devagar */
  const cor3 = (c: string) => new Vector3(...([1, 3, 5].map(i => Math.pow((parseInt(c.slice(i, i + 2), 16) / 255 + 0.055) / 1.055, 2.4)) as [number, number, number]));
  const fundo = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { papel: { value: cor3(T.papel) }, morno: { value: cor3(T.morno) }, m: { value: [new Vector3(), new Vector3()] }, largo: { value: W / H } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }",
    fragmentShader: `uniform vec3 papel, morno; uniform vec3 m[2]; uniform float largo; varying vec2 vUv; ${SEM_TOM}
      void main() { vec2 p = vec2((vUv.x - 0.5) * largo, vUv.y - 0.5) / max(1.0, largo) * 1.78; float a = 0.0; for (int i = 0; i < 2; i++) { vec2 d = p - m[i].xy; a += m[i].z * exp(-dot(d, d) * 2.6); } gl_FragColor = vec4(semTom(mix(papel, morno, min(a, 1.0))), 1.0); }` }));
  fundo.frustumCulled = false; fundo.renderOrder = -100; g.add(fundo);
  const poeFundo = (t: number) => { const m = (fundo.material as ShaderMaterial).uniforms.m!.value as Vector3[]; m[0]!.set(-0.85 + 1.5 * Math.sin(t * 0.33 + 0.2), 0.42 * Math.cos(t * 0.41), 0.8); m[1]!.set(0.95 * Math.cos(t * 0.27 + 0.5), -0.55 + 0.5 * Math.sin(t * 0.36), 0.75); };

  /* o celular e o que há na tela dele */
  const C: I.Tinta = { tinta: T.tinta, cinza: T.cinza, forte: T.marca, de: T.marca, ate: T.acento, fundo: mistura(mistura("#ffffff", T.marca, 0.035), T.papel, 0.5), rosa: vidro(T.marca, 0.13), quente: vidro(T.acento, 0.2) };
  const trechos = celularDe(cenas, ate, emPe).map(k => ({ ...k, pose: (t: number) => { const p = k.pose(t).slice(); p[3]! += emPe ? (W - 540) / 2 : px0 * 0.72; p[4]! *= ky; p[5]! += Math.log(kt); return p; } }));
  const mostraCelular = trechos.length > 0, K = 2.6;
  const folhaDaTela = document.createElement("canvas"); folhaDaTela.width = Math.round(393 * K); folhaDaTela.height = Math.round(859 * K);
  const q = I.comLetra(folhaDaTela.getContext("2d")!, familia), mapa = new CanvasTexture(folhaDaTela); mapa.colorSpace = SRGBColorSpace; mapa.anisotropy = 8;
  const pintaCunho = (z: CanvasRenderingContext2D, x: number, y: number, r: number, cor: string) => { const c = tela2dSolta(256, k => { k.translate(128, 128); k.scale(128, 128); k.fillStyle = k.strokeStyle = cor; cunho(k); }); z.drawImage(c, x - r, y - r, 2 * r, 2 * r); };
  const ap = aparelho(T.escura, mapa, tela2d(256, 256, z => pintaCunho(z, 128, 128, 200, "#ffffff")));
  g.add(ap.grupo);

  // o que cada cena conta na tela
  const numeros = cenas.map((c, i) => {
    if (!noCelular(c.jeito)) return null;
    const itens = c.itens ?? [], soma = itens.reduce((a, x) => a + valorDe(x.valor), 0), n = c.numero ? lerNumero(c.numero) : null;
    const antes = cenas[i - 1], igual = n && antes?.numero && noCelular(antes.jeito) && lerNumero(antes.numero).antes === n.antes && lerNumero(antes.numero).depois === n.depois;
    return n && { ...n, de: c.jeito === "encosta" ? Math.max(0, n.valor - soma) : igual ? lerNumero(antes.numero!).valor : c.jeito === "lista" ? n.valor : 0, partes: itens.map(x => valorDe(x.valor)) };
  });
  const chuvas = cenas.map((c, i) => (c.jeito === "cresce" ? { ini: c.em + (cenas[i - 1]?.jeito === "chove" ? 1.4 : 0.62) } : c.jeito === "chove" ? { ini: c.em + (abreComFicha(cenas, i) ? ENTRADA - 0.06 : 0.3) } : null));
  const toques = cenas.map((c, i) => (c.jeito === "encosta" ? toquesDe((c.itens ?? []).length, c.em, fimDe(i)) : []));
  const valorEm = (i: number, t: number) => {
    const n = numeros[i]!, c = cenas[i]!;
    if (c.jeito === "encosta") { let v = n.de; toques[i]!.forEach((k, j) => { v += n.partes[j]! * suave((t - k - 0.02) / 0.42); }); return v; }
    if (c.jeito === "lista") return n.valor;
    const a = chuvas[i]!.ini + (c.jeito === "chove" ? 0.3 : 0), d = c.jeito === "chove" ? 1.15 : 0.85;
    return n.de + (n.valor - n.de) * sai(prende((t - a) / d) * suave((t - a) / 0.3), 2);
  };
  const cabecalho = (i: number, t: number, y0: number, comSelo: boolean) => {
    const c = cenas[i]!, n = numeros[i];
    if (c.rotulo) I.texto(q, c.rotulo, 27, y0, { t: 20, p: 450, cor: C.cinza, cabe: comSelo && c.selo ? 200 : 330 });
    if (comSelo && c.selo) { const p = sai((t - c.em - 0.35) / 0.25, 3); q.save(); q.globalAlpha *= p; I.caixa(q, 236, y0 - 18, 131, 36.5, 18, I.degrade(q, 236, y0 - 18, 131, 20, C.de, C.ate)); I.texto(q, c.selo, 301.5, y0 + 0.5, { t: 17.5, p: 600, cor: "#fffaf5", lado: "center", cabe: 112 }); q.restore(); }
    if (n) { const v = valorEm(i, t); I.numero(q, v, 28, y0 + 55, 67.5, C.tinta, v - valorEm(i, t - 1 / 60), { antes: n.antes, casas: n.casas, depois: n.depois, maior: Math.max(n.valor, n.de), cabe: 337 }); }
  };
  /** O fundo do pote, em pontos da tela: sem botões embaixo, ele desce. */
  const pe = cenas.map(c => (c.jeito === "chove" ? (c.itens?.length ? 554.5 : 604) : c.jeito === "cresce" ? 640 : 0));
  /** quantas fichas caem no pote de cada `chove` */
  const caemNo = cenas.map(c => (c.jeito === "chove" ? fichasDe(c.numero, FICHAS) : 0));
  const colunas = cenas.map((c, i) => {
    if (c.jeito !== "cresce") return null;
    const itens = c.itens!, n = itens.length, passo = Math.min(98, 294 / (n - 1)), xs = itens.map((_, j) => 197 + (j - (n - 1) / 2) * passo), fim = colunasDe(itens, 26), antes = cenas[i - 1]?.jeito === "chove" ? reparte(caemNo[i - 1]!, fim) : fim.map(() => 0);
    const caem = fim.flatMap((k, col) => Array.from({ length: k - antes[col]! }, (_, j) => ({ c: col, j: antes[col]! + j, T: chuvas[i]!.ini + 0.42 * Math.pow(j / Math.max(1, 25), 0.72) + 0.012 * acaso(col + j * 7) })));
    return { xs, fim, antes, caem, maior: fim.lastIndexOf(Math.max(...fim)) };
  });
  const pilhas = cenas.map((c, i) => (c.jeito === "chove" ? chuva(caemNo[i]!, pe[i]) : null));
  const daLinha = (x: NonNullable<CenaDaViagem["itens"]>[number], nova = false): I.Linha => ({ icone: x.icone ?? "", nome: x.texto ?? "", valor: x.valor ?? "", nova });

  const pintaCena = (i: number, t: number, a: number) => {
    const c = cenas[i]!, f = (t - c.em) * 60, itens = c.itens ?? [];
    q.save(); q.globalAlpha = a;
    if (c.jeito === "chove") {
      const f0 = (t - chuvas[i]!.ini) * 60, y1 = pe[i]! + 4.5, sobe = abreComFicha(cenas, i) ? f0 : 99;
      I.pote(q, 62, y1 - 62); I.pontilhado(q, [186, 256, 326, 396, 466].filter(y => y < y1 - 30), 0.8 * (1 - suave(f0 / 40)));
      for (let k = 0; k < caemNo[i]!; k++) { const m = pilhas[i]!(k, f0); if (!m) continue; q.save(); q.beginPath(); q.rect(0, 30, 393, 700); q.clip(); q.globalAlpha = 0.5 * a; q.shadowBlur = 9 * K; q.shadowOffsetX = 1000 * K; q.shadowOffsetY = 5 * K; q.shadowColor = "rgba(110,80,60,.7)"; q.fillStyle = "#000"; q.beginPath(); q.arc(m.x - 1000, m.y, 23.5, 0, 7); q.fill(); q.restore(); }
      q.globalAlpha = a * suave((sobe - 14) / 10);
      if (c.rotulo) I.texto(q, c.rotulo, 27, y1 + 37, { t: 17.5, p: 450, cor: C.cinza, cabe: c.selo ? 220 : 330 });
      const n = numeros[i]; if (n) { const v = valorEm(i, t); I.numero(q, v, 27, y1 + 89, 62, C.tinta, v - valorEm(i, t - 1 / 60), { antes: n.antes, casas: n.casas, depois: n.depois, maior: n.valor, cabe: 339 }); }
      const p = sai((f0 - 58) / 14, 4); if (p > 0 && c.selo) { q.save(); q.globalAlpha *= p; q.translate(306, y1 + 39); q.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p); q.translate(-306, -y1 - 39); I.caixa(q, 246, y1 + 22, 120, 33, 16.5, C.rosa); I.texto(q, c.selo, 306, y1 + 38.5, { t: 16, p: 600, cor: C.forte, lado: "center", cabe: 102 }); q.restore(); }
      itens.slice(0, 2).forEach((x, j) => {
        const l = itens.length > 1 ? 163.5 : 341, x0 = 26 + j * 178, cor = j ? C.tinta : "#fffaf7";
        I.caixa(q, x0, 701, l, 52, 26, j ? C.rosa : C.tinta, j ? undefined : [12, 4, "rgba(40,20,30,.25)"]);
        if (x.icone) I.icone(q, x.icone, x0 + 30, 727, 21, cor, 2.2);
        I.texto(q, x.texto ?? "", x0 + l / 2 + (x.icone ? 12 : 0), 727, { t: 18.5, p: 600, cor, lado: "center", cabe: l - (x.icone ? 76 : 36) });
      });
    }
    if (c.jeito === "cresce") {
      q.translate(0, 10 * (1 - a));
      const cols = colunas[i]!, topo = c.numero ? 210 : c.rotulo ? 136 : 72;
      cabecalho(i, t, 100, true);
      I.cartaoBranco(q, 14, topo, 366, 738 - topo, 34);
      const de = chuvas[i]!.ini - c.em;
      cols.xs.forEach((x, j) => {
        const p = suave((f - (cols.antes[j] ? 30 : de * 60) - j * 3) / 9); if (p > 0 && cols.fim[j]) { q.save(); q.globalAlpha = 0.55 * p * a; q.shadowBlur = 12 * K; q.shadowOffsetX = 1000 * K; q.shadowOffsetY = 5 * K; q.shadowColor = "rgba(110,70,60,.8)"; q.fillStyle = "#000"; q.beginPath(); q.arc(x - 1000, pe[i]!, 26, 0, 7); q.fill(); q.restore(); }
        const forte = j === cols.maior; I.texto(q, itens[j]!.texto ?? "", x, pe[i]! + 52, { t: 18, p: forte ? 640 : 480, cor: forte ? C.forte : C.cinza, lado: "center", cabe: 294 / (cols.xs.length - 1) - 6 });
      });
    }
    if (c.jeito === "lista") {
      const topo = c.numero ? 213.5 : c.rotulo ? 142 : 84; cabecalho(i, t, 99, true);
      const passo = Math.min(104, (742 - topo) / itens.length), espera = prende((fimDe(i) - c.em - 1.3) / Math.max(1, itens.length - 1), 0.16, 0.5);
      I.pilhaDeLinhas(q, itens.map((x, j) => ({ ...daLinha(x, true), p: sai((t - c.em - 0.45 - j * espera) / 0.34, 3) })), topo, passo, C);
    }
    if (c.jeito === "encosta") {
      cabecalho(i, t, 99, true);
      const ts = toques[i]!, feitos = ts.filter(k => t >= k).length;
      const linhas = itens.slice(0, feitos).reverse().map(x => daLinha(x, true));
      I.lista(q, linhas, feitos ? sai((t - ts[feitos - 1]!) / 0.22, 3) : 1, 213.5, C);
      const ondas = ts.flatMap(k => [0, 4].map(at => { const n = (t - k) * 60 - at; return { r: 215 * (1 - Math.exp(-Math.max(0, n) / 5.2)), a: n <= 0 ? 0 : 0.62 * (1 - prende(n / 22)) }; })).filter(o => o.a > 0);
      I.vaga(q, ondas, C.forte, C.rosa);
    }
    q.restore();
  };
  const ordemDoCelular = cenas.map((c, i) => (noCelular(c.jeito) ? cenas.slice(0, i).filter(x => noCelular(x.jeito)).length : -1));
  /** A cena que o celular mostra em `t` (a última de celular que já começou, ou a que vem chegando). */
  const naFrente = (t: number) => { let a = -1; cenas.forEach((c, i) => { if (noCelular(c.jeito) && (t >= c.em - (noCelular(cenas[i - 1]?.jeito) ? 0 : 0.5) || a < 0)) a = i; }); return a; };
  let pintado = -1e9;
  const pintaTela = (t: number) => {
    // (uma vez por quadro de 60, não por pose do borrão)
    const f = Math.floor(t * 60 + 1e-3); if (f === pintado) return; pintado = f; t = f / 60;
    const i = naFrente(t), c = cenas[i]!, vem = noCelular(cenas[i - 1]?.jeito), v = vem ? suave((t - c.em - 0.08) / 0.18) : 1;
    q.setTransform(K, 0, 0, K, 0, 0); q.globalAlpha = 1;
    I.fundoDaTela(q, C); I.barraDeCima(q, C);
    if (vem && t - c.em < 0.12) pintaCena(i - 1, t, 1 - suave((t - c.em + 0.03) / 0.15));
    if (v > 0) pintaCena(i, t, v);
    const n = ordemDoCelular[i]!; I.abas(q, vem ? prende(n - 1 + suave((t - c.em) / 0.2), 0, 3) : Math.min(3, n), C);
    // a ilha: abre para a ficha entrar e as outras saírem; e abre com o recado
    let l = 91, alto = 33, recado: { de: string; ate: string; a: number } | undefined;
    if (c.jeito === "chove") { const f0 = (t - chuvas[i]!.ini) * 60; l += 82 * (abreComFicha(cenas, i) ? sai(((t - c.em) * 60 - 1) / 11, 3) : sai((f0 + 14) / 11, 3)) * (1 - vai((f0 - 60) / 17)); }
    else if (c.aviso) {
      const ts = c.jeito === "encosta" ? toques[i]! : [c.em + (c.jeito === "lista" ? 0.9 : 1.2)], k = ts.filter(x => t >= x - 0.04).length - 1;
      if (k >= 0) { const ab = sai((t - ts[0]! + 0.04) / 0.13, 3); l += (c.itens?.[k]?.valor && c.jeito === "encosta" ? 115 : 150) * ab; alto += 7 * ab; recado = { de: c.aviso, ate: c.jeito === "encosta" ? c.itens?.[k]?.valor ?? "" : "", a: suave((t - ts[k]! - 0.08) / 0.09) * (k < ts.length - 1 ? 1 - suave((t - ts[k + 1]! + 0.04) / 0.08) : 1) }; }
    }
    I.ilha(q, l, alto, C, recado);
    mapa.needsUpdate = true;
  };

  /* as fichas */
  const tons = tonsDe(T.metal), grande = moeda(cunho, tons), miuda = moeda(cunho, tons, true, ESP / RAIO);
  const labio = new Plane(new Vector3(0, 1, 0), 1e6), meio = new Plane(new Vector3(0, 1, 0), 1e6);
  for (const p of grande.partes) p.mat.clippingPlanes = [labio];
  for (const p of miuda.partes) p.mat.clippingPlanes = [meio];
  /** o plano que passa pelo olho e por uma linha deitada da tela: `lado` 1 deixa o que está acima dela */
  const noCorpo = (x: number, y: number, z = 0.006) => { const [a, b] = naTela(x, y); return ap.grupo.localToWorld(new Vector3(a, b, z)); };
  const corta = (p: Plane, y: number, lado: 1 | -1) => { ap.grupo.updateMatrixWorld(true); const A = noCorpo(40, y), B = noCorpo(350, y), c = noCorpo(40, y - 78), n = A.clone().cross(B).normalize(); if (Math.sign(n.dot(c)) !== lado) n.negate(); p.set(n, 0); };
  const solta = (p: Plane) => p.set(new Vector3(0, 1, 0), 1e6);
  const heroi = umaMoeda(grande); g.add(heroi);
  const sobra = Math.max(1, ...colunas.map(c => c?.caem.length ?? 0)), muitas = moedas(miuda, FICHAS + sobra); ap.grupo.add(muitas.grupo);
  // cada ficha do pote vai para uma coluna: as da esquerda enchem a primeira, e as de baixo saem antes
  const voos = cenas.map((c, i) => {
    if (c.jeito !== "cresce" || !pilhas[i - 1]) return null;
    const alvo = Array.from({ length: caemNo[i - 1]! }, (_, k) => pilhas[i - 1]!(k, 1e4)!), ordem = alvo.map((p, k) => ({ k, v: pe[i - 1]! - p.y + p.x * 0.28 })).sort((a, b) => a.v - b.v).map(o => o.k), vagas = colunas[i]!.antes.flatMap((n, col) => Array.from({ length: n }, (_, j) => ({ c: col, j })));
    return alvo.map((p, k) => ({ k, x: p.x })).sort((a, b) => a.x - b.x).map((p, n) => ({ i: p.k, k: ordem.indexOf(p.k), ...(vagas[n] ?? { c: -1, j: 0 }) }));
  });
  const X = new Matrix4(), P = new Vector3(), Qt = new Quaternion(), E3 = new Euler(), Es = new Vector3();
  const some = () => X.makeScale(0, 0, 0), fixa = (i: number, k = 1) => muitas.poe(i, X.compose(P, Qt.setFromEuler(E3), Es.setScalar(RAIO * k)));
  const topoDe = (i: number) => { const c = colunas[i]!, [x, y] = naTela(c.xs[c.maior]!, pe[i]!); return new Vector3(x, y, 0.008 + (c.fim[c.maior]! - 0.5) * ESP); };
  /** As fichas da cena `i` em `t`; `encolhe` (1 a 0) é a cena que já foi. */
  const poeFichasDe = (i: number, t: number, encolhe: number, pote: boolean, colu: boolean) => {
    const c = cenas[i]!, cols = colunas[i], voo = voos[i], f = (t - c.em) * 60 + 163;
    if (c.jeito === "chove" && pote) for (let k = 0; k < caemNo[i]!; k++) {
      const m = pilhas[i]!(k, (t - chuvas[i]!.ini) * 60); if (!m) continue;
      const [x, y] = naTela(m.x, m.y); P.set(x, y, 0.012 + ESP / 2); E3.set(0, 0, m.g); fixa(k, encolhe);
    }
    if (!cols) return;
    const y1 = pe[i]!;
    if (voo && pote) for (const v of voo) {
      const m = pilhas[i - 1]!(v.i, Math.min((t - chuvas[i - 1]!.ini) * 60, 1e4))!, ini = 163 + v.k * 0.36;
      const [x0, y0] = naTela(m.x, m.y), z0 = 0.012 + ESP / 2;
      if (v.c < 0) { P.set(x0, y0, z0); E3.set(0, 0, m.g); fixa(v.i, encolhe * (1 - suave((f - ini) / 10))); continue; }
      const cai0 = 191 + 1.6 * v.c + 0.5 * v.j, fim = 199.5 + 3.4 * v.c + 0.62 * v.j, [xf, yf] = naTela(cols.xs[v.c]!, y1), z1 = 0.008 + (v.j + 0.5) * ESP;
      if (f <= ini) { E3.set(0, 0, m.g); P.set(x0, y0, z0); }
      else if (f >= fim) { E3.set(0, 0, 0); P.set(xf, yf, z1); }
      else {
        const paira = 0.12 + 0.008 * v.c + v.j * (0.011 + 0.043 * suave((f - 184) / 13)), l = vai((f - ini - 4) / (187 + v.c * 0.8 - ini - 4), 2.4), alto = suave((f - ini) / (190 - ini)), cai = Math.pow(prende((f - cai0) / (fim - cai0)), 1.8);
        const solto = (1 - l) * l * 4, z = z0 + 0.05 * suave((f - ini) / 6), yb = naTela(0, 405)[1], ym = y0 + (yb - y0) * suave((f - ini - 3) / (185 - ini - 3));
        P.set(x0 + (xf - x0) * l + 0.05 * (acaso(v.i + 3) - 0.5) * solto + (0.09 + 0.01 * v.c) * suave((f - 175) / 8) * (1 - suave((f - 191 - v.c * 1.5) / 8)), ym + (yf - ym) * suave((f - 185 - v.c * 0.4) / 12) + 0.03 * (acaso(v.i + 13) - 0.5) * solto, z + (z1 + paira - z) * alto - paira * cai * alto);
        const gira = suave((f - ini) / (196 + v.c + v.j * 0.9 - ini)); E3.set((acaso(v.i) < 0.75 ? -1 : 1) * gira * (v.j > 5 ? 2 : 1) * Math.PI * 2, 0.9 * (acaso(v.i + 9) - 0.5) * Math.sin(Math.PI * gira) * 2, m.g * (1 - gira));
      }
      fixa(v.i, encolhe);
    }
    if (colu) cols.caem.forEach((v, k) => {
      const [x, y] = naTela(cols.xs[v.c]!, y1), h = Math.max(0, 9.3 * (v.T - t)); if (h > 6) return;
      const solto = prende(h / 0.8);
      P.set(x + 0.012 * (acaso(k + 40) - 0.5) * solto, y + 0.012 * (acaso(k + 70) - 0.5) * solto, 0.008 + (v.j + 0.5) * ESP + h); E3.set(0.3 * (acaso(k) - 0.5) * solto, 0.3 * (acaso(k + 5) - 0.5) * solto, 0); fixa(FICHAS + k, encolhe);
    });
    // a de cima da coluna mais alta é a que segue viagem
    const vaiEmbora = cenas[i + 1] && !noCelular(cenas[i + 1]!.jeito) && t >= fimDe(i) - 0.24;
    if (vaiEmbora) { const alta = cols.caem.findIndex(v => v.c === cols.maior && v.j === cols.fim[cols.maior]! - 1); if (alta >= 0) muitas.poe(FICHAS + alta, some()); }
  };
  const poeFichas = (t: number) => {
    const i = naFrente(t), c = cenas[i]!; for (let k = 0; k < FICHAS + sobra; k++) muitas.poe(k, some());
    const antes = noCelular(cenas[i - 1]?.jeito) ? i - 1 : -1, p = 1 - suave((t - c.em + 0.02) / 0.2);
    // (as do pote que seguem para as colunas não somem: são as mesmas)
    if (antes >= 0 && p > 0) poeFichasDe(antes, Math.min(t, c.em), p, !voos[i], true);
    poeFichasDe(i, t, 1, true, !(antes >= 0 && p > 0 && colunas[antes]));
    muitas.fim();
  };

  /* o globo */
  const temGlobo = tem("viaja"), gl = temGlobo ? globoDePontos(terraDe(mundo as never), { base: mistura(T.morno, "#d8cfc4", 0.6), de: T.marca, ate: T.acento, onda: mistura(T.marca, T.acento, 0.5) }) : null;
  if (gl) g.add(gl.grupo);
  const centroG = emPe ? [W / 2, 600 * ky] : [680 + px0 * 0.72, 268], raioG = (emPe ? 208 : 188) * kt;
  const viagens = cenas.map((c, i) => {
    if (c.jeito !== "viaja" || !gl) return null;
    const L = c.itens!, v = L.map(x => naEsfera(x.lat!, x.lon!)), n = L.length, passa = paradasDe(n, c.em, fimDe(i), i === cenas.length - 1);
    // o lugar fica de lado e no alto da bola, nunca no meio: sobra curva para ver o caminho
    const olha = L.map((x, j) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (n < 2 ? 12 : -22 + (44 * j) / (n - 1)) * RAD).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), prende(x.lat! * 0.5, -20, 26) * RAD)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -(x.lon! + (n < 2 ? -10 : 9 - (20 * j) / (n - 1))) * RAD)));
    const pernas = v.slice(1).map((b, j) => {
      const a = v[j]!, ang = Math.max(0.02, a.angleTo(b)), alto = 0.03 + 0.09 * Math.min(1, ang / 1.2);
      const em = (p: number, h = alto) => a.clone().multiplyScalar(Math.sin((1 - p) * ang) / Math.sin(ang)).addScaledVector(b, Math.sin(p * ang) / Math.sin(ang)).normalize().multiplyScalar(1.006 + h * Math.pow(Math.sin(Math.PI * p), 0.8));
      const arco = fio(Array.from({ length: 90 }, (_, k) => em(k / 89)), 0.0085, T.acento), rastro = fio(Array.from({ length: 90 }, (_, k) => em(k / 89, 0)), 0.005, mistura(T.cinza, T.morno, 0.5), 0.35);
      gl.grupo.add(rastro, arco); return { em, arco, rastro };
    });
    return { v, passa, olha, pernas };
  });
  const sombra = new Mesh(new PlaneGeometry(1, 1), folha(tela2d(128, 128, z => { const r = z.createRadialGradient(64, 64, 8, 64, 64, 60); r.addColorStop(0, "rgba(100,80,85,.42)"); r.addColorStop(0.55, "rgba(110,90,95,.26)"); r.addColorStop(1, "rgba(110,90,95,0)"); z.fillStyle = r; z.fillRect(0, 0, 128, 128); }))); gl?.grupo.add(sombra);
  /** Entre que lugares a ficha está, e quanto já andou. */
  const pernaEm = (i: number, t: number) => { const { passa } = viagens[i]!; let j = 0; while (j < passa.length - 1 && t >= passa[j]!.sai) j++; return j ? { j: j - 1, p: vai((t - passa[j - 1]!.sai) / (passa[j]!.chega - passa[j - 1]!.sai), 2.2) } : { j: 0, p: 0 }; };
  const saiDeLado = (i: number, t: number) => (noCelular(cenas[i + 1]?.jeito) && !abreComFicha(cenas, i + 1) ? (VARRE((t - fimDe(i)) * 60)[0]! * W) / 960 : 0);
  const caiFora = (i: number, t: number) => (cenas[i + 1] && !(noCelular(cenas[i + 1]!.jeito) && !abreComFicha(cenas, i + 1)) ? 1.4 * H * Math.pow(prende((t - fimDe(i) + 0.3) / 0.5), 2.2) : 0);
  const poeGlobo = (i: number, t: number) => {
    const c = cenas[i]!, z = viagens[i]!, f = (t - c.em) * 60, { j, p } = pernaEm(i, t);
    const x = centroG[0]! + saiDeLado(i, t), y = centroG[1]! + DESCE(i ? f : f + 22)[0]! * (H / 540) + caiFora(i, t), r = raioG * (1 + 0.075 * suave((t - c.em) / Math.max(1, fimDe(i) - c.em)));
    poe(gl!.grupo, x, y, r * 0.985 * Math.sqrt(1 - (r / FOCO) ** 2), 7, 0, 0, 0);
    gl!.grupo.quaternion.copy(z.olha[j]!); if (z.olha[j + 1]) gl!.grupo.quaternion.slerp(z.olha[j + 1]!, suave(p)); gl!.grupo.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (0.06 * (t - c.em) - 0.5 * Math.exp(-Math.max(0, f) / 14))));
    gl!.grupo.updateMatrixWorld(true);
    gl!.u.centro.value.copy(gl!.grupo.position); gl!.u.raio.value = gl!.grupo.scale.x; gl!.u.foi.value = (-0.5 * saiDeLado(i, t)) / r;
    viagens.forEach((o, k) => o?.pernas.forEach((e, n) => { const a = k !== i ? 0 : n < j ? 1 : n === j ? p : 0; for (const m of [e.arco, e.rastro]) { m.visible = a > 0; m.material.uniforms.ate!.value = a; } }));
    // a onda de quem acabou de sair, e a de quem acabou de chegar
    const onda = (k: number, lugar: number, desde: number) => { const n = (t - desde) * 60; gl!.u.onda.value[k]!.copy(z.v[lugar]!); return [n * 0.027, 0.75 * prende((n + 1) / 5) * (1 - prende((n - 9) / 20))] as const; };
    const a = onda(0, j, z.passa[j]!.chega), u = Math.min(j + 1, z.v.length - 1), b = onda(1, u, u === j ? 1e9 : z.passa[u]!.chega + 0.04);
    gl!.u.anda.value.set(a[0], b[0]); gl!.u.forca.value.set(a[1], Math.max(0, b[1]));
  };
  /** Onde a ficha está na viagem, em px. */
  const rFicha = (emPe ? 46 : 43) * kt;
  const fichaNoGlobo = (i: number, t: number): Ficha => {
    const z = viagens[i]!, { j, p } = pernaEm(i, t), e = z.pernas[j], w = gl!.grupo.localToWorld((e ? e.em(p) : z.v[0]!.clone()).multiplyScalar(1.03)), [x, y] = naImagem(w), v = z.passa, ult = v.at(-1)!.chega;
    const pousou = 1 - Math.exp(-Math.max(0, t - (p >= 1 || !e ? (e ? v[j + 1]!.chega : v[0]!.chega) : 1e9)) * 5);
    return [x, y - 12, rFicha * (t > ult ? 1.08 : 1), -360 * (j + p) - 25 * pousou, 14 * Math.sin(Math.PI * p), 26 * Math.sin(Math.PI * 2 * p)];
  };

  /* o cartão */
  const cc = cenas.find(c => c.jeito === "encosta"), LC = 362, AC = 228;
  const arte = (verso: boolean) => tela2d(1448, 910, z => {
    z.scale(4, 4); I.comLetra(z, familia);
    const d = z.createLinearGradient(0, 0, 330, 260); [T.escura, mistura(T.escura, T.marca, 0.6), T.marca, mistura(T.marca, T.acento, 0.4), mistura(T.marca, T.acento, 0.75)].forEach((c, i) => d.addColorStop([0, 0.32, 0.6, 0.85, 1][i]!, c)); z.fillStyle = d; z.fillRect(0, 0, LC, AC);
    z.strokeStyle = "rgba(255,255,255,.05)"; z.lineWidth = 1; for (let i = 0; i < 26; i++) { z.beginPath(); z.arc(300, 300, 40 + i * 13, 0, 7); z.stroke(); }
    const claro = mistura("#ffffff", T.acento, 0.12);
    if (verso) { if (cc?.chip) { z.fillStyle = "rgba(10,4,8,.82)"; z.fillRect(0, 26, LC, 46); I.caixa(z, 22, 96, 205, 38, 4, claro); } else pintaCunho(z, LC / 2, AC / 2, 80, claro); return; }
    pintaCunho(z, 48, 44, 30, claro); I.texto(z, nome, 84, 44, { t: 26, p: 600, cor: claro, junta: -0.03, cabe: cc?.chip ? 200 : 254 });
    if (cc?.chip) {
      z.strokeStyle = claro; z.lineWidth = 2.2; z.lineCap = "round"; [5, 11, 17, 23].forEach(r => { z.beginPath(); z.arc(308, 42, r, -0.72, 0.72); z.stroke(); });
      I.caixa(z, 26, 88, 58, 45, 8, I.degrade(z, 26, 88, 58, 45, "#f3cd84", "#cf9440")); z.strokeStyle = "rgba(120,72,20,.6)"; z.lineWidth = 1.1; z.beginPath(); z.roundRect(45, 98, 20, 25, 5); z.moveTo(26, 103); z.lineTo(45, 103); z.moveTo(26, 118); z.lineTo(45, 118); z.moveTo(65, 103); z.lineTo(84, 103); z.moveTo(65, 118); z.lineTo(84, 118); z.stroke();
    }
    if (cc?.cartao) I.texto(z, cc.cartao, 26, 187, { t: 24, p: 600, cor: claro, junta: -0.025, cabe: 310 });
  });
  const ct = cc ? cartao(arte(false), arte(true), T.escura) : null; if (ct) g.add(ct.grupo);
  const encostaEm = (t: number) => { let a = -1; cenas.forEach((c, i) => { if (c.jeito === "encosta" && t >= c.em - 0.5 && t < fimDe(i) + (cenas[i + 1] ? 0.3 : 9)) a = i; }); return a; };
  /** Onde o cartão solto fica, e para onde ele vai quando a cena acaba. */
  const cartaoEm = (i: number, t: number): { v: number[]; e: number; some: boolean } => {
    const c = cenas[i]!, prox = cenas[i + 1], fim = fimDe(i), P0 = trechos.length ? poseEm(t)! : [0, 0, 0, 0, 0, 0], px = Math.exp(P0[5]!), k = px / 215, n = (t - fim) * 60;
    const nela = noCelular(cenas[i - 1]?.jeito) ? 0.62 : 0.52, e = suave((t - c.em - nela) / 0.24), toca = toques[i]!.reduce((a, q2) => a + Math.exp(-(((t - q2) / 0.1) ** 2)), 0);
    const boia = Math.sin((t - c.em) * 2.1), base = [P0[3]! - 103 * k + 9 * toca * k, P0[4]! + 124 * k + 2.4 * boia * k, 244 * k * (1 - 0.018 * toca), -3, 9 - 3 * toca, 4 + 0.6 * boia];
    const viraFicha = prox && !(noCelular(prox.jeito) && !abreComFicha(cenas, i + 1));
    if (viraFicha && n > -35) { const para = fichaParada(i + 1, fim + 0.04), p = suave((n + 35) / 38); return { v: [cartaoSai[i]![0]! + (para[0] - cartaoSai[i]![0]!) * p, cartaoSai[i]![1]! + (para[1] - cartaoSai[i]![1]!) * p, 244 * k * (1 + 0.1 * p), -3 + 3 * p, VIRA(n)[0]!, 4 * (1 - p)], e: 1, some: n > 2 }; }
    if (prox && !viraFicha && n > -14) { base[1]! += H * 0.9 * Math.pow(prende((n + 14) / 24), 2); base[5]! -= 14 * prende((n + 14) / 24); return { v: base, e, some: n > 12 }; }
    return { v: base, e, some: false };
  };
  const poeEm = (t: number) => trechos.find(k => t >= k.de && t <= k.ate);
  /** A pose do celular em `t`; com ele fora do quadro, a última que teve. */
  const poseEm = (t: number) => { const k = poeEm(t) ?? [...trechos].reverse().find(x => x.ate <= t); return k?.pose(Math.min(t, k.ate)) ?? null; };

  /* os textos: letra por letra, no tamanho que cabe em até três linhas */
  const chapa2 = new Group(); chapa2.position.z = -3; chapa2.scale.setScalar(3 / FOCO); g.add(chapa2);
  const regua = document.createElement("canvas").getContext("2d")!;
  const mede = (s: string, t: number, p = 700, junta = -0.055) => { regua.font = `${p} ${t}px "${familia}", Inter, sans-serif`; regua.letterSpacing = `${junta * t}px`; return regua.measureText(s).width; };
  const degrade = [mistura(T.marca, "#1a0510", 0.34), T.marca, mistura(T.marca, T.acento, 0.55), T.acento];
  type Palavra = { s: string; cor: boolean };
  const quebra = (ps: Palavra[], cabe: number, tetos: number[]) => {
    let melhor = { t: 0, linhas: [ps] }, nota = 0;
    const tenta = (linhas: Palavra[][]) => { const teto = tetos[linhas.length - 1]!, t = Math.min(teto, (teto * cabe) / Math.max(...linhas.map(l => mede(l.map(p => p.s).join(" "), teto)))), junto = linhas.length > 1 && linhas.every(l => l.every(p => p.cor === l[0]!.cor)) ? 1.02 : 1;
      // menos linhas ganham no empate, e um "O" nunca fica sozinho numa delas
      const vale = t * junto * [1.12, 1.06, 1][linhas.length - 1]! * (linhas.length > 1 && linhas.some(l => l.map(p => p.s).join(" ").length < 3) ? 0.8 : 1); if (vale > nota) { nota = vale; melhor = { t, linhas }; } };
    tenta([ps]); for (let a = 1; a < ps.length; a++) { tenta([ps.slice(0, a), ps.slice(a)]); for (let b = a + 1; b < ps.length; b++) tenta([ps.slice(0, a), ps.slice(a, b), ps.slice(b)]); }
    return melhor;
  };
  const emLinhas = (s: string, t: number, cabe: number) => { const r: string[] = []; for (const p of s.split(/\s+/)) { const u = r.at(-1); if (u !== undefined && mede(`${u} ${p}`, t, 480, -0.045) <= cabe) r[r.length - 1] = `${u} ${p}`; else r.push(p); } return r; };
  const nomeDe = (c: CenaDaViagem) => { const T2 = emPe ? 92 : 106, ps = palavras(c), l = mede(ps.map(p => p.s).join(" "), T2), rN = (emPe ? 104 : 84) * kt, vao = 36, cabe = emPe ? W - 96 : W - 150 - 2 * rN - vao, t = Math.min(T2, (T2 * cabe) / l), lN = (l * t) / T2; return { t, lN, rN, x: emPe ? (W - lN) / 2 : (W - 2 * rN - vao - lN) / 2 + 2 * rN + vao, xF: emPe ? W / 2 : (W - 2 * rN - vao - lN) / 2 + rN, yF: emPe ? H * 0.4 : H / 2, y: emPe ? H * 0.4 + rN + 48 + t : H / 2 + t * 0.3 - (c.linha ? 9 : 0) }; };
  const palavras = (c: CenaDaViagem): Palavra[] => [...(c.palavra ?? "").split(/\s+/).filter(Boolean).map(s => ({ s, cor: false })), ...(c.destaque ?? "").split(/\s+/).filter(Boolean).map(s => ({ s, cor: true }))];
  const falas = cenas.map((c, i) => {
    const gr = new Group(); chapa2.add(gr);
    const ps = palavras(c), assina = c.jeito === "assina", x0 = emPe ? 44 : 76, cabe = emPe ? W - 2 * x0 : (c.jeito === "cresce" ? 392 : c.jeito === "viaja" ? 384 : 452) + px0 * 0.5, ts = emPe ? 26 * Math.min(1, 0.6 + 0.4 * ky) : 21.9;
    const em = c.em + (assina ? 0.42 : abreComFicha(cenas, i) ? ENTRADA + 0.05 : !i ? 0.12 : c.jeito === "viaja" ? 0.18 : 0.26);
    const { t, linhas } = assina ? { t: nomeDe(c).t, linhas: [ps] } : quebra(ps, cabe, emPe ? [112, 92, 72].map(v => v * Math.min(1, 0.33 + 0.67 * ky)) : [109, 84, 64]);
    const passo = t * 0.98, alto = (linhas.length - 1) * passo, sub = c.linha ? emLinhas(c.linha, ts, assina && !emPe ? W - 60 - nomeDe(c).x : cabe) : [];
    const yB = assina ? nomeDe(c).y : emPe ? 190 * ky - alto / 2 + 0.3 * t - (sub.length - 1) * 14 : H / 2 + 8 - alto / 2 - (c.jeito === "encosta" ? 38 : 0) - (sub.length > 1 ? 12 : 0);
    let letras = 0; const partes: { p: ReturnType<typeof titulo>; em: number }[] = [];
    linhas.forEach((l, n) => {
      if (!l.length) return;
      const tr: Trecho[] = []; l.forEach((p, k) => { const cor = p.cor ? degrade : T.tinta, u = tr.at(-1), s = p.s + (k < l.length - 1 ? " " : ""); if (u && u.cor === cor) u.s += s; else tr.push({ s, cor }); });
      const p = titulo(tr, { t, familia, p: 700, junta: -0.055, passo: assina ? 3.2 : Math.min(2.35, 26 / Math.max(1, ps.reduce((a, b) => a + b.s.length, 0))), dura: 26, sobe: assina ? 0 : 0.4 * t, corre: assina ? 34 : 0, foco: 10 });
      p.grupo.position.set(assina ? nomeDe(c).x : x0, -(yB + n * passo), 0); gr.add(p.grupo); partes.push({ p, em: em + (letras * 2.1) / 60 }); letras += l.reduce((a, b) => a + b.s.length, 0);
    });
    let n0 = 0; const emSub = em + Math.min(0.62, 0.16 + letras * 0.035);
    sub.forEach((s, n) => { const p = titulo([{ s, cor: T.cinza }], { t: ts, familia, p: 480, junta: -0.045, por: "palavra", passo: 3.4, dura: 19, sobe: 7, foco: 6, nitidez: 4 }), lS = mede(s, ts, 480, -0.045); p.grupo.position.set(assina ? (emPe ? (W - lS) / 2 : nomeDe(c).x + 4) : x0 + 3, -(yB + alto + (assina ? 47 : 44) * (ts / 21.9) + n * ts * 1.3), 0); gr.add(p.grupo); partes.push({ p, em: emSub + (n0 * 3.4) / 60 }); n0 += s.split(" ").length; });
    const prox = cenas[i + 1], desce = prox && c.jeito !== "encosta" && noCelular(c.jeito) && !noCelular(prox.jeito) && prox.jeito !== "assina", gira = prox && c.jeito === "encosta" && !noCelular(prox.jeito), tarde = prox && !noCelular(c.jeito) && noCelular(prox.jeito) && !abreComFicha(cenas, i + 1);
    return (t2: number) => {
      const n = prox ? (t2 - prox.em) * 60 + (gira ? 34 : tarde ? 21 : 9) : -99, fora = n > (desce ? 12 : 16); gr.visible = t2 > em && !fora; if (!gr.visible) return [0, 0];
      const [d, a, fo] = (desce ? PARA_BAIXO(n) : PARA_O_LADO(n)) as [number, number, number]; gr.position.set((desce ? 0 : d) - W / 2, H / 2 - (desce ? d : 0), 0); partes.forEach(x => x.p.poe((t2 - x.em) * 60, a, fo)); return [desce ? 0 : d, desce ? d : 0];
    };
  });

  /* as etiquetas dos lugares */
  const etiqueta = (l: number, a: number, pinta: (z: CanvasRenderingContext2D) => void) => { const m = 30, t = tela2d((l + 2 * m) * 4, (a + 2 * m) * 4, z => { z.scale(4, 4); z.translate(m, m); I.comLetra(z, familia); I.caixa(z, 0, 0, l, a, a / 2, "#fefdfc", [16, 6, "rgba(90,60,70,.28)"]); pinta(z); }), mat = folha(t); mat.depthTest = false; const x = new Mesh(new PlaneGeometry(l + 2 * m, a + 2 * m), mat); x.renderOrder = 40; x.visible = false; chapa2.add(x); return { x, mat, l }; };
  const ke = emPe ? 1.16 : 1;
  const placas = cenas.map(c => (c.jeito !== "viaja" ? null : c.itens!.map((x, j) => {
    const ultima = j === c.itens!.length - 1, grandeE = ultima && !!c.aviso; if (!x.texto && !grandeE) return null;
    if (!grandeE) { const l = Math.min(230, mede(x.texto!, 17, 640, -0.03) + 44); return { ...etiqueta(l, 34, z => { z.fillStyle = T.marca; z.beginPath(); z.arc(17, 17, 4.6, 0, 7); z.fill(); I.texto(z, x.texto!, 28, 17, { t: 17, p: 640, cor: T.tinta, junta: -0.03, cabe: 188 }); }), grandeE }; }
    const l = Math.min(300, Math.max(mede(c.aviso!, 18.6, 700, -0.04), mede(x.texto ?? "", 14.5, 480, -0.03)) + 104);
    return { ...etiqueta(l, 58, z => {
      z.fillStyle = I.degrade(z, 9, 9, 40, 40, T.marca, T.acento); z.beginPath(); z.arc(28.5, 28.5, 19.7, 0, 7); z.fill(); I.icone(z, x.icone ?? "pin", 28.5, 28.5, 21, "#fffaf5", 2.2);
      I.texto(z, c.aviso!, 57, x.texto ? 19.5 : 29, { t: 18.6, p: 700, cor: T.tinta, junta: -0.04, cabe: l - 100 }); if (x.texto) I.texto(z, x.texto, 57, 40.5, { t: 14.5, p: 480, cor: T.cinza, junta: -0.03, cabe: l - 100 });
      z.fillStyle = I.degrade(z, l - 38, 17, 24, 24, T.marca, T.acento); z.beginPath(); z.arc(l - 26, 29, 11.5, 0, 7); z.fill(); I.icone(z, "ok", l - 26, 29, 15, "#fff", 2.9);
    }), grandeE };
  })));
  const poePlacas = (t: number, i: number) => placas.forEach((ps, k) => ps?.forEach((e, j) => {
    if (!e) return; e.x.visible = false; if (k !== i) return;
    const z = viagens[k]!, n = z.passa.length, chega = z.passa[j]!.chega + (e.grandeE ? 0.12 : 0.05), some2 = j < n - 1 ? z.passa[j + 1]!.chega - 0.14 : cenas[k + 1] ? fimDe(k) - 0.2 : 1e9, p = sai((t - chega) / 0.17, 3) * (1 - vai((t - some2) / 0.15, 2)); if (p < 0.02) return;
    const w = gl!.grupo.localToWorld(z.v[j]!.clone().multiplyScalar(1.02)), [u, v] = naImagem(w), meia = (e.l * ke) / 2, dx = saiDeLado(k, t);
    e.x.visible = true; e.x.scale.setScalar((e.grandeE ? 0.55 + 0.45 * p : p) * ke); e.mat.uniforms.a!.value = prende(p * 1.7);
    const x = e.grandeE || n === 1 ? u + 26 : u - meia - 18, y = e.grandeE || n === 1 ? v - 12 - rFicha - 40 * ke : v - 30;
    e.x.position.set((dx ? x : prende(x, meia + 16, W - meia - 16)) - W / 2, H / 2 - Math.max(24, y), 0);
  }));

  /* a ficha grande, de cena em cena */
  const VITRINE: Ficha = emPe ? [W / 2, 600 * ky, 168 * kt, 0, 0, 0] : [690 + px0 * 0.72, 264, 138, 0, 0, 0];
  function fichaParada(i: number, t: number): Ficha {
    const c = cenas[i]!, s = t - c.em;
    if (c.jeito === "ficha") { const v = [...VITRINE] as Ficha; v[1] += 5 * Math.sin(s * 1.7); v[2] *= i ? 1 + 0.03 * s : 1 + 0.03 * s + 0.35 * Math.exp(-s * 5); v[3] = -7 + 4 * Math.sin(s * 1.2); v[4] = i ? POUSA(s * 60 + 3)[0]! - 180 + 9 * Math.sin(s * 1.4) : -430 * Math.exp(-(s + 0.1) * 2.6) + 14 * Math.sin(s * 1.5); v[5] = -5; return v; }
    if (c.jeito === "assina") { const n = nomeDe(c), a = suave((s - 0.1) / 0.5), meioX = emPe ? n.xF : n.xF + 60 * (1 - a); return [meioX, n.yF, n.rN * (0.9 + 0.1 * a) * (1 + 0.006 * s), 0, i ? POUSA(s * 60)[0]! - 180 : -430 * Math.exp(-(s + 0.1) * 2.6) + 3 * s, 0]; }
    if (c.jeito === "viaja") return fichaNoGlobo(i, t);
    // chove: a ficha entra pela ilha
    const f = s * 60 + 1, k = emPe ? 0.86 : 1, base = poseEm(t) ?? poseEm(c.em)!, a = ABRE(f), w = ABRE_GIRA(f), ilhaV = noCorpo(196.5, 32), [ix, iy] = naImagem(ilhaV), p = suave((f - 34) / 18), dx = base[3]! - 512, dy = base[4]! - 640;
    const x = a[0]! * k + 512 * (1 - k) + dx, y = 640 + (a[1]! - 640) * k + dy, r = a[2]! * k; return [x + (ix - x) * p, y + (iy + 26 * suave((f - 46) / 10) - y) * p, r, w[0]!, w[1]!, w[2]!];
  }
  const cartaoSai = cenas.map((c, i) => { if (c.jeito !== "encosta" || !cenas[i + 1]) return null; const t = fimDe(i) - 35.01 / 60, P0 = poseEm(t)!, k = Math.exp(P0[5]!) / 215; return [P0[3]! - 103 * k, P0[4]! + 124 * k]; });
  /** De onde ela parte quando a cena anterior é a do celular. */
  const partidas = new Map<number, Ficha>();
  const partida = (i: number): Ficha => {
    const ja = partidas.get(i); if (ja) return ja;
    // o celular volta um instante ao segundo em que ela sai: a conta não depende do quadro que se desenha primeiro
    const a = i - 1, c = cenas[a]!, o = ap.grupo, p0 = o.position.clone(), q0 = o.quaternion.clone(), s0 = o.scale.clone(), [rx, ry, rz, u, w, l] = poseEm(cenas[i]!.em - 0.3)! as [number, number, number, number, number, number], k = Math.exp(l);
    poe(o, u, w, k, FOCO / k, rx, ry, rz); o.updateMatrixWorld(true);
    const [x, y] = naImagem(c.jeito === "cresce" ? o.localToWorld(topoDe(a)) : noCorpo(196.5, 32));
    o.position.copy(p0); o.quaternion.copy(q0); o.scale.copy(s0); o.updateMatrixWorld(true);
    const v: Ficha = c.jeito === "cresce" ? [x, y, k * RAIO, -62, 28, 0] : [x, y, k * RAIO, -40, 0, 0]; partidas.set(i, v); return v;
  };
  const heroiEm = (t: number): { v: Ficha; perto: boolean } | null => {
    const usa = (i: number) => { const c = cenas[i]; return !!c && (c.jeito === "ficha" || c.jeito === "viaja" || c.jeito === "assina" || abreComFicha(cenas, i)); };
    let i = 0; while (i < cenas.length - 1 && t >= cenas[i + 1]!.em) i++;
    const p = i + 1; // a que vem
    if (usa(p) && t >= cenas[p]!.em - 0.24 && cenas[i]!.jeito !== "encosta") i = p;
    const c = cenas[i]!, s = t - c.em; if (!usa(i)) return null;
    if (c.jeito === "chove") { if (s * 60 > 56) return null; const alvo = fichaParada(i, Math.max(t, c.em)); if (i && s < 0.3) return { v: entre(fichaParada(i - 1, t), alvo, suave((s + 0.24) / 0.54)), perto: s > -0.05 }; return { v: alvo, perto: true }; }
    const alvo = fichaParada(i, t); alvo[0] += c.jeito === "ficha" ? saiDeLado(i, t) : 0;
    if (!i) return { v: alvo, perto: false };
    const antes = cenas[i - 1]!;
    if (antes.jeito === "encosta") return s < 2 / 60 ? null : { v: alvo, perto: false };
    if (usa(i - 1) && antes.jeito !== "chove") { const p2 = vai((s + 0.24) / 0.7, 2.2); return { v: p2 >= 1 ? alvo : entre(fichaParada(i - 1, t), alvo, p2), perto: false }; }
    if (s > 0.62) return { v: alvo, perto: false };
    // sai da coluna (ou da ilha), sobe girando e encontra o lugar dela
    const u = suave((s + 0.24) / 0.86), a = partida(i), sobe = 4 * u * (1 - u) * 78, v = entre(a, alvo, u); v[1] -= sobe; // (para a vitrine e a assinatura ela roda em pé, mostrando as duas faces; para o globo, cambalhota)
    if (c.jeito === "viaja") v[3] = a[3] + (alvo[3] - 360 - a[3]) * u; else v[4] = a[4] - 360 + (alvo[4] - a[4] + 360) * u;
    return { v, perto: false };
  };

  /* os marcos do borrão */
  const marcos: Object3D[] = [], marco = (pai: Object3D, x: number, y: number, z = 0) => { const o = new Object3D(); o.position.set(x, y, z); pai.add(o); marcos.push(o); return o; };
  if (mostraCelular) ap.cantos.forEach(([x, y]) => marco(ap.grupo, x * 0.9, y * 0.9));
  marco(heroi, 1, 0); marco(heroi, 0, 1); if (ct) { marco(ct.grupo, 0.45, 0.28); marco(ct.grupo, -0.45, -0.28); } if (gl) { marco(gl.grupo, 0, 0, 0); marco(gl.grupo, 0, 0, 1); }
  const mTexto = marco(chapa2, 0, 0), mGota = marco(ap.grupo, 0, 0, 0);

  const poeT = (t: number) => {
    t = Math.max(0, t); poeFundo(t);
    const tr = poeEm(t), pose = tr?.pose(t); ap.grupo.visible = !!pose;
    // (a ficha que sai do celular mede o lugar dela por ele, mesmo depois que ele já caiu)
    if (pose) { const [rx, ry, rz, x, y, k] = pose as [number, number, number, number, number, number], px = Math.exp(k); poe(ap.grupo, x, y, px, FOCO / px, rx, ry, rz); ap.grupo.updateMatrixWorld(true); pintaTela(t); poeFichas(t); const i = naFrente(t), c = cenas[i]!, f = (t - (chuvas[i]?.ini ?? 1e9)) * 60; if (c.jeito === "chove") corta(meio, 27.5, -1); else solta(meio); mGota.position.set(0, c.jeito === "chove" && f > 0 && f < 66 ? 0.3 - ((f * 0.053) % 0.4) : 0, c.jeito === "cresce" && f > -10 && f < 26 ? 1 - ((Math.abs(f) * 0.12) % 0.8) : 0); }
    else mGota.position.set(0, 0, 0);
    const vg = cenas.findIndex((c, i) => c.jeito === "viaja" && t >= c.em - (i ? 0.04 : 1) && t < fimDe(i) + (cenas[i + 1] ? 0.22 : 9));
    if (gl) { gl.grupo.visible = vg >= 0; if (vg >= 0) poeGlobo(vg, t); }
    const h = heroiEm(t); heroi.visible = !!h && h.v[2] > 0.5;
    if (h) { const v = h.v; poe(heroi, v[0], v[1], v[2], h.perto ? 1.75 : 4.2, v[3] * RAD, v[4] * RAD, v[5] * RAD); }
    const ab = cenas.findIndex((c, i) => abreComFicha(cenas, i) && t >= c.em + 0.62 && t < c.em + 1); if (ab >= 0 && pose) corta(labio, 42, 1); else solta(labio);
    if (vg >= 0 && gl) {
      const s = heroi.visible && h ? h.v : null; sombra.visible = !!s;
      if (s) { const R = gl.grupo.scale.x, cg = gl.grupo.position, d = new Vector3((s[0] + 4 - W / 2) / FOCO, -(s[1] + 0.13 * raioG - H / 2) / FOCO, -1).normalize(), b = d.dot(cg), falta = R * R - (cg.lengthSq() - b * b); sombra.visible = falta > 0; if (falta > 0) { const p = d.multiplyScalar(b - Math.sqrt(falta)).sub(cg).normalize().applyQuaternion(gl.grupo.quaternion.clone().invert()).multiplyScalar(1.006); sombra.position.copy(p); sombra.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), p.clone().normalize()); sombra.scale.setScalar(0.27); (sombra.material as ShaderMaterial).uniforms.a!.value = 0.6; } }
    }
    poePlacas(t, vg);
    if (ct) {
      const i = encostaEm(t); ct.grupo.visible = false;
      if (i >= 0) {
        const { v, e, some: foi } = cartaoEm(i, t), c = cenas[i]!, vem = noCelular(cenas[i - 1]?.jeito), a = vem ? suave((t - c.em - 0.1) / 0.16) : 1;
        // (pelas costas do celular ele apareceria: só quando a tela já se vê)
        ct.grupo.visible = !foi && a > 0.01 && (e >= 1 || (!!pose && Math.abs(pose[1]!) < 1.35));
        if (ct.grupo.visible) {
          // (sempre na frente do celular, chegue ele o quanto chegar)
          poe(ct.grupo, v[0]!, v[1]!, v[2]!, Math.min(4.55, pose ? (0.82 * FOCO) / Math.exp(pose[5]!) : 4.55), v[3]! * RAD, v[4]! * RAD, v[5]! * RAD);
          if (e < 1 && pose) { const p1 = ct.grupo.position.clone(), q1 = ct.grupo.quaternion.clone(), s1 = ct.grupo.scale.x; ct.grupo.position.copy(noCorpo(196.5, 604, 0.02)).lerp(p1, e); ct.grupo.quaternion.copy(ap.grupo.quaternion).slerp(q1, e); ct.grupo.scale.setScalar(ap.grupo.scale.x + (s1 - ap.grupo.scale.x) * e); }
          const n = (t - fimDe(i)) * 60, luz = cenas[i + 1] && n > -35 ? 0.6 + 0.4 * Math.abs(Math.cos(v[4]! * RAD)) : 1;
          for (const m of [ct.frente, ct.verso]) { m.uniforms.a!.value = a; m.uniforms.luz!.value = luz; }
          ct.frente.uniforms.vidro!.value = 0.0001 + 0.12 * Math.exp(-(((t - c.em - 0.95) / 0.22) ** 2)); ct.frente.uniforms.corre!.value = 0.75 - (t - c.em - 0.6) * 1.6;
        }
      }
    }
    let [tx, ty] = [0, 0]; for (const fala of falas) { const [a, b] = fala(t); tx += a!; ty -= b!; } mTexto.position.set(tx, ty, 0);
  };
  const abertura = (2 * Math.atan(H / 2 / FOCO)) / RAD, obturador = 0.68 / 60, texto = decalque(chapa2, abertura, obturador); g.add(texto.malha);
  let render: WebGLRenderer | null = null, cena3d: Scene | null = null;
  const lugarDoTexto = (t: number) => falas.reduce(([x, y], fala) => { const [a, b] = fala(t); return [x! + a!, y! + b!]; }, [0, 0]);
  return {
    grupo: g, marcos, abertura, inteiro: true, obturador, fecha: texto.fecha,
    estudio: (r, c) => { render = r; cena3d = c; return estudioClaro(r, c); },
    poe: t => {
      poeT(t);
      texto.poe(t, render, cena3d, () => {
        const [x1, y1] = lugarDoTexto(t + obturador), [x0, y0] = lugarDoTexto(t);
        // (a letra que ainda pousa fica no meio do caminho que ela faz com o obturador aberto)
        lugarDoTexto(t + obturador / 2);
        return Math.hypot(x1! - x0!, y1! - y0!) > 0.3;
      });
      return { olhar: { dist: 5, alvo: [0, 0, -5], rx: 0, ry: 0 }, chao: T.papel };
    },
  };
}

/** Uma cor no caminho da outra. */
export function mistura(a: string, b: string, p: number) { const n = (c: string) => { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join("") : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }, [x, y] = [n(a), n(b)]; return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * p).toString(16).padStart(2, "0")).join("")}`; }
const vidro = (c: string, a: number) => `rgba(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(",")},${a})`;
const tela2dSolta = (n: number, pinta: (q: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = c.height = n; pinta(c.getContext("2d")!); return c; };
