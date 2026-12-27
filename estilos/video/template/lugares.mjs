// node lugares.mjs   escreve lugares.json: a geometria de cada formato (theme.ts) e as telas que existem
//
// A ferramenta `projeto` da estação põe um cartão "à esquerda", mira um zoom numa caixa da gravação e
// enche o quadro com um apoio sem importar este template: ela lê esta tabela. Mudou o theme.ts ou
// entrou uma tela: rode de novo (um teste da estação compara os dois).
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

fs.mkdirSync("out", { recursive: true });
const entry = path.resolve("out/lugares-entrada.ts");
fs.writeFileSync(entry, `export { layoutOf } from "../src/theme";\nexport { ALTURA_PADRAO, PASSAGEM } from "../src/peca/linha";\nexport { listasDeclaradas } from "../src/telas/listas";\n`);
const out = path.resolve("out/lugares.cjs");
await build({ entryPoints: [entry], bundle: true, platform: "node", format: "cjs", outfile: out, logLevel: "error", jsx: "automatic", loader: { ".tsx": "tsx" }, external: ["remotion", "react", "react-dom", "@remotion/*"] });
const { layoutOf, ALTURA_PADRAO, PASSAGEM, listasDeclaradas } = (await import(pathToFileURL(out).href + `?t=${Date.now()}`)).default;

const DIR = "src/telas";

/** (peças) O tipo declarado (`tipos` do tela.json) de um campo pelo caminho dele (`linhas[].texto`, `fonte.valor`,
    `sugestoes[]`): { tipo, opcoes? }, ou null quando a tela não diz. */
const tipoDoCampo = (tipos, campo) => {
  let aqui = tipos;
  let achado = null;
  for (const parte of campo.split(".")) {
    const nome = parte.replace(/\[\]$/, "");
    const t = aqui?.[nome];
    if (!t || typeof t !== "object") return null;
    if (parte.endsWith("[]")) {
      const item = t.itens;
      if (!item || typeof item !== "object") return null;
      if (typeof item.tipo === "string") achado = item;
      else aqui = item;
      continue;
    }
    if (t.tipo === "grupo") {
      aqui = t.campos;
      continue;
    }
    achado = t;
  }
  return achado && typeof achado.tipo === "string" ? { tipo: achado.tipo, ...(Array.isArray(achado.opcoes) ? { opcoes: achado.opcoes } : {}) } : null;
};
const telas = {};
for (const d of fs.readdirSync(DIR, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
  const file = path.join(DIR, d.name, "tela.json");
  if (!d.isDirectory() || !fs.existsSync(file)) continue;
  const t = JSON.parse(fs.readFileSync(file, "utf8"));
  // os campos que a tela aceita: os descritos e os do exemplo (a legenda leva também as palavras da fala)
  const campos = new Set([...Object.keys(t.campos ?? {}), ...Object.keys(t.exemplo ?? {}).filter(k => !["em", "ate", "lado"].includes(k)), ...(d.name === "legenda" ? ["palavras"] : [])]);
  // os sons e os tempos da tela, como dados (o registro: a ferramenta `projeto` lê daqui, sem importar a tela)
  // e os FATOS que a tela declara, que a ferramenta e a conferência leem em vez de tratar todo cartão igual:
  //   lado          onde ela nasce quando ninguém diz (o `lado` do exemplo dela)
  //   lugar         { x?, y?, soY? }: o centro que ela declara, em % do quadro (a altura vale em qualquer
  //                 lado; o x, quando ninguém pede um lado); `soY`: ela atravessa o quadro, só o y muda; `soDeitado`: só vale no quadro deitado
  //   cheia         enche o quadro: é o chão dos outros cartões (linha.ts, cheiaDe); x, y e lado não mudam nada
  //   vazioPedeCheia  true: o cartão pequeno sobre o fundo liso da peça (nenhuma gravação nem imagem por baixo) vira aviso do `projeto conferir`
  //   aoPor         uma linha que a ferramenta `projeto` diz quando um cartão dessa tela é posto (a `numero` lembra a `objeto`)
  //   cheiaSe       { campo, valores, ausente? }: enche o quadro só quando o campo do cartão tem um desses
  //                 valores (o `fechamento` na forma "cheia"; `ausente`: também quando o campo não vem)
  //   naFrente      feita para ficar na frente da gravação (o celular da `conversa`): a conferência não pede
  //                 a medida da pessoa por causa dela; com a pessoa medida, avisa quando ela cobre o rosto
  //   sobreAImagem  fica presa a um ponto da gravação: outra por cima dela é o uso, não um erro
  //   longa         feita para ficar muito tempo na tela (não é "enfeite fixo")
  //   lugarSe       { campo, valores, onde }: nessa forma o cartão nasce noutro lugar do formato (ver abaixo)
  //   lugarProprioSe { campo, valores }: nessa forma a tela se põe sozinha (a `lista` "etiqueta", no alto):
  //                 x e y do cartão não dizem onde ela está, e a conferência não estima a caixa dela
  //   ditas         { texto, campo, se?, de?, seNao?, completaEm? }: o campo `texto` é uma frase cujas palavras
  //                 entram quando são DITAS: a ferramenta acha o segundo de cada uma na fala e guarda em
  //                 `campo` ([{ em }]); só com `se`, a partir de `de`, nunca quando `seNao` veio
  //   levaItens     as listas de campos cujos itens outra tela cheia pode LEVAR quando chega em viagem (o
  //                 `campos.leva` do cartão que chega; a tela marca cada item com `useLeva().item`)
  //   palco, pecas  a `cena`: a caixa do palco em cada formato e a tabela dos tipos de peça
  const lado = t.exemplo?.lado;
  telas[d.name] = {
    nome: t.nome, campos: [...campos], sons: t.sons ?? [], tempos: t.tempos ?? [],
    ...(t.vazia === true ? { vazia: true } : {}),
    ...(typeof lado === "string" ? { lado } : {}),
    ...(t.lugar ? { lugar: t.lugar } : {}),
    ...(t.cheia === true ? { cheia: true } : {}),
    ...(t.cheiaSe ? { cheiaSe: t.cheiaSe } : {}),
    ...(t.vazioPedeCheia === true ? { vazioPedeCheia: true } : {}),
    ...(typeof t.aoPor === "string" ? { aoPor: t.aoPor } : {}),
    ...(t.naFrente === true ? { naFrente: true } : {}),
    ...(t.sobreAImagem === true ? { sobreAImagem: true } : {}),
    // (2026-12-10) atravessa  cai pelo quadro inteiro e pela pessoa (a chuva): a conferência não pede lugar nem
    //               distância do rosto a ela, nem a conta como um cartão em cima de outro
    ...(t.atravessa === true ? { atravessa: true } : {}),
    // (2026-12-11) atrasDaPessoa  o título de abertura que entra na frente do rosto e passa para trás da pessoa (um
    //               bloco `pessoas` na frente a partir da troca): a conferência não pede distância do rosto a ele
    //               enquanto ele passa para trás; sem a pessoa na frente, avisa que ele fica no rosto
    ...(t.atrasDaPessoa === true ? { atrasDaPessoa: true } : {}),
    // (2026-12-27) recorta  a tela redesenha a pessoa da gravação (`pessoa_viva`): precisa dela recortada no tempo do cartão
    ...(t.recorta === true ? { recorta: true } : {}),
    // (2026-12-25) pessoaNaFrente  o título de capa, que fica atrás da pessoa desde o começo: com a pessoa recortada na
    //               frente dele, a conferência não pede distância do rosto; sem ela, pede, e diz esse comando
    ...(t.pessoaNaFrente === true ? { pessoaNaFrente: true } : {}),
    ...(t.longa === true ? { longa: true } : {}),
    // (2026-12-20, CONTRATO_PEDIDOS 192) visuais  as aparências que a tela aceita (src/telas/aparencia.ts); a que não diz fica como é
    ...(Array.isArray(t.visuais) && t.visuais.length ? { visuais: t.visuais } : {}),
    //               visualPadrao  a aparência com que ela nasce quando ninguém escolheu (a família de cartões: "tela")
    ...(typeof t.visualPadrao === "string" ? { visualPadrao: t.visualPadrao } : {}),
    ...(t.ditas ? { ditas: t.ditas } : {}),
    ...(Array.isArray(t.levaItens) ? { levaItens: t.levaItens } : {}),
    ...(t.lugarProprioSe ? { lugarProprioSe: t.lugarProprioSe } : {}),
    // (K9) lugarSe { campo, valores, onde: "coluna" }: nessa forma o cartão descansa na COLUNA do formato em pé
    //               (o centro logo abaixo do meio, 60,6% no Reels), não na faixa do pé: a pílula de abertura com a
    //               marca na frente, onde os vídeos antigos a punham
    ...(t.lugarSe ? { lugarSe: t.lugarSe } : {}),
    // (K8) passagens { entra?, sai? }: como um cartão desta tela entra e sai quando ninguém diz (a faixa do
    //               título de um corte SAI em corte seco: esmaecia 0,3 s com a primeira legenda por cima)
    ...(t.passagens ? { passagens: t.passagens } : {}),
    // (K8) listas [caminhos]: os campos que são LISTAS, dos `tipos` (src/telas/listas.ts): a ferramenta recusa
    //               um deles que não chegue como lista ("itens.map is not a function" no desenho)
    ...(listasDeclaradas(t.tipos, t.duasFormas ?? []).length ? { listas: listasDeclaradas(t.tipos, t.duasFormas ?? []) } : {}),
    ...(t.palco ? { palco: t.palco } : {}),
    ...(t.pecas ? { pecas: t.pecas } : {}),
    // (peças, 2026-11-15) pedacos { "<caminho>": { nome, tipo, campo?, apagar?, fala? } }: o que a tela marca com
    //               <Pedaco> (telas/base.tsx) e o editor e `projeto peca …` trocam, removem, movem e redimensionam
    ...(t.pedacos ? { pedacos: t.pedacos } : {}),
    // (peças) os tipos dos campos que uma peça mostra: a troca escreve o campo só quando ele aceita aquilo (um
    //               texto num campo `texto`, uma imagem num `midia`, um ícone numa `opcao` que o tem); o `marca` do
    //               destaque é `simnao`: uma imagem no lugar dele vai para `pedacos`
    ...(t.pedacos && t.tipos
      ? {
          tiposDasPecas: Object.fromEntries(
            Object.values(t.pedacos)
              .filter(p => p.campo)
              .map(p => [p.campo, tipoDoCampo(t.tipos, p.campo)])
              .filter(([, tipo]) => tipo),
          ),
        }
      : {}),
  };
}

const formatos = {};
for (const id of ["youtube", "reels", "feed", "quadrado"]) {
  formatos[id] = {};
  for (const o of ["deitado", "em_pe"]) {
    const { id: _, ...L } = layoutOf(id, o);
    formatos[id][o] = L;
  }
}
const doc = { alturaPadrao: ALTURA_PADRAO, passagem: PASSAGEM, formatos, telas };
fs.writeFileSync("lugares.json", JSON.stringify(doc, null, 1) + "\n");
console.log(`lugares.json: ${Object.keys(telas).length} telas, ${Object.keys(formatos).length} formatos`);
