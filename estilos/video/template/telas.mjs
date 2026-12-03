// node telas.mjs [<id> …] [--catalogo]   a prévia de cada tela (src/telas/<id>/previa.jpg) e o catálogo (src/telas/CATALOGO.md)
//
// Sem id: todas. `--catalogo`: só escreve o catálogo (nenhuma prévia é desenhada). `node telas.mjs <id>`
// desenha a prévia daquela tela com o `exemplo` do tela.json, no quadro `previa.quadro` (segundos).
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DIR = "src/telas";
const ids = fs
  .readdirSync(DIR, { withFileTypes: true })
  .filter(d => d.isDirectory() && fs.existsSync(path.join(DIR, d.name, "tela.json")))
  .map(d => d.name)
  // uma tela com `"vazia": true` tem o nome no registro e ainda não tem desenho: fora do catálogo e sem prévia
  .filter(id => JSON.parse(fs.readFileSync(path.join(DIR, id, "tela.json"), "utf8")).vazia !== true)
  .sort();
const asked = process.argv.slice(2).filter(a => !a.startsWith("--"));
for (const id of asked) if (!ids.includes(id)) (console.error(`não há src/telas/${id}/tela.json (telas: ${ids.join(", ")})`), process.exit(2));
const read = id => JSON.parse(fs.readFileSync(path.join(DIR, id, "tela.json"), "utf8"));

/* ---------- o catálogo ---------- */

const ts = value => JSON.stringify(value).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, "$1: ").replace(/,(?=[a-z"{[])/g, ", ");
const catalogo = [
  "# As telas da biblioteca",
  "",
  "Cada tela entra no vídeo como um cartão do projeto: `projeto cartao por --tela <id> --em <quando> --ate <quando> --lado <lado> --campos '<json>'`. Os tempos vêm da fala: `fala:\"palavras ditas\"` (quando começam), `fim:\"palavras\"` (quando terminam), com `+1.5` ou `-0.3` no fim. Dentro dos campos, o `em` de cada item e todo campo `…Em` do mesmo jeito: são segundos DO VÍDEO, nunca contados a partir de o cartão entrar (um número fora do cartão é recusado). `--lado`: \"esquerda\", \"direita\", \"centro\" ou \"embaixo\" (no celular tudo vai para a faixa de baixo). Abra a prévia antes de usar; depois de pôr, olhe o quadro (`frame --peca <id> --bloco <cartão>`).",
  "",
  "**Peças** (2026-11-15): cada coisa que uma tela desenha dentro do cartão (o logo, o nome, o botão, o ícone do botão, a frase, um item de lista) é uma peça, com um caminho (`@logo`, `botao.@icone`, `itens.<n>`). O cliente troca, tira, move e muda o tamanho de cada uma no editor; você também, com `projeto peca trocar|remover|mover|tamanho|voltar <cartão>:<peça>` (o texto de uma peça que é campo vai para o campo). **Cor e fonte** (2026-11-18): a peça que diz \"cor\" muda de cor (o traço do ícone, as letras do texto), a que diz \"fundo\" muda o disco atrás do ícone, a que diz \"fonte\" muda de fonte: `projeto peca cor <cartão>:<peça> <cor> [--fundo <cor>]`, `projeto peca fonte <cartão>:<peça> <fonte>`. **Sombra** (2026-11-20): a peça que diz \"sombra\" ganha ou perde a sombra das letras: `projeto peca sombra <cartão>:<peça> <nenhuma|suave|forte|em-volta|dura|x,y,borrão,cor>`. **Forma** (2026-12-02): a peça que diz \"forma\" (e toda peça trocada por uma imagem ou pelo logo) tem a imagem cortada em círculo: `projeto peca forma <cartão>:<peça> circulo` (`padrao` volta). `projeto ver` mostra o que já foi mudado em cada cartão. Uma tela sem peças: o cartão inteiro é uma coisa só.",
  "",
  "Os sons de cada tela entram junto (um por coisa que acontece; `--sem-som` não põe). Um dado da fala (um número, valores comparados, um estudo, uma decisão) é sempre uma tela daqui, nunca uma imagem parada. O que a biblioteca não tem: uma peça de imagem (`projeto peca nova --tipo slides`) por cima do vídeo (`projeto sobre por --slides <peça>`), ou uma tela sua em código, registrada com `projeto tela nova <id>` (AGENTS.md, \"Uma tela que a biblioteca não tem\"). As telas escrevem com a fonte e as cores da marca da conta; `perfil` e `inscrever` mostram o logo dela quando ela tem um.",
  "",
];
// Um tempo de dentro de um cartão (`em` de um item, `fraseEm`…) é um segundo DO VÍDEO, como o `--em` do cartão.
// O exemplo do tela.json guarda números (a prévia é desenhada com eles); no catálogo eles viram `fala:"…"`:
// em 2026-11-10 o modelo copiou `"fraseEm": 1` daqui, leu como "1 s depois de o cartão entrar" e o tempo saiu
// 24 s antes do cartão.
const TEMPO = /^(em|ate|.+Em)$/;
const NOTA_DO_TEMPO = ". É um segundo DO VÍDEO (não contado do cartão): escreva `fala:\"palavras ditas\"`.";
const comFala = valor =>
  Array.isArray(valor)
    ? valor.map(comFala)
    : valor && typeof valor === "object"
      ? Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, TEMPO.test(k) && typeof v === "number" ? 'fala:"..."' : comFala(v)]))
      : valor;
const temTempo = (k, exemplo) => TEMPO.test(k) || JSON.stringify(comFala({ [k]: exemplo })) !== JSON.stringify({ [k]: exemplo });
// (cores, 2026-11-18) o que cada peça aceita em `projeto peca cor|fonte|sombra|forma` (o `cores`/`fonte`/`sombra`/`forma` do tela.json)
const aceita = p => {
  const o = [...(p.cores ?? []).map(c => (c === "fundo" ? "fundo" : "cor")), ...(p.fonte === true ? ["fonte"] : []), ...(p.sombra === true ? ["sombra"] : []), ...(p.forma === true ? ["forma"] : [])];
  return o.length ? `, ${o.length > 1 ? `${o.slice(0, -1).join(", ")} e ${o.at(-1)}` : o[0]}` : "";
};
for (const id of ids) {
  const t = read(id);
  const { em, ate, lado, ...campos } = t.exemplo;
  catalogo.push(`## \`${id}\`: ${t.nome}`, "", t.resumo, "", `**Quando:** ${t.quando}`, "", "**Campos:**", "");
  for (const [k, v] of Object.entries(t.campos ?? {})) catalogo.push(`- \`${k}\`: ${v}${temTempo(k, campos[k]) ? NOTA_DO_TEMPO : ""}`);
  // (peças) o que a tela marca com <Pedaco>, pelo caminho que `projeto peca … <cartão>:<caminho>` usa
  const pedacos = Object.entries(t.pedacos ?? {});
  catalogo.push(
    "",
    pedacos.length
      ? `**Peças:** ${pedacos.map(([k, p]) => `\`${k.replace(/\[\]/g, ".<n>")}\` (${p.nome}${p.campo ? `, campo \`${p.campo}\`` : ""}${p.apagar === "item" ? ", sai da lista" : ""}${aceita(p)})`).join(", ")}`
      : "**Peças:** nenhuma (o cartão inteiro é uma coisa só)",
  );
  catalogo.push("", `**Prévia:** \`src/telas/${id}/previa.jpg\``, "", "**No projeto** (todo tempo vem da fala):", "", "```", `projeto cartao por --tela ${id} --em 'fala:"..."' --ate 'fim:"..."+1.5'${lado ? ` --lado ${lado}` : ""} --campos '${JSON.stringify(comFala(campos))}'`, "```", "");
}
fs.writeFileSync(path.join(DIR, "CATALOGO.md"), catalogo.join("\n"));
console.log(`${DIR}/CATALOGO.md: ${ids.length} telas`);

if (process.argv.includes("--catalogo")) process.exit(0);

/* ---------- as prévias ---------- */

const todo = asked.length ? asked : ids;
const override = (await import(pathToFileURL(path.resolve("webpack.mjs")).href)).default;
// a prévia do QR usa um QR de mentira (não lê nada), copiado para public/ só durante o render
const placeholder = path.join(DIR, "qr", "previa-qr.png");
const temp = path.join("public", "telas-previa");
// (K3) o pacote numa pasta desta rodada, apagada no fim: sem outDir ele ficava no temporário da máquina (34 MB por rodada)
const pacote = fs.mkdtempSync(path.join(os.tmpdir(), "telas-previa-"));
process.on("exit", () => fs.rmSync(pacote, { recursive: true, force: true }));
for (const sinal of ["SIGTERM", "SIGINT"]) process.on(sinal, () => process.exit(1));
fs.mkdirSync(temp, { recursive: true });
if (fs.existsSync(placeholder)) fs.copyFileSync(placeholder, path.join(temp, "qr.png"));
try {
  const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: override, publicDir: path.resolve("public"), outDir: pacote, enableCaching: false });
  for (const id of todo) {
    const t = read(id);
    const inputProps = { tela: id, exemplo: t.exemplo };
    const composition = await selectComposition({ serveUrl, id: "Previa", inputProps, browserExecutable: process.env.TIK_CHROME || null });
    const output = path.join(DIR, id, "previa.jpg");
    await renderStill({ serveUrl, composition, inputProps, output, frame: Math.round((t.previa?.quadro ?? 3) * composition.fps), scale: 0.5, imageFormat: "jpeg", jpegQuality: 86, browserExecutable: process.env.TIK_CHROME || null });
    console.log(output);
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
