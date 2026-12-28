import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, cancelRender, Freeze, getRemotionEnvironment, Sequence, useCurrentFrame } from "remotion";
import { FPS, useLayout } from "../../theme";
import { VideoDaMidia, useCorDoQuadro } from "../../peca/cor";
import { useEnderecoFixo, useLinha } from "../../peca/contexto";
import { lugarDe, pintor2D, pintorWebGL, tamanhoDe, type Fonte, type Pintor } from "../../peca/Pessoa";
import { inicioDoRecorte, pedacosDosTrechos, type PedacoDaPessoa } from "../../peca/recorte";
import type { TrechoNaLinha } from "../../peca/linha";

/* OS QUADROS DA PESSOA VIVA: o que um efeito recebe para pintar. Embaixo do cartão estão a gravação e o recorte da pessoa
   (`Midia.pessoaRecortada`, o mesmo arquivo do bloco `pessoas`); aqui os dois são lidos quadro a quadro e viram imagens do
   tamanho do quadro, na câmera do instante: `fundo` (a gravação inteira), `pessoa` (só ela, com transparência) e `vazio`
   (a sala sem ela: a parede puxada para dentro do buraco). O efeito é uma função que pinta isso num <canvas>: nada guarda
   estado, então qualquer quadro sai igual em qualquer ordem. Sem recorte (o editor antes de o motor fazer), não desenha
   nada: a gravação continua embaixo. */

export type Tela2D = HTMLCanvasElement;
/** A cabeça lida da máscara, em px do quadro: o meio, o topo, a largura e a altura (até o ombro). */
export type Cabeca = { x: number; topo: number; l: number; a: number };
export type Cena = {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  /** segundos desde a entrada e a duração do efeito */
  u: number;
  d: number;
  fundo: Tela2D;
  pessoa: Tela2D;
  vazio: () => Tela2D;
  cab: Cabeca;
  /** (`noCorte`) quando a gravação corta embaixo do cartão, em segundos desde a entrada, e o último quadro de antes do corte */
  corte?: number;
  antes?: { fundo: Tela2D; pessoa: Tela2D; cab: Cabeca };
  /** uma folha de trabalho do tamanho do quadro, limpa, na mesma escala */
  folha: (n: number) => { tela: Tela2D; ctx: CanvasRenderingContext2D };
  /** os pixels de uma imagem em `cols` × `lins` (RGBA) */
  amostra: (tela: Tela2D, cols: number, lins: number) => Uint8ClampedArray;
};

const crua = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
/** o pincel de uma folha. No render não há placa de vídeo: o navegador a imitaria a cada traço, então a folha mora na memória
    (`willReadFrequently`), várias vezes mais rápido. No editor a placa existe e fica com ela. Vale só no 1º `getContext`. */
const pincel = (tela: Tela2D) => tela.getContext("2d", { willReadFrequently: !getRemotionEnvironment().isPlayer })!;
const nova = (w: number, h: number) => { const t = crua(w, h); pincel(t); return t; };

/** Onde está a cabeça, pela silhueta: desce do topo dela até a linha em que a largura salta para os ombros. */
const acharCabeca = (px: Uint8ClampedArray, c: number, l: number, W: number, H: number): Cabeca => {
  const soma: number[] = [], meio: number[] = [];
  for (let y = 0; y < l; y++) {
    let s = 0, m = 0;
    for (let x = 0; x < c; x++) { const a = px[(y * c + x) * 4 + 3]! / 255; s += a; m += a * (x + 0.5); }
    soma.push(s); meio.push(s > 0 ? m / s : c / 2);
  }
  const minimo = c * 0.035;
  const topo = soma.findIndex((s, y) => s > minimo && (soma[y + 2] ?? 0) > minimo);
  if (topo < 0) return { x: W / 2, topo: H * 0.25, l: W * 0.25, a: H * 0.18 };
  // a cabeça alarga, estreita no pescoço e salta no ombro. Achado o pescoço, a largura dela não muda mais (o ombro abre aos
  // poucos e a arrastaria junto); sem pescoço à vista (cabelo comprido, barba), vale o salto da silhueta
  let larga = 0, ombro = topo, pescoco = false;
  for (let y = topo; y < l; y++) {
    ombro = y;
    const v = soma[y]!, desceu = y - topo;
    if (desceu > 6 && larga > c * 0.06) {
      if (v < larga * 0.94 && desceu > larga * 0.6) pescoco = true;
      if (pescoco ? v > larga * 1.25 : desceu > larga * 0.7 && soma[Math.min(l - 1, y + 5)]! > v * 1.22) break;
    }
    if (!pescoco) larga = Math.max(larga, v);
  }
  const ate = Math.max(topo + 3, Math.round(topo + (ombro - topo) * 0.75));
  let sx = 0, s = 0;
  for (let y = topo; y < ate; y++) { sx += meio[y]! * soma[y]!; s += soma[y]!; }
  // a borda de cima entre duas linhas da amostra, para o topo não pular de linha em linha
  const fr = Math.min(1, Math.max(0, (soma[topo]! - minimo) / Math.max(1e-3, soma[topo + 1]! - minimo)));
  const altura = Math.min((ombro - topo + 1) * (H / l), larga * (W / c) * 1.55);
  return { x: (sx / s) * (W / c), topo: (topo + 1 - fr) * (H / l), l: larga * (W / c), a: altura };
};

/** Fecha os buracos de uma imagem pequena com a cor do que está em volta: encolhe pela metade até sobrar um ponto, sempre com o
    peso do que existe, e na volta cada buraco recebe a cor do nível de baixo, suave. Sai tudo opaco. */
const fecharBuraco = (px: Uint8ClampedArray, c: number, l: number): Uint8ClampedArray<ArrayBuffer> => {
  type Nivel = { c: number; l: number; v: Float32Array };
  const v0 = new Float32Array(c * l * 4);
  for (let i = 0; i < v0.length; i += 4) {
    // (a beirada meio transparente carrega a cor da pessoa: só conta o que é parede inteira)
    const a = px[i + 3]! > 250 ? 1 : 0;
    for (let k = 0; k < 3; k++) v0[i + k] = px[i + k]! * a;
    v0[i + 3] = a;
  }
  const niveis: Nivel[] = [{ c, l, v: v0 }];
  for (let n = niveis[0]!; n.c > 1 || n.l > 1; n = niveis.at(-1)!) {
    const m: Nivel = { c: Math.ceil(n.c / 2), l: Math.ceil(n.l / 2), v: new Float32Array(Math.ceil(n.c / 2) * Math.ceil(n.l / 2) * 4) };
    for (let y = 0; y < n.l; y++) for (let x = 0; x < n.c; x++) for (let k = 0; k < 4; k++) m.v[((y >> 1) * m.c + (x >> 1)) * 4 + k]! += n.v[(y * n.c + x) * 4 + k]!;
    niveis.push(m);
  }
  let cheio = niveis.at(-1)!;
  for (let k = niveis.length - 1; k >= 0; k--) {
    const n = niveis[k]!, novo: Nivel = { c: n.c, l: n.l, v: new Float32Array(n.v.length) };
    for (let y = 0; y < n.l; y++) for (let x = 0; x < n.c; x++) {
      const i = (y * n.c + x) * 4, a = n.v[i + 3]!, w = Math.min(1, a / (k ? 2 : 1));
      const fx = Math.min(cheio.c - 1, Math.max(0, (x + 0.5) / 2 - 0.5)), fy = Math.min(cheio.l - 1, Math.max(0, (y + 0.5) / 2 - 0.5));
      const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(cheio.c - 1, x0 + 1), y1 = Math.min(cheio.l - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
      for (let q = 0; q < 3; q++) {
        const de = (yy: number, xx: number) => cheio.v[(yy * cheio.c + xx) * 4 + q]! / (cheio === niveis.at(-1) && cheio.v[3]! > 0 ? cheio.v[3]! : 1);
        const baixo = (de(y0, x0) * (1 - tx) + de(y0, x1) * tx) * (1 - ty) + (de(y1, x0) * (1 - tx) + de(y1, x1) * tx) * ty;
        novo.v[i + q] = (a > 0 ? (n.v[i + q]! / a) * w : 0) + baixo * (1 - w);
      }
      novo.v[i + 3] = 1;
    }
    cheio = novo;
  }
  const saida = new Uint8ClampedArray(c * l * 4);
  for (let i = 0; i < saida.length; i += 4) { for (let k = 0; k < 3; k++) saida[i + k] = cheio.v[i + k]!; saida[i + 3] = 255; }
  return saida;
};

type Oficina = { fundo: Tela2D; pessoa: Tela2D; antes?: { fundo: Tela2D; pessoa: Tela2D }; folhas: Tela2D[]; pequenas: Map<string, Tela2D> };
type Montada = Oficina & { webgl: Tela2D; pintor: Pintor | null };

/** Pinta um quadro do efeito: `o.fundo` e `o.pessoa` já estão prontos, no tamanho do quadro. */
const pintarCena = (tela: Tela2D, o: Oficina, { W, H, q, u, d, sala: sala0, corte, antes, pintar }: { W: number; H: number; q: number; u: number; d: number; sala: ((destino: Tela2D) => void) | null; corte?: number; antes?: { fundo: Tela2D; pessoa: Tela2D }; pintar: (cena: Cena) => void }) => {
  if (tela.width !== o.fundo.width || tela.height !== o.fundo.height) [tela.width, tela.height] = [o.fundo.width, o.fundo.height];
  const ctx = pincel(tela);
  const amostra = (imagem: Tela2D, cols: number, lins: number) => {
    const chave = `${cols}x${lins}`;
    let peq = o.pequenas.get(chave);
    // (a cela do texto muda de tamanho a cada quadro: poucas ficam guardadas)
    if (!peq) { if (o.pequenas.size > 6) o.pequenas.clear(); o.pequenas.set(chave, (peq = crua(cols, lins))); }
    const c = peq.getContext("2d", { willReadFrequently: true })!;
    c.clearRect(0, 0, cols, lins);
    c.imageSmoothingQuality = "medium";
    c.drawImage(imagem, 0, 0, cols, lins);
    return c.getImageData(0, 0, cols, lins).data;
  };
  const folha = (n: number) => {
    const f2 = (o.folhas[n] ??= nova(W * q, H * q)), c = f2.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; if ("filter" in c) c.filter = "none";
    c.clearRect(0, 0, f2.width, f2.height);
    c.setTransform(q, 0, 0, q, 0, 0);
    return { tela: f2, ctx: c };
  };
  const cols = 180, lins = Math.round((180 * H) / W);
  const silhueta = amostra(o.pessoa, cols, lins);
  const cab = acharCabeca(silhueta, cols, lins, W, H);
  let sala: Tela2D | null = null;
  const semEla = () => {
    if (sala) return sala;
    const { tela: s, ctx: c } = folha(9);
    if (sala0) {
      // a foto do lugar vazio que a pessoa mandou, no mesmo enquadramento
      sala0(s);
      return (sala = s);
    }
    c.drawImage(o.fundo, 0, 0, W, H);
    c.globalCompositeOperation = "destination-out";
    // a máscara mais gorda, para o contorno dela não sujar a parede
    const g = W * 0.014;
    for (const [dx, dy] of [[0, 0], [g, 0], [-g, 0], [0, -g], [g, -g], [-g, -g], [2 * g, 0], [-2 * g, 0], [0, -2 * g]]) c.drawImage(o.pessoa, dx!, dy!, W, H);
    // do ombro para baixo sai também o que encosta nela (a cadeira, a sombra, a mesa): dali viria uma mancha escura
    const folga = W * 0.09, passo = H / lins;
    for (let y = Math.max(0, Math.floor((cab.topo + cab.a) / passo)); y < lins; y++) {
      let a = -1, b = -1;
      for (let x = 0; x < cols; x++) if (silhueta[(y * cols + x) * 4 + 3]! > 90) { if (a < 0) a = x; b = x; }
      if (a >= 0) c.fillRect((a * W) / cols - folga, y * passo - 1, ((b - a + 1) * W) / cols + 2 * folga, passo + 2);
    }
    // a parede em volta entra por trás do buraco, que fica SEMPRE fechado: o que sobrasse transparente mostraria a gravação de baixo
    const [fc, fl] = W > H ? [240, Math.round((240 * H) / W)] : [Math.round((240 * W) / H), 240];
    const miudo = new ImageData(fecharBuraco(amostra(s, fc, fl), fc, fl), fc, fl);
    const chave = "parede", m = o.pequenas.get(chave) ?? nova(fc, fl);
    if (m.width !== fc || m.height !== fl) [m.width, m.height] = [fc, fl];
    o.pequenas.set(chave, m);
    pincel(m).putImageData(miudo, 0, 0);
    c.globalCompositeOperation = "destination-over";
    c.imageSmoothingQuality = "high";
    c.drawImage(m, 0, 0, W, H);
    // (e só onde há gravação: com a pessoa num lado do quadro, o resto continua sendo o fundo do vídeo)
    c.globalCompositeOperation = "destination-in";
    c.drawImage(o.fundo, 0, 0, W, H);
    c.globalCompositeOperation = "source-over";
    return (sala = s);
  };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; if ("filter" in ctx) ctx.filter = "none";
  ctx.clearRect(0, 0, tela.width, tela.height);
  ctx.setTransform(q, 0, 0, q, 0, 0);
  ctx.save();
  pintar({ ctx, W, H, u, d, fundo: o.fundo, pessoa: o.pessoa, vazio: semEla, cab, corte, antes: antes ? { fundo: antes.fundo, pessoa: antes.pessoa, cab: acharCabeca(amostra(antes.pessoa, cols, lins), cols, lins, W, H) } : undefined, folha, amostra });
  ctx.restore();
};

/** Um vídeo parado num quadro. No render o relógio anda com uma <Sequence> (o <Freeze> não segura o quadro de um vídeo lá); no player,
    o <Freeze>, que também para de tocar. */
const Parado: React.FC<{ quadro: number; children: React.ReactNode }> = ({ quadro, children }) => {
  const frame = useCurrentFrame();
  if (!getRemotionEnvironment().isRendering) return <Freeze frame={quadro}>{children}</Freeze>;
  return <Sequence from={frame - quadro} layout="none">{children}</Sequence>;
};

/** Fora de um documento (a prévia da biblioteca) não há gravação: uma silhueta neutra faz o papel da pessoa. */
const Silhueta: React.FC<{ em: number; ate: number; pintar: (cena: Cena) => void }> = ({ em, ate, pintar }) => {
  const { width: W, height: H } = useLayout();
  const seg = useCurrentFrame() / FPS;
  const alvo = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!alvo.current || seg < em || seg >= ate) return;
    const o: Oficina = { fundo: nova(W, H), pessoa: nova(W, H), folhas: [], pequenas: new Map() };
    const [f, p] = [o.fundo.getContext("2d")!, o.pessoa.getContext("2d")!], h = H * 0.3, cx = W / 2, topo = H * 0.2;
    const luz = f.createRadialGradient(W * 0.62, H * 0.35, 0, W * 0.62, H * 0.35, W * 0.7);
    luz.addColorStop(0, "#e9e9ec"); luz.addColorStop(1, "#a9a9b2"); f.fillStyle = luz; f.fillRect(0, 0, W, H);
    p.fillStyle = "#3d4663"; p.beginPath(); p.roundRect(cx - h * 1.15, topo + h * 1.06, h * 2.3, H, h * 0.7); p.fill();
    p.fillStyle = "#c79a7e"; p.fillRect(cx - h * 0.2, topo + h * 0.8, h * 0.4, h * 0.4); p.beginPath(); p.ellipse(cx, topo + h * 0.5, h * 0.37, h * 0.5, 0, 0, Math.PI * 2); p.fill();
    f.drawImage(o.pessoa, 0, 0);
    pintarCena(alvo.current, o, { W, H, q: 1, u: seg - em, d: ate - em, sala: null, pintar });
  }, [W, H, seg, em, ate, pintar]);
  return <canvas ref={alvo} style={{ position: "absolute", inset: 0, width: W, height: H }} />;
};

type Props = { t: TrechoNaLinha; pedaco: PedacoDaPessoa; em: number; ate: number; vazio?: HTMLImageElement | null; naGravacao?: boolean; corte?: number; veio?: { t: TrechoNaLinha; pedaco: PedacoDaPessoa }; pintar: (cena: Cena) => void };

const Pedaco: React.FC<Props> = ({ t, pedaco, em, ate, vazio, naGravacao = false, corte, veio, pintar }) => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  const { width: WQ, height: HQ } = useLayout();
  // `naGravacao`: a cena do efeito é a caixa da gravação, não o quadro (uma gravação em pé num vídeo deitado)
  const area = naGravacao ? t.caixa : { left: 0, top: 0, width: WQ, height: HQ }, X0 = area.left, Y0 = area.top, W = area.width, H = area.height;
  const seg = (pedaco.f0 + frame) / FPS;
  const cam = linha.camera(seg);
  const lugar = lugarDe(t, linha.dims);
  const src = useEnderecoFixo(t.figura!);
  const srcPessoa = useEnderecoFixo({ url: pedaco.recorte!.url });
  const cor = useCorDoQuadro(t.figura!);
  // o último quadro de antes do corte (`veio`), na câmera daquele instante
  const camVeio = veio ? linha.camera((veio.pedaco.f1 - 1) / FPS) : cam, lugarVeio = veio ? lugarDe(veio.t, linha.dims) : lugar;
  const srcVeio = useEnderecoFixo((veio?.t ?? t).figura!), srcPessoaVeio = useEnderecoFixo({ url: (veio?.pedaco ?? pedaco).recorte!.url }), corVeio = useCorDoQuadro((veio?.t ?? t).figura!);
  // no editor a conta é feita em meia resolução: o efeito toca sem engasgar num celular
  const q = getRemotionEnvironment().isPlayer ? 0.5 : 1;
  const alvo = useRef<HTMLCanvasElement>(null);
  const deFundo = useRef<Fonte | null>(null), dePessoa = useRef<Fonte | null>(null), veioFundo = useRef<Fonte | null>(null), veioPessoa = useRef<Fonte | null>(null);
  const oficina = useRef<Montada | null>(null);
  const falhou = useRef(false);
  const desenhar = useCallback(() => {
    const tela = alvo.current, f = deFundo.current, p = dePessoa.current;
    const vf = veioFundo.current, vp = veioPessoa.current;
    if (!tela || !f || !p || falhou.current || (veio && (!vf || !vp))) return;
    const [fw, fh] = tamanhoDe(f), [pw, ph] = tamanhoDe(p);
    if (!fw || !fh || !pw || !ph) return;
    try {
      const o: Montada = (oficina.current ??= { webgl: crua(2, 2), pintor: null, fundo: nova(W * q, H * q), pessoa: nova(W * q, H * q), folhas: [], pequenas: new Map() });
      o.pintor ??= pintorWebGL(o.webgl) ?? pintor2D(o.webgl);
      o.pintor.pintar(p, pw, ph, { porCima: true, luzFundo: 1, luzPessoa: 1, forca: 1 });
      const encher = (destino: Tela2D, imagem: CanvasImageSource, deQual = { t, lugar, cam, cor }) => {
      const { t, lugar, cam, cor } = deQual, b = t.caixa;
      const [lx, ly, lw, lh] = [lugar.left, lugar.top, lugar.width, lugar.height].map((v, i) => (typeof v === "number" ? v : i === 2 ? b.width : i === 3 ? b.height : 0)) as [number, number, number, number];
        const c = destino.getContext("2d")!;
        c.setTransform(q, 0, 0, q, 0, 0);
        c.clearRect(0, 0, W, H);
        c.save();
        c.translate(-X0, -Y0);
        c.beginPath(); c.rect(b.left, b.top, b.width, b.height); c.clip();
        c.translate(b.left + cam.x, b.top + cam.y); c.scale(cam.escala, cam.escala);
        // (a cor da extração, desfeita como na gravação de baixo: cor.tsx)
        if (cor && "filter" in c) c.filter = cor;
        c.drawImage(imagem, lx, ly, lw, lh);
        c.restore();
      };
      encher(o.fundo, f);
      encher(o.pessoa, o.webgl);
      // no render cada quadro se pinta uma vez só, quando os DOIS vídeos dele chegaram (e nunca com o do quadro anterior)
      if (veio && vf && vp) {
        const [vw, vh] = tamanhoDe(vp), foi = { t: veio.t, lugar: lugarVeio, cam: camVeio, cor: corVeio };
        if (!vw || !vh) return;
        o.antes ??= { fundo: nova(W * q, H * q), pessoa: nova(W * q, H * q) };
        encher(o.antes.fundo, vf, foi);
        o.pintor.pintar(vp, vw, vh, { porCima: true, luzFundo: 1, luzPessoa: 1, forca: 1 });
        encher(o.antes.pessoa, o.webgl, foi);
      }
      // (o quadro de antes do corte está parado e chega uma vez só: apagado aqui, os quadros seguintes da mesma aba não se pintavam)
      if (getRemotionEnvironment().isRendering) deFundo.current = dePessoa.current = null;
      pintarCena(tela, o, { W, H, q, u: seg - em, d: ate - em, sala: vazio ? c => encher(c, vazio) : null, corte, antes: veio ? o.antes : undefined, pintar });
    } catch (erro) {
      // no render um efeito que não desenha para o vídeo com o motivo; no editor ele some e a gravação aparece
      falhou.current = true;
      if (getRemotionEnvironment().isRendering) cancelRender(new Error(`o efeito na pessoa não desenhou: ${erro instanceof Error ? erro.message : String(erro)}`));
      else tela.style.display = "none";
    }
  }, [X0, Y0, W, H, q, t, lugar.left, lugar.top, lugar.width, lugar.height, cam.x, cam.y, cam.escala, cor, seg, em, ate, vazio, corte, veio?.pedaco.f1, camVeio.x, camVeio.y, camVeio.escala, corVeio, pintar]);
  // os dois vídeos chegam cada um na sua hora: quem chega por último pinta o quadro certo
  const agora = useRef(desenhar);
  agora.current = desenhar;
  useLayoutEffect(desenhar, [desenhar]);
  useEffect(() => () => { oficina.current?.pintor?.soltar(); oficina.current = null; }, []);
  const chegou = useCallback((qual: typeof deFundo) => (f: CanvasImageSource) => { qual.current = f as Fonte; agora.current(); }, []);
  const chegouFundo = useMemo(() => chegou(deFundo), [chegou]), chegouPessoa = useMemo(() => chegou(dePessoa), [chegou]);
  const chegouVeioF = useMemo(() => chegou(veioFundo), [chegou]), chegouVeioP = useMemo(() => chegou(veioPessoa), [chegou]);
  if (!src || !srcPessoa || !srcVeio || !srcPessoaVeio) return null;
  const longe: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: 2, height: 2, opacity: 0, pointerEvents: "none" };
  return (
    <>
      <VideoDaMidia midia={undefined} src={src} muted trimBefore={Math.round(t.de * FPS) + (pedaco.f0 - t.f0) * t.velocidade} playbackRate={t.velocidade} pauseWhenBuffering onVideoFrame={chegouFundo} style={longe} />
      <VideoDaMidia midia={undefined} src={srcPessoa} muted trimBefore={inicioDoRecorte(pedaco, FPS)} playbackRate={pedaco.velocidade} pauseWhenBuffering onVideoFrame={chegouPessoa} style={longe} />
      {veio ? (
        <Parado quadro={veio.pedaco.f1 - 1 - veio.pedaco.f0}>
          <VideoDaMidia midia={undefined} src={srcVeio} muted trimBefore={Math.round(veio.t.de * FPS) + (veio.pedaco.f0 - veio.t.f0) * veio.t.velocidade} playbackRate={veio.t.velocidade} onVideoFrame={chegouVeioF} style={longe} />
          <VideoDaMidia midia={undefined} src={srcPessoaVeio} muted trimBefore={inicioDoRecorte(veio.pedaco, FPS)} playbackRate={veio.pedaco.velocidade} onVideoFrame={chegouVeioP} style={longe} />
        </Parado>
      ) : null}
      <canvas ref={alvo} style={{ position: "absolute", left: X0, top: Y0, width: W, height: H, pointerEvents: "none" }} />
    </>
  );
};

/** O efeito sobre a gravação que está embaixo, de `em` a `ate`, um pedaço por trecho. */
export const Quadros: React.FC<{ em: number; ate: number; vazio?: HTMLImageElement | null; naGravacao?: boolean; noCorte?: boolean; pintar: (cena: Cena) => void }> = ({ em, ate, vazio, naGravacao, noCorte, pintar }) => {
  const linha = useLinha();
  if (!linha) return <Silhueta em={em} ate={ate} pintar={pintar} />;
  const montar = getRemotionEnvironment().isPlayer ? { premountFor: FPS, style: { pointerEvents: "none" as const } } : { layout: "none" as const };
  // (`noCorte`: o efeito mora em cima do corte: o primeiro que houver embaixo do cartão, com a gravação dos dois lados)
  const pedacos = pedacosDosTrechos({ em, ate }, linha.trechos, FPS), segundo = noCorte ? pedacos[1] : undefined, primeiro = pedacos[0];
  const corte = segundo ? segundo.f0 / FPS - em : undefined, tVeio = segundo && linha.trechos.find(x => x.id === primeiro!.trecho);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {pedacos.map((p, i) => {
        const t = linha.trechos.find(x => x.id === p.trecho);
        return p.recorte && t?.figura ? (
          <Sequence key={p.f0} from={p.f0} durationInFrames={p.f1 - p.f0} {...montar} name={`efeito na pessoa · ${p.trecho}`}>
            <Pedaco t={t} pedaco={p} em={em} ate={ate} vazio={vazio} naGravacao={naGravacao} corte={corte} veio={i < 2 && tVeio && primeiro!.recorte ? { t: tVeio, pedaco: primeiro! } : undefined} pintar={pintar} />
          </Sequence>
        ) : null;
      })}
    </AbsoluteFill>
  );
};
