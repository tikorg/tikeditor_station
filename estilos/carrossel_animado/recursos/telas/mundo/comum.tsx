import { Img } from "remotion";
import { fonts, logoDaMarca } from "../../theme";

/* O que os mundos dividem: o tempo (tudo é função de `t`, o segundo do CARTÃO, sem estado), a marca, o
   texto palavra por palavra e o cartão da marca. Um mundo desenha num palco de 1080×1920 e não sabe de
   onde vêm os slides: recebe `slide(i, largura, altura)` e o põe onde a metáfora dele manda. */

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const pr = (t: number, a: number, b: number) => cl((t - a) / (b - a));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => 1 - Math.pow(1 - p, 3);
export const ei = (p: number) => p * p * p;
export const eio = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/** sai, passa um pouco e assenta */
export const eob = (p: number) => 1 + 2.9 * Math.pow(p - 1, 3) + 1.9 * Math.pow(p - 1, 2);
/** uma mola: `t` segundos depois do começo, de 0 a 1 com um balanço */
export const mola = (t: number, f = 2.6, z = 0.5) => (t <= 0 ? 0 : 1 - Math.exp(-z * 6.283 * f * t) * Math.cos(6.283 * f * Math.sqrt(1 - z * z) * t));
/** um número de 0 a 1 que é sempre o mesmo para o mesmo `i` */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Os tempos do cartão, em segundos contados do começo dele. */
export type Tempo = {
  /** quanto o cartão dura */
  T: number;
  /** a virada começa (o gancho sai) */
  g: number;
  /** o primeiro slide entra */
  v: number;
  n: number;
  /** o slide `i` entra */
  s: (i: number) => number;
  /** o slide `i` sai (o próximo entra, ou a marca, ou o cartão acaba) */
  f: (i: number) => number;
  /** a marca entra; sem marca, um tempo que nunca chega */
  m: number;
  /** o slide que está na tela em `t` */
  i: (t: number) => number;
};

/** As cores de um mundo: as da marca e o chão (escuro ou claro). */
export type Cores = { b1: string; b2: string; chao: string; tinta: string; claro: boolean };

export type Textos = { gancho: string; virada: string; nome: string; assinatura: string };

export type MundoProps = {
  t: number;
  L: Tempo;
  P: Cores;
  X: Textos;
  /** o slide `i` da peça, cabendo em largura × altura (o canto de cima à esquerda é o do lugar) */
  slide: (i: number, largura: number, altura: number, estilo?: React.CSSProperties) => React.ReactNode;
};

type Palavra = { texto: string; destaque: boolean };

/** "Paciente marcou *e não veio?*" → as palavras, com as que estão entre asteriscos em destaque. */
export const palavras = (frase: string): Palavra[] =>
  frase
    .split("*")
    .flatMap((trecho, k) => trecho.split(/\s+/).filter(Boolean).map(texto => ({ texto, destaque: k % 2 === 1 })));

/** O corpo de um título que cabe em `largura`: até 13 letras numa linha, até 24 em duas, mais que isso em três
    (0,56 = a largura média de uma letra da fonte de título; o teto de cada mundo segura o resto). Em três
    linhas a folga é maior: a linha mais longa passa da média, e uma quarta linha sai do lugar do título. */
export const corpoDe = (frase: string, largura: number, teto: number) => {
  const letras = frase.replace(/\*/g, "").length;
  const linhas = letras > 24 ? 3 : letras > 13 ? 2 : 1;
  return Math.round(Math.min(teto, largura / ((letras / linhas + (linhas === 3 ? 2.5 : 1)) * 0.56)));
};

/** Um título: cada palavra é um bloco que o mundo move (`pose`), as em destaque na cor da marca. */
export const Titulo: React.FC<{
  frase: string;
  corpo: number;
  cor: string;
  destaque: string;
  pose?: (i: number, destaque: boolean) => React.CSSProperties;
  style?: React.CSSProperties;
}> = ({ frase, corpo, cor, destaque, pose, style }) => (
  <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: corpo, lineHeight: 1.06, letterSpacing: "-0.02em", textAlign: "center", color: cor, textWrap: "balance" as never, ...style }}>
    {palavras(frase).map((p, i) => (
      <span key={i} style={{ display: "inline-block", margin: "0 0.13em", color: p.destaque ? destaque : undefined, ...(pose ? pose(i, p.destaque) : null) }}>
        {p.texto}
      </span>
    ))}
  </div>
);

/** A pose de uma palavra que entra numa mola, `passo` segundos depois da anterior. */
export const entra = (t: number, de: number, passo = 0.09) => (i: number): React.CSSProperties => {
  const p = mola(t - de - i * passo, 2.4, 0.55);
  return { transform: `translateY(${(1 - p) * 60}px) scale(${0.86 + 0.14 * p})`, opacity: pr(t, de + i * passo, de + i * passo + 0.12) };
};

/** A pose do gancho: o que não está em destaque já está no quadro 0 (ele é a capa); o destaque bate 0,45 s depois. */
export const gancho = (t: number) => (_: number, destaque: boolean): React.CSSProperties => {
  if (!destaque) return { transform: `scale(${1.04 - 0.04 * eo(pr(t, 0, 0.8))})` };
  const p = mola(t - 0.45, 2.3, 0.5);
  return { transform: `translateY(${(1 - p) * 70}px) scale(${0.8 + 0.2 * p})`, opacity: pr(t, 0.45, 0.6) };
};

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]!.toUpperCase())
    .join("");

/** O cartão da marca: o logo (ou as iniciais), o nome e a assinatura, `tt` segundos depois de entrar. */
export const CartaoDaMarca: React.FC<{ tt: number; k?: number; P: Cores; X: Textos; style?: React.CSSProperties }> = ({ tt, k = 1, P, X, style }) => {
  const logo = logoDaMarca();
  const p = mola(tt, 2.2, 0.52);
  const q = eo(pr(tt, 0.28, 0.75));
  return (
    <div style={{ position: "absolute", inset: 0, background: P.b2, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 * k, color: "#ffffff", ...style }}>
      <div style={{ width: 200 * k, height: 200 * k, borderRadius: "26%", background: "#ffffff", display: "grid", placeItems: "center", overflow: "hidden", boxShadow: "0 18px 50px rgba(0,0,0,.35)", transform: `scale(${0.4 + 0.6 * p})`, opacity: pr(tt, 0, 0.15) }}>
        {logo ? <Img src={logo} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span style={{ fontFamily: fonts.brand, fontWeight: 800, fontSize: 84 * k, color: P.b2 }}>{iniciais(X.nome)}</span>}
      </div>
      <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 78 * k, lineHeight: 1, letterSpacing: "-0.02em", textAlign: "center", padding: `0 ${40 * k}px`, transform: `translateY(${(1 - q) * 44}px)`, opacity: q }}>{X.nome}</div>
      {X.assinatura ? <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 34 * k, color: "rgba(255,255,255,.72)", opacity: pr(tt, 0.62, 1) }}>{X.assinatura}</div> : null}
    </div>
  );
};

/** Uma caixa em px do palco. */
export const caixa = (left: number, top: number, width: number, height: number): React.CSSProperties => ({ position: "absolute", left, top, width, height });
