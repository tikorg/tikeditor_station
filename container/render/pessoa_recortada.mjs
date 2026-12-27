/*
 * THE PERSON CUT OUT OF A RECORDING, FOR THE ENGINES (2026-12-08, dynamic edit, CONTRATO_PEDIDOS 151).
 *
 * A `pessoas` block of a video piece draws only where the recording under it has its person cut
 * (`Midia.pessoaRecortada`: `{ de, ate, chave, url? }`, on the FILE's clock). The page reads each cut's `url`;
 * the document an engine gets says where the file is in one of two ways:
 *
 * - the cut's own `url`, a file of this machine (`file://` or an absolute path: "Baixar" downloaded it);
 * - nothing: the file is in the order's folder by its stretch (`midias/recortes/<mídia>-<ms>-<ms>.mp4`, the name
 *   `projeto pessoa por` gave it: `src/gateway/projeto_pessoa.ts` `arquivoDoRecorte`, the same rule).
 *
 * {@link ligarRecortes} links each file it finds into the bundle's public folder (the page loads only what its
 * server serves), drops the cuts with no file and says which stretches under a block have none
 * ({@link pedacosDaPeca}, widened by {@link PESSOA_FOLGA} s of the piece on each side, inside the file): the
 * stills draw without them, the render cuts them ({@link recortarPedaco}) or refuses.
 * Used by `remotion.mjs` and `projeto_quadros.mjs`.
 */

import { execFile } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  renameSync,
  rmSync,
  statSync
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)

/** Where the station keeps a cut in the order's folder (the gateway's `PASTA_DOS_RECORTES`). */
export const PASTA_DOS_RECORTES = 'midias/recortes'
/** s of the piece cut beyond a block on each side (the contract's `PESSOA.folga`). */
export const PESSOA_FOLGA = 2
/** How close a cut has to cover a stretch (s of the file; the page's `PESSOA.margem`). */
export const PESSOA_MARGEM = 0.02
/** A render cuts at most this many seconds of recording itself (~17 s of machine each on 2 CPUs): more = refused. */
export const RECORTE_NO_RENDER_MAX_S = 60

/** The screens that redraw the person (`"recorta": true` in their tela.json; a test keeps the two equal). */
export const TELAS_QUE_RECORTAM = new Set(['pessoa_viva'])

/** A cut's file name by its stretch (`arquivoDoRecorte` of the gateway, the same rule). */
export const nomeDoRecorte = (midia, de, ate) =>
  `${String(midia).replace(/[^\w.-]/g, '_')}-${Math.round(de * 1000)}-${Math.round(ate * 1000)}.mp4`

const num = v => typeof v === 'number' && Number.isFinite(v)
const r3 = v => Math.round(v * 1000) / 1000

/**
 * The stretches of each recording under the piece's person blocks that are on (`off` left out), on the FILE's
 * clock: `{ midia, de, ate, velocidade }`. The piece's clock is the trechos one after the other, each
 * `(ate − de) / velocidade` long (the station's `faixas`).
 */
export function pedacosDaPeca(document) {
  const peca = document?.peca
  const midias = document?.midias ?? {}
  const blocos = [
    ...(Array.isArray(peca?.pessoas) ? peca.pessoas : []),
    // a card whose screen redraws the person needs the same cut a block does
    ...(Array.isArray(peca?.cartoes) ? peca.cartoes : []).filter(c =>
      TELAS_QUE_RECORTAM.has(c?.tela)
    )
  ].filter(b => b && !b.off && num(b.em) && num(b.ate) && b.ate > b.em)

  if (!blocos.length || !Array.isArray(peca?.trechos)) return []

  const pedacos = []
  let em = 0

  for (const t of peca.trechos) {
    const v = num(t?.velocidade) && t.velocidade > 0 ? t.velocidade : 1
    const dura = num(t?.de) && num(t?.ate) ? (t.ate - t.de) / v : 0
    const fim = em + dura

    if (dura > 0 && t.midia && midias[t.midia]?.tipo === 'video')
      for (const b of blocos) {
        const a = Math.max(b.em, em)
        const z = Math.min(b.ate, fim)

        if (z > a + 1e-6)
          pedacos.push({
            midia: t.midia,
            de: r3(t.de + (a - em) * v),
            ate: r3(t.de + (z - em) * v),
            velocidade: v
          })
      }

    em = fim
  }

  return pedacos
}

/** A cut's file on this machine: its own `url` when it is one, else the order's folder by its stretch. */
const arquivoDoRecorte = (midia, recorte, raiz) => {
  const url = typeof recorte.url === 'string' ? recorte.url : ''
  const local = url.startsWith('file://')
    ? fileURLToPath(url)
    : path.isAbsolute(url)
      ? url
      : null

  if (local) return existsSync(local) ? local : null
  if (!raiz) return null

  const naPasta = path.join(
    raiz,
    PASTA_DOS_RECORTES,
    nomeDoRecorte(midia, recorte.de, recorte.ate)
  )

  return existsSync(naPasta) ? naPasta : null
}

/** A file into the bundle's public folder: a link on the same disk, else a copy. */
export const ligar = (origem, destino) => {
  mkdirSync(path.dirname(destino), { recursive: true })
  rmSync(destino, { force: true })

  try {
    linkSync(origem, destino)
  } catch {
    copyFileSync(origem, destino)
  }
}

/**
 * Each media's cuts with a file linked into `publica` (the bundle's `public/`) under `pasta`, its `url` the path
 * the page loads; the cuts with no file left out. `raiz`: the order's folder (null: only a cut's own `url`).
 * Answers `{ midias, faltam }`: the new media, and the stretches under a block no cut covers, already widened by
 * the folga (one per stretch, overlapping ones of the same recording joined).
 */
export function ligarRecortes(document, { raiz, publica, pasta }) {
  const midias = { ...(document?.midias ?? {}) }

  for (const [id, midia] of Object.entries(midias)) {
    if (!Array.isArray(midia?.pessoaRecortada)) continue

    const ligados = []

    for (const r of midia.pessoaRecortada) {
      if (!r || !num(r.de) || !num(r.ate) || !(r.ate > r.de)) continue

      // a link of the web (an API document played as it is) is the page's to fetch; a path the bundle already
      // serves (a file of the project's public/, like a media's relative `url`) stays as it is
      if (
        typeof r.url === 'string' &&
        (/^https?:\/\//i.test(r.url) ||
          (r.url &&
            !/^[a-z][a-z0-9+.-]*:/i.test(r.url) &&
            !path.isAbsolute(r.url) &&
            existsSync(path.join(publica, r.url))))
      ) {
        ligados.push(r)
        continue
      }

      const origem = arquivoDoRecorte(id, r, raiz)

      if (!origem) continue

      const rel = `${pasta}/${nomeDoRecorte(id, r.de, r.ate)}`

      ligar(origem, path.join(publica, rel))
      ligados.push({ de: r.de, ate: r.ate, url: rel })
    }

    midias[id] = { ...midia, pessoaRecortada: ligados }
  }

  const faltam = []

  for (const p of pedacosDaPeca({ ...document, midias })) {
    const cobre = (midias[p.midia]?.pessoaRecortada ?? []).some(
      r => r.de <= p.de + PESSOA_MARGEM && r.ate >= p.ate - PESSOA_MARGEM
    )

    if (cobre) continue

    const folga = PESSOA_FOLGA * p.velocidade
    const duracao = midias[p.midia]?.duracao
    const de = r3(Math.max(0, p.de - folga))
    const ate = r3(
      num(duracao) ? Math.min(duracao, p.ate + folga) : p.ate + folga
    )
    const junto = faltam.find(
      f => f.midia === p.midia && de <= f.ate && ate >= f.de
    )

    if (junto) {
      junto.de = Math.min(junto.de, de)
      junto.ate = Math.max(junto.ate, ate)
    } else faltam.push({ midia: p.midia, de, ate })
  }

  return { midias, faltam }
}

/** The seconds of recording the stretches add up to. */
export const segundosDe = faltam =>
  faltam.reduce((soma, f) => soma + (f.ate - f.de), 0)

/**
 * The person of one stretch cut (`recortar --pessoa`, the order image's Python) into `pasta`, named by the stretch
 * the tool really cut (on the frame grid). Answers `{ de, ate, arquivo }` or throws with the tool's last line.
 */
export async function recortarPedaco(gravacao, pedaco, pasta, signal) {
  mkdirSync(pasta, { recursive: true })

  const provisorio = path.join(
    pasta,
    `.${nomeDoRecorte(pedaco.midia, pedaco.de, pedaco.ate)}`
  )
  const script = path.join(import.meta.dirname, '..', 'tools', 'recortar.py')
  let stdout

  try {
    ;({ stdout } = await run(
      process.env.TIK_PYTHON || 'python3',
      [
        script,
        gravacao,
        '--pessoa',
        '--de',
        String(pedaco.de),
        '--ate',
        String(pedaco.ate),
        '--saida',
        provisorio
      ],
      { maxBuffer: 16 * 1024 * 1024, ...(signal ? { signal } : {}) }
    ))
  } catch (error) {
    rmSync(provisorio, { force: true })
    const ultima = String(error?.stderr ?? error?.message ?? error)
      .trim()
      .split('\n')
      .at(-1)

    throw new Error(ultima || 'o recorte não rodou')
  }

  const linha = stdout
    .trim()
    .split('\n')
    .filter(l => l.startsWith('{'))
    .at(-1)
  const lido = linha ? JSON.parse(linha) : null

  if (
    !num(lido?.de) ||
    !num(lido?.ate) ||
    !existsSync(provisorio) ||
    !statSync(provisorio).size
  ) {
    rmSync(provisorio, { force: true })
    throw new Error('o recorte não escreveu o arquivo')
  }

  const arquivo = path.join(
    pasta,
    nomeDoRecorte(pedaco.midia, lido.de, lido.ate)
  )

  renameSync(provisorio, arquivo)

  return { de: lido.de, ate: lido.ate, arquivo }
}

/**
 * The refusal of a render whose missing cuts pass {@link RECORTE_NO_RENDER_MAX_S}: the agent's sentence (with the
 * command) as `mensagem`, and for the person in the editor a code and the seconds (the panel says it in its words
 * and language: "o efeito da pessoa em X s passa do que dá pra preparar agora…").
 */
export const recusaDaPessoa = faltam => {
  const segundos = Math.round(segundosDe(faltam))

  return {
    codigo: 'E_PESSOA_LONGA',
    segundos,
    mensagem: `faltam ${segundos} s de recorte da pessoa (${faltam
      .map(f => `"${f.midia}" de ${f.de.toFixed(1)} a ${f.ate.toFixed(1)} s`)
      .join(
        '; '
      )}): passa dos ${RECORTE_NO_RENDER_MAX_S} s que o render recorta sozinho. Mude cada bloco da pessoa com projeto mudar <bloco> (a estação recorta o que falta) ou encurte os blocos`
  }
}
