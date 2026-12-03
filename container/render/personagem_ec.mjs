// The character of a `personagem` card, drawn by EffectCraft (2026-11-23, owner: "o mascote sim" after
// seeing the cat fold by its own drawing; the stage's engine keeps the preview, this is the final picture).
//
//   node personagem_ec.mjs --projeto <template dir> --dados <doc.json> --raiz <dir> --saida <dir>
//                          [--cartao <id>] [--lado 1024] [--formato webm|png] [--so-cena]
//
// What it does: reads the card as the stage reads it (the SAME sums: `lugar.ts`, `movimentos.ts`, bundled
// from the project with its own esbuild), and writes an EffectCraft scene in which
//
// - every pose is a layer that exists only while it is the frame's pose (one layer per stretch);
// - the body of every frame is BAKED from `corpo()` (position, scale, turn, lean), one key per frame: the
//   final picture's body is the preview's body, so swapping one for the other moves nothing but the folds;
// - a pose that says `pontos` gets puppet pins, and each loose pin moves by `soltas.ts` (it trails the body
//   and opens in a spin). Nobody animates a pin. A pose with no `pontos` is a plain layer;
// - ONLY the character is drawn, on a transparent ground: the shadow, the effects and what is behind stay
//   with the stage's engine, which draws this film where it drew the pose.
//
// The EffectCraft binary: TIK_EFFECTCRAFT, else where the order image has it (the launch front's Dockerfile
// step, the same as filmar.mjs). The version this was written against is 0.24.1.
//
// stdout: JSON lines, the last one `ok` { cena, pinos, filme?, quadros, fps, lado, ms } or `erro`.
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  closeSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    projeto: { type: 'string' },
    dados: { type: 'string' },
    raiz: { type: 'string' },
    saida: { type: 'string' },
    cartao: { type: 'string' },
    lado: { type: 'string', default: '1024' },
    formato: { type: 'string', default: 'webm' },
    'so-cena': { type: 'boolean', default: false },
    // only answers whether this machine can draw the film (the binary is there): `ok` or `erro`
    conferir: { type: 'boolean', default: false }
  }
})

// the same name and place the launch film's engine uses (container/render/filmar.mjs, the order image)
const EC =
  process.env.TIK_EFFECTCRAFT ||
  '/opt/tikeditor/runtime/effectcraft/bin/effectcraft-cli'
const diz = (tipo, corpo) => console.log(JSON.stringify({ tipo, ...corpo }))
const fail = mensagem => {
  diz('erro', { erro: { mensagem } })
  process.exit(1)
}

if (values.conferir) {
  if (!existsSync(EC)) fail(`a effectcraft-cli não está em ${EC}`)
  diz('ok', { resultado: { cli: EC } })
  process.exit(0)
}

if (!values.projeto || !values.dados || !values.saida)
  fail(
    'uso: personagem_ec.mjs --projeto <dir> --dados <doc.json> --saida <dir> [--raiz <dir>] [--cartao <id>]'
  )

const projeto = path.resolve(values.projeto)
const raiz = path.resolve(values.raiz ?? '.')
const saida = path.resolve(values.saida)
const LADO_SAIDA = Number(values.lado)
const inicio = Date.now()

// (before any work: a station without the binary answers at once, and the piece renders as it always did)
if (!values['so-cena'] && !existsSync(EC))
  fail(`a effectcraft-cli não está em ${EC}`)

mkdirSync(saida, { recursive: true })

// --- the stage's own sums, bundled from the project -------------------------------------------------
const require = createRequire(path.join(projeto, 'package.json'))
const { build } = await import(pathToFileURL(require.resolve('esbuild')).href)
const contas = path.join(saida, 'contas.mjs')

await build({
  stdin: {
    contents: `export { lugares, poseNo, LADO } from './lugar'
export { corpo, wrap } from './movimentos'
export { desvios } from './soltas'`,
    resolveDir: path.join(projeto, 'src/telas/personagem'),
    loader: 'ts'
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: contas,
  logLevel: 'silent'
})

const { lugares, poseNo, LADO, corpo, wrap, desvios } = await import(
  pathToFileURL(contas).href
)
// the film's frames per second, read from the theme (which imports React: never bundled here)
const FPS = Number(
  /export const FPS = (\d+)/.exec(
    readFileSync(path.join(projeto, 'src/theme.ts'), 'utf8')
  )?.[1]
)

if (!FPS) fail('não achei o FPS do template (src/theme.ts)')

// --- the card ----------------------------------------------------------------------------------------
const { default: doc } = await import(
  pathToFileURL(path.resolve(values.dados)).href,
  { with: { type: 'json' } }
)
const cartao = doc.peca.cartoes.find(
  c => c.tela === 'personagem' && (!values.cartao || c.id === values.cartao)
)

if (!cartao) fail('nenhum cartão de personagem neste documento')

const campos = cartao.campos
const { poses } = campos
const centro = campos.centro ?? 256
const pe = campos.pe ?? 470
const altura = campos.altura ?? 400
const pulo = campos.pulo ?? 60

if (!poses?.base) fail('o cartão não tem a pose base')

/** A PNG's size, from its header (the stage reads it from the loaded image). */
function tamanhoDoPng(arquivo) {
  const fd = openSync(arquivo, 'r')
  const b = Buffer.alloc(24)

  readSync(fd, b, 0, 24, 0)
  closeSync(fd)
  if (b.toString('latin1', 1, 4) !== 'PNG')
    fail(`a pose não é um PNG: ${arquivo}`)

  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
}

const arquivos = {}
const tamanhos = {}

for (const [nome, pose] of Object.entries(poses)) {
  const url = doc.midias?.[pose.midia]?.url

  if (typeof url !== 'string')
    fail(`a pose ${nome} não tem arquivo (mídia ${pose.midia})`)
  arquivos[nome] = path.isAbsolute(url) ? url : path.join(raiz, url)
  if (!existsSync(arquivos[nome]))
    fail(`o arquivo da pose ${nome} não existe: ${arquivos[nome]}`)
  tamanhos[nome] = tamanhoDoPng(arquivos[nome])
}

// `resto`: the pose's loose pieces as a picture of the pose's size (`pontos.py resto`), a path under --raiz
const restos = {}

for (const [nome, pose] of Object.entries(poses)) {
  if (typeof pose.resto !== 'string') continue
  restos[nome] = path.isAbsolute(pose.resto)
    ? pose.resto
    : path.join(raiz, pose.resto)
  if (!existsSync(restos[nome]))
    fail(`o arquivo do resto da pose ${nome} não existe: ${restos[nome]}`)
}

const n = Math.max(1, Math.round((cartao.ate - cartao.em) * FPS))
const q = t => (t - cartao.em) * FPS
const trocas = (campos.trocas ?? [])
  .filter(t => t && poses[t.pose])
  .map(t => ({ de: Math.round(q(t.em)), pose: t.pose }))
  .sort((a, b) => a.de - b.de)
const movimentos = (campos.movimentos ?? []).map(m => ({
  ...m,
  de: q(m.em),
  ate: q(m.ate)
}))
const onde = lugares(poses, tamanhos, { x: centro, pe, altura })
const K = LADO_SAIDA / LADO

// the stretches: from each change of pose to the next (before the first one, the loop's last pose)
const cortes = [
  ...new Set([0, ...trocas.map(t => t.de).filter(f => f > 0 && f < n), n])
].sort((a, b) => a - b)
const trechos = cortes
  .slice(0, -1)
  .map((de, i) => ({ de, ate: cortes[i + 1], pose: poseNo(trocas, de) }))

const inclina = quadro => poses[poseNo(trocas, wrap(quadro, n))]?.inclina ?? 0
const n3 = x => Number(x.toFixed(3))

// --- the scene ---------------------------------------------------------------------------------------
const linhas = [
  `// gerado por container/render/personagem_ec.mjs: não editar à mão`,
  `var comp = app.project.items.addComp("Personagem", ${LADO_SAIDA}, ${LADO_SAIDA}, 1, ${n3(n / FPS)}, ${FPS});`,
  `function tr(l, nome) { return l.property("ADBE Transform Group").property(nome); }`,
  `var arquivos = {};`
]
const pinos = []

trechos.forEach((trecho, i) => {
  const lugar = onde[trecho.pose]
  const m = tamanhos[trecho.pose]
  const s = lugar.w / m.w
  const camada = `p${i}`
  const pos = []
  const esc = []
  const rot = []

  // the frame after the last one too: the layer ends there, but the last frame's blur looks ahead
  for (let f = trecho.de; f <= trecho.ate; f++) {
    const c = corpo(movimentos, wrap(f, n), pulo)
    const lean = (inclina(f - 1) + inclina(f - 3)) / 2
    const t = n3(f / FPS)

    pos.push(`[${t},[${n3((centro + c.x) * K)},${n3((pe + c.y) * K)}]]`)
    esc.push(
      `[${t},[${n3(s * K * 100 * c.sx * c.vira)},${n3(s * K * 100 * c.sy)}]]`
    )
    rot.push(`[${t},${n3(c.rot + lean)}]`)
  }

  // one layer of the stretch: the pose's file moving as the body does (the pivot is the feet, as on the stage)
  const camadaDe = (arquivo, nome) =>
    linhas.push(
      `(function () {`,
      `  var arq = ${JSON.stringify(arquivo)};`,
      `  if (!arquivos[arq]) arquivos[arq] = app.project.importFile(new ImportOptions(new File(arq)));`,
      `  var l = comp.layers.add(arquivos[arq]); l.name = ${JSON.stringify(nome)};`,
      `  l.inPoint = ${n3(trecho.de / FPS)}; l.outPoint = ${n3(trecho.ate / FPS)}; l.motionBlur = true;`,
      `  tr(l, "ADBE Anchor Point").setValue([${n3((centro - lugar.left) / s)}, ${n3((pe - lugar.top) / s)}]);`,
      `  var k, P = [${pos.join(',')}], E = [${esc.join(',')}], R = [${rot.join(',')}];`,
      `  for (k = 0; k < P.length; k++) { tr(l, "ADBE Position").setValueAtTime(P[k][0], P[k][1]); tr(l, "ADBE Scale").setValueAtTime(E[k][0], E[k][1]); tr(l, "ADBE Rotate Z").setValueAtTime(R[k][0], R[k][1]); }`,
      `})();`
    )

  camadaDe(arquivos[trecho.pose], camada)

  const pontos = poses[trecho.pose].pontos

  if (!Array.isArray(pontos) || !pontos.length) return

  // the puppet keeps only the piece of the layer it is pinned on: the drawing's loose pieces (confetti
  // around the body) come back as a layer of their own, moving with the body and never bent
  if (restos[trecho.pose]) camadaDe(restos[trecho.pose], `${camada}r`)

  pontos.forEach((p, k) => {
    pinos.push({
      command: 'puppet.addPin',
      params: {
        layer: camada,
        position: [p.x, p.y],
        time: n3(trecho.de / FPS),
        ...(k === 0 ? { newMesh: true } : {})
      }
    })
  })
  for (let f = trecho.de; f <= trecho.ate; f++) {
    const d = desvios(
      pontos,
      lugar,
      m.w,
      { centro, pe, altura, pulo },
      movimentos,
      wrap(f, n),
      n
    )

    pontos.forEach((p, k) => {
      if (p.presa) return
      pinos.push({
        command: 'puppet.movePin',
        params: {
          layer: camada,
          pin: `Puppet Pin ${k + 1}`,
          position: [n3(p.x + d[k].dx), n3(p.y + d[k].dy)],
          time: n3(f / FPS)
        }
      })
    })
  }
})

linhas.push(
  `comp.motionBlur = true; try { comp.shutterAngle = 45; } catch (e) {}`,
  `writeLn("ok " + comp.numLayers);`
)

const cena = path.join(saida, 'cena.jsx')
const arquivoDosPinos = path.join(saida, 'pinos.jsonl')

writeFileSync(cena, linhas.join('\n') + '\n')
writeFileSync(
  arquivoDosPinos,
  pinos.map(p => JSON.stringify(p)).join('\n') + (pinos.length ? '\n' : '')
)

const resultado = {
  cena,
  pinos: pinos.length,
  trechos: trechos.length,
  quadros: n,
  fps: FPS,
  lado: LADO_SAIDA
}

if (values['so-cena']) {
  diz('ok', { resultado: { ...resultado, ms: Date.now() - inicio } })
  process.exit(0)
}

// --- EffectCraft -------------------------------------------------------------------------------------

const ec = (...args) => {
  try {
    return execFileSync(EC, args, {
      cwd: saida,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe']
    })
  } catch (erro) {
    fail(
      `effectcraft ${args[0]}: ${String(erro.stderr || erro.message).slice(-600)}`
    )
  }
}

const projetoEc = path.join(saida, 'cena.ecproj')

ec('script', cena, '--empty', '--save-as', projetoEc)
diz('andando', { pct: 20, detalhe: 'Cena montada' })
if (pinos.length) {
  const fala = ec(
    'run',
    '--commands',
    arquivoDosPinos,
    '--project',
    projetoEc,
    '--save',
    '--json'
  )

  if (/"error"\s*:/.test(fala))
    fail(`effectcraft run: ${fala.match(/"error"\s*:\s*"[^"]{0,300}/)?.[0]}`)
}
diz('andando', { pct: 40, detalhe: 'Pontos postos' })

const renderDesde = Date.now()
let filme

if (values.formato === 'png') {
  filme = path.join(saida, 'quadros')
  mkdirSync(filme, { recursive: true })
  ec(
    'render',
    '--project',
    projetoEc,
    '--comp',
    'Personagem',
    '--out',
    path.join(filme, 'q_[#####].png'),
    '--format',
    'png',
    '--channels',
    'rgba'
  )
} else {
  filme = path.join(saida, 'personagem.webm')
  ec(
    'render',
    '--project',
    projetoEc,
    '--comp',
    'Personagem',
    '--out',
    filme,
    '--format',
    'webm',
    '--channels',
    'rgba'
  )
}

diz('ok', {
  resultado: {
    ...resultado,
    filme,
    render_ms: Date.now() - renderDesde,
    ms: Date.now() - inicio,
    maquina: `${os.platform()} ${os.cpus().length} cpu`
  }
})
