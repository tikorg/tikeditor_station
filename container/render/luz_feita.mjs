/*
 * THE LIGHT OF A RECORDING MADE BETTER, FOR THE ENGINES (2026-12-11, CONTRATO_PEDIDOS 175; owner: "A IA só pode
 * melhorar a luz, não pode mudar a boca ou mudar o rosto, cenário, etc, apenas a luz").
 *
 * A trecho with `luz` draws the lit file in place of the recording's picture where a stretch of that light covers it
 * (`Midia.luz.feitas`: `{ tipo, de, ate, chave, url? }`, on the FILE's clock; the sound stays the recording's). The
 * page reads each stretch's `url`; the document an engine gets says where the file is in one of two ways:
 *
 * - the stretch's own `url`, a file of this machine (`file://` or an absolute path: "Baixar" downloaded it);
 * - nothing: the file is in the order's folder by its light and stretch (`midias/luz/<mídia>-<tipo>-<ms>-<ms>.mp4`,
 *   the name `projeto luz` gave it: `src/gateway/projeto_luz.ts` `arquivoDaLuz`, the same rule).
 *
 * {@link ligarLuzes} links each file it finds into the bundle's public folder, drops the stretches with no file and
 * says which parts of the lit trechos have none (widened by {@link LUZ_FOLGA} s of the piece on each side, inside
 * the file): the stills draw the recording there, the render lights them ({@link iluminarPedacos}, from the
 * recording's recipe, `Midia.luz.receita`) or refuses past {@link LUZ_NO_RENDER_MAX_S}.
 * Used by `remotion.mjs` and `projeto_quadros.mjs`.
 */

import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { ligar } from './pessoa_recortada.mjs'

const run = promisify(execFile)

/** Where the station keeps a lit stretch in the order's folder (the gateway's `PASTA_DAS_LUZES`). */
export const PASTA_DAS_LUZES = 'midias/luz'
/** s of the piece lit beyond a trecho on each side (the contract's `LUZ.folga`). */
export const LUZ_FOLGA = 2
/** How close the lit stretches have to cover a trecho (s of the file; the contract's `LUZ.margem`). */
export const LUZ_MARGEM = 0.02
/** A render lights at most this many seconds of recording itself (4 to 6 s of machine each on 2 CPUs, up to 9 on the Mac): more = refused. */
export const LUZ_NO_RENDER_MAX_S = 120

const TIPOS = ['gratis', 'ia']

/** A lit stretch's file name (`arquivoDaLuz` of the gateway, the same rule). */
export const nomeDaLuz = (midia, tipo, de, ate) =>
  `${String(midia).replace(/[^\w.-]/g, '_')}-${tipo}-${Math.round(de * 1000)}-${Math.round(ate * 1000)}.mp4`

const num = v => typeof v === 'number' && Number.isFinite(v)
const r3 = v => Math.round(v * 1000) / 1000

/** The trechos with a light, on the FILE's clock: `{ midia, tipo, de, ate, velocidade }`. */
export function pedacosDaLuz(document) {
  const peca = document?.peca
  const midias = document?.midias ?? {}

  if (peca?.tipo !== 'video' || !Array.isArray(peca?.trechos)) return []

  return peca.trechos.flatMap(t => {
    const v = num(t?.velocidade) && t.velocidade > 0 ? t.velocidade : 1

    return TIPOS.includes(t?.luz) &&
      t.midia &&
      midias[t.midia]?.tipo === 'video' &&
      num(t.de) &&
      num(t.ate) &&
      t.ate > t.de
      ? [{ midia: t.midia, tipo: t.luz, de: t.de, ate: t.ate, velocidade: v }]
      : []
  })
}

/** The parts of a stretch no lit stretch of its light covers (the lit ones joined). */
export function faltasDe(feitas, p) {
  const daLuz = (feitas ?? [])
    .filter(f => f?.tipo === p.tipo && num(f.de) && num(f.ate))
    .sort((a, b) => a.de - b.de)
  const faltam = []
  let desde = p.de

  for (const f of daLuz) {
    if (f.ate <= desde + LUZ_MARGEM) continue
    if (f.de > p.ate - LUZ_MARGEM) break
    if (f.de > desde + LUZ_MARGEM) faltam.push({ de: desde, ate: f.de })

    desde = Math.max(desde, f.ate)
  }

  if (desde < p.ate - LUZ_MARGEM) faltam.push({ de: desde, ate: p.ate })

  return faltam
}

/** A file of this machine named by a `url`, or null. */
const local = url =>
  typeof url !== 'string'
    ? null
    : url.startsWith('file://')
      ? fileURLToPath(url)
      : path.isAbsolute(url)
        ? url
        : null

/** A lit stretch's file on this machine: its own `url` when it is one, else the order's folder by its stretch. */
const arquivoDaFeita = (midia, feita, raiz) => {
  const dele = local(feita.url)

  if (dele) return existsSync(dele) ? dele : null
  if (!raiz) return null

  const naPasta = path.join(
    raiz,
    PASTA_DAS_LUZES,
    nomeDaLuz(midia, feita.tipo, feita.de, feita.ate)
  )

  return existsSync(naPasta) ? naPasta : null
}

/**
 * Each media's lit stretches with a file linked into `publica` (the bundle's `public/`) under `pasta`, its `url` the
 * path the page loads; the stretches with no file left out. `raiz`: the order's folder (null: only a stretch's own
 * `url`). Answers `{ midias, faltam }`: the new media, and the parts of the lit trechos no stretch covers, already
 * widened by the folga (one per part, overlapping ones of the same recording and light joined).
 */
export function ligarLuzes(document, { raiz, publica, pasta }) {
  const midias = { ...(document?.midias ?? {}) }

  for (const [id, midia] of Object.entries(midias)) {
    if (!Array.isArray(midia?.luz?.feitas)) continue

    const ligadas = []

    for (const f of midia.luz.feitas) {
      if (!f || !TIPOS.includes(f.tipo) || !num(f.de) || !num(f.ate)) continue
      if (!(f.ate > f.de)) continue

      // a link of the web (an API document played as it is) is the page's to fetch; a path the bundle already
      // serves stays as it is
      if (
        typeof f.url === 'string' &&
        (/^https?:\/\//i.test(f.url) ||
          (f.url &&
            !/^[a-z][a-z0-9+.-]*:/i.test(f.url) &&
            !path.isAbsolute(f.url) &&
            existsSync(path.join(publica, f.url))))
      ) {
        ligadas.push(f)
        continue
      }

      const origem = arquivoDaFeita(id, f, raiz)

      if (!origem) continue

      const rel = `${pasta}/${nomeDaLuz(id, f.tipo, f.de, f.ate)}`

      ligar(origem, path.join(publica, rel))
      ligadas.push({ tipo: f.tipo, de: f.de, ate: f.ate, url: rel })
    }

    midias[id] = { ...midia, luz: { ...midia.luz, feitas: ligadas } }
  }

  const faltam = []

  for (const p of pedacosDaLuz({ ...document, midias })) {
    const folga = LUZ_FOLGA * p.velocidade
    const duracao = midias[p.midia]?.duracao

    for (const falta of faltasDe(midias[p.midia]?.luz?.feitas, p)) {
      const de = r3(Math.max(0, falta.de - folga))
      const ate = r3(
        num(duracao) ? Math.min(duracao, falta.ate + folga) : falta.ate + folga
      )
      const junto = faltam.find(
        f =>
          f.midia === p.midia && f.tipo === p.tipo && de <= f.ate && ate >= f.de
      )

      if (junto) {
        junto.de = Math.min(junto.de, de)
        junto.ate = Math.max(junto.ate, ate)
      } else faltam.push({ midia: p.midia, tipo: p.tipo, de, ate })
    }
  }

  return { midias, faltam }
}

/** The seconds of recording the stretches add up to. */
export const segundosDe = faltam =>
  faltam.reduce((soma, f) => soma + (f.ate - f.de), 0)

/** The recipe's file of a media on this machine (`Midia.luz.receita`: "Baixar" downloaded it), or null. */
export const receitaDe = midia => {
  const arquivo = local(midia?.luz?.receita?.url)

  return arquivo && existsSync(arquivo) ? arquivo : null
}

/**
 * The stretches of one recording and one light lit (`luz aplicar --trechos`, the order image's Python: one process,
 * the person's model loaded once) into `pasta`, each named by the stretch really lit. Answers
 * `[{ de, ate, arquivo }]` or throws with the tool's last line.
 */
export async function iluminarPedacos(
  gravacao,
  receita,
  tipo,
  pedacos,
  pasta,
  signal
) {
  mkdirSync(pasta, { recursive: true })

  const provisoria = path.join(
    pasta,
    `.luz-${process.pid}-${Date.now().toString(36)}`
  )
  const script = path.join(import.meta.dirname, '..', 'tools', 'luz.py')
  let stdout

  try {
    ;({ stdout } = await run(
      process.env.TIK_PYTHON || 'python3',
      [
        script,
        'aplicar',
        gravacao,
        receita,
        '--tipo',
        tipo,
        '--trechos',
        pedacos.map(p => `${p.de}-${p.ate}`).join(','),
        '--saida',
        provisoria
      ],
      { maxBuffer: 16 * 1024 * 1024, ...(signal ? { signal } : {}) }
    ))
  } catch (error) {
    rmSync(provisoria, { recursive: true, force: true })
    const ultima = String(error?.stderr ?? error?.message ?? error)
      .trim()
      .split('\n')
      .at(-1)

    throw new Error(ultima || 'a luz não rodou')
  }

  const linha = stdout
    .trim()
    .split('\n')
    .filter(l => l.startsWith('{'))
    .at(-1)
  const lidos = linha ? JSON.parse(linha)?.trechos : null
  const feitos = []

  for (const lido of Array.isArray(lidos) ? lidos : []) {
    const gerado =
      num(lido?.de) && num(lido?.ate)
        ? path.join(
            provisoria,
            `${Math.round(lido.de * 1000)}-${Math.round(lido.ate * 1000)}.mp4`
          )
        : null

    if (!gerado || !existsSync(gerado) || !statSync(gerado).size) continue

    const arquivo = path.join(
      pasta,
      nomeDaLuz(pedacos[0].midia, tipo, lido.de, lido.ate)
    )

    renameSync(gerado, arquivo)
    feitos.push({ de: lido.de, ate: lido.ate, arquivo })
  }

  rmSync(provisoria, { recursive: true, force: true })

  if (feitos.length !== pedacos.length)
    throw new Error('a luz não escreveu todos os trechos')

  return feitos
}

/**
 * The refusal of a render whose missing light passes {@link LUZ_NO_RENDER_MAX_S}: the agent's sentence (with the
 * command) as `mensagem`, and for the person in the editor a code and the seconds (the panel says it in its words
 * and language: "a luz melhorada em X s passa do que dá para preparar agora…").
 */
export const recusaDaLuz = faltam => {
  const segundos = Math.round(segundosDe(faltam))

  return {
    codigo: 'E_LUZ_LONGA',
    segundos,
    mensagem: `faltam ${segundos} s de luz (${faltam
      .map(f => `"${f.midia}" de ${f.de.toFixed(1)} a ${f.ate.toFixed(1)} s`)
      .join(
        '; '
      )}): passa dos ${LUZ_NO_RENDER_MAX_S} s que o render ilumina sozinho. Ilumine os trechos com projeto luz <trecho…> gratis|ia (a estação ilumina o que falta) ou tire a luz de alguns`
  }
}
