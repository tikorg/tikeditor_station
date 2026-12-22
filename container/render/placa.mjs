// What draws the 3D of a video (`cena3d`, and any screen of a card that draws with WebGL): the computer's graphics card when there is one, the processor when not.
//
// The card changes ONLY the speed (2026-12-17, the same scene with the whole finish, 1080×1920): 3,5 s a frame by
// software (SwiftShader, 4 CPUs) against 0,05 to 0,15 s on an RTX 4060, the same picture. It is used only on the
// customer's own Windows (the desktop app's station): the order image (Linux, WSL included) has no card inside, and
// macOS was never measured. There is no switch: the browser itself is asked, once per call, which card it draws
// with; no answer, a wrong one or Windows' own software driver = the processor, exactly as before.
//
// A render never fails because of the card: `semPlacaDeNovo` runs the same engine again by software when one that
// was on the card fails (a driver that resets in the middle included: the screen says the drawing was lost).

import { execFile, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { findChrome } from './chrome.mjs'

const SOFTWARE = { chromiumOptions: { gl: 'swangle' } }
const PLACA = { chromiumOptions: { gl: 'angle' } }
const PERGUNTA_MS = 15_000
/**
 * How the call started, for a second try equal to the first: the engines `chdir` into the project (the call's paths
 * may be relative) and point the system's temporary folder at one of their own (`pacote.mjs`), gone by then.
 */
const INICIO = { cwd: process.cwd(), env: { ...process.env } }

/** What a screen's own file imports when it draws with WebGL: the library, or the template's 3D stage and its parts. */
const DE_3D =
  /from\s*['"](?:three(?:\/[^'"]*)?|(?:\.\.?\/)+(?:palco|pecas)_3d)['"]/

/** The screens a document's cards name (`tela`), wherever they are in it. */
function telasDitas(valor, achadas = new Set()) {
  if (Array.isArray(valor)) for (const v of valor) telasDitas(v, achadas)
  else if (valor && typeof valor === 'object')
    for (const [k, v] of Object.entries(valor))
      if (k === 'tela' && typeof v === 'string') achadas.add(v)
      else telasDitas(v, achadas)

  return achadas
}

/**
 * (2026-12-21) True when this document draws in 3D: the project has the `cena3d` screen (as since 2026-11-21), or a
 * card of the document names a screen whose own files draw with WebGL. The template's 3D parts are in every project,
 * so their being there says nothing.
 */
export function desenhaEm3d(project, documento) {
  const telas = path.join(project, 'src', 'telas')

  if (existsSync(path.join(telas, 'cena3d', 'index.tsx'))) return true

  return [...telasDitas(documento?.peca)].some(nome => {
    if (!/^[\w-]+$/.test(nome)) return false
    try {
      return readdirSync(path.join(telas, nome))
        .filter(arquivo => /\.(?:tsx?|m?js)$/.test(arquivo))
        .some(arquivo =>
          DE_3D.test(readFileSync(path.join(telas, nome, arquivo), 'utf8'))
        )
    } catch {
      return false
    }
  })
}

/** The software drivers a browser may answer with: Chrome's own, Windows' and Mesa's. */
const E_SOFTWARE = /swiftshader|basic render|llvmpipe|softpipe|software/i

/** True when `nome` (WebGL's unmasked renderer) is a real card. */
export const ePlaca = nome =>
  typeof nome === 'string' && nome.trim() !== '' && !E_SOFTWARE.test(nome)

const PAGINA =
  'data:text/html,' +
  encodeURIComponent(
    '<body><script>var g=document.createElement("canvas").getContext("webgl2");var e=g&&g.getExtension("WEBGL_debug_renderer_info");document.body.textContent="PLACA["+(g?g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER):"")+"]"</script>'
  )

/** The name of what this Chrome draws WebGL with, or null (no WebGL, no browser, no answer in time). */
function perguntar(chrome) {
  const perfil = mkdtempSync(path.join(os.tmpdir(), 'tik-placa-'))

  return new Promise(resolve => {
    execFile(
      chrome,
      [
        '--headless',
        '--no-sandbox',
        // (the same as Remotion's `gl: 'angle'`)
        '--use-gl=angle',
        '--no-first-run',
        `--user-data-dir=${perfil}`,
        '--dump-dom',
        PAGINA
      ],
      { timeout: PERGUNTA_MS, windowsHide: true },
      (erro, saida) =>
        resolve(
          erro ? null : (/PLACA\[([^\]]*)\]/.exec(String(saida))?.[1] ?? null)
        )
    )
  }).finally(() => {
    try {
      rmSync(perfil, { recursive: true, force: true, maxRetries: 3 })
    } catch {}
  })
}

/**
 * The options a 3D render opens its browser with, and the card's name (`null` = by software).
 * `project`: where the project's `node_modules` (Remotion's browser) is.
 */
export async function desenhoDo3d(
  project,
  {
    plataforma = process.platform,
    pergunta = perguntar,
    env = process.env
  } = {}
) {
  if (plataforma !== 'win32' || env.TIK_SEM_PLACA === 'true')
    return { opcoes: SOFTWARE, placa: null }

  const chrome = findChrome(env.TIK_CHROME, [project])
  const nome = chrome ? await pergunta(chrome).catch(() => null) : null

  return ePlaca(nome)
    ? { opcoes: PLACA, placa: nome }
    : { opcoes: SOFTWARE, placa: null }
}

/**
 * This same engine again, by software, when it failed while drawing on the card: its answer is the call's answer.
 * Never a second time (`TIK_SEM_PLACA`).
 */
export function semPlacaDeNovo() {
  // (Node's own flags too: inside the lock of the Windows app one of them is `--import trava_windows.mjs`, with no
  // which Remotion never closes its browser there)
  const feito = spawnSync(
    process.execPath,
    [...process.execArgv, ...process.argv.slice(1)],
    {
      cwd: INICIO.cwd,
      stdio: 'inherit',
      windowsHide: true,
      env: { ...INICIO.env, TIK_SEM_PLACA: 'true' }
    }
  )

  process.exit(feito.status ?? 1)
}
