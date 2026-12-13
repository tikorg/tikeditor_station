import { KIT, type SfxEvent } from "../../sfx/kit";
import { JEITOS, usarJeito, type JeitoId } from "./jeito";
import { LETRA_MIN } from "./medida";
import { semVidaDe, VIDA_AMP, type Base, type Tom } from "./peca";
import { defDe as def, type Peca } from "./pecas";

/* O que se sabe de uma cena SEM desenhá-la: a caixa de cada peça no palco, como duas cenas coladas
   passam de uma para a outra, que peças já estão na capa, os sons que as peças fazem e o que conferir
   (uma peça fora do palco, duas que se cobrem, um texto que não cabe…). O componente lê daqui para
   desenhar; `node src/telas/cena/cenas.mjs <projeto.json>` lê daqui para listar e conferir um projeto
   antes de um render. Todos os tempos aqui são segundos DO VÍDEO (os campos de um cartão já somados ao
   `em` dele). */

export type Ponto = { x: number; y: number };

/** Unidades do palco (o quadrado em que toda peça é posta). */
const PALCO = 1000;
/** O chão de uma cena que não diz onde ele fica. */
export const CHAO = 860;

/* ---- o jeito de desenhar: um por vídeo ---- */

export { usarJeito };
/** Os jeitos que existem ("estudio" = o desenho de sempre, o de um vídeo que não diz nenhum). */
export const JEITOS_QUE_HA = Object.keys(JEITOS) as JeitoId[];
type CartaoComJeito = { tela?: string; em?: number; off?: boolean; campos?: Record<string, unknown> | null };
const cenasDe = (cartoes: readonly CartaoComJeito[]) => cartoes.filter(c => c && c.tela === "cena" && c.off !== true).sort((a, b) => (a.em ?? 0) - (b.em ?? 0));
/** O jeito do vídeo: o que a primeira cena dele (no tempo) que diz um jeito diz. Vale para TODAS as cenas: é assim
    que a tela desenha, mesmo que um cartão diga outro (e `jeitosDiferentes` acusa esse cartão). */
export const jeitoDoVideo = (cartoes: readonly CartaoComJeito[]): JeitoId => {
  for (const c of cenasDe(cartoes)) {
    const j = c.campos?.jeito;
    if (typeof j === "string" && (JEITOS_QUE_HA as string[]).includes(j)) return j as JeitoId;
  }
  return "estudio";
};
/** Nenhuma cena do vídeo diz o jeito: o aviso (o vídeo sai no de sempre, que pode não ser o que o assunto pede). */
export const jeitoNaoDito = (cartoes: readonly CartaoComJeito[]): string | null => {
  const cenas = cenasDe(cartoes);
  if (!cenas.length || cenas.some(c => typeof c.campos?.jeito === "string" && c.campos.jeito !== "")) return null;
  return `nenhuma cena diz o \`jeito\` de desenhar: o vídeo sai no "estudio". Num vídeo novo, escolha o jeito pelo assunto e pela marca (${JEITOS_QUE_HA.join(", ")}) e escreva o mesmo em todas as cenas; num vídeo que já existia assim, escreva "jeito": "estudio" em todas para ele ficar como está`;
};
/** O que há de errado com o `jeito` das cenas de um vídeo: um nome que não existe, uma cena com outro, uma sem. */
export const jeitosErrados = (cartoes: readonly CartaoComJeito[]): string[] => {
  const cenas = cenasDe(cartoes);
  const do_video = jeitoDoVideo(cartoes);
  const erros: string[] = [];
  cenas.forEach((c, i) => {
    const j = c.campos?.jeito;
    if (j === undefined || j === null || j === "") {
      if (do_video !== "estudio") erros.push(`cena ${i + 1}: falta o \`jeito\`. O vídeo é desenhado no jeito "${do_video}" (o da primeira cena que diz um): escreva "jeito": "${do_video}" em toda cena`);
    } else if (typeof j !== "string" || !(JEITOS_QUE_HA as string[]).includes(j)) erros.push(`cena ${i + 1}: o jeito ${JSON.stringify(j)} não existe. Os que há: ${JEITOS_QUE_HA.join(", ")}`);
    else if (j !== do_video) erros.push(`cena ${i + 1}: jeito "${j}", mas o vídeo é desenhado no jeito "${do_video}" (o da primeira cena). Um vídeo tem um jeito só: use "${do_video}" em todas, ou troque em todas`);
  });
  return erros;
};
/** Quanto uma peça pode passar do alto e do pé do palco (a câmera que aproxima, a flutuação) antes do sumiço da faixa: todo formato tem pelo menos isso. */
export const MARGEM = 22;

/* ---- a câmera ---- */

/** Quadros da fusão entre duas cenas do mesmo tom. */
export const FUNDE = 6;
/** Quadros do mergulho num ponto (a câmera voa para dentro dele antes de a cena seguinte abrir dali). */
export const MERGULHO = 14;
/** A aproximação lenta da câmera: tanto por segundo (velocidade constante)… */
export const EMPURRA_POR_S = 0.011;
/** …e nunca mais que isto numa cena (uma cena longa vai mais devagar). */
export const EMPURRA_MAX = 0.055;
/** A deriva de lado da câmera, unidades por segundo, no máximo DERIVA_MAX numa cena. */
export const DERIVA_POR_S = 3.2;
export const DERIVA_MAX = 16;

/** Quanto uma cena de `len` segundos aproxima, e deriva, até o fim. A câmera só anda quando a cena PEDE
    (`pede`: ela tem `foco`, ou acaba num `mergulho`): movimento tem que querer dizer alguma coisa; uma
    cena sem foco fica parada. */
export const camera = (len: number, pede: boolean) => {
  if (!pede) return { push: 0, drift: 0 };
  const k = Math.max(len, 0.1);
  return { push: Math.min(EMPURRA_POR_S * k, EMPURRA_MAX), drift: Math.min(DERIVA_POR_S * k, DERIVA_MAX) };
};

/* ---- as passagens ---- */

export type Passagem = "corte" | "funde" | "mergulho";
export type CenaNaFila = { em: number; ate: number; tom: Tom; mergulho: boolean };

/** Duas cenas estão coladas quando uma acaba a menos disto (s) de onde a outra começa. */
export const COLADA = 0.1;

/**
 * Como a cena `k` entra e sai, pelas cenas coladas a ela (em ordem de tempo): o mesmo tom funde; escuro ↔
 * claro corta; depois de um mergulho, abre do mergulho. null = não há cena colada desse lado (vale a
 * passagem do próprio cartão).
 */
export const passagens = (cenas: CenaNaFila[], k: number): { entra: Passagem | null; sai: Passagem | null } => {
  const c = cenas[k]!;
  const antes = cenas[k - 1] && Math.abs(cenas[k - 1]!.ate - c.em) <= COLADA ? cenas[k - 1]! : null;
  const depois = cenas[k + 1] && Math.abs(cenas[k + 1]!.em - c.ate) <= COLADA ? cenas[k + 1]! : null;
  return {
    entra: !antes ? null : antes.mergulho ? "mergulho" : antes.tom === c.tom ? "funde" : "corte",
    sai: !depois ? null : c.mergulho ? "mergulho" : depois.tom === c.tom ? "funde" : "corte",
  };
};

/* ---- as caixas ---- */

export type Caixa = { x0: number; y0: number; x1: number; y1: number };

/** A caixa de uma peça no palco, parada, em unidades. */
export const caixa = (p: Peca): Caixa => {
  const d = def(p);
  const { w, h } = d.tamanho(p);
  const c = d.centro?.(p) ?? p;
  const s = (p as Base).escala ?? 1;
  return { x0: c.x - (w * s) / 2, y0: c.y - (h * s) / 2, x1: c.x + (w * s) / 2, y1: c.y + (h * s) / 2 };
};

export type Movido = { de: number; para: number; sobre: string };

/**
 * Um carimbo nunca cobre um título: um carimbo sobre a parte protegida de outra peça da cena (o título de
 * um cartão, o cabeçalho de uma folha, a barra de um painel) desce até a tinta dele sair de cima.
 * `movidos` diz quais desceram, para quem confere avisar com o y a escrever.
 */
export const semCobrirTitulo = (pecas: Peca[]): { pecas: Peca[]; movidos: Map<Peca, Movido> } => {
  const movidos = new Map<Peca, Movido>();
  const postas = pecas.map(p => {
    if (p.tipo !== "carimbo" || !def(p)) return p;
    const s = p.escala ?? 1;
    const w = def(p).tamanho(p).w;
    const tilt = Math.abs(Math.sin(((p.angulo ?? -8) * Math.PI) / 180));
    // a meia altura da tinta: a moldura de 120 unidades, mais o que a inclinação levanta nas pontas
    const meia = (60 + (w / 2) * tilt) * s;
    const halfW = (w / 2) * s;
    let y = p.y;
    let sobre = "";
    pecas.forEach((q, k) => {
      const dq = def(q);
      if (q === p || !dq?.protege || (q.saiEm !== undefined && q.saiEm <= p.em)) return;
      const b = caixa(q);
      const sq = (q as Base).escala ?? 1;
      for (const r of dq.protege(q)) {
        const x0 = b.x0 + r.x0 * sq;
        const x1 = b.x0 + r.x1 * sq;
        const y0 = b.y0 + r.y0 * sq;
        const y1 = b.y0 + r.y1 * sq;
        if (p.x + halfW <= x0 || p.x - halfW >= x1 || y + meia <= y0 || y - meia >= y1) continue;
        y = y1 + meia + 8;
        sobre = `${q.tipo} ${k + 1}`;
      }
    });
    if (y === p.y) return p;
    const moved = { ...p, y: Math.round(y) };
    movidos.set(moved, { de: p.y, para: moved.y, sobre });
    return moved;
  });
  return { pecas: postas, movidos };
};

/** As peças da capa: a primeira da cena e as que entram junto (até 0,05 s depois). Com `capa`, são desenhadas já pousadas no primeiro quadro. */
export const daCapa = (pecas: Peca[]): Set<Peca> => {
  const todas = pecas.filter(p => def(p) && !def(p).inteira && Number.isFinite(p.em));
  const first = Math.min(...todas.map(p => p.em));
  return new Set(todas.filter(p => p.em <= first + 0.05));
};

/** Todo momento em que uma peça reage: a entrada e os outros (cada um, uma palavra dita). */
export const temposDe = (p: Peca) => [p.em, ...(def(p).tempos?.(p) ?? [])];

/** Uma cena mostra um número que não é do cliente: pede o aviso de "valores ilustrativos" (a tela `perfil`, campo `nota`). */
export const ilustrativa = (pecas: Peca[]) => pecas.some(p => def(p) && !p.doCliente && !!def(p).numero?.(p));

/* ---- os sons ---- */

export type CenaInteira = { em: number; ate: number; tom: Tom; mergulho?: Ponto; foco?: Ponto; chao?: number; capa?: boolean; pecas: Peca[] };

/** Um som e a cena (1, 2, …) que o faz. */
export type SomDaCena = SfxEvent & { cena: number };

/**
 * Os sons de uma cena: o ar da entrada, o do mergulho (o kit do tutorial da agenda, 2026-12-11), e os de cada peça (cada tipo traz os seus:
 * pecas/<tipo>.tsx `sons`), menos os das peças com `mudo`. Dois sons que começariam a menos de 60 ms um do
 * outro ficam só o primeiro (`partitura` junta as cenas de um vídeo).
 */
export const sonsDaCena = (c: CenaInteira, n = 1): SomDaCena[] => [
  { t: Math.max(0.08, c.em + 0.06), kind: "air", on: `cena ${n}`, cena: n },
  ...(c.mergulho ? [{ t: c.ate - 0.15, kind: "air" as const, on: `mergulho da cena ${n}`, cena: n }] : []),
  ...c.pecas.flatMap(p => (p.mudo || !def(p) ? [] : (def(p).sons?.(p) ?? []).map(e => ({ ...e, on: `${p.tipo}${e.on ? `: ${e.on}` : ""}`, cena: n })))),
];

/** A partitura de um vídeo: os sons de todas as cenas em ordem, até `fim`, sem dois a menos de 60 ms. */
export const partitura = (cenas: CenaInteira[], fim: number): SomDaCena[] => {
  const sorted = cenas
    .flatMap((c, i) => sonsDaCena(c, i + 1))
    .filter(e => e.t >= 0 && e.t < fim - 0.1)
    .sort((a, b) => a.t - b.t);
  return sorted.filter((e, i) => {
    const prev = sorted.slice(0, i).reverse()[0];
    return !prev || e.t - KIT[e.kind].lead - (prev.t - KIT[prev.kind].lead) >= 0.06;
  });
};

/* ---- a conferência: um erro não deixa a cena sair certa; um aviso é para olhar ---- */

/** Tipos sem texto próprio: podem ser desenhados pequenos. */
const SEM_TEXTO = new Set(["moedas", "seta", "lanterna", "medalha"]);

/** Peças vermelhas dizem "alerta": uma etiqueta, um carimbo ou um chip vermelho. */
const vermelha = (p: Peca) => (p as { cor?: string }).cor === "vermelho" || ((p.tipo === "etiqueta" || p.tipo === "carimbo") && (p as { cor?: string }).cor === undefined);

/** Duas cenas montadas igual: os mesmos tipos, cada um a menos de 100 unidades de onde a outra o tinha. */
const mesmaMontagem = (A: CenaInteira, B: CenaInteira) => {
  const a = A.pecas.filter(p => def(p) && !def(p).inteira);
  const free = B.pecas.filter(p => def(p) && !def(p).inteira);
  if (a.length < 2 || a.length !== free.length) return false;
  const centre = (p: Peca) => def(p).centro?.(p) ?? p;
  return a.every(p => {
    const k = free.findIndex(q => q.tipo === p.tipo && Math.hypot(centre(q).x - centre(p).x, centre(q).y - centre(p).y) < 100);
    if (k < 0) return false;
    free.splice(k, 1);
    return true;
  });
};

/* O que cada tipo de peça PRECISA ter para ser desenhado (K3, 2026-11-12; rodada E2, b2: uma `pessoa` sem `nome` passou pela
   ferramenta e o quadro quebrou com "Cannot read properties of undefined (reading 'trim')"). Sem o campo, o resto da conferência
   (a caixa, os sons, os tempos) nem roda: a falta é dita primeiro, sozinha, com o que escrever. */
const PRECISA: Record<string, { campo: string; forma: "texto" | "lista" | "ponto" | "valor"; oQue: string }[]> = {
  pessoa: [{ campo: "nome", forma: "texto", oQue: "o nome escrito embaixo dela: \"Cliente\", \"Você\"" }],
  celular: [
    { campo: "contato", forma: "texto", oQue: "o nome no alto da conversa: \"Paciente\"" },
    { campo: "mensagens", forma: "lista", oQue: "[{ de: \"outro\" | \"eu\", texto, em }]" },
  ],
  carimbo: [{ campo: "texto", forma: "texto", oQue: "\"PAGO\"" }],
  etiqueta: [{ campo: "texto", forma: "texto", oQue: "\"01\"" }],
  medalha: [{ campo: "texto", forma: "texto", oQue: "\"1º\"" }],
  fachada: [{ campo: "placa", forma: "texto", oQue: "o letreiro: \"CLÍNICA\"" }],
  chip: [{ campo: "texto", forma: "texto", oQue: "o texto da pílula" }],
  texto: [{ campo: "texto", forma: "texto", oQue: "a palavra" }],
  mensagem: [{ campo: "texto", forma: "texto", oQue: "a mensagem" }],
  funil: [{ campo: "niveis", forma: "lista", oQue: "o rótulo de cada nível: [\"Visitas\", \"Pedidos\"]" }],
  painel: [{ campo: "linhas", forma: "lista", oQue: "[{ rotulo, valor, em }]" }],
  contadores: [{ campo: "itens", forma: "lista", oQue: "[{ rotulo, valor }]" }],
  receita: [{ campo: "linhas", forma: "lista", oQue: "[{ texto, em }]" }],
  barras: [{ campo: "barras", forma: "lista", oQue: "[{ rotulo, valor, em }]" }],
  calendario: [{ campo: "paginas", forma: "lista", oQue: "[{ texto: \"SEG\" }, { texto: \"TER\", em }]" }],
  chamado: [{ campo: "linhas", forma: "lista", oQue: "[{ texto, em }]" }],
  seta: [{ campo: "para", forma: "ponto", oQue: "onde ela acaba: { x, y }" }],
  lanterna: [{ campo: "para", forma: "ponto", oQue: "onde a varredura acaba: { x, y }" }],
  numero: [{ campo: "valor", forma: "valor", oQue: "83 ou \"01\"" }],
};

/** Os campos que faltam às peças (ou vieram de outra forma): com um deles nada mais é conferido nem desenhado. */
export const faltas = (cenas: { em: number; pecas: unknown[] }[]): string[] => faltasPorCena(cenas).flat();

/** As mesmas faltas, cena por cena (na ordem das cenas): a ferramenta recusa só a cena que está sendo escrita. */
export const faltasPorCena = (cenas: { em: number; pecas: unknown[] }[]): string[][] =>
  cenas.map((c, i) =>
    c.pecas.flatMap((p, k) => {
      const peca = (p ?? {}) as Record<string, unknown>;
      return (PRECISA[String(peca.tipo)] ?? []).flatMap(({ campo, forma, oQue }) => {
        const v = peca[campo];
        const ok =
          forma === "texto" ? typeof v === "string"
          : forma === "lista" ? Array.isArray(v)
          : forma === "ponto" ? !!v && typeof v === "object" && Number.isFinite((v as Ponto).x) && Number.isFinite((v as Ponto).y)
          : typeof v === "string" || (typeof v === "number" && Number.isFinite(v));
        return ok ? [] : [`cena ${i + 1} (${c.em.toFixed(2)} s), peça ${k + 1} (${String(peca.tipo)}): falta "${campo}" (${oQue})${v === undefined ? "" : `; veio ${JSON.stringify(v).slice(0, 40)}`}`];
      });
    }),
  );

/**
 * As peças como o DESENHO as recebe (K4, 2026-11-12): um projeto antigo pode ter uma peça sem um campo de que
 * o desenho precisa (`funil` sem `niveis`, `painel` sem `linhas`, `seta` sem `para`). A ferramenta recusa escrever
 * uma assim e a conferência a mostra como ERRO (`faltas`); aqui ela ganha o campo vazio (texto "", lista [], o
 * ponto dela mesma, valor ""), para o quadro sair com o que há em vez de quebrar o vídeo inteiro. Um item de
 * lista que não é objeto sai da lista; o que não é peça (ou é de um tipo que a biblioteca não tem) não é desenhado.
 */
export const completas = (pecas: unknown, desde = 0): Peca[] =>
  (Array.isArray(pecas) ? pecas : []).flatMap(p => {
    if (!p || typeof p !== "object" || !def(p as Peca)) return [];
    const peca = p as Record<string, unknown>;
    const mais: Record<string, unknown> = {};
    for (const { campo, forma } of PRECISA[String(peca.tipo)] ?? []) {
      const v = peca[campo];
      if (forma === "texto") {
        if (typeof v !== "string") mais[campo] = v === undefined || v === null ? "" : String(v);
      } else if (forma === "lista") {
        // (os itens de quase toda lista são objetos; os do funil e os de um texto, palavras)
        const itens = Array.isArray(v) ? v.filter(item => item !== null && item !== undefined) : [];
        if (!Array.isArray(v) || itens.length !== v.length) mais[campo] = itens;
      } else if (forma === "ponto") {
        const ponto = v as Ponto | undefined;
        if (!ponto || typeof ponto !== "object" || !Number.isFinite(ponto.x) || !Number.isFinite(ponto.y)) mais[campo] = { x: Number(peca.x) || 0, y: Number(peca.y) || 0 };
      } else if (!(typeof v === "string" || (typeof v === "number" && Number.isFinite(v)))) mais[campo] = "";
    }
    // (onde e quando: sem eles a peça fica no meio do palco, na abertura da cena)
    for (const eixo of ["x", "y"]) if (!Number.isFinite(peca[eixo])) mais[eixo] = PALCO / 2;
    if (!Number.isFinite(peca.em)) mais.em = desde;
    return [(Object.keys(mais).length ? { ...peca, ...mais } : peca) as unknown as Peca];
  });

/** Confere as cenas de um vídeo, em ordem de tempo. */
export const conferir = (cenas: CenaInteira[]) => {
  const erros: string[] = [];
  const avisos: string[] = [];
  const faltam = faltas(cenas);
  if (faltam.length) return { erros: faltam, avisos };
  const fila = cenas.map(c => ({ em: c.em, ate: c.ate, tom: c.tom, mergulho: !!c.mergulho }));
  cenas.forEach((c, i) => {
    const nome = (k: number, p: Peca) => `cena ${i + 1} (${c.em.toFixed(2)} s), peça ${k + 1} (${p.tipo})`;
    const { sai } = passagens(fila, i);
    if (c.ate - c.em < 0.6) erros.push(`cena ${i + 1} dura ${(c.ate - c.em).toFixed(2)} s: menos de 0,6 s`);
    if (c.ate - c.em > 7) avisos.push(`cena ${i + 1} dura ${(c.ate - c.em).toFixed(1)} s: divida em duas (uma ideia por cena)`);
    if (c.mergulho && sai !== "mergulho") avisos.push(`cena ${i + 1}: o mergulho não tem uma cena colada depois dela para abrir dele`);
    if (c.mergulho && cenas[i + 1] && sai === "mergulho" && cenas[i + 1]!.tom !== c.tom) avisos.push(`cena ${i + 1}: o mergulho vai para uma cena de outro tom (escuro ↔ claro); o mergulho pede o mesmo tom`);
    const moments: number[] = [c.em];
    const bases: { k: number; p: Peca; b: Caixa }[] = [];
    const { pecas, movidos } = semCobrirTitulo(c.pecas);
    pecas.forEach((p, k) => {
      const d = def(p);
      if (!d) {
        erros.push(`cena ${i + 1}: peça ${k + 1} de tipo desconhecido "${(p as { tipo: string }).tipo}"`);
        return;
      }
      if (!Number.isFinite(p.em)) erros.push(`${nome(k, p)} não tem tempo (em)`);
      if (p.em < c.em - 0.05 || p.em > c.ate - 0.25) erros.push(`${nome(k, p)} entra em ${p.em.toFixed(2)} s, fora da cena (${c.em.toFixed(2)} → ${c.ate.toFixed(2)} s)`);
      for (const t of temposDe(p)) {
        if (!Number.isFinite(t)) erros.push(`${nome(k, p)}: um tempo não é número`);
        else if (t > c.ate) erros.push(`${nome(k, p)}: o tempo ${t.toFixed(2)} s é depois do fim da cena (${c.ate.toFixed(2)} s)`);
        moments.push(t);
      }
      for (const a of d.avisos?.(p) ?? []) avisos.push(`${nome(k, p)}: ${a}`);
      const moved = movidos.get(p);
      if (moved) avisos.push(`${nome(k, p)} cobria o título de ${moved.sobre}: a cena desce o carimbo para y ${moved.para} (escreva y: ${moved.para}, ou ponha o carimbo na metade de baixo da peça)`);
      if (d.inteira) return;
      const b = caixa(p);
      if (b.x0 < -2 || b.y0 < -2 || b.x1 > PALCO + 2 || b.y1 > PALCO + 2) {
        erros.push(`${nome(k, p)} sai do palco: caixa x ${b.x0.toFixed(0)}…${b.x1.toFixed(0)}, y ${b.y0.toFixed(0)}…${b.y1.toFixed(0)} (o palco vai de 0 a ${PALCO}; diminua a escala ou mude x/y)`);
      }
      // com a aproximação e a flutuação, a caixa cresce para o alto e para o pé até o fim da cena
      const cam = camera(c.ate - c.em, !!c.foco || !!c.mergulho);
      const oy = c.foco?.y ?? PALCO / 2;
      const float = p.parado || semVidaDe(d, p) ? 0 : VIDA_AMP;
      const top = oy + (b.y0 - oy) * (1 + cam.push) - float;
      const bottom = oy + (b.y1 - oy) * (1 + cam.push) + float;
      if (top < -MARGEM || bottom > PALCO + MARGEM) {
        erros.push(`${nome(k, p)} chega a y ${top.toFixed(0)}…${bottom.toFixed(0)} com a câmera que aproxima e a flutuação: encosta no alto ou no pé do quadro. Deixe a caixa entre y ~40 e ~960 (agora ${b.y0.toFixed(0)}…${b.y1.toFixed(0)})`);
      }
      const letra = d.letra?.(p);
      const s = p.escala ?? 1;
      if (letra !== undefined) {
        if (letra * s < LETRA_MIN - 0.01) avisos.push(`${nome(k, p)}: o menor texto dela fica com ${(letra * s).toFixed(0)} (mínimo ${LETRA_MIN}, ilegível no celular): use escala ${(Math.ceil((LETRA_MIN / letra) * 100) / 100).toFixed(2)} ou mais, ou tire peças da cena`);
      } else if (s < 0.75 && !SEM_TEXTO.has(p.tipo)) avisos.push(`${nome(k, p)} com escala ${p.escala}: o texto dela fica pequeno demais no celular (use 0,75 ou mais, ou tire peças da cena)`);
      if (d.camada === "base") {
        if (b.x1 > 925 && b.y1 > 560) avisos.push(`${nome(k, p)} chega a x ${b.x1.toFixed(0)} na metade de baixo: no Reels os botões da plataforma ficam ali (deixe texto até x 925)`);
        bases.push({ k, p, b });
      }
    });
    // duas coisas da cena uma em cima da outra (um carimbo, moedas, uma seta são "cima": podem)
    for (let m = 0; m < bases.length; m++) {
      for (let n = m + 1; n < bases.length; n++) {
        const A = bases[m]!;
        const B = bases[n]!;
        const w = Math.min(A.b.x1, B.b.x1) - Math.max(A.b.x0, B.b.x0);
        const h = Math.min(A.b.y1, B.b.y1) - Math.max(A.b.y0, B.b.y0);
        if (w <= 0 || h <= 0) continue;
        const area = (b: Caixa) => (b.x1 - b.x0) * (b.y1 - b.y0);
        const share = (w * h) / Math.min(area(A.b), area(B.b));
        const together = A.p.saiEm === undefined || B.p.em < A.p.saiEm;
        if (share > 0.05 && together) avisos.push(`cena ${i + 1}: as peças ${A.k + 1} (${A.p.tipo}) e ${B.k + 1} (${B.p.tipo}) se cobrem (${Math.round(share * 100)}% da menor)`);
      }
    }
    // vermelho é alerta: uma cena clara cheia de vermelho grita no papel; o tom segue a fala
    if (c.tom === "claro" && c.pecas.filter(vermelha).length >= 2) avisos.push(`cena ${i + 1} é clara e tem ${c.pecas.filter(vermelha).length} peças vermelhas (vermelho é alerta): no papel claro elas gritam; se a fala ali é um alerta, ponha a cena no escuro; se não é, dê outra cor a elas ("marca" ou "verde")`);
    // duas cenas montadas igual leem como a mesma cena duas vezes
    const same = cenas.slice(0, i).findIndex(b => mesmaMontagem(b, c));
    if (same >= 0) avisos.push(`cena ${i + 1} repete a montagem da cena ${same + 1} (as mesmas peças nos mesmos lugares): mude o objeto principal ou onde as peças ficam`);
    // a cena abre num palco vazio até a primeira peça (a cena com `capa` nunca: a primeira peça já está no quadro)
    const firstIn = Math.min(...c.pecas.map(p => p.em));
    if (!c.capa && c.pecas.length && firstIn - c.em > 0.35) avisos.push(`cena ${i + 1}: a primeira peça entra ${(firstIn - c.em).toFixed(2)} s depois do começo da cena (palco vazio): comece a cena perto da palavra da primeira peça`);
    // um trecho longo sem nada novo lê como um palco parado
    moments.push(c.ate);
    const sorted = moments.filter(Number.isFinite).sort((a, b) => a - b);
    for (let k = 1; k < sorted.length; k++) {
      const gap = sorted[k]! - sorted[k - 1]!;
      if (gap > 3.2) avisos.push(`cena ${i + 1}: ${gap.toFixed(1)} s sem nada novo (${sorted[k - 1]!.toFixed(2)} → ${sorted[k]!.toFixed(2)} s): ponha uma peça ou um tempo numa palavra desse trecho`);
    }
  });
  return { erros, avisos };
};
