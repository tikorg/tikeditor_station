/* As regras da legenda que não desenham nada: como a fala vira grupos, e para onde a legenda vai quando um
   cartão está no lugar dela. Sem React e sem import: um teste roda estas funções direto. */

/** `f`: a voz que diz a palavra (a letra da transcrição, `A`, `B`…), quando a legenda é de vozes escolhidas
    (`vozes` da legenda): é ela que dá a cor da palavra. */
export type Palavra = { w: string; s: number; e: number; f?: string }
/** `forte`: o grupo é uma frase forte da legenda (`fortes`): sai sozinha na tela, grande. */
export type Grupo = {
  palavras: Palavra[]
  de: number
  ate: number
  forte?: boolean
  impacto?: boolean
}
export type Quebra = 'pontuacao' | 'pausa'

/** Quantas letras (com os espaços) um grupo junta antes de fechar, em `quebra: "pontuacao"`. */
const LETRAS = 24

/** `quebra: "pontuacao"` (H2): primeiro as ORAÇÕES (o ponto final fecha sempre; a vírgula e os dois-pontos
    fecham uma oração de 2+ palavras), depois cada oração que não cabe num grupo (mais de `porVez` palavras ou
    de 24 letras) é partida em grupos PARELHOS, só dela. Antes a oração longa enchia um grupo e a sobra virava o
    começo do seguinte: "maduros," sozinho na tela, e "torra: você sabe que tá" (uma palavra só não fechava na
    pontuação e levava a frase seguinte junto). Nenhum grupo junta duas orações. */
const porPontuacao = (lista: Palavra[], porVez: number): Palavra[][] => {
  const oracoes: Palavra[][] = []
  let atual: Palavra[] = []
  for (const p of lista) {
    atual.push(p)
    if (/[.?!…]$/.test(p.w) || (atual.length >= 2 && /[,:;]$/.test(p.w))) {
      oracoes.push(atual)
      atual = []
    }
  }
  if (atual.length) oracoes.push(atual)
  const letras = (ws: Palavra[]) => ws.reduce((n, x) => n + x.w.length + 1, 0)
  return oracoes.flatMap(oracao => {
    // quantos grupos a regra de sempre daria a esta oração (enche até passar de 24 letras ou de `porVez`)
    let n = 1,
      cheio: Palavra[] = []
    for (const p of oracao) {
      if (cheio.length && (cheio.length >= porVez || letras(cheio) > LETRAS)) {
        n++
        cheio = []
      }
      cheio.push(p)
    }
    if (n === 1) return [oracao]
    // a partição em `n` pedaços seguidos com o MAIOR pedaço mais curto (em letras), cada um com até `porVez`
    // palavras; no empate, o corte mais tarde (a primeira linha mais cheia, como se lê)
    const m = oracao.length
    const custo = (i: number, j: number) =>
      j - i > porVez ? Number.POSITIVE_INFINITY : letras(oracao.slice(i, j))
    const melhor: number[][] = Array.from({ length: n + 1 }, () =>
      Array<number>(m + 1).fill(Number.POSITIVE_INFINITY)
    )
    const corte: number[][] = Array.from({ length: n + 1 }, () =>
      Array<number>(m + 1).fill(0)
    )
    melhor[0]![0] = 0
    for (let k = 1; k <= n; k++)
      for (let j = k; j <= m; j++)
        for (let i = k - 1; i < j; i++) {
          const v = Math.max(melhor[k - 1]![i]!, custo(i, j))
          if (v <= melhor[k]![j]!) {
            melhor[k]![j] = v
            corte[k]![j] = i
          }
        }
    if (!Number.isFinite(melhor[n]![m]!)) return [oracao]
    const pedacos: Palavra[][] = []
    for (let k = n, j = m; k >= 1; k--) {
      const i = corte[k]![j]!
      pedacos.unshift(oracao.slice(i, j))
      j = i
    }
    return pedacos
  })
}

/** As palavras em grupos de até `porVez`: um grupo fecha numa pausa ou numa pontuação. O ponto final (. ? !)
    fecha SEMPRE o grupo, em qualquer `quebra`: uma página nunca junta o fim de uma frase com o começo da
    seguinte ("loja. Pela internet," eram duas frases numa página só, prova WP9 D4/I6). */
export const agrupar = (
  lista: Palavra[],
  porVez: number,
  quebra?: Quebra
): Grupo[] => {
  // (2026-11-20) um grupo nunca junta duas vozes: cada fala de quem fala é agrupada sozinha (a cor é da voz)
  const falas: Palavra[][] = []
  for (const p of lista) {
    const ultima = falas[falas.length - 1]
    if (ultima && ultima[ultima.length - 1]!.f === p.f) ultima.push(p)
    else falas.push([p])
  }
  if (falas.length > 1) {
    const grupos = falas.flatMap(fala => agrupar(fala, porVez, quebra))
    return grupos.map((g, i) => ({
      ...g,
      ate: Math.min(
        grupos[i + 1]?.de ?? Number.POSITIVE_INFINITY,
        g.palavras[g.palavras.length - 1]!.e + 0.6
      )
    }))
  }
  const out: Grupo[] = []
  let atual: Palavra[] = []
  const fecha = () => {
    if (atual.length)
      out.push({
        palavras: atual,
        de: atual[0]!.s,
        ate: atual[atual.length - 1]!.e
      })
    atual = []
  }
  if (quebra === 'pontuacao') {
    for (const grupo of porPontuacao(lista, porVez)) {
      atual = grupo
      fecha()
    }
  } else
    lista.forEach((p, i) => {
      const antes = lista[i - 1]
      const fimDeFrase = /[.?!…]$/.test(antes?.w ?? '')
      const cheio =
        quebra === 'pausa'
          ? atual.length >= porVez ||
            (!!antes && p.s - antes.e >= 0.5) ||
            fimDeFrase
          : atual.length >= porVez ||
            (!!antes && p.s - antes.e > 0.4) ||
            fimDeFrase ||
            /[,;:]$/.test(antes?.w ?? '')
      if (atual.length && cheio) fecha()
      atual.push(p)
    })
  fecha()
  // cada grupo fica até o próximo começar, no máximo 0,6 s depois da última palavra
  return out.map((g, i) => ({
    ...g,
    ate: Math.min(out[i + 1]?.de ?? Number.POSITIVE_INFINITY, g.ate + 0.6)
  }))
}

const semAcento = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')

/** Quantas palavras uma frase forte pode ter: mais que isso não cabe grande numa linha do celular. */
export const FORTE_PALAVRAS = 3

/**
 * (2026-11-21, o reel de um editor humano: "NÃO RESOLVEM." e "LIPEDEMA." tomam a legenda, grandes, na hora em que são
 * ditas) As frases fortes da legenda (`fortes`, como são ditas, até 3 palavras cada): cada vez que a fala diz uma,
 * essas palavras viram um grupo SÓ delas (`forte`), e o resto da fala é agrupado como sempre, de um lado e do outro.
 * A frase forte é a própria fala: não tem como aparecer fora da hora nem com outra palavra.
 */
export const agruparComFortes = (
  lista: Palavra[],
  porVez: number,
  quebra: Quebra | undefined,
  fortes: string[],
  impacto: string[] = []
): Grupo[] => {
  // (2026-11-21, "ficou faltando o vermelho para os impactantes como o INFLAMADA") `impacto`: frases fortes que saem
  // na cor de alerta; uma frase nas duas listas é de impacto
  const chaveDe = (f: string) => f.split(/\s+/).map(semAcento).filter(Boolean)
  const deImpacto = new Set(impacto.map(f => chaveDe(f).join(' ')))
  const frases = [...impacto, ...fortes]
    .map(chaveDe)
    .filter(f => f.length >= 1 && f.length <= FORTE_PALAVRAS)
    .sort((a, b) => b.length - a.length)
  if (!frases.length) return agrupar(lista, porVez, quebra)
  const chaves = lista.map(p => semAcento(p.w))
  const pedacos: { palavras: Palavra[]; forte: boolean; impacto?: boolean }[] =
    []
  let solto: Palavra[] = []
  for (let i = 0; i < lista.length; ) {
    const f = frases.find(f =>
      f.every(
        (w, k) =>
          chaves[i + k] === w && (k === 0 || lista[i + k]!.f === lista[i]!.f)
      )
    )
    if (!f) {
      solto.push(lista[i++]!)
      continue
    }
    if (solto.length) pedacos.push({ palavras: solto, forte: false })
    solto = []
    pedacos.push({
      palavras: lista.slice(i, i + f.length),
      forte: true,
      impacto: deImpacto.has(f.join(' '))
    })
    i += f.length
  }
  if (solto.length) pedacos.push({ palavras: solto, forte: false })
  const grupos = pedacos.flatMap(p =>
    p.forte
      ? [
          {
            palavras: p.palavras,
            de: p.palavras[0]!.s,
            ate: p.palavras[p.palavras.length - 1]!.e,
            forte: true,
            ...(p.impacto ? { impacto: true } : null)
          } as Grupo
        ]
      : agrupar(p.palavras, porVez, quebra)
  )
  // cada grupo fica até o próximo começar; a frase forte fica 0,9 s depois da última palavra (o humano a segura)
  return grupos.map((g, i) => ({
    ...g,
    ate: Math.min(
      grupos[i + 1]?.de ?? Number.POSITIVE_INFINITY,
      g.palavras[g.palavras.length - 1]!.e + (g.forte ? 0.9 : 0.6)
    )
  }))
}

/** As palavras do trecho: o texto dado, espalhado no tempo, ou as da fala. */
export const palavrasDaLegenda = (
  em: number,
  ate: number,
  texto?: string,
  palavras: Palavra[] = []
): Palavra[] => {
  if (texto) {
    const ws = texto.split(/\s+/).filter(Boolean)
    const d = (ate - em) / Math.max(1, ws.length)
    return ws.map((w, i) => ({ w, s: em + i * d, e: em + (i + 0.9) * d }))
  }
  return palavras.filter(
    p => p && typeof p.w === 'string' && p.s >= em - 0.05 && p.s < ate
  )
}

/** (2026-12-22) Cada grupo cabe numa linha só: o que passa de `letras` se parte na palavra em que passaria. */
export const emUmaLinha = (grupos: Grupo[], letras = 21): Grupo[] =>
  grupos.flatMap(g => {
    if (g.forte) return [g]
    const partes: Palavra[][] = []
    let conta = 0
    for (const p of g.palavras) {
      const n = p.w.length + 1
      if (!partes.length || conta + n > letras + 1) {
        partes.push([p])
        conta = n
      } else {
        partes[partes.length - 1]!.push(p)
        conta += n
      }
    }
    return partes.map((palavras, i) => ({
      ...g,
      palavras,
      de: i ? palavras[0]!.s : g.de,
      ate: partes[i + 1]?.[0]!.s ?? g.ate
    }))
  })

/** Uma faixa na altura do quadro (px): de `top` a `bottom`. */
export type Faixa = { top: number; bottom: number }

/**
 * Para onde a legenda vai quando um cartão está na faixa dela: INTEIRA para baixo do cartão ou, quando
 * embaixo não cabe dentro da margem do formato, inteira para cima dele. Nunca fica metade atrás de um cartão.
 *
 * `legenda`: a faixa que ela ocuparia no lugar dela; `cartoes`: as faixas paradas dos cartões soltos que
 * dividem o TEMPO com a página (o grupo de palavras) e a largura com ela; `teto` e `chao`: a zona segura do
 * formato (px); `folga`: o vão entre a legenda e o cartão. Devolve quantos px a legenda anda (+ desce).
 * Sem lugar livre dentro da zona: fica onde cobre menos dos cartões (o mais perto do lugar dela no empate),
 * e a legenda é desenhada por cima do que sobrar.
 */
export const desviar = (
  legenda: Faixa,
  cartoes: Faixa[],
  teto: number,
  chao: number,
  folga: number
): number => {
  const h = legenda.bottom - legenda.top
  const toca = (top: number, c: Faixa) =>
    top < c.bottom + folga - 0.5 && top + h > c.top - folga + 0.5
  if (!cartoes.some(c => toca(legenda.top, c))) return 0
  // os lugares possíveis: logo abaixo ou logo acima de cada cartão; vale o livre mais perto do lugar dela
  const candidatos = cartoes.flatMap(c => [c.bottom + folga, c.top - folga - h])
  const livres = candidatos.filter(
    top =>
      top >= teto - 0.5 &&
      top + h <= chao + 0.5 &&
      !cartoes.some(c => toca(top, c))
  )
  if (livres.length) {
    // (empate: para baixo, onde a legenda costuma ficar)
    const melhor = livres.reduce((m, top) =>
      Math.abs(top - legenda.top) < Math.abs(m - legenda.top) - 0.5 ||
      (Math.abs(Math.abs(top - legenda.top) - Math.abs(m - legenda.top)) <=
        0.5 &&
        top > m)
        ? top
        : m
    )
    return melhor - legenda.top
  }
  // nenhum lugar livre: o lugar que cobre MENOS dos cartões (com a folga), entre o dela, os vizinhos de cada
  // cartão e as duas pontas da zona; empate, o mais perto do lugar dela. Era "a ponta mais longe do meio dos
  // cartões", que jogava a legenda no corpo de um personagem alto quando ela cabia quase inteira entre ele e o
  // cartão de cima (2026-12-02, ped_848d7ade: o nome do médico no peito do boneco)
  const dentro = (top: number) => Math.min(Math.max(top, teto), chao - h)
  const cobre = (top: number) =>
    cartoes.reduce(
      (n, c) =>
        n +
        Math.max(
          0,
          Math.min(top + h, c.bottom + folga) - Math.max(top, c.top - folga)
        ),
      0
    )
  const lugares = [legenda.top, ...candidatos, teto, chao - h].map(dentro)
  const melhor = lugares.reduce((m, top) => {
    const a = cobre(top),
      b = cobre(m)
    if (a < b - 0.5) return top
    if (a > b + 0.5) return m
    return Math.abs(top - legenda.top) < Math.abs(m - legenda.top) - 0.5
      ? top
      : m
  })
  return melhor - legenda.top
}

const soLetras = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')

/** (2026-12-22) A página inteira já está escrita em `texto` (o de um cartão que está na tela): todas as palavras dela, na
 * ordem e seguidas. */
export const jaEscrita = (palavras: string[], texto: string): boolean => {
  const pagina = palavras
    .flatMap(w => w.split(/\s+/))
    .map(soLetras)
    .filter(Boolean)
  const dele = texto.split(/\s+/).map(soLetras).filter(Boolean)
  return (
    !!pagina.length &&
    dele.some((_, i) => pagina.every((w, k) => dele[i + k] === w))
  )
}

/** Quanto a legenda leva para sair do caminho de um cartão, e para voltar (s). */
export const DESVIA_EM = 0.3

/**
 * Quanto do desvio vale em `t` (0 a 1): a legenda só fica fora do lugar dela ENQUANTO um cartão está na
 * faixa dela. Sai do caminho nos 0,3 s antes de o cartão entrar e volta nos 0,3 s depois de ele sair, com
 * a curva de uma câmera (devagar no começo e no fim): nunca pula, e não fica no alto depois que o cartão
 * já saiu (a decisão era da página inteira: em 27,23 s do documentário o número já tinha ido e ela ficava).
 */
export const presenca = (
  t: number,
  cartoes: { em: number; ate: number }[],
  sai = 0
): number => {
  let w = 0
  for (const o of cartoes) {
    const fim = o.ate + sai
    const k =
      t < o.em - DESVIA_EM || t >= fim + DESVIA_EM
        ? 0
        : t < o.em
          ? (t - (o.em - DESVIA_EM)) / DESVIA_EM
          : t < fim
            ? 1
            : 1 - (t - fim) / DESVIA_EM
    w = Math.max(w, k)
  }
  const x = Math.min(1, Math.max(0, w))
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}
