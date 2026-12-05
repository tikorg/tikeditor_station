// The ONE place that says how the station opens Chrome (K6, 2026-11-13).
//
// A slide is drawn by three programs: `slides_medir.mjs` measures its text (where a line breaks, how
// tall a block is), `html.mjs` draws the file the customer downloads, and Remotion draws the same slide
// inside a video (and the frames of `frame`). Each opened Chrome with its own list of options, and one
// of them changes every letter on Linux: `--font-render-hinting=none`. Remotion passes it
// (@remotion/renderer's open-browser.js); `html.mjs` and `slides_medir.mjs` did not, so on the
// production platform (linux/amd64) the "Baixar" of a slide came out with other letters than the same
// slide in a video (28.679 pixels of one slide, seen inside the order image on 2026-11-13). On macOS
// the option does nothing, which is why the dev Mac never showed it.
//
// The rule: what MEASURES a text and what DRAWS it open Chrome with the same DESENHO options, or a
// line breaks in one place in the measure and in another in the drawing. Every engine that starts
// Chrome itself takes its arguments from `chromeArgs`; the ones that open it through Remotion get the
// same options from Remotion, and tests/chrome_opcoes.test.ts fails if Remotion ever stops passing one.

import { existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

/** What changes how a letter is measured and drawn. Remotion's own launch has every one of these. */
export const DESENHO = Object.freeze(['--font-render-hinting=none'])

/** What a container needs (no user namespace for the sandbox, a small /dev/shm). */
const LINUX = Object.freeze([
  '--no-sandbox',
  '--no-zygote',
  '--disable-dev-shm-usage'
])

/**
 * The arguments of a Chrome an engine starts itself and drives over the DevTools pipe (fd 3 and 4).
 * `fotografa`: the engine takes screenshots (every compositor stage runs before a frame is drawn).
 */
export function chromeArgs({
  profile,
  fotografa = false,
  platform = process.platform,
  // (desktop) inside the agent's lock Chrome's own sandbox cannot open (the lock is the sandbox); Remotion
  // already passes --no-sandbox on every system (@remotion/renderer's open-browser.js)
  semSandbox = process.env.TIK_CHROME_SEM_SANDBOX === 'true'
}) {
  return [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    ...DESENHO,
    ...(fotografa ? ['--run-all-compositor-stages-before-draw'] : []),
    '--remote-debugging-pipe',
    `--user-data-dir=${profile}`,
    ...(platform === 'linux' ? LINUX : []),
    ...(semSandbox && platform !== 'linux' ? ['--no-sandbox'] : []),
    'about:blank'
  ]
}

/**
 * Remotion's chrome-headless-shell (the same binary the videos render with): `given` (--chrome or
 * TIK_CHROME), else the one inside `node_modules/.remotion` of the first of `dirs` that has it
 * (`chrome-headless-shell.exe` on Windows, where Remotion downloads `win64/…`: the desktop station;
 * `headless_shell` on Linux arm64 and Amazon Linux 2023, where Remotion downloads its own build:
 * `BrowserFetcher.js` of @remotion/renderer 4.0.532).
 */
const CHROME_NAMES = [
  'chrome-headless-shell',
  'chrome-headless-shell.exe',
  'headless_shell'
]

export function findChrome(given, dirs) {
  if (given) return given

  const stack = dirs
    .filter(Boolean)
    .map(dir =>
      path.join(dir, 'node_modules', '.remotion', 'chrome-headless-shell')
    )
    .filter(root => existsSync(root))
    .map(root => [root, 0])
    .reverse()

  while (stack.length) {
    const [dir, depth] = stack.pop()

    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name)
      const stat = statSync(full)

      if (stat.isFile() && CHROME_NAMES.includes(name)) return full
      if (stat.isDirectory() && depth < 4) stack.push([full, depth + 1])
    }
  }

  return null
}
