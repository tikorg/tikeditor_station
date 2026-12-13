// cortar <gravação> [<gravação 2> …]   lê e lista o que pode sair (1 a 3 min por minuto de gravação)
// cortar --aplicar [--so-cortes]       corta
// cortar --trechos                     só a lista do que fica (out/cortado/trechos.json), para o projeto do editor
//
// Tira de uma gravação o que o cliente faria à mão antes de subir: os recomeços (ele errou e refez a
// frase) e os silêncios longos. Vale para todo estilo: roda antes do `gravado.mjs`, no projeto do estilo,
// e a saída tem a forma da gravação e da transcrição, então o resto do estilo não muda.
//
// O que sai quem decide é o editor, lendo a fala: esta ferramenta só acha e propõe.
//   1. A leitura transcreve de novo, trecho por trecho (a transcrição do pedido junta as tentativas de uma
//      frase numa só e o recomeço nem aparece), grava cortes-gravacao.json (na pasta em que rodou) e imprime
//      a fala com o segundo de cada frase, os silêncios que vão encurtar e os recomeços (`cortar: true` =
//      proposta de tirar).
//   2. O editor confere: troca `cortar`, acrescenta em `remover` { "parte": 1, "de": 12.3, "ate": 13.1,
//      "motivo": "…" } um trecho que a busca não achou, ou em `manter` { "parte": 1, "de": 8, "ate": 12 }
//      um silêncio que precisa ficar (ele mostra algo calado).
//   3. `--aplicar` grava out/cortado/gravacao.mp4 e out/cortado/transcricao.json (as palavras no relógio novo).
//      `--so-cortes` arma o caminho de quem só pediu os cortes: so-cortes.json + o som limpo, e o `render`
//      entrega a gravação cortada, sem montar nada por cima.
//
// A garantia, conferida em código: nenhuma palavra some sem estar num trecho marcado para sair. O silêncio
// é o do som (o tempo das palavras da transcrição estica em cima da pausa); um trecho quieto que contém uma
// palavra inteira não sai.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FPS = 30;
const RATE = 48000;
const SPF = RATE / FPS;
const CONFIG = "cortes-gravacao.json";
const MARCA_SO_CORTES = "so-cortes.json";
const SAIDA = "out/cortado";
/** O lado maior da gravação cortada: nenhum estilo entrega mais que isso. */
const LADO_MAIOR = 1920;
/** Quantas palavras para trás um recomeço pode voltar. */
const JANELA = 40;

const die = msg => {
  console.error(`cortar: ${msg}`);
  process.exit(2);
};
const run = (cmd, a) => execFileSync(cmd, a, { stdio: ["ignore", "pipe", "inherit"], maxBuffer: 256 * 1024 * 1024 });
const r3 = n => Number(n.toFixed(3));
const relogio = n => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, "0")}`;
const plain = t =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}%]/gu, "");
const hms = s => (s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}` : `${s.toFixed(1)} s`);

/** HDR (o iPhone grava em HLG) → vídeo comum BT.709, ou "" (2026-11-08: juntar uma parte HDR com uma comum
    sem converter deixou a comum com a pele vermelha e a parede verde, as partes do Cliente A). */
const sdr = file => {
  const st = JSON.parse(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer,color_space", "-of", "json", file]).toString()).streams?.[0] ?? {};
  const tin = st.color_transfer === "arib-std-b67" ? "arib-std-b67" : st.color_transfer === "smpte2084" ? "smpte2084" : null;
  if (!tin) return "";
  return `zscale=tin=${tin}:min=${st.color_space === "bt2020c" ? "bt2020c" : "bt2020nc"}:pin=bt2020:rin=tv:t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,`;
};

const probe = file => {
  const j = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height:stream_side_data=rotation:format=duration", "-of", "json", file]).toString());
  const video = (j.streams ?? []).find(s => s.codec_type === "video");
  const audio = (j.streams ?? []).find(s => s.codec_type === "audio");
  const d = Number(j.format?.duration);
  if (!video) return { d, temVideo: false, audio: Boolean(audio) };
  const rot = Math.abs(Number(video.side_data_list?.find(x => x.rotation !== undefined)?.rotation ?? 0)) % 180 === 90;
  return { d, temVideo: true, audio: Boolean(audio), w: rot ? video.height : video.width, h: rot ? video.width : video.height };
};

// O som limpo do `som`, só para achar o silêncio (mesmo relógio): em gravação com ruído o fundo fica claro.
// A gravação cortada leva o som original; quem limpa o resultado é o `gravado.mjs`, uma vez só.
const cleanCopy = file => {
  const line = spawnSync("som", [file], { encoding: "utf8" }).stdout?.trim().split("\n").pop();
  try {
    const v = JSON.parse(line);
    return { usar: v.limpo && v.usar ? v.usar : null, mensagem: v.mensagem ?? null };
  } catch {
    return { usar: null, mensagem: null };
  }
};

/* ---------- o som: onde é silêncio de verdade ---------- */

const WIN = 0.02;
const envelope = file => {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], { maxBuffer: 4 * 1024 * 1024 * 1024 });
  const pcm = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
  const n = Math.floor(16000 * WIN);
  const db = [];
  for (let i = 0; i + n <= pcm.length; i += n) {
    let sum = 0;
    for (let k = i; k < i + n; k++) sum += pcm[k] * pcm[k];
    db.push(10 * Math.log10(sum / n / 32768 / 32768 + 1e-12));
  }
  const sorted = [...db].sort((a, b) => a - b);
  const speech = sorted[Math.floor(sorted.length * 0.9)] ?? -20;
  const floor = sorted[Math.floor(sorted.length * 0.1)] ?? -60;
  // silêncio = mais perto do fundo que da fala
  return { db, quiet: Math.max(floor + 6, speech - 28) };
};

/** Todos os trechos quietos de pelo menos `min` segundos, como [de, ate]. */
const quietRuns = (env, min) => {
  const runs = [];
  let start = null;
  for (let i = 0; i <= env.db.length; i++) {
    const q = i < env.db.length && env.db[i] < env.quiet;
    if (q && start === null) start = i;
    if (!q && start !== null) {
      if ((i - start) * WIN >= min) runs.push([start * WIN, i * WIN]);
      start = null;
    }
  }
  return runs;
};

const NUNCA_SOZINHA = new Set("a o e é as os um uma de da do das dos em no na nos nas que se por pra para com".split(" "));

/** Duas palavras "iguais" para a transcrição: a mesma, ou a mesma com uma letra trocada numa palavra longa. */
const near = (a, b) => {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
};

/**
 * Os recomeços de uma parte: a palavra `j` retoma o que começou na palavra `i` (as mesmas 2+ palavras de
 * abertura, ou a mesma frase repetida), e o que foi dito entre `i` e `j` reaparece logo depois de `j`.
 * Proposta de tirar (`cortar: true`) só quando as palavras da 1ª tentativa voltam na tentativa seguinte e
 * houve uma parada antes de recomeçar, ou a repetição é exata. Sem parada e sem voltar tudo é ênfase ou
 * uma enumeração ("você precisa dormir… você precisa comer"): fica listado para o editor ler, sem cortar.
 */
export const acharRecomecos = (palavras, parte = 1) => {
  const w = palavras.map(x => plain(x.w));
  const found = [];
  let cursor = 0; // palavra até onde já há recomeço marcado: recomeços em cadeia tiram cada tentativa
  for (let j = 1; j < w.length; j++) {
    let best = null;
    for (let i = j - 1; i >= Math.max(cursor, j - JANELA); i--) {
      let k = 0;
      while (j + k < w.length && i + k < j && near(w[i + k], w[j + k])) k++;
      if (!k) continue;
      const exata = k === j - i;
      const letras = w.slice(j, j + k).join("").length;
      // uma palavra só conta quando é a repetição exata de uma palavra que não é só ligação
      if (k === 1 && !(exata && w[j].length > 2 && !NUNCA_SOZINHA.has(w[j]))) continue;
      if (k >= 2 && letras < 6) continue;
      best = { i, k, exata };
      break;
    }
    if (!best) continue;
    const { i, k, exata } = best;
    const tentativa = w.slice(i, j).filter(x => x.length > 3);
    const seguinte = w.slice(j, j + (j - i) + 8);
    const voltam = tentativa.length ? tentativa.filter(x => seguinte.some(y => near(x, y))).length / tentativa.length : 1;
    const parada = palavras[j].s - palavras[j - 1].e;
    // quase nada do que foi dito volta depois: é a fala seguindo, com um termo que se repete
    if (!exata && voltam < 0.4) continue;
    found.push({
      id: found.length + 1,
      parte,
      de: r3(Math.max(0, palavras[i].s - 0.04)),
      ate: r3(Math.max(0, palavras[j].s - 0.04)),
      sai: palavras.slice(i, j).map(x => x.w).join(" "),
      fica: palavras.slice(j, j + Math.min(j - i + 6, 22)).map(x => x.w).join(" "),
      cortar: (exata && k >= 2) || (voltam >= 0.6 && parada >= 0.25),
    });
    cursor = j;
    j += k - 1;
  }
  return found;
};

/* ---------- os vícios de fala (2026-11-20) ---------- */

/* O reel do Cliente E (editor humano × tikeditor, `editor_build/referencias/cliente_e/ESTUDO.md`): o humano tirou
   todo "tá?" e "né?" do fim da frase, o "Então vamos lá" da abertura e os "Então assim" que emendam uma ideia na outra;
   sem a referência, o agente deixou os "então" nas 3 rodadas, e numa delas disse que tirou os "tá" e sobraram 6. Dono:
   "sim, isso faz muito sentido". Como os recomeços, a busca só PROPÕE (com a frase em volta) e quem decide é o editor:
   um "tá" que é verbo ("tá doendo") nunca termina em "?" e não é listado; uma pergunta de verdade ("né?" pedindo uma
   resposta) ele troca para `cortar: false`. Medido na transcrição por trechos do vídeo cru: os 13 que o humano tirou
   (8 "tá?", 2 "né?", 1 "Então vamos lá", 2 "Então assim"), nenhum a mais. Outras línguas: as listas abaixo. */

/** A palavra que vira pergunta no fim da frase só para pedir um "sim" de quem ouve. */
const VICIO_PERGUNTA = new Set(["ta", "ne", "ok", "okay", "certo", "entendeu", "sabe", "beleza", "viu", "vale", "verdad", "right", "yeah"]);
/** Aberturas que emendam uma ideia na outra sem dizer nada (só no começo de uma frase). */
const VICIO_ABERTURA = [
  ["entao", "vamos", "la"],
  ["entao", "assim"],
  ["bom", "entao"],
  ["bueno", "entonces"],
  ["pues", "nada"],
  ["so", "basically"],
];
/** Hesitações soltas entre pausas (a transcrição quase nunca escreve; quando escreve, saem). */
const VICIO_HESITACAO = new Set(["hum", "hm", "hmm", "ahn", "uh", "uhm", "erm"]);
/** Só o que foi medido sai sozinho (`cortar: true`): o "tá?" e o "né?" depois de uma vírgula, e as aberturas. O resto
    ("Você sabe?", "Tá certo?", "Is that right?", uma hesitação) vem listado com `cortar: false`, para ler. */
const VICIO_MEDIDO = new Set(["ta", "ne"]);

/** Palavras que podem sair num `remover` sem serem repetidas depois: o vício que a busca não pegou. */
const SO_VICIO = new Set([...VICIO_PERGUNTA, ...VICIO_HESITACAO, "entao", "assim", "tipo", "bom", "bem", "olha", "vamos", "la", "ai", "e", "eh", "enfim", "bueno", "pues", "so", "well", "like"]);

/**
 * (2026-11-21, o reel do Cliente E: o editor marcou "isso isso pode ser", "tá ali pedema" e "Como o Clou," como recomeço
 * e a fala ficou "as pernas com a parte superior isso pode ser lipedema não é uma simples gordura"; o dono: "os
 * cortes deixaram o vídeo sem sentido") Um `remover` que NÃO é repetição: as palavras de conteúdo dele (as que não
 * são ligação nem vício) não voltam logo depois do corte. O que sai ali é conteúdo: só com o pedido do cliente
 * (`"pedido": "<as palavras do pedido que mandam tirar>"`). Devolve null quando o corte é um vício ou uma repetição.
 */
export const removerSemRepetir = (palavras, t) => {
  const w = palavras.map(x => plain(x.w));
  const dentro = palavras.map((x, i) => i).filter(i => (palavras[i].s + palavras[i].e) / 2 >= t.de && (palavras[i].s + palavras[i].e) / 2 <= t.ate);
  if (!dentro.length) return null;
  const conteudo = dentro.map(i => w[i]).filter(x => x && !NUNCA_SOZINHA.has(x) && !SO_VICIO.has(x));
  if (!conteudo.length) return null;
  const fim = dentro.at(-1);
  const seguinte = w.slice(fim + 1, fim + 1 + dentro.length + 8);
  const voltam = conteudo.filter(x => seguinte.some(y => near(x, y))).length / conteudo.length;
  if (voltam >= 0.6) return null;
  const antes = palavras.slice(Math.max(0, dentro[0] - 6), dentro[0]).map(x => x.w).join(" ");
  const depois = palavras.slice(fim + 1, fim + 8).map(x => x.w).join(" ");
  return { sai: dentro.map(i => palavras[i].w).join(" "), fica: `${antes} ${depois}`.trim() };
};

export const acharVicios = (palavras, parte = 1) => {
  const w = palavras.map(x => plain(x.w));
  const cru = palavras.map(x => String(x.w).trim());
  const out = [];
  const frase = (i, n) => palavras.slice(Math.max(0, i - 6), i + n + 5).map(x => x.w).join(" ");
  const pausaAntes = i => (i === 0 ? 1 : palavras[i].s - palavras[i - 1].e);
  const pausaDepois = i => (i === palavras.length - 1 ? 1 : palavras[i + 1].s - palavras[i].e);
  const comecaFrase = i => i === 0 || /[.?!…]$/.test(cru[i - 1]) || pausaAntes(i) >= 0.35;
  const add = (i, n, tipo, cortar = true) => {
    const de = i === 0 ? Math.max(0, palavras[i].s - 0.04) : Math.max(palavras[i - 1].e, palavras[i].s - 0.06);
    const fim = palavras[i + n - 1].e;
    const ate = i + n < palavras.length ? Math.min(palavras[i + n].s - 0.02, fim + 0.12) : fim + 0.12;
    out.push({ id: out.length + 1, parte, de: r3(de), ate: r3(Math.max(ate, fim)), tipo, texto: cru.slice(i, i + n).join(" "), frase: frase(i, n), cortar });
  };
  for (let i = 0; i < w.length; i++) {
    const abre = VICIO_ABERTURA.find(m => m.every((p, k) => w[i + k] === p));
    // "Então assim que você chegar…": a frase, não um vício
    if (abre && comecaFrase(i) && w[i + abre.length] !== "que") {
      add(i, abre.length, "abertura");
      i += abre.length - 1;
      continue;
    }
    // "…lipedema, tá?": a palavra sozinha com "?" no fim, depois de outra palavra da mesma frase
    if (VICIO_PERGUNTA.has(w[i]) && /\?$/.test(cru[i]) && i > 0 && !/[.?!…]$/.test(cru[i - 1])) {
      add(i, 1, "pergunta", VICIO_MEDIDO.has(w[i]) && /,$/.test(cru[i - 1]));
      continue;
    }
    // sem o "?" (a transcrição por trechos às vezes põe vírgula ou ponto): listado para ler, sem cortar
    if (VICIO_PERGUNTA.has(w[i]) && /[,.]$/.test(cru[i]) && i > 0 && !/[.?!…]$/.test(cru[i - 1]) && pausaDepois(i) >= 0.2) {
      add(i, 1, "pergunta?", false);
      continue;
    }
    if (VICIO_HESITACAO.has(w[i]) && (pausaAntes(i) >= 0.15 || pausaDepois(i) >= 0.15)) add(i, 1, "hesitação", false);
  }
  return out;
};

/* ---------- a leitura ---------- */

const transcricaoDe = file => {
  const t = JSON.parse(fs.readFileSync(file, "utf8"));
  const palavras = (t.palavras ?? []).filter(x => typeof x.s === "number" && typeof x.e === "number" && x.e >= x.s);
  return { palavras, frases: t.frases ?? [] };
};

const ler = args => {
  if (!args.length || args.some(a => a.startsWith("--"))) die("uso: cortar <gravação> [<gravação 2> …]  ·  cortar --trechos  ·  cortar --aplicar [--so-cortes]");
  const partes = [];
  fs.mkdirSync(SAIDA, { recursive: true });
  args.forEach((gravacao, i) => {
    if (!fs.existsSync(gravacao)) die(`não achei a gravação ${gravacao}`);
    const transcricao = path.resolve(SAIDA, `fala-${i + 1}.json`);
    const feito = spawnSync("transcrever", [gravacao, transcricao, "--por-trechos"], { stdio: ["ignore", "inherit", "inherit"] });
    if (feito.status !== 0) die(`não consegui transcrever ${gravacao}`);
    partes.push({ video: path.resolve(gravacao), transcricao });
  });
  const config = { pausaMax: 0.7, pausaFica: 0.35, partes, recomecos: [], vicios: [], remover: [], manter: [] };
  console.log(`Trechos que podem sair (edite ${CONFIG} e depois: cortar --trechos)\n`);
  partes.forEach((p, pi) => {
    const { palavras, frases } = transcricaoDe(p.transcricao);
    if (!palavras.length) die(`${p.transcricao}: a transcrição não tem palavras`);
    const voz = cleanCopy(p.video);
    const env = envelope(voz.usar ?? p.video);
    const longos = silenciosDaParte(env, palavras, config);
    const recomecos = acharRecomecos(palavras, pi + 1);
    config.recomecos.push(...recomecos);
    const vicios = acharVicios(palavras, pi + 1);
    config.vicios.push(...vicios);
    if (partes.length > 1) console.log(`--- parte ${pi + 1}: ${p.video}`);
    console.log("A fala, frase por frase (segundo da gravação):");
    for (const f of frases) console.log(`[${f.s.toFixed(1).padStart(6)}] ${f.texto}`);
    console.log(`\nSilêncios acima de ${config.pausaMax} s: ${longos.length} (${longos.reduce((n, l) => n + (l[1] - l[0]), 0).toFixed(1)} s no total); cada um fica com ${config.pausaFica} s.`);
    for (const l of longos.slice(0, 30)) console.log(`  ${l[0].toFixed(1)}–${l[1].toFixed(1)} s`);
    if (!recomecos.length) console.log("\nRecomeços: a busca não achou nenhum. Leia a fala acima: repetição que ela não pega você marca em `remover`.");
    else {
      console.log(`\nRecomeços (leia cada um: "cortar": true sai, false fica):`);
      for (const r of recomecos) console.log(`  #${r.id} ${r.de}–${r.ate} s  cortar: ${r.cortar}\n     sai:  "${r.sai}"\n     fica: "${r.fica}"`);
    }
    if (vicios.length) {
      console.log(`\nVícios de fala (leia cada um na frase: "cortar": true sai; uma pergunta de verdade, troque para false):`);
      for (const v of vicios) console.log(`  #${v.id} ${v.de}–${v.ate} s  ${v.tipo}: "${v.texto}"  cortar: ${v.cortar}\n     na frase: "${v.frase}"`);
    } else console.log('\nVícios de fala ("tá?", "né?", "então assim"): a busca não achou nenhum. Um que ela não pega você marca em `remover`.');
    console.log("");
  });
  fs.writeFileSync(CONFIG, JSON.stringify(config, null, 1) + "\n");
  console.log(`Gravei ${CONFIG}. Se está certo: cortar --trechos (a lista do que fica, para o projeto; nenhum vídeo é gravado)`);
};

/** Os trechos quietos longos que saem, sem nenhum que tenha uma palavra inteira dentro. */
const silenciosDaParte = (env, palavras, config) => {
  // antes da 1ª palavra e depois da última não são silêncios da fala: o começo e o fim já têm a sua regra
  const primeira = palavras[0]?.s ?? 0;
  const ultima = palavras.at(-1)?.e ?? Infinity;
  return quietRuns(env, config.pausaMax).filter(([de, ate]) => ate > primeira && de < ultima && !palavras.some(w => w.s >= de && w.e <= ate));
};

/**
 * As pontas de um trecho marcado vão para o silêncio mais perto: o tempo da palavra erra alguns décimos, e
 * cortar na pausa nunca come uma sílaba. Fica um respiro antes (0,12 s) e o recomeço entra limpo (0,06 s).
 */
export const naPausa = (t, pausas) => {
  const perto = x => pausas.find(([q0, q1]) => x >= q0 - 0.25 && x <= q1 + 0.25);
  const a = perto(t.de);
  const b = perto(t.ate);
  const de = a ? Math.min(a[0] + 0.12, a[1]) : t.de;
  const ate = b ? Math.max(b[1] - 0.06, b[0]) : t.ate;
  return ate > de ? { ...t, de, ate } : t;
};

/** A menor pausa que o cortar tira, e o mínimo que fica de cada uma (s). */
export const PAUSA_MAX_MIN = 0.45;
export const PAUSA_FICA_MIN = 0.25;
/** Um pedaço que sobra entre dois cortes, mais curto que isto e sem nenhuma palavra inteira, sai junto (s). */
export const SOBRA_MIN = 0.3;

/**
 * (2026-11-21, o dono sobre o reel medido: "de 0:12 a 0:18 tiveram muitos cortes sem sentido") Entre dois trechos
 * marcados nunca sobra um pedaço de fala mais curto que isto (s). No reel do editor humano o menor pedaço entre dois
 * cortes tem 2,7 s, uma frase inteira; na bancada sobraram "E isso," (0,9 s) e "que pode ser" (0,6 s), quatro cortes em
 * 4,6 s.
 */
export const PEDACO_MIN = 1.5;
/** Um corte até este tamanho (um "né", um "tá?", uma palavra repetida) é desfeito para o pedaço não sobrar (s). */
export const CORTE_MIUDO = 0.6;
/** Um recomeço ligado mais longo que isto só sai se as palavras dele voltam logo depois (s). */
export const RECOMECO_LONGO = 3;

/**
 * Os trechos marcados (recomeços, vícios, remover) sem pedacinho de fala entre eles. Um pedaço com palavra, mais curto
 * que `PEDACO_MIN`, entre dois cortes: o MENOR dos dois cortes, se é miúdo (um vício, uma palavra), é desfeito e a
 * palavra dele fica (tirar todo vício ao pé da letra pica a frase); se os dois são grandes, o pedaço sai com eles.
 * Um pedaço sem palavra nenhuma sai com os dois. Um corte com `pedido` (o cliente pediu) nunca é desfeito.
 * Devolve os cortes que ficam e o que mudou, para dizer a quem edita.
 */
export const semMigalhas = (marcas, palavras) => {
  const ficam = marcas.map(m => ({ ...m })).sort((x, y) => x.de - y.de);
  const mudou = [];
  const dentro = (de, ate) => palavras.filter(w => (w.s + w.e) / 2 >= de && (w.s + w.e) / 2 <= ate);
  const dito = ws => ws.map(w => w.w).join(" ");
  for (let i = 1; i < ficam.length; ) {
    const a = ficam[i - 1], b = ficam[i];
    const vao = b.de - a.ate;
    if (vao <= 0) {
      a.ate = Math.max(a.ate, b.ate);
      ficam.splice(i, 1);
      continue;
    }
    if (vao >= PEDACO_MIN) {
      i++;
      continue;
    }
    const sobra = dentro(a.ate, b.de);
    if (!sobra.length) {
      // só uma pausa entre os dois: um corte só
      a.ate = b.ate;
      if (b.motivo !== "vício") a.motivo = b.motivo;
      a.pedido ||= b.pedido;
      ficam.splice(i, 1);
      continue;
    }
    const menor = b.ate - b.de < a.ate - a.de ? b : a;
    if (menor.ate - menor.de <= CORTE_MIUDO && !menor.pedido) {
      mudou.push({ tipo: "ficou", de: menor.de, ate: menor.ate, texto: dito(dentro(menor.de, menor.ate)), sobra: dito(sobra) });
      ficam.splice(menor === a ? i - 1 : i, 1);
      i = Math.max(1, i - 1);
      continue;
    }
    mudou.push({ tipo: "saiu", de: a.ate, ate: b.de, texto: dito(sobra) });
    a.ate = b.ate;
    if (b.motivo !== "vício") a.motivo = b.motivo;
    a.pedido ||= b.pedido;
    ficam.splice(i, 1);
  }
  return { ficam, mudou };
};

/** O respiro que fica antes da primeira palavra depois de um corte (s). */
export const RESPIRO = 0.08;

/**
 * Um corte nunca come o começo da palavra que vem depois dele. O fim de um silêncio é medido no SOM (onde
 * ele passa do limiar), e uma palavra que começa baixa ("Se", "para", "faça": um S, um P, um F) só passa
 * do limiar uns 0,1 s depois de começar: o corte terminava dentro dela. Rodada 1 (2026-11-10): 6 de 9
 * trechos começaram 13 a 27 ms depois do começo da palavra, 3 sem a primeira palavra para quem lê a fala.
 *
 * A palavra que conta é a que começa dentro do corte (ou até 0,15 s depois dele) e continua depois: o fim
 * do corte recua para `RESPIRO` antes dela. Uma palavra cujo tempo vem de ANTES do corte (a transcrição
 * estica a palavra em cima da pausa) não segura nada: ali vale o som.
 */
export const semComerPalavra = (o, palavras) => {
  const proxima = palavras.find(w => w.s >= o.de + 0.02 && w.s <= o.ate + 0.15 && w.e > o.ate);
  if (!proxima) return o;
  const ate = Math.min(o.ate, proxima.s - RESPIRO);
  return ate === o.ate ? o : { ...o, ate: Math.max(o.de, ate) };
};

/* ---------- aplicar ---------- */

const aplicar = async flags => {
  if (!fs.existsSync(CONFIG)) die(`não há ${CONFIG}: rode primeiro cortar <gravação>`);
  const config = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  // (2026-11-21) a pausa mais curta que sai e o que fica dela: abaixo disso a fala perde a respiração e o corte
  // cai em cima da sílaba (o editor humano medido deixa ~0,3 s entre as frases)
  if (!(config.pausaMax >= PAUSA_MAX_MIN)) {
    console.log(`pausaMax ${config.pausaMax} → ${PAUSA_MAX_MIN} s: uma pausa mais curta que isso é a respiração da fala e fica.`);
    config.pausaMax = PAUSA_MAX_MIN;
  }
  if (!(config.pausaFica >= PAUSA_FICA_MIN)) {
    console.log(`pausaFica ${config.pausaFica} → ${PAUSA_FICA_MIN} s: menos que isso emenda uma palavra na outra.`);
    config.pausaFica = PAUSA_FICA_MIN;
  }
  const partes = config.partes.map((p, pi) => {
    if (!fs.existsSync(p.video)) die(`não achei ${p.video} (numa edição, rode cortar de novo com o vídeo do projeto: public/gravado.mp4)`);
    if (!fs.existsSync(p.transcricao)) die(`não achei as palavras de ${p.video}: rode cortar <gravação> de novo`);
    const info = probe(p.video);
    if (!info.audio) die(`${p.video} não tem som`);
    const { palavras, frases } = transcricaoDe(p.transcricao);
    const voz = cleanCopy(p.video);
    return { ...p, ...info, pi, palavras, frases, env: envelope(voz.usar ?? p.video) };
  });
  const comVideo = partes.every(p => p.temVideo);
  const primeira = partes[0];
  const escala = comVideo ? Math.min(1, LADO_MAIOR / Math.max(primeira.w, primeira.h)) : 1;
  const par = n => Math.round((n * escala) / 2) * 2;
  const [W, H] = comVideo ? [par(primeira.w), par(primeira.h)] : [0, 0];
  const fr = s => Math.round(s * FPS);

  const trechos = []; // { parte, a, b } em quadros da parte, [a, b)
  const cortes = []; // { parte, emFrame, removido, motivo }
  const marcados = []; // o que o editor tirou: { parte, de, ate, motivo }
  partes.forEach(p => {
    const words = p.palavras;
    const lastFrame = Math.max(0, fr(p.d) - 1);
    const out = [];
    if (words.length) {
      const lead = Math.max(0, words[0].s - 0.15);
      if (lead > 0.05) out.push({ de: 0, ate: lead, motivo: "começo" });
      const tail = p.pi === partes.length - 1 ? 0.6 : 0.3;
      if (p.d - (words.at(-1).e + tail) > 0.05) out.push({ de: words.at(-1).e + tail, ate: p.d, motivo: "fim" });
    }
    const manter = (config.manter ?? []).filter(m => m.parte === p.pi + 1);
    for (const [q0, q1] of silenciosDaParte(p.env, words, config)) {
      if (manter.some(m => q0 < m.ate && q1 > m.de)) continue;
      const fica = config.pausaFica;
      const de = q0 + fica * 0.6;
      const ate = q1 - fica * 0.4;
      const pausa = semComerPalavra({ de, ate, motivo: "pausa" }, words);
      if (pausa.ate - pausa.de >= 0.12) out.push(pausa);
    }
    const marcas = [
      ...(config.recomecos ?? []).filter(t => t.cortar && t.parte === p.pi + 1).map(t => ({ de: t.de, ate: t.ate, motivo: "recomeço" })),
      ...(config.vicios ?? []).filter(t => t.cortar && t.parte === p.pi + 1).map(t => ({ de: t.de, ate: t.ate, motivo: "vício" })),
      ...(config.remover ?? []).filter(t => t.parte === p.pi + 1).map(t => ({ de: t.de, ate: t.ate, motivo: t.motivo ?? "remover", pedido: typeof t.pedido === "string" && !!t.pedido.trim() })),
    ];
    for (const t of (config.remover ?? []).filter(t => t.parte === p.pi + 1 && !(typeof t.pedido === "string" && t.pedido.trim()))) {
      const ruim = removerSemRepetir(words, t);
      if (ruim) die(`remover ${t.de}–${t.ate} s tira "${ruim.sai}", que NÃO é dito de novo logo depois: não é repetição, é a fala. Sem isso a frase fica "${ruim.fica}": leia em voz alta, quem assiste precisa entender. Tire a marca (a frase fica inteira; de uma repetição sai só a primeira tentativa, e a segunda fica do começo ao fim). Só quando o CLIENTE pediu para tirar essa parte: acrescente "pedido": "<as palavras do pedido>" na marca. Nada foi gravado.`);
    }
    // (2026-11-21, a rodada tela6: o agente ligou um recomeço que a busca propôs com "cortar": false e tirou 6 s de
    // conteúdo, "gosto muito dos peptídeos que têm processo anti-inflamatório… Como o Klow,") um recomeço ligado é
    // conferido como um `remover`: as palavras dele têm que voltar logo depois
    // só o recomeço LONGO (mais de 3 s): numa tentativa curta ("o que pode acontecer?" refeito como "o que pode ser
    // isso?") a palavra trocada é justamente a que não volta
    for (const t of (config.recomecos ?? []).filter(t => t.cortar && t.parte === p.pi + 1 && t.ate - t.de > RECOMECO_LONGO && !(typeof t.pedido === "string" && t.pedido.trim()))) {
      const ruim = removerSemRepetir(words, t);
      if (ruim) die(`recomeço #${t.id ?? "?"} (${t.de}–${t.ate} s) com "cortar": true tira "${ruim.sai}", que NÃO é dito de novo logo depois: a busca só achou duas frases que começam igual, e esta é a fala, não uma tentativa abandonada. Volte para "cortar": false (a frase fica inteira). Só quando o CLIENTE pediu para tirar essa parte: acrescente "pedido": "<as palavras do pedido>". Nada foi gravado.`);
    }
    const pausas = quietRuns(p.env, 0.08);
    for (const t of marcas) if (!(t.ate > t.de)) die(`trecho inválido na parte ${p.pi + 1}: ${t.de}–${t.ate}`);
    const limpas = semMigalhas(marcas, words);
    for (const m of limpas.mudou)
      console.log(
        m.tipo === "ficou"
          ? `  ficou (${r3(m.de)}–${r3(m.ate)} s): "${m.texto}" NÃO foi cortado: com ele fora sobrava só "${m.sobra}" entre dois cortes (menos de ${PEDACO_MIN} s de fala), e a frase ficava picada.`
          : `  saiu junto (${r3(m.de)}–${r3(m.ate)} s): "${m.texto}" sobrava sozinho entre dois cortes (menos de ${PEDACO_MIN} s de fala).`
      );
    for (const t of limpas.ficam) {
      out.push(semComerPalavra(naPausa(t, pausas), words));
      marcados.push({ parte: p.pi, ...t });
    }
    const frames = out
      .map(o => ({ a: Math.max(0, fr(o.de)), b: Math.min(lastFrame + 1, fr(o.ate)), motivo: o.motivo }))
      .filter(o => o.b > o.a)
      .sort((x, y) => x.a - y.a);
    const merged = [];
    for (const o of frames) {
      const last = merged.at(-1);
      if (last && o.a <= last.b) {
        last.b = Math.max(last.b, o.b);
        if (o.motivo !== "pausa") last.motivo = o.motivo;
      } else merged.push({ ...o });
    }
    // (2026-11-21) entre dois cortes sobrava um pedaço de 0,16 s sem palavra nenhuma (um estalo): sai com eles
    for (let i = 1; i < merged.length; i++) {
      const a = merged[i - 1], b = merged[i];
      const de = a.b / FPS, ate = b.a / FPS;
      if (ate - de < SOBRA_MIN && !words.some(x => (x.s + x.e) / 2 >= de && (x.s + x.e) / 2 <= ate)) {
        a.b = b.b;
        if (b.motivo !== "pausa") a.motivo = b.motivo;
        merged.splice(i--, 1);
      }
    }
    let cursor = 0;
    for (const o of merged) {
      if (o.a > cursor) trechos.push({ parte: p.pi, a: cursor, b: o.a });
      if (o.motivo !== "começo" && o.motivo !== "fim") cortes.push({ parte: p.pi, emFrame: o.a, removido: (o.b - o.a) / FPS, motivo: o.motivo });
      cursor = o.b;
    }
    if (cursor <= lastFrame) trechos.push({ parte: p.pi, a: cursor, b: lastFrame + 1 });
  });
  if (!trechos.length) die("os cortes tiram a gravação inteira: nada foi gravado");

  /* ---------- o relógio novo ---------- */

  let acc = 0;
  for (const t of trechos) {
    t.em = acc;
    acc += t.b - t.a;
  }
  const TOTAL = acc;
  const dentro = (pi, s) => {
    const f = s * FPS;
    return trechos.find(t => t.parte === pi && f >= t.a - 0.5 && f < t.b + 0.5) ?? null;
  };
  const noRelogio = (t, s) => r3((t.em + Math.min(Math.max(s * FPS, t.a), t.b) - t.a) / FPS);
  /** O 1º segundo que ficou em [s, e] (o tempo da palavra esticado em cima de um corte), ou null. */
  const mapa = (pi, s, e, deFim) => {
    const hit = trechos.filter(t => t.parte === pi && t.b / FPS > s && t.a / FPS < e);
    if (!hit.length) return null;
    return deFim ? noRelogio(hit.at(-1), e) : noRelogio(hit[0], s);
  };

  /**
   * A palavra no relógio novo, ou null quando saiu: nada dela ficou, ou um trecho marcado levou a maior
   * parte (o tempo da palavra erra alguns décimos; um resto dela não é a palavra).
   */
  const palavraNova = (pi, x) => {
    const s = mapa(pi, x.s, x.e, false);
    if (s === null) return null;
    const dur = Math.max(0.001, x.e - x.s);
    const levada = marcados.filter(m => m.parte === pi).reduce((n, m) => n + Math.max(0, Math.min(x.e, m.ate) - Math.max(x.s, m.de)), 0);
    if (levada / dur > 0.5) return null;
    return { w: x.w, s, e: Math.max(s, mapa(pi, x.s, x.e, true) ?? s) };
  };

  const palavras = [];
  const perdidas = [];
  for (const p of partes) {
    for (const x of p.palavras) {
      const nova = palavraNova(p.pi, x);
      if (nova) palavras.push(nova);
      else perdidas.push({ parte: p.pi, ...x });
    }
  }
  // a garantia: toda palavra que sumiu está num trecho que o editor marcou
  const semMarca = perdidas.filter(w => !marcados.some(m => m.parte === w.parte && w.s < m.ate && w.e > m.de));
  if (semMarca.length) die(`conferência: ${semMarca.length} palavra(s) caíram fora do vídeo sem estar num trecho marcado ("${semMarca.slice(0, 6).map(w => w.w).join(" ")}"). Nada foi gravado.`);
  if (!palavras.length) die("os cortes tiram toda a fala: nada foi gravado");

  const frases = [];
  for (const p of partes) {
    for (const f of p.frases) {
      const fic = (f.palavras ?? []).flatMap(x => palavraNova(p.pi, x) ?? []);
      if (fic.length) frases.push({ texto: fic.length === (f.palavras ?? []).length ? f.texto : fic.map(x => x.w).join(" "), s: fic[0].s, e: fic.at(-1).e, palavras: fic });
    }
  }

  /* ---------- só a lista (o projeto do editor): nada é gravado em vídeo ---------- */

  // 2026-11-10: num vídeo que vira um projeto editável (`projeto trechos --de-cortes`), os cortes são
  // TRECHOS da gravação original, não um arquivo novo: o cliente desfaz um corte arrastando a ponta.
  if (flags.trechos) {
    fs.mkdirSync(SAIDA, { recursive: true });
    const lista = path.join(SAIDA, "trechos.json");
    const doc = {
      trechos: trechos.map(t => ({ arquivo: path.resolve(partes[t.parte].video), parte: t.parte + 1, de: r3(t.a / FPS), ate: r3(t.b / FPS) })),
      // as palavras de cada parte, no relógio do arquivo dela (o projeto acha "quando ele diz X" por elas)
      partes: partes.map(p => ({ arquivo: path.resolve(p.video), transcricao: path.resolve(p.transcricao) })),
      segundos: r3(TOTAL / FPS),
      cortes: cortes.map(c => ({ parte: c.parte + 1, em: r3(c.emFrame / FPS), removido: r3(c.removido), motivo: c.motivo })),
    };
    fs.writeFileSync(lista, JSON.stringify(doc, null, 1) + "\n");
    const antes = partes.reduce((n, p) => n + p.d, 0);
    const conta = motivo => cortes.filter(c => c.motivo === motivo).length;
    console.log(`${lista}: ${trechos.length} trechos, ${relogio(antes)} → ${relogio(TOTAL / FPS)} (${conta("recomeço") + conta("remover")} trechos marcados, ${conta("vício")} vícios e ${conta("pausa")} silêncios fora). Nenhum vídeo foi gravado.`);
    console.log(`\nA fala que fica:`);
    for (const f of frases) console.log(`  ${String(f.s.toFixed(2)).padStart(7)}s  ${f.texto}`);
    console.log(`\nLeia a fala que fica em voz alta: cada frase tem que fazer sentido sozinha e ligar na seguinte. As pausas já saíram (pelo som, sem comer sílaba): para apertar mais, só pausaMax e pausaFica em ${CONFIG} (mínimo ${PAUSA_MAX_MIN} e ${PAUSA_FICA_MIN}); nunca monte a lista de trechos à mão com os tempos das palavras, que erram uns décimos e cortam a palavra no meio.`);
    console.log(`\nNo projeto: projeto trechos --de-cortes ${lista}`);
    return;
  }

  /* ---------- o arquivo: cada trecho cortado no quadro exato ---------- */

  fs.mkdirSync(SAIDA, { recursive: true });
  const saida = path.join(SAIDA, comVideo ? "gravacao.mp4" : "gravacao.m4a");
  const entradas = partes.flatMap(p => ["-i", p.video]);
  const filtros = [];
  const uso = partes.map((_, pi) => trechos.filter(t => t.parte === pi));
  partes.forEach((p, pi) => {
    const n = uso[pi].length;
    if (!n) return;
    if (comVideo) filtros.push(`[${pi}:v:0]fps=${FPS},scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},${sdr(p.video)}setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1,split=${n}${uso[pi].map((_, k) => `[vp${pi}_${k}]`).join("")}`);
    filtros.push(`[${pi}:a:0]aresample=${RATE},aformat=channel_layouts=stereo,asplit=${n}${uso[pi].map((_, k) => `[ap${pi}_${k}]`).join("")}`);
  });
  const ordem = [];
  partes.forEach((_, pi) =>
    uso[pi].forEach((t, k) => {
      const fim = Math.max(0, (t.b - t.a) / FPS - 0.012).toFixed(3);
      if (comVideo) filtros.push(`[vp${pi}_${k}]trim=start_frame=${t.a}:end_frame=${t.b},setpts=PTS-STARTPTS[v${pi}_${k}]`);
      filtros.push(`[ap${pi}_${k}]atrim=start_sample=${t.a * SPF}:end_sample=${t.b * SPF},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st=${fim}:d=0.012[a${pi}_${k}]`);
      ordem.push(`${comVideo ? `[v${pi}_${k}]` : ""}[a${pi}_${k}]`);
    }),
  );
  filtros.push(`${ordem.join("")}concat=n=${ordem.length}:v=${comVideo ? 1 : 0}:a=1${comVideo ? "[v]" : ""}[a]`);
  const script = path.join(SAIDA, "filtros.txt");
  fs.writeFileSync(script, filtros.join(";\n"));
  await encode([
    ...entradas,
    "-filter_complex_script",
    script,
    ...(comVideo ? ["-map", "[v]"] : []),
    "-map",
    "[a]",
    ...(comVideo ? ["-r", String(FPS), "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"] : []),
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    saida,
  ], TOTAL / FPS);
  fs.rmSync(script, { force: true });

  const segundos = probe(saida).d;
  if (Math.abs(segundos - TOTAL / FPS) > 0.15) die(`conferência: o arquivo tem ${segundos.toFixed(2)} s, a conta dava ${(TOTAL / FPS).toFixed(2)} s`);
  const ultima = palavras.at(-1).e;
  if (ultima > segundos + 0.05) die(`conferência: a última palavra (${ultima}) passa do fim do arquivo (${segundos})`);

  const noVideo = cortes.map(c => {
    const hit = trechos.filter(t => t.parte === c.parte && t.b <= c.emFrame).at(-1);
    return { em: r3(hit ? (hit.em + hit.b - hit.a) / FPS : 0), removido: r3(c.removido), motivo: c.motivo };
  });
  const transcricao = path.join(SAIDA, "transcricao.json");
  fs.writeFileSync(transcricao, JSON.stringify({ duracao: r3(segundos), palavras, frases, cortes: noVideo }, null, 1));
  // quem pediu só os cortes: a gravação leva o som limpo aqui (nenhum gravado.mjs vai rodar depois)
  const marcaFile = MARCA_SO_CORTES;
  let somMensagem = null;
  if (flags.soCortes) {
    if (!comVideo) die("--so-cortes é para vídeo: o áudio cortado vai direto para o estilo");
    const voz = cleanCopy(saida);
    somMensagem = voz.mensagem;
    if (voz.usar) {
      const tmp = path.join(SAIDA, "com-som-limpo.mp4");
      run("ffmpeg", ["-v", "error", "-y", "-i", saida, "-i", voz.usar, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp]);
      fs.renameSync(tmp, saida);
    }
    // em public/, como a gravação dos outros fluxos: é o que volta numa edição (out/ não vai no arquivo do projeto)
    fs.mkdirSync("public", { recursive: true });
    fs.copyFileSync(saida, "public/gravado.mp4");
    fs.writeFileSync(marcaFile, JSON.stringify({ video: "public/gravado.mp4" }, null, 1) + "\n");
  } else fs.rmSync(marcaFile, { force: true });

  /* ---------- o que o editor lê ---------- */

  const original = partes.reduce((n, p) => n + p.d, 0);
  const pausas = cortes.filter(c => c.motivo === "pausa");
  const tirados = cortes.filter(c => c.motivo !== "pausa");
  console.log(`cortado: ${hms(original)} → ${hms(segundos)} · ${pausas.length} silêncios (${pausas.reduce((n, c) => n + c.removido, 0).toFixed(1)} s) · ${tirados.length} trechos tirados (${perdidas.length} palavras)`);
  for (const p of marcados) {
    const txt = perdidas.filter(w => w.parte === p.parte && w.s < p.ate && w.e > p.de).map(w => w.w).join(" ");
    if (txt) console.log(`  saiu (${p.motivo}, ${p.de}–${p.ate} s): "${txt}"`);
  }
  console.log("\nA fala que ficou, frase por frase (segundo no arquivo cortado):");
  for (const f of frases) console.log(`[${f.s.toFixed(1).padStart(6)}] ${f.texto}`);
  console.log(`\nA gravação cortada: ${saida}   ·   as palavras dela: ${transcricao}`);
  if (flags.soCortes) {
    if (somMensagem) console.log(somMensagem);
    console.log(`Só os cortes: o render deste estilo entrega esta gravação, nos formatos dele, sem montar nada (${marcaFile}). Para montar o estilo por cima depois, apague ${marcaFile}.`);
  } else console.log(`Use esses dois no lugar da gravação e da transcrição do pedido: node gravado.mjs ${saida} ${transcricao}`);
  console.log(JSON.stringify({ ok: true, antes: r3(original), depois: r3(segundos), silencios: pausas.length, tirados: tirados.length, video: saida, transcricao }));
};

/** ffmpeg com uma linha de progresso a cada ~20 s: um corte de gravação longa nunca parece parado. */
const encode = (args, total) =>
  new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-v", "error", "-y", "-nostats", "-progress", "pipe:1", ...args], { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    let last = Date.now();
    child.stderr.on("data", d => (err = (err + d).slice(-2000)));
    child.stdout.on("data", d => {
      const m = String(d).match(/out_time_us=(\d+)/g)?.pop()?.match(/\d+/)?.[0];
      if (m && Date.now() - last > 20_000) {
        last = Date.now();
        console.log(`cortando… ${Math.min(99, Math.floor((Number(m) / 1e6 / total) * 100))}%`);
      }
    });
    child.on("error", reject);
    child.on("close", code => (code === 0 ? resolve() : reject(new Error(err.trim() || `ffmpeg saiu com ${code}`))));
  });

/* ---------- entrada ---------- */

const principal = async () => {
  const args = process.argv.slice(2);
  if (args[0] === "--aplicar" || args[0] === "--trechos") return aplicar({ soCortes: args.includes("--so-cortes"), trechos: args.includes("--trechos") });
  ler(args);
};

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url).pathname)) {
  principal().catch(error => die(error?.message ?? String(error)));
}
