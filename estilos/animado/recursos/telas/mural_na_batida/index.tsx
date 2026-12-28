import React, { useId, useMemo } from "react";
import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { useLadoDaPessoa } from "../../peca/atravessa";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { alpha, c, FPS, fonts, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { hex, Assinatura, larguraDe, medir, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { MidiaDoCartao } from "../videos/midia";
import { ALTO, camera, casa, cenas, chegaEm, erros, lugarDoNumero, monitor, pousaEm, type Caixa, type Cena, type CenaNoTempo, type Item } from "./conta";

/* O MURAL NA BATIDA (2026-12-27, o reel da cadeira): os vídeos do cliente estouram em volta a cada batida, um número cai
   algarismo por algarismo e vira janela para eles, tudo é puxado para dentro de uma tela, e a câmera entra nela: o que está lá
   dentro é o começo do próprio vídeo, então ele roda sem emenda. Cinco peças soltas, na ordem de quem escreve; `conta.ts` faz as
   contas. Sobre a gravação (`fundo: "gravacao"`) a parede fica atrás da pessoa recortada, e o número, por cima dela. */

export type MuralNaBatidaProps = TelaBase & { cenas?: Cena[]; fundo?: "cor" | "gravacao"; marca?: string; noite?: string; letra?: FonteDaMarca };

const semNulos = (v: unknown): unknown => (Array.isArray(v) ? v.map(semNulos) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== "").map(([k, x]) => [k, semNulos(x)])) : v);
const vai = (a: number, b: number, u: number) => a + (b - a) * u;
const lugar = (b: Caixa): React.CSSProperties => ({ position: "absolute", left: b.x, top: b.y, width: b.l, height: b.a });

type Cores = { marca: string; noite: string; claro: string };

const Conteudo: React.FC<{ item: Item; de: number; ate: number; n: number; l: number; parado: boolean; pilha: string; cores: Cores }> = ({ item, de, ate, n, l, parado, pilha, cores }) =>
  item.midia || !item.texto ? <MidiaDoCartao midia={item.midia} de={de} ate={ate} n={n} parado={parado} /> : (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: l * 0.09, background: n % 3 ? cores.claro : cores.marca, color: n % 3 ? "#17150f" : luminance(cores.marca) > 0.42 ? "#17150f" : "#ffffff", fontFamily: pilha, fontWeight: 800, fontSize: Math.min(l * 0.2, (l * 1.5) / Math.max(...item.texto.split(/\s+/).map(p => p.length))), lineHeight: 1.02, letterSpacing: "-0.03em", textAlign: "center" }}><span>{item.texto}</span></div>
  );

export const MuralNaBatida: React.FC<MuralNaBatidaProps> = ({ em, ate, cenas: pedidas, fundo, marca, noite, letra }) => {
  const { width: W, height: H } = useLayout();
  const t = useCurrentFrame() / FPS, k = Math.min(W, H), id = `mb${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const daLetra = fonteDaMarca(letra), pilha = daLetra ? `"${daLetra}"` : fonts.display;
  useLetra(pilha);
  const chave = JSON.stringify(pedidas ?? []);
  const lista = useMemo(() => {
    const l = semNulos(JSON.parse(chave)) as Cena[], falhas = erros(l, em, ate);
    if (falhas.length) throw new Error(`mural_na_batida: ${falhas.slice(0, 4).join(" · ")}`);
    return cenas(l, ate);
  }, [chave, em, ate]);
  const cores: Cores = { marca: hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff571c", noite: hex(noite) && luminance(noite) < 0.12 ? noite : mix(hex(marca) ? marca : c.accent, "#0a0a0d", 0.88), claro: "#f6f3ee" };
  const sobre = fundo === "gravacao", lado = useLadoDaPessoa();
  // sobre a gravação com a pessoa recortada: a parede e a tela atrás dela; o NÚMERO e os cartões de perto por cima (2026-12-27: o
  // número atrás do rosto comia a barba e o contorno do recorte aparecia). No quadro todo, a tela inteira sai de uma vez
  const atras = !sobre || lado !== "frente", frente = !sobre || lado !== "atras";
  // no editor tocam só os primeiros vídeos (o navegador não segura quinze); no vídeo que se baixa tocam todos os da parede
  const tocam = getRemotionEnvironment().isRendering ? 99 : 4;

  const proxima = (c0: CenaNoTempo, js: Cena["jeito"][]) => lista.find(x => x.i > c0.i && js.includes(x.jeito));
  const mon = monitor(W, H), suga = [...lista].reverse().find(x => x.jeito === "suga" && t >= x.em - 0.4), entra = suga && lista[suga.i + 1]?.jeito === "entra" ? lista[suga.i + 1] : undefined;
  const assina = lista.find(x => x.jeito === "assina" && t >= x.em);
  const temTela = !!suga && !assina && !lista.some(x => x.i > suga.i && x.jeito !== "entra" && t >= x.em);
  const q = entra && t >= entra.em ? passa(t, entra.em + 0.12, Math.max(0.5, entra.ate - entra.em - 0.16), "meio") * 0.35 + Math.min(1, Math.max(0, (t - entra.em - 0.12) / Math.max(0.5, entra.ate - entra.em - 0.16))) * 0.65 : 0;
  const cam = camera(mon.previa, W, H, q);
  const sobe = suga ? passa(t, suga.em - 0.1, 0.5, "mola") : 0;

  /* ---- os cartões ---- */
  let corrido = 0;
  const cartoes = lista.filter(x => x.jeito === "estoura").flatMap(x => {
    const some = proxima(x, ["suga", "assina", "estoura"]), base = corrido;
    corrido += x.itens.length;
    return x.itens.map((item, j) => ({ item, j, n: base + j, nasce: chegaEm(x, j), some, ate: some ? some.em + 0.95 : ate, casa: casa(j, W, H) }));
  });
  const minis = Math.max(1, cartoes.length);
  /** O lugar de um cartão dentro da tela: as duas fitas da linha do tempo, embaixo da prévia. */
  const naFita = (n: number): Caixa => {
    const { fora: f, previa: p } = mon, porFita = Math.max(4, Math.ceil(minis / 2)), x0 = f.x + f.l * 0.05, l = (f.l * 0.9) / porFita, y0 = p.y + p.a + f.a * 0.06, a = (f.y + f.a * 0.95 - y0) / 2;
    return { x: x0 + (n % porFita) * l + 2, y: y0 + Math.floor(n / porFita) * a + 2, l: l - 4, a: a - 4 };
  };
  const desenhaCartao = (x: (typeof cartoes)[number]) => {
    if (t < x.nasce || t >= x.ate) return null;
    const u = t - x.nasce, ks = x.casa, l0 = ks.l * k, frente = ks.z > 0, indo = x.some && t >= x.some.em ? x.some : undefined;
    // a câmera chega perto o tempo todo: os da frente andam mais que os da parede
    const perto = 1 + (0.012 + 0.03 * ks.z) * u, pop = passa(t, x.nasce, 0.36, "mola");
    let cx = W / 2 + (ks.x - 0.5) * W * perto, cy = H / 2 + (ks.y - 0.5) * H * perto + Math.sin(t * 0.9 + x.n * 1.7) * k * 0.004;
    let l = l0 * perto * (0.62 + 0.38 * pop), a = l * ALTO, giro = ks.giro, some = 1;
    if (indo?.jeito === "suga") {
      const p = passa(t, indo.em + 0.02 * (x.n % 9), 0.62, "meio"), alvo = naFita(x.n), arco = Math.sin(Math.PI * p) * k * 0.12 * (x.n % 2 ? 1 : -1);
      cx = vai(cx, alvo.x + alvo.l / 2, p) + arco; cy = vai(cy, alvo.y + alvo.a / 2, p) - Math.abs(arco) * 0.5;
      l = vai(l, alvo.l, p); a = vai(a, alvo.a, p); giro = vai(giro, 0, p) + Math.sin(Math.PI * p) * 40 * (x.n % 2 ? 1 : -1);
      if (p >= 1) return null;
    } else if (indo) { const p = passa(t, indo.em, 0.26, "entrada"); some = 1 - p; l *= 1 + 0.5 * p; a = l * ALTO; if (p >= 1) return null; }
    const branco = Math.max(0, 1 - u / 0.12), foco = frente && indo?.jeito !== "suga" ? k * 0.011 : 0;
    return (
      <div key={x.n} style={{ ...lugar({ x: cx - l / 2, y: cy - a / 2, l, a }), borderRadius: l * 0.055, overflow: "hidden", opacity: some, transform: `rotate(${giro.toFixed(2)}deg)`, filter: foco ? `blur(${foco.toFixed(1)}px)` : undefined, boxShadow: frente ? undefined : `0 ${(k * 0.012).toFixed(0)}px ${(k * 0.035).toFixed(0)}px ${alpha("#000000", 0.42)}` }}>
        <Conteudo item={x.item} de={x.nasce} ate={x.ate} n={x.n} l={l} parado={x.j >= tocam || frente} pilha={pilha} cores={cores} />
        {branco > 0 && <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: branco }} />}
      </div>
    );
  };

  /* ---- o número ---- */
  const numeros = lista.filter(x => x.jeito === "numero");
  const numero = [...numeros].reverse().find(x => t >= x.em - 0.3);
  const desenhaNumero = (x: CenaNoTempo) => {
    const some = proxima(x, ["suga", "assina", "numero"]);
    const letras = [...(x.texto ?? "").trim()], p = some && t >= some.em ? passa(t, some.em, some.jeito === "suga" ? 0.6 : 0.22, "meio") : 0;
    if (p >= 1) return null;
    const larg = letras.reduce((s, ch) => s + medir(ch, pilha, 800).avanco, 0) || 1, cabe = lugarDoNumero(W, H), corpo = Math.min(cabe.l / larg, cabe.corpo), alto = Math.max(...letras.map(ch => medir(ch, pilha, 800).sobe)) * corpo;
    // a linha pequena cabe entre a parede de cartões e o número: menor e mais embaixo que no papel, senão ela some neles
    const total = larg * corpo, meio = cabe.meio / H, corpoLinha = Math.min(corpo * 0.25, x.linha ? (W * 0.84) / Math.max(0.1, larguraDe(x.linha, 1, pilha)) : 99);
    const fim = pousaEm(x, letras.length - 1), abre = (i: number) => fim + x.passo * 0.75 + (i * x.passo) / 4;
    const alvo = mon.previa, s = some?.jeito === "suga" ? vai(1, (alvo.l * 0.72) / total, p) : 1 + 0.4 * p;
    const px = some?.jeito === "suga" ? vai(W / 2, alvo.x + alvo.l / 2, p) : W / 2, py = some?.jeito === "suga" ? vai(H * meio, alvo.y + alvo.a * 0.42, p) : H * meio;
    let ax = -total / 2;
    return (
      <div key={x.i} style={{ position: "absolute", left: px, top: py, transform: `scale(${s.toFixed(4)})`, opacity: some && some.jeito !== "suga" ? 1 - p : 1, fontFamily: pilha, fontWeight: 800 }}>
        {letras.map((ch, i) => {
          const m = medir(ch, pilha, 800), l = m.avanco * corpo, x0 = ax, cai = passa(t, pousaEm(x, i) - 0.13, 0.13, "entrada"), assenta = t >= pousaEm(x, i) ? Math.exp(-9 * (t - pousaEm(x, i))) * Math.sin(26 * (t - pousaEm(x, i))) : 0;
          ax += l;
          if (cai <= 0) return null;
          const janela = x.itens.length > 0 && t >= abre(i), volta = Math.floor(Math.max(0, t - abre(i)) / (x.passo * 2)), item = janela ? x.itens[(i + volta * letras.length) % x.itens.length] : undefined, de = abre(i) + volta * x.passo * 2;
          const y = -(1 - cai) * H * 0.22 + assenta * corpo * 0.05, trocou = janela ? Math.max(0, 1 - (t - de) / 0.13) : 0, base = alto / 2;
          return (
            <div key={i} style={{ position: "absolute", left: x0, top: -corpo * 0.62, width: l, height: corpo * 1.24, transform: `translateY(${y.toFixed(1)}px) scale(${(1 + 0.05 * trocou).toFixed(4)})`, filter: cai < 1 ? `blur(${((1 - cai) * k * 0.012).toFixed(1)}px)` : undefined }}>
              <svg width={l} height={corpo * 1.24} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <defs><clipPath id={`${id}${x.i}_${i}`} clipPathUnits="userSpaceOnUse"><text x={0} y={corpo * 0.62 + base} fontSize={corpo}>{ch}</text></clipPath></defs>
                {!item && <text x={0} y={corpo * 0.62 + base} fontSize={corpo} fill="#ffffff">{ch}</text>}
              </svg>
              {item && (
                <div style={{ position: "absolute", inset: 0, clipPath: `url(#${id}${x.i}_${i})` }}>
                  <Conteudo item={item} de={de} ate={Math.min(de + x.passo * 2, some?.em ?? ate) + 0.7} n={i + volta} l={l} parado={i >= tocam} pilha={pilha} cores={cores} />
                  <div style={{ position: "absolute", inset: 0, background: "#000000", opacity: 0.16 }} />
                  {trocou > 0 && <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: trocou * 0.55 }} />}
                </div>
              )}
              {item && <svg width={l} height={corpo * 1.24} style={{ position: "absolute", inset: 0, overflow: "visible" }}><text x={0} y={corpo * 0.62 + base} fontSize={corpo} fill="none" stroke="#ffffff" strokeWidth={corpo * 0.018} strokeLinejoin="round">{ch}</text></svg>}
            </div>
          );
        })}
        {x.linha && p < 0.35 && <Letras texto={x.linha} t={t} em={fim + x.passo * 0.5} corpo={corpoLinha} y={-alto / 2 - corpoLinha * 0.42} pilha={pilha} some={p / 0.35} />}
      </div>
    );
  };

  /* ---- a tela que puxa tudo, e o que está dentro dela ---- */
  // dentro da prévia mora o MESMO chão com que o mural começa: a câmera entra nele e o vídeo recomeça sem emenda
  const chao = `radial-gradient(80% 55% at 50% 42%, ${alpha(cores.marca, 0.34)}, transparent 72%)`;
  const { fora: f, previa: pv } = mon, chapa = mix(cores.marca, "#17171c", 0.93), traco = alpha("#ffffff", 0.14);
  const dentro = entra && t >= entra.em;
  const corpoDentro = entra?.texto ? Math.min((W * 0.8) / Math.max(0.1, larguraDe(entra.texto, 1, pilha)), H * 0.2) : 0;
  const apagaNoFim = entra ? 1 - passa(t, entra.ate - 0.1, 0.07, "meio") : 1;
  const tela = temTela && (
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${((1 - sobe) * H * 0.75).toFixed(1)}px)` }}>
      <div style={{ ...lugar({ x: f.x - k * 0.012, y: f.y - k * 0.012, l: f.l + k * 0.024, a: f.a + k * 0.024 }), borderRadius: k * 0.026, background: "#050506", boxShadow: `0 0 ${k * 0.16}px ${alpha(cores.marca, 0.5)}` }} />
      <div style={{ ...lugar(f), borderRadius: k * 0.016, background: chapa, overflow: "hidden" }}>
        {Array.from({ length: 7 }, (_, i) => <div key={i} style={{ position: "absolute", right: f.l * 0.045, top: f.a * (0.13 + i * 0.075), width: Math.max(0, (f.l - pv.l) / 2 - f.l * 0.1) * (0.45 + ((i * 37) % 50) / 90), height: k * 0.006, borderRadius: 9, background: i % 3 ? traco : cores.marca }} />)}
        {Array.from({ length: 5 }, (_, i) => <div key={i} style={{ position: "absolute", left: f.l * 0.045, top: f.a * (0.12 + i * 0.1), width: Math.max(0, (f.l - pv.l) / 2 - f.l * 0.1), height: f.a * 0.075, borderRadius: k * 0.008, background: i === 1 ? alpha(cores.marca, 0.55) : traco }} />)}
      </div>
      {/* a linha do tempo se enche com o que chega */}
      {suga && cartoes.map(x => { const p = passa(t, suga.em + 0.02 * (x.n % 9) + 0.5, 0.12, "saida"); return p <= 0 ? null : <div key={x.n} style={{ ...lugar(naFita(x.n)), borderRadius: k * 0.006, overflow: "hidden", opacity: p }}><Conteudo item={x.item} de={suga.em} ate={ate} n={x.n} l={naFita(x.n).l} parado pilha={pilha} cores={cores} /></div>; })}
      <div style={{ position: "absolute", left: W / 2, top: pv.y + pv.a + f.a * 0.035, width: Math.max(2, k * 0.003), height: f.y + f.a * 0.96 - (pv.y + pv.a + f.a * 0.035), background: cores.marca }} />
      {/* a prévia: o quadro inteiro em miniatura, na escala em que a câmera vai entrar */}
      <div style={{ ...lugar(pv), overflow: "hidden", background: cores.noite }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${pv.l / W})`, background: chao }}>
          {dentro && entra.midia && <MidiaDoCartao midia={entra.midia} de={entra.em} ate={entra.ate} parado />}
          {dentro && entra.texto && (
            <div style={{ position: "absolute", left: W / 2, top: H * 0.45, opacity: apagaNoFim, fontFamily: pilha, fontWeight: 800 }}>
              <div style={{ position: "absolute", whiteSpace: "nowrap", fontSize: corpoDentro, lineHeight: 1, color: "#ffffff", textShadow: `0 0 ${corpoDentro * 0.3}px ${alpha("#000000", 0.45)}`, transform: `translate(-50%, -50%) scale(${(1.35 - 0.35 * passa(t, entra.em, 0.3, "saida")).toFixed(4)})` }}>{entra.texto}</div>
              {entra.linha && <Letras texto={entra.linha} t={t} em={entra.em + entra.passo} corpo={Math.min(corpoDentro * 0.42, (W * 0.8) / Math.max(0.1, larguraDe(entra.linha, 1, pilha)))} y={-corpoDentro * 0.52} pilha={pilha} some={0} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (!sobre && lado === "frente") return null;
  return (
    <TelaCheia em={em} ate={ate} style={{ overflow: "hidden", background: sobre ? undefined : cores.noite }}>
      {!sobre && <AbsoluteFill style={{ background: chao }} />}
      {sobre && atras && temTela && <AbsoluteFill style={{ background: "#000", opacity: 0.45 * Math.min(1, Math.max(0, sobe)) }} />}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: q > 0 ? `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.s.toFixed(5)})` : undefined }}>
        {atras && tela}
        {atras && cartoes.filter(x => !x.casa.z).map(desenhaCartao)}
        {frente && numero && desenhaNumero(numero)}
        {frente && cartoes.filter(x => x.casa.z).map(desenhaCartao)}
      </div>
      {frente && assina && <Assinatura logo={logoDaMarca() ?? undefined} nome={assina.texto ?? MARCA.nome} linha={assina.linha} u={t - assina.em} em={0.12} W={W} H={H} pilha={pilha} tinta="#ffffff" />}
    </TelaCheia>
  );
};

/** A linha pequena, que sobe letra por letra. `y`: a linha de base, a partir do meio do número. */
const Letras: React.FC<{ texto: string; t: number; em: number; corpo: number; y: number; pilha: string; some: number }> = ({ texto, t, em, corpo, y, pilha, some }) => {
  const letras = [...texto], total = larguraDe(texto, corpo, pilha);
  let x = -total / 2;
  return (
    <svg width={2} height={2} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: 1 - Math.min(1, some) }}>
      {letras.map((ch, i) => {
        const p = passa(t, em + i * 0.026, 0.3, "saida"), x0 = x;
        x += medir(ch, pilha, 800).avanco * corpo;
        return <text key={i} x={x0} y={y + (1 - p) * corpo * 0.7} opacity={p} fontSize={corpo} fontFamily={pilha} fontWeight={800} fill="#ffffff">{ch}</text>;
      })}
    </svg>
  );
};
