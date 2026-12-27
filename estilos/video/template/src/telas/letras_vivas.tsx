import React from "react";
import { clamp01 } from "../take";
import { medir, passa } from "./letreiro";

/* AS LETRAS VIVAS: vinte jeitos de uma palavra (ou uma frase curta) chegar na tela. Cada jeito é uma conta do tempo `u`
   (segundos desde a entrada): nada guarda estado, então qualquer quadro sai igual em qualquer ordem. O desenho tem o zero
   no MEIO do bloco e não pinta chão nenhum: quem usa põe em cima da gravação, de um cartão ou de uma cor.
   Quem usa hoje: a tela `palavra_viva` (qualquer estilo) e a `letras_na_batida` (Animado). */

export const JEITOS_VIVOS = [
  "pula", "desliza", "gira", "pinta", "caixa", "roleta", "sombra", "neon", "cresce", "roda",
  "traca", "corre", "holofote", "fileiras", "embaralha", "quadradinhos", "gelatina", "eco", "troca", "junta",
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

const DESENHOS: Record<JeitoVivo, (c: Ctx) => React.ReactElement> = { pula: Pula, desliza: Desliza, gira: Gira, pinta: Pinta, caixa: Caixa, roleta: Roleta, sombra: Sombra, neon: Neon, cresce: Cresce, roda: Roda, traca: Traca, corre: Corre, holofote: Holofote, fileiras: Fileiras, embaralha: Embaralha, quadradinhos: Quadradinhos, gelatina: Gelatina, eco: Eco, troca: TrocaPalavra, junta: Junta };

/** A palavra viva, para pôr dentro de um <svg> com o zero no meio do lugar dela. */
export const LetrasVivas: React.FC<LetrasVivasProps> = props => {
  const id = React.useId().replace(/[^\w-]/g, "");
  if (props.u < 0 || !props.texto && !props.trocas?.length) return null;
  const p = compor(props.texto, props.pilha, props.peso, props.larg, props.alt, props.linhas);
  const corFinal = (l: Letra) => (!p.temForte || l.forte ? props.forte : props.tinta);
  const passo = Math.min(0.075, 0.62 / Math.max(1, p.letras.length));
  // (uma função de desenho, nunca um componente novo a cada quadro)
  return <g style={{ fontFamily: props.pilha, fontWeight: props.peso }}>{DESENHOS[props.jeito]({ ...props, p, id, passo, corFinal })}</g>;
};
