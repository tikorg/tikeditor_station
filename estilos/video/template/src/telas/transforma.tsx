import React from "react";
import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { clamp01, Shutter } from "../take";
import { alpha, FPS, fonts, mix } from "../theme";
import { deriva } from "./motion";

/* AS PEÇAS DO FILME QUE SE TRANSFORMA (2026-12-21). Uma tela só, do começo ao fim, em que cada cena nasce de uma
   forma da anterior: nada entra do nada, nada corta. O filme é uma lista de CENAS, e cada cena diz só para onde
   cada forma vai. Quem não foi citado fica onde está.

   - `<Plano>`: o quadro com o zero no meio, um tico inclinado, que nunca para.
   - `<Formas cenas>`: as formas (retângulos de canto redondo: ponto, traço, pílula, cartão, célula, chão) indo de
     uma cena à outra. Uma forma nova `nasce` de outra; uma que acaba se `funde` em outra. Sem isso a tela recusa.
   - `<Letras>`: a palavra que sobe letra por letra de trás de uma linha (ou sai do desfoque) e vai embora junta.
   - `<Roleta>`: uma lista que gira depressa e freia na escolhida. `<Risco>`: o traço que sublinha.
   - `segue(t, v0, passos)`: um número que muda de alvo várias vezes, para o que não é forma.

   Medidas em px de um quadro cujo lado menor tem 1080, com o zero no MEIO: a mesma cena serve em pé e deitada.
   Tudo é função do quadro. O borrão de movimento entra sozinho quando algo corre (só no render). */

export type Curva = "mola" | "expo" | "saida" | "entrada" | "meio" | "freia" | "corte";
const CURVAS: Record<Curva, (p: number) => number> = {
  // passa um pouco do alvo e assenta
  mola: p => (p >= 1 ? 1 : 1 - Math.exp(-6.2 * p) * (Math.cos(8.2 * p) + 0.756 * Math.sin(8.2 * p)) * (1 - p ** 6)),
  // devagar, depressa, devagar: a forma que atravessa o quadro
  expo: p => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2),
  saida: p => 1 - (1 - p) ** 4,
  entrada: p => p ** 3,
  meio: p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  // já sai correndo e vai parando: a câmera que se afasta
  freia: p => 1 - (1 - p) ** 2.2,
  corte: p => (p > 0 ? 1 : 0),
};
const anda = (t: number, em: number, dura: number, curva: Curva) => CURVAS[curva](clamp01(dura > 0 ? (t - em) / dura : t >= em ? 1 : 0));

/** Um alvo novo de um número: em que segundo começa a ir, quanto leva, para quanto e em que curva. */
export type Passo = [em: number, dura: number, valor: number, curva?: Curva];
/** O valor no segundo `t` de um número que muda de alvo várias vezes (um alvo novo no meio do caminho não dá tranco). */
export const segue = (t: number, inicio: number, passos: Passo[]) => passos.reduce((v, [em, dura, valor, curva = "expo"]) => v + (valor - v) * anda(t, em, dura, curva), inicio);

/** Uma forma: o meio dela (`x`, `y`, do meio do quadro), a largura, a altura, o canto, o giro (graus) e a cor (#rrggbb). */
export type Pose = {
  x: number;
  y: number;
  l: number;
  a: number;
  raio: number;
  giro: number;
  cor: string;
  /** 0 some, 1 cheia */
  opaca: number;
  /** 0 a 1: a luz redonda no meio dela (o que dá profundidade ao chão e às formas grandes) */
  luz: number;
  /** 0 a 1: um vidro (deixa ver o que está atrás, com a beira acesa) */
  vidro: number;
  /** 0 a 1: a sombra no chão */
  sombra: number;
  /** quem fica na frente (maior = na frente); muda no começo da cena */
  z: number;
};
const NEUTRA: Pose = { x: 0, y: 0, l: 0, a: 0, raio: 0, giro: 0, cor: "#ffffff", opaca: 1, luz: 0, vidro: 0, sombra: 0, z: 0 };
/** O que muda numa forma nesta cena. `atraso`: sai depois das outras (s). `nasce`: de que forma ela sai, na primeira cena
    dela. `funde`: em que forma ela entra e some. */
export type Muda = Partial<Pose> & { atraso?: number; nasce?: string; funde?: string };
export type Cena = { em: number; dura?: number; curva?: Curva; formas: Record<string, Muda> };

const entre = (a: Pose, b: Pose, p: number, z: number): Pose => {
  const n = (k: "x" | "y" | "l" | "a" | "raio" | "giro") => a[k] + (b[k] - a[k]) * p;
  const q = clamp01(p);
  const f = (k: "opaca" | "luz" | "vidro" | "sombra") => a[k] + (b[k] - a[k]) * q;
  return { x: n("x"), y: n("y"), l: Math.max(0, n("l")), a: Math.max(0, n("a")), raio: Math.max(0, n("raio")), giro: n("giro"), cor: a.cor === b.cor ? b.cor : mix(a.cor, b.cor, q), opaca: f("opaca"), luz: f("luz"), vidro: f("vidro"), sombra: f("sombra"), z };
};

/** As formas no segundo `t`. Lança uma frase quando uma forma aparece do nada: é a regra do filme. */
export const formasEm = (cenas: Cena[], t: number): Record<string, Pose> => {
  const [abre, ...resto] = cenas;
  const agora: Record<string, Pose> = {};
  const alvo: Record<string, Pose> = {};
  for (const [id, m] of Object.entries(abre?.formas ?? {})) agora[id] = alvo[id] = { ...NEUTRA, ...soPose(m) };
  let antes = abre?.em ?? 0;
  resto.forEach((cena, i) => {
    const onde = `cena ${i + 2} (${cena.em} s)`;
    if (cena.em < antes) throw new Error(`${onde}: as cenas vão em ordem de tempo`);
    antes = cena.em;
    const partida = { ...agora };
    const nascem = new Set<string>();
    for (const [id, m] of Object.entries(cena.formas)) {
      if (!alvo[id]) {
        if (!m.nasce || !alvo[m.nasce]) throw new Error(`${onde}: a forma "${id}" aparece do nada. Diga de qual forma da cena anterior ela nasce: nasce: "${Object.keys(alvo).at(-1) ?? "ponto"}"`);
        alvo[id] = { ...alvo[m.nasce]! };
        nascem.add(id);
      }
      alvo[id] = { ...alvo[id]!, ...soPose(m) };
    }
    for (const [id, m] of Object.entries(cena.formas)) {
      if (m.funde && !alvo[m.funde]) throw new Error(`${onde}: "${id}" se funde em "${m.funde}", que não existe`);
      if (m.funde) alvo[id] = { ...alvo[m.funde]!, z: (alvo[m.funde]!.z ?? 0) - 1 };
    }
    if (t < cena.em) return;
    // quem nasce sai de onde a mãe está AGORA (parada dentro dela enquanto espera a vez), por isso vem depois
    const fila = Object.entries(cena.formas).sort(([a], [b]) => Number(nascem.has(a)) - Number(nascem.has(b)));
    for (const [id, m] of fila) {
      if (nascem.has(id)) partida[id] = agora[m.nasce!]!;
      const p = anda(t, cena.em + (m.atraso ?? 0), cena.dura ?? 0.6, cena.curva ?? "expo");
      const pose = entre(partida[id]!, alvo[id]!, p, alvo[id]!.z);
      // quem se fundiu está debaixo da outra, do mesmo tamanho: some quando chega
      agora[id] = m.funde && p >= 1 ? { ...pose, opaca: 0 } : pose;
    }
  });
  return agora;
};
const soPose = ({ atraso: _a, nasce: _n, funde: _f, ...pose }: Muda): Partial<Pose> => pose;

/** O lado menor do quadro vale 1080: a escala das medidas do filme. */
const PlanoCtx = React.createContext({ W: 1080, H: 1920, k: 1 });
/** A metade do quadro nas medidas do filme (`mw` para os lados, `mh` para cima e para baixo) e a pose de uma forma que
    COBRE tudo, mesmo com o plano inclinado: é ela que vira o chão da próxima cena. */
export const useMeio = () => {
  const { W, H } = React.useContext(PlanoCtx);
  const d = Math.hypot(W, H) * 1.16;
  return { mw: W / 2, mh: H / 2, deitado: W > H, cobre: { x: 0, y: 0, l: d, a: d, raio: d / 2, giro: 0, luz: 1 } };
};

/** O quadro do filme: o chão (cor e luz), o zero no meio e o plano inteiro um tico inclinado, balançando sempre.
    `inclina` 0 = de frente. `atras`: o que fica entre o chão e o plano,
    sem inclinar (uma cena 3D). `largura`, `altura`: as do quadro (`useQuadro().layout`). */
export const Plano: React.FC<{ largura: number; altura: number; t: number; cor: string; luz?: number; inclina?: number; atras?: React.ReactNode; children?: React.ReactNode }> = ({ largura, altura, t, cor, luz = 1, inclina = 1, atras, children }) => {
  const k = Math.min(largura, altura) / 1080;
  const d = deriva(t * 1.6, 2.8 * inclina);
  const W = largura / k;
  const H = altura / k;
  return (
    <PlanoCtx.Provider value={{ W, H, k }}>
      <AbsoluteFill style={{ background: cor, overflow: "hidden" }}>
        <AbsoluteFill style={{ background: luzDe(cor, luz, Math.hypot(largura, altura) * 0.42) }} />
        {atras}
        <div style={{ position: "absolute", left: largura / 2, top: altura / 2, width: 0, height: 0, perspective: 1500 * k }}>
          <div style={{ position: "absolute", width: 0, height: 0, transform: `scale(${k.toFixed(5)}) translateY(${d.y.toFixed(2)}px) rotateX(${d.rx.toFixed(3)}deg) rotateY(${d.ry.toFixed(3)}deg) rotateZ(${(Math.sin(t * 0.7 + 2.2) * 1.9 * inclina).toFixed(3)}deg)` }}>{children}</div>
        </div>
      </AbsoluteFill>
    </PlanoCtx.Provider>
  );
};
/** A luz redonda no meio de uma cor: clareia uma cor escura, e escurece a beira de uma clara. */
const luzDe = (cor: string, luz: number, raio: number) => {
  const [meio, base, beira] = tonsDaLuz(cor, luz);
  return `radial-gradient(circle ${raio.toFixed(0)}px at 50% 50%, ${meio} 0%, ${base} 62%, ${beira} 100%)`;
};
/** As três cores da luz do chão: no meio, a 62% e na beira. */
export const tonsDaLuz = (cor: string, luz: number) => [mix(cor, "#ffffff", 0.1 * luz), cor, mix(cor, "#000000", 0.1 * luz)] as const;

/** Borra o que está dentro quando ele anda mais que `px` por quadro (só no render: o player anda limpo). */
export const Corre: React.FC<{ px: number; amostras?: number; children: React.ReactNode }> = ({ px, amostras = 10, children }) => (px > 1.5 && !getRemotionEnvironment().isPlayer ? <Shutter samples={amostras}>{children}</Shutter> : <>{children}</>);

/** Quanto a forma que mais anda andou entre dois instantes (px). */
export const passoDas = (a: Record<string, Pose>, b: Record<string, Pose>) =>
  Math.max(0, ...Object.keys(b).map(id => {
    const p = a[id];
    const q = b[id]!;
    if (!p || q.opaca <= 0) return 0;
    return Math.max(Math.abs(p.x - q.x) + Math.abs(p.l - q.l) / 2, Math.abs(p.y - q.y) + Math.abs(p.a - q.a) / 2, (Math.abs(p.giro - q.giro) * Math.max(q.l, q.a)) / 115);
  }));

/** `mexe`: a vida de uma forma em repouso (um pulo, um tremor), somada à pose. */
type Mexe = (id: string, t: number) => Partial<Pick<Pose, "x" | "y" | "l" | "a" | "giro">> | undefined;
const comVida = (poses: Record<string, Pose>, t: number, mexe?: Mexe) =>
  !mexe ? poses : Object.fromEntries(Object.entries(poses).map(([id, p]) => {
    const m = mexe(id, t);
    return [id, m ? { ...p, x: p.x + (m.x ?? 0), y: p.y + (m.y ?? 0), l: Math.max(0, p.l + (m.l ?? 0)), a: Math.max(0, p.a + (m.a ?? 0)), giro: p.giro + (m.giro ?? 0) } : p];
  }));

const Desenho: React.FC<{ em: number; cenas: Cena[]; ordem: string[]; mexe?: Mexe; dentro?: Dentro }> = ({ em, cenas, ordem, mexe, dentro }) => {
  const t = useCurrentFrame() / FPS - em;
  const { W, H } = React.useContext(PlanoCtx);
  const poses = comVida(formasEm(cenas, t), t, mexe);
  return (
    <>
      {ordem.map(id => {
        const p = poses[id];
        if (!p || p.opaca <= 0 || p.l < 0.5 || p.a < 0.5) return null;
        const chao = p.luz > 0 ? luzDe(p.cor, p.luz, Math.hypot(W, H) * 0.42) : p.cor;
        const vidro = `linear-gradient(120deg, ${alpha("#ffffff", 0.2)}, ${alpha("#ffffff", 0.05)} 55%, ${alpha("#ffffff", 0.12)})`;
        const canto = Math.min(p.raio, p.l / 2, p.a / 2);
        // (só o que vai DENTRO é recortado, e a sombra de 3 px que ninguém vê é folga: no plano inclinado, uma camada que
        //  acaba rente à forma sai com a beira em degraus)
        return (
          <div key={id} style={{ position: "absolute", left: p.x - p.l / 2, top: p.y - p.a / 2, width: p.l, height: p.a, borderRadius: canto, opacity: p.opaca, transform: p.giro ? `rotate(${p.giro.toFixed(3)}deg)` : undefined, boxShadow: `0 0 0 3px ${alpha("#000000", 0.004)}, 0 ${(26 * p.sombra).toFixed(1)}px ${(70 * p.sombra).toFixed(1)}px ${alpha("#000000", 0.32 * p.sombra)}` }}>
            {p.vidro < 1 && <div style={{ position: "absolute", inset: 0, background: chao, opacity: 1 - p.vidro, borderRadius: canto }} />}
            {p.vidro > 0 && <div style={{ position: "absolute", inset: 0, background: vidro, opacity: p.vidro, borderRadius: canto, boxShadow: `inset 0 0 0 2px ${alpha("#ffffff", 0.24)}` }} />}
            {dentro?.[id] && <div style={{ position: "absolute", inset: 0, borderRadius: canto, overflow: "hidden" }}>{dentro[id]!(p, t)}</div>}
          </div>
        );
      })}
    </>
  );
};
/** O que vai dentro de cada forma (um ícone, um texto curto), já recortado por ela; recebe a pose e o segundo. */
export type Dentro = Record<string, (pose: Pose, t: number) => React.ReactNode>;

/** As formas do filme. `em` = quando a tela começa (os segundos das cenas contam daí). */
export const Formas: React.FC<{ em: number; cenas: Cena[]; mexe?: Mexe; dentro?: Dentro }> = props => {
  const quadro = useCurrentFrame();
  const t = quadro / FPS - props.em;
  const agora = formasEm(props.cenas, t);
  const depois = formasEm(props.cenas, t + 1 / FPS);
  // quem está na frente é do QUADRO, nunca do instante: uma troca no meio do obturador piscaria
  const ordem = Object.keys(agora).sort((a, b) => agora[a]!.z - agora[b]!.z);
  return (
    <Corre px={passoDas(comVida(agora, t, props.mexe), comVida(depois, t + 1 / FPS, props.mexe))}>
      <Desenho {...props} ordem={ordem} />
    </Corre>
  );
};

/** Uma linha de texto do filme: `forte` = a palavra que manda (grossa e maior); as outras são finas e menores. */
export type Linha = { texto: string; forte?: boolean };
const SOBE = 0.32;
const SOLTA = 0.026;
/** O texto do filme: 2 a 5 palavras em uma ou duas linhas, no meio de (`x`, `y`). Entra em `em`: `sobe` (letra por letra,
    de trás de uma linha, padrão), `foco` (letra por letra, do desfoque) ou `vem` (inteiro, de baixo). Sai em `sai`,
    junto, para cima (`desce`: para baixo, quando há algo em cima), desfocando em 0,3 s. `corpo`: a altura da letra forte. */
export const Letras: React.FC<{ t: number; em: number; sai?: number; linhas: Linha[]; x?: number; y?: number; corpo?: number; cor?: string; entra?: "sobe" | "foco" | "vem"; desce?: boolean; largura?: number }> = ({ t, em, sai = 1e9, linhas, x = 0, y = 0, corpo = 130, cor = "#ffffff", entra = "sobe", desce = false, largura }) => {
  const { W } = React.useContext(PlanoCtx);
  if (t < em || t > sai + 0.42) return null;
  const cabe = largura ?? W * 0.86;
  let antes = 0;
  return (
    <div style={{ position: "absolute", left: x - W, width: 2 * W, top: y, transform: "translateY(-50%)", color: cor, textAlign: "center" }}>
      {linhas.filter(l => l.texto).map((l, i) => {
        const letras = [...l.texto];
        // a linha comprida encolhe para caber (a letra tem, em média, 0,56 do corpo; a fina, 0,5)
        const alto = Math.min(l.forte ? corpo : corpo * 0.68, cabe / Math.max(1, letras.length * (l.forte ? 0.56 : 0.5)));
        const vai = anda(t, sai + i * 0.035, 0.3, "entrada");
        const chega = entra === "vem" ? anda(t, em + i * 0.07, 0.4, "saida") : 1;
        const de = antes;
        antes += letras.length;
        return (
          <div key={i} style={{ fontFamily: fonts.display, fontWeight: l.forte ? 800 : 400, fontSize: alto, lineHeight: 1.06, letterSpacing: "-0.045em", whiteSpace: "pre", opacity: (1 - vai) * clamp01(chega * 1.4), filter: vai > 0 || chega < 1 ? `blur(${(vai * 22 + (1 - chega) * 16).toFixed(2)}px)` : undefined, transform: `translateY(${((desce ? 0.7 : -2.1) * vai * corpo + (1 - chega) * 1.3 * corpo).toFixed(2)}px)`, clipPath: entra === "sobe" && vai === 0 ? "inset(-30% -10% -14% -10%)" : undefined }}>
            {letras.map((letra, j) => {
              const q = entra === "vem" ? 1 : anda(t, em + (de + j) * SOLTA, SOBE, "saida");
              return (
                <span key={j} style={{ display: "inline-block", opacity: clamp01(q * 1.8), transform: entra === "sobe" && q < 1 ? `translateY(${((1 - q) * 1.05).toFixed(4)}em)` : undefined, filter: entra === "foco" && q < 1 ? `blur(${((1 - q) * 0.14).toFixed(4)}em)` : undefined }}>
                  {letra}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
/** Quando a última letra de um texto que entrou em `em` já pousou (para marcar o próximo). */
export const pousou = (em: number, linhas: Linha[]) => em + linhas.reduce((n, l) => n + l.texto.length, 0) * SOLTA + SOBE;

/** O traço que sublinha a palavra que importa: corre da esquerda em 0,3 s com a ponta acesa, e sai com o texto. */
export const Risco: React.FC<{ t: number; em: number; sai?: number; x?: number; y: number; l: number; cor?: string }> = ({ t, em, sai = 1e9, x = 0, y, l, cor = "#ffffff" }) => {
  const p = anda(t, em, 0.34, "meio");
  const vai = anda(t, sai, 0.25, "entrada");
  if (p <= 0 || vai >= 1) return null;
  const ponta = 1 - anda(t, em + 0.3, 0.35, "saida");
  return (
    <div style={{ position: "absolute", left: x - l / 2, top: y - vai * 120, width: l, height: 40, opacity: 1 - vai, filter: vai > 0 ? `blur(${(vai * 14).toFixed(1)}px)` : undefined }}>
      <svg width={l} height={40} viewBox={`0 0 ${l} 40`} style={{ position: "absolute", overflow: "visible" }}>
        <path d={`M 0 26 Q ${l * 0.45} 2 ${l} 12`} fill="none" stroke={cor} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${p.toFixed(4)} 2`} />
      </svg>
      {ponta > 0 && <div style={{ position: "absolute", left: l * p - 70, top: 14 - 40 + 24 * (1 - p) * (1 - p), width: 140, height: 80, opacity: ponta, background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(cor, 0.75)}, ${alpha(cor, 0.18)} 35%, ${alpha(cor, 0)} 70%)` }} />}
    </div>
  );
};

const Itens: React.FC<{ em: number; gira: (t: number) => number; itens: string[]; y: number; passo: number; corpo: number; cor: string; opaca: number }> = ({ em, gira, itens, y, passo, corpo, cor, opaca }) => {
  const t = useCurrentFrame() / FPS - em;
  const { W } = React.useContext(PlanoCtx);
  const onde = gira(t);
  const perto = Math.round(onde);
  return (
    <>
      {[-2, -1, 0, 1, 2].map(d => {
        const n = perto + d;
        const longe = Math.abs(n - onde);
        const brilha = clamp01(1.25 - longe);
        const texto = itens[((n % itens.length) + itens.length) % itens.length]!;
        return (
          <div key={n} style={{ position: "absolute", left: -W, width: 2 * W, top: y + (n - onde) * passo - corpo * 0.6, height: corpo * 1.2, lineHeight: `${corpo * 1.2}px`, textAlign: "center", whiteSpace: "pre", fontFamily: fonts.display, fontWeight: 700, letterSpacing: "-0.04em", fontSize: corpo, color: cor, opacity: opaca * Math.max(brilha, 0.34 * clamp01(2.2 - longe)), filter: longe > 0.5 ? `blur(${(Math.min(1.6, longe - 0.5) * 5).toFixed(2)}px)` : undefined, transform: `scale(${(1 - 0.16 * Math.min(2, longe)).toFixed(4)})` }}>
            {texto}
          </div>
        );
      })}
    </>
  );
};
/** A roleta: a lista gira depressa a partir de `em` e freia na `escolhida` depois de `dura` s. Só quem está no meio fica
    aceso; os vizinhos ficam apagados e fora de foco. Ponha uma forma (uma pílula de vidro) atrás do meio dela. */
export const Roleta: React.FC<{ inicio: number; em: number; dura: number; sai?: number; itens: string[]; escolhida: number; voltas?: number; y?: number; passo?: number; corpo?: number; cor?: string }> = ({ inicio, em, dura, sai = 1e9, itens, escolhida, voltas = 3, y = 0, passo = 150, corpo = 92, cor = "#ffffff" }) => {
  const t = useCurrentFrame() / FPS - inicio;
  if (!itens.length || t < em || t > sai + 0.25) return null;
  const fim = voltas * itens.length + escolhida;
  const gira = (s: number) => fim * anda(s, em, dura, "saida");
  const opaca = clamp01((t - em) / 0.18) * (1 - anda(t, sai, 0.22, "entrada"));
  return (
    <Corre px={Math.abs(gira(t + 1 / FPS) - gira(t)) * passo}>
      <Itens em={inicio} gira={gira} itens={itens} y={y} passo={passo} corpo={corpo} cor={cor} opaca={opaca} />
    </Corre>
  );
};
