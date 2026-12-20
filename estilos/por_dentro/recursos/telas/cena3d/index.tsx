import { useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment, Sequence, staticFile, useCurrentFrame } from "remotion";
import { VideoDaMidia } from "../../peca/cor";
import { marcaDaCaixa, useBloco, useEnderecoFixo, useLinha } from "../../peca/contexto";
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

/** (2026-12-11) Um trecho da cena trocado por um clipe feito dos quadros dela (`imagem video --peca`): a mídia, de
    que segundo a que segundo DA CENA (o 0 é o começo do cartão), e o que conferir diz se a cena mudou depois. */
/** `em` e `ate`: no documento, contados do começo do cartão; aqui já no relógio da peça (o modelo passa todo `em`,
    `ate` e `…Em` dos campos, `camposNoTempo`: o cartão arrastado leva o clipe junto). */
export type ClipeDaCena = { midia: string; em: number; ate: number; cena?: string; quadro?: string };

/** (2026-12-17) Um som de um movimento da cena: o segundo DA CENA, o nome no kit e o volume (% do nível do kit). A cena
    diz os dela em `export const sons` do `cena.js`, o registro da tela os põe no cartão (`campos.sons`) e quem toca é a
    faixa Som, como os de toda tela: nada aqui os toca. */
export type SomDaCena = { em: number; som: string; volume?: number };

/** Os sons declarados, por nome de cena ('' = a `montar`); `null`: o `cena.js` não fala de som. */
export function sonsDeclarados(modulo: Record<string, unknown>): Record<string, unknown[]> | null {
  const s = modulo.sons;
  if (Array.isArray(s)) return { "": s };
  if (!s || typeof s !== "object") return null;
  return Object.fromEntries(Object.entries(s).filter((par): par is [string, unknown[]] => Array.isArray(par[1])));
}

export type Cena3dProps = TelaBase & { falas?: boolean; escala?: number; cena?: string; clipes?: ClipeDaCena[]; sons?: SomDaCena[] };

/** Quantos quadros o clipe leva para entrar sobre a cena: o primeiro quadro dele é o da cena, quase igual (o modelo
    refaz o desenho), e a fusão curta esconde a diferença. Na saída, nenhuma: o último quadro dele é o da cena e ali o
    movimento costuma ser rápido (medido 2026-12-11: o clipe chega no quadro da cena com diferença 8,7 num passo de
    24 por quadro; uma fusão de 4 quadros misturava duas imagens que diferem 37 e deixava um fantasma). */
export const CLIPE_FUSAO_QUADROS = 4;

/** Um clipe por cima do 3D, no tempo exato: cada quadro do arquivo é um quadro da peça (o arquivo já vem a 30 por
    segundo, do tamanho da peça). Irmão do palco, nunca filho: o motor esvazia o palco quando nasce de novo. */
const Clipe: React.FC<{ clipe: ClipeDaCena; width: number; height: number }> = ({ clipe, width, height }) => {
  const linha = useLinha();
  const midia = linha?.midias[clipe.midia];
  const src = useEnderecoFixo(midia);
  const de = Math.round(clipe.em * FPS);
  const n = Math.round((clipe.ate - clipe.em) * FPS);
  if (!midia || !src || !(n > 0)) return null;
  return (
    <Sequence from={de} durationInFrames={n} layout="none">
      <ClipeNoTempo midia={midia} src={src} width={width} height={height} />
    </Sequence>
  );
};

const ClipeNoTempo: React.FC<{ midia: Parameters<typeof VideoDaMidia>[0]["midia"]; src: string; width: number; height: number }> = ({ midia, src, width, height }) => {
  const k = useCurrentFrame();
  const opacidade = Math.max(0, Math.min(1, (k + 1) / (CLIPE_FUSAO_QUADROS + 1)));
  return <VideoDaMidia midia={midia} src={src} muted pauseWhenBuffering style={{ position: "absolute", left: 0, top: 0, width, height, objectFit: "cover", opacity: opacidade }} />;
};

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

export const Cena3d: React.FC<Cena3dProps> = ({ em, ate, falas = false, escala = 0.5, cena: nomeCena, clipes }) => {
  const f = useCurrentFrame();
  const { width, height } = useLayout();
  const bloco = useBloco();
  const palco = useRef<HTMLDivElement>(null);
  const motor = useRef<{ m: ReturnType<typeof criarPlayer>; chave: string } | null>(null);
  const [espera] = useState(() => delayRender("cena3d: o motor 3D"));
  const liberado = useRef(false);
  // (2026-12-10) o registro da tela (`projeto tela nova`) pede a conta dos planos uma vez: ela volta ao agente
  const conferido = useRef(false);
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
        // só num render (no player do cliente não há `process`: a mesma guarda da Peca.tsx)
        if (!conferido.current && getRemotionEnvironment().isRendering && typeof process !== "undefined" && process.env.TIK_CONFERIR_TELA === "1" && !motor.current.m.pendente()) {
          conferido.current = true;
          const conta = motor.current.m.conferir();
          const sons = sonsDeclarados(cena as Record<string, unknown>);
          // (2026-12-20) os jeitos do desenho que a cena usa: a estação compara com o que a pessoa escolheu
          const jeitos = motor.current.m.jeitos();
          if (conta || sons || jeitos.length) console.log("TIK_TELA_AVISO " + JSON.stringify({ linhas: [], avisos: [], ...conta, ...(sons ? { sons } : {}), ...(jeitos.length ? { jeitos } : {}) }));
        }
        // (2026-12-11) a cena desenhada para um clipe (`imagem video --peca`): só a imagem dela, sem rótulo, painel
        // ou legenda (o modelo do clipe redesenharia as letras; na peça elas ficam por cima do clipe), e o plano
        // deste quadro dito (o clipe fica num plano só)
        const doClipe = getRemotionEnvironment().isRendering && typeof process !== "undefined" && process.env.TIK_CENA_DO_CLIPE === "1";
        palco.current?.classList.toggle("so3d", doClipe);
        motor.current.m.desenhar(t - em);
        // a placa de vídeo caiu no meio: o render para aqui (e refaz sem ela) em vez de sair com quadros vazios
        if (motor.current.m.perdeu() && !getRemotionEnvironment().isPlayer) cancelRender(new Error("cena3d: o navegador perdeu o desenho 3D no meio do vídeo"));
        if (doClipe) console.log("TIK_CENA_PLANO " + JSON.stringify(motor.current.m.noSegundo(t - em)));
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
  // cartão: quem mede (a prévia do `projeto tela nova`, o editor) vê a tela cheia desenhada. Os clipes da cena vão
  // por cima do palco, ao lado dele (o motor é dono do palco inteiro); os rótulos, o painel e a legenda do palco
  // ficam por cima dos clipes (z-index no motor), contidos aqui (isolation: um cartão depois deste os cobre)
  return (
    <div {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", isolation: "isolate", display: visivel ? "block" : "none" }}>
      <div ref={palco} style={{ position: "absolute", left: 0, top: 0, width, height }} />
      {(clipes ?? []).map((c, i) => (
        <Clipe key={`${i}-${c.midia}`} clipe={c} width={width} height={height} />
      ))}
    </div>
  );
};
