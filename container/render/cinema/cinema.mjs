#!/usr/bin/env node
/**
 * `cinema`: a scene the agent writes for Blender (`cena.py`), looked at and filmed.
 *
 *   prova    <cena.py> --segundos 0,1.5,3 | --movimento 2.4   quick stills on ONE sheet (never the final quality)
 *   filmar   <cena.py> --saida <x.mp4> [--so 2.0-3.5]          the film; a frame already drawn of the same scene is kept
 *   conferir <x.mp4>                                           stuck, black and stray frames, and where it jumps
 *
 * Blender runs here when this machine has a GPU that films in a reasonable time; else the station's cloud GPU draws the
 * frames (CONTRATO_PEDIDOS 264) and everything else of the command stays the same.
 *
 * One line of JSON per answer on stdout. Blender's own talk goes to `<trabalho>/blender.log`.
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  appendFileSync
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

import { callTool, toWorkPath } from '../../tools/src/lib.ts'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const FORMATOS = {
  'em-pe': [1080, 1920],
  deitado: [1920, 1080],
  quadrado: [1080, 1080],
  feed: [1080, 1350]
}
const FPS = 24
const sai = o => {
  process.stdout.write(JSON.stringify(o) + '\n')
}
const falha = m => {
  sai({ erro: m })
  process.exit(1)
}

const {
  values: a,
  positionals: [acao, alvo]
} = parseArgs({
  allowPositionals: true,
  options: {
    segundos: { type: 'string' },
    movimento: { type: 'string' },
    saida: { type: 'string' },
    so: { type: 'string' },
    formato: { type: 'string' },
    'sem-fundo': { type: 'boolean' }
  }
})
if (!['prova', 'filmar', 'conferir'].includes(acao) || !alvo)
  falha(
    'uso: cinema prova <cena.py> --segundos 0,1.5,3 | --movimento 2.4 · cinema filmar <cena.py> --saida <x.mp4> [--so 2.0-3.5] · cinema conferir <x.mp4>. Formato: --formato em-pe|deitado|quadrado|feed'
  )
if (!existsSync(alvo)) falha(`não achei ${alvo}`)

// Blender for Windows reached from the WSL takes Windows' own paths
const BLENDER = process.env.TIK_BLENDER ?? 'blender'
const doWindows = process.platform === 'linux' && BLENDER.endsWith('.exe')
const caminho = p =>
  doWindows
    ? execFileSync('wslpath', ['-w', path.resolve(p)])
        .toString()
        .trim()
    : path.resolve(p)
const ff = (args, opt = {}) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], {
    maxBuffer: 1 << 30,
    ...opt
  })
const nome = n => String(n).padStart(5, '0')

/** The scene's files: what its print is made of, and what goes to the cloud GPU. */
function arquivos(cena) {
  const pasta = path.dirname(path.resolve(cena)),
    lista = []
  const anda = d => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((x, y) =>
      x.name < y.name ? -1 : 1
    )) {
      if (e.name.startsWith('.') || e.name === '__pycache__') continue
      const p = path.join(d, e.name)
      if (e.isDirectory()) anda(p)
      else if (/\.(py|png|jpe?g|glb|hdr|exr|json|ttf|otf|webp)$/i.test(e.name))
        lista.push(path.relative(pasta, p))
    }
  }
  anda(pasta)
  return { pasta, lista }
}

/** The scene's own print: its folder's files (the .py, the pictures, the models). */
function marca(cena) {
  const h = createHash('sha256'),
    { pasta, lista } = arquivos(cena)
  for (const rel of lista)
    h.update(rel).update(readFileSync(path.join(pasta, rel)))
  return h.digest('hex').slice(0, 16)
}

/** A film past this on this computer goes to the cloud: its GPU is none, or weak for this scene. */
const MAX_MINUTOS_AQUI = 25
/** Frames of one call to the cloud; a longer film goes on in the next command. */
const MAX_QUADROS_NUVEM = 240
const temNuvem = Boolean(
  process.env.TIK_GATEWAY_URL && process.env.TIK_PEDIDO_TOKEN
)
const temBlender = () =>
  spawnSync(BLENDER, ['--version'], { stdio: 'ignore' }).status === 0
const medida = trabalho => path.join(trabalho, 'medida.json')

/** Here or in the cloud, by what the last still of this scene measured on this computer. */
function naNuvem(trabalho) {
  if (!temNuvem) return false
  if (!temBlender()) return true
  try {
    return JSON.parse(readFileSync(medida(trabalho), 'utf8')).fraca === true
  } catch {
    return false
  }
}

const desenhar = (pedido, trabalho) =>
  naNuvem(trabalho) ? nuvem(pedido, trabalho) : blender(pedido, trabalho)

/** The same request and the same answer as `blender`, on the station's cloud GPU. */
async function nuvem(pedido, trabalho) {
  const { pasta, lista } = arquivos(pedido.cena),
    ida = path.join(trabalho, 'cena.tar'),
    volta = path.join(trabalho, 'quadros.tar'),
    nomes = path.join(trabalho, 'cena.txt'),
    quadros = pedido.quadros.slice(0, MAX_QUADROS_NUVEM)
  let dito = ''
  writeFileSync(nomes, lista.join('\n') + '\n')
  execFileSync('tar', ['-cf', ida, '-C', pasta, '-T', nomes])
  try {
    const r = await callTool(
      'cinema',
      {
        acao: 'desenhar',
        pacote: toWorkPath(ida, process.env),
        cena: path.basename(pedido.cena),
        modo: pedido.modo,
        quadros,
        largura: pedido.largura,
        altura: pedido.altura,
        semFundo: pedido.semFundo,
        saida: toWorkPath(volta, process.env)
      },
      process.env,
      l => {
        if (l.detalhe && l.detalhe !== dito)
          process.stderr.write(`${(dito = l.detalhe)}\n`)
      }
    )
    if (r.saida) execFileSync('tar', ['-xf', volta, '-C', pedido.saida])
    if (!r.feitos)
      return { tempos: [], erro: { mensagem: r.aviso || 'nenhum quadro saiu' } }
    return {
      tempos: r.tempos,
      montada: r.montada,
      aviso: r.aviso,
      naNuvem: true,
      fim: true,
      parou: r.feitos < pedido.quadros.length
    }
  } catch (e) {
    return { tempos: [], erro: { mensagem: e.message } }
  } finally {
    for (const p of [ida, volta, nomes]) rmSync(p, { force: true })
  }
}

function blender(pedido, trabalho) {
  const ped = path.join(trabalho, 'pedido.json'),
    log = path.join(trabalho, 'blender.log')
  writeFileSync(
    ped,
    JSON.stringify({
      ...pedido,
      cena: caminho(pedido.cena),
      saida: caminho(pedido.saida)
    })
  )
  writeFileSync(log, '')
  return new Promise(ok => {
    const p = spawn(
      BLENDER,
      [
        '-b',
        '--factory-startup',
        '--python',
        caminho(path.join(AQUI, 'rodar.py')),
        '--',
        caminho(ped)
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    const r = { tempos: [] }
    let resto = ''
    const le = b => {
      const linhas = (resto + b.toString()).split(/\r?\n/)
      resto = linhas.pop()
      for (const l of linhas) {
        if (!l.startsWith('CINEMA ')) {
          appendFileSync(log, l + '\n')
          continue
        }
        const d = JSON.parse(l.slice(7))
        if (d.tipo === 'montada') r.montada = d
        else if (d.tipo === 'erro') r.erro = d
        else if (d.tipo === 'fim') r.fim = true
        else if (d.tipo === 'quadro') {
          r.tempos.push(d.segundos)
          if (pedido.modo === 'filme' && r.tempos.length % 24 === 0)
            process.stderr.write(
              `quadro ${r.tempos.length} de ${pedido.quadros.length}\n`
            )
        }
      }
    }
    // a film longer than one command may take stops here and goes on in the next call: the frames done are kept
    const prazo =
      pedido.modo === 'filme'
        ? setTimeout(
            () => {
              r.parou = true
              p.kill('SIGKILL')
            },
            Number(process.env.TIK_CINEMA_MINUTOS ?? 9) * 60_000
          )
        : null
    p.stdout.on('data', le)
    p.stderr.on('data', b => appendFileSync(log, b))
    p.on('error', e =>
      ok({ ...r, erro: { mensagem: `o Blender não abriu: ${e.message}` } })
    )
    p.on('close', () => {
      clearTimeout(prazo)
      if (!r.parou && !r.fim && !r.erro)
        r.erro = {
          mensagem:
            'o Blender parou no meio: ' +
            readFileSync(log, 'utf8')
              .trim()
              .split('\n')
              .slice(-6)
              .join(' | ')
              .slice(-700)
        }
      ok(r)
    })
  })
}
const contaErro = e =>
  `${e.mensagem}${e.linha ? ` (linha ${e.linha} da cena)` : ''}`

if (acao === 'conferir') {
  conferir(alvo)
  process.exit(0)
}

const f = a.formato ?? 'em-pe'
if (!FORMATOS[f]) falha('--formato é em-pe, deitado, quadrado ou feed')
const [L, A] = FORMATOS[f]
const pasta = path.dirname(path.resolve(alvo)),
  trabalho = path.join(pasta, '.cinema'),
  base = {
    cena: alvo,
    fps: FPS,
    largura: L,
    altura: A,
    semFundo: a['sem-fundo'] ?? false,
    semPlaca: process.env.TIK_SEM_PLACA === 'true'
  }
const dur = Number(
  readFileSync(alvo, 'utf8').match(/^DURACAO\s*=\s*([\d.]+)/m)?.[1]
)
if (!dur) falha('a cena precisa de uma linha DURACAO = <segundos>')
const total = Math.max(1, Math.round(dur * FPS)),
  quadroDe = s => Math.min(total, Math.max(1, Math.round(s * FPS) + 1))

if (acao === 'prova') {
  const mov = a.movimento !== undefined
  const qs = mov
    ? Array.from(
        { length: 8 },
        (_, i) => quadroDe(Number(a.movimento)) + i
      ).filter(n => n <= total)
    : [
        ...new Set(
          (a.segundos ?? '')
            .split(',')
            .filter(Boolean)
            .map(Number)
            .filter(Number.isFinite)
            .map(quadroDe)
        )
      ].slice(0, 12)
  if (!qs.length)
    falha(
      'passe --segundos 0,1.5,3 (até 12) ou --movimento <segundo>: 8 quadros seguidos'
    )
  const saida = path.join(trabalho, 'prova')
  rmSync(saida, { recursive: true, force: true })
  mkdirSync(saida, { recursive: true })
  const r = await desenhar(
    {
      ...base,
      modo: 'prova',
      amostras: 24,
      tetoQuadro: 5,
      pct: 50,
      quadros: qs,
      saida
    },
    trabalho
  )
  if (r.erro) falha(contaErro(r.erro))
  const folha =
    a.saida ??
    path.join(
      pasta,
      `${path.basename(alvo, '.py')}-${mov ? 'movimento' : 'prova'}.jpg`
    )
  const larg = Math.round((qs.length > 6 ? 300 : 420) * (L > A ? 1.7 : 1)),
    ext = base.semFundo ? 'png' : 'jpg'
  execFileSync(process.env.TIK_PYTHON ?? 'python3', [
    path.join(AQUI, 'folha.py'),
    folha,
    L > A ? '3' : '6',
    String(larg),
    ...qs.map(n => `${(n - 1) / FPS}=${path.join(saida, `${nome(n)}.${ext}`)}`)
  ])
  const m = r.montada,
    meio =
      r.tempos.slice(1).sort((x, y) => x - y)[
        Math.floor((r.tempos.length - 1) / 2)
      ] ?? r.tempos[0],
    // measured on one small scene: 6 times the quick still's
    minutos = +((meio * 6 * total) / 60).toFixed(0) || 1
  if (!r.naNuvem)
    writeFileSync(
      medida(trabalho),
      JSON.stringify({ fraca: !m.placa || minutos > MAX_MINUTOS_AQUI })
    )
  sai({
    folha,
    segundos: qs.map(n => +((n - 1) / FPS).toFixed(2)),
    duracao: dur,
    objetos: m.objetos,
    faces: m.faces,
    luzes: m.luzes,
    placa: m.placa,
    imagensQueFaltam: m.imagensQueFaltam,
    segundosPorQuadro: meio,
    ...(r.naNuvem
      ? {
          onde: 'placa na nuvem: a hora aberta é cobrada uma vez e serve às próximas provas e filmes desta conta'
        }
      : temNuvem && naNuvem(trabalho)
        ? { onde: 'o filme desta cena sai na placa da nuvem, que é cobrada' }
        : m.placa
          ? {}
          : {
              aviso:
                'sem placa de vídeo: o filme sai no processador, muito mais devagar'
            }),
    filmeEmMinutos: minutos
  })
} else {
  if (!a.saida?.endsWith('.mp4') && !a['sem-fundo'])
    falha('passe --saida <x.mp4>')
  const chave = `${marca(alvo)}-${f}${base.semFundo ? '-sf' : ''}`,
    casa = path.join(trabalho, 'filme', chave),
    ext = base.semFundo ? 'png' : 'jpg'
  const ultima = path.join(
    trabalho,
    'filme',
    `ultima-${f}${base.semFundo ? '-sf' : ''}`
  )
  mkdirSync(casa, { recursive: true })
  let quer = Array.from({ length: total }, (_, i) => i + 1),
    herdados = 0
  if (a.so) {
    const [de, ate] = a.so.split('-').map(Number)
    if (!(de < ate)) falha('--so é <de>-<até>, em segundos: 2.0-3.5')
    const antes = existsSync(ultima)
      ? path.join(trabalho, 'filme', readFileSync(ultima, 'utf8').trim())
      : null
    if (!antes || !existsSync(antes))
      falha('--so precisa de um filme já feito desta cena: filme tudo uma vez')
    for (const n of quer) {
      const p = path.join(antes, `${nome(n)}.${ext}`),
        d = path.join(casa, `${nome(n)}.${ext}`)
      if (
        (n < quadroDe(de) || n > quadroDe(ate)) &&
        antes !== casa &&
        existsSync(p) &&
        !existsSync(d)
      ) {
        copyFileSync(p, d)
        herdados++
      }
    }
  }
  const pronto = n => {
    const p = path.join(casa, `${nome(n)}.${ext}`)
    return existsSync(p) && statSync(p).size > 1000
  }
  const falta = quer.filter(n => !pronto(n)),
    t0 = Date.now()
  if (falta.length) {
    const r = await desenhar(
      {
        ...base,
        modo: 'filme',
        amostras: 56,
        tetoQuadro: 12,
        pct: 100,
        quadros: falta,
        saida: casa
      },
      trabalho
    )
    if (r.erro) falha(contaErro(r.erro))
    if (r.parou) {
      const f2 = quer.filter(n => !pronto(n)).length
      if (f2) {
        sai({
          continua: true,
          ...(r.aviso ? { aviso: r.aviso } : {}),
          prontos: total - f2,
          faltam: f2,
          minutosQueFaltam: +(
            (f2 * (Date.now() - t0)) /
            60000 /
            Math.max(1, falta.length - f2)
          ).toFixed(0),
          ...(r.aviso
            ? {}
            : {
                faca: 'rode o mesmo comando de novo, sem mudar a cena: ele segue de onde parou'
              })
        })
        process.exit(0)
      }
    }
  }
  const semEles = quer.filter(n => !pronto(n))
  if (semEles.length)
    falha(
      `faltaram ${semEles.length} quadros; rode de novo: os prontos ficam guardados`
    )
  writeFileSync(ultima, chave)
  // the three newest films stay: a `--so` starts from the last one
  for (const d of readdirSync(path.join(trabalho, 'filme'), {
    withFileTypes: true
  })
    .filter(d => d.isDirectory())
    .map(d => path.join(trabalho, 'filme', d.name))
    .sort((x, y) => statSync(y).mtimeMs - statSync(x).mtimeMs)
    .slice(3))
    rmSync(d, { recursive: true, force: true })
  mkdirSync(path.dirname(path.resolve(a.saida ?? casa)), { recursive: true })
  if (!base.semFundo)
    ff([
      '-framerate',
      String(FPS),
      '-start_number',
      '1',
      '-i',
      path.join(casa, '%05d.jpg'),
      '-c:v',
      'libx264',
      '-crf',
      '15',
      '-preset',
      'medium',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      a.saida
    ])
  sai({
    saida: base.semFundo ? casa : a.saida,
    duracao: dur,
    quadros: total,
    desenhados: falta.length,
    guardados: total - falta.length - herdados,
    herdados,
    minutos: +((Date.now() - t0) / 60000).toFixed(1)
  })
  if (!base.semFundo) conferir(a.saida)
}

/** Every frame at 72 px: what repeats, goes dark, comes loose or jumps. It says; who looked decides. */
function conferir(video) {
  const [w, h] = execFileSync('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height',
    '-of',
    'csv=p=0',
    video
  ])
    .toString()
    .trim()
    .split(',')
    .map(Number)
  const lw = 72,
    lh = Math.round((72 * h) / w),
    n1 = lw * lh,
    b = ff(
      [
        '-i',
        video,
        '-vf',
        `scale=${lw}:${lh}:flags=area`,
        '-pix_fmt',
        'gray',
        '-f',
        'rawvideo',
        '-'
      ],
      {}
    ),
    n = b.length / n1
  const dif = (i, j) => {
    let s = 0
    for (let k = 0; k < n1; k++) s += Math.abs(b[i * n1 + k] - b[j * n1 + k])
    return s / n1
  }
  const d = [0]
  for (let i = 1; i < n; i++) d.push(dif(i, i - 1))
  const t = i => +(i / FPS).toFixed(2),
    pretos = [],
    parados = [],
    soltos = [],
    saltos = []
  for (let i = 0; i < n; i++) {
    let s = 0
    for (let k = 0; k < n1; k++) s += b[i * n1 + k]
    if (s / n1 < 5) pretos.push(t(i))
  }
  let corrida = 0
  for (let i = 1; i <= n; i++) {
    if (i < n && d[i] < 0.04) corrida++
    else {
      if (corrida >= 5) parados.push([t(i - corrida - 1), t(i - 1)])
      corrida = 0
    }
  }
  for (let i = 1; i < n - 1; i++)
    if (
      d[i] > 6 &&
      d[i + 1] > 6 &&
      dif(i - 1, i + 1) < 0.5 * Math.min(d[i], d[i + 1])
    )
      soltos.push(t(i))
  for (let i = 2; i < n - 2; i++) {
    const viz = Math.max((d[i - 1] + d[i - 2] + d[i + 1] + d[i + 2]) / 4, 0.4)
    if (d[i] > 8 && d[i] > 4 * viz)
      saltos.push({ em: t(i), forca: +(d[i] / viz).toFixed(1) })
  }
  const mexe = d.slice(1).sort((x, y) => x - y)[Math.floor((n - 1) / 2)]
  sai({
    conferido: video,
    quadros: n,
    pretos: pretos.slice(0, 20),
    parados,
    soltos,
    saltos: saltos.slice(0, 20),
    movimentoTipico: +mexe.toFixed(2)
  })
}
