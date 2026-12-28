import React from "react";
import { clamp01 } from "../take";
import { medir, passa } from "./letreiro";

/* AS LETRAS VIVAS: trinta jeitos de uma palavra (ou uma frase curta) chegar na tela. Cada jeito é uma conta do tempo `u`
   (segundos desde a entrada): nada guarda estado, então qualquer quadro sai igual em qualquer ordem. O desenho tem o zero
   no MEIO do bloco e não pinta chão nenhum: quem usa põe em cima da gravação, de um cartão ou de uma cor.
   Quem usa hoje: a tela `palavra_viva` (qualquer estilo) e a `letras_na_batida` (Animado). */

export const JEITOS_VIVOS = [
  "pula", "desliza", "gira", "pinta", "caixa", "roleta", "sombra", "neon", "cresce", "roda",
  "traca", "corre", "holofote", "fileiras", "embaralha", "quadradinhos", "gelatina", "eco", "troca", "junta",
  "digita", "carimba", "empilha", "sublinha", "cruza", "falha", "rabisca", "maquina", "impacto", "floresce",
] as const;
export type JeitoVivo = (typeof JEITOS_VIVOS)[number];
export const ehJeitoVivo = (v: unknown): v is JeitoVivo => (JEITOS_VIVOS as readonly unknown[]).includes(v);

/** Uma letra no lugar dela: o meio (`cx`, `cy`), a largura e a linha. */
type Letra = { ch: string; cx: number; cy: number; l: number; linha: number; n: number; forte: boolean };
type LinhaViva = { x: number; l: number; cy: number; de: number; ate: number };
type Posto = { letras: Letra[]; linhas: LinhaViva[]; corpo: number; larg: number; alt: number; temForte: boolean };

/** Um acaso que é sempre o mesmo para o mesmo número. */
const acaso = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
/** De 0 a 1 passando ~15% do lugar e voltando, em ~0,45 s. */
const salta = (s: number, forca = 1) => (s <= 0 ? 0 : 1 - Math.exp(-9 * s) * (Math.cos(16 * s) * forca + (1 - forca) * (1 + 9 * s)));
const n2 = (v: number) => v.toFixed(2);

type Palavra = { letras: string[]; forte: boolean };
/** `|` obriga a quebra; o que está entre *asteriscos* é a parte forte. */
const ler = (texto: string): Palavra[][] => {
  let aceso = false;
  return texto.split("|").map(l => l.trim().split(/\s+/).filter(Boolean).map(p => {
    if (p.startsWith("*")) aceso = true;
    const forte = aceso;
    if (/\*[^\p{L}\p{N}*]*$/u.test(p.slice(1))) aceso = false;
    return { letras: Array.from(p.replace(/\*/g, "")), forte };
  }).filter(p => p.letras.length)).filter(l => l.length);
};
const ENTRE = 1.02;
const TOPO = 0.72; // a altura de uma maiúscula, em corpos
/** o que o acento de uma maiúscula sobe a mais: numa letra alta (Anton) ele bate na linha de cima */
const ACENTO = 0.2;
const temAcentoAlto = (ps: Palavra[]) => ps.some(p => p.letras.some(ch => /[ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÑ]/.test(ch)));
/** onde cada linha começa, em corpos: `ENTRE`, e mais o acento quando a linha tem um (a primeira não tem linha em cima) */
const descidas = (ls: Palavra[][]) => { let y = 0; return ls.map((ps, i) => (y += i ? ENTRE + (temAcentoAlto(ps) ? ACENTO : 0) : 0)); };
const APERTO = -0.018;
const avanco = (ch: string, pilha: string, peso: number) => medir(ch, pilha, peso).avanco + APERTO;

/** O texto no maior corpo que cabe em `larg` × `alt`, em até `max` linhas, com as maiúsculas e minúsculas como foram escritas. */
export const compor = (texto: string, pilha: string, peso: number, larg: number, alt: number, max = 3): Posto => {
  const lidas = ler(texto);
  const palavras = lidas.flat();
  const vazio: Posto = { letras: [], linhas: [], corpo: 0, larg: 0, alt: 0, temForte: false };
  if (!palavras.length) return vazio;
  const espaco = medir(" ", pilha, peso).avanco * 0.92;
  const mede = (ps: Palavra[]) => ps.reduce((s, p) => s + p.letras.reduce((v, ch) => v + avanco(ch, pilha, peso), 0), 0) + espaco * (ps.length - 1);
  const opcoes: Palavra[][][] = [];
  if (lidas.length > 1) opcoes.push(lidas);
  else {
    const corta = (de: number, feitas: Palavra[][]) => {
      if (de >= palavras.length) return void opcoes.push(feitas);
      if (feitas.length >= max) return;
      for (let i = palavras.length; i > de; i--) corta(i, [...feitas, palavras.slice(de, i)]);
    };
    // (uma frase comprida não tem todas as quebras testadas: só as de linhas parecidas)
    if (palavras.length <= 9) corta(0, []);
    else for (let k = 2; k <= Math.max(max, 3); k++) {
      const alvo = mede(palavras) / k;
      const ls: Palavra[][] = [[]];
      for (const p of palavras) { if (ls.at(-1)!.length && ls.length < k && mede([...ls.at(-1)!, p]) > alvo * 1.06) ls.push([]); ls.at(-1)!.push(p); }
      opcoes.push(ls);
    }
  }
  let melhor = { corpo: 0, ls: opcoes[0]! };
  for (const ls of opcoes) {
    const corpo = Math.min(larg / Math.max(...ls.map(mede)), alt / (TOPO + 0.2 + descidas(ls).at(-1)!));
    if (corpo > melhor.corpo * 1.001) melhor = { corpo, ls };
  }
  const { corpo, ls } = melhor;
  const desce = descidas(ls);
  const alto = corpo * (TOPO + desce.at(-1)!);
  const posto: Posto = { letras: [], linhas: [], corpo, larg: 0, alt: alto, temForte: palavras.some(p => p.forte) };
  ls.forEach((ps, i) => {
    const l = mede(ps) * corpo;
    let x = -l / 2;
    const cy = -alto / 2 + corpo * (TOPO / 2 + desce[i]!);
    const de = posto.letras.length;
    ps.forEach((p, j) => {
      if (j) x += espaco * corpo;
      for (const ch of p.letras) {
        const w = avanco(ch, pilha, peso) * corpo;
        posto.letras.push({ ch, cx: x + w / 2, cy, l: w, linha: i, n: posto.letras.length, forte: p.forte });
        x += w;
      }
    });
    posto.linhas.push({ x: -l / 2, l, cy, de, ate: posto.letras.length - 1 });
    posto.larg = Math.max(posto.larg, l);
  });
  return posto;
};

/** Como a palavra vai embora: `varre` (um vento leva para o lado), `sobe` (corre para cima e some), `apaga` (fecha como uma tela
    antiga, até um ponto), `esmaece`. Sem ela, quem usa a peça é que a tira do quadro. */
export const SAIDAS_VIVAS = ["varre", "sobe", "apaga", "esmaece"] as const;
export type SaidaViva = (typeof SAIDAS_VIVAS)[number];
/** quanto cada saída leva, em segundos */
export const DURA_A_SAIDA: Record<SaidaViva, number> = { varre: 0.2, sobe: 0.36, apaga: 0.42, esmaece: 0.22 };

export type Troca = { texto: string; em: number };
export type LetrasVivasProps = {
  jeito: JeitoVivo;
  texto: string;
  /** segundos desde a entrada */
  u: number;
  /** o espaço do bloco (px do desenho) */
  larg: number;
  alt: number;
  /** a largura do quadro: as fileiras e quem vem de fora vão até a borda */
  quadro: number;
  pilha: string;
  peso: number;
  tinta: string;
  forte: string;
  /** só `troca`: as palavras que se revezam depois da frase, com o segundo (desde a entrada) em que cada uma chega */
  trocas?: Troca[];
  linhas?: number;
  /** a saída, e o segundo (desde a entrada) em que a palavra já não está mais lá */
  sai?: SaidaViva;
  fim?: number;
};

type Mexe = { x?: number; y?: number; giro?: number; sx?: number; sy?: number; inclina?: number; o?: number; cor?: string };
type Ctx = LetrasVivasProps & { p: Posto; id: string; passo: number; corFinal: (l: Letra) => string };

/** Uma letra, mexida em volta do meio dela. */
const Uma: React.FC<{ l: Letra; corpo: number; m?: Mexe; cor: string; traco?: number; risca?: string }> = ({ l, corpo, m = {}, cor, traco, risca }) => {
  if (m.o !== undefined && m.o <= 0) return null;
  const muda = `translate(${n2(l.cx + (m.x ?? 0))} ${n2(l.cy + (m.y ?? 0))})${m.giro ? ` rotate(${n2(m.giro)})` : ""}${m.inclina ? ` skewX(${n2(m.inclina)})` : ""}${m.sx !== undefined || m.sy !== undefined ? ` scale(${(m.sx ?? 1).toFixed(4)} ${(m.sy ?? 1).toFixed(4)})` : ""}`;
  return (
    <text transform={muda} x={0} y={(corpo * TOPO) / 2} textAnchor="middle" fontSize={corpo} opacity={m.o} fill={traco ? "none" : (m.cor ?? cor)} stroke={traco ? (m.cor ?? cor) : undefined} strokeWidth={traco} strokeDasharray={risca} strokeLinejoin="round">
      {l.ch}
    </text>
  );
};
const Todas: React.FC<{ c: Ctx; cada?: (l: Letra) => Mexe | null; cor?: (l: Letra) => string; traco?: number; risca?: string; so?: number }> = ({ c, cada, cor, traco, risca, so }) => (
  <>{c.p.letras.map(l => {
    if (so !== undefined && l.linha !== so) return null;
    const m = cada ? cada(l) : undefined;
    return m === null ? null : <Uma key={l.n} l={l} corpo={c.p.corpo} m={m} cor={cor ? cor(l) : c.corFinal(l)} traco={traco} risca={risca} />;
  })}</>
);
/** O contorno das letras sem as emendas de dentro (uma fonte variável desenha a letra em pedaços que se cruzam): o traço
    sai com o dobro da largura e a máscara tira tudo o que cai dentro da letra. */
const Contorno: React.FC<{ c: Ctx; nome: string; g: number; cor: (l: Letra) => string; risca?: string }> = ({ c, nome, g, cor, risca }) => {
  const w = c.p.larg + c.p.corpo, h = c.p.alt + c.p.corpo * 1.4;
  return (
    <>
      <mask id={`${c.id}${nome}`} maskUnits="userSpaceOnUse" x={-w / 2} y={-h / 2} width={w} height={h}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#fff" />
        <Todas c={c} cor={() => "#000"} />
      </mask>
      <g mask={`url(#${c.id}${nome})`}><Todas c={c} cor={cor} traco={g * 2} risca={risca} /></g>
    </>
  );
};
const daFrase = (c: Ctx) => (l: Letra) => (l.forte ? c.forte : c.tinta);

/* ---- os vinte ---- */

/** Cada letra estoura pequena e torta, passa do tamanho e assenta. */
const Pula = (c: Ctx) => <Todas c={c} cor={daFrase(c)} cada={l => { const s = c.u - l.n * c.passo; if (s <= 0) return null; const e = salta(s); return { sx: Math.max(0.05, e), sy: Math.max(0.05, e), giro: (l.n % 2 ? 1 : -1) * 16 * (1 - e), y: (1 - e) * c.p.corpo * 0.16, o: clamp01(s * 20) }; }} />;

/** A linha inteira corre de dentro de uma fresta; uma barrinha marca o fim e some. */
const Desliza = (c: Ctx) => (
  <>{c.p.linhas.map((l, i) => {
    const s = c.u - i * 0.12;
    if (s <= 0) return null;
    const v = passa(s, 0, 0.55, "expo"), h = c.p.corpo * 1.12, g = Math.max(3, c.p.corpo * 0.022);
    const barra = passa(s, 0, 0.14, "saida") * (1 - passa(s, 0.72, 0.2, "saida"));
    return (
      <g key={i}>
        <clipPath id={`${c.id}d${i}`}><rect x={l.x - g} y={l.cy - h * 0.58} width={l.l + g * 2} height={h * 1.22} /></clipPath>
        <g clipPath={`url(#${c.id}d${i})`}><g transform={`translate(${n2(-(1 - v) * (l.l + g * 3))} 0)`}><Todas c={c} so={i} cor={daFrase(c)} /></g></g>
        <rect x={l.x + l.l + c.p.corpo * 0.06 + (1 - v) * c.p.corpo * 0.5} y={l.cy - (h * barra) / 2} width={g} height={h * barra} fill={c.forte} />
      </g>
    );
  })}</>
);

/** Cada letra vem de meia volta e, com a palavra em pé, a cor corre por ela. */
const Gira = (c: Ctx) => <Todas c={c} cada={l => { const s = c.u - l.n * c.passo; if (s <= 0) return null; const e = passa(s, 0, 0.5, "saida"), z = salta(s, 0.55); const pousa = c.u - (c.p.letras.length - 1) * c.passo - 0.42 - l.n * 0.03; return { giro: -200 * (1 - e), sx: 0.25 + 0.75 * z, sy: 0.25 + 0.75 * z, o: clamp01(s * 9), cor: pousa > 0 ? c.corFinal(l) : c.tinta }; }} />;

/** A palavra já está lá; a cor passa letra por letra e cada uma dá um pulinho. */
const Pinta = (c: Ctx) => <Todas c={c} cada={l => { const s = c.u - 0.16 - l.n * c.passo; const pulo = s > 0 && s < 0.32 ? Math.sin((Math.PI * s) / 0.32) : 0; return { y: -c.p.corpo * 0.17 * pulo, o: clamp01(c.u * 9), cor: s > 0 ? c.corFinal(l) : c.tinta }; }} />;

/** Uma caixa cobre a linha de ponta a ponta e, ao sair, deixa a palavra. */
const Caixa = (c: Ctx) => (
  <>{c.p.linhas.map((l, i) => {
    const s = c.u - i * 0.13;
    if (s <= 0) return null;
    const f = c.p.corpo * 0.1, h = c.p.corpo * 1.06, x0 = l.x - f, w = l.l + f * 2;
    const abre = passa(s, 0, 0.3, "meio"), fecha = passa(s, 0.36, 0.36, "meio");
    return (
      <g key={i}>
        <clipPath id={`${c.id}c${i}`}><rect x={x0 - c.p.corpo} y={l.cy - c.p.corpo} width={c.p.corpo + w * fecha} height={c.p.corpo * 2} /></clipPath>
        {fecha > 0 && <g clipPath={fecha < 1 ? `url(#${c.id}c${i})` : undefined}><Todas c={c} so={i} cor={daFrase(c)} /></g>}
        {fecha < 1 && <rect x={x0 + w * fecha} y={l.cy - h / 2} width={Math.max(0, w * (abre - fecha))} height={h} fill={c.forte} />}
      </g>
    );
  })}</>
);

const ROLO = [..."ABCDEFGHJKLMNPRSTUVXZ"], NUMEROS = [..."0123456789"];
/** Cada letra é um rolo de caça-níquel: corre e trava uma por uma, da esquerda para a direita. */
const Roleta = (c: Ctx) => (
  <>{c.p.linhas.map((l, i) => {
    const h = c.p.corpo * 1.04;
    return (
      <g key={i}>
        <clipPath id={`${c.id}r${i}`}><rect x={l.x - c.p.corpo * 0.3} y={l.cy - h * 0.52} width={l.l + c.p.corpo * 0.6} height={h * 1.1} /></clipPath>
        <g clipPath={`url(#${c.id}r${i})`} opacity={clamp01(c.u * 12)}>
          {c.p.letras.slice(l.de, l.ate + 1).map(x => {
            const trava = 0.42 + x.n * Math.min(0.11, 0.9 / Math.max(1, c.p.letras.length));
            const falta = 1 - passa(c.u, 0, trava, "saida");
            const casa = (5 + x.n * 1.6) * falta;
            const k = Math.floor(casa), fr = casa - k;
            const rolo = /\d/.test(x.ch) ? NUMEROS : ROLO;
            // (uma pontuação não roda: fica no lugar)
            if (!/[\p{L}\p{N}]/u.test(x.ch)) return <Uma key={x.n} l={x} corpo={c.p.corpo} cor={c.corFinal(x)} />;
            const de = (q: number) => { if (q === 0) return x.ch; const s = rolo[Math.floor(acaso(x.n * 13 + q, 3) * rolo.length)]!; return x.ch !== x.ch.toUpperCase() ? s.toLowerCase() : s; };
            return [k + 1, k].map(q => <Uma key={`${x.n}-${q}`} l={{ ...x, ch: de(q) }} corpo={c.p.corpo} m={{ y: (fr - (q - k)) * h }} cor={casa < 0.02 ? c.corFinal(x) : c.tinta} />);
          })}
        </g>
      </g>
    );
  })}</>
);

/** A palavra sobe do chão e ganha uma sombra dura na cor forte, que cresce e assenta. */
const Sombra = (c: Ctx) => {
  const e = salta(c.u - 0.18), d = c.p.corpo * 0.062 * e, n = 7;
  return (
    <g opacity={clamp01(c.u * 7)}>
      {d > 0.2 && Array.from({ length: n }, (_, k) => <g key={k} transform={`translate(${n2((d * (n - k)) / n - d / 2)} ${n2((d * (n - k)) / n - d / 2)})`}><Todas c={c} cor={() => c.forte} /></g>)}
      <g transform={`translate(${n2(-d / 2)} ${n2(-d / 2)})`}><Todas c={c} cor={() => c.tinta} /></g>
    </g>
  );
};

const PISCA: [number, number][] = [[0, 0.16], [0.07, 1], [0.15, 0.16], [0.4, 1], [0.46, 0.16], [0.54, 1], [0.6, 0.7], [0.64, 1]];
/** Um letreiro que falha duas vezes e acende. */
const Neon = (c: Ctx) => {
  const luz = PISCA.reduce((v, [t, a]) => (c.u >= t ? a : v), 0) * (c.u > 0.7 ? 0.965 + 0.035 * Math.sin(c.u * 9) : 1);
  const aceso = luz > 0.3, r = c.p.corpo;
  return (
    <>
      <g opacity={0.2}><Todas c={c} /></g>
      {aceso && <g opacity={luz} style={{ filter: `blur(${n2(r * 0.16)}px)` }}><Todas c={c} /></g>}
      {aceso && <g opacity={luz} style={{ filter: `blur(${n2(r * 0.045)}px)` }}><Todas c={c} /></g>}
      {aceso && <g opacity={luz}><Todas c={c} /><g opacity={0.28}><Todas c={c} cor={() => "#ffffff"} /></g></g>}
    </>
  );
};

/** As letras nascem achatadas na linha de base e se esticam, uma onda da esquerda para a direita. */
const Cresce = (c: Ctx) => <Todas c={c} cor={daFrase(c)} cada={l => { const s = c.u - l.n * c.passo; if (s <= 0) return null; const e = Math.max(0.06, salta(s, 1.15)); return { sy: e, sx: 1 + 0.32 * (1 - Math.min(1, e)), y: ((1 - e) * c.p.corpo * TOPO) / 2, o: clamp01(s * 16) }; }} />;

/** A frase dá a volta num círculo que gira devagar; no meio, a palavra forte (ou um ponto). */
const Roda = (c: Ctx) => {
  const lado = Math.min(c.larg, c.alt), partes = ler(c.texto).flat();
  const dizer = (f: boolean) => partes.filter(p => p.forte === f).map(p => p.letras.join("")).join(" ");
  const volta = (dizer(false) || dizer(true)).toLocaleUpperCase("pt-BR"), meio = dizer(false) ? dizer(true) : "";
  const R = lado * 0.43, base = `${volta} • `;
  const mede = (t: string) => Array.from(t).reduce((s, ch) => s + medir(ch, c.pilha, c.peso).avanco + 0.16, 0);
  const vezes = Math.max(1, Math.round((2 * Math.PI * R) / (mede(base) * lado * 0.105)));
  const tudo = Array.from(base.repeat(vezes)), corpo = Math.min(lado * 0.15, (2 * Math.PI * R) / mede(base.repeat(vezes)));
  // o que falta para fechar a volta vira espaço igual entre as letras
  const folga = (2 * Math.PI * R - mede(base.repeat(vezes)) * corpo) / tudo.length;
  let a = 0;
  const nucleo = salta(c.u - 0.25);
  const dentro = meio ? compor(meio, c.pilha, c.peso, R * 1.36, R * 0.9, 2) : null;
  return (
    <>
      <g transform={`rotate(${n2(c.u * 14)})`}>
        {tudo.map((ch, i) => {
          const w = (medir(ch, c.pilha, c.peso).avanco + 0.16) * corpo + folga, ang = ((a + w / 2) / R) * (180 / Math.PI);
          a += w;
          const s = c.u - (i / tudo.length) * 0.6;
          if (s <= 0 || ch === " ") return null;
          const e = salta(s, 0.7);
          return <text key={i} transform={`rotate(${n2(ang)}) translate(0 ${n2(-R)}) scale(${n2(Math.max(0.05, e))})`} textAnchor="middle" y={corpo * 0.36} fontSize={corpo} fill={ch === "•" ? c.forte : c.tinta}>{ch}</text>;
        })}
      </g>
      {dentro ? <g transform={`scale(${nucleo.toFixed(4)})`}>{dentro.letras.map(l => <Uma key={l.n} l={l} corpo={dentro.corpo} cor={c.forte} />)}</g> : <circle r={R * 0.17 * nucleo} fill={c.forte} />}
    </>
  );
};

/** O contorno se desenha e depois a letra se enche. */
const Traca = (c: Ctx) => {
  const vai = passa(c.u, 0, 0.62, "meio"), enche = passa(c.u, 0.66, 0.34, "saida"), g = Math.max(2, c.p.corpo * 0.017);
  return (
    <>
      {enche > 0 && <g opacity={enche}><Todas c={c} /></g>}
      {vai > 0 && <Contorno c={c} nome="k" g={g} cor={c.corFinal} risca={vai < 1 ? `${n2(c.p.corpo * 3.6 * vai)} ${n2(c.p.corpo * 9)}` : undefined} />}
    </>
  );
};

/** Entra inclinada e correndo, freia, e os riscos de velocidade passam. */
const Corre = (c: Ctx) => {
  const v = passa(c.u, 0, 0.5, "saida"), s = c.u - 0.2;
  const inclina = -24 * (1 - v) + (s > 0 ? 9 * Math.exp(-8 * s) * Math.sin(16 * s) : 0);
  const fora = c.quadro / 2 + c.p.larg / 2 + c.p.corpo;
  return (
    <>
      {[-0.3, -0.02, 0.24].map((y, i) => {
        const r = passa(c.u, 0.12 + i * 0.05, 0.5, "saida"), l = c.p.larg * (0.42 - i * 0.09) * Math.sin(Math.PI * r);
        return l > 1 ? <rect key={i} x={c.p.larg * (0.45 - 1.15 * r) - l / 2} y={y * c.p.alt - 2} width={l} height={Math.max(3, c.p.corpo * 0.024)} rx={2} fill={c.forte} opacity={0.9} /> : null;
      })}
      <g transform={`translate(${n2((1 - v) * fora)} 0) skewX(${n2(inclina)})`}><Todas c={c} cor={daFrase(c)} /></g>
    </>
  );
};

/** A palavra apagada; um facho passa por ela, volta e abre no meio até acender tudo. */
const Holofote = (c: Ctx) => {
  const meia = c.p.larg / 2, r0 = Math.max(c.p.corpo * 0.46, c.p.larg * 0.1, c.p.alt * 0.58);
  const x = -meia * 1.05 + 2.1 * meia * passa(c.u, 0.05, 0.6, "meio") - 1.05 * meia * passa(c.u, 0.65, 0.28, "meio");
  const abre = passa(c.u, 0.88, 0.32, "expo");
  return (
    <>
      <clipPath id={`${c.id}h`}><circle cx={x} cy={0} r={r0 + abre * Math.hypot(meia, c.p.alt) * 1.2} /></clipPath>
      <g opacity={0.24 * clamp01(c.u * 9)}><Todas c={c} cor={() => c.tinta} /></g>
      <g clipPath={abre < 1 ? `url(#${c.id}h)` : undefined}><Todas c={c} /></g>
    </>
  );
};

/** A palavra repetida em fileiras vazadas que correm para lados opostos; a do meio é cheia. */
const Fileiras = (c: Ctx) => {
  const frase = ler(c.texto).flat().map(p => p.letras.join("")).join(" ").toLocaleUpperCase("pt-BR");
  const n = c.alt > c.larg * 0.9 ? 7 : 5, corpo = c.alt / (n * 0.98);
  const uma = Array.from(`${frase} `).reduce((s, ch) => s + avanco(ch, c.pilha, c.peso), 0) * corpo + corpo * 0.12;
  const vezes = Math.ceil((c.quadro * 1.5) / uma) + 2;
  const fila = (x: number, y: number, cheio: string, traco?: string) => Array.from({ length: vezes }, (_, m) => <text key={m} x={-c.quadro / 2 + x + m * uma} y={y} fontSize={corpo} style={{ letterSpacing: `${APERTO}em` }} fill={cheio} stroke={traco} strokeWidth={traco ? Math.max(3, corpo * 0.034) : undefined}>{frase}</text>);
  return (
    <>{Array.from({ length: n }, (_, k) => {
      const s = c.u - k * 0.07, lado = k % 2 ? 1 : -1, meio = k === (n - 1) / 2;
      if (s <= 0) return null;
      const anda = lado * (c.quadro * 0.55 * (1 - passa(s, 0, 0.7, "expo")) - s * corpo * 0.42);
      const x = (((anda % uma) + uma) % uma) - uma;
      const y = (k - (n - 1) / 2) * corpo * 0.98 + corpo * 0.36;
      return (
        <g key={k} opacity={clamp01(s * 5) * (meio ? 1 : 0.75)}>
          {!meio && <mask id={`${c.id}f${k}`} maskUnits="userSpaceOnUse" x={-c.quadro} y={y - corpo * 1.2} width={c.quadro * 2} height={corpo * 1.7}><rect x={-c.quadro} y={y - corpo * 1.2} width={c.quadro * 2} height={corpo * 1.7} fill="#fff" />{fila(x, y, "#000")}</mask>}
          <g mask={meio ? undefined : `url(#${c.id}f${k})`}>{fila(x, y, meio ? c.forte : "none", meio ? undefined : c.tinta)}</g>
        </g>
      );
    })}</>
  );
};

/** As letras chegam trocadas de lugar e cada uma pula, por cima ou por baixo, até o seu. */
const Embaralha = (c: Ctx) => (
  <>{c.p.linhas.map((l, i) => {
    const ls = c.p.letras.slice(l.de, l.ate + 1), n = ls.length;
    // a ordem trocada: um giro de quase meia palavra com um vaivém, para nenhuma letra nascer no lugar certo
    const ordem = ls.map((_, k) => k).sort((a, b) => acaso(a, l.de + 5) - acaso(b, l.de + 5));
    if (n > 1) ordem.forEach((k, j) => { if (k === j) { const t = (j + 1) % n; [ordem[j], ordem[t]] = [ordem[t]!, ordem[j]!]; } });
    return <React.Fragment key={i}>{ls.map((x, k) => {
      const v = passa(c.u, 0.3 + (k / Math.max(1, n)) * 0.24, 0.42, "meio");
      const de = ls[ordem[k]!]!;
      return <Uma key={x.n} l={x} corpo={c.p.corpo} cor={daFrase(c)(x)} m={{ x: (de.cx - x.cx) * (1 - v), y: (k % 2 ? 1 : -1) * c.p.corpo * 0.5 * Math.sin(Math.PI * v), giro: (k % 2 ? 1 : -1) * 10 * Math.sin(Math.PI * v), o: clamp01(c.u * 7) }} />;
    })}</React.Fragment>;
  })}</>
);

/** A palavra se monta em quadradinhos; cada um acende na cor forte antes de virar letra. */
const Quadradinhos = (c: Ctx) => {
  const w = c.p.larg * 1.02, h = c.p.alt + c.p.corpo * 0.42, lado = Math.max(c.p.corpo * 0.17, Math.sqrt((w * h) / 420));
  const cols = Math.ceil(w / lado), lins = Math.ceil(h / lado), pronto = c.u > 0.95;
  const casas = pronto ? [] : Array.from({ length: cols * lins }, (_, k) => ({ x: -w / 2 + (k % cols) * lado, y: -h / 2 + Math.floor(k / cols) * lado, em: 0.04 + 0.4 * acaso(k, 1) + 0.38 * ((k % cols) / cols) }));
  return (
    <>
      <clipPath id={`${c.id}q`}>{casas.filter(q => c.u >= q.em + 0.09).map((q, k) => <rect key={k} x={q.x - 0.4} y={q.y - 0.4} width={lado + 0.8} height={lado + 0.8} />)}</clipPath>
      <g clipPath={pronto ? undefined : `url(#${c.id}q)`}><Todas c={c} cor={daFrase(c)} /></g>
      {casas.filter((q, k) => acaso(k, 2) < 0.34 && c.u >= q.em && c.u < q.em + 0.13).map((q, k) => <rect key={k} x={q.x} y={q.y} width={lado} height={lado} fill={c.forte} />)}
    </>
  );
};

/** A palavra bate e balança como gelatina. */
const Gelatina = (c: Ctx) => {
  const nasce = passa(c.u, 0, 0.12, "saida"), b = Math.exp(-3.6 * c.u) * Math.cos(c.u * 17);
  return (
    <g transform={`translate(0 ${n2((c.p.alt / 2) * 0.24 * b)}) scale(${((0.4 + 0.6 * nasce) * (1 + 0.24 * b)).toFixed(4)} ${((0.4 + 0.6 * nasce) * (1 - 0.24 * b)).toFixed(4)})`} opacity={clamp01(c.u * 16)}>
      <Todas c={c} cor={daFrase(c)} cada={l => ({ inclina: 9 * Math.exp(-3 * c.u) * Math.sin(c.u * 17 - l.n * 0.55), y: c.p.corpo * 0.05 * Math.exp(-3 * c.u) * Math.sin(c.u * 17 - l.n * 0.8) })} />
    </g>
  );
};

/** Entra de fora com os contornos dela atrasados atrás, que alcançam e somem. */
const Eco = (c: Ctx) => {
  const fora = c.quadro / 2 + c.p.larg / 2 + c.p.corpo * 0.4, onde = (t: number) => -(1 - passa(t, 0, 0.5, "saida")) * fora;
  return (
    <>
      {Array.from({ length: 6 }, (_, k) => 6 - k).map(k => {
        const x = onde(c.u - k * 0.055), some = 1 - passa(c.u, 0.45 + (6 - k) * 0.02, 0.25, "saida");
        return c.u > k * 0.055 && some > 0 && Math.abs(x - onde(c.u)) > 0.5 ? <g key={k} transform={`translate(${n2(x)} 0)`} opacity={some * (1 - k * 0.12)}><Contorno c={c} nome={`e${k}`} g={Math.max(1.5, c.p.corpo * 0.012)} cor={() => c.forte} /></g> : null;
      })}
      <g transform={`translate(${n2(onde(c.u))} 0)`}><Todas c={c} cor={daFrase(c)} /></g>
    </>
  );
};

/** Uma frase parada e, depois dela, uma palavra que troca: a velha sobe, a nova vem de baixo. */
const TrocaPalavra = (c: Ctx) => {
  const fixa = ler(c.texto).flat().map(p => p.letras.join("")).join(" ");
  const vez = [...(c.trocas ?? [])].filter(t => t?.texto).sort((a, b) => a.em - b.em);
  const mede = (t: string) => Array.from(t).reduce((s, ch) => s + avanco(ch, c.pilha, c.peso), 0);
  if (!vez.length) return <Todas c={c} cor={daFrase(c)} cada={() => ({ o: clamp01(c.u * 7) })} />;
  const wf = mede(fixa), wt = vez.map(t => mede(t.texto)), esp = fixa ? 0.26 : 0;
  const lado = c.larg / (wf + esp + Math.max(...wt)), embaixo = Math.min(c.larg / Math.max(wf, ...wt), c.alt / 1.9);
  const junto = !fixa || lado >= embaixo * 0.72, corpo = junto ? Math.min(lado, c.alt) : embaixo;
  const i = Math.max(0, vez.reduce((v, t, k) => (c.u >= t.em ? k : v), 0));
  const v = i === 0 ? passa(c.u, 0.08, 0.36, "mola") : passa(c.u, vez[i]!.em, 0.36, "mola");
  const largura = i === 0 ? wt[0]! : wt[i - 1]! + (wt[i]! - wt[i - 1]!) * Math.min(1, v);
  const total = (wf + esp + largura) * corpo;
  const xf = junto ? -total / 2 : (-wf * corpo) / 2, yf = junto ? corpo * 0.36 : -corpo * 0.14;
  const yt = junto ? corpo * 0.36 : corpo * 0.9, h = corpo * 1.16;
  const palavra = (t: string, k: number, dy: number) => <text key={k} x={junto ? xf + (wf + esp) * corpo : (-wt[k]! * corpo) / 2} y={yt + dy} fontSize={corpo} fill={c.forte} style={{ letterSpacing: `${APERTO}em` }}>{t}</text>;
  return (
    <g opacity={clamp01(c.u * 8)}>
      <clipPath id={`${c.id}t`}><rect x={-c.quadro} y={yt - corpo * 0.86} width={c.quadro * 2} height={h} /></clipPath>
      {fixa && <text x={xf} y={yf} fontSize={corpo} fill={c.tinta} style={{ letterSpacing: `${APERTO}em` }}>{fixa}</text>}
      <g clipPath={`url(#${c.id}t)`}>
        {i > 0 && v < 1 && palavra(vez[i - 1]!.texto, i - 1, -h * v)}
        {palavra(vez[i]!.texto, i, h * (1 - v))}
      </g>
    </g>
  );
};

/** As letras vêm de longe, cada uma de um lado, girando, e se juntam na palavra. */
const Junta = (c: Ctx) => <Todas c={c} cor={daFrase(c)} cada={l => { const s = c.u - acaso(l.n, 4) * 0.1; if (s <= 0) return null; const v = passa(s, 0, 0.66, "saida"), a = acaso(l.n, 5) * Math.PI * 2, d = c.p.corpo * (1.6 + 1.6 * acaso(l.n, 6)) + c.p.larg * 0.16; return { x: Math.cos(a) * d * (1 - v), y: Math.sin(a) * d * (1 - v), giro: (acaso(l.n, 7) - 0.5) * 520 * (1 - v), sx: 0.55 + 0.45 * v, sy: 0.55 + 0.45 * v, o: clamp01(s * 7) }; }} />;

/* ---- os dez da letra com som (2026-12-27): cada gesto é uma coisa que se ouve ---- */

/* O SOM VEM PRIMEIRO: cada som tem o tamanho dele, e o texto é qualquer um. Por isso quem faz som acontece num segundo
   que não depende de quantas letras há: a letra cai numa das teclas que o arquivo tem (scripts/sfx_letras.py), e a linha,
   a campainha e o golpe têm segundo fixo, o mesmo do `atraso` no tela.json (tests/letras_com_som.test.ts confere). */
/** os segundos das teclas de `type-short`, dos tiques de `letter-ticks` e dos tipos de `typewriter-line` */
export const TECLAS = [0, 0.13, 0.21, 0.32, 0.43, 0.49, 0.565, 0.7, 0.785, 0.875, 1.01];
export const TIQUES = Array.from({ length: 20 }, (_, i) => i * 0.05);
export const TIPOS = [0, 0.09, 0.18, 0.35, 0.54, 0.73, 0.9, 1.09, 1.26, 1.39, 1.56, 1.69, 1.88];
/** em que segundo a letra `k` de `n` aparece: a primeira na primeira tecla, a última na última */
export const naTecla = (k: number, n: number, teclas: readonly number[]) => teclas[n < 2 ? 0 : Math.round((k * (teclas.length - 1)) / (n - 1))]!;
const quantas = (u: number, n: number, teclas: readonly number[]) => { let v = 0; while (v < n && naTecla(v, n, teclas) <= u + 1e-6) v++; return Math.max(1, v); };
/** o segundo de cada coisa que se ouve além das letras */
export const GOLPE = { linha: 1.05, outroLado: 0.75, rasga: 0.3, gagueja: 1.24, risca: 0.3, visto: 1.9, faisca: 2.3, sino: 2.02, carro: 2.29, cai: 0.1 } as const;
const PASSO_EMPILHA = 0.6;
/** Uma estrela de quatro pontas que acende e apaga (`v` de 0 a 1). */
const Estrela: React.FC<{ x: number; y: number; r: number; v: number; cor: string }> = ({ x, y, r, v, cor }) => {
  const k = v <= 0 || v >= 1 ? 0 : Math.min(1, Math.sin(Math.PI * v) * 1.5) * r, a = k * 0.13;
  return k > 0.3 ? <path transform={`translate(${n2(x)} ${n2(y)})`} d={`M0 ${n2(-k)}L${n2(a)} ${n2(-a)}L${n2(k)} 0L${n2(a)} ${n2(a)}L0 ${n2(k)}L${n2(-a)} ${n2(a)}L${n2(-k)} 0L${n2(-a)} ${n2(-a)}Z`} fill={cor} opacity={Math.min(1, k / r)} /> : null;
};

/** Alguém digita: letra por letra, com o cursor fino que só pisca quando a mão para. */
const Digita = (c: Ctx) => {
  const n = quantas(c.u, c.p.letras.length, TECLAS), ult = c.p.letras[n - 1]!, parado = c.u - TECLAS.at(-1)! - 0.08;
  const aceso = n < c.p.letras.length || (parado % 0.9 < 0.45 && parado < 1.8);
  return (
    <>
      <Todas c={c} cor={daFrase(c)} cada={l => (l.n < n ? {} : null)} />
      {aceso && <rect x={ult.cx + ult.l / 2 + c.p.corpo * 0.06} y={ult.cy - c.p.corpo * 0.54} width={Math.max(3, c.p.corpo * 0.035)} height={c.p.corpo * 1.08} fill={c.forte} />}
    </>
  );
};

/** Cai de perto e carimba o quadro: quatro quadros de queda, a pancada, e os risquinhos que saltam em volta. */
const Carimba = (c: Ctx) => {
  const cai = passa(c.u, 0, GOLPE.cai, "entrada"), s = c.u - GOLPE.cai, assenta = s > 0 ? 0.05 * Math.exp(-15 * s) : 0;
  const k = cai < 1 ? 1.95 - 0.9 * cai : 1 + assenta, a = passa(s, 0, 0.36, "saida"), n = 18;
  return (
    <>
      <g transform={`scale(${k.toFixed(4)})`} opacity={cai < 1 ? 0.08 + 0.5 * cai * cai : 1}><Todas c={c} /></g>
      {s > 0 && a < 1 && Array.from({ length: n }, (_, i) => {
        const g = (i / n) * Math.PI * 2 + 0.1, rx = c.p.larg / 2 + c.p.corpo * (0.12 + 0.34 * a), ry = c.p.alt / 2 + c.p.corpo * (0.14 + 0.3 * a), l = c.p.corpo * 0.12 * (1 - a);
        const x = Math.cos(g) * rx, y = Math.sin(g) * ry, d = Math.hypot(x, y) || 1;
        return <line key={i} x1={x} y1={y} x2={x + (x / d) * l} y2={y + (y / d) * l} stroke={c.tinta} strokeWidth={Math.max(2.5, c.p.corpo * 0.018)} strokeLinecap="round" opacity={0.9 * (1 - a)} />;
      })}
    </>
  );
};

/** Uma palavra por vez, embaixo: a nova bate, as de antes sobem um degrau e se apagam. */
const Empilha = (c: Ctx) => {
  const ditas = [...(c.trocas ?? [])].filter(t => t?.texto).sort((a, b) => a.em - b.em);
  const linhas = c.texto.includes("|") ? c.texto.split("|") : c.texto.split(/\s+/);
  const vez = [...(c.texto.trim() ? linhas.map(t => t.trim()).filter(Boolean).map((texto, i) => ({ texto, em: i * PASSO_EMPILHA })) : [])].concat(ditas);
  // (com as palavras ditas, o texto é só a primeira da pilha)
  if (ditas.length && c.texto.trim()) vez.splice(0, vez.length, { texto: c.texto.replace(/\|/g, " ").trim(), em: 0 }, ...ditas);
  const mede = (t: string) => Array.from(t.replace(/\*/g, "")).reduce((s, ch) => s + avanco(ch, c.pilha, c.peso), 0);
  const corpo = Math.min(c.alt / 3.05, c.larg / Math.max(...vez.map(t => mede(t.texto)))), degrau = corpo * 1.02;
  const i = vez.reduce((v, t, k) => (c.u >= t.em ? k : v), -1);
  if (i < 0) return <g />;
  const s = c.u - vez[i]!.em, sobe = i ? passa(s, 0.03, 0.2, "saida") : 1, bate = passa(s, 0, 0.1, "saida");
  const luz = (d: number) => (d <= 0 ? 1 : d < 1 ? 1 - 0.34 * d : d < 2 ? 0.66 - 0.32 * (d - 1) : Math.max(0, 0.34 * (3 - d)));
  return (
    <>{vez.slice(Math.max(0, i - 3), i + 1).map((t, j, l) => {
      const atras = l.length - 1 - j, d = atras ? atras - 1 + sobe : 0, k = atras ? 1 : 1.26 - 0.26 * bate;
      return luz(d) > 0.01 ? <g key={i - atras} opacity={luz(d) * (atras ? 1 : clamp01(0.35 + s * 40))} transform={`translate(0 ${n2(c.alt / 2 - corpo * 0.62 - d * degrau)}) scale(${k.toFixed(4)})`}><text textAnchor="middle" y={corpo * 0.36} fontSize={corpo} style={{ letterSpacing: `${APERTO}em` }} fill={atras === 0 && t.texto.includes("*") ? c.forte : c.tinta}>{t.texto.replace(/\*/g, "")}</text></g> : null;
    })}</>
  );
};

/** Letra por letra, cada uma sobe um pouco; a linha embaixo abre do meio e uma estrela pisca no canto. */
const Sublinha = (c: Ctx) => {
  const n = c.p.letras.length, fim = GOLPE.linha, l = c.p.linhas.at(-1)!, a = passa(c.u, fim, 0.34, "saida"), y = c.p.alt / 2 + c.p.corpo * 0.3;
  const p1 = c.p.linhas[0]!;
  return (
    <>
      <Todas c={c} cor={daFrase(c)} cada={x => { const em = naTecla(x.n, n, TIQUES), v = passa(c.u, em, 0.13, "saida"); return c.u < em ? null : { y: (1 - v) * c.p.corpo * 0.26, o: 0.25 + 0.75 * v }; }} />
      {a > 0 && <rect x={-(l.l / 2) * a} y={y} width={l.l * a} height={Math.max(3, c.p.corpo * 0.045)} rx={2} fill={c.forte} />}
      <Estrela x={p1.x + p1.l + c.p.corpo * 0.26} y={p1.cy - c.p.corpo * 0.5} r={c.p.corpo * 0.2} v={(c.u - fim) / 0.6} cor={c.forte} />
    </>
  );
};

/** Uma linha entra pela esquerda, a de baixo pela direita, e cada uma freia no lugar. Numa linha só, quem vem da direita é um traço. */
const Cruza = (c: Ctx) => {
  const so = c.p.linhas.length < 2 ? c.p.linhas[0] : undefined, r = passa(c.u, GOLPE.outroLado, 0.26, "saida");
  return <>{c.p.linhas.map((l, i) => {
    const s = c.u - (i ? GOLPE.outroLado + (i - 1) * 0.08 : 0), lado = i % 2 ? 1 : -1;
    if (s <= 0) return null;
    const v = passa(s, 0, 0.26, "saida"), volta = s > 0.26 ? c.p.corpo * 0.04 * Math.exp(-14 * (s - 0.26)) * Math.sin(30 * (s - 0.26)) : 0;
    const fora = c.quadro / 2 + l.l / 2 + c.p.corpo * 0.2;
    return (
      <g key={i}>
        {v < 1 && [-0.24, 0.02, 0.25].map((y, k) => <rect key={k} x={lado * ((1 - v) * fora + l.l / 2) - (lado < 0 ? c.p.larg * 0.5 : 0)} y={l.cy + y * c.p.corpo} width={c.p.larg * 0.5} height={Math.max(2, c.p.corpo * 0.014)} fill={c.tinta} opacity={0.35 * (1 - v)} />)}
        <g transform={`translate(${n2(lado * (1 - v) * fora - lado * volta)} 0)`}><Todas c={c} so={i} cor={x => (c.p.temForte ? daFrase(c)(x) : i ? c.forte : c.tinta)} /></g>
      </g>
    );
  })}
    {so && r > 0 && <rect x={so.x + (1 - r) * (c.quadro / 2 + so.l)} y={c.p.alt / 2 + c.p.corpo * 0.2} width={so.l} height={Math.max(4, c.p.corpo * 0.07)} rx={2} fill={c.forte} />}
  </>;
};

/** O sinal falha: a palavra se rasga em fatias que trocam a cada três quadros, volta inteira, gagueja para os lados e firma. */
const Falha = (c: Ctx) => {
  const g = c.u - GOLPE.rasga, rasga = g >= 0 && g < 0.55, e = c.u - GOLPE.gagueja, gago = e >= 0 && e < 0.5, q = Math.floor(g / 0.05), r = c.p.corpo;
  const w = c.p.larg + r, h = c.p.alt + r * 0.3, n = Math.max(9, Math.round(h / (r * 0.095)));
  if (rasga) return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const some = acaso(i, q + 2) < 0.1, x = (acaso(i, q) - 0.5) * r * (acaso(i, q + 40) < 0.3 ? 0.75 : 0.32), y = -h / 2 + (i * h) / n;
        return some ? null : <g key={i}><clipPath id={`${c.id}g${i}`}><rect x={-c.quadro} y={y} width={c.quadro * 2} height={h / n + 0.3} /></clipPath><g clipPath={`url(#${c.id}g${i})`}><g transform={`translate(${n2(x)} 0)`}><Todas c={c} cor={acaso(i, q + 9) < 0.22 ? () => c.forte : daFrase(c)} /></g></g></g>;
      })}
      {Array.from({ length: 6 }, (_, i) => <rect key={`b${i}`} x={(acaso(i, q + 60) - 0.5) * w * 1.15} y={(acaso(i, q + 70) - 0.5) * h * 1.5} width={r * (0.12 + 0.4 * acaso(i, q + 80))} height={Math.max(3, r * 0.03)} fill={i % 3 ? c.tinta : c.forte} opacity={0.85} />)}
    </>
  );
  const lado = Math.floor(e / 0.1) % 2 ? 1 : -1;
  return (
    <>
      {gago && [6, 5, 4, 3, 2, 1].map(k => <g key={k} transform={`translate(${n2(lado * k * r * 0.075)} 0)`} opacity={0.34 - k * 0.035}><Todas c={c} cor={() => c.forte} /></g>)}
      <g opacity={clamp01(c.u / 0.16)}><Todas c={c} cor={daFrase(c)} /></g>
    </>
  );
};

/** Um pincel risca duas vezes embaixo, sem levantar, e um visto fecha do lado. */
const Rabisca = (c: Ctx) => {
  const r = c.p.corpo, l = c.p.linhas.at(-1)!, x0 = l.x - r * 0.02, x1 = l.x + l.l + r * 0.12, y0 = c.p.alt / 2 + r * 0.3, y1 = y0 + r * 0.17, n = 26;
  const mao = (i: number, s: number) => (Math.sin(i * 0.62 + s) * 0.8 + Math.sin(i * 0.27 + s * 2) * 0.5 + (acaso(i, s) - 0.5) * 0.35) * r * 0.034;
  const ida = Array.from({ length: n + 1 }, (_, i) => `${n2(x0 + ((x1 - x0) * i) / n)} ${n2(y0 + mao(i, 1))}`), volta = Array.from({ length: n + 1 }, (_, i) => `${n2(x1 - r * 0.03 - ((x1 - x0) * i) / n)} ${n2(y1 + mao(i, 4))}`);
  const v = clamp01((c.u - GOLPE.risca) / 1.2), vis = passa(c.u, GOLPE.visto, 0.14, "saida"), g = Math.max(4, r * 0.064), xv = x1 + r * 0.16;
  // o visto fica à direita da frase: uma frase que enche o quadro anda um pouco para a esquerda e encolhe para ele caber
  const lado = c.p.larg / 2 + r * 0.85, meio = c.quadro * 0.47, dx = Math.min(Math.max(0, lado - meio), r * 0.42), s = Math.min(1, meio / (lado - dx));
  return (
    <g transform={`scale(${s.toFixed(4)}) translate(${n2(-dx)} 0)`}>
      <g opacity={clamp01(c.u / 0.18)}><Todas c={c} cor={daFrase(c)} /></g>
      {v > 0 && <path d={`M${ida.join("L")}L${n2(x1 + r * 0.05)} ${n2(y0 + r * 0.06)}L${volta.join("L")}`} pathLength={1} strokeDasharray={`${v.toFixed(4)} 2`} fill="none" stroke={c.forte} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" />}
      {vis > 0 && <path d={`M${n2(xv)} ${n2(l.cy + r * 0.02)}l${n2(r * 0.15)} ${n2(r * 0.18)}l${n2(r * 0.3)} ${n2(-r * 0.46)}`} pathLength={1} strokeDasharray={`${vis.toFixed(4)} 2`} fill="none" stroke={c.forte} strokeWidth={g * 1.25} strokeLinecap="round" strokeLinejoin="round" />}
      {[[-0.52, -0.95, 0], [0.56, 0.62, 0.08], [0.3, -1, 0.16]].map(([x, y, a], i) => <Estrela key={i} x={x! * c.p.larg} y={y! * r} r={r * 0.15} v={(c.u - GOLPE.faisca - a!) / 0.55} cor={c.tinta} />)}
    </g>
  );
};

/** Máquina de escrever: o papel anda e a letra bate sempre no mesmo ponto; no fim da linha o carro volta e a frase fica no meio. */
const Maquina = (c: Ctx) => {
  const ls = c.p.letras, n = quantas(c.u, ls.length, TIPOS), v = passa(c.u, GOLPE.carro, 0.34, "meio"), r = c.p.corpo;
  const ult = ls[n - 1]!, ponta = (l: Letra) => l.cx + l.l / 2;
  const x = -ponta(ult) * (1 - v), y = -ult.cy * (1 - v), treme = c.u < GOLPE.sino ? r * 0.02 * Math.exp(-40 * (c.u - naTecla(n - 1, ls.length, TIPOS))) : 0;
  // a folha tem duas vezes a frase, para a linha correr inteira sem ser cortada; na volta do carro a câmera chega perto e a frase fica grande para ler
  const batendo = c.p.larg * 2 + r * 0.5, lida = c.p.larg + r * 0.9, w = batendo + (lida - batendo) * v, h = c.p.alt + r * (2 - v), perto = (l: number) => Math.min(1, (c.quadro * 0.9) / l);
  const cabe = perto(batendo) + (perto(lida) - perto(batendo)) * v;
  return (
    <g opacity={clamp01(c.u / 0.1 + 0.4)} transform={`scale(${cabe.toFixed(4)})`}>
      <clipPath id={`${c.id}m`}><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r * 0.12} /></clipPath>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r * 0.12} fill={c.tinta} fillOpacity={0.05} stroke={c.tinta} strokeOpacity={0.32} strokeWidth={Math.max(2, r * 0.016)} />
      <g clipPath={`url(#${c.id}m)`}>
        <g transform={`translate(${n2(x)} ${n2(y + treme)})`}><Todas c={c} cor={daFrase(c)} cada={l => (l.n < n ? {} : null)} /></g>
        {v <= 0 && <rect x={r * 0.05} y={-r * 0.56} width={Math.max(3, r * 0.03)} height={r * 1.12} fill={c.forte} />}
      </g>
      <Estrela x={w / 2 - r * 0.45} y={-h / 2 + r * 0.42} r={r * 0.2} v={(c.u - GOLPE.sino) / 0.5} cor={c.forte} />
    </g>
  );
};

/** quanto dura a tensão antes do golpe: a subida do som é do mesmo tamanho */
export const TENSAO = 1.95;
/** As letras boiam longe e apagadas, o ar puxa tudo para o meio cada vez mais rápido, e a palavra bate com um clarão e um anel. */
const Impacto = (c: Ctx) => {
  const q = clamp01(c.u / TENSAO), puxa = Math.pow(q, 4.2), s = c.u - TENSAO, r = c.p.corpo, meia = Math.min(c.quadro * 0.46, c.p.larg * 0.95), alto = Math.max(c.alt * 0.5, r * 1.1);
  if (s < 0) return (
    <>
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2, d = 1.12 - 0.72 * puxa, x = Math.cos(a) * meia * d, y = Math.sin(a) * alto * d, k = 0.8;
        return <line key={i} x1={x} y1={y} x2={x * k} y2={y * k} stroke={c.tinta} strokeWidth={Math.max(2, r * 0.012)} opacity={(0.12 + 0.45 * puxa) * clamp01(c.u * 4)} />;
      })}
      <Todas c={c} cada={l => {
        const a = (l.n * 0.382 + 0.12 * acaso(l.n, 21) + 0.45) * Math.PI * 2, d = 0.6 + 0.4 * acaso(l.n, 22), boia = Math.sin(c.u * 1.3 + l.n) * r * 0.03;
        return { x: (Math.cos(a) * meia * d - l.cx) * (1 - puxa), y: (Math.sin(a) * alto * 0.8 * d - l.cy) * (1 - puxa) + boia * (1 - q), giro: (acaso(l.n, 23) - 0.5) * 190 * (1 - puxa), sx: 0.5 + 0.5 * puxa, sy: 0.5 + 0.5 * puxa, o: (0.28 + 0.65 * Math.pow(q, 2.5)) * clamp01(c.u * 3), cor: c.tinta };
      }} />
    </>
  );
  const a = passa(s, 0, 1, "saida"), k = 1 + 0.12 * Math.exp(-11 * s), R = r * 0.3 + a * Math.max(meia * 1.02, r * 2);
  return (
    <>
      <radialGradient id={`${c.id}i`}><stop offset="0" stopColor={c.forte} stopOpacity={0.85} /><stop offset="1" stopColor={c.forte} stopOpacity={0} /></radialGradient>
      {s < 0.22 && <circle r={r * 1.25} fill={`url(#${c.id}i)`} opacity={Math.pow(1 - s / 0.22, 1.4)} />}
      {s < 1.3 && <circle r={R} fill="none" stroke={c.tinta} strokeWidth={Math.max(2, r * 0.02)} opacity={0.75 * (1 - passa(s, 0.1, 1.2, "saida"))} />}
      <g transform={`scale(${k.toFixed(4)})`}><Todas c={c} /></g>
    </>
  );
};

/** O nome desabrocha: aberto e com luz, um anel cresce do meio, três estrelas piscam e a luz assenta. */
const Floresce = (c: Ctx) => {
  const v = passa(c.u, 0.04, 0.42, "meio"), a = passa(c.u, 0.08, 1, "saida"), luz = clamp01(c.u / 0.35) * (1 - 0.88 * passa(c.u, 0.6, 0.7, "meio")), r = c.p.corpo;
  const abre = (l: Letra) => ({ x: l.cx * 0.24 * (1.4 - 0.4 * v) });
  return (
    <>
      <circle r={r * 0.2 + a * Math.min(c.p.larg * 0.37, c.quadro * 0.3)} fill="none" stroke={c.forte} strokeWidth={Math.max(2, r * 0.022)} opacity={0.85 * clamp01(c.u * 8) * (1 - 0.65 * a)} />
      <g transform="scale(0.79)">
        {luz > 0.02 && <g opacity={luz * 0.75} style={{ filter: `blur(${n2(r * 0.11)}px)` }}><Todas c={c} cada={abre} cor={() => c.forte} /></g>}
        <g opacity={v}><Todas c={c} cada={abre} cor={daFrase(c)} /></g>
      </g>
      {[[-0.4, -0.95, 0], [0, -1.35, 0.14], [0.42, -0.82, 0.07]].map(([x, y, t], i) => <Estrela key={i} x={x! * c.p.larg} y={y! * r} r={r * 0.17} v={(c.u - 0.2 - t!) / 0.75} cor={c.forte} />)}
    </>
  );
};

/** A palavra que vai embora: `v` de 0 a 1. */
const Vai: React.FC<{ c: Ctx; sai: SaidaViva; s: number; children: React.ReactNode }> = ({ c, sai, s, children }) => {
  const v = clamp01(s / DURA_A_SAIDA[sai]), r = c.p.corpo;
  if (v <= 0) return <>{children}</>;
  if (v >= 1) return null;
  if (sai === "varre") return (
    <>
      <g transform={`translate(${n2(-(c.quadro / 2 + c.p.larg) * v * v)} 0) skewX(${n2(14 * v)})`} opacity={1 - 0.6 * v}>{children}</g>
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={(0.55 - 1.5 * v + 0.12 * (i % 3)) * c.p.larg} y={((i + 0.5) / 9 - 0.5) * Math.max(c.p.alt, r) * 1.1} width={c.p.larg * 0.42} height={Math.max(2, r * 0.013)} fill={c.tinta} opacity={0.4 * Math.sin(Math.PI * v)} />)}
    </>
  );
  if (sai === "sobe") return <g transform={`translate(0 ${n2(-r * 1.9 * v * v)})`} opacity={1 - v}>{children}</g>;
  if (sai === "apaga") {
    const f = clamp01(s / 0.2), ponto = clamp01((s - 0.2) / 0.22);
    return f < 1 ? <g transform={`scale(${(1 + 0.2 * f * f).toFixed(4)} ${Math.max(0.02, 1 - Math.pow(f, 1.6)).toFixed(4)})`}>{children}</g> : <circle r={r * 0.05 * (1 - 0.5 * ponto)} fill={c.tinta} opacity={1 - ponto * ponto} />;
  }
  return <g opacity={1 - v}>{children}</g>;
};

/** Quando cada um dos dez está pronto e parado, em segundos (`empilha`: a primeira palavra). O gateway tem a mesma tabela
    (projeto_conferir.ts): um cartão que sai antes disso corta o gesto no meio. */
export const PRONTA_EM: Partial<Record<JeitoVivo, number>> = { digita: 1.01, carimba: 0.15, empilha: 0.1, sublinha: 1.4, cruza: 1.05, falha: 1.75, rabisca: 2.05, maquina: 2.65, impacto: 2.05, floresce: 0.5 };

const DESENHOS: Record<JeitoVivo, (c: Ctx) => React.ReactElement> = { pula: Pula, desliza: Desliza, gira: Gira, pinta: Pinta, caixa: Caixa, roleta: Roleta, sombra: Sombra, neon: Neon, cresce: Cresce, roda: Roda, traca: Traca, corre: Corre, holofote: Holofote, fileiras: Fileiras, embaralha: Embaralha, quadradinhos: Quadradinhos, gelatina: Gelatina, eco: Eco, troca: TrocaPalavra, junta: Junta, digita: Digita, carimba: Carimba, empilha: Empilha, sublinha: Sublinha, cruza: Cruza, falha: Falha, rabisca: Rabisca, maquina: Maquina, impacto: Impacto, floresce: Floresce };

/** A palavra viva, para pôr dentro de um <svg> com o zero no meio do lugar dela. */
export const LetrasVivas: React.FC<LetrasVivasProps> = props => {
  const id = React.useId().replace(/[^\w-]/g, "");
  if (props.u < 0 || !props.texto && !props.trocas?.length) return null;
  const p = compor(props.texto, props.pilha, props.peso, props.larg, props.alt, props.linhas);
  const corFinal = (l: Letra) => (!p.temForte || l.forte ? props.forte : props.tinta);
  const passo = Math.min(0.075, 0.62 / Math.max(1, p.letras.length));
  // (uma função de desenho, nunca um componente novo a cada quadro)
  const ctx: Ctx = { ...props, p, id, passo, corFinal }, desenho = DESENHOS[props.jeito](ctx);
  const saindo = props.sai && props.fim !== undefined ? props.u - (props.fim - DURA_A_SAIDA[props.sai]) : 0;
  return <g style={{ fontFamily: props.pilha, fontWeight: props.peso }}>{props.sai && saindo > 0 ? <Vai c={ctx} sai={props.sai} s={saindo}>{desenho}</Vai> : desenho}</g>;
};
