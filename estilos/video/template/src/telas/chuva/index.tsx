import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { c, FPS, mix, useLayout } from "../../theme";
import { marcaDaCaixa, useArquivo, useBloco, useLinha } from "../../peca/contexto";
import { useLadoDaPessoa } from "../../peca/atravessa";
import type { TelaBase } from "../base";
import { Adesivo as Desenho, ADESIVOS_NOMES, type NomeDoAdesivo } from "../videos/adesivos";
import { CAIXA, CANTO, COISAS_PROPRIAS, PESADA, Simbolos, UsaSimbolo, VIRA, type CoisaPropria } from "./coisas";

/* CHUVA (2026-12-10, o dono: "o ideal é ter como fazer chover qualquer coisa"): muitas coisas iguais caindo pelo
   quadro inteiro, em profundidade. Cada peça tem a sua distância (z de 0, longe, a 1, perto): as de longe são
   pequenas, lentas e um pouco desfocadas; as de perto, grandes, rápidas e desfocadas como fora de foco de uma
   lente. Elas giram em 3D enquanto caem (a nota vira e plana de um lado para o outro; a moeda e o comprimido
   caem pesados, girando). Atravessa a pessoa (peca/atravessa.ts): com ela recortada na frente, as de longe caem
   atrás dela e as de perto na frente. Tudo é conta do quadro com um sorteio fixo pelo id do cartão: o mesmo
   quadro sai igual no player, no rascunho e no final, e as duas camadas sorteiam as mesmas peças. */

export const CHUVA_COISAS = [...COISAS_PROPRIAS, ...ADESIVOS_NOMES.filter(n => n !== "dinheiro")] as const;
export type CoisaDaChuva = CoisaPropria | Exclude<NomeDoAdesivo, "dinheiro">;

export type ChuvaProps = TelaBase & {
  /** o que chove: "nota" (padrão), "moeda", "comprimido", "capsula", "confete" ou um desenho dos adesivos */
  coisa?: CoisaDaChuva;
  /** uma imagem sem fundo (PNG) que chove no lugar do desenho */
  imagem?: string;
  /** quanto chove: "pouca", "media" (padrão) ou "muita" */
  quantidade?: "pouca" | "media" | "muita";
};

/** Quantas peças ficam no quadro ao mesmo tempo (as outras já caíram ou ainda vão cair). */
const NA_TELA = { pouca: 10, media: 18, muita: 30 } as const;
/** O lado maior de cada coisa, em px de um quadro de 1920 (a de distância média; perto ela cresce até 2×). */
const TAMANHO: Record<string, number> = { nota: 260, moeda: 125, comprimido: 110, capsula: 175, confete: 50, imagem: 200, adesivo: 150 };
/** Da distância: o tamanho, o tempo da queda e o desfoque de cada faixa. */
const LONGE = 0.22;
const PERTO = 0.82;
/** Onde as duas camadas se dividem: de `METADE` para cá, a peça cai na frente da pessoa recortada. */
const METADE = 0.5;

/** Um sorteio fixo: o mesmo `i` e `k` dão sempre o mesmo número entre 0 e 1. */
const sorteio = (semente: number, i: number, k: number) => {
  const s = Math.sin(semente * 0.0137 + i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
const sementeDe = (id: string) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % 100000;
};

type Peca = { i: number; z: number; de: number; dura: number; x0: number; balanca: number; freq: number; fase: number; giroZ: number; velZ: number; velY: number; velX: number; cor: string };

/** As peças de uma chuva de `em` a `ate`: a distância espalhada por igual (a sequência áurea), a queda de cada uma,
    e a hora em que começa (umas já no ar no primeiro quadro, nenhuma passando do fim). */
export const pecasDaChuva = (id: string, em: number, ate: number, naTela: number, pesada: boolean, cores: string[]): Peca[] => {
  const semente = sementeDe(id.replace(/^~/, ""));
  const queda = (z: number) => (pesada ? 0.85 + (1 - z) * 1.05 : 1.15 + (1 - z) * 1.45);
  const media = queda(0.5);
  const total = Math.max(4, Math.min(140, Math.round((naTela * (ate - em + 0.5 * media)) / media)));
  return Array.from({ length: total }, (_, i) => {
    const r = (k: number) => sorteio(semente, i, k);
    const z = (i * 0.6180339887 + r(1) * 0.12) % 1;
    const dura = queda(z) * (0.9 + r(2) * 0.2);
    const cedo = em - 0.5 * dura;
    const tarde = Math.max(cedo + 0.01, ate - dura);
    const de = cedo + ((i + r(3)) / total) * (tarde - cedo);
    const lado = r(9) < 0.5 ? -1 : 1;
    return {
      i,
      z,
      de,
      dura,
      x0: -0.04 + r(4) * 1.08,
      balanca: pesada ? 0.006 : 0.03 + r(5) * 0.03,
      freq: 0.55 + r(6) * 0.6,
      fase: r(7) * Math.PI * 2,
      giroZ: r(8) * 360,
      velZ: lado * (pesada ? 120 + r(10) * 260 : 25 + r(10) * 70),
      velY: (pesada ? 260 + r(11) * 380 : 150 + r(11) * 240) * (r(12) < 0.5 ? -1 : 1),
      velX: pesada ? 90 + r(13) * 200 : 0,
      cor: cores[Math.floor(r(14) * cores.length)] ?? "#ffffff",
    };
  });
};

export const Chuva: React.FC<ChuvaProps> = ({ em, ate, coisa, imagem, quantidade }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  const arquivo = useArquivo();
  const lado = useLadoDaPessoa();
  const t = frame / FPS;
  if (t < em || t >= ate) return null;

  const id = bloco?.id ?? "chuva";
  const prefixo = `chuva-${id.replace(/^~/, "").replace(/[^\w-]/g, "")}-`;
  const midia = imagem ? linha?.midias[imagem] : undefined;
  const src = imagem && midia?.tipo === "imagem" ? arquivo(imagem) : null;
  const escolhida = (CHUVA_COISAS as readonly string[]).includes(coisa ?? "") ? (coisa as CoisaDaChuva) : "nota";
  const propria = !src && (COISAS_PROPRIAS as readonly string[]).includes(escolhida) ? (escolhida as CoisaPropria) : null;
  const pesada = propria ? PESADA[propria] : false;
  // um desenho dos adesivos e a imagem do cliente são coisas: inclinam, nunca ficam de lado como uma folha
  const vira = propria ? VIRA[propria] : false;
  const [cw, ch] = propria ? CAIXA[propria] : [100, 100];
  const cores = [c.accent, c.second, "#ffffff", mix(c.accent, "#ffffff", 0.45)];
  const pecas = pecasDaChuva(id, em, ate, NA_TELA[quantidade ?? "media"] ?? NA_TELA.media, pesada, cores);

  const W = layout.width;
  const H = layout.height;
  // a régua: o lado MENOR do quadro, com 1080 = um quadro deitado de 1920 (o Reels cai com o mesmo tamanho de peça)
  const k = Math.min(W, H) / 1080;
  const base = (src ? TAMANHO.imagem : propria ? TAMANHO[propria] : TAMANHO.adesivo)! * k;

  const desenho = (p: Peca, largura: number) =>
    src ? (
      <Img src={src} style={{ width: largura, height: largura, objectFit: "contain", display: "block" }} />
    ) : propria ? (
      <UsaSimbolo prefixo={prefixo} coisa={propria} cor={p.cor} largura={largura} />
    ) : (
      <Desenho nome={escolhida as NomeDoAdesivo} tamanho={largura} />
    );

  const umaPeca = (p: Peca) => {
    const q = (t - p.de) / p.dura;
    if (q < 0 || q > 1) return null;
    const largura = base * (0.4 + 1.6 * p.z);
    const alto = propria ? (largura * ch) / cw : largura;
    const s = t - p.de;
    // a queda: do alto, fora do quadro, até passar do pé; a pesada acelera, a leve plana quase no mesmo passo
    const topo = -alto * 0.8 - H * 0.04;
    const pe = H + alto * 0.8;
    const anda = pesada ? 0.45 * q + 0.55 * q * q : 0.82 * q + 0.18 * q * q;
    const y = topo + (pe - topo) * anda;
    const x = p.x0 * W + Math.sin(s * p.freq * Math.PI * 2 + p.fase) * p.balanca * W - largura / 2;
    // o giro 3D: a leve vira e balança o corpo junto com o balanço (a nota que plana); a pesada gira solta
    const rz = p.giroZ + p.velZ * s + (pesada ? 0 : Math.cos(s * p.freq * Math.PI * 2 + p.fase) * 22);
    // um sólido só inclina (até ~35°): de lado ele continua com a largura dele
    const ry = vira ? p.velY * s : Math.sin(s * 1.3 + p.fase) * 32;
    const rx = !vira ? Math.sin(s * 1.1 + p.fase * 1.3) * 28 : pesada ? p.velX * s : Math.sin(s * p.freq * Math.PI * 2 + p.fase) * 48;
    return (
      <div
        key={p.i}
        data-peca-da-chuva
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: largura,
          height: alto,
          pointerEvents: "none",
          transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(${(largura * 5).toFixed(0)}px) rotateZ(${rz.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg)`,
          backfaceVisibility: "visible",
        }}
      >
        {desenho(p, largura)}
        {/* a luz da face: escurece quando ela vira de lado ou de costas, e brilha um instante quando fica de frente
            para a câmera (a conta da normal: cos(rx)·cos(ry)); só nos desenhos de contorno conhecido */}
        {propria && <Face canto={CANTO[propria]} rx={rx} ry={ry} />}
      </div>
    );
  };

  // as quatro faixas de distância, cada uma com um filtro só (nunca um por peça): longe desfocada e apagada, o meio
  // nítido com sombra, perto desfocada como fora do foco
  const faixa = (de: number, ate_: number, filtro: string) => {
    const aqui = pecas.filter(p => p.z >= de && p.z < ate_).map(umaPeca).filter(Boolean);
    return aqui.length ? <AbsoluteFill style={{ filter: filtro, pointerEvents: "none" }}>{aqui}</AbsoluteFill> : null;
  };
  const sombra = `drop-shadow(0 ${(10 * k).toFixed(1)}px ${(12 * k).toFixed(1)}px rgba(0,0,0,.38))`;
  const atras = lado !== "frente";
  const frente = lado !== "atras";

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }} data-chuva={escolhida}>
      {/* a caixa que o editor mede: o quadro inteiro (a conferência sabe que ela atravessa, e não pede lugar a ela) */}
      {atras && <div {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />}
      {propria && <Simbolos prefixo={prefixo} coisa={propria} cor={c.accent} cores={cores} />}
      {atras && faixa(0, LONGE, `blur(${(2.2 * k).toFixed(1)}px) brightness(.82) saturate(.85)`)}
      {atras && faixa(LONGE, METADE, sombra)}
      {frente && faixa(METADE, PERTO, sombra)}
      {frente && faixa(PERTO, 1.01, `blur(${(6 * k).toFixed(1)}px)`)}
    </AbsoluteFill>
  );
};

const Face: React.FC<{ canto: string; rx: number; ry: number }> = ({ canto, rx, ry }) => {
  const nz = Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180);
  const escuro = 0.46 * (1 - Math.abs(nz)) + (nz < 0 ? 0.06 : 0);
  const brilho = Math.max(0, Math.abs(nz) - 0.93) / 0.07;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: canto,
        pointerEvents: "none",
        background: brilho > 0.01 ? `linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,${(0.42 * brilho).toFixed(3)}) 50%, rgba(255,255,255,0) 70%)` : undefined,
        boxShadow: `inset 0 0 0 9999px rgba(0,0,0,${escuro.toFixed(3)})`,
      }}
    />
  );
};
