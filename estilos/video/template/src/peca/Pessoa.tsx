import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { cancelRender, getRemotionEnvironment, Sequence, useCurrentFrame } from "remotion";
import { FPS, visualDaPeca } from "../theme";
import { useCorDoQuadro, VideoDaMidia } from "./cor";
import { useEnderecoFixo, useLinha } from "./contexto";
import { cobre, transformDaJanela, type TrechoNaLinha } from "./linha";
import { desenhoEm, escuroNaFrente, filtroDaPessoa, filtroDoFundo, forcaDaPessoa, forcaDaSombra, inicioDoRecorte, mascaraEsticada, metades, sombraNaFrente, SOMBREADOR, VERTICES, type Desenho, type PedacoDaPessoa, type PessoaNaLinha } from "./recorte";
import type { Midia } from "./tipos";

/* A CAMADA DA PESSOA RECORTADA (2026-12-08, dynamic edit, CONTRATO_PEDIDOS 151; as contas em pessoa.ts).

   Cada pedaço de um bloco `pessoas` monta, só no tempo dele, o vídeo do recorte (escondido: dele só se lê o quadro,
   `onVideoFrame`) e uma tela do tamanho da gravação no MESMO lugar dela, que a câmera move junto:
   - no lugar da gravação (`PessoaNaGravacao`, dentro da câmera do trecho em Gravacao.tsx): o véu preto com o furo da
     pessoa, ou (desfoque, cor) o fundo tratado por um `backdrop-filter` e a pessoa por cima;
   - na frente (`PessoasNaFrente`, em Peca.tsx logo acima dos cartões, abaixo do clarão e dos véus): a mesma caixa, a
     mesma câmera e o mesmo deslize da gravação, por cima dos cartões.
   O vídeo do recorte toca no relógio da gravação: o `trimBefore` fracionário (pessoa.ts, `inicioDoRecorte`) põe o
   quadro dele no quadro da gravação, mesmo quando o recorte começa fora da grade de quadros da peça.
   No player o quadro chega pelo `requestVideoFrameCallback` do <video>; no render, pela imagem que o Remotion extrai
   (antes de ele liberar o quadro). A tela desenha com WebGL; sem WebGL (um Chrome sem placa), com 2D, a mesma conta. */

/* (2026-12-11) A SOMBRA DA PESSOA NA FRENTE num canvas pequeno. As três `drop-shadow` do CSS sobre o quadro inteiro
   custavam 1,2 s a mais por quadro no render (medido no asus: 60 quadros em 107 s, 35 s sem elas; quanto maior o raio,
   mais cara). Aqui a pessoa já pintada é copiada para um canvas de até `SOMBRA_LARGURA` px, preta e com as MESMAS
   sombras encadeadas (`sombraNaFrente`, os raios na escala do canvas pequeno), e o navegador amplia esse canvas por
   trás dela. Um navegador sem filtro no canvas 2D fica com o filtro CSS de antes (`canvasTemFiltro`). */
const SOMBRA_LARGURA = 480;
let temFiltro: boolean | null = null;
const canvasTemFiltro = () => {
  if (temFiltro !== null) return temFiltro;
  try {
    const ctx = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
    if (!ctx || !("filter" in ctx)) return (temFiltro = false);
    ctx.filter = "blur(1px)";
    temFiltro = ctx.filter === "blur(1px)";
  } catch {
    temFiltro = false;
  }
  return temFiltro;
};
/** A sombra na frente: a força, a largura do quadro (os raios são frações dela) e a escala da câmera em volta da pessoa. */
type Sombra = { forca: number; largura: number; escala: number };
const pintarSombra = (alvo: HTMLCanvasElement | null, pessoa: HTMLCanvasElement, sombra: Sombra | undefined) => {
  if (!alvo || !sombra) return;
  const ctx = alvo.getContext("2d");
  if (!ctx || !pessoa.width || !pessoa.height) return;
  const w = Math.min(SOMBRA_LARGURA, pessoa.width), h = Math.max(1, Math.round((pessoa.height * w) / pessoa.width));
  if (alvo.width !== w || alvo.height !== h) [alvo.width, alvo.height] = [w, h];
  ctx.clearRect(0, 0, w, h);
  // a largura da pessoa no quadro: a do canvas na página (sem transformações) vezes a câmera em volta dele
  const noQuadro = pessoa.offsetWidth * sombra.escala;
  if (sombra.forca <= 0 || noQuadro <= 0) return;
  ctx.filter = `brightness(0) ${sombraNaFrente((sombra.largura * w) / noQuadro, sombra.forca)}`;
  ctx.drawImage(pessoa, 0, 0, w, h);
  ctx.filter = "none";
};

const ESCONDIDO: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: 2, height: 2, opacity: 0, pointerEvents: "none" };

/** Uma linha por camada (qual pintor desenhou) e uma por erro, no console da página: o render as lê (`onBrowserLog`). */
const LOG = "TIK_PESSOA ";
const dizer = (o: Record<string, unknown>) => console.log(LOG + JSON.stringify(o));

export type Fonte = HTMLVideoElement | HTMLImageElement;
export type Pintor = { pintar: (fonte: Fonte, w: number, h: number, d: Desenho) => void; soltar: () => void };

/** O tamanho do quadro na fonte (0 enquanto não chegou nenhum). */
export const tamanhoDe = (f: Fonte): [number, number] => (f instanceof HTMLVideoElement ? [f.videoWidth, f.videoHeight] : f.complete ? [f.naturalWidth, f.naturalHeight] : [0, 0]);

/** O tamanho da tela: o de uma metade do arquivo (o da gravação). */
const metadeDe = (w: number, h: number) => (metades(w, h).ladoALado ? [w / 2, h] : [w, h / 2]) as [number, number];

export const pintorWebGL = (tela: HTMLCanvasElement): Pintor | null => {
  const gl = tela.getContext("webgl", { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const sombreador = (tipo: number, fonte: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "sombreador");
    return s;
  };
  const programa = gl.createProgram()!;
  gl.attachShader(programa, sombreador(gl.VERTEX_SHADER, VERTICES));
  gl.attachShader(programa, sombreador(gl.FRAGMENT_SHADER, SOMBREADOR));
  gl.linkProgram(programa);
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = (nome: string) => gl.getUniformLocation(programa, nome);
  return {
    pintar: (fonte, w, h, d) => {
      const [W, H] = metadeDe(w, h);
      if (tela.width !== W || tela.height !== H) [tela.width, tela.height] = [W, H];
      const m = metades(w, h);
      gl.viewport(0, 0, W, H);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fonte);
      gl.uniform2fv(u("escala"), m.escala);
      gl.uniform2fv(u("desloca"), m.desloca);
      gl.uniform2fv(u("limitePessoa"), m.limitePessoa);
      gl.uniform2fv(u("inicioMascara"), m.inicioMascara);
      gl.uniform1f(u("porCima"), d.porCima ? 1 : 0);
      gl.uniform1f(u("luzFundo"), d.luzFundo);
      gl.uniform1f(u("luzPessoa"), d.luzPessoa);
      gl.uniform1f(u("forca"), d.forca);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // (o contexto perdido de propósito, ao desmontar: o ouvinte de "perdeu" já saiu)
    soltar: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
};

/** Sem WebGL: o quadro lido em 2D e a mesma conta de `pixelDaPessoa` (recorte.ts), pixel a pixel (só o render chega
    aqui na prática: ~2 M pixels por quadro). */
export const pintor2D = (tela: HTMLCanvasElement): Pintor => {
  const trabalho = document.createElement("canvas");
  return {
    pintar: (fonte, w, h, d) => {
      const [W, H] = metadeDe(w, h);
      const lado = metades(w, h).ladoALado;
      if (tela.width !== W || tela.height !== H) [tela.width, tela.height] = [W, H];
      if (trabalho.width !== w || trabalho.height !== h) [trabalho.width, trabalho.height] = [w, h];
      const lido = trabalho.getContext("2d", { willReadFrequently: true })!;
      lido.drawImage(fonte, 0, 0, w, h);
      const src = lido.getImageData(0, 0, w, h).data;
      const ctx = tela.getContext("2d")!;
      const saida = ctx.createImageData(W, H);
      const out = saida.data;
      const k = d.luzPessoa * d.forca;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ip = (y * w + x) * 4;
          const im = lado ? ip + W * 4 : ((y + H) * w + x) * 4;
          const io = (y * W + x) * 4;
          const a = mascaraEsticada(src[im + 1]! / 255);
          if (!d.porCima) {
            out[io + 3] = Math.round(255 * (1 - (d.luzFundo + (d.luzPessoa - d.luzFundo) * a)));
            continue;
          }
          // (o ImageData não é pré-multiplicado: a cor dividida pelo alfa)
          const alfa = a * d.forca;
          out[io + 3] = Math.round(255 * alfa);
          if (alfa <= 0) continue;
          for (let c = 0; c < 3; c++) out[io + c] = Math.round((255 * Math.min((src[ip + c]! / 255) * k, alfa)) / alfa);
        }
      }
      ctx.putImageData(saida, 0, 0);
    },
    soltar: () => {},
  };
};

/** Um pedaço de um bloco: o vídeo do recorte, escondido, e a tela no `lugar` da gravação. */
const CamadaDaPessoa: React.FC<{ bloco: PessoaNaLinha; pedaco: PedacoDaPessoa; figura: Midia; lugar: React.CSSProperties; sombra?: Sombra }> = ({ bloco, pedaco, figura, lugar, sombra }) => {
  const frame = useCurrentFrame();
  const forca = forcaDaPessoa(bloco, (pedaco.f0 + frame) / FPS);
  const d = desenhoEm(bloco, forca);
  const src = useEnderecoFixo({ url: pedaco.recorte!.url });
  const cor = useCorDoQuadro(figura);
  const tela = useRef<HTMLCanvasElement>(null);
  const pintor = useRef<Pintor | null>(null);
  const fonte = useRef<Fonte | null>(null);
  const agora = useRef(d);
  agora.current = d;
  const sombraTela = useRef<HTMLCanvasElement>(null);
  const sombraAgora = useRef(sombra);
  sombraAgora.current = sombra;
  const falhou = useRef(false);
  const pintar = useCallback(() => {
    const c = tela.current, f = fonte.current;
    if (!c || !f || falhou.current) return;
    const [w, h] = tamanhoDe(f);
    // nenhum quadro ainda (o vídeo carregando): nada a desenhar, sem erro
    if (!w || !h) return;
    try {
      if (!pintor.current) {
        const gl = pintorWebGL(c);
        pintor.current = gl ?? pintor2D(c);
        dizer({ bloco: bloco.id, quadro: pedaco.f0, pintor: gl ? "webgl" : "2d" });
      }
      pintor.current.pintar(f, w, h, agora.current);
      pintarSombra(sombraTela.current, c, sombraAgora.current);
    } catch (error) {
      // um sombreador que não compila, um quadro que o navegador recusa ler, o contexto perdido: nunca um quadro
      // calado com o desenho velho. No render, o quadro falha (o motor diz o porquê); no player, a camada sai.
      falhou.current = true;
      const erro = error instanceof Error ? error.message : String(error);
      dizer({ bloco: bloco.id, quadro: pedaco.f0, erro });
      if (getRemotionEnvironment().isRendering) cancelRender(new Error(`a pessoa recortada do bloco ${bloco.id} não desenhou: ${erro}`));
      else c.style.display = "none";
    }
  }, [bloco.id, pedaco.f0]);
  const aoQuadro = useCallback(
    (f: CanvasImageSource) => {
      fonte.current = f as Fonte;
      pintar();
    },
    [pintar],
  );
  // a força muda sem quadro novo (o mesmo quadro do vídeo em dois da peça, o player parado): desenha de novo
  useLayoutEffect(pintar, [d.porCima, d.luzFundo, d.luzPessoa, d.forca, sombra?.forca, sombra?.escala, pintar]);
  // o navegador tira o contexto do WebGL quando há telas demais (o mais velho primeiro): a tela fica vazia sem erro
  // nenhum, então perder o contexto conta como um erro de desenho
  useEffect(() => {
    const c = tela.current;
    if (!c) return;
    const perdeu = (e: Event) => {
      e.preventDefault();
      if (falhou.current) return;
      falhou.current = true;
      dizer({ bloco: bloco.id, quadro: pedaco.f0, erro: "o navegador tirou o contexto do WebGL" });
      if (getRemotionEnvironment().isRendering) cancelRender(new Error(`a pessoa recortada do bloco ${bloco.id} perdeu o contexto do WebGL`));
      else c.style.display = "none";
    };
    c.addEventListener("webglcontextlost", perdeu);
    return () => c.removeEventListener("webglcontextlost", perdeu);
  }, [bloco.id, pedaco.f0]);
  useEffect(
    () => () => {
      pintor.current?.soltar();
      pintor.current = null;
    },
    [],
  );
  if (!src) return null;
  const fundo = d.porCima ? filtroDoFundo(bloco, forca) : undefined;
  const filtro = d.porCima ? [cor, filtroDaPessoa(bloco, forca)].filter(Boolean).join(" ") || undefined : undefined;
  return (
    <>
      <VideoDaMidia midia={undefined} src={src} muted trimBefore={inicioDoRecorte(pedaco, FPS)} playbackRate={pedaco.velocidade} pauseWhenBuffering onVideoFrame={aoQuadro} style={ESCONDIDO} />
      {fundo && <div data-fundo-da-pessoa={bloco.id} style={{ ...lugar, backdropFilter: fundo, WebkitBackdropFilter: fundo, pointerEvents: "none" }} />}
      {sombra && <canvas ref={sombraTela} data-sombra-da-pessoa={bloco.id} style={{ ...lugar, pointerEvents: "none" }} />}
      <canvas ref={tela} data-pessoa={bloco.id} style={{ ...lugar, filter: filtro, pointerEvents: "none" }} />
    </>
  );
};

/** Um pedaço montado só no tempo dele (no player, 1 s antes: o recorte já está no ponto quando ele entra; o Remotion
    recusa `premountFor` com `layout="none"`, então lá ele tem a caixa da sequência, que não pega o ponteiro). */
const NoTempo: React.FC<{ de: number; n: number; nome: string; children: React.ReactNode }> = ({ de, n, nome, children }) => {
  const montar = getRemotionEnvironment().isPlayer ? { premountFor: FPS, style: { pointerEvents: "none" as const } } : { layout: "none" as const };
  return (
    <Sequence from={de} durationInFrames={n} {...montar} name={nome}>
      {children}
    </Sequence>
  );
};

/** Dentro da câmera de um trecho (Gravacao.tsx, `Imagem`), no mesmo `lugar` da gravação: os blocos no lugar dela. */
export const PessoaNaGravacao: React.FC<{ t: TrechoNaLinha; lugar: React.CSSProperties }> = ({ t, lugar }) => {
  const linha = useLinha();
  if (!linha?.pessoas.length || !t.figura) return null;
  return (
    <>
      {linha.pessoas.flatMap(b =>
        b.nivel === "frente"
          ? []
          : b.pedacos
              .filter(p => p.trecho === t.id && p.recorte)
              .map(p => (
                <NoTempo key={`${b.id}:${p.f0}`} de={p.f0 - t.f0} n={p.f1 - p.f0} nome={`pessoa · ${b.id}`}>
                  <CamadaDaPessoa bloco={b} pedaco={p} figura={t.figura!} lugar={lugar} />
                </NoTempo>
              )),
      )}
    </>
  );
};

/** O `lugar` da imagem de um trecho na caixa dele (o mesmo de Gravacao.tsx, `Imagem`). */
export const lugarDe = (t: TrechoNaLinha, dims: { W: number; H: number } | null): React.CSSProperties => {
  const m = t.figura!;
  const W = m.largura && m.altura ? m.largura : dims?.W;
  const H = m.largura && m.altura ? m.altura : dims?.H;
  const c = W && H ? cobre(t.caixa, W, H, t.quadro?.foco) : null;
  return c
    ? { position: "absolute", left: c.dx, top: c.dy, width: c.dw, height: c.dh, maxWidth: "none", maxHeight: "none" }
    : { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" };
};

/** Um pedaço na frente: a caixa do trecho, o deslize dos trechos e a câmera do instante, como a gravação. No visual
    com brilho e uma tela cheia atrás (recorte.ts, `NA_FRENTE`, `forcaDaSombra`): as sombras em volta do contorno (no
    canvas pequeno da camada, `pintarSombra`) e o escuro de baixo do quadro por cima dela, na força do bloco. */
const NaFrente: React.FC<{ bloco: PessoaNaLinha; pedaco: PedacoDaPessoa; t: TrechoNaLinha }> = ({ bloco, pedaco, t }) => {
  const frame = useCurrentFrame();
  const linha = useLinha()!;
  const s = (pedaco.f0 + frame) / FPS;
  const cam = linha.camera(s);
  const b = t.caixa;
  const x = linha.empurrada(s);
  const desliza = x ? `translate${linha.eixoEm(s) === "y" ? "Y" : "X"}(${(x * 100).toFixed(3)}%)` : undefined;
  const brilho = visualDaPeca() === "brilho";
  const forca = brilho ? forcaDaSombra(bloco, linha.cheias, s) : 0;
  const noCanvas = brilho && canvasTemFiltro();
  const sombra = noCanvas ? { forca, largura: linha.layout.width, escala: cam.escala } : undefined;
  const camada = <CamadaDaPessoa bloco={bloco} pedaco={pedaco} figura={t.figura!} lugar={lugarDe(t, linha.dims)} sombra={sombra} />;
  return (
    <>
    <div data-pessoa-na-frente={bloco.id} style={{ position: "absolute", inset: 0, transform: desliza, pointerEvents: "none", filter: forca > 0 && !noCanvas ? sombraNaFrente(linha.layout.width, forca) : undefined }}>
      {t.janela ? (
        <div style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, transformOrigin: "0 0", transform: transformDaJanela(b, cam, t.janela, s), borderRadius: Math.round(b.width * 0.016), overflow: "hidden" }}>{camada}</div>
      ) : (
        <div style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: b.width, height: b.height, transform: `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.escala.toFixed(5)})`, transformOrigin: "0 0" }}>{camada}</div>
        </div>
      )}
    </div>
    {forca > 0 && <div data-escuro-na-frente={bloco.id} style={{ position: "absolute", inset: 0, pointerEvents: "none", background: escuroNaFrente(forca) }} />}
    </>
  );
};

/** Os blocos `nivel: "frente"`: em Peca.tsx, logo acima dos cartões (o cartão fica atrás da pessoa). */
export const PessoasNaFrente: React.FC = () => {
  const linha = useLinha();
  if (!linha?.pessoas.length) return null;
  return (
    <>
      {linha.pessoas.flatMap(b => {
        if (b.nivel !== "frente") return [];
        return b.pedacos.flatMap(p => {
          const t = linha.trechos.find(x => x.id === p.trecho);
          if (!p.recorte || !t?.figura) return [];
          return [
            <NoTempo key={`${b.id}:${p.f0}`} de={p.f0} n={p.f1 - p.f0} nome={`pessoa na frente · ${b.id}`}>
              <NaFrente bloco={b} pedaco={p} t={t} />
            </NoTempo>,
          ];
        });
      })}
    </>
  );
};
