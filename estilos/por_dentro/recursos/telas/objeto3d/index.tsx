import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { WebGLRenderer } from "three";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useArquivo, useBloco } from "../../peca/contexto";
import { FPS, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { abrirObjeto, DE_FRENTE, montarCena, prepararRender, type Angulo, type CenaDoObjeto, type Quad } from "./cena";

/* RECURSO da skill Por dentro: a apresentação 3D de um produto (o dono, 2026-12-11: o objeto girando, limpo, sem
   nada em volta). Um cartão só, a tela inteira: o objeto do `.glb` (o que `imagem 3d` fez), com o rótulo da foto na
   frente quando o cartão traz as caixas, dá UMA volta inteira no tempo do cartão, começando no ângulo que o cliente
   deixou no editor (`angulo`; sem ele, de frente). A cena é o `cena.ts` desta pasta, o MESMO arquivo, byte a byte,
   do palco do editor (o painel: `resources/app/editor/objeto3d/cena.ts`): a luz, o reflexo, o tom e onde a câmera
   fica para um ângulo são os do que o cliente girou. O fundo é o da peça (o canvas não pinta nada). Chega a um
   pedido por `projeto tela nova objeto3d --de estilos/por_dentro/recursos/telas/objeto3d`. */

export type Objeto3dProps = TelaBase & {
  modelo: string;
  foto?: string;
  caixa?: Quad;
  rotulo?: Quad;
  girar?: number;
  tamanho?: number;
  angulo?: Angulo;
  escala?: number;
};

/** Quanto o render espera o objeto abrir (um `.glb` de `imagem 3d` pesa de 5 a 20 MB e cada aba do render abre o seu). */
const ESPERA_DO_OBJETO_MS = 120_000;

/** Um arquivo do cartão: `midia:<id>` é uma mídia do pedido; o resto, como as outras telas (`useArquivo`). */
const semPrefixo = (ref: string) => (ref.startsWith("midia:") ? ref.slice(6) : ref);

const quad = (v: unknown): Quad | undefined =>
  Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === "number" && Number.isFinite(n)) ? (v as Quad) : undefined;

const anguloValido = (a: unknown): Angulo | undefined => {
  const v = a as Angulo | undefined;
  return v && [v.polar, v.azimute, v.zoom].every((n) => typeof n === "number" && Number.isFinite(n)) ? v : undefined;
};

export const Objeto3d: React.FC<Objeto3dProps> = ({ em, ate, modelo, foto, caixa, rotulo, girar, tamanho, angulo, escala = 1 }) => {
  const f = useCurrentFrame();
  const { width, height } = useLayout();
  const bloco = useBloco();
  const arquivo = useArquivo();
  const palco = useRef<HTMLDivElement>(null);
  const montado = useRef<{ render: WebGLRenderer; cena: CenaDoObjeto } | null>(null);
  // the first object's wait starts with the component (a frame is never taken before it); a new one, in the effect
  const [primeiraEspera] = useState(() => delayRender("objeto3d: o objeto 3D", { timeoutInMilliseconds: ESPERA_DO_OBJETO_MS }));
  const esperaUsada = useRef(false);
  const t = f / FPS;
  const visivel = t >= em && t < ate;

  // this frame's drawing: one whole turn over the card's time, a pure function of the frame (the last never the first)
  const desenhar = useRef(() => {});
  desenhar.current = () => {
    const m = montado.current;
    if (!m || !visivel) return;
    const volta = ((t - em) / Math.max(1 / FPS, ate - em)) * Math.PI * 2;
    m.render.setSize(width, height, false);
    m.cena.camera.aspect = width / height;
    m.cena.camera.updateProjectionMatrix();
    m.cena.objeto.rotation.y = volta;
    m.render.render(m.cena.cena, m.cena.camera);
  };

  const objeto = {
    modelo: arquivo(semPrefixo(modelo)),
    foto: foto ? arquivo(semPrefixo(foto)) : null,
    caixa: quad(caixa) ?? null,
    rotulo: quad(rotulo) ?? null,
    girar: typeof girar === "number" ? girar : 0,
    tamanho: typeof tamanho === "number" ? tamanho : 2.5,
  };
  const inicio = anguloValido(angulo) ?? DE_FRENTE;
  // (the files and the start decide the object: the frame never opens it again)
  const chave = JSON.stringify([objeto, inicio, escala]);

  // ONE object per card: opened once (the render holds until it is in), drawn every frame below
  useEffect(() => {
    const caixaDoPalco = palco.current;
    if (!caixaDoPalco) return;
    let vivo = true;
    const espera = esperaUsada.current ? delayRender("objeto3d: o objeto 3D", { timeoutInMilliseconds: ESPERA_DO_OBJETO_MS }) : primeiraEspera;
    esperaUsada.current = true;
    const render = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    render.setPixelRatio(Math.min(1, Math.max(0.25, escala)));
    prepararRender(render);
    Object.assign(render.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    caixaDoPalco.appendChild(render.domElement);

    abrirObjeto(objeto)
      .then((aberto) => {
        if (!vivo) return;
        montado.current = { render, cena: montarCena(render, aberto, objeto, inicio) };
        // drawn BEFORE the wait ends: the frame the render takes already has the object
        desenhar.current();
      })
      .catch((erro: unknown) => {
        // fora do player (o render, um quadro), um objeto que não abriu para tudo com o motivo
        if (vivo && !getRemotionEnvironment().isPlayer)
          cancelRender(new Error(`objeto3d: O objeto não abriu (${objeto.modelo}): ${erro instanceof Error ? erro.message : String(erro)}`));
      })
      .finally(() => continueRender(espera));

    return () => {
      vivo = false;
      montado.current?.cena.descartar();
      montado.current = null;
      render.dispose();
      render.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  useLayoutEffect(() => desenhar.current());

  // a caixa existe sempre (o canvas nasce nela); fora do cartão, escondida. Marcada como a caixa do cartão: quem
  // mede (a prévia do `projeto tela nova`, o editor) vê a tela cheia desenhada
  return <div ref={palco} {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", display: visivel ? "block" : "none" }} />;
};
