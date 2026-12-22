import { AbsoluteFill, useCurrentFrame } from "remotion";
import { cabeNaLinha } from "../take/letra";
import { ease, F, ramp } from "../take/math";
import { alpha, c, FPS, fonts, luminance, sombraDaLetraNua, useLayout } from "../theme";
import { Cartao, Lugar, Pedaco, useTons, type Lado, type TelaBase } from "./base";
import { noiteDaMarca, useAparencia, useForteNaCaixa, useLetraForte } from "./aparencia";
import { cantoDa, useIdentidade } from "./identidade";
import { Risco } from "./papel";
import { pesoDoTexto, pesoDoTitulo } from "./peso_da_ficha";

/* A FAMÍLIA DE CARTÕES (2026-12-20, CONTRATO_PEDIDOS 192; a maquete aprovada pelo dono): seis telas que falam a mesma
   língua: `duas_letras`, `dois_lados`, `riscada`, `numero_video`, `lista_trancada` e `degraus`. O que é de todas mora aqui:

   - o TEXTO é uma lista de linhas, cada uma com o seu jeito: "grande" (a letra da marca, pesada), "apoio" (menor e
     apagada), "forte" (a palavra que fica: a itálica com serifa, ou a letra da marca, como a pessoa escolheu) e
     "riscada". Cada linha entra quando é dita (`em`) e fica numa linha só: encolhe até caber, nunca quebra;
   - o LUGAR: nascem em "tela cheia" (`visualPadrao` no tela.json), com a marca e as barrinhas em volta (peca/Chega.tsx).
     A pessoa escolheu outro visual: o mesmo desenho dentro da caixa dele, ou solto por cima do vídeo;
   - a CONTA da altura: as linhas encolhem juntas até o desenho (a foto, a lista, a escada) ter o lugar dele. */

export type JeitoDaLinha = "grande" | "apoio" | "forte" | "riscada";
/** (a "riscada" é só da `riscada`: nas outras o editor não a oferece) */
export type LinhaDita = { texto: string; jeito?: "grande" | "apoio" | "forte"; /** quando ela é dita; sem ele, logo depois da de antes */ em?: number };
export type LinhaRiscavel = { texto: string; jeito?: JeitoDaLinha; em?: number };
export type FamiliaProps = TelaBase & {
  /** a linha pequena no alto ("No WhatsApp") (opcional) */
  rotulo?: string;
  linhas?: LinhaDita[];
};

/** Deitado, em tela cheia: o texto numa coluna e o desenho na outra pedem mais largura que as outras telas. */
const LARGA = 1560;
/** Uma palavra a cada tanto (s), quando a fala não diz a hora da linha seguinte. */
const POR_PALAVRA = 0.16;
const RITMO = 0.3;
const palavrasDe = (t: string) => t.split(/\s+/).filter(Boolean);

/** Onde este cartão está: o quadro inteiro, uma caixa, ou solto por cima do vídeo; e as medidas dele. */
export const useFamilia = (comDesenho: boolean) => {
  const layout = useLayout();
  const a = useAparencia();
  const cheia = a?.visual === "tela";
  const solta = a?.visual === "palavras";
  const u = Math.min(layout.width, layout.height) / 1080;
  const deitado = layout.width > layout.height;
  const livre = Math.min(LARGA, layout.width - layout.margem.left - layout.margem.right);
  const dentro = layout.height - layout.margem.top - layout.margem.bottom;
  // em tela cheia, deitado, com um desenho: o texto numa coluna e o desenho na outra
  const lado = cheia && deitado && comDesenho;
  const recuo = cheia || solta ? 0 : 2 * Math.round(28 * layout.escala * 1.3) + 4;
  const largura = lado ? livre * 0.47 : cheia ? livre : Math.min(livre, layout.coluna.width) - recuo;
  // (a marca e as barrinhas tomam uns 130 px no alto, e a tela fica no meio: o mesmo embaixo)
  const altura = cheia ? dentro - 2 * 130 * u : Math.min(dentro, deitado ? layout.height * 0.64 : Math.max(layout.height * 0.34, 600 * u));
  return { layout, u, cheia, solta, deitado, lado, largura, altura, k: cheia ? 1 : solta ? 0.78 : 0.62 };
};
export type Medidas = ReturnType<typeof useFamilia>;

/** Os corpos de cada jeito, em px de um quadro de 1080: sem desenho embaixo a letra manda; com ele, divide o lugar. */
const CORPO = { so: { grande: 176, apoio: 96, forte: 296, riscada: 290 }, com: { grande: 150, apoio: 86, forte: 192, riscada: 190 } };
const ALTURA_DA_LINHA: Record<JeitoDaLinha, number> = { grande: 1.06, apoio: 1.2, forte: 1.06, riscada: 1.16 };

export type LinhaPronta = { texto: string; jeito: JeitoDaLinha; i: number; corpo: number; em: number; fim: number; palavras: { texto: string; em: number }[] };

/** As linhas medidas (cada uma numa linha só, todas juntas até `cabem`) e a hora de cada palavra. `pousa`: o segundo em que
    a última foi dita: o desenho espera por ele. */
export const useLinhas = (linhas: LinhaRiscavel[] | undefined, em: number, m: Medidas, cabem: number, comDesenho: boolean, de = em + 0.14) => {
  const forte = useLetraForte();
  const naCaixa = useForteNaCaixa();
  const lidas = (Array.isArray(linhas) ? linhas : []).filter(l => l && typeof l.texto === "string" && l.texto.trim()).slice(0, 5);
  const jeitoDe = (l: LinhaRiscavel): JeitoDaLinha => (l.jeito === "apoio" || l.jeito === "forte" || l.jeito === "riscada" ? l.jeito : "grande");
  const pilha = (j: JeitoDaLinha) => (j === "forte" ? (forte?.fontFamily ?? fonts.display) : fonts.display);
  const tabela = comDesenho ? CORPO.com : CORPO.so;
  const vezesForte = forte ? forte.vezes : 0.8;
  const corpos = lidas.map(l => {
    const j = jeitoDe(l);
    const pedido = tabela[j] * (j === "forte" ? vezesForte : 1) * m.k * m.u;
    // (a conta é a de um texto em 800 sem aperto; a letra da tela é mais apertada: cabe com folga)
    return cabeNaLinha(l.texto, Math.round(pedido), m.largura * (j === "forte" && naCaixa?.jeito === "chip" ? 0.94 : 1.02), pilha(j));
  });
  const soma = corpos.reduce((s, corpo, i) => s + corpo * ALTURA_DA_LINHA[jeitoDe(lidas[i]!)], 0);
  const cabe = soma > cabem ? cabem / soma : 1;
  let hora = de;
  const prontas: LinhaPronta[] = lidas.map((l, i) => {
    const ps = palavrasDe(l.texto);
    const inicio = typeof l.em === "number" && Number.isFinite(l.em) ? l.em : hora;
    const depois = lidas.slice(i + 1).find(x => typeof x.em === "number" && Number.isFinite(x.em))?.em;
    const passo = typeof l.em === "number" ? Math.min(RITMO, depois !== undefined && depois > inicio ? (depois - inicio) / ps.length : RITMO) : POR_PALAVRA;
    hora = inicio + ps.length * passo;
    return { texto: l.texto, jeito: jeitoDe(l), i: linhas!.indexOf(l), corpo: corpos[i]! * cabe, em: inicio, fim: hora, palavras: ps.map((texto, n) => ({ texto, em: inicio + n * passo })) };
  });
  const alturaDoTexto = prontas.reduce((s, l) => s + l.corpo * ALTURA_DA_LINHA[l.jeito], 0);
  const ultima = prontas[prontas.length - 1];
  return { prontas, alturaDoTexto, pousa: ultima ? ultima.palavras[ultima.palavras.length - 1]!.em + 0.3 : em + 0.5 };
};

/** O rótulo pequeno no alto, com a marca dele na frente (um quadrado na cor da marca). */
export const Rotulo: React.FC<{ texto?: string; em: number; m: Medidas }> = ({ texto, em, m }) => {
  const frame = useCurrentFrame();
  const ficha = useIdentidade();
  const k = useTons();
  if (!texto) return null;
  const x = ramp(frame, F(em) + 3, F(em) + 15, ease.out);
  const corpo = (m.cheia ? 36 : 30) * m.u;
  return (
    <Pedaco id="rotulo" style={{ flex: "none" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 * m.u, height: corpo * 1.3, fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 700), fontSize: corpo, letterSpacing: "-0.005em", color: k.suave, whiteSpace: "nowrap", opacity: x, transform: `translateX(${((1 - x) * -40 * m.u).toFixed(2)}px)` }}>
        <span style={{ width: corpo * 0.55, height: corpo * 0.55, borderRadius: corpo * 0.16, background: c.accent, flex: "none" }} />
        {texto}
      </div>
    </Pedaco>
  );
};

/** Uma linha de texto da família: as palavras sobem de trás da linha; a forte é escrita da esquerda para a direita; a riscada
    chega grande e fora de foco, e o risco passa em `riscaEm`. */
const Linha: React.FC<{ l: LinhaPronta; m: Medidas; riscaEm: number; cor?: string }> = ({ l, m, riscaEm, cor }) => {
  const frame = useCurrentFrame();
  const ficha = useIdentidade();
  const k = useTons();
  const forte = useLetraForte();
  const naCaixa = useForteNaCaixa();
  const aperto = naCaixa?.jeito === "risco" ? "-0.015em" : "-0.05em";
  const base: React.CSSProperties = { fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: l.corpo, lineHeight: ALTURA_DA_LINHA[l.jeito], letterSpacing: aperto, whiteSpace: "nowrap", width: "max-content" };
  if (l.jeito === "forte") {
    const dura = Math.max(0.42, (l.palavras.length - 1) * RITMO + 0.34);
    const x = ramp(frame, F(l.em), F(l.em + dura), ease.out) * 118;
    const mascara = x < 118 ? `linear-gradient(90deg, #000 ${(x - 16).toFixed(1)}%, transparent ${x.toFixed(1)}%)` : undefined;
    const { vezes: _, ...letra } = forte ?? { vezes: 1, color: naCaixa?.cor };
    const risca = ramp(frame, F(l.em + dura), F(l.em + dura) + 12, ease.out);
    const passa = ramp(frame, F(l.em), F(l.em) + 12, ease.out);
    return (
      <div style={{ ...base, ...letra, ...(cor ? { color: cor, textShadow: undefined } : {}), fontSize: l.corpo, position: "relative", ...(naCaixa?.jeito === "chip" ? { backgroundImage: `linear-gradient(${naCaixa.risco}, ${naCaixa.risco})`, backgroundRepeat: "no-repeat", backgroundSize: `${(passa * 100).toFixed(1)}% 100%`, borderRadius: 16 * m.u, padding: "0 0.14em 0.04em", margin: "0.06em 0" } : {}) }}>
        {naCaixa?.jeito === "risco" && <Risco cor={naCaixa.risco} p={risca} />}
        {/* a máscara tem folga em volta: a cauda da itálica nunca sai cortada */}
        <span style={{ display: "inline-block", opacity: x > 0 ? 1 : 0, padding: "0.2em 0.16em 0.3em", margin: "-0.2em -0.16em -0.3em", transform: `translateX(${((x / 118 - 1) * 22 * m.u).toFixed(2)}px)`, ...(mascara ? { WebkitMaskImage: mascara, maskImage: mascara } : {}) }}>{l.texto}</span>
      </div>
    );
  }
  if (l.jeito === "riscada") {
    const x = ramp(frame, F(l.em), F(l.em) + 5, ease.out);
    const z = ramp(frame, F(riscaEm), F(riscaEm) + 9, ease.inOut);
    return (
      <div style={{ ...base, position: "relative" }}>
        <span style={{ display: "inline-block", color: cor, transformOrigin: "20% 60%", opacity: Math.min(1, x * 2) * (1 - z * (cor ? 0 : 0.55)), transform: `scale(${(1.55 - 0.55 * x).toFixed(4)})`, filter: x > 0 && x < 1 ? `blur(${((1 - x) * 30 * m.u).toFixed(1)}px)` : undefined }}>{l.texto}</span>
        <span aria-hidden data-risco="" style={{ position: "absolute", left: "-2%", right: "-3%", top: "52%", height: Math.max(6, l.corpo * 0.09), marginTop: -l.corpo * 0.045, borderRadius: 99, background: cor ? "currentColor" : naCaixa?.jeito === "chip" || naCaixa?.jeito === "risco" ? naCaixa.risco : naCaixa ? c.accent : (forte?.color as string) ?? c.accent, transformOrigin: "0% 50%", opacity: z > 0 ? 1 : 0, transform: `rotate(-3.2deg) scaleX(${z.toFixed(4)})` }} />
      </div>
    );
  }
  return (
    <div style={{ ...base, ...(l.jeito === "apoio" ? { color: k.suave, fontWeight: pesoDoTitulo(ficha, 700), letterSpacing: "-0.04em" } : {}) }}>
      {l.palavras.map((p, n) => {
        const x = ramp(frame, F(p.em), F(p.em) + 10, ease.out);
        return (
          <span key={n} style={{ display: "inline-block", overflow: x < 1 ? "hidden" : "visible", verticalAlign: "bottom", padding: "0.1em 0.06em 0.2em", margin: `-0.1em ${n === l.palavras.length - 1 ? "-0.06em" : "0.16em"} -0.2em -0.06em` }}>
            <span style={{ display: "inline-block", visibility: x > 0 ? "visible" : "hidden", transform: `translateY(${((1 - x) * 118).toFixed(1)}%)`, filter: x > 0 && x < 1 ? `blur(${((1 - x) * 10 * m.u).toFixed(1)}px)` : undefined }}>{p.texto}</span>
          </span>
        );
      })}
    </div>
  );
};

export const Linhas: React.FC<{ prontas: LinhaPronta[]; m: Medidas; riscaEm?: number; /** a cor da palavra errada e da certa (a riscada); sem ela, a do visual */ cor?: string }> = ({ prontas, m, riscaEm, cor }) => {
  const ficha = useIdentidade();
  const riscada = prontas.find(l => l.jeito === "riscada");
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", flex: "none", ...sombraDaLetraNua(m.cheia ? null : ficha, m.u) }}>
      {prontas.map(l => (
        <Pedaco key={l.i} id={`linhas.${l.i}`} em={l.em}>
          <Linha l={l} m={m} riscaEm={riscaEm ?? (riscada ? riscada.em + 0.5 : 0)} cor={cor} />
        </Pedaco>
      ))}
    </div>
  );
};

/** O que respira atrás do texto em "tela cheia": a luz que acende com a palavra forte e, quando o cartão é só texto, a
    palavra dela gigante e quase apagada, andando devagar. */
const Atras: React.FC<{ m: Medidas; prontas: LinhaPronta[]; em: number; palavra: boolean }> = ({ m, prontas, em, palavra }) => {
  const frame = useCurrentFrame();
  const forte = useLetraForte();
  const a = useAparencia();
  const l = prontas.find(x => x.jeito === "forte");
  if (!l || !forte) return null;
  const t = frame / FPS;
  const acende = ramp(frame, F(l.em), F(l.em) + 15, ease.out) * (0.86 + 0.14 * Math.sin((t - l.em) * 2.6));
  const { vezes: _, ...letra } = forte;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: (acende * (a?.naCor ? 0.3 : 0.26)).toFixed(3) as unknown as number, background: `radial-gradient(${Math.round(760 * m.u)}px ${Math.round(620 * m.u)}px at ${palavra ? "30% 50%" : "34% 34%"}, ${a?.naCor ? "#ffffff" : c.accent} 0%, transparent 70%)` }} />
      {palavra && <span aria-hidden style={{ position: "absolute", left: -40 * m.u, top: "50%", whiteSpace: "nowrap", ...letra, textShadow: undefined, fontSize: 940 * m.u, lineHeight: 1, color: a?.naCor ? c.ink : "#ffffff", opacity: 0.055, transform: `translate(${(-(t - em) * 34 * m.u).toFixed(1)}px, -30%)` }}>{l.texto.replace(/[.,?!…]/g, "")}</span>}
    </AbsoluteFill>
  );
};

/** O cartão da família: o chão dele em tela cheia, a caixa nos outros visuais, e dentro o texto e o desenho. */
export const Familia: React.FC<{ em: number; ate: number; lado?: Lado; m: Medidas; prontas: LinhaPronta[]; texto: React.ReactNode; desenho?: React.ReactNode; /** deitado: o desenho à esquerda do texto */ antes?: boolean; /** a palavra forte gigante e quase apagada, atrás (os cartões só de texto) */ fantasma?: boolean }> = ({ em, ate, lado = "centro", m, prontas, texto, desenho, antes = false, fantasma = false }) => {
  const frame = useCurrentFrame();
  // sem caixa a letra é a da ficha do visual: branca na noite, a tinta da marca no chão da cor dela
  const cor = useIdentidade()?.cartao?.texto ?? "#ffffff";
  const vao = (m.cheia ? 56 : 30) * m.u;
  const dentro = (
    <div data-familia={m.cheia ? "tela" : m.solta ? "solta" : "caixa"} style={{ display: "flex", flexDirection: m.lado ? (antes ? "row-reverse" : "row") : "column", alignItems: m.lado ? "center" : "stretch", justifyContent: m.lado ? "space-between" : undefined, gap: vao, fontFamily: fonts.text }}>
      <div style={{ display: "flex", flexDirection: "column", gap: (m.cheia ? 26 : 16) * m.u, ...(m.lado ? { width: m.largura, flex: "none" } : {}) }}>{texto}</div>
      {desenho && <div style={{ position: "relative", flex: "none", width: m.largura }}>{desenho}</div>}
    </div>
  );
  if (frame < F(em)) return null;
  return (
    <>
      {m.cheia && <Atras m={m} prontas={prontas} em={em} palavra={fantasma} />}
      <Lugar em={em} ate={ate} lado={lado} cheiaAte={LARGA}>
        {m.cheia || m.solta ? <div style={{ color: cor }}>{dentro}</div> : <Cartao>{dentro}</Cartao>}
      </Lugar>
    </>
  );
};
/** O canto de uma peça do desenho: o do cartão da conta, ou o da casa quando este visual não tem caixa. */
export const useCanto = (padrao: number) => {
  const ficha = useIdentidade();
  return ficha?.cartao?.nu ? padrao : Math.min(padrao, cantoDa(ficha, padrao));
};

/** Uma superfície do desenho (a lista, o degrau) sobre o chão ou sobre a caixa deste visual. */
export const useSuperficie = () => {
  const k = useTons();
  const a = useAparencia();
  return { fundo: alpha(k.texto, a?.visual === "palavras" ? 0.16 : 0.08), linha: alpha(k.texto, 0.1), texto: k.texto, suave: k.suave, /** a letra em cima de uma etiqueta da cor do texto */ avesso: luminance(k.texto) > 0.5 ? noiteDaMarca() : "#ffffff" };
};
