// node player.mjs --projeto <dir> --raiz <dir> [--estilo video] [--sem-min]
//
// The editor's player of a project, built as an ENGINE (it runs where every engine runs: the
// executor's sandbox). A static page (player.html + player.js + player.css + the project's fixed
// files: fonts, sound effects) that hosts @remotion/player with the project's own composition and
// speaks the editor's postMessage protocol (the template's src/player.tsx).
//
//   <raiz>/<estilo>/<versao>/player.html      the page a frame of the editor opens
//   <raiz>/<estilo>/atual.json                { versao, caminho, … } of the newest build
//
// Two callers:
// - the STYLE's bundle, from the station's own template (`node scripts/player_build.mjs`, dev and
//   deploy: one bundle serves every order of the style, the data arrives by message);
// - an ORDER's bundle (`projeto tela nova`, 2026-11-10): the order's project, a copy of the template
//   in which the agent wrote a screen of its own (src/telas/<id>). That project is model-written
//   code, and building it RUNS some of it (the Tailwind CLI loads the project's tailwind.config.ts):
//   that is why this is an engine and never a call on the station's own process.
//
// esbuild, the Tailwind CLI and @remotion/player come from the project's node_modules (the runtime
// link). The version is the content: the same code always builds the same folder.
// stdout: NDJSON, like every engine: `andando`, then `ok` { estilo, versao, pasta, pagina, caminho,
// ms, bytes } or `erro` { mensagem } (a screen that does not compile: esbuild's own lines).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

/** The fixed files of a style the composition loads with staticFile(): never an order's media. */
// (2026-11-23) `telas`: what a screen loads besides code (its pictures, a `cena3d` object's `.glb`);
// without it the editor's player asked the API for a file the bundle never carried.
const FIXOS = ['fonts', 'sfx', 'marca', 'telas']

const PAGINA = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>player</title>
<link rel="stylesheet" href="player.css">
<style>html,body,#root{margin:0;width:100%;height:100%;background:transparent;overflow:hidden}</style>
</head>
<body>
<div id="root"></div>
<script>window.remotion_staticBase=new URL("public",location.href).pathname.replace(/\\/$/,"")</script>
<script type="module" src="player.js"></script>
</body>
</html>
`

const files = dir =>
  readdirSync(dir, { withFileTypes: true })
    .flatMap(entry =>
      entry.isDirectory()
        ? files(path.join(dir, entry.name))
        : [path.join(dir, entry.name)]
    )
    .sort()

/**
 * Builds the player of `projeto` (a style's template, or an order's project) into
 * `<raiz>/<estilo>/<versao>/`. Returns where it landed.
 */
export async function buildPlayer({ estilo, projeto, raiz, minify = true }) {
  const started = Date.now()
  const entry = path.join(projeto, 'src', 'player.tsx')

  if (!existsSync(entry)) {
    throw new Error(
      `${projeto} não tem src/player.tsx: o projeto é de antes do editor (o player é o do estilo)`
    )
  }
  if (!existsSync(path.join(projeto, 'node_modules', 'esbuild'))) {
    throw new Error(`${projeto} não tem node_modules (a instalação do estilo)`)
  }

  const require = createRequire(path.join(projeto, 'package.json'))
  const { build } = await import(pathToFileURL(require.resolve('esbuild')).href)
  const base = path.join(raiz, estilo)
  const temp = path.join(base, `.montando-${process.pid}`)

  rmSync(temp, { recursive: true, force: true })
  mkdirSync(temp, { recursive: true })

  try {
    await build({
      entryPoints: [entry],
      absWorkingDir: projeto,
      bundle: true,
      format: 'esm',
      target: 'es2022',
      jsx: 'automatic',
      minify,
      outfile: path.join(temp, 'player.js'),
      loader: { '.css': 'empty', '.jpg': 'empty', '.png': 'empty' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'warning'
    })
    // the template's stylesheet (Tailwind's reset and the classes a screen uses)
    execFileSync(
      path.join(projeto, 'node_modules', '.bin', 'tailwindcss'),
      [
        '-c',
        'tailwind.config.ts',
        '-i',
        'src/styles.css',
        '-o',
        path.join(temp, 'player.css'),
        '--minify'
      ],
      { cwd: projeto, stdio: 'pipe' }
    )
    writeFileSync(path.join(temp, 'player.html'), PAGINA)

    for (const dir of FIXOS) {
      const from = path.join(projeto, 'public', dir)

      if (existsSync(from)) {
        cpSync(from, path.join(temp, 'public', dir), { recursive: true })
      }
    }

    // the version is the content: the same template always builds the same folder
    const hash = createHash('sha256')
    const built = files(temp)

    for (const file of built) {
      hash.update(path.relative(temp, file))
      hash.update(readFileSync(file))
    }

    const versao = hash.digest('hex').slice(0, 12)
    const pasta = path.join(base, versao)
    const bytes = built.reduce((sum, file) => sum + statSync(file).size, 0)

    writeFileSync(
      path.join(temp, 'manifest.json'),
      JSON.stringify(
        {
          estilo,
          versao,
          arquivos: built.map(file => path.relative(temp, file)),
          bytes
        },
        null,
        1
      )
    )
    rmSync(pasta, { recursive: true, force: true })
    renameSync(temp, pasta)

    const result = {
      estilo,
      versao,
      pasta,
      pagina: path.join(pasta, 'player.html'),
      caminho: `${estilo}/${versao}/player.html`,
      ms: Date.now() - started,
      bytes
    }

    writeFileSync(
      path.join(base, 'atual.json'),
      JSON.stringify(result, null, 1)
    )

    return result
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const emit = line => process.stdout.write(JSON.stringify(line) + '\n')
  const { values } = parseArgs({
    options: {
      estilo: { type: 'string', default: 'video' },
      projeto: { type: 'string' },
      raiz: { type: 'string' },
      'sem-min': { type: 'boolean' }
    }
  })

  if (!values.projeto || !values.raiz) {
    emit({
      tipo: 'erro',
      erro: { mensagem: 'uso: player.mjs --projeto <dir> --raiz <dir>' }
    })
    process.exit(1)
  }

  try {
    emit({ tipo: 'andando', pct: 5, detalhe: 'Montando o player' })
    emit({
      tipo: 'ok',
      resultado: await buildPlayer({
        estilo: values.estilo,
        projeto: path.resolve(values.projeto),
        raiz: path.resolve(values.raiz),
        minify: !values['sem-min']
      })
    })
  } catch (error) {
    // esbuild's errors carry the file and the line: what the agent fixes
    const linhas = Array.isArray(error?.errors)
      ? error.errors
          .slice(0, 12)
          .map(
            e =>
              `${e.location ? `${e.location.file}:${e.location.line}: ` : ''}${e.text}`
          )
          .join('\n')
      : String(error?.stderr || error?.message || error)

    emit({ tipo: 'erro', erro: { mensagem: linhas.slice(0, 3000) } })
    process.exit(1)
  }
}
