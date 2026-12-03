// node src/telas/cena/cenas.mjs <projeto.json> [--peca <id>] [--sons] [--json]
// node src/telas/cena/cenas.mjs --tabela
//
// As cenas desenhadas de um projeto como o render vai desenhá-las, SEM desenhar: cada cartão `cena` (a
// janela, o tom, como entra e como sai), cada peça (quando entra, a caixa dela no palco, os outros
// momentos), o que conferir (uma peça fora da cena ou do palco, duas que se cobrem, um texto que não cabe,
// 3,2 s sem nada novo…), os sons que as peças fazem e se o vídeo pede o aviso de "valores ilustrativos".
// Um ERRO sai com código 1. É a mesma conta que a tela usa para desenhar (regras.ts): uma implementação só.
//
// <projeto.json>: um projeto ({ pecas: [...] }), o documento de uma peça ({ peca: {...} }) ou só
// { cartoes: [...] }. Os tempos dentro de `campos` contam do `em` do cartão, como o projeto os guarda.
// --json     tudo numa linha de JSON: { cenas, sons, erros, avisos, ilustrativo } (os sons já na forma de
//            um efeito do projeto, { em, nome, volume, grupo: o id do cartão }, mais `sobre`: o que soa)
// --tabela   o que cada tipo de peça é (camada, entrada, a caixa do exemplo dele no tela.json), em JSON
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.resolve(AQUI, "../../..");
const args = process.argv.slice(2);
const flag = nome => args.includes(nome);
const valor = nome => (args.includes(nome) ? args[args.indexOf(nome) + 1] : undefined);
const arquivo = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--peca");

fs.mkdirSync(path.join(TEMPLATE, "out"), { recursive: true });
const entrada = path.join(TEMPLATE, "out", `cena-regras-${process.pid}.ts`);
const out = path.join(TEMPLATE, "out", `cena-regras-${process.pid}.cjs`);
fs.writeFileSync(entrada, `export * from "../src/telas/cena/regras";\nexport { PECAS } from "../src/telas/cena/pecas";\nexport { KIT } from "../src/sfx/kit";\n`);
let m;
try {
  await build({ entryPoints: [entrada], bundle: true, platform: "node", format: "cjs", outfile: out, logLevel: "error", jsx: "automatic", loader: { ".json": "json" }, external: ["remotion", "@remotion/*", "react", "react-dom", "react/jsx-runtime"] });
  m = (await import(pathToFileURL(out).href)).default;
} finally {
  fs.rmSync(entrada, { force: true });
  fs.rmSync(out, { force: true });
}

const tela = JSON.parse(fs.readFileSync(path.join(AQUI, "tela.json"), "utf8"));

if (flag("--tabela")) {
  const tabela = {};
  for (const [tipo, def] of Object.entries(m.PECAS)) {
    const exemplo = { tipo, x: 500, y: 500, em: 0, ...(tela.pecas?.[tipo]?.exemplo ?? {}) };
    let tamanho = null;
    try {
      const t = def.tamanho(exemplo);
      tamanho = { w: Math.round(t.w), h: Math.round(t.h) };
    } catch {
      // um tipo sem exemplo no tela.json: sem caixa na tabela
    }
    tabela[tipo] = { camada: def.inteira ? "inteira" : def.camada, entrada: def.entrada, tamanho };
  }
  console.log(JSON.stringify(tabela, null, 1));
  process.exit(0);
}

if (!arquivo) (console.error("uso: node src/telas/cena/cenas.mjs <projeto.json> [--peca <id>] [--sons] [--json] | --tabela"), process.exit(2));
const doc = JSON.parse(fs.readFileSync(arquivo, "utf8"));
const pecas = Array.isArray(doc.pecas) && doc.pecas.some(p => p && p.tipo === "video") ? doc.pecas.filter(p => p.tipo === "video") : [doc.peca ?? doc];
const so = valor("--peca");
const peca = so ? pecas.find(p => p.id === so) : pecas[0];
if (!peca || !Array.isArray(peca.cartoes)) (console.error(so ? `não há a peça de vídeo "${so}"` : "o arquivo não tem cartões"), process.exit(2));

// os tempos dentro dos campos contam do `em` do cartão: `em`, `ate` e `…Em` em qualquer nível (peca/linha.ts, nosTempos)
const TEMPO = /^(em|ate|.+Em)$/;
const noRelogio = (v, em) =>
  Array.isArray(v) ? v.map(x => noRelogio(x, em)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === "number" && TEMPO.test(k) ? Math.round((x + em) * 1e6) / 1e6 : noRelogio(x, em)])) : v;

const cartoes = peca.cartoes.filter(c => c && c.tela === "cena" && c.off !== true).sort((a, b) => a.em - b.em);
const cenas = cartoes.map(c => {
  const campos = noRelogio(c.campos ?? {}, c.em);
  return { id: c.id, em: c.em, ate: c.ate, tom: campos.tom ?? "escuro", mergulho: campos.mergulho, foco: campos.foco, chao: campos.chao, capa: campos.capa === true, pecas: Array.isArray(campos.pecas) ? campos.pecas : [] };
});
// o jeito de desenhar do vídeo (um só): as medidas de texto são as da letra dele
const jeito = m.jeitoDoVideo(cartoes);
m.usarJeito(jeito);
const fila = cenas.map(c => ({ em: c.em, ate: c.ate, tom: c.tom, mergulho: !!c.mergulho }));
const fim = Math.max(0, ...(Array.isArray(peca.trechos) ? peca.trechos.map(t => t.ate ?? 0) : []), ...cenas.map(c => c.ate));
// (K3) uma peça sem um campo que ela precisa: só isso é dito (a caixa, os sons e os tempos dela nem se calculam)
const faltam = m.faltas(cenas);
if (faltam.length) {
  if (flag("--json")) console.log(JSON.stringify({ cenas: [], sons: [], erros: faltam, faltas: Object.fromEntries(m.faltasPorCena(cenas).map((linhas, i) => [cenas[i].id, linhas]).filter(([, linhas]) => linhas.length)), avisos: [], ilustrativo: false, fim }));
  else for (const e of faltam) console.log(`ERRO: ${e}`);
  process.exit(1);
}
const { erros, avisos } = m.conferir(cenas);
erros.unshift(...m.jeitosErrados(cartoes));
const semJeito = m.jeitoNaoDito(cartoes);
if (semJeito) avisos.unshift(semJeito);
const sons = m.partitura(cenas, fim).map(e => ({ em: Math.round(e.t * 1000) / 1000, nome: e.kind, volume: e.gain === undefined ? 100 : Math.round((e.gain / m.KIT[e.kind].gain) * 100), grupo: cenas[e.cena - 1].id, sobre: e.on ?? "cena" }));
const ilustrativo = cenas.some(c => m.ilustrativa(c.pecas));
const lista = cenas.map((c, i) => {
  const { entra, sai } = m.passagens(fila, i);
  const { pecas: postas, movidos } = m.semCobrirTitulo(c.pecas);
  const capa = c.capa ? m.daCapa(postas) : new Set();
  return {
    id: c.id, em: c.em, ate: c.ate, tom: c.tom, entra: entra ?? "cartão", sai: sai ?? "cartão",
    pecas: postas.map((p, k) => {
      const def = m.PECAS[p.tipo];
      if (!def) return { n: k + 1, tipo: p.tipo, desconhecida: true };
      const b = m.caixa(p);
      const movido = movidos.get(p);
      return { n: k + 1, tipo: p.tipo, em: p.em, camada: def.inteira ? "inteira" : def.camada, caixa: { x0: Math.round(b.x0), y0: Math.round(b.y0), x1: Math.round(b.x1), y1: Math.round(b.y1) }, tempos: m.temposDe(p).slice(1), ...(capa.has(p) ? { capa: true } : {}), ...(movido ? { descido: movido } : {}) };
    }),
  };
});

if (flag("--json")) {
  console.log(JSON.stringify({ cenas: lista, sons, erros, avisos, ilustrativo, fim, jeito }));
  process.exit(erros.length ? 1 : 0);
}
const s = n => Number(n).toFixed(2).padStart(6);
if (lista.length) console.log(`jeito de desenhar do vídeo: ${jeito}`);
lista.forEach((c, i) => {
  console.log(`cena ${String(i + 1).padStart(2)} ${s(c.em)} → ${s(c.ate)}  ${(c.ate - c.em).toFixed(1).padStart(4)} s  ${c.tom.padEnd(6)} entra ${c.entra.padEnd(8)} sai ${c.sai}  (${c.id})`);
  for (const p of c.pecas) {
    if (p.desconhecida) (console.log(`   ${String(p.n).padStart(2)} ${p.tipo}  (tipo desconhecido)`));
    else console.log(`   ${String(p.n).padStart(2)} ${p.tipo.padEnd(11)} em ${s(p.em)}  caixa x ${p.caixa.x0}…${p.caixa.x1} y ${p.caixa.y0}…${p.caixa.y1}${p.tempos.length ? `  · depois: ${p.tempos.map(t => s(t).trim()).join(", ")}` : ""}${p.capa ? "  · capa: já no primeiro quadro" : ""}${p.descido ? `  · descido de y ${p.descido.de} (cobria o título de ${p.descido.sobre})` : ""}`);
  }
});
if (flag("--sons")) for (const e of sons) console.log(`som ${s(e.em)}  ${e.nome.padEnd(12)} ${e.volume}%  ${e.sobre}`);
console.log(`${sons.length} sons · valores ilustrativos: ${ilustrativo ? "sim" : "não"} · fim ${s(fim).trim()} s`);
for (const a of avisos) console.log(`AVISO: ${a}`);
for (const e of erros) console.log(`ERRO: ${e}`);
if (erros.length) process.exit(1);
