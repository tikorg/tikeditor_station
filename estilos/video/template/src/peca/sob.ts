import { FPS } from "../theme";
import { noLadoEm, trocasDe } from "./ao_lado";
import type { AoLado, Passagem, Sob } from "./tipos";

/* (CONTRATO_PEDIDOS 153) O vídeo por baixo de um bloco que `escurece` (B2 e D12 do estudo de referência,
   medido a 1080p no vídeo de referência).

   O de sempre (`SOB`, linha.ts) segue igual, quadro a quadro: um cartão com `escurece` e sem `sob` nem `aoLado` é
   lido por `linha.sobEm` como antes (8 quadros, 14 px, brilho ×0,5). Este arquivo cuida do resto: um bloco com
   `sob` ou `aoLado`, e o Por cima que escurece. No estudo a força e a luz são as de sempre; o que muda é o tempo: o
   desfoque anda com a passagem do bloco (assentado em ~0,33 s na entrada, ~0,4 s na saída) e a luz leva o dobro,
   nas duas pontas. O tom "claro" é o vidro fosco do D12: desfoca, clareia até um cinza claro (53 → 172 de 255 no
   fundo medido) e tira a cor. */

/** O menor tempo do desfoque de um bloco novo (s): um bloco que entra no corte não desfoca seco. */
export const SOB_MINIMO = 4 / FPS;
/** Quanto a mola de um cartão que desliza leva para assentar, quando ele não diz `entraDur` (medido: ~10 quadros). */
export const MOLA_DO_CARTAO = 10 / FPS;
/** Quantas vezes o tempo do desfoque a luz leva (medido: ~0,33 → ~0,7 s na entrada, 0,4 → 0,8 s na saída). */
export const LUZ_DEVAGAR = 2;
/** O vidro fosco no `luz` 50 (k = 1): o contraste, o brilho e a cor que levam um fundo escuro ao cinza claro. */
export const FOSCO = { contraste: 0.75, brilho: 0.58, cor: 0.7, kMax: 1.3 };

type Sempre = { tempo: number; brilho: number; desfoque: number };

/** Um bloco que escurece, como a linha o lê (cartão ou Por cima). */
export type BlocoQueEscurece = {
  id: string;
  em: number;
  ate: number;
  entra?: Passagem;
  sai?: Passagem;
  entraDur?: number;
  saiDur?: number;
  sob?: Sob;
  aoLado?: AoLado;
  /** um cartão (sai DEPOIS do `ate`, `telas/base.tsx`) ou um Por cima (sai ANTES do `ate`, `sobreNoQuadro`) */
  cartao: boolean;
};

/** O vídeo por baixo em `t`: o raio do desfoque (px do formato), quanto escurece (o brilho cai isso) ou clareia
    (`claro`: o k do vidro fosco), e o peso (o maior dos dois, para escolher entre blocos abertos juntos). */
export type EstadoDoSob = { tom: "escuro" | "claro"; desfoque: number; luz: number; peso: number };

/** Um bloco lido do jeito novo: tem `sob` ou `aoLado`. Os outros cartões que escurecem são os de sempre (`sobEm`). */
export const sobNovo = (b: { sob?: unknown; aoLado?: unknown }) => b.sob !== undefined || b.aoLado !== undefined;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const objeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const prende = (v: number) => Math.min(1, Math.max(0, v));

/** O `escurece`, o `sob` e o `aoLado` de um bloco conferidos: o que está torto vai para `erros` e sai do bloco (o
    resto fica); um bloco sem nenhum dos três volta o mesmo objeto. `movimento` (Por cima): o `aoLado` sai. */
export const lerSob = <B extends { id: string; escurece?: unknown; sob?: unknown; aoLado?: unknown; movimento?: unknown }>(nome: string, b: B, erros: string[], avisos: string[]): B => {
  if (b.escurece === undefined && b.sob === undefined && b.aoLado === undefined) return b;
  const quem = `${nome} ${b.id}`;
  const lido: Record<string, unknown> = { ...b };
  if (b.escurece !== undefined && typeof b.escurece !== "boolean") {
    erros.push(`${quem}: escurece ${String(b.escurece)}; true ou false`);
    delete lido.escurece;
  }
  if (b.sob !== undefined) {
    const s = b.sob;
    if (!objeto(s)) {
      erros.push(`${quem}: sob tem que ser um objeto { tom?, desfoque?, luz? }`);
      delete lido.sob;
    } else {
      const sob: Sob = {};
      const tom = s.tom;
      if (tom === "escuro" || tom === "claro") sob.tom = tom;
      else if (tom !== undefined) erros.push(`${quem}: sob.tom "${String(tom)}"; "escuro" ou "claro" (fica o escuro)`);
      for (const k of ["desfoque", "luz"] as const) {
        const v = s[k];
        if (v === undefined) continue;
        if (!num(v) || v < 0 || v > 100) erros.push(`${quem}: sob.${k} ${String(v)}; de 0 a 100 (50 = o de sempre)`);
        else sob[k] = v;
      }
      lido.sob = sob;
      if (lido.escurece !== true) avisos.push(`${quem}: sob sem escurece não muda nada (o vídeo por baixo só desfoca com escurece: true)`);
    }
  }
  if (b.aoLado !== undefined) {
    const a = b.aoLado;
    if (!objeto(a) || !Array.isArray(a.trocas)) {
      erros.push(`${quem}: aoLado tem que ser { trocas: [{ em }], x?, y?, tamanho?, inclina? }`);
      delete lido.aoLado;
    } else if (b.movimento !== undefined) {
      erros.push(`${quem}: aoLado e movimento juntos; um ou outro (fica o movimento)`);
      delete lido.aoLado;
    } else {
      const trocas = a.trocas.filter(x => objeto(x) && num(x.em) && x.em >= 0) as { em: number }[];
      if (trocas.length !== a.trocas.length) erros.push(`${quem}: aoLado.trocas: cada troca é { em }, os segundos desde o começo do bloco (0 ou mais)`);
      const aoLado: AoLado = { trocas: trocas.map(x => ({ em: x.em })) };
      const faixa = (k: "x" | "y" | "tamanho" | "inclina", de: number, ate: number, diz: string) => {
        const v = a[k];
        if (v === undefined) return;
        if (!num(v) || v < de || v > ate) erros.push(`${quem}: aoLado.${k} ${String(v)}; ${diz}`);
        else aoLado[k] = v;
      };
      faixa("x", 0, 100, "de 0 a 100 (% do quadro)");
      faixa("y", 0, 100, "de 0 a 100 (% do quadro)");
      faixa("tamanho", 1, 200, "% do tamanho do bloco, de 1 a 200");
      faixa("inclina", -30, 30, "graus, de -30 a 30");
      lido.aoLado = aoLado;
    }
  }
  return lido as unknown as B;
};

/* As passagens como `telas/base.tsx` (`useEntrada`) e `sobreNoQuadro` (linha.ts) as desenham. */
const DESLIZA: readonly string[] = ["empurrar", "viagem", "descida"];
const SOME: readonly string[] = ["esmaecer", "dissolver"];
const SECA_NO_CARTAO: readonly string[] = ["corte", "soco", "clarao", "preto", "queimado", "luz", "forma"];

/** Quando o desfoque de um bloco novo começa a sair e quanto leva para chegar e para sair: o tempo em que o bloco
    aparece e some de verdade, no mínimo `SOB_MINIMO`. Um cartão sai depois do `ate`; um Por cima, antes. */
const temposDe = (b: BlocoQueEscurece, passagem: Record<Passagem, number>, saidaDoCartao: number) => {
  if (b.cartao) {
    const entra = b.entra ?? "empurrar";
    const sai = b.sai ?? "esmaecer";
    const chega = DESLIZA.includes(entra) ? (num(b.entraDur) ? b.entraDur : MOLA_DO_CARTAO) : SOME.includes(entra) ? (num(b.entraDur) ? b.entraDur : 0.4) : 0;
    const vai = SECA_NO_CARTAO.includes(sai) ? 0 : num(b.saiDur) ? b.saiDur : saidaDoCartao;
    return { chega: Math.max(SOB_MINIMO, chega), sai: b.ate, vai: Math.max(SOB_MINIMO, vai) };
  }
  const anda = (p: Passagem | undefined) => (p !== undefined && (DESLIZA.includes(p) || SOME.includes(p)) ? (passagem[p] ?? 0) : 0);
  const vai = anda(b.sai);
  return { chega: Math.max(SOB_MINIMO, anda(b.entra)), sai: b.ate - vai, vai: Math.max(SOB_MINIMO, vai) };
};

/** O vídeo por baixo em `t` pelos blocos novos e pelos Por cima que escurecem, ou null (nenhum deles conta em `t`:
    vale só o de sempre). Um Por cima sem `sob` nem `aoLado` escurece como um cartão de sempre. */
export const sobAgoraDe = (blocos: BlocoQueEscurece[], sempre: Sempre, passagem: Record<Passagem, number>, saidaDoCartao: number) => {
  const lidos = blocos.map(b => {
    const novo = sobNovo(b);
    const { chega, sai, vai } = novo ? temposDe(b, passagem, saidaDoCartao) : { chega: sempre.tempo, sai: b.ate, vai: sempre.tempo };
    const devagar = novo ? LUZ_DEVAGAR : 1;
    const s = b.sob ?? {};
    return {
      em: b.em,
      chega,
      sai,
      vai,
      devagar,
      fim: sai + vai * devagar,
      trocas: trocasDe(b.aoLado, b.em),
      tom: s.tom === "claro" ? ("claro" as const) : ("escuro" as const),
      raio: ((num(s.desfoque) ? s.desfoque : 50) / 50) * sempre.desfoque,
      // (o de sempre: o brilho cai `SOB.brilho`)
      luz: novo ? (num(s.luz) ? s.luz : 50) / 100 : sempre.brilho,
    };
  });
  if (!lidos.length) return () => null;
  return (t: number): EstadoDoSob | null => {
    let melhor: EstadoDoSob | null = null;
    for (const l of lidos) {
      if (t < l.em || t >= l.fim) continue;
      const lado = l.trocas.length ? noLadoEm(l.trocas, t) : null;
      const desfoque = prende((t - l.em) / l.chega) * (1 - prende((t - l.sai) / l.vai)) * (lado ? lado.desfoque : 1);
      const luz = prende((t - l.em) / (l.chega * l.devagar)) * (1 - prende((t - l.sai) / (l.vai * l.devagar))) * (lado ? lado.luz : 1);
      const peso = Math.max(desfoque, luz);
      if (peso <= 0 || (melhor && melhor.peso >= peso)) continue;
      melhor = {
        tom: l.tom,
        desfoque: l.raio * desfoque,
        // escuro: o brilho cai isso (×0,5 no `luz` 50); claro: o k do vidro fosco (1 no `luz` 50)
        luz: l.tom === "claro" ? Math.min(FOSCO.kMax, l.luz * 2) * luz : l.luz * luz,
        peso,
      };
    }
    return melhor;
  };
};

/** O `filter` do vídeo por baixo: o de sempre (`velho`, de `sobEm`) escrito como sempre foi, ou o do bloco novo
    que pesa mais. Nada aberto: sem filtro. */
export const filtroDoSob = (velho: number, novo: EstadoDoSob | null, sempre: Sempre): string | undefined => {
  if (!novo || novo.peso <= velho) return velho > 0 ? `blur(${(sempre.desfoque * velho).toFixed(2)}px) brightness(${(1 - sempre.brilho * velho).toFixed(3)})` : undefined;
  const raio = `blur(${novo.desfoque.toFixed(2)}px)`;
  if (novo.tom === "escuro") return `${raio} brightness(${(1 - Math.min(1, novo.luz)).toFixed(3)})`;
  const k = novo.luz;
  return `${raio} contrast(${(1 - FOSCO.contraste * k).toFixed(3)}) brightness(${(1 + FOSCO.brilho * k).toFixed(3)}) saturate(${(1 - FOSCO.cor * k).toFixed(3)})`;
};
