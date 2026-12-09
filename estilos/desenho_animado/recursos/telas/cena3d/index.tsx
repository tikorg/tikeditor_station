import { useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment, staticFile, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { FPS, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { criarPlayer } from "./motor.js";
import * as cena from "./cena.js";

/* RECURSO da skill Por dentro (não é da biblioteca): uma animação 3D na tela inteira, em qualquer peça, num trecho ou
   no vídeo todo. A cena é o `cena.js` desta pasta: `export function montar(THREE, kit)`, ou várias com nome em
   `export const cenas = { nome: montar }` (o campo `cena` do cartão escolhe uma; sem ele, `montar`). O tempo da cena
   é o do cartão: o segundo 0 da cena é o `em` do cartão, então o cartão pode mudar de lugar sem desencontrar. O motor
   (`motor.js`) desenha cada quadro com o palco do estúdio (`palco.js`) e põe por cima os rótulos e o painel. Chega a
   um pedido por `projeto tela nova cena3d --de estilos/por_dentro/recursos/telas/cena3d`. */

export type Cena3dProps = TelaBase & { falas?: boolean; escala?: number; cena?: string };

/** Onde um arquivo da cena (um modelo .glb) está na rede: um endereço inteiro fica como veio; o resto é de public/
    do projeto, como as mídias (`enderecoDaRede`, peca/contexto.tsx). */
export const enderecoDoArquivo = (arquivo: string) => (/^([a-z][a-z0-9+.-]*:|\/)/i.test(arquivo) ? arquivo : staticFile(arquivo));

/** Quanto o render espera um modelo abrir (um .glb gerado de foto pesa de 7 a 19 MB e cada aba do render abre o seu). */
const ESPERA_DO_MODELO_MS = 120_000;

/** Um modelo ou uma imagem (`kit.textura`) que não abriu, fora do player (um quadro, a prévia, o render): o render para
    com a frase do motivo. Um erro do código da cena segue como antes (a faixa de erro no quadro). */
function pararSeOModeloFalhou(erro: string | null) {
  if (erro && /: (O modelo|A imagem) /.test(erro) && !getRemotionEnvironment().isPlayer) cancelRender(new Error("cena3d: " + erro));
}

type Montar = (THREE: unknown, kit: unknown) => unknown;

/** A função da cena: a de nome `nome` em `cenas`, senão `montar` (ou o `default`). */
export function montarDe(modulo: Record<string, unknown>, nome?: string): Montar | null {
  const cenas = modulo.cenas as Record<string, unknown> | undefined;
  const escolhida = nome && cenas && typeof cenas[nome] === "function" ? cenas[nome] : modulo.montar ?? modulo.default;
  return typeof escolhida === "function" ? (escolhida as Montar) : null;
}

export const Cena3d: React.FC<Cena3dProps> = ({ em, ate, falas = false, escala = 0.5, cena: nomeCena }) => {
  const f = useCurrentFrame();
  const { width, height } = useLayout();
  const bloco = useBloco();
  const palco = useRef<HTMLDivElement>(null);
  const motor = useRef<{ m: ReturnType<typeof criarPlayer>; chave: string } | null>(null);
  const [espera] = useState(() => delayRender("cena3d: o motor 3D"));
  const liberado = useRef(false);
  // a cena pediu um modelo (`kit.modelo`): o render fica segurado até ele abrir E o quadro ser desenhado com ele
  const esperaModelo = useRef<number | null>(null);
  const [volta, redesenhar] = useState(0);
  const t = f / FPS;
  const visivel = t >= em && t < ate;

  // UM efeito cria o motor e desenha o quadro: criado num useEffect, ele nascia DEPOIS do desenho do primeiro
  // quadro (o useLayoutEffect roda antes), e o primeiro quadro de cada aba do render (e todo quadro solto: a prévia,
  // um `frame`) saía sem o 3D. Muda a cena, a escala, as falas ou o tamanho: um motor novo.
  useLayoutEffect(() => {
    if (!palco.current) return;
    const chave = JSON.stringify([nomeCena ?? null, escala, falas, width, height]);
    try {
      if (!motor.current || motor.current.chave !== chave) {
        palco.current.innerHTML = "";
        // o 3D desenha numa fração do quadro final e o navegador amplia (medido na máquina, 2026-11-21: meia
        // resolução é ~3× mais rápida, 0,45 a 1,2 s por quadro com 2 CPUs); no rascunho, que já é menor, sai inteiro
        const pixelRatio = Math.min(1, (1080 * Math.min(1, Math.max(0.25, escala))) / Math.min(width, height));
        const m = criarPlayer(palco.current, { pixelRatio, preservar: true, semObservar: true, legenda: () => falas, endereco: enderecoDoArquivo });
        const montar = montarDe(cena as Record<string, unknown>, nomeCena);
        if (montar) m.carregar(montar as never);
        motor.current = { m, chave };
        if (m.pendente()) {
          if (esperaModelo.current === null) esperaModelo.current = delayRender("cena3d: o modelo ou a imagem da cena", { timeoutInMilliseconds: ESPERA_DO_MODELO_MS });
          void m.pronto().then(() => {
            if (motor.current?.m !== m) return; // um motor novo tomou o lugar: a espera é dele
            pararSeOModeloFalhou(m.erro());
            redesenhar((n) => n + 1);
          });
        } else pararSeOModeloFalhou(m.erro());
      }
      if (visivel) {
        motor.current.m.tamanho(width, height);
        motor.current.m.desenhar(t - em);
      }
    } finally {
      if (esperaModelo.current !== null && motor.current && !motor.current.m.pendente()) {
        continueRender(esperaModelo.current);
        esperaModelo.current = null;
      }
      if (!liberado.current) {
        liberado.current = true;
        continueRender(espera);
      }
    }
  }, [t, em, visivel, width, height, nomeCena, escala, falas, espera, volta]);

  // a caixa existe sempre (o motor nasce nela no primeiro quadro); fora do cartão, escondida. Marcada como a caixa do
  // cartão: quem mede (a prévia do `projeto tela nova`, o editor) vê a tela cheia desenhada
  return <div ref={palco} {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", display: visivel ? "block" : "none" }} />;
};
