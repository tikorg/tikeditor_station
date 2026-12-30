import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { marcaDaCaixa, useArquivo, useBloco } from "../../peca/contexto";
import { F } from "../../take";
import { alpha, c, fonts, FPS, mix, useLayout } from "../../theme";
import { Pedaco, useEntrada, type TelaBase } from "../base";
import { casasDe, entre, ESCREVE, PASSO_DA_LETRA, relogios, seg, solta, suave, tintasDe, VOLTA, vive, type CoresDoResumo, type TintasDoResumo } from "./conta";
import { FUNDOS, pintarFundo, type FundoDoResumo } from "./fundo";
import type { IconeDaBiblioteca } from "../icones";
import { pintar, temObjeto, type Objeto } from "./objetos";

/* O RESUMO EM NÚMEROS: uma informação por página, com o número maior que tudo, num fundo de cor que respira. A tela é uma
   lista de blocos que a pessoa preenche; o que está vazio não aparece, e o resto se arruma no quadro que houver (4:5, em pé
   ou deitado). Tudo volta ao começo em 5 s. */

/** Os objetos com volume próprio, e todo ícone da biblioteca. */
type NomeDoObjeto = "chip" | "cubo" | "robo" | "cerebro" | "varinha" | "camera" | "trofeu" | IconeDaBiblioteca;
type Item = { texto?: string; detalhe?: string; numero?: string; midia?: string; objeto?: NomeDoObjeto };
export type ResumoProps = TelaBase & {
  titulo?: string;
  palavra?: string;
  numero?: string;
  rotulo?: string;
  texto?: string;
  detalhe?: string;
  fotos?: { midia: string }[];
  itens?: Item[];
  pessoa?: string;
  campo?: string;
  convite?: string;
  botao?: string;
  assina?: string;
  objetos?: { nome: NomeDoObjeto }[];
  fundo?: FundoDoResumo;
  ordem?: string;
  comeca?: "pronto" | "vazio";
  dura?: number;
  letra?: FonteDaMarca;
  cores?: CoresDoResumo;
};
const BLOCOS = ["fotos", "pessoa", "titulo", "palavra", "numero", "rotulo", "campo", "texto", "detalhe", "itens", "botao"] as const;
type Nome = (typeof BLOCOS)[number];

const V = (2 * Math.PI) / VOLTA;
const onda = (t: number, fase = 0, n = 1) => Math.sin(V * n * t + fase);
const cheio = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const lista = <T,>(v: T[] | undefined): T[] => (Array.isArray(v) ? v.filter(Boolean) : []);

/* ---------- as letras: medidas na hora, porque a fonte da conta pode chegar depois do primeiro desenho ---------- */

const nua = (familia: string) => familia.split(",")[0]!.replace(/["']/g, "").trim();
const chegou = (familia: string) => typeof document === "undefined" || [...document.fonts].some(f => nua(f.family) === nua(familia) && f.status === "loaded");
/** Desenha de novo quando a letra chega: a conta de quanto cabe é feita com ela. O render espera (até 10 s); o player não. */
const useLetraPronta = (familia: string) => {
  const [, vez] = useState(0);
  const [espera] = useState(() => (chegou(familia) ? null : delayRender(`resumo: a letra ${nua(familia)}`)));
  useEffect(() => {
    const solta1 = () => { if (espera !== null) continueRender(espera); };
    if (chegou(familia)) { solta1(); return; }
    let voltas = 0;
    const olha = setInterval(() => {
      if (!chegou(familia) && ++voltas < 400) return;
      clearInterval(olha);
      vez(n => n + 1);
      requestAnimationFrame(solta1);
    }, 25);
    return () => { clearInterval(olha); solta1(); };
  }, [familia, espera]);
};
const papel = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
const APERTO = -0.035;
const medir = (texto: string, familia: string, peso: number) => {
  if (!papel) return { largura: texto.length * 0.62, alto: 0.72, base: 0.36 };
  papel.font = `${peso} 200px ${familia}`;
  const m = papel.measureText(texto);
  return { largura: m.width / 200 + APERTO * texto.length, alto: papel.measureText("0").actualBoundingBoxAscent / 200, base: (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 400 };
};
/** O tamanho da letra para a linha caber em `largura`, sem passar de `maximo`. */
const caber = (texto: string, familia: string, peso: number, largura: number, maximo: number) => Math.min(maximo, largura / Math.max(0.1, medir(texto, familia, peso).largura));
const luz = (cor: string, f: number) => `0 0 ${10 * f}px ${alpha(cor, 0.4)}, 0 0 ${30 * f}px ${alpha(cor, 0.3)}, 0 0 ${64 * f}px ${alpha(cor, 0.15)}`;

const Linha: React.FC<{ texto: string; familia: string; peso: number; corpo: number; cor: string; brilho?: number; style?: React.CSSProperties }> = ({ texto, familia, peso, corpo, cor, brilho, style }) => (
  <div style={{ fontFamily: familia, fontWeight: peso, fontSize: corpo, lineHeight: 1.12, letterSpacing: `${peso > 500 ? APERTO : -0.02}em`, color: cor, whiteSpace: "nowrap", textShadow: brilho ? luz(cor, brilho) : undefined, ...style }}>{texto}</div>
);

/** O número que rola. A linha se ajeita com a largura de cada algarismo e encolhe quando não cabe (a fila de zeros). */
const Numero: React.FC<{ alvo: string; t: number; de: number; corpo: number; maximo: number; cor: string; familia: string; centro: boolean }> = ({ alvo, t, de, corpo, maximo, cor, familia, centro }) => {
  const av = (l: string) => medir(l, familia, 800).largura * corpo;
  const { alto, base } = medir("0", familia, 800);
  const cap = alto * corpo;
  const alturaDaLinha = cap * 1.42;
  const casas = casasDe(alvo, t, de).map(casa => {
    const i = Math.floor(casa.passo + 1e-6);
    const f = casa.passo - i;
    return { ...casa, i, f, largura: casa.rola ? entre(av(String(i % 10)), av(String((i + 1) % 10)), f) : av(casa.letra) };
  });
  const total = casas.reduce((s, x) => s + x.largura, 0);
  const k = Math.min(1, maximo / total);
  const folga = corpo * 0.5;
  let x = 0;
  return (
    <div style={{ position: "relative", width: total, height: cap, marginInline: centro ? (maximo - total) / 2 : 0, transform: k < 1 ? `scale(${k})` : undefined, transformOrigin: centro ? "50% 50%" : "0 50%", fontFamily: familia, fontWeight: 800, fontSize: corpo, color: cor, whiteSpace: "pre" }}>
      {casas.map((casa, n) => {
        const left = x;
        x += casa.largura;
        const anda = casa.f > 0.004 && casa.f < 0.996;
        const m = anda ? cap * 0.31 : cap;
        const linha = m + cap - base * corpo;
        return (
          <span key={n} style={{ position: "absolute", left: left - folga, width: casa.largura + 2 * folga, top: -m, height: cap + 2 * m, overflow: anda ? "hidden" : undefined, opacity: casa.aceso, textShadow: luz(cor, 1.2), maskImage: anda ? "linear-gradient(transparent 1%,#000 17%,#000 83%,transparent 99%)" : undefined, WebkitMaskImage: anda ? "linear-gradient(transparent 1%,#000 17%,#000 83%,transparent 99%)" : undefined }}>
            {!casa.rola ? (
              <i style={{ position: "absolute", fontStyle: "normal", left: folga, top: linha, lineHeight: 0 }}>{casa.letra}</i>
            ) : (
              [-1, 0, 1].map(q => {
                const y = (q - casa.f) * alturaDaLinha;
                if (anda ? Math.abs(y) > alturaDaLinha * 1.1 : q !== (casa.f > 0.5 ? 1 : 0)) return null;
                const l = String((((casa.i + q) % 10) + 10) % 10);
                return <i key={q} style={{ position: "absolute", fontStyle: "normal", left: folga + (casa.largura - av(l)) / 2, top: linha + (anda ? y : 0), lineHeight: 0 }}>{l}</i>;
              })
            )}
          </span>
        );
      })}
    </div>
  );
};

/** Um canvas do tamanho da caixa, repintado a cada quadro. */
const Tela: React.FC<{ largura: number; altura: number; escala: number; pinta: (x: CanvasRenderingContext2D) => void }> = ({ largura, altura, escala, pinta }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const x = ref.current?.getContext("2d");
    if (!x) return;
    x.clearRect(0, 0, x.canvas.width, x.canvas.height);
    pinta(x);
  });
  return <canvas ref={ref} width={Math.round(largura * escala)} height={Math.round(altura * escala)} style={{ position: "absolute", left: 0, top: 0, width: largura, height: altura }} />;
};

const Pilula: React.FC<{ k: TintasDoResumo; largura: number; altura: number; borda: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ k, largura, altura, borda, style, children }) => (
  <div style={{ boxSizing: "border-box", width: largura, height: altura, borderRadius: altura, padding: borda, background: `linear-gradient(90deg,${k.a},${mix(k.a, k.b, 0.5)} 55%,${k.b})`, boxShadow: `0 0 ${altura * 0.14}px ${alpha(k.b, 0.6)}, 0 0 ${altura * 0.4}px ${alpha(k.b, 0.3)}`, ...style }}>
    <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: altura, background: "#fff", display: "grid", placeItems: "center" }}>{children}</div>
  </div>
);
const TINTA = "#0d0d13";
const SOME_NOS_LADOS = "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)";

export const Resumo: React.FC<ResumoProps> = p => {
  const { em, ate, dura, comeca, letra } = p;
  const layout = useLayout();
  const bloco = useBloco();
  const arquivo = useArquivo();
  const frame = useCurrentFrame();
  const { visivel, opacidade } = useEntrada(em, ate, true);
  const { cena: t, vida } = relogios((frame - F(em)) / FPS, dura, comeca);
  const k = tintasDe(mix(c.accent, c.accent, 0), p.cores);
  const familia = fonteDaMarca(letra);
  const f = familia ? `"${familia}", sans-serif` : fonts.display;
  useLetraPronta(f);
  if (!visivel) return null;

  // a caixa tem 1080 de largura (em pé) ou 1080 de altura (deitado)
  const deitado = layout.width > layout.height * 1.2;
  const W = deitado ? (1080 * layout.width) / layout.height : 1080;
  const H = deitado ? 1080 : (1080 * layout.height) / layout.width;
  const z = layout.width / W;

  const fotos = lista(p.fotos).filter(x => cheio(x.midia)).slice(0, 8);
  const itens = lista(p.itens).filter(x => cheio(x.texto)).slice(0, 5);
  const tem: Record<Nome, boolean> = {
    fotos: fotos.length > 0, pessoa: cheio(p.pessoa), titulo: cheio(p.titulo), palavra: cheio(p.palavra), numero: cheio(p.numero), rotulo: cheio(p.rotulo),
    campo: cheio(p.campo), texto: cheio(p.texto), detalhe: cheio(p.detalhe), itens: itens.length > 0, botao: cheio(p.botao),
  };
  const pedida = String(p.ordem ?? "").split(/[\s,]+/).filter((x): x is Nome => (BLOCOS as readonly string[]).includes(x));
  const blocos = [...new Set([...pedida, ...BLOCOS])].filter(b => tem[b]);

  // deitado, o que se vê (fotos, pessoa, lista) fica à direita, e o que se lê, à esquerda
  const visto = (b: Nome) => b === "itens" || b === "pessoa" || b === "fotos";
  const dois = deitado && blocos.some(visto) && blocos.some(b => !visto(b));
  const larguraDaColuna = dois ? W * 0.43 : Math.min(W * 0.9, 1100);
  const colunas = dois ? [blocos.filter(b => !visto(b)), blocos.filter(visto)] : [blocos];
  const objetos = lista(p.objetos).map(o => o.nome).filter(temObjeto).slice(0, 8);
  const daLista: Objeto[] = [];
  // num quadro alto as linhas de apoio crescem com ele
  const ganha = !deitado && H > 1700 ? 1.28 : 1;
  const passoDaLista = itens.length > 3 ? 150 : 172;
  // os objetos em volta pedem margem em cima e embaixo do que está no meio
  const espacoDosObjetos = objetos.length > 1 && !tem.pessoa ? 190 : 0;

  const alturaDe = (b: Nome): number => {
    switch (b) {
      case "fotos": return fotos.length === 1 ? 470 : fotos.length < 5 ? (larguraDaColuna - 20 * (fotos.length - 1)) / Math.max(3, fotos.length) : 236;
      case "pessoa": return deitado ? 800 : 820;
      case "titulo": return 74 * ganha;
      case "palavra": return caber(p.palavra!, f, 800, larguraDaColuna * 0.88, 300) * 0.82;
      case "numero": return corpoDoNumero * medir("0", f, 800).alto + 34;
      case "campo": return 208;
      case "itens": return passoDaLista * itens.length - 24;
      case "botao": return 78 * ganha;
      case "rotulo": return 56 * ganha;
      default: return (b === "texto" ? 54 : 46) * ganha;
    }
  };
  const corpoDoNumero = tem.numero ? caber(p.numero!, f, 800, larguraDaColuna * (objetos.length === 1 ? 0.68 : 0.96), 300) : 0;
  const VAO = 26;
  // num vídeo ("vazio") a página monta inteira; num slide, o título, a pessoa e os objetos em volta nunca saem
  const monta = (de: number, leva = 0.7) => (comeca === "vazio" ? vive(t, de, leva) : 1);

  const desenha = (b: Nome, ordem: number, x0: number, y0: number, s: number): React.ReactNode => {
    const entrada = b === "titulo" ? monta(0.05) : b === "pessoa" ? monta(0.15) : b === "botao" ? monta(1) : b === "palavra" ? 1 : vive(t, Math.min(1, 0.5 + 0.14 * ordem), 0.75);
    const some: React.CSSProperties = { opacity: entrada, transform: `translateY(${((1 - entrada) * 22).toFixed(2)}px)` };
    const alinha = dois ? "flex-start" : "center";
    const linha = (texto: string, corpo: number, peso: number, cor: string, brilho = 0) => (
      <Pedaco id={b}>
        <Linha texto={texto} familia={f} peso={peso} corpo={caber(texto, f, peso, larguraDaColuna * 0.94, corpo)} cor={cor} brilho={brilho} />
      </Pedaco>
    );
    switch (b) {
      case "titulo": return <div style={{ ...some, display: "flex", justifyContent: alinha }}>{linha(p.titulo!, 64 * ganha, 800, blocos.includes("palavra") ? k.b : k.a)}</div>;
      case "palavra": {
        const corpo = caber(p.palavra!, f, 800, larguraDaColuna * 0.88, 300);
        return (
          <div style={{ display: "flex", justifyContent: alinha }}>
            <Pedaco id="palavra">
              <div style={{ filter: tem.pessoa ? "drop-shadow(0 4px 18px rgba(0,0,0,.55))" : `drop-shadow(0 0 26px ${alpha(k.b, 0.4)})`, fontFamily: f, fontWeight: 800, fontSize: corpo, lineHeight: 1, height: corpo * 0.82, letterSpacing: `${APERTO}em`, whiteSpace: "nowrap", display: "flex", alignItems: "center" }}>
                {tem.pessoa ? <span style={{ color: k.a, opacity: monta(0.2) }}>{p.palavra}</span> : [...p.palavra!].map((l, i) => (
                  <span key={i} style={{ whiteSpace: "pre", opacity: monta(0.15 + 0.06 * i, 0.55), transform: `translateY(${((1 - monta(0.15 + 0.06 * i, 0.55)) * 0.32).toFixed(3)}em)`, paddingBlock: "0.15em", background: `linear-gradient(100deg,${k.b} 34%,${mix(k.b, k.a, 0.45)} 60%,${k.a} 96%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{l}</span>
                ))}
              </div>
            </Pedaco>
          </div>
        );
      }
      case "numero": {
        const vazio = objetos.length === 1 ? larguraDaColuna * 0.27 : 0;
        return (
          <div style={{ paddingTop: 17, paddingRight: vazio }}>
            <Pedaco id="numero"><Numero alvo={p.numero!} t={t} de={0.12} corpo={corpoDoNumero} maximo={larguraDaColuna - vazio} cor={fotos.length === 1 ? k.b : k.a} familia={f} centro={!dois} /></Pedaco>
          </div>
        );
      }
      case "rotulo": return <div style={{ ...some, display: "flex", justifyContent: alinha }}>{linha(p.rotulo!, 48 * ganha, 800, k.b)}</div>;
      case "texto": return <div style={{ ...some, display: "flex", justifyContent: alinha }}>{linha(p.texto!, 46 * ganha, 800, k.a)}</div>;
      case "detalhe": return <div style={{ ...some, display: "flex", justifyContent: alinha }}>{linha(p.detalhe!, 38 * ganha, 330, mix(k.a, "#ffffff", 0.12))}</div>;
      case "botao": {
        const corpo = 34 * ganha;
        const l = medir(p.botao!, f, 700).largura * corpo + 116 * ganha;
        return <div style={{ display: "flex", justifyContent: alinha, opacity: entrada }}><Pilula k={k} largura={l} altura={76 * ganha} borda={5} style={{ transform: `scale(${(0.8 + 0.2 * entrada) * (1 + 0.016 * onda(vida, 1.2, 2))})` }}><Pedaco id="botao"><Linha texto={p.botao!} familia={f} peso={700} corpo={corpo} cor={TINTA} /></Pedaco></Pilula></div>;
      }
      case "fotos": {
        const cartao = (n: number, lado: number, style: React.CSSProperties) => (
          <div key={n} style={{ position: "absolute", width: lado, height: lado, borderRadius: lado > 300 ? 26 : 24, overflow: "hidden", boxShadow: "0 14px 40px rgba(0,0,0,.45)", ...style }}>
            <Img src={arquivo(fotos[n % fotos.length]!.midia)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", display: "block" }} />
          </div>
        );
        const alto = alturaDe("fotos");
        if (fotos.length === 1) {
          const e = vive(t, 0.04, 0.8, 4.4, 0.5);
          return cartao(0, alto, { left: dois ? (larguraDaColuna - alto) / 2 : (larguraDaColuna - alto) / 2, opacity: e, transform: `translateY(${(1 - e) * 60}px) rotate(${0.55 * onda(vida, 2)}deg) scale(${entre(0.86, 1, e)})` });
        }
        if (fotos.length < 5) {
          const vao = 20;
          const inicio = (larguraDaColuna - (alto * fotos.length + vao * (fotos.length - 1))) / 2;
          return fotos.map((_, i) => {
            const e = vive(t, 0.84 + 0.16 * i, 0.75);
            return cartao(i, alto, { left: inicio + i * (alto + vao), opacity: e, transform: `translateY(${(1 - e) * 26 + 3 * onda(vida, i * 2)}px) rotate(${0.7 * onda(vida, i * 2.1)}deg) scale(${entre(0.74, 1, e)})` });
          });
        }
        // a esteira: anda uma volta inteira da fila em 5 s, de ponta a ponta da coluna (em pé, do quadro)
        const passo = alto + 23;
        const volta = passo * fotos.length;
        const larga = dois ? larguraDaColuna : W / s;
        const sobra = dois ? 0 : (larguraDaColuna - larga) / 2;
        const quantas = Math.ceil(larga / passo) + 2 + fotos.length;
        return (
          <div style={{ position: "absolute", left: sobra, width: larga, height: alto + 40, top: -20, overflow: "hidden", maskImage: dois ? SOME_NOS_LADOS : undefined, WebkitMaskImage: dois ? SOME_NOS_LADOS : undefined }}>
            {Array.from({ length: quantas }, (_, i) => {
              const x = i * passo - (volta * vida) / VOLTA;
              return x < -alto - 20 || x > larga + 20 ? null : cartao(i, alto, { left: x, top: 20 + 3 * onda(vida, (i % fotos.length) * 1.05, 2), transform: `rotate(${1.1 * onda(vida, (i % fotos.length) * 2.1, 2)}deg)` });
            })}
          </div>
        );
      }
      case "pessoa": {
        const alto = alturaDe("pessoa");
        const l = alto * 0.545;
        return (
          <div style={{ position: "absolute", left: (larguraDaColuna - l) / 2, width: l, height: alto, boxSizing: "border-box", borderRadius: l, padding: 6, ...some, background: `conic-gradient(from ${(vida / VOLTA) * 360}deg, ${k.escalas[0][6]}, ${k.b}, ${k.a}, ${k.escalas[0][4]}, ${k.escalas[0][6]})`, boxShadow: `0 0 34px ${alpha(k.b, 0.5)}, 0 0 80px ${alpha(k.b, 0.25)}` }}>
            <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: l, overflow: "hidden", background: `radial-gradient(90% 60% at 50% 42%, ${k.escalas[1][4]}, ${mix(k.escalas[1][4]!, "#000000", 0.55)})` }}>
              <Img src={arquivo(p.pessoa!)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%", display: "block" }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(transparent 62%, rgba(0,0,0,.6))" }} />
            </div>
          </div>
        );
      }
      case "campo": {
        const larga = Math.min(larguraDaColuna, 900);
        const corpo = caber(p.campo!, f, 800, larga - 320, 150);
        const cheia = medir(p.campo!, f, 800).largura * corpo;
        const n = [...p.campo!].length;
        let ate2 = 0;
        for (let i = 0; i < n; i++) ate2 = entre(ate2, medir([...p.campo!].slice(0, i + 1).join(""), f, 800).largura * corpo, suave(seg(t, ESCREVE - 0.03 + PASSO_DA_LETRA * i, ESCREVE + 0.09 + PASSO_DA_LETRA * i)));
        ate2 = Math.min(cheia + 8, ate2 + (ate2 >= cheia - 1 ? 8 : 0)) * (1 - seg(t, 4.27, 4.66));
        const vazio = 1 - seg(t, 0.5, 0.62) + seg(t, 4.78, 4.95);
        const anel = seg(t, 2.07, 2.62);
        const pisca = 0.15 + 0.85 * (0.5 + 0.5 * Math.cos(V * 5 * vida));
        const R = entre(62, 128, solta(anel));
        return (
          <div style={{ display: "flex", justifyContent: alinha }}>
            <Pilula k={k} largura={larga} altura={207} borda={9}>
              <div style={{ position: "absolute", left: 68, top: 0, bottom: 0, width: ate2, overflow: "hidden", display: "flex", alignItems: "center" }}><Pedaco id="campo"><Linha texto={p.campo!} familia={f} peso={800} corpo={corpo} cor={TINTA} /></Pedaco></div>
              <div style={{ position: "absolute", left: 92, top: 0, bottom: 0, display: "flex", alignItems: "center", opacity: Math.min(1, vazio) }}><Linha texto={cheio(p.convite) ? p.convite : "Comente aqui..."} familia={f} peso={600} corpo={46} cor="#a3a3a8" /></div>
              <div style={{ position: "absolute", left: 68 + ate2 + (ate2 > 3 ? 4 : 6), top: 43, width: 7, height: 104, borderRadius: 4, background: k.escalas[0][4], opacity: pisca }} />
              <div style={{ position: "absolute", right: 27, top: 27, width: 135, height: 135, borderRadius: "50%", background: TINTA, transform: `scale(${1 - 0.13 * Math.sin(Math.PI * seg(t, 1.92, 2.22))})` }}>
                <svg viewBox="0 0 136 136"><path d="M68 100V42M42 64L68 38L94 64" fill="none" stroke={k.a} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              {anel > 0 && anel < 1 && <div style={{ position: "absolute", right: 94.5 - R, top: 94.5 - R, width: 2 * R, height: 2 * R, boxSizing: "border-box", borderRadius: "50%", border: `4px solid ${alpha(k.b, 0.9 * (1 - anel) ** 0.7)}` }} />}
            </Pilula>
          </div>
        );
      }
      case "itens": {
        const n = itens.length;
        const comNumero = !itens.some(i => cheio(i.midia) || temObjeto(i.objeto));
        const comeco = comNumero ? 100 : 214;
        const maior = Math.max(...itens.map(i => Math.max(medir(i.texto!, f, 800).largura * 46, (cheio(i.numero) ? medir(i.numero, f, 800).largura * 36 + 22 : 0) + (cheio(i.detalhe) ? medir(i.detalhe, f, 330).largura * 36 : 0))));
        const recuo = Math.max(0, (larguraDaColuna - comeco - Math.min(maior, larguraDaColuna - comeco)) / 2);
        return itens.map((item, i) => {
          // de baixo para cima: o primeiro lugar chega por último
          const e = vive(t, 0.11 + 0.16 * (n - 1 - i), 0.9, 4.31 + 0.055 * i);
          const y = passoDaLista * i;
          const lado = 122;
          const deX = comNumero ? 100 : 200;
          const sobra = larguraDaColuna - deX - 14;
          if (temObjeto(item.objeto)) daLista.push({ nome: item.objeto, x: x0 + (recuo + 112 + 30 * (1 - e)) * s, y: y0 + (y + 62) * s, tamanho: 112 * s, ry: 8 + 28 * onda(vida, i * 1.7), rx: 8, rz: 4 * onda(vida, i), cresce: e });
          return (
            <div key={i} style={{ position: "absolute", left: recuo + 34 * (1 - e), top: y, width: larguraDaColuna, height: lado, opacity: e }}>
              {!temObjeto(item.objeto) && <div style={{ position: "absolute", left: 0, top: 0, width: 62, height: lado, display: "grid", placeItems: "center" }}><Linha texto={String(i + 1)} familia={f} peso={800} corpo={62} cor={i === 0 ? k.a : k.b} /></div>}
              {cheio(item.midia) && !temObjeto(item.objeto) && <Img src={arquivo(item.midia)} style={{ position: "absolute", left: 70, top: 0, width: lado, height: lado, borderRadius: 18, objectFit: "cover", objectPosition: "50% 35%" }} />}
              <div style={{ position: "absolute", left: deX + (comNumero ? 0 : 14), top: 0, height: lado, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
                <Pedaco id={`itens.${i}`}><Linha texto={item.texto!} familia={f} peso={800} corpo={caber(item.texto!, f, 800, sobra, 46)} cor={i === 0 && !temObjeto(item.objeto) ? k.a : k.b} /></Pedaco>
                <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
                  {cheio(item.numero) && <Linha texto={item.numero} familia={f} peso={800} corpo={36} cor={k.a} />}
                  {cheio(item.detalhe) && <Linha texto={item.detalhe} familia={f} peso={330} corpo={caber(item.detalhe, f, 330, sobra - (cheio(item.numero) ? medir(item.numero, f, 800).largura * 36 + 22 : 0), 36)} cor={k.b} />}
                </div>
              </div>
            </div>
          );
        });
      }
    }
  };

  // em pé (9:16) o Instagram cobre o pé do quadro: a linha de baixo e o que está perto dela sobem
  const pe = H > 1700 ? 250 : 52;
  const assina = cheio(p.assina) ? pe + 38 : H > 1700 ? pe - 40 : 0;
  // com a pessoa, a palavra grande fica POR CIMA do alto da cápsula
  const sobe = (b: Nome, antes: Nome | undefined) => (b === "pessoa" && (antes === "palavra" || antes === "titulo") ? -70 : antes === undefined ? 0 : visto(b) || visto(antes) || b === "campo" || antes === "campo" || b === "botao" ? VAO * 1.7 : VAO);
  let meioDoNumero: [number, number] | null = null;
  const montadas = colunas.map((coluna, n) => {
    const partes = tem.pessoa && !dois ? [...coluna].sort((a, b) => Number(a === "pessoa") - Number(b === "pessoa") || 0) : coluna;
    // (a pessoa vai depois da palavra e antes do que sobra)
    const emOrdem = tem.pessoa && !dois ? [...partes.filter(b => b === "titulo" || b === "palavra"), "pessoa" as Nome, ...partes.filter(b => b !== "titulo" && b !== "palavra" && b !== "pessoa")] : partes;
    const util = H - 2 * (deitado ? 70 : 78) - assina - 2 * espacoDosObjetos;
    // pouca coisa num quadro alto: o ar entra entre os blocos, não só em volta
    const soma = emOrdem.reduce((a, b, i) => a + sobe(b, emOrdem[i - 1]) + alturaDe(b), 0);
    const ar = Math.min(VAO * 1.4, Math.max(0, (util * 0.78 - soma) / Math.max(1, emOrdem.length - 1)));
    let y = 0;
    const lugares = emOrdem.map((b, i) => {
      const vao = sobe(b, emOrdem[i - 1]);
      y += vao + (vao > 0 ? ar : 0);
      const top = y;
      y += alturaDe(b);
      return { b, top, i };
    });
    // num quadro alto o conjunto cresce um pouco e respira; num baixo, encolhe até caber
    const s = Math.min(util / y, dois ? 1 : deitado ? 1.12 : Math.min(1.12, W * 0.965 / larguraDaColuna));
    const x0 = dois ? (n === 0 ? W * 0.055 : W * 0.525) : (W - larguraDaColuna * s) / 2;
    const y0 = (H - assina - y * s) / 2;
    for (const l of lugares) if (l.b === "numero") meioDoNumero = [x0 + (larguraDaColuna * 0.87) * s, y0 + (l.top + alturaDe("numero") / 2) * s];
    return (
      <div key={n} style={{ position: "absolute", left: x0, top: y0, width: larguraDaColuna, height: y, transform: `scale(${s})`, transformOrigin: "0 0" }}>
        {lugares.map(l => (
          <div key={l.b} style={{ position: "absolute", left: 0, right: 0, top: l.top, height: alturaDe(l.b), zIndex: l.b === "palavra" || l.b === "titulo" ? 2 : 1 }}>{desenha(l.b, l.i, x0, y0 + l.top * s, s)}</div>
        ))}
      </div>
    );
  });

  // os objetos: um só fica ao lado do número; vários, em volta do que está no meio
  const soltos: Objeto[] = objetos.map((nome, i) => {
    const gira = { ry: 6 * (i % 2 ? -1 : 1) + 25 * onda(vida, i * 1.35), rx: 8 + 3 * onda(vida, i), rz: 5 * onda(vida, i * 1.9) + (i % 3 - 1) * 5 };
    if (objetos.length === 1 && meioDoNumero) return { nome, x: meioDoNumero[0], y: meioDoNumero[1] + 5 * onda(vida, 1), tamanho: 178, ...gira, cresce: vive(t, 0.12, 1.05, 4.4) };
    const n = objetos.length;
    if (tem.pessoa || deitado) {
      const esq = i % 2 === 0;
      const linhas = Math.ceil(n / 2);
      const fila = Math.floor(i / 2);
      const y = H * (0.34 + (linhas > 1 ? ((deitado ? 0.38 : H > 1700 ? 0.2 : 0.28) * fila) / (linhas - 1) : 0.16)) + 14 * onda(vida, i * 1.3);
      const borda = deitado ? 0.075 : 0.155 + 0.03 * (fila % 2);
      // deitado e em duas colunas, eles ficam em volta do que se vê, à direita; à esquerda está o texto
      return { nome, x: W * (dois ? (esq ? 0.555 : 0.935) : esq ? borda : 1 - borda), y, tamanho: deitado ? 120 : 160, ...gira, cresce: monta(0.35 + 0.12 * i, 0.8) };
    }
    const deCima = Math.ceil(n / 2);
    const cima = i < deCima;
    const [j, m] = cima ? [i, deCima] : [i - deCima, n - deCima];
    const y = cima ? 78 + espacoDosObjetos * 0.62 : H - assina - 78 - espacoDosObjetos * 0.55;
    return { nome, x: W * (m === 1 ? 0.5 : 0.2 + (0.6 * j) / (m - 1)), y: y + (j % 2 ? -26 : 20) + 8 * onda(vida, i * 1.7), tamanho: 178, ...gira, cresce: monta(0.35 + 0.12 * i, 0.8) };
  });

  const fundo: FundoDoResumo = p.fundo && Object.hasOwn(FUNDOS, p.fundo) ? p.fundo : tem.pessoa ? (dois ? "cantos" : "aneis") : tem.itens ? "faixas" : fotos.length === 1 ? (dois ? "faixas" : "manchas") : fotos.length ? "cantos" : tem.numero ? "mancha" : "lentes";
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ opacity: opacidade, background: k.chao, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${z})`, transformOrigin: "0 0" }}>
        <Tela largura={W} altura={H} escala={0.5} pinta={x => pintarFundo(x, fundo, vida, k, W, H)} />
        {montadas}
        <Tela largura={W} altura={H} escala={Math.min(1.5, Math.max(1, z))} pinta={x => pintar(x, [...soltos, ...daLista], x.canvas.width / W)} />
        {assina > 0 && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: pe, display: "flex", justifyContent: "center", filter: "drop-shadow(0 0 6px rgba(0,0,0,.6))" }}>
            <Pedaco id="assina"><Linha texto={p.assina!} familia={fonts.text} peso={700} corpo={30} cor="#ffffff" /></Pedaco>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
