import { comAparencia, erroDaAparencia } from "../telas/aparencia";
import { KIT, type SfxEvent, type SfxKind } from "../sfx/kit";
import { estiloDaConta, FORMATOS_DE_VIDEO, FPS, layoutOf, luminance, type Caixa as Area, type FormatId, type Layout, type Orientacao } from "../theme";
import { tomDoChaoDaFicha } from "../telas/peso_da_ficha";
import { tomDoChaoEm, type TomDoChao } from "../telas/legenda/chao";
import { slideTamanhoDaPeca } from "./slide_desenho";
import { cortesDosTrechos } from "../telas/sons_da_tela";
import { erroDoEscuro } from "./escuro";
import { entradaDaMusica, rampaDaMusica, saidaDaMusica } from "./descida_da_musica";
import { BORRAO_DO_SOCO, FORCA_DO_SOCO, forcaValida, SOCO, socoDaForca } from "./soco";
import { lerSob, sobAgoraDe, sobNovo, type EstadoDoSob } from "./sob";
import type { Aparencia, Bipe, Cartao, CurvaDoZoom, Documento, Efeito, EntraDe, Filtro, Midia, Musica, Passagem, PecaProps, PecaSlides, Slide, Sobreposta, Trecho, Zoom } from "./tipos";
import { golpes, type GolpeLido } from "./pancada";
import { forcaDaPessoa, pessoasDaPeca, type PessoaNaLinha } from "./recorte";
import { apagouEm, ehBrilho, erroDaLuzApaga, VEU_DO_BRILHO, type Brilho } from "./luz";

/* A linha do tempo que sai do documento, e a conferência dele. Tudo aqui é função do dado: nada é lido
   de arquivo, nada é calculado quando o módulo carrega. Um documento quebrado nunca joga erro: o que não
   dá para desenhar sai, com o motivo em `erros`; `fatal` diz quando não há nem a peça. O editor muda o
   documento a cada gesto (no meio de um arrasto ele passa por estados sem sentido). */

export { FORMATOS_DE_VIDEO };

/** Um efeito na linha: o do kit (`kind`), ou um arquivo de `midias` (`midia`) que toca no lugar dele, desde
    `t - lead`, inteiro (`dura` s). */
export type EfeitoNaLinha = SfxEvent & { midia?: string; lead?: number; dura?: number };

/** O pico de todo arquivo do kit (scripts/build_sfx.py): -3 dBFS. */
const PICO_DO_KIT = Math.pow(10, -3 / 20);
/** Um efeito-arquivo cujo pico mais alto chega até aqui depois do começo soa ali (o kit faz o mesmo com `lead`). */
const LEAD_MAX = 0.6;

/** (2026-11-18) Um som de banco tem o próprio nível: o ganho que leva o pico dele ao pico do kit (o `gain` do kit
    vale para um arquivo que chega a -3 dBFS), entre ×0,25 e ×4, e o segundo do pico (o `lead`, até `LEAD_MAX`),
    lidos dos picos da mídia (`onda`, ~8 por segundo). Sem picos, o arquivo como é e no começo. */
export const somDoArquivo = (m: Midia) => {
  const onda = Array.isArray(m.onda) ? m.onda.filter(p => num(p) && p >= 0) : [];
  const dura = num(m.duracao) && m.duracao > 0 ? m.duracao : undefined;
  const pico = onda.length ? Math.max(...onda) : 0;
  if (pico < 0.02) return { ganho: 1, lead: 0, dura };
  const porSegundo = dura ? onda.length / dura : 8;
  const quando = onda.indexOf(pico) / porSegundo;
  return { ganho: Math.min(4, Math.max(0.25, PICO_DO_KIT / pico)), lead: quando <= LEAD_MAX ? Math.round(quando * 1000) / 1000 : 0, dura };
};
/** Uma sobreposta com `tamanho` 100 tem esta parte da altura do quadro. */
export const ALTURA_PADRAO = 0.34;
/** Quanto dura cada passagem de uma sobreposta (s). `soco`: entra 10% mais perto e assenta; `clarao`: o
    bloco entra (ou sai) no corte, sob um clarão branco que some neste tempo; `viagem`: desliza com borrão. */
export const PASSAGEM: Record<Passagem, number> = { corte: 0, empurrar: 0.2, esmaecer: 0.4, soco: 0.3, clarao: 0.33, viagem: 0.35, descida: 0.35, preto: 0.47, queimado: 0.67, luz: 0.8, dissolver: 0.4, apagao: 0.5, forma: 0.8,
  // (2026-12-07, CONTRATO_PEDIDOS 152) a saída dos quadradinhos (a entrada: `QUADRADINHOS.entra`)
  vira: 0.5, quadradinhos: 0.4, amassar: 1.0,
  // (2026-12-07, CONTRATO_PEDIDOS 150) a luz
  estouro: 0.43, holofote: 0.43, lampejo: 0.37, particulas: 1,
  // (2026-12-11, CONTRATO_PEDIDOS 163) o túnel de um corte da gravação (`TUNEL`)
  tunel: 0.5,
  // (2026-12-20, CONTRATO_PEDIDOS 191) a varredura de um corte da gravação (`VARREDURA`): 16 quadros
  varredura: 16 / FPS };
/** (2026-11-17, o dono: "filme queimando, um swipe, ou qualquer coisa que soe mais natural") As passagens que
    COBREM um corte seco, como o clarão: o bloco entra (ou sai) no corte e um véu por cima de tudo esconde a
    emenda. `antes`/`depois` em segundos em volta do corte, `segura` no auge. `preto`: mergulho no preto (fim de
    capítulo, assunto sério); `queimado`: filme queimando (laranja e vermelho que estouram em branco); `luz`: luz
    vazando (âmbar que atravessa o quadro). O auge cai no quadro do corte.
    (2026-11-19, os reels do Cliente B, medidos quadro a quadro em `editor_build/referencias/cliente_b/ESTUDO.md`; o
    dono: "podemos ter os 2 tipos e deixa o agente decidir qual usar") `queimado`: 10 quadros esquentando do vermelho
    ao amarelo forte, 2 no auge, 8 saindo em faixas por um lado; `apagao`: 7 quadros escurecendo em linha reta, 1
    preto (o corte), 7 voltando com âmbar por cima, e a imagem limpa num corte seco. */
export const VEU = {
  preto: { antes: 6 / FPS, segura: 2 / FPS, depois: 6 / FPS },
  queimado: { antes: 10 / FPS, segura: 2 / FPS, depois: 8 / FPS },
  luz: { antes: 9 / FPS, segura: 0, depois: 15 / FPS },
  apagao: { antes: 7 / FPS, segura: 1 / FPS, depois: 7 / FPS },
  // (2026-11-22, o filme de lançamento: a estrela da iBanPay que cobre o quadro) `forma`: 10 quadros com a forma
  // na cor da marca crescendo do meio até cobrir tudo, 2 cobrindo (o corte), 12 abrindo do meio na cena nova
  forma: { antes: 10 / FPS, segura: 2 / FPS, depois: 12 / FPS },
  // (CONTRATO_PEDIDOS 150) os véus de luz com desfoque, quadro a quadro em luz.ts: o estouro, a luz do alto, o lampejo
  ...VEU_DO_BRILHO
} as const;
export type Veu = keyof typeof VEU;
export const ehVeu = (p: string | undefined): p is Veu => p === "preto" || p === "queimado" || p === "luz" || p === "apagao" || p === "forma" || p === "estouro" || p === "holofote" || p === "lampejo";
/** (2026-11-19) As passagens de um corte da PRÓPRIA gravação (`Trecho.entra`/`sai`): só as que cobrem um corte seco.
    Dissolver e deslizar entre dois trechos pedem os dois vídeos tocando juntos: não existem aqui. */
export const PASSAGEM_DO_TRECHO: readonly Passagem[] = ["corte", "preto", "queimado", "apagao", "luz", "clarao", "soco", "forma", "estouro", "holofote", "lampejo", "tunel", "varredura"];
const DITAS_DO_TRECHO = '"corte", "preto", "queimado", "apagao", "luz", "clarao", "soco", "forma", "estouro", "holofote", "lampejo", "tunel" ou "varredura"';
/** (163, 191) As que são SÓ do corte da gravação: um cartão ou uma imagem por cima nunca as leva. */
const SO_DO_CORTE: readonly Passagem[] = ["tunel", "varredura"];

/* (2026-12-11, CONTRATO_PEDIDOS 163; a entrada de um vídeo de referência, medida quadro a quadro) O TÚNEL num corte da
   gravação (no 1º trecho: como o vídeo abre). No corte a imagem nova está longe, pequena e esticada na direção de quem
   olha (`longe` da caixa, `estica` vezes mais alta que larga), num ponto um pouco acima do meio (`ponto`, % da caixa:
   onde costuma estar o rosto), borrada (`borrao`, larguras do quadro); em `PASSAGEM.tunel` ela chega, depressa no começo e
   devagar no fim (o cubo), as beiras dela somem no escuro (uma máscara que abre junto) e atrás dela riscos claros saem
   do mesmo ponto (Gravacao.tsx, `Tunel`). Só a página desenha
   esses quadros (camadas.ts): a janela do arquivo do caminho rápido é a câmera sem o túnel (`cameraDoArquivo`). */
export const TUNEL = { longe: 0.36, estica: 3, ponto: { x: 50, y: 38 }, borrao: 0.002 };
/** Quanto do túnel aberto em `em` ainda falta em `t`: 1 no corte, 0 quando a imagem assentou (e fora dele). */
export const tunelEm = (em: number, t: number) => (t >= em && t < em + PASSAGEM.tunel ? (1 - (t - em) / PASSAGEM.tunel) ** 3 : 0);

/* (2026-12-20, CONTRATO_PEDIDOS 191; o anúncio do clone aprovado pelo o dono: a pessoa troca de roupa falando) A
   VARREDURA num corte entre dois trechos da gravação na MESMA caixa: o trecho novo começa no corte, com o som dele, e é
   visto só acima da linha; o ÚLTIMO quadro do de antes fica parado por baixo, no mesmo elemento dele (`Trechos`,
   Gravacao.tsx: nunca dois vídeos tocando). `caminho`: em que altura da caixa a linha está em cada parte do tempo (sai
   devagar do alto e desce depressa). Só a página desenha esses quadros (camadas.ts). */
export const VARREDURA = { caminho: [[0, 0.02], [0.35, 0.22], [1, 1.04]] as [number, number][] };
/** A varredura de um corte: do trecho `de` para o `id`, do quadro `f0` por `n` quadros, na caixa dos dois. */
export type Varredura = { id: string; de: string; f0: number; n: number; caixa: Area; raio: number };
/** A altura da linha (0 no alto da caixa, 1 no pé dela) com `p` do tempo andado (0 a 1). */
export const linhaDaVarredura = (p: number) => {
  const c = VARREDURA.caminho;
  const i = p <= c[1]![0] ? 0 : 1;
  const [a, b] = [c[i]!, c[i + 1]!];
  return a[1] + ((b[1] - a[1]) * Math.max(0, Math.min(1, p) - a[0])) / (b[0] - a[0]);
};

/* (2026-12-07, CONTRATO_PEDIDOS 152, um vídeo de referência,
   medido quadro a quadro) As passagens que NASCEM DA PEÇA. Num cartão e numa imagem por cima
   quem as desenha é uma camada em volta do bloco (peca/passa.tsx): a tela vê um corte. A saída (`quadradinhos`,
   `amassar`) acontece DEPOIS do `ate`, com o bloco parado no último quadro dele (`saidasDaPeca`); passando do fim do
   vídeo, ela anda para dentro e acaba no último quadro. */
export const daPeca = (p: Passagem | undefined): p is "vira" | "quadradinhos" | "amassar" => p === "vira" || p === "quadradinhos" || p === "amassar";
/** Só entrada (`vira`) e só saída (`amassar`): na outra ponta é um erro dito, e o bloco fica com a de sempre. */
export const SO_ENTRADA: readonly Passagem[] = ["vira"];
export const SO_SAIDA: readonly Passagem[] = ["amassar"];
/** Os quadradinhos montam em 1,2 s, acelerando (5:55,5 do vídeo de referência), e desfazem em 0,4 s (1:34). */
export const QUADRADINHOS = { entra: 1.2, sai: 0.4 } as const;
/** Quanto uma passagem que nasce da peça leva (s): a duração dita (`entraDur`/`saiDur`), senão a dela. */
export const duracaoDaPeca = (p: "vira" | "quadradinhos" | "amassar", ponta: "entra" | "sai", dur?: number) => (num(dur) && dur > 0 ? dur : p === "quadradinhos" ? QUADRADINHOS[ponta] : PASSAGEM[p]);
/** A ÍRIS (a `forma` com `entraDe`, 0:13,6 do vídeo de referência a 1080p): o círculo cobre o quadro em 5 quadros, acelerando (o raio
    ×1,7 por quadro), segura 1 (o corte) e abre em 6. Sem `entraDe`, a `forma` de sempre (`VEU.forma`). */
export const VEU_DA_IRIS = { antes: 5 / FPS, segura: 1 / FPS, depois: 6 / FPS } as const;
/** De onde uma entrada nasce, ou null quando o campo não diz nem um bloco nem um ponto. */
export const entraDeValido = (v: unknown): EntraDe | null => {
  if (!objeto(v)) return null;
  if (texto(v.bloco)) return v.peca === undefined ? { bloco: v.bloco } : texto(v.peca) ? { bloco: v.bloco, peca: v.peca } : null;
  if (v.bloco === undefined && num(v.x) && num(v.y) && v.x >= 0 && v.x <= 100 && v.y >= 0 && v.y <= 100) return { x: v.x, y: v.y };
  return null;
};
/** (152) Uma origem guardada na página enquanto um bloco nasce dela: o `id` de quem nasce (num corte da gravação,
    `trecho:<id>`), o segundo do corte `t`, a janela [de, ate) em que a cópia escondida da origem existe (peca/passa.tsx,
    `Origens`: a origem congelada no quadro antes do corte, medida em cada quadro), e o bloco (e a peça) de origem. */
/** A `forma` num quadro: `u` = segundos desde o corte; com `de` é a íris (`VEU_DA_IRIS`); `cor` = a `entraCor` dita;
    `id` = quem nasce (a chave das `nascem`). */
export type FormaNoQuadro = { u: number; de?: EntraDe; cor?: string; id?: string };
export type Nasce = { id: string; tipo: "vira" | "forma"; t: number; de: number; ate: number; origem: { bloco: string; peca?: string; cartao: boolean } | { x: number; y: number } };

/** (2026-11-19, os zooms do Cliente B) O jeito de andar de um zoom, de 0 a 1: `suave` (devagar no começo e no
    fim: a de sempre), `direta` (anda logo e assenta devagar: cubic-bezier(0.15, 0, 0.35, 1), medida no reel dele,
    com 1/4 do tempo ela já andou 40 %) e `constante` (o mesmo passo do começo ao fim: o zoom bem devagar). */
export const CURVAS_DO_ZOOM: readonly CurvaDoZoom[] = ["suave", "direta", "constante"];
const bezier = (x1: number, y1: number, x2: number, y2: number) => (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) {
    const t = (lo + hi) / 2;
    if (3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t < x) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
};
const DIRETA = bezier(0.15, 0, 0.35, 1);
export const curvaDoZoom = (c: CurvaDoZoom | undefined): ((p: number) => number) =>
  c === "direta" ? DIRETA : c === "constante" ? (p: number) => Math.min(1, Math.max(0, p)) : suave;
/** `viagem` e `descida` são a mesma passagem (desliza com borrão, quem acaba ali parte junto); só o eixo muda:
    a `viagem` vai de lado, a `descida` de baixo para cima (G4: no filme antigo a câmera também descia). */
export const viaja = (p: string | undefined) => p === "viagem" || p === "descida";
/** As passagens em que o bloco DESLIZA (e leva junto a gravação, quando ele enche o quadro). */
const DESLIZA: Passagem[] = ["empurrar", "viagem", "descida"];
/** Quanto uma foto que enche o quadro cresce enquanto aparece, quando o documento não diz (`aproxima`). */
const LENTO = 0.07;
/** A força de um véu em `t` em volta de um corte em `tc` (s): sobe em `antes`, 1 no quadro do corte (e por
    `segura`), desce em `depois`. Sobe em curva (quadrado) e desce mais devagar. */
export const envelope = (t: number, tc: number, antes: number, depois: number, segura = 0) =>
  t < tc - antes || t >= tc + segura + depois ? 0 : t < tc ? ((t - (tc - antes)) / antes) ** 2 : t < tc + segura ? 1 : (1 - (t - tc - segura) / depois) ** 1.6;
/** Uma semente estável de um texto (o id do bloco): o mesmo véu em todo render, em todo navegador. */
export const sementeDe = (texto: string) => [...texto].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

// (2026-11-25) o soco de um bloco e a força dele moram em `soco.ts` (o cartão lê de lá sem importar a linha inteira)
export { BORRAO_DO_SOCO, FORCA_DO_SOCO, SOCO, socoDaForca };
/** (2026-11-21, o reel de autoridade medido: a volta à tela cheia entra ~1,3× e assenta em ~0,3 s; o dono: "zoom
    in e zoom out em algumas partes", "parece que tirando zoom") quanto mais perto a GRAVAÇÃO entra num `soco` de
    corte numa peça de tela dividida (uma com `quadro` em algum trecho): o dobro do de um bloco. Nas outras, o de
    sempre (uma peça entregue nasce como era). */
export const SOCO_DO_CORTE = 0.2;
/** O borrão de um soco mais forte que `padrao` em `t` (larguras do quadro): `BORRAO_DO_SOCO`, suave até sumir. */
export const borraoDoSoco = (em: number, forte: number, padrao: number, t: number) =>
  t >= em && forte > padrao ? BORRAO_DO_SOCO.largura * (forte - padrao) * (1 - suave(Math.min(1, (t - em) / BORRAO_DO_SOCO.dura))) : 0;
/** O clarão no auge (branco quase cheio) e quanto ele leva para subir antes de uma saída. */
export const CLARAO = { auge: 0.85, sobe: 0.1 };
/** Quanto o vídeo leva para escurecer sob um cartão com `escurece` (s), e o quanto escurece e desfoca. */
export const SOB = { tempo: 8 / FPS, brilho: 0.5, desfoque: 14 };
/** (2026-11-29, CONTRATO_PEDIDOS 134) O bipe de TV, como o contrato (`BIPE`): o tom, o pico dele na mistura (em
    fração do fundo de escala: o nível do arquivo da gravação, antes do volume da peça) e o bipe mais curto. É o som
    que o dono escolheu na prova de 2026-11-28 (um `sine` do ffmpeg, 1/8, no volume 0,22): bordas secas, sem rampa;
    a fala some no mesmo quadro em que o tom entra. */
export const BIPE = { hz: 1000, pico: 0.0275, minimo: 0.05 } as const;
/** O arquivo do tom (`public/sfx/bipe.wav`: 1 kHz, 1 s = 1000 ciclos inteiros, pico de −3 dBFS como o kit; toca em laço). */
export const ARQUIVO_DO_BIPE = "sfx/bipe.wav";
const PICO_DO_ARQUIVO_DO_BIPE = Math.pow(10, -3 / 20);
/** O volume do `<Audio>` do tom: o pico dele na mistura é o `BIPE.pico`. */
export const VOLUME_DO_BIPE = BIPE.pico / PICO_DO_ARQUIVO_DO_BIPE;
/** Um bipe na linha: do quadro `f0` (o primeiro mudo, o primeiro do tom) ao `f1` (o primeiro em que a fala volta). */
export type BipeNaLinha = Bipe & { f0: number; f1: number };

/** A rampa do som em cada borda de um trecho, em quadros (um corte seco no som estala). */
export const RAMPA_DO_SOM = 2;
/** O jeito de cada filtro, como um `filter` de CSS. */
export const FILTRO: Record<Filtro, string> = { pb: "grayscale(1) contrast(1.16) brightness(0.8)", noite: "contrast(1.05) saturate(0.6) brightness(0.55)", sepia: "sepia(0.35) saturate(0.7) contrast(1.04)" };
const FILTROS_DITOS = Object.keys(FILTRO).map(f => `"${f}"`).join(", ").replace(/, (?=[^,]*$)/, " ou ");
/** A maior escala que um zoom desenha (o contrato vai até 4; acima disso é dado errado). */
export const ESCALA_MAX = 8;

const F = (s: number) => Math.round(s * FPS);
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** (152) As cópias escondidas das origens no quadro `q` (Cartoes.tsx, `Origens`): enquanto quem nasce de um CARTÃO passa
    (a janela [de, ate) da `Nasce`), uma cópia dele com o id "~<id>", sem passagem nem ênfase, congelada no quadro antes
    do corte (`congelaEm`: o mesmo em toda a janela). Muda: uma tela não toca som (os sons do vídeo são os `efeitos` do
    documento, e a cópia não está nele). */
export const origensNoQuadro = (linha: Pick<Linha, "nascem" | "cartoes">, q: number): { nasce: string; copia: Cartao; congelaEm: number }[] =>
  linha.nascem.flatMap(n => {
    const o = n.origem;
    if (!("bloco" in o) || !o.cartao || q < F(n.de) || q >= F(n.ate)) return [];
    const c = linha.cartoes.find(x => x.id === o.bloco);
    return c ? [{ nasce: n.id, copia: { ...c, id: `~${c.id}`, entra: "corte", sai: "corte", enfase: undefined }, congelaEm: Math.max(0, F(n.t) - 1) }] : [];
  });
const texto = (v: unknown): v is string => typeof v === "string" && v !== "";
const objeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const limite = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const seg = (n: number) => `${n.toFixed(2)}s`;
const r6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** Devagar no começo e no fim, como uma câmera que anda (0 → 1). */
export const suave = (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};

/* ---------- os tempos dentro dos campos de um cartão ---------- */

const TEMPO = /^(em|ate|.+Em)$/;
/** Um valor com cada tempo dele passado por `f`: os campos `em`, `ate` e `…Em` em qualquer nível, e o
    começo e o fim (`s`, `e`) de cada palavra de `palavras`. */
export const nosTempos = (valor: unknown, f: (t: number) => number, palavras = false): unknown => {
  if (Array.isArray(valor)) return valor.map(v => nosTempos(v, f, palavras));
  if (!objeto(valor)) return valor;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(valor)) {
    if (num(v) && (TEMPO.test(k) || (palavras && (k === "s" || k === "e")))) out[k] = r6(f(v));
    else out[k] = nosTempos(v, f, palavras || k === "palavras");
  }
  return out;
};
/** Os campos de um cartão com os tempos no relógio da peça (no documento eles contam do `em` do cartão:
    o cartão arrastado leva junto os itens que acendem, a frase que entra, as palavras da legenda). */
export const camposNoTempo = (campos: Record<string, unknown>, em: number) => nosTempos(campos, t => t + em) as Record<string, unknown>;
/** O contrário: os campos de uma tela do roteiro antigo, com os tempos contados do `em` dela. */
export const camposDoCartao = (campos: Record<string, unknown>, em: number) => nosTempos(campos, t => t - em) as Record<string, unknown>;

/* ---------- a gravação e a câmera ---------- */

/** Um trecho na linha: de que quadro a que quadro da peça ele toca, e o que ele é: a imagem e o som de um
    vídeo, só o som (uma narração: o fundo da peça aparece, ou a `imagem` dela), uma imagem parada, ou nada
    (só o fundo). */
export type TrechoNaLinha = Trecho & {
  f0: number;
  n: number;
  tipo: "video" | "audio" | "imagem" | "vazio";
  /** o arquivo cuja imagem este trecho mostra: o vídeo, a imagem, ou a `imagem` de uma narração. Sem ele o
      trecho não tem imagem (aparece o fundo da peça). A câmera e um cartão que segue a imagem leem daqui. */
  figura?: Midia;
  /** onde a imagem dele é desenhada, e se o fundo é ela mesma desfocada */
  caixa: Area;
  fundoDesfocado: boolean;
  /** (2026-12-11, CONTRATO_PEDIDOS 164) a pessoa numa moldura acesa: no visual com brilho, a caixa de um `quadro`
      solta no quadro (`soltaNoQuadro`). Em volta, o chão escuro com brilho no lugar do próprio desfoque; a caixa com
      canto, fio e halo da marca (Gravacao.tsx); a página desenha os quadros dele (camadas.ts). */
  moldura?: boolean;
  /** (2026-12-20, CONTRATO_PEDIDOS 191) o canto redondo da caixa (`quadro.canto`), em px do quadro; 0 = reta. Só numa caixa
      solta sobre o próprio desfoque: a faixa da tela dividida (da largura do quadro) some na emenda e não tem canto. */
  raio: number;
};

/** (CONTRATO_PEDIDOS 164) Uma caixa que não toca nenhuma beira do quadro: só ela vira moldura no visual com brilho
    (a tela dividida, da largura do quadro, fica como sempre). */
export const soltaNoQuadro = (b: Area, L: { width: number; height: number }) =>
  b.left > 0.5 && b.top > 0.5 && b.left + b.width < L.width - 0.5 && b.top + b.height < L.height - 0.5;

/** Onde a imagem de um trecho é desenhada: a caixa do formato; ou o quadro inteiro (`cobrir`); ou a imagem
    INTEIRA dentro do quadro, sobre o próprio desfoque (`inteiro`: precisa do tamanho do arquivo); ou (2026-11-20,
    CONTRATO_PEDIDOS 96, a tela dividida) a caixa do `quadro` dele, que a imagem cobre, sobre o próprio desfoque. */
export const caixaDoTrecho = (L: Layout, encaixe: Trecho["encaixe"], dims: { W: number; H: number } | null, quadro?: Trecho["quadro"], janela?: boolean): { caixa: Area; fundoDesfocado: boolean } => {
  // (2026-11-22) a janela: a caixa do `quadro` dela, ou a imagem inteira em 74% da largura (até 78% da altura), no
  // meio; em volta fica o fundo da peça, nunca o próprio desfoque
  if (janela) {
    if (quadro) return { caixa: { left: ((quadro.x - quadro.l / 2) / 100) * L.width, top: ((quadro.y - quadro.a / 2) / 100) * L.height, width: (quadro.l / 100) * L.width, height: (quadro.a / 100) * L.height }, fundoDesfocado: false };
    const prop = dims ? dims.H / dims.W : 0.625;
    const width = Math.min(JANELA.largura * L.width, (JANELA.altura * L.height) / prop);
    const height = width * prop;
    return { caixa: { left: (L.width - width) / 2, top: (L.height - height) / 2, width, height }, fundoDesfocado: false };
  }
  if (quadro) {
    const caixa = { left: ((quadro.x - quadro.l / 2) / 100) * L.width, top: ((quadro.y - quadro.a / 2) / 100) * L.height, width: (quadro.l / 100) * L.width, height: (quadro.a / 100) * L.height };
    const cheio = caixa.left <= 0.5 && caixa.top <= 0.5 && caixa.left + caixa.width >= L.width - 0.5 && caixa.top + caixa.height >= L.height - 0.5;
    if (!cheio) return { caixa, fundoDesfocado: true };
  }
  if (encaixe === "cobrir") return { caixa: { left: 0, top: 0, width: L.width, height: L.height }, fundoDesfocado: false };
  if (encaixe === "inteiro" && dims) {
    const k = Math.min(L.width / dims.W, L.height / dims.H);
    const width = dims.W * k, height = dims.H * k;
    const cheio = width >= L.width - 0.5 && height >= L.height - 0.5;
    return { caixa: { left: (L.width - width) / 2, top: (L.height - height) / 2, width, height }, fundoDesfocado: !cheio };
  }
  return { caixa: L.pessoa, fundoDesfocado: L.fundoDesfocado };
};

/** (2026-11-22) A janela de um trecho (`Trecho.janela`): quanto do quadro ela ocupa sem `quadro`, a inclinação em
    repouso e a escala a partir da qual ela fica de frente. */
export const JANELA = { largura: 0.74, altura: 0.78, inclina: { x: 7, y: -14 }, deFrente: 2 };
/** A inclinação da janela com a câmera em `escala`: a de repouso em 1×, de frente a partir de `JANELA.deFrente`. */
export const inclinaDaJanela = (janela: Trecho["janela"], escala: number, seg = 0) => {
  const k = limite((JANELA.deFrente - escala) / (JANELA.deFrente - 1), 0, 1);
  // suave nas duas pontas: a janela não "estala" quando chega de frente
  const e = k * k * (3 - 2 * k);
  // (a deriva) em repouso a janela nunca para: balança devagar em volta da inclinação dela, sobe e desce um
  // pouco e respira (três ondas de períodos diferentes, nenhum laço à vista). De frente ela só respira: a peça
  // de perto fica legível. `seg` = o segundo da peça: o mesmo quadro sai sempre igual.
  const dx = Math.sin(seg * 0.53 + 0.7) * 1.1 * e;
  const dy = Math.sin(seg * 0.41) * 2.2 * e;
  return {
    x: (janela?.inclina?.x ?? JANELA.inclina.x) * e + dx,
    y: (janela?.inclina?.y ?? JANELA.inclina.y) * e + dy,
    /** quanto ela sobe (fração da altura dela) e quanto cresce a mais */
    sobe: Math.sin(seg * 0.67 + 1.9) * 0.006 * e,
    respira: 1 + (0.5 + 0.5 * Math.sin(seg * 0.37 - 1.2)) * 0.012,
  };
};

/** O `transform` da caixa da janela (origem no canto dela): a câmera, e o giro em volta do meio dela. É o mesmo
    para a imagem (Gravacao.tsx) e para um cartão que `segue: "imagem"` (Cartoes.tsx): o cartão fica colado nela
    também inclinada. */
export const transformDaJanela = (b: Area, cam: Camera, janela: Trecho["janela"], seg: number) => {
  const g = inclinaDaJanela(janela, cam.escala, seg);
  return `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.escala.toFixed(5)}) translate(${b.width / 2}px, ${(b.height / 2 + g.sobe * b.height).toFixed(2)}px) perspective(${Math.round(b.width * 2.2)}px) rotateX(${g.x.toFixed(3)}deg) rotateY(${g.y.toFixed(3)}deg) scale(${g.respira.toFixed(5)}) translate(${-b.width / 2}px, ${-b.height / 2}px)`;
};

/** O enquadramento num quadro de desenho: a gravação movida `x`, `y` px e `escala` vezes maior a partir do
    canto de cima à esquerda da caixa onde ela é desenhada. */
/** `borrao`: (2026-11-25) px de desfoque da gravação no instante de um soco mais forte que o da peça. */
export type Camera = {
  escala: number;
  x: number;
  y: number;
  borrao?: number;
  /** (2026-12-11, CONTRATO_PEDIDOS 163) no túnel de um corte: quanto dele falta (1 no corte, `tunelEm`) e quantas vezes a
      imagem está mais alta que larga (o `scale` de y é `escala × estica`) */
  tunel?: { falta: number; estica: number; ponto: { x: number; y: number } };
};

type Tamanho = { width: number; height: number };

/** Onde uma gravação de `W`×`H` fica dentro da caixa de desenho (cobrindo-a): o tamanho e o canto
    (negativo: a gravação passa da caixa). A câmera anda pela gravação inteira, não só pelo miolo. `foco`
    (CONTRATO_PEDIDOS 96, `QuadroDoTrecho.foco`): o ponto da gravação que fica à vista, em % dela, como o
    `object-position` do CSS; sem ele, o meio (o desenho de antes, igual). */
export const cobre = (b: Tamanho, W: number, H: number, foco?: { x: number; y: number }) => {
  const k = Math.max(b.width / W, b.height / H);
  const dw = W * k, dh = H * k;
  const fx = foco ? Math.min(1, Math.max(0, foco.x / 100)) : 0.5;
  const fy = foco ? Math.min(1, Math.max(0, foco.y / 100)) : 0.5;
  return { k, dw, dh, dx: (b.width - dw) * fx, dy: (b.height - dh) * fy };
};

/** A câmera de cada instante. A caixa e o tamanho da imagem são os do trecho que está tocando (`em`): um
    trecho `inteiro` no meio de trechos que cobrem tem a sua própria caixa, e o zoom mira dentro dela. */
const cameraDe = (zooms: Zoom[], total: number, L: Layout, em: (t: number) => { b: Area; dims: { W: number; H: number } | null; foco?: { x: number; y: number }; naCaixa?: boolean; janela?: boolean }) => {
  // cada zoom: no `em` a câmera vai para o ponto dele; no `ate`, se nenhum outro começa ali, volta para
  // a gravação inteira no mesmo tempo que levou para chegar. O ponto é do QUADRO (px); `null` = o meio
  // (2026-11-19) cada zoom anda na curva dele, na ida e na volta; a volta leva a `volta` dele (ausente: a chegada)
  // (CONTRATO_PEDIDOS 96) `px`, `py`: o ponto em % — num trecho com `quadro`, % da CAIXA dele (o "meio" de um zoom
  // é o meio da pessoa na metade de baixo, não a emenda); fora dele, % do quadro como sempre (`fx`, `fy` em px)
  type Alvo = { t: number; dur: number; s: number; fx: number | null; fy: number | null; px: number; py: number; curva: (p: number) => number };
  const alvos: Alvo[] = [];
  zooms.forEach((z, i) => {
    const curva = curvaDoZoom(z.curva);
    alvos.push({ t: z.em, dur: z.chegada, s: z.escala, fx: (z.x / 100) * L.width, fy: (z.y / 100) * L.height, px: z.x, py: z.y, curva });
    const next = zooms[i + 1];
    if (z.ate < total / FPS - 0.5 / FPS && (!next || next.em > z.ate + 1.5 / FPS)) alvos.push({ t: z.ate, dur: z.volta ?? z.chegada, s: 1, fx: null, fy: null, px: 50, py: 50, curva });
  });
  alvos.sort((a, k) => a.t - k.t);
  return (t: number): Camera => {
    const { b, dims, foco, naCaixa, janela } = em(t);
    const c = dims ? cobre(b, dims.W, dims.H, foco) : { k: 1, dw: b.width, dh: b.height, dx: 0, dy: 0 };
    let at = { s: 1, cx: b.width / 2, cy: b.height / 2 };
    for (const k of alvos) {
      if (t < k.t) break;
      const e = k.curva(k.dur > 0 ? (t - k.t) / k.dur : 1);
      const cx = k.fx === null ? b.width / 2 : naCaixa ? (k.px / 100) * b.width : k.fx - b.left;
      const cy = k.fy === null ? b.height / 2 : naCaixa ? (k.py / 100) * b.height : k.fy - b.top;
      // a escala anda em proporção (de 1 a 2 leva o mesmo que de 2 a 4); o ponto do meio, em linha reta
      at = { s: Math.exp(Math.log(at.s) + (Math.log(k.s) - Math.log(at.s)) * e), cx: at.cx + (cx - at.cx) * e, cy: at.cy + (cy - at.cy) * e };
    }
    // (2026-11-22) a janela: a câmera move a CAIXA inteira (Gravacao.tsx). O ponto mirado sai de onde está em
    // repouso e vai para o meio do quadro conforme a câmera chega perto (1 − 1/escala: em 1× nada anda), sem prender
    // às bordas: em volta dela é o fundo da peça
    if (janela) {
      const w = 1 - 1 / at.s;
      const px = b.left + at.cx, py = b.top + at.cy;
      return { escala: at.s, x: px + (L.width / 2 - px) * w - b.left - at.s * at.cx, y: py + (L.height / 2 - py) * w - b.top - at.s * at.cy };
    }
    // presa às bordas da gravação a cada quadro: nunca aparece borda preta
    return {
      escala: at.s,
      x: limite(b.width / 2 - at.s * at.cx, b.width - at.s * (c.dx + c.dw), -at.s * c.dx),
      y: limite(b.height / 2 - at.s * at.cy, b.height - at.s * (c.dy + c.dh), -at.s * c.dy),
    };
  };
};

/** Um ponto da IMAGEM de um trecho (em % dela) no quadro, com a câmera de agora: onde ele aparece (em % do
    quadro) e quantas vezes maior. É o lugar de um cartão que `segue: "imagem"`: fica sobre o mesmo ponto
    da tela gravada antes, durante e depois de um zoom. */
export const pontoDaImagem = (L: Layout, b: Area, dims: { W: number; H: number } | null, cam: Camera, x: number, y: number, foco?: { x: number; y: number }) => {
  const c = dims ? cobre(b, dims.W, dims.H, foco) : { k: 1, dw: b.width, dh: b.height, dx: 0, dy: 0 };
  const px = c.dx + (x / 100) * c.dw;
  const py = c.dy + (y / 100) * c.dh;
  return { x: r6(((b.left + cam.x + cam.escala * px) / L.width) * 100), y: r6(((b.top + cam.y + cam.escala * py) / L.height) * 100), escala: cam.escala };
};

/* ---------- por cima ---------- */

export type SobreNaLinha = Omit<Sobreposta, "slide"> & {
  /** o arquivo, ou o slide da peça de slides */
  arquivo?: Midia;
  desenho?: { peca: PecaSlides; slide: Slide };
  /** a caixa parada no quadro (px); `width` null = a largura natural do arquivo (não se sabe a proporção) */
  caixa: { left: number; top: number; width: number | null; height: number };
  /** enche o quadro inteiro (nada do vídeo aparece em volta) */
  cobre: boolean;
  /** quanto cresce enquanto aparece (0.07 = 7%): o do documento, ou o de uma foto que enche o quadro */
  aproxima: number;
  /** outro bloco que enche o quadro chega em `viagem` no segundo em que este acaba: este parte junto, pela
      esquerda, DEPOIS do `ate` (a entrada do seguinte cobre a saída deste; sem isso o fundo aparecia 0,35 s) */
  levada?: boolean;
  /** (2026-11-17) outro bloco que enche o quadro chega em `dissolver` no segundo em que este acaba: este fica
      inteiro POR BAIXO dele por mais estes segundos, enquanto o outro aparece (nada da gravação entre os dois) */
  fica?: number;
  /** (2026-11-19, CONTRATO_PEDIDOS 84) o movimento do documento, já no relógio do vídeo: de `de` a `de + dura` a
      caixa vai da parada à `caixa` daqui (e o meio dela a `x`, `y`), e fica lá até o fim do bloco */
  vai?: { de: number; dura: number; x: number; y: number; caixa: SobreNaLinha["caixa"] };
};

/** Quanto dura um movimento que o documento não diz (CONTRATO_PEDIDOS 84, `DURACAO_DO_MOVIMENTO`). */
export const DURACAO_DO_MOVIMENTO = 0.55;

/** O arco do movimento, para cima, no meio do caminho: a parte da altura do quadro (o voo dos leites). */
const ARCO_DO_MOVIMENTO = 0.03;

const suaveDoMovimento = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

/** A caixa de uma sobreposta no instante `t` (e o meio dela, em % do quadro): parada antes do movimento, no
    caminho durante ele (a reta com um arco para cima), no lugar novo depois. */
export const caixaDaSobreEm = (s: SobreNaLinha, t: number, L: Layout): { caixa: SobreNaLinha["caixa"]; x: number; y: number } => {
  const v = s.vai;
  if (!v || t <= v.de) return { caixa: s.caixa, x: s.x, y: s.y };
  // pousou: o lugar novo exato (a conta do caminho em p = 1 erra na 14ª casa)
  if (t >= v.de + v.dura) return { caixa: v.caixa, x: v.x, y: v.y };
  const p = suaveDoMovimento(Math.min(1, (t - v.de) / v.dura));
  const a = s.caixa;
  const b = v.caixa;
  const entre = (de: number, ate: number) => de + (ate - de) * p;
  const arco = Math.sin(Math.PI * p) * ARCO_DO_MOVIMENTO * L.height;
  const width = a.width === null || b.width === null ? null : entre(a.width, b.width);
  return { caixa: { left: entre(a.left, b.left), top: entre(a.top, b.top) - arco, width, height: entre(a.height, b.height) }, x: entre(s.x, v.x), y: entre(s.y, v.y) };
};

const caixaDaSobre = (s: Sobreposta, L: Layout, proporcao: number | null) => {
  const height = (ALTURA_PADRAO * L.height * s.tamanho) / 100;
  // (CONTRATO_PEDIDOS 96) `largura`: a caixa tem essa largura (% do quadro), e a imagem a cobre
  const width = num(s.largura) && s.largura > 0 ? (s.largura / 100) * L.width : proporcao ? height * proporcao : null;
  const top = (s.y / 100) * L.height - height / 2;
  const left = width === null ? (s.x / 100) * L.width : (s.x / 100) * L.width - width / 2;
  const cobre = width !== null && left <= 0.5 && top <= 0.5 && left + width >= L.width - 0.5 && top + height >= L.height - 0.5;
  return { caixa: { left, top, width, height }, cobre };
};

/** (CONTRATO_PEDIDOS 84) O movimento de uma sobreposta no relógio do vídeo, ou nada (um movimento torto é um erro
    dito, e o bloco fica parado onde começa). */
const movimentoDa = (s: Sobreposta, base: Sobreposta, L: Layout, proporcao: number | null, erros: string[]): SobreNaLinha["vai"] => {
  const m = s.movimento as unknown;
  if (m === undefined) return undefined;
  const ok = objeto(m) && num(m.em) && m.em >= 0 && num(m.x) && num(m.y) && num(m.tamanho) && m.tamanho > 0 && (m.dur === undefined || (num(m.dur) && m.dur >= 0.1 && m.dur <= 3));
  if (!ok) return erros.push(`por cima ${s.id}: movimento ${JSON.stringify(m)}; {em, x, y, tamanho, dur?}, dur de 0,1 a 3 s`), undefined;
  const mov = m as { em: number; x: number; y: number; tamanho: number; dur?: number };
  const de = base.em + mov.em;
  if (de >= base.ate) return erros.push(`por cima ${s.id}: o movimento começa em ${de.toFixed(2)} s, depois do fim do bloco (${base.ate} s)`), undefined;
  const { caixa } = caixaDaSobre({ ...base, x: mov.x, y: mov.y, tamanho: mov.tamanho }, L, proporcao);
  return { de, dura: mov.dur ?? DURACAO_DO_MOVIMENTO, x: mov.x, y: mov.y, caixa };
};

/** Quanto a saída de um cartão dura DEPOIS do `ate` dele (`telas/base.tsx`, `SAIDA`). */
export const SAIDA_DO_CARTAO = 0.35;

/** Um cartão que sai (esmaecendo ou deslizando) enquanto outro entra NO MESMO LUGAR: a saída dele dura
    0,35 s depois do `ate`, por baixo do que chega (rodada 1, 41 s: um em cima do outro por um instante).
    Quem passa o lugar sai no corte: o que chega faz a passagem. Vale no player, no quadro e no Baixar. */
export const passaOLugar = (c: { id: string; ate: number; x?: number; y?: number; sai?: Passagem; tela: string }, todos: Array<{ id: string; em: number; x?: number; y?: number; tela: string }>) =>
  c.sai !== "corte" &&
  c.x !== undefined &&
  c.y !== undefined &&
  c.tela !== LEGENDA &&
  todos.some(o => o.id !== c.id && o.tela !== LEGENDA && o.x !== undefined && o.y !== undefined && o.em >= c.ate - 0.05 && o.em < c.ate + SAIDA_DO_CARTAO && Math.abs(o.x - c.x!) < 8 && Math.abs(o.y - c.y!) < 12);

/** Uma tela que enche o quadro (`"cheia": true` no tela.json dela: a `cena`) é o chão dos outros cartões:
    desenhada POR BAIXO de todo cartão que não é cheio (a legenda e o selo do vídeo inteiro continuam por
    cima de cada cena que começa depois deles), nunca conta como "cartão no meio" nem como conteúdo que
    empurra a legenda, e não disputa o lugar com ninguém. */
export const cheiaDe = (c: { tela: string; campos?: Record<string, unknown>; vale?: { visual?: string } }, telas?: Telas) => {
  // (o ponteiro de um tutorial também toma o quadro, mas fica PRESO À IMAGEM, por cima do que marca: nunca é chão)
  const t = telas?.[c.tela] as { cheia?: unknown; sobreAImagem?: unknown; cheiaSe?: unknown } | undefined;
  // (192) com o visual "tela cheia" escolhido, qualquer cartão toma o quadro
  return (t?.cheia === true || c.vale?.visual === "tela" || cheiaSe(t?.cheiaSe, c.campos)) && t?.sobreAImagem !== true;
};

/** Uma tela que enche o quadro só numa das formas dela declara `"cheiaSe": { campo, valores, ausente? }` no
    tela.json (o `fechamento`: `forma` "cheia", que é também a forma de quando o campo não vem): o cartão é
    tela cheia quando o campo dele tem um desses valores (ou não tem valor e `ausente` é true). A mesma regra
    na conferência da estação (`projeto_conferir.ts`) e no editor (`video/telas.ts`). */
export const cheiaSe = (regra: unknown, campos?: Record<string, unknown>) => {
  const r = regra as { campo?: unknown; valores?: unknown; ausente?: unknown } | null | undefined;
  if (!r || typeof r.campo !== "string" || !Array.isArray(r.valores)) return false;
  const v = campos?.[r.campo];
  return v === undefined || v === null || v === "" ? r.ausente === true : r.valores.includes(v);
};

/** Uma tela feita para ficar o vídeo inteiro (`"longa": true` no tela.json: o trilho dos capítulos) não é
    "um cartão no meio do quadro": posta no meio, ela não manda a legenda para o pé o vídeo todo. */
export const longaDe = (c: { tela: string }, telas?: Telas) => (telas?.[c.tela] as { longa?: unknown } | undefined)?.longa === true;

/** Quanto uma tela cheia precisa estar no quadro junto com a pílula de um capítulo para o capítulo ficar sem
    pílula (s): a lâmina do capítulo anterior que sai quando o novo começa não conta. */
export const PILULA_SOB_CHEIA = 0.3;

/** A pílula de um capítulo (de `de` a `ate`, segundos do vídeo) não é desenhada quando uma tela cheia (uma
    lâmina, uma cena) toma o quadro nesse tempo: a tela cheia abre o capítulo sozinha. */
export const semPilulaEm = (cheias: { em: number; ate: number }[], de: number, ate: number) => cheias.some(f => Math.min(ate, f.ate) - Math.max(de, f.em) > PILULA_SOB_CHEIA);

/** Quanto a pílula de um capítulo fica quando o cartão não diz (`segura`), e quanto depois do cartão um
    capítulo tem de começar para ganhar pílula (s): os números de telas/capitulos/index.tsx. */
export const PILULA_SEGURA = 1.7;
export const PILULA_MINIMO = 0.15;

/** A pílula de um capítulo nunca fica menos que isto (s), mesmo com um cartão logo depois: a conferência acusa. */
export const PILULA_CURTA = 1;

/** Até quando a pílula de um capítulo fica: `segura` segundos, ou até 0,1 s antes do próximo capítulo, ou
    até 0,1 s antes do PRÓXIMO CARTÃO que entra no capítulo (a coreografia de um vídeo de vendas: a pílula
    abre o capítulo e dá o lugar ao primeiro cartão dele), nunca menos que `PILULA_CURTA`. `entradas`: o
    `em` de cada cartão solto da peça (`entradasDe`). A mesma conta na conferência (`projeto_conferir.ts`). */
export const fimDaPilula = (capEm: number, segura: number, proximoCap: number, entradas: number[]) => {
  const padrao = Math.min(capEm + segura, proximoCap - 0.1);
  const proxima = Math.min(...entradas.filter(e => e > capEm + 0.05 && e < padrao + 0.1));
  return Number.isFinite(proxima) ? Math.min(padrao, Math.max(capEm + PILULA_CURTA, proxima - 0.1)) : padrao;
};

/** As telas que ficam no canto ou no pé o vídeo todo e não disputam o lugar de um cartão. */
const DE_CANTO = ["perfil", "inscrever", "placar"];

/** O `em` de cada cartão solto que toma o lugar dos cartões: nem tela cheia, nem legenda, nem trilho, nem o
    que fica preso à imagem (o ponteiro de um tutorial), nem as pílulas de canto. */
export const entradasDe = (cartoes: { tela: string; em: number; campos?: Record<string, unknown> }[], telas?: Telas) =>
  cartoes.filter(c => !cheiaDe(c, telas) && !longaDe(c, telas) && c.tela !== LEGENDA && !DE_CANTO.includes(c.tela) && (telas?.[c.tela] as { sobreAImagem?: unknown } | undefined)?.sobreAImagem !== true).map(c => c.em);

/** O tom do que está por baixo de um cartão solto: "claro" (letra escura por cima) ou "escuro". O de uma
    tela cheia é o que ela declara (`tomDoChao` no tela.json: telas/legenda/chao.ts). */
export type Tom = TomDoChao;

/** Os capítulos de um cartão `longa` (o dos capítulos: `campos.itens` com o `em` de cada um, contado do
    `em` do cartão) que ficam SEM pílula porque abrem sob uma tela cheia: de quando a quando a pílula
    ficaria, no relógio da peça. São as mesmas janelas que a tela usa para não desenhar a pílula; aqui
    servem para os sons dela não tocarem. */
export const pilulasCaladas = (c: { em: number; ate: number; campos?: Record<string, unknown> }, cheias: { em: number; ate: number }[], entradas: number[] = []) => {
  const campos = camposNoTempo(c.campos ?? {}, c.em);
  const segura = num(campos.segura) && campos.segura > 0 ? campos.segura : PILULA_SEGURA;
  const caps = (Array.isArray(campos.itens) ? campos.itens : []).filter((i): i is { em: number } => !!i && typeof i === "object" && num((i as { em?: unknown }).em)).sort((a, b) => a.em - b.em);
  return caps.flatMap((cap, i) => {
    const ate = fimDaPilula(cap.em, segura, caps[i + 1]?.em ?? c.ate, entradas);
    return cap.em - c.em > PILULA_MINIMO && semPilulaEm(cheias, cap.em, ate) ? [{ de: cap.em, ate }] : [];
  });
};

/** A ordem em que os cartões são desenhados (o de depois fica por cima): as telas cheias primeiro, e
    dentro de cada grupo pela ordem do `em`. */
export const pilhaDe = <C extends { tela: string }>(cartoes: C[], telas?: Telas): C[] => [...cartoes.filter(c => cheiaDe(c, telas)), ...cartoes.filter(c => !cheiaDe(c, telas))];

/** Uma sobreposta em `t`, dentro do tempo dela: `x` em larguras (0 no lugar, 1 fora pela direita, -1 fora
    pela esquerda) e a opacidade. */
export const sobreNoQuadro = (a: { em: number; ate: number; entra: Passagem; sai: Passagem; levada?: boolean; fica?: number; entraDur?: number; saiDur?: number }, t: number) => {
  // levada pela que chega em viagem: parte no `ate`, na mesma curva da que entra
  if (a.levada && t >= a.ate) return { x: -suave((t - a.ate) / PASSAGEM.viagem), opacidade: 1 };
  // por baixo da que chega dissolvendo: inteira, parada, até a outra acabar de aparecer
  if (a.fica && t >= a.ate) return { x: 0, opacidade: 1 };
  // o clarão e o soco entram e saem no corte (o clarão é da peça: `claraoEm`; o soco é escala: `socoEm`)
  // (`dissolver` aparece e some como o `esmaecer`; a diferença é quem fica por baixo: `fica`)
  const some = (p: Passagem) => p === "esmaecer" || p === "dissolver";
  // (2026-12-07, CONTRATO_PEDIDOS 152) a duração dita (`entraDur`/`saiDur`, como no cartão), senão a da passagem
  const dita = (d: number | undefined, p: Passagem) => (num(d) && d > 0 ? d : PASSAGEM[p]);
  const entra = DESLIZA.includes(a.entra) || some(a.entra) ? dita(a.entraDur, a.entra) : 0;
  const sai = DESLIZA.includes(a.sai) || some(a.sai) ? dita(a.saiDur, a.sai) : 0;
  const pe = entra ? suave((t - a.em) / entra) : 1;
  const ps = sai && t > a.ate - sai ? suave((t - (a.ate - sai)) / sai) : 0;
  let x = DESLIZA.includes(a.entra) ? 1 - pe : 0;
  let opacidade = some(a.entra) ? pe : 1;
  if (DESLIZA.includes(a.sai) && ps > 0) x = -ps;
  if (some(a.sai) && ps > 0) opacidade = Math.min(opacidade, 1 - ps);
  return { x, opacidade };
};

/** Está numa `viagem` em `t` (entrando ou saindo): o render desenha o deslize com borrão de movimento. */
export const emViagem = (a: { em: number; ate: number; entra: Passagem; sai: Passagem; levada?: boolean }, t: number) =>
  (!!a.levada && t >= a.ate && t < a.ate + PASSAGEM.viagem) ||
  (viaja(a.entra) && t >= a.em && t < a.em + PASSAGEM.viagem) || (viaja(a.sai) && t >= a.ate - PASSAGEM.viagem && t < a.ate);

/** Quanto mais perto um bloco está em `t` por ter entrado no `soco`: `forte` (0,1 sem ela) no `em`, 0 depois de assentar. */
export const socoEm = (a: { em: number; entra: Passagem }, t: number, forte: number = SOCO) => (a.entra === "soco" && t >= a.em ? forte * (1 - suave(Math.min(1, (t - a.em) / PASSAGEM.soco)) ** 0.5) : 0);

/** A escala do plano de uma sobreposta em `t` (dentro do tempo dela), do meio: nunca mostra borda. (2026-11-25) O soco
    com a força dita (`entraForca`). */
export const escalaDoPlano = (a: { em: number; ate: number; aproxima: number; entra?: Passagem; entraForca?: number }, t: number) => {
  const p = Math.min(1, Math.max(0, (t - a.em) / Math.max(0.01, a.ate - a.em)));
  return 1 + a.aproxima * p + socoEm({ em: a.em, entra: a.entra ?? "corte" }, t, socoDaForca(forcaValida(a.entraForca), SOCO));
};

/** (2026-11-25) O borrão do plano de uma sobreposta que entra num soco mais forte que o de sempre (larguras do quadro). */
export const borraoDoPlano = (a: { em: number; entra?: Passagem; entraForca?: number }, t: number) =>
  a.entra === "soco" ? borraoDoSoco(a.em, socoDaForca(forcaValida(a.entraForca), SOCO), SOCO, t) : 0;

/** O volume de uma música em `t` (0 a 1 do volume dela): entra em 1 s e sai em 1,5 s. */
/** De 0 a 1, o quanto um bloco de música soa em `t` sem vizinhos (entra em `entraDur`, sai em `saiDur`: sem dizer,
    1 s e 1,5 s; 0 = corte seco). A regra inteira, com a emenda de blocos da mesma música: `descida_da_musica.ts`. */
export const musicaEm = (m: { em: number; ate: number; entraDur?: number; saiDur?: number }, t: number) =>
  t < m.em || t > m.ate ? 0 : Math.min(rampaDaMusica(t - m.em, entradaDaMusica(m)), rampaDaMusica(m.ate - t, saidaDaMusica(m)));

/* ---------- a linha ---------- */

type Lado = "esquerda" | "direita" | "centro" | "embaixo";
const LEGENDA = "legenda";
const PASSAGENS_DITAS = '"corte", "empurrar", "esmaecer", "dissolver", "soco", "clarao", "preto", "queimado", "apagao", "luz", "forma", "viagem", "descida", "estouro", "holofote", "lampejo", "particulas", "vira" (só entrada), "quadradinhos" ou "amassar" (só saída)';
/** O lado em que uma tela sem x e y fica (o padrão de cada uma). */
export const ladoDe = (c: { tela: string; campos: Record<string, unknown> }): Lado =>
  (c.campos.lado as Lado | undefined) ?? (c.tela === "perfil" || c.tela === "inscrever" || c.tela === LEGENDA ? "embaixo" : "esquerda");

/* Um item LEVADO de uma tela cheia para outra numa viagem (G5; o "Agendado!" que sai da conversa e pousa na
   agenda, no filme de onde vem): o cartão que CHEGA viajando diz em `campos.leva` de que cartão sai o item,
   qual item (`mensagens.7`: a lista e o índice nos campos da origem) e em que alvo dele pousa (`horarios.1`).
   A tela de origem marca o item (`useLeva().item`), a de destino marca o alvo (`useLeva().alvo`), e
   `peca/Levados.tsx` desenha a caixa indo de uma à outra na curva da própria viagem. Nenhum tempo: o voo é a
   viagem do cartão (do `em` dele até `em` + 0,35 s).

   A FOTO que voa (K7; a foto do bolo que saía da tela cheia e pousava na moldura do quadro de preços, no
   filme de onde vem): a origem pode ser uma IMAGEM por cima que enche o quadro (`sobre`), em vez de um
   cartão. O `leva` é o mesmo ({ cartao: <id da imagem>, item: "imagem", alvo }): `peca/PorCima.tsx` marca a
   imagem e deixa de desenhá-la quando o voo começa, e a tela de destino marca o alvo (o bloco `imagem` da
   `tela_sistema`). A caixa que voa é a mesma, de `Levados.tsx`. */
export type Leva = {
  /** o cartão de destino (quem chega viajando) */
  id: string;
  /** o bloco de origem: um cartão, ou uma imagem por cima que enche o quadro (`deSobre`) */
  cartao: string;
  item: string;
  alvo: string;
  /** a origem é uma imagem por cima (`sobre`), não um cartão: o item é a própria imagem */
  deSobre?: true;
  /** o voo: o começo da viagem (segundos da peça) e quanto ela dura (0,35 s) */
  em: number;
  dura: number;
  /** quando o destino sai: o item volta a ser desenhado na origem (ir a outra tela e voltar) */
  volta: number;
};

/** O `leva` de um cartão, quando está inteiro: { cartao, item, alvo }. */
export const levaDe = (campos: Record<string, unknown> | undefined) => {
  const l = campos?.leva as Record<string, unknown> | undefined;
  return l && typeof l === "object" && texto(l.cartao) && texto(l.item) && texto(l.alvo) ? { cartao: l.cartao as string, item: l.item as string, alvo: l.alvo as string } : null;
};

/** Quanto dura o voo do item levado na IDA (s): os 14 quadros do filme de onde vem. A viagem da tela dura
    0,35 s (11 quadros): o item pousa 3 quadros depois de a tela assentar (H2: pousava com ela, 3 quadros
    antes do antigo). */
export const LEVA_DURA = 14 / 30;

/** O `devolve` de um cartão, quando está inteiro: { cartao, item, alvo } (H2, a VOLTA: o cartão que PARTE
    em viagem manda um item DELE para o alvo do cartão `cartao`, que fica; o selo "1 dia antes" que saía da
    agenda e pousava na conversa, no filme de onde vem). */
export const devolveDe = (campos: Record<string, unknown> | undefined) => {
  const l = campos?.devolve as Record<string, unknown> | undefined;
  return l && typeof l === "object" && texto(l.cartao) && texto(l.item) && texto(l.alvo) ? { cartao: l.cartao as string, item: l.item as string, alvo: l.alvo as string } : null;
};

/** O `item` de um `leva` cuja origem é uma imagem por cima: a própria imagem. */
export const ITEM_DA_SOBRE = "imagem";
/** Uma imagem por cima de onde a foto pode voar: um arquivo de imagem, retangular, enchendo o quadro. */
export const fotoQueVoa = (s: SobreNaLinha) => s.cobre && s.arquivo?.tipo === "imagem" && s.forma !== "circulo";

/** As viagens com um item levado: só entre duas telas cheias, a de destino chegando em `viagem` ou `descida`
    com a de origem no quadro. Um `leva` que não fecha (a origem saiu, o cartão não viaja) não desenha nada.
    E as de VOLTA (`devolve`): a tela que parte viajando, com a que fica ainda no quadro. */
export const levasDe = (cartoes: Cartao[], telas?: Telas, sobre: SobreNaLinha[] = []): Leva[] =>
  cartoes.flatMap(c => {
    const out: Leva[] = [];
    const l = levaDe(c.campos);
    const origem = l ? cartoes.find(o => o.id === l.cartao) : undefined;
    if (l && origem && origem.id !== c.id && viaja(c.entra) && cheiaDe(c, telas) && cheiaDe(origem, telas) && origem.em < c.em - 0.06 && origem.ate > c.em - 0.06)
      out.push({ id: c.id, ...l, em: c.em, dura: LEVA_DURA, volta: c.ate });
    // (K7) a origem é uma FOTO que enche o quadro (`item: "imagem"`): a mesma regra de tempo, a mesma viagem
    const foto = l && !origem && l.item === ITEM_DA_SOBRE ? sobre.find(s => s.id === l.cartao) : undefined;
    if (l && foto && fotoQueVoa(foto) && viaja(c.entra) && cheiaDe(c, telas) && foto.em < c.em - 0.06 && foto.ate > c.em - 0.06)
      out.push({ id: c.id, ...l, em: c.em, dura: LEVA_DURA, volta: c.ate, deSobre: true });
    // a volta: o voo é a viagem de saída (a tela que parte some no fim dela: não há caixa de origem depois)
    const d = devolveDe(c.campos);
    const destino = d ? cartoes.find(o => o.id === d.cartao) : undefined;
    if (d && destino && destino.id !== c.id && viaja(c.sai) && cheiaDe(c, telas) && cheiaDe(destino, telas) && destino.em < c.ate - 0.06 && destino.ate > c.ate + 0.06) {
      const dura = PASSAGEM[c.sai as Passagem];
      out.push({ id: destino.id, cartao: c.id, item: d.item, alvo: d.alvo, em: c.ate, dura, volta: c.ate + dura });
    }
    return out;
  });

/** A caixa de um item levado em `p` (0 na origem, 1 no alvo): a reta entre as duas caixas paradas, com um
    arco para cima de `arco` px no meio do caminho (o do filme de onde vem: 90 px num quadro de 1080). */
export type CaixaLevada = { x: number; y: number; w: number; h: number; r: number };
export const caixaLevada = (a: CaixaLevada, b: CaixaLevada, p: number, arco = 0): CaixaLevada => {
  const q = Math.max(0, Math.min(1, p));
  const entre = (de: number, ate: number) => de + (ate - de) * q;
  return { x: entre(a.x, b.x), y: entre(a.y, b.y) - Math.sin(Math.PI * q) * arco, w: entre(a.w, b.w), h: entre(a.h, b.h), r: entre(a.r, b.r) };
};

/** Quanto do item ainda é o da origem (1) e quanto já é o do alvo (0): troca entre 45% e 80% do caminho. */
export const trocaDoLevado = (p: number) => Math.max(0, Math.min(1, (p - 0.45) / 0.35));

export type Linha = {
  /** não há o que desenhar (o documento não tem uma peça de vídeo): o quadro mostra este texto */
  fatal: string | null;
  erros: string[];
  avisos: string[];
  formato: FormatId;
  orientacao: Orientacao;
  layout: Layout;
  /** quadros da peça */
  total: number;
  /** segundos da peça */
  fim: number;
  /** o tamanho da gravação (o do arquivo do primeiro trecho) */
  dims: { W: number; H: number } | null;
  trechos: TrechoNaLinha[];
  zooms: Zoom[];
  camera: (t: number) => Camera;
  /** (2026-12-11, CONTRATO_PEDIDOS 163) a câmera sem o túnel: a janela do arquivo do caminho rápido (camadas.ts) */
  cameraDoArquivo: (t: number) => Camera;
  /** (2026-12-20, CONTRATO_PEDIDOS 191) as varreduras que vão ser desenhadas, na ordem */
  varreduras: Varredura[];
  /** a varredura no quadro do segundo `t`, com a altura da linha (0 a 1 da caixa, passando um pouco do pé), ou null */
  varreEm: (t: number) => (Varredura & { linha: number }) | null;
  cartoes: Cartao[];
  /** os mesmos cartões na ordem em que são desenhados: as telas cheias por baixo (pilhaDe) */
  pilha: Cartao[];
  /** quando uma tela cheia (uma lâmina, uma cena) toma o quadro: a pílula de um capítulo não é desenhada por cima dela */
  cheias: { id: string; em: number; ate: number; entra?: Passagem; sai?: Passagem }[];
  /** o `em` de cada cartão solto que toma o lugar dos cartões (a pílula de um capítulo dá o lugar ao primeiro) */
  entradas: number[];
  /** o `em` de cada bloco que enche o quadro (tela cheia ou imagem por cima) e entra em `viagem`: quem acaba ali parte junto */
  chegamViajando: number[];
  /** os itens levados de uma tela cheia para outra numa viagem (`campos.leva` do cartão que chega) */
  levas: Leva[];
  /** (I1) um cartão que não diz o `tom` nasce CLARO em `t`? Só quando o chão dele é uma tela clara: a tela
      cheia de cima com chão claro, ou o painel claro do YouTube em pé. Sobre a gravação de uma pessoa (e sobre
      a cor de fundo da peça) fica o cartão da casa, escuro: os dois antigos divergiam ali (o selfie branco, o
      `video` escuro), então quem quer o branco sobre a pessoa diz `tom: "claro"` (a skill ensina). */
  cartaoClaroEm: (t: number) => boolean;
  /** o tom do chão em `t`: a tela cheia de cima, senão a imagem (escuro), senão a cor do fundo da peça */
  tomEm: (t: number) => Tom;
  /** (K8) o chão em `t` é uma FOTO ou um vídeo de apoio (uma imagem que enche o quadro, o print sob a narração,
      o trecho que é uma imagem), não a gravação de quem fala: ninguém sabe se é claro, e uma letra clara sobre
      ele precisa de chão próprio */
  apoioEm: (t: number) => boolean;
  sobre: SobreNaLinha[];
  musicas: Musica[];
  efeitos: EfeitoNaLinha[];
  /** (CONTRATO_PEDIDOS 134) os bipes de TV ligados, no tempo, na ordem */
  bipes: BipeNaLinha[];
  /** (CONTRATO_PEDIDOS 134) o som dos trechos está calado no quadro `f` da peça (um bipe toca ali). O mesmo
      arredondamento do tom (`BipeNaLinha.f0`/`f1`): nenhum quadro da palavra escapa, nenhum fica mudo sem tom. */
  caladoNoQuadro: (f: number) => boolean;
  /** (CONTRATO_PEDIDOS 151) os blocos da pessoa recortada ligados, no tempo, com os pedaços (peca/recorte.ts) */
  pessoas: PessoaNaLinha[];
  /** (2026-12-27) as batidas em que o quadro inteiro reage (os cartões `pancada`; NaPancada.tsx desenha) */
  golpes: GolpeLido[];
  /** os blocos da pessoa em `t`, cada um com a força dele no instante (0 a 1) */
  pessoaEm: (t: number) => { bloco: PessoaNaLinha; forca: number }[];
  /** a gravação em `t`, empurrada por uma sobreposta que enche o quadro e entra ou sai deslizando (em larguras) */
  empurrada: (t: number) => number;
  /** um bloco que enche o quadro está numa `viagem` em `t`: a gravação desliza com borrão */
  viajando: (t: number) => boolean;
  /** a câmera anda depressa sobre um trecho em `janela` em `t`: o render borra o movimento */
  janelaAndando: (t: number) => boolean;
  /** o eixo do deslize em `t`: "y" durante uma `descida` (tudo que desliza no quadro sobe junto), senão "x" */
  eixoEm: (t: number) => "x" | "y";
  /** o clarão branco em `t`, de 0 a 1 (as passagens `clarao` de qualquer bloco) */
  claraoEm: (t: number) => number;
  /** (2026-11-17) os véus em `t` (as passagens `preto`, `queimado`, `luz`, `apagao`): a força de cada um, de 0 a 1,
      e a semente do bloco (cada troca queima de um jeito, sempre o mesmo em todo render); `u`: segundos desde o
      corte (negativo antes dele), para os que mudam de jeito no caminho */
  veuEm: (t: number) => { preto: number; queimado: { e: number; semente: number; u: number } | null; luz: { e: number; semente: number; p: number } | null; apagao: { u: number; semente: number } | null; forma: FormaNoQuadro | null; brilho: { tipo: Brilho; u: number; semente: number } | null };
  /** (2026-12-07, CONTRATO_PEDIDOS 152) as origens guardadas na página enquanto um bloco nasce delas (`Nasce`) */
  nascem: Nasce[];
  /** (152) a janela [de, ate) da saída que nasce da peça (`quadradinhos`, `amassar`) de cada bloco, por `cartao:<id>` ou
      `sobre:<id>`: depois do `ate`, ou antes dele quando passaria do fim do vídeo */
  saidasDaPeca: Record<string, { de: number; ate: number }>;
  /** quanto o vídeo está escurecido e desfocado em `t`, de 0 a 1 (um cartão com `escurece` aberto) */
  sobEm: (t: number) => number;
  /** (CONTRATO_PEDIDOS 153) o vídeo por baixo em `t` pelos blocos com `sob` ou `aoLado` e pelos Por cima que
      escurecem (sob.ts), ou null: aí vale só o `sobEm` de sempre */
  sobAgora: (t: number) => EstadoDoSob | null;
  /** um cartão no MEIO do quadro em `t`: a legenda sai de baixo dele */
  centralEm: (t: number) => boolean;
  /** o trecho que toca em `t` (o último depois do fim; null numa peça sem trechos) */
  trechoEm: (t: number) => TrechoNaLinha | null;
  /** o fundo da peça: o que aparece onde não há imagem de trecho. `cor` null = transparente */
  /** `vivo` (2026-11-22): a luz da marca andando devagar, sobre claro ou escuro (`fundo: "vivo"` / `"vivo:escuro"`) */
  fundo: { cor: string | null; midia: Midia | null; vivo?: "claro" | "escuro" };
  /** o documento não disse o fundo (no leiaute de painel do YouTube em pé o chão é então o claro da marca) */
  fundoPadrao: boolean;
  /** uma tela embaixo (os botões, o @) em `t`: a legenda do YouTube sobe acima dela */
  embaixoEm: (t: number) => boolean;
  /** um cartão aberto em `t` (no celular a legenda sobe acima da faixa das telas) */
  cartaoEm: (t: number) => boolean;
  /** há um cartão solto no lugar dos cartões em `t` (nem tela cheia, nem legenda, nem trilho, nem preso à imagem, nem de canto) */
  soltoEm: (t: number) => boolean;
  midias: Record<string, Midia>;
  pecas: PecaSlides[];
};

const vazia = (fatal: string): Linha => {
  const layout = layoutOf("youtube", "deitado");
  return { fatal, erros: [fatal], avisos: [], formato: "youtube", orientacao: "deitado", layout, total: FPS, fim: 1, dims: null, trechos: [], zooms: [], camera: () => ({ escala: 1, x: 0, y: 0 }), cameraDoArquivo: () => ({ escala: 1, x: 0, y: 0 }), varreduras: [], varreEm: () => null, cartoes: [], pilha: [], cheias: [], entradas: [], chegamViajando: [], levas: [], cartaoClaroEm: () => false, apoioEm: () => false, tomEm: () => "escuro", sobre: [], musicas: [], efeitos: [], bipes: [], caladoNoQuadro: () => false, pessoas: [], golpes: [], pessoaEm: () => [], empurrada: () => 0, viajando: () => false, janelaAndando: () => false, eixoEm: () => "x", claraoEm: () => 0, veuEm: () => ({ preto: 0, queimado: null, luz: null, apagao: null, forma: null, brilho: null }), nascem: [], saidasDaPeca: {}, sobEm: () => 0, sobAgora: () => null, centralEm: () => false, trechoEm: () => null, fundo: { cor: "#000", midia: null }, fundoPadrao: true, embaixoEm: () => false, cartaoEm: () => false, soltoEm: () => false, midias: {}, pecas: [] };
};

/** As telas que existem (src/telas): quem chama passa, para a linha não importar os componentes. */
export type Telas = Record<string, unknown>;

export const linhaDe = (doc: PecaProps | null | undefined, telas?: Telas): Linha => {
  if (!objeto(doc)) return vazia("o projeto não chegou: falta o documento { peca, midias, pecas }");
  const peca = doc.peca as unknown;
  if (!objeto(peca)) return vazia("o projeto não tem a peça de vídeo (peca)");
  if (peca.tipo !== "video") return vazia(`a peça é "${String(peca.tipo)}": esta composição desenha uma peça de vídeo`);

  const erros: string[] = [];
  const avisos: string[] = [];
  const midias = (objeto(doc.midias) ? doc.midias : {}) as Record<string, Midia>;
  if (doc.midias !== undefined && !objeto(doc.midias)) erros.push("midias: tem que ser um objeto { id: mídia }");
  const pecas = (Array.isArray(doc.pecas) ? doc.pecas.filter(p => objeto(p) && p.tipo === "slides" && Array.isArray(p.slides)) : []) as PecaSlides[];

  let formato = peca.formato as FormatId;
  if (!FORMATOS_DE_VIDEO.includes(formato)) {
    erros.push(`formato "${String(peca.formato)}": "youtube", "reels", "feed" ou "quadrado"`);
    formato = "youtube";
  }
  if (peca.saida !== undefined && peca.saida !== "mp4" && peca.saida !== "gif") erros.push(`saida "${String(peca.saida)}": "mp4" ou "gif"`);

  // o fundo: preto quando o documento não diz; "transparente" = nada (o quadro sai com alfa); uma mídia cobre
  // (`padrao`: o documento não disse; no leiaute de painel do YouTube em pé o chão é o claro da marca)
  const fundo: Linha["fundo"] = { cor: "#000", midia: null };
  const fundoPadrao = peca.fundo === undefined;
  if (peca.fundo !== undefined) {
    if (!texto(peca.fundo)) erros.push(`fundo: uma cor, "transparente" ou "midia:<id>"`);
    else if (peca.fundo === "transparente") fundo.cor = null;
    // (2026-11-22, o filme de lançamento) o fundo vivo da marca: a cor fica como o chão dele (o player antigo e um
    // GIF leem a cor), e a luz anda por cima (Gravacao.tsx, `FundoVivo`)
    else if (peca.fundo === "vivo" || peca.fundo === "vivo:claro") { fundo.cor = "#fbfbfd"; fundo.vivo = "claro"; }
    else if (peca.fundo === "vivo:escuro") { fundo.cor = "#0d0a14"; fundo.vivo = "escuro"; }
    else if (peca.fundo.startsWith("midia:")) {
      const m = midias[peca.fundo.slice(6)];
      if (!m || (m.tipo !== "imagem" && m.tipo !== "video")) erros.push(`fundo: não há a imagem ou o vídeo "${peca.fundo.slice(6)}" em midias`);
      else fundo.midia = m;
    } else fundo.cor = peca.fundo;
  }

  const vistos = new Set<string>();
  /** os blocos de uma lista que dá para desenhar: um objeto com id único */
  const blocos = <T extends { id: string }>(nome: string, valor: unknown): T[] => {
    if (valor === undefined) return [];
    if (!Array.isArray(valor)) {
      erros.push(`${nome}: tem que ser uma lista`);
      return [];
    }
    return valor.filter((item, i): item is T => {
      if (!objeto(item)) return erros.push(`${nome} ${i + 1}: não é um bloco`), false;
      if (!texto(item.id)) return erros.push(`${nome} ${i + 1}: falta o id`), false;
      if (vistos.has(`${nome}/${item.id}`)) return erros.push(`${nome} ${i + 1}: o id "${item.id}" se repete`), false;
      vistos.add(`${nome}/${item.id}`);
      return true;
    });
  };
  const noTempo = (nome: string, b: { id: string; em?: unknown; ate?: unknown }) => {
    if (!num(b.em) || !num(b.ate)) return erros.push(`${nome} ${b.id}: "em" e "ate" são segundos`), false;
    if (!(b.ate > b.em)) return erros.push(`${nome} ${b.id}: ate (${seg(b.ate)}) tem que vir depois de em (${seg(b.em)})`), false;
    return true;
  };
  const ligado = (b: { off?: boolean }) => b.off !== true;

  /* os trechos: o relógio da peça. Cada um acaba no quadro mais perto do fim dele na soma (o erro de
     arredondar nunca se acumula de um trecho para o outro) */
  type Lido = Trecho & { tipo: TrechoNaLinha["tipo"]; f0: number; n: number; figura?: Midia };
  const lidos: Lido[] = [];
  let soma = 0;
  let quadro = 0;
  for (const t of blocos<Trecho>("trecho", peca.trechos)) {
    const m = t.midia === undefined ? undefined : midias[t.midia];
    if (t.midia !== undefined && !m) {
      erros.push(`trecho ${t.id}: não há a mídia "${String(t.midia)}"`);
      continue;
    }
    if (m && m.tipo !== "video" && m.tipo !== "audio" && m.tipo !== "imagem") {
      erros.push(`trecho ${t.id}: a mídia "${t.midia}" é ${m.tipo}; um trecho é de um vídeo, de um áudio ou de uma imagem`);
      continue;
    }
    if (!num(t.de) || !num(t.ate) || t.de < 0 || !(t.ate > t.de)) {
      erros.push(`trecho ${t.id}: "de" e "ate" são segundos do arquivo, ate depois de de`);
      continue;
    }
    const v = t.velocidade === undefined ? 1 : t.velocidade;
    if (!num(v) || v < 0.05 || v > 64) {
      erros.push(`trecho ${t.id}: velocidade ${String(t.velocidade)}; de 0,05 a 64`);
      continue;
    }
    const volume = t.volume === undefined ? 100 : t.volume;
    if (!num(volume) || volume < 0) {
      erros.push(`trecho ${t.id}: volume ${String(t.volume)}; de 0 a 200 (100 = o arquivo como é)`);
      continue;
    }
    if (t.encaixe !== undefined && t.encaixe !== "cobrir" && t.encaixe !== "inteiro") erros.push(`trecho ${t.id}: encaixe "${String(t.encaixe)}"; "cobrir" ou "inteiro"`);
    if (t.filtro !== undefined && !(t.filtro in FILTRO)) erros.push(`trecho ${t.id}: filtro "${String(t.filtro)}"; ${FILTROS_DITOS}`);
    if (t.escuro !== undefined && erroDoEscuro(t.escuro)) erros.push(`trecho ${t.id}: ${erroDoEscuro(t.escuro)}`);
    for (const campo of ["entra", "sai"] as const)
      if (t[campo] !== undefined && !PASSAGEM_DO_TRECHO.includes(t[campo]!)) erros.push(`trecho ${t.id}: ${campo} "${String(t[campo])}"; no corte da gravação, ${DITAS_DO_TRECHO} (fica o corte seco)`);
    // (2026-11-25) a força do soco: torta = um erro dito, e o soco fica com a da peça
    for (const campo of ["entraForca", "saiForca"] as const)
      if (t[campo] !== undefined && forcaValida(t[campo]) === undefined)
        erros.push(`trecho ${t.id}: ${campo} ${String(t[campo])}; a força do soco é um número inteiro de ${FORCA_DO_SOCO.min} a ${FORCA_DO_SOCO.max} (fica a da peça)`);
    // (CONTRATO_PEDIDOS 96) a caixa da gravação no quadro: torta = um erro dito, e o trecho fica no quadro do formato
    // (2026-11-22) a janela: {} ou {inclina: {x, y}} em graus; torta = um erro dito, e o trecho fica sem ela
    let janelaLida = t.janela;
    if (janelaLida !== undefined) {
      const j = janelaLida as unknown;
      const grau = (v: unknown) => num(v) && v >= -30 && v <= 30;
      const ok = objeto(j) && (j.inclina === undefined || (objeto(j.inclina) && grau(j.inclina.x) && grau(j.inclina.y)));
      if (!ok) {
        erros.push(`trecho ${t.id}: janela ${JSON.stringify(j)}; {} ou {inclina: {x, y}}: os graus da janela em repouso, de −30 a 30 (x = para trás, y = de lado)`);
        janelaLida = undefined;
      } else if (m && m.tipo === "audio") {
        erros.push(`trecho ${t.id}: "janela" é de um trecho de imagem ou de vídeo (a tela do produto numa janela inclinada)`);
        janelaLida = undefined;
      }
    }
    let quadroLido = t.quadro;
    if (quadroLido !== undefined) {
      const q = quadroLido as unknown;
      const pct = (v: unknown, a: number) => num(v) && v >= a && v <= 100;
      const ok = objeto(q) && pct(q.x, 0) && pct(q.y, 0) && pct(q.l, 5) && pct(q.a, 5) && (q.foco === undefined || (objeto(q.foco) && pct(q.foco.x, 0) && pct(q.foco.y, 0))) && (q.canto === undefined || (num(q.canto) && q.canto >= 0 && q.canto <= 50));
      if (!ok) {
        erros.push(`trecho ${t.id}: quadro ${JSON.stringify(q)}; {x, y, l, a, foco?, canto?}: o meio e o tamanho em % do quadro (l e a de 5 a 100), foco {x, y} em % da gravação, canto de 0 a 50 (% do menor lado da caixa)`);
        quadroLido = undefined;
      }
    }
    const tipo: Lido["tipo"] = !m ? "vazio" : (m.tipo as "video" | "audio" | "imagem");
    // a imagem sob uma narração: o som, a fala e os tempos continuam os do trecho de áudio
    let figura: Midia | undefined = tipo === "video" || tipo === "imagem" ? m : undefined;
    if (t.imagem !== undefined) {
      const f = midias[t.imagem];
      if (tipo !== "audio") erros.push(`trecho ${t.id}: "imagem" só existe num trecho de áudio (a imagem que se vê enquanto a narração toca)`);
      else if (!f) erros.push(`trecho ${t.id}: não há a mídia "${String(t.imagem)}" (imagem)`);
      else if (f.tipo !== "imagem") erros.push(`trecho ${t.id}: a mídia "${t.imagem}" é ${f.tipo}; "imagem" é uma imagem`);
      else figura = f;
    }
    if ((tipo === "video" || tipo === "audio") && num(m!.duracao) && t.ate > m!.duracao + 0.05) avisos.push(`trecho ${t.id}: vai até ${seg(t.ate)}, o arquivo tem ${seg(m!.duracao)}: ${tipo === "video" ? "o último quadro fica parado" : "o resto fica em silêncio"}`);
    soma += (t.ate - t.de) / v;
    const fim = Math.round(soma * FPS);
    if (fim - quadro < 1) {
      avisos.push(`trecho ${t.id}: ${seg((t.ate - t.de) / v)} dá menos de um quadro: ficou de fora`);
      continue;
    }
    lidos.push({ ...t, quadro: quadroLido, janela: janelaLida, velocidade: v, volume, tipo, figura, f0: quadro, n: fim - quadro });
    quadro = fim;
  }

  /** o tamanho do arquivo de um trecho que tem imagem */
  const dimsDe = (t: { figura?: Midia }) => {
    const m = t.figura;
    return m && num(m.largura) && num(m.altura) && m.largura > 0 && m.altura > 0 ? { W: m.largura, H: m.altura } : null;
  };
  // o formato da gravação: o do primeiro trecho que tem imagem (uma narração e uma pausa não têm)
  const comImagem = lidos.find(t => dimsDe(t));
  const dims = comImagem ? dimsDe(comImagem) : null;
  const orientacao: Orientacao = dims && dims.H > dims.W ? "em_pe" : "deitado";
  const layout = layoutOf(formato, orientacao);
  // (CONTRATO_PEDIDOS 164) no visual com brilho, a pessoa numa caixa solta vai numa moldura acesa
  const brilho = peca.visual === "brilho";
  // (2026-12-20, CONTRATO_PEDIDOS 192) o tom de toda imagem da peça (`aparencia.imagens`): a que diz um filtro fica com o dela
  const tom: Filtro | undefined = objeto(peca.aparencia) && peca.aparencia.imagens === "sepia" ? "sepia" : undefined;
  const trechos: TrechoNaLinha[] = lidos.map(t => {
    const lugar = caixaDoTrecho(layout, t.encaixe, dimsDe(t), t.quadro, !!t.janela);
    const moldura = brilho && !!t.quadro && !t.janela && lugar.fundoDesfocado && soltaNoQuadro(lugar.caixa, layout);
    const b = lugar.caixa;
    const raio = t.quadro?.canto && lugar.fundoDesfocado && !t.janela && b.width < layout.width - 2 ? Math.round((t.quadro.canto / 100) * Math.min(b.width, b.height) * 10) / 10 : 0;
    return { ...t, ...lugar, raio, ...(tom && !t.filtro && (t.midia !== undefined || t.figura) ? { filtro: tom } : {}), ...(moldura ? { moldura } : {}) };
  });
  const trechoEm = (t: number): TrechoNaLinha | null => {
    const f = t * FPS;
    return trechos.find(x => f < x.f0 + x.n) ?? trechos[trechos.length - 1] ?? null;
  };
  /* (2026-11-19, os reels do Cliente B; o dono: "é importante ter essas opções na gravação tbm, entrada, saída")
     As passagens nos cortes da PRÓPRIA gravação: o corte entre dois trechos usa o `entra` do que começa, senão o
     `sai` do que acaba; o `entra` do primeiro abre o vídeo, o `sai` do último o fecha (o auge no último quadro). */
  const doTrecho = (p: Passagem | undefined): Passagem | null => (p !== undefined && p !== "corte" && PASSAGEM_DO_TRECHO.includes(p) ? p : null);
  trechos.forEach((tr, i) => {
    const antes = i > 0 ? trechos[i - 1] : undefined;
    const entra = doTrecho(tr.entra);
    const sai = antes ? doTrecho(antes.sai) : null;
    if (entra && sai && entra !== sai) avisos.push(`trecho ${tr.id}: o corte em ${seg(tr.f0 / FPS)} tem duas passagens (${antes!.id} sai em "${sai}", ${tr.id} entra em "${entra}"): vale a entrada`);
  });
  /* (2026-11-25) a regra dos cortes é UMA (`cortesDosTrechos`, sons_da_tela.ts): o editor e a ferramenta `projeto` põem
     o som de cada corte com ela, como um efeito do documento (o `grupo` do corte); aqui só o véu, o clarão e o soco */
  const cortesDaGravacao: { t: number; tipo: Passagem; semente: number; id: string; ponta: "entra" | "sai"; abre: boolean }[] = cortesDosTrechos(trechos, PASSAGEM_DO_TRECHO).map(c => ({
    t: c.t,
    tipo: c.tipo as Passagem,
    semente: sementeDe(`${c.id}:${c.ponta}`),
    id: c.id,
    ponta: c.ponta,
    abre: c.abre
  }));

  /* (2026-12-20, CONTRATO_PEDIDOS 191) as varreduras: só onde os dois lados do corte têm imagem, na mesma caixa; noutro
     corte ela é um corte seco, e o aviso diz por quê (uma caixa mudada depois nunca quebra o documento) */
  const varreduras = cortesDaGravacao.flatMap((corte): Varredura[] => {
    if (corte.tipo !== "varredura") return [];
    const i = trechos.findIndex(x => x.id === corte.id) + (corte.ponta === "sai" ? 1 : 0);
    const [antes, novo] = [trechos[i - 1], trechos[i]];
    const semEla = (motivo: string): Varredura[] => (avisos.push(`trecho ${corte.id}: a varredura em ${seg(corte.t)} sai como um corte seco (${motivo})`), []);
    if (!antes || !novo) return semEla("ela troca uma gravação por outra: só entre dois trechos");
    const sem = [antes, novo].find(x => !x.figura || x.janela);
    if (sem) return semEla(sem.janela ? `o trecho ${sem.id} é uma janela` : `o trecho ${sem.id} não tem imagem`);
    const [a, b] = [antes.caixa, novo.caixa];
    if ((["left", "top", "width", "height"] as const).some(k => Math.abs(a[k] - b[k]) > 0.5)) return semEla(`${antes.id} e ${novo.id} estão em lugares diferentes do quadro`);
    return [{ id: novo.id, de: antes.id, f0: novo.f0, n: Math.min(novo.n, Math.round(PASSAGEM.varredura * FPS)), caixa: b, raio: novo.raio }];
  });
  const varreEm = (t: number) => {
    const f = t * FPS + 1e-6;
    const v = varreduras.find(x => f >= x.f0 && f < x.f0 + x.n);
    return v ? { ...v, linha: linhaDaVarredura(v.n > 1 ? (f - v.f0) / (v.n - 1) : 1) } : null;
  };

  const zooms = blocos<Zoom>("zoom", peca.zooms)
    .filter(z => {
      if (!noTempo("zoom", z)) return false;
      if (!num(z.escala) || z.escala < 1 || z.escala > ESCALA_MAX) return erros.push(`zoom ${z.id}: escala ${String(z.escala)}; de 1 a 4`), false;
      if (!num(z.x) || !num(z.y)) return erros.push(`zoom ${z.id}: x e y são o ponto que vai para o meio, em % do quadro`), false;
      if (z.chegada !== undefined && (!num(z.chegada) || z.chegada < 0)) return erros.push(`zoom ${z.id}: chegada ${String(z.chegada)}; 0 (corte seco) ou mais`), false;
      if (z.curva !== undefined && !CURVAS_DO_ZOOM.includes(z.curva)) erros.push(`zoom ${z.id}: curva "${String(z.curva)}"; "suave", "direta" ou "constante" (fica a suave)`);
      if (z.volta !== undefined && (!num(z.volta) || z.volta < 0)) erros.push(`zoom ${z.id}: volta ${String(z.volta)}; 0 (volta seca) ou mais (fica a chegada)`);
      if (z.escala > 4) avisos.push(`zoom ${z.id}: escala ${z.escala}; acima de 4 a imagem perde nitidez`);
      return true;
    })
    .filter(ligado)
    .map(z => ({ ...z, chegada: z.chegada ?? 0, curva: z.curva !== undefined && CURVAS_DO_ZOOM.includes(z.curva) ? z.curva : undefined, volta: num(z.volta) && z.volta >= 0 ? z.volta : undefined }))
    .sort((a, b) => a.em - b.em);

  /* (2026-12-07, CONTRATO_PEDIDOS 152) a passagem na ponta errada (`vira` só entra, `amassar` só sai) é um erro dito, e
     o bloco fica com a de sempre (`padrao`); o `entraDe` que não diz um bloco nem um ponto, e uma `entraCor` vazia, também
     (nasce do meio, na cor da marca) */
  const pontasCertas = <B extends { id: string; entra?: Passagem; sai?: Passagem; entraDe?: EntraDe; entraCor?: string }>(nome: string, b: B, padrao: { entra?: Passagem; sai?: Passagem }): B => {
    const r: Record<string, unknown> = { ...b };
    const diga = (p: Passagem | undefined) => (p ? `"${p}"` : "a de sempre");
    if (b.entra !== undefined && SO_SAIDA.includes(b.entra)) erros.push(`${nome} ${b.id}: entra "${b.entra}"; "${b.entra}" é só uma saída (fica ${diga(padrao.entra)})`), (r.entra = padrao.entra);
    if (b.sai !== undefined && SO_ENTRADA.includes(b.sai)) erros.push(`${nome} ${b.id}: sai "${b.sai}"; "${b.sai}" é só uma entrada (fica ${diga(padrao.sai)})`), (r.sai = padrao.sai);
    if (b.entraDe !== undefined) {
      const de = entraDeValido(b.entraDe);
      if (de) r.entraDe = de;
      else erros.push(`${nome} ${b.id}: entraDe ${JSON.stringify(b.entraDe)}; {"bloco": "<id>", "peca": "<chave>"} ou {"x": 50, "y": 50} (nasce do meio)`), delete r.entraDe;
    }
    if (b.entraCor !== undefined && !texto(b.entraCor)) erros.push(`${nome} ${b.id}: entraCor ${JSON.stringify(b.entraCor)}; uma cor CSS, "marca" ou "marca2" (fica a da marca)`), delete r.entraCor;
    for (const k of ["entra", "sai"]) if (r[k] === undefined) delete r[k];
    return r as B;
  };

  // (CONTRATO_PEDIDOS 192) a aparência escolhida pela pessoa, a da peça e a de cada cartão; a torta é dita e não vale
  const aparenciaDaPeca = (() => {
    const e = erroDaAparencia(peca.aparencia, true);
    if (e) erros.push(e);
    return e ? undefined : (peca.aparencia as Aparencia | undefined);
  })();
  const cartoesSemAparencia = blocos<Cartao>("cartão", peca.cartoes)
    .filter(c => {
      if (!noTempo("cartão", c)) return false;
      if (!texto(c.tela)) return erros.push(`cartão ${c.id}: falta a tela`), false;
      if (telas && !(c.tela in telas)) return erros.push(`cartão ${c.id}: não há a tela "${c.tela}" (as que há: ${Object.keys(telas).join(", ")})`), false;
      if (c.campos !== undefined && !objeto(c.campos)) return erros.push(`cartão ${c.id}: campos tem que ser um objeto`), false;
      if ((c.x !== undefined || c.y !== undefined) && (!num(c.x) || !num(c.y))) return erros.push(`cartão ${c.id}: x e y são o centro, em % do quadro`), false;
      if (c.tamanho !== undefined && (!num(c.tamanho) || c.tamanho <= 0)) return erros.push(`cartão ${c.id}: tamanho ${String(c.tamanho)}; em % (100 = o padrão)`), false;
      // (CONTRATO_PEDIDOS 163, 191) o túnel e a varredura são só do corte de um trecho
      for (const campo of ["entra", "sai"] as const) if (c[campo] !== undefined && (!(c[campo]! in PASSAGEM) || SO_DO_CORTE.includes(c[campo]!))) return erros.push(`cartão ${c.id}: ${campo} "${String(c[campo])}"; ${PASSAGENS_DITAS}`), false;
      if (c.segue !== undefined && c.segue !== "quadro" && c.segue !== "imagem") return erros.push(`cartão ${c.id}: segue "${String(c.segue)}"; "quadro" ou "imagem"`), false;
      if (c.segue === "imagem" && (c.x === undefined || c.y === undefined)) return erros.push(`cartão ${c.id}: com segue "imagem", x e y dizem o ponto da imagem`), false;
      // (2026-11-25) uma força do soco torta é dita, e o cartão entra com a de sempre
      if (c.entraForca !== undefined && forcaValida(c.entraForca) === undefined) erros.push(`cartão ${c.id}: entraForca ${String(c.entraForca)}; a força do soco é um número inteiro de ${FORCA_DO_SOCO.min} a ${FORCA_DO_SOCO.max} (fica a de sempre)`);
      // (CONTRATO_PEDIDOS 150) a luz que apaga fora do bloco é dita, e o cartão fica aceso
      if (erroDaLuzApaga(c)) erros.push(`cartão ${c.id}: ${erroDaLuzApaga(c)}`);
      return true;
    })
    .filter(ligado)
    // (CONTRATO_PEDIDOS 153) o `sob` e o `aoLado` conferidos: o torto é dito e sai (sob.ts); (152) a ponta errada e o `entraDe` torto: o erro dito e a de sempre (`pontasCertas`)
    .map(c => pontasCertas("cartão", { ...lerSob("cartão", c, erros, avisos), campos: c.campos ?? {} }, {}))
    .map(c => {
      const { vale: _, ...doc } = c;
      const e = erroDaAparencia(c.aparencia, false);
      if (!e) return "vale" in c ? (doc as Cartao) : c;
      erros.push(`cartão ${c.id}: ${e}`);
      const { aparencia: __, ...sem } = doc;
      return sem as Cartao;
    });
  const cartoesLidos = comAparencia(cartoesSemAparencia, aparenciaDaPeca, telas, x => cheiaDe(x, telas));
  for (const c of cartoesLidos) if (c.aoLado && (c.x === undefined || c.y === undefined)) avisos.push(`cartão ${c.id}: aoLado sem x e y; o lado é contado do meio do quadro (dê x e y ao cartão para ele cair no lado certo)`);

  const sobreLidas = blocos<Sobreposta>("por cima", peca.sobre)
    .flatMap((s): SobreNaLinha[] => {
      if (!noTempo("por cima", s)) return [];
      // (CONTRATO_PEDIDOS 153) o `escurece`, o `sob` e o `aoLado` conferidos: o torto é dito e sai (sob.ts)
      s = lerSob("por cima", s, erros, avisos);
      // (152) a ponta errada e o `entraDe` torto: o erro dito e a de sempre (`pontasCertas`)
      const base = pontasCertas("por cima", { ...s, inicio: num(s.inicio) && s.inicio > 0 ? s.inicio : 0, x: num(s.x) ? s.x : 50, y: num(s.y) ? s.y : 50, tamanho: num(s.tamanho) && s.tamanho > 0 ? s.tamanho : 100, entra: s.entra in PASSAGEM ? s.entra : "corte", sai: s.sai in PASSAGEM ? s.sai : "corte" } as Sobreposta, { entra: "corte", sai: "corte" });
      for (const campo of ["entra", "sai"] as const) if (s[campo] !== undefined && (!(s[campo] in PASSAGEM) || SO_DO_CORTE.includes(s[campo]))) erros.push(`por cima ${s.id}: ${campo} "${String(s[campo])}"; ${PASSAGENS_DITAS}`);
      if (s.filtro !== undefined && !(s.filtro in FILTRO)) erros.push(`por cima ${s.id}: filtro "${String(s.filtro)}"; ${FILTROS_DITOS}`);
      if (s.escuro !== undefined && erroDoEscuro(s.escuro)) erros.push(`por cima ${s.id}: ${erroDoEscuro(s.escuro)}`);
      if (s.entraForca !== undefined && forcaValida(s.entraForca) === undefined) erros.push(`por cima ${s.id}: entraForca ${String(s.entraForca)}; a força do soco é um número inteiro de ${FORCA_DO_SOCO.min} a ${FORCA_DO_SOCO.max} (fica a de sempre)`);
      if (s.forma !== undefined && s.forma !== "retangulo" && s.forma !== "circulo") erros.push(`por cima ${s.id}: forma "${String(s.forma)}"; "retangulo" ou "circulo"`);
      if (erroDaLuzApaga(s)) erros.push(`por cima ${s.id}: ${erroDaLuzApaga(s)}`);
      if (s.aproxima !== undefined && (!num(s.aproxima) || s.aproxima < 0 || s.aproxima > 20)) erros.push(`por cima ${s.id}: aproxima ${String(s.aproxima)}; de 0 a 20 (%)`);
      if (s.largura !== undefined && (!num(s.largura) || s.largura < 5 || s.largura > 100)) erros.push(`por cima ${s.id}: largura ${String(s.largura)}; de 5 a 100 (% do quadro)`);
      if (s.borda !== undefined && s.borda !== "degrade" && s.borda !== "rasgada") erros.push(`por cima ${s.id}: borda "${String(s.borda)}"; "degrade" ou "rasgada" (sem ela, seca)`);
      // o documento diz quanto cresce (em %); sem dizer, uma foto que enche o quadro cresce 7% e o resto fica parado
      const cresce = (padrao: number) => (num(s.aproxima) && s.aproxima >= 0 && s.aproxima <= 20 ? s.aproxima / 100 : padrao);
      if (s.midia !== undefined && s.peca !== undefined) erros.push(`por cima ${s.id}: uma mídia ou uma peça de slides, não as duas (desenhei a peça)`);
      if (s.peca !== undefined) {
        const p = pecas.find(x => x.id === s.peca);
        if (!p) return erros.push(`por cima ${s.id}: não há a peça de slides "${String(s.peca)}" em pecas`), [];
        const tamanho = slideTamanhoDaPeca(p);
        if (!tamanho) return erros.push(`por cima ${s.id}: a peça "${p.id}" tem o formato "${String(p.formato)}"${p.formato === "livre" ? ' sem "tamanho"' : ""}; não dá para desenhar`), [];
        const slide = (s.slide === undefined ? p.slides[0] : p.slides.find(x => objeto(x) && x.id === s.slide)) as Slide | undefined;
        if (!objeto(slide)) return erros.push(`por cima ${s.id}: a peça "${p.id}" não tem o slide "${String(s.slide ?? "1")}"`), [];
        const { slide: _, ...resto } = base;
        const vai = movimentoDa(s, base, layout, tamanho.largura / tamanho.altura, erros);
        return [{ ...resto, desenho: { peca: p, slide }, ...caixaDaSobre(base, layout, tamanho.largura / tamanho.altura), aproxima: cresce(0), ...(vai ? { vai } : null) }];
      }
      const m = s.midia === undefined ? undefined : midias[s.midia];
      if (!m) return erros.push(`por cima ${s.id}: ${s.midia === undefined ? "falta a mídia (ou a peça de slides)" : `não há a mídia "${String(s.midia)}"`}`), [];
      if (m.tipo !== "imagem" && m.tipo !== "video") return erros.push(`por cima ${s.id}: a mídia "${m.id ?? s.midia}" é ${m.tipo}; por cima vai uma imagem ou um vídeo`), [];
      const proporcao = num(m.largura) && num(m.altura) && m.largura > 0 && m.altura > 0 ? m.largura / m.altura : null;
      const lugar = caixaDaSobre(base, layout, proporcao);
      const { slide: _, ...resto } = base;
      // uma foto que enche o quadro, parada, parece congelada: ela se aproxima devagar; um vídeo já se mexe
      // (com um cartão PRESO À IMAGEM por cima dela, o ponteiro ou o texto digitado de um tutorial, ela fica
      // parada: crescendo, o botão sairia de baixo do ponteiro)
      const presa = cartoesLidos.some(c => (telas?.[c.tela] as { sobreAImagem?: unknown } | undefined)?.sobreAImagem === true && c.em < s.ate && c.ate > s.em);
      const vai = movimentoDa(s, base, layout, proporcao, erros);
      return [{ ...resto, ...(tom && !resto.filtro ? { filtro: tom } : {}), arquivo: m, ...lugar, aproxima: cresce(lugar.cobre && m.tipo === "imagem" && !presa ? LENTO : 0), ...(vai ? { vai } : null) }];
    })
    .filter(ligado)
    .sort((a, b) => a.em - b.em);
  // a viagem entre blocos que enchem o quadro: quem acaba no segundo em que outro chega viajando parte junto
  const chegamViajando = [...cartoesLidos.filter(c => cheiaDe(c, telas) && viaja(c.entra)).map(c => c.em), ...sobreLidas.filter(s => s.cobre && viaja(s.entra)).map(s => s.em)];
  const levadas = sobreLidas.map(s => (s.cobre && !viaja(s.sai) && s.sai !== "empurrar" && chegamViajando.some(t => Math.abs(t - s.ate) < 0.06) ? { ...s, levada: true } : s));
  // (2026-11-17) quem chega em `dissolver` aparece POR CIMA de quem acaba naquele segundo: a de baixo fica
  // (2026-12-07, CONTRATO_PEDIDOS 152) a de baixo fica o tempo que a de cima leva para aparecer (`entraDur`)
  const chegamDissolvendo = sobreLidas.filter(s => s.cobre && s.entra === "dissolver").map(s => ({ em: s.em, dura: num(s.entraDur) && s.entraDur > 0 ? s.entraDur : PASSAGEM.dissolver }));
  const sobre = levadas.map(s => {
    const vem = s.cobre && !s.levada && (s.sai === "corte" || ehVeu(s.sai)) ? chegamDissolvendo.find(d => Math.abs(d.em - s.ate) < 0.06) : undefined;
    return vem ? { ...s, fica: vem.dura } : s;
  });
  // as viagens que DESCEM: do `em` de quem chega em `descida` (quem é levado parte nessa janela) e do fim de
  // quem sai em `descida` (a tela cheia sai DEPOIS do `ate`, a imagem antes: a janela cobre as duas)
  const descidas = [...cartoesLidos.filter(c => cheiaDe(c, telas)), ...sobreLidas.filter(s => s.cobre)].flatMap(b => [...(b.entra === "descida" ? [{ de: b.em - 0.06, ate: b.em + PASSAGEM.descida + 0.06 }] : []), ...(b.sai === "descida" ? [{ de: b.ate - PASSAGEM.descida - 0.06, ate: b.ate + PASSAGEM.descida + 0.06 }] : [])]);

  /* A saída de um cartão solto dura 0,35 s DEPOIS do `ate`. Ela não existe (o cartão acaba no `ate`) quando:
     outro cartão entra no mesmo lugar (`passaOLugar`); ou o chão troca nesse instante: uma tela cheia ou uma
     imagem que enche o quadro entra (em tudo menos `esmaecer`: o cartão da pessoa esmaecia por cima da tela nova). */
  const trocaOChao = (t: number) => cartoesLidos.some(o => cheiaDe(o, telas) && Math.abs(o.em - t) < 0.06 && o.entra !== "esmaecer" && o.entra !== "dissolver") || sobre.some(s => s.cobre && Math.abs(s.em - t) < 0.06 && s.entra !== "esmaecer" && s.entra !== "dissolver");
  const cartoesDaLinha = cartoesLidos
    // uma tela cheia não disputa o lugar: ela fica por baixo de quem chega
    // (2026-12-07, CONTRATO_PEDIDOS 152) a saída que nasce da peça é feita para acontecer por cima de quem chega (o D10:
    // a peça nova nasce onde a bolinha fica; o D4: a grade nasce enquanto o cartão se desfaz): ela nunca vira corte
    .map((c, _i, todos) => (!cheiaDe(c, telas) && c.sai !== "corte" && !daPeca(c.sai) && (passaOLugar(c, todos.filter(o => !cheiaDe(o, telas))) || (c.tela !== LEGENDA && !longaDe(c, telas) && !DE_CANTO.includes(c.tela) && trocaOChao(c.ate))) ? { ...c, sai: "corte" as const } : c))
    .sort((a, b) => a.em - b.em);

  const musicas = blocos<Musica>("música", peca.musicas)
    .filter(m => {
      if (!noTempo("música", m)) return false;
      const arquivo = midias[m.midia];
      if (!arquivo) return erros.push(`música ${m.id}: não há a mídia "${String(m.midia)}"`), false;
      if (arquivo.tipo !== "audio" && arquivo.tipo !== "video") return erros.push(`música ${m.id}: a mídia "${m.midia}" é ${arquivo.tipo}; uma música é um áudio (ou o som de um vídeo)`), false;
      if (m.volume !== undefined && (!num(m.volume) || m.volume < 0)) return erros.push(`música ${m.id}: volume ${String(m.volume)}; de 0 a 200 (100 = o arquivo como é)`), false;
      return true;
    })
    .filter(ligado)
    .map(m => ({ ...m, volume: m.volume ?? 100, inicio: num(m.inicio) && m.inicio > 0 ? m.inicio : 0 }))
    .sort((a, b) => a.em - b.em);

  // (2026-11-29, CONTRATO_PEDIDOS 134) os bipes de TV: cada um em quadros (o tom e a fala calada no mesmo quadro)
  const bipes: BipeNaLinha[] = blocos<Bipe>("bipe", peca.bipes)
    .filter(b => noTempo("bipe", b))
    .filter(ligado)
    .flatMap(b => {
      const f0 = F(Math.max(0, b.em)), f1 = F(b.ate);
      if (b.ate - b.em < BIPE.minimo - 1e-6 || f1 <= f0) return avisos.push(`bipe ${b.id}: ${seg(b.em)} a ${seg(b.ate)} é curto demais para soar (o mínimo é ${BIPE.minimo} s)`), [];
      return [{ ...b, f0, f1 }];
    })
    .sort((a, b) => a.f0 - b.f0);
  const caladoNoQuadro = (f: number) => bipes.some(b => f >= b.f0 && f < b.f1);
  // (2026-12-08, CONTRATO_PEDIDOS 151) os blocos da pessoa recortada: os números e os pedaços sobre os trechos (recorte.ts)
  const pessoas = pessoasDaPeca(peca.pessoas, { fps: FPS, erros, avisos, blocos, noTempo, trechos });
  /* (2026-12-11) A tela cheia que acaba junto com a pessoa que estava na frente dela sai em corte, com ela. O recorte
     só existe até o fim do bloco: depois dele a pessoa volta para baixo dos cartões, e uma saída que dura depois do
     `ate` (esmaecer, viagem…) passava os cartões por cima do rosto dela. A saída que nasce da peça fica como veio. */
  const saiComAPessoa = (c: { em: number; ate: number }) => pessoas.some(p => p.nivel === "frente" && p.em < c.ate - 0.06 && Math.abs(p.ate - c.ate) < 0.06);
  const cartoes = cartoesDaLinha.map(c => (cheiaDe(c, telas) && c.sai !== undefined && c.sai !== "corte" && !daPeca(c.sai) && saiComAPessoa(c) ? { ...c, sai: "corte" as const } : c));

  /* Os sons de um cartão (o grupo `cartao:<id>`) são do cartão: desligado (`off`), nenhum toca; e os da
     pílula de um capítulo que fica sem pílula (abre sob uma tela cheia) também não. Um grupo cujo cartão
     não existe mais, um som solto e os de uma sobreposta tocam como sempre. */
  const desligados = new Set<string>((Array.isArray(peca.cartoes) ? peca.cartoes : []).filter(c => objeto(c) && c.off === true && texto(c.id)).map(c => `cartao:${c.id}`));
  const cheiasDaPeca = cartoes.filter(c => cheiaDe(c, telas)).map(c => ({ id: c.id, em: c.em, ate: c.ate, entra: c.entra, sai: c.sai }));
  const entradas = entradasDe(cartoes, telas);
  // os cartões soltos que tomam o lugar dos cartões (os mesmos de `entradas`), com o tempo de cada um
  const noLugarDosCartoes = cartoes.filter(c => entradasDe([c], telas).length > 0);
  const semPilula = new Map<string, { de: number; ate: number }[]>(cartoes.filter(c => longaDe(c, telas) && !cheiaDe(c, telas)).map(c => [`cartao:${c.id}`, pilulasCaladas(c, cheiasDaPeca, entradas)]));
  const calado = (e: Efeito) => desligados.has(e.grupo) || (semPilula.get(e.grupo) ?? []).some(p => e.em > p.de - 0.02 && e.em < p.ate);
  const doDocumento: EfeitoNaLinha[] = blocos<Efeito>("efeito", peca.efeitos)
    .filter(e => {
      if (!num(e.em) || e.em < 0) return erros.push(`efeito ${e.id}: "em" é o segundo em que ele soa`), false;
      if (!texto(e.nome) || !(e.nome in KIT)) return erros.push(`efeito ${e.id}: não há o som "${String(e.nome)}" (os que há: ${Object.keys(KIT).join(", ")})`), false;
      if (e.volume !== undefined && (!num(e.volume) || e.volume < 0)) return erros.push(`efeito ${e.id}: volume ${String(e.volume)}; de 0 a 200 (100 = o som como é)`), false;
      if (e.midia !== undefined) {
        if (!texto(e.midia)) return erros.push(`efeito ${e.id}: "midia" é o id de um áudio de midias`), false;
        const m = midias[e.midia];
        if (m && m.tipo !== "audio") return erros.push(`efeito ${e.id}: a mídia "${e.midia}" é ${m.tipo}; um efeito é um áudio`), false;
        // sem o arquivo, o som do kit (o `nome`) toca no lugar
        if (!m) avisos.push(`efeito ${e.id}: não há a mídia "${e.midia}" em midias; toca o som "${e.nome}" do kit`);
      }
      return true;
    })
    .filter(ligado)
    .filter(e => !calado(e))
    // (`volumeDosEfeitos`: o nível dos efeitos da peça, em % do da biblioteca; ausente = 100)
    .map(e => {
      const kit = KIT[e.nome as SfxKind];
      const nivel = ((e.volume ?? 100) * (num(peca.volumeDosEfeitos) ? limite(peca.volumeDosEfeitos, 0, 200) / 100 : 1)) / 100;
      const arquivo = e.midia !== undefined && midias[e.midia] ? somDoArquivo(midias[e.midia]) : null;
      return {
        t: e.em,
        kind: e.nome as SfxKind,
        gain: kit.gain * nivel * (arquivo?.ganho ?? 1),
        on: e.grupo,
        ...(arquivo ? { midia: e.midia!, lead: arquivo.lead, dura: arquivo.dura } : {})
      };
    });
  const efeitos: EfeitoNaLinha[] = [...doDocumento].sort((a, b) => a.t - b.t);

  // o fim: o dos trechos; sem nenhum, o do último bloco (uma peça só de cartões)
  const ultimo = Math.max(0, ...[...cartoes, ...sobre, ...musicas, ...zooms].map(b => b.ate), ...efeitos.map(e => e.t + (e.dura ?? 0.5)));
  const total = Math.max(1, quadro, quadro ? 0 : F(ultimo));
  const fim = total / FPS;
  /* (2026-12-07, CONTRATO_PEDIDOS 152) a saída que nasce da peça: depois do `ate`, com o bloco parado; o fim do vídeo
     nunca congela: uma que passaria dele anda para dentro e acaba no último quadro (começa antes do `ate`) */
  const saidasDaPeca: Record<string, { de: number; ate: number }> = {};
  for (const [chave, b] of [...cartoes.map(c => [`cartao:${c.id}`, c] as const), ...sobre.map(x => [`sobre:${x.id}`, x] as const)]) {
    if (b.sai !== "quadradinhos" && b.sai !== "amassar") continue;
    const dura = duracaoDaPeca(b.sai, "sai", b.saiDur);
    const de = Math.max(b.em, Math.min(b.ate, fim - dura));
    saidasDaPeca[chave] = { de: r6(de), ate: r6(Math.min(de + dura, Math.max(fim, b.ate))) };
  }
  /* (152) de onde cada `vira` e cada íris nasce (`Nasce`): a origem é um bloco que está no quadro no quadro antes do
     corte; sem ele (outro id, o próprio bloco, fora do tempo) o bloco nasce do meio, com o erro ou o aviso dito */
  const nascem: Nasce[] = [];
  /** (152) a origem que vale, por quem nasce: um ponto, ou um bloco que está no quadro no quadro antes do corte. Uma origem
      que não vale (outro id, o próprio bloco, fora do tempo) é dita e some: o bloco nasce do meio, igual à de sempre. */
  const origemQueVale = new Map<string, EntraDe>();
  const umaOrigem = (nome: string, id: string, tipo: "vira" | "forma", t: number, de: EntraDe | undefined, dura: number) => {
    if (!de) return;
    const janela = tipo === "vira" ? [t, t + dura] : [t - VEU_DA_IRIS.antes, t + VEU_DA_IRIS.segura + VEU_DA_IRIS.depois];
    if (!("bloco" in de)) {
      origemQueVale.set(id, de);
      if (tipo === "vira") nascem.push({ id, tipo, t, de: r6(janela[0]), ate: r6(janela[1]), origem: { x: de.x, y: de.y } });
      return;
    }
    const cartao = cartoes.find(c => c.id === de.bloco);
    const o = cartao ?? sobre.find(x => x.id === de.bloco);
    if (!o || o.id === id) return void erros.push(`${nome} ${id}: entraDe "${de.bloco}"; ${o ? "um bloco não nasce de si mesmo" : "não há esse cartão nem essa imagem por cima"} (nasce do meio)`);
    const antes = F(t) - 1;
    if (antes < F(o.em) || antes >= F(o.ate)) return void avisos.push(`${nome} ${id}: a origem "${o.id}" não está no quadro antes de ${seg(t)} (está de ${seg(o.em)} a ${seg(o.ate)}): nasce do meio`);
    if (de.peca !== undefined && !cartao) avisos.push(`${nome} ${id}: a peça "${de.peca}" é de um cartão; "${o.id}" é uma imagem por cima: nasce da imagem inteira`);
    // (o D1: a origem some no 1º quadro; uma que continua no quadro fica ali, por baixo de quem nasce)
    if (tipo === "vira" && o.ate > t + 0.06) avisos.push(`${nome} ${id}: a origem "${o.id}" continua no quadro até ${seg(o.ate)}; no "vira" ela some no corte (acabe-a em ${seg(t)})`);
    const vale = { bloco: o.id, ...(cartao && de.peca !== undefined ? { peca: de.peca } : {}) };
    origemQueVale.set(id, vale);
    nascem.push({ id, tipo, t, de: r6(janela[0]), ate: r6(janela[1]), origem: { ...vale, cartao: !!cartao } });
  };
  for (const b of cartoes) if (b.entra === "vira" || b.entra === "forma") umaOrigem("cartão", b.id, b.entra, b.em, b.entraDe, b.entra === "vira" ? duracaoDaPeca("vira", "entra", b.entraDur) : 0);
  for (const b of sobre) if (b.entra === "vira" || b.entra === "forma") umaOrigem("por cima", b.id, b.entra, b.em, b.entraDe, b.entra === "vira" ? duracaoDaPeca("vira", "entra", b.entraDur) : 0);
  // a íris num corte da gravação: o `entraDe` do trecho que começa
  const deDoTrecho = new Map<string, EntraDe>();
  for (const tr of trechos) {
    if (tr.entraDe !== undefined) {
      const de = entraDeValido(tr.entraDe);
      if (de) deDoTrecho.set(tr.id, de);
      else erros.push(`trecho ${tr.id}: entraDe ${JSON.stringify(tr.entraDe)}; {"bloco": "<id>", "peca": "<chave>"} ou {"x": 50, "y": 50} (nasce do meio)`);
    }
    if (tr.entraCor !== undefined && !texto(tr.entraCor)) erros.push(`trecho ${tr.id}: entraCor ${JSON.stringify(tr.entraCor)}; uma cor CSS, "marca" ou "marca2" (fica a da marca)`);
  }
  for (const c of cortesDaGravacao) if (c.tipo === "forma" && c.ponta === "entra") umaOrigem("trecho", `trecho:${c.id}`, "forma", c.t, deDoTrecho.get(c.id), 0);
  if (!trechos.length && !erros.some(e => e.startsWith("trecho"))) avisos.push("a peça não tem nenhum trecho: só o fundo aparece, pelo tempo do último bloco");
  for (const [nome, lista] of [["zoom", zooms], ["cartão", cartoes], ["por cima", sobre], ["música", musicas], ["bipe", bipes], ["pessoa", pessoas]] as const) {
    for (const b of lista) if (b.em < -0.01 || b.ate > fim + 0.05) avisos.push(`${nome} ${b.id}: ${seg(b.em)} a ${seg(b.ate)} passa do vídeo (0 a ${seg(fim)})`);
  }
  // medido no Chrome: um <video> não passa do volume do arquivo; o render amplifica (200 = +6 dB)
  for (const t of trechos) if (t.volume > 100) avisos.push(`trecho ${t.id}: volume ${Math.round(t.volume)}; acima de 100 o player do editor toca no volume do arquivo, e só o vídeo baixado sai mais alto`);

  const empurram = sobre.filter(s => s.cobre);
  // (uma tela cheia é o chão: nunca conta como cartão no meio nem como conteúdo que empurra a legenda)
  const soltos = cartoes.filter(c => !cheiaDe(c, telas));
  const conteudo = soltos.filter(c => c.tela !== LEGENDA && c.x === undefined);
  // um cartão no meio do quadro: posto ali pelo documento, pelo lado "centro", ou o que escurece o vídeo
  const centrais = soltos.filter(c => c.tela !== LEGENDA && !longaDe(c, telas) && (c.escurece === true || (c.x === undefined ? ladoDe(c) === "centro" : c.segue !== "imagem" && Math.abs(c.x - 50) < 20 && c.y! > 28 && c.y! < 78)));
  // (os de sempre: um cartão com `sob` ou `aoLado`, e todo Por cima que escurece, são de `sobAgora`)
  const escurecem = cartoes.filter(c => c.escurece === true && !sobNovo(c));
  const sobAgora = sobAgoraDe(
    [...cartoes.filter(c => c.escurece === true && sobNovo(c)).map(c => ({ ...c, cartao: true })), ...sobre.filter(s => s.escurece === true).map(s => ({ ...s, cartao: false }))],
    SOB,
    PASSAGEM,
    SAIDA_DO_CARTAO,
  );
  const clareiam = [
    ...[...cartoes, ...sobre].flatMap(b => [...(b.entra === "clarao" ? [{ t: b.em, sobe: 0 }] : []), ...(b.sai === "clarao" ? [{ t: b.ate, sobe: CLARAO.sobe }] : [])]),
    // (2026-11-19) num corte da gravação o clarão sobe antes do corte e some depois dele (o auge no corte)
    ...cortesDaGravacao.filter(c => c.tipo === "clarao").map(c => ({ t: c.t, sobe: c.abre ? 0 : CLARAO.sobe }))
  ];
  // os véus: o corte de cada bloco que entra ou sai com um deles (o auge no quadro do corte)
  // (2026-12-07, CONTRATO_PEDIDOS 152) a `forma` de uma entrada leva a origem e a cor ditas (`daForma`)
  // (sem nenhum dos dois, nada: a `forma` de sempre, igual à de antes)
  const daForma = (id: string, de: EntraDe | undefined, cor: string | undefined) => (de || texto(cor) ? { id, ...(de ? { de } : {}), ...(texto(cor) ? { cor } : {}) } : undefined);
  const veus: { t: number; tipo: Veu; semente: number; forma?: { id: string; de?: EntraDe; cor?: string } }[] = [
    ...[...cartoes, ...sobre].flatMap(b => [...(ehVeu(b.entra) ? [{ t: b.em, tipo: b.entra, semente: sementeDe(`${b.id}:entra`), ...(b.entra === "forma" && daForma(b.id, origemQueVale.get(b.id), b.entraCor) ? { forma: daForma(b.id, origemQueVale.get(b.id), b.entraCor) } : {}) }] : []), ...(ehVeu(b.sai) ? [{ t: b.ate, tipo: b.sai, semente: sementeDe(`${b.id}:sai`) }] : [])]),
    ...cortesDaGravacao.flatMap(c => (ehVeu(c.tipo) ? [{ t: c.t, tipo: c.tipo, semente: c.semente, ...(c.tipo === "forma" && c.ponta === "entra" && daForma(`trecho:${c.id}`, origemQueVale.get(`trecho:${c.id}`), trechos.find(x => x.id === c.id)?.entraCor) ? { forma: daForma(`trecho:${c.id}`, origemQueVale.get(`trecho:${c.id}`), trechos.find(x => x.id === c.id)?.entraCor) } : {}) }] : []))
  ];
  // (CONTRATO_PEDIDOS 150) a tela cheia de cima (a que entrou por último) que já apagou a luz: o chão é escuro
  const cheiaApagadaEm = (t: number) => {
    let topo: Cartao | null = null;
    for (const c of cartoes) if (c.luzApagaEm !== undefined && cheiaDe(c, telas) && t >= c.em && t < c.ate && (!topo || c.em >= topo.em)) topo = c;
    return !!topo && cartoes.every(c => !(cheiaDe(c, telas) && t >= c.em && t < c.ate && c.em > topo!.em)) && apagouEm(topo, t);
  };
  // (2026-11-19) o soco num corte da gravação: a imagem nova entra mais perto (`SOCO_DO_CORTE`) e assenta, em volta do meio.
  // (2026-11-25) Cada um com a força da ponta que o corte toca (`ponta`: o `entra` do trecho que começa lê a
  // `entraForca`, o `sai` do que acaba a `saiForca`); sem ela, a da peça.
  const socoDaPeca = trechos.some(tr => tr.quadro) ? SOCO_DO_CORTE : SOCO;
  const socosDaGravacao = cortesDaGravacao
    .filter(c => c.tipo === "soco")
    .map(c => {
      const tr = trechos.find(x => x.id === c.id);
      return { t: c.t, forte: socoDaForca(forcaValida(c.ponta === "entra" ? tr?.entraForca : tr?.saiForca), socoDaPeca) };
    });
  const cameraDosZooms = cameraDe(zooms, total, layout, t => {
    const tr = trechoEm(t);
    return tr ? { b: tr.caixa, dims: dimsDe(tr) ?? dims, foco: tr.quadro?.foco, naCaixa: !!tr.quadro || !!tr.janela, janela: !!tr.janela } : { b: layout.pessoa, dims };
  });
  // (2026-12-11, CONTRATO_PEDIDOS 163) os túneis: o corte em que cada um abre
  const tuneisDaGravacao = cortesDaGravacao.filter(c => c.tipo === "tunel").map(c => c.t);
  const camera = (t: number): Camera => {
    const c = cameraDoArquivo(t);
    const falta = tuneisDaGravacao.reduce((m, em) => Math.max(m, tunelEm(em, t)), 0);
    if (!falta) return c;
    const b = trechoEm(t)?.caixa ?? layout.pessoa;
    // a imagem (já com a câmera dos zooms e do soco) vista de longe: encolhida em volta do ponto, y esticado
    const f = 1 - (1 - TUNEL.longe) * falta;
    const e = 1 + (TUNEL.estica - 1) * falta;
    const px = (TUNEL.ponto.x / 100) * b.width;
    const py = (TUNEL.ponto.y / 100) * b.height;
    const borrao = Math.max(c.borrao ?? 0, TUNEL.borrao * falta * layout.width);
    return { escala: c.escala * f, x: px + f * (c.x - px), y: py + f * e * (c.y - py), borrao, tunel: { falta, estica: e, ponto: TUNEL.ponto } };
  };
  const cameraDoArquivo = (t: number): Camera => {
    const c = cameraDosZooms(t);
    const s = socosDaGravacao.reduce((m, k) => Math.max(m, socoEm({ em: k.t, entra: "soco" }, t, k.forte)), 0);
    if (!s) return c;
    const b = trechoEm(t)?.caixa ?? layout.pessoa;
    const f = 1 + s;
    // (2026-11-25) o soco mais forte que o da peça chega borrado (em px do quadro)
    const borrao = socosDaGravacao.reduce((m, k) => Math.max(m, borraoDoSoco(k.t, k.forte, socoDaPeca, t)), 0) * layout.width;
    return { escala: c.escala * f, x: b.width / 2 + f * (c.x - b.width / 2), y: b.height / 2 + f * (c.y - b.height / 2), ...(borrao >= 0.1 ? { borrao } : {}) };
  };

  return {
    fatal: null,
    erros,
    avisos,
    formato,
    orientacao,
    layout,
    total,
    fim,
    dims,
    trechos,
    zooms,
    camera,
    cameraDoArquivo,
    varreduras,
    varreEm,
    cartoes,
    pilha: pilhaDe(cartoes, telas),
    cheias: cheiasDaPeca,
    entradas,
    chegamViajando,
    levas: levasDe(cartoes, telas, sobre),
    nascem,
    saidasDaPeca,
    cartaoClaroEm: t => {
      if (cheiaApagadaEm(t)) return false;
      // a tela cheia de cima decide (a que não declara o tom é clara, o chão da casa)
      if (cartoes.some(c => cheiaDe(c, telas) && t >= c.em && t < c.ate)) return (tomDoChaoEm(cartoes, (telas ?? {}) as Parameters<typeof tomDoChaoEm>[1], t, tomDoChaoDaFicha(estiloDaConta())) ?? "claro") === "claro";
      if (empurram.some(s => t >= s.em && t < s.ate)) return false;
      // sobre o fundo vivo escuro (o filme de lançamento) o cartão da casa some no chão: fica o claro
      if (fundo.vivo === "escuro" && !trechoEm(t)?.figura) return true;
      // em pé no YouTube os cartões moram no painel claro; sobre a gravação e sobre a cor de fundo fica o da casa
      return !!layout.painel && fundoPadrao;
    },
    // (ponto 3, 2026-11-25) PROMESSA DO KIT do cartão da marca (`useTomDoChao`): só acrescentar
    tomEm: t => {
      if (cheiaApagadaEm(t)) return "escuro";
      // a tela cheia de cima (a que entrou por último) é o chão; uma que não declara o tom é clara (o chão da casa)
      if (cartoes.some(c => cheiaDe(c, telas) && t >= c.em && t < c.ate)) return tomDoChaoEm(cartoes, (telas ?? {}) as Parameters<typeof tomDoChaoEm>[1], t, tomDoChaoDaFicha(estiloDaConta())) ?? "claro";
      if (empurram.some(s => t >= s.em && t < s.ate)) return "escuro";
      // em pé no YouTube os cartões ficam no painel, sobre o chão claro da marca
      if (layout.painel && fundoPadrao) return "claro";
      if (trechoEm(t)?.figura || fundo.midia) return "escuro";
      return fundo.cor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(fundo.cor) && luminance(fundo.cor) > 0.5 ? "claro" : "escuro";
    },
    apoioEm: t => {
      if (cartoes.some(c => cheiaDe(c, telas) && t >= c.em && t < c.ate)) return false;
      if (empurram.some(s => t >= s.em && t < s.ate)) return true;
      const trecho = trechoEm(t);
      return !!trecho && (trecho.tipo === "imagem" || (trecho.tipo === "audio" && !!trecho.figura));
    },
    sobre,
    musicas,
    efeitos,
    bipes,
    caladoNoQuadro,
    pessoas,
    golpes: golpes(cartoes.filter(c => c.tela === "pancada").flatMap(c => ((camposNoTempo(c.campos ?? {}, c.em).batidas ?? []) as { em: number }[]).filter(g => g?.em >= c.em - 0.01 && g.em <= c.ate + 0.01))),
    pessoaEm: t => pessoas.flatMap(bloco => {
      const forca = forcaDaPessoa(bloco, t);
      return forca > 0 ? [{ bloco, forca }] : [];
    }),
    empurrada: t => {
      for (const a of empurram) {
        const de = PASSAGEM[a.entra], ds = PASSAGEM[a.sai];
        if (DESLIZA.includes(a.entra) && t >= a.em && t < a.em + de) return -suave((t - a.em) / de);
        if (DESLIZA.includes(a.sai) && t >= a.ate - ds && t < a.ate) return 1 - suave((t - (a.ate - ds)) / ds);
      }
      return 0;
    },
    // (uma que é levada cobre o quadro enquanto parte: a gravação por baixo não aparece nem precisa borrar)
    viajando: t => empurram.some(a => emViagem({ ...a, levada: false }, t)),
    // (2026-11-22) a câmera andando sobre uma janela: o render desenha com borrão de movimento (mais de 0,4% da
    // largura do quadro por quadro; parada ou devagar, o quadro sai limpo e barato)
    janelaAndando: t => {
      const tr = trechoEm(t);
      if (!tr?.janela) return false;
      const a = camera(t), b = camera(t + 1 / FPS);
      const cx = tr.caixa.width / 2, cy = tr.caixa.height / 2;
      return Math.hypot(b.x + b.escala * cx - a.x - a.escala * cx, b.y + b.escala * cy - a.y - a.escala * cy) + Math.abs(b.escala - a.escala) * tr.caixa.width * 0.5 > layout.width * 0.004;
    },
    eixoEm: t => (descidas.some(d => t >= d.de && t < d.ate) ? "y" : "x"),
    claraoEm: t => {
      let o = 0;
      for (const k of clareiam) {
        // sobe até o instante (só numa saída: a entrada já é um corte), e some depois dele
        if (k.sobe && t >= k.t - k.sobe && t < k.t) o = Math.max(o, CLARAO.auge * ((t - (k.t - k.sobe)) / k.sobe));
        else if (t >= k.t && t < k.t + PASSAGEM.clarao) o = Math.max(o, CLARAO.auge * (1 - suave((t - k.t) / PASSAGEM.clarao) ** 0.5));
      }
      return r6(o);
    },
    veuEm: t => {
      let preto = 0;
      let queimado: { e: number; semente: number; u: number } | null = null;
      let luz: { e: number; semente: number; p: number } | null = null;
      let apagao: { u: number; semente: number } | null = null;
      let forma: FormaNoQuadro | null = null;
      let brilho: { tipo: Brilho; u: number; semente: number } | null = null;
      for (const k of veus) {
        const j = VEU[k.tipo];
        // (CONTRATO_PEDIDOS 150) os véus de luz com desfoque têm o próprio desenho em cada quadro: só o tempo desde o corte
        if (ehBrilho(k.tipo)) {
          if (t >= k.t - j.antes && t < k.t + j.segura + j.depois && (!brilho || Math.abs(t - k.t) < Math.abs(brilho.u))) brilho = { tipo: k.tipo, u: r6(t - k.t), semente: k.semente };
          continue;
        }
        // (2026-11-22) a forma tem o próprio desenho em cada fase, como o apagão: só o tempo desde o corte
        if (k.tipo === "forma") {
          // (2026-12-07, CONTRATO_PEDIDOS 152) com `entraDe`, a íris: outro tempo (`VEU_DA_IRIS`); a cor dita vale nas duas
          const f = k.forma?.de ? VEU_DA_IRIS : j;
          if (t >= k.t - f.antes && t < k.t + f.segura + f.depois && (!forma || Math.abs(t - k.t) < Math.abs(forma.u))) forma = { u: r6(t - k.t), ...(k.forma ?? {}) };
          continue;
        }
        // (2026-11-19) o apagão tem o próprio desenho em cada fase: só o tempo desde o corte
        if (k.tipo === "apagao") {
          if (t >= k.t - j.antes && t < k.t + j.segura + j.depois && (!apagao || Math.abs(t - k.t) < Math.abs(apagao.u))) apagao = { u: r6(t - k.t), semente: k.semente };
          continue;
        }
        const e = envelope(t, k.t, j.antes, j.depois, j.segura);
        if (e <= 0) continue;
        if (k.tipo === "preto") preto = Math.max(preto, e);
        else if (k.tipo === "queimado") queimado = !queimado || e > queimado.e ? { e: r6(e), semente: k.semente, u: r6(t - k.t) } : queimado;
        else if (!luz || e > luz.e) luz = { e: r6(e), semente: k.semente, p: r6(Math.min(1, Math.max(0, (t - (k.t - j.antes)) / (j.antes + j.depois)))) };
      }
      return { preto: r6(preto), queimado, luz, apagao, forma, brilho };
    },
    sobEm: t => {
      let o = 0;
      for (const k of escurecem) if (t >= k.em && t < k.ate + SOB.tempo) o = Math.max(o, Math.min(1, (t - k.em) / SOB.tempo) * (1 - Math.min(1, Math.max(0, (t - k.ate) / SOB.tempo))));
      return r6(o);
    },
    sobAgora,
    centralEm: t => centrais.some(o => t >= o.em && t < o.ate + SAIDA_DO_CARTAO),
    trechoEm,
    fundo,
    fundoPadrao,
    embaixoEm: t => conteudo.some(o => ladoDe(o) === "embaixo" && t >= o.em && t < o.ate + 0.35),
    cartaoEm: t => conteudo.some(o => o.tela !== "titulo" && t >= o.em && t < o.ate + 0.35),
    soltoEm: t => noLugarDosCartoes.some(o => t >= o.em - 1e-6 && t < o.ate),
    midias,
    pecas,
  };
};

/** O documento conferido, para quem não desenha (o conferir.mjs, o render antes de começar). */
export const conferirDocumento = (doc: PecaProps | null | undefined, telas?: Telas) => {
  const l = linhaDe(doc, telas);
  const linhas = [
    ...l.trechos.map(t => ({ de: t.f0 / FPS, ate: (t.f0 + t.n) / FPS, o: `trecho ${t.id}: ${t.tipo === "vazio" ? "só o fundo" : `${t.tipo === "video" ? "" : `${t.tipo} `}${t.midia}${t.tipo === "audio" && t.figura ? ` sobre a imagem ${t.imagem}` : ""}`} ${seg(t.de)} a ${seg(t.ate)}${t.velocidade === 1 ? "" : ` a ${t.velocidade}×`}${t.volume === 100 ? "" : `, volume ${Math.round(t.volume)}`}` })),
    ...l.zooms.map(z => ({ de: z.em, ate: z.ate, o: `zoom ${z.escala}× em ${Math.round(z.x)}%, ${Math.round(z.y)}%${z.chegada ? `, chega em ${z.chegada} s` : ""}` })),
    ...l.cartoes.map(c => ({ de: c.em, ate: c.ate, o: `${c.tela}${c.x === undefined ? ` · ${ladoDe(c)}` : ` em ${Math.round(c.x)}%, ${Math.round(c.y!)}%`}` })),
    ...l.sobre.map(s => ({ de: s.em, ate: s.ate, o: `POR CIMA ${s.desenho ? `slide ${s.desenho.slide.id} de ${s.desenho.peca.id}` : s.midia}${s.cobre ? " (o quadro inteiro)" : ""}` })),
    ...l.musicas.map(m => ({ de: m.em, ate: m.ate, o: `música ${m.midia}, volume ${Math.round(m.volume * 10) / 10}` })),
    ...l.bipes.map(b => ({ de: b.em, ate: b.ate, o: `bipe ${b.id} (a fala some, toca o tom)` })),
    ...l.pessoas.map(p => ({ de: p.em, ate: p.ate, o: `pessoa ${p.id}${p.nivel === "frente" ? " na frente dos cartões" : ""}${p.fundo.luz !== 100 ? `, fundo com ${p.fundo.luz}% da luz` : ""}${p.fundo.desfoque ? `, fundo desfocado ${p.fundo.desfoque}px` : ""}${p.pessoa.luz !== 100 ? `, ela com ${p.pessoa.luz}% da luz` : ""}${p.pedacos.some(d => !d.recorte) ? " (falta recortar)" : ""}` })),
  ].sort((a, b) => a.de - b.de);
  return { fatal: l.fatal, erros: l.erros, avisos: l.avisos, linhas, formato: l.formato, fim: l.fim, quadros: l.total, efeitos: l.efeitos.length };
};

export type { Documento };
